# Both the real installer and the legacy junction are confined to a fresh hosted VM.
param([ValidateSet('legacy','control','migrated','dual','rc5-control','rc5-live','rc5-backup','rc5-guard','candidate')][string]$Mode,
      [string]$Candidate)
$ErrorActionPreference = 'Stop'

# Only immutable, digest-pinned public installers may be shared across test
# runs. The caller still checks the publisher on its own disposable copy.
function Save-DesktopInstaller([string]$Url, [string]$Path, [string[]]$Hash) {
    $cache = $env:PURGE_TEST_INSTALLER_CACHE
    if (!$cache -or !$Hash.Count) { Receive-DesktopInstaller $Url $Path; return }
    if (![IO.Path]::IsPathFullyQualified($cache) -or
        $Url -cnotmatch '^https://download\.deepseek\.com/dsh-desk/bin/(win-x64|mac-arm64)/(stable/|develop/)?deepseek-harness-[0-9A-Za-z.-]+\.(exe|zip)$' -or
        @($Hash -notmatch '^[0-9a-f]{64}$').Count) { throw 'Invalid test cache directory, installer URL or digest' }
    $dir = [IO.Directory]::CreateDirectory($cache)
    if ($dir.Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'Installer cache must be a real directory' }
    $stage = Join-Path $dir.FullName ('.incoming-' + [guid]::NewGuid())
    $copy = "$Path.$([guid]::NewGuid()).tmp"
    try {
        foreach ($digest in $Hash) {
            $entry = Join-Path $dir.FullName ($digest.ToLowerInvariant() + '.installer')
            try { $item = Get-Item -LiteralPath $entry -Force -ErrorAction Stop }
            catch [System.Management.Automation.ItemNotFoundException] { continue }
            if ($item.PSIsContainer -or ($item.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
                throw "Unsafe installer cache entry: $entry"
            }
            if ($item.Length -gt 0 -and $item.Length -le 512MB) {
                [IO.File]::Copy($entry, $copy)
                if ((Get-FileHash -LiteralPath $copy -Algorithm SHA256).Hash -eq $digest) {
                    [IO.File]::Move($copy, $Path, $true)
                    Write-Host "Verified installer cache hit: $digest"
                    return
                }
                [IO.File]::Delete($copy)
            }
            Write-Warning "Invalid installer cache entry $digest. Fetching a verified replacement."
        }
        [void][IO.Directory]::CreateDirectory($stage)
        $download = Join-Path $stage 'download'
        Receive-DesktopInstaller $Url $download
        $actual = (Get-FileHash -LiteralPath $download -Algorithm SHA256).Hash
        if ($actual -notin $Hash) { throw "Incorrect installer digest for $Url" }
        [IO.File]::Copy($download, $copy)
        [IO.File]::Move($download, (Join-Path $dir.FullName ($actual.ToLowerInvariant() + '.installer')), $true)
        [IO.File]::Move($copy, $Path, $true)
        Write-Host "Verified installer cached: $actual"
    } finally {
        [IO.File]::Delete($copy)
        if ([IO.Directory]::Exists($stage)) { [IO.Directory]::Delete($stage, $true) }
    }
}

# One bounded client handles the probe and all chunks.
function Receive-DesktopInstaller([string]$Url, [string]$Path) {
    $chunk = 16MB
    $client = [System.Net.Http.HttpClient]::new()
    $client.MaxResponseContentBufferSize = $chunk
    $client.Timeout = [timespan]::FromSeconds(120)
    $size = 0L
    try {
        foreach ($probe in $true,$false) {
            $parts = if ($probe) { 0 } else { 0..([int][Math]::Ceiling($size / $chunk) - 1) }
            $received = @($parts | ForEach-Object -ThrottleLimit 4 -Parallel {
                $ErrorActionPreference = 'Stop'
                $index = $_
                $first = $index * $using:chunk
                $last = if ($using:probe) { 0L } else { [Math]::Min([long]($first + $using:chunk - 1), $using:size - 1) }
                $http = $using:client
                for ($attempt = 1; $attempt -le 3; $attempt++) {
                    $request = [System.Net.Http.HttpRequestMessage]::new('GET', $using:Url)
                    $request.Headers.Range = [System.Net.Http.Headers.RangeHeaderValue]::new($first, $last)
                    $response = $null
                    try {
                        $response = $http.Send($request)
                        $range = $response.Content.Headers.ContentRange
                        if ([int]$response.StatusCode -ne 206 -or $range.Unit -ne 'bytes' -or
                            $range.From -ne $first -or $range.To -ne $last -or !$range.HasLength -or
                            (!$using:probe -and $range.Length -ne $using:size)) {
                            throw "HTTP $([int]$response.StatusCode), Content-Range '$range'"
                        }
                        $bytes = $response.Content.ReadAsByteArrayAsync().GetAwaiter().GetResult()
                        if ($bytes.Length -ne $last - $first + 1) { throw "Received $($bytes.Length) bytes" }
                        break
                    } catch {
                        $failure = "Installer download failed for $using:Url bytes $first-$last (attempt $attempt): $_"
                        if ($attempt -eq 3) { throw $failure }
                        Write-Warning $failure
                        Start-Sleep -Seconds $attempt
                    } finally {
                        if ($response) { $response.Dispose() }
                        $request.Dispose()
                    }
                }
                if ($using:probe) { return $range.Length }
                [IO.File]::WriteAllBytes("$using:Path.part$index", $bytes)
                return $bytes.Length
            })
            if ($received.Count -ne $parts.Count) { throw "Incomplete installer download for $Url" }
            if ($probe) {
                $size = [long]$received[0]
                if ($size -le 0 -or $size -gt 512MB) { throw "Unexpected installer size $size for $Url" }
            }
        }
    } finally { $client.Dispose() }
    $output = [IO.File]::Create($Path)
    try {
        foreach ($i in $parts) {
            $part = "$Path.part$i"
            $inputFile = [IO.File]::OpenRead($part)
            try { $inputFile.CopyTo($output) } finally { $inputFile.Dispose() }
            [IO.File]::Delete($part)
        }
    } finally { $output.Dispose() }
}
if ($MyInvocation.InvocationName -eq '.') { return }
if ($env:RUNNER_ENVIRONMENT -ne 'github-hosted' -or $env:RUNNER_OS -ne 'Windows') { throw 'Hosted Windows only' }

$root = Join-Path $env:RUNNER_TEMP ('same-path-' + [guid]::NewGuid())
New-Item -ItemType Directory $root | Out-Null
$target = Join-Path $root 'DSH'
$resources = Join-Path $target 'resources'
$runtime = Join-Path $resources 'runtime'
$link = Join-Path $resources 'app/runtime'
$exe = Join-Path $target 'DeepSeek Harness.exe'
$env:DSH_HOME = Join-Path $root 'profile'
function Install-Signed([string]$Version,[string]$Channel,[string[]]$Hash,[string]$Flags) {
    $file = Join-Path $root "$Version.exe"
    Save-DesktopInstaller "https://download.deepseek.com/dsh-desk/bin/win-x64/${Channel}deepseek-harness-$Version-win-x64.exe" $file $Hash
    if ((Get-FileHash $file).Hash -notin $Hash) { throw "Incorrect installer digest $Version" }
    $sig = Get-AuthenticodeSignature $file
    if ($sig.Status -ne 'Valid' -or $sig.SignerCertificate.GetNameInfo('SimpleName',$false) -ne 'Hangzhou DeepSeek Artificial Intelligence Co., Ltd.') { throw 'Unexpected signer' }
    $proc = Start-Process $file -ArgumentList ("${Flags}/S /D=" + $target) -Wait -PassThru
    if ($proc.ExitCode -ne 0 -or (Get-Item $exe).VersionInfo.FileVersion -ne $Version) { throw "Installer failed $Version" }
}
if ($Mode -eq 'candidate') {
    $pkg = (Resolve-Path -LiteralPath $Candidate).Path
    # Keep the #657 stable path intact. Test the newest pinned preview on its own runner.
    $preview = $env:PURGE_TEST_DESKTOP_CHANNEL -eq 'develop'
    if (!$preview) {
        $baseline = Join-Path $root 'baseline.tgz'
        curl.exe -fsSL --retry 2 --max-time 120 -o $baseline https://github.com/kingcharleslzy-ai/dsh-purge/releases/download/v1.8.17/dsh-purge-community-1.8.17.tgz
        if ($LASTEXITCODE) { throw 'Historical plugin download failed' }
    }
    $plan = node --input-type=module -e @'
import {windowsRuntimes} from "./lib/windows-runtime-releases.mjs";
import {versionIsNewer} from "./lib/update-state.js";
const channel = process.env.PURGE_TEST_DESKTOP_CHANNEL ?? "stable";
if (!["stable","develop"].includes(channel)) throw Error("Unexpected Desktop channel");
const start = "0.3.0-rc.2";
let latest = "";
for (const [v, build] of windowsRuntimes) {
  if (build.channel === channel + "/" && versionIsNewer(v,latest)) latest = v;
}
if (!latest || (channel === "stable" && !versionIsNewer(latest,start))) throw Error("No pinned Desktop target for " + channel);
const steps = channel === "develop" ? {preview:latest} : {before:"0.2.2-rc.5", upgrade:start, after:latest};
console.log(JSON.stringify(Object.entries(steps).map(([step,version])=>({step,version,...windowsRuntimes.get(version)}))));
'@ | ConvertFrom-Json -NoEnumerate
    $expectedSteps = if ($preview) { 1 } else { 3 }
    if ($LASTEXITCODE -or $plan.Count -ne $expectedSteps) { throw 'Missing official build information' }
    $env:TEMP = $env:TMP = $env:RUNNER_TEMP
    foreach ($build in $plan) {
        $step = $build.step
        $release = $build.version
        $flags = if ($step -in 'before','preview') { '' } else { '--updated ' }
        $hashes = @($build.installer) + @($build.alternateInstallers | Where-Object { $_ } | ForEach-Object { $_.installer })
        Install-Signed $release $build.channel $hashes $flags
        node test/fixtures/windows-lifecycle.mjs $step $root $pkg $release
        if ($LASTEXITCODE) { throw "Desktop lifecycle failed on $release" }
    }
    return
}
if ($Mode -eq 'dual' -or $Mode -like 'rc5-*') {
    Install-Signed '0.2.1-rc.2' '' '72e4a8579f11b5428dd0a1506532777924adba7ecaacc710a7e429085796537f' ''
} else {
    Install-Signed '0.2.2-rc.5' '' '013e28bc8c714749331308386d814108336851914d243aa6bcfd14de1ab30923' ''
}
node --input-type=module -e @'
import fs from 'node:fs';
import path from 'node:path';
import {extractAsar,overlayAsarUnpacked,verifyStagedAsar} from './lib/extract-asar.js';
const root = process.argv[1];
const archive = path.join(root,'app.asar'), app = path.join(root,'app');
extractAsar(archive,app);
overlayAsarUnpacked(archive,app);
verifyStagedAsar(archive,app);
fs.renameSync(archive,archive+'.qa-backup');
'@ $resources
if ($LASTEXITCODE) { throw 'Extraction failed' }
if (!(Test-Path (Join-Path $runtime 'primary-runtime/dependencies/pnpm/bin/pnpm.mjs'))) { throw 'Missing original pnpm' }
if ($Mode -like 'rc5-*') {
    # #280 / #345: same signed builds and same destination in four separate VMs.
    # Only the two positive controls retain the obsolete junction during install.
    $old = Join-Path $root 'old.tgz'
    curl.exe -fsSL --retry 2 --max-time 120 -o $old 'https://github.com/kingcharleslzy-ai/dsh-purge/releases/download/v1.7.20/dsh-purge-community-1.7.20.tgz'
    if ($LASTEXITCODE -or (Get-FileHash $old).Hash -ne '5b3d66e804ea0b1cf6ef01035a292755ab9fea771b8f5338000954075dd6b45a') { throw 'Incorrect historical plugin digest' }
    tar.exe -xf $old -C $root package/lib package/package.json
    if ($LASTEXITCODE) { throw 'Cannot stage historical layout helper' }
    $pkg = npm pack --ignore-scripts --silent --pack-destination $root
    if ($LASTEXITCODE) { throw 'Cannot pack local plugin for the rc.5 CLI' }
    node scripts/check-upgrade-280.mjs before $root $Mode
    if ($LASTEXITCODE) { throw 'Could not prepare the rc.2 test layout' }
    # Sample the physical install path independently of the installer. A sample
    # can miss a short-lived state, so the final tree is verified separately.
    $observer = Start-ThreadJob -ArgumentList $root,$runtime -ScriptBlock {
        param($base,$dir)
        $meta = Join-Path $dir 'primary-runtime/runtime.json'
        $loader = Join-Path $dir 'primary-runtime/dependencies/pnpm/bin/pnpm.mjs'
        $end = [DateTime]::UtcNow.AddMinutes(10)
        $previous = ''
        $done = Join-Path $base 'stop'
        do {
            $version = 'absent'
            if ([IO.File]::Exists($meta)) {
                try { $version = ([IO.File]::ReadAllText($meta) | ConvertFrom-Json -ErrorAction Stop).desktopVersion }
                catch { $version = 'busy' }
            }
            $state = "runtime=$version pnpm=$([IO.File]::Exists($loader))"
            if ($state -ne $previous) { Write-Output "$([DateTime]::UtcNow.ToString('o')) $state"; $previous = $state }
            Start-Sleep -Milliseconds 25
        } while (![IO.File]::Exists($done) -and [DateTime]::UtcNow -lt $end)
    }
    try {
        Install-Signed '0.2.2-rc.5' 'stable/' '6482e4cab56c389c9dfa643a8e1dbc8c051d8e73944c6fca4a649234de4a5a2d' '--updated '
    } finally {
        [IO.File]::WriteAllText((Join-Path $root 'stop'),'done')
        # A thread job may no longer be registered when Receive-Job tries to
        # auto-remove it. This step owns a short-lived PowerShell process.
        Receive-Job -Job $observer -Wait -ErrorAction Stop
        if ($observer.State -ne 'Completed') { throw "Runtime observer ended in state $($observer.State)" }
    }
    $env:USERPROFILE = Join-Path $root 'user'
    node scripts/check-upgrade-280.mjs after $root $Mode (Join-Path $root $pkg)
    if ($LASTEXITCODE) { throw 'Signed runtime verification failed' }
    return
}
if ($Mode -ne 'control') {
    New-Item -ItemType Junction -Path $link -Target $runtime | Out-Null
    if ((Get-Item $link).LinkType -ne 'Junction' -or (Get-Item $link).Target -ne $runtime) { throw 'Unexpected link' }
}
if ($Mode -in 'migrated','dual') {
    $archive = npm pack --ignore-scripts --silent --pack-destination $root
    if ($LASTEXITCODE) { throw 'Pack failed' }
    node --input-type=module -e @'
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {checkDesktopCli} from './lib/desktop-pnpm.js';
import {ensureAppRuntimeLink,prepareWindowsUpgrade} from './lib/desktop-runtime.mjs';
const [resources,exe,tgz,mode] = process.argv.slice(1);
const cli = path.join(resources,'app/dsh/node_modules/@deepseek-ai/dsh-desktop-host/lib/cli.js');
const link = path.join(resources,'app/runtime');
const original = fs.readFileSync(cli,'utf8');
if (mode === 'dual') assert.ok(original.includes('await runDesktopCli(runtimeDir, join('));
else assert.equal(checkDesktopCli(cli),'0.2.2-rc.5');
prepareWindowsUpgrade(resources);
assert.equal(fs.lstatSync(link,{throwIfNoEntry:false}),undefined);
assert.equal(ensureAppRuntimeLink(resources).already,true);
assert.equal(fs.readFileSync(cli,'utf8'),original.replace('dirname(runtimeArchivePath(runtimeDir) ?? runtimeDir)','dirname(dirname(runtimeDir))'));
if (mode !== 'dual') assert.equal(checkDesktopCli(cli),'0.2.2-rc.5');
const profile = path.join(process.env.DSH_HOME,'profiles/desktop');
fs.mkdirSync(profile,{recursive:true});
fs.writeFileSync(path.join(profile,'package.json'),JSON.stringify({name:'dsh-profile-desktop',private:true,dependencies:{},dsh:{profile:{bundles:[]}}}));
fs.writeFileSync(path.join(profile,'pnpm-workspace.yaml'),'packages:\n  - .\n\nnodeLinker: hoisted\nautoInstallPeers: false\n');
fs.writeFileSync(path.join(profile,'cordis.patch.yml'),'[]\n');
execFileSync(exe,['--expose-internals',cli,'plugin','--profile','desktop','add',tgz],{
  cwd:profile,stdio:'inherit',timeout:180000,env:{...process.env,ELECTRON_RUN_AS_NODE:'1',DSH_PROFILE:'desktop'}
});
assert(fs.statSync(path.join(profile,'node_modules/dsh-purge-community/lib/index.js')).isFile());
assert.equal(fs.lstatSync(link,{throwIfNoEntry:false}),undefined);
// Use the real final handoff as well as the CLI. An earlier smoke test
// manually removed the ASAR and missed a second, single-argument-only check.
const {scheduleWindowsAsarHandoff,readWindowsAsarHandoff} = await import('./lib/windows-asar-handoff.js');
const {createHash} = await import('node:crypto');
const {setTimeout:wait} = await import('node:timers/promises');
const asar = path.join(resources,'app.asar');
const digest = file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex');
fs.renameSync(asar+'.qa-backup',asar);
const hash = digest(asar);
const immutableProfile = path.join(profile,'cordis.patch.yml');
const beforeHandoff = fs.readFileSync(immutableProfile,'utf8');
const request = scheduleWindowsAsarHandoff({exe,asar});
assert.equal(request.manualQuit,true);
let state;
for (let i=0;i<300;i++) {
  await wait(200);
  state = readWindowsAsarHandoff(asar);
  if (['complete','failed','helper_stopped','expired'].includes(state?.phase)) break;
}
assert.equal(state?.phase,'complete',JSON.stringify(state));
assert.equal(state.token,request.handoff.token);
assert.equal(fs.existsSync(asar),false);
assert.equal(digest(state.backup),hash);
assert.equal(fs.readFileSync(immutableProfile,'utf8'),beforeHandoff);
console.log('PASS: Windows helper verified the migrated CLI and preserved the original archive');
console.log('PASS: CLI installed local package using the sibling runtime, no app/runtime link');
'@ $resources $exe (Join-Path $root $archive) $Mode
    if ($LASTEXITCODE) { throw 'Migration verification failed' }
}
Write-Output "Before: mode=$Mode junction=$(Test-Path $link) runtime=$(@(Get-ChildItem $runtime -Recurse -File).Count)"
if ($Mode -eq 'dual') {
    Install-Signed '0.3.0-rc.2' 'stable/' '4fe6938d392f2620ef1b80542ddbff8ad6a23893356a255e5ef1e495cb7b2dd9' '--updated '
} else {
    Install-Signed '0.3.0-rc.1' 'stable/' 'e0e8f12f07121ea5205a31ae396bb527f26d1f6792480dcdaca32029b766ff14' '--updated '
}
$count = @(Get-ChildItem $runtime -Recurse -File).Count
$pnpm = Test-Path (Join-Path $runtime 'primary-runtime/dependencies/pnpm/bin/pnpm.mjs')
Write-Output "After: mode=$Mode runtime=$count pnpm=$pnpm"
if ($Mode -ne 'legacy' -and (!$pnpm -or $count -lt 6000)) { throw 'New runtime is incomplete' }

if ($Mode -eq 'dual') {
    $env:USERPROFILE = Join-Path $root 'user'
    $downloads = Join-Path $env:USERPROFILE 'Downloads'
    New-Item -ItemType Directory $downloads | Out-Null
    Copy-Item (Join-Path $root '0.3.0-rc.2.exe') (Join-Path $downloads 'deepseek-harness-0.3.0-rc.2-win-x64.exe')
    node scripts/check-windows-repair.mjs $resources
    if ($LASTEXITCODE) { throw 'Runtime repair failed' }
}
