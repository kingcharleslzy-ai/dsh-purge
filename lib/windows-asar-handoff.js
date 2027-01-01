// Windows cannot replace an archive held by Electron. Never exit/kill the host
// on a timer: keep a verifiable helper waiting for the user's full quit.
import os from "node:os";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { installerWorker } from "./official-installer.mjs?archive=1";
import path from "node:path";
import { createHash, randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { diskFs, hostFs as fs } from "./extract-asar.js";
import { atomicWriteSync } from "./atomic-writers.js";
import { resolveDesktopEntry } from "./desktop-entry.js";

/**
 * Pick the shell that runs the source-launcher broker.
 *
 * On hosts where security software blocks WMI-launched Windows PowerShell 5.1
 * ("system process starts a script host"), Win32_Process.Create returns 0 with
 * a pid but the child exits before running any script. PowerShell 7 started
 * through cmd.exe behind WMI is not blocked there, so prefer an installed
 * pwsh.exe and fall back to powershell.exe only when there is none.
 */
export function resolvePowerShellCli(env = process.env) {
  const candidates = [];
  const explicit = String(env.DSH_PURGE_POWERSHELL || "").trim();
  if (explicit) candidates.push(explicit);
  const local = String(env.LOCALAPPDATA || "").trim();
  const programFiles = String(env.ProgramFiles || "").trim();
  if (local) {
    const devtools = path.join(local, "Programs", "DevTools");
    try {
      if (fs.existsSync(devtools)) {
        const versions = fs.readdirSync(devtools)
          .filter((name) => /^PowerShell-\d/i.test(name))
          .sort()
          .reverse();
        for (const name of versions) candidates.push(path.join(devtools, name, "pwsh.exe"));
      }
    } catch { /* ignore: fall through to the remaining candidates */ }
    candidates.push(path.join(local, "Microsoft", "WindowsApps", "pwsh.exe"));
  }
  if (programFiles) candidates.push(path.join(programFiles, "PowerShell", "7", "pwsh.exe"));
  for (const file of candidates) {
    try { if (file && fs.existsSync(file) && fs.statSync(file).isFile()) return file; } catch { /* next */ }
  }
  return "powershell.exe";
}

// Capture the Win32 error inside the same managed call as IsProcessInJob.
export const WINDOWS_JOB_QUERY_PS1 = String.raw`Add-Type -TypeDefinition @'
using System;
using System.ComponentModel;
using System.Runtime.InteropServices;
public static class PurgeJob {
  [DllImport("kernel32.dll", SetLastError=true)]
  private static extern bool IsProcessInJob(IntPtr process, IntPtr job, out bool member);
  public static bool Membership(IntPtr process) {
    bool member;
    if (IsProcessInJob(process, IntPtr.Zero, out member)) return member;
    int code = Marshal.GetLastWin32Error();
    throw new Win32Exception(code, "Cannot determine handoff launcher job membership: IsProcessInJob win32_code=" + code);
  }
}
'@`;

// Only an unbuilt Git checkout uses the existing Windows PowerShell launcher.
// Compile the very same transaction used by the packaged Windows worker.
export function sourceHandoffScript() {
  const core = fs.readFileSync(new URL("./windows-asar-handoff.cs", import.meta.url), "utf8");
  return String.raw`param(
  [Parameter(Mandatory=$true)][string]$ExePath,
  [Parameter(Mandatory=$true)][string]$AsarPath,
  [Parameter(Mandatory=$true)][string]$StatePath,
  [Parameter(Mandatory=$true)][string]$Token,
  [string]$EntryPath='', [string]$EntryHash='', [string]$ManifestHash='', [string]$SourceHash='', [string]$Expires='',
  [int]$TimeoutSeconds=1800,
  [int]$PollMilliseconds=500
)
$ErrorActionPreference = 'Stop'
Add-Type -ReferencedAssemblies System.Web.Extensions,System.Core -TypeDefinition @'
${core}
'@
$worker = [Purge.ArchiveHandoff]::new($ExePath, $AsarPath, $StatePath, $Token, $EntryPath, $EntryHash, $ManifestHash, $SourceHash, $Expires)
exit $worker.Run($TimeoutSeconds, $PollMilliseconds)
`;
}

// ReplaceFile may briefly deny a new read handle even to a delete-sharing
// reader. An unreadable state must not cause a second helper to be scheduled.
function readStateFile(file) {
  for (let attempt = 0; ; attempt++) {
    try { return fs.readFileSync(file, "utf8"); }
    catch (error) {
      if (error.code === "ENOENT") return null;
      if (process.platform !== "win32" || error.code !== "EBUSY" || attempt >= 4) throw error;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 10);
    }
  }
}

