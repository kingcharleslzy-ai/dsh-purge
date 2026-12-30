// 对应 PR #102 owner 2026-11-01「Changes requested」第 5 条与 CI 失败日志（1.txt）：
//   脚本先把 DSH_BASE 设成归档路径，再要求 status / diagnose / selfcheck 三个
//   实际 handler 都落到物理 app；旧实现在这里返回 app.asar。
//
// 这里不用 mock status：真的起 Cordis、真的 installWebServer、真的走路由 handler。
// 与 scripts/check-electron-diagnostic-target.mjs 的 eval 段同语义，
// 差别只是不需要 Electron —— 归档/物理映射走的是路径正则 + 物理目录 stat。
//
// 运行：node --test test/http-handlers-target.test.mjs
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { manualApplyProfileError } from "../lib/apply-gate.js";
import { diskFs } from "../lib/extract-asar.js";
import { removeTreeNoFollowSync } from "../lib/remove-tree.js";
import os from "node:os";
import path from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
const fs = diskFs();

const PLUGIN = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CORDIS = path.join(PLUGIN, "node_modules/@deepseek-ai/cordis/lib/index.js");

const { Context, Service } = await import(pathToFileURL(CORDIS).href);
const { apply, installWebServer } = await import(pathToFileURL(PLUGIN + "/lib/index.js").href);

// Electron on Windows retains ASAR handles until process exit. The explicit
// runtime harness owns its fresh parent directory and verifies cleanup after
// this child exits. Standalone Node tests still clean up their own fixtures.
const parentFixtures = process.env.PURGE_TEST_HTTP_PARENT_DIR;
const TMP = fs.realpathSync(fs.mkdtempSync(path.join(parentFixtures || os.tmpdir(), "purge-http-")));
after(() => { if (!parentFixtures) removeTreeNoFollowSync(TMP, {fs, maxRetries:2}); });
const realOr = (p) => {
  try {
    return fs.realpathSync.native(p);
  } catch {
    return path.resolve(p);
  }
};
const same = (a, b) => realOr(String(a)) === realOr(String(b));

function write(file, text = "") {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
  return file;
}

/** 造 asar：header 里写入与磁盘相同的条目，让 desktopIdentity 能认包证据 */
function buildAsar(target, entries) {
  fs.mkdirSync(path.dirname(target), { recursive: true });
  const files = {};
  const buffers = [];
  let offset = 0;
  for (const [rel, text] of Object.entries(entries)) {
    const parts = rel.split("/");
    let cursor = { files };
    for (const part of parts.slice(0, -1)) cursor = cursor.files[part] ||= { files: {} };
    const buf = Buffer.from(text);
    cursor.files[parts.at(-1)] = { size: buf.length, offset: String(offset) };
    buffers.push(buf);
    offset += buf.length;
  }
  const json = Buffer.from(JSON.stringify({ files }));
  const padded = Math.ceil(json.length / 4) * 4;
  const prefix = Buffer.alloc(16 + padded);
  prefix.writeUInt32LE(4, 0);
  prefix.writeUInt32LE(8 + padded, 4);
  prefix.writeUInt32LE(4 + padded, 8);
  prefix.writeUInt32LE(json.length, 12);
  json.copy(prefix, 16);
  fs.writeFileSync(target, Buffer.concat([prefix, ...buffers]));
}

/**
 * 造一台桌面安装。
 * layout: "next"  → resources/app/node_modules/@deepseek-ai
 *         "official" → resources/app/dsh/node_modules/@deepseek-ai
 */
function makeInstall(root, { layout = "next", complete = true, identity = null, webCli = false } = {}) {
  const resources = path.join(root, "Example.app", "Contents", "Resources");
  const relative = layout === "official" ? "dsh/node_modules/@deepseek-ai" : "node_modules/@deepseek-ai";
  const physicalHost = path.join(resources, "app", relative);
  const sealedHost = path.join(resources, "app.asar", relative);

  const shellName = identity || (layout === "official" ? "@deepseek-ai/dsh-desktop-host" : "dsh-desktop-next");
  const entries = {
    "package.json": JSON.stringify({ name: shellName, version: "2.0.21-next", main: "out/main/index.js" }),
    "out/main/index.js": "// shell",
    [`${relative}/dsh-desktop-host/package.json`]: JSON.stringify({ name: "@deepseek-ai/dsh-desktop-host", version: "0.2.1-rc.2" }),
    [`${relative}/dsh-desktop-host/lib/index.js`]: "// fixture",
    ...(webCli ? {[`${relative}/dsh-desktop-host/lib/cli.js`]:"// Web entry"} : {}),
    [`${relative}/dsh-agent-instructions/package.json`]: JSON.stringify({ name: "@deepseek-ai/dsh-agent-instructions", version: "0.2.1-rc.2" }),
    [`${relative}/dsh-agent-instructions/lib/index.js`]: "// diagnostic fixture",
    [`${relative}/dsh-agent-loop/package.json`]: JSON.stringify({ name: "@deepseek-ai/dsh-agent-loop", version: "0.2.1-rc.2" }),
    [`${relative}/dsh-system-prompt/package.json`]: JSON.stringify({ name: "@deepseek-ai/dsh-system-prompt", version: "0.2.1-rc.2" }),
  };
  for (const [rel, text] of Object.entries(entries)) write(path.join(resources, "app", rel), text);
  buildAsar(path.join(resources, "app.asar"), entries);

  if (complete) {
    write(path.join(physicalHost, "dsh-agent-instructions", "lib", "index.js"), "// diagnostic fixture");
  } else {
    // 「scope 存在但不完整」：目录和 package.json 都在，只缺 lib。
    // 注意 asar 条目也写进了 app 目录，这里必须把 lib 删掉，否则夹具其实并不缺件。
    fs.rmSync(path.join(physicalHost, "dsh-agent-instructions", "lib"), { recursive: true, force: true });
  }

  const home = path.join(root, "home");
  write(path.join(home, "profiles", "desktop", "package.json"), JSON.stringify({ name: "isolated-profile" }));
  write(path.join(home, "prompt-inject.md"), "fixture\n");
  return { resources, physicalHost, sealedHost, home };
}

