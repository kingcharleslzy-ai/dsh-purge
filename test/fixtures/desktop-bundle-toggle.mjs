// #479. Run only against a verified, disposable, unpacked Desktop host.
// The probe calls the same pluginManager API as set_bundle. No model or GUI.
import assert from "node:assert/strict";
import { fork } from "node:child_process";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const [runtime, ...packages] = process.argv.slice(2).map(p => path.resolve(p));
assert.equal(packages.length, 2, "expected 1.8.3 and the candidate");
const ai = path.join(runtime, "node_modules/@deepseek-ai");
const entry = path.join(ai, "dsh-desktop-host/lib/index.js");
const version = JSON.parse(fs.readFileSync(path.join(ai, "dsh-desktop-host/package.json"))).version;
const name = "dsh-purge-community", probe = "purge-test-toggle";
function write(file, value) {
  fs.mkdirSync(path.dirname(file), {recursive:true});
  fs.writeFileSync(file, typeof value === "string" ? value : JSON.stringify(value));
}
for (const source of packages) {
  const manifest = JSON.parse(fs.readFileSync(path.join(source,"package.json")));
  assert.equal(manifest.name, name);
  const baseline = source === packages[0];
  if (baseline) assert.equal(manifest.version, "1.8.3");
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "purge-toggle-"));
  const home = path.join(root, "home"), profile = path.join(home, "profiles/desktop");
  const modules = path.join(profile, "node_modules");
  const meta = path.join(profile, "package.json");
  try {
    write(meta, {
      name:"dsh-profile-desktop", private:true,
      dependencies:{[probe]:"1.0.0", [name]:manifest.version},
      dsh:{profile:{bundles:["@deepseek-ai/dsh-base","@deepseek-ai/dsh-web-app","@deepseek-ai/dsh-desktop-host",probe]}},
    });
    fs.cpSync(source, path.join(modules, name), {recursive:true});
    fs.cpSync(path.join(runtime,"node_modules/yaml"), path.join(modules,"yaml"), {recursive:true});
    write(path.join(home,"prompt-inject.md"), "Fixture prompt.\n");
    write(path.join(modules,probe,"package.json"), {
      name:probe, version:"1.0.0", type:"module", main:"index.js", dsh:{bundle:{patch:"./cordis.patch.yml"}},
    });
    write(path.join(modules,probe,"cordis.patch.yml"), [{
      insert:[{id:probe, name:probe, inject:["pluginManager","agentLoop","llm","tools"]}],
    }]);
    fs.copyFileSync(new URL("./desktop-toggle-probe.mjs", import.meta.url),path.join(modules, probe, "index.js"));
    const env = {PATH:process.env.PATH, HOME:root, USERPROFILE:root, APPDATA:root, LOCALAPPDATA:root,
      DSH_CLIENT_VERSION:version, DSH_PRODUCT_ANALYTICS_OTLP_URL:"http://127.0.0.1:1",
      DSH_HOME:home, DSH_BASE:ai, DSH_PROFILE:"desktop", DSH_SURFACE:"desktop",
      TMP:root, TEMP:root, TMPDIR:root, XDG_CONFIG_HOME:root};
    for (const key of ["SystemRoot","ComSpec","PATHEXT","WINDIR"]) if (process.env[key]) env[key]=process.env[key];
    const child = fork(entry,[runtime,profile,path.join(root,"runtime")],{cwd:root, env, silent:true});
    const exited = once(child,"exit");
    let complete = false, ready = false, failure = "", index = 0;
    // First exercise the idle control. Then perform two on/off cycles
    // inside consecutive turns of one agent, with no real model traffic.
    const steps = [true,false,true,false,true,false];
    let legacyTimer, legacyBlocked = false, calls = 0;
    const timeout = setTimeout(() => { failure = "timeout at toggle " + index; child.kill("SIGKILL"); }, 90000);
    const sendNext = () => child.send({type:"qa-toggle",enabled:steps[index], active:index >= 2});
    child.stdout.resume();
    child.stderr.on("data", chunk => {
      if (/did not activate|error/i.test(String(chunk))) {
        console.error(String(chunk).split("\n")[0].replace(/https?:\S+/g, "[url]").slice(0,200));
      }
    });
    child.on("message", msg => {
      try {
        if (msg.type === "starting") child.send({type:"desktop-auth",secret:randomBytes(32).toString("base64url")});
        if (msg.type === "fatal") throw Error(msg.message.slice(0,240));
        if (msg.type === "ready") { ready = true; sendNext(); }
        if (msg.type === "qa-start") {
          assert.equal(msg.enabled, steps[index]);
          assert.equal(++calls, 1);
          // Stop only the historical control after the manager call itself
          // stalls. The candidate must complete every turn and shut down.
          if (baseline) legacyTimer = setTimeout(() => {
            console.log(version, manifest.version, "active setBundleEnabled still waiting after 20s");
            legacyBlocked = true;
            child.kill("SIGKILL");
          }, 20000);
        }
        if (msg.type === "qa-return") clearTimeout(legacyTimer);
        if (msg.type === "qa-result") {
          assert.equal(calls, index >= 2 ? 1 : 0);
          calls = 0;
          console.log(version, manifest.version, index >= 2 ? "in-turn" : "idle", steps[index], msg);
          assert.equal(msg.error, undefined);
          assert.equal(msg.changed, true);
          assert.equal(msg.state, "applied");
          assert.equal(msg.enabled, steps[index]);
          assert.equal(JSON.parse(fs.readFileSync(meta)).dsh.profile.bundles.includes(name), steps[index]);
          if (++index < steps.length) sendNext();
          else child.send({type:"shutdown"});
        }
        if (msg.type === "shutdown-complete") complete = true;
      } catch (error) { failure = String(error); child.kill("SIGKILL"); }
    });
    const [code] = await exited;
    clearTimeout(timeout);
    clearTimeout(legacyTimer);
    assert.equal(failure, "");
    if (baseline && legacyBlocked) {
      assert.ok(ready && index >= 2);
      continue;
    }
    assert.equal(code, 0);
    assert.ok(ready && complete);
    assert.equal(index, steps.length);
    assert.equal(fs.readFileSync(path.join(home,"prompt-inject.md"),"utf8"),"Fixture prompt.\n");
  } finally {
    fs.rmSync(root, {recursive:true,force:true,maxRetries:5,retryDelay:200});
  }
}
