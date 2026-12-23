// .NET Framework GUI worker. The desktop and its bundled Node must both be
// free to exit and be replaced. Only the two fixed Windows cmdlets below run.
using System;
using System.Diagnostics;
using System.IO;
using System.Management.Automation;
using System.Management;
using System.Runtime.InteropServices;
using System.Threading;
using System.Security.Cryptography;
using System.Security.Cryptography.X509Certificates;
using System.Text.RegularExpressions;
using System.Web.Script.Serialization;

internal static class OfficialInstaller
{
    const string Publisher = "Hangzhou DeepSeek Artificial Intelligence Co., Ltd.";
    static readonly string Log = Environment.GetEnvironmentVariable("DSH_UPDATE_LOG");
    static readonly string Expected = Environment.GetEnvironmentVariable("DSH_UPDATE_VERSION");
    static int? installerCode;

    static void WriteState(string phase, string detail)
    {
        var row = new { time = DateTime.UtcNow.ToString("o"), phase, expected = Expected, installerCode, detail };
        File.AppendAllText(Log, new JavaScriptSerializer().Serialize(row) + Environment.NewLine);
    }

    // Do not evaluate script text or interpolate user-controlled paths into commands.
    static T InvokeOne<T>(PowerShell command)
    {
        var result = command.Invoke<T>();
        if (command.Streams.Error.Count > 0) throw command.Streams.Error[0].Exception;
        if (result.Count != 1) throw new InvalidOperationException("Unexpected Windows cmdlet result");
        return result[0];
    }

    static void VerifySignature(string file)
    {
        using (var ps = PowerShell.Create())
        {
            ps.AddCommand(@"Microsoft.PowerShell.Security\Get-AuthenticodeSignature")
                .AddParameter("LiteralPath", file).AddParameter("ErrorAction", ActionPreference.Stop);
            var signature = InvokeOne<Signature>(ps);
            if (signature.Status != SignatureStatus.Valid || signature.SignerCertificate == null)
                throw new InvalidDataException("Invalid official installer signature: " + signature.Status);
            if (signature.SignerCertificate.GetNameInfo(X509NameType.SimpleName, false) != Publisher)
                throw new InvalidDataException("Unexpected official installer publisher");
        }
    }

    static int Install(string file, string target)
    {
        // Wait for the installer process tree. NSIS consumes the rest of the line after /D=.
        using (var ps = PowerShell.Create())
        {
            ps.AddCommand(@"Microsoft.PowerShell.Management\Start-Process")
                .AddParameter("FilePath", file).AddParameter("ArgumentList", "--updated /S /D=" + target)
                .AddParameter("WorkingDirectory", Path.GetTempPath()).AddParameter("PassThru")
                .AddParameter("Wait").AddParameter("ErrorAction", ActionPreference.Stop);
            using (var run = InvokeOne<Process>(ps)) return run.ExitCode;
        }
    }

    static void RejectLink(FileSystemInfo item)
    {
        if ((item.Attributes & FileAttributes.ReparsePoint) != 0)
            throw new IOException("Unsafe runtime link before upgrade: " + item.FullName);
    }

    // Inspect one level at a time. Never enumerate through a junction, including
    // an archived or staged app created after the coordinator's first check.
    static void CheckTree(FileSystemInfo item)
    {
        RejectLink(item);
        var dir = item as DirectoryInfo;
        if (dir != null)
            foreach (var child in dir.EnumerateFileSystemInfos()) CheckTree(child);
    }

    static void CheckLayout(string resources)
    {
        var root = new DirectoryInfo(resources);
        RejectLink(root);
        foreach (var entry in root.EnumerateFileSystemInfos())
        {
            if (entry.Name.Equals(".purge-runtime-repair.lock", StringComparison.OrdinalIgnoreCase))
                throw new IOException("Runtime repair is still in progress");
            if (entry.Name.Equals("runtime", StringComparison.OrdinalIgnoreCase))
            {
                CheckTree(entry);
                if (!(entry is DirectoryInfo)) throw new IOException("Invalid runtime directory: " + entry.FullName);
            }
            else if (Regex.IsMatch(entry.Name, @"^app(\.asar\.unpacked|\.dshpurge-(next|prev|failed)(-.+)?)?$",
                                   RegexOptions.IgnoreCase | RegexOptions.CultureInvariant))
            {
                RejectLink(entry);
                if (!(entry is DirectoryInfo)) throw new IOException("Invalid app directory: " + entry.FullName);
                foreach (var item in ((DirectoryInfo)entry).EnumerateFileSystemInfos("runtime*")) CheckTree(item);
            }
        }
    }

