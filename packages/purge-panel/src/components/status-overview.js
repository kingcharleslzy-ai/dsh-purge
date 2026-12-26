import { h, useEffect, useState } from "../shared/react.js";
import { useT } from "../shared/locale.js";
import { useCurrentSessionId } from "../state/session-context.js";
import { apiJson } from "../api/client.js";
import { Btn, HelpTip } from "./primitives.js";
import { patchEvidence, patchGroupCounts } from "./patch-status.js";
import { patchStateCategory } from "../../../../lib/patch-state.mjs";

export function VersionSummary({ info }) {
  const t = useT();
  const disk = info.versions;
  const loaded = info.runtime_evidence?.loaded?.version || info.plugin_version;
  const installed = disk?.installed;
  const same = installed && installed === loaded;
  const field = (label, value) =>
    h(
      "span",
      { className: "dshpp-strip-item" },
      t("overview." + label),
      h("b", null, value),
    );
  return h(
    "div",
    { className: "dshpp-versions" },
    same
      ? field("identical", installed)
      : field("loaded", loaded || t("overview.unverified")),
    !same &&
      field(
        "installed",
        installed ||
          t(
            disk?.error === "missing"
              ? "overview.notFound"
              : "overview.unverified",
          ),
      ),
    disk?.available
      ? field("update", disk.available)
      : h(
          "span",
          null,
          t(
            disk?.error === "check"
              ? "overview.checkError"
              : disk?.available === ""
                ? "overview.upToDate"
                : "overview.unchecked",
          ),
        ),
  );
}

function LiveScope({ state, sessionId }) {
  const t = useT();
  const [result, setResult] = useState(null);
  useEffect(() => {
    let alive = true;
    const headers = {
      "x-purge-session": encodeURIComponent(sessionId),
      "x-purge-instance": state.draft_namespace,
    };
    apiJson("/dsh-purge/lifecycle", { headers })
      .then((data) => {
        if (!alive) return;
        setResult({
          state,
          scope:
            data?.ok &&
            data.draft_namespace === state.draft_namespace &&
            data.preset_mode === state.preset_mode &&
            data.enabled === state.enabled &&
            !data.paused &&
            !data.resume_restart_required
              ? data.selected_scope
              : null,
        });
      })
      .catch(() => {
        if (alive) setResult({ state, scope: null });
      });
    return () => {
      alive = false;
    };
  }, [state, sessionId]);
  const selected = result?.state === state ? result.scope : null;
  if (!selected)
    return h(
      "span",
      null,
      t("overview.session"),
      " · ",
      t(result?.state === state ? "overview.unverified" : "page.checking"),
    );
  const item = (label, value, excluded) =>
    h(
      "span",
      null,
      t("overview." + label),
      " ",
      h("b", null, value || t("overview.unverified")),
      excluded && " · " + t("overview.excluded"),
    );
  return [
    item(
      "session",
      t(
        selected.allowed
          ? "overview.matched"
          : selected.session_excluded
            ? "overview.excluded"
            : selected.preset_unknown || selected.model_unknown
              ? "overview.unverified"
              : "overview.noMatch",
      ),
      false,
    ),
    item("preset", selected.preset, selected.preset_excluded),
    item(
      "model",
      selected.model,
      selected.model_excluded && !selected.model_unknown,
    ),
  ].map((el, i) => h("span", { key: i }, el));
}

export function ScopeSummary({ state, active }) {
  const t = useT();
  const sessionId = useCurrentSessionId(state.draft_namespace || null);
  const summary = state.scope_summary;
  const mode = state.preset_mode;
  const scope =
    mode === "allowlist"
      ? t("overview.allowlist", { n: state.preset_count })
      : mode === "exclude" && summary
        ? t("overview.exclude", { n: summary.excluded_presets })
        : mode === "all"
          ? t("overview.all")
          : t(mode === "invalid" ? "overview.invalid" : "overview.unverified");
  const off = state.enabled === false || summary?.main === false;
  const selected = active && sessionId && summary && !off;
  return h(
    "section",
    { className: "dshpp-scope", "aria-label": t("overview.scope") },
    h(
      "div",
      { className: "dshpp-scope-title" },
      h("strong", null, t("overview.scope")),
      h(HelpTip, { title: t("overview.scope") }, t("overview.scopeHelp")),
      h("b", null, scope),
    ),
    h(
      "div",
      { className: "dshpp-scope-values", "aria-live": "polite" },
      off
        ? h("span", null, t("overview.policyOff"))
        : selected
          ? h(LiveScope, { key: sessionId, state, sessionId })
          : h("span", null, t("overview.unselected")),
      !selected &&
        summary &&
        h(
          "span",
          null,
          summary.excluded_sessions
            ? t("overview.excludeSessions", { n: summary.excluded_sessions })
            : t("overview.anySession"),
        ),
      !selected &&
        summary &&
        h(
          "span",
          null,
          summary.included_models === null
            ? t("overview.badModels")
            : summary.included_models ||
                summary.excluded_models ||
                summary.excluded_providers
              ? t("overview.modelFilter", {
                  include: summary.included_models,
                  exclude: summary.excluded_models,
                  providers: summary.excluded_providers,
                })
              : t("overview.noModelLimit"),
        ),
    ),
  );
}

