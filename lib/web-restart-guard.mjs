// DSH exposes the live agent registry on the current host. A long-running tool
// can leave session files untouched for minutes. Never infer idleness from disk.
export function webRestartDeferral(ctx) {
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