const startupMs = 30_000;

function isRunning(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try { process.kill(pid, 0); return true; } catch (error) { return error.code === "EPERM"; }
}

export function readWindowsAsarHandoff(asar, { strict = false } = {}) {
  if (!asar) return null;
  try {
    const text = readStateFile(`${asar}.purge-handoff.json`);
    if (text === null) return null;
    const state = JSON.parse(text);
    const active = ["ready", "waiting_for_quit", "waiting_for_unlock", "moving", "starting"].includes(state.phase);
    const alive = isRunning(state.phase === "starting" ? state.requester_pid : state.pid);
    const age = Date.now() - Date.parse(state.updated_at);
    if (state.phase === "starting") {
      // The broker writes its log before exiting. Let the caller record its
      // real exit code first, unless the caller is gone or startup timed out.
      const timedOut = !Number.isFinite(age) || age >= startupMs;
      if (!alive || timedOut) {
        const failure = brokerFailure(asar + ".purge-handoff.json.broker.log", state.token, null, null, timedOut);
        if (failure.error.stage !== "unknown") return { ...state, phase: "failed", ...failure };
      }
      if (timedOut) {
        return { ...state, phase: "helper_stopped", detail: "No helper startup acknowledgement within 30 seconds. Inspect the .broker.log and Windows process or application-control events for this attempt." };
      }
      if (age > 5000) return { ...state, detail: "尚未收到本轮助手确认，请先不要退出。若 30 秒内仍未确认，请检查本轮启动日志和系统事件。" };
    }
    if (state.phase !== "starting" && active && !alive && age > 10000) {
      return { ...state, phase: "helper_stopped", detail: "Helper stopped before completion. Original state requires inspection; use the documented offline recovery if the launcher job ended." };
    }
    return state;
  } catch (error) {
    if (strict) throw error;
    return null;
  }
}

const startupReceipt = Symbol.for("dsh-purge.windows-startup-receipt");

// A short-lived Electron CLI owns the launcher's Windows job. Keep the event
// loop referenced until THIS worker acknowledges the handoff. Waiting for the
// entire swap would deadlock: the CLI itself is one of the open Desktop exes.
export async function confirmWindowsAsarHandoff({ asar, sourceHash }, request) {
  if (request?.[startupReceipt]) return request[startupReceipt];
  if (request?.handoff?.phase === "already_unsealed") return request;
  const token = request?.handoff?.token;
  if (!token) throw Error("未取得本次换包请求标识，无法确认助手就绪。");
  const deadline = performance.now() + startupMs;
  for (;;) {
    const row = readWindowsAsarHandoff(asar, { strict: true });
    if (!row) throw Error("换包状态文件缺失，无法确认助手就绪。");
    if (row.token !== token) throw Error("换包请求已被另一轮替换，未确认本次换包。");
    if (sourceHash && ["ready", "waiting_for_quit", "waiting_for_unlock", "moving", "complete"].includes(row.phase) &&
        sourceHash.toLowerCase() !== String(row.archive_sha256 || "").toLowerCase())
      throw Error("换包回执缺少匹配的宿主归档摘要，请重新核对当前安装。");
    if (row.phase === "complete" || row.phase === "already_unsealed") {
      return { ...request, handoff:row, pending:false, manualQuit:false, renamed:row.phase === "complete" };
    }
    if (["ready", "waiting_for_quit", "waiting_for_unlock", "moving"].includes(row.phase)) {
      if (isRunning(row.pid)) return { ...request, handoff:row, scheduled:true };
      // The worker may have published its terminal state between read and probe.
      const latest = readWindowsAsarHandoff(asar, { strict: true });
      if (performance.now() < deadline && latest?.token === token && latest.phase !== row.phase) continue;
      throw Error("换包助手已退出，未能确认换包完成。请刷新检查本轮状态。");
    }
    if (row.phase !== "starting" || performance.now() >= deadline)
      throw Error("换包未确认（" + row.phase + "）" + (row.detail || "请检查本轮助手启动日志。"));
    await delay(100);
  }
}