// Construct from allowed fields. Do not serialize status and try to clean it:
// it may contain paths, session/preset names, prompt text and network details.
export function safeDiagnostics(state, versions) {
  const version = (v) =>
    typeof v === "string" &&
    /^\d{1,5}\.\d{1,5}\.\d{1,5}(?:-(?:rc|alpha|beta)\.\d{1,5})?$/.test(v)
      ? v
      : "?";
  const known = (v, values) => (values.includes(v) ? v : "?");
  const panel = typeof __PANEL_VERSION__ === "string" ? __PANEL_VERSION__ : "";
  const info = state?.ok === true ? state : {};
  const update = (versions ?? info.versions)?.available;
  const lines = [
    "Purge Community · panel " +
      version(panel) +
      " · loaded " +
      version(info.runtime_evidence?.loaded?.version || info.plugin_version) +
      " · installed " +
      version(info.versions?.installed) +
      " · update " +
      (update === "" ? "none" : version(update)),
    "DSH " +
      version(info.compatibility?.host_version) +
      " · " +
      known(info.platform, ["win32", "darwin", "linux", "android"]) +
      " · " +
      known(info.surface, ["web", "desktop", "tui", "headless"]),
    "Compatibility " +
      known(info.compatibility?.level, [
        "qualified",
        "mixed",
        "unverified",
        "kernel-verified",
        "sealed",
        "missing",
        "no-host",
        "unsupported",
        "unknown",
      ]),
    "Runtime " +
      known(info.runtime_evidence?.host_patches?.state, [
        "loaded_observed",
        "pending_reload",
        "stale_record",
        "version_mismatch",
        "stamp_renewed",
        "unconfirmed_after_reload",
        "legacy_unverified",
        "not_applied",
      ]),
    "Scope " +
      known(info.preset_mode, ["all", "allowlist", "exclude", "invalid"]) +
      " · " +
      (info.paused
        ? "paused"
        : info.enabled === false
          ? "off"
          : info.enabled === true
            ? "on"
            : "?"),
  ];
  const { kind, rows } = patchEvidence(info);
  if (kind !== "detail") return [...lines, "Patches " + kind].join("\n");
  const c = patchGroupCounts(rows);
  lines.push(
    "Disk " +
      c.applied +
      "/" +
      c.denom +
      " · pending " +
      c.pending +
      " · issues " +
      c.issues +
      " · off " +
      c.off +
      " · N/A " +
      c.na,
  );
  const issues = rows.filter((r) =>
    ["unknown", "broken"].includes(patchStateCategory(r, r.st)),
  );
  if (issues.length)
    lines.push(
      issues
        .slice(0, 100)
        .map(
          (r) =>
            "#" +
            r.id +
            " " +
            known(r.st, [
              "unknown",
              "unreadable",
              "unlocated",
              "partial",
              "missing_file",
              "unmatched",
              "skipped",
              "drifted",
            ]),
        )
        .join(", "),
    );
  return lines.join("\n");
}

export function CopyDiagnostics({ state, versions }) {
  const t = useT();
  const [feedback, setFeedback] = useState(null);
  useEffect(() => {
    if (!feedback?.copied) return;
    const timer = setTimeout(() => setFeedback(null), 2500);
    return () => clearTimeout(timer);
  }, [feedback]);
  async function copy() {
    const text = safeDiagnostics(state, versions);
    try {
      await navigator.clipboard.writeText(text);
      setFeedback({ state, copied: true });
    } catch {
      setFeedback({ state, text });
    }
  }
  return h(
    "div",
    { className: "dshpp-copy" },
    h(
      Btn,
      {
        tiny: true,
        disabled: !state,
        title: t("overview.copyHelp"),
        onClick: copy,
      },
      t("overview.copy"),
    ),
    feedback?.state === state &&
      feedback &&
      (feedback.copied
        ? h("span", { role: "status" }, t("overview.copied"))
        : h(
            "label",
            null,
            t("overview.copyBlocked"),
            h("textarea", {
              readOnly: true,
              rows: 7,
              value: feedback.text,
              onFocus: (e) => e.target.select(),
            }),
          )),
  );
}
