import fs from "node:fs";
import path from "node:path";
import { atomicWriteSync } from "./atomic-files.js";
import { listPresets, presetDecision } from "./preset-scope.mjs";

const instructions = "@deepseek-ai/dsh-agent-instructions";
const choices = [64, 128, 256].map(kib => kib * 1024);
const conflict = () => Error("规则容量或预设已变化，请刷新规则页。");

// Only a live, unambiguous instruction component in this preset's private
// mount is eligible. The shared profile declarations can contain expressions.
function component(registry, id) {
  const mount = registry?.definitions?.get(id)?.generation?.mount;
  if (mount?.presetId !== id || !mount.tree?.entries) return;
  const rows = [...mount.tree.entries()].filter(entry =>
    !entry.disabled && entry.options?.name === instructions);
  const entry = rows[0];
  if (rows.length !== 1 || entry.fiber?.state !== 2 ||
      typeof entry.fiber.update !== "function" || typeof entry.fiber.await !== "function" ||
      !entry.fiber.rawConfig) return;
  const bytes = entry.options.config?.maxBytes;
  if (!Number.isSafeInteger(bytes) || bytes <= 0 ||
      !Number.isSafeInteger(entry.fiber.effectiveConfig?.maxBytes)) return;
  return entry;
}

function readSettings(file) {
  const stat = fs.lstatSync(file, { throwIfNoEntry: false });
  if (!stat) return "{}";
  if (!stat.isFile() || stat.size > 65536) throw conflict();
  return fs.readFileSync(file, "utf8");
}

// Cordis update(config, true) reloads this component without committing to
// the Loader tree. Its original options and all other preset rows stay intact.
async function update(fiber, config) {
  await fiber.update(config, true);
  await fiber.await();
  if (fiber.state !== 2 || fiber.effectiveConfig?.maxBytes !== config.maxBytes)
    throw Error("DSH 未确认规则容量。");
}

export function workspaceBudgets(ctx, cfg, profile, instance) {
  if (!path.isAbsolute(profile || "") || cfg.enabled === false) return;
  const file = path.join(profile, ".dsh-purge-rule-budgets.json");
  let source = readSettings(file);
  let settings = JSON.parse(source);
  if (!settings || Array.isArray(settings) || typeof settings !== "object" ||
      Object.values(settings).some(value => !choices.includes(value))) throw conflict();
  const allowed = id => id && id === id.trim() && !presetDecision(cfg, id).excluded;
  const active = new Map();
  const changing = new Set();
  let disposed = false;
  let pending = Promise.resolve();
  function serial(fn) {
    const job = pending.then(fn);
    pending = job.catch(() => {});
    return job;
  }
  const registry = () => ctx.get("agentPresets");
  async function apply(id, entry, value, save) {
    const {fiber} = entry;
    const original = entry.options.config;
    const previous = active.get(fiber)?.config || original;
    if (disposed || !allowed(id) || component(registry(), id) !== entry ||
        fiber.rawConfig !== previous || fiber.effectiveConfig.maxBytes !== previous.maxBytes) throw conflict();
    const next = value && value !== original.maxBytes ? { ...original, maxBytes: value } : original;
    if (next.maxBytes === previous.maxBytes) return save?.();
    changing.add(fiber);
    try {
      await update(fiber, next);
      if (disposed || !allowed(id) || component(registry(), id) !== entry ||
          entry.fiber !== fiber || entry.options.config !== original || fiber.rawConfig !== next) throw conflict();
      save?.();
      if (next !== original) active.set(fiber, {entry, config:next, original});
      else active.delete(fiber);
    } catch (error) {
      if (fiber.uid && entry.fiber === fiber && fiber.rawConfig === next) await update(fiber, previous);
      throw error;
    } finally {
      changing.delete(fiber);
    }
  }

  // Registration can finish before or after Purge. Wait for the mount,
  // never for the entire Loader (which may still be starting this plugin).
  function sync() {
    if (disposed) return;
    for (const id of Object.keys(settings).filter(allowed)) {
      const record = registry()?.definitions?.get?.(id);
      if (!record) continue;
      Promise.resolve(record.ready).then(() => serial(async () => {
        if (disposed || !Object.hasOwn(settings, id)) return;
        const entry = component(registry(), id);
        if (entry && !active.has(entry.fiber)) await apply(id, entry, settings[id]);
      })).catch(error => ctx.logger?.warn?.("工作区规则容量未生效：%s", error.message));
    }
  }
  async function stop() {
    disposed = true;
    await pending;
    for (const [fiber, {entry, config, original}] of active) {
      if (fiber.uid && entry.fiber === fiber && fiber.rawConfig === config) {
        try { await update(fiber, original); }
        catch (error) { ctx.logger?.warn?.("规则容量还原失败：%s", error.message); }
      }
    }
    active.clear();
  }
  ctx.on("internal/status", fiber => {
    if (disposed || changing.has(fiber) || fiber.entry?.options?.name !== instructions) return;
    if (!fiber.uid) active.delete(fiber);
    if (fiber.state === 2) sync();
  }, {global:true});
  ctx.effect(() => stop);
  sync();

  return {
    stop,
    async status() {
      const rows = await listPresets(ctx);
      await pending;
      const presets = [];
      for (const {id, name, isDefault, broken, hidden} of rows) {
        if (hidden || broken || !allowed(id)) continue;
        const entry = component(registry(), id);
        if (!entry) continue;
        const native = entry.options.config.maxBytes;
        const selected = Object.hasOwn(settings, id) ? settings[id] : 0;
        const effective = entry.fiber.effectiveConfig.maxBytes;
        presets.push({id, name, isDefault, native, selected, effective});
      }
      return {instance, choices, presets};
    },
    save(body) {
      return serial(async () => {
        const {id, bytes} = body;
        if (disposed || body.instance !== instance || typeof id !== "string" || !allowed(id) ||
            !(bytes === 0 || choices.includes(bytes))) throw conflict();
        const rows = await listPresets(ctx);
        if (!rows.some(row => row.id === id && !row.hidden && !row.broken)) throw conflict();
        const entry = component(registry(), id);
        const selected = Object.hasOwn(settings, id) ? settings[id] : 0;
        if (!entry || body.previous !== selected || body.native !== entry.options.config.maxBytes)
          throw conflict();
        const next = {...settings, [id]:bytes};
        if (!bytes) delete next[id];
        const encoded = JSON.stringify(next);
        const check = () => {
          if (readSettings(file) !== source || Buffer.byteLength(encoded) > 65536) throw conflict();
        };
        check();
        await apply(id, entry, bytes, () => {
          atomicWriteSync(file, encoded, "utf8", { exactMode:0o600, beforeRename:check });
          source = encoded;
          settings = next;
        });
      });
    },
  };
}
