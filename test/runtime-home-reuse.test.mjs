// Runtime hot paths must reuse the startup DSH home instead of re-running
// createRequire/ASAR surface detection on every pause check or tuning read.
import { test } from "node:test";
import { Readable } from "node:stream";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { Context, Service } from "@deepseek-ai/cordis";
import { apply } from "../lib/index.js";
import { pauseState } from "../lib/pause-state.mjs";
import { bindRuntimeHome, runtimeHome } from "../lib/runtime-home.mjs";
import { readTuning, writeTuning } from "../lib/tuning.js";
import * as core from "../lib/core.js";

function write(file, text = "") {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
  return file;
}

function fixture(t) {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "purge-runtime-home-")));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const user = path.join(root, "user");
  const home = path.join(user, ".dsh");
  const resources = path.join(root, "resources");
  write(path.join(resources, "app.asar"), "not a valid asar fixture");
  write(path.join(home, "profiles", "web", "package.json"), "{\"name\":\"profile-web\"}");
  write(path.join(home, "profiles", "work", "package.json"), "{\"name\":\"profile-work\"}");
  write(path.join(home, "dsh-purge", "tuning.json"), JSON.stringify({ boost: false, compactionGuard: "observe" }));
  return { root, user, home, resources, web: path.join(home, "profiles", "web"), work: path.join(home, "profiles", "work") };
}

function setEnv(t, fx) {
  const saved = {};
  const keys = ["DSH_HOME", "DSH_BASE", "DSH_PROFILE", "DSH_SURFACE", "USERPROFILE", "HOME", "APPDATA", "LOCALAPPDATA"];
  for (const key of keys) saved[key] = process.env[key];
  t.after(() => { for (const key of keys) {
    if (saved[key] === undefined) delete process.env[key]; else process.env[key] = saved[key];
  } });
  delete process.env.DSH_HOME;
  delete process.env.DSH_BASE;
  delete process.env.DSH_SURFACE;
  process.env.DSH_PROFILE = "web";
  process.env.USERPROFILE = fx.user;
  process.env.HOME = fx.user;
  process.env.APPDATA = path.join(fx.user, "AppData", "Roaming");
  process.env.LOCALAPPDATA = path.join(fx.user, "AppData", "Local");
  const savedResources = process.resourcesPath;
  Object.defineProperty(process, "resourcesPath", { value: fx.resources, configurable: true });
  t.after(() => {
    if (savedResources === undefined) delete process.resourcesPath;
    else Object.defineProperty(process, "resourcesPath", { value: savedResources, configurable: true });
  });
}

function countAsarOpens(t) {
  const state = { count: 0 };
  const realOpen = fs.openSync;
  t.mock.method(fs, "openSync", (file, ...args) => {
    if (/app\.asar$/i.test(String(file))) state.count += 1;
    return realOpen(file, ...args);
  });
  return state;
}

async function boot(ctxHome) {
  class Web extends Service {
    constructor(ctx) { super(ctx, "webServer"); this.routes = new Map(); }
    register(spec) { this.routes.set(spec.path, spec); return () => this.routes.delete(spec.path); }
  }
  class Connection extends Service {
    constructor(ctx) { super(ctx, "connection"); }
    admit() { return { peer: { principal: { kind: "owner" } } }; }
  }
  const ctx = new Context();
  if (ctxHome) ctx.provide('profileContext', { home: ctxHome, dir: path.join(ctxHome,'profiles','web') });
  await ctx.plugin(Connection);
  await ctx.plugin(Web);
  apply(ctx, { enabled: false });
  await new Promise(resolve => setTimeout(resolve, 50));
  return ctx;
}

async function route(ctx, name, body, owner) {
  const spec = ctx.webServer.routes.get("/dsh-purge/" + name);
  assert.ok(spec, "route " + name + " registered");
  const response = {
    headers: {}, headersSent: false, setHeader() {}, writeHead(code) { this.code = code; },
    end(body) { this.body = body; },
  };
  const request = Readable.from(body ? [Buffer.from(JSON.stringify(body))] : []);
  await spec.handler(Object.assign(request, {
    method: body ? "POST" : "GET", headers: { host: "127.0.0.1:3080", "x-purge-instance": owner },
  }), response);
  return JSON.parse(response.body);
}

