import {
  scheduleWindowsAsarHandoff,
  readWindowsAsarHandoff,
} from "./windows-asar-handoff.js";
import {
  scheduleMacAsarHandoff,
  readMacAsarHandoff,
} from "./macos-asar-handoff.js";
export function scheduleDesktopHandoff(target, platform = process.platform) {
  if (platform === "darwin") return scheduleMacAsarHandoff(target);
  if (platform === "win32") return scheduleWindowsAsarHandoff(target);
  throw Error("Manual desktop handoff is not supported on this platform.");
}
export function readDesktopHandoff(asar, platform = process.platform) {
  if (platform === "darwin") return readMacAsarHandoff(asar);
  try {
    return readWindowsAsarHandoff(asar, { strict: true });
  } catch (error) {
    return { phase: "unreadable", detail: String(error.message || error) };
  }
}
