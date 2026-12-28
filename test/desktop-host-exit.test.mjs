import { EventEmitter } from "node:events";
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import vm from "node:vm";
import { ALL_PATCHES, applyPatches, applyReplacementsToText, patchStatus } from "../lib/core.js";
import { official, old83, oldBoth } from "./fixtures/desktop-host-exit.mjs";

const patch = ALL_PATCHES.find(({ id }) => id === 83);

function startHost(source, stderr = "") {
  const child = new EventEmitter();
  const reports = [];
  let result = "pending";
  const host = {
    child, stderr, stopping: false, failureReported: false,
    fail(error) {
      this.readyReject(error);
      if (!this.failureReported && !this.stopping) {
        this.failureReported = true;
        reports.push(error);
      }
    },
  };
  const ready = new Promise((resolve, reject) => {
    host.readyResolve = resolve;
    host.readyReject = reject;
  });
  ready.then(() => { result = "ready"; }, () => { result = "rejected"; });
  vm.compileFunction(source, ["child"]).call(host, child);
  child.emit("message", { type: "starting", runId: "fixture" });
  return { child, host, ready, reports, result: () => result };
}

test("#382 migrates both old handler variants and is idempotent", () => {
  const fixed = applyReplacementsToText(official, patch);
  assert.equal(fixed.changed, true);
  for (const old of [old83, oldBoth]) {
    assert.equal(applyReplacementsToText(old, patch).text, fixed.text);
  }
  assert.deepEqual(applyReplacementsToText(fixed.text, patch), { text: fixed.text, changed: false });
  const oldDesktop = official.replace("else if (message.type", "if (message.type");
  const guarded = applyReplacementsToText(oldDesktop, patch);
  assert.equal(guarded.text, fixed.text.replace("else if (message.type", "if (message.type"));
  assert.equal(applyReplacementsToText(guarded.text, patch).changed, false);
  const changedUpstream = oldBoth.replace("return; }", "return void 0; }");
  for (const input of [changedUpstream, oldBoth.replace("url: message.url", "url: message.endpoint"), oldBoth + "\n" + old83]) {
    const result = applyReplacementsToText(input, patch);
    assert.ok(result.hitMismatch);
    assert.equal(result.text, input);
  }
});

test("#382 ordinary Desktop apply migrates an existing installation in place", async (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "purge-host-exit-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const oldHome = process.env.DSH_HOME;
  const oldProfile = process.env.PURGE_PROFILE_DIR;
  const profile = path.join(root, "profiles", "desktop");
  fs.mkdirSync(profile, { recursive: true });
  fs.writeFileSync(path.join(profile, "package.json"), '{"name":"dsh-profile-desktop"}');
  process.env.DSH_HOME = root;
  process.env.PURGE_PROFILE_DIR = profile;
  t.after(() => {
    if (oldHome === undefined) delete process.env.DSH_HOME;
    else process.env.DSH_HOME = oldHome;
    if (oldProfile === undefined) delete process.env.PURGE_PROFILE_DIR;
    else process.env.PURGE_PROFILE_DIR = oldProfile;
  });
  const app = path.join(root, "resources", "app");
  const aiBase = path.join(app, "node_modules", "@deepseek-ai");
  const entry = path.join(app, "lib", "main.js");
  const backup = entry + ".dshpurge.bak";
  const eol = text => text.replace(/\n/g, "\r\n");
  const opts = { surface: "desktop", dshHome: root };
  fs.mkdirSync(aiBase, { recursive: true });
  fs.mkdirSync(path.dirname(entry), { recursive: true });
  fs.writeFileSync(backup, eol(official));
  fs.writeFileSync(entry, eol("// another shell patch\n" + oldBoth));
  assert.equal((await patchStatus(aiBase, [patch], opts))[83], "pending");
  assert.equal((await applyPatches(aiBase, [patch], opts))[0].status, "applied");
  assert.equal(fs.readFileSync(entry, "utf8"), eol("// another shell patch\n" + applyReplacementsToText(official, patch).text));
  assert.equal(fs.readFileSync(backup, "utf8"), eol(official));
  assert.equal((await patchStatus(aiBase, [patch], opts))[83], "applied");
  assert.equal((await applyPatches(aiBase, [patch], opts))[0].status, "already");
});

