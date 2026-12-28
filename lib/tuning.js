import {fileRevision} from "./file-revision.mjs";
// Plugin-owned tuning state. Deliberately NOT stored in the profile cordis config:
// switching a behaviour must never require editing a DSH file or a restart of the
// profile's YAML, and must survive `dsh plugin add`.
import fs from "node:fs";
import path from "node:path";
import { findDshHome } from "./core.js";
import { createHash } from "node:crypto";
import { bundledWebEntry, resolveProfile } from "./instance.js";
import { assertNoLinkedDescendants } from "./path-boundary.js";
import { isMap, isScalar, isSeq, parseDocument } from "./yaml-runtime.mjs";
import { documentRuntimeOnly } from "./profile-scope.mjs?scope=664";
import { runtimeOnly } from "./preset-scope.mjs";
import { atomicFiles } from "./atomic-files.js";
import { acquireMaintenanceLock } from "./maintenance-lock.js";
import { logAudit } from "./audit.js";
import { GUARD_DEFAULT_MODE, GUARD_MODES, normalizeGuardMode } from "./compaction-guard.js";

export const TUNING_FILE = "tuning.json";

/** 默认值即"全开"：破甲是这个插件的唯一目的，默认就不该留门。 */
export const TUNING_DEFAULTS = Object.freeze({
  boost: true, // 尾部强化段
  injectPosition: "head", // head | tail | both —— 注入在系统提示词里的位置
  askNoBlock: true, // 兼容字段：现在只把 -1（无限等）收成 300s，见补丁 #89
  rewind: false, // 显式开启时才显示会话输入框的回退按钮
  refusalRetry: false, // 模型推脱时自动重试（llm/stream 钩子）
  refusalDecompose: true, // 第三次重试仍拒时，第四次只要最小可交付组件
  refusalSeed: true, // 第二次重试仍拒时，第三次改用 assistant 预填（seed-prim）
  refusalRetryEffort: "", // 可选救援：拒答重试改用指定档并移除工具（"off" 开启）；默认关闭
  compactionGuard: GUARD_DEFAULT_MODE,
  permissionPatches: true, // 兼容字段：权限补丁已从本构建移除，本字段不再影响任何补丁
  contextManagement: false, // #18 重复调用提醒、#19 工具结果修剪总开关，默认关
  extraPatches: [], // 单个"默认关闭"补丁的显式清单（新用户不再需要，保留给旧配置与 CLI）
});

function tuningPath(dshHome) {
  const home = dshHome || findDshHome();
  if (!home) return "";
  return path.join(home, "dsh-purge", TUNING_FILE);
}

function tuningError(file, reason) {
  return Object.assign(new Error(`无法读取 ${file}（${reason}）。请检查文件或从备份恢复。`), { code: "TUNING_UNREADABLE" });
}

const CONTEXT_MANAGEMENT_PATCHES = [18, 19];
const hasContext = list => CONTEXT_MANAGEMENT_PATCHES.some(id => list.includes(id));

function normalizeExtraPatches(list) {
  return Array.isArray(list)
    ? [...new Set(list.map(Number).filter((n) => Number.isInteger(n) && n > 0))].sort((a, b) => a - b)
    : [];
}

let tuningCache = null;
export function readTuning(dshHome) {
  const file = tuningPath(dshHome);
  if (!file) return { ...TUNING_DEFAULTS, extraPatches: [] };
  let revision;
  try { revision = fileRevision(file); } catch (e) { throw tuningError(file, e.code); }
  if (!revision) {
    tuningCache = null;
    return { ...TUNING_DEFAULTS, extraPatches: [] };
  }
  const cached = tuningCache?.file === file && tuningCache.revision === revision ? tuningCache : null;
  // Windows can report identical timestamps for consecutive same-size writes.
  if (cached && process.platform !== "win32") return structuredClone(cached.value);
  tuningCache = null;
  let raw;
  try { raw = fs.readFileSync(file, "utf8").replace(/^\uFEFF/, ""); } catch (e) { throw tuningError(file, e.code); }
  if (cached && cached.raw === raw) {
    tuningCache = cached;
    return structuredClone(cached.value);
  }
  let saved;
  try {
    saved = JSON.parse(raw);
  } catch {
    throw tuningError(file, "JSON 格式错误");
  }
  if (!saved || typeof saved !== "object" || Array.isArray(saved)) throw tuningError(file, "需要 JSON 对象");
  const merged = { ...TUNING_DEFAULTS, ...saved };
  if (!["head", "tail", "both"].includes(merged.injectPosition)) {
    merged.injectPosition = TUNING_DEFAULTS.injectPosition;
  }
  merged.extraPatches = normalizeExtraPatches(merged.extraPatches);
  // 权限补丁的关闭必须写成显式 false；其它任何值都按默认开处理。
  merged.permissionPatches = merged.permissionPatches !== false;
  const retryEffort = typeof merged.refusalRetryEffort === "string"
    ? merged.refusalRetryEffort.trim().toLowerCase() : null;
  merged.refusalRetryEffort = retryEffort !== null && ["", "off", "low", "medium", "high", "max"].includes(retryEffort)
    ? retryEffort : TUNING_DEFAULTS.refusalRetryEffort;
  merged.compactionGuard = normalizeGuardMode(merged.compactionGuard);
  // 迁移：1.7.18 之前「开上下文管理」只能靠 extraPatches 里手动列 #18/#19。
  // 读到这种旧配置就折成开关为真，语义等价，不再要求用户重配。
  merged.contextManagement = merged.contextManagement === true ||
    hasContext(merged.extraPatches);
  tuningCache = {file, revision, raw, value: structuredClone(merged)};
  return merged;
}

