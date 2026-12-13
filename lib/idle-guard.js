/**
 * 重启前的"在跑轮次"闸门。
 *
 * 背景：#issue —— 从面板点「重启」或在会话里调 `/dsh-purge/restart` 时，
 * lib/web.js 会在 250ms 后直接 process.exit(0)。如果此刻还有一轮对话在跑，
 * 那一轮会被硬杀；DSH 下次启动加载会话时把它标成
 * 「DSH 进程在本轮完成前退出（例如被强制结束、崩溃或关闭超时）」，用户看到的就是
 * 「任务已停止」+ 未完成工具调用结果未知。
 *
 * 判定只读两个证据，不碰网络、不碰宿主内部状态：
 *   1. ~/.dsh/sessions/<workspace-key>/<session>/session.v4.jsonl.zstd 的 mtime；
 *   2. 时间下界 floor —— 默认取「本进程启动时刻」，这样刚重启时上一进程写过的
 *      会话不会被误判成"正在跑"，settle / 自愈重启仍然照常执行。
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export const DEFAULT_TURN_WINDOW_MS = 20000;
export const SESSION_FILES = ["session.v4.jsonl.zstd", "session.v4.jsonl"];

/** 本进程启动时刻（毫秒），用 Date.now() 减 uptime 反推。 */
export function processStartedAt({ uptimeSec = process.uptime(), now = Date.now() } = {}) {
  const up = Number(uptimeSec);
  if (!Number.isFinite(up) || up < 0) return 0;
  return now - Math.round(up * 1000);
}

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

/**
 * 扫一遍会话库，找最近 windowMs 内被写过的会话文件。
 * floor 之后的写入才算数（默认由 restartIdleCheck 补成"本进程启动时刻"）。
 */
export function scanBusySessions({
  sessionsRoot,
  windowMs = DEFAULT_TURN_WINDOW_MS,
  now = Date.now(),
  floor = 0,
  stat = fs.statSync,
  readdir = fs.readdirSync,
  maxSessions = 500,
} = {}) {
  const result = { busy: false, evidence: [], scanned: 0, newest: null };
  if (!sessionsRoot) return result;
  const since = Math.max(now - Math.max(0, Number(windowMs) || 0), Number(floor) || 0);

  for (const workspace of listDir(readdir, sessionsRoot)) {
    if (!workspace.isDirectory()) continue;
    const workspacePath = path.join(sessionsRoot, workspace.name);
    for (const session of listDir(readdir, workspacePath)) {
      if (!session.isDirectory()) continue;
      if (result.scanned >= maxSessions) return result;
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
        result.evidence.push({ file, mtime });
        if (!result.newest || mtime > result.newest.mtime) result.newest = { file, mtime };
      }
    }
  }
  if (result.evidence.length > 8) result.evidence = result.evidence.slice(0, 8);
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
  };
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
