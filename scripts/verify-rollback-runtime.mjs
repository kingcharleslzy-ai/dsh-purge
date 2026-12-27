// Explicit integration test; never targets the default user profile or starts DSH.
// Initialize a NEW isolated profile with the actual DSH CLI first, then provide
// PURGE_TEST_HOME, PURGE_TEST_PROFILE, PURGE_DSH_CLI and two release tarballs.
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createUpdateController,savePreferences,updateStatus} from '../lib/update-policy.js';
import {installedVersion} from '../lib/update.js';
import assert from 'node:assert/strict';
import {Maintenance,validateArchive,PACKAGE} from '../lib/community.js';
import {verifyInstalledPackage} from '../lib/rollback-transaction.js';
import {normalizeHostBase,resolveDshCli} from '../lib/instance.js';
const home=process.env.PURGE_TEST_HOME, name=process.env.PURGE_TEST_PROFILE;
const host=process.env.PURGE_TEST_HOST_BASE || ''; // Explicit isolated npm scope for three-root acceptance.
const [baseline,candidate]=process.argv.slice(2).map(p=>path.resolve(p));
if(!home || !name || (!process.env.PURGE_DSH_CLI && !host) || !baseline || !candidate) throw Error('Explicit isolated home/profile/CLI (or nested host base) and baseline/candidate archives are required');
const profile=path.join(home,'profiles',name), root=path.join(profile,'node_modules',PACKAGE);
const manifest=JSON.parse(fs.readFileSync(path.join(profile,'package.json')));
if(Object.keys(manifest.dependencies||{}).length || fs.existsSync(root)) throw Error('Use a new empty isolated profile, never an existing user installation');
process.env.DSH_HOME=home;process.env.DSH_PROFILE=name;process.env.PURGE_PROFILE_DIR=profile;
const a=await validateArchive(baseline),b=await validateArchive(candidate);
const m=new Maintenance({home,profile,root,aiBase:host});
let nested='',packageRoot='';
if(host) {
  if(process.env.PURGE_DSH_CLI) throw Error('Unset PURGE_DSH_CLI so nested-root discovery is exercised');
  nested=normalizeHostBase(host);packageRoot=path.join(host,'dsh');
  if(nested !== path.join(packageRoot,'node_modules/@deepseek-ai')) throw Error('Select an actual isolated nested npm host');
  const expected=resolveDshCli({aiBase:host}).cli;
  for(const base of [host,packageRoot,nested])assert.equal(resolveDshCli({aiBase:base}).cli,expected);
}
await m.install(baseline);await verifyInstalledPackage(profile,a);
const switchStore=process.env.PURGE_TEST_STORE_UPGRADE==='1';
const store=()=>path.basename(JSON.parse(fs.readFileSync(path.join(profile,'node_modules/.modules.yaml'))).storeDir);
const other=path.join(home,'fixture-other'), linked=path.join(profile,'node_modules/fixture-other');
const checkStore=version=>{
  assert.equal(store(),version);
  assert.equal(fs.realpathSync(linked),fs.realpathSync(other));
  assert.equal(fs.readFileSync(path.join(linked,'index.js'),'utf8'),'module.exports=42');
};
if(switchStore){
  fs.mkdirSync(other);
  fs.writeFileSync(path.join(other,'package.json'),JSON.stringify({name:'fixture-other',version:'1.0.0'}));
  fs.writeFileSync(path.join(other,'index.js'),'module.exports=42');
  execFileSync(process.execPath,[process.env.PURGE_DSH_CLI,'plugin','--profile',name,'add','link:'+other],{cwd:profile,timeout:120000});
  checkStore('v10');
  if(process.platform==='win32'){
    const {parse}=await import('yaml');
    const {importers}=parse(fs.readFileSync(path.join(profile,'pnpm-lock.yaml'),'utf8'));
    console.log('Windows v10 importer layout',Object.entries(importers).map(([key,entry])=>({
      root:key==='.',sameDirectory:fs.realpathSync.native(path.resolve(profile,key))===fs.realpathSync.native(profile),
      dependencies:Object.keys(entry.dependencies||{})
    })));
  }
}
const snapshot=await m.backup('runtime-acceptance');
if(switchStore){
  // Only the disposable host switches managers. Exercise the non-interactive CLI,
  // including recovery *after* the dependency tree has actually changed stores.
  process.env.PATH=path.join(process.env.PURGE_TEST_NPM_ROOT,'next/node_modules/.bin')+path.delimiter+process.env.PATH;
  process.env.CI='false';
  const state=()=>['package.json','pnpm-lock.yaml','node_modules/.modules.yaml','cordis.patch.yml'].map(f=>fs.readFileSync(path.join(profile,f)));
  const original=state(),verify=m.verifier;
  m.verifier=async (...args)=>{await verify(...args);checkStore('v11');throw Error('injected after store migration');};
  try {
    const operation=process.platform==='win32'?m.rollback(snapshot.id):m.install(candidate);
    await assert.rejects(operation,/injected after store migration.*已恢复/);
  } finally {m.verifier=verify;}
  assert.deepEqual(state(),original);checkStore('v10');await verifyInstalledPackage(profile,a);
}
if(host)m.aiBase=nested;
savePreferences(home,{autoCheck:true,autoInstall:true,intervalHours:24});
fs.writeFileSync(path.join(home,'dsh-purge/update-status.json'),JSON.stringify({pendingVersion:'1.6.33',restartRequired:true}));
let upgradeInstalls=0;
const upgradeController=createUpdateController({home,runningVersion:a.version,readInstalledVersion:()=>installedVersion(home),
  check:async()=>({ok:true,hasUpdate:true,remoteVersion:b.version}),
  install:async()=>{upgradeInstalls++;await m.install(candidate);return {ok:true,applied:true,release:{version:b.version}};},
  timers:{setTimeout(){},clearTimeout(){}}});
