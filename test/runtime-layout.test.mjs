import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {ensureAppRuntimeLink,repairRuntimeForCli,findPnpmEntry,PNPM_ENTRY} from '../lib/runtime-layout.js';
import {repairOfficialCliAfterUnpack} from '../lib/desktop.js';
import {hostFs} from '../lib/extract-asar.js';

const originalCli = '\tconst runtimeDir = resolve(import.meta.dirname, "../../../..");\r\n\tawait runDesktopCli(join(dirname(runtimeArchivePath(runtimeDir) ?? runtimeDir), "runtime"));\r\n';
const posixLinkTest = process.platform === 'win32' ? test.skip : test;
function fixture() {
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'purge runtime 中文 ')),resources=path.join(root,'resources');
 fs.mkdirSync(path.join(resources,'app'),{recursive:true});
 const host=path.join(resources,'app/dsh/node_modules/@deepseek-ai/dsh-desktop-host');
 fs.mkdirSync(path.join(host,'lib'),{recursive:true});fs.writeFileSync(path.join(host,'lib/cli.js'),originalCli);
 fs.writeFileSync(path.join(host,'package.json'),JSON.stringify({name:'@deepseek-ai/dsh-desktop-host'}));
 const pnpm=path.join(resources,'runtime',PNPM_ENTRY);fs.mkdirSync(path.dirname(pnpm),{recursive:true});fs.writeFileSync(pnpm,"console.log('runtime fixture');");
 return {root,resources,pnpm,link:path.join(resources,'app/runtime')};
}
posixLinkTest('runtime link targets the sibling runtime independent of cwd and remains idempotent',()=>{
 const f=fixture();try {
  assert.equal(ensureAppRuntimeLink(f.resources).ok,true);
  assert.equal(fs.readFileSync(path.join(f.link,PNPM_ENTRY),'utf8'),fs.readFileSync(f.pnpm,'utf8'));
  assert.equal(fs.realpathSync(f.link),fs.realpathSync(path.join(f.resources,'runtime')));
  assert.equal(path.isAbsolute(fs.readlinkSync(f.link)),false);
  assert.equal(ensureAppRuntimeLink(f.resources).already,true);
 }finally{fs.rmSync(f.root,{recursive:true,force:true});}
});
posixLinkTest('broken runtime junction is preserved then repaired, existing real directories are retained',()=>{
 const f=fixture();try {
  fs.symlinkSync(path.join(f.root,'missing-runtime'),f.link,process.platform==='win32'?'junction':'dir');
  const previous=fs.readlinkSync(f.link),result=ensureAppRuntimeLink(f.resources);
  assert.equal(result.ok,true);assert.equal(fs.readlinkSync(result.backup),previous);
  fs.unlinkSync(f.link);fs.mkdirSync(f.link);fs.writeFileSync(path.join(f.link,'user-file'),'keep');
  assert.equal(ensureAppRuntimeLink(f.resources).ok,false);assert.equal(fs.readFileSync(path.join(f.link,'user-file'),'utf8'),'keep');
 }finally{fs.rmSync(f.root,{recursive:true,force:true});}
});
test('installer repairs the selected unpacked Desktop, checks sealed runtime and ignores non-desktop',()=>{
 const f=fixture();try {
  const cli=path.join(f.resources,'app/dsh/node_modules/@deepseek-ai/dsh-desktop-host/lib/cli.js');
  assert.equal(repairRuntimeForCli(cli).ok,true);
  if(process.platform==='win32') assert.equal(fs.existsSync(f.link),false);
  else assert.ok(fs.existsSync(path.join(f.link,PNPM_ENTRY)));
  assert.equal(repairRuntimeForCli(cli.replace(/([\\/])app([\\/])/,'$1app.asar$2')).already,true);
  assert.equal(repairRuntimeForCli('/node/project/cli.js').skipped,'not_unpacked_desktop');
 }finally{fs.rmSync(f.root,{recursive:true,force:true});}
});

