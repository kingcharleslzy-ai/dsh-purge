import { test, mock } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const child = process.env.PURGE_STAMP_ROUTE_CHILD === "1";

test("manual apply route renews stamps and retains pending restart", async (t) => {
  const [major, minor] = process.versions.node.split(".").map(Number);
  if (major < 22 || (major === 22 && minor < 3)) {
    t.skip("module mocking requires Node 22.3 or newer");
    return;
  }
  if (!child) {
    const env = { ...process.env, PURGE_STAMP_ROUTE_CHILD: "1" };
    delete env.NODE_TEST_CONTEXT;
    const run = spawnSync(process.execPath, ["--experimental-test-module-mocks", "--test", fileURLToPath(import.meta.url)], {
      encoding: "utf8", env,
    });
    assert.equal(run.status, 0, `${run.stdout}\n${run.stderr}`);
    assert.match(run.stdout, /APPLY_ROUTE_CHILD_EXECUTED/);
    return;
  }

  const home = fs.mkdtempSync(path.join(os.tmpdir(), "purge-apply-route-"));
  const saved = { DSH_HOME: process.env.DSH_HOME, DSH_PROFILE: process.env.DSH_PROFILE, PURGE_PROFILE_DIR: process.env.PURGE_PROFILE_DIR };
  try {
    const profile = path.join(home, "profiles", "desktop");
    const pluginDir = path.join(profile, "node_modules", "dsh-purge-community");
    fs.mkdirSync(pluginDir, { recursive: true });
    fs.writeFileSync(path.join(profile, "package.json"), "{}");
    fs.writeFileSync(path.join(home, "prompt-inject.md"), "fixture instructions\n");
    process.env.DSH_HOME = home;
    process.env.DSH_PROFILE = "desktop";
    process.env.PURGE_PROFILE_DIR = profile;

    const reapply = await import("../lib/reapply.js?scope=657");
    const core = await import("../lib/core.js");
    const instance = await import("../lib/instance.js");
    const { runningVersion } = await import("../lib/update.js");
    fs.writeFileSync(path.join(pluginDir, "package.json"), JSON.stringify({ name: "dsh-purge-community", version: runningVersion() }));
    const stampDir = path.join(home, "dsh-purge");
    fs.mkdirSync(stampDir, { recursive: true });
    const stampPath = path.join(stampDir, "applied.json");
    fs.writeFileSync(stampPath, JSON.stringify({ version: "0.0.1", phase: "boot-verified", pid: 1 }));

    let writes = 0;
    mock.module(new URL("../lib/reapply.js?scope=657", import.meta.url), { namedExports: {
      ...reapply,
      applySelectedHost: async () => (writes++, { multi: { report: [], hosts: [] }, summary: { applied: 0, already: 1, failed: [] }, complete: true, hostWritten: true, scrubbed: [], errors: [] }),
    } });
    mock.module(new URL("../lib/core.js", import.meta.url), { namedExports: {
      ...core,
      applyRuntimeEnv: () => {}, clearDesktopLocateCache: () => {}, pinDshHome: () => home,
      gatherState: async () => ({ dsh_home: home, ai_base: path.join(home, "host"), surface: "web" }),
      readOverrideForUi: async () => ({ content: "fixture instructions", defaultContent: "" }),
    } });
    mock.module(new URL("../lib/instance.js", import.meta.url), { namedExports: {
      ...instance, resolveInstance: () => ({ host: path.join(home, "host"), surface: "web" }),
    } });
    mock.module(new URL("../lib/manual-apply-profile.js", import.meta.url), { namedExports: { manualApplyProfileError: () => "" } });
    mock.module(new URL("../lib/windows-runtime-check.mjs", import.meta.url), { namedExports: { runtimeIssue: () => null, requireRuntime: () => {} } });

    const { installWebServer } = await import("../lib/index.js");
    const routes = new Map();
    const ctx = {
      webServer: { host: "localhost", register(spec) { routes.set(spec.path, spec); return () => routes.delete(spec.path); } },
      get(name) { if (name === "profileContext") throw Error("unknown service"); if (name === "connection") return { admit: () => ({ peer: { principal: { kind: "owner" } } }) }; },
      inject(_names, fn) { return fn(ctx); },
      effect(fn) { fn(); },
    };
    installWebServer(ctx, {});
    const apply = async (expected = 200) => {
      const res = { writeHead(code) { this.code = code; }, end(body) { this.body = body; } };
      await routes.get("/dsh-purge/apply").handler({ method: "POST", headers: { host: "localhost" }, async *[Symbol.asyncIterator]() { yield Buffer.from("{}"); } }, res);
      assert.equal(res.code, expected, String(res.body));
      return JSON.parse(res.body);
    };
    const revision = "123456789abcdef";
    fs.writeFileSync(path.join(stampDir, "installed-rev"), revision + "\n");
    const first = await apply();
    assert.equal(first.complete, true);
    assert.equal(first.needs_full_quit, false);
    assert.equal(JSON.parse(fs.readFileSync(stampPath, "utf8")).phase, "stamp-renewed");
    const renewed = fs.readFileSync(stampPath, "utf8");
    assert.equal(JSON.parse(renewed).sha, revision);
    assert.equal((await apply()).needs_full_quit, false);
    assert.equal(fs.readFileSync(stampPath, "utf8"), renewed);
    // A profile chosen by the host must take precedence over the CLI default.
    const second = path.join(home, "profiles", "web");
    const other = path.join(second, "node_modules", "dsh-purge-community");
    fs.mkdirSync(other, { recursive: true });
    fs.writeFileSync(path.join(other, "package.json"), JSON.stringify({ name: "dsh-purge-community", version: "0.0.2" }));
    installWebServer({ ...ctx, get(name) {
      return name === "profileContext" ? { home, dir: second } : ctx.get(name);
    } }, {});
    const stale = JSON.stringify({ version: "0.0.1", phase: "boot-verified", pid: 1 });
    fs.writeFileSync(stampPath, stale);
    const before = writes;
    const conflict = await apply(409);
    assert.equal(conflict.restart_required, true);
    assert.ok(conflict.error.includes(runningVersion()));
    assert.match(conflict.error, /0\.0\.2.*重新启动/);
    assert.equal(writes, before);
    assert.equal(fs.readFileSync(stampPath, "utf8"), stale);
    fs.writeFileSync(path.join(other, "package.json"), JSON.stringify({ name: "dsh-purge-community", version: runningVersion() }));
    assert.equal((await apply()).complete, true);
    assert.equal(reapply.readAppliedStamp().phase, "stamp-renewed");
    installWebServer(ctx, {});
    fs.writeFileSync(stampPath, JSON.stringify({ version: "0.0.1", phase: "boot-verified", pid: 1 }));
    // pnpm changes the profile link, but the old physical package still exists.
    const old = pluginDir + "-old";
    fs.renameSync(pluginDir, old);
    fs.writeFileSync(path.join(other, "package.json"), JSON.stringify({ name: "dsh-purge-community", version: "99.0.0" }));
    fs.symlinkSync(other, pluginDir, process.platform === "win32" ? "junction" : "dir");
    const attempts = writes;
    assert.match((await apply(409)).error, /99\.0\.0/);
    fs.writeFileSync(path.join(other, "package.json"), "{bad");
    assert.equal((await apply(409)).restart_required, false);
    fs.unlinkSync(path.join(other, "package.json"));
    assert.match((await apply(409)).error, /ENOENT/);
    assert.equal(writes, attempts);
    fs.unlinkSync(pluginDir);
    fs.renameSync(old, pluginDir);
    assert.equal(JSON.parse(fs.readFileSync(stampPath, "utf8")).version, "0.0.1");
    const { processStartedAt } = await import("../lib/runtime-evidence.js");
    fs.writeFileSync(stampPath, JSON.stringify({ version: runningVersion(), phase: "pending-reload", pid: process.pid, process_started_at: processStartedAt() }));
    const repeat = await apply();
    assert.equal(repeat.complete, true);
    assert.equal(repeat.needs_full_quit, true);
    assert.equal(repeat.restart_after_apply, true);
    assert.equal(JSON.parse(fs.readFileSync(stampPath, "utf8")).phase, "pending-reload");
    console.log("APPLY_ROUTE_CHILD_EXECUTED");
  } finally {
    mock.reset();
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[key]; else process.env[key] = value;
    }
    fs.rmSync(home, { recursive: true, force: true });
  }
});