const brokerStages = {
  request: "换包助手无法读取本轮交接请求",
  validating: "换包助手在核对归档及解包入口时停止",
  job_query: "无法核实启动进程的作业状态",
  create: "未能创建换包助手",
  child_exit: "换包助手在确认就绪前退出",
  timeout: "换包助手未在规定时间内确认就绪",
  unknown: "没有取得本次启动的阶段记录",
};

// The append-only broker log can include many attempts as well as arbitrary
// PowerShell output. Only surface a bounded, numeric record for this attempt.
function brokerFailure(log, token, code, signal, timedOut = false) {
  const evidence = {stage:"unknown", broker_exit_code:code, signal:signal || null};
  const disk = diskFs();
  let fd;
  try {
    const file = disk.lstatSync(log);
    if (!file.isFile() || file.nlink !== 1) throw Error("Invalid broker log");
    fd = disk.openSync(log, "r");
    const size = disk.fstatSync(fd).size;
    const tail = Buffer.alloc(Math.min(size, 16384));
    const length = disk.readSync(fd, tail, 0, tail.length, size - tail.length);
    for (const line of tail.toString("utf8", 0, length).split(/\r?\n/)) {
      const progress = /^purge_broker token=([0-9a-f-]+) stage=(entered|create|created|validating)(?: pid=(\d{1,10}))?$/.exec(line);
      if (progress && progress[1] === token) {
        evidence.last_stage = progress[2];
        if (progress[3]) evidence.child_pid = Number(progress[3]);
        continue;
      }
      const m = /^purge_broker token=([0-9a-f-]+) stage=(request|job_query|create|validating|child_exit|timeout) win32=(\d{1,10}|-) create=(\d{1,10}|-) pid=(\d{1,10}|-) child_exit=(-?\d{1,10}|unknown)$/.exec(line);
      if (!m || m[1] !== token) continue;
      const number = text => text === "-" || text === "unknown" ? null : Number(text);
      Object.assign(evidence, {stage:m[2], win32_code:number(m[3]), create_return:number(m[4]),
        child_pid:number(m[5]), child_exit_code:number(m[6])});
    }
  } catch (error) {
    evidence.log_error = error.code || "unreadable";
  } finally {
    if (fd !== undefined) disk.closeSync(fd);
  }
  if (timedOut && evidence.stage === "unknown" && evidence.last_stage) evidence.stage = "timeout";
  const fields = ["broker_exit_code=" + (code ?? "unknown"), "signal=" + (signal || "none")];
  if (evidence.last_stage) fields.push("last_stage=" + evidence.last_stage);
  if (evidence.win32_code != null) fields.push("win32_code=" + evidence.win32_code);
  if (evidence.create_return != null) fields.push("create_return=" + evidence.create_return);
  if (evidence.child_pid != null) fields.push("child_pid=" + evidence.child_pid);
  if (["child_exit","timeout"].includes(evidence.stage)) fields.push("child_exit_code=" + (evidence.child_exit_code ?? "unknown"));
  if (evidence.log_error) fields.push("log_error=" + evidence.log_error);
  const hint = evidence.stage === "child_exit" && evidence.create_return === 0 && evidence.child_pid > 0
    ? "WMI 已创建进程，但未收到助手就绪确认。broker_exit_code 只表示启动器退出码。请按本次时间和 child_pid 核对 Windows 事件查看器的应用程序日志、应用控制和防护历史记录。"
    : "";
  return {error:evidence, detail:brokerStages[evidence.stage] + "（" + fields.join(", ") +
    "）。" + hint + "请核对本次日志末尾 " + log};
}

