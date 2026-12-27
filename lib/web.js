import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import * as core from "./core.js";
import { webRestartDeferral } from "./web-restart-guard.mjs?supervisor=638";

export function restartNote() {
  return "正在重启 dsh web…";
}

export function portFromRequest(request) {
  const host = String(request?.headers?.host || "");
  const m = host.match(/:(\d+)$/);
  if (m) return Number(m[1]);
  return Number(process.env.PORT) || 3080;
}

export function hostFromRequest(request) {
  const hostHeader = String(request?.headers?.host || "127.0.0.1");
  return hostHeader.replace(/:\d+$/, "") || "127.0.0.1";
}

export function restartArgv({
  argv = process.argv,
  findBinRoot = core.findDshBinRoot,
} = {}) {
  const root = findBinRoot();
  const binJs = root ? path.join(root, "lib", "bin.js") : null;
  if (binJs && fs.existsSync(binJs)) {
    const rest = argv.slice(2).filter((arg) => arg !== "--no-open");
    const hasProfile = rest.some(arg => arg === "--profile" || arg.startsWith("--profile="))
      || /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(rest[0] || "");
    if (!hasProfile) {
      const port = Number(process.env.PORT) || 3080;
      rest.unshift("web", "--port", String(port));
    }
    rest.push("--no-open");
    return [binJs, ...rest];
  }
  const next = argv.slice(1).filter((arg) => arg !== "--no-open");
  if (next[0] && /\.(cmd|bat)$/i.test(next[0])) {
    const dir = path.dirname(next[0]);
    const candidates = [
      path.resolve(dir, "node_modules", "@deepseek-ai", "dsh", "lib", "bin.js"),
      path.resolve(dir, "..", "node_modules", "@deepseek-ai", "dsh", "lib", "bin.js"),
    ];
    const hit = candidates.find((p) => fs.existsSync(p));
    if (hit) next[0] = hit;
  }
  next.push("--no-open");
  return next;
}

function spawnRestartHelper(helper, payload, exitAfter = 250) {
  try {
    core.silenceCmdFlash();
  } catch {}
  const child = spawn(process.execPath, [helper], {
    detached: true,
    stdio: "ignore",
    windowsHide: true,
    shell: false,
    env: {
      ...core.envForDetachedSpawn(),
      DSH_PURGE_RESTART: JSON.stringify(payload),
    },
  });
  child.once("error", error => console.error("[dsh-purge] 重启助手启动失败", error));
  child.once("spawn", () => {
    if (exitAfter) setTimeout(() => process.exit(0), exitAfter);
    else process.exit(0);
  });
  child.unref();
}

/**
 * @param {object} [request]
 * @param {unknown} [ctx]
 * @param {{ openBrowser?: boolean }} [options]
 * settle / 自愈重启传 request=null → 默认不弹浏览器，避免关窗后仍被反复拉起新窗口（#59/#61）。
 */
export function scheduleRestart(request, ctx, options = {}) {
  const embedded = process.platform === "openharmony";
  const check = () => !embedded && ctx == null && !request ? null : webRestartDeferral(ctx);
  const deferred = check();
  if (deferred) return deferred;
  const openBrowser = options.openBrowser ?? (request != null);
  const helper = fileURLToPath(new URL("./restart-web.js", import.meta.url));
  const spawnHelper = options.spawnHelper || spawnRestartHelper;
  const payload = embedded ? null : {
    kind: "web",
    execPath: process.execPath,
    argv: restartArgv(),
    cwd: process.cwd(),
    host: hostFromRequest(request),
    port: portFromRequest(request),
    pid: process.pid,
    openBrowser: openBrowser !== false,
  };
  if (ctx) {
    // Let the HTTP response flush. A turn can start during this interval.
    // Check again before creating any detached helper or exiting this process.
    const schedule = () => setTimeout(() => {
      const blocked = check();
      if (blocked) {
        console.warn("[dsh-purge]", blocked.error);
        return;
      }
      try {
        // The supervisor restarts this worker only. Never exit the main
        // thread or use this path in the detached cleanup helper.
        if (embedded) return process.exit(0);
        spawnHelper(helper, payload, 0);
      } catch (error) {
        console.error("[dsh-purge] 重启助手启动失败", error);
      }
    }, 250);
    if (embedded && options.response && !options.response.writableFinished)
      options.response.once("finish", schedule);
    else schedule();
  } else {
    spawnHelper(helper, payload);
  }
  return { restarting: true };
}

export function scheduleCleanupRestart({ request, restartArgv: argv, cleanup = [] } = {}) {
  if (process.platform === "openharmony") throw Error("此宿主无法运行独立卸载助手，请先完成清理。");
  const src = fileURLToPath(new URL("./uninstall-restart.js", import.meta.url));
  const dest = path.join(os.tmpdir(), `dsh-purge-uninst-${process.pid}.mjs`);
  fs.copyFileSync(src, dest);
  spawnRestartHelper(dest, {
    kind: "web",
    execPath: process.execPath,
    argv: argv || restartArgv(),
    cwd: process.cwd(),
    host: hostFromRequest(request),
    port: portFromRequest(request),
    cleanup,
    helper: dest,
    openBrowser: request != null,
  }, 400);
}
