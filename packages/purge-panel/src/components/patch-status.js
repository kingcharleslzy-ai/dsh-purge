import {
  patchNotApplicable,
  patchStateCategory,
  summarizePatchRows,
} from "../../../../lib/patch-state.mjs";
// UI derived from YuJunZhiXue/dsh-purge 1.1.71 (MIT). See LICENSE.
import { h, react, useEffect, useState } from "../shared/react.js";
import { diagnosticText, useT } from "../shared/locale.js";
import { Pill, HelpTip } from "./primitives.js";
import { apiJson, hostText } from "../api/client.js";

export function statusKind(st) {
  if (st === "applied" || st === "already") return "ok";
  if (st === "pending") return "wait";
  if (st === "unmatched") return "bad";
  if (st === "partial") return "bad";
  if (st === "drifted") return "bad";
  if (st === "disabled") return "muted";
  if (st === "na") return "ok";
  if (
    st === "missing_file" ||
    st === "skipped" ||
    st === "unlocated" ||
    st === "off"
  )
    return "miss";
  return "bad";
}

export function statusLabel(st, t) {
  if (st === "applied" || st === "already") return t("status.applied");
  if (st === "off") return t("status.skipped");
  if (st === "pending") return t("status.pending");
  if (st === "unmatched") return t("status.unmatched");
  if (st === "partial") return t("status.partial");
  if (st === "drifted") return t("status.drifted");
  if (st === "disabled") return t("status.disabled");
  if (st === "skipped") return t("health.na");
  if (st === "missing_file") return t("file.missing_file");
  if (st === "unknown" || st === "unreadable") return t("file." + st);
  if (st === "unlocated") return t("status.unlocated");
  if (st === "na") return t("health.na");
  return st || t("unknown");
}

export function shimKind(v) {
  if (v === "patched" || v === "n/a") return "ok";
  if (v === "original") return "wait";
  if (v === "missing" || !v) return "miss";
  return "bad";
}

export const LAYER_GROUP = {
  提示词: "prompt",
  代码: "code",
  工具: "tools",
  "0.1.5 兼容": "compat",
  "0.2.0 兼容": "dsh20",
};

export const GROUP_ORDER = ["prompt", "code", "tools", "compat", "dsh20"];

export const CONTEXT_PATCH_IDS = [18, 19];
export const NA_PATCH_IDS = [54, 76, 80];

const CONTEXT_SET = new Set(CONTEXT_PATCH_IDS);

export function patchGroupOf(id) {
  const n = Number(id);
  if (CONTEXT_SET.has(n)) return "context";
  return "normal";
}

// A verified archive has no unpacked targets yet. Do not hide a real
// per-file diagnostic, a partial tree or a different instance behind it.
function archiveOnly(state) {
  const layout = state?.host_layout;
  return (
    state?.asar_still_sealed === true &&
    state.compatibility?.sealed_host === true &&
    state.compatibility.runtime_supported === true &&
    layout?.state === "archive_entry" &&
    layout.process?.matches_target === true &&
    layout.disk?.archive_exists === true &&
    layout.disk.unpacked_exists === false &&
    !layout.errors?.length &&
    !state.runtime_issue
  );
}

