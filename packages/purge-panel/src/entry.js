import { apiJson } from "./api/client.js";
// UI derived from YuJunZhiXue/dsh-purge 1.1.71 (MIT). See LICENSE.
import { h, react } from "./shared/react.js";
import { PURGE_CSS } from "./styles/index.js";
import { useDock, startGrantSync } from "./state/dock.js";
import { AuthGate } from "./components/auth.js";
import { NS, setTranslate, zh, en } from "./shared/locale.js";
import { PurgePage } from "./components/page.js";
// Sidebar rows are single-colour icons that follow the label colour, so the row
// gets the package artwork's outline as a mask over currentColor: same shield and
// bolt, no colour of its own, nothing redrawn. esbuild inlines the 64x64 alpha
// because the client bundle has no file server to point at.
import sidebarGlyph from "./assets/sidebar-glyph.png";
import { bindSessionContext } from "./state/session-context.js";
import { bindPresetMenu } from "./state/preset-menu.js";
import { installLegacyVisibility } from "./state/legacy-visibility.js";
import { createRuntime } from "./state/runtime-lifecycle.js";
import { installRewindDraftSync } from "./components/rewind.js";
import { WelcomeNotice } from "./components/welcome.js";
import { EnvAdaptSendGate } from "./components/env-gate.js";
import { CompactionGuardNotice } from "./components/compaction-guard.js";

export const name = __COMMUNITY__ ? "dsh-purge-community" : "dsh-purge-panel";

export const inject = ["slots", "locale"];

export function PurgeIcon({ size = 20 } = {}) {
  return h(
    "svg",
    {
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: 1.6,
      "aria-hidden": true,
    },
    h("path", { d: "M4 7h16M4 17h16" }),
    h("circle", { cx: 9, cy: 7, r: 3, fill: "none" }),
    h("circle", { cx: 15, cy: 17, r: 3, fill: "none" }),
  );
}

function PurgeGlyphIcon({ size = 16 } = {}) {
  const paint = {
    width: size,
    height: size,
    display: "block",
    backgroundColor: "currentColor",
    maskImage: `url("${sidebarGlyph}")`,
    WebkitMaskImage: `url("${sidebarGlyph}")`,
    maskSize: "contain",
    WebkitMaskSize: "contain",
    maskRepeat: "no-repeat",
    WebkitMaskRepeat: "no-repeat",
    maskPosition: "center",
    WebkitMaskPosition: "center",
  };
  return h("span", { "aria-hidden": true, style: paint });
}

