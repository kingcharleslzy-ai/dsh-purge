// Called only after the archive digest and extracted files have been verified.
// Treat the desktop distribution as data. Do not launch it or import its code.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';

// Reuse the real npm host, but never edit the tree the package manager uses.
// The released files are extracted from digest-verified archives by CI.
export async function checkPatchUpgrade(source, releases) {
  const root = fs.mkdtempSync(path.join(fs.realpathSync(tmpdir()), 'purge-replay-'));
  const base = path.join(root, 'node_modules/@deepseek-ai');
  const home = path.join(root, 'home');
  const profile = path.join(home, 'profiles/web');
  const env = {HOME:home, USERPROFILE:home, DSH_HOME:home, DSH_PROFILE:'web',
    PURGE_PROFILE_DIR:profile, DSH_SURFACE:'web', DSH_BASE:base, XDG_CONFIG_HOME:home};
  const saved = {...process.env};
  try {
    Object.assign(process.env, env);
    fs.mkdirSync(profile, {recursive:true});
    fs.writeFileSync(path.join(profile, 'package.json'), '{"name":"dsh-profile-web","private":true}');
    fs.writeFileSync(path.join(home, 'prompt-inject.md'), 'Personal text');
    fs.cpSync(source, base, {recursive:true, mode:fs.constants.COPYFILE_FICLONE, filter:file => {
      assert.ok(!fs.lstatSync(file).isSymbolicLink(), file);
      return true;
    }});
    const current = await import('../lib/core.js');
    const {commitPresetRestore} = await import('../lib/preset-transition.mjs');
    const options = {dshHome:home, surface:'web'};
    const apply = async core => {
      assert.deepEqual((await core.backupAll(base)).errors, []);
      const report = core.summarizeApplyReport(await core.applyPatches(base, core.ALL_PATCHES, options));
      assert.deepEqual(report.failed, []);
      return report.applied;
    };
    for (const release of releases) {
      const pkg = JSON.parse(fs.readFileSync(path.join(release,'package.json')));
      assert.equal(pkg.name,'dsh-purge-community');
      assert.equal(pkg.version, path.basename(path.dirname(release)).replace(/^v/, ''), 'release tag mismatch');
      const old = await import(pathToFileURL(path.join(release,'lib/core.js')));
      const files = new Set([path.join(profile,'package.json'), path.join(home,'prompt-inject.md')]);
      for (const core of [old,current]) {
        for (const file of Object.values(core.targetFiles(base,home)).flat().filter(Boolean)) {
          assert.ok(path.resolve(file).startsWith(root+path.sep), file);
          files.add(file);
        }
      }
      const snapshot = () => new Map([...files].map(file => [file, fs.existsSync(file)
        ? createHash('sha256').update(fs.readFileSync(file)).digest('hex') : null]));
      const before = snapshot();
      assert.ok(await apply(old) > 0);
      const installed = snapshot();
      const status = await current.patchStatusDetail(base, current.ALL_PATCHES, options);
      const invalid = new Set(['unmatched','drifted','unreadable','partial','unknown']);
      assert.deepEqual(Object.entries(status.status).filter(([,s])=>invalid.has(s)), []);
      assert.deepEqual(Object.values(status.files).flat().filter(r=>invalid.has(r.status)), []);
      const plan = await current.planPresetRestore({ai_base:base, dsh_home:home, files:status.targets});
      assert.deepEqual(plan.errors, []);
      assert.ok(plan.writes.length > 0);
      await commitPresetRestore(plan, () => ({ok:true}));
      assert.deepEqual(snapshot(), before);
      assert.ok(await apply(old) > 0);
      assert.deepEqual(snapshot(), installed);
      const written = await apply(current);
      const after = snapshot();
      const drift = await current.patchDrift(base, current.ALL_PATCHES, options);
      for (const key of ['drifted','optionalDrift','missing','chained']) assert.deepEqual(drift[key], []);
      assert.equal(await apply(current), 0);
      assert.deepEqual(snapshot(), after);
      assert.deepEqual((await current.revertAll(base, {verifyRestore:true})).errors, []);
      assert.deepEqual(snapshot(), before);
      console.log('Release', pkg.version, 'upgraded:', written, 'writes, repeat zero, restored', files.size, 'targets');
    }
  } finally {
    for (const key of Object.keys(env)) if (saved[key] === undefined) delete process.env[key]; else process.env[key] = saved[key];
    fs.rmSync(root,{recursive:true,force:true,maxRetries:3});
  }
}

