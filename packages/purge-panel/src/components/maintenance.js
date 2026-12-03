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
  const t = useT();
    const hit = t(key);
    return hit && hit !== key ? hit : fallback;
  };
}
/**
 * 状态页顶部的两块紧凑信息：破甲自检（默认收起）+ 破甲强化段开关。
 * 单独拆出来，是为了让「应用」按钮留在页面最上面，而自检不占一屏。
 */
export function StatusExtras() {
  const t = useT();
  const [check, setCheck] = useState(null);
  const [boost, setBoost] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const load = () =>
    Promise.all([
      apiJson("/dsh-purge/selfcheck")
        .then(setCheck)
        .catch(() => setCheck(null)),
      apiJson("/dsh-purge/boost")
        .then((r) => setBoost(!!r.enabled))
        .catch(() => setBoost(null)),
    ]);
  useEffect(() => {
    load();
  }, []);
  async function toggle() {
  const t = useT();
    try {
      const r = await apiJson("/dsh-purge/boost", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ enabled: !boost }),
      });
      setBoost(!!r.enabled);
      setNotice(r.enabled ? t("panel.s-gv6fmy") : t("panel.s-lr639x"));
    } catch (e) {
      setNotice(e.message);
    }
  }
  async function rerun() {
    setBusy(true);
    try {
      setCheck(await apiJson("/dsh-purge/selfcheck"));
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
    { className: "dshpp-card", "aria-label": t("panel.s-fnioll") },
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
        t("panel.s-fnlbf8"),
        h(
          "b",
          null,
          check
            ? failed.length
              ? `${failed.length}${t("panel.s-ck6jpt")}`
              : pendingLayers.length
                ? `${pendingPatches}${t("panel.s-dxgdbs")}`
                : uncertain.length
                  ? `${uncertain.length}${t("panel.s-cr7k44")}`
                  : `${total}${t("panel.s-vlanyf")}`
            : t("btn.checkUpdate.busy"),
        ),
      ),
      h(
        "details",
        { className: "dshpp-fold-inline" },
        h("summary", null, t("panel.s-dlvk3c")),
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
                      ? t("panel.s-c4p4j")
                      : layer.state === "pending"
                        ? `${t("panel.s-uqaiak")}${(layer.pending || []).join("/#")}`
                        : layer.state === "inferred"
                          ? t("panel.s-bwizlc")
                          : layer.state === "unknown"
                            ? t("panel.s-fp8dc")
                            : `${layer.applied}/${layer.required ?? layer.total}`,
                  ),
                  layer.note
                    ? h(HelpTip, { title: layer.title }, layer.note)
                    : null,
                ),
              )
            : h("div", { className: "dshpp-muted" }, t("btn.checkUpdate.busy")),
        ),
      ),
      h(
        Btn,
        { tiny: true, disabled: busy, onClick: rerun },
        busy ? "…" : t("panel.s-pee6"),
      ),
      h(
        Btn,
        {
          tiny: true,
          title: t("panel.s-19rfnv"),
          onClick: async () => {
            try {
              const r = await apiJson("/dsh-purge/probe", {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: "{}",
              });
              setNotice(r.message || "");
            } catch (e) {
              setNotice(e.message);
            }
          },
        },
        t("panel.s-hrfq"),
      ),
    ),
    h(
      "div",
      { className: "dshpp-line" },
      h(
        "span",
        { className: "dshpp-line-main" },
        t("panel.s-1mzii8"),
        h(
          HelpTip,
          { title: t("panel.s-1mzii8") },
          t("panel.s-3f6smm"),
        ),
        h("b", null, boost === null ? "…" : boost ? t("panel.s-e7zq9") : t("status.off")),
      ),
      h(
        Btn,
        { tiny: true, disabled: boost === null, onClick: toggle },
        boost ? t("panel.s-eod6") : t("panel.s-gmcv"),
      ),
      notice ? h("span", { className: "dshpp-muted" }, notice) : null,
    ),
  );
}

export function assertMaintenanceResult(result) {
  const t = useT();
  if (!result || typeof result !== "object")
    throw new Error(t("panel.s-rk0ikf"));
  if (result.ok === false) {
    const errors = Array.isArray(result.errors)
      ? result.errors.filter(Boolean).join("；")
      : "";
    const partial = result.applied
      ? t("panel.dsh-1m08bs")
      : "";
    throw new Error((result.error || errors || t("panel.s-hrp2nn")) + partial);
  }
}
export function maintenanceNotice(op, result) {
  const t = useT();
  if (op === "backup") {
    if (!result.id)
      throw new Error(t("panel.s-1ssmle"));
    return `${t("panel.s-v5qmvz")}${result.id}`;
  }
  if (op === "rollback")
    return (
      (result.note || t("panel.s-ayfwpi")) +
      t("panel.dsh-k5vq2b")
    );
  if (op === "update") {
    if (result.applied === false || result.skipped)
      return result.note || t("panel.s-vnb9qo");
    if (result.applied || result.needRestart || result.restart_required) {
      const version =
        result.release?.version || result.localVersion || result.remoteVersion;
      const warnings = result.cleanup_warnings || [];
      const cleanup = warnings.length
        ? `${t("panel.s-mfw4l7")}${warnings.map((w) => `${w.stage}:${w.code}`).join("，")}${t("panel.s-1saqhq")}`
        : "";
      return `${cleanup}${t("panel.s-19ht2p")}${version ? "：" + version : ""}${t("panel.dsh-k5vq2b")}`;
    }
    return result.note || t("panel.s-rhp0vy");
  }
  return result.note || t("panel.s-1hna2l");
}

