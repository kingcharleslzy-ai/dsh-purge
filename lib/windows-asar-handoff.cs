// One transaction shared by the packaged installer worker and unbuilt source.
// Windows PowerShell 5.1 and the release compiler both target .NET Framework.
using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.Diagnostics;
using System.IO;
using System.Runtime.InteropServices;
using System.Security.AccessControl;
using System.Security.Cryptography;
using System.Text;
using System.Threading;
using System.Web.Script.Serialization;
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

  public sealed class ArchiveHandoff {
    readonly JavaScriptSerializer json = new JavaScriptSerializer();
    readonly string exe, archive, state, token, backup, app, entry, entryHash, manifestHash, sourceHash;
    readonly int pid;
    readonly DateTime deadline;
    readonly bool coordinated;
    string expected, phase;
    const string Runtime = @"runtime\primary-runtime\dependencies\pnpm\bin\pnpm.mjs";

    public ArchiveHandoff(string host, string file, string marker, string id, string main,
                          string mainHash, string manifest, string source, string expires) {
      using (var self = Process.GetCurrentProcess()) pid = self.Id;
      exe = Path.GetFullPath(host);
      archive = Path.GetFullPath(file);
      state = marker;
      token = id;
      backup = archive + ".purge-" + token + ".bak";
      app = Path.Combine(Path.GetDirectoryName(archive), "app");
      entry = main;
      entryHash = mainHash;
      manifestHash = manifest;
      sourceHash = source;
      coordinated = !String.IsNullOrEmpty(expires);
      if (coordinated) deadline = DateTime.ParseExact(expires, "yyyy-MM-ddTHH:mm:ss.fffZ",
        System.Globalization.CultureInfo.InvariantCulture,
        System.Globalization.DateTimeStyles.AssumeUniversal | System.Globalization.DateTimeStyles.AdjustToUniversal);
    }

    static int? Code(Exception error) {
      if (error is Win32Exception) return ((Win32Exception)error).NativeErrorCode;
      if (((uint)error.HResult >> 16) == 0x8007) return error.HResult & 65535;
      return null;
    }

    static bool Exists(string file) {
      try {
        if ((File.GetAttributes(file) & FileAttributes.ReparsePoint) != 0)
          throw new InvalidDataException("Unsafe link in desktop handoff: " + file);
        return true;
      } catch (FileNotFoundException) { return false; }
        catch (DirectoryNotFoundException) { return false; }
    }

    static string Hash(string file) {
      using (var stream = File.Open(file, FileMode.Open, FileAccess.Read, FileShare.ReadWrite))
      using (var sha = SHA256.Create()) return BitConverter.ToString(sha.ComputeHash(stream)).Replace("-", "");
    }

    static bool Same(string a, string b) { return String.Equals(a, b, StringComparison.OrdinalIgnoreCase); }

    void ValidateTarget() {
      var manifest = Path.Combine(app, "package.json");
      if (!Exists(app) || !Exists(manifest) || !File.Exists(manifest))
        throw new InvalidDataException("Unpacked app/package.json is missing; original archive retained.");
      if (!String.IsNullOrEmpty(entry)) {
        if (!Path.GetFullPath(entry).StartsWith(app + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase))
          throw new InvalidDataException("Invalid desktop entry path.");
        for (string part = Path.GetFullPath(entry); !Same(part, app); part = Path.GetDirectoryName(part))
          if (!Exists(part)) throw new InvalidDataException("Unpacked desktop entry is missing.");
        if (!Same(Hash(entry), entryHash) || !Same(Hash(manifest), manifestHash))
          throw new InvalidDataException("Unpacked desktop entry changed. Original archive retained.");
      }
      Exists(Path.Combine(app, "runtime"));
      if (!Exists(Path.Combine(Path.GetDirectoryName(archive), Runtime)) ||
          File.Exists(Path.Combine(app, Runtime))) return;
      // #448: support both sibling runtime layouts, never a partially patched CLI.
      var cli = Path.Combine(app, @"dsh\node_modules\@deepseek-ai\dsh-desktop-host\lib\cli.js");
      int calls = 0;
      bool single = false, dual = false, signature = false;
      if (Exists(cli)) foreach (string raw in File.ReadLines(cli)) {
        string line = raw.Trim();
        if (line.StartsWith("await runDesktopCli(", StringComparison.Ordinal)) calls++;
        single |= line == "await runDesktopCli(join(dirname(dirname(runtimeDir)), \"runtime\"));";
        dual |= line == "await runDesktopCli(runtimeDir, join(dirname(dirname(runtimeDir)), \"runtime\"));";
        signature |= line == "async function runDesktopCli(runtimeDir, supportDir) {";
      }
      if (calls != 1 || !(single || (dual && signature)))
        throw new InvalidDataException("Unpacked CLI cannot locate the sibling runtime. Original archive retained.");
    }

    // A broker return code, or the mere existence of a process, is not an acknowledgement.
    public string ReadPhase() {
      var row = json.Deserialize<Dictionary<string,object>>(File.ReadAllText(state));
      if (!String.Equals(row["token"] as string, token, StringComparison.Ordinal))
        throw new InvalidDataException("Handoff superseded by another attempt.");
      return (string)row["phase"];
    }

    public bool StartupExpired { get { return coordinated && DateTime.UtcNow >= deadline; } }

    void CheckOwner() {
      var current = ReadPhase();
      if (coordinated && current != (phase ?? "starting"))
        throw new InvalidDataException("Handoff state has advanced or been cancelled.");
    }

    void Publish(byte[] bytes, string next) {
      string temp = state + "." + token + "." + Guid.NewGuid().ToString("N") + ".tmp";
      var timer = Stopwatch.StartNew();
      bool staged = false;
      try {
        while (true) {
          bool publishing = false;
          try {
            bool exists = Exists(state);
            if (exists) CheckOwner();
            else if (coordinated) throw new InvalidDataException("Missing handoff request.");
            if (!staged) {
              using (var stream = File.Open(temp, FileMode.CreateNew, FileAccess.Write, FileShare.None)) {
                if (exists) {
                  const AccessControlSections section = AccessControlSections.Access;
                  var acl = File.GetAccessControl(state, section).GetSecurityDescriptorSddlForm(section);
                  if (File.GetAccessControl(temp, section).GetSecurityDescriptorSddlForm(section) != acl) {
                    var copy = new FileSecurity();
                    copy.SetSecurityDescriptorSddlForm(acl, section);
                    File.SetAccessControl(temp, copy);
                  }
                }
                stream.Write(bytes, 0, bytes.Length);
              }
              staged = true;
            }
            if (phase == null && next != "failed" && StartupExpired)
              throw new TimeoutException("Handoff expired before startup acknowledgement.");
            if (exists) {
              publishing = true;
              HandoffState.Publish(temp, state);
            } else File.Move(temp, state);
            return;
          } catch (Exception e) {
            var code = Code(e);
            if (timer.ElapsedMilliseconds >= 3000 ||
                (code != 32 && code != 33 && !(publishing && code == 5))) throw;
            if (!staged) File.Delete(temp);
            Thread.Sleep(50);
          }
        }
      } finally { if (File.Exists(temp)) File.Delete(temp); }
    }

    void Log(string message) {
      try {
        Exists(state + ".log");
        File.AppendAllText(state + ".log", DateTime.UtcNow.ToString("o") + " " + message + Environment.NewLine);
      } catch (Exception e) { Console.Error.WriteLine("Cannot append handoff log: " + e.Message); }
    }

    void Save(string next, string detail = "", Exception cause = null) {
      var error = cause == null ? null : new { win32_code = Code(cause), hresult = cause.HResult,
        type = cause.GetType().FullName, stage = phase ?? "validation" };
      var row = new { token, pid, phase = next, updated_at = DateTime.UtcNow.ToString("o"),
        detail, backup, archive_sha256 = expected, error };
      Publish(Encoding.UTF8.GetBytes(json.Serialize(row)), next);
      phase = next;
      Log(next + " " + detail);
    }

    // Re-enumerate after every wake and again after hashing. A relaunch or a
    // second process at the same path keeps the archive sealed.
    bool HostRunning(int wait) {
      var processes = Process.GetProcessesByName(Path.GetFileNameWithoutExtension(exe));
      try {
        foreach (var process in processes) {
          try {
            var module = process.MainModule;
            if (module == null) {
              if (process.HasExited) continue;
              throw new IOException("Cannot identify a same-name desktop process.");
            }
            if (!Same(module.FileName, exe)) continue;
            if (wait > 0) process.WaitForExit(wait);
            return true;
          } catch (InvalidOperationException) { if (!process.HasExited) throw; }
            catch (Win32Exception) { if (!process.HasExited) throw; }
        }
        return false;
      } finally { foreach (var process in processes) process.Dispose(); }
    }

    int Swap(int timeout, int poll) {
      ValidateTarget();
      if (Exists(archive)) expected = Hash(archive);
      if (!String.IsNullOrEmpty(sourceHash) && expected != null && !Same(sourceHash, expected))
        throw new InvalidDataException("Archive changed before handoff. Original retained.");
      Save("waiting_for_quit");
      var timer = Stopwatch.StartNew();
      while (timer.Elapsed.TotalSeconds < timeout) {
        if (HostRunning(poll)) {
          if (phase != "waiting_for_quit") Save("waiting_for_quit");
          continue;
        }
        if (!Exists(archive)) { Save("already_unsealed"); return 0; }
        // Publishing can wait for a reader. Revalidate after that wait.
        Save("moving");
        ValidateTarget();
        if (Hash(archive) != expected) throw new InvalidDataException("Archive changed while waiting; original retained.");
        CheckOwner();
        if (HostRunning(0)) { Save("waiting_for_quit"); continue; }
        try {
          File.Move(archive, backup); // No overwrite, even on a retry.
        } catch (IOException e) {
          if (Code(e) != 32 && Code(e) != 33) throw;
          Save("waiting_for_unlock", e.Message, e);
          Thread.Sleep(poll);
          continue;
        }
        if (Exists(archive) || !Exists(backup) || Hash(backup) != expected)
          throw new IOException("Archive move verification failed; inspect the preserved backup before opening DSH.");
        Save("complete", "Archive preserved. Open DSH manually to load disk patches.");
        return 0;
      }
      Save("expired", "Timed out; original archive retained. Last wait: " + phase);
      return 2;
    }

    public int Run(int timeout, int poll) {
      string pending = archive + ".rename-pending";
      try {
        if (!coordinated) return Swap(timeout, poll);
        // Deny concurrent writes to the attempt marker until after verification.
        using (var owner = new StreamReader(File.Open(pending, FileMode.Open, FileAccess.Read, FileShare.Read))) {
          if (owner.ReadToEnd().Trim() != token) return 3;
          CheckOwner();
          int result = Swap(timeout, poll);
          if (result != 0) return result;
        }
        // The verified terminal state must survive a cleanup error.
        try { if (Exists(pending) && File.ReadAllText(pending).Trim() == token) File.Delete(pending); }
        catch (Exception e) { Log("pending_cleanup_failed " + e.Message); }
        return 0;
      } catch (Exception e) {
        try { Save("failed", e.Message, e); }
        catch (Exception secondary) {
          Log("token=" + token + " helper_pid=" + pid + " failed_to_save_failure primary_hresult=" +
            e.HResult + " primary_win32=" + Code(e) + " state_write_hresult=" + secondary.HResult + " detail=" + e.Message);
        }
        return 1;
      }
    }
  }
}
