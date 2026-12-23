// A profile edit reloads the plugin. Host files must be verified before the
// editor commits. The editor has its own rollback on a rejected hot reload.
import { atomicWriteSync } from "./atomic-files.js";
import { manualApplyProfileError } from "./manual-apply-profile.js";
import { resolveInstance } from "./instance.js";
import { shellStatus } from "./preset-files.mjs";
import { scopePatch } from "./preset-scope.mjs";
import { writeInjectConfig } from "./inject-config.js?scope=1";
import * as core from "./core.js";

// Survives a panel refresh or Cordis reload, never a process restart.
const pending = Symbol.for("dsh-purge.preset-pending-restart.v1");
function restartSet() {
  return (globalThis[pending] ??= new Set());
}
export function presetRestartRequired(host) {
  return !!host && !!globalThis[pending]?.has(host);
}

export async function commitPresetRestore(plan, save, write = atomicWriteSync) {
  if (plan.errors.length)
    throw Error(
      "预检失败，未写入。" +
        plan.errors.map(([file, error]) => file + " · " + error).join("\n"),
    );
  for (const row of plan.writes) row.check();
  const completed = [];
  try {
    for (const row of plan.writes) {
      write(row.target, row.baseline, undefined, {
        mode: row.mode,
        beforeRename: () => row.check(),
      });
      completed.push(row);
    }
    for (const row of completed) row.check(row.baseline);
    const result = await save();
    if (!result?.ok) throw Error(result?.error || "DSH 未确认保存预设范围。");
    return result;
  } catch (error) {
    const failed = [];
    for (const row of completed.reverse()) {
      try {
        write(row.target, row.current, undefined, {
          beforeRename: () => row.check(row.baseline),
        });
        row.check();
      } catch (cause) {
        failed.push(row.file + " · " + cause.message);
      }
    }
    if (failed.length)
      throw Error(
        error.message + "。文件回滚不完整，已保留备份。\n" + failed.join("\n"),
        { cause: error },
      );
    throw error;
  }
}

export async function savePresetSelection(ctx, cfg, body, presets) {
  // Validate against the displayed roster before doing any work. The editor
  // compares again under its lock, including concurrent changes from another UI.
  const scope = scopePatch(cfg, body, presets);
  const save = () => writeInjectConfig(ctx, body, presets);
  if (scope.presetMode !== "allowlist") return save();
  if (body.applyScope !== true)
    throw Error("请刷新到新版预设页，确认保存并生效。");
  const target = resolveInstance();
  if (!target.resolved)
    throw Error(target.reason || core.missingAiBaseMessage());
  const state = await core.gatherState({
    aiBase: target.host,
    surface: target.surface,
  });
  const guard = manualApplyProfileError(state);
  if (guard) throw Error(guard);
  if (!state.ai_base || state.ai_base !== target.host)
    throw Error("宿主路径已变化，请刷新后重试。");
  if (typeof core.planPresetRestore !== "function")
    throw Error("宿主仍在运行旧版插件，请完整退出并重新打开 DSH。");
  const plan = await core.planPresetRestore(state);
  const result = await commitPresetRestore(plan, save);
  if (plan.writes.length) restartSet().add(target.host);
  return {
    ...result,
    transition: {
      restored: plan.writes.length,
      shell: shellStatus(state),
      restart_required: presetRestartRequired(target.host),
      surface: target.surface,
    },
  };
}
