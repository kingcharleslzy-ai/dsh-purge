// Historical output is identified by digest. This module can only copy native
// text from an existing local backup; it contains no forward patch recipes.
import { createHash } from "node:crypto";
import { assertBackupPublished } from "./atomic-writers.js?backup=638";
import fs from "node:fs";
import path from "node:path";
// A live upgrade may retain the old path-boundary namespace without the
// canonical resolver. Use its defining module, never a lexical fallback.
import { assertWithinRoots, resolveWithinRoots, within } from "./checked-path.js";
import { flattenTargetPaths, pathsOf } from "./core/shared.mjs";
const rules = JSON.parse(
  fs.readFileSync(new URL("./retired-permissions.json", import.meta.url)),
);
const hash = (text) => createHash("sha256").update(text).digest("hex");
function matches(text, signature) {
  if (signature.regex)
    return [...text.matchAll(new RegExp(signature.regex, "g"))].map((m) => ({
      at: m.index,
      text: m[0],
    }));
  const found = [];
  for (
    let at = text.indexOf(signature.prefix);
    at >= 0;
    at = text.indexOf(signature.prefix, at + 1)
  ) {
    const value = text.slice(at, at + signature.size);
    if (value.length === signature.size && hash(value) === signature.sha256)
      found.push({ at, text: value });
  }
  return found;
}
const normalize = (text) => text.replace(/\r\n/g, "\n");
function hasContext(base, stock, live, old) {
  const left = base.slice(Math.max(0, stock.at - 48), stock.at);
  const right = base.slice(
    stock.at + stock.text.length,
    stock.at + stock.text.length + 48,
  );
  return (
    live.slice(0, old.at).endsWith(left) &&
    live.slice(old.at + old.text.length).startsWith(right) &&
    (left.length === 48 || old.at === stock.at) &&
    (right.length === 48 ||
      live.length - old.at - old.text.length === right.length)
  );
}
export function recoverRetiredPermissions(
  baseline,
  current,
  applicable,
  file,
  isKnownRemainder,
) {
  const base = baseline === null ? null : normalize(baseline),
    live = normalize(current);
  const marked = (text) =>
    applicable.some((rule) =>
      rule.markers.some((sig) => matches(text, sig).length),
    );
  if (base !== null && marked(base))
    throw Error("backup already contains a retired permission marker");
  const groups = new Map();
  for (const rule of applicable)
    for (const edit of rule.edits) {
      if (!groups.has(edit.old.sha256))
        groups.set(edit.old.sha256, { old: edit.old, stock: [] });
      groups.get(edit.old.sha256).stock.push(edit.stock);
    }
  const changes = [];
  for (const group of groups.values()) {
    const found = matches(live, group.old);
    if (!found.length) continue;
    if (base === null) {
      throw Error("missing backup for possible retired permission edit");
    }
    const already = matches(base, group.old);
    const stock = group.stock.flatMap((sig) => matches(base, sig));
    if (already.length && !stock.length)
      throw Error(
        "backup contains historical output without a native reference",
      );
    if (
      found.length === already.length &&
      stock.every((s) => live.includes(s.text))
    )
      continue;
    for (const old of found) {
      if (already.some((s) => hasContext(base, s, live, old))) continue;
      let choices = stock
        .filter((s) => hasContext(base, s, live, old))
        .map((s) => s.text);
      // Adjacent edits may change the context; whole-file verification below
      // is still mandatory even if only one native replacement exists.
      if (!choices.length && !already.length)
        choices = stock.map((s) => s.text);
      const unique = [...new Set(choices)];
      if (unique.length !== 1)
        throw Error("backup does not uniquely identify the retired edit");
      changes.push({ at: old.at, length: old.text.length, stock: unique[0] });
    }
  }
  let candidate = live,
    end = live.length;
  for (const change of changes.sort((a, b) => b.at - a.at)) {
    if (change.at + change.length > end)
      throw Error("overlapping retired edits");
    candidate =
      candidate.slice(0, change.at) +
      change.stock +
      candidate.slice(change.at + change.length);
    end = change.at;
  }
  if (marked(candidate)) throw Error("incomplete retired permission edit");
  if (!changes.length) {
    if (base !== null && base !== live) {
      for (const { stock } of groups.values())
        for (const sig of stock) {
          const native = matches(base, sig);
          if (matches(live, sig).length >= native.length) continue;
          for (const entry of native) {
            const left = base.slice(Math.max(0, entry.at - 48), entry.at);
            const right = base.slice(
              entry.at + entry.text.length,
              entry.at + entry.text.length + 48,
            );
            const start = left ? live.indexOf(left) : 0;
            if (start < 0 || (left && live.indexOf(left, start + 1) >= 0))
              continue;
            const from = start + left.length;
            const stop = right ? live.indexOf(right, from) : live.length;
            if (stop < from || stop - from > entry.text.length + 512) continue;
            if (
              live.slice(from, stop) !== entry.text &&
              !isKnownRemainder?.(base, live, file)
            )
              throw Error(
                "native permission anchor changed without an exact historical match",
              );
          }
        }
    }
    return current;
  }
  if (candidate === base) return baseline;
  if (!isKnownRemainder?.(base, candidate, file))
    throw Error(
      "unrelated changes differ from the backup; original files preserved",
    );
  if (current.includes("\r\n") && /(?<!\r)\n/.test(current))
    throw Error("mixed line endings in changed file");
  return current.includes("\r\n")
    ? candidate.replace(/\n/g, "\r\n")
    : candidate;
}
export function retiredRulesFor(keys) {
  return rules.filter((rule) => rule.keys.some((key) => keys.includes(key)));
}
function readRegular(file) {
  if (!fs.lstatSync(file).isFile()) throw Error("expected a regular file");
  const bytes = fs.readFileSync(file),
    value = bytes.toString("utf8");
  if (!Buffer.from(value).equals(bytes)) throw Error("invalid UTF-8");
  return value;
}
function pinnedMigrationFile(file, roots) {
  // Resolve directory aliases once. Keep the leaf for readRegular's symlink check.
  return path.join(resolveWithinRoots(path.dirname(file), roots), path.basename(file));
}