function toArchLayout(f) {
 const target=path.join(f.resources,'runtime',process.arch,PNPM_ENTRY);
 fs.mkdirSync(path.dirname(target),{recursive:true});fs.renameSync(f.pnpm,target);
 return target;
}
posixLinkTest('fresh runtime supports current-architecture layout and is idempotent',()=>{
 const f=fixture();try {
  const target=toArchLayout(f);
  assert.equal(findPnpmEntry(path.join(f.resources,'runtime')),path.join(process.arch,PNPM_ENTRY));
  assert.equal(ensureAppRuntimeLink(f.resources).created,true);
  assert.equal(fs.readFileSync(path.join(f.link,PNPM_ENTRY),'utf8'),fs.readFileSync(target,'utf8'));
  assert.equal(ensureAppRuntimeLink(f.resources).already,true);
 }finally{fs.rmSync(f.root,{recursive:true,force:true});}
});
posixLinkTest('same-install architecture-container link is backed up and migrated for CLI',()=>{
 const f=fixture();try {
  fs.symlinkSync(path.join(f.resources,'runtime'),f.link,process.platform==='win32'?'junction':'dir');
  const before=fs.readlinkSync(f.link);toArchLayout(f);
  const result=ensureAppRuntimeLink(f.resources);
  assert.equal(result.ok,true);assert.equal(result.migration,'architecture_container');
  assert.equal(fs.readlinkSync(result.backup),before);
  assert.equal(fs.realpathSync(f.link),fs.realpathSync(path.join(f.resources,'runtime',process.arch)));
  assert.equal(fs.existsSync(path.join(f.link,PNPM_ENTRY)),true);
  assert.equal(ensureAppRuntimeLink(f.resources).already,true);
 }finally{fs.rmSync(f.root,{recursive:true,force:true});}
});
test('layout migration retains an existing flat runtime directory',()=>{
 const f=fixture();try {
  const oldEntry=path.join(f.link,PNPM_ENTRY);fs.mkdirSync(path.dirname(oldEntry),{recursive:true});
  fs.writeFileSync(oldEntry,'old runtime');toArchLayout(f);
  assert.equal(ensureAppRuntimeLink(f.resources).type,'directory');
  assert.equal(fs.readFileSync(oldEntry,'utf8'),'old runtime');
 }finally{fs.rmSync(f.root,{recursive:true,force:true});}
});
test('layout migration never replaces another live runtime link or its target',()=>{
 const f=fixture();try {
  const other=path.join(f.root,'other-runtime'),entry=path.join(other,PNPM_ENTRY);
  fs.mkdirSync(path.dirname(entry),{recursive:true});fs.writeFileSync(entry,'preserve');
  fs.symlinkSync(other,f.link,process.platform==='win32'?'junction':'dir');
  const before=fs.readlinkSync(f.link);toArchLayout(f);
  assert.equal(ensureAppRuntimeLink(f.resources).reason,'runtime_conflict');
  assert.equal(fs.readlinkSync(f.link),before);assert.equal(fs.readFileSync(entry,'utf8'),'preserve');
  // A live but incomplete target is still user data, not a dangling link.
  fs.unlinkSync(entry);
  assert.equal(ensureAppRuntimeLink(f.resources).reason,'runtime_conflict');
  assert.equal(fs.readlinkSync(f.link),before);
  assert.deepEqual(fs.readdirSync(path.dirname(f.link)).sort(),['dsh','runtime']);
 }finally{fs.rmSync(f.root,{recursive:true,force:true});}
});
test('wrong architecture and directory masquerading as pnpm fail without creating a link',()=>{
 const f=fixture();try {
  const wrong=process.arch==='arm64'?'x64':'arm64';
  const entry=path.join(f.resources,'runtime',wrong,PNPM_ENTRY);
  fs.mkdirSync(path.dirname(entry),{recursive:true});fs.renameSync(f.pnpm,entry);
  fs.mkdirSync(f.pnpm);
  assert.equal(ensureAppRuntimeLink(f.resources).reason,'missing_runtime');
  assert.equal(fs.existsSync(f.link),false);
 }finally{fs.rmSync(f.root,{recursive:true,force:true});}
});
test('runtime conflict remains failure even when no CLI shims exist',()=>{
 const f=fixture();try {
  fs.mkdirSync(f.link);fs.writeFileSync(path.join(f.link,'user-file'),'keep');
  const exe=path.join(f.root,'DeepSeek Harness.exe');fs.writeFileSync(exe,'fixture, never executed');
  const result=repairOfficialCliAfterUnpack(exe);
  assert.equal(result.ok,false);assert.equal(result.symlink.reason,'runtime_conflict');
  assert.notEqual(result.skipped,true);
  assert.equal(fs.readFileSync(path.join(f.link,'user-file'),'utf8'),'keep');
 }finally{fs.rmSync(f.root,{recursive:true,force:true});}
});
posixLinkTest('failed link creation restores the previous dangling link',()=>{
 const f=fixture(),create=hostFs.symlinkSync;try {
  fs.symlinkSync(path.join(f.root,'missing'),f.link,process.platform==='win32'?'junction':'dir');
  const before=fs.readlinkSync(f.link);
  hostFs.symlinkSync=()=>{throw Object.assign(new Error('fixture create denied'),{code:'EACCES'});};
  const result=ensureAppRuntimeLink(f.resources);
  assert.equal(result.ok,false);assert.match(result.error,/fixture create denied/);
  assert.equal(fs.readlinkSync(f.link),before);
  assert.deepEqual(fs.readdirSync(path.dirname(f.link)).sort(),['dsh','runtime']);
  assert.equal(fs.readFileSync(f.pnpm,'utf8'),"console.log('runtime fixture');");
 }finally{hostFs.symlinkSync=create;fs.rmSync(f.root,{recursive:true,force:true});}
});
posixLinkTest('unreadable link target is not treated as a dangling link',()=>{
 const f=fixture(),realpath=hostFs.realpathSync;try {
  fs.symlinkSync(path.join(f.resources,'runtime'),f.link,process.platform==='win32'?'junction':'dir');
  const before=fs.readlinkSync(f.link);
  hostFs.realpathSync=(file,...args)=>{
   if(file===f.link)throw Object.assign(new Error('fixture read denied'),{code:'EACCES'});
   return realpath(file,...args);
  };
  assert.throws(()=>ensureAppRuntimeLink(f.resources),{code:'EACCES'});
  assert.equal(fs.readlinkSync(f.link),before);
  assert.deepEqual(fs.readdirSync(path.dirname(f.link)).sort(),['dsh','runtime']);
 }finally{hostFs.realpathSync=realpath;fs.rmSync(f.root,{recursive:true,force:true});}
});

