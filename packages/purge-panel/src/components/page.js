// Full-page shell for the left sidebar entry. Replaces the old right-sidebar
// drawer: same components, but laid out like a DSH settings page (host font,
// host tokens, one column, explanations in "?" tips instead of paragraphs).
import { h, useState, useCallback } from "../shared/react.js";
import { PURGE_CSS, NATIVE_CSS, PAGE_CSS } from "../styles/index.js";
import {
  compatibilityLevelText,
  diagnosticText,
  useT,
} from "../shared/locale.js";
import { PresetSettings } from "./preset-settings.js";
import { InjectSettings } from "./inject-settings.js";
import { Btn, HelpTip } from "./primitives.js";
import {
  plainWebLayout,
  patchEvidence,
  patchGroupCounts,
} from "./patch-status.js";
import { PurgifySection } from "./settings-form.js";
import { VersionSummary } from "./status-overview.js";
import { listedVersionNewer } from "../shared/versions.js";
import { RulesSection } from "./rules.js";
import { SkillsSection } from "./skills.js";
import { CommunityMaintenance, StatusExtras } from "./maintenance.js";
import { __dshPurgeDrill } from "../vendor/drill.js";
import { readDrillAuth, setDock, requestDrill } from "../state/dock.js";

const tabsFor = (t) => [
  ["status", t("page.tab.status"), t("page.description.status")],
  ["presets", t("page.tab.presets"), t("page.description.presets")],
  ["prompt", t("page.tab.prompt"), t("page.description.prompt")],
  ["rules", t("page.tab.rules"), t("page.description.rules")],
  ["skills", t("page.tab.skills"), t("page.description.skills")],
  ["drill", t("page.tab.drill"), t("page.description.drill")],
  ["more", t("page.tab.more"), t("page.description.more")],
];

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
        diagnosticText(compat.message) || t("page.compatHint"),
      ),
    ),
    !info?.runtime_only &&
      !info?.paused &&
      !info?.resume_restart_required &&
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
    info?.versions
      ? h(VersionSummary, { info })
      : info?.plugin_version &&
          h(
            "span",
            { className: "dshpp-strip-item" },
            t("overview.loaded"),
            h("b", null, info.plugin_version),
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

export function LayoutNotice({ info }) {
  const t = useT();
  if (
    !info ||
    (!info.asar_still_sealed && !info.host_layout && !info.asar_handoff)
  )
    return null;
  if (info.host_layout?.family === "tauri") {
    return h(
      "p",
      { className: "dshpp-note", role: "status" },
      diagnosticText(info.host_layout.note),
    );
  }
  const sealed = info.asar_still_sealed === true;
  const note =
    diagnosticText(info.host_layout?.note) || t("page.archiveUnknown");
  const phase = info.asar_handoff?.phase;
  const retry =
    info.paused || info.runtime_only || info.resume_restart_required
      ? t("page.checkHost")
      : t("page.retry");
  const action = {
    not_scheduled: t("page.notScheduled"),
    archive_reappeared: t("page.reappeared"),
    backup_missing: t("page.backupMissing"),
    unknown_target: t("page.unknownTarget"),
    unreadable: t("page.unreadable"),
    starting: t("page.starting"),
    ready: t("page.ready"),
    waiting_for_quit: t("page.waiting"),
    waiting_for_unlock: t("page.locked"),
    moving: t("page.moving"),
    complete: t("page.complete"),
    already_unsealed: t("page.unsealed"),
    failed: t("page.failed"),
    expired: t("page.expired") + retry,
    helper_stopped: t("page.stopped") + retry,
  }[phase];
  const handoff = phase ? t("page.handoff", { action: action || phase }) : "";
  const failure = info.asar_handoff?.error;
  const detail = info.asar_handoff?.detail
    ? t("page.detail") +
      info.asar_handoff.detail +
      (failure?.win32_code != null
        ? t("page.windowsError", { code: failure.win32_code })
        : "")
    : "";
  const layout = info.host_layout;
  if (phase === "unknown_target" && plainWebLayout(info)) {
    return h(
      "details",
      { className: "dshpp-layout-details" },
      h("summary", null, t("page.web")),
      h(
        "p",
        { className: "dshpp-note" },
        t("page.webDetail"),
        layout.state,
        " / ",
        info.asar_handoff.phase,
      ),
    );
  }
  const confirmed =
    info.host_layout?.state === "unpacked_entry" &&
    info.host_layout?.process?.matches_target === true &&
    info.host_layout?.disk?.archive_exists === false;
  const diskNote =
    info.host_layout?.disk?.archive_exists === true ? t("page.onDisk") : "";
  const failed = [
    "failed",
    "expired",
    "helper_stopped",
    "unreadable",
    "backup_missing",
  ].includes(phase);
  const warning =
    failed && (sealed || layout?.disk?.archive_exists)
      ? layout?.state === "archive_entry" &&
        layout.process?.matches_target === true
        ? t("page.stillArchive")
        : t("page.unconfirmed")
      : "";
  if (
    sealed ||
    failed ||
    !confirmed ||
    (layout?.disk?.runtime_link !== undefined &&
      layout.disk.runtime_link !== false)
  ) {
    return h(
      "p",
      { className: "dshpp-warn", role: "status" },
      handoff,
      note,
      diskNote,
      warning,
      detail,
    );
  }
  // 助手的完成记录会跨重启保留。当前实例已从解包目录启动，旧的打开指引已失效。
  const settled =
    !failure && (phase === "complete" || phase === "already_unsealed");
  return h(
    "details",
    { className: "dshpp-layout-details" },
    h("summary", null, t("page.unpacked")),
    h(
      "p",
      { className: "dshpp-note" },
      note,
      settled ? null : [handoff, detail],
    ),
  );
}

/** 界面与后端不是同一份包时，必须显眼提示——否则用户会以为设置没生效。 */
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
  const t = useT();
  const [tab, setTab] = useState("status");
  const [visited, setVisited] = useState({ status: true });
  const [info, setInfo] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [lastCheck, setLastCheck] = useState(null);
  const installed = info?.versions?.installed;
  const manual =
    installed &&
    lastCheck &&
    lastCheck.owner === info?.draft_namespace &&
    installed === lastCheck.installed &&
    lastCheck.previousCheck === info.versions.checkedAt;
  const header = manual
    ? {
        ...info,
        versions: {
          ...info.versions,
          available: lastCheck.available,
          error: lastCheck.available === undefined ? "check" : undefined,
        },
      }
    : info;
  function recordCheck(result) {
    const remote = result?.remoteVersion;
    const available =
      !result || (!remote && result.hasUpdate)
        ? undefined
        : listedVersionNewer(remote, installed)
          ? remote
          : "";
    setLastCheck({
      owner: info.draft_namespace,
      installed,
      previousCheck: info.versions?.checkedAt,
      available,
    });
  }
  const refresh = useCallback(() => setRefreshKey((key) => key + 1), []);
  const limited = info?.paused || info?.resume_restart_required;
  const select = (id) => {
    setTab(id);
    setVisited((v) => Object.assign({}, v, { [id]: true }));
  };
  const mergeInfo = useCallback((s) => {
    if (!s) return;
    setInfo(s);
    if (s.paused || s.resume_restart_required) {
      setTab("status");
      setVisited({ status: true });
    }
  }, []);
  const TABS = tabsFor(t);
  const active = TABS.find((row) => row[0] === tab) || TABS[0];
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
          active[2],
          __COMMUNITY__
            ? h(
                "span",
                { className: "dshpp-page-ver" },
                t("page.community") +
                  (tab === "status" && info?.plugin_version
                    ? ""
                    : __PANEL_VERSION__),
              )
            : null,
        ),
      ),
    ),
    h(VersionNotice, { info }),
    h(LayoutNotice, { info }),
    !limited && tab === "status" && h(LiangshenNotice, { info }),
    h(
      "nav",
      { className: "dshpp-page-tabs", role: "tablist" },
      (limited ? TABS.slice(0, 1) : TABS).map(([id, label]) =>
        h(
          "button",
          {
            key: id,
            type: "button",
            role: "tab",
            "aria-selected": tab === id ? "true" : "false",
            className: tab === id ? "is-on" : "",
            onClick: () => select(id),
          },
          label,
        ),
      ),
    ),
    h(
      "div",
      { className: "dshpp-page-body" },
      h(
        "div",
        { hidden: tab !== "status", className: "dshpp-sec" },
        h(StatusStrip, { info: header }),
        h(PurgifySection, {
          page: "status",
          community: __COMMUNITY__,
          active: tab === "status",
          onStatus: mergeInfo,
          displayVersions: manual ? header.versions : undefined,
          refreshKey,
        }),
        info?.ok &&
          !limited &&
          !info?.runtime_only &&
          h(StatusExtras, {
            key: "diagnostics-" + info.draft_namespace,
            status: info,
            onStatus: refresh,
          }),
        info?.ok &&
          !limited &&
          h(CommunityMaintenance, {
            key: info.draft_namespace,
            namespace: info.draft_namespace,
            surface: info.surface,
            onRefresh: refresh,
            onCheck: recordCheck,
          }),
      ),
      !limited &&
        visited.presets &&
        h(
          "div",
          { hidden: tab !== "presets", className: "dshpp-sec" },
          h(PresetSettings, {
            active: tab === "presets",
            onStatus: () => select("status"),
          }),
        ),
      h(
        "div",
        { hidden: tab !== "prompt", className: "dshpp-sec" },
        visited.prompt
          ? h(PurgifySection, { page: "prompt", community: __COMMUNITY__ })
          : null,
        visited.prompt ? h(InjectSettings) : null,
      ),
      h(
        "div",
        { hidden: tab !== "rules", className: "dshpp-sec" },
        visited.rules
          ? h(RulesSection, {
              namespace: __COMMUNITY__ ? info?.draft_namespace : undefined,
            })
          : null,
      ),
      h(
        "div",
        { hidden: tab !== "skills", className: "dshpp-sec" },
        visited.skills ? h(SkillsSection) : null,
      ),
      h(
        "div",
        { hidden: tab !== "more", className: "dshpp-sec" },
        visited.more
          ? h(PurgifySection, { page: "more", community: __COMMUNITY__ })
          : null,
      ),
      tab === "drill"
        ? h(
            "div",
            { className: "dshpp-sec dshpp-page-drill" },
            __dshPurgeDrill && __dshPurgeDrill.CSS
              ? h("style", { "data-dsh-purge-drill": "1" }, __dshPurgeDrill.CSS)
              : null,
            readDrillAuth()
              ? h(__dshPurgeDrill.Panel, { embedded: true })
              : h(
                  "div",
                  { className: "dshpp-card" },
                  h("p", { className: "dshpp-muted" }, t("page.authRequired")),
                  h(
                    Btn,
                    {
                      kind: "primary",
                      onClick: () => {
                        setDock({ tab: "drill", authOpen: true });
                        requestDrill("auth");
                      },
                    },
                    t("page.auth"),
                  ),
                ),
          )
        : null,
    ),
    h(
      "footer",
      { className: "dshpp-page-foot" },
      __COMMUNITY__ ? t("page.credit") : t("page.panelCredit"),
    ),
  );
}

export { PurgeGlyph };