function marker(dir, id, phase = "paused") {
  write(path.join(dir, ".dsh-purge-pause.json"), JSON.stringify({ version: 1, id, phase }));
}

test("after startup warmup, 100 pause checks, 100 tuning reads and 100 lifecycle requests do not probe app.asar", async t => {
  const fx = fixture(t);
  setEnv(t, fx);
  const probes = countAsarOpens(t);
  const ctx = await boot();
  try {
    // Disabled means disabled: no request-path hooks are registered at all,
    // while the lifecycle route stays available so the panel can re-enable it.
    assert.equal(ctx.events?._hooks?.["llm/stream"]?.length ?? 0, 0);
    assert.equal(ctx.events?._hooks?.["compaction/summary-error"]?.length ?? 0, 0);
    probes.count = 0;
    for (let i = 0; i < 100; i += 1) {
      assert.equal(readTuning(runtimeHome(ctx)).boost, false);
      assert.equal(pauseState(ctx).paused, false);
      const state = await route(ctx, "lifecycle");
      assert.equal(state.ok, true);
      assert.equal(state.paused, false);
      assert.equal(state.enabled, false);
    }
    assert.equal(probes.count, 0, "hot paths must not reopen app.asar after startup");
    const before = probes.count;
    core.findDshHome();
    assert.ok(probes.count > before, "the fixture must expose a real ASAR probe when home discovery runs");
  } finally { await ctx.fiber.dispose(); }
});

test("runtime home bindings isolate duplicate tokens and tolerate out-of-order release", t => {
  const fx = fixture(t);
  setEnv(t, fx);
  const fallback = core.findDshHome();
  const homeA = path.join(fx.root, "home-a");
  const homeB = path.join(fx.root, "home-b");
  const ctxA = {};
  const ctxB = {};
  const releaseA1 = bindRuntimeHome(homeA, ctxA);
  const releaseB = bindRuntimeHome(homeB, ctxB);
  const releaseA2 = bindRuntimeHome(homeA, ctxA);
  t.after(() => { releaseA1(); releaseA2(); releaseB(); });
  assert.equal(runtimeHome(ctxA), homeA);
  assert.equal(runtimeHome(ctxB), homeB);
  assert.equal(runtimeHome(), fallback);
  // Releasing an older duplicate binding must not clear the newer one.
  releaseA1();
  assert.equal(runtimeHome(ctxA), homeA);
  assert.equal(runtimeHome(), fallback);
  releaseA2();
  assert.equal(runtimeHome(ctxA), fallback);
  assert.equal(runtimeHome(), fallback);
  releaseB();
  assert.equal(runtimeHome(ctxA), fallback);
  assert.equal(runtimeHome(), fallback);
  releaseB();
  assert.equal(runtimeHome(), fallback, "disposers are idempotent");
});

test("two live instances keep tuning and pause markers local, even during disposal", async t => {
  const a = fixture(t);
  const b = fixture(t);
  setEnv(t, a);
  const ctxA = await boot(a.home);
  const ctxB = await boot(b.home);
  try {
    writeTuning({ rewind: true, refusalRetry: false }, runtimeHome(ctxA));
    writeTuning({ rewind: false, refusalRetry: false }, runtimeHome(ctxB));
    assert.equal((await route(ctxA, "boost")).rewind, true);
    assert.equal((await route(ctxB, "boost")).rewind, false);
    const ownerA=(await route(ctxA, "boost")).draft_namespace;
    const ownerB=(await route(ctxB, "boost")).draft_namespace;
    assert.ok(ownerA && ownerB && ownerA !== ownerB);
    assert.match((await route(ctxB, "boost", {refusalRetry:true}, ownerA)).error,/切换/);
    assert.equal(readTuning(b.home).refusalRetry, false);
    assert.equal((await route(ctxB, "boost", {refusalRetry:true}, ownerB)).refusalRetry, true);
    assert.equal((await route(ctxA, "boost")).refusalRetry, false);
    assert.equal((await route(ctxB, "boost")).refusalRetry, true);
    assert.equal((await route(ctxB, "boost", {offDefault:true})).ok, false, "Web cannot edit desktop defaults");
    marker(b.web, "b");
    assert.equal((await route(ctxA, "lifecycle")).paused, false);
    assert.equal((await route(ctxB, "lifecycle")).paused, true);
    assert.equal(runtimeHome({}), a.home);
    assert.equal(runtimeHome(), a.home);
    await ctxB.fiber.dispose();
    assert.equal((await route(ctxA, "boost")).rewind, true);
  } finally {
    await ctxA.fiber.dispose();
    await ctxB.fiber.dispose();
  }
});

