import { h, useEffect, useRef, useState } from "../shared/react.js";
import { useT } from "../shared/locale.js";
import { apiJson } from "../api/client.js";
import { noticeNode } from "./primitives.js";

const LAYERS = ["main", "boost", "protocol"];

// 逗号或换行分隔的文本 -> 字符串数组
function parseList(text) {
  return String(text || "")
    .split(/[\n,，]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function listText(list) {
  return Array.isArray(list) ? list.join(", ") : "";
}

// 把服务端返回的 config 写进表单状态
function applyConfig(cfg, setters) {
  const sessions = listText(cfg.excludeSessions);
  setters.setEnabled(cfg.enabled !== false);
  setters.setSessionsText(sessions);
  setters.setInvalidModels(cfg.includeModels === null);
  setters.setRoutes({
    includeModels: listText(cfg.includeModels),
    excludeProviders: listText(cfg.excludeProviders),
    excludeModels: listText(cfg.excludeModels),
  });
  setters.setLayered(!!cfg.layers);
  setters.setLayers(
    cfg.layers
      ? {
          main: cfg.layers.main !== false,
          boost: cfg.layers.boost !== false,
          protocol: cfg.layers.protocol !== false,
        }
      : { main: true, boost: true, protocol: true },
  );
  setters.lastSavedSessions.current = sessions;
}

/**
 * 注入层设置。
 *
 * 写盘走宿主 configEditor（官方 Loader 路径），不做任何手写文件的后备方案。
 * 宿主不提供该服务时给出明确提示，而不是静默失败。
 */
export function InjectSettings() {
  const t = useT();
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState({ kind: "idle", text: "" });
  const [enabled, setEnabled] = useState(false);
  const [sessionsText, setSessionsText] = useState("");
  const [invalidModels, setInvalidModels] = useState(false);
  const [routes, setRoutes] = useState({});
  const [layers, setLayers] = useState({
    main: true,
    boost: true,
    protocol: true,
  });
  const [layered, setLayered] = useState(false);
  const [attempt, setAttempt] = useState(0);
  // 记录上次成功写入的列表值，避免失焦时无变化也触发 Loader 协调。
  const lastSavedSessions = useRef("");
  const revision = useRef();

  const setters = {
    setEnabled,
    setSessionsText,
    setRoutes,
    setInvalidModels,
    setLayers,
    setLayered,
    lastSavedSessions,
  };

  useEffect(() => {
    let active = true;
    setNotice({ kind: "idle", text: "" });
    apiJson("/dsh-purge/inject-config")
      .then((d) => {
        if (!active) return;
        applyConfig(verifiedConfig(d), setters);
        setReady(true);
      })
      .catch((e) => {
        if (!active) return;
        setNotice({
          kind: "error",
          text: t("inject.readError", { error: e.message || String(e) }),
        });
      });
    return () => {
      active = false;
    };
  }, [attempt]);

  function verifiedConfig(result) {
    if (result?.ok !== true || typeof result.config?.enabled !== "boolean")
      throw new Error(result?.error || t("inject.invalid"));
    revision.current = result.config.revision;
    return result.config;
  }

  async function save(patch) {
    setBusy(true);
    setNotice({ kind: "idle", text: "" });
    try {
      const d = await apiJson("/dsh-purge/inject-config", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...patch, expectedRevision: revision.current }),
      });
      const confirmed = verifiedConfig(d);
      for (const field of [
        "includeModels",
        "excludeProviders",
        "excludeModels",
      ]) {
        if (
          patch[field] &&
          (!Array.isArray(confirmed[field]) ||
            listText(confirmed[field]) !== listText([...new Set(patch[field])]))
        )
          throw new Error(t("inject.invalid"));
      }
      applyConfig(confirmed, setters);
      if (typeof patch.enabled === "boolean")
        window.dispatchEvent?.(new Event("purge-injection-saved"));
      setNotice({ kind: "ok", text: t("inject.saved") });
    } catch (e) {
      const msg = String(e && e.message ? e.message : e);
      // configEditor 不可用属于宿主能力缺失，不是用户操作错误，单独提示。
      const hint = /configEditor service unavailable/i.test(msg)
        ? " " + t("inject.noHost")
        : "";
      // Re-read after an ambiguous save. Never retry the POST or guess the value.
      setReady(false);
      setNotice({ kind: "error", text: msg + hint });
    } finally {
      setBusy(false);
    }
  }

  // A disabled checked switch used to imply that injection was on even
  // when the host rejected the very first read. Only show confirmed values.
  if (!ready)
    return h(
      "section",
      { className: "dshpp-composer-settings" },
      h("h3", null, t("inject.title")),
      notice.kind === "error"
        ? h(
            "div",
            { role: "alert" },
            noticeNode(notice),
            h(
              "button",
              {
                type: "button",
                className: "dshpp-btn dshpp-btn-ghost",
                onClick: () => {
                  setNotice({ kind: "idle", text: "" });
                  setAttempt((n) => n + 1);
                },
              },
              t("inject.retry"),
            ),
          )
        : h("p", { role: "status" }, t("inject.loading")),
    );

  const disabled = busy;

  return h(
    "section",
    { className: "dshpp-composer-settings" },
    h("h3", null, t("inject.title")),
    h("p", { style: { opacity: 0.8, margin: "0 0 10px" } }, t("inject.desc")),

    h(
      "label",
      { className: "dshpp-setting-row" },
      t("inject.enabled"),
      h("input", {
        type: "checkbox",
        role: "switch",
        checked: enabled,
        disabled,
        onChange: (e) => save({ enabled: e.target.checked }),
      }),
    ),

    notice.text ? noticeNode(notice) : null,
    !enabled ? h("p", { className: "dshpp-note" }, t("inject.off")) : null,
    h("h4", { style: { margin: "14px 0 6px" } }, t("inject.layers")),
    h(
      "p",
      { style: { opacity: 0.75, margin: "0 0 8px", fontSize: "0.9em" } },
      layered ? t("inject.layersHint") : t("inject.layersUnset"),
    ),
    ...LAYERS.map((layer) =>
      h(
        "label",
        { className: "dshpp-setting-row", key: layer },
        t("inject.layer." + layer),
        h("input", {
          type: "checkbox",
          role: "switch",
          checked: layers[layer],
          disabled,
          onChange: (e) => save({ layers: { [layer]: e.target.checked } }),
        }),
      ),
    ),

    h("p", { className: "dshpp-hint" }, t("page.selectScope")),
    h("h4", { style: { margin: "14px 0 6px" } }, t("inject.sessions")),
    h(
      "p",
      { style: { opacity: 0.75, margin: "0 0 6px", fontSize: "0.9em" } },
      t("inject.sessionsHint"),
    ),
    h("textarea", {
      className: "dshpp-textarea",
      rows: 2,
      value: sessionsText,
      disabled,
      placeholder: t("inject.sessionsPlaceholder"),
      onChange: (e) => setSessionsText(e.target.value),
      onBlur: () => {
        const next = parseList(sessionsText);
        if (listText(next) !== lastSavedSessions.current)
          save({ excludeSessions: next });
      },
    }),
    h("h4", { style: { margin: "14px 0 6px" } }, t("inject.routes")),
    h("p", { className: "dshpp-hint" }, t("inject.routesHint")),
    invalidModels &&
      h(
        "div",
        { role: "alert" },
        t("inject.badModels"),
        h(
          "button",
          {
            type: "button",
            className: "dshpp-btn dshpp-btn-ghost",
            disabled,
            onClick: () => save({ includeModels: [] }),
          },
          t("inject.clearModels"),
        ),
      ),
    ...Object.entries(routes).map(([field, value]) =>
      h(
        "label",
        { key: field },
        t("inject." + field),
        h("textarea", {
          key: JSON.stringify([field, value]),
          rows: 2,
          className: "dshpp-textarea",
          disabled,
          defaultValue: value,
          onBlur: (event) => {
            const next = parseList(event.target.value);
            if (listText(next) !== value) save({ [field]: next });
          },
        }),
      ),
    ),
  );
}
