// A running 1.7.33 host may have cached the unversioned module before the plugin update.
import { prepareWindowsUpgrade } from "./desktop-runtime.mjs?guard=280-1";
import { spawn } from "node:child_process";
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

// The launcher can stop before the worker even creates its first record.
// Do not send users to a nonexistent log or infer the policy from exit code 1.
export function handoffError(reason, log, launcher, script) {
  verifyUpdateHelpers([launcher, script]);
  try {
    const info = fs.lstatSync(log);
    if (!info.isFile()) throw Error("非普通文件");
    if (info.size) return new Error(reason + "。请查看交接日志 " + log);
  } catch (error) {
    if (error.code !== "ENOENT") return new Error(reason + "。交接日志无法读取 " + log + "。原始错误 " + error.message, {cause:error});
  }
  return new Error(reason + "。交接助手尚未写入日志，未确认退出 DSH。请核对 Windows 脚本执行策略和安全软件记录，或使用同版本官方签名安装器手动更新。助手文件 " + launcher + " 和 " + script);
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
  prepareWindowsUpgrade(path.join(path.dirname(exe), "resources"));
  if (download.packageFile || download.downloadedFileInfo?.isAdminRightsRequired) {
    // The vendor updater owns split packages and elevation.
    owner.updater.quitAndInstall(true, false);
    return false;
  }
  const logDir = path.join(home, "logs", "official-installer");
  fs.mkdirSync(logDir, { recursive: true });
  const log = path.join(fs.mkdtempSync(path.join(logDir, "update-")), "result.jsonl");
  const script = fileURLToPath(new URL("./official-installer.ps1", import.meta.url));
  const shell = path.join(process.env.SystemRoot, "System32", "wscript.exe");
  const launcher = fileURLToPath(new URL("./official-installer-launch.jsw", import.meta.url));
  verifyUpdateHelpers([launcher, script]);
  const child = spawn(shell, ["//B", "//nologo", "//E:JScript", launcher], {
    cwd: os.tmpdir(), windowsHide: true, detached: true, stdio: "ignore",
    env: { ...process.env, DSH_UPDATE_WORKER: script, DSH_UPDATE_EXE: exe, DSH_UPDATE_FILE: installer,
      DSH_UPDATE_VERSION: version, DSH_UPDATE_HASH: sha512, DSH_UPDATE_LOG: log, DSH_UPDATE_PARENT: String(process.pid) },
  });
  let launchError;
  child.once("error", error => { launchError = error; });
  child.unref();
  const deadline = Date.now() + 120000;
  while (Date.now() < deadline) {
    if (launchError) throw launchError;
    if (fs.existsSync(log)) {
      const content = fs.readFileSync(log, "utf8");
      // Only complete records are published to the coordinator.
      const last = content.split(/\r?\n/).slice(0, -1).at(-1);
      if (last) {
        const state = JSON.parse(last);
        if (state.phase === "failed") throw new Error(state.detail + " (" + log + ")");
        if (state.phase === "waiting-for-exit") {
          fs.writeFileSync(log + ".confirmed", "", {flag: "wx"});
          return true;
        }
      }
    }
    if (child.exitCode !== null || child.signalCode) {
      throw handoffError(`官方安装器交接助手提前退出（${child.exitCode ?? child.signalCode}）`, log, launcher, script);
    }
    await delay(150);
  }
  throw handoffError("官方安装器交接超时", log, launcher, script);
}