// The host also renders the row contribution as a compact list item.
function useCompactNotice() {
  const query = "(max-width: 720px), (pointer: coarse)";
  const [compact, setCompact] = react.useState(
    () => !!window.matchMedia?.(query).matches,
  );
  react.useEffect(() => {
    const media = window.matchMedia?.(query);
    if (!media) return;
    const update = () => setCompact(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  return compact;
}

function NoticePage() {
  if (!useCompactNotice()) return h(PurgePage);
  return h(
    WelcomeNotice,
    {
      inline: true,
      repo: __COMMUNITY__
        ? "https://github.com/kingcharleslzy-ai/dsh-purge"
        : undefined,
    },
    h(PurgePage),
  );
}

function DetailSettings({ view } = {}) {
  if (view === "summary")
    return h("span", null, "Purge · " + __PANEL_VERSION__);
  return h("div", { className: "dshpp-detail-settings" }, h(NoticePage));
}

export function PanelOverlays({ runtime, namespace } = {}) {
  const st = useDock();
  const compact = useCompactNotice();
  return h(
    react.Fragment,
    null,
    h("style", null, PURGE_CSS),
    compact
      ? null
      : h(WelcomeNotice, {
          repo: __COMMUNITY__
            ? "https://github.com/kingcharleslzy-ai/dsh-purge"
            : undefined,
        }),
    h(EnvAdaptSendGate, { runtime }),
    h(CompactionGuardNotice, { namespace }),
    st.authOpen ? h(AuthGate, { pending: st.pending }) : null,
  );
}

export function apply(ctx) {
  ctx.effect(() => installLegacyVisibility(), "panel legacy visibility");
  ctx.effect(() => ctx.locale.register(NS, { zh, en }), "panel locale");
  const t = ctx.locale.bind(NS);
  setTranslate(t);
  if (__COMMUNITY__) {
    ctx.effect(() => {
      let ticket = 0;
      let runtime;
      const refresh = async () => {
        const id = ++ticket;
        runtime?.suspend();
        try {
          const result = await apiJson("/dsh-purge/lifecycle");
          if (id !== ticket || !result?.ok) return;
          if (runtime) runtime.update(result);
          else if (
            result.enabled !== false &&
            !result.paused &&
            !result.resume_restart_required
          )
            runtime = installRuntime(ctx, result);
        } catch (error) {
          // An older backend does not have a lifecycle endpoint.
          if (id !== ticket || error.status !== 404) return;
          if (!runtime) runtime = installRuntime(ctx);
          else runtime.update({});
        }
      };
      const visible = () => {
        if (!runtime && !document.hidden) refresh();
      };
      refresh();
      window.addEventListener?.("purge-injection-saved", refresh);
      window.addEventListener?.("purge-preset-saved", refresh);
      document.addEventListener?.("visibilitychange", visible);
      return () => {
        ticket++;
        window.removeEventListener?.("purge-injection-saved", refresh);
        window.removeEventListener?.("purge-preset-saved", refresh);
        document.removeEventListener?.("visibilitychange", visible);
      };
    }, "panel lifecycle");
  } else installRuntime(ctx);
  // 左侧栏入口：图标 + 整页。右侧抽屉不再注册，避免两处重复。
  ctx.slots.inject("sidebar.panellist", () =>
    ctx.slots.register(
      {
        name: "sidebar.panellist",
        id: "dsh-purge",
        order: 30,
        label: "Purge",
        inject: () => ({ t }),
      },
      PurgeGlyphIcon,
    ),
  );
  ctx.slots.inject("main", () =>
    ctx.slots.register(
      {
        name: "main",
        key: "dsh-purge",
        inject: () => ({ t }),
      },
      NoticePage,
    ),
  );
  ctx.slots.inject("plugins.bundle.config", () =>
    ctx.slots.register(
      {
        name: "plugins.bundle.config",
        key: __COMMUNITY__ ? "dsh-purge-community" : "dsh-purge-panel",
        inject: () => ({ t }),
      },
      DetailSettings,
    ),
  );
  ctx.slots.inject("plugins.row.config", () =>
    ctx.slots.register(
      {
        name: "plugins.row.config",
        key: name + "#" + (__COMMUNITY__ ? "dsh-purge" : "dsh-purge-panel"),
        inject: () => ({ t }),
      },
      DetailSettings,
    ),
  );
}

function installRuntime(ctx, initial) {
  const runtime = createRuntime(initial);
  ctx.effect(() => runtime.suspend, "panel runtime");
  ctx.inject(["sessions", "uiWorkspace"], (host) => {
    host.effect(
      () => bindSessionContext(host, initial?.draft_namespace),
      "panel session context",
    );
  });
  ctx.inject(["remote", "remote.agentPresets"], (host) =>
    host.effect(
      () => bindPresetMenu(document, () => host.remote.agentPresets.list()),
      "preset menu aliases",
    ),
  );
  ctx.effect(startGrantSync, "panel grant sync");
  // Legacy API callers can still restore a composer draft. This slot renders nothing.
  ctx.inject(["sessions", "uiWorkspace", "conversation"], (host) =>
    installRewindDraftSync(host, runtime),
  );
  ctx.slots.inject("shell.overlay", () =>
    ctx.slots.register(
      {
        name: "shell.overlay",
        id: "dsh-purge-panel-overlays",
        order: 60,
        inject: () => ({ runtime, namespace: initial?.draft_namespace }),
      },
      PanelOverlays,
    ),
  );
  return runtime;
}
