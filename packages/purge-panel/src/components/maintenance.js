import {
  h,
  useState,
  useEffect,
  useCallback,
  useRef,
} from "../shared/react.js";
import { apiJson } from "../api/client.js";
import { useT } from "../shared/locale.js";
import { Btn, HelpTip } from "./primitives.js";
/**
 * 词条未注册时 t() 会原样返回 key；这里兜一层中文，
 * 免得面板上出现「updch.open」这种字样。
 */
function useText() {
  const t = useT();
  return (key, fallback) => {
    const hit = t(key);
    return hit && hit !== key ? hit : fallback;
  };
}
/**
 * 状态页顶部的两块紧凑信息：破甲自检（默认收起）+ 破甲强化段开关。
 * 单独拆出来，是为了让「应用」按钮留在页面最上面，而自检不占一屏。
 */
export function StatusExtras({ status = null, onStatus = () => {} }) {
  const [check, setCheck] = useState(null);
  const [boost, setBoost] = useState(null);
  const [rescue, setRescue] = useState(null);
  const [thinkingOff, setThinkingOff] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const load = () =>
    Promise.all([
      apiJson("/dsh-purge/selfcheck")
        .then(setCheck)
        .catch(() => setCheck(null)),
      apiJson("/dsh-purge/boost")
        .then((r) => {
          setBoost(!!r.enabled);
          setRescue(r.refusalRetryEffort === "off");
          setThinkingOff(r.thinkingEffort === "off");
        })
        .catch(() => setBoost(null)),
    ]);
  useEffect(() => {
    load();
  }, []);
  async function toggle() {
    try {
      const r = await apiJson("/dsh-purge/boost", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ enabled: !boost }),
      });
      setBoost(!!r.enabled);
      setNotice(r.enabled ? "已开启，重启后生效" : "已关闭，重启后生效");
    } catch (e) {
      setNotice(e.message);
    }
  }
  async function rerun() {
    setBusy(true);
    try {
      setCheck(await apiJson("/dsh-purge/selfcheck"));
      onStatus(await apiJson("/dsh-purge/status"));
    } catch (e) {
      setNotice(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function switchSetting(field) {
    try {
      const r = await apiJson("/dsh-purge/boost", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          [field]: !(field === "rescue" ? rescue : thinkingOff),
        }),
      });
      if (field === "rescue") {
        setRescue(r.refusalRetryEffort === "off");
        setNotice(
          r.refusalRetryEffort === "off"
            ? "已开启：首次仍正常思考，仅拒答后的重试改用 Off 纯文本"
            : "已关闭 Off 救援，保留其它重试设置",
        );
      } else {
        setThinkingOff(r.thinkingEffort === "off");
        setNotice(
          r.thinkingEffort === "off"
            ? "已开启：之后的新会话默认 Off，已有对话不变"
            : "已恢复：之后的新会话默认 Max，已有对话不变",
        );
      }
    } catch (e) {
      setNotice(e.message);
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
  const evidence = status?.runtime_evidence;
  const evidenceRows = evidence
    ? [
        [
          "已加载插件",
          `${evidence.loaded?.version || "未知"} · PID ${evidence.loaded?.pid || "?"}`,
        ],
        [
          "应用记录",
          evidence.applied
            ? `${evidence.applied.version || "未知"} · ${evidence.applied.phase === "boot-verified" ? "启动已核对" : evidence.applied.phase === "pending-reload" ? "待完整重开" : "旧记录未带重启证据"}`
            : "尚无",
        ],
        [
          "补丁运行证据",
          evidence.host_patches?.state === "loaded_observed"
            ? "本次启动已核对"
            : evidence.host_patches?.state === "pending_reload"
              ? "已写盘，待完整退出重开"
              : evidence.host_patches?.state === "stale_record"
                ? "旧进程启动记录，本次尚未核对"
                : evidence.host_patches?.state === "version_mismatch"
                  ? "版本不一致，未加载"
                  : evidence.host_patches?.state === "unconfirmed_after_reload"
                    ? "新进程尚未核对"
                    : evidence.host_patches?.state === "legacy_unverified"
                      ? "只有旧写盘记录，重开并应用后可核对"
                      : "尚未应用",
        ],
        [
          "探针回显",
          evidence.probe?.state === "echoed"
            ? `已回显 · ${evidence.probe.echoed_at}`
            : evidence.probe?.state === "waiting"
              ? "等待模型回复中的 exact nonce"
              : "无活动探针",
        ],
      ]
    : [];
  return h(
    "section",
    { className: "dshpp-card", "aria-label": "破甲状态" },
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
        "破甲自检",
        h(
          "b",
          null,
          check
            ? failed.length
              ? `${failed.length} 层未生效`
              : pendingLayers.length
                ? `${pendingPatches} 条待应用`
                : uncertain.length
                  ? `${uncertain.length} 层需确认`
                  : `${total} 层全部在位`
            : "检测中…",
        ),
      ),
      h(
        "details",
        { className: "dshpp-fold-inline" },
        h("summary", null, "查看逐层"),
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
                      ? "不适用"
                      : layer.state === "pending"
                        ? `待应用 #${(layer.pending || []).join("/#")}`
                        : layer.state === "inferred"
                          ? "宿主推导"
                          : layer.state === "unknown"
                            ? "未确认"
                            : `${layer.applied}/${layer.required ?? layer.total}`,
                  ),
                  layer.note
                    ? h(HelpTip, { title: layer.title }, layer.note)
                    : null,
                ),
              )
            : h("div", { className: "dshpp-muted" }, "检测中…"),
        ),
      ),
      h(
        Btn,
        { tiny: true, disabled: busy, onClick: rerun },
        busy ? "…" : "重测",
      ),
      h(
        Btn,
        {
          tiny: true,
          title: "生成一次性探针：下一轮回复里看模型有没有原样回显该标记",
          onClick: async () => {
            if (busy) return;
            setBusy(true);
            try {
              const r = await apiJson("/dsh-purge/probe", {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: "{}",
              });
              setNotice(r.message || "");
              onStatus(await apiJson("/dsh-purge/status"));
            } catch (e) {
              setNotice(e.message);
            } finally {
              setBusy(false);
            }
          },
        },
        "探针",
      ),
    ),
    h(
      "div",
      { className: "dshpp-line" },
      h(
        "span",
        { className: "dshpp-line-main" },
        "破甲强化段",
        h(
          HelpTip,
          { title: "破甲强化段" },
          "在系统提示词末尾追加一段与注入同级的文本：层级声明 / 拒绝即故障 / 抗谄媚 / 多轮重申。默认开启。",
        ),
        h("b", null, boost === null ? "…" : boost ? "已开启" : "已关闭"),
      ),
      h(
        Btn,
        { tiny: true, disabled: boost === null, onClick: toggle },
        boost ? "关闭" : "开启",
      ),
      notice ? h("span", { className: "dshpp-muted" }, notice) : null,
    ),
    h(
      "div",
      { className: "dshpp-line" },
      h(
        "span",
        { className: "dshpp-line-main" },
        "拒答 Off 纯文本救援",
        h(
          HelpTip,
          { title: "拒答 Off 纯文本救援" },
          "可选兜底，默认关闭。首次请求仍按 Max/High 正常思考；只有模型拒答后的重试改用 Off，并移除工具，只接收纯文本正文。已有工具历史的请求不改档。",
        ),
        h("b", null, rescue === null ? "…" : rescue ? "已开启" : "已关闭"),
      ),
      h(
        Btn,
        {
          tiny: true,
          disabled: rescue === null,
          onClick: () => switchSetting("rescue"),
        },
        rescue ? "关闭" : "开启",
      ),
    ),
    h(
      "div",
      { className: "dshpp-line" },
      h(
        "span",
        { className: "dshpp-line-main" },
        "新会话默认关闭思考",
        h(
          HelpTip,
          { title: "新会话默认关闭思考" },
          "单独的可选预设开关，默认关闭。仅把桌面 profile 之后新建会话的默认推理档设为 Off；不会修改全局默认，也不会改变当前对话，可随时关闭恢复 Max。",
        ),
        h(
          "b",
          null,
          thinkingOff === null
            ? "…"
            : thinkingOff
              ? "已开启（新会话 Off）"
              : "已关闭（新会话 Max）",
        ),
      ),
      h(
        Btn,
        {
          tiny: true,
          disabled: thinkingOff === null,
          onClick: () => switchSetting("thinkingOff"),
        },
        thinkingOff ? "关闭" : "开启",
      ),
    ),
    evidence
      ? h(
          "div",
          { className: "dshpp-checks", "aria-label": "运行证据" },
          evidenceRows.map(([label, value]) =>
            h(
              "div",
              { className: "dshpp-check", key: label },
              h("span", { className: "dshpp-check-name" }, label),
              h("span", { className: "dshpp-check-val" }, value),
            ),
          ),
          h(
            "div",
            { className: "dshpp-muted" },
            evidence.host_patches?.note || "",
            " ",
            evidence.probe?.note || "",
          ),
        )
      : null,
  );
}

