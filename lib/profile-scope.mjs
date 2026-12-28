// Standalone update helpers and the CLI have no live Loader context.
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { bundledWebEntry, resolveProfile } from "./instance.js";
import { assertNoLinkedDescendants } from "./path-boundary.js";
import { createRequire } from "node:module";
import { flattenTargetPaths } from "./core/shared.mjs";
import { applicationTargets } from "./preset-files.mjs";
import { runtimeOnly } from "./preset-scope.mjs";
import { assertBackupPublished } from "./atomic-writers.js?backup=638";

// The standalone installer also imports tuning before dependencies exist.
const require = createRequire(import.meta.url);

export function profileRuntimeOnly(home, options = {}) {
  if (!home) return false;
  const root = path.join(home, "profiles");
  if (
    !fs.statSync(root, { throwIfNoEntry: false }) &&
    !options.profile &&
    !(options.env || process.env).PURGE_PROFILE_DIR &&
    !(options.env || process.env).DSH_PROFILE
  )
    return false;
  const { directory } = resolveProfile(home, options);
  const file = path.join(directory, "cordis.patch.yml");
  let text;
  try {
    text = fs.readFileSync(file, "utf8");
  } catch (error) {
    if (error.code === "ENOENT") return false;
    throw error;
  }
  const doc = require("yaml").parseDocument(text);
  if (doc.errors.length)
    throw Error("无法读取预设范围 " + file + " · " + doc.errors[0].message);
  return documentRuntimeOnly(doc);
}

function documentRuntimeOnly(doc) {
  const {isSeq, isMap, isAlias} = require("yaml");
  const visit = (node) => {
    if (isSeq(node)) return node.items.some(visit);
    if (!isMap(node)) return false;
    if (
      node.get("id") === "dsh-purge" ||
      ["dsh-purge-community", "dsh-purge"].includes(node.get("name"))
    ) {
      const cfg = node.get("config", true);
      // A linked/merged configuration cannot be assumed to select all presets.
      if (isAlias(cfg) || (isMap(cfg) && cfg.has("<<"))) return true;
      if (isMap(cfg)) {
        if (cfg.has("presetMode"))
          return runtimeOnly({ presetMode: cfg.get("presetMode") });
        if (cfg.has("includePresets")) return true;
      }
    }
    return visit(node.get("insert", true));
  };
  return visit(doc.contents);
}

// Only replace the selected scalar. Re-serializing a Cordis document can
// change unrelated plugin configuration, line endings, comments or tags.
export const efforts = ["off", "low", "medium", "high", "max"];
export function desktopEffort(home, {profile, config} = {}) {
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
  const {isMap, isScalar, isSeq, parseDocument} = require("yaml");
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

// Already-native fixes can also count as "applied". Only flag a shared write
// on a session target. Existing desktop shell and profile launchers are shared.
export function sharedPatchEvidence(state, core) {
  if (!state.ai_base)
    return { shared_patch_error: "未定位到宿主，无法核对共享补丁。" };
  if (core.hostCleanMarkersPresent(state.ai_base))
    return { shared_patch_detected: true };
  try {
    for (const file of flattenTargetPaths(
      applicationTargets(state.files, state.dsh_home, state.ai_base),
    )) {
      if (core.isUserProfilePatchFile(file)) continue;
      const backup = file + ".dshpurge.bak";
      const stat = fs.lstatSync(backup, { throwIfNoEntry: false });
      if (!stat) {
        if (/\[dsh-purge\]|__dshPurge/.test(fs.readFileSync(file, "utf8")))
          return {
            shared_patch_error: "宿主存在 Purge 标记且缺少备份 · " + file,
          };
        continue;
      }
      assertBackupPublished(backup, fs);
      if (!stat.isFile() || !stat.size) throw Error("异常备份文件 " + backup);
      if (
        stat.size !== fs.statSync(file).size ||
        !fs.readFileSync(file).equals(fs.readFileSync(backup))
      )
        return { shared_patch_detected: true };
    }
    return { shared_patch_detected: false };
  } catch (error) {
    return { shared_patch_error: "无法核对共享补丁 · " + error.message };
  }
}
