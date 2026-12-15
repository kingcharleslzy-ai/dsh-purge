import { test } from "node:test";
import assert from "node:assert/strict";
import { diskFs } from "../lib/extract-asar.js";
const fs = diskFs();
import os from "node:os";
import path from "node:path";
import { hostLayoutEvidence } from "../lib/host-layout.js";
import { sealedAsarHandoff } from "../lib/core.js";

function fixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "purge layout "));
  const resources = path.join(root, "DeepSeek Harness.app/Contents/Resources");
  const host = path.join(resources, "app/dsh/node_modules/@deepseek-ai");
  fs.mkdirSync(host, { recursive: true });
  fs.writeFileSync(path.join(resources, "app.asar"), "original archive");
  return { root, resources, host, close: () => fs.rmSync(root, { recursive: true, force: true }) };
}

test("#19 identical disk layouts can have archive, directory or unknown process entry", () => {
  const f = fixture();
  try {
    const base = { execArgv: [], argv: ["node", "unrelated.mjs"] };
    const unknown = hostLayoutEvidence(f.host, base);
    assert.equal(unknown.disk.archive_exists, true);
    assert.equal(unknown.disk.unpacked_exists, true);
    assert.equal(unknown.state, "unknown_runtime");
    const archive = hostLayoutEvidence(f.host, { ...base, execArgv: ["--app-path=" + path.join(f.resources, "app.asar")] });
    assert.equal(archive.state, "archive_entry");
    const unpacked = hostLayoutEvidence(f.host, { ...base, argv: ["electron", path.join(f.host, "dsh-desktop-host/lib/index.js")] });
    assert.equal(unpacked.state, "unpacked_entry");
    assert.deepEqual(archive.disk, unpacked.disk);
    // Removing an archive does not update an already-running process's entry.
    fs.unlinkSync(path.join(f.resources, "app.asar"));
    const after = hostLayoutEvidence(f.host, { ...base, argv: ["electron", "--app-path", path.join(f.resources, "app.asar")] });
    assert.equal(after.disk.archive_exists, false); assert.equal(after.state, "archive_entry");
  } finally { f.close(); }
});

test("runtime from another installation is not target evidence; unrelated args never leak", () => {
  const f = fixture(), other = fixture();
  try {
    const result = hostLayoutEvidence(f.host, { execArgv: [], argv: ["node", "script.mjs", "--app-path=" + path.join(other.resources, "app"), "--token=private"] });
    assert.equal(result.state, "different_instance"); assert.equal(result.process.matches_target, false);
    assert(!JSON.stringify(result).includes("private"));
    const onlyArgument = hostLayoutEvidence(f.host, { execArgv: [], argv: ["node", "script.mjs", path.join(f.resources, "app.asar")] });
    assert.equal(onlyArgument.state, "unknown_runtime");
    const denied = hostLayoutEvidence(f.host, { execArgv: [], argv: [], reader: { statSync() { throw Object.assign(Error("denied"), { code: "EACCES" }); } } });
    assert.equal(denied.state, "unreadable"); assert.equal(denied.disk.archive_exists, null);
  } finally { f.close(); other.close(); }
});

test("#19 Web surface can skip the existing Desktop handoff despite an archive on disk (read-only reproduction)", () => {
  const f = fixture();
  try {
    const exe = path.join(f.root, "DeepSeek Harness.app/Contents/MacOS/DeepSeek Harness");
    fs.mkdirSync(path.dirname(exe), { recursive: true }); fs.writeFileSync(exe, "fixture");
    const archive = path.join(f.resources, "app.asar"), before = fs.statSync(archive);
    assert.equal(sealedAsarHandoff({ surface: "web", execPath: exe, resourcesPath: f.resources }), null);
    assert.equal(sealedAsarHandoff({ surface: "desktop", execPath: exe, resourcesPath: f.resources }).asar, archive);
    assert.equal(fs.readFileSync(archive, "utf8"), "original archive");
    assert.equal(fs.statSync(archive).mtimeMs, before.mtimeMs);
    assert(!fs.existsSync(archive + ".bak"));
  } finally { f.close(); }
});

test("packaged Electron --updated uses actual app path, never disk as runtime evidence", () => {
  const f = fixture(), other = fixture();
  try {
    const opts = {argv: ["electron", "--updated"], execArgv: []};
    assert.equal(hostLayoutEvidence(f.host, opts).state, "unknown_runtime");
    const result = hostLayoutEvidence(f.host, {...opts, appPath: path.join(f.resources, "app")});
    assert.equal(result.state, "unpacked_entry");
    assert.equal(result.process.source, "electron-app-path");
    assert.equal(hostLayoutEvidence(f.host, {...opts, appPath: path.join(other.resources, "app")}).state, "different_instance");
    assert.equal(hostLayoutEvidence(f.host, {...opts, appPath: path.join(f.resources, "app.asar")}).state, "archive_entry");
  } finally { f.close(); other.close(); }
});