function oldArchLink(f) {
 fs.symlinkSync(path.join(f.resources,'runtime'),f.link,process.platform==='win32'?'junction':'dir');
 toArchLayout(f);return fs.readlinkSync(f.link);
}
posixLinkTest('architecture migration backup failure preserves the original link and runtime',()=>{
 const f=fixture(),rename=hostFs.renameSync;try {
  const before=oldArchLink(f);
  hostFs.renameSync=(src,...args)=>{if(src===f.link)throw Object.assign(Error('backup denied'),{code:'EACCES'});return rename(src,...args);};
  const result=ensureAppRuntimeLink(f.resources);
  assert.equal(result.reason,'backup_failed');assert.equal(result.originalRetained,true);
  assert.equal(fs.readlinkSync(f.link),before);
 }finally{hostFs.renameSync=rename;fs.rmSync(f.root,{recursive:true,force:true});}
});
posixLinkTest('architecture migration creation failure restores original link and can retry',()=>{
 const f=fixture(),create=hostFs.symlinkSync;try {
  const before=oldArchLink(f);
  hostFs.symlinkSync=()=>{throw Object.assign(Error('create denied'),{code:'EPERM'});};
  const result=ensureAppRuntimeLink(f.resources);
  assert.equal(result.reason,'link_repair_failed');assert.equal(result.rollback.ok,true);
  assert.equal(fs.readlinkSync(f.link),before);
  hostFs.symlinkSync=create;assert.equal(ensureAppRuntimeLink(f.resources).ok,true);
 }finally{hostFs.symlinkSync=create;fs.rmSync(f.root,{recursive:true,force:true});}
});
posixLinkTest('architecture migration verification failure restores old link without touching targets',()=>{
 const f=fixture(),create=hostFs.symlinkSync;try {
  const before=oldArchLink(f);const sentinel=path.join(f.root,'external/user-file');
  fs.mkdirSync(path.dirname(sentinel));fs.writeFileSync(sentinel,'KEEP');
  hostFs.symlinkSync=(target,link,type)=>create(path.dirname(sentinel),link,type);
  const result=ensureAppRuntimeLink(f.resources);
  assert.equal(result.ok,false);assert.equal(result.rollback.ok,true);
  assert.equal(fs.readlinkSync(f.link),before);assert.equal(fs.readFileSync(sentinel,'utf8'),'KEEP');
  assert(fs.lstatSync(result.failedLink).isSymbolicLink());
 }finally{hostFs.symlinkSync=create;fs.rmSync(f.root,{recursive:true,force:true});}
});
posixLinkTest('failed rollback is explicit and original backup remains available',()=>{
 const f=fixture(),create=hostFs.symlinkSync,rename=hostFs.renameSync;try {
  const before=oldArchLink(f);
  hostFs.symlinkSync=()=>{throw Error('create denied');};
  hostFs.renameSync=(src,dest)=>{if(dest===f.link)throw Error('restore denied');return rename(src,dest);};
  const result=ensureAppRuntimeLink(f.resources);
  assert.equal(result.reason,'rollback_failed');assert.equal(result.rollback.ok,false);
  assert.match(result.rollback.error,/restore denied/);assert.equal(fs.readlinkSync(result.backup),before);
 }finally{hostFs.symlinkSync=create;hostFs.renameSync=rename;fs.rmSync(f.root,{recursive:true,force:true});}
});
test('architecture root outside sibling runtime is not migrated',()=>{
 const f=fixture();try {
  fs.unlinkSync(f.pnpm);
  const outside=path.join(f.root,'outside');fs.mkdirSync(path.dirname(path.join(outside,PNPM_ENTRY)),{recursive:true});
  fs.writeFileSync(path.join(outside,PNPM_ENTRY),'external');
  fs.symlinkSync(outside,path.join(f.resources,'runtime',process.arch),process.platform==='win32'?'junction':'dir');
  fs.symlinkSync(path.join(f.resources,'runtime'),f.link,process.platform==='win32'?'junction':'dir');
  const before=fs.readlinkSync(f.link),result=ensureAppRuntimeLink(f.resources);
  assert.equal(result.reason,'runtime_conflict');assert.equal(fs.readlinkSync(f.link),before);
 }finally{fs.rmSync(f.root,{recursive:true,force:true});}
});

posixLinkTest('missing new target during canonical verification does not reclassify a live old link',()=>{
 const f=fixture(),realpath=hostFs.realpathSync;try {
  const before=oldArchLink(f),target=path.join(f.resources,'runtime',process.arch);
  hostFs.realpathSync=(file,...args)=>{if(file===target)throw Object.assign(Error('target disappeared'),{code:'ENOENT'});return realpath(file,...args);};
  assert.throws(()=>ensureAppRuntimeLink(f.resources),/target disappeared/);
  assert.equal(fs.readlinkSync(f.link),before);
 }finally{hostFs.realpathSync=realpath;fs.rmSync(f.root,{recursive:true,force:true});}
});

test('diagnostics distinguish a missing app directory from a missing runtime entry', t => {
  const f = fixture();
  t.after(() => fs.rmSync(f.root, {recursive: true, force: true}));
  fs.renameSync(path.join(f.resources, 'app'), path.join(f.root, 'saved-app'));
  const missingApp = ensureAppRuntimeLink(f.resources);
  assert.equal(missingApp.reason, 'missing_app');
  assert.ok(missingApp.error.includes(path.join(f.resources, 'app')));
  fs.mkdirSync(path.join(f.resources, 'app'));
  fs.unlinkSync(f.pnpm);
  const missingRuntime = ensureAppRuntimeLink(f.resources);
  assert.equal(missingRuntime.reason, 'missing_runtime');
  assert.ok(missingRuntime.error.includes(path.join(f.resources, 'runtime')));
  assert.equal(fs.existsSync(f.link), false);
});

