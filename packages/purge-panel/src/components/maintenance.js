import { h, useState, useEffect } from "../shared/react.js";
import { apiJson } from "../api/client.js";
import { useT, translate as t } from "../shared/locale.js";
import { Btn, HelpTip } from "./primitives.js";
/**
 * 状态页顶部的破甲自检卡片（默认收起逐层明细）。
 */
export function StatusExtras({ status = null, onStatus = () => {} }) {
  const [check, setCheck] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const load = () =>
    apiJson("/dsh-purge/selfcheck")
      .then(setCheck)
      .catch(() => setCheck(null));
  useEffect(() => {
    load();
  }, []);
  async function rerun() {
    setBusy(true);
    setNotice("");
    try {
      setCheck(await apiJson("/dsh-purge/selfcheck"));
      onStatus(await apiJson("/dsh-purge/status"));
    } catch (e) {
      setNotice(e.message);
    } finally {
      setBusy(false);
    }
  }
  const layers = check && Array.isArray(check.layers) ? check.layers : [];
  const failed = layers.filter(
    (l) => l.state === "broken" || (!l.state && !l.ok),
  );
  const pendingLayers = layers.filter((l) => l.state === "pending");
  const uncertain = layers.filter((l) =>
    ["inferred", "unknown"].includes(l.state),
  );
  const pendingPatches = pendingLayers.reduce(
    (n, l) => n + (l.pending?.length || 0),
    0,
  );
  const total = layers.filter((layer) => layer.applicable !== false).length;
  return h(
    "section",
    { className: "dshpp-card", "aria-label": t("maint.layerStatus") },
    h(
      "div",
      { className: "dshpp-line" },
      h(
        "span",
        { className: "dshpp-line-main" },
        h("i", {
          className:
            "dshpp-dot " +
            (check
              ? failed.length
                ? "is-bad"
                : pendingLayers.length || uncertain.length
                  ? "is-warn"
                  : "is-ok"
              : ""),
        }),
        t("maint.checkTitle"),
        h(
          "b",
          null,
          check
            ? failed.length
              ? t("maint.failedLayers", { n: failed.length })
              : pendingLayers.length
                ? t("maint.pendingCount", { n: pendingPatches })
                : uncertain.length
                  ? t("maint.uncertain", { n: uncertain.length })
                  : t("maint.all", { n: total })
            : t("maint.checking"),
        ),
      ),
      h(
        "details",
        { className: "dshpp-fold-inline" },
        h("summary", null, t("maint.details")),
        h(
          "div",
          { className: "dshpp-checks" },
          check && Array.isArray(check.layers)
            ? check.layers.map((layer) =>
                h(
                  "div",
                  {
                    key: layer.title,
                    className:
                      "dshpp-check" +
                      (["pending", "inferred", "unknown"].includes(layer.state)
                        ? " is-warn"
                        : layer.ok
                          ? ""
                          : " is-bad"),
                  },
                  h("i", {
                    className:
                      "dshpp-dot " +
                      (["pending", "inferred", "unknown"].includes(layer.state)
                        ? "is-warn"
                        : layer.ok
                          ? "is-ok"
                          : "is-bad"),
                  }),
                  h("span", { className: "dshpp-check-name" }, layer.title),
                  h(
                    "span",
                    { className: "dshpp-check-val" },
                    layer.applicable === false
                      ? t("maint.na")
                      : layer.state === "pending"
                        ? t("maint.pendingIds", {
                            ids: (layer.pending || []).join("/#"),
                          })
                        : layer.state === "inferred"
                          ? t("maint.inferred")
                          : layer.state === "unknown"
                            ? t("maint.unverified")
                            : `${layer.applied}/${layer.required ?? layer.total}`,
                  ),
                  layer.note
                    ? h(HelpTip, { title: layer.title }, layer.note)
                    : null,
                ),
              )
            : h("div", { className: "dshpp-muted" }, t("maint.checking")),
        ),
      ),
      h(
        Btn,
        { tiny: true, disabled: busy, onClick: rerun },
        busy ? "…" : t("maint.recheck"),
      ),
      notice ? h("span", { className: "dshpp-muted" }, notice) : null,
    ),
  );
}
