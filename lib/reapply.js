import { activeProfileDir, hostWriteError } from "./runtime-drift.mjs";
import { profileRuntimeOnly } from "./profile-scope.mjs?scope=664";
import { pauseState } from "./pause-state.mjs";
import {requireRuntime} from "./windows-runtime-check.mjs";
import { confirmWindowsAsarHandoff } from "./windows-asar-handoff.js?ack=657";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as core from "./core.js";
import { cliRepairBlocksApply } from "./apply-gate.js";
import { operationErrors } from "./restore-host.mjs";
import { hostLayoutEvidence } from "./host-layout.js";
import { supervisedCoreId } from "./web-restart-guard.mjs?supervisor=702";
import { processStartedAt, sameObservedProcess } from "./runtime-evidence.js";
import { atomicWriteSync } from "./atomic-files.js";

const PLUGIN_ROOT = path.resolve(fileURLToPath(new URL(".", import.meta.url)), "..");

export function pluginVersion() {
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(PLUGIN_ROOT, "package.json"), "utf8"));
    return String(pkg.version || "");
  } catch {
    return "";
  }
}

function installedRevPath(home = core.findDshHome()) {
  return path.join(home, "dsh-purge", "installed-rev");
}

function installedRev(home) {
  try {
    return fs.readFileSync(installedRevPath(home), "utf8").trim();
  } catch {
    return "";
  }
}

function appliedStampPath(home = core.findDshHome()) {
  return path.join(home, "dsh-purge", "applied.json");
}

function settleGuardPath() {
  return path.join(core.findDshHome(), "dsh-purge", "settle-restart.guard");
}

export function readAppliedStamp(home) {
  try {
    const raw = JSON.parse(fs.readFileSync(appliedStampPath(home), "utf8"));
    return {
      version: String(raw.version || ""),
      sha: String(raw.sha || ""),
      ...(raw.at ? { at: String(raw.at) } : {}),
      ...(raw.phase ? { phase: String(raw.phase) } : {}),
      ...(Number.isInteger(raw.pid) ? { pid: raw.pid } : {}),
      ...(Number.isSafeInteger(raw.core_thread_id) && raw.core_thread_id > 0 ? { core_thread_id: raw.core_thread_id } : {}),
      ...(raw.process_started_at ? { process_started_at: String(raw.process_started_at) } : {}),
    };
  } catch {
    return null;
  }
}

function sameRev(a, b) {
  if (!a || !b) return false;
  if (a === b) return true;
  // 只对 git sha 允许短前缀；apply:<version> 占位符必须整串相等。
  const isSha = /^[0-9a-f]{7,40}$/i.test(a) && /^[0-9a-f]{7,40}$/i.test(b);
  if (!isSha) return false;
  return a.startsWith(b) || b.startsWith(a);
}

function isApplyPlaceholder(sha) {
  const text = String(sha || "");
  return text.startsWith("apply:") || text === "applied";
}

function applyPlaceholderVersion(sha) {
  const m = String(sha || "").trim().match(/^apply:(.+)$/);
  return m ? m[1] : "";
}

/** 手动应用未必写过 installed-rev；空 sha 会让 settle 永远判未对齐并无限重启。 */
export function resolveApplySha(explicit, current = installedRev(), version = pluginVersion()) {
  const wanted = String(explicit ?? "").trim() || current;
  if (wanted && !(version && applyPlaceholderVersion(wanted))) return wanted;
  return version ? `apply:${version}` : "applied";
}

function writeInstalledRev(sha, home) {
  const value = String(sha || "").trim();
  if (!value) return;
  atomicWriteSync(installedRevPath(home), `${value}\n`);
}

function writeAppliedStamp(sha, phase, home, version) {
  atomicWriteSync(appliedStampPath(home), `${JSON.stringify({
    version,
    sha: String(sha || "").trim(),
    at: new Date().toISOString(),
    phase: ["boot-verified", "pending-reload", "stamp-renewed"].includes(phase) ? phase : "pending-reload",
    pid: process.pid,
    process_started_at: processStartedAt(),
    core_thread_id: supervisedCoreId(),
  }, null, 2)}\n`, "utf8");
}

