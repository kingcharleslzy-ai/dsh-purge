// Full-page shell for the left sidebar entry. Replaces the old right-sidebar
// drawer: same components, but laid out like a DSH settings page (host font,
// host tokens, one column, explanations in "?" tips instead of paragraphs).
import { h, useState, useCallback } from "../shared/react.js";
import { PURGE_CSS, NATIVE_CSS, PAGE_CSS } from "../styles/index.js";
import { compatibilityLevelText, useT } from "../shared/locale.js";
import { HelpTip } from "./primitives.js";
import { patchEvidence, patchGroupCounts } from "./patch-status.js";
import { PurgifySection } from "./settings-form.js";
import { StatusExtras } from "./maintenance.js";

function PurgeGlyph({ size = 18 } = {}) {
  return h(
    "svg",
    {
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: 1.6,
      "aria-hidden": true,
    },
    h("path", { d: "M12 3l7 3v6c0 4.2-2.9 7.4-7 9-4.1-1.6-7-4.8-7-9V6l7-3z" }),
    h("path", { d: "M9.5 12.2l1.8 1.8 3.4-3.6" }),
  );
}

export function StatusStrip({ info }) {
  const t = useT();
  const evidence = patchEvidence(info);
  const counts =
    evidence.kind === "detail" ? patchGroupCounts(evidence.rows) : null;
  const compat = info?.compatibility || {};
  const level = compat.level || "";
  const ok = level === "qualified";
  return h(
    "div",
    { className: "dshpp-strip" },
    h(
      "span",
      { className: "dshpp-strip-item" },
      h("i", {
        className: "dshpp-dot " + (ok ? "is-ok" : level ? "is-warn" : ""),
      }),
      "DSH ",
      h("b", null, compat.host_version || "…"),
      compat.cli_version &&
        compat.cli_version !== "unknown" &&
        compat.cli_version !== compat.host_version
        ? h("small", null, " · CLI ", compat.cli_version)
        : null,
    ),
    h(
      "span",
      { className: "dshpp-strip-item" },
      t("page.compatibility"),
      h(
        "b",
        null,
        level
          ? compatibilityLevelText(t, level)
          : info?.ok === false
            ? t("page.readError")
            : t("page.checking"),
      ),
      h(
        HelpTip,
        { title: t("page.compatHelp") },
        compat.message || t("page.compatHint"),
      ),
    ),
    h(
      "span",
      { className: "dshpp-strip-item" },
      t("page.written"),
      h(
        "b",
        null,
        counts
          ? `${counts.applied}/${counts.denom}`
          : t("evidence." + evidence.kind),
        counts?.na > 0 ? t("page.notApplicable", { n: counts.na }) : "",
      ),
      h(HelpTip, { title: t("page.hostPatches") }, t("page.writtenHint")),
    ),
    h(
      "span",
      { className: "dshpp-strip-item" },
      t("page.plugin"),
      h("b", null, info?.plugin_version || __PANEL_VERSION__),
    ),
  );
}

/** 磁盘归档与进程入口分别呈现；不能从磁盘写入推断运行时已加载。 */
export function LiangshenNotice({ info }) {
  const t = useT();
  const result = info?.liangshen_prompt;
  if (!result?.files?.length) return null;
  const labels = {
    already: t("page.filterApplied"),
    pending: t("page.filterPending"),
    pattern_miss: t("page.filterMiss"),
    error: t("page.filterError"),
  };
  return h(
    "details",
    {
      className:
        result.status === "already" ? "dshpp-layout-details" : "dshpp-warn",
      open: result.ok === false,
    },
    h(
      "summary",
      null,
      t("page.filter"),
      labels[result.status] || result.status,
    ),
    result.files.map((row) =>
      h(
        "p",
        { className: "dshpp-note", key: row.file },
        [labels[row.status] || row.status, row.file, row.error]
          .filter(Boolean)
          .join(" · "),
      ),
    ),
  );
}

/**
 * 运行状态一句话提示：只根据当前状态判断正常 / 异常，详细日志收进悬停标题。
 */
