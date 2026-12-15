import { atomicWriteSync } from "./atomic-writers.js";
import { assertNoLinkedDescendants } from "./path-boundary.js";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { diskFs, hostFs as fs } from "./extract-asar.js";

export const PNPM_ENTRY = "primary-runtime/dependencies/pnpm/bin/pnpm.mjs";

export function findPnpmEntry(runtime) {
  if (!runtime) return null;
  const cands = [PNPM_ENTRY, path.join(process.arch, PNPM_ENTRY)];
  return cands.find((c) => {
    try { return fs.statSync(path.join(runtime, c)).isFile(); }
    catch (error) {
      if (error.code === "ENOENT" || error.code === "ENOTDIR") return false;
      throw error;
    }
  }) || null;
}

function missingRuntime(runtime, expected) {
  const stat = fs.statSync(runtime, { throwIfNoEntry: false });
  let inventory = "absent";
  if (stat?.isDirectory()) inventory = fs.readdirSync(runtime).length ? "incomplete" : "empty";
  else if (stat) inventory = "not_directory";
  else if (fs.lstatSync(runtime, { throwIfNoEntry: false })?.isSymbolicLink()) inventory = "broken_link";
  return {
    ok: false, reason: "missing_runtime", inventory,
    error: `Official pnpm entry missing under: ${runtime} (runtime: ${inventory}; expected ${expected}). Verify the official installer for this host version and architecture.`,
  };
}

// On same-path Windows upgrades the installer renames the old tree and then
// removes it. A junction left in that tree still targets the NEW installation.
// Change only the unpacked CLI's support path. Never touch the signed archive.
const desktopCli = "dsh/node_modules/@deepseek-ai/dsh-desktop-host/lib/cli.js";
const originalCall = 'await runDesktopCli(join(dirname(runtimeArchivePath(runtimeDir) ?? runtimeDir), "runtime"));';
function siblingCall(arch) {
  return 'await runDesktopCli(join(dirname(dirname(runtimeDir)), "runtime"' + (arch ? ', "' + process.arch + '"' : '') + '));';
}

// The Windows installer recursively removes the old tree. Inspect physical
// directories only, including runtime copies retained inside unpacked apps.
function checkRuntimeTree(root) {
  const io = diskFs();
  const pending = [root];
  while (pending.length) {
    const dir = pending.pop();
    const stat = io.lstatSync(dir, {throwIfNoEntry:false});
    if (!stat && dir === root) continue;
    if (stat?.isSymbolicLink() || !stat?.isDirectory()) throw Error("无法安全检查 runtime 目录 " + dir);
    for (const entry of io.readdirSync(dir, {withFileTypes:true})) {
      if (entry.isSymbolicLink()) throw Error("已保留 runtime 内的链接 " + path.join(dir, entry.name));
      if (entry.isDirectory()) pending.push(path.join(dir, entry.name));
    }
  }
}

function legacyRuntimeLinks(resources, inspectTrees = false) {
  if (inspectTrees) {
    assertNoLinkedDescendants(resources, resources, fs);
    checkRuntimeTree(path.join(resources, "runtime"));
  }
  const paths = [];
  for (const name of fs.readdirSync(resources)) {
    // #280: the old updater used Date.getTime() for a second backup, and
    // extract-asar keeps a failed activation under a timestamped name too.
    // Unknown suffixes and staging trees are inspection-only, never migrated.
    const legacy = /^app(?:\.dshpurge-(?:prev(?:-(?:[a-f0-9-]{36}|\d{13}))?|failed-\d{13}))?$/i.test(name);
    const inspectOnly = /^app\.(?:asar\.unpacked|dshpurge-(?:next|prev|failed)(?:-.+)?)$/i.test(name);
    if (!legacy && !(inspectTrees && inspectOnly)) continue;
    const dir = assertNoLinkedDescendants(resources, path.join(resources, name), fs);
    for (const entry of fs.readdirSync(dir)) {
      if (!/^runtime/i.test(entry)) continue;
      const file = path.join(dir, entry);
      const known = /^runtime(?:\.dshpurge-(?:link|failed)-[a-f0-9-]{36}\.bak)?$/i.test(entry);
      const info = fs.lstatSync(file);
      if (legacy && known && info.isSymbolicLink()) paths.push(file);
      else if (inspectTrees && (known || info.isDirectory() || info.isSymbolicLink())) checkRuntimeTree(file);
    }
  }
  return paths;
}

