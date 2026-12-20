import {
  h,
  useState,
  useEffect,
  useCallback,
  useRef,
} from "../shared/react.js";
import { apiJson } from "../api/client.js";
import { Btn, HelpTip } from "./primitives.js";
import {
  startCleanSession,
  useCurrentSessionId,
} from "../state/session-context.js";
import COMPACTION_GUARD_CSS from "../styles/compaction-guard.css";

export const GUARD_MODES = [
  ["observe", "仅记录"],
  ["fallback", "自动兜底（本地）"],
  ["guard", "拦截并交接"],
  ["off", "关闭"],
];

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

export function activeGuardRecord(data) {
  if (data?.mode !== "guard") return null;
  const rows = Array.isArray(data?.sessions) ? data.sessions : [];
  const blocked = rows.filter(
    (row) => row && row.state === "blocked" && row.dismissed !== true,
  );
  blocked.sort(
    (a, b) =>
      Number(b.last_failure_time || 0) - Number(a.last_failure_time || 0),
  );
  return blocked[0] || null;
}

function guardModeLabel(mode) {
  const hit = GUARD_MODES.find((row) => row[0] === mode);
  return hit ? hit[1] : mode ? String(mode) : "…";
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

export async function copyGuardText(text) {
  const value = String(text || "");
  try {
    if (
      typeof navigator !== "undefined" &&
      navigator.clipboard &&
      typeof navigator.clipboard.writeText === "function"
    ) {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch {
    /* fall back to a temporary textarea */
  }
  try {
    if (typeof document === "undefined") return false;
    if (typeof document.createElement !== "function") return false;
    const node = document.createElement("textarea");
    node.value = value;
    node.setAttribute("readonly", "");
    const body = document.body || document.documentElement;
    if (!body) return false;
    body.appendChild(node);
    if (typeof node.select === "function") node.select();
    const ok =
      typeof document.execCommand === "function"
        ? document.execCommand("copy")
        : false;
    if (typeof node.remove === "function") node.remove();
    else body.removeChild(node);
    return !!ok;
  } catch {
    return false;
  }
}

export function downloadGuardText(filename, text) {
  try {
    if (typeof document === "undefined" || typeof Blob === "undefined")
      return false;
    const href = URL.createObjectURL(
      new Blob([String(text || "")], { type: "text/markdown;charset=utf-8" }),
    );
    const link = document.createElement("a");
    link.href = href;
    link.download = filename || "HANDOFF.md";
    link.rel = "noopener";
    const body = document.body || document.documentElement;
    if (body) body.appendChild(link);
    if (typeof link.click === "function") link.click();
    if (typeof link.remove === "function") link.remove();
    else if (body) body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL?.(href), 0);
    return true;
  } catch {
    return false;
  }
}

function useGuardStatus(pollMs = 0, sessionId = "") {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const mounted = useRef(true);
  const load = useCallback(() => {
    const init = sessionId
      ? { headers: { "X-Purge-Session": encodeURIComponent(sessionId) } }
      : undefined;
    return apiJson("/dsh-purge/compaction-guard", init)
      .then((result) => {
        if (mounted.current) {
          setData(result);
          setError("");
        }
        return result;
      })
      .catch((e) => {
        if (mounted.current) {
          setData(null);
          setError(String((e && e.message) || e));
        }
        return null;
      });
  }, [sessionId]);
  useEffect(() => {
    mounted.current = true;
    load();
    if (!pollMs)
      return () => {
        mounted.current = false;
      };
    const timer = setInterval(() => {
      load();
    }, pollMs);
    return () => {
      mounted.current = false;
      clearInterval(timer);
    };
  }, [load, pollMs]);
  return { data, setData, error, reload: load };
}

function guardPost(body) {
  return apiJson("/dsh-purge/compaction-guard", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

function markDismissed(setData, key) {
  setData((prev) =>
    prev
      ? Object.assign({}, prev, {
          sessions: (prev.sessions || []).map((row) =>
            row.key === key ? Object.assign({}, row, { dismissed: true }) : row,
          ),
        })
      : prev,
  );
}

function removeRow(setData, key) {
  setData((prev) =>
    prev
      ? Object.assign({}, prev, {
          sessions: (prev.sessions || []).filter((row) => row.key !== key),
        })
      : prev,
  );
}

async function fetchHandoff(key) {
  return guardPost({ op: "handoff", key });
}

function GuardActions({ record, setData, onMessage, confirmReset = false }) {
  const [busy, setBusy] = useState("");
  const [note, setNote] = useState("");
  const key = record.key;
  const blocked = record.state === "blocked";
  const run = async (label, fn) => {
    if (busy) return;
    setBusy(label);
    try {
      await fn();
    } catch (e) {
      onMessage(String((e && e.message) || e || "操作失败"));
    } finally {
      setBusy("");
    }
  };
  const exportDoc = () =>
    run("export", async () => {
      const doc = await fetchHandoff(key);
      const ok = downloadGuardText(doc.filename, doc.markdown);
      onMessage(
        ok
          ? "已导出安全 HANDOFF（仅结构与计数）：" + (doc.filename || "")
          : "导出失败，请改用复制",
      );
    });
  const copy = () =>
    run("copy", async () => {
      const doc = await fetchHandoff(key);
      const ok = await copyGuardText(doc.markdown || "");
      onMessage(
        ok ? "已复制安全 HANDOFF（仅结构与计数）" : "复制失败，请改用导出",
      );
    });
  const openClean = () =>
    run("open", async () => {
      const doc = blocked ? await fetchHandoff(key) : null;
      const markdown = [doc?.markdown, note.trim()]
        .filter(Boolean)
        .join("\n\n");
      if (!markdown) return;
      const started = startCleanSession(markdown);
      if (!started) {
        const copied = await copyGuardText(markdown);
        onMessage(
          copied
            ? note.trim()
              ? "已复制交接说明，请手动新建会话并粘贴。"
              : "当前表面不支持一键新建会话：已复制安全 HANDOFF，请手动新建会话并粘贴，再加入简短任务说明。"
            : "无法新建会话，复制也未成功，请手动导出。",
        );
        return;
      }
      onMessage(
        "已请求新建会话，未自动发送。已有草稿会保留，请核对交接内容后手动发送。",
      );
      if (blocked) {
        await guardPost({ op: "dismiss", key });
        markDismissed(setData, key);
      }
    });
  const dismiss = () =>
    run("dismiss", async () => {
      await guardPost({ op: "dismiss", key });
      markDismissed(setData, key);
      onMessage("已忽略本会话的提示；压缩拦截仍然有效。");
    });
  const reset = () =>
    run("reset", async () => {
      if (
        blocked &&
        confirmReset &&
        typeof window !== "undefined" &&
        typeof window.confirm === "function" &&
        !window.confirm(
          "解除后，该会话下一次自动压缩会再次向 Provider 发送历史；确定解除拦截吗？",
        )
      )
        return;
      await guardPost({ op: "reset", key });
      removeRow(setData, key);
      onMessage(
        blocked
          ? "已解除该会话的压缩拦截；下一次压缩请求将走原生路径。"
          : "已清除这条记录。",
      );
    });
  return h(
    "div",
    { className: "dshpp-cg-actions" },
    h(
      "details",
      { className: "dshpp-cg-edit" },
      h("summary", null, "编辑交接说明（可选）"),
      h("textarea", {
        className: "dshpp-textarea",
        rows: 3,
        value: note,
        maxLength: 4000,
        "aria-label": "交接说明",
        placeholder: "任务目标、已确认的进度、下一步",
        onChange: (event) => setNote(event.target.value),
      }),
      h(
        "p",
        { className: "dshpp-cg-note" },
        "仅用于打开新会话的草稿，不写入交接文件。离开此页后清空。",
      ),
    ),
    blocked &&
      h(
        Btn,
        { tiny: true, kind: "primary", disabled: !!busy, onClick: exportDoc },
        "导出安全 HANDOFF",
      ),
    blocked &&
      h(Btn, { tiny: true, disabled: !!busy, onClick: copy }, "复制 HANDOFF"),
    h(
      Btn,
      {
        tiny: true,
        disabled: !!busy || (!blocked && !note.trim()),
        onClick: openClean,
      },
      "打开干净会话",
    ),
    !blocked || record.dismissed
      ? null
      : h(Btn, { tiny: true, disabled: !!busy, onClick: dismiss }, "忽略提示"),
    record.state === "blocked"
      ? h(Btn, { tiny: true, disabled: !!busy, onClick: reset }, "解除拦截")
      : h(Btn, { tiny: true, disabled: !!busy, onClick: reset }, "清除记录"),
  );
}

export function CompactionGuardNotice() {
  const sessionId = useCurrentSessionId();
  // Remount on selection changes so stale responses cannot cross sessions.
  return sessionId ? h(SessionNotice, { key: sessionId, sessionId }) : null;
}

function SessionNotice({ sessionId }) {
  const { data, setData } = useGuardStatus(6000, sessionId);
  const [message, setMessage] = useState("");
  const [muted, setMuted] = useState(false);
  const record = activeGuardRecord(data);
  const nearLimit =
    data?.pressure && data.pressure.used >= data.pressure.limit * 0.9;
  useEffect(() => {
    if (!nearLimit) setMuted(false);
  }, [nearLimit]);
  if (
    !record &&
    !muted &&
    nearLimit &&
    ["fallback", "guard"].includes(data?.mode)
  )
    return h(
      "div",
      { className: "dshpp-cg-notice", role: "status" },
      h("style", null, COMPACTION_GUARD_CSS),
      h(
        "div",
        { className: "dshpp-cg-card" },
        pressureText(data.pressure),
        " ",
        h(Btn, { tiny: true, onClick: () => setMuted(true) }, "收起"),
      ),
    );
  if (!record) return null;
  return h(
    "div",
    {
      className: "dshpp-cg-notice",
      role: "alert",
      "aria-live": "assertive",
      "aria-label": "自动上下文压缩守卫",
    },
    h("style", null, COMPACTION_GUARD_CSS),
    h(
      "div",
      { className: "dshpp-cg-card" },
      h(
        "p",
        { className: "dshpp-cg-title" },
        "自动上下文压缩已被 Provider 内容过滤拦截",
      ),
      h(
        "p",
        { className: "dshpp-cg-body" },
        "已暂停本会话的自动和手动摘要。可解除拦截，或在 Purge 状态页选择自动兜底。",
        pressureText(data.pressure),
      ),
      h(
        "p",
        { className: "dshpp-cg-meta" },
        "原因：",
        guardFailureLabel(record.failure_class),
        " · 已失败 ",
        String(record.failed_compactions ?? 0),
        " 次 · 累计耗时 ",
        formatGuardDuration(record.failed_duration_ms),
        record.source_turn != null ? " · 回合 " + record.source_turn : "",
      ),
      h(
        "p",
        { className: "dshpp-cg-note" },
        "HANDOFF 只含结构与计数，不含消息或工具输出。请新建干净会话，填写简短安全任务说明后继续；旧会话保留。新会话仍可能被 Provider 过滤。",
      ),
      h(
        "details",
        { className: "dshpp-cg-details" },
        h("summary", null, "详情"),
        h("p", null, structureText(record)),
        h(
          "p",
          null,
          record.handoff_path
            ? "草稿位置：$DSH_HOME/" + record.handoff_path
            : "本地草稿不可用，可手动复制或导出。",
        ),
        record.last_failure_seq != null
          ? h("p", null, "最近失败事件 seq：" + record.last_failure_seq)
          : null,
      ),
      h(GuardActions, {
        record,
        setData,
        onMessage: setMessage,
        confirmReset: true,
      }),
      message
        ? h("p", { className: "dshpp-cg-message", role: "status" }, message)
        : null,
    ),
  );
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

export function CompactionGuardSection() {
  const sessionId = useCurrentSessionId();
  const { data, setData, error, reload } = useGuardStatus(0);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const mode = data?.mode || "observe";
  const rows = Array.isArray(data?.sessions) ? data.sessions : [];
  const changeMode = async (value) => {
    if (busy) return;
    setBusy(true);
    try {
      const result = await guardPost({ op: "mode", value });
      setData(result);
      setMessage("已切换为「" + guardModeLabel(result.mode || value) + "」");
    } catch (e) {
      setMessage(String((e && e.message) || e || "保存失败"));
    } finally {
      setBusy(false);
    }
  };
  return h(
    "section",
    {
      className: "dshpp-card dshpp-cg-section",
      "aria-label": "自动上下文压缩守卫",
    },
    h("style", null, COMPACTION_GUARD_CSS),
    h(
      "div",
      { className: "dshpp-cg-head" },
      h(
        "span",
        { className: "dshpp-cg-head-title" },
        "自动上下文压缩守卫",
        h(
          HelpTip,
          { title: "自动上下文压缩守卫" },
          "默认仅记录明确的摘要拒绝。自动兜底会在原生摘要被拒、超出上下文窗口或达到输出上限后尝试本地摘录。拦截并交接会暂停该会话的后续压缩，直到解除或切换模式。关闭后由 DSH 自行处理。",
        ),
      ),
      h(
        "label",
        { className: "dshpp-cg-mode-label" },
        "模式",
        h(
          "select",
          {
            className: "dshpp-cg-mode",
            "aria-label": "压缩守卫模式",
            value: mode,
            disabled: busy || !data,
            onChange: (event) => changeMode(event.target.value),
          },
          GUARD_MODES.map(([value, label]) =>
            h("option", { key: value, value }, label),
          ),
        ),
      ),
    ),
    mode === "fallback" &&
      h(
        "p",
        { className: "dshpp-cg-note" },
        data?.fallbackAvailable || data?.fallbackPerPreset
          ? "优先使用 DSH 原生摘要。只在支持的预设中兜底。摘录可能丢失细节，将由 DSH 保存在当前会话并用于后续请求。不会额外调用模型。"
          : "当前宿主未接入本地兜底，继续使用原生压缩。",
      ),
    mode === "guard" &&
      h(
        "p",
        { className: "dshpp-cg-note" },
        "明确拒绝后会停止该会话后续的手动和自动压缩，上下文可能用尽。",
      ),
    mode !== "off" &&
      sessionId &&
      h(ActiveSessionInfo, { key: sessionId, sessionId }),
    error
      ? h(
          "p",
          { className: "dshpp-cg-message" },
          "读取压缩守卫状态失败：" + error,
        )
      : null,
    data?.warning
      ? h("p", { role: "alert", className: "dshpp-cg-message" }, data.warning)
      : null,
    rows.length === 0 && (error || data?.warning)
      ? null
      : rows.length === 0
        ? h(
            "p",
            { className: "dshpp-cg-empty" },
            "当前没有记录的压缩失败会话。HANDOFF 位于 $DSH_HOME/dsh-purge/handoffs/，只含结构与计数。",
          )
        : rows.map((record) =>
            h(
              "div",
              { className: "dshpp-cg-row", key: record.key },
              h(
                "p",
                { className: "dshpp-cg-row-meta" },
                record.state === "blocked"
                  ? mode === "guard"
                    ? "已拦截"
                    : "曾拦截，当前未拦截"
                  : "仅记录",
                " · ",
                guardFailureLabel(record.failure_class),
                " · 失败 ",
                String(record.failed_compactions ?? 0),
                " 次 · 耗时 ",
                formatGuardDuration(record.failed_duration_ms),
                record.source_turn != null
                  ? " · 回合 " + record.source_turn
                  : "",
                record.dismissed ? " · 已忽略提示" : "",
              ),
              h("p", { className: "dshpp-cg-note" }, structureText(record)),
              record.handoff_path
                ? h(
                    "p",
                    { className: "dshpp-cg-note" },
                    "安全 HANDOFF：$DSH_HOME/" + record.handoff_path,
                  )
                : null,
              h(GuardActions, {
                record,
                setData,
                onMessage: setMessage,
                confirmReset: true,
              }),
            ),
          ),
    message
      ? h("p", { className: "dshpp-cg-message", role: "status" }, message)
      : null,
    h(
      "div",
      { className: "dshpp-cg-actions" },
      h(Btn, { tiny: true, onClick: () => reload() }, "刷新"),
    ),
  );
}