test("pause markers are read fresh every time, including anomalies and profile switches", async t => {
  const fx = fixture(t);
  setEnv(t, fx);
  const probes = countAsarOpens(t);
  const ctx = await boot(fx.home);
  try {
    const web = { get: () => ({ home: fx.home, dir: fx.web }) };
    const work = { get: () => ({ home: fx.home, dir: fx.work }) };
    probes.count = 0;
    assert.equal(pauseState(web).paused, false);
    marker(fx.web, "web-1");
    assert.deepEqual(pauseState(web), { paused: true, id: "web-1", phase: "paused" });
    assert.equal(pauseState(work).paused, false);
    marker(fx.work, "work-1", "restoring");
    assert.equal(pauseState(work).id, "work-1");
    assert.equal(pauseState(work).phase, "restoring");
    assert.equal(pauseState(web).id, "web-1");
    marker(fx.web, "web-2", "applying");
    assert.equal(pauseState(web).id, "web-2");
    assert.equal(pauseState(web).phase, "applying");
    write(path.join(fx.web, ".dsh-purge-pause.json"), "{");
    const broken = pauseState(web);
    assert.equal(broken.paused, true);
    assert.match(broken.error, /停用标记/);
    write(path.join(fx.web, ".dsh-purge-pause.json"), "x".repeat(4097));
    assert.match(pauseState(web).error, /停用标记/);
    fs.rmSync(path.join(fx.web, ".dsh-purge-pause.json"));
    assert.equal(pauseState(web).paused, false);
    // Relative and invalid profile values keep the old fallback semantics.
    const relative = pauseState({ get: () => ({ home: fx.home, dir: "profiles/web" }) });
    assert.equal(relative.paused, false);
    assert.equal(typeof relative.unavailable, "string");
    const missing = pauseState({ get: () => ({ home: fx.home, dir: path.join(fx.home, "profiles", "missing") }) });
    assert.equal(missing.paused, false);
    assert.equal(typeof missing.unavailable, "string");
    // A throwing ctx.get leaves the profile unspecified; the unique-profile fallback is re-evaluated.
    const legacy = { get() { throw Error("no profile service"); } };
    t.after(bindRuntimeHome(fx.home, legacy));
    const throwing = pauseState(legacy);
    assert.equal(throwing.paused, false);
    assert.equal(probes.count, 0);
  } finally { await ctx.fiber.dispose(); }
});

test("tuning reads keep same-mtime same-size content validation and report unreadable state without caching failures", async t => {
  const fx = fixture(t);
  setEnv(t, fx);
  const probes = countAsarOpens(t);
  const ctx = await boot(fx.home);
  try {
    const file = path.join(fx.home, "dsh-purge", "tuning.json");
    const firstRaw = JSON.stringify({ boost: true, custom: "aaaa" });
    const nextRaw = JSON.stringify({ boost: false, custom: "aaa" });
    assert.equal(firstRaw.length, nextRaw.length);
    write(file, firstRaw);
    assert.equal(readTuning(runtimeHome(ctx)).boost, true);
    const stat = fs.statSync(file);
    write(file, nextRaw);
    fs.utimesSync(file, stat.atime, stat.mtime);
    assert.equal(readTuning(runtimeHome(ctx)).boost, false);
    write(file, "{broken");
    assert.throws(() => readTuning(runtimeHome(ctx)), { code: "TUNING_UNREADABLE" });
    write(file, JSON.stringify({ boost: false }));
    assert.equal(readTuning(runtimeHome(ctx)).boost, false);
    probes.count = 0;
    for (let i = 0; i < 100; i += 1) assert.equal(readTuning(runtimeHome(ctx)).boost, false);
    assert.equal(probes.count, 0);
  } finally { await ctx.fiber.dispose(); }
});