// Only individual rows or a legacy per-ID map can support a patch count.
export function patchEvidence(state) {
  const empty = { kind: "unknown", rows: [], groups: [] };
  if (!state?.ai_base || state.ok === false) return empty;
  const validId = (id) =>
    (typeof id === "number" || (typeof id === "string" && /^\d+$/.test(id))) &&
    Number.isSafeInteger(Number(id)) &&
    Number(id) >= 0;
  const status = (st) => (typeof st === "string" && st ? st : "unknown");
  const rows = Array.isArray(state.patch_rows) ? state.patch_rows : [];
  const map = state.patch_status;
  const source = rows.length
    ? rows
    : map && typeof map === "object" && !Array.isArray(map)
      ? Object.entries(map).map(([id, st]) => ({
          id,
          status: st,
          name: state.patch_names?.[id],
        }))
      : [];
  if (
    source.length &&
    source.every((p) => validId(p?.id)) &&
    new Set(source.map((p) => Number(p.id))).size === source.length
  ) {
    if (
      archiveOnly(state) &&
      source.some((p) => p.status === "missing_file") &&
      source.every(
        (p) =>
          (p.status === "missing_file" &&
            Number(p.id) !== 71 &&
            Array.isArray(state.patch_files?.[p.id]) &&
            state.patch_files[p.id].length === 0) ||
          ["inactive", "pending", "applied"].includes(
            patchStateCategory(p, p.status),
          ),
      )
    )
      return { ...empty, kind: "sealed" };
    return {
      kind: "detail",
      groups: [],
      rows: source.map((p) => ({
        id: Number(p.id),
        st: status(p.status),
        layer: p.layer || "",
        name: p.name || "",
        optional: p.optional === true,
        settleWhenAbsent: p.settleWhenAbsent === true,
      })),
    };
  }
  const groups = Array.isArray(state.patches)
    ? state.patches.filter(
        (p) => p && typeof p === "object" && !Array.isArray(p),
      )
    : [];
  return groups.length ? { kind: "summary", rows: [], groups } : empty;
}

export function patchRowsAll(state) {
  return patchEvidence(state).rows;
}

export function patchRowsOf(state) {
  return patchRowsAll(state).filter((r) => r.st !== "na");
}

function isNaRow(row) {
  return (
    row.st !== "disabled" && row.st !== "off" && patchNotApplicable(row, row.st)
  );
}

export function patchGroupCounts(rows) {
  const counts = summarizePatchRows(rows);
  return {
    applied: counts.applied,
    pending: counts.pending,
    issues: counts.broken + counts.unknown,
    off: counts.disabled + counts.off,
    na: counts.not_applicable - counts.disabled - counts.off,
    total: counts.all,
    denom: counts.total,
  };
}

export function tallyPatches(rows) {
  const counts = summarizePatchRows(rows);
  return {
    applied: counts.applied,
    pending: counts.pending,
    unmatched: counts.unmatched,
    partial: counts.partial,
    drifted: counts.drifted,
    disabled: counts.disabled + counts.off,
    skipped: counts.skipped,
    unverified:
      counts.unknown +
      (rows || []).filter(
        (row) => row.st === "missing_file" && !patchNotApplicable(row, row.st),
      ).length,
    total: counts.all,
  };
}

function Tile({ kind, label, value, title, text }) {
  return h(
    "div",
    { className: "dshpp-tile is-" + kind },
    h(
      "div",
      { className: "dshpp-tile-k" },
      label,
      h(HelpTip, { title, label }, text),
    ),
    h("div", { className: "dshpp-tile-v" }, String(value)),
  );
}

export function plainWebLayout(info) {
  const layout = info?.host_layout;
  return (
    info?.ok !== false &&
    info?.surface === "web" &&
    layout?.disk?.surface === "web" &&
    layout.state === "unknown_runtime" &&
    layout.process?.entry_layout === "unknown" &&
    layout.process.matches_target === null &&
    layout.disk.archive_exists === null &&
    layout.disk.unpacked_exists === null &&
    !info.desktop_exe &&
    !info.desktop_install &&
    !info.asar_still_sealed &&
    !layout.errors?.length &&
    !info.asar_handoff?.error &&
    !info.asar_handoff?.detail
  );
}

