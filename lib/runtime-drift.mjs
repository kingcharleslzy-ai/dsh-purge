// The loaded module can remain in pnpm's *old* store after a profile upgrade.
// Always inspect the active profile link, including legacy package aliases.
import fs from "node:fs";
import path from "node:path";
import { runtimeHome } from "./runtime-home.mjs";
import { installedVersion, localVersion, pluginRoot, runningVersion } from "./update.js";
import { bundledWebEntry } from "./instance.js?profile=641";

export function activeProfileDir(ctx) {
  try { return ctx?.get?.("profileContext")?.dir; }
  catch { return undefined; } // Older hosts can throw for an unknown service.
}

// All apply paths, including an automatic reapply and restart preparation,
// must reject writes to the enclosing desktop from its bundled Web CLI.
export function hostWriteError(ctx, targetHome) {
  const running = runningVersion();
  try {
    if (bundledWebEntry()) return Error("当前 profile 为 web，已阻止向桌面安装写入。请在对应桌面实例中操作。");
    const home = runtimeHome(ctx);
    if (targetHome && path.relative(home, targetHome) &&
        path.relative(fs.realpathSync(home), fs.realpathSync(targetHome)))
      throw Error("当前实例与宿主的 DSH_HOME 不一致，请核对启动入口。");
    const profile = activeProfileDir(ctx);
    // A standalone source checkout may have no managed install at all.
    // Never substitute its version for a missing or damaged registered package.
    const source = !pluginRoot().split(path.sep).includes("node_modules");
    let installed;
    if (source && !profile && !process.env.DSH_PROFILE && !process.env.PURGE_PROFILE_DIR &&
        !fs.statSync(path.join(home, "profiles"), {throwIfNoEntry:false})) {
      installed = localVersion();
    } else {
      try { installed = installedVersion(home, profile); }
      catch (error) {
        if (!source || !error.unregistered) throw error;
        installed = localVersion();
      }
    }
    if (!running || !installed) throw Error("插件版本信息缺失。");
    if (running === installed) return null;
    return Object.assign(Error(`当前进程运行的是 Purge ${running}，当前实例已安装 ${installed}。请完全退出并重新启动 DSH 后再应用。`), { restart_required:true });
  } catch (error) {
    return Error("无法核实当前实例的插件版本，已停止应用。" + error.message, {cause:error});
  }
}
