import {fileRevision} from "./file-revision.mjs";
// Plugin-owned tuning state. Deliberately NOT stored in the profile cordis config:
// switching a behaviour must never require editing a DSH file or a restart of the
// profile's YAML, and must survive `dsh plugin add`.
import fs from "node:fs";
import path from "node:path";
import { findDshHome } from "./core.js";
import { assertNoLinkedDescendants } from "./path-boundary.js";
import { desktopEffort, efforts } from "./profile-scope.mjs?scope=664";
import { atomicFiles } from "./atomic-files.js";
import { acquireMaintenanceLock } from "./maintenance-lock.js";
import { logAudit } from "./audit.js";
import { GUARD_DEFAULT_MODE, GUARD_MODES, normalizeGuardMode } from "./compaction-guard.js";

export const TUNING_FILE = "tuning.json";

/** Defaults for a new instance. Explicit user choices take precedence. */
export const TUNING_DEFAULTS = Object.freeze({
  boost: true, // 尾部强化段
  injectPosition: "head", // head | tail | both —— 注入在系统提示词里的位置
  askNoBlock: true, // 兼容字段：现在只把 -1（无限等）收成 300s，见补丁 #89
  rewind: false, // 显式开启时才显示会话输入框的回退按钮
  refusalRetry: false, // 模型推脱时自动重试（llm/stream 钩子）
  reasoningStop: true, // retry 开启时，思考前缀出现拒绝决策就提前中止（默认开）
  reasoningPrefixChars: 900, // 早停只检查 reasoning 前缀的字符数
  refusalDecompose: true, // 第三次重试仍拒时，第四次只要最小可交付组件
  refusalSeed: true, // 第二次重试仍拒时，第三次改用 assistant 预填（seed-prim）
  refusalRetryEffort: "", // 可选救援：拒答重试改用指定档并移除工具（"off" 开启）；默认关闭
  neutralizeHostIdentity: false, // 去宿主指纹（系统提示/运行上下文/工具描述），默认关闭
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
  merged.reasoningStop = merged.reasoningStop !== false;
  const prefixChars = Number(merged.reasoningPrefixChars);
  merged.reasoningPrefixChars = Number.isFinite(prefixChars) && prefixChars >= 128 && prefixChars <= 8000
    ? Math.trunc(prefixChars) : TUNING_DEFAULTS.reasoningPrefixChars;
  merged.neutralizeHostIdentity = merged.neutralizeHostIdentity === true;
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
  const release = () => {
    const warning = lock.release();
    if (warning) console.warn("[dsh-purge] tuning lock:", warning);
  };
  let result;
  try {
    result = action(file, path.dirname(dir), lock);
  } finally {
    if (!(result instanceof Promise)) release();
  }
  return result instanceof Promise ? result.finally(release) : result;
}

const writeSettings = atomicFiles(fs).atomicWriteSync;

export function readThinkingEffort(dshHome) {
  try { return desktopEffort(dshHome || findDshHome()).value; }
  catch { return null; } // Optional in the cross-platform CLI diagnostic.
}

export function offStartState(home, tuning, options) {
  try {
    const current = desktopEffort(home, options);
    const {value, key} = current;
    const saved = tuning.offStartRestore;
    return {
      thinkingEffort:value,
      offDefault:value === "off",
      nativeOff:nativeOff(current, priorEffort(current, saved)),
      offStartRetry:value === "off" && tuning.refusalRetry === true && (saved === undefined || saved?.key === key),
    };
  } catch (err) {
    return {thinkingEffort:null, offDefault:false, offStartRetry:false, offStartUnavailable:err.message};
  }
}

function localTuning(home) {
  if (!home) throw Error("未定位 DSH 数据目录");
  const root = fs.realpathSync(home);
  return assertNoLinkedDescendants(root, tuningPath(root));
}

function settingChange(root, file, current, baseline, lock) {
  return {file, target:file, current, baseline, mode:0o600, check(expected = current) {
    lock.check();
    assertNoLinkedDescendants(root, file);
    if (fs.readFileSync(file, "utf8") !== expected) throw Error("桌面配置已被其他程序修改，已保留现场。" + file);
  }};
}

function effortChange(current, value, lock, quote = current.quote || (value === "off" ? '"' : "")) {
  const {root, file, text, start, end} = current;
  const after = value === current.value ? text : text.slice(0,start) + quote + value + quote + text.slice(end);
  return settingChange(root, file, text, after, lock);
}

function editEffort(current, value, lock, finish, quote) {
  const {file, value:previous} = current;
  const {current:text, baseline:after, check} = effortChange(current,value,lock,quote);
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

function priorEffort(current, saved) {
  if (current.value !== "off" || saved?.key !== current.key || !efforts.includes(saved.previous)) return;
  return {key:current.key, previous:saved.previous, quote:["", "'", '"'].includes(saved.quote) ? saved.quote : current.quote};
}

// Include only the default this instance actually changed. The existing preset
// transaction checks both snapshots and rolls them back if the editor rejects.
export function restorePresetDefault(home, options, commit) {
  if (!home || !readTuning(home).offStartRestore?.key) return commit([]);
  const file = localTuning(home);
  return withTuningLock(home, (_, dir, lock) => {
    const raw = fs.readFileSync(file, "utf8");
    const tuning = JSON.parse(raw.replace(/^\uFEFF/, ""));
    const current = desktopEffort(dir, options);
    const saved = priorEffort(current, tuning.offStartRestore);
    if (!saved) return commit([]);
    const profile = effortChange(current, saved.previous, lock, saved.quote);
    tuning.offStartRestore = null;
    const settings = settingChange(current.root, file, raw, JSON.stringify(tuning,null,2), lock);
    return profile.current === profile.baseline ? commit([settings]) : commit([profile, settings], true);
  });
}

// An existing Off value is not permission to choose a different native level.
function nativeOff(current, saved) {
  return current.value === "off" && (!saved || saved.previous === "off");
}

export function setOffStartRetry(enable, dshHome, options) {
  return setOffDefault(enable, dshHome, options, true);
}

export function setOffDefault(enable, dshHome, options, combined = false) {
  localTuning(dshHome);
  return withTuningLock(dshHome, (file, home, lock) => {
    const current = desktopEffort(home, options);
    const revision = fileRevision(file);
    const tuning = readTuning(home);
    const saved = priorEffort(current, tuning.offStartRestore);
    const value = enable ? "off" : saved?.previous ?? current.value;
    // A repeat save may only change the legacy combined setting or clear
    // this model's own restore record. Never consume another model's record.
    const ownsRecord = tuning.offStartRestore?.key === current.key;
    const changeSettings = enable ? combined : ownsRecord || (combined && tuning.offStartRestore === undefined);
    if (value === current.value && !changeSettings) {
      return {previous:current.value, reasoningEffort:value, tuning, nativeOff:nativeOff(current, saved)};
    }
    const restore = saved || {key:current.key, previous:current.value, quote:current.quote};
    const patch = {offStartRestore:enable ? restore : null};
    if (combined && enable) Object.assign(patch, {refusalRetry:true, refusalRetryEffort:""});
    const result = editEffort(current, value, lock, check => saveTuning(file, patch, home, () => {
      check();
      localTuning(home);
      if (fileRevision(file) !== revision) throw Error("插件设置已被其他程序修改，未覆盖新的设置。");
    }), enable ? undefined : restore.quote);
    return {...result, nativeOff:nativeOff(current, saved)};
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
      : key === "reasoningPrefixChars"
        ? (Number.isInteger(value) && value >= 128 && value <= 8000 ? value : "invalid")
      : key === "compactionGuard"
        ? (GUARD_MODES.includes(value) ? value : "invalid")
      : key === "extraPatches"
        ? (Array.isArray(value) ? value.map(Number).join(",") : "invalid")
        : (typeof value === "boolean" ? value : "invalid");
    logAudit("tuning_setting", { key, from: auditValue(before[key]), to: auditValue(effective[key]) }, auditHome);
  }
  return effective;
}