test('missing official runtime reports its inventory and preserves the archive and existing app runtime', t => {
  const resources = fs.mkdtempSync(path.join(os.tmpdir(), 'desktop-inventory-'));
  t.after(() => fs.rmSync(resources, { recursive:true, force:true }));
  const runtime = path.join(resources, 'runtime');
  const userFile = path.join(resources, 'app/runtime/keep');
  fs.mkdirSync(path.dirname(userFile), { recursive:true });
  fs.writeFileSync(userFile, 'untouched');
  const archive = path.join(resources, 'app.asar');
  fs.writeFileSync(archive, 'original');
  function verify(inventory) {
    const result = ensureAppRuntimeLink(resources);
    assert.equal(result.ok, false);
    assert.equal(result.reason, 'missing_runtime');
    assert.equal(result.inventory, inventory);
    assert.ok(result.error.includes(runtime));
    assert.equal(fs.readFileSync(userFile, 'utf8'), 'untouched');
    assert.equal(fs.readFileSync(archive, 'utf8'), 'original');
  }
  verify('absent');
  fs.mkdirSync(runtime);
  verify('empty');
  fs.writeFileSync(path.join(runtime, 'desktop-runtime.json'), '{}');
  verify('incomplete');
  fs.renameSync(runtime, runtime + '.saved');
  fs.writeFileSync(runtime, 'ordinary file');
  verify('not_directory');
  fs.unlinkSync(runtime);
  fs.symlinkSync(path.join(resources, 'missing'), runtime, process.platform === 'win32' ? 'junction' : 'dir');
  verify('broken_link');
});

test('sealed CLI requires the exact pnpm file even when a neighboring runtime is usable',()=>{
 const f=fixture();try {
  const cli=path.join(f.resources,'app.asar/dsh/node_modules/@deepseek-ai/dsh-desktop-host/lib/cli.js');
  const unpacked=cli.replace('app.asar','app.asar.unpacked');
  assert.equal(repairRuntimeForCli(cli).ok,true);
  assert.equal(repairRuntimeForCli(unpacked).inventory,'absent');
  assert.equal(fs.existsSync(f.link),false);
  const arch=toArchLayout(f);
  assert.equal(fs.existsSync(arch),true);
  assert.equal(repairRuntimeForCli(cli).inventory,'incomplete');
  fs.renameSync(path.join(f.resources,'runtime'),path.join(f.resources,'saved'));
  assert.equal(repairRuntimeForCli(cli).inventory,'absent');
  fs.mkdirSync(path.join(f.resources,'runtime'));
  const result=repairRuntimeForCli(cli);
  assert.equal(result.ok,false);
  assert.equal(result.inventory,'empty');
  assert.match(result.error,/pnpm\.mjs/);
  assert.deepEqual(fs.readdirSync(path.join(f.resources,'runtime')),[]);
  assert.equal(fs.existsSync(f.link),false);
 }finally{fs.rmSync(f.root,{recursive:true,force:true});}
});

test('user runtime must be the link-free local copy for this exact desktop build',async t=>{
 const {readVerifiedPnpm,checkDesktopCli}=await import('../lib/desktop-pnpm.js');
 const f=fixture();t.after(()=>fs.rmSync(f.root,{recursive:true,force:true}));
 const primary=path.join(f.root,'dsh-runtimes/dsh-primary-runtime');
 const version='0.2.2-rc.5';
 fs.mkdirSync(primary,{recursive:true});
 assert.throws(()=>readVerifiedPnpm(f.root,version),/runtime\.json/);
 fs.writeFileSync(path.join(primary,'runtime.json'),JSON.stringify({desktopVersion:version,arch:'x64',platform:'win32',pnpm:'11.28.5'}));
 assert.throws(()=>readVerifiedPnpm(f.root,version),/不匹配/);
 const host=path.join(f.resources,'app/dsh/node_modules/@deepseek-ai/dsh-desktop-host');
 fs.writeFileSync(path.join(host,'package.json'),JSON.stringify({name:'@deepseek-ai/dsh-desktop-host',version}));
 assert.throws(()=>checkDesktopCli(path.join(host,'lib/cli.js')),/未验证/);
 const other=primary+'-other';
 fs.renameSync(primary,other);
 fs.symlinkSync(other,primary,process.platform==='win32'?'junction':'dir');
 assert.throws(()=>readVerifiedPnpm(f.root,version),/symbolic link/);
 assert(fs.existsSync(path.join(other,'runtime.json')));
});

test('staged pnpm is private to one invocation and is removed on command failure', async ()=>{
 const {withDesktopPnpm}=await import('../lib/desktop-pnpm.js');
 const runtime={cli:'isolated-cli',args:['original']};
 const files=new Map([['bin/pnpm.mjs',Buffer.from('data only')]]);
 let stage;
 await assert.rejects(withDesktopPnpm(runtime,files,async selected=>{
   stage=selected.args.at(-1);
   assert.equal(fs.readFileSync(path.join(stage,PNPM_ENTRY),'utf8'),'data only');
   assert.equal(selected.args.at(-2),runtime.cli);
   throw Error('controlled failure');
 }),/controlled failure/);
 assert.equal(fs.existsSync(stage),false);
 assert.deepEqual(runtime.args,['original']);
});