    static void CheckInstalledRuntime(string resources)
    {
        CheckLayout(resources);
        foreach (var relative in new[] { @"pnpm\bin\pnpm.mjs", @"node\bin\node.exe" })
        {
            var file = new FileInfo(Path.Combine(resources, @"runtime\primary-runtime\dependencies", relative));
            if (!file.Exists || file.Length == 0)
                throw new IOException("Incomplete desktop runtime after update: " + file.FullName +
                                      ". Repair with the matching signed installer.");
        }
    }

    static int Main(string[] args)
    {
        // Explicit, disjoint protocols. Archive handoff never reads installer
        // environment variables or initializes a PowerShell runspace.
        return args.Length == 0 ? UpdateDesktop() : ArchiveLauncher.Start(args);
    }

    static int UpdateDesktop()
    {
        try
        {
            var exe = Environment.GetEnvironmentVariable("DSH_UPDATE_EXE");
            var installer = Environment.GetEnvironmentVariable("DSH_UPDATE_FILE");
            var target = Path.GetDirectoryName(exe);
            var resources = Path.Combine(target, "resources");
            Environment.SetEnvironmentVariable("PSModulePath",
                Path.Combine(Environment.SystemDirectory, @"WindowsPowerShell\v1.0\Modules"));
            using (var parent = Process.GetProcessById(int.Parse(Environment.GetEnvironmentVariable("DSH_UPDATE_PARENT"))))
            using (var stream = File.Open(installer, FileMode.Open, FileAccess.Read, FileShare.Read))
            {
                using (var hash = SHA512.Create())
                    if (Convert.ToBase64String(hash.ComputeHash(stream)) != Environment.GetEnvironmentVariable("DSH_UPDATE_HASH"))
                        throw new InvalidDataException("SHA512 mismatch");
                VerifySignature(installer);
                WriteState("waiting-for-exit", null);
                if (!parent.WaitForExit(600000))
                    throw new TimeoutException("Desktop did not exit within ten minutes; installer was not launched");
                var confirmation = new FileInfo(Log + ".confirmed");
                if (!confirmation.Exists || confirmation.Length != 0)
                    throw new IOException("The host did not acknowledge this handoff; installer was not launched");
                RejectLink(confirmation);
                Environment.SetEnvironmentVariable("ELECTRON_RUN_AS_NODE", null);
                CheckLayout(resources);
                WriteState("installing", null);
                installerCode = Install(installer, target);
                if (installerCode != 0) throw new IOException("Official installer exited with code " + installerCode);
                var version = FileVersionInfo.GetVersionInfo(exe).FileVersion;
                if (version != Expected) throw new IOException("Expected " + Expected + ", found " + version + " after install");
                CheckInstalledRuntime(resources);
                WriteState("installed", version);
            }
            return 0;
        }
        catch (Exception error)
        {
            if (!String.IsNullOrEmpty(Log))
            {
                try { WriteState("failed", error.Message); }
                catch (IOException) { }
                catch (UnauthorizedAccessException) { }
            }
            return 1;
        }
    }
}

// The ordinary case runs directly. A launcher owned by a closing desktop job
// needs the existing same-user, local WMI handoff (#89). Only this executable
// can be started and it receives fixed data arguments, never a command/script.
internal static class ArchiveLauncher
{
    [DllImport("kernel32.dll", SetLastError = true)]
    static extern bool IsProcessInJob(IntPtr process, IntPtr job, out bool member);

    static bool InJob()
    {
        using (var self = Process.GetCurrentProcess())
        {
            bool member;
            if (!IsProcessInJob(self.Handle, IntPtr.Zero, out member))
                throw new System.ComponentModel.Win32Exception(Marshal.GetLastWin32Error());
            return member;
        }
    }

