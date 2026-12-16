import assert from "node:assert/strict";
import path from "node:path";
import fs from "node:fs";
import os from "node:os";
import { pathToFileURL } from "node:url";
import { test } from "node:test";
import { handoffOfficialInstaller } from "../lib/official-installer.mjs";
import { NEW_TOOL_PATCHES } from "../lib/patches/new-tools.mjs";
import { applyReplacementsToText } from "../lib/core/verify.mjs";
const patch = NEW_TOOL_PATCHES.find(item => item.id === 45);
const nativeCall = "\t\t\t\tthis.updater.quitAndInstall(true, true);";
const legacy = 'function dshPurgeHandoffDesktopUpdate(owner) {\n\towner.updater.quitAndInstall(true, true);\n}\nvar DesktopUpdateCoordinator = class {';
test("native, previously modified and CRLF call sites migrate once", () => {
  for (const original of [nativeCall, legacy + "\n" + nativeCall.replace("this.updater.quitAndInstall(true, true)", "dshPurgeHandoffDesktopUpdate(this)")]) {
    for (const input of [original, original.replaceAll("\n", "\r\n")]) {
      const first = applyReplacementsToText(input, patch);
      assert.equal(first.changed, true);
      assert.equal(first.text.includes("function dshPurgeHandoffDesktopUpdate(owner)"), false);
      assert.deepEqual(applyReplacementsToText(first.text, patch), { text: first.text, changed: false });
    }
  }
  assert.equal(applyReplacementsToText(nativeCall + "\n" + nativeCall, patch).hitMismatch.actual, 2);
});
test("both package names in both profiles can hand off, missing helper is reported before quitting", async t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "official-handoff-"));
  t.after(() => fs.rmSync(root, {recursive: true, force: true}));
  const fn = Object.getPrototypeOf(async function() {}).constructor("process", "join", "homedir", "existsSync", "app", applyReplacementsToText(nativeCall, patch).text);
  let quits = 0;
  const app = { quit() { quits++; } };
  const inputs = [{ platform: "win32", execPath: "/test/exe", env: {DSH_HOME: root} }, path.join, os.homedir, fs.existsSync, app];
  await assert.rejects(fn.call({}, ...inputs), /找不到官方安装器/);
  for (const profile of ["desktop", "web"]) {
    for (const pkg of ["dsh-purge-community", "dsh-purge"]) {
      const dir = path.join(root, "profiles", profile, "node_modules", pkg, "lib");
      const file = path.join(dir, "official-installer.mjs");
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(file, 'export async function handoffOfficialInstaller(owner, exe, home) { owner.seen = {exe,home,url:import.meta.url}; return true; }');
      const owner = {};
      await fn.call(owner, ...inputs);
      assert.deepEqual(owner.seen, {exe: "/test/exe",home: root,url:pathToFileURL(fs.realpathSync(file)).href});
      fs.unlinkSync(file);
    }
  }
  assert.equal(quits, 4);
});
test("reject stale or incomplete upstream installer metadata", async () => {
  const d = { file: path.resolve("setup.exe"), versionInfo: {version:"v1"}, fileInfo: {info:{sha512:"A".repeat(86)+"=="}} };
  const owner = {candidate:"v2", updater:{installerPath:d.file, downloadedUpdateHelper:d}};
  await assert.rejects(handoffOfficialInstaller(owner, "", ""), /SHA512/);
  d.versionInfo.version="v2";
  d.fileInfo.info.sha512="";
  await assert.rejects(handoffOfficialInstaller(owner, "", ""), /SHA512/);
});

test('missing or empty update helper stops before launch and names the affected file', async t => {
  const {verifyUpdateHelpers} = await import('../lib/official-installer.mjs');
  const root = fs.mkdtempSync(path.join(os.tmpdir(),'purge-update-'));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  const helper = path.join(root,'official-installer-launch.jsw');
  assert.throws(()=>verifyUpdateHelpers([helper]), /official-installer-launch\.jsw.*ENOENT/);
  fs.writeFileSync(helper,'');
  assert.throws(()=>verifyUpdateHelpers([helper]), /empty or non-regular/);
  fs.writeFileSync(helper,'fixture only');
  assert.doesNotThrow(()=>verifyUpdateHelpers([helper]));
});

test("#413 split or elevated upgrade refuses an unverified junction before quit", async t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(),"installer-link-"));
  t.after(() => fs.rmSync(root,{recursive:true,force:true}));
  const app = path.join(root,"resources/app");
  fs.mkdirSync(app,{recursive:true});
  const link = path.join(app,"runtime");
  fs.symlinkSync(root,link,process.platform==="win32"?"junction":"dir");
  const file = path.join(root,"update.exe");
  const downloadedUpdateHelper = {file,versionInfo:{version:"v2"},fileInfo:{info:{sha512:"A".repeat(86)+"=="}},packageFile:"split"};
  let quits=0;
  const owner={candidate:"v2",updater:{installerPath:file,downloadedUpdateHelper,quitAndInstall(){quits++;}}};
  const exe=path.join(root,"DeepSeek Harness.exe");
  await assert.rejects(handoffOfficialInstaller(owner,exe,root),/已阻止升级/);
  assert.equal(quits,0);
  assert(fs.lstatSync(link).isSymbolicLink());
  fs.unlinkSync(link);
  assert.equal(await handoffOfficialInstaller(owner,exe,root),false);
  assert.equal(quits,1);
});