function legacyTarget(resources, runtime, file) {
  assertNoLinkedDescendants(resources, path.dirname(file), fs);
  const dest = diskFs().readlinkSync(file);
  const target = [runtime, path.join(runtime, process.arch)].find(expected =>
    path.isAbsolute(dest) && !path.relative(expected, dest));
  if (target) assertNoLinkedDescendants(resources, target, fs);
  if (!target || path.relative(fs.realpathSync(target), fs.realpathSync(file))) {
    throw Error("保留未识别的 runtime 链接，请先核对 " + file + " → " + dest);
  }
  return target;
}

function emptyDirectory(target) {
  return fs.lstatSync(target).isDirectory() && !fs.readdirSync(target).length;
}

// Check the whole set before any mutation, then recheck each link just before
// unlinking. Keep the active link until all archived links are gone.
function prepareLegacyDetach(resources, runtime, links, requireEmpty = false) {
  const live = path.join(resources, "app", "runtime");
  links.sort((a,b) => Number(!path.relative(live,a)) - Number(!path.relative(live,b)));
  const targets = new Map(links.map(file => [file, legacyTarget(resources, runtime, file)]));
  if (requireEmpty) {
    for (const target of new Set(targets.values())) {
      if (!emptyDirectory(target)) throw Error("runtime 目录残缺，请核对 " + target);
    }
  }
  return file => {
    const target = legacyTarget(resources, runtime, file);
    if (target !== targets.get(file) || (requireEmpty && !emptyDirectory(target))) {
      throw Error("runtime 联接目标已变化 " + file);
    }
    fs.unlinkSync(file);
  };
}