export function UpdatePreferences({
  value,
  status = {},
  onSaved,
  onOpenChannel,
}) {
  const t = useT();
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
    { "aria-label": t("panel.s-ueqcoa"), className: "dshpp-card" },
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
          "aria-label": t("panel.s-un1b8f"),
        }),
        t("panel.s-un1b8f"),
      ),
      h(HelpTip, {
        title: t("panel.s-un1b8f"),
        children:
          t("panel.30-1p3g5k"),
      }),
      h(
        "select",
        {
          "aria-label": t("panel.s-xj6729"),
          value: value.intervalHours,
          disabled: saving || !value.autoCheck,
          onChange: (e) => save({ intervalHours: Number(e.target.value) }),
        },
        [...new Set([1, 6, 12, 24, value.intervalHours])]
          .sort((a, b) => a - b)
          .map((v) => h("option", { key: v, value: v }, `${t("panel.s-ic6p")}${v}${t("panel.s-gvl3")}`)),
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
              title: tr("updch.title", t("updch.title")),
            },
            tr("updch.open", t("updch.open")),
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
          "aria-label": t("panel.s-t3uj6e"),
        }),
        t("panel.s-t3uj6e"),
      ),
      h(HelpTip, {
        title: t("panel.s-t3uj6e"),
        children:
          t("panel.dsh-gxw2bo"),
      }),
    ),
    h(
      "p",
      { className: "dshpp-hint" },
      status.reconciliationError
        ? t("panel.s-1dgau7")
        : status.restartRequired
          ? `${t("panel.s-1pfe97")}${status.pendingVersion}${t("panel.s-185hji")}${status.runningVersion || t("compat.level.unknown")}${t("panel.dsh-4xpvdt")}`
          : !value.autoCheck
            ? t("panel.s-emcymj")
            : status.checkedAt
              ? `${t("panel.s-yykgke")}${new Date(status.checkedAt).toLocaleString()}${status.hasUpdate ? `${t("panel.s-1o8g2e")}${status.availableVersion}` : ""}`
              : t("panel.s-p17zlv"),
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
  const t = useT();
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
      "aria-label": tr("updch.title", t("updch.title")),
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
        tr("updch.title", t("updch.title")),
      ),
      h(
        "p",
        { className: "dshpp-hint" },
        tr(
          "updch.scope",
          t("updch.scope"),
        ),
      ),
      h(
        "label",
        { className: "dshpp-updch-label" },
        h("span", null, t("panel.github-s8pok7")),
        h("input", {
          type: "text",
          value: mirror,
          placeholder: t("panel.https-if4l0u"),
          onChange: (e) => setMirror(e.target.value),
          disabled: saving,
        }),
        h(
          "small",
          null,
          t("panel.github-github-1v7wlr"),
        ),
      ),
      h(
        "label",
        { className: "dshpp-updch-label" },
        h("span", null, tr("updch.proxy", t("updch.proxy"))),
        h("input", {
          ref: proxyRef,
          type: "text",
          className: "dshpp-field dshpp-updch-field",
          "aria-label": tr("updch.proxy", t("updch.proxy")),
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
          t("updch.proxy.hint"),
        ),
      ),
      h(
        "label",
        { className: "dshpp-updch-label" },
        h("span", null, tr("updch.token", t("updch.token"))),
        h("input", {
          type: "password",
          className: "dshpp-field dshpp-updch-field",
          "aria-label": tr("updch.token", t("updch.token")),
          value: token,
          disabled: saving || clearToken,
          placeholder: tr(
            "updch.token.ph",
            t("updch.token.ph"),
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
              t("updch.token.set"),
            )
          : tr("updch.token.unset", t("updch.token.unset")),
      ),
      hasToken
        ? h(
            "label",
            { className: "dshpp-updch-check" },
            h("input", {
              type: "checkbox",
              checked: clearToken,
              disabled: saving,
              "aria-label": tr("updch.token.clear", t("updch.token.clear")),
              onChange: (e) => setClearToken(!!e.target.checked),
            }),
            h("span", null, tr("updch.token.clear", t("updch.token.clear"))),
          )
        : null,
      error ? h("p", { role: "alert" }, error) : null,
      h(
        "div",
        { className: "dshpp-updch-ops" },
        h(
          Btn,
          { disabled: saving, onClick: onClose },
          tr("updch.cancel", t("updch.cancel")),
        ),
        h(
          Btn,
          { kind: "primary", disabled: saving, onClick: save },
          saving ? tr("updch.saving", t("updch.saving")) : tr("updch.save", t("updch.save")),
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
  const t = useT();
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
  const t = useT();
    const previousSave = latestSave.current;
    const request = ++generation.current;
    setListState("loading");
    setListError("");
    try {
      const result = await apiJson("/dsh-purge/community");
      assertMaintenanceResult(result);
      if (!Array.isArray(result.backups)) throw new Error(t("panel.s-l4vyfq"));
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
  const t = useT();
    if (running.current) return;
    if (
      op === "rollback" &&
      !window.confirm(
        t("panel.purge-dsh-jui2is"),
      )
    )
      return;
    if (
      op === "update" &&
      !window.confirm(
        t("panel.dsh-uzkbc3"),
      )
    )
      return;
    running.current = true;
    setBusy(true);
    setNotice(t("btn.apply.busy"));
    try {
      const r = await apiJson("/dsh-purge/community", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ op, id: selected, ref: release }),
      });
      assertMaintenanceResult(r);
      if (!mounted.current) return;
      if (op === "check") {
        if (!Array.isArray(r.versions)) throw new Error(t("panel.s-14sra5"));
        setReleases(r.versions.filter((v) => v.asset));
        setRelease(r.versions.find((v) => v.asset)?.ref || "");
        setNotice(
          r.degraded
            ? `${r.degraded}；${r.stale ? t("panel.s-1xn5st") : t("panel.s-1vnazv")}`
            : r.error
              ? `${t("panel.s-opq8xx")}${r.error}`
              : r.hasUpdate
                ? `${t("panel.s-15d1h1")}${r.remoteVersion}`
                : t("panel.s-1eckyl"),
        );
      } else {
        setNotice(maintenanceNotice(op, r));
      }
    } catch (e) {
      if (mounted.current)
        setNotice(
          e.message === "timeout"
            ? t("panel.s-e86tmw")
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
    { className: "dshpp-panel", "aria-label": t("panel.s-1muj22") },
    h(
      "div",
      { className: "dshpp-maint-head" },
      h("h3", null, t("panel.s-c5kvm4")),
      localVersion
        ? h(
            "span",
            { className: "dshpp-maint-ver" },
            t("panel.v-dfl1lw") + localVersion,
            h("b", null, t("btn.inUse")),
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
            ? tr("updch.state.proxy", t("updch.state.proxy")) +
              value.update_preferences.proxyUrl
            : tr("updch.state.direct", t("updch.state.direct"))) +
            " · " +
            (value.update_preferences?.hasGithubToken
              ? tr("updch.state.token.on", t("updch.state.token.on"))
              : tr("updch.state.token.off", t("updch.state.token.off"))),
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
      h(Btn, { disabled: busy, onClick: () => run("check") }, t("panel.s-mym7nn")),
      h(
        Btn,
        {
          disabled: busy,
          onClick: async () => {
  const t = useT();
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
              setNotice(lines.length ? lines.join("\n") : t("panel.s-ul43ax"));
            } catch (e) {
              setNotice(e.message);
            }
          },
        },
        t("panel.s-dl5g79"),
      ),
      h(
        "a",
        {
          href: "https://github.com/kingcharleslzy-ai/dsh-purge/releases",
          target: "_blank",
          rel: "noreferrer",
        },
        t("panel.s-b57slc"),
      ),
    ),
    releases?.length
      ? h(
          "div",
          { className: "dshpp-row" },
          h(
            "select",
            {
              "aria-label": t("panel.s-fyr3p7"),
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
            t("panel.s-1smsyx"),
          ),
        )
      : null,
    h("h3", { style: { marginTop: 20 } }, t("panel.s-dg0lic")),
    h(
      Btn,
      { disabled: busy || listState === "loading", onClick: load },
      t("panel.s-3ujkgw"),
    ),
    listState === "loading"
      ? h("p", { role: "status" }, t("panel.s-jca9dc"))
      : null,
    listState === "error"
      ? h("p", { role: "alert" }, `${t("panel.s-1xoqsg")}${listError}`)
      : null,
    listState === "ready" && !value.backups.length
      ? h("p", { role: "status" }, t("panel.s-dcsx6c"))
      : null,
    h(
      "div",
      { className: "dshpp-row" },
      h(Btn, { disabled: busy, onClick: () => run("backup") }, t("panel.s-fu7mce")),
      h(
        "select",
        {
          "aria-label": t("panel.s-rsqn4i"),
          value: selected,
          onChange: (e) => setSelected(e.target.value),
          disabled: busy || listState !== "ready",
        },
        h("option", { value: "" }, t("panel.s-ikxfx2")),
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
        t("panel.s-bf5fs0"),
      ),
    ),
    h(
      "p",
      { className: "dshpp-hint" },
      t("panel.dsh-1rx947"),
    ),
    notice ? h("p", { role: "status" }, notice) : null,
    // 对话框挂在面板内部，靠固定定位脱离容器，不依赖 portal。
    channelOpen && value
      ? h(UpdateChannelDialog, {
          value: value.update_preferences,
          onClose: () => setChannelOpen(false),
          onSaved: (next) => {
  const t = useT();
            publishPreferences(next);
            setNotice(
              tr("updch.saved", t("updch.saved")),
            );
          },
        })
      : null,
  );
}