test("#418 component junctions block handoff even without an app/runtime link", async t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "installer-cache-"));
  const resources = path.join(root, "resources");
  const deps = path.join(resources, "runtime/primary-runtime/dependencies");
  const cache = path.join(root, "home/dsh-runtimes/dsh-primary-runtime/dependencies");
  const links = [];
  t.after(() => {
    for (const link of links) if (fs.lstatSync(link, {throwIfNoEntry:false})?.isSymbolicLink()) fs.unlinkSync(link);
    fs.rmSync(root, {recursive:true, force:true});
  });
  fs.mkdirSync(deps, {recursive:true});
  const file = path.join(root, "update.exe");
  const download = {file, versionInfo:{version:"v2"}, fileInfo:{info:{sha512:"A".repeat(86)+"=="}}};
  let quits = 0;
  const owner = {candidate:"v2", updater:{installerPath:file, downloadedUpdateHelper:download, quitAndInstall(){ quits++; }}};
  const run = () => handoffOfficialInstaller(owner, path.join(root, "DeepSeek Harness.exe"), root);
  for (const name of ["node","pnpm"]) {
    const target = path.join(cache, name);
    fs.mkdirSync(target, {recursive:true});
    fs.writeFileSync(path.join(target,"sentinel"), "keep");
    const link = path.join(deps, name);
    fs.symlinkSync(target, link, process.platform === "win32" ? "junction" : "dir");
    links.push(link);
  }
  download.downloadedFileInfo = {isAdminRightsRequired:true};
  await assert.rejects(run(), /已阻止升级/);
  delete download.downloadedFileInfo;
  download.packageFile = "split";
  for (const link of links) {
    await assert.rejects(run(), err => err.message.includes("已阻止升级") && links.some(p => err.message.includes(p)));
    assert.equal(quits, 0);
    assert(fs.lstatSync(link).isSymbolicLink());
    assert.equal(fs.readFileSync(path.join(cache,path.basename(link),"sentinel"),"utf8"),"keep");
    fs.unlinkSync(link);
  }
  assert.equal(await run(), false);
  assert.equal(quits, 1);
});

test("#418 a fresh handoff must not reuse the previous release's cached runtime guard", async t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(),"warm-guard-"));
  const lib = path.join(root,"lib");
  const link = path.join(root,"resources/runtime/primary-runtime");
  t.after(() => {
    if (fs.lstatSync(link,{throwIfNoEntry:false})?.isSymbolicLink()) fs.unlinkSync(link);
    fs.rmSync(root,{recursive:true,force:true});
  });
  fs.mkdirSync(lib);
  fs.mkdirSync(path.dirname(link),{recursive:true});
  fs.symlinkSync(path.join(root,"missing"),link,process.platform==="win32"?"junction":"dir");
  const runtime = path.join(lib,"desktop-runtime.mjs");
  fs.writeFileSync(runtime,"export function prepareWindowsUpgrade() {}");
  const cached = await import(pathToFileURL(runtime).href);
  await import(pathToFileURL(runtime).href + "?guard=448"); // v1.8.2 loaded before the package update
  fs.cpSync(new URL("../lib/",import.meta.url),lib,{recursive:true});
  fs.writeFileSync(path.join(root,"package.json"),'{"type":"module"}');
  assert.equal(await import(pathToFileURL(runtime).href), cached);
  const {handoffOfficialInstaller:handoff} = await import(pathToFileURL(path.join(lib,"official-installer.mjs")).href);
  const file = path.join(root,"setup.exe");
  const download = {file, versionInfo:{version:"v2"}, fileInfo:{info:{sha512:"A".repeat(86)+"=="}}, packageFile:"split"};
  let quits = 0;
  const owner = {candidate:"v2",updater:{installerPath:file,downloadedUpdateHelper:download,quitAndInstall(){quits++;}}};
  await assert.rejects(handoff(owner,path.join(root,"DeepSeek Harness.exe"),root), /已阻止升级/);
  assert.equal(quits,0);
});

test("#473 distinguish a worker that never logged, a missing component and an existing log", async t => {
  const {handoffError} = await import("../lib/official-installer.mjs");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "installer-log-"));
  t.after(() => fs.rmSync(dir, {recursive:true, force:true}));
  const script = path.join(dir, "worker.ps1");
  const launcher = path.join(dir, "launcher.jsw");
  const log = path.join(dir, "result.jsonl");
  for (const file of [launcher, script]) fs.writeFileSync(file, "fixture");
  const report = () => handoffError("提前退出（1）", log, launcher, script).message;
  for (const empty of [false, true]) {
    if (empty) fs.writeFileSync(log, "");
    assert.match(report(), /提前退出（1）.*尚未写入日志.*执行策略.*官方签名安装器.*launcher.jsw.*worker.ps1/);
    assert.ok(!report().includes(log));
    assert.equal(fs.existsSync(log + ".confirmed"), false);
  }
  fs.writeFileSync(log, '{"phase":"checking"}\n');
  assert.ok(report().includes(log));
  assert.doesNotMatch(report(), /执行策略/);
  fs.unlinkSync(log);
  fs.mkdirSync(log);
  assert.match(report(), /日志无法读取.*非普通文件/);
  fs.unlinkSync(script);
  assert.throws(report, /组件缺失或不可读.*worker.ps1/);
  const source = fs.readFileSync(new URL("../lib/official-installer-launch.jsw", import.meta.url), "utf8");
  assert.doesNotMatch(source, /-ExecutionPolicy/i);
});