function matchesPackageSlot(slot, name) {
  const key = "@deepseek-ai+" + name;
  if (slot.startsWith(key + "@")) return true;
  // pnpm 10 can cut the name itself to fit virtualStoreDirMaxLength.
  // The suffix identifies the layout only. Check the full path and manifest below.
  const shortened = /^(@deepseek-ai\+dsh-[a-z0-9-]+)_[a-f0-9]{32}$/.exec(slot);
  return shortened !== null && key.startsWith(shortened[1]);
}

function pnpmLayout(ownerScope) {
  const parent = path.resolve(ownerScope, "../..");
  if (ownerScope !== path.join(parent, "node_modules", "@deepseek-ai")) return;
  const virtualStore = dir => [".pnpm", ".mise"].includes(path.basename(dir));
  const hoisted = virtualStore(parent);
  const store = hoisted ? parent : path.dirname(parent);
  if (!virtualStore(store)) return;
  return {ownerScope, parent, hoisted, store};
}

function owningCli({ownerScope, parent, hoisted, store}) {
  // A hoisted scope must point back to the CLI in this very store. Some
  // launchers only link the CLI from the public node_modules scope.
  let cli = path.join(ownerScope, "dsh");
  if (hoisted) {
    try { fs.lstatSync(cli); }
    catch (error) {
      if (error.code !== "ENOENT" || path.basename(path.dirname(store)) !== "node_modules") throw error;
      cli = path.join(path.dirname(store), "@deepseek-ai", "dsh");
    }
  }
  const realCli = fs.realpathSync(cli);
  const cliSlot = path.resolve(realCli, "../../..");
  if ((!hoisted && cliSlot !== parent) || path.dirname(cliSlot) !== store ||
      !path.basename(cliSlot).startsWith("@deepseek-ai+dsh@") ||
      realCli !== path.join(cliSlot, "node_modules", "@deepseek-ai", "dsh") ||
      JSON.parse(readRegular(path.join(realCli, "package.json"))).name !== "@deepseek-ai/dsh") return;
  return realCli;
}

// A hoist is usable only for the exact CLI selected by this process.
// An unrelated public CLI or another slot in the same store is not a fallback.
function pnpmOwner(scope) {
  const layout = pnpmLayout(scope);
  if (!layout || path.basename(layout.store) !== ".pnpm" ||
      (!layout.hoisted && !path.basename(layout.parent).startsWith("@deepseek-ai+dsh@"))) return;
  const base = path.join(layout.store, "node_modules", "@deepseek-ai");
  try {
    if (fs.realpathSync(base) !== base) return;
    const cli = owningCli(pnpmLayout(base));
    if (!cli || (!layout.hoisted && path.dirname(cli) !== scope)) return;
    const {version,bin} = JSON.parse(readRegular(path.join(cli, "package.json")));
    if (!version || !["lib/bin.js", "./lib/bin.js"].includes(typeof bin === "string" ? bin : bin?.dsh) ||
        !fs.statSync(resolveWithinRoots(path.join(cli, "lib/bin.js"), [cli])).isFile()) return;
    return {base, cli, version, store:layout.store};
  } catch { return; }
}

export function pnpmHost(scope) {
  const owner = pnpmOwner(scope);
  if (!owner) return;
  const {base, cli, version, store} = owner;
  try {
    for (const name of ["dsh-agent-instructions", "dsh-agent-loop", "dsh-system-prompt"]) {
      const alias = path.join(base, name);
      const target = fs.realpathSync(alias);
      if (!slotPackage(store, target, name, version)) return;
      const direct = path.join(path.dirname(cli), name);
      if (fs.lstatSync(direct, {throwIfNoEntry:false}) && fs.realpathSync(direct) !== target) return;
    }
    return owner;
  } catch { return; } // Missing or unreadable evidence keeps the original selection.
}

