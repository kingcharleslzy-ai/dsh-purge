// Only the plugin instance that resolved a home can reuse it. CLI calls and
// unbound contexts must never inherit a different running instance's home.
import path from "node:path";
import { findDshHome } from "./core.js";

const bindings = new WeakMap();

export function bindRuntimeHome(home, ctx) {
  if (!ctx || (typeof ctx !== "object" && typeof ctx !== "function") ||
      typeof home !== "string" || !path.isAbsolute(home)) return () => {};
  const entries = bindings.get(ctx) ?? [];
  const token = { home };
  entries.push(token);
  bindings.set(ctx, entries);
  return () => {
    const index = entries.indexOf(token);
    if (index < 0) return;
    entries.splice(index, 1);
    if (!entries.length) bindings.delete(ctx);
  };
}

export function runtimeHome(ctx) {
  const entries = bindings.get(ctx);
  if (entries) return entries.at(-1).home;
  try {
    const home = ctx?.get?.("profileContext")?.home;
    if (typeof home === "string" && path.isAbsolute(home)) return path.normalize(home);
  } catch { /* older hosts have no profileContext */ }
  return findDshHome();
}
