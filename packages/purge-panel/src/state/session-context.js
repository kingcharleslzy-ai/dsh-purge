// Read-only bridge to DSH session/workspace stores. No chat hooks or DOM scans.
import { useSyncExternalStore } from "react";
const instances = new Map();
const legacy = new Set();
function contextFor(namespace) {
  // Do not use another profile's workspace when the local binding disappears.
  if (namespace) return instances.get(namespace);
  if (namespace === undefined && legacy.size === 1)
    return legacy.values().next().value;
}
const listeners = new Set();
function notify() {
  for (const listener of listeners) listener();
}
function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function bindSessionContext(ctx, namespace) {
  if (namespace) instances.set(namespace, ctx);
  else legacy.add(ctx);
  const dispose = [ctx.uiWorkspace?.selection, ctx.sessions?.list]
    .filter((store) => typeof store?.subscribe === "function")
    .map((store) => store.subscribe(notify));
  notify();
  return () => {
    for (const fn of dispose) if (typeof fn === "function") fn();
    if (!namespace) legacy.delete(ctx);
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

export function clientCurrentCwd(namespace) {
  const host = contextFor(namespace);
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

export function useCurrentCwd(namespace) {
  return useSyncExternalStore(
    subscribe,
    () => clientCurrentCwd(namespace),
    () => "",
  );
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
    () => currentSessionId(contextFor(namespace)),
    () => "",
  );
}
