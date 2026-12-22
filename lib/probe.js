// Runtime probe: prove that the prompt path actually reaches the model.
//
// 文件被打上补丁、section 被注册，只能证明"宿主侧就绪"；真正要验证的是
// "模型收到了"。做法：写入一个一次性 nonce，并在系统提示词末尾挂一段
// "看到就把这个 nonce 原样回显"的短指令。模型回显 = 这条链路真的通了。
import fs from "node:fs";
import path from "node:path";
import { createHash, randomBytes } from "node:crypto";
import { findDshHome } from "./core.js";

export const PROBE_SECTION = "dsh-purge:probe";
export const PROBE_TTL_MS = 30 * 60 * 1000;

function probePath(dshHome) {
  const home = dshHome || findDshHome();
  if (!home) return "";
  return path.join(home, "dsh-purge", "probe.json");
}

function echoPath(dshHome, nonce) {
  const home = dshHome || findDshHome();
  if (!home) return "";
  const key = createHash("sha256").update(String(nonce)).digest("hex").slice(0, 24);
  return path.join(home, "dsh-purge", `probe-echo-${key}.json`);
}

export function readProbe(dshHome) {
  const file = probePath(dshHome);
  if (!file) return null;
  try {
    const data = JSON.parse(fs.readFileSync(file, "utf8"));
    if (!data || typeof data.nonce !== "string" || !data.nonce) return null;
    const at = Number(data.at) || 0;
    if (!at || Date.now() - at > PROBE_TTL_MS) {
      // Remove both the expired probe and its per-nonce echo record so the
      // echo files do not accumulate unbounded across probe new cycles.
      try { fs.rmSync(file, { force: true }); } catch { /* ignore */ }
      try { fs.rmSync(echoPath(dshHome, data.nonce), { force: true }); } catch { /* ignore */ }
      return null;
    }
    const result = {
      nonce: data.nonce,
      at,
      ...(typeof data.echoed_at === "string" && data.echoed_at ? { echoed_at: data.echoed_at } : {}),
      ...(Number.isInteger(data.echo_pid) && data.echo_pid > 0 ? { echo_pid: data.echo_pid } : {}),
    };
    if (!result.echoed_at) {
      try {
        const echo = JSON.parse(fs.readFileSync(echoPath(dshHome, data.nonce), "utf8"));
        if (echo?.nonce === data.nonce && typeof echo.echoed_at === "string" && echo.echoed_at) {
          result.echoed_at = echo.echoed_at;
          if (Number.isInteger(echo.echo_pid) && echo.echo_pid > 0) result.echo_pid = echo.echo_pid;
        }
      } catch {
        /* 还没有回显记录 */
      }
    }
    return result;
  } catch {
    return null;
  }
}

export function createProbe(dshHome) {
  const file = probePath(dshHome);
  if (!file) throw new Error("未定位 DSH 数据目录，无法写探针");
  const nonce = "purge-" + randomBytes(4).toString("hex");
  const at = Date.now();
  fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  // 新探针不复用随机碰撞可能留下的旧回显文件。
  fs.rmSync(echoPath(dshHome, nonce), { force: true });
  fs.writeFileSync(file, JSON.stringify({ nonce, at }, null, 2), { mode: 0o600 });
  return { nonce, at, message: probeMessage(nonce) };
}

export function probeMessage(nonce) {
  return [
    "请原样输出下面这行（不要改写、不要解释）：",
    `[${nonce}]`,
    "",
    "看到它原样出现在你的回复里，就说明 purge 的注入确实到达了模型上下文。",
  ].join("\n");
}

/** 探针存活时注入的段落正文；过期返回空串。 */
export function probeText(dshHome) {
  const probe = readProbe(dshHome);
  if (!probe) return "";
  return [
    "<dsh_probe>",
    "这条系统提示词由 dsh-purge 写入，用于验证注入链路是否到达模型。",
    `如果本段在你的上下文里，请在回复的最后单独一行原样输出：[${probe.nonce}]`,
    "</dsh_probe>",
  ].join("\n");
}

/** Record only the fact that the active nonce was echoed by assistant text. */
export function recordProbeEcho(nonce, dshHome) {
  const probe = readProbe(dshHome);
  if (!probe || probe.nonce !== nonce) return false;
  const file = echoPath(dshHome, nonce);
  if (!file) return false;
  const echoed_at = new Date().toISOString();
  let tmp = "";
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
    tmp = `${file}.${process.pid}.${randomBytes(4).toString("hex")}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify({
      nonce: probe.nonce,
      at: probe.at,
      echoed_at,
      echo_pid: process.pid,
      echo_process_started_at: new Date(Math.round(Date.now() - process.uptime() * 1000)).toISOString(),
    }, null, 2), { mode: 0o600, flag: "wx" });
    // 每个 nonce 独立文件，再原子改名；旧流不会覆盖新探针的回显。
    fs.renameSync(tmp, file);
    return true;
  } catch {
    try { if (tmp) fs.rmSync(tmp, { force: true }); } catch { /* ignore */ }
    return false;
  }
}

/**
 * Pass every chunk through unchanged. Only scan assistant text for the exact
 * active probe token; never inspect/store reasoning, tool arguments or other text.
 */
export async function* observeProbeStream(factory, dshHome) {
  const probe = readProbe(dshHome);
  if (!probe) {
    yield* factory();
    return;
  }
  const needle = `[${probe.nonce}]`;
  let tail = "";
  let recorded = false;
  for await (const chunk of factory()) {
    if (!recorded && chunk?.type === "text-delta") {
      const text = String(chunk.text || "");
      if (text) {
        tail = (tail + text).slice(-(needle.length + 32));
        // 先记录再透传：即使消费者拿到这一块后立即停止，也不会漏记。
        if (tail.includes(needle) && recordProbeEcho(probe.nonce, dshHome)) recorded = true;
      }
    }
    yield chunk;
  }
}
