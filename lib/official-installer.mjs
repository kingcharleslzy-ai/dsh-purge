// A running 1.7.33 host may have cached the unversioned module before the plugin update.
import { prepareWindowsUpgrade } from "./desktop-runtime.mjs?guard=280-1";
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";

// Missing/quarantined update components must stop the handoff before quit.
export function verifyUpdateHelpers(files) {
  for (const file of files) {
    try {
      const stat = fs.lstatSync(file);
      if (!stat.isFile() || !stat.size) throw Error("empty or non-regular file");
      fs.accessSync(file, fs.constants.R_OK);
    } catch (cause) {
      throw Error("官方更新组件缺失或不可读 " + file + "。已停止交接，请核对插件完整性及安全软件的隔离记录。原始错误 " + cause.message, {cause});
    }
  }
}

// Git and source ZIPs retain the marker. npm pack excludes it even when
// lifecycle scripts are disabled. A null digest alone cannot identify source.
export function installerWorker(dir, {handoff = false} = {}) {
  const manifest = path.join(dir, "official-installer.json");
  verifyUpdateHelpers([manifest]);
  const worker = path.join(dir, "official-installer.exe");
  let sha256, protocol;
  try {
    ({sha256, handoff:protocol} = JSON.parse(fs.readFileSync(manifest, "utf8")));
  } catch (cause) {
    throw Error("官方更新助手清单读取失败，已停止交接 " + manifest + "。" + cause.message, {cause});
  }
  if (sha256 === null) {
    if (fs.lstatSync(worker, {throwIfNoEntry:false})) {
      throw Error("官方更新助手存在但清单缺少 SHA256，已停止交接 " + manifest);
    }
    const marker = path.join(dir, "official-installer.source");
    if (!fs.lstatSync(marker, {throwIfNoEntry:false})?.isFile() ||
        fs.readFileSync(marker, "utf8").trim() !== "unbuilt-source") {
      throw Error("发行包缺少独立更新助手 " + worker + " 和有效的 SHA256 清单。已停止交接，请安装包含助手的完整发行包。");
    }
    if (handoff) return null; // Explicitly marked, unbuilt Git source only.
    const launcher = path.join(dir, "official-installer-launch.jsw");
    const script = path.join(dir, "official-installer.ps1");
    verifyUpdateHelpers([launcher, script]);
    return {
      command: path.join(process.env.SystemRoot, "System32", "wscript.exe"),
      args: ["//B", "//nologo", "//E:JScript", launcher],
      files: [launcher, script], env: {DSH_UPDATE_WORKER: script},
    };
  }
  if (typeof sha256 !== "string" || !/^[a-f0-9]{64}$/.test(sha256)) {
    throw Error("官方更新助手清单 SHA256 无效，已停止交接 " + manifest);
  }
  verifyUpdateHelpers([worker]);
  if (createHash("sha256").update(fs.readFileSync(worker)).digest("hex") !== sha256) {
    throw Error("官方更新交接助手 SHA256 不匹配，已停止交接。请核对插件完整性。" + worker);
  }
  if (handoff && protocol !== 1) throw Error("换包助手与插件版本不匹配，已停止交接。请重新安装完整发行包。");
  return {command: worker, args: [], files: [worker, manifest], env: {}};
}

// The launcher can stop before the worker even creates its first record.
// Do not send users to a nonexistent log or infer the policy from exit code 1.
export function handoffError(reason, log, launcher, component) {
  verifyUpdateHelpers([launcher, component]);
  try {
    const info = fs.lstatSync(log);
    if (!info.isFile()) throw Error("非普通文件");
    if (info.size) return new Error(reason + "。请查看交接日志 " + log);
  } catch (error) {
    if (error.code !== "ENOENT") return new Error(reason + "。交接日志无法读取 " + log + "。原始错误 " + error.message, {cause:error});
  }
  const policy = launcher.endsWith(".exe") ? "应用控制策略" : "脚本执行策略";
  return new Error(reason + "。交接助手尚未写入日志，未确认退出 DSH。请核对 Windows " + policy + "和安全软件记录，或使用同版本官方签名安装器手动更新。助手文件 " + launcher + " 和 " + component);
}

