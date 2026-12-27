// 热升级（npm/app 内自动更新）后，磁盘上的插件版本已经变了，但当前进程仍持有
// 装载时读入的旧模块与旧 PATCH 定义。此时点「应用」只会拿旧锚点去匹配新宿主代码，
// 得到一堆并不存在的 failed/drifted 项，用户看到的却是"插件不兼容"。
// 应用入口必须先识别这种版本漂移，让用户重启，而不是用旧定义写盘。
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const PLUGIN_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export function readPluginVersion() {
  try {
    return String(JSON.parse(fs.readFileSync(path.join(PLUGIN_ROOT, "package.json"), "utf8")).version || "");
  } catch {
    return "";
  }
}

// 模块装载时固化一次，代表"内存里这套代码的版本"。
const LOADED_VERSION = readPluginVersion();

export function loadedRuntimeVersion() {
  return LOADED_VERSION;
}

export function detectDrift(running, installed) {
  if (!running || !installed || running === installed) return null;
  return { running, installed };
}

// 每次调用重新读盘：磁盘版本变了就说明发生过热升级。
export function runtimeVersionDrift() {
  return detectDrift(LOADED_VERSION, readPluginVersion());
}

export function driftMessage(drift) {
  return `插件已从 ${drift.running || "?"} 更新到 ${drift.installed}，但当前进程仍在运行旧版代码。请完全退出并重新启动 DSH 后再应用补丁；否则会用旧锚点写盘，报出实际并不存在的失败项。`;
}
