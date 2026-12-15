import { desktopResourcesForHost, resolveProfile } from "./instance.js";
import { detectSurface } from "./surface.js";

// A bundled CLI may run a Web session in an Electron process. Resolve the
// same profile as Maintenance before desktop cleanup, extraction or backup.
export function manualApplyProfileError(state, options = {}) {
  const caller = detectSurface(options);
  const desktop = state.surface === "desktop" || desktopResourcesForHost(state.ai_base);
  if (!desktop && caller !== "desktop") return "";
  if (state.surface === "web" && caller === "desktop")
    return "桌面进程与 Web 目标不一致，已停止应用。请核对宿主入口。";
  if (caller !== "desktop")
    return "当前进程不是桌面宿主，已阻止向桌面安装写入。请在对应的桌面实例中操作。";
  let profile;
  try {
    profile = resolveProfile(state.dsh_home, options);
  } catch (error) {
    return "未能确认桌面应用目标，未写入桌面安装。" + error.message;
  }
  if (/^(web|tui|dsh-tui|headless)$/i.test(profile.name))
    return "当前 profile 为 " + profile.name + "，已阻止向桌面安装写入。请核对启动入口和 DSH_PROFILE。";
  return "";
}
