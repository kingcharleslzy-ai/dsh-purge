import {
  h,
  useState,
  useEffect,
  useCallback,
  useRef,
} from "../shared/react.js";
import { apiJson } from "../api/client.js";
import { Btn } from "./primitives.js";
import { Switch } from "./patch-status.js";
import { useCurrentSessionId } from "../state/session-context.js";

// Settings and the session overlay live in different React roots.
const modeListeners = new Set();

export function guardFailureLabel(value) {
  if (value === "content_filter") return "Provider content_filter";
  if (value === "CONTENT_REFUSED") return "CONTENT_REFUSED";
  return "未知内容拦截";
}

export function formatGuardDuration(ms) {
  const n = Number(ms);
  if (!Number.isFinite(n) || n <= 0) return "0.0 s";
  if (n < 60000) return (n / 1000).toFixed(1) + " s";
  const minutes = Math.floor(n / 60000);
  const seconds = Math.round((n % 60000) / 1000);
  return minutes + " 分 " + seconds + " 秒";
}

function structureText(record) {
  const structure = record?.structure_summary || {};
  const roles = structure.messages_by_role || {};
  return (
    "结构：步骤 " +
    (structure.steps_started ?? 0) +
    " · 消息 user " +
    (roles.user ?? 0) +
    " / assistant " +
    (roles.assistant ?? 0) +
    " / tool " +
    (roles.tool ?? 0) +
    " · 工具已完成 " +
    (structure.tool_calls_completed ?? 0) +
    " / 待完成 " +
    (structure.pending_tool_calls ?? 0)
  );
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

export function CompactionGuardNotice() {
  const sessionId = useCurrentSessionId();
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
        h(Btn, { tiny: true, onClick: () => setMuted(true) }, "收起"),
      ),
    );
  return null;
}

function pressureText(pressure) {
  if (!pressure) return "";
  const { used, limit } = pressure;
  return (
    "最近一次上下文估算已用 " +
    Math.floor((used * 100) / limit) +
    "%，剩余约 " +
    Math.max(0, limit - used).toLocaleString() +
    " / " +
    limit.toLocaleString() +
    " tokens。"
  );
}

function ActiveSessionInfo({ sessionId }) {
  const { data, error } = useGuardStatus(6000, sessionId);
  if (!data && !error) return null;
  const explanation = {
    committed: "本次本地摘要已由 DSH 写入原会话。",
    pending: "已生成本地摘要，等待 DSH 确认。",
    empty: "未找到适合摘录的正文，保留原始压缩错误。",
    failed: "DSH 未确认本地摘要写入。请查看宿主压缩错误。",
  }[data?.localResult];
  return h(
    "p",
    { className: "dshpp-cg-note", role: "status" },
    error || pressureText(data?.pressure) || "当前会话暂无可用的上下文估算。",
    data?.mode === "fallback" &&
      !data.fallbackAvailable &&
      data.presetSupport === false
      ? "当前预设没有可用的本地兜底接口，继续使用原生压缩。"
      : null,
    explanation,
  );
}

export function CompactionGuardSection({ active, children }) {
  const sessionId = useCurrentSessionId();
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
        if (result?.mode !== body.value)
          throw Error("宿主未确认压缩设置，请刷新核对。");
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
        label: "自动兜底（本地）",
        hintTitle: "上下文压缩",
        hint: "DSH 先正常压缩。只有摘要被拒、上下文超限或摘要输出达到上限时，才尝试在本机摘录。摘录可能丢失细节，会保存在原会话并用于后续请求。",
        desc: fallback
          ? data.fallbackAvailable || data.fallbackPerPreset
            ? "原生压缩失败时尝试在原会话继续。摘录会用于后续请求，可能遗漏细节。"
            : "当前宿主没有可用的兜底接口，继续使用原生压缩。"
          : "默认由 DSH 压缩上下文。开启后，摘要被拒或超限时尝试本地摘录，不额外调用模型。",
        chip: fallback
          ? "已开启"
          : observe
            ? "兜底关闭 · 诊断已开启"
            : "已关闭",
        onToggle: () =>
          save({ op: "mode", value: fallback ? "off" : "fallback" }),
      }),
    (error || failure || data?.warning) &&
      h(
        "p",
        { role: "alert", className: "dshpp-cg-error" },
        failure || error || data.warning,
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
          "刷新",
        ),
      ),
    active &&
      sessionId &&
      (fallback || observe) &&
      h(ActiveSessionInfo, { key: sessionId + mode, sessionId }),
    h(
      "details",
      null,
      h("summary", null, "高级选项"),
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
            " 仅记录压缩失败",
          ),
          h(
            "p",
            { className: "dshpp-cg-note" },
            "只记录摘要被拒的原因、次数、耗时和消息数量，不保存正文。与自动兜底二选一。",
          ),
          observe &&
            h(Btn, { tiny: true, disabled: busy, onClick: reload }, "刷新记录"),
          observe &&
            !data.warning &&
            !data.sessions?.length &&
            h("p", null, "暂无摘要被拒的记录。"),
          observe &&
            data.sessions?.map((row) =>
              h(
                "div",
                { className: "dshpp-cg-row", key: row.key },
                h(
                  "strong",
                  null,
                  guardFailureLabel(row.failure_class),
                  " · 失败 ",
                  String(row.failed_compactions),
                  " 次 · ",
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
                  "清除此条记录",
                ),
              ),
            ),
        ),
      children,
    ),
  );
}
