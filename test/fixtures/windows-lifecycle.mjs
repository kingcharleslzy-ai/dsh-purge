// Exercise only a disposable signed Desktop, never a discovered local install.
import assert from "node:assert/strict";
import {execFileSync, fork} from "node:child_process";
import {createHash, randomBytes} from "node:crypto";
import {once} from "node:events";
import fs from "node:fs";
import path from "node:path";
import {setTimeout as delay} from "node:timers/promises";
import {fileURLToPath, pathToFileURL} from "node:url";

assert.equal(process.platform, "win32");
const [stage, folder, archive] = process.argv.slice(2);
const root = fs.realpathSync(folder);
assert.match(path.basename(root), /^same-path-[a-f0-9-]{36}$/);
assert.equal(path.relative(fs.realpathSync(process.env.TEMP), path.dirname(root)), "");
const home = path.join(root, "profile"), profile = path.join(home, "profiles/desktop");
const host = path.join(root, "DSH"), exe = path.join(host, "DeepSeek Harness.exe");
const resources = path.join(host, "resources"), asar = path.join(resources, "app.asar");
const candidate = path.resolve(archive), base = path.join(root, "baseline.tgz");
const name = "dsh-purge-community", installed = path.join(profile, "node_modules", name);
const pkg = path.join(root, "package"), meta = path.join(profile, "package.json");
const config = path.join(profile, "cordis.patch.yml");
const prompt = path.join(home, "prompt-inject.md"), skill = path.join(home, "skills/local/SKILL.md");
const other = path.join(home, "other-plugin/settings.json");
const json = file => JSON.parse(fs.readFileSync(file, "utf8"));
const digest = file => createHash("sha256").update(fs.readFileSync(file)).digest("hex");
const version = json(new URL("../../package.json", import.meta.url)).version;
const write = (file, value) => {
  fs.mkdirSync(path.dirname(file), {recursive:true});
  fs.writeFileSync(file, typeof value === "string" ? value : JSON.stringify(value));
};
const bundles = ["@deepseek-ai/dsh-base","@deepseek-ai/dsh-web-app"];
const env = {ELECTRON_RUN_AS_NODE:"1", CI:"1", DSH_HOME:home, DSH_PROFILE:"desktop", DSH_SURFACE:"desktop",
  DSH_PRODUCT_ANALYTICS_OTLP_URL:"http://127.0.0.1:1", DSH_DESKTOP_INSTALL:path.join(root,"moved"),
  HOME:home, USERPROFILE:home, LOCALAPPDATA:path.join(home,"local"), APPDATA:path.join(home,"roam"), XDG_CONFIG_HOME:home};
for (const key of ["PATH","SystemRoot","ComSpec","PATHEXT","WINDIR","TEMP","TMP"]) env[key]=process.env[key];
const preview = stage === "preview" || stage === "install-preview";
if (!preview)
  assert.equal(digest(base),"5091178809d4e0527ef0caeaa06b263265d87c92491607dc3f9e9e65ca2c7709");