// Disk counts alone do not prove what the running process loaded.
export function statusConclusion(state, counts) {
  if (!state) return "scanning";
  if (!state.ok) return "unknown";
  if (state.pause_error || (state.paused && state.pause_phase !== "paused"))
    return "incomplete";
  if (state.paused) return state.pause_restart_required ? "restart" : "paused";
  if (state.resume_restart_required) return "restart";
  if (
    state.runtime_issue ||
    state.runtime_repair?.error ||
    state.shared_patch_error ||
    state.shared_patch_detected ||
    state.preset_mode === "invalid" ||
    state.liangshen_prompt?.ok === false ||
    state.compatibility?.level === "mixed" ||
    state.host_layout?.process?.matches_target === false ||
    !!state.host_layout?.errors?.length ||
    (state.asar_handoff?.phase === "unknown_target" &&
      !plainWebLayout(state)) ||
    [
      "failed",
      "expired",
      "helper_stopped",
      "unreadable",
      "backup_missing",
      "archive_reappeared",
    ].includes(state.asar_handoff?.phase) ||
    (!state.runtime_only && counts?.issues)
  )
    return "issues";
  if (
    state.runtime_repair?.running ||
    ["starting", "moving", "waiting_for_unlock"].includes(
      state.asar_handoff?.phase,
    )
  )
    return "working";
  if (archiveOnly(state) && !state.runtime_only && state.enabled !== false)
    return "sealed";
  const runtime = state.runtime_evidence?.host_patches?.state;
  if (
    state.preset_restart_required ||
    state.boot_full_quit ||
    state.versions?.restart_required ||
    ["ready", "waiting_for_quit"].includes(state.asar_handoff?.phase) ||
    (!state.runtime_only && runtime === "pending_reload")
  )
    return "restart";
  if (state.enabled === false) return "disabled";
  if (state.runtime_only) return "scoped";
  if (!state.ai_base) return state.asar_still_sealed ? "sealed" : "missing";
  if (counts?.pending) return "pending";
  if (!counts?.denom || state.legacyPermissions || state.patches_lost)
    return "unverified";
  return runtime === "loaded_observed" ? "running" : "written";
}

export function StatusHeadline({ state, counts }) {
  const t = useT();
  const status = statusConclusion(state, counts);
  const tone = ["issues", "incomplete", "missing"].includes(status)
    ? "bad"
    : status === "running"
      ? "ok"
      : ["restart", "pending", "sealed", "unknown", "written"].includes(status)
        ? "warn"
        : "muted";
  return h(
    "div",
    { className: "dshpp-verdict", role: "status" },
    h(
      "h3",
      { className: "dshpp-status-title" },
      h("i", { className: "dshpp-dot is-" + tone }),
      t(
        status === "unverified"
          ? "overview.patchUnverified"
          : "overview." + status,
      ),
    ),
    ["restart", "written", "running", "pending", "issues"].includes(status) &&
      h("p", null, hostText(t, "overview." + status + "Hint", state?.surface)),
  );
}

export function PatchHealth({ state }) {
  const t = useT();
  if (!state || !state.ai_base) return null;
  const evidence = patchEvidence(state);
  if (evidence.kind === "sealed")
    return h("p", { role: "status" }, t("evidence.sealedHint"));
  if (evidence.kind !== "detail")
    return h("p", { role: "status" }, t("evidence." + evidence.kind));
  const counts = patchGroupCounts(evidence.rows);
  const denom = Math.max(counts.denom, 1);
  const pct = (n) => (n / denom) * 100;
  const legacy = state.legacyPermissions;
  return h(
    "div",
    { className: "dshpp-health" },
    legacy &&
      h(
        "p",
        { role: "status" },
        legacy.message || t("health.legacy." + legacy.status),
      ),
    !counts.denom && h("p", null, t("health.none")),
    counts.denom > 0 &&
      h(
        "div",
        { className: "dshpp-bar", "aria-hidden": "true" },
        h("i", {
          className: "is-ok",
          style: { width: pct(counts.applied) + "%" },
        }),
        h("i", {
          className: "is-wait",
          style: { width: pct(counts.pending) + "%" },
        }),
        h("i", {
          className: "is-bad",
          style: { width: pct(counts.issues) + "%" },
        }),
      ),
    h(
      "div",
      { className: "dshpp-tiles" },
      h(Tile, {
        kind: "ok",
        label: t("health.applied"),
        value: counts.applied,
        title: t("health.applied"),
        text: t("health.hint.applied"),
      }),
      h(Tile, {
        kind: "wait",
        label: t("health.pending"),
        value: counts.pending,
        title: t("health.pending"),
        text: t("health.hint.pending"),
      }),
      h(Tile, {
        kind: counts.issues ? "bad" : "off",
        label: t("health.issues"),
        value: counts.issues,
        title: t("health.issues"),
        text: t("health.hint.issues"),
      }),
      h(Tile, {
        kind: "off",
        label: t("health.off"),
        value: counts.off,
        title: t("health.off"),
        text: t("health.hint.off"),
      }),
    ),
  );
}