/** 当前插件版本和已写入补丁的版本一致时，启动不必再还原重打。 */
export function stampMatches(stamp, version, rev) {
  if (!stamp || !stamp.version || stamp.version !== version) return false;
  // sha 为空表示 stamp 不完整（曾误写空串），不能当作已对齐（#56）。
  if (!stamp.sha) return false;
  const current = String(rev || "").trim();
  if (!current) return true;
  // 手动应用占位戳与后续 git rev 并存时，只认 version，避免再空转重启。
  if (isApplyPlaceholder(stamp.sha) || isApplyPlaceholder(current)) return true;
  if (!sameRev(current, stamp.sha)) return false;
  return true;
}

/**
 * stamp 对上了，但宿主被官方更新打回 sealed / 清洗标记没了时仍算未对齐（#57）。
 * 找不到插件根（web 启动早期、纯 CLI）不等于补丁丢失，否则会无限重打+重启（#59）。
 */
export function hostStillHasAppliedPatches() {
  try {
    if (core.desktopAsarStillSealed()) return false;
  } catch {
    /* 非桌面面 */
  }
  try {
    const aiBase = core.findAiBase();
    if (!aiBase) return true;
    return core.hostCleanMarkersPresent(aiBase);
  } catch {
    return true;
  }
}

/** 空 sha 只有在「不是密封、也不是明确缺标记」时才允许就地补戳。 */
export function canHealEmptyStamp({ sealed = false, hasAiBase = false, markersPresent = false } = {}) {
  if (sealed) return false;
  if (hasAiBase && !markersPresent) return false;
  return true;
}

export function patchesMatchInstall() {
  if (!stampMatches(readAppliedStamp(), pluginVersion(), installedRev())) return false;
  return hostStillHasAppliedPatches();
}

/** 全量补丁状态必须逐条属于 applied/inactive；未知或坏状态也不能当已核对。 */
export function allPatchesReady(status, patches = core.ALL_PATCHES) {
  if (!status || typeof status !== "object" || !Array.isArray(patches) || patches.length === 0) return false;
  return patches.every((patch) => core.patchStatusReady(status[patch.id], patch));
}

/** 读取并逐补丁实检；读取失败、宿主未定位、部分/漂移/未知一律不算通过。 */
export async function hostPatchesFullyReady() {
  try {
    const aiBase = core.findAiBase();
    if (!aiBase) return false;
    return allPatchesReady(await core.patchStatus(aiBase), core.ALL_PATCHES);
  } catch {
    return false;
  }
}

/** 保留旧导出供调用方判断“是否还有 pending”，不能单独用作启动证据。 */
export async function hostPatchesStillPending() {
  try {
    const aiBase = core.findAiBase();
    if (!aiBase) return false;
    const status = await core.patchStatus(aiBase);
    return Object.values(status).some((row) => row === "pending");
  } catch {
    return false;
  }
}

/** fast path 过了也要做全量实检；只有每条补丁 applied/inactive 才算与安装一致。 */
export async function patchesMatchInstallStrict() {
  if (!patchesMatchInstall()) return false;
  return hostPatchesFullyReady();
}

/**
 * 宿主上的清洗还在，只是版本戳旧了。启动时不能因此 revertAll，
 * 否则用户点应用并重启后，页面会回到「要重新清洗」。
 */
export async function hostCleanEnoughToKeep() {
  let aiBase = "";
  try {
    aiBase = core.findAiBase() || "";
  } catch {
    return false;
  }
  if (!aiBase || !core.hostCleanMarkersPresent(aiBase)) return false;
  return hostPatchesFullyReady();
}

