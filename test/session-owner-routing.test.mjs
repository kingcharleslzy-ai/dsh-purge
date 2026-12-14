import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { targetFiles } from '../lib/core.js';

function fixture(t, version, { owner = true, ownerName } = {}) {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'purge-session-owner-')));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const aiBase = path.join(root, 'dsh', 'node_modules', '@deepseek-ai');
  const dshHome = path.join(root, 'home');
  fs.mkdirSync(dshHome);
  const add = (name, pkgVersion = version, pkgName = '@deepseek-ai/' + name) => {
    const dir = path.join(aiBase, name);
    fs.mkdirSync(path.join(dir, 'lib'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: pkgName, version: pkgVersion }));
    fs.writeFileSync(path.join(dir, 'lib', 'index.js'), '// ' + name + '\n');
    return path.join(dir, 'lib', 'index.js');
  };
  const files = {
    session: add('dsh-session'),
    agentLoop: add('dsh-agent-loop'),
  };
  if (owner) {
    files.sessionOwner = add('dsh-session-store', version, ownerName);
    files.promptOwner = add('dsh-system-prompt', version, ownerName);
  }
  return { root, aiBase, dshHome, files };
}

test('0.3.0-rc.N routes session and prompt targets to their owning packages', t => {
  for (const version of ['0.3.0-rc.1', '0.3.0-rc.2', '0.3.0-rc.10']) {
    const { aiBase, dshHome, files } = fixture(t, version);
    const targets = targetFiles(aiBase, dshHome);
    assert.deepEqual(targets['derived-session'], [files.sessionOwner], version);
    assert.deepEqual(targets['prompt-update'], [files.promptOwner], version);
    assert.deepEqual(targets.session, [files.session], version);
    assert.deepEqual(targets['agent-loop'], [files.agentLoop], version);
  }
});

test('sessionOwner keeps the original targets when the owner package is absent or misnamed', t => {
  const missing = fixture(t, '0.3.0-rc.2', { owner: false });
  let targets = targetFiles(missing.aiBase, missing.dshHome);
  assert.deepEqual(targets['derived-session'], [missing.files.session]);
  assert.deepEqual(targets['prompt-update'], [missing.files.agentLoop]);

  const wrong = fixture(t, '0.3.0-rc.2', { ownerName: '@deepseek-ai/not-the-owner' });
  targets = targetFiles(wrong.aiBase, wrong.dshHome);
  assert.deepEqual(targets['derived-session'], [wrong.files.session]);
  assert.deepEqual(targets['prompt-update'], [wrong.files.agentLoop]);
});

test('sessionOwner leaves other host versions on the original package layout', t => {
  const { aiBase, dshHome, files } = fixture(t, '0.2.2-rc.3');
  const targets = targetFiles(aiBase, dshHome);
  assert.deepEqual(targets['derived-session'], [files.session]);
  assert.deepEqual(targets['prompt-update'], [files.agentLoop]);
});
