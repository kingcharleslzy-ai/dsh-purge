import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { buildRuntimeEvidence, manualApplyStampPhase, manualApplyNeedsFullQuit, processStartedAt } from "../lib/runtime-evidence.js";
import { createProbe, readProbe, recordProbeEcho, observeProbeStream } from "../lib/probe.js";
import { allPatchesReady, readAppliedStamp, verifyBoot, markPatchesApplied, pluginVersion } from "../lib/reapply.js";
import { installedVersion, runningVersion } from "../lib/update.js";

const started = "2026-12-18T00:00:00.000Z";
test("runtime evidence distinguishes disk stamp from verified boot/loaded evidence", () => {
  const legacy = buildRuntimeEvidence({ stamp: { version: "1.8.13", sha: "x", at: "2026-12-18T00:01:00.000Z" }, loadedVersion: "1.8.13", pid: 5, startedAt: started });
  assert.equal(legacy.host_patches.state, "legacy_unverified");
  const pending = buildRuntimeEvidence({ stamp: { version: "1.8.13", sha: "x", phase: "pending-reload", pid: 5, process_started_at: started }, loadedVersion: "1.8.13", pid: 5, startedAt: started });
  assert.equal(pending.host_patches.state, "pending_reload");
  const hotReload = buildRuntimeEvidence({ stamp: pending.applied, loadedVersion: "1.8.14", pid: 5, startedAt: started });
  assert.equal(hotReload.host_patches.state, "pending_reload");
  const loaded = buildRuntimeEvidence({ stamp: { version: "1.8.13", sha: "x", phase: "boot-verified", pid: 9, process_started_at: started }, loadedVersion: "1.8.13", pid: 9, startedAt: started });
  assert.equal(loaded.host_patches.state, "loaded_observed");
  const stale = buildRuntimeEvidence({ stamp: { version: "1.8.13", sha: "x", phase: "boot-verified", pid: 8, process_started_at: started }, loadedVersion: "1.8.13", pid: 9, startedAt: started });
  assert.equal(stale.host_patches.state, "stale_record");
  const reused = buildRuntimeEvidence({ stamp: { version: "1.8.13", sha: "x", phase: "boot-verified", pid: 9, process_started_at: "2026-12-17T00:00:00.000Z" }, loadedVersion: "1.8.13", pid: 9, startedAt: started });
  assert.equal(reused.host_patches.state, "stale_record");
  const mismatch = buildRuntimeEvidence({ stamp: { version: "1.8.12", sha: "x", phase: "boot-verified", pid: 9, process_started_at: started }, loadedVersion: "1.8.13", pid: 9, startedAt: started });
  assert.equal(mismatch.host_patches.state, "version_mismatch");
  const other = buildRuntimeEvidence({ stamp: { version: "1.8.13", sha: "x", phase: "pending-reload", pid: 5, process_started_at: started }, loadedVersion: "1.8.13", pid: 6, startedAt: started });
  assert.equal(other.host_patches.state, "unconfirmed_after_reload");
  const renewed = buildRuntimeEvidence({ stamp: { version: "1.8.13", sha: "x", phase: "stamp-renewed", pid: 5, process_started_at: started }, loadedVersion: "1.8.13", pid: 6, startedAt: started });
  assert.equal(renewed.host_patches.state, "stamp_renewed");
});

test("runtime evidence requires observed probe echo and reports waiting", () => {
  const none = buildRuntimeEvidence({ loadedVersion: "1.8.13", startedAt: started });
  assert.equal(none.probe.state, "none");
  const wait = buildRuntimeEvidence({ loadedVersion: "1.8.13", startedAt: started, probe: { nonce: "purge-abc", at: 1 } });
  assert.equal(wait.probe.state, "waiting");
  const echo = buildRuntimeEvidence({ loadedVersion: "1.8.13", startedAt: started, probe: { nonce: "purge-abc", at: 1, echoed_at: "2026-12-18T00:02:00.000Z" } });
  assert.equal(echo.probe.state, "echoed");
});

test("probe observer records exact echo across chunk split without dropping chunks", async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "purge-runtime-evidence-"));
  try {
    const p = createProbe(home);
    assert.equal(readProbe(home).echoed_at, undefined);
    async function* source() {
      yield { type: "reasoning-delta", text: `noise [${p.nonce}]` };
      yield { type: "text-delta", text: "reply before [" + p.nonce.slice(0, -2) };
      yield { type: "text-delta", text: p.nonce.slice(-2) + "] tail" };
    }
    const chunks = [];
    for await (const chunk of observeProbeStream(source, home)) chunks.push(chunk);
    assert.equal(chunks.length, 3);
    assert.match(readProbe(home).echoed_at, /^\d{4}-\d\d-\d\dT/);
    assert.equal(recordProbeEcho("purge-wrong", home), false);
    assert.equal(recordProbeEcho(p.nonce, home), true);
  } finally { fs.rmSync(home, { recursive: true, force: true }); }
});

