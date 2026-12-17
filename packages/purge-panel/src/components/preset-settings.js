import { h, useState, useEffect, useRef } from "../shared/react.js";
import { apiJson } from "../api/client.js";
import { Btn } from "./primitives.js";

const modes = [
  ["all", "全部预设", "所有预设均可使用 Purge，包括以后新建的预设。"],
  [
    "allowlist",
    "白名单",
    "只对勾选的预设生效。新建、未勾选和无法识别的预设都不启用。",
  ],
  [
    "exclude",
    "排除指定",
    "勾选的预设不使用 Purge 的会话功能。新建预设默认启用，共享补丁仍影响整个宿主。",
  ],
];
const path = "/dsh-purge/presets";

export function PresetSettings({ active, onStatus }) {
  const [saved, setSaved] = useState(null);
  const [draft, setDraft] = useState(null);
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
        throw Error(response?.error || "预设列表返回异常");
      if (
        submit &&
        (response.config.presetMode !== mode ||
          (showList &&
            JSON.stringify(response.config[key]) !== JSON.stringify(selected)))
      )
        throw Error("返回的范围与选择不一致，请刷新核对。");
      setSaved(response);
      setDraft(response.config);
      setQuery("");
      if (submit) {
        setNotice({ text: "范围已保存" });
        window.dispatchEvent(new Event("purge-preset-saved"));
      }
    } catch (e) {
      if (id === ticket.current)
        setNotice({
          error: true,
          text: (submit ? "保存失败 · " : "读取失败 · ") + e.message,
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
    if (!dirty || window.confirm("刷新会放弃本页尚未保存的选择。继续刷新？"))
      sync();
  }
  function change(values) {
    setDraft({ ...draft, ...values });
    setNotice(null);
  }
  const roster = saved?.presets || [];
  const idOf = (row) => (allow ? row.id : row.id.toLowerCase());
  const available = new Set(roster.map(idOf));
  const missing = (showList ? selected : [])
    .filter((id) => !available.has(id))
    .map((id) => ({ id, name: id, broken: "已不在 DSH 列表中" }));
  const matches = [...roster, ...missing].filter((row) =>
    [row.name, row.id].some((v) =>
      v.toLowerCase().includes(query.trim().toLowerCase()),
    ),
  );
  const chosen = modes.find(([value]) => value === mode);
  return h(
    "section",
    { className: "dshpp-panel dshpp-presets", "aria-label": "Agent 预设" },
    h(
      "div",
      { className: "dshpp-scope-head" },
      h("h3", { className: "dshpp-status-title" }, "生效范围"),
      h(
        "div",
        { className: "dshpp-scope-actions" },
        dirty && h("span", { className: "dshpp-scope-muted" }, "未保存"),
        h(Btn, { disabled: busy, onClick: refresh }, "刷新预设"),
        h(
          Btn,
          {
            kind: "primary",
            disabled: busy || !dirty,
            onClick: () => sync(true),
          },
          "保存范围",
        ),
      ),
    ),
    notice &&
      h(
        "div",
        {
          role: notice.error ? "alert" : "status",
          className: notice.error ? "dshpp-warn" : "dshpp-scope-ok",
        },
        notice.text,
      ),
    !saved && busy && h("p", { role: "status" }, "正在读取 DSH 的 Agent 预设…"),
    saved &&
      h(
        "div",
        { className: "dshpp-scope-body", "aria-busy": busy },
        h(
          "div",
          {
            role: "group",
            "aria-label": "预设模式",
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
          chosen?.[2] || "配置异常，暂不启用任何预设。请选择有效模式并保存。",
        ),
        saved.config.enabled === false &&
          h(
            "p",
            { className: "dshpp-warn" },
            "提示词页的「启用注入」已关闭。保存范围不会打开总开关。",
          ),
        allow &&
          h(
            "div",
            { className: "dshpp-scope-info" },
            h("strong", null, "白名单仅启用会话功能"),
            h(
              "p",
              null,
              "宿主文件由所有预设共用，此模式不写入共享补丁。若曾应用过，请保存范围后在「状态」页点「还原」，再完整退出并重新打开 DSH。",
            ),
            !dirty && h(Btn, { tiny: true, onClick: onStatus }, "查看宿主状态"),
          ),
        h(
          "div",
          { className: "dshpp-scope-toolbar" },
          h("strong", null, "Agent 预设"),
          h(
            "span",
            { className: "dshpp-scope-muted" },
            showList
              ? (allow ? "已选 " : "已排除 ") +
                  roster.filter(
                    (row) => selected.includes(idOf(row)) && !row.broken,
                  ).length +
                  " / " +
                  roster.length
              : "共 " + roster.length + " 个",
          ),
          h("input", {
            type: "search",
            value: query,
            placeholder: "搜索名称或 ID",
            "aria-label": "搜索预设",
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
              ),
              row.isDefault && h("span", { className: "dshpp-chip" }, "默认"),
              row.broken &&
                h("span", { className: "dshpp-scope-muted" }, row.broken),
            );
          }),
          !matches.length &&
            h(
              "p",
              { className: "dshpp-empty" },
              query ? "没有匹配的预设" : "DSH 尚未返回任何预设。",
            ),
        ),
        showList &&
          !selected.length &&
          h(
            "p",
            { className: "dshpp-scope-muted" },
            allow
              ? "当前未勾选任何预设，所有会话均不启用 Purge。"
              : "当前没有排除任何预设。",
          ),
      ),
  );
}