test("#382 pre-ready Host exits reject readiness and report once", async () => {
  const source = applyReplacementsToText(oldBoth, patch).text;
  for (const [code, signal, diagnostic] of [
    [null, "SIGTERM", /terminated by SIGTERM: detail/],
    [null, null, /stopped: detail/],
    [0, null, /stopped: detail/],
    [1, null, /exited with 1: detail/],
  ]) {
    const f = startHost(source, "detail\n");
    f.child.emit("close", code, signal);
    await f.host.exitPromise;
    assert.equal(f.result(), "rejected");
    await assert.rejects(f.ready, diagnostic);
    f.child.emit("message", { type: "ready", url: "late" });
    f.host.fail(new Error("duplicate"));
    assert.equal(f.reports.length, 1);
  }
});

test("#382 owned shutdown drops a late ready and settles startup quietly", async () => {
  const source = applyReplacementsToText(official, patch).text;
  for (const [code, signal] of [[0, null], [null, "SIGTERM"]]) {
    const f = startHost(source);
    f.host.stopping = true;
    f.child.emit("message", { type: "ready", url: "late" });
    await Promise.resolve();
    assert.equal(f.result(), "pending");
    f.child.emit("close", code, signal);
    await f.host.exitPromise;
    assert.equal(f.result(), "rejected");
    assert.equal(f.reports.length, 0);
  }
});

test("#382 post-ready unexpected exits still notify the shell", async () => {
  const source = applyReplacementsToText(official, patch).text;
  for (const [code, signal] of [[0, null], [null, "SIGTERM"]]) {
    const f = startHost(source);
    f.child.emit("message", { type: "ready", url: "http://localhost" });
    assert.equal((await f.ready).url, "http://localhost");
    f.child.emit("close", code, signal);
    await f.host.exitPromise;
    assert.equal(f.reports.length, 1);
  }
});

const exe = "C:\\DSH\\DeepSeek Harness.exe";
const hostPid = 101;
const shellPid = 102;
const helperPid = 103;
const otherInstallPid = 104;
const unknownPathPid = 105;

function restartFixture(shellStuck, hostStuck = false) {
  const trace = [];
  let now = 0;
  const live = new Set([hostPid, shellPid, otherInstallPid, unknownPathPid]);
  const paths = new Map([
    [hostPid, exe],
    [shellPid, exe.replaceAll("\\", "/").toUpperCase()],
    [otherInstallPid, "C:\\DSH-peer\\DeepSeek Harness.exe"],
    [unknownPathPid, null],
  ]);
  const exit = Symbol("helper exit");
  return {
    trace, live, exit,
    processes: () => [...live].map(pid => ({ ProcessId: pid, ExecutablePath: paths.get(pid) })),
    kill(pid) {
      trace.push(pid);
      if ((pid !== shellPid || !shellStuck) && (pid !== hostPid || !hostStuck)) live.delete(pid);
    },
    finish(code) {
      trace.push("exit " + code);
      throw exit;
    },
    advance(ms) { now += ms; },
    getTime() { return now; },
  };
}

test("#382 detached Windows helper restarts only the target installation in shell-first order", async () => {
  const helper = fs.readFileSync(new URL("../lib/restart-desktop.js", import.meta.url), "utf8");
  const body = vm.compileFunction("return (async () => {\n" + helper.replace(/^import .*;\r?\n/gm, "") + "\n})();",
    ["process", "fs", "path", "execFileSync", "spawn", "Date", "setTimeout"]);
  for (const [shellStuck, hostStuck, expected, queryFails] of [
    [false, false, [shellPid, hostPid, "relaunch", "exit 0"]],
    [true, false, [shellPid, shellPid, "exit 1"]],
    [false, true, [shellPid, hostPid, "exit 1"]],
    [false, false, ["exit 1"], true],
  ]) {
    const f = restartFixture(shellStuck, hostStuck);
    const proc = {
      platform: "win32",
      pid: helperPid,
      env: { DSH_PURGE_RESTART: JSON.stringify({ pid: hostPid, execPath: exe, cwd: "C:\\DSH", killApp: true }) },
      kill: f.kill,
      exit: f.finish,
    };
    const processQuery = (command, args) => {
      assert.equal(command, "powershell.exe");
      assert.match(args.at(-1), /Get-CimInstance Win32_Process/);
      if (queryFails) throw Error("process query failed");
      return JSON.stringify(f.processes());
    };
    const spawn = (command, args) => {
      if (command === exe) {
        assert.deepEqual(args, ["--updated"]);
        f.trace.push("relaunch");
      }
      return { on() {}, unref() {} };
    };
    await assert.rejects(body(proc, { appendFileSync() {} }, path, processQuery, spawn,
      { now: f.getTime }, (fn, ms) => { f.advance(ms); fn(); }), error => error === f.exit);
    assert.deepEqual(f.trace, expected);
    assert.ok(f.live.has(otherInstallPid));
    assert.ok(f.live.has(unknownPathPid));
  }
});