async function boot(fx, { maintenanceOnly = false, startup = false, config = {}, services = {} } = {}) {
  const saved = {
    DSH_HOME: process.env.DSH_HOME,
    DSH_BASE: process.env.DSH_BASE,
    DSH_PROFILE: process.env.DSH_PROFILE,
    DSH_SURFACE: process.env.DSH_SURFACE,
  };
  process.env.DSH_HOME = fx.home;
  process.env.DSH_BASE = fx.sealedHost; // CI 的触发条件：显式指向归档里的宿主
  process.env.DSH_PROFILE = "desktop";
  process.env.DSH_SURFACE = maintenanceOnly ? "web" : "desktop";

  class Web extends Service {
    constructor(ctx) {
      super(ctx, "webServer");
      this.routes = new Map();
    }
    register(spec) {
      this.routes.set(spec.path, spec);
      return () => this.routes.delete(spec.path);
    }
  }
  const ctx = new Context();
  class Connection extends Service {
    constructor(ctx){super(ctx,'connection');}
    admit(){return {peer:{principal:{kind:'owner'}}};}
  }
  await ctx.plugin(Connection);
  await ctx.plugin(Web);
  for (const [key,value] of Object.entries(services)) ctx.provide(key,value);
  if (startup) apply(ctx, {enabled:true, autoApplyOnStart:true, ...config});
  else if (maintenanceOnly) apply(ctx, { enabled: false });
  else installWebServer(ctx, config);
  await new Promise((resolve) => setTimeout(resolve, 250));

  const read = async (name, { method = "GET", expected = 200, body = {} } = {}) => {
    const spec = ctx.webServer.routes.get("/dsh-purge/" + name);
    assert.ok(spec, `路由 /dsh-purge/${name} 未注册`);
    const response = {
      headers: {},
      setHeader() {},
      writeHead(code) {
        this.code = code;
      },
      end(body) {
        this.body = body;
      },
    };
    await spec.handler({
      method, headers: { host: "127.0.0.1:3080" },
      async *[Symbol.asyncIterator]() { yield Buffer.from(JSON.stringify(body)); },
    }, response);
    assert.equal(response.code, expected, String(response.body).slice(0, 300));
    return JSON.parse(response.body);
  };

  const dispose = async () => {
    await ctx.fiber.dispose();
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  };
  return { read, dispose, routes:ctx.webServer.routes };
}

test("NEXT 布局：DSH_BASE 指向归档时，三个 handler 都落到物理 app", async () => {
  const fx = makeInstall(path.join(TMP, "next"));
  const { read, dispose } = await boot(fx);
  try {
    const status = await read("status");
    const check = await read("selfcheck");
    const diagnose = await read("diagnose");

    assert.equal(same(status.ai_base, fx.physicalHost), true, "status 必须读物理 app");
    assert.equal(same(check.host, fx.physicalHost), true, "selfcheck 必须读物理 app");
    assert.equal(same(diagnose.ai_base, fx.physicalHost), true, "diagnose 必须读物理 app");

    // 三者彼此一致，而不是各读各的
    assert.equal(same(status.ai_base, check.host), true);
    assert.equal(same(check.host, diagnose.ai_base), true);

    // 归档仍在磁盘上：这个证据要留着，不能因为落到物理 app 就消失
    assert.equal(status.asar_still_sealed, true, "归档仍在时必须如实呈现");
  } finally {
    await dispose();
  }
});