/** 有 applied 戳但宿主已回到密封 asar / 清洗标记没了：面板提示「补丁已丢失」（#57）。找不到根不算丢失。 */
export function patchesLostAfterHostReset(home, target, surface) {
  const stamp = readAppliedStamp(home);
  if (!stamp?.version || !stamp?.sha) return false;
  try {
    if (core.desktopAsarStillSealed({surface})) return true;
  } catch {
    /* 非桌面面 */
  }
  try {
    const aiBase = target ?? core.findAiBase();
    if (aiBase && !core.hostCleanMarkersPresent(aiBase)) return true;
  } catch {
    /* ignore */
  }
  return false;
}

/** 手动「应用」成功后也要打戳，否则重启后 settle 会以为补丁未对齐再要求重启。 */
export function markPatchesApplied(sha, { phase = "pending-reload", home = core.findDshHome(), version = pluginVersion() } = {}) {
  const current = installedRev(home);
  // 已有更新通道写入的 git rev 时沿用；否则用 resolve 结果（含 apply:version 占位）。
  const finalSha = current && !isApplyPlaceholder(current) ? current : resolveApplySha(sha, current, version);
  if (current !== finalSha) writeInstalledRev(finalSha, home);
  writeAppliedStamp(finalSha, phase, home, version);
  return finalSha;
}

/**
 * #59/#60：空 sha 或缺失 installed-rev 会让 settle 每次启动都 reapply+restart。
 * 版本已对齐时先补非空戳 / 种子 rev，打断自重启；真正缺补丁再由后续逻辑重打。
 */
export function healEmptyAppliedStamp() {
  const stamp = readAppliedStamp();
  const version = pluginVersion();
  if (!stamp || stamp.version !== version) return false;
  if (stamp.sha) {
    if (!installedRev()) writeInstalledRev(stamp.sha);
    return false;
  }
  let sealed = false;
  try { sealed = core.desktopAsarStillSealed(); } catch { /* ignore */ }
  let hasAiBase = false;
  let markersPresent = false;
  try {
    const aiBase = core.findAiBase();
    hasAiBase = Boolean(aiBase);
    markersPresent = Boolean(aiBase && core.hostCleanMarkersPresent(aiBase));
  } catch {
    /* 根还没定位 */
  }
  // 密封或明确没打上清洗标记：不能补戳装成已对齐，否则 #57 不再自愈。
  if (!canHealEmptyStamp({ sealed, hasAiBase, markersPresent })) return false;
  // 这里只凭磁盘 marker 证明不了全量补丁已核对，不能写启动证据。
  markPatchesApplied(undefined, { phase: "pending-reload" });
  return true;
}

/** 安装后还没有 installed-rev 时先落盘占位（tarball / 手动应用常见）。 */
export function ensureInstalledRevSeed() {
  const current = installedRev();
  if (current) {
    // 已有 installed-rev 时不再单方面把 apply:<旧版本> 抬成当前插件版本：
    // applied.json 只有 markPatchesApplied 才写，单抬 rev 会让两个戳永久分叉
    // （升级到新版但没点「应用」时，就是 rev=新版 / stamp=旧版）。
    return current;
  }
  const stamp = readAppliedStamp();
  if (stamp?.sha) {
    writeInstalledRev(stamp.sha);
    return stamp.sha;
  }
  const sha = resolveApplySha();
  writeInstalledRev(sha);
  return sha;
}

/** settle 刚重启过则冷却，防止「重打→重启→再重打」打成死循环。 */
export function shouldSkipSettleRestart(windowMs = 180000) {
  try {
    const raw = JSON.parse(fs.readFileSync(settleGuardPath(), "utf8"));
    if (String(raw.version || "") !== pluginVersion()) return false;
    const at = Date.parse(String(raw.at || "")) || 0;
    return at > 0 && Date.now() - at < windowMs;
  } catch {
    return false;
  }
}