test("#382 WScript restarts only the target installation in shell-first order", () => {
  const source = fs.readFileSync(new URL("../lib/desktop.js", import.meta.url), "utf8");
  const start = source.indexOf("function officialRestartScript(");
  const end = source.indexOf("\nfunction systemPromptFiles(", start);
  const buildScript = vm.compileFunction(source.slice(start, end) +
    "\nreturn officialRestartScript(exe, exe + '/resources/app.asar', '');",
    ["exe", "os", "path", "process", "jsString"]);
  const script = buildScript(exe, os, path, { pid: hostPid }, JSON.stringify);
  for (const [shellStuck, hostStuck, expected] of [
    [false, false, [shellPid, hostPid, "relaunch"]],
    [true, false, [shellPid, "exit 1"]],
    [false, true, [shellPid, hostPid, "exit 1"]],
  ]) {
    const f = restartFixture(shellStuck, hostStuck);
    const fileSystem = {
      FileExists: () => false,
      FolderExists: () => false,
      OpenTextFile: () => ({ WriteLine() {}, Close() {} }),
    };
    const shell = {
      Run(command) {
        if (command.startsWith("taskkill.exe ")) f.kill(Number(command.split(" ").at(-1)));
        else if (command === '"' + exe + '"') f.trace.push("relaunch");
        else assert.fail("unexpected command " + command);
      },
      Environment: () => ({ Remove() {} }),
    };
    const scope = {
      ActiveXObject: function (name) { return name.includes("FileSystemObject") ? fileSystem : shell; },
      GetObject: () => ({ ExecQuery: f.processes }),
      Enumerator: function (items) {
        let index = 0;
        this.item = () => items[index];
        this.atEnd = () => index === items.length;
        this.moveNext = () => { index++; };
      },
      Date: class extends Date {
        constructor() { super(f.getTime()); }
      },
      WScript: { Sleep: f.advance, Quit: f.finish },
    };
    if (shellStuck || hostStuck) assert.throws(() => vm.runInNewContext(script, scope), error => error === f.exit);
    else vm.runInNewContext(script, scope);
    assert.deepEqual(f.trace, expected);
    assert.ok(f.live.has(otherInstallPid));
    assert.ok(f.live.has(unknownPathPid));
  }
});

test("0.3.0-rc.1 waits for the native ready cookie and ignores late completion", async () => {
  const source = official.replace(/\t{3}else if \(message.type === "ready"\)[\s\S]*?\t{3}\}\);/, [
    '\t\t\telse if (message.type === "ready") this.#authentication.readyCookie().then((authenticationCookie) => {',
    '\t\t\t\tif (this.failureReported || this.stopping) return;',
    '\t\t\t\tthis.readyResolve({',
    '\t\t\t\t\turl: message.url,',
    '\t\t\t\t\tinjections: message.injections,',
    '\t\t\t\t\tauthenticationCookie',
    '\t\t\t\t});',
    '\t\t\t}, (error) => this.fail(error));',
  ].join("\n"));
  const fixed = applyReplacementsToText(source, patch);
  assert.ok(fixed.changed);
  assert.equal(applyReplacementsToText(fixed.text, patch).changed, false);
  const unknown = source.replace("authenticationCookie\n", "renamedCookie\n");
  assert.equal(applyReplacementsToText(unknown, patch).text, unknown);
  // Compile the fixture inside a class so the native private field stays private.
  const Host = vm.runInNewContext('(class { #authentication; start(child, auth) { this.child = child; this.#authentication = auth;\n' + fixed.text + '\n} })');
  for (const mode of ["ready", "stopped", "replaced", "error"]) {
    const child = new EventEmitter();
    const host = new Host();
    const calls = [];
    const cookie = {};
    host.stderr = "";
    host.fail = error => calls.push(error.message);
    host.readyResolve = value => calls.push(value.authenticationCookie);
    host.start(child, {readyCookie: async () => {
      if (mode === "error") throw new Error("cookie unavailable");
      return cookie;
    }});
    child.emit("message", {type:"ready", url:"fixture", injections:[]});
    assert.deepEqual(calls, []);
    if (mode === "stopped") host.stopping = true;
    if (mode === "replaced") host.child = new EventEmitter();
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(calls, mode === "ready" ? [cookie] : mode === "error" ? ["cookie unavailable"] : []);
  }
});