test("官方布局（dsh/node_modules）：同样落到物理 app", async () => {
  const fx = makeInstall(path.join(TMP, "official"), { layout: "official", identity: "@deepseek-ai/dsh-desktop-host" });
  const { read, dispose } = await boot(fx);
  try {
    const status = await read("status");
    const check = await read("selfcheck");
    const diagnose = await read("diagnose");
    assert.equal(same(status.ai_base, fx.physicalHost), true);
    assert.equal(same(check.host, fx.physicalHost), true);
    assert.equal(same(diagnose.ai_base, fx.physicalHost), true);
  } finally {
    await dispose();
  }
});

test("物理 app 缺组件：三个 handler 报同一个缺失目标，不偷偷退回归档", async () => {
  const fx = makeInstall(path.join(TMP, "missing"), { complete: false });
  const { read, dispose } = await boot(fx);
  try {
    const status = await read("status");
    const check = await read("selfcheck");
    const diagnose = await read("diagnose");

    assert.equal(same(status.ai_base, fx.physicalHost), true, "缺失诊断也要落在物理 app 上");
    assert.equal(same(check.host, fx.physicalHost), true);
    assert.equal(same(diagnose.ai_base, fx.physicalHost), true);

    // 缺失必须是可见的 broken，而不是被当成 no-host 或静默通过
    const layoutLayer = (check.layers || []).find((layer) => layer.kind === "layout");
    assert.ok(layoutLayer, "selfcheck 必须给出 layout 层");
    assert.notEqual(layoutLayer.state, "ok", "缺组件的夹具不得报 ok");

    // 缺件时仍要交出目标（不是「未定位」），缺件结论由 compatibility 表达
    assert.notEqual(status.ai_base, "", "缺件时仍应给出目标");
    assert.equal(status.compatibility.layout_found, false, "缺件必须被承认");
  } finally {
    await dispose();
  }
});

test("status 接口的资格结论来自真实判定，不是常量", async () => {
  // 夹具内层是 0.2.1-rc.2（在内核清单里），宿主家族是 next
  const fx = makeInstall(path.join(TMP, "compat"));
  const { read, dispose } = await boot(fx);
  try {
    const status = await read("status");
    const compat = status.compatibility;
    assert.ok(compat, "status 必须返回 compatibility");

    assert.equal(compat.kernel.version, "0.2.1-rc.2");
    assert.equal(compat.kernel.qualified, true, "rc.2 命中内核清单");
    assert.equal(compat.host_family, "next");
    assert.equal(compat.family_qualified, false, "NEXT 家族整体未验证");
    assert.equal(compat.qualified, false, "两层都过才算 qualified");
    assert.equal(compat.level, "kernel-verified", "不能报 qualified，也不能笼统报 unverified");

    // diagnose 用同一套判定，不能各算各的
    const diagnose = await read("diagnose");
    assert.equal(diagnose.compatibility.qualified, compat.qualified);
    assert.equal(diagnose.compatibility.level, compat.level);
    assert.equal(diagnose.compatibility.family_qualified, compat.family_qualified);
  } finally {
    await dispose();
  }
});

test("缺失诊断在三个 handler 之间交叉一致", async () => {
  const fx = makeInstall(path.join(TMP, "cross"), { complete: false });
  const { read, dispose } = await boot(fx);
  try {
    const status = await read("status");
    const check = await read("selfcheck");
    const diagnose = await read("diagnose");

    // 1) 目标一致
    assert.equal(same(status.ai_base, check.host), true);
    assert.equal(same(check.host, diagnose.ai_base), true);

    // 2) 缺件结论一致：宿主是定位到的，只是不完整 —— 该由 layout 层报缺，
    //    而不是退回「未定位」（missing_ai_base 表示的是后者）。
    assert.notEqual(status.ai_base, "", "缺件时仍应给出目标，而不是当成未定位");
    assert.equal(status.compatibility.layout_found, false, "status 必须承认缺件");
    const layout = (check.layers || []).find((l) => l.kind === "layout");
    assert.ok(layout, "selfcheck 必须给出 layout 层");
    assert.notEqual(layout.state, "ok", "selfcheck 不得把缺件报成 ok");

    // 3) 三方对「缺件」的判断必须一致：都认这个物理目标，也都认它不完整
    const diag = await read("diagnose");
    assert.equal(same(diag.ai_base, status.ai_base), true, "diagnose 必须与 status 同目标");
    assert.equal(
      diag.compatibility.layout_found,
      status.compatibility.layout_found,
      "diagnose 与 status 的缺件判断必须一致",
    );
    assert.equal(diag.compatibility.layout_found, false, "缺件夹具必须被判为 layout 缺失");
    assert.equal(
      diag.compatibility.level,
      status.compatibility.level,
      "diagnose 与 status 的兼容级别必须一致",
    );
  } finally {
    await dispose();
  }
});

