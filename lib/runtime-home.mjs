// Startup DSH home reuse for runtime hot paths. The home is captured once by
// apply() (which already must resolve it); pause checks and tuning reads must
// not re-run desktop/ASAR surface detection on every request. Untrusted or
// absent scopes still fall back to the original findDshHome() behavior.
import { findDshHome } from "./core.js";

function scopeKey(ctx) {
  return ctx && (typeof ctx === "object" || typeof ctx === "function") ? ctx : null;
}

// Each live bind owns a unique entry and the disposer removes only that entry.
// Duplicate binds never alias, out-of-order releases keep the newest live bind,
// and unloading an unrelated instance falls back to the previous live one.
const bindings = [];
const scopedBindings = new WeakMap();

function latest(list) {
  return list && list.length ? list[list.length - 1].value : "";
}

function remove(list, entry) {
  if (!list) return;
  const index = list.indexOf(entry);
  if (index >= 0) list.splice(index, 1);
}

export function bindRuntimeHome(home, ctx) {
  const value = typeof home === "string" && home.trim() ? home : "";
  if (!value) return () => {};
  const key = scopeKey(ctx);
  const entry = { value };
  bindings.push(entry);
  if (key) {
    const scoped = scopedBindings.get(key);
    if (scoped) scoped.push(entry);
    else scopedBindings.set(key, [entry]);
  }
  let released = false;
  return () => {
    if (released) return;
    released = true;
    remove(bindings, entry);
    if (key) {
      const scoped = scopedBindings.get(key);
      remove(scoped, entry);
      if (scoped && scoped.length === 0) scopedBindings.delete(key);
    }
  };
}

export function runtimeHome(ctx) {
  const key = scopeKey(ctx);
  if (key) {
    const scoped = latest(scopedBindings.get(key));
    if (scoped) return scoped;
  }
  return latest(bindings) || findDshHome();
}
