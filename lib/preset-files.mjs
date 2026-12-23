// A whitelist transition may only roll back recognised edits to the running
// installation. A desktop launcher is process-wide and owns no session.
import path from "node:path";
import { within } from "./checked-path.js";
import { flattenTargetPaths } from "./core/shared.mjs";

export const shellPatchIds = Object.freeze([45, 46, 82, 83, 92]);

export function userOwned(file, home, host) {
  return (
    (home && within(home, file) && !(host && within(host, file))) ||
    /[\\/]\.agent-presets[\\/]|[\\/]profiles[\\/][^\\/]+[\\/]cordis\.patch\.yml$/i.test(
      file,
    )
  );
}

export function applicationTargets(files, home, host) {
  const shell = new Set(
    flattenTargetPaths({ shell: files?.["desktop-shell"] }).map((f) =>
      path.normalize(f),
    ),
  );
  const result = {};
  for (const [key, value] of Object.entries(files || {})) {
    if (key === "desktop-shell") continue;
    const paths = [value].flat().filter((f) => f && !userOwned(f, home, host));
    if (paths.some((f) => shell.has(path.normalize(f))))
      throw Error("桌面外壳和会话目标重叠，已停止还原。");
    result[key] = paths;
  }
  return result;
}

export function shellStatus(state) {
  return shellPatchIds.filter((id) => state.patch_status?.[id] === "applied");
}
