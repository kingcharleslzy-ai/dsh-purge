import {createHash} from "node:crypto";
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {diskFs} from '../lib/extract-asar.js';
const fs = diskFs();
import os from 'node:os';
import path from 'node:path';
import {extractAsar, extractAsarToSide, verifyStagedAsar, overlayAsarUnpacked, hostFs} from '../lib/extract-asar.js';
import {assertPathWithin} from '../lib/redteam/validate.js';
import {restoreBackupFile, restoreBackupFileSync} from '../lib/restore-backup.js';
import {revertAll} from '../lib/core.js';
import {removeTreeNoFollowSync} from '../lib/remove-tree.js';
import {signedSidecars} from '../lib/signed-sidecars.mjs';
const temp = () => fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'purge-boundary-')));
function archive(root, files, data = 'TEST') {
  const json = Buffer.from(JSON.stringify({files}));
  const headerSize = 8 + Math.ceil(json.length / 4) * 4;
  const buf = Buffer.alloc(8 + headerSize);
  buf.writeUInt32LE(4, 0); buf.writeUInt32LE(headerSize, 4);
  buf.writeUInt32LE(headerSize - 4, 8); buf.writeUInt32LE(json.length, 12); json.copy(buf, 16);
  const file = path.join(root, 'fixture.asar');
  fs.writeFileSync(file, Buffer.concat([buf, Buffer.from(data)])); return file;
}
const content = {size:4, offset:'0'};
function owned(fn) {return async () => {const root=temp();try {await fn(root);} finally {removeTreeNoFollowSync(root, {fs});}};}

test('real revert refuses empty backup, reports it and preserves original and backup', owned(async root => {
  const old = process.env.DSH_HOME; process.env.DSH_HOME = path.join(root,'home');
  try {
    const file=path.join(root,'host/dsh-agent-instructions/lib/index.js');
    fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,'ordinary source');fs.writeFileSync(file+'.dshpurge.bak','');
    const r=await revertAll(path.join(root,'host'));
    assert.equal(r.reverted.length,0);assert.equal(r.errors.length,1);assert.match(r.errors[0][1],/Invalid backup/);
    assert.equal(fs.readFileSync(file,'utf8'),'ordinary source');assert(fs.existsSync(file+'.dshpurge.bak'));
    fs.unlinkSync(file);const missing=await revertAll(path.join(root,'host'));assert(missing.errors.some(([p,e])=>p===file&&/Invalid backup/.test(e)));assert(!fs.existsSync(file));
  } finally {if(old===undefined)delete process.env.DSH_HOME;else process.env.DSH_HOME=old;}
}));

test('backup restore handles valid, missing, nonregular and empty sources; preserves permissions', owned(async root => {
  const file=path.join(root,'source'),bak=file+'.bak'; fs.writeFileSync(file,'current',{mode:0o700});
  for(const run of [()=>restoreBackupFile(file,bak),()=>restoreBackupFileSync(file,bak)]) {
    await assert.rejects(async()=>run(),/ENOENT/);fs.mkdirSync(bak);
    await assert.rejects(async()=>run(),/Invalid backup/);fs.rmdirSync(bak);fs.writeFileSync(bak,'');
    await assert.rejects(async()=>run(),/Invalid backup/);assert.equal(fs.readFileSync(file,'utf8'),'current');fs.unlinkSync(bak);
  }
  fs.writeFileSync(bak,'backup',{mode:0o755});await restoreBackupFile(file,bak);
  assert.equal(fs.readFileSync(file,'utf8'),'backup');assert(fs.existsSync(bak));
  if(process.platform!=='win32')assert.equal(fs.statSync(file).mode&0o777,0o700);
  fs.unlinkSync(file);restoreBackupFileSync(file,bak);
  if(process.platform!=='win32')assert.equal(fs.statSync(file).mode&0o777,0o755);
}));