export function Switch({
  on,
  busy,
  disabled,
  label,
  desc,
  hintTitle,
  hint,
  chip,
  effect,
  onToggle,
}) {
  const t = useT();
  return h(
    "div",
    { className: "dshpp-sw" + (on ? " is-on" : "") },
    h(
      "div",
      { className: "dshpp-sw-h" },
      h(
        "div",
        { className: "dshpp-sw-t" },
        label,
        h(HelpTip, { title: hintTitle, label }, hint),
      ),
      h(
        "button",
        {
          type: "button",
          className: "dshpp-track" + (on ? " is-on" : ""),
          role: "switch",
          "aria-checked": on ? "true" : "false",
          "aria-label": label,
          disabled: busy || disabled,
          onClick: onToggle,
        },
        h("span", { className: "dshpp-knob" }),
      ),
    ),
    h("p", { className: "dshpp-sw-d" }, desc),
    h(
      "div",
      { className: "dshpp-sw-f" },
      h("span", { className: "dshpp-chip" + (on ? " is-on" : "") }, chip),
      effect
        ? h("span", { className: "dshpp-chip dshpp-chip-effect" }, effect)
        : null,
      busy ? h("span", { className: "dshpp-chip" }, t("sw.saving")) : null,
    ),
  );
}

// The sidebar and plugin detail can both be mounted. Share only confirmed
// field changes from their own backend, never a full snapshot or a draft.
const switchListeners = new Set();
export function publishSwitch(owner, patch) {
  if (owner) for (const receive of switchListeners) receive(owner, patch);
}

