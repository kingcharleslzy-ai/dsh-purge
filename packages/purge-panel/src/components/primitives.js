// UI derived from YuJunZhiXue/dsh-purge 1.1.71 (MIT). See LICENSE.
import { h, useState } from "../shared/react.js";
import { useT } from "../shared/locale.js";
import { statusKind, statusLabel } from "./patch-status.js";

export function formatSize(bytes) {
  if (typeof bytes !== "number" || !isFinite(bytes) || bytes < 0) return "0 B";
  if (bytes < 1024) return bytes + " B";
  const kb = bytes / 1024;
  return (kb >= 100 ? Math.round(kb) : kb.toFixed(1)) + " KB";
}

export function noticeNode(notice) {
  if (!notice || notice.kind === "idle" || !notice.text) return null;
  return h(
    "span",
    {
      role: notice.kind === "error" ? "alert" : "status",
      className:
        "dshpp-notice " +
        (notice.kind === "error"
          ? "is-bad"
          : notice.kind === "waiting"
            ? "is-wait"
            : "is-ok"),
    },
    notice.text,
  );
}

export function Btn(props) {
  const { kind, tiny, children, className, type, ...rest } = props;
  const cls = [
    "dshpp-btn",
    kind ? "dshpp-btn-" + kind : "dshpp-btn-ghost",
    tiny ? "dshpp-btn-tiny" : "",
    className || "",
  ]
    .filter(Boolean)
    .join(" ");
  return h(
    "button",
    Object.assign({ type: type || "button", className: cls }, rest),
    children,
  );
}

export function Pill({ value, label }) {
  const t = useT();
  return h(
    "span",
    { className: "dshpp-pill is-" + statusKind(value) },
    label || statusLabel(value, t),
  );
}

/**
 * 名词解释：DSH 自己的设置页也是"标题 + 小问号 + 悬浮说明"，
 * 这里用同构的轻量实现（不依赖 react-dom portal，右侧栏/整页都能用）。
 */
export function HelpTip({ title, children, label }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  return h(
    "span",
    { className: "dshpp-help" },
    h(
      "button",
      {
        type: "button",
        className: "dshpp-help-btn",
        "aria-label": (label || title || t("page.help")) + t("page.showHelp"),
        "aria-expanded": open ? "true" : "false",
        onMouseEnter: () => setOpen(true),
        onMouseLeave: () => setOpen(false),
        onFocus: () => setOpen(true),
        onBlur: () => setOpen(false),
        onClick: (e) => {
          e.preventDefault();
          setOpen((v) => !v);
        },
      },
      "?",
    ),
    open
      ? h(
          "span",
          { className: "dshpp-tip", role: "tooltip" },
          title ? h("b", null, title) : null,
          children ? h("span", null, children) : null,
        )
      : null,
  );
}
