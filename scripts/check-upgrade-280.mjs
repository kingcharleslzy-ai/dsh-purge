// Isolated positive and negative controls for #280 / #345. Only run on a
// disposable hosted VM, never against the installed desktop or a real profile.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {prepareWindowsUpgrade} from '../lib/desktop-runtime.mjs';
import {inspectRuntime} from '../lib/windows-runtime-check.mjs';
import {windowsRuntimes} from '../lib/windows-runtime-releases.mjs';
import {repairWindowsRuntime, runtimeTreeDigest} from '../lib/windows-runtime-repair.mjs';

const [step, root, mode, pkg] = process.argv.slice(2);
assert.equal(process.env.RUNNER_ENVIRONMENT,'github-hosted');
assert.equal(process.platform,'win32');
assert.equal(path.relative(fs.realpathSync(process.env.RUNNER_TEMP),path.dirname(fs.realpathSync(root))),'');
assert.match(path.basename(root),/^same-path-[a-f0-9-]{36}$/);
const resources = path.join(root,'DSH/resources');
const runtime = path.join(resources,'runtime');
const home = path.join(root,'profile');
const app = path.join(resources,'app');
const prev = app + '.dshpurge-prev-1797000000000';
const link = dir => path.join(dir,'runtime');
const archive = path.join(resources,'app.asar');
const cache = path.join(home,'dsh-runtimes/dsh-primary-runtime');
const prompt = path.join(home,'prompt-inject.md');
const version = '0.2.2-rc.5';
const count = () => fs.readdirSync(runtime,{recursive:true}).filter(p=>fs.lstatSync(path.join(runtime,p)).isFile()).length;
if (step === 'before') {
  assert.equal(runtimeTreeDigest(runtime),windowsRuntimes.get('0.2.1-rc.2').tree);
  fs.mkdirSync(cache,{recursive:true});
  fs.copyFileSync(path.join(runtime,'primary-runtime/runtime.json'),path.join(cache,'runtime.json'));
  fs.copyFileSync(path.join(cache,'runtime.json'),path.join(root,'old-meta'));
  fs.writeFileSync(prompt,'unchanged');
  fs.mkdirSync(prev);
  if (mode !== 'rc5-control') {
    const old = await import(pathToFileURL(path.join(root,'package/lib/runtime-layout.js')));
    assert.equal(old.ensureAppRuntimeLink(resources).ok,true);
    assert(fs.lstatSync(link(app)).isSymbolicLink());
    assert.equal(path.relative(fs.realpathSync(link(app)),fs.realpathSync(runtime)),'');
    if (mode !== 'rc5-live') fs.renameSync(link(app),link(prev));
    if (mode === 'rc5-guard') {
      prepareWindowsUpgrade(resources);
      assert.equal(fs.lstatSync(link(prev),{throwIfNoEntry:false}),undefined);
      prepareWindowsUpgrade(resources);
    }
  }
  console.log('Before',mode,'files',count(),'live',fs.existsSync(link(app)),'backup',fs.existsSync(link(prev)));
} else {
  assert.equal(step,'after');
  const issue = inspectRuntime(resources,version,home);
  console.log('After',mode,'ASAR bytes',fs.statSync(archive).size,'files',count(),'issue',issue?.code ?? 'none');
  if (mode === 'rc5-live' || mode === 'rc5-backup') {
    // Installer cleanup may leave individual files behind. Require the
    // reported failure (no pnpm) and verify all residual data is backed up.
    const primary = path.join(runtime,'primary-runtime');
    const loader = path.join(primary,'dependencies/pnpm/bin/pnpm.mjs');
    assert.equal(fs.lstatSync(loader,{throwIfNoEntry:false}),undefined);
    assert.equal(issue?.code,fs.existsSync(primary) ? 'missing_component' : 'missing_primary');
    assert.equal(issue.repairable,true);
    const original = runtimeTreeDigest(runtime);
    const entries = fs.readdirSync(runtime,{recursive:true}).sort();
    const dir = path.join(root,'user/Downloads');
    fs.mkdirSync(dir,{recursive:true});
    fs.copyFileSync(path.join(root,version+'.exe'),path.join(dir,'deepseek-harness-'+version+'-win-x64.exe'));
    const repaired = await repairWindowsRuntime(resources,home,version,console.log);
    assert.deepEqual(repaired.warnings,[]);
    assert.deepEqual(fs.readdirSync(repaired.backup,{recursive:true}).sort(),entries);
    assert.equal(runtimeTreeDigest(repaired.backup),original);
    console.log('Verified repair and retained backup with',entries.length,'original entries');
  } else assert.equal(issue,null);
  assert.equal(runtimeTreeDigest(runtime),windowsRuntimes.get(version).tree);
  assert.equal(fs.readFileSync(prompt,'utf8'),'unchanged');
  assert.deepEqual(fs.readFileSync(path.join(cache,'runtime.json')),fs.readFileSync(path.join(root,'old-meta')));
  const deps = path.join(runtime,'primary-runtime/dependencies');
  const pnpm = execFileSync(path.join(deps,'node/bin/node.exe'),[path.join(deps,'pnpm/bin/pnpm.mjs'),'--version'],
    {encoding:'utf8',timeout:60000}).trim();
  assert.match(pnpm,/^\d+\.\d+\.\d+$/);
  // Exercise the original user-visible failure, not just pnpm --version.
  const profile = path.join(home,'profiles/desktop');
  fs.mkdirSync(profile,{recursive:true});
  fs.writeFileSync(path.join(profile,'package.json'),JSON.stringify({name:'dsh-profile-desktop',private:true,dependencies:{},dsh:{profile:{bundles:[]}}}));
  fs.writeFileSync(path.join(profile,'pnpm-workspace.yaml'),'packages:\n  - .\n\nnodeLinker: hoisted\nautoInstallPeers: false\n');
  fs.writeFileSync(path.join(profile,'cordis.patch.yml'),'[]\n');
  const exe = path.join(root,'DSH/DeepSeek Harness.exe');
  const cli = path.join(archive,'dsh/node_modules/@deepseek-ai/dsh-desktop-host/lib/cli.js');
  execFileSync(exe,['--expose-internals',cli,'plugin','--profile','desktop','add',pkg],{
    cwd:profile,stdio:'inherit',timeout:180000,env:{...process.env,ELECTRON_RUN_AS_NODE:'1',DSH_PROFILE:'desktop'}
  });
  assert(fs.statSync(path.join(profile,'node_modules/dsh-purge-community/lib/index.js')).isFile());
  assert.equal(fs.readFileSync(prompt,'utf8'),'unchanged');
  assert.deepEqual(fs.readFileSync(path.join(cache,'runtime.json')),fs.readFileSync(path.join(root,'old-meta')));
  console.log('PASS: desktop CLI installed plugin');
  console.log('PASS: verified complete tree',count(),'files, pnpm',pnpm,'profile and old cache unchanged');
}
