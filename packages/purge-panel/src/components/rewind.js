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
  const BASE_INTERVAL_MS = 1200;
  const MAX_INTERVAL_MS = 5000;
  let interval = 0;
  let timer = null;
  const hidden = () =>
    typeof document !== "undefined" && document.hidden === true;
  const schedule = (ms) => {
    if (stopped || hidden() || pausedByHost) ms = 0;
    if (interval === ms || typeof window === "undefined") return;
    if (timer !== null) window.clearInterval?.(timer);
    interval = ms;
    timer = ms ? window.setInterval?.(tick, ms) : null;
  };
  const tick = async (resume = false) => {
    if (stopped || inFlight || hidden() || (pausedByHost && !resume)) return;
    inFlight = true;
    let sawRewind = false;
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
        if (runtime && !runtime.active()) pausedByHost = true;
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
      sawRewind = true;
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
      // An old response must not slow down a newly re-enabled instance.
      if (!stale())
        schedule(
          sawRewind || resume
            ? BASE_INTERVAL_MS
            : Math.min(interval * 2, MAX_INTERVAL_MS),
        );
    }
  };
  const onActive = (active) => {
    pausedByHost = !active;
    schedule(BASE_INTERVAL_MS);
  };
  const unsubscribe = runtime?.onActiveChange?.(onActive);
  onActive(!runtime || runtime.active());
  const onVisibility = () => {
    if (stopped) return;
    schedule(BASE_INTERVAL_MS);
    if (!hidden()) void tick(true);
  };
  if (typeof document !== "undefined")
    document.addEventListener?.("visibilitychange", onVisibility);
  return () => {
    stopped = true;
    unsubscribe?.();
    schedule(0);
    if (typeof document !== "undefined")
      document.removeEventListener?.("visibilitychange", onVisibility);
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
