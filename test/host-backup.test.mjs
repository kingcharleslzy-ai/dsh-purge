import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {hostFs} from '../lib/extract-asar.js';
import {backupAll,revertAll,applyPatchesAllHosts} from '../lib/core.js';

test('backupAll validates launcher hoisted pnpm aliases before backing up retired permission targets', async t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'purge-launcher-'));
  const oldHome = process.env.DSH_HOME;
  process.env.DSH_HOME = path.join(root, 'home');
  t.after(() => {
    if (oldHome === undefined) delete process.env.DSH_HOME;
    else process.env.DSH_HOME = oldHome;
    fs.rmSync(root, {recursive: true, force: true});
  });

  const modules = path.join(root, 'versions', '0.2.2-rc.5', 'node_modules');
  const store = path.join(modules, '.pnpm');
  const scope = path.join(store, 'node_modules', '@deepseek-ai');
  fs.mkdirSync(scope, {recursive: true});
  function linkPackage(name, version = '0.2.2-rc.5') {
    const slot = path.join(store, `@deepseek-ai+${name}@${version}_peer`);
    const target = path.join(slot, 'node_modules', '@deepseek-ai', name);
    fs.mkdirSync(target, {recursive: true});
    fs.writeFileSync(path.join(target, 'package.json'), JSON.stringify({name: '@deepseek-ai/' + name, version}));
    fs.symlinkSync(target, path.join(scope, name), 'junction');
    return target;
  }
  await t.test('keeps in-scope aliases usable without a CLI entry', async () => {
    const local = path.join(scope, 'local-sandbox');
    fs.mkdirSync(path.join(local, 'lib'), {recursive: true});
    const file = path.join(local, 'lib', 'index.js');
    fs.writeFileSync(file, 'local vendor code');
    const alias = path.join(scope, 'dsh-sandbox-local');
    fs.symlinkSync(local, alias, 'junction');
    try {
      assert.deepEqual((await backupAll(scope)).errors, []);
      assert.equal(fs.readFileSync(file + '.dshpurge.bak', 'utf8'), 'local vendor code');
    } finally {
      fs.unlinkSync(alias);
    }
  });
  const cli = linkPackage('dsh');
  await t.test('backs up both dsh-base files in the inspected version after its alias switches', async () => {
    const alias = path.join(scope, 'dsh-base');
    const original = linkPackage('dsh-base');
    fs.writeFileSync(path.join(original, 'cordis.patch.yml'), '# original config');
    const files = ['cordis.patch.yml', 'package.json'];
    const backup = backupAll(scope);
    fs.unlinkSync(alias);
    const updated = linkPackage('dsh-base', '0.2.2-rc.6');
    try {
      fs.writeFileSync(path.join(updated, 'cordis.patch.yml'), '# updated config');
      const result = await backup;
      assert.deepEqual(result.errors, []);
      for (const name of files) {
        const source = path.join(original, name);
        const bak = source + '.dshpurge.bak';
        assert.deepEqual(fs.readFileSync(bak), fs.readFileSync(source));
        assert.ok(result.made.includes(fs.realpathSync(bak)));
        assert.equal(fs.existsSync(path.join(updated, name) + '.dshpurge.bak'), false);
      }
    } finally {
      fs.unlinkSync(alias);
    }
  });
  const sandbox = linkPackage('dsh-sandbox-local');
  const file = path.join(sandbox, 'lib', 'index.js');
  fs.mkdirSync(path.dirname(file));
  fs.writeFileSync(file, 'original vendor code');
  const bak = file + '.dshpurge.bak';

  await t.test('backs up the real package through the hoisted aliases', async () => {
    const result = await backupAll(scope);
    assert.deepEqual(result.errors, []);
    assert.equal(fs.readFileSync(bak, 'utf8'), 'original vendor code');
    fs.unlinkSync(bak);
  });
  await t.test('backs up the inspected version after the hoisted alias moves to a new version', async () => {
    const alias = path.join(scope, 'dsh-sandbox-local');
    const renamed = alias + '.previous';
    // Inspection completes synchronously before backupAll awaits it and begins copying.
    const backup = backupAll(scope);
    fs.renameSync(alias, renamed);
    try {
      const updated = linkPackage('dsh-sandbox-local', '0.2.2-rc.6');
      const updatedFile = path.join(updated, 'lib', 'index.js');
      fs.mkdirSync(path.dirname(updatedFile));
      fs.writeFileSync(updatedFile, 'updated vendor code');
      const result = await backup;
      assert.deepEqual(result.errors, []);
      assert.equal(fs.readFileSync(bak, 'utf8'), 'original vendor code');
      assert.ok(result.made.includes(fs.realpathSync(bak)));
      assert.equal(fs.existsSync(updatedFile + '.dshpurge.bak'), false);
      fs.unlinkSync(bak);
    } finally {
      fs.unlinkSync(alias);
      fs.renameSync(renamed, alias);
    }
  });
  await t.test('recognizes a direct CLI dependency linked at the runtime root', async () => {
    const directScope = path.join(modules, '@deepseek-ai');
    fs.mkdirSync(directScope);
    fs.renameSync(path.join(scope, 'dsh'), path.join(directScope, 'dsh'));
    const result = await backupAll(scope);
    assert.deepEqual(result.errors, []);
    assert.equal(fs.readFileSync(bak, 'utf8'), 'original vendor code');
    fs.unlinkSync(bak);
  });
  await t.test('still accepts dependency aliases in the selected CLI slot', async () => {
    const cliScope = path.dirname(cli);
    fs.symlinkSync(sandbox, path.join(cliScope, 'dsh-sandbox-local'), 'junction');
    const result = await backupAll(cliScope);
    assert.deepEqual(result.errors, []);
    assert.equal(fs.readFileSync(bak, 'utf8'), 'original vendor code');
    fs.unlinkSync(bak);
  });
  await t.test('rejects a CLI with the wrong manifest before backup', async () => {
    fs.writeFileSync(path.join(cli, 'package.json'), JSON.stringify({name: '@deepseek-ai/other'}));
    await assert.rejects(backupAll(scope), /path outside allowed roots/);
    assert.equal(fs.existsSync(bak), false);
    fs.writeFileSync(path.join(cli, 'package.json'), JSON.stringify({name: '@deepseek-ai/dsh'}));
  });
  await t.test('rejects an alias into another virtual store before backup', async () => {
    const other = path.join(root, 'other', '.pnpm', path.relative(store, sandbox));
    fs.mkdirSync(path.dirname(other), {recursive: true});
    fs.renameSync(sandbox, other);
    const alias = path.join(scope, 'dsh-sandbox-local');
    fs.unlinkSync(alias);
    fs.symlinkSync(other, alias, 'junction');
    await assert.rejects(backupAll(scope), /path outside allowed roots/);
    assert.equal(fs.existsSync(path.join(other, 'lib', 'index.js.dshpurge.bak')), false);
  });
});