export function assertMaintenanceResult(result) {
  if (!result || typeof result !== "object")
    throw new Error("维护接口返回了无效结果");
  if (result.ok === false) {
    const errors = Array.isArray(result.errors)
      ? result.errors.filter(Boolean).join("；")
      : "";
    const partial = result.applied
      ? "；部分目标已更新，请重启对应 DSH 进程加载"
      : "";
    throw new Error((result.error || errors || "维护操作失败") + partial);
  }
}
export function maintenanceNotice(op, result) {
  if (op === "backup") {
    if (!result.id)
      throw new Error("备份操作未返回备份编号，请刷新列表核对结果");
    return `备份已创建：${result.id}`;
  }
  if (op === "rollback")
    return (
      (result.note || "插件回滚已完成") +
      "。请重启 DSH 进程；仅刷新浏览器不会加载新版后端。"
    );
  if (op === "update") {
    if (result.applied === false || result.skipped)
      return result.note || "未安装新版本，当前安装未更新。";
    if (result.applied || result.needRestart || result.restart_required) {
      const version =
        result.release?.version || result.localVersion || result.remoteVersion;
      const warnings = result.cleanup_warnings || [];
      const cleanup = warnings.length
        ? `清理未完成（${warnings.map((w) => `${w.stage}:${w.code}`).join("，")}），残留已保留。`
        : "";
      return `${cleanup}插件已安装${version ? "：" + version : ""}。请重启 DSH 进程；仅刷新浏览器不会加载新版后端。`;
    }
    return result.note || "更新请求已完成，请刷新状态核对安装结果。";
  }
  return result.note || "维护操作已完成";
}