test("#183 runtime directories are reported independently of the running entry", () => {
  const f = fixture();
  try {
    const opts = {platform: "win32", argv: ["electron", path.join(f.resources, "app", "index.js")], execArgv: []};
    const runtime = path.join(f.resources, "runtime");
    const pnpm = path.join(runtime, "primary-runtime/dependencies/pnpm/bin/pnpm.mjs");
    fs.mkdirSync(path.dirname(pnpm), {recursive: true});
    fs.writeFileSync(pnpm, "// retained");
    const partial = hostLayoutEvidence(f.host, opts);
    assert.equal(partial.state, "unpacked_entry");
    assert.deepEqual(partial.disk.runtime_cli_dirs, {"runtime/bin":"missing", "runtime/cli/bin":"missing"});
    assert.match(partial.note, /runtime\/cli\/bin 未找到/);
    fs.mkdirSync(path.join(runtime, "bin"));
    fs.mkdirSync(path.join(runtime, "cli/bin"), {recursive:true});
    const complete = hostLayoutEvidence(f.host, opts);
    assert.deepEqual(complete.disk.runtime_cli_dirs, {"runtime/bin":"present", "runtime/cli/bin":"present"});
    const denied = hostLayoutEvidence(f.host, {...opts, reader: {statSync(file) {
      if (file === path.join(runtime, "cli/bin")) throw Object.assign(Error("denied"), {code:"EACCES"});
      return fs.statSync(file);
    }}});
    assert.equal(denied.disk.runtime_cli_dirs["runtime/cli/bin"], "unreadable");
    assert.match(denied.note, /EACCES/);
    assert.equal(denied.state, "unpacked_entry");
    assert.equal(fs.readFileSync(pnpm,"utf8"), "// retained");
  } finally { f.close(); }
});

test('#413 Windows layout warns about a legacy junction without changing it',t=>{
  const f=fixture();
  t.after(f.close);
  const link=path.join(f.resources,'app/runtime');
  fs.mkdirSync(path.join(f.resources,'runtime'));
  fs.symlinkSync(path.join(f.resources,'runtime'),link,process.platform==='win32'?'junction':'dir');
  const result=hostLayoutEvidence(f.host,{platform:'win32',argv:[],execArgv:[]});
  assert.equal(result.disk.runtime_link,true);
  assert.match(result.note,/先重新应用/);
  assert(fs.lstatSync(link).isSymbolicLink());
});

test('#463 aliases identify the same physical install but a moved current link cannot select another one',async t=>{
  const {physicalResources,windowsDesktopPaths}=await import('../lib/windows-runtime-paths.mjs');
  const root=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'purge 桌面 ')));
  const current=path.join(root,'current');
  const link=process.platform==='win32'?'junction':'dir';
  const exe=dir=>path.join(dir,'DeepSeek Harness.exe');
  const resources=dir=>path.join(dir,'resources');
  const a=path.join(root,'0.3.0-rc.2'),b=path.join(root,'other');
  const redirect=path.join(root,'redirect');
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  for (const dir of [a,b]) {
    fs.mkdirSync(resources(dir),{recursive:true});
    fs.writeFileSync(exe(dir),'exe');
    fs.writeFileSync(path.join(resources(dir),'app.asar'),'unchanged');
  }
  fs.symlinkSync(a,current,link);
  const target=path.join(resources(a),'app.asar/dsh/node_modules/@deepseek-ai');
  const evidence=()=>hostLayoutEvidence(target,{platform:'win32',execArgv:[],argv:['electron','--app-path='+path.join(resources(current),'app.asar')]});
  assert.equal(evidence().state,'archive_entry');
  const pinned=windowsDesktopPaths(resources(a),exe(current));
  assert.deepEqual(pinned,windowsDesktopPaths(resources(current),exe(a)));
  assert.equal(path.relative(pinned.resources,resources(a)),'');
  assert.equal(path.relative(pinned.exe,exe(a)),'');
  fs.unlinkSync(current);
  assert.throws(()=>windowsDesktopPaths(resources(a),exe(current)),/ENOENT/);
  assert.equal(evidence().state,'unreadable');
  fs.symlinkSync(b,current,link);
  assert.throws(()=>windowsDesktopPaths(resources(a),exe(current)),/当前桌面与所选目标不一致/);
  assert.equal(evidence().state,'different_instance');
  assert.equal(path.relative(pinned.resources,resources(a)),'');
  fs.mkdirSync(redirect);
  fs.symlinkSync(resources(a),resources(redirect),link);
  assert.throws(()=>windowsDesktopPaths(resources(redirect),exe(a)),/独立目录/);
  assert.throws(()=>physicalResources(resources(a),{lstatSync:fs.lstatSync,realpathSync(){throw Error('EACCES');}}),/EACCES/);
  for(const dir of [a,b]) assert.equal(fs.readFileSync(path.join(resources(dir),'app.asar'),'utf8'),'unchanged');
});
