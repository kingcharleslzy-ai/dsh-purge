$ErrorActionPreference = 'Stop'
# A desktop launched from pwsh can inherit PowerShell 7 module paths. Load the
# system modules belonging to this Windows PowerShell process.
$env:PSModulePath = Join-Path $PSHOME 'Modules'
$log = $env:DSH_UPDATE_LOG
$exe = $env:DSH_UPDATE_EXE
$installer = $env:DSH_UPDATE_FILE
$expected = $env:DSH_UPDATE_VERSION
$installerCode = $null
function Write-State($phase, $detail) {
    $row = [ordered]@{ time = [DateTime]::UtcNow.ToString('o'); phase = $phase; expected = $expected; installerCode = $installerCode; detail = $detail }
    [IO.File]::AppendAllText($log, (($row | ConvertTo-Json -Compress) + [Environment]::NewLine))
}
# The desktop can take up to ten minutes to exit after the JavaScript check.
# Enumerate one physical directory at a time: never recurse through a junction.
function Assert-RuntimeTree([IO.FileSystemInfo]$root) {
    if ($root.Attributes -band [IO.FileAttributes]::ReparsePoint) { throw "Unsafe runtime link before upgrade: $($root.FullName)" }
    if (-not ($root -is [IO.DirectoryInfo])) { throw "Invalid runtime directory: $($root.FullName)" }
    foreach ($item in $root.GetFileSystemInfos()) {
        if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) { throw "Unsafe runtime link before upgrade: $($item.FullName)" }
        if ($item -is [IO.DirectoryInfo]) { Assert-RuntimeTree $item }
    }
}
function Assert-UpgradeLayout([IO.DirectoryInfo]$resources) {
    if ($resources.Attributes -band [IO.FileAttributes]::ReparsePoint) { throw "Linked resources directory: $resources" }
    foreach ($entry in $resources.GetFileSystemInfos()) {
        if ($entry.Name -eq '.purge-runtime-repair.lock') { throw "Runtime repair is still in progress" }
        if ($entry.Name -eq 'runtime') { Assert-RuntimeTree $entry; continue }
        if ($entry.Name -notmatch '^app(\.asar\.unpacked|\.dshpurge-(next|prev|failed)(-.+)?)?$') { continue }
        if ($entry.Attributes -band [IO.FileAttributes]::ReparsePoint) { throw "Linked application directory: $entry" }
        foreach ($item in $entry.GetFileSystemInfos('runtime*')) {
            if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) { throw "Unsafe runtime link before upgrade: $($item.FullName)" }
            if ($item -is [IO.DirectoryInfo]) { Assert-RuntimeTree $item }
        }
    }
}
# A successful installer exit and a new EXE are possible even after the
# old uninstaller removed the new runtime through an absolute junction.
function Assert-InstalledRuntime([IO.DirectoryInfo]$resources) {
    Assert-UpgradeLayout $resources
    $primary = Join-Path $resources.FullName 'runtime\primary-runtime'
    foreach ($relative in 'dependencies\pnpm\bin\pnpm.mjs','dependencies\node\bin\node.exe') {
        $file = [IO.FileInfo](Join-Path $primary $relative)
        if (!$file.Exists -or !$file.Length) {
            throw "Incomplete desktop runtime after update: $($file.FullName). Repair with the matching signed installer."
        }
    }
}
$stream = $null
try {
    $parent = [Diagnostics.Process]::GetProcessById([int]$env:DSH_UPDATE_PARENT)
    $stream = [IO.File]::Open($installer, 'Open', 'Read', 'Read')
    $hash = [Security.Cryptography.SHA512]::Create()
    try { $actual = [Convert]::ToBase64String($hash.ComputeHash($stream)) } finally { $hash.Dispose() }
    if ($actual -cne $env:DSH_UPDATE_HASH) { throw 'SHA512 mismatch' }
    $signature = Get-AuthenticodeSignature -LiteralPath $installer
    if ($signature.Status -ne 'Valid' -or $signature.SignerCertificate.GetNameInfo('SimpleName', $false) -ne 'Hangzhou DeepSeek Artificial Intelligence Co., Ltd.') {
        throw "Invalid official installer signature: $($signature.Status)"
    }
    Write-State 'waiting-for-exit' $null
    if (-not $parent.WaitForExit(600000)) { throw 'Desktop did not exit within ten minutes; installer was not launched' }
    if (-not [IO.File]::Exists($log + '.confirmed')) { throw 'The host did not acknowledge this handoff; installer was not launched' }
    $env:ELECTRON_RUN_AS_NODE = $null
    $target = [IO.Path]::GetDirectoryName($exe)
    Assert-UpgradeLayout (Join-Path $target 'resources')
    Write-State 'installing' $null
    $run = Start-Process -FilePath $installer -ArgumentList ("--updated /S /D=" + $target) -WorkingDirectory $env:TEMP -PassThru -Wait
    $installerCode = $run.ExitCode
    if ($installerCode -ne 0) { throw "Official installer exited with code $installerCode" }
    $version = (Get-Item -LiteralPath $exe).VersionInfo.FileVersion
    if ($version -cne $expected) { throw "Expected $expected, found $version after install" }
    Assert-InstalledRuntime (Join-Path $target 'resources')
    Write-State 'installed' $version
} catch {
    Write-State 'failed' $_.Exception.Message
    exit 1
} finally {
    if ($null -ne $stream) { $stream.Dispose() }
}
