import {
  h,
  useState,
  useEffect,
  useCallback,
  useRef,
} from "../shared/react.js";
import { apiJson, hostText } from "../api/client.js";
import { diagnosticText, useT, translate as t } from "../shared/locale.js";
import { Btn, HelpTip } from "./primitives.js";
import { publishSwitch } from "./patch-status.js";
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
  const checkRequest = useRef(0);
  const readCheck = async () => {
    const id = ++checkRequest.current;
    try {
      const result = await apiJson("/dsh-purge/selfcheck");
      // selfCheck.ok is the aggregate verdict. A complete pending, broken or
      // uncertain report legitimately returns false on an HTTP 200 response.
      if (
        !Array.isArray(result?.layers) ||
        !result.layers.length ||
        result.layers.some(
          (layer) =>
            typeof layer?.title !== "string" ||
            typeof layer.ok !== "boolean" ||
            (layer.pending != null && !Array.isArray(layer.pending)),
        )
      )
        throw Error(result?.error || t("overview.checkFailed"));
      if (id === checkRequest.current) setCheck(result);
    } catch (error) {
      if (id === checkRequest.current) setCheck({ readError: error.message });
    }
  };
  const [boost, setBoost] = useState(null);
  const [rescue, setRescue] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const patchStates = JSON.stringify(status?.patch_status);
  useEffect(() => {
    readCheck();
    return () => {
      checkRequest.current++;
    };
  }, [patchStates]);
  useEffect(() => {
    apiJson("/dsh-purge/boost")
      .then((r) => {
        setBoost(!!r.enabled);
        setRescue(r.refusalRetryEffort === "off");
      })
      .catch((e) => {
        setBoost(null);
        setNotice(e.message);
      });
  }, []);
  async function toggle() {
    try {
      const r = await apiJson("/dsh-purge/boost", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ enabled: !boost }),
      });
      setBoost(!!r.enabled);
      setNotice(
        r.enabled ? t("maint.enabledRestart") : t("maint.disabledRestart"),
      );
    } catch (e) {
      setNotice(e.message);
    }
  }
  async function rerun() {
    setBusy(true);
    try {
      await readCheck();
      onStatus();
    } catch (e) {
      setNotice(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function switchRescue() {
    try {
      const r = await apiJson("/dsh-purge/boost", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          ...(status?.draft_namespace && {
            "x-purge-instance": status.draft_namespace,
          }),
        },
        body: JSON.stringify({ rescue: !rescue }),
      });
      setRescue(r.refusalRetryEffort === "off");
      if (typeof r.refusalRetry === "boolean")
        publishSwitch(status?.draft_namespace, {
          refusalRetry: r.refusalRetry,
        });
      setNotice(
        r.refusalRetryEffort === "off"
          ? t("maint.rescueOn")
          : t("maint.rescueOff"),
      );
    } catch (e) {
      setNotice(e.message);
    }
  }
  const layers = check && Array.isArray(check.layers) ? check.layers : [];
  // A user-selected permission policy is a configuration difference. It
  // cannot be repaired by applying host patches. Keep its raw note visible.
  const permissionDiff = (layer) =>
    layer.kind === "config" &&
    layer.state === "broken" &&
    layer.detail?.scope === "profile-default" &&
    !layer.detail.error;
  const permission = layers.find(permissionDiff);
  const failed = layers.filter(
    (l) => !permissionDiff(l) && (l.state === "broken" || (!l.state && !l.ok)),
  );
  const warning = (layer) =>
    permissionDiff(layer) ||
    ["pending", "inferred", "unknown"].includes(layer.state);
  const pendingLayers = layers.filter((l) => l.state === "pending");
  const uncertain = layers.filter((l) =>
    ["inferred", "unknown"].includes(l.state),
  );
  const pendingPatches = pendingLayers.reduce(
    (n, l) => n + (l.pending?.length || 0),
    0,
  );
  const total = layers.filter((layer) => layer.applicable !== false).length;
  const unconfirmed =
    check &&
    (check.ok === false || !total || (check.state && check.state !== "ok"));
  function verdict() {
    if (!check) return t("maint.checking");
    if (check.readError) return t("overview.checkFailed");
    if (failed.length) return t("maint.failedLayers", { n: failed.length });
    if (permission) return t("maint.permissionDifference");
    if (pendingPatches) return t("maint.pendingCount", { n: pendingPatches });
    if (pendingLayers.length)
      return t("maint.pendingLayers", { n: pendingLayers.length });
    if (uncertain.length) return t("maint.uncertain", { n: uncertain.length });
    if (unconfirmed) return t("maint.unverified");
    return t("maint.all", { n: total });
  }
  const checkSummary = verdict();
  const evidence = status?.runtime_evidence;
  const evidenceRows = evidence
    ? [
        [
          t("maint.loaded"),
          `${evidence.loaded?.version || t("maint.unknown")} · PID ${evidence.loaded?.pid || "?"}`,
        ],
        [
          t("maint.record"),
          evidence.applied
            ? `${evidence.applied.version || t("maint.unknown")} · ${evidence.applied.phase === "boot-verified" ? t("maint.verified") : evidence.applied.phase === "pending-reload" ? t("maint.awaitRestart") : evidence.applied.phase === "stamp-renewed" ? t("maint.stampRenewed") : t("maint.legacy")}`
            : t("maint.none"),
        ],
        [
          t("maint.evidence"),
          evidence.host_patches?.state === "loaded_observed"
            ? t("maint.checked")
            : evidence.host_patches?.state === "pending_reload"
              ? t("maint.written")
              : evidence.host_patches?.state === "stale_record"
                ? t("maint.previous")
                : evidence.host_patches?.state === "version_mismatch"
                  ? t("maint.different")
                  : evidence.host_patches?.state === "stamp_renewed"
                    ? t("maint.stampRenewedNote")
                    : evidence.host_patches?.state ===
                        "unconfirmed_after_reload"
                      ? t("maint.pending")
                      : evidence.host_patches?.state === "legacy_unverified"
                        ? t("maint.previousWrite")
                        : t("maint.notApplied"),
        ],
        [
          t("maint.probeResult"),
          evidence.probe?.state === "echoed"
            ? t("maint.echoed", { time: evidence.probe.echoed_at })
            : evidence.probe?.state === "waiting"
              ? t("maint.pendingProbe")
              : t("maint.noProbe"),
        ],
      ]
    : [];
  return h(
    "details",
    {
      className: "dshpp-fold dshpp-tools",
      open: !!(check?.readError || failed.length),
      "aria-label": t("maint.layerStatus"),
    },
    h(
      "summary",
      null,
      t("overview.diagnostics"),
      h("b", null, t("maint.checkTitle"), " · ", checkSummary),
    ),
    check?.readError &&
      h("p", { role: "alert" }, diagnosticText(check.readError)),
    permission &&
      h("p", { className: "dshpp-hint" }, t("maint.permissionHint")),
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
              ? check.readError || failed.length
                ? "is-bad"
                : pendingLayers.length ||
                    uncertain.length ||
                    permission ||
                    unconfirmed
                  ? "is-warn"
                  : "is-ok"
              : ""),
        }),
        t("maint.checkTitle"),
        h("b", null, checkSummary),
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
                      (warning(layer) ? " is-warn" : layer.ok ? "" : " is-bad"),
                  },
                  h("i", {
                    className:
                      "dshpp-dot " +
                      (warning(layer)
                        ? "is-warn"
                        : layer.ok
                          ? "is-ok"
                          : "is-bad"),
                  }),
                  h(
                    "span",
                    { className: "dshpp-check-name" },
                    diagnosticText(layer.title),
                  ),
                  h(
                    "span",
                    { className: "dshpp-check-val" },
                    layer.applicable === false
                      ? t("maint.na")
                      : permissionDiff(layer)
                        ? t("maint.permissionDifference")
                        : layer.state === "pending"
                          ? layer.pending?.length
                            ? t("maint.pendingIds", {
                                ids: layer.pending.join("/#"),
                              })
                            : t("health.pending")
                          : layer.state === "inferred"
                            ? t("maint.inferred")
                            : layer.state === "unknown"
                              ? t("maint.unverified")
                              : `${layer.applied}/${layer.required ?? layer.total}`,
                  ),
                  layer.note
                    ? h(
                        HelpTip,
                        { title: diagnosticText(layer.title) },
                        diagnosticText(layer.note),
                      )
                    : null,
                ),
              )
            : h(
                "div",
                { className: "dshpp-muted" },
                t(check?.readError ? "overview.checkFailed" : "maint.checking"),
              ),
        ),
      ),
      h(
        Btn,
        { tiny: true, disabled: busy, onClick: rerun },
        busy ? "…" : t("maint.recheck"),
      ),
      h(
        Btn,
        {
          tiny: true,
          title: t("maint.probeHelp"),
          onClick: async () => {
            if (busy) return;
            setBusy(true);
            try {
              const r = await apiJson("/dsh-purge/probe", {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: "{}",
              });
              setNotice(diagnosticText(r.message) || "");
              onStatus();
            } catch (e) {
              setNotice(diagnosticText(e.message));
            } finally {
              setBusy(false);
            }
          },
        },
        t("maint.probe"),
      ),
    ),
    h(
      "div",
      { className: "dshpp-line" },
      h(
        "span",
        { className: "dshpp-line-main" },
        t("maint.reinforce"),
        h(HelpTip, { title: t("maint.reinforce") }, t("maint.reinforceHint")),
        h(
          "b",
          null,
          boost === null
            ? "…"
            : boost
              ? t("maint.enabled")
              : t("maint.disabled"),
        ),
      ),
      h(
        Btn,
        { tiny: true, disabled: boost === null, onClick: toggle },
        boost ? t("maint.off") : t("maint.on"),
      ),
      notice ? h("span", { className: "dshpp-muted" }, notice) : null,
    ),
    h(
      "div",
      { className: "dshpp-line" },
      h(
        "span",
        { className: "dshpp-line-main" },
        t("maint.plainLegacy"),
        h(HelpTip, { title: t("maint.plainLegacy") }, t("maint.plainHint")),
        h(
          "b",
          null,
          rescue === null
            ? "…"
            : rescue
              ? t("maint.enabled")
              : t("maint.disabled"),
        ),
      ),
      h(
        Btn,
        {
          tiny: true,
          disabled: rescue === null,
          onClick: () => switchRescue(),
        },
        rescue ? t("maint.off") : t("maint.on"),
      ),
    ),
    evidence
      ? h(
          "div",
          { className: "dshpp-checks", "aria-label": t("maint.runtime") },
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
            diagnosticText(evidence.host_patches?.note) || "",
            " ",
            diagnosticText(evidence.probe?.note) || "",
          ),
        )
      : null,
  );
}

