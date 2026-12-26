import { removeTreeNoFollow } from "./remove-tree.js";
import fs from "node:fs";
import { promises as fsp } from "node:fs";
import path from "node:path";
import * as core from "./core.js";
import * as hostctl from "./host.js";
import * as rules from "./rules.js";
import * as updater from "./update.js";
import { clearDrillGrant } from "./drill-grant.js";
import { PURGE_PACKAGES } from "./community.js";
import { resolveInstance } from "./instance.js";
import { manualApplyProfileError } from "./manual-apply-profile.js";
import { operationErrors } from "./restore-host.mjs";
import { assertWithinRoots } from "./checked-path.js";

function isPurgeEntry(item) {
  const id = typeof item === "string" ? item : item?.name || item?.id;
  return typeof id === "string" && PURGE_PACKAGES.some(name => id === name || id.startsWith(name + "@") || id.startsWith(name + "/"));
}

export function wasApplied(state) {
  if (!state) return false;
  if (state.has_backup) return true;
  if (Number(state.patches_applied) > 0) return true;
  return [state.shim_cmd, state.shim_ps1, state.shim_bin].includes("patched");
}

export function shouldDeletePluginTree(dir, dshHome = core.findDshHome()) {
  if (!dir) return false;
  let real;
  try {
    real = fs.realpathSync(dir);
  } catch {
    real = path.resolve(dir);
  }
  const n = real.replace(/[/\\]+/g, "/");
  let home;
  try {
    home = fs.realpathSync(dshHome);
  } catch {
    home = path.resolve(dshHome);
  }
  const relative = path.relative(home, real);
  if (!relative || relative === ".." || relative.startsWith(".." + path.sep) || path.isAbsolute(relative)) return false;
  return PURGE_PACKAGES.some(name => n.endsWith(`/node_modules/${name}`))
    || PURGE_PACKAGES.includes(readJson(path.join(real, "package.json"))?.name);
}

export function stripPluginFromPackage(pkg) {
  if (!pkg || typeof pkg !== "object") return false;
  let changed = false;
  for (const key of ["dependencies", "devDependencies", "optionalDependencies", "peerDependencies"]) {
    for (const name of PURGE_PACKAGES) {
      if (pkg[key] && Object.prototype.hasOwnProperty.call(pkg[key], name)) {
        delete pkg[key][name];
        changed = true;
      }
    }
  }
  for (const container of [pkg, pkg.dsh?.profile].filter(Boolean)) {
    for (const key of ["bundles", "plugins"]) {
      if (!Array.isArray(container[key])) continue;
      const next = container[key].filter(item => !isPurgeEntry(item));
      if (next.length !== container[key].length) {
        container[key] = next;
        changed = true;
      }
    }
  }
  return changed;
}

function readJson(fp) {
  try {
    return JSON.parse(fs.readFileSync(fp, "utf8"));
  } catch {
    return null;
  }
}

function profileManifest(file, home) {
  assertWithinRoots(file, [home]);
  const stat = fs.lstatSync(file, {throwIfNoEntry:false});
  if (!stat) return null;
  if (!stat.isFile()) throw Error("无法安全修改 profile 文件 " + file);
  try {
    const pkg = JSON.parse(fs.readFileSync(file, "utf8"));
    if (!pkg || typeof pkg !== "object" || Array.isArray(pkg)) throw Error("invalid package.json");
    return pkg;
  } catch (error) {
    throw Error("无法读取 profile 文件 " + file + " (" + (error.code || "invalid JSON") + ")");
  }
}

function pkgMentionsPurge(pkg) {
  if (!pkg) return false;
  if (["dependencies", "devDependencies", "optionalDependencies", "peerDependencies"].some(key => PURGE_PACKAGES.some(name => Object.prototype.hasOwnProperty.call(pkg[key] || {}, name)))) return true;
  for (const container of [pkg, pkg.dsh?.profile].filter(Boolean)) {
    for (const key of ["bundles", "plugins"]) {
      if (Array.isArray(container[key]) && container[key].some(isPurgeEntry)) return true;
    }
  }
  return false;
}

export function listInstalledProfiles(dshHome = core.findDshHome()) {
  const root = path.join(dshHome, "profiles");
  if (!fs.lstatSync(root, {throwIfNoEntry:false})) return [];
  assertWithinRoots(root, [dshHome]);
  const out = [];
  for (const entry of fs.readdirSync(root, {withFileTypes:true})) {
    if (!entry.isDirectory() && !entry.isSymbolicLink()) continue;
    const name = entry.name;
    const dir = path.join(root, name);
    const pkgPath = path.join(dir, "package.json");
    const pkg = profileManifest(pkgPath, dshHome);
    const modules = assertWithinRoots(path.join(dir, "node_modules"), [dshHome]);
    const hasModule = PURGE_PACKAGES.some(id => fs.lstatSync(path.join(modules, id), {throwIfNoEntry:false}));
    if (!pkgMentionsPurge(pkg) && !hasModule) continue;
    const spec = PURGE_PACKAGES.map(id => pkg?.dependencies?.[id] || pkg?.devDependencies?.[id]).find(Boolean) || "";
    out.push({ name, dir, spec: String(spec), pkgPath, hasModule });
  }
  return out;
}

async function unlinkIfExists(fp) {
  try {
    await fsp.unlink(fp);
    return true;
  } catch (e) {
    if (e && e.code === "ENOENT") return false;
    throw e;
  }
}

async function removeOverride(dshHome) {
  const fp = core.findOverrideFile(dshHome);
  const ok = await unlinkIfExists(fp);
  return { path: fp, removed: ok };
}