// Accept aliases from the CLI's own slot or the store's shared hoisted scope.
export function pnpmMigrationPackage(scope, alias, name) {
  if (!/^dsh-[a-z0-9-]+$/.test(name)) return;
  const layout = pnpmLayout(fs.realpathSync(scope));
  if (!layout) return;
  const {hoisted, ownerScope, store} = layout;
  const target = fs.realpathSync(alias);
  if ((hoisted && within(ownerScope, target)) || !owningCli(layout)) return;
  return slotPackage(store, target, name);
}

function slotPackage(store, target, name, version) {
  const slot = path.resolve(target, "../../..");
  if (path.dirname(slot) !== store || !matchesPackageSlot(path.basename(slot), name) ||
      target !== path.join(slot, "node_modules", "@deepseek-ai", name)) return;
  const meta = JSON.parse(readRegular(path.join(target, "package.json")));
  if (meta.name !== "@deepseek-ai/" + name || (version && meta.version !== version)) return;
  return target;
}

// Validate only selected targets. A matching version number is insufficient
// when the direct link and the hoist resolve to different peer slots.
export function verifyPnpmTargets(scope, files) {
  if (!pnpmLayout(scope)?.hoisted) return;
  const owner = pnpmOwner(scope);
  if (!owner) return;
  const checked = new Map();
  for (const file of flattenTargetPaths(files)) {
    if (!within(path.dirname(scope), file)) continue;
    const [group, name, ...parts] = path.relative(path.dirname(scope), file).split(path.sep);
    const alias = path.join(path.dirname(scope), group, name);
    if (!checked.has(alias)) {
      const target = fs.realpathSync(alias);
      const direct = path.join(path.dirname(path.dirname(owner.cli)), group, name);
      if (!within(owner.store, target) ||
          (group === "@deepseek-ai" && !slotPackage(owner.store, target, name, owner.version)) ||
          (fs.lstatSync(direct, {throwIfNoEntry:false}) && fs.realpathSync(direct) !== target))
        throw Error("无法确认依赖属于当前 DSH，已停止：" + alias);
      checked.set(alias, target);
    }
    if (fs.realpathSync(file) !== path.join(checked.get(alias), ...parts))
      throw Error("宿主文件不在已核实的包内：" + file);
  }
}

function migrationPackage(alias, name, roots) {
  const [scope, packages] = roots;
  if (fs.lstatSync(alias).isSymbolicLink()) {
    if (packages) {
      const destination = fs.realpathSync(alias);
      assertWithinRoots(destination,[fs.realpathSync(packages)]);
      const manifest = assertWithinRoots(path.join(destination,"package.json"),[destination]);
      if (JSON.parse(readRegular(manifest)).name !== "@deepseek-ai/" + name)
        throw Error("workspace package identity mismatch: " + name);
      return destination;
    }
    const destination = pnpmMigrationPackage(scope, alias, name);
    if (destination) return destination;
  }
  return resolveWithinRoots(alias, roots);
}

function migrationTarget(file, roots, packageRoots) {
  const [scope] = roots;
  if (within(scope, file)) {
    const [name, ...rest] = path.relative(scope, file).split(path.sep);
    if (name.startsWith("dsh-") && rest.length) {
      const alias = path.join(scope, name);
      if (!packageRoots.has(alias)) packageRoots.set(alias, migrationPackage(alias, name, roots));
      const root = packageRoots.get(alias);
      return pinnedMigrationFile(path.join(root, ...rest), [root]);
    }
  }
  return pinnedMigrationFile(file, roots);
}
export async function inspectRetiredPermissions({
  files,
  roots,
  save,
  isKnownRemainder,
  verifiedTargets,
}) {
  const targets = new Map(),
    planned = [];
  const packageRoots = new Map();
  for (const rule of rules)
    for (const key of rule.keys)
      for (const file of pathsOf(files, key)) {
        if (!file) continue;
        if (!targets.has(file)) targets.set(file, new Set());
        targets.get(file).add(rule);
      }
  for (const [file, items] of targets) {
    try {
      const target = migrationTarget(file, roots, packageRoots);
      const current = readRegular(target);
      let backup = null;
      try {
        assertBackupPublished(target + ".dshpurge.bak", fs);
        backup = readRegular(target + ".dshpurge.bak");
      } catch (e) {
        if (e.code !== "ENOENT") throw e;
      }
      const next = recoverRetiredPermissions(
        backup,
        current,
        [...items],
        file,
        isKnownRemainder,
      );
      if (current !== next) planned.push({ file: target, next, current });
      verifiedTargets?.set(file, target);
    } catch (cause) {
      throw Error(
        "Legacy permission migration: " + file + ": " + cause.message,
        { cause },
      );
    }
  }
  if (verifiedTargets) {
    // Other backup targets in an inspected package must use the same version.
    for (const file of flattenTargetPaths(files)) {
      if (verifiedTargets.has(file) || !within(roots[0], file)) continue;
      const [name, ...rest] = path.relative(roots[0], file).split(path.sep);
      const root = packageRoots.get(path.join(roots[0], name));
      if (root && rest.length) {
        verifiedTargets.set(file, resolveWithinRoots(path.join(root, ...rest), [root]));
      }
    }
  }
  if (save)
    for (const row of planned) await save(row.file, row.next, row.current);
  return planned.map((row) => row.file);
}
