// First-run user notice, ported from YuJunZhiXue/dsh-purge 1.1.71 (MIT).
// Original block: client.js 1.1.71 lines 7698-7703 (WELCOME_KEY /
// readWelcomeAck / writeWelcomeAck) and 7846-7903 (WelcomeNotice).
import * as rd from "react-dom";
import { apiJson } from "../api/client.js";
import WELCOME_CSS from "../styles/welcome.css";
import { h, useState, useEffect } from "../shared/react.js";
import { useT } from "../shared/locale.js";

export const WELCOME_KEY = "dsh-purge-user-notice-v1";

export function readWelcomeAck() {
  try {
    return window.localStorage.getItem(WELCOME_KEY) === "1";
  } catch {
    return false;
  }
}

export function writeWelcomeAck() {
  try {
    window.localStorage.setItem(WELCOME_KEY, "1");
  } catch {
    /* ignore */
  }
}

export function WelcomeNotice(props = {}) {
  const t = useT();
  const [open, setOpen] = useState(() => !readWelcomeAck());
  const [checked, setChecked] = useState(false);
  useEffect(() => {
    if (!open) return;
    let mounted = true;
    apiJson("/dsh-purge/notice-v1")
      .then((result) => {
        if (mounted && result?.accepted === true) setOpen(false);
      })
      .catch(() => {}); // Older hosts can still acknowledge locally.
    return () => {
      mounted = false;
    };
  }, [open]);
  if (!open) return props.children || null;
  // Branding-only difference: the community build points at its own repository.
  const repo = props.repo || t("welcome.repo");
  const node = h(
    "div",
    {
      className: props.inline
        ? "dshpp-welcome-mask is-inline"
        : "dshpp-welcome-mask",
      role: "dialog",
      "aria-modal": props.inline ? undefined : "true",
      "aria-labelledby": "dshpp-welcome-title",
    },
    h("style", null, WELCOME_CSS),
    h(
      "div",
      { className: "dshpp-welcome-card" },
      h("h2", { id: "dshpp-welcome-title" }, t("welcome.title")),
      h(
        "div",
        { className: "dshpp-welcome-copy", tabIndex: 0 },
        h("div", { className: "dshpp-welcome-lead" }, t("welcome.lead")),
        h("div", { className: "dshpp-welcome-warn" }, t("welcome.warn")),
        h(
          "div",
          { className: "dshpp-welcome-legal" },
          h("p", null, t("welcome.body")),
          h(
            "p",
            null,
            h(
              "a",
              {
                href: repo,
                target: "_blank",
                rel: "noopener noreferrer",
              },
              repo,
            ),
          ),
          h("h3", null, t("welcome.bans")),
          h("p", null, t("welcome.ban1")),
          h("p", null, t("welcome.ban2")),
          h("p", null, t("welcome.ban3")),
        ),
      ),
      h(
        "div",
        { className: "dshpp-welcome-checks" },
        h(
          "label",
          { className: "dshpp-welcome-check" },
          h("input", {
            type: "checkbox",
            checked: checked,
            onChange: (e) => setChecked(!!(e && e.target && e.target.checked)),
          }),
          h("span", null, t("welcome.check")),
        ),
      ),
      h(
        "div",
        { className: "dshpp-welcome-ops" },
        h(
          "button",
          {
            type: "button",
            className: "primary",
            disabled: !checked,
            onClick: () => {
              if (!checked) return;
              writeWelcomeAck();
              void apiJson("/dsh-purge/notice-v1", {
                method: "POST",
                headers: { "x-purge-notice": "v1" },
              }).catch(() => {});
              setOpen(false);
            },
          },
          t("welcome.ok"),
        ),
      ),
    ),
  );
  if (
    !props.inline &&
    rd?.createPortal &&
    typeof document !== "undefined" &&
    document.body
  )
    return rd.createPortal(node, document.body);
  return node;
}
