import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  detectDrift,
  driftMessage,
  loadedRuntimeVersion,
  readPluginVersion,
  runtimeVersionDrift,
} from "../lib/runtime-drift.mjs";

const pkg = JSON.parse(
  fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "package.json"), "utf8"),
);

test("detectDrift reports the disk version newer than the loaded one", () => {
  assert.deepEqual(detectDrift("1.9.1", "1.9.2"), { running: "1.9.1", installed: "1.9.2" });
});

test("detectDrift is quiet when the process runs the version on disk", () => {
  assert.equal(detectDrift("1.9.2", "1.9.2"), null);
});

test("detectDrift ignores unknown versions instead of blocking apply", () => {
  assert.equal(detectDrift("", "1.9.2"), null);
  assert.equal(detectDrift("1.9.2", ""), null);
  assert.equal(detectDrift("", ""), null);
  assert.equal(detectDrift(undefined, undefined), null);
});

test("the loaded runtime version is the packaged version", () => {
  assert.ok(pkg.version, "package.json carries a version");
  assert.equal(readPluginVersion(), pkg.version);
  assert.equal(loadedRuntimeVersion(), pkg.version);
});

test("a fresh checkout reports no drift", () => {
  assert.equal(runtimeVersionDrift(), null);
});

test("driftMessage names both versions and the remedy", () => {
  const text = driftMessage({ running: "1.9.1", installed: "1.9.2" });
  assert.match(text, /1\.9\.1/);
  assert.match(text, /1\.9\.2/);
  assert.match(text, /重新启动/);
});

test("driftMessage tolerates a missing running version", () => {
  const text = driftMessage({ running: "", installed: "1.9.2" });
  assert.match(text, /1\.9\.2/);
  assert.doesNotMatch(text, /undefined/);
});