for (const layout of ['flat','arch']) {
 test('Windows CLI uses sibling runtime without leaving installer junctions: '+layout,t=>{
  const f=fixture();t.after(()=>fs.rmSync(f.root,{recursive:true,force:true}));
  const cli=path.join(f.resources,'app/dsh/node_modules/@deepseek-ai/dsh-desktop-host/lib/cli.js');
  const loader=layout==='arch'?toArchLayout(f):f.pnpm;
  const archived=path.join(f.resources,'app.dshpurge-prev/runtime');
  fs.mkdirSync(path.dirname(archived));
  const backup=f.link+'.dshpurge-link-00000000-0000-0000-0000-000000000001.bak';
  for(const file of [f.link,archived,backup]) fs.symlinkSync(path.join(f.resources,'runtime'),file,process.platform==='win32'?'junction':'dir');
  const result=ensureAppRuntimeLink(f.resources,'win32');
  assert.equal(result.ok,true,JSON.stringify(result));
  assert.equal(result.removed.length,3);
  for(const file of [f.link,archived,backup]) assert(!fs.lstatSync(file,{throwIfNoEntry:false}));
  const expected=originalCli.replace('dirname(runtimeArchivePath(runtimeDir) ?? runtimeDir), "runtime"',
    'dirname(dirname(runtimeDir)), "runtime"'+(layout==='arch'?', "'+process.arch+'"':''));
  assert.equal(fs.readFileSync(cli,'utf8'),expected);
  assert.equal(ensureAppRuntimeLink(f.resources,'win32').already,true);
  assert.equal(fs.readFileSync(loader,'utf8'),"console.log('runtime fixture');");
  fs.writeFileSync(cli,originalCli);
  assert.equal(ensureAppRuntimeLink(f.resources,'win32').ok,true);
  assert.equal(fs.readFileSync(cli,'utf8'),expected);
  assert(!fs.existsSync(f.link));
 });
}

test('Windows refuses unsafe layouts and restores original CLI on unlink failure',async t=>{
 const {prepareWindowsUpgrade}=await import('../lib/desktop-runtime.mjs');
 const f=fixture(),unlink=hostFs.unlinkSync;
 t.after(()=>{hostFs.unlinkSync=unlink;fs.rmSync(f.root,{recursive:true,force:true});});
 const cli=path.join(f.resources,'app/dsh/node_modules/@deepseek-ai/dsh-desktop-host/lib/cli.js');
 const junction=process.platform==='win32'?'junction':'dir';
 fs.symlinkSync(f.root,f.link,junction);
 assert.throws(()=>prepareWindowsUpgrade(f.resources),/未识别/);
 assert.equal(fs.readFileSync(cli,'utf8'),originalCli);
 fs.unlinkSync(f.link);
 fs.symlinkSync(path.join(f.resources,'runtime'),f.link,junction);
 fs.writeFileSync(cli,'unknown');
 assert.throws(()=>prepareWindowsUpgrade(f.resources),/无法唯一识别/);
 assert.equal(fs.readFileSync(cli,'utf8'),'unknown');
 fs.writeFileSync(cli,originalCli);
 hostFs.unlinkSync=(file,...args)=>{if(file===f.link)throw Error('unlink denied');return unlink(file,...args);};
 const failed=ensureAppRuntimeLink(f.resources,'win32');
 assert.equal(failed.ok,false);
 assert.match(failed.error,/unlink denied/);
 assert.equal(failed.rollback.ok,true);
 assert.equal(fs.readFileSync(cli,'utf8'),originalCli);
 assert(fs.lstatSync(f.link).isSymbolicLink());
 hostFs.unlinkSync=unlink;
 prepareWindowsUpgrade(f.resources);
 assert(!fs.existsSync(f.link));
 assert.equal(fs.readFileSync(f.pnpm,'utf8'),"console.log('runtime fixture');");
});

test('Windows failed CLI rollback is visible and migration can resume safely',t=>{
 const f=fixture(),unlink=hostFs.unlinkSync,rename=hostFs.renameSync;
 t.after(()=>{hostFs.unlinkSync=unlink;hostFs.renameSync=rename;fs.rmSync(f.root,{recursive:true,force:true});});
 const cli=path.join(f.resources,'app/dsh/node_modules/@deepseek-ai/dsh-desktop-host/lib/cli.js');
 fs.symlinkSync(path.join(f.resources,'runtime'),f.link,process.platform==='win32'?'junction':'dir');
 let writes=0;
 hostFs.unlinkSync=(file,...args)=>{if(file===f.link)throw Error('unlink denied');return unlink(file,...args);};
 hostFs.renameSync=(from,to)=>{if(to===cli && ++writes===2)throw Error('rollback denied');return rename(from,to);};
 const failed=ensureAppRuntimeLink(f.resources,'win32');
 assert.equal(failed.reason,'rollback_failed');
 assert.equal(failed.rollback.ok,false);
 assert.match(failed.error,/unlink denied.*rollback denied/);
 assert(fs.lstatSync(f.link).isSymbolicLink());
 hostFs.unlinkSync=unlink;hostFs.renameSync=rename;
 assert.equal(ensureAppRuntimeLink(f.resources,'win32').ok,true);
 assert(!fs.existsSync(f.link));
 assert.equal(fs.readFileSync(f.pnpm,'utf8'),"console.log('runtime fixture');");
});

test('#418 empty runtime releases verified old links only at upgrade, without rewriting the CLI', async t => {
  const {prepareWindowsUpgrade} = await import('../lib/desktop-runtime.mjs');
  const f = fixture();
  t.after(() => fs.rmSync(f.root,{recursive:true,force:true}));
  const runtime = path.join(f.resources,'runtime');
  fs.rmSync(path.join(runtime,'primary-runtime'),{recursive:true});
  const cli = path.join(f.resources,'app/dsh/node_modules/@deepseek-ai/dsh-desktop-host/lib/cli.js');
  const archived = path.join(f.resources,'app.dshpurge-prev/runtime');
  fs.mkdirSync(path.dirname(archived));
  const type = process.platform === 'win32' ? 'junction' : 'dir';
  fs.symlinkSync(runtime,f.link,type);
  fs.symlinkSync(f.root,archived,type);
  assert.equal(ensureAppRuntimeLink(f.resources,'win32').reason,'missing_runtime');
  assert.throws(() => prepareWindowsUpgrade(f.resources), /未识别/);
  assert(fs.lstatSync(f.link).isSymbolicLink());
  fs.unlinkSync(archived);
  fs.symlinkSync(runtime,archived,type);
  prepareWindowsUpgrade(f.resources);
  for (const link of [f.link,archived]) assert(!fs.lstatSync(link,{throwIfNoEntry:false}));
  assert.deepEqual(fs.readdirSync(runtime),[]);
  assert.equal(fs.readFileSync(cli,'utf8'),originalCli);
  prepareWindowsUpgrade(f.resources);
});

