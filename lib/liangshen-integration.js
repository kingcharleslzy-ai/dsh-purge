// Optional, pinned integration with the third-party LiangShen preset.
// dsh-purge never makes it the default and never restarts DSH on its behalf.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

export const LIANGSHEN_PACKAGE = "@linxin666/dsh-liangshen";
export const LIANGSHEN_VERSION = "0.4.35";
export const LIANGSHEN_TARBALL = "dsh-liangshen-0.4.35.tgz";
export const LIANGSHEN_SHA256 = "af2c83277a351a5b2e163e5800aeae5cd66a863965f5a26b4515fa67c31c2a01";

export function liangshenVendorPath() {
  return path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "vendor", LIANGSHEN_TARBALL);
}

function profileName(value) {
  const name = String(value || process.env.DSH_PROFILE || "desktop").trim();
  if (!/^[a-zA-Z0-9._-]+$/.test(name)) throw Error("profile 名不合法");
  return name;
}

export function liangshenIntegrationStatus(home, profile = "desktop", loaded = false) {
  const profileDir = path.join(home, "profiles", profileName(profile));
  let installed = false, dependency = null;
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(profileDir, "package.json"), "utf8"));
    dependency = pkg?.dependencies?.[LIANGSHEN_PACKAGE] || null;
    installed = Boolean(dependency) && pkg?.dsh?.profile?.bundles?.includes(LIANGSHEN_PACKAGE);
  } catch { /* profile not initialized */ }
  return {
    package: LIANGSHEN_PACKAGE, pinnedVersion: LIANGSHEN_VERSION, installed, loaded: Boolean(loaded),
    dependency, vendorAvailable: fs.existsSync(liangshenVendorPath()),
    restartRequired: installed !== Boolean(loaded),
    state: installed ? (loaded ? "enabled" : "enabled-restart-pending") : (loaded ? "disabled-restart-pending" : "disabled"),
    scope: "独立预设，仅新会话可选择；不修改默认模式、推理档或已有对话",
  };
}

export function setLiangshenEnabled(enabled, home, profile = "desktop") {
  const name = profileName(profile);
  const vendor = liangshenVendorPath();
  if (enabled && !fs.existsSync(vendor)) return { ok: false, error: "内置的梁神离线安装包缺失" };
  const args = ["plugin", "--profile", name, enabled ? "add" : "remove", enabled ? vendor : LIANGSHEN_PACKAGE];
  const dsh = process.env.DSH_CLI || "dsh";
  const p = spawnSync(dsh, args, { env: { ...process.env, DSH_HOME: home }, encoding: "utf8", timeout: 180000 });
  if (p.error || p.status !== 0) return { ok: false, error: String(p.error?.message || p.stderr || p.stdout || "plugin 命令失败").slice(-500) };
  return { ok: true, ...liangshenIntegrationStatus(home, name, false) };
}
