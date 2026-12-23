// Only the signed test install in check-rc5-desktop.ps1. No plugin activation,
// application startup, registry changes or writes to the desktop resources.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {Maintenance, PACKAGE} from '../lib/community.js';
import {installForkRelease} from '../lib/update.js';
import {desktopPnpmFiles, readVerifiedPnpm} from '../lib/desktop-pnpm.js';
import {resolveDshCli} from '../lib/instance.js';

assert.equal(process.env.RUNNER_ENVIRONMENT,'github-hosted');
assert.equal(process.platform,'win32');
assert(process.versions.electron);
const [root,baseline,candidate] = process.argv.slice(2);
assert.equal(path.dirname(root),process.env.RUNNER_TEMP);
assert.match(path.basename(root),/^desktop-baseline-[a-f0-9-]+$/);
const resources=path.join(root,'DSH','resources');
assert.equal(path.relative(path.dirname(process.execPath),path.dirname(resources)),'');
const saved=path.join(root,'saved-runtime');
const home=fs.mkdtempSync(path.join(root,'isolated-'));
const profile=path.join(home,'profiles','desktop');
const primary=path.join(home,'dsh-runtimes','dsh-primary-runtime');
const source=path.join(saved,'primary-runtime');
const realRuntime=path.join(resources,'runtime');
const tmp=path.join(home,'tmp');
const prompt=path.join(home,'prompt-inject.md');
const config=path.join(profile,'cordis.patch.yml');
const installed=path.join(profile,'node_modules',PACKAGE);
const version=()=>JSON.parse(fs.readFileSync(path.join(installed,'package.json'))).version;
const digest=file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex');
assert.equal(digest(baseline),'a72948e4bec4a8428cc64112bbb82e25c7a6007be06f172d55153284ae9f017d');
fs.mkdirSync(tmp,{recursive:true});
fs.mkdirSync(profile,{recursive:true});
Object.assign(process.env,{DSH_HOME:home,DSH_PROFILE:'desktop',PURGE_PROFILE_DIR:profile,
  TEMP:tmp,TMP:tmp,DSH_PRIMARY_RUNTIME:path.join(home,'unrelated')});
delete process.env.PURGE_DSH_CLI;
// Mirror Desktop's empty initProfile layout. Only the CLI writes dependencies.
fs.writeFileSync(path.join(profile,'package.json'),JSON.stringify({name:'dsh-profile-desktop',private:true,dependencies:{},dsh:{profile:{bundles:[]}}}));
fs.writeFileSync(path.join(profile,'pnpm-workspace.yaml'),'packages:\n  - .\n\nnodeLinker: hoisted\nautoInstallPeers: false\n');
fs.writeFileSync(config,'# settings sentinel\n[]\n');
fs.writeFileSync(prompt,'Keep this ordinary prompt.');
const aiBase=path.join(resources,'app.asar','dsh','node_modules','@deepseek-ai');
const runtime=resolveDshCli({aiBase});
assert.match(runtime.cli,/app\.asar[\\/]dsh/);
const manager=new Maintenance({home,profile,aiBase,root:installed});
assert.throws(()=>manager.preflight(),/runtime\.json/);
fs.mkdirSync(primary,{recursive:true});
fs.copyFileSync(path.join(source,'runtime.json'),path.join(primary,'runtime.json'));
fs.cpSync(path.join(source,'dependencies/pnpm'),path.join(primary,'dependencies/pnpm'),{recursive:true});
const dist=path.join(primary,'dependencies/pnpm/dist/pnpm.mjs');
const stamp=path.join(primary,'runtime.json');
const pinned=fs.readFileSync(stamp);
fs.writeFileSync(stamp, '{}');
assert.throws(()=>manager.preflight(),/runtime\.json/);
fs.writeFileSync(stamp,pinned);
const files=desktopPnpmFiles(runtime,home);
assert.equal(files.size,447);
assert.equal(readVerifiedPnpm(home,'0.2.2-rc.5').size,447);
await manager.install(baseline);
assert.equal(version(),'1.7.26');
const backup=await manager.backup('before-verified-fallback');
// Check the reported manual junction without allowing it to skip the hash.
const link=path.join(realRuntime,'primary-runtime');
fs.symlinkSync(primary,link,'junction');
try {
  assert.equal(desktopPnpmFiles(runtime,home).size,447);
  fs.writeFileSync(stamp,'{}');
  assert.throws(()=>manager.preflight(),/runtime\.json/);
  assert(fs.lstatSync(link).isSymbolicLink());
} finally {
  fs.writeFileSync(stamp,pinned);
  fs.unlinkSync(link);
}

const before=()=>[path.join(profile,'package.json'),path.join(profile,'pnpm-lock.yaml'),path.join(installed,'lib/index.js'),config,prompt].map(digest);
const original=before();
const initial=fs.readFileSync(dist);
const changed=Buffer.from(initial);
changed[0]^=1;
fs.writeFileSync(dist,changed);
const next=JSON.parse(fs.readFileSync(new URL('../package.json',import.meta.url))).version;
const service={
  listReleases:async()=>({rows:[{version:next,ref:'v'+next,latest:true}]}),
  installSites:()=>[{profile:'desktop',profileDir:profile,dir:installed}],
  createManager:()=>manager, prepareRelease:async()=>candidate,
};
const failed=await installForkRelease({},service);
assert.equal(failed.ok,false);
assert.match(failed.errors.join(' '),/完整性/);
assert.equal(failed.targets[0].rollback,'');
await assert.rejects(manager.rollback(backup.id),/完整性/);
assert.deepEqual(before(),original);
fs.writeFileSync(dist,initial);
// A failure after pnpm has actually replaced the package must still
// restore the lock, manifest, installed bytes, settings and prompt.
let verifiedNew = false;
const interrupted=new Maintenance({home,profile,aiBase,root:installed,verifier:async()=>{
  assert.equal(version(),next);
  verifiedNew=true;
  throw Error('controlled verification failure');
}});
await assert.rejects(interrupted.install(candidate),/controlled verification failure/);
assert(verifiedNew);
assert.deepEqual(before(),original);
const result=await installForkRelease({},service);
assert.equal(result.ok,true,result.errors.join(' '));
assert.match(result.targets[0].note,/临时 pnpm/);
assert.equal(version(),next);
assert.deepEqual(before().slice(-2),original.slice(-2));
await manager.rollback(backup.id);
assert.equal(version(),'1.7.26');
assert.deepEqual(before().slice(2),original.slice(2));
assert.deepEqual(fs.readdirSync(realRuntime),[]);
assert.equal(fs.existsSync(path.join(resources,'app','runtime')),false);
assert(!fs.readdirSync(tmp).some(name=>name.startsWith('purge-pnpm-')));
console.log('PASS: sealed Desktop 1.7.26 -> '+next+' -> 1.7.26, corrupt payload refused, post-write recovery verified, profile and original empty runtime preserved');