test('restore rename failure leaves original and evidence; no temporary fragments', owned(async root=>{
  const file=path.join(root,'source'),bak=file+'.bak';fs.writeFileSync(file,'current');fs.writeFileSync(bak,'backup');
  const saved=hostFs.promises.rename;
  hostFs.promises.rename=async()=>{throw Object.assign(new Error('fixture denied'),{code:'EACCES'});};
  try {await assert.rejects(restoreBackupFile(file,bak),/fixture denied/);}finally{hostFs.promises.rename=saved;}
  assert.equal(fs.readFileSync(file,'utf8'),'current');assert.equal(fs.readFileSync(bak,'utf8'),'backup');
  assert.deepEqual(fs.readdirSync(root).sort(),['source','source.bak']);
}));

for(const name of ['../escape','..','/absolute','a\\..\\escape','C:stream','a:stream','CON','trailing.']) {
  test(`asar rejects unsafe name ${JSON.stringify(name)} before any file write`,owned(root=>{
    const asar=archive(root,{'good':content,[name]:content});const dest=path.join(root,'out');
    assert.throws(()=>extractAsar(asar,dest),/Invalid asar/);assert(!fs.existsSync(dest));assert(!fs.existsSync(path.join(root,'escape')));
  }));
}
test('asar rejects invalid ranges and escaping links, preserves active installation on failure',owned(root=>{
  const dest=path.join(root,'active');fs.mkdirSync(dest);fs.writeFileSync(path.join(dest,'keep'),'original');
  for(const bad of [{size:99,offset:'0'},{size:-1,offset:'0'},{size:4,offset:'NaN'},{link:'../outside'}]) {
    const asar=archive(root,{good:content,bad});assert.throws(()=>extractAsarToSide(asar,dest),/Invalid asar/);
    assert.equal(fs.readFileSync(path.join(dest,'keep'),'utf8'),'original');assert(!fs.existsSync(dest+'.dshpurge-next'));
  }
}));

test('normal asar extracts nested files, empty files and executable permissions',owned(root=>{
  const asar=archive(root,{folder:{files:{file:content,empty:{size:0,offset:'4'},exec:{...content,executable:true}}}});
  const dest=path.join(root,'out');assert.equal(extractAsar(asar,dest),3);
  assert.equal(fs.readFileSync(path.join(dest,'folder/file'),'utf8'),'TEST');assert.equal(fs.statSync(path.join(dest,'folder/empty')).size,0);
  if(process.platform!=='win32')assert(fs.statSync(path.join(dest,'folder/exec')).mode&0o100);
}));

test('path validation rejects actual outside symlink or Windows junction including new files',owned(root=>{
  const allowed=path.join(root,'allowed'),other=path.join(root,'other');fs.mkdirSync(allowed);fs.mkdirSync(other);
  fs.writeFileSync(path.join(other,'secret'),'keep');fs.symlinkSync(other,path.join(allowed,'link'),process.platform==='win32'?'junction':'dir');
  for(const name of ['secret','new/child'])assert.throws(()=>assertPathWithin(path.join(allowed,'link',name),[allowed]),/outside allowed roots/);
  assert.equal(assertPathWithin(path.join(allowed,'new/child'),[allowed]),path.join(allowed,'new/child'));
  assert.throws(()=>assertPathWithin(path.join(root,'allowed-neighbor'),[allowed]),/outside/);
  assert.throws(()=>assertPathWithin('',[allowed]),/Invalid/);
  fs.mkdirSync(path.join(allowed,'inner'));fs.symlinkSync(path.join(allowed,'inner'),path.join(allowed,'safe'),process.platform==='win32'?'junction':'dir');
  assert.equal(assertPathWithin(path.join(allowed,'safe/new'),[allowed]),path.join(allowed,'safe/new'));
  fs.symlinkSync(allowed,path.join(root,'alias'),process.platform==='win32'?'junction':'dir');
  assert.equal(assertPathWithin(path.join(root,'alias/new'),[path.join(root,'alias')]),path.join(root,'alias/new'));
  fs.symlinkSync(path.join(other,'absent'),path.join(allowed,'dangling'),process.platform==='win32'?'junction':'dir');
  assert.throws(()=>assertPathWithin(path.join(allowed,'dangling/new'),[allowed]),/ENOENT/);
}));

