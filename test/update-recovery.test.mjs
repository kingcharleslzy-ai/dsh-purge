import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { installForkRelease } from '../lib/update.js';
import { profileVersions, summarizeProfileUpdates } from '../lib/update-targets.js';
import { createUpdateController, savePreferences, updateStatus } from '../lib/update-policy.js';
import { ensureInstalledRevSeed } from '../lib/reapply.js';
const PACKAGE = 'dsh-purge-community';
const release = { version: '1.6.28', ref: 'v1.6.28', latest: true };
function fixture(t) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'purge-multiprofile-'));
  const prev = process.env.DSH_HOME; process.env.DSH_HOME = home;
  t.after(() => { if (prev === undefined) delete process.env.DSH_HOME; else process.env.DSH_HOME = prev; fs.rmSync(home, { recursive: true, force: true }); });
  const targets = ['desktop','web'].map(profile => {
    const profileDir = path.join(home, 'profiles', profile), dir = path.join(profileDir, 'node_modules', PACKAGE);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(profileDir,'package.json'), JSON.stringify({dependencies:{[PACKAGE]:'old'}}));
    fs.writeFileSync(path.join(profileDir,'cordis.patch.yml'), 'PRIVATE SETTINGS');
    fs.writeFileSync(path.join(dir,'package.json'), JSON.stringify({name:PACKAGE,version:'1.6.27'}));
    return { profile, profileDir, dir };
  });
  return { home, targets };
}
test('partial profile update remains actionable across scheduler restarts; only failed target is retried', async t => {
  const {home, targets} = fixture(t); const calls = [], snapshots = new Map(); let fail = true;
  const services = {
    listReleases: async () => ({ rows:[release] }), installSites: () => targets,
    createManager: site => ({site, backup: async () => { snapshots.set(site.profile,fs.readFileSync(path.join(site.dir,'package.json'))); return {id:site.profile}; }, rollback: async () => fs.writeFileSync(path.join(site.dir,'package.json'),snapshots.get(site.profile))}),
    prepareRelease: async () => "isolated-prepared-archive",
    installRelease: async manager => { const site = manager.site; calls.push(site.profile); fs.writeFileSync(path.join(site.dir,'package.json'),JSON.stringify({name:PACKAGE,version:release.version})); if(site.profile==='web' && fail) throw Error('simulated disk failure'); return {restart_required:true}; },
  };
  const check = async () => ({ok:true,channel:'stable',remoteVersion:release.version,...summarizeProfileUpdates(profileVersions(targets,release.version))});
  const install = () => installForkRelease({reason:'auto'}, services);
  const create = runningVersion => createUpdateController({home, runningVersion, readInstalledVersion: () => JSON.parse(fs.readFileSync(path.join(targets[0].dir,"package.json"))).version, check, install, timers:{setTimeout(){},clearTimeout(){}}});
  savePreferences(home,{autoInstall:true}); let c = create('1.6.27'); c.start(); await c.run(); c.stop();
  assert.equal(updateStatus(home).hasUpdate,true); assert.match(updateStatus(home).error,/disk failure/);
  assert.equal(updateStatus(home).restartRequired,true);
  assert.equal((await check()).retryIncomplete,true);
  assert.equal(fs.existsSync(path.join(home,'dsh-purge/auto-update-guard.json')),false);
  savePreferences(home,{autoInstall:false}); c = create('1.6.27'); c.start(); await c.run(); c.stop();
  assert.match(updateStatus(home).error,/disk failure/, 'a successful check must not erase unresolved install failure');
  assert.deepEqual(calls,['desktop','web']);
  savePreferences(home,{autoInstall:true});
  fail = false; c = create('1.6.27'); c.start(); await c.run(); c.stop();
  assert.deepEqual(calls,['desktop','web','web']);
  assert.equal((await check()).hasUpdate,false); assert.equal(updateStatus(home).hasUpdate,false);
  for(const site of targets) assert.equal(fs.readFileSync(path.join(site.profileDir,'cordis.patch.yml'),'utf8'),'PRIVATE SETTINGS');
});
test('missing package and old profiles are detected even when running profile is current', t => {
  const {targets} = fixture(t);
  fs.writeFileSync(path.join(targets[0].dir,'package.json'),JSON.stringify({name:PACKAGE,version:release.version}));
  fs.rmSync(targets[1].dir,{recursive:true});
  const state = summarizeProfileUpdates(profileVersions(targets,release.version));
  assert.equal(state.hasUpdate,true); assert.equal(state.retryIncomplete,true); assert(state.targets[1].error);
});
test('no targets succeed: no false installed version, no channel pin and no restart request', async t => {
  const {targets} = fixture(t);
  const result = await installForkRelease({}, {listReleases:async()=>({rows:[release]}),installSites:()=>targets,createManager(){throw Error('backup unavailable');}});
  assert.equal(result.ok,false); assert.equal(result.applied,false); assert.equal(result.hasUpdate,true); assert.equal(result.needRestart,false);
});
test('installed revision seeding cannot advance an existing applied version', t => {
  const {home} = fixture(t); const dir = path.join(home,'dsh-purge'); fs.mkdirSync(dir,{recursive:true});
  fs.writeFileSync(path.join(dir,'installed-rev'),'apply:1.6.2\n'); fs.writeFileSync(path.join(dir,'applied.json'),'{"version":"1.6.2","sha":"apply:1.6.2"}');
  const before = fs.readFileSync(path.join(dir,'applied.json'),'utf8');
  assert.equal(ensureInstalledRevSeed(),'apply:1.6.2');
  assert.equal(fs.readFileSync(path.join(dir,'installed-rev'),'utf8'),'apply:1.6.2\n');
  assert.equal(fs.readFileSync(path.join(dir,'applied.json'),'utf8'),before);
});
test('actual checkUpdate uses all profile disk versions rather than the running package version', async t => {
  const {home,targets} = fixture(t);
  const {checkUpdate,lastUpdateResult,channelPublic,autoUpdateIfNeeded,listForkReleases} = await import('../lib/update.js');
  const {withUpdateEnvironment,requestUpdate} = await import('../lib/update-http.js');
  const host={}, sibling={};
  const check=(ctx,version=release.version)=>withUpdateEnvironment({DSH_HOME:home},async()=>{
    const result=await checkUpdate({installSites:()=>targets,request:async url=>{
      calls.push(url.href);
      assert.equal(url.href,'https://github.com/kingcharleslzy-ai/dsh-purge/releases/latest/download/SHA256SUMS.txt');
      return new Response('a'.repeat(64)+'  '+PACKAGE+'-'+version+'.tgz');
    }});
    assert.equal(lastUpdateResult().remoteVersion,version);
    return result;
  },ctx);
  const calls=[];
  await assert.rejects(withUpdateEnvironment({DSH_HOME:home},()=>requestUpdate('https://api.github.com/x',{
    fetch:async()=>new Response(null,{status:429,headers:{'retry-after':'300'}}),
  }),host),/限流/);
  fs.writeFileSync(path.join(targets[0].dir,'package.json'),JSON.stringify({name:PACKAGE,version:release.version}));
  const [first,again,other]=await Promise.all([check(host),check(host),check(sibling,'1.6.27')]);
  assert.equal(calls.length,2);
  for(const result of [first,again]){
    assert.equal(result.hasUpdate,true);assert.equal(result.retryIncomplete,true);
    assert.equal(result.targets.length,2);assert.equal(result.remoteVersion,release.version);
  }
  assert.equal(other.hasUpdate,false);
  assert.notEqual(lastUpdateResult(host).remoteVersion,lastUpdateResult(sibling).remoteVersion);
  fs.writeFileSync(path.join(targets[1].dir,'package.json'),JSON.stringify({name:PACKAGE,version:release.version}));
  const r=await check(host);assert.equal(calls.length,2);assert.equal(r.hasUpdate,false);assert.equal(r.lanes.stable.hasUpdate,false);

  const pinned=path.join(home,'sibling');
  fs.mkdirSync(path.join(pinned,'dsh-purge'),{recursive:true});
  const pinFile=path.join(pinned,'dsh-purge/channel.json');
  const original=JSON.stringify({channel:'stable',pin:'v1.6.23'});
  fs.writeFileSync(pinFile,original);
  await withUpdateEnvironment({DSH_HOME:pinned},async()=>{
    assert.equal(channelPublic().pin,'v1.6.23');
    assert.equal((await autoUpdateIfNeeded()).skipped,'pinned');
    assert.equal(fs.readFileSync(pinFile,'utf8'),original);
    const history=await listForkReleases({services:{releases:async()=>[release,{ref:'v1.6.27',version:'1.6.27'}]}});
    assert.equal(history.rows.length,2);
    const failed=await checkUpdate({request:async()=>new Response('broken')});
    assert.equal(failed.hasUpdate,null);
    const selected=await installForkRelease({ref:'v1.6.27'},{installSites:()=>[],request:async()=>assert.fail('unrelated latest')}).catch(e=>e);
    assert.match(selected.message,/未找到已安装/);
  },sibling);
  assert.equal(channelPublic().pin,'');
  assert.equal(lastUpdateResult(host).remoteVersion,release.version);
});

