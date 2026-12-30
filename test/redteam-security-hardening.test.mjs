import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { apply as installRedteam } from '../lib/redteam/ui.js';
import { atomicWriteFileSync } from '../lib/redteam/atomic-write.js';
import {
  assignToolkitFolder,
  configPathOf,
  loadPlatformConfig,
  platformSummary,
  savePlatformConfig,
} from '../lib/redteam/platform-config.js';

const owner = () => ({ peer: { principal: { kind: 'owner' } } });

function makeResponse() {
  return {
    status: undefined,
    body: undefined,
    headers: undefined,
    writeHead(status, headers) {
      this.status = status;
      this.headers = headers;
    },
    end(body) {
      this.body = String(body ?? '');
    },
  };
}

function createRedteamFixture(t, { webServerHost = '127.0.0.1', trustedHosts = [] } = {}) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'purge-rt-sec-'));
  const routes = new Map();
  const stops = [];
  const ctx = {
    webServer: {
      host: webServerHost,
      register(spec) {
        routes.set(spec.path, spec);
        return () => routes.delete(spec.path);
      },
    },
    get(name) {
      if (name === 'connection') return { admit: owner, trustedHosts };
      return undefined;
    },
    inject(_names, callback) {
      return callback(ctx);
    },
    effect(callback) {
      const stop = callback();
      if (typeof stop === 'function') stops.push(stop);
    },
    __dshpEnvAdaptPreStep: true,
    redteam: {
      root: home,
      plugin: {
        name: 'dsh-purge-community',
        version: '1.9.11',
        homepage: 'https://github.com/kingcharleslzy-ai/dsh-purge#readme',
      },
      manageEngagements() {
        return { ok: true, managed: true };
      },
    },
  };
  installRedteam(ctx);
  t.after(() => {
    for (const stop of stops.reverse()) stop();
    fs.rmSync(home, { recursive: true, force: true });
  });

  const post = async (
    body,
    {
      headers = {},
      remoteAddress = '127.0.0.1',
      includeDefaultContentType = true,
    } = {},
  ) => {
    const mergedHeaders = {
      host: '127.0.0.1:43120',
      ...(includeDefaultContentType ? { 'content-type': 'application/json' } : {}),
      ...headers,
    };
    const req = Object.assign(
      Readable.from([Buffer.from(typeof body === 'string' ? body : JSON.stringify(body))]),
      {
        method: 'POST',
        url: '/redteam/api',
        headers: mergedHeaders,
        socket: { remoteAddress },
      },
    );
    const res = makeResponse();
    await routes.get('/redteam/api').handler(req, res);
    return {
      status: res.status,
      json: res.body ? JSON.parse(res.body) : null,
      headers: res.headers,
    };
  };

  return { home, post };
}

test('P0.1: skillRead rejects path traversal, separators, dots, and control chars', async (t) => {
  const f = createRedteamFixture(t);
  const payloads = [
    '../package.json',
    '../../README.md',
    '..\\..\\package.json',
    '/etc/passwd',
    '.',
    '..',
    'a..b',
    'unauth-exploit\x00.md',
    'unauth-exploit\n',
    '   ',
    'sub/dir',
  ];
  for (const name of payloads) {
    const res = await f.post({ op: 'skillRead', name });
    assert.equal(res.status, 200, `status for ${JSON.stringify(name)}`);
    assert.equal(res.json.ok, false, `must reject ${JSON.stringify(name)}`);
    assert.match(res.json.error, /invalid skill name|name required/, `error for ${JSON.stringify(name)}`);
  }

  // Legitimate bundled skill still works.
  const valid = await f.post({ op: 'skillRead', name: 'unauth-exploit' });
  assert.equal(valid.status, 200);
  assert.equal(valid.json.ok, true);
  assert.equal(valid.json.name, 'unauth-exploit');
});

