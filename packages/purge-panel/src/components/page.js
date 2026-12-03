// Full-page shell for the left sidebar entry. Replaces the old right-sidebar
// drawer: same components, but laid out like a DSH settings page (host font,
// host tokens, one column, explanations in "?" tips instead of paragraphs).
import { h, useState, useCallback } from "../shared/react.js";
import { PURGE_CSS, NATIVE_CSS, PAGE_CSS } from "../styles/index.js";
import { compatibilityLevelText, useT } from "../shared/locale.js";
import { InjectSettings } from "./inject-settings.js";
import { Btn, HelpTip } from "./primitives.js";
import { patchEvidence, patchGroupCounts } from "./patch-status.js";
import { PurgifySection } from "./settings-form.js";
import { RulesSection } from "./rules.js";
import { SkillsSection } from "./skills.js";
import { CommunityMaintenance, StatusExtras } from "./maintenance.js";
import { __dshPurgeDrill } from "../vendor/drill.js";
import { readDrillAuth, setDock, requestDrill } from "../state/dock.js";

// Tab metadata. Built lazily so labels resolve in the host locale.
const panelTabs = (t) => [
  ["status", t("table.status"), t("panel.s-1dnpjv")],
  ["prompt", t("group.prompt"), t("panel.s-13tg8z")],
  ["rules", t("panel.s-nvth"), t("panel.s-1g9aet")],
  ["skills", t("panel.s-hgn1"), t("panel.dsh-tcvgy3")],
  ["drill", t("dock.drill"), t("panel.s-1l022w")],
  ["more", t("panel.s-i012"), t("panel.s-b1nbr9")],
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
      t("panel.s-1akn1w"),
      h(
        "b",
        null,
        level
          ? compatibilityLevelText(t, level)
          : info?.ok === false
            ? t("panel.s-i0bjbj")
            : t("panel.s-fvd36"),
      ),
      h(
        HelpTip,
        { title: t("panel.s-ao19lt") },
        compat.message ||
          t("panel.qualified-dsh-k5qp79"),
      ),
    ),
    h(
      "span",
      { className: "dshpp-strip-item" },
      t("panel.s-heoz4e"),
      h(
        "b",
        null,
        counts
          ? `${counts.applied}/${counts.denom}`
          : t("evidence." + evidence.kind),
        counts?.na > 0 ? ` · ${counts.na}${t("panel.s-1r4713")}` : "",
      ),
      h(
        HelpTip,
        { title: t("panel.s-bwp5so") },
        t("panel.s-1r2fde"),
      ),
    ),
    h(
      "span",
      { className: "dshpp-strip-item" },
      t("panel.s-ezs58"),
      h("b", null, info?.plugin_version || __PANEL_VERSION__),
    ),
  );
}

