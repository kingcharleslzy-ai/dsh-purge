import path from "node:path";
import {diskFs} from "./extract-asar.js";

// A package manager can alias the *installation* directory (Scoop's current).
// Never equate installations by version or by the name of the executable.
// Resolve disk paths only up to resources, never virtual entries inside ASAR.
export function physicalResources(directory, io = diskFs()) {
  if (!path.isAbsolute(directory) || path.basename(directory).toLowerCase() !== "resources" ||
      !io.lstatSync(directory).isDirectory()) {
    throw Error("桌面资源路径不是独立目录 " + directory);
  }
  return io.realpathSync(directory);
}

export function windowsDesktopPaths(directory, exe, io = diskFs()) {
  const resources = physicalResources(directory, io);
  if (!path.isAbsolute(exe) || !io.lstatSync(exe).isFile()) throw Error("桌面程序路径无效 " + exe);
  const physicalExe = io.realpathSync(exe);
  if (path.relative(resources, path.join(path.dirname(physicalExe), "resources"))) {
    throw Error("当前桌面与所选目标不一致，已停止。请核对桌面程序和资源目录 " + physicalExe + " / " + resources);
  }
  return {resources, exe:physicalExe};
}