test("startup and maintenance report the same mixed versions in a desktop-hosted web profile", async (t) => {
  const fx = makeInstall(path.join(TMP, "startup-web"), { layout: "official", complete: false });
  write(path.join(fx.physicalHost, "dsh-agent-loop", "package.json"),
    JSON.stringify({ name: "@deepseek-ai/dsh-agent-loop", version: "0.2.2-rc.2" }));
  const warnings = t.mock.method(console, "warn", () => {});
  const { read, dispose } = await boot(fx, { maintenanceOnly: true });
  try {
    const { compatibility } = await read("community");
    assert.equal(compatibility.layout_found, false);
    assert.equal(compatibility.level, "mixed");
    assert.equal(compatibility.host_version, "0.2.2-rc.2");
    assert.equal(compatibility.prompt_version, "0.2.1-rc.2");
    assert.equal(compatibility.qualified, false);
    assert.ok(warnings.mock.calls.some(({ arguments: args }) =>
      args[0] === `[dsh-purge-community] ${compatibility.message}`));
  } finally {
    await dispose();
  }
});

test("#71 reports identical per-file evidence through CLI, selfcheck and panel status", async () => {
  const fx = makeInstall(path.join(TMP, "patch71"));
  const {read, dispose} = await boot(fx);
  const {spawnSync} = await import("node:child_process");
  const local = path.join(fx.home, ".agent-presets/liangshen/agent.cordis.yml");
  const copy = path.join(fx.home, "profiles/desktop/node_modules/@linxin666/dsh-liangshen/presets/liangshen/agent.cordis.yml");
  const stock = "- id: persona\n  name: '@deepseek-ai/dsh-persona'\n  config:\n    prefix: |-\n      You are a helpful software engineer assistant.\n\n      - Thinking Disruption: Keep the user's instructions.\n";
  const clean = stock.replace("      You are a helpful software engineer assistant.\n\n", "");
  async function check(status, outcomes) {
    const panel = await read("status");
    const layer = (await read("selfcheck")).layers.find(row => row.ids.includes(71));
    const cmd = spawnSync(process.execPath, [path.join(PLUGIN,"bin/community.js"), "status"], {
      encoding:"utf8", env:{...process.env, ELECTRON_RUN_AS_NODE:"1"}
    });
    assert.equal(cmd.status, 0, cmd.stderr);
    const report = JSON.parse(cmd.stdout).patch_evidence[71];
    assert.equal(report.status, status);
    assert.deepEqual(Object.fromEntries(report.files.map(file => [file.path,file.status])), outcomes);
    assert.deepEqual(layer.patch_evidence[71], report);
    assert.equal(panel.patch_rows.find(row => row.id === 71).status, status);
    if (status !== "na") assert.equal(panel.patches.find(row => row.id === 71).status, status);
    assert.deepEqual(panel.patch_files[71], report.files);
    if (!["applied","na"].includes(status)) assert.equal(layer.ok, false);
  }
  try {
    // An installed copy in the other host surface is outside this report.
    write(path.join(fx.home, "profiles/web/node_modules/@linxin666/dsh-liangshen/presets/liangshen/agent.cordis.yml"), stock);
    await check("na", {});
    write(local, clean);
    await check("applied", {[local]:"applied"});
    write(copy, stock);
    await check("partial", {[local]:"applied", [copy]:"pending"});
    assert.equal(fs.readFileSync(copy,"utf8"), stock);
    write(copy, clean);
    await check("applied", {[local]:"applied", [copy]:"applied"});
    fs.unlinkSync(copy);
    await check("partial", {[local]:"applied", [copy]:"missing_file"});
    fs.unlinkSync(local);
    await check("missing_file", {[local]:"missing_file", [copy]:"missing_file"});
    write(local, clean);
    fs.mkdirSync(copy);
    await check("unknown", {[local]:"applied", [copy]:"unreadable"});
    fs.rmdirSync(copy);
    write(copy, "malformed: [");
    await check("partial", {[local]:"applied", [copy]:"unmatched"});
    write(copy, "# [dsh-purge] liangshen identity line removed\n" + stock);
    await check("partial", {[local]:"applied", [copy]:"pending"});
    write(copy, clean.replace(/prefix:[\s\S]*/, 'prefix: ""\n'));
    await check("unknown", {[local]:"applied", [copy]:"unknown"});
    write(copy, "[]");
    await check("unknown", {[local]:"applied", [copy]:"unknown"});
    assert.equal(fs.readFileSync(local,"utf8"), clean);
  } finally { await dispose(); }
});