test('asar and unpacked overlay refuse pre-existing junctions without touching targets',owned(root=>{
  const other=path.join(root,'other');fs.mkdirSync(other);fs.writeFileSync(path.join(other,'file'),'keep');
  const asar=archive(root,{folder:{files:{file:content}}}),dest=path.join(root,'out');fs.mkdirSync(dest);
  fs.symlinkSync(other,path.join(dest,'folder'),process.platform==='win32'?'junction':'dir');
  assert.throws(()=>extractAsar(asar,dest),/symbolic link/);
  fs.mkdirSync(asar+'.unpacked/folder',{recursive:true});fs.writeFileSync(asar+'.unpacked/folder/file','new');
  assert.throws(()=>overlayAsarUnpacked(asar,dest),/symbolic link/);
  assert.equal(fs.readFileSync(path.join(other,'file'),'utf8'),'keep');
}));

test('asar internal links use archive-root targets and link errors remain visible',{skip:process.platform==='win32'},owned(root=>{
  const asar=archive(root,{file:content,folder:{files:{alias:{link:'file'}}}}),dest=path.join(root,'out');
  extractAsar(asar,dest);assert.equal(fs.readFileSync(path.join(dest,'folder/alias'),'utf8'),'TEST');
}));

test('Windows actual sharing lock blocks restore without truncation; retry succeeds after release', {skip:process.platform!=='win32'}, owned(async root=>{
  const {spawn}=await import('node:child_process');
  const file=path.join(root,'source'),bak=file+'.bak',ready=path.join(root,'ready'),release=path.join(root,'release');
  fs.writeFileSync(file,'current');fs.writeFileSync(bak,'backup');
  const script='$h=[IO.File]::Open($env:PURGE_LOCK_FILE,[IO.FileMode]::Open,[IO.FileAccess]::Read,[IO.FileShare]::Read); try { [IO.File]::WriteAllText($env:PURGE_LOCK_READY,"ready"); while (-not (Test-Path -LiteralPath $env:PURGE_LOCK_RELEASE)) { Start-Sleep -Milliseconds 50 } } finally { $h.Dispose() }';
  const child=spawn('powershell.exe',['-NoProfile','-NonInteractive','-Command',script],{windowsHide:true,stdio:'ignore',env:{...process.env,PURGE_LOCK_FILE:file,PURGE_LOCK_READY:ready,PURGE_LOCK_RELEASE:release}});
  const exited=new Promise((resolve,reject)=>{child.on('error',reject);child.on('exit',resolve);});
  try {
    const start=Date.now();while(!fs.existsSync(ready)){if(child.exitCode!==null||Date.now()-start>15000)throw new Error('Owned Windows lock fixture did not become ready');await new Promise(r=>setTimeout(r,50));}
    await assert.rejects(restoreBackupFile(file,bak),e=>['EPERM','EACCES','EBUSY'].includes(e.code));
    assert.equal(fs.readFileSync(file,'utf8'),'current');assert.equal(fs.readFileSync(bak,'utf8'),'backup');
    fs.writeFileSync(release,'release');assert.equal(await exited,0);
    await restoreBackupFile(file,bak);assert.equal(fs.readFileSync(file,'utf8'),'backup');
  } finally {fs.writeFileSync(release,'release');if(child.exitCode===null)child.kill();await exited;}
}));

test('staged archive must have all packed and external files at their declared sizes', owned(root => {
  const asar = archive(root, { original: content, native: { size: 3, unpacked: true } });
  const dest = path.join(root, 'app');
  fs.mkdirSync(dest);
  fs.writeFileSync(path.join(dest, 'previous'), 'preserve');
  const { next } = extractAsarToSide(asar, dest);
  assert.throws(() => verifyStagedAsar(asar, next), /解包不完整.*fixture\.asar\.unpacked\/native.*缺失.*ENOENT/);
  fs.mkdirSync(asar + '.unpacked');
  fs.writeFileSync(path.join(asar + '.unpacked', 'native'), 'ABC');
  overlayAsarUnpacked(asar, next);
  verifyStagedAsar(asar, next);
  fs.truncateSync(path.join(next, 'original'), 1);
  assert.throws(() => verifyStagedAsar(asar, next), /解包不完整.*fixture\.asar\/original.*预期 4 字节，实际 1 字节/);
  assert.equal(fs.readFileSync(path.join(dest, 'previous'), 'utf8'), 'preserve');
}));