test("processStartedAt is an ISO time derived from uptime", () => {
  assert.equal(processStartedAt(100000, 10), new Date(90000).toISOString());
});

test("manual apply only marks pending reload when a reload is really needed", () => {
  const verified = { version: "1.8.13", sha: "x", phase: "boot-verified", pid: 5, process_started_at: started };
  const decide = options => manualApplyStampPhase({ runningVersion: "1.8.13", installedVersion: "1.8.13", ...options });
  assert.equal(decide({ shouldRestart: true, prior: verified, version: "1.8.13", pid: 5, startedAt: started }), "pending-reload");
  assert.equal(decide({ shouldRestart: false, prior: verified, version: "1.8.13", pid: 5, startedAt: started }), "boot-verified");
  assert.equal(decide({ shouldRestart: false, prior: verified, version: "1.8.13", pid: 6, startedAt: started }), null);
  assert.equal(decide({ shouldRestart: false, prior: { ...verified, phase: "legacy" }, version: "1.8.13", pid: 5, startedAt: started }), null);
  assert.equal(decide({ shouldRestart: false, prior: { ...verified, version: "1.8.12" }, version: "1.8.13", pid: 6, startedAt: started }), "stamp-renewed");
  assert.equal(decide({ shouldRestart: false, prior: null, version: "1.8.13", pid: 6, startedAt: started }), null);
});

test("renewal preserves restart evidence and requires matching running and installed versions", () => {
  const prior = { version: "1.8.12", phase: "pending-reload", pid: 5, process_started_at: started };
  const args = { prior, version: "1.8.13", runningVersion: "1.8.13", installedVersion: "1.8.13", pid: 5, startedAt: started };
  assert.equal(manualApplyStampPhase(args), null);
  assert.equal(manualApplyStampPhase({ ...args, pid: 6 }), "stamp-renewed");
  assert.equal(manualApplyStampPhase({ ...args, prior: { ...prior, process_started_at: "2026-12-17T00:00:00.000Z" } }), "stamp-renewed");
  const stale = { ...args, prior: { ...prior, phase: "boot-verified" } };
  assert.equal(manualApplyStampPhase({ ...stale, runningVersion: "1.8.12" }), null);
  assert.equal(manualApplyStampPhase({ ...stale, installedVersion: "1.8.14" }), null);
  assert.equal(manualApplyStampPhase({ ...stale, installedVersion: "" }), null);
  assert.equal(manualApplyStampPhase({ ...stale, runningVersion: "", shouldRestart: true }), "pending-reload");
});

test("matching profile version renews a stale real stamp without claiming boot verification", () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "purge-stamp-profile-"));
  const oldHome = process.env.DSH_HOME, oldProfile = process.env.PURGE_PROFILE_DIR;
  try {
    process.env.DSH_HOME = home;
    const profile = path.join(home, "profiles", "desktop");
    process.env.PURGE_PROFILE_DIR = profile;
    const pkgDir = path.join(profile, "node_modules", "dsh-purge-community");
    fs.mkdirSync(pkgDir, { recursive: true });
    fs.writeFileSync(path.join(profile, "package.json"), "{}");
    fs.writeFileSync(path.join(pkgDir, "package.json"), JSON.stringify({ name: "dsh-purge-community", version: runningVersion() }));
    const stampDir = path.join(home, "dsh-purge");
    fs.mkdirSync(stampDir, { recursive: true });
    fs.writeFileSync(path.join(stampDir, "applied.json"), JSON.stringify({ version: "0.0.1", phase: "boot-verified", pid: 1 }));
    const phase = manualApplyStampPhase({ prior: readAppliedStamp(), version: pluginVersion(), runningVersion: runningVersion(), installedVersion: installedVersion(home) });
    assert.equal(phase, "stamp-renewed");
    markPatchesApplied(undefined, { phase });
    const stamp = readAppliedStamp();
    assert.equal(stamp.version, runningVersion());
    assert.equal(stamp.phase, "stamp-renewed");
    assert.equal(buildRuntimeEvidence({ stamp, loadedVersion: runningVersion() }).host_patches.state, "stamp_renewed");
    assert.equal(verifyBoot({ strict: true, desktop: false }), false);
    assert.deepEqual(readAppliedStamp(), stamp);
    fs.writeFileSync(path.join(stampDir, "applied.json"), JSON.stringify({ ...stamp, pid: process.pid + 1 }));
    assert.equal(verifyBoot({ strict: true, desktop: false }), true);
    assert.equal(buildRuntimeEvidence({ stamp: readAppliedStamp(), loadedVersion: runningVersion() }).host_patches.state, "loaded_observed");
  } finally {
    if (oldHome === undefined) delete process.env.DSH_HOME; else process.env.DSH_HOME = oldHome;
    if (oldProfile === undefined) delete process.env.PURGE_PROFILE_DIR; else process.env.PURGE_PROFILE_DIR = oldProfile;
    fs.rmSync(home, { recursive: true, force: true });
  }
});

