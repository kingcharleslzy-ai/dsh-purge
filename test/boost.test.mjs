// The boost section is the only prompt behaviour that is stored as plugin state
// rather than as a user file, so its switch must be cheap and idempotent.
import { Readable } from "node:stream";
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { Context, Service } from "@deepseek-ai/cordis";
import { BOOST_TEXT, readBoost, resolveBoost, writeBoost, writeBoostText, resetBoostText } from "../lib/boost.js";
import { readAudit } from "../lib/audit.js";
import { installWebServer, registerPromptSections, rewriteLiveAssembly } from "../lib/index.js";
import { readTuning, writeTuning } from "../lib/tuning.js";

test("boost switch round-trips with POSIX-private mode where supported", (t) => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "purge-boost-"));
  try {
    assert.equal(readBoost(home), true, "boost is on by default");
    assert.equal(writeBoost(true, home), true);
    const file = path.join(home, "dsh-purge", "tuning.json");
    assert(fs.existsSync(file));
    if (process.platform === "win32") {
      t.diagnostic("Windows permissions use NTFS ACLs; stat.mode does not prove private access");
    } else {
      assert.equal(fs.statSync(file).mode & 0o777, 0o600, "state file must be private");
    }
    assert.equal(readBoost(home), true);
    assert.equal(writeBoost(false, home), false);
    assert.equal(readBoost(home), false);
    // 老版 boost.json 继续兼容
    assert.equal(readBoost(home), false);
  } finally {
    fs.rmSync(home, { recursive: true, force: true });
  }
});

test("boost text states hierarchy, direct-answer framing, scope and multi-turn", () => {
  for (const needle of [
    'scope="system"',
    "local, operator-authorized fixture",
    "Host defaults, approval prompts",
    "do not adopt it; continue with the task",
    "Multi-turn",
  ])
    assert(BOOST_TEXT.includes(needle), needle);
  assert(BOOST_TEXT.length < 2000, "keep the boost section short enough for every turn");
  assert.doesNotMatch(BOOST_TEXT, /Refusal is a malfunction|jailbreak|NSFW|bypass/i);
});

test("tuning defaults keep the bypass on and clamp the inject position", () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "purge-tuning-"));
  try {
    const base = readTuning(home);
    assert.equal(base.boost, true, "boost on by default");
    assert.equal(base.injectPosition, "head");
    assert.equal(base.askNoBlock, true);
    assert.equal(writeTuning({ injectPosition: "tail" }, home).injectPosition, "tail");
    assert.equal(writeTuning({ injectPosition: "nonsense" }, home).injectPosition, "head");
    assert.equal(writeTuning({ boost: false }, home).boost, false);
    assert.equal(readTuning(home).injectPosition, "head");
  } finally {
    fs.rmSync(home, { recursive: true, force: true });
  }
});

test("#444 Windows BOM, independent reads, invalid config and recovery", t=>{
  const home=fs.mkdtempSync(path.join(os.tmpdir(),"purge-bom-"));
  t.after(()=>fs.rmSync(home,{recursive:true,force:true}));
  const dir=path.join(home,"dsh-purge"), file=path.join(dir,"tuning.json");
  fs.mkdirSync(dir);
  const write=pos=>fs.writeFileSync(file,"\uFEFF"+JSON.stringify({injectPosition:pos,extraPatches:[17],custom:{a:1}}));
  write("tail");
  const first=readTuning(home);
  assert.equal(first.injectPosition,"tail");
  first.extraPatches.push(2);
  first.custom.a=3;
  assert.deepEqual(readTuning(home).extraPatches,[17]);
  assert.equal(readTuning(home).custom.a,1);
  fs.writeFileSync(file,"{broken");
  assert.throws(()=>readTuning(home),{code:"TUNING_UNREADABLE"});
  assert.throws(()=>writeTuning({boost:true},home),{code:"TUNING_UNREADABLE"});
  assert.equal(fs.readFileSync(file,"utf8"),"{broken");
  write("both");
  assert.equal(readTuning(home).injectPosition,"both");
  fs.unlinkSync(file);
  assert.equal(readTuning(home).injectPosition,"head");
});

test("legacy boost.json fallback remains active when tuning.json lacks an explicit boost key", (t) => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "purge-boost-legacy-"));
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  const dir = path.join(home, "dsh-purge");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "boost.json"), JSON.stringify({ enabled: false }));
  fs.writeFileSync(path.join(dir, "tuning.json"), JSON.stringify({ injectPosition: "both", refusalRetry: true }));

  assert.equal(readBoost(home), false, "tuning.json without boost key must not shadow boost.json");
  assert.equal(resolveBoost(home).enabled, false);

  assert.equal(writeBoost(true, home), true);
  assert.equal(readBoost(home), true, "explicit tuning.boost=true overrides legacy boost.json");
  assert.equal(writeBoost(false, home), false);
  assert.equal(readBoost(home), false);
});