// All executable and release metadata come from the update that the host confirmed.
export async function handoffOfficialInstaller(owner, exe, home) {
  const download = owner.updater.downloadedUpdateHelper;
  const version = owner.candidate;
  const installer = owner.updater.installerPath;
  const sha512 = download?.fileInfo?.info?.sha512;
  if (!installer || !path.isAbsolute(installer) || download?.file !== installer ||
      !version || download.versionInfo?.version !== version || !/^[A-Za-z0-9+/]{86}==$/.test(sha512 ?? "")) {
    throw new Error("官方更新器缺少已确认的安装包、版本或 SHA512。请重新检查并下载更新。");
  }
  // Validate the package before prepareWindowsUpgrade can detach runtime links.
  const useVendor = download.packageFile || download.downloadedFileInfo?.isAdminRightsRequired;
  const worker = useVendor ? null : installerWorker(fileURLToPath(new URL(".", import.meta.url)));
  const resources = path.join(path.dirname(exe), "resources");
  if (useVendor) {
    prepareWindowsUpgrade(resources);
    // The vendor updater owns split packages and elevation.
    owner.updater.quitAndInstall(true, false);
    return false;
  }
  // Both workers keep the installer open and check its hash and publisher
  // before waiting-for-exit. Pin the source now, but leave the CLI untouched
  // until that acknowledgement. Without .confirmed neither worker may install.
  const {windowsDesktopPaths} = await import("./windows-runtime-paths.mjs");
  const {exe:physicalExe, resources:physicalResources} = windowsDesktopPaths(resources,exe);
  const logDir = path.join(home, "logs", "official-installer");
  fs.mkdirSync(logDir, { recursive: true });
  const log = path.join(fs.mkdtempSync(path.join(logDir, "update-")), "result.jsonl");
  const child = spawn(worker.command, worker.args, {
    cwd: os.tmpdir(), windowsHide: true, detached: true, stdio: "ignore",
    env: { ...process.env, ...worker.env, DSH_UPDATE_EXE: physicalExe, DSH_UPDATE_FILE: installer,
      DSH_UPDATE_VERSION: version, DSH_UPDATE_HASH: sha512, DSH_UPDATE_LOG: log, DSH_UPDATE_PARENT: String(process.pid) },
  });
  let launchError;
  child.once("error", error => { launchError = error; });
  child.unref();
  const deadline = Date.now() + 120000;
  while (Date.now() < deadline) {
    if (launchError) throw handoffError(launchError.message, log, ...worker.files);
    if (fs.existsSync(log)) {
      const content = fs.readFileSync(log, "utf8");
      // Only complete records are published to the coordinator.
      const last = content.split(/\r?\n/).slice(0, -1).at(-1);
      if (last) {
        const state = JSON.parse(last);
        if (state.phase === "failed") throw new Error(state.detail + " (" + log + ")");
        if (state.phase === "waiting-for-exit" && child.exitCode === null && !child.signalCode) {
          if (state.expected !== version) throw Error("助手确认的目标版本不一致，已停止交接。请查看交接日志 " + log);
          const current = windowsDesktopPaths(resources,exe);
          if (path.relative(physicalExe,current.exe) || path.relative(physicalResources,current.resources))
            throw Error("等待安装器时 DSH 目录已变化，已停止升级。");
          prepareWindowsUpgrade(physicalResources);
          fs.writeFileSync(log + ".confirmed", "", {flag: "wx"});
          return true;
        }
      }
    }
    if (child.exitCode !== null || child.signalCode) {
      throw handoffError(`官方安装器交接助手提前退出（${child.exitCode ?? child.signalCode}）`, log, ...worker.files);
    }
    await delay(150);
  }
  throw handoffError("官方安装器交接超时", log, ...worker.files);
}