export function PatchGroupSwitches({ state, onSaved }) {
  const t = useT();
  const owner = state?.draft_namespace;
  const headers = owner ? { "x-purge-instance": owner } : {};
  const [flags, setFlags] = useState(null);
  const [busy, setBusy] = useState("");
  const [note, setNote] = useState(null);
  useEffect(() => {
    let alive = true;
    const newer = {};
    const receive = (instance, patch) => {
      if (instance !== owner) return;
      Object.assign(newer, patch);
      setFlags((before) => before && { ...before, ...patch });
      setNote(null);
    };
    switchListeners.add(receive);
    apiJson("/dsh-purge/boost", { headers })
      .then((d) => {
        if (!alive) return;
        if (!d?.ok) throw Error(d?.error || t("page.contextError"));
        setFlags({
          contextManagement: d.contextManagement === true,
          // Earlier backends treat unknown POST fields as a request to turn boost off.
          separate:
            typeof d.offDefault === "boolean" &&
            typeof d.refusalRetry === "boolean",
          refusalRetry: d.refusalRetry === true,
          reasoningStop:
            typeof d.reasoningStop === "boolean" ? d.reasoningStop : undefined,
          neutralizeHostIdentity:
            typeof d.neutralizeHostIdentity === "boolean"
              ? d.neutralizeHostIdentity
              : undefined,
          offDefault: d.offDefault === true,
          nativeOff: d.nativeOff === true,
          offStartUnavailable: d.offStartUnavailable,
          ...newer,
        });
      })
      .catch((error) => {
        if (alive) setNote({ kind: "error", text: error.message });
      });
    return () => {
      alive = false;
      switchListeners.delete(receive);
    };
  }, [owner]);
  const { kind, rows } = patchEvidence(state);
  const contextCounts = patchGroupCounts(
    rows.filter((r) => patchGroupOf(r.id) === "context"),
  );
  const unavailable = flags && !flags.separate ? t("tolerance.restart") : "";
  const offUnavailable =
    unavailable ||
    flags?.offStartUnavailable ||
    (flags?.nativeOff ? t("tolerance.nativeOff") : "");
  const toggle = (key) => {
    if (!flags || busy) return;
    if (
      (key === "refusalRetry" && unavailable) ||
      (key === "offDefault" && offUnavailable)
    )
      return;
    const next = !flags[key];
    setBusy(key);
    setNote(null);
    apiJson("/dsh-purge/boost", {
      method: "POST",
      headers: { ...headers, "content-type": "application/json" },
      body: JSON.stringify({ [key]: next }),
    })
      .then((d) => {
        if (!d || !d.ok) throw new Error((d && d.error) || "save failed");
        if (typeof d[key] !== "boolean") throw Error(t("page.contextError"));
        const saved = { [key]: d[key] };
        if (key === "offDefault") saved.nativeOff = d.nativeOff === true;
        if (owner) publishSwitch(owner, saved);
        else setFlags((before) => ({ ...before, ...saved }));
        if (key === "contextManagement") {
          setNote({ kind: "ok", text: t("sw.saved") });
          if (typeof onSaved === "function") onSaved();
        } else if (key === "refusalRetry") {
          setNote({
            kind: "ok",
            text: saved.refusalRetry
              ? t("tolerance.retryOn")
              : t("tolerance.retryOff"),
          });
        } else if (key === "reasoningStop") {
          setNote({
            kind: "ok",
            text: saved.reasoningStop
              ? t("tolerance.reasoningStopOn")
              : t("tolerance.reasoningStopOff"),
          });
        } else if (key === "neutralizeHostIdentity") {
          setNote({
            kind: "ok",
            text: saved.neutralizeHostIdentity
              ? t("tolerance.neutralizeHostIdentityOn")
              : t("tolerance.neutralizeHostIdentityOff"),
          });
        } else {
          setNote({
            kind: "ok",
            text: saved.nativeOff
              ? t("tolerance.nativeOff")
              : saved.offDefault
                ? t("tolerance.offDefaultOn")
                : t("tolerance.offDefaultOff", {
                    effort: d.thinkingEffort || "—",
                  }),
          });
        }
      })
      .catch((e) =>
        setNote({ kind: "error", text: t("sw.fail", { error: String(e) }) }),
      )
      .then(() => setBusy(""));
  };
  const ctxOn = flags ? flags.contextManagement : false;
  const retryOn = flags ? flags.refusalRetry : false;
  const offDefaultOn = flags ? flags.offDefault : false;
  return h(
    react.Fragment,
    null,
    flags &&
      h(Switch, {
        on: retryOn,
        busy: busy === "refusalRetry",
        label: t("tolerance.retry"),
        disabled: !!unavailable || !!busy,
        desc:
          unavailable ||
          t(
            state?.runtime_only
              ? "tolerance.retryScoped"
              : "tolerance.retryDesc",
          ),
        hintTitle: t("tolerance.retry"),
        hint: t("tolerance.retryHint"),
        chip: unavailable
          ? t("tolerance.unavailable")
          : retryOn
            ? t("maint.enabled")
            : t("maint.disabled"),
        effect: t("tolerance.nextTurn"),
        onToggle: () => toggle("refusalRetry"),
      }),
    flags &&
      !state?.runtime_only &&
      typeof flags.reasoningStop === "boolean" &&
      h(Switch, {
        on: flags.reasoningStop,
        busy: busy === "reasoningStop",
        label: t("tolerance.reasoningStop"),
        disabled: !!busy,
        desc: t("tolerance.reasoningStopDesc"),
        hintTitle: t("tolerance.reasoningStop"),
        hint: t("tolerance.reasoningStopHint"),
        chip: flags.reasoningStop
          ? t("maint.enabled")
          : t("maint.disabled"),
        effect: t("tolerance.nextTurn"),
        onToggle: () => toggle("reasoningStop"),
      }),
    flags &&
      !state?.runtime_only &&
      typeof flags.neutralizeHostIdentity === "boolean" &&
      h(Switch, {
        on: flags.neutralizeHostIdentity,
        busy: busy === "neutralizeHostIdentity",
        label: t("tolerance.neutralizeHostIdentity"),
        disabled: !!busy,
        desc: t("tolerance.neutralizeHostIdentityDesc"),
        hintTitle: t("tolerance.neutralizeHostIdentity"),
        hint: t("tolerance.neutralizeHostIdentityHint"),
        chip: flags.neutralizeHostIdentity
          ? t("maint.enabled")
          : t("maint.disabled"),
        effect: t("tolerance.newSessions"),
        onToggle: () => toggle("neutralizeHostIdentity"),
      }),
    flags &&
      !state?.runtime_only &&
      h(Switch, {
        on: offDefaultOn,
        busy: busy === "offDefault",
        label: t("tolerance.offDefault"),
        disabled: !!offUnavailable || !!busy,
        desc: offUnavailable || t("tolerance.offDefaultDesc"),
        hintTitle: t("tolerance.offDefault"),
        hint: t("tolerance.offDefaultHint"),
        chip: flags.nativeOff
          ? t("tolerance.native")
          : offUnavailable
            ? t("tolerance.unavailable")
            : offDefaultOn
              ? t("maint.enabled")
              : t("maint.disabled"),
        effect: t("tolerance.newSessions"),
        onToggle: () => toggle("offDefault"),
      }),
    flags &&
      !state?.runtime_only &&
      h(Switch, {
        on: ctxOn,
        busy: busy === "contextManagement",
        disabled: !!busy,
        label: t("sw.context"),
        desc: t("sw.context.desc"),
        hintTitle: t("sw.context"),
        hint: t("sw.context.hint"),
        chip:
          kind !== "detail"
            ? t("evidence." + kind)
            : ctxOn
              ? contextCounts.total !== CONTEXT_PATCH_IDS.length
                ? t("evidence.unknown")
                : t("sw.chip.on", {
                    n: contextCounts.total,
                    written: contextCounts.applied,
                    pending: contextCounts.pending,
                  }) +
                  (contextCounts.issues
                    ? " · " +
                      t("health.verdict.issues", { n: contextCounts.issues })
                    : "")
              : t("sw.chip.off", { n: CONTEXT_PATCH_IDS.length }),
        effect: t("tolerance.applyRestart"),
        onToggle: () => toggle("contextManagement"),
      }),
    note
      ? h(
          "p",
          {
            className:
              "dshpp-sw-note" + (note.kind === "error" ? " is-bad" : ""),
            role: "status",
          },
          note.text,
        )
      : null,
  );
}

