import {hasDesktopIdentity} from "./desktop-identity.js";
import {runtimeProfileContext} from "./instance.js";
import path from "node:path";
import fs from "node:fs";

/** 当前已接线的宿主面：Web/CLI、Desktop 与 dsh-tui。 */
export const SURFACES = Object.freeze(["web", "desktop", "gui", "tui"]);

function norm(value) {
  return String(value || "").trim().toLowerCase();
}

function slash(value) {
  return String(value || "").replace(/\\/g, "/").toLowerCase();
}

export function pathLooksDesktop(p) {
  const n = slash(p);
  if (!n) return false;
  // 安装目录可能叫 "DeepSeek Harness" / "deepseek-harness" / "DeepseekHarnessDesktop"。
  // 源码仓库也常带 deepseek-harness 名字，所以还要带 resources/、exe、.app/ 才算桌面安装。
  const harnessDir =
    n.includes("/deepseek harness/") ||
    n.includes("/deepseek-harness/") ||
    n.includes("/deepseekharness") ||
    /\/deepseek[\s._-]*harness/.test(n);
  return (
    n.includes("/dsh desktop/") ||
    n.includes("/dsh desktop.app/") ||
    n.includes("/dsh next/") ||
    /\/dsh[\s._-]*next\.exe$/i.test(n) ||
    n.includes("dsh-desktop") ||
    n.includes("dsh-plugin-desktop") ||
    n.includes("/deepseek harness.app/") ||
    (harnessDir && (n.includes("/resources/") || n.includes("/contents/resources/") || n.endsWith("/resources"))) ||
    /\/dsh desktop\.exe$/i.test(n) ||
    /\/deepseek[\s._-]*harness\.exe$/i.test(n) ||
    n.endsWith("/host-process-entry.js") ||
    n.endsWith("/desktop-cli.js")
  );
}

function inferResourcesFromExec(execPath) {
  if (!execPath) return "";
  try {
    const norm = path.normalize(execPath);
    const slashPath = norm.replace(/\\/g, "/").toLowerCase();
    if (slashPath.includes("/contents/macos/")) {
      const macosDir = path.dirname(norm);
      const res = path.resolve(macosDir, "../Resources");
      if (fs.existsSync(res)) return res;
    }
    const res = path.join(path.dirname(norm), "resources");
    if (fs.existsSync(res)) return res;
  } catch {}
  return "";
}

function resourcesLookLikeDesktopInstall(resourcesPath) {
  return hasDesktopIdentity(resourcesPath);
}

export function isDesktopSurface(input = {}) {
  const env = input.env ?? process.env;
  const forced = norm(env.DSH_SURFACE);
  if (forced === "desktop") return true;
  if (forced && SURFACES.includes(forced)) return false;
  const execPath = input.execPath ?? process.execPath;
  const resourcesPath = input.resourcesPath ?? (input.execPath !== undefined ? inferResourcesFromExec(execPath) : process.resourcesPath ?? inferResourcesFromExec(execPath));
  return resourcesLookLikeDesktopInstall(resourcesPath);
}

function forcedSurface(env) {
  const forced = norm(env.DSH_SURFACE);
  return SURFACES.includes(forced) ? forced : "";
}

function profileFlag(argv = []) {
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--profile" && typeof argv[i + 1] === "string") return argv[i + 1];
    if (typeof argv[i] === "string" && argv[i].startsWith("--profile=")) return argv[i].slice(10);
  }
  return "";
}

export function isTuiSurface(input = {}) {
  const env = input.env ?? process.env;
  if (String(env.DSH_TUI_PROFILE || "").trim()) return true;
  if (/^dsh-tui$/i.test(String(env.DSH_PROFILE || "").trim())) return true;
  if (runtimeProfileContext()?.tui) return true;
  return /^dsh-tui$/i.test(profileFlag(input.argv ?? process.argv));
}

export function detectSurface(input = {}) {
  const env = input.env ?? process.env;
  const forced = forcedSurface(env);
  if (forced) return forced;
  if (isDesktopSurface(input)) return "desktop";
  if (isTuiSurface(input)) return "tui";
  return "web";
}

export function adapterFor(kind) {
  return kind === "desktop" ? "desktop" : kind === "tui" ? "tui" : "web";
}