export function layoutVerdict(info) {
  const layout = info?.host_layout || {};
  const phase = info?.asar_handoff?.phase || "";
  const active = [
    "starting",
    "ready",
    "waiting_for_quit",
    "waiting_for_unlock",
    "moving",
  ].includes(phase);
  const failed = [
    "failed",
    "expired",
    "helper_stopped",
    "unreadable",
    "backup_missing",
  ].includes(phase);
  const archive = info?.asar_still_sealed === true ||
    layout.disk?.archive_exists === true;
  const unpacked =
    layout.state === "unpacked_entry" &&
    layout.process?.matches_target === true &&
    layout.disk?.archive_exists === false &&
    layout.disk?.runtime_link !== true;
  if (unpacked && !archive && !active && !failed)
    return { kind: "ok", key: "layout.ok" };
  if (active) return { kind: "warn", key: "layout.running" };
  if (failed) return { kind: "warn", key: "layout.failed" };
  if (archive) return { kind: "warn", key: "layout.archive" };
  return { kind: "warn", key: "layout.unknown" };
}

export function LayoutNotice({ info }) {
  const t = useT();
  if (
    !info ||
    (info.asar_still_sealed === undefined &&
      !info.host_layout &&
      !info.asar_handoff)
  )
    return null;
  if (info.host_layout?.family === "tauri") return null;
  const layout = info.host_layout || {};
  if (
    info.ok !== false &&
    info.surface === "web" &&
    layout.disk?.surface === "web" &&
    !info.asar_still_sealed &&
    !layout.errors?.length
  )
    return null;
  const verdict = layoutVerdict(info);
  const detail = [
    info.asar_handoff?.detail,
    layout.note,
    info.asar_handoff?.error?.win32_code != null
      ? t("page.windowsError", { code: info.asar_handoff.error.win32_code })
      : "",
  ]
    .filter(Boolean)
    .join(" ");
  return h(
    "p",
    {
      className: verdict.kind === "ok" ? "dshpp-note dshpp-layout-ok" : "dshpp-warn",
      role: "status",
      title: detail || undefined,
    },
    t(verdict.key),
  );
}

/** 界面与后端不是同一份包时，必须显眼提醒——否则用户会以为设置没生效。*/
export function VersionNotice({ info }) {
  const t = useT();
  if (info && info.ok === false) {
    return h(
      "p",
      { className: "dshpp-warn", role: "status" },
      t("page.error", { error: info.error || t("page.unavailable") }),
    );
  }
  const backend = info?.plugin_version;
  if (!backend || backend === __PANEL_VERSION__) return null;
  return h(
    "p",
    { className: "dshpp-warn", role: "status" },
    t("page.mismatch", { backend, panel: __PANEL_VERSION__ }),
  );
}

export function PurgePage() {
  const [info, setInfo] = useState(null);
  const limited = info?.paused || info?.resume_restart_required;
  const mergeInfo = useCallback((s) => {
    if (s) setInfo(s);
  }, []);
  return h(
    "div",
    { className: "dshpp-page" },
    h("style", null, PURGE_CSS + NATIVE_CSS + PAGE_CSS),
    h(
      "header",
      { className: "dshpp-page-head" },
      h("span", { className: "dshpp-page-glyph" }, h(PurgeGlyph, { size: 20 })),
      h(
        "div",
        { className: "dshpp-page-title" },
        h("h1", null, "Purge"),
        h(
          "p",
          null,
          __COMMUNITY__
            ? h(
                "span",
                { className: "dshpp-page-ver" },
                h("span", null, "社区版 " + __PANEL_VERSION__),
              )
            : null,
        ),
      ),
    ),
    h(VersionNotice, { info }),
    h(LayoutNotice, { info }),
    !limited && h(LiangshenNotice, { info }),
    h(
      "div",
      { className: "dshpp-page-body" },
      h(
        "div",
        { className: "dshpp-sec" },
        !info?.runtime_only && h(StatusStrip, { info }),
        h(PurgifySection, {
          page: "status",
          community: __COMMUNITY__,
          active: true,
          onStatus: mergeInfo,
        }),
        info?.ok &&
          !limited &&
          !info?.runtime_only &&
          h(StatusExtras, { status: info, onStatus: mergeInfo }),
      ),
    ),
  );
}
