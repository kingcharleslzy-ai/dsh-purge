// Keep the importer alive across two real DSH CLI installs. No plugin is activated.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const root = process.env.PURGE_TEST_NPM_ROOT;
assert(root && fs.existsSync(path.join(root, ".purge-test-only")), "isolated npm host required");
const cli = path.join(root, "node_modules/@deepseek-ai/dsh/lib/bin.js");
const [baseline, candidate] = process.argv.slice(2).map(x => path.resolve(x));
assert.equal(createHash("sha256").update(fs.readFileSync(baseline)).digest("hex"),
  "a72948e4bec4a8428cc64112bbb82e25c7a6007be06f172d55153284ae9f017d");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "purge-import-"));
const home = path.join(tmp, "home");
const profile = path.join(home, "profiles/web");
const pkg = path.join(profile, "node_modules/dsh-purge-community");
const moduleUrl = file => pathToFileURL(path.join(pkg, "lib", file)).href;
const entries = ["index.js", "redteam/index.js", "presets-plugin.js", "redteam/store.js", "redteam/ui.js"];
const install = archive => execFileSync(process.execPath,
  [cli, "plugin", "--profile", "web", "add", archive], { cwd: tmp, timeout: 120000, stdio: "pipe" });
try {
  fs.mkdirSync(home);
  process.env.DSH_HOME = home;
  process.env.DSH_PROFILE = "web";
  process.env.DSH_SURFACE = "web";
  for (const key of ["DSH_BASE", "PURGE_DSH_CLI", "PURGE_PROFILE_DIR", "DSH_DESKTOP_INSTALL"])
    delete process.env[key];
  install(baseline);
  const patch = path.join(profile, "cordis.patch.yml");
  const before = fs.readFileSync(patch);
  // The store can load the old boundary without loading the main plugin.
  await import(moduleUrl("redteam/store.js"));
  const boundary = await import(moduleUrl("path-boundary.js"));
  const gate = await import(moduleUrl("apply-gate.js"));
  const oldWriters = await import(moduleUrl("atomic-files.js"));
  const oldFs = await import(moduleUrl("extract-asar.js"));
  assert.equal("atomicCopyFileNoReplace" in oldWriters, false);
  assert.equal(typeof oldFs.hostFs.promises.link, "undefined");
  assert.equal("resolveWithinRoots" in boundary, false);
  assert.equal("manualApplyProfileError" in gate, false);

  install(candidate);
  assert.deepEqual(fs.readFileSync(patch), before);
  // All files are on disk before any fresh import. Old URL jobs persist.
  for (const file of ["path-boundary.js", "retired-permissions.mjs", "apply-gate.js", "atomic-writers.js", ...entries]) {
    assert.deepEqual(fs.readFileSync(path.join(pkg, "lib", file)),
      fs.readFileSync(new URL("../../lib/" + file, import.meta.url)), file);
  }
  assert.equal(await import(moduleUrl("path-boundary.js")), boundary);
  assert.equal(await import(moduleUrl("apply-gate.js")), gate);
  assert.equal(await import(moduleUrl("atomic-files.js")), oldWriters);
  assert.equal(await import(moduleUrl("extract-asar.js")), oldFs);
  for (const file of entries) assert.equal(typeof (await import(moduleUrl(file))).apply, "function", file);
  const { atomicCopyFileNoReplace, atomicWriteFile } = await import(moduleUrl("atomic-writers.js"));
  const source = path.join(tmp, "fixture.txt"), copy = source + ".bak";
  fs.writeFileSync(source, "original");
  await atomicCopyFileNoReplace(source, copy);
  await assert.rejects(atomicCopyFileNoReplace(source, copy), {code: "EEXIST"});
  await assert.rejects(atomicWriteFile(source, "replacement", "utf8", {
    beforeRename() { throw Error("stale fixture"); },
  }), /stale fixture/);
  assert.equal(fs.readFileSync(source, "utf8"), "original");
  assert.deepEqual(fs.readFileSync(copy), fs.readFileSync(source));
  // A clean process must also see both public APIs, including actual containment.
  execFileSync(process.execPath, ["--input-type=module", "-e", `
    import assert from "node:assert/strict";
    import fs from "node:fs";
    import {resolveWithinRoots} from ${JSON.stringify(moduleUrl("path-boundary.js"))};
    import {manualApplyProfileError} from ${JSON.stringify(moduleUrl("apply-gate.js"))};
    const dir = process.env.DSH_HOME;
    assert.equal(resolveWithinRoots(dir, [dir]), fs.realpathSync(dir));
    assert.throws(() => resolveWithinRoots(process.cwd(), [dir]), /outside allowed roots/);
    assert.match(manualApplyProfileError({surface:"desktop", dsh_home:dir}), /已阻止/);
    for (const url of ${JSON.stringify(entries.map(moduleUrl))}) assert.equal(typeof (await import(url)).apply, "function");
  `], { cwd: tmp, timeout: 60000 });
  console.log("PASS: 1.7.26 to candidate, warm and cold imports, original profile preserved");
} finally {
  fs.rmSync(tmp, {recursive:true, force:true, maxRetries:3});
}
