// Only used on a freshly installed, disposable Windows runner after #448.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {once} from 'node:events';
import {fork} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {runtimeIssue,requireRuntime} from '../lib/windows-runtime-check.mjs';
import {prepareWindowsUpgrade} from '../lib/desktop-runtime.mjs';
import {windowsRuntimes} from '../lib/windows-runtime-releases.mjs';
import {runtimeTreeDigest} from '../lib/windows-runtime-repair.mjs';

const resources = fs.realpathSync(process.argv[2]);
const home = process.env.DSH_HOME;
assert.equal(process.env.RUNNER_ENVIRONMENT,'github-hosted');
assert.equal(process.platform,'win32');
for (const dir of [home,resources]) assert.ok(dir.toLowerCase().startsWith(fs.realpathSync(process.env.RUNNER_TEMP).toLowerCase()+path.sep));
const runtime = path.join(resources,'runtime'), primary=path.join(runtime,'primary-runtime');
const cache = path.join(home,'dsh-runtimes/dsh-primary-runtime');
const exe = path.join(resources,'../DeepSeek Harness.exe');
const state = {surface:'desktop',desktop_exe:exe,dsh_home:home,ai_base:path.join(resources,'app.asar/dsh/node_modules/@deepseek-ai')};
const version = '0.3.0-rc.2';
const archive = path.join(resources,'app.asar'), archiveBytes = fs.statSync(archive);
const prompt = path.join(home,'prompt-inject.md');
fs.writeFileSync(prompt,'unchanged');
fs.mkdirSync(cache,{recursive:true});
fs.writeFileSync(path.join(cache,'sentinel'),'keep');
fs.renameSync(primary,path.join(home,'removed-primary'));
fs.symlinkSync(cache,primary,'junction');
const issue = runtimeIssue(state);
assert.equal(issue?.code,'linked_primary',JSON.stringify(issue));
assert.equal(issue.repairable,true);
assert.throws(()=>requireRuntime(state),/primary-runtime/);
assert.throws(()=>prepareWindowsUpgrade(resources),/primary-runtime/);
assert(fs.lstatSync(primary).isSymbolicLink());
const worker = fileURLToPath(new URL('../lib/windows-runtime-worker.mjs',import.meta.url));
const start = async()=>{
  const child=fork(worker,[resources,home,version],{execPath:exe,env:{...process.env,ELECTRON_RUN_AS_NODE:'1'}});
  let response;
  child.on('message', msg=>{response=msg;console.log(msg);});
  const [code]=await once(child,'close');
  return {code,...response};
};
const local = path.join(process.env.USERPROFILE,'Downloads','deepseek-harness-'+version+'-win-x64.exe');
fs.renameSync(local,local+'.ok');
fs.writeFileSync(local,'wrong installer');
const denied = await start();
assert.notEqual(denied.code,0);
assert.match(denied.error,/同名安装包/);
assert(fs.lstatSync(primary).isSymbolicLink());
fs.unlinkSync(local);
fs.renameSync(local+'.ok',local);
const done = await start();
assert.equal(done.code,0,done.error);
assert(fs.statSync(done.result.backup).isDirectory());
assert.equal(runtimeTreeDigest(runtime),windowsRuntimes.get(version).tree);
assert.equal(runtimeIssue(state),null);
assert.equal(fs.lstatSync(primary).isSymbolicLink(),false);
assert.equal(fs.readFileSync(path.join(cache,'sentinel'),'utf8'),'keep');
assert.equal(fs.readFileSync(prompt,'utf8'),'unchanged');
assert.equal(fs.statSync(archive).ino,archiveBytes.ino);
prepareWindowsUpgrade(resources);
const deps=path.join(primary,'dependencies');
for (const [entry,args] of [['node/bin/node.exe',['-v']],['python/python.exe',['--version']],['node/bin/node.exe',[path.join(deps,'pnpm/bin/pnpm.mjs'),'--version']]]) {
  console.log(execFileSync(path.join(deps,entry),args,{encoding:'utf8',timeout:60000}).trim());
}
execFileSync(exe,['--expose-internals',path.join(archive,'dsh/node_modules/@deepseek-ai/dsh-desktop-host/lib/cli.js'),'--version'],
  {env:{...process.env,ELECTRON_RUN_AS_NODE:'1'},timeout:60000,stdio:'inherit'});
console.log('PASS: signed upgrade, conflict before writes, wrong installer refused, recovery and CLI verified');

// #463: create a real Scoop-style parent junction to the signed installation.
// The previous checks ran against the physical path. Exercise both spellings.
const current = path.join(path.dirname(path.dirname(resources)),'current');
fs.symlinkSync(path.dirname(resources),current,'junction');
try {
  const entry = path.join(current,path.basename(exe));
  const alias = {...state,desktop_exe:entry};
  const reverse = {...state,ai_base:path.join(current,'resources/app.asar/dsh/node_modules/@deepseek-ai')};
  assert.equal(runtimeIssue(alias),null);
  assert.equal(runtimeIssue(reverse),null);
  const {hostLayoutEvidence} = await import('../lib/host-layout.js');
  assert.equal(hostLayoutEvidence(state.ai_base,{argv:['electron','--app-path='+path.join(current,'resources/app.asar')],execArgv:[]}).state,'archive_entry');
  Object.assign(process.env,{DSH_APP:entry,DSH_SURFACE:'desktop',DSH_PROFILE:'desktop'});
  const {startRepair}=await import('../lib/windows-runtime-job.mjs');
  assert.throws(()=>startRepair(alias,version),/运行时状态已变化/);
  const {resolveOfficialAiBase}=await import('../lib/core.js');
  const other = path.join(path.dirname(current),'other/resources/app.asar/dsh/node_modules/@deepseek-ai');
  fs.mkdirSync(other,{recursive:true});
  await assert.rejects(resolveOfficialAiBase(other,{forApply:true}),/different installations/);
  const opened = await resolveOfficialAiBase(state.ai_base,{forApply:true});
  assert.equal(opened.extracted,true);
  assert.equal(path.relative(opened.handoff.exe,exe),'');
  assert.equal(path.relative(opened.handoff.asar,archive),'');
  assert.equal(path.relative(opened.aiBase,path.join(resources,'app/dsh/node_modules/@deepseek-ai')),'');
  assert.equal(fs.statSync(archive).ino,archiveBytes.ino);
  assert.equal(fs.readFileSync(prompt,'utf8'),'unchanged');
  assert.equal(fs.readFileSync(path.join(cache,'sentinel'),'utf8'),'keep');
  console.log('PASS: Scoop current junction, signed desktop status, repair admission, cross-install refusal and verified extraction');
} finally { fs.unlinkSync(current); }
