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
  ["guard", "拦截并交接"],
  ["observe", "仅记录"],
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
  const key = record.key;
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
      const doc = await fetchHandoff(key);
      const markdown = doc.markdown || "";
      const started = startCleanSession(markdown);
      if (!started) {
        const copied = await copyGuardText(markdown);
        onMessage(
          copied
            ? "当前表面不支持一键新建会话：已复制安全 HANDOFF，请手动新建会话并粘贴，再加入简短任务说明。"
            : "无法新建会话，复制也未成功，请手动导出。",
        );
        return;
      }
      onMessage(
        "已请求新建会话，未自动发送。已有草稿会保留，请核对交接内容后手动发送。",
      );
      await guardPost({ op: "dismiss", key });
      markDismissed(setData, key);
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
      onMessage("已解除该会话的压缩拦截；下一次压缩请求将走原生路径。");
    });
  return h(
    "div",
    { className: "dshpp-cg-actions" },
    h(
      Btn,
      { tiny: true, kind: "primary", disabled: !!busy, onClick: exportDoc },
      "导出安全 HANDOFF",
    ),
    h(Btn, { tiny: true, disabled: !!busy, onClick: copy }, "复制 HANDOFF"),
    h(
      Btn,
      { tiny: true, disabled: !!busy, onClick: openClean },
      "打开干净会话",
    ),
    record.dismissed
      ? null
      : h(Btn, { tiny: true, disabled: !!busy, onClick: dismiss }, "忽略提示"),
    record.state === "blocked"
      ? h(Btn, { tiny: true, disabled: !!busy, onClick: reset }, "解除拦截")
      : null,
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
  const record = activeGuardRecord(data);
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
        "Purge 已停止本会话后续自动摘要请求，避免同一段历史再次发送。普通回复仍可能继续，但本会话无法自行安全压缩。",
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

/** Status-page section: mode switch and bounded per-session records. */
export function CompactionGuardSection() {
  const { data, setData, error, reload } = useGuardStatus(0);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const mode = data?.mode || "guard";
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
          "检测原生 compaction 摘要被 Provider 内容过滤或明确拒绝（Provider finish_reason: content_filter / CONTENT_REFUSED）。「拦截并交接」在首次确认失败后阻止本会话后续 purpose=compaction 的请求并生成本地安全 HANDOFF；「仅记录」只记元数据不拦截；「关闭」保持原生行为。只影响压缩请求，普通对话和其他会话不受影响；不调用 LLM、不上传。",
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
            disabled: busy,
            onChange: (event) => changeMode(event.target.value),
          },
          GUARD_MODES.map(([value, label]) =>
            h("option", { key: value, value }, label),
          ),
        ),
      ),
    ),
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
                record.state === "blocked" ? "已拦截" : "仅记录",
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