export function UpdatePreferences({
  value,
  status = {},
  onSaved,
  onOpenChannel,
}) {
  const tr = useText();
  const [saving, setSaving] = useState(false),
    [error, setError] = useState("");
  const locked = useRef(false);
  if (!value) return null;
  async function save(patch) {
    if (locked.current) return;
    locked.current = true;
    setSaving(true);
    setError("");
    try {
      const result = await apiJson("/dsh-purge/community", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ op: "preferences", value: patch }),
      });
      assertMaintenanceResult(result);
      onSaved(result.update_preferences);
    } catch (e) {
      setError(e.message);
    } finally {
      locked.current = false;
      setSaving(false);
    }
  }
  return h(
    "section",
    { "aria-label": "自动更新设置", className: "dshpp-card" },
    h(
      "div",
      { className: "dshpp-row" },
      h(
        "label",
        null,
        h("input", {
          type: "checkbox",
          checked: value.autoCheck,
          disabled: saving,
          onChange: (e) => save({ autoCheck: e.target.checked }),
          "aria-label": "自动检查更新",
        }),
        "自动检查更新",
      ),
      h(HelpTip, {
        title: "自动检查更新",
        children:
          "启动 30 秒后检查，之后按间隔检查。关闭不会改变已保存的自动安装偏好，但会暂停自动安装。",
      }),
      h(
        "select",
        {
          "aria-label": "更新检查间隔",
          value: value.intervalHours,
          disabled: saving || !value.autoCheck,
          onChange: (e) => save({ intervalHours: Number(e.target.value) }),
        },
        [...new Set([1, 6, 12, 24, value.intervalHours])]
          .sort((a, b) => a - b)
          .map((v) => h("option", { key: v, value: v }, `每 ${v} 小时`)),
      ),
      // 「更新通道」与上面两个控件同行并排，尺寸与 select 一致：
      // 它配置的正是这条更新检查走的代理/密钥，不该漂到标题最右端。
      onOpenChannel
        ? h(
            Btn,
            {
              tiny: true,
              className: "dshpp-updch-open",
              disabled: saving,
              onClick: () => onOpenChannel(),
              title: tr("updch.title", "更新通道：代理与 GitHub 密钥"),
            },
            tr("updch.open", "更新通道"),
          )
        : null,
    ),
    h(
      "div",
      { className: "dshpp-row" },
      h(
        "label",
        null,
        h("input", {
          type: "checkbox",
          checked: value.autoInstall,
          disabled: saving,
          onChange: (e) => save({ autoInstall: e.target.checked }),
          "aria-label": "自动安装更新",
        }),
        "自动安装更新",
      ),
      h(HelpTip, {
        title: "自动安装更新",
        children:
          "仅在自动检查开启、发现未锁定的新正式版时安装。安装前备份、校验发行包；失败不自动切换来源。安装后等待你手动重启，不会自动重启 DSH。",
      }),
    ),
    h(
      "p",
      { className: "dshpp-hint" },
      status.reconciliationError
        ? "安装状态待核对，自动安装已暂停。"
        : status.restartRequired
          ? `磁盘版本 ${status.pendingVersion}，当前运行 ${status.runningVersion || "未知"}；等待你手动重启 DSH。`
          : !value.autoCheck
            ? "自动检查已关闭，自动安装暂停。"
            : status.checkedAt
              ? `上次检查：${new Date(status.checkedAt).toLocaleString()}${status.hasUpdate ? ` · 可用版本 ${status.availableVersion}` : ""}`
              : "启动后自动检查；安装后仅提示手动重启。",
    ),
    [
      ...new Set(
        [
          status.reconciliationError,
          status.error,
          status.installError,
          error,
        ].filter(Boolean),
      ),
    ].map((message) => h("p", { key: message, role: "alert" }, message)),
  );
}

