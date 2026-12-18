// .NET Framework GUI worker. The desktop and its bundled Node must both be
// free to exit and be replaced. Only the two fixed Windows cmdlets below run.
using System;
using System.Diagnostics;
using System.IO;
using System.Management.Automation;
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

    static int Main()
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
