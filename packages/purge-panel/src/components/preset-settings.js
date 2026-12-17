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

function ScopeRestart({ result, onClose }) {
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
    h("h3", { id: "dshpp-scope-dialog-title" }, "已保存，请重启 DSH"),
    h(
      "p",
      null,
      "已还原 " +
        result.restored +
        " 个宿主文件。白名单已保存，当前进程仍可能使用旧补丁。",
    ),
    h(
      "p",
      null,
      result.surface === "desktop"
        ? "请保存工作，完整退出 DSH 后再打开。macOS 请按 ⌘Q，Windows 请从系统托盘退出。"
        : "请保存工作，停止并重启当前 DSH 服务。只刷新浏览器不会重新加载宿主文件。",
    ),
    h(
      "div",
      { className: "dshpp-scope-actions" },
      h(Btn, { kind: "primary", onClick: onClose }, "知道了，稍后重启"),
    ),
  );
}

export function PresetSettings({ active, onStatus }) {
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
        throw Error(response?.error || "预设列表返回异常");
      if (
        submit &&
        (response.config.presetMode !== mode ||
          (showList &&
            JSON.stringify(response.config[key]) !== JSON.stringify(selected)))
      )
        throw Error("返回的范围与选择不一致，请刷新核对。");
      const transition = response.transition;
      if (
        submit &&
        allow &&
        (!transition ||
          !Number.isInteger(transition.restored) ||
          transition.restored < 0)
      )
        throw Error("宿主未确认文件状态，请重启 DSH 并重新核对。");
      setSaved(response);
      setDraft(response.config);
      setQuery("");
      if (submit) {
        if (transition?.restored > 0) setRestart(transition);
        setNotice({
          text: response.restart_required
            ? "已保存，等待重启 DSH"
            : "范围已保存，无需重启",
        });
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
            disabled: busy || (!dirty && !allow),
            onClick: () => sync(true),
          },
          busy && saved ? "处理中…" : allow ? "保存并生效" : "保存范围",
        ),
      ),
    ),
    restart &&
      active &&
      h(ScopeRestart, { result: restart, onClose: () => setRestart(null) }),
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
            h("strong", null, "按预设启用会话功能"),
            h(
              "p",
              null,
              "保存会保留已有桌面外壳修复，还原其他已核实的共享改动。审批、沙箱和共享工具沿用 DSH 设置。使用独占提示词的预设（complete）仍使用自己的提示词。",
            ),
            h(
              "p",
              null,
              "未勾选的会话按 DSH 设置处理日志上传。历史消息会保留，切换范围后建议新建会话。",
            ),
            saved.restart_required &&
              h(
                "p",
                { role: "status" },
                "完整退出并重开 DSH 后，磁盘上的更改才会生效。",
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
                allow &&
                  row.completeObserved &&
                  h(
                    "div",
                    { className: "dshpp-scope-muted" },
                    "本次运行中检测到独占提示词，DSH 仅提交了预设原文。",
                  ),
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
