import {
  h,
  useState,
  useEffect,
  useCallback,
  useRef,
} from "../shared/react.js";
import { apiJson } from "../api/client.js";
import { diagnosticText, translate as t } from "../shared/locale.js";
import { Btn } from "./primitives.js";
import { Switch } from "./patch-status.js";
import { useCurrentSessionId } from "../state/session-context.js";

// Settings and the session overlay live in different React roots.
const modeListeners = new Set();

export function guardFailureLabel(value) {
  if (value === "content_filter") return "Provider content_filter";
  if (value === "CONTENT_REFUSED") return "CONTENT_REFUSED";
  return t("compact.unknown");
}

export function formatGuardDuration(ms) {
  const n = Number(ms);
  if (!Number.isFinite(n) || n <= 0) return "0.0 s";
  if (n < 60000) return (n / 1000).toFixed(1) + " s";
  const minutes = Math.floor(n / 60000);
  const seconds = Math.round((n % 60000) / 1000);
  return t("compact.duration", { minutes, seconds });
}

function structureText(record) {
  const structure = record?.structure_summary || {};
  const roles = structure.messages_by_role || {};
  return t("compact.structure", {
    steps: structure.steps_started ?? 0,
    user: roles.user ?? 0,
    assistant: roles.assistant ?? 0,
    tool: roles.tool ?? 0,
    completed: structure.tool_calls_completed ?? 0,
    pending: structure.pending_tool_calls ?? 0,
  });
}

function useGuardStatus(pollMs = 0, sessionId = "") {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const mounted = useRef(true);
  const request = useRef(0);
  const load = useCallback(() => {
    const id = ++request.current;
    const init = sessionId
      ? { headers: { "X-Purge-Session": encodeURIComponent(sessionId) } }
      : undefined;
    return apiJson("/dsh-purge/compaction-guard", init)
      .then((result) => {
        if (mounted.current && id === request.current) {
          setData(result);
          setError("");
        }
        return result;
      })
      .catch((e) => {
        if (mounted.current && id === request.current) {
          setData(null);
          setError(String((e && e.message) || e));
        }
        return null;
      });
  }, [sessionId]);
  useEffect(() => {
    mounted.current = true;
    load();
    if (sessionId) modeListeners.add(load);
    return () => {
      mounted.current = false;
      modeListeners.delete(load);
    };
  }, [load, sessionId]);
  const enabled = data?.mode === "fallback" || data?.mode === "observe";
  useEffect(() => {
    if (!pollMs || !enabled) return;
    const timer = setInterval(load, pollMs);
    return () => clearInterval(timer);
  }, [load, pollMs, enabled]);
  return { data, setData, error, reload: load };
}