for (const location of ['runtime','runtime/primary-runtime','runtime/x64/deep/other','app/runtime/sub','app.dshpurge-prev/runtime/sub',
  'app.asar.unpacked/runtime','app.asar.unpacked/runtime/primary-runtime/dependencies/node',
  'app.dshpurge-prev-1797000000000/runtime/sub','app.dshpurge-failed-1797000000000/runtime/sub',
  'app.dshpurge-prev-unrecognized/runtime','app.dshpurge-prev/runtime.custom',
  'app.dshpurge-next/runtime/sub','app.dshpurge-next-aZ5T23/runtime/sub']) {
  test('#418 preserve broken or external runtime links before migration: '+location, async t => {
    const {prepareWindowsUpgrade} = await import('../lib/desktop-runtime.mjs');
    const f = fixture();
    const link = path.join(f.resources,location);
    t.after(() => {
      if (fs.lstatSync(link,{throwIfNoEntry:false})?.isSymbolicLink()) fs.unlinkSync(link);
      fs.rmSync(f.root,{recursive:true,force:true});
    });
    if (fs.existsSync(link)) fs.renameSync(link,path.join(f.root,'saved'));
    fs.mkdirSync(path.dirname(link),{recursive:true});
    const type = process.platform === 'win32' ? 'junction' : 'dir';
    const outer = location.startsWith('runtime');
    if (outer) fs.symlinkSync(path.join(f.resources,'runtime'),f.link,type);
    fs.symlinkSync(path.join(f.root,'missing'),link,type);
    assert.throws(() => prepareWindowsUpgrade(f.resources), e => e.message.includes('已阻止升级') && e.message.includes(link));
    assert(fs.lstatSync(link).isSymbolicLink());
    if (outer) assert(fs.lstatSync(f.link).isSymbolicLink());
  });
}

test('#418 a failed scan or a link appearing during migration stops handoff', async t => {
  const {prepareWindowsUpgrade} = await import('../lib/desktop-runtime.mjs');
  const f = fixture();
  const runtime = path.join(f.resources,'runtime');
  const target = path.join(f.root,'cache');
  const inner = path.join(runtime,'late-link');
  const read = fs.readdirSync, unlink = hostFs.unlinkSync;
  t.after(() => {
    fs.readdirSync = read;
    hostFs.unlinkSync = unlink;
    if (fs.lstatSync(inner,{throwIfNoEntry:false})?.isSymbolicLink()) fs.unlinkSync(inner);
    fs.rmSync(f.root,{recursive:true,force:true});
  });
  fs.readdirSync = (dir,...args) => {
    if (dir === runtime) throw Object.assign(Error('access denied'),{code:'EACCES'});
    return read(dir,...args);
  };
  assert.throws(() => prepareWindowsUpgrade(f.resources), e => e.cause?.code === 'EACCES');
  fs.readdirSync = read;
  const type = process.platform === 'win32' ? 'junction' : 'dir';
  fs.mkdirSync(target);
  fs.symlinkSync(runtime,f.link,type);
  hostFs.unlinkSync = (file,...args) => {
    const result = unlink(file,...args);
    if (file === f.link) fs.symlinkSync(target,inner,type);
    return result;
  };
  assert.throws(() => prepareWindowsUpgrade(f.resources), /已阻止升级.*late-link/);
  assert(fs.lstatSync(inner).isSymbolicLink());
});

test('#418 an empty architecture target can retry after a partial detach', async t => {
  const {prepareWindowsUpgrade} = await import('../lib/desktop-runtime.mjs');
  const f = fixture(), unlink = hostFs.unlinkSync;
  t.after(() => {
    hostFs.unlinkSync = unlink;
    fs.rmSync(f.root,{recursive:true,force:true});
  });
  const runtime = path.join(f.resources,'runtime');
  fs.rmSync(path.join(runtime,'primary-runtime'),{recursive:true});
  const arch = path.join(runtime,process.arch);
  fs.mkdirSync(arch);
  const backup = path.join(f.resources,'app.dshpurge-prev/runtime');
  fs.mkdirSync(path.dirname(backup));
  for (const link of [f.link,backup]) fs.symlinkSync(arch,link,process.platform === 'win32' ? 'junction' : 'dir');
  hostFs.unlinkSync = (file,...args) => {
    if (file === f.link) throw Object.assign(Error('unlink denied'),{code:'EACCES'});
    return unlink(file,...args);
  };
  assert.throws(() => prepareWindowsUpgrade(f.resources), e =>
    e.message.includes('unlink denied') && e.message.includes(backup) && e.message.includes(f.link));
  assert.equal(fs.lstatSync(backup,{throwIfNoEntry:false}),undefined);
  assert(fs.lstatSync(f.link).isSymbolicLink());
  hostFs.unlinkSync = unlink;
  prepareWindowsUpgrade(f.resources);
  assert(!fs.lstatSync(f.link,{throwIfNoEntry:false}));
  assert.deepEqual(fs.readdirSync(arch),[]);
});