export function scheduleWindowsAsarHandoff({ exe, asar, appDir, sourceHash }, io = {}) {
  // The JS realpath implementation can leave 8.3 names unexpanded.
  const disk = diskFs();
  try { exe = disk.realpathSync.native(exe); } catch { /* the worker checks both path forms */ }
  const start = io.spawn || spawn;
  const current = readWindowsAsarHandoff(asar, { strict: true });
  if (current && ["ready", "waiting_for_quit", "waiting_for_unlock", "moving", "starting"].includes(current.phase)) {
    return { scheduled: current.phase !== "starting", pending: true, already: true, manualQuit: true, restarting: false, handoff: current };
  }
  // Another handoff or offline recovery can move the archive after the initial
  // desktop scan. Check the physical disk before creating any helper or marker.
  const archive = disk.lstatSync(asar, {throwIfNoEntry:false});
  if (!archive) {
    const app = path.join(path.dirname(asar), "app");
    if (!disk.lstatSync(app, {throwIfNoEntry:false})?.isDirectory() ||
        !disk.lstatSync(path.join(app, "package.json"), {throwIfNoEntry:false})?.isFile())
      throw Error("未找到 app.asar，解包目录或 app/package.json 缺失或无效。未启动换包助手。");
    const entry = resolveDesktopEntry(app, disk);
    if (entry.state !== "resolved" || !disk.statSync(entry.file).size)
      throw Error("未找到 app.asar，解包入口不可用（" + (entry.code || (entry.file ? "empty_entry" : entry.state)) + "）。未启动换包助手。");
    disk.accessSync(entry.file, disk.constants.R_OK);
    return {
      scheduled:false, pending:false, already:true, manualQuit:false, restarting:false, asarSwap:false,
      handoff:{phase:"already_unsealed", detail:"归档已移走，本次未启动助手。请在下次启动后核对实际加载状态。"},
    };
  }
  if (!archive.isFile()) throw Error("app.asar 不是普通文件，未启动换包助手。");
  const selectWorker = io.selectWorker || (() => process.platform === "win32"
    ? installerWorker(fileURLToPath(new URL(".", import.meta.url)), {handoff:true}) : null);
  const worker = selectWorker();
  let checks = ["", "", "", ""];
  if (appDir) {
    const entry = resolveDesktopEntry(appDir, disk);
    if (path.relative(path.join(path.dirname(asar), "app"), appDir) || entry.state !== "resolved" ||
        !disk.statSync(entry.file).size) throw Error("解包入口不可用，已保留原归档 " + (entry.code || entry.state));
    const digest = file => createHash("sha256").update(disk.readFileSync(file)).digest("hex");
    checks = [entry.file, digest(entry.file), digest(path.join(appDir, "package.json")), sourceHash || ""];
  }
  const token = randomUUID();
  const statePath = `${asar}.purge-handoff.json`;
  const expires = new Date(Date.now() + startupMs).toISOString();
  const launch = worker
    ? {command:worker.command, args:["--archive", token, exe, asar, ...checks, expires]}
    : sourceLauncher({exe, asar, statePath, token, checks, expires});
  const state = { token, phase:"starting", requester_pid:process.pid, updated_at:new Date().toISOString() };
  for (const file of [statePath, asar + ".rename-pending", statePath + ".log"]) {
    const item = disk.lstatSync(file, {throwIfNoEntry:false});
    if (item && (!item.isFile() || item.nlink !== 1)) throw Error("换包状态或日志不是独立文件 " + file);
  }
  fs.writeFileSync(`${asar}.rename-pending`, `${token}\n`, "utf8");
  fs.writeFileSync(statePath, JSON.stringify(state), "utf8");
  const recordFailure = ({detail, error}) => {
    // Never replace a helper acknowledgement, a more specific failure or a
    // later attempt, including after retrying a busy Windows state file.
    try {
      const current = readStateFile(statePath);
      const saved = JSON.parse(current);
      if (saved?.token !== token || saved.phase !== "starting") return;
      const failed = {...saved,phase:"failed",detail,error,updated_at:new Date().toISOString()};
      atomicWriteSync(statePath, JSON.stringify(failed), "utf8", {beforeRename() {
        if (readStateFile(statePath) !== current) throw Error("Handoff state changed");
      }});
    } catch (failure) {
      console.warn("[dsh-purge] Cannot record handoff failure", statePath, failure.message, detail);
    }
  };
  const launchFailure = error => recordFailure({
    detail: "未能启动换包代理，" + String(error.message || error),
    error: {stage:"launch", code:error.code || null},
  });
  let child;
  const log = statePath + ".broker.log";
  let output;
  try {
    const existing = fs.lstatSync(log, {throwIfNoEntry:false});
    if (existing && (!existing.isFile() || existing.nlink !== 1)) throw Error("换包日志不是独立文件 " + log);
    output = fs.openSync(log, "a");
    child = start(launch.command, launch.args,
    { detached: false, stdio: ["ignore", output, output], windowsHide: true, shell: false, cwd: os.tmpdir() });
  } catch (error) {
    launchFailure(error);
    throw error;
  } finally {
    if (output !== undefined) fs.closeSync(output);
  }
  child.on("error", launchFailure);
  child.on("exit", (code, signal) => {
    // Even exit 0 needs an acknowledgement. recordFailure ignores advanced
    // states and attempts with a different token.
    recordFailure(brokerFailure(log, token, code, signal));
  });
  // Keep every launcher alive through startup, including the synchronous
  // restart and repair paths. Outside a Job, the launcher itself can be the
  // long-lived worker, so waiting for its exit would block the user's quit.
  const request = {scheduled:false, pending:true, manualQuit:true, restarting:false, handoff:state};
  const receipt = confirmWindowsAsarHandoff({asar, sourceHash}, request);
  Object.defineProperty(request, startupReceipt, {value:receipt});
  const release = () => child.unref();
  receipt.then(release, release);
  return request;
}