function guardPost(body) {
  return apiJson("/dsh-purge/compaction-guard", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

export function CompactionGuardNotice({ namespace } = {}) {
  const sessionId = useCurrentSessionId(namespace);
  // Remount on selection changes so stale responses cannot cross sessions.
  return sessionId ? h(SessionNotice, { key: sessionId, sessionId }) : null;
}

function SessionNotice({ sessionId }) {
  const { data } = useGuardStatus(6000, sessionId);
  const [muted, setMuted] = useState(false);
  const nearLimit =
    data?.pressure && data.pressure.used >= data.pressure.limit * 0.9;
  useEffect(() => {
    if (!nearLimit) setMuted(false);
  }, [nearLimit]);
  if (!muted && nearLimit && data?.mode === "fallback")
    return h(
      "div",
      { className: "dshpp-cg-notice", role: "status" },
      h(
        "div",
        { className: "dshpp-cg-card" },
        pressureText(data.pressure),
        " ",
        h(
          Btn,
          { tiny: true, onClick: () => setMuted(true) },
          t("compact.collapse"),
        ),
      ),
    );
  return null;
}

function pressureText(pressure) {
  if (!pressure) return "";
  const { used, limit } = pressure;
  return t("compact.estimate", {
    percent: Math.floor((used * 100) / limit),
    left: Math.max(0, limit - used).toLocaleString(),
    limit: limit.toLocaleString(),
  });
}

function ActiveSessionInfo({ sessionId }) {
  const { data, error } = useGuardStatus(6000, sessionId);
  if (!data && !error) return null;
  const explanation = {
    committed: t("compact.committed"),
    pending: t("compact.pending"),
    empty: t("compact.empty"),
    failed: t("compact.failed"),
  }[data?.localResult];
  return h(
    "p",
    { className: "dshpp-cg-note", role: "status" },
    diagnosticText(error) ||
      pressureText(data?.pressure) ||
      t("compact.noEstimate"),
    data?.mode === "fallback" &&
      !data.fallbackAvailable &&
      data.presetSupport === false
      ? t("compact.native")
      : null,
    explanation,
  );
}

export function CompactionGuardSection({ active, children, namespace }) {
  const sessionId = useCurrentSessionId(namespace);
  const { data, setData, error, reload } = useGuardStatus();
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  const mode = data?.mode;
  const fallback = mode === "fallback";
  const observe = mode === "observe";

  const save = async (body) => {
    if (busy) return;
    setBusy(true);
    setFailure("");
    try {
      const result = await guardPost(body);
      if (body.op === "mode") {
        if (result?.mode !== body.value) throw Error(t("compact.unconfirmed"));
        setData(result);
        for (const load of modeListeners) load();
      } else await reload();
    } catch (e) {
      setFailure(e?.message || String(e));
    } finally {
      setBusy(false);
    }
  };

  return h(
    "div",
    { className: "dshpp-cg-section" },
    data &&
      h(Switch, {
        on: fallback,
        busy,
        label: t("compact.fallback"),
        hintTitle: t("compact.context"),
        hint: t("compact.hint"),
        desc: fallback
          ? data.fallbackAvailable || data.fallbackPerPreset
            ? t("compact.detail")
            : t("compact.unavailable")
          : t("compact.default"),
        chip: fallback
          ? t("compact.on")
          : observe
            ? t("compact.recording")
            : t("compact.off"),
        effect: t("tolerance.immediate"),
        onToggle: () =>
          save({ op: "mode", value: fallback ? "off" : "fallback" }),
      }),
    (error || failure || data?.warning) &&
      h(
        "p",
        { role: "alert", className: "dshpp-cg-error" },
        diagnosticText(failure || error || data.warning),
        " ",
        h(
          Btn,
          {
            tiny: true,
            disabled: busy,
            onClick: () => {
              setFailure("");
              reload();
            },
          },
          t("compact.refresh"),
        ),
      ),
    active &&
      sessionId &&
      (fallback || observe) &&
      h(ActiveSessionInfo, { key: sessionId + mode, sessionId }),
    h(
      "details",
      null,
      h("summary", null, t("compact.advanced")),
      data &&
        h(
          "div",
          { className: "dshpp-cg-diagnostics" },
          h(
            "label",
            null,
            h("input", {
              type: "checkbox",
              checked: observe,
              disabled: busy,
              onChange: () =>
                save({ op: "mode", value: observe ? "off" : "observe" }),
            }),
            t("compact.observe"),
          ),
          h("p", { className: "dshpp-cg-note" }, t("compact.privacy")),
          observe &&
            h(
              Btn,
              { tiny: true, disabled: busy, onClick: reload },
              t("compact.refreshLog"),
            ),
          observe &&
            !data.warning &&
            !data.sessions?.length &&
            h("p", null, t("compact.emptyLog")),
          observe &&
            data.sessions?.map((row) =>
              h(
                "div",
                { className: "dshpp-cg-row", key: row.key },
                h(
                  "strong",
                  null,
                  guardFailureLabel(row.failure_class),
                  t("compact.failures", { n: row.failed_compactions }),
                  formatGuardDuration(row.failed_duration_ms),
                ),
                h("p", { className: "dshpp-cg-note" }, structureText(row)),
                h(
                  Btn,
                  {
                    tiny: true,
                    disabled: busy,
                    onClick: () => save({ op: "reset", key: row.key }),
                  },
                  t("compact.clear"),
                ),
              ),
            ),
        ),
      children,
    ),
  );
}