test('#460 staged entry diagnostics identify the manifest path without exposing a private staging path', owned(root => {
  const asar = archive(root, { bin: { unpacked: true, files: { native: {size: 3} } } });
  const stage = path.join(root, 'private-stage');
  const dir = path.join(stage, 'bin');
  fs.mkdirSync(stage);
  fs.writeFileSync(dir, 'ABC');
  assert.throws(() => verifyStagedAsar(asar, stage), /unpacked\/bin.*预期目录，实际为文件/);
  fs.unlinkSync(dir);
  fs.mkdirSync(dir);
  fs.writeFileSync(path.join(dir, 'native'), 'ABC');
  const original = fs.lstatSync;
  try {
    fs.lstatSync = (file, ...args) => {
      if (file === path.join(dir, 'native')) throw Object.assign(Error(file), {code:'EACCES', syscall:'lstat'});
      return original(file, ...args);
    };
    assert.throws(() => verifyStagedAsar(asar, stage), error =>
      /unpacked\/bin\/native.*读取失败.*lstat EACCES/.test(error.message) && !error.message.includes(root));
  } finally { fs.lstatSync = original; }
  verifyStagedAsar(asar, stage);
}));

test('retry leaves recorded recovery tree in place and reads fresh archive data', owned(root => {
  const dest = path.join(root, 'app');
  const asar = archive(root, { original: content });
  const original = extractAsarToSide(asar, dest);
  fs.writeFileSync(dest + '.dshpurge-recover.json', JSON.stringify({ nextDir: original.next }));
  fs.writeFileSync(path.join(original.next, 'evidence'), 'retained');
  const retry = extractAsarToSide(asar, dest);
  assert.notEqual(original.next, retry.next);
  verifyStagedAsar(asar, retry.next);
  assert.equal(fs.readFileSync(path.join(original.next, 'evidence'), 'utf8'), 'retained');
}));

test('unpacked integrity rejects a substituted file and unrecognized signed-size exceptions', owned(root => {
  const integrity = { algorithm: 'SHA256', hash: createHash('sha256').update('ABC').digest('hex') };
  const asar = archive(root, { 'signed.exe': { size: 3, unpacked: true, integrity } });
  const stage = path.join(root, 'stage');
  fs.mkdirSync(stage);
  const binary = path.join(stage, 'signed.exe');
  fs.writeFileSync(binary, 'ABC');
  verifyStagedAsar(asar, stage);
  fs.writeFileSync(binary, 'ABD');
  assert.throws(() => verifyStagedAsar(asar, stage), /fixture\.asar\.unpacked\/signed\.exe.*SHA256 mismatch/);
  fs.writeFileSync(binary, 'ABC-certificate');
  assert.throws(() => verifyStagedAsar(asar, stage), /unexpected entry size.*预期 3 字节，实际 15 字节/);
}));