test('#418 an empty arch directory does not authorize detaching a link to its nonempty parent', async t => {
  const {prepareWindowsUpgrade} = await import('../lib/desktop-runtime.mjs');
  const f = fixture();
  t.after(() => fs.rmSync(f.root,{recursive:true,force:true}));
  const runtime = path.join(f.resources,'runtime');
  fs.unlinkSync(f.pnpm);
  fs.mkdirSync(path.join(runtime,process.arch));
  fs.symlinkSync(runtime,f.link,process.platform === 'win32' ? 'junction' : 'dir');
  assert.throws(() => prepareWindowsUpgrade(f.resources), /已阻止升级/);
  assert(fs.lstatSync(f.link).isSymbolicLink());
});

for (const arch of [false, true]) {
  test('#448 keep the first CLI argument and migrate only supportDir, arch=' + arch, t => {
    const f = fixture();
    t.after(() => fs.rmSync(f.root, {recursive:true, force:true}));
    if (arch) toArchLayout(f);
    const cli = path.join(f.resources, 'app/dsh/node_modules/@deepseek-ai/dsh-desktop-host/lib/cli.js');
    const text = 'async function runDesktopCli(runtimeDir, supportDir) {\r\n}\r\n' +
      originalCli.replace('runDesktopCli(', 'runDesktopCli(runtimeDir, ');
    fs.symlinkSync(path.join(f.resources, 'runtime'), f.link, process.platform === 'win32' ? 'junction' : 'dir');
    for (const unsafe of [text + originalCli, text.replace('supportDir','options'), text.replace('runtimeDir, join','runtimeDir, other, join')]) {
      fs.writeFileSync(cli, unsafe);
      assert.equal(ensureAppRuntimeLink(f.resources,'win32').reason, 'runtime_conflict');
      assert.equal(fs.readFileSync(cli,'utf8'), unsafe);
      assert.ok(fs.lstatSync(f.link).isSymbolicLink());
    }
    fs.writeFileSync(cli, text);
    assert.equal(ensureAppRuntimeLink(f.resources,'win32').ok, true);
    assert.equal(fs.readFileSync(cli,'utf8'), text.replace('dirname(runtimeArchivePath(runtimeDir) ?? runtimeDir), "runtime"',
      'dirname(dirname(runtimeDir)), "runtime"' + (arch ? ', "' + process.arch + '"' : '')));
    assert.equal(fs.existsSync(f.link), false);
    assert.equal(ensureAppRuntimeLink(f.resources,'win32').already, true);
  });
}

import {inspectRuntime, runtimeVersion} from '../lib/windows-runtime-check.mjs';
import {compatibility} from '../lib/community.js';
import {publishRuntime, runtimeTreeDigest} from '../lib/windows-runtime-repair.mjs';
function recoveryFixture(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),'purge-restore-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const resources = path.join(dir,'DSH/resources'), home=path.join(dir,'profile');
  const cache=path.join(home,'dsh-runtimes/dsh-primary-runtime'), runtime=path.join(resources,'runtime');
  const root=path.join(dir,'stage'), staged=path.join(root,'resources/runtime');
  const link=path.join(runtime,'primary-runtime');
  for (const d of [cache,runtime,staged]) fs.mkdirSync(d,{recursive:true});
  fs.writeFileSync(path.join(staged,'sentinel'),'new');
  fs.writeFileSync(path.join(cache,'sentinel'),'unchanged');
  fs.writeFileSync(path.join(runtime,'sentinel'),'original');
  const inspect=()=>inspectRuntime(resources,'0.3.0-rc.2',home,'x64');
  return {resources,runtime,root,staged,link,cache,inspect};
}

test('#447 detect missing and incomplete runtime and never treat an arbitrary junction as a cache',t=>{
  const f=recoveryFixture(t);
  const base=path.join(f.resources,'app/dsh/node_modules/@deepseek-ai');
  const set=(pkg,version)=>{
    fs.mkdirSync(path.join(base,pkg,'lib'),{recursive:true});
    fs.writeFileSync(path.join(base,pkg,'package.json'),JSON.stringify({name:'@deepseek-ai/'+pkg,version}));
  };
  const old='0.4.0-rc.2', next='0.4.1-alpha.1';
  set('dsh-desktop-host',next);
  fs.writeFileSync(path.join(base,'dsh-desktop-host/lib/cli.js'),'// desktop');
  for (const pkg of ['dsh','dsh-agent-instructions','dsh-agent-loop','dsh-system-prompt']) set(pkg,old);
  assert.equal(compatibility(base).level,'mixed');
  assert.match(compatibility(base).message,/0\.4\.1-alpha\.1.*0\.4\.0-rc\.2/);
  assert.throws(()=>runtimeVersion(f.resources),/版本不一致/);
  for (const pkg of ['dsh-agent-loop','dsh-system-prompt','dsh-agent-instructions']) set(pkg,next);
  assert.throws(()=>runtimeVersion(f.resources),/版本不一致/);
  set('dsh',next);
  assert.equal(runtimeVersion(f.resources),next);
  assert.equal(compatibility(base).runtime_supported,true);
  const cli=path.join(base,'dsh/package.json');
  for (const invalid of [{name:'other',version:old},{name:'@deepseek-ai/dsh',version:''}]) {
    fs.writeFileSync(cli,JSON.stringify(invalid));
    assert.equal(compatibility(base).level,'unverified');
    assert.throws(()=>runtimeVersion(f.resources),/无法核实/);
  }
  fs.renameSync(path.dirname(cli),path.join(f.root,'old-cli'));
  assert.equal(runtimeVersion(f.resources),next);
  assert.equal(compatibility(base).runtime_supported,true);
  set('dsh-desktop-host',old);
  assert.throws(()=>runtimeVersion(f.resources),/版本不一致/);
  assert.equal(f.inspect().code,'missing_primary');
  fs.mkdirSync(f.link);
  assert.match(f.inspect().path,/runtime\.json$/);
  fs.writeFileSync(path.join(f.link,'runtime.json'),'{}');
  assert.match(f.inspect().path,/pnpm\.mjs$/);
  fs.renameSync(f.link,path.join(f.root,'other'));
  fs.symlinkSync(path.join(f.root,'other'),f.link,process.platform==='win32'?'junction':'dir');
  assert.equal(f.inspect().repairable,false);
  assert.equal(f.inspect().code,'linked_primary');
  assert.throws(()=>runtimeTreeDigest(f.runtime),/链接/);
});