const protectedFiles = [prompt, skill, other, config];
const preserved = () => protectedFiles.map(digest);
const ai = layout => path.join(resources,layout,"dsh/node_modules/@deepseek-ai");
const library = file => import(pathToFileURL(path.join(pkg, "lib", file)));
async function install() {
  assert(process.versions.electron);
  assert.equal(path.relative(process.execPath, exe), "");
  assert.equal(path.relative(process.env.DSH_HOME,home), "");
  const {Maintenance} = await library("community.js");
  const options = {home, profile, aiBase:ai("app.asar"), root:installed};
  const manager = new Maintenance(options);
  if (preview) {
    await manager.install(candidate, {version});
    assert.deepEqual(json(meta).dsh.profile.bundles,[...bundles,name]);
    return;
  }
  const {installForkRelease} = await library("update.js");
  await manager.install(base);
  const installedVersion = () => json(path.join(installed,"package.json")).version;
  assert.equal(installedVersion(),"1.8.17");
  const original = () => [meta,path.join(profile,"pnpm-lock.yaml"),path.join(installed,"lib/index.js"),...protectedFiles].map(digest);
  const before = original();
  const upgrade = owner => installForkRelease({}, {
    listReleases:async()=>({rows:[{version,ref:"v"+version,latest:true}]}),
    installSites:()=>[{profile:"desktop",profileDir:profile,dir:installed}],
    createManager:()=>owner, prepareRelease:async()=>candidate,
  });
  let interrupted = false;
  const failed = await upgrade(new Maintenance({...options, verifier:async()=>{
    assert.equal(installedVersion(),version);
    interrupted = true;
    throw Error("controlled post-write failure");
  }}));
  assert(interrupted, JSON.stringify(failed.errors));
  assert.equal(failed.ok,false);
  assert.match(failed.targets[0].rollback,/已恢复/);
  assert.deepEqual(original(),before);
  const result = await upgrade(manager);
  assert.equal(result.ok,true,JSON.stringify(result.errors));
  assert.equal(installedVersion(),version);
  assert.deepEqual(json(meta).dsh.profile.bundles,[...bundles,name]);
  const rollback = await manager.rollback(result.targets[0].backupId);
  assert.equal(rollback.ok,true);
  assert.equal(installedVersion(),"1.8.17");
  assert.deepEqual(preserved(),before.slice(3));
  const retried = await upgrade(manager);
  assert.equal(retried.ok,true,JSON.stringify(retried.errors));
  assert.equal(installedVersion(),version);
  assert.deepEqual(json(meta).dsh.profile.bundles,[...bundles,name]);
  console.log("Verified CLI install, interrupted upgrade recovery, rollback and re-upgrade",version);
}
if (stage === "install" || stage === "install-preview") {
  await install();
} else {
  assert(["before","upgrade","after","preview"].includes(stage));
  const initial = stage === "before" || preview, final = stage === "after" || preview;
  const desktop = process.argv[5];
  assert(desktop);
  env.DSH_CLIENT_VERSION = desktop;
  if (initial) {
    assert(!fs.existsSync(meta));
    execFileSync("tar.exe",["-xzf",candidate,"-C",root]);
    assert.equal(json(path.join(pkg,"package.json")).version,version);
    assert.equal(digest(path.join(pkg,"lib/official-installer.exe")),json(path.join(pkg,"lib/official-installer.json")).sha256);
    write(meta,{name:"dsh-profile-desktop",private:true,dependencies:{},dsh:{profile:{bundles}}});
    write(path.join(profile,"pnpm-workspace.yaml"),"packages:\n  - .\n\nnodeLinker: hoisted\nautoInstallPeers: false\n");
    write(config,"# personal configuration\n[]\n");
    write(prompt,"Keep this ordinary prompt.\n");
    write(skill,"Local skill\n");
    write(other,{enabled:true});
    write(path.join(root,"expected.json"),preserved());
    execFileSync(exe,["--expose-internals",fileURLToPath(import.meta.url),preview ? "install-preview" : "install",root,candidate],{
      env:{...env,DSH_BASE:ai("app.asar")}, cwd:root, stdio:"inherit",timeout:360000, windowsHide:true,
    });
  }
  const expected = json(path.join(root,"expected.json"));
  const verifyFiles = () => {
    assert.deepEqual(preserved(),expected);
    for (const file of ["package.json","lib/index.js","lib/official-installer.exe","lib/official-installer.json","lib/windows-asar-handoff.js"])
      assert.equal(digest(path.join(installed,file)),digest(path.join(pkg,file)),file);
  };
  verifyFiles();
  const source = digest(asar);
  assert.equal(json(path.join(installed,"package.json")).version,version);
  async function session(layout, run) {
    const runtime = path.join(resources,layout,"dsh");
    const entry = path.join(ai(layout),"dsh-desktop-host/lib/index.js");
    const secret = randomBytes(32).toString("base64url");
    const child = fork(entry,[runtime,profile,path.join(resources,"runtime/primary-runtime")],{
      cwd:root,execPath:exe, execArgv:["--expose-internals"], windowsHide:true, silent:true,
      env:{...env,DSH_BASE:ai(layout)},
    });
    const exited = once(child,"exit");
    const timeout = setTimeout(()=>child.kill(),360000);
    child.stdout.resume();
    let errors = "";
    child.stderr.on("data",data=>{errors=(errors+data).slice(-1800);});
    let ended = false;
    try {
      const url = await new Promise((resolve,reject)=>{
        child.on("error",reject);
        child.on("exit",code=>reject(Error("Desktop stopped before ready "+code+" "+errors)));
        child.on("message",msg=>{
          if (msg.type === "starting") child.send({type:"desktop-auth",secret});
          if (msg.type === "fatal") reject(Error(msg.message));
          if (msg.type === "ready") resolve(new URL(msg.url));
          if (msg.type === "shutdown-complete") ended=true;
        });
      });
      assert.equal(url.hostname,"127.0.0.1");
      // rc.5 supplies a one-use launch URL. rc.4 authenticates over IPC.
      let cookie = "dsh-desktop-session="+secret;
      if (url.search) {
        const login = await fetch(url, {redirect:"manual",signal:AbortSignal.timeout(10000)});
        assert.equal(login.status,303);
        cookie = login.headers.get("set-cookie")?.split(";")[0];
        assert(cookie,"Desktop did not issue a session");
      }
      const request = async (route,body) => {
        const response = await fetch(new URL("/dsh-purge/"+route,url),{
          method:body ? "POST" : "GET",body:body && JSON.stringify(body),redirect:"error",signal:AbortSignal.timeout(240000),
          headers:{cookie,origin:url.origin,"content-type":"application/json"},
        });
        const text = await response.text();
        assert.equal(response.status,200,route+" "+response.status+" "+text.slice(0,350)+" "+errors);
        return JSON.parse(text);
      };
      const status = await request("status");
      assert.equal(status.plugin_version,version);
      assert.equal(status.runtime_evidence.loaded.pid,child.pid);
      assert.equal(status.host_layout.process.matches_target,true,JSON.stringify(status.host_layout));
      assert.equal(status.host_layout.state,layout === "app" ? "unpacked_entry" : "archive_entry");
      // Status inspects the physical app when both trees exist after an upgrade.
      // The live process entry above must still identify the new archive.
      const disk = layout === "app.asar" && fs.existsSync(ai("app")) ? "app" : layout;
      assert.equal(path.relative(status.ai_base,ai(disk)),"");
      await run(request,status);
      return status.runtime_evidence.loaded;
    } finally {
      if (child.connected) child.send({type:"shutdown"});
      const [code] = await exited;
      clearTimeout(timeout);
      assert.equal(code,0,errors);
      assert(ended,"No clean shutdown acknowledgement");
    }
  }
  const {readWindowsAsarHandoff} = await library("windows-asar-handoff.js");
  const handoff = () => readWindowsAsarHandoff(asar, {strict:true});
  const diagnostic = state => JSON.stringify({phase:state?.phase, error:state?.error});
  const waitFor = async phase => {
    for (let i=0;i<180;i++) {
      const state = handoff();
      assert(state, "Missing Windows handoff state");
      if (state.phase === phase) return state;
      assert(!["expired","failed","helper_stopped"].includes(state.phase),diagnostic(state));
      await delay(250);
    }
    throw Error("Timeout waiting for "+phase+" "+diagnostic(handoff()));
  };
  const previous = await session("app.asar",async (request,status)=>{
    assert.notEqual(status.runtime_evidence.host_patches.state,"loaded_observed");
    if (final) {
      // #657: run the packaged, short-lived CLI under the selected Electron.
      // The test must not keep the launcher alive or poll on its behalf.
      const message = execFileSync(exe,[path.join(installed,"bin/community.js"),"apply"],{
        env:{...env,DSH_BASE:ai("app.asar")},cwd:root,windowsHide:true,timeout:240000,encoding:"utf8",
      });
      assert.match(message,/Handoff acknowledged/);
      assert.doesNotMatch(message,/All done/);
    } else {
      const applied = await request("apply",{});
      assert.equal(applied.complete,true,JSON.stringify([applied.failed_items,applied.resume_errors,applied.cli_repair]));
      assert.equal(applied.manualQuit,true);
      assert.equal(applied.handoff?.phase,"waiting_for_quit");
    }
    const ready = handoff();
    assert.equal(ready?.phase,"waiting_for_quit",diagnostic(ready));
    assert.equal(ready.archive_sha256.toLowerCase(),source);
    assert.equal(digest(asar),source);
    console.log(desktop,final ? "CLI" : "panel","acknowledged before quit");
  });
  const swapped = await waitFor("complete");
  assert.equal(digest(swapped.backup),source);
  assert(!fs.existsSync(asar));
  const current = await session("app",async(request,status)=>{
    for (let i=0;i<24 && status.runtime_evidence.host_patches.state!=="loaded_observed";i++) {
      await delay(500);
      status=await request("status");
    }
    assert.equal(status.runtime_evidence.host_patches.state,"loaded_observed",JSON.stringify(status.runtime_evidence));
    assert.equal(json(path.join(ai("app"),"dsh-desktop-host/package.json")).version,desktop);
    assert.equal(status.patches_pending,0);
    assert(status.patches_applied>0);
    assert.equal(status.asar_still_sealed,false);
    assert.equal(status.runtime_evidence.applied.pid,status.runtime_evidence.loaded.pid);
    console.log(desktop,"unpacked host loaded",status.patches_applied);
    if (final) {
      const again = await request("apply",{});
      assert.equal(again.complete,true);
      assert.equal(again.manualQuit,false);
      assert.equal((await request("pause",{})).ok,true);
      assert.equal((await request("lifecycle")).paused,true);
    }
  });
  assert.notEqual(current.pid,previous.pid);
  assert.notEqual(current.started_at,previous.started_at);
  if (final) {
    await session("app",async(request,status)=>{
      assert.equal(status.paused,true);
      const resumed = await request("apply",{resume:true});
      assert.equal(resumed.resumed,true);
      assert.equal(resumed.complete,true);
    });
    await session("app",async(request,status)=>{
      assert.equal(status.paused,false);
      assert.equal(status.patches_pending,0);
      assert.equal((await request("revert",{})).ok,true);
    });
  }
  verifyFiles();
  if (!final) {
    (await library("desktop-runtime.mjs")).prepareWindowsUpgrade(resources);
  } else {
    // Use the official CLI in the restored Desktop. No filesystem uninstall.
    const {resolveDshCli} = await library("instance.js");
    const cli = resolveDshCli({aiBase:ai("app"), execPath:exe, env});
    assert.equal(path.relative(cli.command,exe),"");
    execFileSync(exe,[...cli.args,"plugin","--profile","desktop","remove",name],{
      cwd:profile,env:{...env,...cli.env,DSH_BASE:ai("app")},timeout:180000,windowsHide:true,
    });
    assert(!fs.existsSync(installed));
    assert.deepEqual(json(meta).dsh.profile.bundles,bundles);
    assert.deepEqual(preserved(),expected);
  }
  console.log("PASS",stage,desktop,"candidate SHA256",digest(candidate));
}