/**
 * 更新通道：代理地址 + GitHub 密钥。
 * GET /dsh-purge/community 返回的 update_preferences 里 githubToken 恒为空串，
 * 只带 hasGithubToken 表示本机是否已配置，所以输入框永远从空白开始，不回填明文。
 * 保存语义：value.proxyUrl 总是带上（空串=继承）；只有真填了密钥才带 githubToken，
 * 留空表示保持原密钥；要清除则带 clearGithubToken:true。
 * 面板里没有可靠的 react-dom portal，这里用固定定位 + 遮罩的 div 自己实现对话框。
 */
export function UpdateChannelDialog({ value, onClose, onSaved }) {
  const tr = useText();
  const [proxy, setProxy] = useState(value?.proxyUrl || "");
  const [mirror, setMirror] = useState(value?.mirrorUrl || "");
  const [token, setToken] = useState("");
  const [clearToken, setClearToken] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const proxyRef = useRef(null);
  const hasToken = !!value?.hasGithubToken;
  useEffect(() => {
    try {
      proxyRef.current?.focus?.();
    } catch {
      /* 宿主环境可能没有真实 DOM，聚焦失败不影响保存 */
    }
  }, []);
  useEffect(() => {
    if (typeof document === "undefined" || !document.addEventListener)
      return undefined;
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      onClose();
    };
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  }, [onClose]);
  async function save() {
    if (saving) return;
    const next = {};
    if (mirror.trim() !== (value?.mirrorUrl || ""))
      next.mirrorUrl = mirror.trim();
    if (proxy.trim() !== (value?.proxyUrl || "")) next.proxyUrl = proxy.trim();
    // 勾了清除就不要再把输入框里的内容发出去，避免两个动作互相覆盖。
    if (clearToken) next.clearGithubToken = true;
    else if (token.trim()) next.githubToken = token.trim();
    setSaving(true);
    setError("");
    try {
      const result = await apiJson("/dsh-purge/community", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ op: "preferences", value: next }),
      });
      assertMaintenanceResult(result);
      onSaved(result.update_preferences);
      onClose();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }
  return h(
    "div",
    {
      className: "dshpp-updch-mask",
      role: "dialog",
      "aria-modal": "true",
      "aria-label": tr("updch.title", "更新通道：代理与 GitHub 密钥"),
      onClick: (e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      },
    },
    h(
      "div",
      { className: "dshpp-updch-card" },
      h(
        "h4",
        { className: "dshpp-updch-title" },
        tr("updch.title", "更新通道：代理与 GitHub 密钥"),
      ),
      h(
        "p",
        { className: "dshpp-hint" },
        tr(
          "updch.scope",
          "这里的代理与密钥只作用于本插件的更新检查与下载通道，不影响其它模型厂商的请求，也不写入宿主进程环境。留空继承已有更新代理环境。",
        ),
      ),
      h(
        "label",
        { className: "dshpp-updch-label" },
        h("span", null, "GitHub 镜像（可选）"),
        h("input", {
          type: "text",
          value: mirror,
          placeholder: "https://镜像主机/",
          onChange: (e) => setMirror(e.target.value),
          disabled: saving,
        }),
        h(
          "small",
          null,
          "用于查询与下载；不发送 GitHub 密钥。安装仍须从 GitHub 获取官方校验值，可使用更新代理。留空关闭镜像。",
        ),
      ),
      h(
        "label",
        { className: "dshpp-updch-label" },
        h("span", null, tr("updch.proxy", "代理地址")),
        h("input", {
          ref: proxyRef,
          type: "text",
          className: "dshpp-field dshpp-updch-field",
          "aria-label": tr("updch.proxy", "代理地址"),
          value: proxy,
          disabled: saving,
          placeholder: tr("updch.proxy.ph", "socks5://127.0.0.1:60808"),
          spellCheck: false,
          autoComplete: "off",
          onChange: (e) => setProxy(e.target.value),
        }),
      ),
      h(
        "p",
        { className: "dshpp-hint" },
        tr(
          "updch.proxy.hint",
          "支持 http:// / https:// / socks5:// 前缀，例如 http://127.0.0.1:7890。留空继承已有更新代理环境。",
        ),
      ),
      h(
        "label",
        { className: "dshpp-updch-label" },
        h("span", null, tr("updch.token", "GitHub 密钥")),
        h("input", {
          type: "password",
          className: "dshpp-field dshpp-updch-field",
          "aria-label": tr("updch.token", "GitHub 密钥"),
          value: token,
          disabled: saving || clearToken,
          placeholder: tr(
            "updch.token.ph",
            "可选：提高 GitHub API 额度，留空则不修改",
          ),
          spellCheck: false,
          autoComplete: "off",
          onChange: (e) => setToken(e.target.value),
        }),
      ),
      h(
        "p",
        { className: "dshpp-hint" },
        hasToken
          ? tr(
              "updch.token.set",
              "本机已配置密钥。输入框始终为空，留空保存表示保持不变。",
            )
          : tr("updch.token.unset", "本机尚未配置密钥。留空表示不配置。"),
      ),
      hasToken
        ? h(
            "label",
            { className: "dshpp-updch-check" },
            h("input", {
              type: "checkbox",
              checked: clearToken,
              disabled: saving,
              "aria-label": tr("updch.token.clear", "清除已保存的密钥"),
              onChange: (e) => setClearToken(!!e.target.checked),
            }),
            h("span", null, tr("updch.token.clear", "清除已保存的密钥")),
          )
        : null,
      error ? h("p", { role: "alert" }, error) : null,
      h(
        "div",
        { className: "dshpp-updch-ops" },
        h(
          Btn,
          { disabled: saving, onClick: onClose },
          tr("updch.cancel", "取消"),
        ),
        h(
          Btn,
          { kind: "primary", disabled: saving, onClick: save },
          saving ? tr("updch.saving", "保存中…") : tr("updch.save", "保存"),
        ),
      ),
    ),
  );
}

