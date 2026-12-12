// Called only after the archive digest and extracted files have been verified.
// Treat the desktop distribution as data. Do not launch it or import its code.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';

export async function checkDesktopStage(stage) {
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
  assert.equal(hostCleanMarkersPresent(base), false);
  const apply = async () => {
    assert.deepEqual((await backupAll(base)).errors, []);
    const report = await applyPatches(base, ALL_PATCHES, options);
    const summary = summarizeApplyReport(report);
    assert.deepEqual(summary.failed, []);
    return summary;
  };
  // A missing split module must not silently turn #58 into an optional skip.
  const store = path.join(base, 'dsh-session-store', 'lib', 'index.js');
  fs.renameSync(store, store + '.missing');
  try {
    const rewind = ALL_PATCHES.filter(row => row.id === 58);
    const check = await patchStatusDetail(base, rewind, options);
    assert.equal(check.status[58], 'unmatched');
    assert.equal(check.files[58][0].path, store);
    const failure = summarizeApplyReport(await applyPatches(base, rewind, options)).failed;
    assert.equal(failure[0]?.path, store);
  } finally {
    fs.renameSync(store + '.missing', store);
  }
  const first = await apply();
  assert.ok(first.applied > 0);
  const after = snapshot();
  assert.equal(hostCleanMarkersPresent(base), true);
  const details = await patchStatusDetail(base, ALL_PATCHES, options);
  for (const id of [40, 55, 58, 83, 92]) assert.equal(details.status[id], 'applied', String(id));
  for (const id of [72, 87, 88, 91]) {
    assert.equal(details.status[id], 'na', String(id));
    assert.ok(details.files[id][0].reason);
  }
  for (const file of [details.files[91][0].path, config, prompt]) assert.equal(after.get(file), before.get(file), file);
  const drift = await patchDrift(base, ALL_PATCHES, options);
  for (const key of ['drifted', 'optionalDrift', 'missing', 'chained']) assert.deepEqual(drift[key], []);
  assert.equal((await apply()).applied, 0);
  assert.deepEqual(snapshot(), after);
  assert.deepEqual((await revertAll(base)).errors, []);
  assert.deepEqual(snapshot(), before);
  assert.equal(hostCleanMarkersPresent(base), false);
  console.log('0.3.0-rc.1:', first.applied, 'applied, no drift, repeat unchanged, rollback verified for', files.size, 'files');
}