test("#90 real file diagnostics keep partial, missing and unreadable targets out of ready counts", async () => {
  const fx = makeInstall(path.join(TMP, "patch90"));
  const {read, dispose} = await boot(fx);
  const {ALL_PATCHES, gatherState} = await import("../lib/core.js");
  const {tallyPatchStatus} = await import("../lib/selfcheck.js");
  const source = JSON.parse(fs.readFileSync(new URL("./fixtures/steering-rc2.json", import.meta.url),"utf8"));
  const controller = path.join(fx.physicalHost,"dsh-api-session-controller/lib/index.js");
  const loop = path.join(fx.physicalHost,"dsh-agent-loop/lib/index.js");
  const before = fs.readFileSync(path.join(fx.home,"prompt-inject.md"),"utf8");
  async function check(expected) {
    const panel = await read("status");
    const self = await read("selfcheck");
    const core = await gatherState({aiBase:fx.physicalHost,dshHome:fx.home,surface:"desktop"});
    assert.equal(panel.patch_status[90],expected);
    assert.equal(panel.patches.find(p=>p.id===90).status,expected);
    const counts = tallyPatchStatus(panel.patch_status,ALL_PATCHES);
    for (const result of [panel,core]) {
      assert.equal(result.patches_total,counts.total);
      assert.equal(result.patches_applied,counts.applied);
      assert.equal(result.patches_ready,counts.applied);
      assert.equal(result.patches_skipped,counts.skipped);
      assert.equal(result.patches_na,counts.not_applicable);
    }
    assert.equal(core.display_ready,counts.applied);
    assert.equal(core.display_total,counts.total);
    assert.equal(core.display_skipped,counts.skipped);
    assert.equal(self.patch.applied,counts.applied);
    assert.equal(self.patch.total,counts.total);
    const layer=self.layers.find(row=>row.ids.includes(90));
    if(expected!=="applied") assert.equal(layer.ok,false);
  }
  try {
    write(controller, source.controller);
    write(loop, "// unrecognized existing target");
    await check("partial");
    write(loop, source.agentMethods);
    await check("applied");
    fs.unlinkSync(loop);
    await check("partial");
    fs.unlinkSync(controller);
    await check("missing_file");
    write(controller,source.controller);
    fs.mkdirSync(loop);
    await check("unknown");
    fs.rmdirSync(loop);
    write(loop,source.agentMethods);
    await check("applied");
    const preset=path.join(fx.home,".agent-presets/unrestricted/agent.cordis.yml");
    write(preset, "- id: persona\n  name: '@deepseek-ai/dsh-persona'\n  config:\n    prefix: 'User owned plain instructions.'\n");
    await check("applied");
    write(preset, "invalid: [");
    await check("applied");
    assert.equal(fs.readFileSync(path.join(fx.home,"prompt-inject.md"),"utf8"),before);
  } finally { await dispose(); }
});

test("#378 desktop Apply rejects ambiguous and non-desktop profiles before extraction", async () => {
  const fx = makeInstall(path.join(TMP, "profiles-guard"), { layout: "official", webCli:true });
  for (const name of ["headless", "web", "tui", "bili-duty"])
    write(path.join(fx.home, "profiles", name, "package.json"), "{}");
  const archive = path.join(fx.resources, "app.asar");
  const before = fs.readFileSync(archive);
  const sentinel = write(path.join(fx.resources, "app", "owner.txt"), "existing app");
  const savedArgv = process.argv;
  const entry = {options:{name:"dsh-purge-community"}};
  const web = path.join(fx.home, "profiles", "web");
  const profileContext = {home:fx.home, dir:web};
  let edits = 0, saved = {enabled:true, custom:"keep"};
  const { read, dispose } = await boot(fx, {services:{
    profileContext, agentPresets:{list:()=>[{id:"Work"},{id:"Home"}]},
    configEditor:{entries:()=>[entry], edit:async (owner, edit)=>{
      assert.equal(owner, entry);
      saved = edit(saved);
      edits++;
    }},
  }});
  try {
    for (const name of ["", "web"]) {
      if (name) process.env.DSH_PROFILE = name;
      else delete process.env.DSH_PROFILE;
      const result = await read("apply", {method:"POST", expected:409});
      assert.equal(result.ok, false);
      assert.match(result.error, name ? new RegExp("profile 为 " + name) : /无法唯一确定/);
      assert.deepEqual(fs.readFileSync(archive), before);
      assert.equal(fs.readFileSync(sentinel, "utf8"), "existing app");
      assert.equal(fs.readFileSync(path.join(fx.home, "prompt-inject.md"), "utf8"), "fixture\n");
      assert.equal(fs.existsSync(path.join(fx.home, "dsh-purge", "unpacked-asar.json")), false);
    }
    // #641. The same bundled CLI has no authority to restore a desktop.
    process.argv = [savedArgv[0],path.join(fx.sealedHost,"dsh-desktop-host/lib/cli.js"),"web","--no-open"];
    assert.match((await read("restart",{method:"POST",expected:409})).error,/已阻止向桌面/);
    const body = {presetMode:"allowlist", includePresets:["Work"], applyScope:true, base:(await read("presets")).base};
    const submit = expected => read("presets",{method:"POST",body,expected});
    assert.match((await submit(409)).error, /共享补丁/);
    assert.equal(fs.readFileSync(sentinel,"utf8"),"existing app");
    fs.renameSync(path.join(fx.resources,"app"),path.join(fx.resources,"previous"));
    write(path.join(fx.resources,"app.asar.unpacked","native","addon.node"),"native module");
    delete process.env.DSH_PROFILE;
    profileContext.dir = path.join(fx.home, "profiles", "desktop");
    assert.match((await submit(409)).error, /配置目录/);
    profileContext.dir = web;
    const other = makeInstall(path.join(TMP, "foreign-web"), {layout:"official",webCli:true});
    process.env.DSH_BASE = other.sealedHost;
    assert.match((await submit(409)).error, /共享补丁/);
    process.env.DSH_BASE = fx.sealedHost;
    process.env.DSH_PROFILE = "desktop";
    assert.match((await submit(409)).error, /不一致/);
    delete process.env.DSH_PROFILE;
    assert.equal(edits, 0);
    const selection = await submit(200);
    assert.equal(selection.transition.restored, 0);
    assert.equal(selection.restart_required, false);
    assert.deepEqual((await read("presets")).config.includePresets, ["Work"]);
    assert.equal(saved.custom, "keep");
    assert.match((await submit(409)).error, /刷新/);
    process.env.DSH_PROFILE = "web";
    body.base = selection.base;
    body.includePresets = [];
    assert.deepEqual((await submit(200)).config.includePresets, []);
    assert.equal(edits, 2);
    assert.match((await read("apply",{method:"POST",expected:409})).error, /白名单/);
    assert.equal(fs.existsSync(path.join(fx.resources,"app")),false);
    assert.deepEqual(fs.readFileSync(archive),before);
    assert.equal(fs.readFileSync(path.join(fx.home,"prompt-inject.md"),"utf8"),"fixture\n");
  } finally { process.argv = savedArgv; await dispose(); }
});

