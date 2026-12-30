import { runtimeRepairDetails } from "./runtime-error.js";
import { diagnosticText } from "./locale.js";

// Presentation of apply results only. Never converts unknown or failed work into success.
export function incompleteApplyDetail(result, t) {
  const parts = Array.isArray(result.resume_errors)
    ? [...result.resume_errors]
    : [];
  if (result.failed > 0) {
    const ids = (Array.isArray(result.failed_items) ? result.failed_items : [])
      .map((item) => item?.id)
      .filter((id) => id != null)
      .join(",");
    parts.push(
      t("restart.incomplete.patches", {
        failed: String(result.failed),
        ids: ids || "?",
      }),
    );
  }
  const liangshen = result.cmd_flash?.liangshenDetails;
  if (liangshen?.ok === false && Array.isArray(liangshen.files)) {
    const label = t("apply.liangshenFilter");
    for (const row of liangshen.files) {
      if (row.error)
        parts.push(
          [
            label !== "apply.liangshenFilter" ? label : "梁神提示词过滤",
            row.file,
            diagnosticText(row.error),
          ].join(" · "),
        );
    }
  } else if (result.cmd_flash?.ok === false)
    parts.push(
      t("restart.incomplete.flash", {
        entry: String(result.cmd_flash.entry || "unknown"),
      }),
    );
  if (result.host_written === false) parts.push(t("restart.incomplete.host"));
  if (result.hook_restore_failed === true)
    parts.push(t("restart.incomplete.restore"));
  if (
    result.cli_repair?.ok === false &&
    result.cli_repair.notApplicable !== true
  )
    parts.push(
      t("restart.incomplete.runtime"),
      ...runtimeRepairDetails(result.cli_repair),
    );
  return parts.length ? parts.join("；") : t("restart.incomplete.unknown");
}

// Older backends returned HTTP 200 and ok:true even with rollback errors.
export function restoreFailure(result, t) {
  if (result?.error) return result.error;
  const failures = Array.isArray(result?.failed) ? [...result.failed] : [];
  if (Array.isArray(result?.errors)) failures.push(...result.errors);
  for (const error of Array.isArray(result?.patches?.errors)
    ? result.patches.errors
    : [])
    failures.push(Array.isArray(error) ? error.join(" · ") : error);
  function inspect(value, path) {
    if (
      typeof value === "string" &&
      /^(?:error(?:_\w+)?|\w+_failed|external_bak_stale|kept_in_bin_bak)(?:$|:)/i.test(
        value,
      )
    )
      failures.push(path + " · " + value);
    if (!value || typeof value !== "object") return;
    if (value.error || value.ok === false)
      failures.push(path + " · " + (value.error || "failed"));
    for (const [key, item] of Object.entries(value))
      inspect(item, path + "/" + key);
  }
  inspect(result?.shim, "shim");
  inspect(result?.flash, "flash");
  if (
    result?.ok !== true ||
    result.complete === false ||
    result.failed > 0 ||
    result.errors > 0 ||
    result.patches?.errors > 0 ||
    failures.length
  )
    return t("revert.failed", {
      detail: failures.join("\n") || String(result?.errors || "?"),
    });
  return "";
}