upgradeController.start();await upgradeController.run();await upgradeController.run();upgradeController.stop();
assert.equal(upgradeInstalls,1,'legacy pending state must permit exactly one real CLI installation');
assert.equal(upgradeController.status().restartRequired,a.version!==b.version);
await verifyInstalledPackage(profile,b);
if(switchStore)checkStore('v11');
// The real package is cached as running code while DSH/pnpm changes its logical
// profile link underneath it. No test ever starts or restarts the user's app.
const loaded=await import(pathToFileURL(path.join(root,'lib/update.js')).href);
assert.equal(loaded.runningVersion(),b.version);
savePreferences(home,{autoCheck:true,autoInstall:true,intervalHours:24});
const preferencesBefore=fs.readFileSync(path.join(home,'dsh-purge/update-preferences.json'));
fs.writeFileSync(path.join(home,'dsh-purge/update-status.json'),JSON.stringify({pendingVersion:'1.6.33',restartRequired:true}));
let autoInstalls=0;
const controller=createUpdateController({home,runningVersion:loaded.runningVersion(),readInstalledVersion:()=>loaded.installedVersion(home),
  check:async()=>({ok:true,hasUpdate:true,remoteVersion:'99.0.0',pinned:false}),
  install:async()=>{autoInstalls++;throw Error('must never auto-install in this acceptance');},timers:{setTimeout(){},clearTimeout(){}}});
controller.start();
assert.equal(updateStatus(home).restartRequired,false,'cross-version legacy record is resolved against actual installed package');
if(host)m.aiBase=packageRoot;
await m.rollback(snapshot.id);await verifyInstalledPackage(profile,a);
assert.equal(loaded.runningVersion(),b.version,'rollback cannot relabel code already loaded by the process');
assert.equal(controller.status().installedVersion,a.version);
assert.equal(controller.status().restartRequired,a.version!==b.version);
await controller.run();assert.equal(autoInstalls,0);
assert(!JSON.parse(fs.readFileSync(path.join(profile,'package.json'))).dependencies[PACKAGE].startsWith('link:'));
if(host)m.aiBase=host;
await m.install(candidate);await verifyInstalledPackage(profile,b);
const before=fs.readFileSync(path.join(profile,'package.json')),lock=fs.readFileSync(path.join(profile,'pnpm-lock.yaml'));
m.verifier=async()=>{throw Error('injected post-install import failure');};
await assert.rejects(m.rollback(snapshot.id),/回滚前依赖、安装与清单已恢复/);
assert.deepEqual(fs.readFileSync(path.join(profile,'package.json')),before);
assert.deepEqual(fs.readFileSync(path.join(profile,'pnpm-lock.yaml')),lock);
await verifyInstalledPackage(profile,b);
if(switchStore){checkStore('v11');console.log('pnpm 10 -> 11: upgrade, injected failure recovery and linked plugin verified');}
assert.equal(controller.status().restartRequired,false,'re-upgrade and failed rollback recovery match loaded candidate');
controller.stop();assert.deepEqual(fs.readFileSync(path.join(home,'dsh-purge/update-preferences.json')),preferencesBefore);
console.log(JSON.stringify({baseline:a.version,candidate:b.version,updateStateLifecycle:true,rollbackImport:true,reupgradeImport:true,failedRollbackRecovered:true,restartedHost:false,nestedRootForms:!!host}));