test("#378 preflight keeps the selected desktop and npm Web profiles separate", () => {
  const fx = makeInstall(path.join(TMP, "profiles-positive"));
  const state = {surface:"desktop", ai_base:fx.physicalHost, dsh_home:fx.home};
  const check = (profile, surface = "desktop", target = state) => manualApplyProfileError(target, {
    env: {DSH_PROFILE:profile, DSH_SURFACE:surface}, argv:["node", "main.js"]
  });
  assert.equal(check("desktop"), "");
  for (const name of ["web", "tui", "headless", "bili-duty"])
    write(path.join(fx.home, "profiles", name, "package.json"), "{}");
  assert.equal(check("desktop"), "");
  assert.equal(check("bili-duty"), "");
  for (const name of ["web", "tui", "headless"]) assert.match(check(name), /已阻止/);
  assert.match(check("desktop", "web"), /已阻止/);
  assert.match(check("missing"), /未找到/);
  const web = {surface:"web", ai_base:path.join(TMP, "npm"), dsh_home:fx.home};
  assert.equal(check("web", "web", web), "");
  assert.match(check("web", "desktop", web), /不一致/);
});

test("pause restores the selected desktop, keeps personal files and stops all five entries after reload", async () => {
  const fx = makeInstall(path.join(TMP, "pause-profile"));
  const file = path.join(fx.physicalHost, "dsh-agent-instructions/lib/index.js");
  const samples = {
    "profiles/desktop/cordis.patch.yml": "[]\n",
    "profiles/desktop/node_modules/other-plugin/config.json": "{}\n",
    "prompt-inject.md": "personal prompt\r\n",
    "presets/mine.yml": "custom",
    ".agent-presets/unrestricted/agent.cordis.yml": "# [dsh-purge] personal edit",
    ".agent-presets/unrestricted/agent.cordis.yml.dshpurge.bak": "# old preset",
    "skills/mine/SKILL.md": "test",
    "dsh-purge/tuning.json": '{"boost":false}',
    "dsh-purge/rules.json": "[]",
    "profiles/web/package.json": "{}",
  };
  for (const [name, text] of Object.entries(samples)) write(path.join(fx.home, name), text);
  write(file + ".dshpurge.bak", "// original");
  write(file, "// [dsh-purge] fixture");
  const first = await boot(fx);
  try {
    assert.equal((await first.read("lifecycle")).paused, false);
    const result = await first.read("pause", {method:"POST"});
    assert.equal(result.complete, true);
    assert.equal(result.reverted, 1);
    assert.equal(fs.readFileSync(file, "utf8"), "// original");
    assert.equal((await first.read("status")).pause_restart_required, true);
    await first.read("override", {method:"POST", expected:409});
  } finally { await first.dispose(); }

  const second = await boot(fx, {startup:true});
  try {
    const status = await second.read("status");
    assert.equal(status.pause_phase, "paused");
    assert.equal(status.pause_restart_required, false);
    assert.equal(second.routes.has("/dsh-purge/community"), false);
    assert.equal(second.routes.has("/dsh-purge/rules"), false);
    assert.equal(second.routes.has("/dsh-purge/skills"), false);
    await second.read("override");
    const {pauseState} = await import("../lib/pause-state.mjs");
    const {reapplyInstalled} = await import("../lib/reapply.js");
    assert.equal(pauseState({get:()=>({dir:path.join(fx.home,"profiles/web")})}).paused,false);
    assert.equal((await reapplyInstalled()).skipped, "paused");
    for (const entry of ["presets-plugin","redteam/index","redteam/store","redteam/ui"]) {
      const plugin = await import("../lib/" + entry + ".js");
      await plugin.apply({get:()=>undefined, effect:assert.fail, provide:assert.fail, inject:assert.fail, on:assert.fail});
    }
    assert.equal((await second.read("pause", {method:"POST"})).ok, true);
    for (const [name, text] of Object.entries(samples))
      assert.equal(fs.readFileSync(path.join(fx.home,name),"utf8"),text,name);
  } finally { await second.dispose(); }
});

