// The switch belongs to the running profile, outside node_modules. Never
// encode it in the user's prompt, injection preferences, or bundle selection.
import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { atomicWriteSync } from "./atomic-files.js";
import { resolveProfile } from "./instance.js";
import { runtimeHome } from "./runtime-home.mjs";

export function pauseFile(ctx) {
  let profile;
  try {
    profile = ctx?.get?.("profileContext")?.dir;
  } catch {
    /* older hosts */
  }
  // Reuse the startup home, but keep resolving the profile on every call:
  // resolution still validates/stats/realpaths an explicit profile so symlink
  // retargets and invalid/relative values keep their original semantics.
  const { directory } = resolveProfile(runtimeHome(ctx), { profile });
  return path.join(directory, ".dsh-purge-pause.json");
}

export function readPause(file) {
  try {
    const stat = fs.lstatSync(file);
    if (!stat.isFile() || stat.size > 4096) throw Error("invalid pause file");
    const row = JSON.parse(fs.readFileSync(file, "utf8"));
    if (
      row.version !== 1 ||
      !row.id ||
      !["paused", "restoring", "applying"].includes(row.phase)
    )
      throw Error("invalid pause state");
    return { paused: true, id: row.id, phase: row.phase };
  } catch (e) {
    if (e.code === "ENOENT") return { paused: false };
    return {
      paused: true,
      error: "无法读取停用标记 " + file + " · " + e.message,
    };
  }
}

export function pauseState(ctx) {
  let file;
  try {
    file = pauseFile(ctx);
  } catch (e) {
    // Legacy standalone hooks can run without a profile. Never write to
    // a guessed directory, nor turn a missing profile into a startup crash.
    return { paused: false, unavailable: e.message };
  }
  return readPause(file);
}

function assertCurrent(file, expected) {
  const current = readPause(file);
  if (current.error) throw Error(current.error);
  if (current.id !== expected.id) throw Error("停用状态已改变，请刷新后重试。");
}

export function beginTransition(ctx, phase) {
  const file = pauseFile(ctx);
  let prior = readPause(file);
  function write(value) {
    const next = { version: 1, phase: value, id: randomUUID() };
    assertCurrent(file, prior);
    atomicWriteSync(file, JSON.stringify(next), "utf8", {
      exactMode: 0o600,
      durable: true,
      beforeRename: () => assertCurrent(file, prior),
    });
    prior = next;
  }
  if (phase === "applying" && !prior.paused) return null;
  write(phase);
  // A crash, interrupted write or partial result leaves a visible, retryable
  // pause. Only a verified successful manual Apply clears the switch.
  return () => {
    if (phase === "restoring") write("paused");
    else {
      assertCurrent(file, prior);
      fs.unlinkSync(file);
    }
  };
}