function sourceLauncher({exe, asar, statePath, token, checks:values, expires}) {
  const script = path.join(os.tmpdir(), `dsh-purge-handoff-${token}.ps1`);
  fs.writeFileSync(script, sourceHandoffScript(), {encoding:"utf8", flag:"wx"});
  const quote = value => "'" + String(value).replaceAll("'", "''") + "'";
  const keys = ["EntryPath", "EntryHash", "ManifestHash", "SourceHash", "Expires"];
  const checks = [...values, expires].map((value, i) => " -" + keys[i] + " " + quote(value)).join("");
  const launchLog = `${statePath}.launch.log`;
  const encoded = value => Buffer.from(value, "utf16le").toString("base64");
  const invoke = `$ProgressPreference='SilentlyContinue'; & ${quote(script)} -ExePath ${quote(exe)} -AsarPath ${quote(asar)} -StatePath ${quote(statePath)} -Token ${quote(token)}${checks}`;
  const brokerShell = resolvePowerShellCli();
  const coreBroker = !/^powershell\.exe$/i.test(path.basename(brokerShell));
  // The helper compiles C# against .NET Framework, so it must run on Windows
  // PowerShell 5.1 even when the broker itself runs on PowerShell 7. Route it
  // through pwsh 7 only when pwsh 7 is the shell we actually chose.
  const winPs = path.join(process.env.SystemRoot || "C:\\Windows", "System32", "WindowsPowerShell", "v1.0", "powershell.exe");
  const helperShell = coreBroker && fs.existsSync(winPs) ? winPs : brokerShell;
  // A normal Start-Process child inherits the launcher's Job Object. Use the
  // local, same-user WMI provider for a job-bound launcher only. Never create
  // a service/task, request elevation, or start the application.
  const helperArgs = quote('-NoProfile -ExecutionPolicy Bypass -EncodedCommand ' + encoded(invoke));
  // WMI's Win32_Process.Create receives one raw command line, not an argument
  // vector. Go through cmd.exe with doubled inner quotes so the child parses
  // real arguments instead of echoing one literal string. A PowerShell 7
  // broker then runs the .NET Framework helper on Windows PowerShell 5.1.
  const cmdQuote = value => '"' + String(value).replaceAll('"', '""') + '"';
  const relay = `& ${quote(helperShell)} -NoProfile -ExecutionPolicy Bypass -EncodedCommand ${encoded(invoke)}; exit $LASTEXITCODE`;
  // Without PowerShell 7 keep the original Windows PowerShell command line.
  const wmiCommand = coreBroker
    ? 'cmd.exe /d /s /c ' + cmdQuote(`${cmdQuote(brokerShell)} -NoProfile -ExecutionPolicy Bypass -EncodedCommand ${encoded(relay)}`)
    : null;
  const broker = `$ErrorActionPreference='Stop'
$ProgressPreference='SilentlyContinue'
$stage='job_query'
$childPid='-'
$childCode='unknown'
$createCode='-'
try {
${WINDOWS_JOB_QUERY_PS1}
$inJob=[PurgeJob]::Membership([Diagnostics.Process]::GetCurrentProcess().Handle)
$stage='create'
$exe=${quote(helperShell)}
$argsText=${helperArgs}
if ($inJob) {
  $startup=([wmiclass]'Win32_ProcessStartup').CreateInstance()
  $startup.ShowWindow=0
  $result=([wmiclass]'Win32_Process').Create(${wmiCommand ? quote(wmiCommand) : ('"' + $exe + '" ' + $argsText)},$env:TEMP,$startup)
  $createCode=$result.ReturnValue
  if ($result.ProcessId) { $childPid=$result.ProcessId }
  Write-Output ("token=" + ${quote(token)} + " WMI.Create return=" + $result.ReturnValue + " child_pid=" + $result.ProcessId)
  if ($result.ReturnValue -ne 0 -or -not $result.ProcessId) { throw ("Local WMI handoff creation failed: " + $result.ReturnValue) }
} else {
  $helper = Start-Process -PassThru -FilePath $exe -ArgumentList $argsText -WindowStyle Hidden -RedirectStandardOutput ${quote(launchLog)} -RedirectStandardError ${quote(launchLog + '.error')}
  $childPid=$helper.Id
  Write-Output ("token=" + ${quote(token)} + " Start-Process child_pid=" + $helper.Id)
}
# Observe the created process, not the broker. A fast exit or unreadable
# process handle makes the child's exit code unknown, never 0 or 5 by default.
$observed=$null
try {
  if ($inJob) { $observed=[Diagnostics.Process]::GetProcessById($childPid) } else { $observed=$helper }
  $null=$observed.Handle
} catch { $observed=$null }
# Liveness is a three-way question, not a boolean:
#
#   1. acknowledged  - the state file advanced past 'starting'. This is the only
#                      proof that counts, and it is checked before anything else
#                      below, so a helper that already reported ready wins even
#                      while it is tearing down.
#   2. gone          - Get-Process answers ObjectNotFound. The helper really is
#                      not there, so fail now with its exit code when readable.
#   3. unknown       - anything else: the handle is unreadable after a WMI
#                      reparent, access denied, the provider is busy. None of
#                      these prove the helper died, so keep waiting.
#
# Collapsing (3) into (2) is what aborted healthy handoffs under a Job Object:
# a WMI-launched helper is reparented and its handle goes unreadable at once.
# Treating 'cannot see it' as 'it is dead' is the bug; it is also why a bare
# catch around Get-Process would only move the same misjudgement.
$deadline=[DateTime]::UtcNow.AddSeconds(20)
do {
  $row=$null
  try { $row=Get-Content -LiteralPath ${quote(statePath)} -Raw -Encoding UTF8 | ConvertFrom-Json } catch {}
  if ($row -and $row.token -ne ${quote(token)}) { exit 0 }
  if ($row -and $row.phase -ne 'starting') { exit 0 }
  $gone=$false
  try {
    $null=Get-Process -Id $childPid -ErrorAction Stop
  } catch {
    # Only ObjectNotFound proves absence. Every other failure stays unknown.
    if ($_.CategoryInfo.Category -eq [System.Management.Automation.ErrorCategory]::ObjectNotFound -or $_.FullyQualifiedErrorId -like 'NoProcessFoundForGivenId*') { $gone=$true }
  }
  if ($gone) {
    $stage='child_exit'
    if ($observed) { try { if ($observed.HasExited) { $childCode=$observed.ExitCode } } catch {} }
    throw "Helper pid $childPid exited before acknowledging startup; child_exit_code=$childCode"
  }
  Start-Sleep -Milliseconds 200
} while ([DateTime]::UtcNow -lt $deadline)
$stage='timeout'
throw "Helper pid $childPid did not acknowledge startup within 20 seconds; child_exit_code=unknown"
} catch {
  $cause=$_.Exception.GetBaseException()
  $native=if ($cause -is [ComponentModel.Win32Exception]) { $cause.NativeErrorCode } else { '-' }
  [Console]::Out.WriteLine()
  [Console]::Out.WriteLine("purge_broker token=${token} stage=$stage win32=$native create=$createCode pid=$childPid child_exit=$childCode")
  throw
}`;
  return {command:brokerShell, args:["-NoProfile", "-ExecutionPolicy", "Bypass", "-EncodedCommand", encoded(broker)]};
}
