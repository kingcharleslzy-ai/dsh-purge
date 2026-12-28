// Standalone update helpers and the CLI have no live Loader context.
import fs from "node:fs";
import path from "node:path";
import { resolveProfile } from "./instance.js";
import { parseDocument, isMap, isSeq } from "./yaml-runtime.mjs";
import { flattenTargetPaths } from "./core/shared.mjs";
import { applicationTargets } from "./preset-files.mjs";
import { runtimeOnly } from "./preset-scope.mjs";
import { assertBackupPublished } from "./atomic-writers.js?backup=638";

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
  const doc = parseDocument(text);
  if (doc.errors.length)
    throw Error("无法读取预设范围 " + file + " · " + doc.errors[0].message);
  return documentRuntimeOnly(doc);
}

export function documentRuntimeOnly(doc) {
  const visit = (node) => {
    if (isSeq(node)) return node.items.some(visit);
    if (!isMap(node)) return false;
    if (
      node.get("id") === "dsh-purge" ||
      ["dsh-purge-community", "dsh-purge"].includes(node.get("name"))
    ) {
      const cfg = node.get("config", true);
      // A linked/merged configuration cannot be assumed to select all presets.
      if (cfg?.resolve || (isMap(cfg) && cfg.has("<<"))) return true;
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