export function markSettleRestart() {
  const fp = settleGuardPath();
  fs.mkdirSync(path.dirname(fp), { recursive: true });
  fs.writeFileSync(fp, `${JSON.stringify({
    version: pluginVersion(),
    at: new Date().toISOString(),
  }, null, 2)}\n`, "utf8");
}

// On Windows, disk state alone cannot identify which Desktop actually loaded.
// A same-process hot reload is not a new startup, on any host.
export function verifyBoot({strict, desktop}) {
  const stamp = readAppliedStamp();
  if ((stamp?.phase === "pending-reload" || stamp?.phase === "stamp-renewed") &&
      sameObservedProcess(stamp, {version:stamp.version})) return false;
  if (process.platform === "openharmony" && !strict) return false;
  if (desktop && process.platform === "win32") {
    if (!strict) return false;
    const layout = hostLayoutEvidence(core.findAiBase());
    if (layout.state !== "unpacked_entry" || layout.process.matches_target !== true ||
        layout.disk.archive_exists !== false || !layout.disk.unpacked_exists) return false;
  }
  markPatchesApplied(undefined, { phase:"boot-verified" });
  return true;
}

// One target, one extraction and one completion decision for every Desktop
// entry point. Only the caller that created a replacement owns its recovery.
export async function applySelectedHost(state, {
  ctx, upgrade = false, preserveClientBundles = false, preservePersonalPresets = false,
  beforeApply, scheduleSwap = ["win32","darwin"].includes(process.platform),
} = {}) {
  const drift = hostWriteError(ctx, state.dsh_home);
  if (drift) throw drift;
  const located = await core.resolveOfficialAiBase(state.ai_base, { forApply:true, upgrade, exe:state.desktop_exe });
  const {aiBase, handoff, extracted} = located;
  if (!aiBase) throw Error(core.missingAiBaseMessage());
  const restore = () => extracted && handoff.prev ? core.restoreSealedExtract(handoff.appDir, handoff.prev) : false;
  let committed = false;
  try {
    const changed = hostWriteError(ctx, state.dsh_home);
    if (changed) throw changed;
    const cliRepair = handoff?.cliRepair ?? (located.exe ? core.repairOfficialCliAfterUnpack(located.exe) : null);
    if (cliRepairBlocksApply({handoff, sealed:Boolean(handoff), cliRepair}) ||
        (process.platform === "win32" && cliRepair?.symlink?.ok === false)) {
      const reason = cliRepair?.error || cliRepair?.symlink?.error || cliRepair?.reason || "CLI runtime";
      throw Object.assign(Error("Desktop CLI runtime repair failed; original archive retained. " + reason), {cliRepair});
    }
    const scrubbed = state.surface === "desktop" ? core.sanitizeDesktopCommandRuntimes(aiBase) : [];
    if (beforeApply) await beforeApply({aiBase, extracted});
    const multi = await core.applyPatchesAllHosts(core.ALL_PATCHES, {
      resolvedAiBase:aiBase, preserveClientBundles, preservePersonalPresets, forApply:true,
    });
    const shim = await core.patchAllShims();
    const summary = core.summarizeApplyReport(multi.report);
    const flash = multi.hosts[0]?.flash;
    const hostWritten = core.allPatchHostsWritten(multi.hosts);
    const hookDenyRestoreFailed = multi.hookDenyRestoreFailed.length > 0;
    const errors = operationErrors({shim, scrubbed});
    if (!hostWritten) errors.push("未确认宿主文件完整写入");
    if (hookDenyRestoreFailed) errors.push("宿主钩子还原未完成");
    if (!flash?.ok) errors.push("桌面命令入口写入未完成");
    for (const row of flash?.liangshenDetails?.files || []) if (row.error) errors.push(row.file + " " + row.error);
    const complete = !errors.length && !summary.failed.length;
    const result = {multi, shim, flash, summary, complete, hostWritten, hookDenyRestoreFailed,
      errors, scrubbed, cliRepair, handoff, extracted};
    if (!complete) {
      if (handoff && scheduleSwap) errors.push("必要步骤未完成，未安排换包。");
      committed = true; // a failed restore must never be attempted a second time
      return {...result, restored:restore()};
    }
    let swap = handoff && scheduleSwap ? core.scheduleSealedDesktopRestart(handoff) : null;
    // A live helper may already be moving the archive. Never roll the tree
    // back underneath it, even if recording the receipt fails.
    committed = true;
    if (swap && process.platform === "win32") {
      try { swap = await confirmWindowsAsarHandoff(handoff, swap); }
      catch (error) {
        errors.push("宿主文件已写入，换包未完成。" + error.message);
        return {...result, complete:false};
      }
    }
    if (handoff?.archive) core.writeUnpackedAsarStamp(handoff.archive);
    return {...result, swap};
  } catch (error) {
    if (!committed) {
      try { restore(); }
      catch (failure) { throw Error(error.message + "；恢复上一份解包目录失败 " + failure.message, {cause:error}); }
    }
    throw error;
  }
}