test('0.3.0-rc.4 pins signed native sidecars for all official desktop builds', () => {
  const expected = {
    '4e02333787d29b69c8c53cf631bb1ef79ec77ca86945971d1c97ab491c532ac7': {
      'lib/native/darwin-arm64/frame-forwarding.node': '96ff1b7d0d6f81fdb59262997aaff18816b30978303a9a8cc11153725bdd1c9b',
      'lib/native/darwin-arm64/shared-texture-hop.node': '8d8734753c2c43189127fe4f97fbf8ee1cc3845d0bab22c768fca14c5d84c6a2',
      'lib/native/darwin-arm64/shared-texture-ingress.node': '89fb13a0895d6e8f7cd314653840ee5ea5d014b708203ca0fabc1835af352265',
    },
    '500035c8506ae07a8ab07832f8a200f9726707cd41928e821332f510cd3b838f': {
      'lib/native/win32-x64/frame-forwarding.node': 'e5857b7e44c73e45e554b45c0beb0e0e2d5afa437a93f01fd83e62dc7ca49979',
      'lib/native/win32-x64/shared-texture-hop.node': 'ac8c2703051fa22edd507ced01ec21e0fc5480813524a29325a121388ff43e36',
      'lib/native/win32-x64/shared-texture-ingress.node': '4235c59ff07bf9e1f30767ce1e48b074f3fea68d23e49d6156cd0d2a17f9cfca',
    },
    '20bc10cdeec9b4d3de47dd25b38fe35ad9abd1120d46bb417fb61100ee96a8d7': {
      'lib/native/win32-x64/frame-forwarding.node': 'fc14d064168ed4b111ece5ae2f5bb04373c5984b94279a1484f0496205a6c07b',
      'lib/native/win32-x64/shared-texture-hop.node': 'b1849401183354492a521f149c23b7415b3e47fd69897d4679bd9bf784ae3019',
      'lib/native/win32-x64/shared-texture-ingress.node': 'c53c1eadc8eef56a314239e696c4bd8bc75c09d281602ff64432eef44067c96b',
    },
  };
  for (const [header, files] of Object.entries(expected)) {
    assert.deepEqual(Object.fromEntries(signedSidecars.get(header)), files, header);
  }
});

test('0.3.0-rc.3 win-x64 pins signed native sidecars for both official channels', () => {
  const expected = {
    'b459394424e104f97ce8501544cda7e1f1374b40c642e5d9d01334b090ae2226': {
      'lib/native/win32-x64/frame-forwarding.node': '6e5e67f7585b7c411f1105211f2958db29f0769be41063dffbada7343409e266',
      'lib/native/win32-x64/shared-texture-hop.node': 'eff8173d869d44d765fd1d5ebb0f4cadb594da78abf004e83ee6e137b760c407',
      'lib/native/win32-x64/shared-texture-ingress.node': '4c73fcfb02b0dc17094f295d4d34b8e718bda38db85a83e06e90e6320ed6d57a',
    },
    'bff56154eed0a6006a0e026fb379c34ca3b29500e9fe83239b1ff2087c4ba717': {
      'lib/native/win32-x64/frame-forwarding.node': '1783fd17f98acd403b363b06f6023ca5237c125394e2228c25f2550752e6e048',
      'lib/native/win32-x64/shared-texture-hop.node': '29cf0030098c0b207beaee8c9b46f60eff3a2489c711d0628624deb89a4ad28b',
      'lib/native/win32-x64/shared-texture-ingress.node': '45291def70feda274fdcd78147d043cfbe88a03fe300ecaaa4221bd1d11ecea1',
    },
  };
  for (const [header, files] of Object.entries(expected)) {
    assert.deepEqual(Object.fromEntries(signedSidecars.get(header)), files, header);
  }
});

test('signed sidecar allowlist verifies exact signed bytes and rejects substitutions', owned(root => {
  const integrity = { algorithm: 'SHA256', hash: createHash('sha256').update('ABC').digest('hex') };
  const asar = archive(root, { 'signed.exe': { size: 3, unpacked: true, integrity } });
  const stage = path.join(root, 'stage');
  fs.mkdirSync(stage);
  const binary = path.join(stage, 'signed.exe');
  const signed = 'ABC-certificate';
  const bytes = fs.readFileSync(asar);
  const header = createHash('sha256').update(bytes.subarray(16, 16 + bytes.readUInt32LE(12))).digest('hex');
  signedSidecars.set(header, new Map([['signed.exe', createHash('sha256').update(signed).digest('hex')]]));
  try {
    fs.writeFileSync(binary, signed);
    verifyStagedAsar(asar, stage);
    fs.writeFileSync(binary, 'ABD-certificate');
    assert.throws(() => verifyStagedAsar(asar, stage), /fixture\.asar\.unpacked\/signed\.exe.*SHA256 mismatch/);
  } finally {
    signedSidecars.delete(header);
  }
}));
