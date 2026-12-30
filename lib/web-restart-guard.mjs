import path from "node:path";

// dsh-ohos v0.2.10 creates a supervised Node worker, then runs this exact
// local Web CLI. Neither a platform name nor an arbitrary worker is enough.
export function supervisedCoreId() {
  if (process.platform !== "openharmony") return undefined;
  const worker = process.getBuiltinModule?.("worker_threads");
  const home = process.env.HOME || process.env.DSH_HOME;
  if (!home || !path.isAbsolute(home) || worker?.isMainThread !== false || !worker.parentPort ||
      !(process.env.NODE_BRIDGE_READONLY_ROOT || process.env.DSH_RESFILE)) return undefined;
  const root = process.env.DSH_ROOT || path.join(home, "payload", "dsh");
  const entry = path.join(root, "lib", "bin.js");
  const args = [entry, "--profile", "web", "--port", process.env.DSH_PORT || "3081",
    "--host", "127.0.0.1", "--no-open"];
  if (process.argv.length !== args.length + 1 || !args.every((arg, i) => process.argv[i + 1] === arg)) return undefined;
  return Number.isSafeInteger(worker.threadId) && worker.threadId > 0 ? worker.threadId : undefined;
}

// DSH exposes the live agent registry on the current host. A long-running tool
// can leave session files untouched for minutes. Never infer idleness from disk.
export function webRestartDeferral(ctx) {
  if (process.platform === "openharmony" && !supervisedCoreId()) return {
    ok:false, restarting:false, deferred:true, reason:"unverified-supervisor",
    error:"无法确认当前核心由 dsh-ohos 托管，已取消自动重启。请在应用内手动重启核心。",
  };
  const unavailable = {
    ok: false, restarting: false, deferred: true, reason: "turn-status-unavailable",
    error: "无法确认当前 DSH Web 会话是否空闲，已取消重启。请确认任务完成后手动重启。",
  };
  try {
    const registry = typeof ctx?.get === "function" ? ctx.get("agents") : ctx?.agents;
    const agents = registry?.list?.();
    if (!Array.isArray(agents)) {
      // Unsupported async implementations must not leave unhandled rejections.
      if (typeof agents?.then === "function") Promise.resolve(agents).catch(() => {});
      return unavailable;
    }
    for (const agent of agents) {
      const status = agent?.status;
      if (status === "running") {
        return {
          ok: false, restarting: false, deferred: true, reason: "turn-in-flight",
          error: "DSH Web 仍有会话正在执行任务，已取消重启。请等任务完成后再点重启。",
        };
      }
      if (status !== "idle") return unavailable;
    }
    return null;
  } catch {
    return unavailable;
  }
}
