import { h, useState, useEffect, useRef } from "../shared/react.js";
import { apiJson } from "../api/client.js";
import { Btn } from "./primitives.js";

import { diagnosticText, useT } from "../shared/locale.js";
const modesFor = (t) => [
  ["all", t("scope.all"), t("scope.allHint")],
  ["allowlist", t("scope.allow"), t("scope.allowHint")],
  ["exclude", t("scope.exclude"), t("scope.excludeHint")],
];
const path = "/dsh-purge/presets";

function ScopeRestart({ result, onClose }) {
  const t = useT();
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return h(
    "dialog",
    {
      ref,
      className: "dshpp-scope-dialog",
      "aria-labelledby": "dshpp-scope-dialog-title",
      onCancel: onClose,
    },
    h("h3", { id: "dshpp-scope-dialog-title" }, t("scope.restartTitle")),
    h("p", null, t("scope.restored", { n: result.restored })),
    h(
      "p",
      null,
      result.surface === "desktop" ? t("scope.desktop") : t("scope.web"),
    ),
    h(
      "div",
      { className: "dshpp-scope-actions" },
      h(Btn, { kind: "primary", onClick: onClose }, t("scope.later")),
    ),
  );
}

function LiangShenControl({ active }) {
  const t = useT();
  const [state, setState] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const revision = useRef(0);
  async function load() {
    const current = ++revision.current;
    setNotice("");
    setState(null);
    try {
      const result = await apiJson("/dsh-purge/liangshen");
      if (current === revision.current) setState(result);
    } catch (e) {
      if (current === revision.current) setNotice(diagnosticText(e.message));
    }
  }
  useEffect(() => {
    if (active && !busy) load();
    return () => {
      ++revision.current;
    };
  }, [active]);
  async function toggle() {
    if (!state || state.blocked || busy) return;
    ++revision.current;
    setBusy(true);
    setNotice("");
    try {
      const next = await apiJson("/dsh-purge/liangshen", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ enabled: !state.installed }),
      });
      setState(next);
      setNotice(next.restartRequired ? t("liangshen.restartNotice") : "");
    } catch (e) {
      setState(null);
      setNotice(diagnosticText(e.message));
    } finally {
      setBusy(false);
    }
  }
  if (!state && !notice) return null;
  const label = !state
    ? t("liangshen.state.failed")
    : state.state === "unmanaged"
      ? t("liangshen.state.unmanaged")
      : state.errorDetail
        ? t("liangshen.state.loadError")
        : state.state === "enabled"
          ? t("liangshen.state.enabled")
          : state.state === "enabled-restart-pending"
            ? t("liangshen.state.installedPending")
            : state.state === "disabled-restart-pending"
              ? t("liangshen.state.stillLoaded")
              : t("liangshen.state.disabled");
  return h(
    "div",
    { className: "dshpp-scope-info", style: { marginTop: "16px" } },
    h("strong", null, t("liangshen.title")),
    h("p", null, t("liangshen.desc")),
    h(
      "p",
      { role: "status" },
      t("liangshen.status", { label }) +
        (state?.restartRequired ? t("liangshen.restartSuffix") : ""),
    ),
    state?.errorDetail &&
      h("p", { role: "alert" }, diagnosticText(state.errorDetail)),
    state?.blocked && h("p", { role: "status" }, diagnosticText(state.blocked)),
    !state || state.blocked
      ? h(
          Btn,
          { tiny: true, disabled: busy, onClick: load },
          t("liangshen.recheck"),
        )
      : h(
          Btn,
          { tiny: true, disabled: busy, onClick: toggle },
          busy
            ? t("liangshen.busy")
            : state.installed
              ? t("liangshen.disable")
              : t("liangshen.enable"),
        ),
    notice && h("p", { className: "dshpp-scope-muted" }, notice),
  );
}

