// Windows cannot replace an archive held by Electron. Never exit/kill the host
// on a timer: keep a verifiable helper waiting for the user's full quit.
import os from "node:os";
import path from "node:path";
import { createHash, randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { diskFs, hostFs as fs } from "./extract-asar.js";
import { atomicWriteSync } from "./atomic-writers.js";
import { resolveDesktopEntry } from "./desktop-entry.js";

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
// A WMI-reparented helper can be invisible to Get-Process during the reparent
// window even while it is alive. Query the kernel handle instead: OpenProcess
// works across job/session boundaries for a same-user process and
// GetExitCodeProcess reports a real exit code (259 = STILL_ACTIVE).
public static class PurgeProc {
  [DllImport("kernel32.dll", SetLastError=true)]
  private static extern IntPtr OpenProcess(uint access, bool inherit, int pid);
  [DllImport("kernel32.dll", SetLastError=true)]
  private static extern bool GetExitCodeProcess(IntPtr handle, out uint code);
  [DllImport("kernel32.dll", SetLastError=true)]
  private static extern bool CloseHandle(IntPtr handle);
  // Returns true only when the kernel confirms the process exited; exitCode
  // then holds its real code. win32 reports the failure when it can't tell.
  public static bool TryGetExitCode(int pid, out uint exitCode, out int win32) {
    exitCode = 0; win32 = 0;
    IntPtr h = OpenProcess(0x1000, false, pid); // PROCESS_QUERY_LIMITED_INFORMATION
    if (h == IntPtr.Zero) { win32 = Marshal.GetLastWin32Error(); return false; }
    try {
      uint code;
      if (!GetExitCodeProcess(h, out code)) { win32 = Marshal.GetLastWin32Error(); return false; }
      if (code == 259) return false; // STILL_ACTIVE
      exitCode = code;
      return true;
    } finally { CloseHandle(h); }
  }
}
'@`;

export const WINDOWS_ASAR_HANDOFF_PS1 = String.raw`param(
  [Parameter(Mandatory=$true)][string]$ExePath,
  [Parameter(Mandatory=$true)][string]$AsarPath,
  [Parameter(Mandatory=$true)][string]$StatePath,
  [Parameter(Mandatory=$true)][string]$Token,
  [string]$EntryPath='', [string]$EntryHash='', [string]$ManifestHash='', [string]$SourceHash='',
  [int]$TimeoutSeconds=1800,
  [int]$PollMilliseconds=500
)
$ErrorActionPreference = 'Stop'
$lock = $AsarPath + '.rename-pending'
$log = $StatePath + '.log'
$backup = $AsarPath + '.purge-' + $Token + '.bak'
$expectedHash = ''
function Archive-Hash([string]$file) {
  # Do not depend on Get-FileHash module autoloading: a PowerShell 7 parent can
  # leave Windows PowerShell 5.1 with a different PSModulePath.
  $stream = [IO.File]::Open($file, [IO.FileMode]::Open, [IO.FileAccess]::Read, [IO.FileShare]::ReadWrite)
  $sha = [Security.Cryptography.SHA256]::Create()
  try { return [BitConverter]::ToString($sha.ComputeHash($stream)).Replace('-', '') }
  finally { $sha.Dispose(); $stream.Dispose() }
}
function Failure-Info($record) {
  $ex = $record.Exception
  while ($ex.InnerException) { $ex = $ex.InnerException }
  $hresult = [int]$ex.HResult
  # Only HRESULT_FROM_WIN32 values have a meaningful low-word Win32 code.
  $code = if (($hresult -band -65536) -eq -2147024896) { $hresult -band 65535 } else { $null }
  return @{ win32_code=$code; hresult=$hresult; type=$ex.GetType().FullName }
}
# Rename one fully written file within the state directory. ReplaceFileW (used
# by File.Replace) can briefly expose a missing name to concurrent open calls.
function Initialize-StateWriter {
  Add-Type -TypeDefinition @'
using System;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;
using Microsoft.Win32.SafeHandles;
namespace Purge {
  public static class HandoffState {
    [DllImport("kernel32.dll", CharSet=CharSet.Unicode, ExactSpelling=true, SetLastError=true)]
    static extern SafeFileHandle CreateFileW(string path, uint access, uint share, IntPtr security, uint disposition, uint flags, IntPtr template);
    [DllImport("kernel32.dll", ExactSpelling=true, SetLastError=true)]
    static extern bool SetFileInformationByHandle(SafeFileHandle file, int infoClass, byte[] info, uint size);
    [DllImport("kernel32.dll", CharSet=CharSet.Unicode, ExactSpelling=true, SetLastError=true)]
    static extern bool MoveFileExW(string source, string destination, uint flags);

    // FILE_RENAME_INFO has a pointer-sized, aligned RootDirectory followed by
    // a DWORD byte count and the variable-length UTF-16 name.
    [StructLayout(LayoutKind.Sequential, CharSet=CharSet.Unicode)]
    struct RenameInfo { public uint Flags; public IntPtr RootDirectory; public uint NameBytes; public char Name; }

    public static void Publish(string staged, string destination) {
      byte[] name = Encoding.Unicode.GetBytes(Path.GetFullPath(destination));
      int nameAt = Marshal.OffsetOf(typeof(RenameInfo), "Name").ToInt32();
      byte[] info = new byte[Math.Max(Marshal.SizeOf(typeof(RenameInfo)), nameAt + name.Length)];
      // REPLACE_IF_EXISTS | POSIX_SEMANTICS: existing delete-sharing readers
      // finish reading the old file; new opens see the new one.
      Buffer.BlockCopy(BitConverter.GetBytes(3), 0, info, 0, sizeof(int));
      Buffer.BlockCopy(BitConverter.GetBytes(name.Length), 0, info, nameAt - sizeof(int), sizeof(int));
      Buffer.BlockCopy(name, 0, info, nameAt, name.Length);
      using (var file = CreateFileW(staged, 0x10000 /* DELETE */, 7, IntPtr.Zero, 3 /* OPEN_EXISTING */, 0, IntPtr.Zero)) {
        if (file.IsInvalid) Marshal.ThrowExceptionForHR(Marshal.GetHRForLastWin32Error());
        if (SetFileInformationByHandle(file, 22 /* FileRenameInfoEx */, info, (uint)info.Length)) return;
        int error = Marshal.GetLastWin32Error();
        // Older Windows or filesystems may not implement FileRenameInfoEx.
        if (error != 1 && error != 50 && error != 87)
          Marshal.ThrowExceptionForHR(unchecked((int)0x80070000) | error);
      }
      if (!MoveFileExW(staged, destination, 1 /* MOVEFILE_REPLACE_EXISTING */))
        Marshal.ThrowExceptionForHR(Marshal.GetHRForLastWin32Error());
    }
  }
}
'@
}
function Save-State([string]$phase, [string]$detail='', $failure=$null) {
  $state = @{ token=$Token; pid=$PID; phase=$phase; updated_at=[DateTime]::UtcNow.ToString('o'); detail=$detail; backup=$backup; archive_sha256=$expectedHash; error=$failure }
  $tmp = $StatePath + '.' + $Token + '.' + [Guid]::NewGuid().ToString('N') + '.tmp'
  $timer = [Diagnostics.Stopwatch]::StartNew()
  try {
    $encoding = [Text.UTF8Encoding]::new($false)
    $bytes = $encoding.GetBytes(($state | ConvertTo-Json -Compress))
    $staged = $false
    while ($true) {
      $exists = [IO.File]::Exists($StatePath)
      $publishing = $false
      try {
        if ($exists) {
          $owner = [IO.File]::ReadAllText($StatePath) | ConvertFrom-Json
          if ($owner.token -ne $Token) { throw 'Handoff superseded by another attempt.' }
        }
        if (!$staged) {
          $stage = [IO.File]::Open($tmp, [IO.FileMode]::CreateNew, [IO.FileAccess]::Write, [IO.FileShare]::None)
          try {
            if ($exists) {
              # Apply the destination DACL before writing JSON. Creating a file
              # with a descriptor alone may re-inherit the directory's rules.
              $section = [Security.AccessControl.AccessControlSections]::Access
              $acl = [IO.File]::GetAccessControl($StatePath, $section)
              $expected = $acl.GetSecurityDescriptorSddlForm($section)
              if ([IO.File]::GetAccessControl($tmp, $section).GetSecurityDescriptorSddlForm($section) -cne $expected) {
                $copy = [Security.AccessControl.FileSecurity]::new()
                $copy.SetSecurityDescriptorSddlForm($expected, $section)
                [IO.File]::SetAccessControl($tmp, $copy)
              }
            }
            $stage.Write($bytes, 0, $bytes.Length)
          } finally { $stage.Dispose() }
          $staged = $true
        }
        if ($exists) {
          $publishing = $true
          [Purge.HandoffState]::Publish($tmp, $StatePath)
        } else {
          [IO.File]::Move($tmp, $StatePath)
        }
        break
      } catch {
        $code = (Failure-Info $_).win32_code
        $creationRace = !$exists -and $code -in @(80,183)
        if ($creationRace) { $staged = $false } # restage with the new destination ACL
        if (!$staged) { [IO.File]::Delete($tmp) }
        # MoveFileEx can return ACCESS_DENIED when a reader is open. Retry
        # only this rename; persistent denial is reported with its actual code.
        $renameBusy = $publishing -and $code -eq 5
        if (($code -notin @(32,33) -and !$creationRace -and !$renameBusy) -or $timer.Elapsed.TotalSeconds -ge 3) { throw }
        Start-Sleep -Milliseconds 50
      }
    }
  } catch {
    $publishError = $_
    try { [IO.File]::Delete($tmp) } catch { Write-Warning ("Cannot clean staged handoff state: " + $_.Exception.Message) }
    throw $publishError
  }
  Add-Content -LiteralPath $log -Value (([DateTime]::UtcNow.ToString('o')) + ' ' + $phase + ' ' + $detail) -Encoding UTF8
}
function Assert-UnpackedTarget {
  $appDir = Join-Path (Split-Path -Parent $AsarPath) 'app'
  if (-not (Test-Path -LiteralPath (Join-Path $appDir 'package.json'))) { throw 'Unpacked app/package.json is missing; original archive retained.' }
  if ($EntryPath) {
    if ((Archive-Hash $EntryPath) -ne $EntryHash -or (Archive-Hash (Join-Path $appDir 'package.json')) -ne $ManifestHash) {
      throw 'Unpacked desktop entry changed. Original archive retained.'
    }
  }
  $runtimeEntry = 'runtime\primary-runtime\dependencies\pnpm\bin\pnpm.mjs'
  $appRuntime = Join-Path $appDir 'runtime'
  if ((Test-Path -LiteralPath $appRuntime) -and ((Get-Item -LiteralPath $appRuntime -Force).Attributes -band [IO.FileAttributes]::ReparsePoint)) {
    throw 'Unsafe Windows runtime link; reapply before handoff. Original archive retained.'
  }
  if ((Test-Path -LiteralPath (Join-Path (Split-Path -Parent $AsarPath) $runtimeEntry)) -and -not (Test-Path -LiteralPath (Join-Path $appDir $runtimeEntry) -PathType Leaf)) {
    $cli = Join-Path $appDir 'dsh\node_modules\@deepseek-ai\dsh-desktop-host\lib\cli.js'
    # Keep the final pre-move check in sync with siblingCliText (#448).
    $calls = @()
    $lines = @()
    if (Test-Path -LiteralPath $cli -PathType Leaf) {
      $lines = @([IO.File]::ReadAllLines($cli) | ForEach-Object { $_.Trim() })
      $calls = @($lines | Where-Object { $_.StartsWith('await runDesktopCli(') })
    }
    $single = 'await runDesktopCli(join(dirname(dirname(runtimeDir)), "runtime"));'
    $dual = 'await runDesktopCli(runtimeDir, join(dirname(dirname(runtimeDir)), "runtime"));'
    $validDual = $calls.Count -eq 1 -and $calls[0] -ceq $dual -and
      $lines -ccontains 'async function runDesktopCli(runtimeDir, supportDir) {'
    if ($calls.Count -ne 1 -or ($calls[0] -cne $single -and !$validDual)) {
      throw 'Unpacked CLI cannot locate the sibling runtime. Original archive retained.'
    }
  }
}
try {
  Initialize-StateWriter
  $expectedHash = if (Test-Path -LiteralPath $AsarPath) { Archive-Hash $AsarPath } else { '' }
  if ($SourceHash -and $expectedHash -and $expectedHash -ne $SourceHash) { throw 'Archive changed before handoff. Original retained.' }
  Save-State 'ready'
  Assert-UnpackedTarget
  Save-State 'waiting_for_quit'
  $deadline = (Get-Date).AddSeconds($TimeoutSeconds)
  $processName = [IO.Path]::GetFileNameWithoutExtension($ExePath)
  function Get-HostProcesses {
    Get-Process -Name $processName -ErrorAction SilentlyContinue | Where-Object { try { $_.Path -and [string]::Equals($_.Path, $ExePath, [StringComparison]::OrdinalIgnoreCase) } catch { $false } }
  }
  $waiting = 'waiting_for_quit'
  while ((Get-Date) -lt $deadline) {
    $alive = @(Get-HostProcesses)
    if ($alive.Count -gt 0) {
      if ($waiting -ne 'waiting_for_quit') {
        $waiting = 'waiting_for_quit'
        Save-State $waiting
      }
      # Wake on exit, then check every process again, including a relaunch.
      try { $null = $alive[0].WaitForExit($PollMilliseconds) }
      catch { Start-Sleep -Milliseconds $PollMilliseconds }
      continue
    }
    if (-not (Test-Path -LiteralPath $AsarPath)) {
      Save-State 'already_unsealed'
      Remove-Item -LiteralPath $lock -Force -ErrorAction SilentlyContinue
      exit 0
    }
    Assert-UnpackedTarget
    $owner = Get-Content -LiteralPath $StatePath -Raw -Encoding UTF8 | ConvertFrom-Json
    if ($owner.token -ne $Token) { exit 3 }
    if ((Archive-Hash $AsarPath) -ne $expectedHash) { throw 'Archive changed while waiting; original retained. Apply patches to the new version first.' }
    if (@(Get-HostProcesses).Count -gt 0) { continue }
    Save-State 'moving'
    try {
      # A unique backup is never overwritten or deleted, even on retry.
      Move-Item -LiteralPath $AsarPath -Destination $backup -ErrorAction Stop
    } catch {
      $failure = Failure-Info $_
      # Sharing/lock violations can clear after another process releases a
      # handle. Access denied, collisions, disk errors and unknown failures
      # need diagnosis, not 30 minutes falsely labelled 'waiting for unlock'.
      if ($failure.win32_code -notin @(32,33)) {
        Save-State 'failed' $_.Exception.Message $failure
        exit 1
      }
      $waiting = 'waiting_for_unlock'
      Save-State 'waiting_for_unlock' $_.Exception.Message $failure
      Start-Sleep -Milliseconds $PollMilliseconds
      continue
    }
    if ((Test-Path -LiteralPath $AsarPath) -or -not (Test-Path -LiteralPath $backup)) { throw 'Archive move verification failed.' }
    if ((Archive-Hash $backup) -ne $expectedHash) { throw 'Backup hash verification failed; do not open DSH until recovered.' }
    Save-State 'complete' 'Archive preserved. Open DSH manually to load disk patches.'
    Remove-Item -LiteralPath $lock -Force -ErrorAction SilentlyContinue
    exit 0
  }
  $reason = if ($waiting -eq 'waiting_for_unlock') { 'archive locked' } else { 'same-path process still present' }
  Save-State 'expired' ("Timed out; original archive retained. Last wait: " + $reason + ".")
  exit 2
} catch {
  $primary=Failure-Info $_
  $message=$_.Exception.Message
  try { Save-State 'failed' $message $primary } catch {
    # If even the failure state cannot be persisted, keep the original cause
    # in the independent helper log. Do not claim an acknowledgement or retry.
    $secondary=Failure-Info $_
    try {
      Add-Content -LiteralPath $log -Encoding UTF8 -ErrorAction Stop -Value (
        [DateTime]::UtcNow.ToString('o') + ' token=' + $Token + ' helper_pid=' + $PID +
        ' failed_to_save_failure primary_hresult=' + $primary.hresult +
        ' primary_win32=' + $primary.win32_code + ' state_write_hresult=' + $secondary.hresult +
        ' detail=' + $message)
    } catch {}
  }
  exit 1
}
`;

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

export function readWindowsAsarHandoff(asar, { strict = false } = {}) {
  if (!asar) return null;
  try {
    const text = readStateFile(`${asar}.purge-handoff.json`);
    if (text === null) return null;
    const state = JSON.parse(text);
    const active = ["ready", "waiting_for_quit", "waiting_for_unlock", "moving", "starting"].includes(state.phase);
    let alive = false;
    const pid = state.phase === "starting" ? state.requester_pid : state.pid;
    if (Number.isInteger(pid) && pid > 0) {
      try { process.kill(pid, 0); alive = true; } catch (e) { alive = e.code === "EPERM"; }
    }
    const age = Date.now() - Date.parse(state.updated_at);
    if (state.phase === "starting") {
      // The broker writes its log before exiting. Let the caller record its
      // real exit code first, unless the caller is gone or startup timed out.
      const timedOut = !Number.isFinite(age) || age > 30000;
      if (!alive || timedOut) {
        const failure = brokerFailure(asar + ".purge-handoff.json.broker.log", state.token, null, null);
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

const brokerStages = {
  job_query: "无法核实启动进程的作业状态",
  create: "未能创建换包助手",
  child_exit: "换包助手在确认就绪前退出",
  timeout: "换包助手未在规定时间内确认就绪",
  unknown: "没有取得本次启动的阶段记录",
};

// The append-only broker log can include many attempts as well as arbitrary
// PowerShell output. Only surface a bounded, numeric record for this attempt.
function brokerFailure(log, token, code, signal) {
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
      const m = /^purge_broker token=([0-9a-f-]+) stage=(job_query|create|child_exit|timeout) win32=(\d{1,10}|-) create=(\d{1,10}|-) pid=(\d{1,10}|-) child_exit=(-?\d{1,10}|unknown)$/.exec(line);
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
  const fields = ["broker_exit_code=" + (code ?? "unknown"), "signal=" + (signal || "none")];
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
  // Expand Windows 8.3 aliases before comparing with Get-Process.Path.
  try { exe = fs.realpathSync(exe); } catch { /* launch errors stay visible below */ }
  const start = io.spawn || spawn;
  const current = readWindowsAsarHandoff(asar, { strict: true });
  if (current && ["ready", "waiting_for_quit", "waiting_for_unlock", "moving", "starting"].includes(current.phase)) {
    return { scheduled: current.phase !== "starting", pending: true, already: true, manualQuit: true, restarting: false, handoff: current };
  }
  // Another handoff or offline recovery can move the archive after the initial
  // desktop scan. Check the physical disk before creating any helper or marker.
  const disk = diskFs();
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
  const quote = value => "'" + String(value).replaceAll("'", "''") + "'";
  // Some Windows setups (Defender ASR / application control) terminate a
  // powershell.exe created directly by WMI before it runs. The bundled Node
  // runtime is not blocked, so WMI starts a small Node bootstrap which then
  // launches the same PowerShell helper as a plain child process.
  const launcherNode = (() => {
    const resources = path.dirname(path.resolve(asar));
    const candidates = [
      process.env.PURGE_HANDOFF_NODE,
      path.join(resources, "runtime", "primary-runtime", "dependencies", "node", "bin", "node.exe"),
      path.join(resources, "runtime", "primary-runtime", process.arch || "x64", "dependencies", "node", "bin", "node.exe"),
      process.versions?.electron ? "" : process.execPath,
    ].filter(Boolean);
    for (const candidate of candidates) {
      try { if (disk.statSync(candidate).isFile()) return candidate; } catch { /* try next */ }
    }
    return "";
  })();
  let checks = "";
  if (appDir) {
    const entry = resolveDesktopEntry(appDir, disk);
    if (path.relative(path.join(path.dirname(asar), "app"), appDir) || entry.state !== "resolved" ||
        !disk.statSync(entry.file).size) throw Error("解包入口不可用，已保留原归档 " + (entry.code || entry.state));
    const digest = file => createHash("sha256").update(disk.readFileSync(file)).digest("hex");
    checks = " -EntryPath " + quote(entry.file) + " -EntryHash " + digest(entry.file)
      + " -ManifestHash " + digest(path.join(appDir, "package.json"));
    if (sourceHash) checks += " -SourceHash " + quote(sourceHash);
  }
  const token = randomUUID();
  const statePath = `${asar}.purge-handoff.json`;
  const script = path.join(os.tmpdir(), `dsh-purge-handoff-${token}.ps1`);
  fs.writeFileSync(script, WINDOWS_ASAR_HANDOFF_PS1, "utf8");
  const state = { token, phase: "starting", requester_pid: process.pid, updated_at: new Date().toISOString() };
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
  const launchLog = `${statePath}.launch.log`;
  const encoded = value => Buffer.from(value, "utf16le").toString("base64");
  const invoke = `$ProgressPreference='SilentlyContinue'; & ${quote(script)} -ExePath ${quote(exe)} -AsarPath ${quote(asar)} -StatePath ${quote(statePath)} -Token ${quote(token)}${checks}`;
  let launcher = "";
  if (launcherNode) {
    launcher = path.join(os.tmpdir(), `dsh-purge-handoff-${token}-launcher.mjs`);
    fs.writeFileSync(launcher, `import { spawn } from "node:child_process";
const payload = ${JSON.stringify(encoded(invoke))};
const child = spawn("powershell.exe", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-EncodedCommand", payload], {
  stdio: "ignore", windowsHide: true, shell: false,
});
// Keep this bootstrap alive for as long as the helper runs: the helper is
// terminated if its parent exits, and this process is the one WMI detached
// from the DSH process tree.
child.on("error", () => process.exit(1));
// Preserve the real exit code so the broker can report it; collapsing every
// nonzero code to 1 hides the helper's actual failure (e.g. 5).
child.on("exit", (code, signal) => process.exit(signal ? 1 : (typeof code === "number" ? code : 1)));
`, "utf8");
  }
  const wmiCommand = launcher
    ? `('"' + ${quote(launcherNode)} + '" "' + ${quote(launcher)} + '"')`
    : `('"' + $exe + '" ' + $argsText)`;
  // A normal Start-Process child inherits the launcher's Job Object. Use the
  // local, same-user WMI provider for a job-bound launcher only. Never create
  // a service/task, request elevation, or start the application.
  const helperArgs = quote('-NoProfile -ExecutionPolicy Bypass -EncodedCommand ' + encoded(invoke));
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
$exe=Join-Path $PSHOME 'powershell.exe'
$argsText=${helperArgs}
if ($inJob) {
  $startup=([wmiclass]'Win32_ProcessStartup').CreateInstance()
  $startup.ShowWindow=0
  $result=([wmiclass]'Win32_Process').Create(${wmiCommand},$env:TEMP,$startup)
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
  # Prefer the kernel handle: OpenProcess works across job/session boundaries for
  # a same-user process, so a WMI-reparented helper that is merely invisible to
  # Get-Process is not mistaken for a dead one.
  $kernelCode=[uint32]0
  $kernelWin32=[int]0
  try {
    if ([PurgeProc]::TryGetExitCode([int]$childPid, [ref]$kernelCode, [ref]$kernelWin32)) {
      $gone=$true
      $childCode=[string]$kernelCode
    }
  } catch { $gone=$false }
  if (-not $gone) {
    try {
      $null=Get-Process -Id $childPid -ErrorAction Stop
    } catch {
      # Only ObjectNotFound proves absence. Every other failure stays unknown.
      if ($_.CategoryInfo.Category -eq [System.Management.Automation.ErrorCategory]::ObjectNotFound -or $_.FullyQualifiedErrorId -like 'NoProcessFoundForGivenId*') { $gone=$true }
    }
  }
  if ($gone) {
    $stage='child_exit'
    if ($childCode -eq 'unknown' -and $observed) { try { if ($observed.HasExited) { $childCode=$observed.ExitCode } } catch {} }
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
  const log = statePath + ".broker.log";
  let output;
  try {
    const existing = fs.lstatSync(log, {throwIfNoEntry:false});
    if (existing && (!existing.isFile() || existing.nlink !== 1)) throw Error("换包日志不是独立文件 " + log);
    output = fs.openSync(log, "a");
    child = start("powershell.exe", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-EncodedCommand", encoded(broker)],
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
  child.unref();
  // starting is only a request, never proof the helper is ready or the archive moved.
  return { scheduled: false, pending: true, manualQuit: true, restarting: false, handoff: state };
}