export function assertMaintenanceResult(result) {
  if (!result || typeof result !== "object")
    throw new Error(t("maint.invalid"));
  if (result.ok === false) {
    const errors = Array.isArray(result.errors)
      ? result.errors.filter(Boolean).join(t("maint.partialList"))
      : "";
    const partial = result.applied ? t("maint.partial") : "";
    throw new Error((result.error || errors || t("maint.error")) + partial);
  }
}
export function maintenanceNotice(op, result) {
  if (op === "backup") {
    if (!result.id) throw new Error(t("maint.missingId"));
    return t("maint.created", { id: result.id });
  }
  if (op === "rollback")
    return (
      (diagnosticText(result.note) || t("maint.rolledBack")) +
      t("maint.mustRestart")
    );
  if (op === "update") {
    if (result.applied === false || result.skipped)
      return diagnosticText(result.note) || t("maint.noUpdate");
    if (result.applied || result.needRestart || result.restart_required) {
      const version =
        result.release?.version || result.localVersion || result.remoteVersion;
      const warnings = result.cleanup_warnings || [];
      const cleanup = warnings.length
        ? t("maint.cleanup", {
            details: warnings
              .map((w) => `${w.stage}:${w.code}`)
              .join(t("maint.cleanupSeparator")),
          })
        : "";
      return (
        cleanup +
        (version
          ? t("maint.installedVersion", { version })
          : t("maint.installed")) +
        t("maint.mustRestart")
      );
    }
    return diagnosticText(result.note) || t("maint.checkStatus");
  }
  return diagnosticText(result.note) || t("maint.done");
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
    { "aria-label": t("maint.preferences"), className: "dshpp-card" },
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
          "aria-label": t("maint.auto"),
        }),
        t("maint.auto"),
      ),
      h(HelpTip, {
        title: t("maint.auto"),
        children: t("maint.autoHint"),
      }),
      h(
        "select",
        {
          "aria-label": t("maint.interval"),
          value: value.intervalHours,
          disabled: saving || !value.autoCheck,
          onChange: (e) => save({ intervalHours: Number(e.target.value) }),
        },
        [...new Set([1, 6, 12, 24, value.intervalHours])]
          .sort((a, b) => a - b)
          .map((v) =>
            h("option", { key: v, value: v }, t("maint.every", { n: v })),
          ),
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
          "aria-label": t("maint.install"),
        }),
        t("maint.install"),
      ),
      h(HelpTip, {
        title: t("maint.install"),
        children: t("maint.installHint"),
      }),
    ),
    h(
      "p",
      { className: "dshpp-hint" },
      status.reconciliationError
        ? t("maint.paused")
        : status.restartRequired
          ? t("maint.pendingVersion", {
              disk: status.pendingVersion,
              running: status.runningVersion || t("maint.unknown"),
            })
          : !value.autoCheck
            ? t("maint.pausedCheck")
            : status.checkedAt
              ? t("maint.lastCheck", {
                  time: new Date(status.checkedAt).toLocaleString(),
                }) +
                (status.hasUpdate
                  ? t("maint.available", { version: status.availableVersion })
                  : "")
              : t("maint.start"),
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
    ].map((message) =>
      h("p", { key: message, role: "alert" }, diagnosticText(message)),
    ),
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
        h("span", null, t("maint.mirror")),
        h("input", {
          type: "text",
          value: mirror,
          placeholder: t("maint.mirrorPlaceholder"),
          onChange: (e) => setMirror(e.target.value),
          disabled: saving,
        }),
        h("small", null, t("maint.mirrorHelp")),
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
export function CommunityMaintenance({
  namespace,
  surface,
  onRefresh,
  onCheck,
} = {}) {
  const publishPreferences = (next) => {
    for (const receive of preferenceListeners) receive(next, namespace);
  };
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
      if (!Array.isArray(result.backups)) throw new Error(t("maint.badList"));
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
    const receive = (next, owner) => {
      if (owner !== namespace) return;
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
  }, [load, namespace]);
  async function run(op) {
    if (running.current) return;
    if (op === "rollback" || op === "update") {
      const key =
        op === "rollback" ? "maint.confirmRollback" : "maint.confirmInstall";
      // On a Web host the panel can disappear while its files are replaced.
      // Explain recovery before the write, while the user can still see it.
      const message = hostText(t, key, surface);
      const recovery = surface === "web" ? "\n\n" + t("maint.webRestart") : "";
      if (!window.confirm(message + recovery)) return;
    }
    running.current = true;
    setBusy(true);
    setNotice(t("maint.busy"));
    try {
      const r = await apiJson("/dsh-purge/community", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ op, id: selected, ref: release }),
      });
      assertMaintenanceResult(r);
      if (!mounted.current) return;
      if (op === "check" || op === "versions") {
        if (!Array.isArray(r.versions)) throw new Error(t("maint.badRelease"));
        const choices = r.versions.filter((v) => v.asset);
        setReleases(choices);
        setRelease(choices[0]?.ref || "");
        if (op === "versions") {
          setNotice(
            r.degraded || (choices.length ? "" : t("maint.badRelease")),
          );
          return;
        }
        onCheck?.(
          r.error || r.degraded || r.stale || typeof r.hasUpdate !== "boolean"
            ? null
            : r,
        );
        setNotice(
          r.degraded
            ? `${r.degraded}${t("maint.partialList")}${r.stale ? t("maint.stale") : t("maint.fallback")}`
            : r.error
              ? t("maint.checkFailed", { error: r.error })
              : r.hasUpdate
                ? t("maint.found", { version: r.remoteVersion })
                : t("maint.latest"),
        );
      } else {
        setNotice(maintenanceNotice(op, r));
      }
    } catch (e) {
      if (mounted.current) {
        if (op === "check" || op === "versions") {
          setReleases(null);
          setRelease("");
          if (op === "check") onCheck?.(null);
        }
        setNotice(e.message === "timeout" ? t("maint.timeout") : e.message);
      }
    } finally {
      // A failed write may already have created a recovery snapshot. Read once;
      // never replay the mutation to discover whether it succeeded.
      if (op !== "check" && op !== "versions" && mounted.current) await load();
      if (mounted.current && ["update", "rollback"].includes(op)) onRefresh?.();
      running.current = false;
      if (mounted.current) setBusy(false);
    }
  }
  return h(
    "details",
    {
      className: "dshpp-fold dshpp-tools",
      "aria-label": t("maint.title"),
      open: !!(
        listState === "error" ||
        value?.update_status?.installError ||
        value?.update_status?.error ||
        value?.update_status?.reconciliationError
      ),
    },
    h(
      "summary",
      null,
      t("overview.maintenance"),
      listState === "ready" &&
        h("b", null, t("overview.backupCount", { n: value.backups.length })),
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
      h(Btn, { disabled: busy, onClick: () => run("check") }, t("maint.check")),
      h(
        Btn,
        { disabled: busy, onClick: () => run("versions") },
        t("maint.versions"),
      ),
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
              setNotice(lines.length ? lines.join("\n") : t("maint.noHistory"));
            } catch (e) {
              setNotice(e.message);
            }
          },
        },
        t("maint.history"),
      ),
      h(
        "a",
        {
          href: "https://github.com/kingcharleslzy-ai/dsh-purge/releases",
          target: "_blank",
          rel: "noreferrer",
        },
        t("maint.releases"),
      ),
    ),
    releases?.length
      ? h(
          "div",
          { className: "dshpp-row" },
          h(
            "select",
            {
              "aria-label": t("maint.chooseRelease"),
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
            t("maint.installSelected"),
          ),
        )
      : null,
    h("h3", { style: { marginTop: 20 } }, t("maint.backups")),
    h(
      Btn,
      { disabled: busy || listState === "loading", onClick: load },
      t("maint.refresh"),
    ),
    listState === "loading"
      ? h("p", { role: "status" }, t("maint.loading"))
      : null,
    listState === "error"
      ? h("p", { role: "alert" }, t("maint.listFailed", { error: listError }))
      : null,
    listState === "ready" && !value.backups.length
      ? h("p", { role: "status" }, t("maint.empty"))
      : null,
    h(
      "div",
      { className: "dshpp-row" },
      h(
        Btn,
        { disabled: busy, onClick: () => run("backup") },
        t("maint.backup"),
      ),
      h(
        "select",
        {
          "aria-label": t("maint.choose"),
          value: selected,
          onChange: (e) => setSelected(e.target.value),
          disabled: busy || listState !== "ready",
        },
        h("option", { value: "" }, t("maint.select")),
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
        t("maint.rollback"),
      ),
    ),
    h("p", { className: "dshpp-hint" }, t("maint.backupHelp")),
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
