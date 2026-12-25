// Headless compatibility for callers using the existing rewind HTTP API.
import { useEffect } from "../shared/react.js";
import { apiJson } from "../api/client.js";
import { legacyDrafts } from "../state/rewind-draft.js";

export function RewindDraftSync({
  sessionId: slotSession,
  inputActions,
  runtime,
}) {
  const {
    currentSessionId,
    hostSessions,
    takeArmedFill,
    scheduleComposerFill,
    scheduleEchoClear,
  } = runtime?.drafts || legacyDrafts;
  const sessionId = slotSession || currentSessionId(hostSessions());
  useEffect(() => {
    if (!sessionId || (runtime && !runtime.allowed(sessionId))) return;
    const armed = takeArmedFill(sessionId);
    if (armed) {
      return scheduleComposerFill(sessionId, armed, inputActions);
    }
    return scheduleEchoClear(sessionId, inputActions);
  }, [sessionId, inputActions, runtime]);

  return null;
}

export function installRewindWatch(ctx, runtime) {
  const {
    armComposerFill,
    currentSessionId,
    getRewindSeenAt,
    hostSessions,
    isPluginDraft,
    noteRewindAt,
    openRewoundSession,
    scheduleComposerFill,
  } = runtime?.drafts || legacyDrafts;
  const sessions = (ctx && ctx.sessions) || hostSessions();
  if (!sessions) return () => {};
  let stopped = false;
  let inFlight = false;
  let pausedByHost = false;
  const hidden = () =>
    typeof document !== "undefined" && document.hidden === true;
  const tick = async (resume = false) => {
    if (runtime) pausedByHost = !runtime.active();
    if (stopped || inFlight || hidden() || (pausedByHost && !resume)) return;
    inFlight = true;
    // A save, pause or disposal can supersede either in-flight response.
    let revision = runtime?.revision();
    const stale = () => stopped || hidden() || runtime?.revision() !== revision;
    try {
      if (pausedByHost) {
        const state = await apiJson("/dsh-purge/lifecycle");
        if (stale() || !state?.ok) return;
        runtime?.update(state);
        revision = runtime?.revision();
        pausedByHost =
          state.paused ||
          state.resume_restart_required ||
          state.enabled === false;
        if (pausedByHost) return;
      }
      const data = await apiJson("/dsh-purge/rewind");
      if (stale()) return;
      runtime?.update(data);
      revision = runtime?.revision();
      if (data?.enabled === false || (runtime && !runtime.active())) {
        pausedByHost = true;
        return;
      }
      if (!data || !data.sessionId || !data.at || data.at <= getRewindSeenAt())
        return;
      if (
        runtime &&
        (!runtime.allowed(data.sessionId) || !runtime.allowed(data.parentId))
      )
        return;
      noteRewindAt(data.at);
      const current = currentSessionId(sessions);
      if (current && current !== data.parentId) return;
      const text = isPluginDraft(data.text) ? "" : data.text || "";
      armComposerFill(data.sessionId, text);
      scheduleComposerFill(data.sessionId, text);
      await openRewoundSession(sessions, data.sessionId);
      if (stopped || hidden() || (runtime && !runtime.allowed(data.sessionId)))
        return;
      scheduleComposerFill(data.sessionId, text);
    } catch (error) {
      // A paused host answers 409 for non-retained routes; stop probing until
      // the page is visible again or the panel reloads.
      if (!stale() && error?.status === 409) {
        pausedByHost = true;
        runtime?.suspend();
      }
    } finally {
      inFlight = false;
    }
  };
  const timer =
    typeof window !== "undefined" && window.setInterval
      ? window.setInterval(tick, 1200)
      : null;
  let onVisibility = null;
  if (
    typeof document !== "undefined" &&
    typeof document.addEventListener === "function"
  ) {
    onVisibility = () => {
      if (stopped || hidden()) return;
      tick(true);
    };
    document.addEventListener("visibilitychange", onVisibility);
  }
  return () => {
    stopped = true;
    if (timer && typeof window !== "undefined" && window.clearInterval)
      window.clearInterval(timer);
    if (
      onVisibility &&
      typeof document !== "undefined" &&
      typeof document.removeEventListener === "function"
    )
      document.removeEventListener("visibilitychange", onVisibility);
  };
}

export function installRewindDraftSync(ctx, runtime) {
  runtime.drafts.bindRewindHost(ctx);
  ctx.slots.inject("conversation.input.right", () =>
    ctx.slots.register(
      {
        name: "conversation.input.right",
        id: "dsh-purge-draft-sync",
        order: 20,
        inject: (sessionId) => ({ sessionId, runtime }),
      },
      RewindDraftSync,
    ),
  );
  ctx.effect(() => installRewindWatch(ctx, runtime), "dsh-purge: rewind watch");
}