    static uint StartWorker(string[] args, out int pid)
    {
        string binary = System.Reflection.Assembly.GetExecutingAssembly().Location;
        string command = "\"" + binary + "\" --archive-worker";
        for (int i = 1; i < args.Length; i++)
        {
            if (args[i].Contains("\"") || args[i].EndsWith("\\")) throw new ArgumentException("Invalid file argument");
            command += " \"" + args[i] + "\"";
        }
        using (var service = new ManagementClass("Win32_Process"))
        using (var input = service.GetMethodParameters("Create"))
        {
            input["CommandLine"] = command;
            input["CurrentDirectory"] = Path.GetDirectoryName(binary);
            using (var output = service.InvokeMethod("Create", input, null))
            {
                pid = Convert.ToInt32(output["ProcessId"]);
                return Convert.ToUInt32(output["ReturnValue"]);
            }
        }
    }

    // Access denied or an unreadable process handle does not prove an exit.
    static bool Gone(int pid, ref Process observed, ref string code)
    {
        try
        {
            if (observed == null) observed = Process.GetProcessById(pid);
            if (!observed.HasExited) return false;
            code = observed.ExitCode.ToString();
            return true;
        }
        catch (ArgumentException) { return true; }
        catch (InvalidOperationException) { return false; }
        catch (System.ComponentModel.Win32Exception) { return false; }
    }

    static void Trace(string marker, string line)
    {
        using (var stream = File.Open(marker + ".broker.log", FileMode.Append, FileAccess.Write, FileShare.ReadWrite))
        using (var writer = new StreamWriter(stream)) writer.WriteLine(line);
    }

    internal static int Start(string[] args)
    {
        Guid id;
        if (args.Length != 9 || (args[0] != "--archive" && args[0] != "--archive-worker") ||
            !Guid.TryParseExact(args[1], "D", out id) ||
            !Path.IsPathRooted(args[2]) || !Path.IsPathRooted(args[3]) ||
            !String.Equals(Path.GetFileName(args[3]), "app.asar", StringComparison.OrdinalIgnoreCase)) return 2;
        string marker = args[3] + ".purge-handoff.json";
        string prefix = "purge_broker token=" + args[1] + " stage=";
        string stage = "request", created = "-", exit = "unknown";
        int pid = 0;
        Process observed = null;
        try
        {
            Trace(marker, prefix + "entered");
            var transaction = new Purge.ArchiveHandoff(args[2], args[3], marker, args[1],
                args[4], args[5], args[6], args[7], args[8]);
            if (transaction.ReadPhase() != "starting") return 3;
            stage = "timeout";
            if (transaction.StartupExpired) throw new TimeoutException();
            stage = "job_query";
            if (args[0] == "--archive-worker" || !InJob())
            {
                stage = "validating";
                Trace(marker, prefix + stage);
                return transaction.Run(1800, 500);
            }
            stage = "create";
            Trace(marker, prefix + stage);
            uint result = StartWorker(args, out pid);
            created = result.ToString();
            if (result != 0 || pid <= 0) throw new IOException("Local WMI creation failed");
            Trace(marker, prefix + "created pid=" + pid);
            while (!transaction.StartupExpired)
            {
                try { if (transaction.ReadPhase() != "starting") return 0; }
                catch (IOException) { /* replacement in progress */ }
                if (Gone(pid, ref observed, ref exit))
                {
                    stage = "child_exit";
                    if (transaction.ReadPhase() != "starting") return 0;
                    throw new IOException("Worker stopped before acknowledgement");
                }
                Thread.Sleep(100);
            }
            stage = "timeout";
            throw new TimeoutException();
        }
        catch (Exception error)
        {
            var native = error as System.ComponentModel.Win32Exception;
            string code = native == null ? "-" : native.NativeErrorCode.ToString();
            try { Trace(marker, prefix + stage + " win32=" + code + " create=" + created +
                " pid=" + (pid > 0 ? pid.ToString() : "-") + " child_exit=" + exit); }
            catch (IOException) { }
            catch (UnauthorizedAccessException) { }
            return 1;
        }
        finally { if (observed != null) observed.Dispose(); }
    }
}