/** 补丁明细：过滤条 + 分组表。组内保留状态说明文字，便于直接看出"要修什么"。 */
export function PatchGroups({ state, focusIssues = false }) {
  const t = useT();
  const [open, setOpen] = useState({});
  const [filter, setFilter] = useState(null);
  if (state?.ok === false)
    return h("p", { role: "status" }, t("groups.unreadable"));
  if (!state)
    return h("div", { className: "dshpp-skel", style: { height: 120 } });
  const located = !!state.ai_base;
  if (!located) return null;

  const { kind, rows: allRows, groups } = patchEvidence(state);
  if (kind === "unknown" || kind === "sealed")
    return h("p", { role: "status" }, t("evidence." + kind));
  if (kind === "summary")
    return h(
      "ul",
      { "aria-label": t("evidence.summary") },
      groups.map((g, i) =>
        h(
          "li",
          { key: i },
          [
            g.layer,
            g.name,
            Array.isArray(g.ids)
              ? g.ids.map((id) => "#" + id).join("、")
              : g.id != null
                ? "#" + g.id
                : "",
          ]
            .filter(Boolean)
            .join(" · "),
          "：",
          statusLabel(typeof g.status === "string" ? g.status : "unknown", t),
          Array.isArray(g.members) &&
            h(
              "ul",
              null,
              g.members
                .filter((m) => m && typeof m.status === "string")
                .map((m, j) =>
                  h(
                    "li",
                    { key: j },
                    "#" + m.id + "：" + statusLabel(m.status, t),
                  ),
                ),
            ),
        ),
      ),
    );
  const counts = patchGroupCounts(allRows);
  const filters = [
    "all",
    ...(counts.issues ? ["issues"] : []),
    ...(counts.pending || !counts.issues ? ["pending"] : []),
    "off",
    "na",
  ];
  const selected = filters.includes(filter)
    ? filter
    : focusIssues && counts.issues
      ? "issues"
      : "all";
  const visible = (row) => {
    const category = patchStateCategory(row, row.st);
    if (selected === "issues")
      return category === "unknown" || category === "broken";
    if (selected === "pending") return category === "pending";
    if (selected === "off") return row.st === "disabled" || row.st === "off";
    if (selected === "na") return isNaRow(row);
    return true;
  };

  const grouped = new Map();
  for (const row of allRows) {
    const key = LAYER_GROUP[row.layer] || "code";
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(row);
  }

  const visibleGroups = GROUP_ORDER.filter((key) =>
    grouped.get(key)?.some(visible),
  );
  return h(
    "div",
    null,
    h(
      "div",
      { className: "dshpp-filter" },
      filters.map((f) =>
        h(
          "button",
          {
            key: f,
            type: "button",
            className: "dshpp-fbtn" + (selected === f ? " is-cur" : ""),
            "aria-pressed": selected === f,
            onClick: () => {
              setOpen({});
              setFilter(f);
            },
          },
          t("filter." + f),
          h(
            "span",
            { className: "dshpp-fbtn-n" },
            String(f === "all" ? counts.total : counts[f]),
          ),
        ),
      ),
      h("span", { className: "dshpp-filter-hint" }, t("filter.hint")),
    ),
    visibleGroups.map((key) => {
      // Keep group counts and reasons stable while narrowing the rows.
      const group = grouped.get(key);
      const rows = group.filter(visible).sort((a, b) => a.id - b.id);
      const tally = tallyPatches(group);
      const groupCounts = patchGroupCounts(group);
      const notes = [];
      if (tally.pending)
        notes.push(t("metric.pendingShort", { n: tally.pending }));
      if (tally.unmatched)
        notes.push(t("metric.unmatchedShort", { n: tally.unmatched }));
      if (tally.partial)
        notes.push(t("metric.partialShort", { n: tally.partial }));
      if (tally.unverified)
        notes.push(t("metric.unverifiedShort", { n: tally.unverified }));
      if (tally.drifted)
        notes.push(t("metric.driftedShort", { n: tally.drifted }));
      if (tally.disabled)
        notes.push(t("metric.disabledShort", { n: tally.disabled }));
      // 「本端不适用」已经由顶部数字和组头灰色胶囊表达，这里不再重复一个「跳过 n」。
      const expanded =
        open[key] ??
        (key === "code" || groupCounts.issues > 0 || selected !== "all");
      return h(
        "div",
        { key: key, className: "dshpp-group" },
        h(
          "button",
          {
            type: "button",
            className: "dshpp-group-h",
            "aria-expanded": expanded ? "true" : "false",
            onClick: () =>
              setOpen((prev) => Object.assign({}, prev, { [key]: !expanded })),
          },
          h("span", { className: "dshpp-caret" }, expanded ? "▾" : "▸"),
          h("strong", null, t("group." + key)),
          h(
            "span",
            { className: "dshpp-count" },
            groupCounts.applied + " / " + (groupCounts.denom || 0),
          ),
          h(
            "span",
            { className: "dshpp-group-chips" },
            groupCounts.applied
              ? h(
                  "span",
                  { className: "dshpp-pill is-ok" },
                  String(groupCounts.applied),
                )
              : null,
            groupCounts.pending
              ? h(
                  "span",
                  { className: "dshpp-pill is-wait" },
                  String(groupCounts.pending),
                )
              : null,
            groupCounts.issues
              ? h(
                  "span",
                  { className: "dshpp-pill is-bad" },
                  String(groupCounts.issues),
                )
              : null,
            groupCounts.off
              ? h(
                  "span",
                  { className: "dshpp-pill is-muted" },
                  String(groupCounts.off),
                )
              : null,
            groupCounts.na
              ? h(
                  "span",
                  { className: "dshpp-pill is-miss" },
                  String(groupCounts.na),
                )
              : null,
          ),
        ),
        notes.length
          ? h("p", { className: "dshpp-group-notes" }, notes.join(" · "))
          : null,
        expanded
          ? h(
              "table",
              { className: "dshpp-table" },
              h(
                "thead",
                null,
                h(
                  "tr",
                  null,
                  h("th", null, "#"),
                  h("th", null, t("table.patch")),
                  h("th", null, t("table.status")),
                ),
              ),
              h(
                "tbody",
                null,
                rows.map((r) =>
                  h(
                    "tr",
                    { key: r.id },
                    h("td", { className: "dshpp-id" }, "#" + r.id),
                    h(
                      "td",
                      null,
                      (t("patch." + r.id) !== "patch." + r.id
                        ? t("patch." + r.id)
                        : r.name) || "patch." + r.id,
                      // 样稿是两行：中文名 + 英文标识符。英文只在有独立名字时补一行。
                      r.name && t("patch." + r.id) !== "patch." + r.id
                        ? h("span", { className: "dshpp-row-en" }, r.name)
                        : null,
                      // 已应用的行不再重复解释原因：60 行同样的字只会把表撑长。
                      r.st === "applied" || r.st === "already"
                        ? null
                        : h(
                            "span",
                            { className: "dshpp-row-note" },
                            r.st === "missing_file" && !isNaRow(r)
                              ? t(
                                  r.id === 71
                                    ? "file.missing_file"
                                    : "file.required",
                                )
                              : r.st === "skipped" && !isNaRow(r)
                                ? t("hint.unverifiedSkip")
                                : r.id === 37 && r.st === "partial"
                                  ? t("hint.subagentPartial")
                                  : t("hint." + r.st) === "hint." + r.st
                                    ? t("hint.unknown")
                                    : t("hint." + r.st),
                          ),
                    ),
                    h(
                      "td",
                      null,
                      isNaRow(r)
                        ? h(Pill, { value: "skipped", label: t("health.na") })
                        : r.st === "missing_file" || r.st === "skipped"
                          ? h(Pill, {
                              value: "unmatched",
                              label:
                                r.st === "skipped"
                                  ? t("file.unknown")
                                  : t(
                                      r.id === 71
                                        ? "file.missing_file"
                                        : "file.required",
                                    ),
                            })
                          : h(Pill, { value: r.st }),
                      (r.id === 71 || !["applied", "already"].includes(r.st)) &&
                        (state.patch_files?.[r.id] || []).map((file) =>
                          h(
                            "div",
                            {
                              key: file.path,
                              className: "dshpp-row-note",
                              style: { overflowWrap: "anywhere" },
                            },
                            (["missing_file", "unreadable", "unknown"].includes(
                              file.status,
                            )
                              ? t(
                                  file.status === "missing_file" && r.id !== 71
                                    ? "file.required"
                                    : "file." + file.status,
                                )
                              : file.waitingFor
                                ? t("file.waitingFor", { id: file.waitingFor })
                                : statusLabel(file.status, t)) +
                              " · " +
                              file.path,
                            typeof file.error === "string" &&
                              h("div", null, diagnosticText(file.error)),
                          ),
                        ),

                      r.st === "partial" && state.patch_files?.[r.id]?.length
                        ? h(
                            "span",
                            { className: "dshpp-sub" },
                            t("status.partialDetail", {
                              done: (state.patch_files?.[r.id] || []).filter(
                                (f) => f.status === "applied",
                              ).length,
                              total: (state.patch_files?.[r.id] || []).length,
                            }),
                          )
                        : null,
                    ),
                  ),
                ),
              ),
            )
          : null,
      );
    }),
    !visibleGroups.length
      ? h("p", { className: "dshpp-filter-hint" }, t("filter.empty"))
      : null,
  );
}

/** 写入流程：说清"点应用 → 你自己重开 → 回来核对"，插件不会替你重启。 */
export function PatchApplySteps({ surface } = {}) {
  const t = useT();
  const step = (n, title, desc) =>
    h(
      "div",
      { className: "dshpp-step" },
      h("span", { className: "dshpp-step-no" }, String(n)),
      h("div", null, h("b", null, title), h("span", null, desc)),
    );
  return h(
    "div",
    { className: "dshpp-flow" },
    h("h4", null, t("steps.title")),
    h(
      "div",
      { className: "dshpp-steps" },
      step(1, t("steps.1.t"), t("steps.1.d")),
      step(
        2,
        hostText(t, "steps.2.t", surface),
        hostText(t, "steps.2.d", surface),
      ),
      step(3, t("steps.3.t"), t("steps.3.d")),
    ),
    h("p", { className: "dshpp-flow-foot" }, t("steps.foot")),
  );
}