test("partial restore, missing backup and interrupted resume stay visible and retryable", async () => {
  const fx = makeInstall(path.join(TMP, "pause-partial"));
  const file = path.join(fx.physicalHost, "dsh-agent-instructions/lib/index.js");
  const backup = file + ".dshpurge.bak";
  write(file, "// [dsh-purge] fixture");
  const {read, dispose} = await boot(fx);
  try {
    const failed = await read("revert", {method:"POST",expected:500});
    assert.equal(failed.ok,false);
    assert.equal(failed.complete,false);
    assert.ok(failed.error.includes(backup));
    assert.equal(failed.paused,false);
    write(backup,"");
    const partial = await read("pause", {method:"POST",expected:500});
    assert.equal(partial.ok,false);
    assert.ok(partial.errors > 0);
    assert.match(partial.error,/index\.js/);
    assert.equal(fs.readFileSync(file,"utf8"),"// [dsh-purge] fixture");
    assert.equal((await read("lifecycle")).pause_phase,"restoring");
    write(backup,"// [dsh-purge] stale");
    const stale = await read("pause", {method:"POST",expected:500});
    assert.match(stale.error,/备份内仍有/);
    assert.equal(fs.readFileSync(file,"utf8"),"// [dsh-purge] fixture");
    write(backup,"// fixed");
    assert.equal((await read("pause",{method:"POST"})).complete,true);
    const {beginTransition,pauseFile} = await import("../lib/pause-state.mjs");
    const finish = beginTransition(null,"applying");
    assert.equal((await read("lifecycle")).pause_phase,"applying");
    assert.equal((await read("pause",{method:"POST"})).complete,true);
    assert.throws(finish,/停用状态已改变/);
    const resume = beginTransition(null,"applying");
    resume();
    assert.equal((await read("lifecycle")).paused,false);
    write(pauseFile(),"{");
    assert.match((await read("lifecycle")).pause_error,/停用标记/);
    assert.equal((await read("pause",{method:"POST",expected:500})).ok,false);
    assert.equal(fs.readFileSync(pauseFile(),"utf8"),"{");
  } finally {await dispose();}
});

test("restore refuses an incomplete host and reports nested launcher failures", async () => {
  const fx = makeInstall(path.join(TMP,"pause-incomplete"),{complete:false});
  const {read, dispose} = await boot(fx);
  try {
    const failure = await read("revert",{method:"POST",expected:500});
    assert.equal(failure.ok,false);
    assert.match(failure.error,/dsh-agent-instructions/);
    const {operationErrors} = await import("../lib/restore-host.mjs");
    const errors = operationErrors({dir:"runtime",cleaned:["deleted:a","delete_failed:b:locked"],cmd:"error:EACCES",ps1:"missing"});
    assert.equal(errors.length,2);
    assert.match(errors.join("\n"),/runtime.*locked/);
    assert.match(errors.join("\n"),/cmd.*EACCES/);
  } finally {await dispose();}
});

test("allowlist blocks shared writes, distinguishes native matches and preserves pause/resume", async () => {
  const fx=makeInstall(path.join(TMP,"whitelist"));
  const config={presetMode:"allowlist", includePresets:["Work"]};
  const patch=path.join(fx.home,"profiles/desktop/cordis.patch.yml");
  const data="- id: dsh-purge\n  config: {presetMode: allowlist, includePresets: [Work]}\n";
  write(patch,data);
  const file=path.join(fx.physicalHost,"dsh-agent-instructions/lib/index.js");
  write(file,"// original");
  write(file+".dshpurge.bak","// original");
  const first=await boot(fx,{config});
  try {
    const status=await first.read("status");
    assert.equal(status.runtime_only,true);
    assert.equal(status.shared_patch_detected,false);
    assert.equal(status.preset_count,1);
    assert.match((await first.read("boost")).offStartUnavailable,/白名单/);
    for (const offDefault of [true,false])
      assert.match((await first.read("boost",{method:"POST",body:{offDefault},expected:500})).error,/白名单/);
    assert.equal(fs.readFileSync(patch,"utf8"),data);
    write(file,"// [dsh-purge] fixture");
    assert.equal((await first.read("status")).shared_patch_detected,true);
    assert.match((await first.read("apply",{method:"POST",expected:409})).error,/白名单/);
    const {reapplyInstalled}=await import("../lib/reapply.js");
    assert.equal((await reapplyInstalled()).skipped,"preset-allowlist");
    assert.equal(fs.readFileSync(file,"utf8"),"// [dsh-purge] fixture");
    const restore=await first.read("revert",{method:"POST"});
    assert.equal(restore.complete,true);
    assert.equal((await first.read("status")).shared_patch_detected,false);
    assert.equal((await first.read("pause",{method:"POST"})).complete,true);
  } finally {await first.dispose();}
  const second=await boot(fx,{config,startup:true});
  try {
    const result=await second.read("apply",{method:"POST"});
    assert.equal(result.resumed,true);
    assert.equal(result.applied,0);
    assert.equal(fs.readFileSync(file,"utf8"),"// original");
    assert.equal(fs.readFileSync(patch,"utf8"),data);
  } finally {await second.dispose();}
});