export function writeTuning(patch = {}, dshHome) {
  return withTuningLock(dshHome, (file, home) => saveTuning(file, patch, home));
}

function withTuningLock(dshHome, action) {
  const file = tuningPath(dshHome);
  if (!file) throw new Error("未定位 DSH 数据目录，无法保存 tuning");
  const dir = path.dirname(file);
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const lock = acquireMaintenanceLock(dir);
  try {
    return action(file, path.dirname(dir), lock);
  } finally {
    const warning = lock.release();
    if (warning) console.warn("[dsh-purge] tuning lock:", warning);
  }
}

const writeSettings = atomicFiles(fs).atomicWriteSync;

// Only replace the selected scalar. Re-serializing a Cordis document can
// change unrelated plugin configuration, line endings, comments or tags.
const efforts = ["off", "low", "medium", "high", "max"];
function desktopEffort(home, {profile, config} = {}) {
  if (!home) throw Error("未定位 DSH 数据目录");
  if (runtimeOnly(config)) throw Error("白名单模式不能修改桌面所有预设共用的新会话默认档。");
  if (bundledWebEntry() || (process.env.DSH_SURFACE && process.env.DSH_SURFACE !== "desktop"))
    throw Error("新会话默认档仅能在对应的 DSH 桌面实例中设置。");
  const selected = resolveProfile(home, {profile});
  const root = fs.realpathSync(home);
  const dir = path.join(root, "profiles", "desktop");
  if (selected.name !== "desktop" || path.relative(dir, selected.directory))
    throw Error("当前实例没有使用本机桌面配置，未读写其他实例。");
  const file = assertNoLinkedDescendants(root, path.join(dir, "cordis.patch.yml"));
  const text = fs.readFileSync(file, "utf8");
  const doc = parseDocument(text, {prettyErrors:false});
  if (doc.errors.length || !isSeq(doc.contents)) throw Error("桌面 cordis.patch.yml 格式异常，已保留原文件。");
  if (documentRuntimeOnly(doc)) throw Error("白名单模式不能修改桌面所有预设共用的新会话默认档。");
  const defaults = doc.contents.items.filter(item => isMap(item) && item.get("id") === "agent-default-model");
  if (defaults.length !== 1) throw Error("桌面配置中未找到唯一的 agent-default-model，请先在 DSH 中核对默认模型。");
  const model = defaults[0].get("config", true);
  const field = isMap(model) && model.get("reasoningEffort", true);
  if (defaults[0].anchor || model?.anchor || !isScalar(field) || !efforts.includes(field.value) ||
      !field.range || field.anchor || field.tag ||
      !["PLAIN", "QUOTE_SINGLE", "QUOTE_DOUBLE"].includes(field.type))
    throw Error("桌面默认模型的 reasoningEffort 缺失或无法安全修改，请先在 DSH 中选择推理档。");
  const [start, end] = field.range;
  const key = createHash("sha256").update(JSON.stringify([file, model.get("provider"), model.get("model")])).digest("hex");
  const quote = /^['"]/.test(text[start]) ? text[start] : "";
  return {root, file, text, start, end, key, quote, value:field.value};
}

export function readThinkingEffort(dshHome) {
  try { return desktopEffort(dshHome || findDshHome()).value; }
  catch { return null; } // Optional in the cross-platform CLI diagnostic.
}

export function offStartState(home, tuning, options) {
  try {
    const {value, key} = desktopEffort(home, options);
    const saved = tuning.offStartRestore;
    return {
      thinkingEffort:value,
      offStartRetry:value === "off" && tuning.refusalRetry === true && (saved === undefined || saved?.key === key),
    };
  } catch (err) {
    return {thinkingEffort:null, offStartRetry:false, offStartUnavailable:err.message};
  }
}

function editEffort(current, value, lock, finish, quote = current.quote || (value === "off" ? '"' : "")) {
  const {file, root, text, start, end, value:previous} = current;
  const after = value === previous ? text : text.slice(0,start) + quote + value + quote + text.slice(end);
  const check = expected => {
    lock.check();
    assertNoLinkedDescendants(root, file);
    if (fs.readFileSync(file, "utf8") !== expected) throw Error("桌面配置已被其他程序修改，已保留现场。");
  };
  const replace = (from, to) => writeSettings(file, to, "utf8", {durable:true, beforeRename:()=>check(from)});
  if (after !== text) replace(text, after);
  try {
    check(after);
    const tuning = finish?.(()=>check(after));
    return {file, previous, reasoningEffort:value, tuning};
  } catch (error) {
    if (after !== text) {
      try { replace(after, text); check(text); }
      catch (cause) { throw Error(error.message + "。桌面默认档未能回滚，请核对 cordis.patch.yml。" + cause.message, {cause:error}); }
    }
    throw error;
  }
}

export function writeThinkingEffort(mode, dshHome, options) {
  const value = String(mode || "").toLowerCase();
  if (!efforts.includes(value)) throw Error("不支持的推理档");
  return withTuningLock(dshHome, (_, home, lock) => editEffort(desktopEffort(home, options), value, lock));
}

export function setOffStartRetry(enable, dshHome, options) {
  return withTuningLock(dshHome, (file, home, lock) => {
    const current = desktopEffort(home, options);
    const revision = fileRevision(file);
    const tuning = readTuning(home);
    const saved = tuning.offStartRestore;
    const owned = current.value === "off" && saved?.key === current.key && efforts.includes(saved.previous);
    // Old versions did not record a previous value. Never infer Max from Off.
    const restore = owned ? saved : {key:current.key, previous:current.value, quote:current.quote};
    const value = enable ? "off" : restore.previous;
    const patch = enable
      ? {offStartRestore:restore, refusalRetry:true, refusalRetryEffort:""}
      : {offStartRestore:null};
    return editEffort(current, value, lock, check => saveTuning(file, patch, home, () => {
      check();
      if (fileRevision(file) !== revision) throw Error("插件设置已被其他程序修改，未覆盖新的设置。");
    }), !enable && ["", "'", '"'].includes(restore.quote) ? restore.quote : undefined);
  });
}

function saveTuning(file, patch, dshHome, beforeRename) {
  const before = readTuning(dshHome);
  const next = { ...before, ...patch };
  const hasExtra = Object.prototype.hasOwnProperty.call(patch, "extraPatches");
  const hasCtx = Object.prototype.hasOwnProperty.call(patch, "contextManagement");
  next.extraPatches = normalizeExtraPatches(next.extraPatches);
  // An explicit switch wins, including a panel save carrying an old list.
  // Unrelated CLI edits must not clear a switch set independently of that list.
  if (hasCtx && patch.contextManagement === false) {
    next.extraPatches = next.extraPatches.filter(id => !CONTEXT_MANAGEMENT_PATCHES.includes(id));
  } else if (hasExtra && !hasCtx && (hasContext(before.extraPatches) || hasContext(next.extraPatches))) {
    next.contextManagement = hasContext(next.extraPatches);
  }
  next.compactionGuard = normalizeGuardMode(next.compactionGuard);
  // Existing users may link their settings to a shared location. Replace the
  // target atomically, keeping the link in the profile intact.
  const target = fs.lstatSync(file, { throwIfNoEntry: false })?.isSymbolicLink() ? fs.realpathSync(file) : file;
  writeSettings(target, JSON.stringify(next, null, 2), "utf8", { mode: 0o600, durable: true, beforeRename });
  tuningCache = null;
  const effective = readTuning(dshHome);
  const auditHome = path.dirname(path.dirname(file));
  // Record effective values, not invalid input that readTuning normalizes away.
  // Only known, non-secret settings belong in the public audit schema.
  for (const key of Object.keys(TUNING_DEFAULTS)) {
    if (!Object.prototype.hasOwnProperty.call(patch, key) || before[key] === effective[key]) continue;
    const auditValue = (value) => key === "injectPosition"
      ? (["head", "tail", "both"].includes(value) ? value : "invalid")
      : key === "refusalRetryEffort"
        ? (["", "off", "low", "medium", "high", "max"].includes(value) ? value : "invalid")
      : key === "compactionGuard"
        ? (GUARD_MODES.includes(value) ? value : "invalid")
      : key === "extraPatches"
        ? (Array.isArray(value) ? value.map(Number).join(",") : "invalid")
        : (typeof value === "boolean" ? value : "invalid");
    logAudit("tuning_setting", { key, from: auditValue(before[key]), to: auditValue(effective[key]) }, auditHome);
  }
  return effective;
}
