// Read-only bridge to DSH session/workspace stores. No chat hooks or DOM scans.
import { useSyncExternalStore } from "react";
let host = null;
const listeners = new Set();
function notify() {
  for (const listener of listeners) listener();
}
function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function bindSessionContext(ctx) {
  host = ctx;
  const dispose = [ctx.uiWorkspace?.selection, ctx.sessions?.list]
    .filter((store) => typeof store?.subscribe === "function")
    .map((store) => store.subscribe(notify));
  notify();
  return () => {
    for (const fn of dispose) if (typeof fn === "function") fn();
    if (host === ctx) {
      host = null;
      notify();
    }
  };
}

/**
 * User-initiated clean-session entry point. Prefills the draft with the safe
 * handoff (never submits it) when the host exposes uiWorkspace.startSession.
 * Returns false when the surface has no such API so the caller can fall back
 * to copying the draft and guiding a manual new session.
 */
export function startCleanSession(draft = "") {
  try {
    const workspace = host && host.uiWorkspace;
    if (!workspace || typeof workspace.startSession !== "function")
      return false;
    if (draft)
      workspace.startSession(undefined, {
        prompt: draft,
        whenDraftExists: "keep",
      });
    else workspace.startSession();
    return true;
  } catch {
    return false;
  }
}

export function readSessionCwd(sess) {
  if (!sess || typeof sess !== "object") return "";
  try {
    const pv = sess.projectionValues;
    if (pv && typeof pv.cwd === "string" && pv.cwd.trim()) return pv.cwd.trim();
  } catch {
    /* ignore */
  }
  try {
    if (typeof sess.cwd === "string" && sess.cwd.trim()) return sess.cwd.trim();
  } catch {
    /* ignore */
  }
  try {
    const header = sess.header;
    if (header && typeof header.cwd === "string" && header.cwd.trim())
      return header.cwd.trim();
  } catch {
    /* ignore */
  }
  return "";
}

export function clientCurrentCwd() {
  if (!host?.sessions) return "";
  const sessions = host.sessions;
  const selection = host.uiWorkspace?.selection?.getSnapshot?.();
  const list = sessions.list?.getSnapshot?.();
  const id = selection?.sessionId || list?.current;
  if (!id) return "";
  const fromList = readSessionCwd(list?.byId?.[id]);
  if (fromList) return fromList;
  try {
    const scope = sessions.scope?.(id);
    const face = sessions.sessionOf?.(scope);
    return readSessionCwd(face?.getSnapshot?.() ?? face);
  } catch {
    return "";
  }
}

export function useCurrentCwd() {
  return useSyncExternalStore(subscribe, clientCurrentCwd, () => "");
}

function currentSessionId() {
  const selection = host?.uiWorkspace?.selection;
  const id = selection?.getSnapshot
    ? selection.getSnapshot()?.sessionId
    : host?.sessions?.list?.getSnapshot?.()?.current;
  return typeof id === "string" ? id : "";
}

export function useCurrentSessionId() {
  return useSyncExternalStore(subscribe, currentSessionId, () => "");
}