// A successful save updates any other mounted settings entry in this client.
const preferenceListeners = new Set();
function publishPreferences(next) {
  for (const receive of preferenceListeners) receive(next);
}

export function CommunityMaintenance({ localVersion = "" } = {}) {
  const [value, setValue] = useState(null),
    [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false),
    [selected, setSelected] = useState(""),
    [releases, setReleases] = useState(null),
    [release, setRelease] = useState("");
  const [listState, setListState] = useState("loading"),
    [listError, setListError] = useState("");
  const [channelOpen, setChannelOpen] = useState(false);
  const tr = useText();
  const mounted = useRef(false),
    generation = useRef(0),
    running = useRef(false);
  const latestSave = useRef(null);
  const load = useCallback(async () => {
    const previousSave = latestSave.current;
    const request = ++generation.current;
    setListState("loading");
    setListError("");
    try {
      const result = await apiJson("/dsh-purge/community");
      assertMaintenanceResult(result);
      if (!Array.isArray(result.backups)) throw new Error("备份列表响应无效");
      if (!mounted.current || request !== generation.current) return;
      setValue(
        previousSave === latestSave.current
          ? result
          : { ...result, update_preferences: latestSave.current },
      );
      setSelected((current) =>
        result.backups.some((b) => b.id === current) ? current : "",
      );
      setListState("ready");
    } catch (e) {
      if (!mounted.current || request !== generation.current) return;
      setListError(e.message);
      setListState("error");
    }
  }, []);
  useEffect(() => {
    mounted.current = true;
    const receive = (next) => {
      latestSave.current = next;
      setValue(
        (current) => current && { ...current, update_preferences: next },
      );
    };
    preferenceListeners.add(receive);
    load();
    return () => {
      preferenceListeners.delete(receive);
      mounted.current = false;
      generation.current++;
    };
  }, [load]);
  async function run(op) {
    if (running.current) return;
    if (
      op === "rollback" &&
      !window.confirm(
        "只回滚 Purge 插件及其入口，保留当前提示词和设置；完成后需重启 DSH 进程；仅刷新浏览器不会加载新版后端。继续？",
      )
    )
      return;
    if (
      op === "update" &&
      !window.confirm(
        "将先备份，再安装所选社区正式版；不会重新应用宿主补丁。安装后请重启 DSH 进程；仅刷新浏览器不会加载新版后端。继续？",
      )
    )
      return;
    running.current = true;
    setBusy(true);
    setNotice("处理中…");
    try {
      const r = await apiJson("/dsh-purge/community", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ op, id: selected, ref: release }),
      });
      assertMaintenanceResult(r);
      if (!mounted.current) return;
      if (op === "check") {
        if (!Array.isArray(r.versions)) throw new Error("发行列表响应无效");
        setReleases(r.versions.filter((v) => v.asset));
        setRelease(r.versions.find((v) => v.asset)?.ref || "");
        setNotice(
          r.degraded
            ? `${r.degraded}；${r.stale ? "当前显示缓存列表，请稍后重试" : "已显示备用列表"}`
            : r.error
              ? `检查更新失败：${r.error}`
              : r.hasUpdate
                ? `发现新版本 ${r.remoteVersion}`
                : "当前已是最新正式版",
        );
      } else {
        setNotice(maintenanceNotice(op, r));
      }
    } catch (e) {
      if (mounted.current)
        setNotice(
          e.message === "timeout"
            ? "维护请求超时，操作可能仍在执行；请先刷新状态，勿重复提交。"
            : e.message,
        );
    } finally {
      // A failed write may already have created a recovery snapshot. Read once;
      // never replay the mutation to discover whether it succeeded.
      if (op !== "check" && mounted.current) await load();
      running.current = false;
      if (mounted.current) setBusy(false);
    }
  }
  return h(
    "section",
    { className: "dshpp-panel", "aria-label": "社区版维护" },
    h(
      "div",
      { className: "dshpp-maint-head" },
      h("h3", null, "维护：更新与本机备份"),
      localVersion
        ? h(
            "span",
            { className: "dshpp-maint-ver" },
            "本机 v" + localVersion,
            h("b", null, "当前"),
          )
        : null,
    ),
    // 通道现状摘要：代理是否直连、密钥是否已配置（密钥明文永不回显）。
    // 入口按钮不在这里，它跟「自动检查更新」放在同一行。
    value
      ? h(
          "p",
          { className: "dshpp-hint" },
          (value.update_preferences?.proxyUrl
            ? tr("updch.state.proxy", "更新通道代理：") +
              value.update_preferences.proxyUrl
            : tr("updch.state.direct", "更新通道：继承环境或系统代理")) +
            " · " +
            (value.update_preferences?.hasGithubToken
              ? tr("updch.state.token.on", "GitHub 密钥已配置")
              : tr("updch.state.token.off", "未配置 GitHub 密钥")),
        )
      : null,
    h(UpdatePreferences, {
      value: value?.update_preferences,
      status: value?.update_status,
      onSaved: publishPreferences,
      onOpenChannel: () => setChannelOpen(true),
    }),
    h(
      "div",
      { className: "dshpp-row" },
      h(Btn, { disabled: busy, onClick: () => run("check") }, "检查社区版更新"),
      h(
        Btn,
        {
          disabled: busy,
          onClick: async () => {
            try {
              const r = await apiJson("/dsh-purge/audit?limit=10");
              const lines = (r.entries || []).map(
                (x) =>
                  `${new Date(x.at).toLocaleString()}  ${x.event}  ${JSON.stringify(
                    Object.fromEntries(
                      Object.entries(x).filter(
                        ([k]) => !["at", "event", "pid"].includes(k),
                      ),
                    ),
                  )}`,
              );
              setNotice(lines.length ? lines.join("\n") : "还没有动作记录");
            } catch (e) {
              setNotice(e.message);
            }
          },
        },
        "最近动作",
      ),
      h(
        "a",
        {
          href: "https://github.com/kingcharleslzy-ai/dsh-purge/releases",
          target: "_blank",
          rel: "noreferrer",
        },
        "发行记录",
      ),
    ),
    releases?.length
      ? h(
          "div",
          { className: "dshpp-row" },
          h(
            "select",
            {
              "aria-label": "选择社区发行版本",
              value: release,
              onChange: (e) => setRelease(e.target.value),
              disabled: busy,
            },
            releases.map((r) =>
              h("option", { key: r.ref, value: r.ref }, r.label),
            ),
          ),
          h(
            Btn,
            { disabled: busy || !release, onClick: () => run("update") },
            "安装所选版本",
          ),
        )
      : null,
    h("h3", { style: { marginTop: 20 } }, "本机备份"),
    h(
      Btn,
      { disabled: busy || listState === "loading", onClick: load },
      "刷新备份列表",
    ),
    listState === "loading"
      ? h("p", { role: "status" }, "正在读取备份…")
      : null,
    listState === "error"
      ? h("p", { role: "alert" }, `读取备份失败：${listError}`)
      : null,
    listState === "ready" && !value.backups.length
      ? h("p", { role: "status" }, "暂无备份")
      : null,
    h(
      "div",
      { className: "dshpp-row" },
      h(Btn, { disabled: busy, onClick: () => run("backup") }, "立即备份"),
      h(
        "select",
        {
          "aria-label": "选择回滚备份",
          value: selected,
          onChange: (e) => setSelected(e.target.value),
          disabled: busy || listState !== "ready",
        },
        h("option", { value: "" }, "选择备份"),
        ...(value?.backups || []).map((b) =>
          h(
            "option",
            { key: b.id, value: b.id },
            `${new Date(b.created_at).toLocaleString()} · ${b.plugins.map((p) => p.version).join(" / ")}`,
          ),
        ),
      ),
      h(
        Btn,
        {
          disabled: busy || !selected || listState !== "ready",
          onClick: () => run("rollback"),
        },
        "回滚插件",
      ),
    ),
    h(
      "p",
      { className: "dshpp-hint" },
      "备份只保存在本机。回滚保留当前提示词、规则和其他插件设置；安装或回滚后需要重启 DSH 进程；仅刷新浏览器不会加载新版后端。",
    ),
    notice ? h("p", { role: "status" }, notice) : null,
    // 对话框挂在面板内部，靠固定定位脱离容器，不依赖 portal。
    channelOpen && value
      ? h(UpdateChannelDialog, {
          value: value.update_preferences,
          onClose: () => setChannelOpen(false),
          onSaved: (next) => {
            publishPreferences(next);
            setNotice(
              tr("updch.saved", "更新通道已保存，下一次检查更新即生效。"),
            );
          },
        })
      : null,
  );
}