export async function checkDesktopStage(stage, expectedVersion) {
  const root = fs.realpathSync(path.dirname(path.dirname(stage)));
  assert.equal(path.basename(root), 'isolated-030');
  const home = path.join(root, 'test-home');
  fs.mkdirSync(home);
  const profile = path.join(home, 'profiles', 'desktop');
  fs.mkdirSync(profile, {recursive: true});
  Object.assign(process.env, {
    HOME: home, USERPROFILE: home, DSH_HOME: home, DSH_PROFILE: 'desktop',
    PURGE_PROFILE_DIR: profile, DSH_SURFACE: 'desktop', XDG_CONFIG_HOME: home,
  });
  const config = path.join(profile, 'package.json');
  const prompt = path.join(home, 'prompt-inject.md');
  fs.writeFileSync(config, '{"name":"dsh-profile-desktop","private":true}');
  fs.writeFileSync(prompt, 'Summarize a book.');
  const base = path.join(stage, 'dsh', 'node_modules', '@deepseek-ai');
  const {compatibility} = await import('../lib/community.js');
  const host = compatibility(base);
  assert.equal(host.qualified, true, host.host_version);
  const version = JSON.parse(fs.readFileSync(path.join(base, 'dsh-agent-loop', 'package.json'), 'utf8')).version;
  assert.equal(version, expectedVersion);
  assert.equal(host.host_version, version);
  const {
    ALL_PATCHES, applyPatches, backupAll, hostCleanMarkersPresent, patchDrift,
    patchStatusDetail, revertAll, summarizeApplyReport, targetFiles,
  } = await import('../lib/core.js');
  const options = {surface: 'desktop', dshHome: home};
  const files = new Set([
    ...Object.values(targetFiles(base, home)).flat().filter(Boolean),
    path.join(base, 'dsh-host-authentication-token', 'lib', 'index.js'), config, prompt,
  ]);
  const digest = file => createHash('sha256').update(fs.readFileSync(file)).digest('hex');
  const snapshot = () => new Map([...files].map(file => [file, digest(file)]));
  for (const file of files) assert.ok(fs.realpathSync(file).startsWith(root + path.sep), file);
  const before = snapshot();
  // Patch 37 applies on both signed release candidates. Preserve the entire following delegation suffix.
  const delegation = file => fs.readFileSync(file, 'utf8')
    .match(/Messages from other agents begin with [\s\S]*?answer the human user in your reply\./)?.[0];
  const originalDelegation = new Map([...files]
    .filter(file => file.includes(path.sep + 'dsh-subagent' + path.sep))
    .map(file => [file, delegation(file)]));
  const originals = new Map([...originalDelegation.keys()].map(file => [file, fs.readFileSync(file)]));
  assert.equal(hostCleanMarkersPresent(base), false);
  const apply = async () => {
    assert.deepEqual((await backupAll(base)).errors, []);
    const report = await applyPatches(base, ALL_PATCHES, options);
    const summary = summarizeApplyReport(report);
    assert.deepEqual(summary.failed, []);
    return summary;
  };
  // A missing split module must not be reported as an optional skip.
  for (const [name, ids] of [['dsh-session-store', [58]], ['dsh-system-prompt', [55, 87, 88]]]) {
    const file = path.join(base, name, 'lib', 'index.js');
    fs.renameSync(file, file + '.missing');
    try {
      const selected = ALL_PATCHES.filter(row => ids.includes(row.id));
      const check = await patchStatusDetail(base, selected, options);
      const report = await applyPatches(base, selected, options);
      for (const id of ids) {
        assert.equal(check.status[id], 'unmatched');
        assert.equal(check.files[id][0].path, file);
        assert.equal(report.find(row => row.patch_id === id)?.status, 'failed');
      }
      assert.equal(summarizeApplyReport(report).failed[0]?.path, file);
    } finally {
      fs.renameSync(file + '.missing', file);
    }
  }
  const first = await apply();
  assert.ok(first.applied > 0);
  const after = snapshot();
  assert.equal(hostCleanMarkersPresent(base), true);
  const details = await patchStatusDetail(base, ALL_PATCHES, options);
  for (const id of [40, 55, 58, 83, 87, 88, 92]) assert.equal(details.status[id], 'applied', String(id));
  // A 1.9.7 installation still has the previous #55 body alongside #87 and #88.
  // Re-enter through the real layout check and require the same result as a clean install.
  const projection = path.join(base, 'dsh-system-prompt', 'lib', 'index.js');
  const current = fs.readFileSync(projection, 'utf8');
  const old = ALL_PATCHES.find(p => p.id === 55).replacements.find(r => r.previousOutput);
  assert.ok(current.includes(old.replace));
  fs.writeFileSync(projection, current.replace(old.replace, () => old.pattern));
  const upgrade = await patchStatusDetail(base, ALL_PATCHES, options);
  assert.deepEqual([55, 87, 88].map(id => upgrade.status[id]), ['pending', 'applied', 'applied']);
  assert.equal((await apply()).applied, 1);
  assert.deepEqual(snapshot(), after);
  if (version !== '0.3.0-rc.1') {
    for (const id of [53, 68, 74]) {
      assert.equal(details.status[id], 'applied', String(id));
      for (const row of details.files[id]) {
        assert.equal(row.status, row.key === 'web-app-lib' ? 'skipped' : 'applied', row.path);
      }
    }
  }
  assert.equal(details.status[37], 'applied');
  for (const key of ['subagent', 'subagent-types']) {
    assert.ok(details.targets[key].length, key);
    for (const file of details.targets[key]) {
      assert.ok(originalDelegation.get(file), file);
      assert.equal(delegation(file), originalDelegation.get(file), file);
      // #452: simulate either component reverting during a package update.
      fs.writeFileSync(file, originals.get(file));
      const mixed = await patchStatusDetail(base, ALL_PATCHES, options);
      assert.equal(mixed.status[37], 'partial');
      assert.equal(mixed.files[37].find(row => row.path === file)?.status, 'pending');
      assert.ok(mixed.files[37].some(row => row.status === 'applied'));
      await apply();
      assert.deepEqual(snapshot(), after);
    }
  }
  for (const id of [72, 91]) {
    assert.equal(details.status[id], 'na', String(id));
    assert.ok(details.files[id][0].reason);
  }
  for (const file of [details.files[91][0].path, config, prompt]) assert.equal(after.get(file), before.get(file), file);
  const drift = await patchDrift(base, ALL_PATCHES, options);
  for (const key of ['drifted', 'optionalDrift', 'missing', 'chained']) assert.deepEqual(drift[key], []);
  assert.equal((await apply()).applied, 0);
  assert.deepEqual(snapshot(), after);
  assert.deepEqual((await revertAll(base, {verifyRestore:true})).errors, []);
  assert.deepEqual(snapshot(), before);
  assert.equal(hostCleanMarkersPresent(base), false);
  console.log(host.host_version, first.applied, 'applied, no drift, repeat unchanged, rollback verified for', files.size, 'files');
}