async function resetRules(dshHome) {
  const reset = await rules.resetToOriginal(dshHome);
  const dir = rules.rulesDir(dshHome);
  await removeTreeNoFollow(dir);
  return { ...reset, rules_dir: dir, rules_dir_removed: true };
}

export function collectCleanupDirs(profiles, dshHome) {
  const seen = new Set();
  const cleanup = [];
  const remember = (dir) => {
    if (!dir) return;
    // Keep the link itself in the plan. realpath here would turn unlink into
    // recursive deletion of a user-owned source checkout or shared package.
    const entry = path.resolve(dir);
    const key = process.platform === "win32" ? entry.toLowerCase() : entry;
    if (seen.has(key)) return;
    seen.add(key);
    cleanup.push(entry);
  };

  for (const p of profiles) {
    for (const name of PURGE_PACKAGES) {
      const nm = path.join(p.dir, "node_modules", name);
      let stat;
      try { stat = fs.lstatSync(nm); }
      catch (error) { if (error.code === "ENOENT") continue; throw error; }
      // A profile/package directory may itself be a link. Never clean a path
      // whose parent resolves outside this DSH home.
      const parent = fs.realpathSync(path.dirname(nm));
      const home = fs.realpathSync(dshHome);
      const relative = path.relative(home, parent);
      if (relative === ".." || relative.startsWith(".." + path.sep) || path.isAbsolute(relative)) continue;
      if (stat.isSymbolicLink()) remember(nm); // includes dangling links / Windows junctions
      else if (shouldDeletePluginTree(nm, dshHome)) remember(nm);
    }
  }

  const dataDir = path.join(dshHome, "dsh-purge");
  remember(dataDir);

  const root = updater.pluginRoot();
  if (shouldDeletePluginTree(root, dshHome)) remember(root);

  return cleanup;
}

function unregisterProfiles(profiles, dshHome) {
  const stripped = [];
  const errors = [];
  for (const p of profiles) {
    try {
      const pkg = profileManifest(p.pkgPath, dshHome);
      if (stripPluginFromPackage(pkg)) {
        core.atomicWriteSync(p.pkgPath, JSON.stringify(pkg, null, 2) + "\n");
        stripped.push(p.name);
      }
    } catch (e) {
      errors.push({ profile: p.name, error: String(e && e.message ? e.message : e) });
    }
  }
  return { stripped, errors };
}

export async function uninstallPurge(dshHome = core.findDshHome()) {
  const report = {
    ok: false,
    applied: false,
    reverted: false,
    needRestart: false,
    patches: null,
    shim: null,
    flash: null,
    override: null,
    rules: null,
    profiles: [],
    cleanup: [],
    errors: [],
  };

  // Restoration uses process-local launcher helpers. Do not mix the calling
  // profile's files with a different process home or another installed host.
  let step = "核对卸载目标";
  try {
    if (path.relative(fs.realpathSync(dshHome), fs.realpathSync(core.findDshHome())))
      throw Error("当前实例与 DSH_HOME 不一致，已停止卸载。");
    const target = resolveInstance();
    if (!target.resolved) throw Error(target.reason || core.missingAiBaseMessage());
    const state = await core.gatherState({aiBase:target.host, surface:target.surface, dshHome});
    const guard = manualApplyProfileError(state);
    if (guard) throw Error(guard);
    report.applied = wasApplied(state);
    const profiles = listInstalledProfiles(dshHome);
    report.profiles = profiles.map(p => p.name);
    const cleanup = collectCleanupDirs(profiles, dshHome);

    step = "还原宿主";
    report.patches = await core.revertAll(state.ai_base, {verifyRestore:true, dshHome, surface:state.surface});
    for (const [file, error] of report.patches.errors) report.errors.push(file + " · " + error);
    if (report.errors.length) return report;
    step = "还原启动器";
    report.shim = await core.revertAllShims();
    report.errors.push(...operationErrors(report.shim, step));
    step = "还原启动辅助文件";
    report.flash = core.revertCmdFlash(state.ai_base, dshHome);
    report.errors.push(...operationErrors(report.flash, step));
    if (report.errors.length) return report;
    report.reverted = report.applied;

    step = "还原规则";
    report.rules = await resetRules(dshHome);
    step = "移除提示词";
    report.override = await removeOverride(dshHome);
    step = "清除授权";
    report.drillGrantCleared = clearDrillGrant(dshHome);
    step = "注销插件";
    const unreg = unregisterProfiles(profiles, dshHome);
    report.stripped = unreg.stripped;
    report.errors.push(...unreg.errors.map(x => `${x.profile}: ${x.error}`));
    if (report.errors.length) return report;
    report.cleanup = cleanup;
    report.ok = true;
    report.needRestart = true;
  } catch (e) {
    report.errors.push(step + " · " + (e.message || e));
  }
  return report;
}

export function scheduleCleanupRestart(opts = {}) {
  hostctl.scheduleCleanupRestart(opts);
}

/** CLI has no restart helper to consume the cleanup plan. Complete it directly. */
export async function finishUninstallCleanup(report) {
  if (!report.ok || report.errors.length) {
    report.ok = false;
    return report;
  }
  report.cleaned = [];
  for (const dir of report.cleanup || []) {
    try {
      await removeTreeNoFollow(dir, { maxRetries: 8, retryDelay: 120 });
      report.cleaned.push(dir);
    } catch (e) {
      report.errors.push(`cleanup ${dir}: ${e.message || e}`);
    }
  }
  report.ok = report.errors.length === 0;
  return report;
}