export function PresetSettings({ active, onStatus }) {
  const t = useT();
  const modes = modesFor(t);
  const [saved, setSaved] = useState(null);
  const [draft, setDraft] = useState(null);
  const [restart, setRestart] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const [query, setQuery] = useState("");
  const ticket = useRef(0);
  const mode = draft?.presetMode;
  const allow = mode === "allowlist";
  const key = allow ? "includePresets" : "excludePresets";
  const selected = draft?.[key] || [];
  const showList = allow || mode === "exclude";
  const dirty =
    !!saved &&
    (mode !== saved.config.presetMode ||
      (showList &&
        JSON.stringify(selected) !== JSON.stringify(saved.config[key])));
  const pending = useRef(false);
  pending.current = dirty || busy;

  async function sync(submit = false) {
    const id = ++ticket.current;
    setBusy(true);
    setNotice(null);
    try {
      const response = await apiJson(
        path,
        submit
          ? {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({
                base: saved.base,
                presetMode: mode,
                ...(allow ? { applyScope: true } : {}),
                ...(showList ? { [key]: selected } : {}),
              }),
            }
          : undefined,
      );
      if (id !== ticket.current) return;
      if (
        !response?.ok ||
        !Array.isArray(response.presets) ||
        !response.config ||
        typeof response.base !== "string"
      )
        throw Error(response?.error || t("scope.invalidList"));
      if (
        submit &&
        (response.config.presetMode !== mode ||
          (showList &&
            JSON.stringify(response.config[key]) !== JSON.stringify(selected)))
      )
        throw Error(t("scope.mismatch"));
      const transition = response.transition;
      if (
        submit &&
        allow &&
        (!transition ||
          !Number.isInteger(transition.restored) ||
          transition.restored < 0)
      )
        throw Error(t("scope.unconfirmed"));
      setSaved(response);
      setDraft(response.config);
      setQuery("");
      if (submit) {
        if (transition?.restored > 0) setRestart(transition);
        setNotice({
          text: response.restart_required
            ? t("scope.waiting")
            : t("scope.saved"),
        });
        window.dispatchEvent(new Event("purge-preset-saved"));
      }
    } catch (e) {
      if (id === ticket.current)
        setNotice({
          error: true,
          text:
            (submit ? t("scope.saveError") : t("scope.readError")) + e.message,
        });
    } finally {
      if (id === ticket.current) setBusy(false);
    }
  }
  useEffect(() => {
    function reload() {
      if (active && !pending.current) sync();
    }
    reload();
    window.addEventListener("purge-preset-saved", reload);
    return () => window.removeEventListener("purge-preset-saved", reload);
  }, [active]);

  function refresh() {
    if (!dirty || window.confirm(t("scope.confirmRefresh"))) sync();
  }
  function change(values) {
    setDraft({ ...draft, ...values });
    if (!notice?.error) setNotice(null);
  }
  const roster = (saved?.presets || []).map((row) =>
    row.mode ? { ...row, name: t("scope.mode." + row.mode) } : row,
  );
  const isInternalPreset = (row) =>
    /-child-|:child:/.test(String(row.id || ""));
  const primaryCount = roster.filter((row) => !isInternalPreset(row)).length;
  const idOf = (row) => (allow ? row.id : row.id.toLowerCase());
  const internalCount = roster.length - primaryCount;
  const checkedRows = showList
    ? roster.filter((row) => selected.includes(idOf(row)) && !row.broken)
    : [];
  const checkedInternal = checkedRows.filter(isInternalPreset).length;
  const counts = (primary, internal) =>
    (showList
      ? (allow ? t("scope.selected") : t("scope.excluded")) +
        primary +
        " / " +
        primaryCount
      : t("scope.total", { n: primaryCount })) +
    (internalCount
      ? " · " +
        t("scope.internalCount", {
          n: showList ? internal + " / " + internalCount : internalCount,
        })
      : "");
  const available = new Set(roster.map(idOf));
  const missing = (showList ? selected : [])
    .filter((id) => !available.has(id))
    .map((id) => ({ id, name: id, broken: t("scope.removed") }));
  const matches = [...roster, ...missing].filter((row) =>
    [row.name, row.id].some((v) =>
      v.toLowerCase().includes(query.trim().toLowerCase()),
    ),
  );
  const chosen = modes.find(([value]) => value === mode);
  return h(
    "section",
    { className: "dshpp-panel dshpp-presets", "aria-label": t("scope.agents") },
    h(
      "div",
      { className: "dshpp-scope-head" },
      h("h3", { className: "dshpp-status-title" }, t("scope.title")),
      h(
        "div",
        { className: "dshpp-scope-actions" },
        h(Btn, { disabled: busy, onClick: refresh }, t("scope.refresh")),
        h(
          Btn,
          {
            kind: "primary",
            disabled: busy || (!dirty && !allow),
            onClick: () => sync(true),
          },
          busy && saved
            ? t("scope.busy")
            : allow
              ? t("scope.apply")
              : t("scope.save"),
        ),
      ),
    ),
    restart &&
      active &&
      h(ScopeRestart, { result: restart, onClose: () => setRestart(null) }),
    notice?.error &&
      h("div", { role: "alert", className: "dshpp-warn" }, notice.text),
    saved &&
      h(
        "div",
        {
          role: "status",
          className: "dshpp-scope-feedback dshpp-scope-muted",
          "data-size": t("scope.waiting"),
        },
        h(
          "span",
          { className: notice && !notice.error ? "dshpp-scope-ok" : undefined },
          dirty ? t("scope.unsaved") : !notice?.error && notice?.text,
        ),
      ),
    !saved && busy && h("p", { role: "status" }, t("scope.loading")),
    saved &&
      h(
        "div",
        { className: "dshpp-scope-body", "aria-busy": busy },
        h(
          "div",
          {
            role: "group",
            "aria-label": t("scope.mode"),
            className: "dshpp-scope-modes",
          },
          modes.map(([value, label]) =>
            h(
              "button",
              {
                key: value,
                type: "button",
                disabled: busy,
                "aria-pressed": mode === value,
                onClick: () => {
                  change({ presetMode: value });
                  setQuery("");
                },
              },
              label,
            ),
          ),
        ),
        h(
          "p",
          { className: "dshpp-scope-muted" },
          chosen?.[2] || t("scope.invalid"),
        ),
        saved.config.enabled === false &&
          h("p", { className: "dshpp-warn" }, t("scope.disabled")),
        showList &&
          roster.some((row) => row.mode === "creator") &&
          h("p", { className: "dshpp-scope-muted" }, t("scope.migration")),
        allow &&
          h(
            "div",
            { className: "dshpp-scope-info" },
            h("strong", null, t("scope.enable")),
            h("p", null, t("scope.shared")),
            h("p", null, t("scope.logs")),
            saved.restart_required &&
              h("p", { role: "status" }, t("scope.disk")),
            h(
              Btn,
              { tiny: true, disabled: dirty || busy, onClick: onStatus },
              t("scope.status"),
            ),
          ),
        h(
          "div",
          { className: "dshpp-scope-toolbar" },
          h("strong", null, t("scope.agents")),
          h(
            "span",
            {
              className: "dshpp-scope-counts dshpp-scope-muted",
              "data-size": counts(primaryCount, internalCount),
            },
            h(
              "span",
              null,
              counts(checkedRows.length - checkedInternal, checkedInternal),
            ),
          ),
          h("input", {
            type: "search",
            value: query,
            placeholder: t("scope.search"),
            "aria-label": t("scope.searchLabel"),
            onChange: (e) => setQuery(e.target.value),
          }),
        ),
        h(
          "div",
          { className: "dshpp-scope-list" },
          matches.map((row) => {
            const id = idOf(row);
            const checked = selected.includes(id);
            return h(
              showList ? "label" : "div",
              {
                key: row.id,
                className:
                  "dshpp-scope-row" +
                  (showList && checked ? " is-checked" : ""),
              },
              showList &&
                h("input", {
                  type: "checkbox",
                  checked,
                  disabled: busy || (!!row.broken && !checked),
                  "aria-label": row.name + " (" + row.id + ")",
                  value: row.id,
                  onChange: () =>
                    change({
                      [key]: checked
                        ? selected.filter((v) => v !== id)
                        : [...selected, id],
                    }),
                }),
              h(
                "div",
                null,
                h("strong", null, row.name),
                row.name !== row.id && h("code", null, row.id),
                row.mode === "chat" &&
                  !row.hidden &&
                  h(
                    "div",
                    { className: "dshpp-scope-muted" },
                    t("scope.chatVisibility"),
                  ),
                row.hidden &&
                  h(
                    "div",
                    { className: "dshpp-scope-muted" },
                    t(
                      row.mode === "creator" ? "scope.history" : "scope.hidden",
                    ),
                  ),
                allow &&
                  row.completeObserved &&
                  h(
                    "div",
                    { className: "dshpp-scope-muted" },
                    t("scope.exclusive"),
                  ),
              ),
              row.isDefault &&
                h("span", { className: "dshpp-chip" }, t("scope.default")),
              isInternalPreset(row) &&
                h("span", { className: "dshpp-chip" }, t("scope.internal")),
              row.broken &&
                h("span", { className: "dshpp-scope-muted" }, row.broken),
            );
          }),
          !matches.length &&
            h(
              "p",
              { className: "dshpp-empty" },
              query ? t("scope.noMatch") : t("scope.empty"),
            ),
        ),
        showList &&
          h(
            "p",
            {
              className: "dshpp-scope-muted",
              style: { visibility: selected.length ? "hidden" : "visible" },
            },
            allow ? t("scope.noneAllowed") : t("scope.noneExcluded"),
          ),
        h(LiangShenControl, { active }),
      ),
  );
}
