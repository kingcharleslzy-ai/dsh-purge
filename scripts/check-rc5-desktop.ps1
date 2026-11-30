# Run only on a disposable test account. Do not reuse a user's installation.
param([switch]$Upgrade)
$ErrorActionPreference = 'Stop'
if ($env:RUNNER_ENVIRONMENT -ne 'github-hosted' -or $env:RUNNER_OS -ne 'Windows') {
    throw 'Requires a GitHub-hosted Windows runner'
}
$root = Join-Path $env:RUNNER_TEMP ('desktop-baseline-' + [guid]::NewGuid())
New-Item $root -ItemType Directory | Out-Null
$installer = Join-Path $root 'installer.exe'
$target = Join-Path $root 'DSH'
$exe = Join-Path $target 'DeepSeek Harness.exe'
$version = '0.2.2-rc.5'
function Install-Official([string]$release) {
    $url = "https://download.deepseek.com/dsh-desk/bin/win-x64/deepseek-harness-$release-win-x64.exe"
    & curl.exe --fail --location --retry 2 --max-time 240 --output $installer $url
    if ($LASTEXITCODE) { throw "Installer download failed: $LASTEXITCODE" }
    $signature = Get-AuthenticodeSignature $installer
    if ($signature.Status -ne 'Valid' -or $signature.SignerCertificate.GetNameInfo('SimpleName', $false) -ne 'Hangzhou DeepSeek Artificial Intelligence Co., Ltd.') { throw 'Installer signer mismatch' }
    $install = Start-Process $installer -ArgumentList ("/S /D=" + $target) -Wait -PassThru
    if ($install.ExitCode -ne 0 -or (Get-Item $exe).VersionInfo.FileVersion -ne $release) { throw 'Installation or version check failed' }
}
if ($Upgrade) { Install-Official '0.2.2-rc.3' }
Install-Official $version

$env:EVIDENCE_RESOURCES = Join-Path $target 'resources'
$env:INSTALLER_SHA = (Get-FileHash $installer).Hash.ToLowerInvariant()
node ./scripts/sidecar-evidence.cjs
if ($LASTEXITCODE) { exit $LASTEXITCODE }