test("repeat apply reports an existing same-process restart requirement", () => {
  const prior = { version: "1.8.12", phase: "pending-reload", pid: 5, process_started_at: started };
  assert.equal(manualApplyNeedsFullQuit({ prior, pid: 5, startedAt: started }), true);
  assert.equal(manualApplyNeedsFullQuit({ prior, pid: 6, startedAt: started }), false);
  assert.equal(manualApplyNeedsFullQuit({ prior: { ...prior, process_started_at: "2026-12-17T00:00:00.000Z" }, pid: 5, startedAt: started }), false);
  assert.equal(manualApplyNeedsFullQuit({ shouldRestart: true }), true);
  assert.equal(manualApplyNeedsFullQuit({ prior: { ...prior, phase: "boot-verified" }, pid: 5, startedAt: started }), false);
});

test("Windows same-process pending stamp survives renewal and boot verification", { skip: process.platform !== "win32" }, () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "purge-stamp-regression-"));
  const previousHome = process.env.DSH_HOME;
  try {
    process.env.DSH_HOME = home;
    const directory = path.join(home, "dsh-purge");
    fs.mkdirSync(directory, { recursive: true });
    const stamp = { version: "1.8.12", phase: "pending-reload", pid: process.pid, process_started_at: processStartedAt() };
    fs.writeFileSync(path.join(directory, "applied.json"), JSON.stringify(stamp));
    const phase = manualApplyStampPhase({ prior: readAppliedStamp(), version: "1.8.13", runningVersion: "1.8.13", installedVersion: "1.8.13" });
    assert.equal(phase, null);
    assert.equal(verifyBoot({ strict: true, desktop: true }), false);
    assert.equal(readAppliedStamp().phase, "pending-reload");
  } finally {
    if (previousHome === undefined) delete process.env.DSH_HOME;
    else process.env.DSH_HOME = previousHome;
    fs.rmSync(home, { recursive: true, force: true });
  }
});

test("boot evidence accepts only full applied/inactive patch status", () => {
  const patches = [{ id: 1 }, { id: 2 }];
  assert.equal(allPatchesReady({ 1: "applied", 2: "disabled" }, patches), true);
  assert.equal(allPatchesReady({ 1: "already", 2: "na" }, patches), true);
  for (const bad of ["pending", "unmatched", "partial", "drifted", "unknown", "missing_file", ""]) {
    assert.equal(allPatchesReady({ 1: bad, 2: "applied" }, patches), false, bad);
    assert.equal(allPatchesReady({ 1: "applied", 2: bad }, patches), false, `second:${bad}`);
  }
  assert.equal(allPatchesReady({ 1: "applied" }, patches), false);
  assert.equal(allPatchesReady(null, patches), false);
  assert.equal(allPatchesReady({}, []), false);
  assert.equal(allPatchesReady({ 1: "applied", 2: "missing_file" }, [{ id: 1 }, { id: 2, optional: true }]), true);
});

test("probe echo is durable even when the consumer stops at the matching chunk", async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "purge-runtime-evidence-"));
  try {
    const p = createProbe(home);
    async function* source() {
      yield { type: "text-delta", text: `[${p.nonce}]` };
      yield { type: "text-delta", text: "never consumed" };
    }
    for await (const chunk of observeProbeStream(source, home)) {
      assert.equal(chunk.type, "text-delta");
      break;
    }
    assert.match(readProbe(home).echoed_at, /^\d{4}-\d\d-\d\dT/);
  } finally { fs.rmSync(home, { recursive: true, force: true }); }
});

test("an old probe echo cannot attach to or overwrite a newly created probe", () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "purge-runtime-evidence-"));
  try {
    const oldProbe = createProbe(home);
    assert.equal(recordProbeEcho(oldProbe.nonce, home), true);
    const fresh = createProbe(home);
    assert.notEqual(fresh.nonce, oldProbe.nonce);
    assert.equal(readProbe(home).echoed_at, undefined);
    assert.equal(recordProbeEcho(oldProbe.nonce, home), false);
  } finally { fs.rmSync(home, { recursive: true, force: true }); }
});