test('#447 retain old runtime and junction on failed verification, detach only after successful commit',t=>{
  const f=recoveryFixture(t);
  fs.symlinkSync(f.cache,f.link,process.platform==='win32'?'junction':'dir');
  const issue=f.inspect();
  assert.equal(issue.code,'linked_primary');
  assert.equal(issue.repairable,true);
  const digest=runtimeTreeDigest(f.staged);
  assert.throws(()=>publishRuntime(f.resources,f.root,issue,()=>{throw Error('post-check');}),/post-check.*原运行时/);
  assert.equal(fs.readlinkSync(f.link),issue.target);
  assert.equal(fs.readFileSync(path.join(f.runtime,'sentinel'),'utf8'),'original');
  assert.equal(runtimeTreeDigest(f.staged),digest);
  const backup=publishRuntime(f.resources,f.root,issue,r=>assert.equal(runtimeTreeDigest(r),digest));
  assert.equal(fs.readFileSync(path.join(backup,'sentinel'),'utf8'),'original');
  assert.equal(fs.readFileSync(path.join(f.cache,'sentinel'),'utf8'),'unchanged');
  assert.equal(fs.readFileSync(path.join(f.runtime,'sentinel'),'utf8'),'new');
  assert.equal(fs.lstatSync(path.join(backup,'primary-runtime'),{throwIfNoEntry:false}),undefined);
});

test('#447 preserve both trees and report the location if rollback fails',t=>{
  const f=recoveryFixture(t);
  const prev=path.join(f.root,'previous');
  assert.throws(()=>publishRuntime(f.resources,f.root,f.inspect(),()=>{
    fs.mkdirSync(f.staged);fs.writeFileSync(path.join(f.staged,'conflict'),'collision');
    throw Error('verification failed');
  }),error=>error.preserveStage && error.message.includes('回滚失败')&&error.message.includes(f.root));
  assert.equal(fs.readFileSync(path.join(prev,'sentinel'),'utf8'),'original');
  assert.equal(fs.readFileSync(path.join(f.runtime,'sentinel'),'utf8'),'new');
});

for (const name of ['app.dshpurge-prev-1797000000000','app.dshpurge-failed-1797000000000']) {
  test('#280 detach verified archived links even if the active app has already been removed: '+name,async t=>{
    const {prepareWindowsUpgrade} = await import('../lib/desktop-runtime.mjs');
    const f = fixture();
    const prev = path.join(f.resources,name);
    const link = path.join(prev,'runtime');
    const loader = path.join(prev,'dsh/node_modules/@deepseek-ai/dsh-desktop-host/lib/cli.js');
    t.after(()=>fs.rmSync(f.root,{recursive:true,force:true}));
    fs.renameSync(path.join(f.resources,'app'),prev);
    fs.symlinkSync(path.join(f.resources,'runtime'),link,process.platform==='win32'?'junction':'dir');
    prepareWindowsUpgrade(f.resources);
    assert.equal(fs.lstatSync(link,{throwIfNoEntry:false}),undefined);
    assert.equal(fs.readFileSync(loader,'utf8'),originalCli);
    assert.equal(fs.readFileSync(f.pnpm,'utf8'),"console.log('runtime fixture');");
    prepareWindowsUpgrade(f.resources);
  });
}

test('#280 validate all archived targets before changing the active CLI or unlinking any directory',async t=>{
  const {prepareWindowsUpgrade} = await import('../lib/desktop-runtime.mjs');
  const f = fixture(), type = process.platform==='win32'?'junction':'dir';
  const cli = path.join(f.resources,'app/dsh/node_modules/@deepseek-ai/dsh-desktop-host/lib/cli.js');
  const saved = path.join(f.resources,'app.dshpurge-prev-1797000000000/runtime');
  const cache = path.join(f.root,'cache');
  fs.mkdirSync(cache);
  fs.writeFileSync(path.join(cache,'keep'),'original');
  fs.mkdirSync(path.dirname(saved));
  fs.symlinkSync(path.join(f.resources,'runtime'),f.link,type);
  fs.symlinkSync(cache,saved,type);
  t.after(()=>fs.rmSync(f.root,{recursive:true,force:true}));
  assert.throws(()=>prepareWindowsUpgrade(f.resources),e=>e.message.includes(saved));
  assert.equal(ensureAppRuntimeLink(f.resources,'win32').ok,false);
  assert.equal(fs.readFileSync(cli,'utf8'),originalCli);
  assert(fs.lstatSync(f.link).isSymbolicLink());
  assert(fs.lstatSync(saved).isSymbolicLink());
  assert.equal(fs.readFileSync(path.join(cache,'keep'),'utf8'),'original');
  fs.unlinkSync(saved);
  fs.symlinkSync(path.join(f.resources,'runtime'),saved,type);
  assert.equal(ensureAppRuntimeLink(f.resources,'win32').ok,true);
  for (const file of [saved,f.link]) assert.equal(fs.lstatSync(file,{throwIfNoEntry:false}),undefined);
  assert(fs.existsSync(f.pnpm));
});
