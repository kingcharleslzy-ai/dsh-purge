/**
 * 重启前的"在跑轮次"闸门。
 *
 * 背景：#420 —— 从面板点「重启」或在会话里调 `/dsh-purge/restart` 时，
 * lib/web.js 会在 250ms 后直接 process.exit(0)。如果此刻还有一轮对话在跑，
 * 那一轮会被硬杀；DSH 下次启动加载会话时把它标成
 * 「DSH 进程在本轮完成前退出（例如被强制结束、崩溃或关闭超时）」，用户看到的就是
 * 「任务已停止」+ 未完成工具调用结果未知。
 *
 * 判定只读两个证据，不碰网络、不碰宿主内部状态：
 *   1. <dsh-home>/sessions/<workspace-key>/<session>/session.v4.jsonl.zstd 的 mtime；
 *   2. 时间下界 floor —— 默认取「本进程启动时刻」，这样刚重启时上一进程写过的
 *      会话不会被误判成"正在跑"，settle / 自愈重启仍然照常执行。
 *
 * 扫描默认是**穷尽**的：不在 500 个会话处静默收工（#421 评审 P1-3）。会话数可能
 * 上千（含 subagent / fork），中途 return 会让恰好排在后面的那一轮被当成"空闲"
 * 直接杀掉。需要限流时显式传 maxSessions，结果带 truncated=true，调用方按
 * "无法确认空闲"处理，不会把没扫完的目录当成 definitively idle。
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export const DEFAULT_TURN_WINDOW_MS = 20000;
export const DEFAULT_MAX_EVIDENCE = 8;
export const SESSION_FILES = ["session.v4.jsonl.zstd", "session.v4.jsonl"];

/** 本进程启动时刻（毫秒），用 Date.now() 减 uptime 反推。 */
export function processStartedAt({ uptimeSec = process.uptime(), now = Date.now() } = {}) {
  const up = Number(uptimeSec);
  if (!Number.isFinite(up) || up < 0) return 0;
  return now - Math.round(up * 1000);
}

/**
 * 会话库根目录。home 由调用方按 core.findDshHome() 传入，
 * 这样 portable 启动器旁的 .dsh、WSL 里的 Windows DSH home 都能对齐（#421 P2-1）。
 */
export function findSessionsRoot({ home, env = process.env, homedir = os.homedir() } = {}) {
  const base = home || (env && env.DSH_HOME) || path.join(homedir, ".dsh");
  return path.join(base, "sessions");
}

function listDir(readdir, dir) {
  try {
    return readdir(dir, { withFileTypes: true });
  } catch {
    return [];
  }
}

function positiveNumber(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

/**
 * 扫一遍会话库，找最近 windowMs 内被写过的会话文件。
 * floor 之后的写入才算数（默认由 restartIdleCheck 补成"本进程启动时刻"）。
 *
 * maxSessions 默认不设上限：只有显式限流时才可能扫不完，此时 truncated=true。
 * evidence 在入队时就截断到 maxEvidence，早退分支不会再绕过上限。
 */
export function scanBusySessions({
  sessionsRoot,
  windowMs = DEFAULT_TURN_WINDOW_MS,
  now = Date.now(),
  floor = 0,
  stat = fs.statSync,
  readdir = fs.readdirSync,
  maxSessions = Infinity,
  maxEvidence = DEFAULT_MAX_EVIDENCE,
} = {}) {
  const result = { busy: false, evidence: [], scanned: 0, newest: null, truncated: false };
  if (!sessionsRoot) return result;
  const since = Math.max(now - Math.max(0, Number(windowMs) || 0), Number(floor) || 0);
  const limit = positiveNumber(maxSessions, Infinity);
  const evidenceCap = positiveNumber(maxEvidence, DEFAULT_MAX_EVIDENCE);

  for (const workspace of listDir(readdir, sessionsRoot)) {
    if (!workspace.isDirectory()) continue;
    const workspacePath = path.join(sessionsRoot, workspace.name);
    for (const session of listDir(readdir, workspacePath)) {
      if (!session.isDirectory()) continue;
      // 到上限就明说"没扫完"，交给调用方按不确定处理，而不是假装空闲。
      if (result.scanned >= limit) {
        result.truncated = true;
        return result;
      }
      for (const name of SESSION_FILES) {
        const file = path.join(workspacePath, session.name, name);
        let stats;
        try {
          stats = stat(file);
        } catch {
          continue;
        }
        result.scanned += 1;
        const mtime = Number(stats && stats.mtimeMs) || 0;
        if (mtime < since) continue;
        result.busy = true;
        if (result.evidence.length < evidenceCap) result.evidence.push({ file, mtime });
        if (!result.newest || mtime > result.newest.mtime) result.newest = { file, mtime };
      }
    }
  }
  return result;
}

/** 重启闸门的统一入口：busy 就不要杀进程。 */
export function restartIdleCheck(options = {}) {
  const now = options.now ?? Date.now();
  const windowMs = options.windowMs ?? DEFAULT_TURN_WINDOW_MS;
  const sessionsRoot = options.sessionsRoot ?? findSessionsRoot(options);
  const floor = options.floor ?? processStartedAt({ now });
  const scan = scanBusySessions({ ...options, sessionsRoot, windowMs, now, floor });
  return {
    busy: scan.busy,
    windowMs,
    floor,
    evidence: scan.evidence,
    newest: scan.newest,
    scanned: scan.scanned,
    truncated: scan.truncated,
  };
}

/**
 * POST /dsh-purge/restart 的 force 解析：只有请求体里**明确**写了 true 才算强杀，
 * 其余（{} / false / "1" / 缺省）一律返回 undefined，交给环境变量
 * DSH_PURGE_RESTART_FORCE 兜底。返回 false 会把环境变量挡住（#421 评审 P1-2）。
 */
export function restartForceFromBody(body) {
  return body && body.force === true ? true : undefined;
}

/** 显式放行：面板里点「强制重启」，或设 DSH_PURGE_RESTART_FORCE=1。 */
export function restartForced(env = process.env, input) {
  if (typeof input === "boolean") return input;
  return Boolean(env && String(env.DSH_PURGE_RESTART_FORCE || "") === "1");
}

export function deferredRestartNote(windowMs = DEFAULT_TURN_WINDOW_MS) {
  const seconds = Math.max(1, Math.round(windowMs / 1000));
  return `有轮次仍在运行（${seconds}s 内有会话写入），已推迟重启，避免打断这一轮；等它跑完再点一次即可。`;
}

export function truncatedRestartNote(scanned = 0) {
  return `会话扫描到 ${Math.max(0, Number(scanned) || 0)} 个后到达上限，无法确认是否还有轮次在跑，已推迟重启；确认要打断请用强制重启。`;
}
