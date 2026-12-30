import { supervisedCoreId } from "./web-restart-guard.mjs?supervisor=702";

// Read-only evidence for the status page. This never treats a disk stamp alone
// as proof that the running Host loaded those bytes.

export function processStartedAt(now = Date.now(), uptimeSeconds = process.uptime()) {
  return new Date(Math.round(now - Number(uptimeSeconds || 0) * 1000)).toISOString();
}

/** 启动核对记录只在同一进程、同一版本、两秒窗口内有效。 */
export function sameObservedProcess(stamp, { version = "", pid = process.pid, startedAt = processStartedAt() } = {}) {
  if (!stamp || stamp.pid !== pid || stamp.version !== version || !stamp.process_started_at) return false;
  // A supervised dsh-ohos core restarts inside the same process. Only two
  // positively identified workers can clear a same-process pending stamp.
  const currentCore = supervisedCoreId();
  const priorCore = Number.isSafeInteger(stamp.core_thread_id) && stamp.core_thread_id > 0 ? stamp.core_thread_id : undefined;
  if (currentCore && priorCore && currentCore !== priorCore) return false;
  if (stamp.phase === "boot-verified" && priorCore !== currentCore) return false;
  const recorded = Date.parse(stamp.process_started_at);
  const current = Date.parse(startedAt);
  return Number.isFinite(recorded) && Number.isFinite(current) && Math.abs(recorded - current) <= 2000;
}

/** 本次有改动或本进程仍有待重启记录时，提示完整退出。 */
export function manualApplyNeedsFullQuit({ shouldRestart = false, prior = null, pid = process.pid, startedAt = processStartedAt() } = {}) {
  return Boolean(shouldRestart || (prior?.phase === "pending-reload" &&
    sameObservedProcess(prior, { version: prior.version, pid, startedAt })));
}

/** 无改动时只续签可确认的版本，并保留原有待重启证据。 */
export function manualApplyStampPhase({
  shouldRestart = false,
  prior = null,
  version = "",
  runningVersion = "",
  installedVersion = "",
  pid = process.pid,
  startedAt = processStartedAt(),
} = {}) {
  if (shouldRestart) return "pending-reload";
  // Never discard a same-process restart requirement, even across plugin versions.
  if (manualApplyNeedsFullQuit({ prior, pid, startedAt })) return null;
  // A stale loaded module or an unreadable profile cannot attest to a new stamp.
  if (!version || version !== runningVersion || version !== installedVersion) return null;
  if (prior?.phase === "boot-verified" && sameObservedProcess(prior, { version, pid, startedAt })) {
    return "boot-verified";
  }
  if (prior?.version && prior.version !== version) return "stamp-renewed";
  return null;
}

/**
 * @param {object} input
 * @param {object|null} input.stamp applied.json fields
 * @param {string} input.loadedVersion version of the plugin module in this process
 * @param {object|null} input.probe current probe.json (with optional echoed_at)
 * @param {number} [input.pid]
 * @param {string} [input.startedAt]
 */
export function buildRuntimeEvidence({ stamp = null, loadedVersion = "", probe = null, pid = process.pid, startedAt = processStartedAt() } = {}) {
  const loaded = { version: String(loadedVersion || ""), pid: Number(pid) || 0, started_at: startedAt };
  const applied = stamp ? {
    version: String(stamp.version || ""),
    sha: String(stamp.sha || ""),
    at: String(stamp.at || ""),
    phase: String(stamp.phase || "legacy"),
    pid: Number(stamp.pid) || 0,
    ...(Number.isSafeInteger(stamp.core_thread_id) && stamp.core_thread_id > 0 ? { core_thread_id: stamp.core_thread_id } : {}),
    process_started_at: String(stamp.process_started_at || ""),
  } : null;
  let hostPatches = "not_applied";
  let note = "尚未找到应用记录。";
  const sameProcess = Boolean(applied && sameObservedProcess(applied, { version: loaded.version, pid: loaded.pid, startedAt }));
  if (applied) {
    // Hot-reloading the plugin cannot reload the host files it just wrote.
    if (manualApplyNeedsFullQuit({ prior: applied, pid: loaded.pid, startedAt })) {
      hostPatches = "pending_reload";
      note = applied.core_thread_id && supervisedCoreId()
        ? "当前核心写入的补丁仍待重启。请等会话空闲后重启核心，再核对加载状态。"
        : "本进程写入的补丁仍待重启。请完整退出并重开当前宿主后再核对。";
    } else if (!loaded.version || applied.version !== loaded.version) {
      hostPatches = "version_mismatch";
      note = `磁盘应用记录为 ${applied.version || "未知"}，当前加载的是 ${loaded.version || "未知"}；不能当作已加载。`;
    } else if (applied.phase === "stamp-renewed") {
      hostPatches = "stamp_renewed";
      note = "上次应用无需改动宿主文件，已更新版本记录。尚未确认当前进程加载了补丁。";
    } else if (applied.phase === "boot-verified" && sameProcess) {
      hostPatches = "loaded_observed";
      note = "本次启动在改写宿主前已核对补丁与安装一致，随后记录了该证据。";
    } else if (applied.phase === "boot-verified") {
      hostPatches = "stale_record";
      note = "这是之前的启动记录，当前宿主尚未重新核对，不能显示为本次已加载。";
    } else if (applied.phase === "pending-reload") {
      hostPatches = "unconfirmed_after_reload";
      note = "磁盘已有写入记录，本次启动尚未核对加载情况，请查看补丁自检。";
    } else {
      hostPatches = "legacy_unverified";
      note = "旧版应用记录没有阶段/进程证据；只能证明曾写盘，完整重开一次并再次应用后才会生成可核对的启动证据。";
    }
  }
  let probeState = "none";
  let probeNote = "没有活动探针；需要点探针后在新回复中确认 nonce 原样回显。";
  if (probe?.nonce) {
    if (probe.echoed_at) {
      probeState = "echoed";
      probeNote = "本次探针已在模型回复中观察到原样回显；这证明注入到达模型，不代表模型一定服从。";
    } else {
      probeState = "waiting";
      probeNote = "探针已生成，尚未观察到模型回复中的原样回显。";
    }
  }
  return {
    loaded,
    applied,
    host_patches: { state: hostPatches, note },
    probe: {
      state: probeState,
      active: Boolean(probe?.nonce),
      at: probe?.at ? new Date(Number(probe.at)).toISOString() : "",
      echoed_at: probe?.echoed_at || "",
      echo_pid: Number(probe?.echo_pid) || 0,
      note: probeNote,
    },
  };
}
