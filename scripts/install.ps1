# Windows PowerShell 5.1+ / PowerShell 7. No admin, global PATH edits, or restart.
[CmdletBinding()]
param(
    [string]$DshExe = $env:DSH_EXE,
    [string]$DshHome = $env:DSH_HOME,
    [string]$Profile = $env:DSH_PROFILE,
    [string]$Version = $env:PURGE_VERSION,
    [switch]$DryRun
)
$ErrorActionPreference = 'Stop'
function Find-DshExecutable {
    if ($DshExe) {
        if (-not (Test-Path -LiteralPath $DshExe -PathType Leaf)) { throw 'DshExe does not exist.' }
        return (Resolve-Path -LiteralPath $DshExe).Path
    }
    $candidates = @()
    $candidates += @(Get-Process -ErrorAction SilentlyContinue | Where-Object { $_.ProcessName -in @('DeepSeek Harness', 'DSH Desktop') } | ForEach-Object { $_.Path })
    foreach ($key in @('HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*', 'HKLM:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*')) {
        foreach ($entry in @(Get-ItemProperty $key -ErrorAction SilentlyContinue | Where-Object { $_.DisplayName -in @('DeepSeek Harness', 'DSH Desktop') })) {
            if ($entry.InstallLocation) { foreach ($name in @('DeepSeek Harness.exe', 'DSH Desktop.exe')) { $candidates += Join-Path $entry.InstallLocation $name } }
        }
    }
    foreach ($base in @($env:LOCALAPPDATA, $env:ProgramFiles)) {
        if ($base) {
            foreach ($suffix in @('Programs\DSH Desktop\DSH Desktop.exe', 'DSH Desktop\DSH Desktop.exe', 'Programs\DeepSeek Harness\DeepSeek Harness.exe', 'Programs\deepseek-harness\DeepSeek Harness.exe', 'DeepSeek Harness\DeepSeek Harness.exe')) {
                $candidates += Join-Path $base $suffix
            }
        }
    }
    $found = @($candidates | Where-Object { $_ -and (Test-Path -LiteralPath $_ -PathType Leaf) } | ForEach-Object { (Resolve-Path -LiteralPath $_).Path } | Sort-Object -Unique)
    if ($found.Count -ne 1) { throw 'Cannot uniquely locate DSH Desktop. Run again with -DshExe "C:\path\DeepSeek Harness.exe".' }
    return $found[0]
}
function ConvertTo-NativeArgument([string]$Value) {
    # ProcessStartInfo.Arguments is one command line on .NET Framework.
    $escaped = [regex]::Replace($Value, '(\\*)"', '$1$1\"')
    $escaped = [regex]::Replace($escaped, '(\\+)$', '$1$1')
    return '"' + $escaped + '"'
}
$runtime = Find-DshExecutable
$temporary = Join-Path ([IO.Path]::GetTempPath()) ('purge-bootstrap-' + [guid]::NewGuid().ToString('N'))
$previousProtocol = [Net.ServicePointManager]::SecurityProtocol
try {
    [void](New-Item -ItemType Directory -Path $temporary)
    $bootstrap = Join-Path $temporary 'bootstrap-install.mjs'
    [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
    $bootstrapRef = 'v1.9.11'
    Invoke-WebRequest -UseBasicParsing -TimeoutSec 90 -Uri "https://raw.githubusercontent.com/kingcharleslzy-ai/dsh-purge/$bootstrapRef/scripts/bootstrap-install.mjs" -OutFile $bootstrap
    if ($env:PURGE_BOOTSTRAP_SHA256) {
        $actualHash = (Get-FileHash -LiteralPath $bootstrap -Algorithm SHA256).Hash.ToLowerInvariant()
        if ($actualHash -ne $env:PURGE_BOOTSTRAP_SHA256.Trim().ToLowerInvariant()) {
            throw "bootstrap-install.mjs SHA256 mismatch: expected $($env:PURGE_BOOTSTRAP_SHA256), got $actualHash"
        }
    }
    $arguments = @($bootstrap)
    if ($Profile) { $arguments += "--profile=$Profile" }
    if ($Version) { $arguments += "--version=$Version" }
    if ($DryRun) { $arguments += '--dry-run' }
    # Keep the original process handle even if the bootstrap exits immediately.
    # The GUI runtime itself awaits migration before returning its exit code.
    $start = [Diagnostics.ProcessStartInfo]::new()
    $start.FileName = $runtime
    $start.Arguments = ($arguments | ForEach-Object { ConvertTo-NativeArgument $_ }) -join ' '
    if ($PWD.Provider.Name -eq 'FileSystem') { $start.WorkingDirectory = $PWD.ProviderPath }
    $start.UseShellExecute = $false
    $start.CreateNoWindow = $true
    $start.EnvironmentVariables['ELECTRON_RUN_AS_NODE'] = '1'
    if ($DshHome) { $start.EnvironmentVariables['DSH_HOME'] = $DshHome }
    $start.RedirectStandardOutput = $true
    $start.RedirectStandardError = $true
    $start.StandardOutputEncoding = [Text.Encoding]::UTF8
    $start.StandardErrorEncoding = [Text.Encoding]::UTF8
    $process = [Diagnostics.Process]::Start($start)
    try {
        # Drain both pipes before waiting so a full error pipe cannot block exit.
        $stdout = $process.StandardOutput.ReadToEndAsync()
        $stderr = $process.StandardError.ReadToEndAsync()
        $process.WaitForExit()
        $code = $process.ExitCode
        foreach ($stream in @($stdout, $stderr)) {
            $text = $stream.GetAwaiter().GetResult()
            if ($text) { Write-Output $text.TrimEnd("`r", "`n") }
        }
    } finally {
        $process.Dispose()
    }
    if ($code -ne 0) { throw "Installer failed (exit $code). Keep the reported backup; do not clear lockfiles or disable verification." }
} finally {
    [Net.ServicePointManager]::SecurityProtocol = $previousProtocol
    # This folder owns only the bootstrap. Never recursively remove reparse targets.
    if (Test-Path -LiteralPath $temporary) {
        try {
            if (Test-Path -LiteralPath $bootstrap) { Remove-Item -LiteralPath $bootstrap -Force -ErrorAction Stop }
            [IO.Directory]::Delete($temporary, $false)
        } catch { Write-Warning "Bootstrap cleanup incomplete; temporary files retained." }
    }
}