test('P0.2: updateApply refuses bare-package npm/pnpm auto-install and points to verified GitHub Release updater', async (t) => {
  const f = createRedteamFixture(t);
  const res = await f.post({ op: 'updateApply', target: '1.9.12' });
  assert.equal(res.status, 200);
  assert.equal(res.json.ok, false);
  assert.match(res.json.error, /\/dsh-purge\/community/);
  assert.match(res.json.error, /GitHub Release/);

  // Ensure bare-package npm/pnpm view/install/add execution was removed from lib/redteam/ui.js.
  const uiSource = fs.readFileSync(new URL('../lib/redteam/ui.js', import.meta.url), 'utf8');
  assert.doesNotMatch(uiSource, /['"]view['"],\s*name,\s*['"]version['"]/);
  assert.doesNotMatch(uiSource, /['"]install['"],\s*spec/);
  assert.doesNotMatch(uiSource, /['"]add['"],\s*spec/);
});

test('P1.1: /redteam/api enforces Content-Type: application/json (415 otherwise)', async (t) => {
  const f = createRedteamFixture(t);
  for (const contentType of [undefined, '', 'text/plain', 'application/x-www-form-urlencoded']) {
    const headers = contentType === undefined ? {} : { 'content-type': contentType };
    const res = await f.post(
      { op: 'platformEnvAdaptStatus' },
      { headers, includeDefaultContentType: false },
    );
    assert.equal(res.status, 415, `content-type=${String(contentType)}`);
    assert.equal(res.json.ok, false);
  }

  const ok = await f.post(
    { op: 'platformEnvAdaptStatus' },
    { headers: { 'content-type': 'application/json; charset=utf-8' } },
  );
  assert.equal(ok.status, 200);
  assert.equal(ok.json.ok, true);
});

test('P1.1: /redteam/api enforces Host-Fence, Sec-Fetch-Site, and Origin even on loopback', async (t) => {
  const f = createRedteamFixture(t, {
    webServerHost: '192.168.1.50',
    trustedHosts: ['panel.example.com'],
  });

  // DNS rebinding on loopback: Host and Origin both attacker domain -> 403.
  const rebind = await f.post(
    { op: 'platformEnvAdaptStatus' },
    {
      remoteAddress: '127.0.0.1',
      headers: {
        host: 'rebind.attacker.example:43120',
        origin: 'http://rebind.attacker.example:43120',
        'sec-fetch-site': 'same-origin',
      },
    },
  );
  assert.equal(rebind.status, 403);

  // Cross-site on loopback -> 403.
  const crossSite = await f.post(
    { op: 'platformEnvAdaptStatus' },
    {
      remoteAddress: '127.0.0.1',
      headers: {
        host: '127.0.0.1:43120',
        origin: 'http://127.0.0.1:43120',
        'sec-fetch-site': 'cross-site',
      },
    },
  );
  assert.equal(crossSite.status, 403);

  // Origin: null on loopback -> 403.
  const nullOrigin = await f.post(
    { op: 'platformEnvAdaptStatus' },
    {
      remoteAddress: '127.0.0.1',
      headers: { host: '127.0.0.1:43120', origin: 'null' },
    },
  );
  assert.equal(nullOrigin.status, 403);

  // Cross-origin evil site on loopback -> 403.
  const evilOrigin = await f.post(
    { op: 'platformEnvAdaptStatus' },
    {
      remoteAddress: '127.0.0.1',
      headers: { host: '127.0.0.1:43120', origin: 'https://evil.example' },
    },
  );
  assert.equal(evilOrigin.status, 403);

  // Absent Origin on non-loopback -> 403.
  const noOriginRemote = await f.post(
    { op: 'platformEnvAdaptStatus' },
    {
      remoteAddress: '192.168.1.99',
      headers: { host: '192.168.1.50:43120' },
    },
  );
  assert.equal(noOriginRemote.status, 403);

  // Absent Origin on loopback (Desktop forwarded) -> 200.
  const noOriginLoopback = await f.post(
    { op: 'platformEnvAdaptStatus' },
    {
      remoteAddress: '127.0.0.1',
      headers: { host: '127.0.0.1:43120' },
    },
  );
  assert.equal(noOriginLoopback.status, 200);

  // dsh-app://app and app://app allowed ONLY when loopback && hostLocal.
  for (const origin of ['dsh-app://app', 'app://app']) {
    const allowed = await f.post(
      { op: 'platformEnvAdaptStatus' },
      { remoteAddress: '127.0.0.1', headers: { host: '127.0.0.1:43120', origin } },
    );
    assert.equal(allowed.status, 200, `${origin} on loopback + local host`);

    const remoteDenied = await f.post(
      { op: 'platformEnvAdaptStatus' },
      { remoteAddress: '192.168.1.99', headers: { host: '127.0.0.1:43120', origin } },
    );
    assert.equal(remoteDenied.status, 403, `${origin} on non-loopback`);

    const nonLocalHostDenied = await f.post(
      { op: 'platformEnvAdaptStatus' },
      { remoteAddress: '127.0.0.1', headers: { host: '192.168.1.50:43120', origin } },
    );
    assert.equal(nonLocalHostDenied.status, 403, `${origin} on non-local host`);
  }

  // Trusted host with matching Origin on non-loopback -> 200.
  const trustedOk = await f.post(
    { op: 'platformEnvAdaptStatus' },
    {
      remoteAddress: '10.0.0.5',
      headers: {
        host: 'panel.example.com',
        origin: 'https://panel.example.com',
        'sec-fetch-site': 'same-origin',
      },
    },
  );
  assert.equal(trustedOk.status, 200);

  // x-purge-action enforcement preserved for manageEngagements.
  const missingAction = await f.post(
    { op: 'manageEngagements', action: 'list' },
    {
      remoteAddress: '127.0.0.1',
      headers: { host: '127.0.0.1:43120', origin: 'http://127.0.0.1:43120' },
    },
  );
  assert.equal(missingAction.status, 403);

  const withAction = await f.post(
    { op: 'manageEngagements', action: 'list' },
    {
      remoteAddress: '127.0.0.1',
      headers: {
        host: '127.0.0.1:43120',
        origin: 'http://127.0.0.1:43120',
        'x-purge-action': 'manageEngagements',
      },
    },
  );
  assert.equal(withAction.status, 200);
  assert.equal(withAction.json.managed, true);
});

test('P1.2: atomicWriteFileSync mode 0o600, config.json permissions, secret masking and preservation', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'purge-rt-secrets-'));
  const toolkit = path.join(dir, 'toolkit');
  fs.mkdirSync(toolkit, { recursive: true });
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));

  // Direct atomicWriteFileSync with mode.
  const secretFile = path.join(dir, 'secret.json');
  atomicWriteFileSync(secretFile, '{"secret":true}\n', { mode: 0o600 });
  if (process.platform !== 'win32') {
    assert.equal(fs.statSync(secretFile).mode & 0o777, 0o600);
  }

  // Save secrets via savePlatformConfig.
  savePlatformConfig(
    {
      env: {
        FOFA_KEY: 'super-secret-fofa-key',
        REDTEAM_VPS_HOST: 'root@10.0.0.1',
        REDTEAM_VPS_KEY: '/home/user/.ssh/id_ed25519',
      },
    },
    dir,
  );
  if (process.platform !== 'win32') {
    assert.equal(fs.statSync(configPathOf(dir)).mode & 0o777, 0o600);
  }

  // Internal loadPlatformConfig still sees the real values.
  const raw = loadPlatformConfig(dir);
  assert.equal(raw.env.FOFA_KEY, 'super-secret-fofa-key');
  assert.equal(raw.env.REDTEAM_VPS_KEY, '/home/user/.ssh/id_ed25519');
  assert.equal(raw.env.REDTEAM_VPS_HOST, 'root@10.0.0.1');

  // platformSummary masks secrets and reports envConfigured.
  const summary = platformSummary(dir);
  assert.equal(summary.config.env.FOFA_KEY, '');
  assert.equal(summary.config.env.REDTEAM_VPS_KEY, '');
  assert.equal(summary.config.env.REDTEAM_VPS_HOST, 'root@10.0.0.1');
  assert.deepEqual(summary.envConfigured, { FOFA_KEY: true, REDTEAM_VPS_KEY: true });

  // assignToolkitFolder also masks secrets and reports envConfigured.
  const assigned = assignToolkitFolder(toolkit, dir);
  assert.equal(assigned.ok, true);
  assert.equal(assigned.config.env.FOFA_KEY, '');
  assert.equal(assigned.config.env.REDTEAM_VPS_KEY, '');
  assert.deepEqual(assigned.envConfigured, { FOFA_KEY: true, REDTEAM_VPS_KEY: true });

  // Saving an empty string for masked fields preserves existing secrets.
  savePlatformConfig(
    {
      notes: 'updated notes',
      env: { FOFA_KEY: '', REDTEAM_VPS_HOST: 'root@10.0.0.2', REDTEAM_VPS_KEY: '' },
    },
    dir,
  );
  const preserved = loadPlatformConfig(dir);
  assert.equal(preserved.env.FOFA_KEY, 'super-secret-fofa-key');
  assert.equal(preserved.env.REDTEAM_VPS_KEY, '/home/user/.ssh/id_ed25519');
  assert.equal(preserved.env.REDTEAM_VPS_HOST, 'root@10.0.0.2');

  // Explicitly clearing via clearEnv clears only the requested key.
  savePlatformConfig(
    {
      env: { FOFA_KEY: '', REDTEAM_VPS_KEY: '' },
      clearEnv: { FOFA_KEY: true },
    },
    dir,
  );
  const afterClear = loadPlatformConfig(dir);
  assert.equal(afterClear.env.FOFA_KEY, '');
  assert.equal(afterClear.env.REDTEAM_VPS_KEY, '/home/user/.ssh/id_ed25519');
  assert.deepEqual(platformSummary(dir).envConfigured, {
    FOFA_KEY: false,
    REDTEAM_VPS_KEY: true,
  });
});

test('P2.1 & P2.2: bootstrap URLs are pinned to release tag and osascript escapes CFBundleName', () => {
  const installSh = fs.readFileSync(new URL('../scripts/install.sh', import.meta.url), 'utf8');
  const installPs1 = fs.readFileSync(new URL('../scripts/install.ps1', import.meta.url), 'utf8');
  assert.doesNotMatch(installSh, /dsh-purge\/master\/scripts\/bootstrap-install\.mjs/);
  assert.doesNotMatch(installPs1, /dsh-purge\/master\/scripts\/bootstrap-install\.mjs/);
  assert.match(installSh, /BOOTSTRAP_REF="v\d+\.\d+\.\d+"/);
  assert.match(installPs1, /\$bootstrapRef\s*=\s*'v\d+\.\d+\.\d+'/);

  const restartJs = fs.readFileSync(new URL('../lib/restart-desktop.js', import.meta.url), 'utf8');
  assert.match(restartJs, /replace\(\/\\\\\/g,\s*"\\\\\\\\"\)\.replace\(\/"\/g,\s*'\\\\"'\)/);
});