test('download/integrity failure never starts a backup, install or rollback', async t => {
  const {targets}=fixture(t); const calls=[];
  const result=await installForkRelease({}, {
    listReleases:async()=>({rows:[release]}),installSites:()=>targets,
    createManager:()=>({backup(){calls.push('backup');},rollback(){calls.push('rollback');},install(){calls.push('install');}}),
    prepareRelease:async()=>{throw Error('download integrity failure');},
  });
  assert.equal(result.ok,false);assert.deepEqual(calls,[]);
  assert(!JSON.stringify(result).includes('已回滚'));
  for(const site of targets) {
    assert.equal(JSON.parse(fs.readFileSync(path.join(site.dir,'package.json'))).version,'1.6.27');
    assert.equal(fs.readFileSync(path.join(site.profileDir,'cordis.patch.yml'),'utf8'),'PRIVATE SETTINGS');
  }
});

test('missing sealed desktop pnpm fails before mutation, keeps backup and does not call rollback',async t=>{
  const {Maintenance}=await import('../lib/community.js');
  const {home,targets:[site]}=fixture(t);
  const scope=path.join(home,'resources/app.asar/dsh/node_modules/@deepseek-ai');
  const cli=path.join(scope,'dsh-desktop-host/lib/cli.js');
  fs.mkdirSync(path.dirname(cli),{recursive:true});
  fs.writeFileSync(cli,'throw Error("should not execute")');
  fs.mkdirSync(path.join(home,'resources/runtime'));
  const manager=new Maintenance({home,profile:site.profileDir,aiBase:scope,root:site.dir});
  const source=path.join(home,'package');
  fs.mkdirSync(source);
  fs.writeFileSync(path.join(source,'package.json'), JSON.stringify({
    name:PACKAGE,version:release.version,repository:{url:'https://github.com/kingcharleslzy-ai/dsh-purge.git'},
  }));
  const {execFileSync}=await import('node:child_process');
  const candidate=path.join(home,'candidate.tgz');
  execFileSync('tar',['-czf',candidate,'-C',home,'package']);
  const calls=[];
  const rollback=manager.rollback.bind(manager);
  manager.rollback=id=>{calls.push(id);return rollback(id);};
  const result=await installForkRelease({},{
    listReleases:async()=>({rows:[release]}),installSites:()=>[site],createManager:()=>manager,prepareRelease:async()=>candidate,
  });
  assert.equal(result.ok,false);
  assert.equal(result.applied,false);
  assert.equal(result.needRestart,false);
  assert.match(result.errors.join(' '),/runtime: empty.*pnpm\.mjs/);
  assert.equal(result.targets[0].rollback,'');
  assert.deepEqual(calls,[]);
  const saved=manager.list();
  assert.equal(saved.length,1);
  await assert.rejects(rollback(saved[0].id),/pnpm\.mjs/);
  assert.equal(manager.list().length,1);
  assert.equal(fs.existsSync(path.join(manager.base,'install-recovery')),false);
  assert.equal(fs.readFileSync(path.join(site.profileDir,'cordis.patch.yml'),'utf8'),'PRIVATE SETTINGS');
  assert.equal(JSON.parse(fs.readFileSync(path.join(site.dir,'package.json'))).version,'1.6.27');
});
