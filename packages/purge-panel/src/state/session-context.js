// Read-only bridge to DSH session/workspace stores. No chat hooks or DOM scans.
import { useSyncExternalStore } from "react";
let host = null;
const instances = new Map();
const listeners = new Set();
function notify() {
  for (const listener of listeners) listener();
}
function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function bindSessionContext(ctx, namespace) {
  host = ctx;
  if (namespace) instances.set(namespace, ctx);
  const dispose = [ctx.uiWorkspace?.selection, ctx.sessions?.list]
    .filter((store) => typeof store?.subscribe === "function")
    .map((store) => store.subscribe(notify));
  notify();
  return () => {
    for (const fn of dispose) if (typeof fn === "function") fn();
    if (host === ctx) host = null;
    if (namespace && instances.get(namespace) === ctx)
      instances.delete(namespace);
    notify();
  };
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

function currentSessionId(owner) {
  try {
    const selection = owner?.uiWorkspace?.selection;
    const id = selection?.getSnapshot
      ? selection.getSnapshot()?.sessionId
      : owner?.sessions?.list?.getSnapshot?.()?.current;
    if (typeof id !== "string" || id.length > 512 || id.trim() !== id)
      return "";
    // The ID must be safe to encode as a request header.
    encodeURIComponent(id);
    return id;
  } catch {
    return "";
  }
}

export function useCurrentSessionId(namespace) {
  return useSyncExternalStore(
    subscribe,
    () =>
      currentSessionId(
        namespace === undefined ? host : instances.get(namespace),
      ),
    () => "",
  );
}