test('real backup descriptors close before atomic rename, rollback restores original bytes',async()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'purge backup 中文 '));
 const oldHome=process.env.DSH_HOME;process.env.DSH_HOME=path.join(root,'home');
 try {
  const file=path.join(root,'dsh-settings/lib/index.js');fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,'original vendor code');
  const fd=hostFs.openSync(path.join(root,'descriptor'),'wx');hostFs.closeSync(fd);assert.throws(()=>fs.fstatSync(fd),/EBADF/);
  const backup=await backupAll(root);assert.deepEqual(backup.errors,[]);assert.equal(fs.readFileSync(file+'.dshpurge.bak','utf8'),'original vendor code');
  fs.writeFileSync(file,'patched vendor code');const revert=await revertAll(root);assert.deepEqual(revert.errors,[]);assert.equal(fs.readFileSync(file,'utf8'),'original vendor code');
 }finally{if(oldHome===undefined)delete process.env.DSH_HOME;else process.env.DSH_HOME=oldHome;fs.rmSync(root,{recursive:true,force:true});}
});

test('read-only Linux host backup fails before patch writes and points to user installation', {skip:process.platform!=='linux'||process.getuid?.()===0}, async()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'purge readonly '));
 const keys=['DSH_HOME','DSH_BASE','DSH_SURFACE','DSH_PROFILE'];
 const previous=Object.fromEntries(keys.map(key=>[key,process.env[key]]));
 const base=path.join(root,'host'),dir=path.join(base,'dsh-agent-instructions/lib'),file=path.join(dir,'index.js');
 fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(file,'vendor source');fs.chmodSync(dir,0o555);
 Object.assign(process.env,{DSH_HOME:path.join(root,'home'),DSH_BASE:base,DSH_SURFACE:'web',DSH_PROFILE:'web'});
 try{
  await assert.rejects(applyPatchesAllHosts(),error=>/Host backup failed/.test(error.message)&&/patch writes cancelled/.test(error.message)&&/~\/.local\/bin\/dsh web/.test(error.message));
  assert.equal(fs.readFileSync(file,'utf8'),'vendor source');
  assert(!fs.existsSync(file+'.dshpurge.bak'));
 }finally{
  for(const key of keys){if(previous[key]===undefined)delete process.env[key];else process.env[key]=previous[key];}
  fs.chmodSync(dir,0o755);fs.rmSync(root,{recursive:true,force:true});
 }
});
