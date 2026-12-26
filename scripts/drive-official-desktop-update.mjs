// Invoked by check-official-desktop-update.ps1 using the disposable installation's Electron binary.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { NEW_TOOL_PATCHES } from "../lib/patches/new-tools.mjs";
import { applyReplacementsToText } from "../lib/core/verify.mjs";

if (process.env.RUNNER_ENVIRONMENT !== "github-hosted" || process.env.RUNNER_OS !== "Windows") {
  throw new Error("This installer test requires a disposable Windows runner");
}
// Restrict only this disposable desktop and its children. Check the effective
// Windows PowerShell policy, including any higher-priority machine policy.
process.env.PSExecutionPolicyPreference = "Restricted";
const powershell = path.join(process.env.SystemRoot, "System32/WindowsPowerShell/v1.0/powershell.exe");
const flags = ["-NoProfile", "-NonInteractive", "-Command"];
// The runner's pwsh modules cannot be loaded by Windows PowerShell 5.1.
const policy = execFileSync(powershell, [...flags, "Get-ExecutionPolicy"], {
  encoding: "utf8", env: {...process.env, PSModulePath:path.join(path.dirname(powershell), "Modules")},
}).trim();
if (policy !== "Restricted") throw new Error("Expected Restricted, got " + policy);
const [home, rc, installer, scenario] = process.argv.slice(2);
const version = "0.2.2-rc." + rc;
const disk = createRequire(import.meta.url)("original-fs");
const resources = path.join(path.dirname(process.execPath), "resources");
let shell;
const unpacked = path.join(resources, "app", "lib", "main.js");
if (disk.existsSync(unpacked)) {
  shell = disk.readFileSync(unpacked, "utf8");
} else {
  const archive = disk.readFileSync(path.join(resources, "app.asar"));
  const manifest = JSON.parse(archive.subarray(16, 16 + archive.readUInt32LE(12)));
  const entry = manifest.files.lib.files["main.js"];
  const start = 8 + archive.readUInt32LE(4) + Number(entry.offset);
  shell = archive.subarray(start, start + entry.size).toString("utf8");
}
const result = applyReplacementsToText(shell, NEW_TOOL_PATCHES.find(p => p.id === 45));
if (!result.changed || result.hitMismatch) throw new Error("Unsupported official update coordinator");
const match = /^var DesktopUpdateCoordinator = (class \{[\s\S]*?^\});/m.exec(result.text);
if (!match) throw new Error("Missing desktop update coordinator");
const pkgName = rc === "1" ? "dsh-purge" : "dsh-purge-community";
const lib = path.join(home, "profiles", "desktop", "node_modules", pkgName, "lib");
fs.mkdirSync(lib, { recursive: true });
// Stage the actual module tree. The update coordinator also validates the
// unpacked runtime layout before either installer handoff.
fs.copyFileSync(new URL("../package.json", import.meta.url), path.join(lib, "../package.json"));
fs.cpSync(new URL("../lib/", import.meta.url), lib, {recursive:true});
process.env.DSH_HOME = home;
let quit = false;
const app = {quit() { quit = true; }};
const Coordinator = new Function("join", "homedir", "existsSync", "app", "DesktopUpdatePreparationError",
  "return " + match[1])(path.join, os.homedir, fs.existsSync, app, class extends Error {});
const owner = Object.create(Coordinator.prototype);
if (Object.getOwnPropertyDescriptor(Coordinator.prototype, "candidate")) {
  Object.assign(owner, {generation: 0, switching: 0, release: {kind: "downloaded", version}});
} else {
  Object.assign(owner, {downloaded: true, candidate: version});
}
const { createHash } = await import("node:crypto");
const hash = createHash("sha512").update(fs.readFileSync(installer)).digest("base64");
Object.assign(owner, {
  beforeRestart: async () => true, publish() {}, current: {phase:"ready",version},
  updater: {installerPath:installer, downloadedUpdateHelper:{
    file: installer, versionInfo: {version}, fileInfo:{info:{sha512:hash}}
  }},
});
const state = await owner.install(version);
if (!quit || state.phase !== "installing") throw new Error(state.message || "Host did not authorize a normal exit");
if (scenario === "no-confirmation") {
  // Withdraw the acknowledgement while the verified worker still waits for this PID.
  const logs = path.join(home, "logs", "official-installer");
  const updates = disk.readdirSync(logs);
  if (updates.length !== 1) throw new Error("Expected one handoff");
  disk.unlinkSync(path.join(logs, updates[0], "result.jsonl.confirmed"));
  // Request access only. Never write, rename or delete the signed installer.
  execFileSync(powershell, [...flags, `
    $ErrorActionPreference = 'Stop'
    foreach ($access in 'WriteData', 'Delete') {
      $rights = [Security.AccessControl.FileSystemRights]$access
      try {
        [IO.FileStream]::new($env:QA_INSTALLER, [IO.FileMode]::Open, $rights, [IO.FileShare]'ReadWrite, Delete', 4096, [IO.FileOptions]::None).Dispose()
        throw "Installer allowed $access while waiting for desktop exit"
      } catch [IO.IOException] {
        if (($_.Exception.GetBaseException().HResult -band 0xffff) -ne 32) { throw } # ERROR_SHARING_VIOLATION
      }
    }
    exit 0
  `], {env:{...process.env, QA_INSTALLER:installer}});
}
if (["late-junction", "late-backup"].includes(scenario)) {
  // The verified worker has acknowledged the handoff but is still waiting for
  // this process to exit. Reproduce a layout change during that wait.
  const cache = path.join(home, "simulated-cache");
  const link = scenario === "late-backup"
    ? path.join(resources, "app.dshpurge-prev-1797000000000", "runtime")
    : path.join(resources, "runtime", "purge-qa-late", "dependencies", "pnpm");
  disk.mkdirSync(cache);
  disk.writeFileSync(path.join(cache, "sentinel"), "keep");
  disk.mkdirSync(path.dirname(link), {recursive:true});
  disk.symlinkSync(cache, link, "junction");
}