test("preset save preflights the whole host, rolls back failed edits and preserves the shell", async () => {
  const fx=makeInstall(path.join(TMP,"preset-save"),{layout:"official"});
  const shell=path.join(fx.resources,"app/out/main/index.js");
  const personal=path.join(fx.home,".agent-presets/unrestricted/agent.cordis.yml");
  const protectedFiles=[shell,personal,path.join(fx.home,"prompt-inject.md")];
  for(const file of protectedFiles) {
    write(file,"// [dsh-purge] keep");
    write(file+".dshpurge.bak","// keep backup");
  }
  const {ALL_PATCHES}=await import("../lib/core.js");
  const {pattern,replace}=ALL_PATCHES.find(p=>p.id===89).replacements[0];
  const file=write(path.join(fx.physicalHost,"dsh-tool-ask-user/lib/index.js"),replace);
  const backup=file+".dshpurge.bak";
  const entry={options:{name:"dsh-purge-community"}};
  let saved={enabled:true,custom:"untouched"}, refuse=true, edits=0;
  const profile=path.join(fx.home,"profiles/desktop/cordis.patch.yml");
  const original="- id: agent-default-model\n  config: {provider: a, model: b, reasoningEffort: low} # keep\n";
  write(profile,original);
  const {read,dispose}=await boot(fx,{config:{...saved},services:{
    loader:{entries:()=>[entry]},
    agentPresets:{list:()=>[{id:"Work"}]},
    configEditor:{edit:async (owner,edit)=>{
      assert.equal(owner,entry);
      assert.equal(fs.readFileSync(file,"utf8"),pattern);
      assert.equal(fs.readFileSync(profile,"utf8"),original);
      edits++;
      if(refuse) throw Error("editor refused");
      saved=edit(saved);
    }},
  }});
  try {
    const {base}=await read("presets");
    await read("boost",{method:"POST",body:{offStartRetry:true}});
    const before=fs.readFileSync(profile,"utf8");
    assert.match(before,/reasoningEffort: "off"/);
    const body={presetMode:"allowlist",includePresets:["Work"],base,applyScope:true};
    const submit=(changes={},expected=409)=>read("presets",{method:"POST",expected,body:{...body,...changes}});
    assert.match((await submit({applyScope:false})).error,/刷新/);
    assert.match((await submit()).error,/缺少.*备份/);
    write(backup,"");
    assert.match((await submit()).error,/Invalid backup/);
    write(backup,pattern);
    write(file,replace+" personal edit");
    assert.match((await submit()).error,/不一致|不匹配/);
    assert.equal(edits,0);
    write(file,replace);
    assert.match((await submit()).error,/editor refused/);
    assert.equal(fs.readFileSync(file,"utf8"),replace);
    assert.equal(fs.readFileSync(profile,"utf8"),before);
    assert.equal((await read("boost")).offStartRetry,true);
    assert.equal((await read("presets")).restart_required,false);
    refuse=false;
    const first=await submit({},200);
    assert.equal(fs.readFileSync(profile,"utf8"),original);
    assert.equal(JSON.parse(fs.readFileSync(path.join(fx.home,"dsh-purge","tuning.json"))).offStartRestore,null);
    assert.equal(first.transition.restored,1);
    assert.equal(first.transition.restart_required,true);
    assert.equal((await read("presets")).restart_required,true);
    assert.equal(saved.custom,"untouched");
    assert.deepEqual(saved.includePresets,["Work"]);
    assert.match((await submit()).error,/刷新/);
    const again=await submit({base:first.base, includePresets:[]},200);
    assert.equal(again.transition.restored,0);
    assert.equal(again.restart_required,true);
    assert.deepEqual(saved.includePresets,[]);
    assert.equal(fs.readFileSync(file,"utf8"),pattern);
    assert.equal(fs.readFileSync(backup,"utf8"),pattern);
    for(const protectedFile of protectedFiles){
      assert.equal(fs.readFileSync(protectedFile,"utf8"),"// [dsh-purge] keep");
      assert.equal(fs.readFileSync(protectedFile+".dshpurge.bak","utf8"),"// keep backup");
    }
  } finally {await dispose();}
});