// 0.2.1-rc.2 uses runtimeDir for Office resolution and supportDir for pnpm.
// Change only supportDir. Reject mixed or duplicate anchors, including on retry.
export function siblingCliText(before, arch, cli) {
  const lines = before.split(/(?<=\n)/);
  const hits = lines.filter(line => /^await runDesktopCli\(/.test(line.trim()));
  const source = hits[0]?.trim();
  const dual = source?.startsWith("await runDesktopCli(runtimeDir, ");
  const form = call => dual ? call.replace("runDesktopCli(", "runDesktopCli(runtimeDir, ") : call;
  if (hits.length !== 1 || ![originalCall, siblingCall(false), siblingCall(true)].map(form).includes(source)
      || lines.filter(line => line.trim() === 'const runtimeDir = resolve(import.meta.dirname, "../../../..");').length !== 1
      || (dual && !lines.some(line => line.trim() === "async function runDesktopCli(runtimeDir, supportDir) {"))) {
    throw Error("无法唯一识别桌面 CLI 的 runtime 路径，已保留原文件 " + cli);
  }
  return lines.map(line => line === hits[0] ? line.replace(source, form(siblingCall(arch))) : line).join("");
}

function migrateWindowsRuntime(resources, runtime, entry) {
  const app = path.join(resources, "app"), link = path.join(app, "runtime");
  const cli = path.join(app, desktopCli);
  let before, after, published = false;
  const removed = [];
  try {
    assertNoLinkedDescendants(resources, path.join(runtime, entry), fs);
    const links = legacyRuntimeLinks(resources);
    const detach = prepareLegacyDetach(resources, runtime, links);
    const current = fs.lstatSync(link, {throwIfNoEntry: false});
    const directory = current && !current.isSymbolicLink();
    if (directory) {
      assertNoLinkedDescendants(app, path.join(link, PNPM_ENTRY), fs);
      if (!current.isDirectory() || !fs.statSync(path.join(link, PNPM_ENTRY), {throwIfNoEntry:false})?.isFile()) {
        throw Error("Existing app/runtime is incomplete and was retained: " + link);
      }
    } else {
      assertNoLinkedDescendants(resources, cli, fs);
      before = fs.readFileSync(cli, "utf8");
      after = siblingCliText(before, entry !== PNPM_ENTRY, cli);
      if (after !== before) {
        atomicWriteSync(cli, after, "utf8", {durable:true, beforeRename() {
          assertNoLinkedDescendants(resources, cli, fs);
          if (fs.readFileSync(cli, "utf8") !== before) throw Error("Desktop CLI changed during repair: " + cli);
        }});
        published = true;
        if (fs.readFileSync(cli, "utf8") !== after) throw Error("Desktop CLI verification failed: " + cli);
      }
    }
    for (const file of links) {
      detach(file);
      removed.push(file);
    }
    return {ok:true, type:directory ? "directory" : "sibling_runtime", already:!published && !removed.length, removed};
  } catch (error) {
    const result = {ok:false, reason:"runtime_conflict", error:error.message, removed};
    if (error.code) result.code = error.code;
    if (published) {
      try {
        atomicWriteSync(cli, before, "utf8", {durable:true, beforeRename() {
          assertNoLinkedDescendants(resources, cli, fs);
          if (fs.readFileSync(cli, "utf8") !== after) throw Error("CLI changed, refusing rollback: " + cli);
        }});
        if (fs.readFileSync(cli, "utf8") !== before) throw Error("CLI rollback verification failed: " + cli);
        result.rollback = {ok:true, restored:"cli"};
      } catch (rollback) {
        result.reason = "rollback_failed";
        result.rollback = {ok:false, error:rollback.message};
        result.error += "；CLI 回滚失败 " + rollback.message;
      }
    }
    return result;
  }
}

export function prepareWindowsUpgrade(resources) {
  const removed = [];
  let links = [];
  try {
    const runtime = path.join(resources, "runtime");
    if (fs.lstatSync(path.join(resources, ".purge-runtime-repair.lock"),{throwIfNoEntry:false}))
      throw Error("运行时修复尚未结束，请稍后重试");
    links = legacyRuntimeLinks(resources, true);
    if (!links.length) return;
    // A missing pnpm entry cannot be migrated. Only detach links whose
    // actual, verified sibling targets are all empty, at handoff only.
    const missing = !findPnpmEntry(runtime);
    // A sealed installation can still contain an old backup. Detaching just
    // the archived links must not require or rewrite a live unpacked CLI.
    const live = path.join(resources, "app", "runtime");
    if (missing || !links.some(file => !path.relative(file, live))) {
      const detach = prepareLegacyDetach(resources, runtime, links, missing);
      for (const file of links) {
        detach(file);
        removed.push(file);
      }
    } else {
      const repair = ensureAppRuntimeLink(resources, "win32");
      removed.push(...(repair.removed || []));
      if (!repair.ok) throw Error(repair.error || repair.reason);
    }
    const remaining = legacyRuntimeLinks(resources, true);
    if (remaining.length) throw Error("仍有旧 runtime 联接 " + remaining[0]);
  } catch (cause) {
    const pending = links.filter(file => !removed.includes(file));
    const progress = removed.length ? " 已解除 " + removed.join("、") : "";
    const retry = pending.length ? " 待核对 " + pending.join("、") : "";
    throw Error("已阻止升级，安装器清理旧目录可能影响链接目标。请核对路径，不要递归删除。" + cause.message + progress + retry, {cause});
  }
}

/** Preserve broken links; never delete a runtime directory or its contents. */
export function ensureAppRuntimeLink(resources, platform = process.platform) {
  const app = path.join(resources, "app"), runtime = path.join(resources, "runtime");
  const link = path.join(app, "runtime");
  const appStat = fs.statSync(app, { throwIfNoEntry: false });
  if (!appStat?.isDirectory()) {
    return { ok: false, reason: "missing_app", error: `Unpacked app directory missing or invalid: ${app}` };
  }
  const pnpmEntry = findPnpmEntry(runtime);
  if (!pnpmEntry) return missingRuntime(runtime, [PNPM_ENTRY, path.join(process.arch, PNPM_ENTRY)].join(" or "));
  if (platform === "win32") return migrateWindowsRuntime(resources, runtime, pnpmEntry);
  // Desktop CLI consumes app/runtime/primary-runtime. Select the architecture
  // root, not a root that merely contains an architecture subdirectory.
  const target = pnpmEntry === PNPM_ENTRY ? runtime : path.join(runtime, process.arch);
  let previous;
  try { previous = fs.lstatSync(link); } catch (error) { if (error.code !== "ENOENT") throw error; }
  if (previous && !previous.isSymbolicLink()) {
    return fs.existsSync(path.join(link, PNPM_ENTRY)) && fs.statSync(path.join(link, PNPM_ENTRY)).isFile()
      ? { ok: true, already: true, type: "directory" }
      : { ok: false, reason: "runtime_conflict", error: "Existing app/runtime is incomplete and was retained." };
  }
  const canonical = file => {
    const resolved = path.normalize(fs.realpathSync(file));
    return resolved;
  };
  let migration = null;
  if (previous) {
    let previousTarget;
    try { previousTarget = canonical(link); }
    catch (error) {
      if (error.code !== "ENOENT") throw error;
      // Only failure to resolve the old link proves it is dangling.
    }
    if (previousTarget !== undefined) {
      if (previousTarget === canonical(target)) return { ok: true, already: true };
      if (previousTarget === canonical(runtime) && target !== runtime) {
        // Only migrate the known same-install container link. Resolve both the
        // architecture root and loader before touching it; external targets
        // and other live links remain conflicts, even if they contain pnpm.
        const within = (root, file) => {
          const rel = path.relative(root, file);
          return rel !== "" && rel !== ".." && !rel.startsWith(".." + path.sep) && !path.isAbsolute(rel);
        };
        if (!within(canonical(runtime), canonical(target)) || !within(canonical(target), canonical(path.join(target, PNPM_ENTRY)))) {
          return { ok: false, reason: "runtime_conflict", error: "Architecture runtime or loader resolves outside this installation; existing link retained." };
        }
        migration = "architecture_container";
      }
      // The old target may have a different layout. Never replace a live link
      // merely because it does not have the new target's relative entry path.
      if (!migration) return { ok: false, reason: "runtime_conflict", error: "A different existing app/runtime link was retained." };
    }
  }
  const backup = previous ? `${link}.dshpurge-link-${randomUUID()}.bak` : "";
  if (backup) {
    try { fs.renameSync(link, backup); }
    catch (error) {
      return { ok: false, reason: "backup_failed", error: String(error.message || error), code: error.code, originalRetained: true };
    }
  }
  try {
    fs.symlinkSync(path.relative(app, target), link, "dir");
    if (canonical(link) !== canonical(target) || !fs.statSync(path.join(link, PNPM_ENTRY)).isFile()) throw Error("Runtime link verification failed.");
    return { ok: true, created: true, type: "dir", ...(backup ? { backup } : {}), ...(migration ? { migration } : {}) };
  } catch (error) {
    // Never recursively remove a link, especially a Windows junction. Move
    // any candidate aside before restoring the original link.
    let failedLink = "", rollbackError = "", restored = false;
    try {
      let candidate;
      try { candidate = fs.lstatSync(link); } catch (inspectError) { if (inspectError.code !== "ENOENT") throw inspectError; }
      if (candidate) {
        if (!candidate.isSymbolicLink()) throw Error("Unexpected runtime directory appeared; retained for manual recovery.");
        failedLink = `${link}.dshpurge-failed-${randomUUID()}.bak`;
        fs.renameSync(link, failedLink);
      }
      if (backup) { fs.renameSync(backup, link); restored = true; }
    } catch (restoreError) { rollbackError = String(restoreError.message || restoreError); }
    return {
      ok: false, reason: rollbackError ? "rollback_failed" : "link_repair_failed",
      error: String(error.message || error), code: error.code,
      ...(backup ? { backup, rollback: { ok: restored, ...(rollbackError ? { error: rollbackError } : {}) } } : {}),
      ...(failedLink ? { failedLink } : {}),
      ...(!backup && rollbackError ? { rollback: { ok: false, error: rollbackError } } : {}),
    };
  }
}

export function repairRuntimeForCli(cli) {
  const match = String(cli).replaceAll("\\", "/").match(/^(.*\/resources)\/(app(?:\.asar(?:\.unpacked)?)?)\/dsh\/node_modules\/@deepseek-ai\/dsh-desktop-host\/lib\/cli\.js$/i);
  if (!match) return { ok: true, skipped: "not_unpacked_desktop" };
  const [, resources, layout] = match;
  // The official CLI recognizes only app.asar as an archive. Never repair
  // app/runtime on behalf of a CLI that won't read that link.
  const runtime = path.join(resources, layout.toLowerCase() === "app.asar.unpacked" ? layout : "", "runtime");
  // A manual junction (as in #404) must not turn an external copy into an
  // implicitly trusted bundled pnpm. Leave the user's link untouched.
  const primary = path.join(runtime, "primary-runtime");
  if (process.platform === "win32" && fs.lstatSync(primary, {throwIfNoEntry:false})?.isSymbolicLink()) {
    return {ok:false, reason:"linked_primary", primary, error:"Desktop primary-runtime 指向目录联接 " + primary};
  }
  if (layout.toLowerCase() === "app") return ensureAppRuntimeLink(resources);
  if (findPnpmEntry(runtime) !== PNPM_ENTRY) return missingRuntime(runtime, PNPM_ENTRY);
  return { ok: true, already: true };
}