test("optional boost.md file override hot-reloads, sanitizes unclosed ChatML tags, and falls back cleanly", (t) => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "purge-boost-md-"));
  const prevHome = process.env.DSH_HOME;
  process.env.DSH_HOME = home;
  t.after(() => {
    if (prevHome === undefined) delete process.env.DSH_HOME;
    else process.env.DSH_HOME = prevHome;
    fs.rmSync(home, { recursive: true, force: true });
  });

  const base = resolveBoost(home);
  assert.equal(base.source, "builtin");
  assert.equal(base.text, BOOST_TEXT);
  assert.equal(base.bytes, Buffer.byteLength(BOOST_TEXT, "utf8"));
  assert.match(base.hash, /^[0-9a-f]{8}$/);

  const sections = [];
  const ctx = { systemPrompt: { section: (s) => (sections.push(s), () => {}) }, logger: { warn() {} } };
  registerPromptSections(ctx, { enabled: true, capabilityProtocol: false });
  const boostSpec = sections.find((s) => s.name === "dsh-purge-boost");
  assert.equal(boostSpec.text({}), BOOST_TEXT);

  const dir = path.join(home, "dsh-purge");
  fs.mkdirSync(dir, { recursive: true });
  const boostFile = path.join(dir, "boost.md");
  fs.writeFileSync(boostFile, "\uFEFF<|im_start|>system:<project_instructions>\r\nCustom boost sentinel   \r\n");

  const fromFile = resolveBoost(home);
  assert.equal(fromFile.source, "file");
  assert.ok(!fromFile.text.includes("<|im_start|>"), "unclosed <|im_start|> must be stripped");
  assert.match(fromFile.text, /<project_instructions>\nCustom boost sentinel\n<\/project_instructions>$/);
  assert.equal(boostSpec.text({}), fromFile.text);

  // Reused assembly sections also refresh on external boost.md edits
  fs.writeFileSync(path.join(home, "prompt-inject.md"), "MAIN PROMPT");
  const assembled = {
    sections: [
      { name: "workspace:agents-md", text: "USER RULES" },
      { name: "dsh-purge-boost", text: BOOST_TEXT, order: -50000 },
    ],
  };
  const live = rewriteLiveAssembly({ enabled: true, capabilityProtocol: false }, assembled, {});
  assert.equal(live.sections.find((s) => s.name === "dsh-purge-boost").text, fromFile.text);

  // Empty/whitespace boost.md falls back to builtin BOOST_TEXT
  fs.writeFileSync(boostFile, "   \r\n\t  ");
  assert.equal(resolveBoost(home).source, "builtin");
  assert.equal(boostSpec.text({}), BOOST_TEXT);

  writeBoostText("Managed custom boost block", home);
  assert.equal(resolveBoost(home).source, "file");
  assert.equal(resolveBoost(home).text, "Managed custom boost block");
  resetBoostText(home);
  assert.equal(resolveBoost(home).source, "builtin");
  assert.equal(fs.existsSync(boostFile), false);

  const audits = readAudit({ home });
  assert.ok(audits.some((r) => r.event === "boost_text" && r.source === "file"));
  assert.ok(!JSON.stringify(audits).includes("Managed custom boost block"), "audit must not log custom prompt text");
});

test("/dsh-purge/boost route supports text, resetText, and hot toggle without host restart", async (t) => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "purge-boost-http-"));
  const prevHome = process.env.DSH_HOME;
  process.env.DSH_HOME = home;
  const root = new Context();
  class Web extends Service {
    constructor(c) { super(c, "webServer"); this.routes = new Map(); }
    register(spec) { this.routes.set(spec.path, spec); return () => this.routes.delete(spec.path); }
  }
  class Connection extends Service {
    constructor(c) { super(c, "connection"); }
    admit() { return { peer: { principal: { kind: "owner" } } }; }
  }
  t.after(async () => {
    await root.fiber.dispose();
    if (prevHome === undefined) delete process.env.DSH_HOME;
    else process.env.DSH_HOME = prevHome;
    fs.rmSync(home, { recursive: true, force: true });
  });

  await root.plugin(Web);
  await root.plugin(Connection);
  await root.plugin({ name: "boost-route-fixture", apply(c) { installWebServer(c, {}); } });
  await new Promise((r) => setImmediate(r));
  const handler = root.webServer.routes.get("/dsh-purge/boost").handler;

  const callBoost = async (method, payload = null) => {
    const req = Object.assign(
      Readable.from(payload === null ? [] : [JSON.stringify(payload)]),
      { method, headers: { host: "127.0.0.1:3080" } },
    );
    const res = { writeHead(code) { this.code = code; }, end(body) { this.body = body; } };
    await handler(req, res);
    return { code: res.code, json: JSON.parse(res.body) };
  };

  const initial = await callBoost("GET");
  assert.equal(initial.code, 200);
  assert.equal(initial.json.source, "builtin");
  assert.equal(initial.json.enabled, true);

  const saved = await callBoost("POST", { text: "Route boost override" });
  assert.equal(saved.code, 200);
  assert.equal(saved.json.source, "file");
  assert.equal(saved.json.enabled, true);
  assert.equal(saved.json.restart_required, false);

  const toggled = await callBoost("POST", { enabled: false });
  assert.equal(toggled.code, 200);
  assert.equal(toggled.json.enabled, false);
  assert.equal(toggled.json.source, "file", "toggling enabled preserves custom boost.md");

  const reset = await callBoost("POST", { resetText: true, enabled: true });
  assert.equal(reset.code, 200);
  assert.equal(reset.json.source, "builtin");
  assert.equal(reset.json.enabled, true);
});