/**
 * 先把宿主文件从备份还原，再按当前这份插件的补丁重写。
 * 低版本带着自己的补丁列表，高版本带着自己的；回退到哪一版就打哪一版。
 */
export async function reapplyInstalled(options = {}) {
  if (pauseState(options.ctx).paused) return { ok:true, skipped:"paused" };
  try {
    const profile = activeProfileDir(options.ctx);
    const home = core.findDshHome();
    if (profileRuntimeOnly(home, {profile})) return {ok:true, skipped:"preset-allowlist"};
    const drift = hostWriteError(options.ctx, home);
    if (drift) throw drift;
  } catch (error) {
    return {ok:false, error:error.message};
  }
  core.applyRuntimeEnv();
  const preserveClientBundles = options.preserveClientBundles !== false;
  let revertedCount = 0;
  let result;
  try {
    const state = await core.gatherState();
    requireRuntime(state);
    result = await applySelectedHost(state, {
      ctx:options.ctx, upgrade:options.upgrade === true, preserveClientBundles,
      scheduleSwap:options.scheduleSwap !== false,
      async beforeApply({aiBase, extracted}) {
        if (extracted) return;
        const reverted = await core.revertAll(aiBase, { preserveClientBundles, refreshForUpgrade:true });
        if (reverted.errors.length) throw Error("Host rollback failed: " + reverted.errors.join("\n"));
        revertedCount = reverted.reverted.length;
        await core.revertAllShims();
      },
    });
  } catch (e) {
    return {ok:false, error:String(e?.message || e)};
  }
  const {complete:clean, summary, flash, errors, restored, swap} = result;
  const incomplete = ["清洗没有完成", ...errors, restored && "已放回上一份解开目录"].filter(Boolean).join("，");
  if (clean) {
    markPatchesApplied(installedRev() || undefined);
    try {
      const seed = core.seedPromptInjectAtBoot(core.findDshHome());
      if (seed && seed.action === "error") {
        console.warn("[dsh-purge] seed prompt-inject failed:", seed.reason);
      }
    } catch (e) {
      console.warn("[dsh-purge] seed prompt-inject exception:", String(e && e.message ? e.message : e));
    }
  }
  const renamed = Boolean(swap?.renamed);
  const pending = Boolean(swap && !renamed && swap.handoff?.phase !== "already_unsealed");
  // 只有真的挪开了 app.asar，当前进程才还在旧包上，需要再开一次。
  // 官方端已经在 resources/app 里跑时，不能仅因 ELECTRON_RUN_AS_NODE 再弹「需要重启」，
  // 否则每次打开面板都会再要一次重启。
  return {
    ok: clean, restored,
    error: clean ? "" : incomplete,
    version: pluginVersion(),
    reverted: revertedCount,
    applied: summary.applied || 0,
    failed: summary.failed.length,
    renamed,
    needsFullQuit: renamed || pending,
    cmdFlashOk: flash.ok === true,
  };
}