/** 磁盘归档与进程入口分别呈现；不能从磁盘写入推断运行时已加载。 */
export function LayoutNotice({ info }) {
  const t = useT();
  if (!info || (!info.asar_still_sealed && !info.host_layout)) return null;
  if (info.host_layout?.family === "tauri") {
    return h(
      "p",
      { className: "dshpp-note", role: "status" },
      info.host_layout.note,
    );
  }
  const sealed = info.asar_still_sealed === true;
  const note =
    info.host_layout?.note ||
    t("panel.app-asar-312wj7");
  const handoff = info.asar_handoff
    ? `${t("panel.s-1nj6cu")}${{ not_scheduled: t("panel.s-1madbp"), archive_reappeared: t("panel.s-jzenyg"), backup_missing: t("panel.s-17nx9m"), unknown_target: t("panel.s-ktl00"), unreadable: t("panel.s-1xz6x4"), starting: t("panel.s-rrf8dw"), ready: t("panel.s-1fv926"), waiting_for_quit: t("panel.macos-q-windows-wbvatj"), waiting_for_unlock: t("panel.s-1llv65"), moving: t("panel.s-1l1bwv"), complete: t("panel.dsh-104b3r"), already_unsealed: t("panel.dsh-ifnrd0"), failed: t("panel.s-tav0lt"), expired: t("panel.s-1s8mou"), helper_stopped: t("panel.s-1f5deo") }[info.asar_handoff.phase] || info.asar_handoff.phase}。`
    : "";
  const failure = info.asar_handoff?.error;
  const detail = info.asar_handoff?.detail
    ? `${t("panel.s-ljz23")}${info.asar_handoff.detail}${failure?.win32_code != null ? `${t("panel.windows-2s1zfp")}${failure.win32_code}）` : ""}`
    : "";
  const layout = info.host_layout;
  if (
    info.ok !== false &&
    info.surface === "web" &&
    layout?.disk?.surface === "web" &&
    layout.state === "unknown_runtime" &&
    layout.process?.entry_layout === "unknown" &&
    layout.process.matches_target === null &&
    layout.disk.archive_exists === null &&
    layout.disk.unpacked_exists === null &&
    !info.desktop_exe &&
    !info.desktop_install &&
    !sealed &&
    !layout.errors?.length &&
    info.asar_handoff?.phase === "unknown_target" &&
    !info.asar_handoff.error &&
    !info.asar_handoff.detail
  ) {
    return h(
      "details",
      { className: "dshpp-layout-details" },
      h("summary", null, t("panel.web-1tblh6")),
      h(
        "p",
        { className: "dshpp-note" },
        t("panel.web-1hjt1h"),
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
    info.host_layout?.disk?.archive_exists === true
      ? t("panel.app-asar-1c5hma")
      : "";
  if (sealed || !confirmed) {
    return h(
      "p",
      { className: "dshpp-warn", role: "status" },
      note,
      diskNote,
      handoff,
      detail,
    );
  }
  // 换包正常时只留一行确认，说明折进 details：它讲的是"入口不代表已重载"，
  // 属于常驻解释，不该每次都占一行注意力。
  return h(
    "details",
    { className: "dshpp-layout-details" },
    h("summary", null, t("panel.s-1rwo18")),
    h("p", { className: "dshpp-note" }, note, diskNote, handoff, detail),
  );
}

/** 界面与后端不是同一份包时，必须显眼提示——否则用户会以为设置没生效。 */
export function VersionNotice({ info }) {
  const t = useT();
  if (info && info.ok === false) {
    return h(
      "p",
      { className: "dshpp-warn", role: "status" },
      `${t("panel.s-1m0da9")}${info.error || t("panel.s-19d2at")}${t("panel.dsh-9a1urt")}`,
    );
  }
  const backend = info?.plugin_version;
  if (!backend || backend === __PANEL_VERSION__) return null;
  return h(
    "p",
    { className: "dshpp-warn", role: "status" },
    `${t("panel.s-ga7i7v")}${backend}${t("panel.s-wo8dhr")}${__PANEL_VERSION__}${t("panel.dsh-ktnva2")}`,
  );
}

export function PurgePage() {
  const t = useT();
  const [tab, setTab] = useState("status");
  const [visited, setVisited] = useState({ status: true });
  const [info, setInfo] = useState(null);
  const select = (id) => {
    setTab(id);
    setVisited((v) => Object.assign({}, v, { [id]: true }));
  };
  const mergeInfo = useCallback((s) => s && setInfo(s), []);
  const tabs = panelTabs(t);
  const active = tabs.find((row) => row[0] === tab) || tabs[0];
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
                t("panel.s-fn8tck") + __PANEL_VERSION__,
              )
            : null,
        ),
      ),
    ),
    h(VersionNotice, { info }),
    h(LayoutNotice, { info }),
    h(
      "nav",
      { className: "dshpp-page-tabs", role: "tablist" },
      tabs.map(([id, label]) =>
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
        h(StatusStrip, { info }),
        h(PurgifySection, {
          page: "status",
          active: tab === "status",
          onStatus: mergeInfo,
        }),
        h(StatusExtras),
        h(CommunityMaintenance, { localVersion: info?.plugin_version || "" }),
      ),
      h(
        "div",
        { hidden: tab !== "prompt", className: "dshpp-sec" },
        visited.prompt ? h(PurgifySection, { page: "prompt" }) : null,
        visited.prompt ? h(InjectSettings) : null,
      ),
      h(
        "div",
        { hidden: tab !== "rules", className: "dshpp-sec" },
        visited.rules ? h(RulesSection) : null,
      ),
      h(
        "div",
        { hidden: tab !== "skills", className: "dshpp-sec" },
        visited.skills ? h(SkillsSection) : null,
      ),
      h(
        "div",
        { hidden: tab !== "more", className: "dshpp-sec" },
        visited.more ? h(PurgifySection, { page: "more" }) : null,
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
                  h(
                    "p",
                    { className: "dshpp-muted" },
                    t("panel.s-djsf0c"),
                  ),
                  h(
                    Btn,
                    {
                      kind: "primary",
                      onClick: () => {
                        setDock({ tab: "drill", authOpen: true });
                        requestDrill("auth");
                      },
                    },
                    t("panel.s-cr06u"),
                  ),
                ),
          )
        : null,
    ),
    h(
      "footer",
      { className: "dshpp-page-foot" },
      __COMMUNITY__
        ? t("panel.yujunzhixue-dsh-purge-1-1-71-mit-b9tbjs")
        : t("panel.yujunzhixue-dsh-purge-1-1-71-mit-1aw3mh"),
    ),
  );
}

export { PurgeGlyph };
