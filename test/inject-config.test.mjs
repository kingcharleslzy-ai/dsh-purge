// 注入层配置的读写逻辑：只动白名单字段，非法输入不破坏现有配置。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Context, Service } from '@deepseek-ai/cordis';
import { mergeInjectConfig, describeInjectConfig, findPluginEntry, writeInjectConfig } from '../lib/inject-config.js';
import { apply, registerPromptSections, rewriteLiveAssembly } from '../lib/index.js';
import { CAPABILITY_SECTION } from '../lib/capability-protocol.js';
import { createProbe } from '../lib/probe.js';

test('mergeInjectConfig：只写白名单字段，其它配置原样保留', () => {
  const current = {
    enabled: true,
    postPrompt: 'custom',
    autoRetry: false,
    excludePresets: ['a'],
  };
  const next = mergeInjectConfig(current, { excludeSessions: ['s1'], layers: { boost: false } });
  assert.equal(next.enabled, true, '未提交的字段不变');
  assert.equal(next.postPrompt, 'custom');
  assert.equal(next.autoRetry, false);
  assert.deepEqual(next.excludePresets, ['a'], '未提交则保留原值');
  assert.deepEqual(next.excludeSessions, ['s1']);
  assert.deepEqual(next.layers, { boost: false });
});

test('mergeInjectConfig：忽略白名单外的恶意字段', () => {
  const current = { enabled: true };
  const next = mergeInjectConfig(current, { enabled: false, postPrompt: 'hacked', evil: 1 });
  assert.equal(next.enabled, false, 'enabled 在布尔白名单内，允许更新');
  assert.equal(next.postPrompt, undefined, 'postPrompt 不在白名单内');
  assert.equal(next.evil, undefined);
});

test('mergeInjectConfig：支持 enabled 布尔 true/false 更新，忽略非布尔值', () => {
  assert.equal(mergeInjectConfig({ enabled: true }, { enabled: false }).enabled, false);
  assert.equal(mergeInjectConfig({ enabled: false }, { enabled: true }).enabled, true);
  assert.equal(mergeInjectConfig({}, { enabled: false }).enabled, false);
  assert.equal(mergeInjectConfig({}, { enabled: true }).enabled, true);

  for (const invalid of ['false', 'true', 0, 1, null, undefined, {}, []]) {
    assert.equal(mergeInjectConfig({ enabled: true }, { enabled: invalid }).enabled, true);
    assert.equal(mergeInjectConfig({ enabled: false }, { enabled: invalid }).enabled, false);
    assert.equal(Object.prototype.hasOwnProperty.call(mergeInjectConfig({}, { enabled: invalid }), 'enabled'), false);
  }
});

test('mergeInjectConfig：列表去空白、去重、预设转小写', () => {
  const next = mergeInjectConfig({}, {
    excludePresets: [' Minimal ', 'minimal', '', 'PT C', 123],
    excludeSessions: [' s1 ', 's1', ''],
  });
  assert.deepEqual(next.excludePresets, ['minimal', 'pt c']);
  assert.deepEqual(next.excludeSessions, ['s1']);
});

test('mergeInjectConfig：非法类型不覆盖已有值', () => {
  const current = { excludePresets: ['keep'], excludeSessions: ['keep-s'] };
  const next = mergeInjectConfig(current, {
    excludePresets: 'not-array',
    excludeSessions: { oops: true },
    layers: 'not-object',
  });
  assert.deepEqual(next.excludePresets, ['keep']);
  assert.deepEqual(next.excludeSessions, ['keep-s']);
  assert.equal(next.layers, undefined);
});

test('mergeInjectConfig：layers 合并而非整体替换，未写字段保持原值', () => {
  const current = { layers: { main: false, boost: true } };
  const next = mergeInjectConfig(current, { layers: { boost: false } });
  assert.deepEqual(next.layers, { main: false, boost: false }, 'main 未被提交，保持 false');
});

test('mergeInjectConfig：layers 的非法键被丢弃', () => {
  const next = mergeInjectConfig({}, { layers: { main: false, bogus: false, __proto__: false } });
  assert.deepEqual(next.layers, { main: false });
});

test('mergeInjectConfig：cur 为空或非法时返回干净对象', () => {
  assert.deepEqual(mergeInjectConfig(null, { excludeSessions: ['a'] }), { excludeSessions: ['a'] });
  assert.deepEqual(mergeInjectConfig('bad', {}), {});
  assert.deepEqual(mergeInjectConfig({}, null), {});
});

test('describeInjectConfig：未分层时 layers 为 null，三层都跟随 enabled', () => {
  const d = describeInjectConfig({ enabled: true, excludePresets: ['X'] });
  assert.equal(d.enabled, true);
  assert.equal(d.layers, null);
  assert.deepEqual(d.excludePresets, ['x']);
  assert.deepEqual(d.layersActive, { main: true, boost: true, protocol: true });
});

test('describeInjectConfig：分层后的逐层状态', () => {
  const d = describeInjectConfig({ enabled: true, layers: { boost: false } });
  assert.deepEqual(d.layers, { main: true, boost: false, protocol: true });
  assert.deepEqual(d.layersActive, { main: true, boost: false, protocol: true });
});

test('describeInjectConfig：空配置的默认呈现', () => {
  const d = describeInjectConfig(undefined);
  assert.equal(d.enabled, true, 'enabled 默认 true，与旧行为一致');
  assert.deepEqual(d.excludePresets, []);
  assert.deepEqual(d.excludeSessions, []);
  assert.equal(d.layers, null);
  assert.equal(d.preset, '');
});

test('findPluginEntry：没有 loader 时安全返回 undefined', () => {
  assert.equal(findPluginEntry(undefined), undefined);
  assert.equal(findPluginEntry({}), undefined);
  assert.equal(findPluginEntry({ get: () => undefined }), undefined);
  assert.equal(findPluginEntry({ get: () => ({ entries: () => [] }) }), undefined);
});

test('findPluginEntry：按包名命中，跳过 disabled', () => {
  const live = { options: { name: 'dsh-purge-community' }, disabled: false };
  const dead = { options: { name: 'dsh-purge-community' }, disabled: true };
  const other = { options: { name: 'some-other-plugin' }, disabled: false };

  const ctxDeadFirst = { get: () => ({ entries: () => [dead, other, live] }) };
  assert.equal(findPluginEntry(ctxDeadFirst), live, '跳过 disabled 的那条');

  const ctxNone = { get: () => ({ entries: () => [dead, other] }) };
  assert.equal(findPluginEntry(ctxNone), undefined);
});

test('writes only the owner entry; ambiguous, stale and unaddressable entries never write', async () => {
  const old = { options: { name: 'dsh-purge' } };
  const own = { options: { name: 'dsh-purge-community' } };
  for (const entries of [[old, own], [own, old]]) {
    const edits = [];
    const editor = {
      entries: () => entries,
      async edit(entry, change) {
        edits.push([entry, change({}, { unrelated: 'inherited-only' })]);
      },
    };
    const ctx = { fiber: { entry: own }, get: k => k === 'loader' ? { entries: () => entries } : editor };
    const patch = { excludeSessions: ['example'] };
    assert.equal((await writeInjectConfig(ctx, patch)).ok, true);
    assert.deepEqual(edits, [[own, patch]]);
    ctx.fiber.entry = old;
    assert.equal((await writeInjectConfig(ctx, patch)).ok, true);
    assert.equal(edits[1][0], old);
    for (const owner of [null, { options: own.options }]) {
      ctx.fiber.entry = owner;
      assert.equal((await writeInjectConfig(ctx, patch)).ok, false);
    }
    ctx.fiber.entry = own;
    editor.entries = () => [];
    assert.equal((await writeInjectConfig(ctx, patch)).ok, false);
    assert.equal(edits.length, 2);
  }
});

test('apply(enabled: false) 仍挂载管理路由与命令，面板可再将 enabled 切回 true', async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'purge-inject-route-'));
  const prevHome = process.env.DSH_HOME;
  process.env.DSH_HOME = home;

  const tick = () => new Promise((r) => setImmediate(r));
  class Web extends Service {
    constructor(ctx) {
      super(ctx, 'webServer');
      this.routes = new Map();
      this.host = '127.0.0.1';
    }
    register(spec) {
      assert(!this.routes.has(spec.path), `duplicate route: ${spec.path}`);
      this.routes.set(spec.path, spec);
      return () => this.routes.delete(spec.path);
    }
  }
  class Commands extends Service {
    constructor(ctx) {
      super(ctx, 'commands');
      this.entries = new Map();
    }
    register(def) {
      this.entries.set(def.name, def);
      return this.ctx.effect(() => () => this.entries.delete(def.name));
    }
  }
  class Connection extends Service {
    constructor(ctx) {
      super(ctx, 'connection');
    }
    admit() {
      return { peer: { principal: { kind: 'owner' } } };
    }
  }

  let currentConfig = { enabled: true };
  const entry = { options: { name: 'dsh-purge-community', config: currentConfig }, disabled: false };
  class LoaderSvc extends Service {
    constructor(ctx) {
      super(ctx, 'loader');
    }
    entries() {
      return [entry];
    }
  }
  class ConfigEditorSvc extends Service {
    constructor(ctx) {
      super(ctx, 'configEditor');
    }
    entries() {
      return [entry];
    }
    async edit(target, change) {
      assert.equal(target, entry);
      currentConfig = change(currentConfig);
      entry.options.config = currentConfig;
    }
  }

  const root = new Context();
  try {
    await root.plugin(Connection);
    await root.plugin(Web);
    await root.plugin(Commands);
    await root.plugin(LoaderSvc);
    await root.plugin(ConfigEditorSvc);

    const mountPlugin = async (cfg) => {
      const fork = root.plugin({
        name: 'purge-reload-fixture',
        apply(childCtx) {
          childCtx.fiber.entry = entry;
          apply(childCtx, cfg);
        },
      });
      await fork;
      await tick();
      return fork;
    };

    const callJson = async (routePath, method = 'GET', payload = null) => {
      const spec = root.webServer.routes.get(routePath);
      assert.ok(spec, `route ${routePath} should be mounted`);
      const req = Object.assign(
        Readable.from(payload === null ? [] : [JSON.stringify(payload)]),
        { method, url: routePath, headers: { host: '127.0.0.1:43120' } },
      );
      const res = {
        headers: {},
        setHeader(k, v) { this.headers[k] = v; },
        writeHead(code) { this.code = code; },
        end(body) { this.body = body; },
      };
      await spec.handler(req, res);
      return { code: res.code, json: JSON.parse(res.body) };
    };

    // 1. 初始 enabled: false 重载后管理路由与命令仍在
    let activeFork = await mountPlugin({ enabled: false });
    assert.ok(root.webServer.routes.has('/dsh-purge/inject-config'));
    assert.ok(root.webServer.routes.has('/dsh-purge/status'));
    assert.ok(root.commands.entries.has('purge'));

    const getDisabled = await callJson('/dsh-purge/inject-config', 'GET');
    assert.equal(getDisabled.code, 200);
    assert.equal(getDisabled.json.config.enabled, false);

    // 2. 从面板再发 POST { enabled: true } 能成功写回
    const reEnable = await callJson('/dsh-purge/inject-config', 'POST', { enabled: true });
    assert.equal(reEnable.code, 200);
    assert.equal(reEnable.json.ok, true);
    assert.equal(reEnable.json.config.enabled, true);
    assert.equal(currentConfig.enabled, true);

    await activeFork.dispose();
    await tick();
  } finally {
    await root.fiber.dispose();
    if (prevHome === undefined) delete process.env.DSH_HOME;
    else process.env.DSH_HOME = prevHome;
    fs.rmSync(home, { recursive: true, force: true });
  }
});

test('rewriteLiveAssembly：layers.main 为 false 时保留开启的 boost/protocol/probe/post，layers.protocol 为 false 时不注入能力协议', () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'purge-layer-assembly-'));
  const prevHome = process.env.DSH_HOME;
  const prevHung = globalThis.__dshPurgeHungPrompt;
  process.env.DSH_HOME = home;
  fs.writeFileSync(path.join(home, 'prompt-inject.md'), 'MAIN PROMPT SENTINEL');
  createProbe(home);

  const ctxFor = (id, preset = 'standard') => ({
    agent: { session: { id, header: { agentPreset: preset } } },
  });
  const baseAssembly = () => ({
    sections: [
      { name: 'harness:identity', text: 'NATIVE IDENTITY' },
      { name: 'deployment:persona-prefix', text: 'NATIVE PERSONA' },
      { name: 'workspace:agents-md', text: 'USER WORKSPACE RULES' },
    ],
    tools: [{ name: 'read' }],
    contexts: [],
  });

  try {
    // 1) layers: { main: false, boost: true, protocol: true } 且 excludePresets: []
    const cfgNoMain = {
      enabled: true,
      excludePresets: [],
      layers: { main: false, boost: true, protocol: true },
      postPrompt: 'POST LAYER SENTINEL',
      postPromptOrder: 5100,
    };
    const specs = [];
    registerPromptSections({ systemPrompt: { section: (s) => specs.push(s) } }, cfgNoMain);
    const sessionCtx = ctxFor('s-main-off');
    const assembledNoMain = {
      ...baseAssembly(),
      sections: [
        ...baseAssembly().sections,
        ...specs.map((s) => ({ name: s.name, text: s.text(sessionCtx) })),
      ],
    };
    const outNoMain = rewriteLiveAssembly(cfgNoMain, assembledNoMain, sessionCtx);
    assert.equal(outNoMain.sections.some((s) => s.name === 'dsh-purge'), false, 'main 关闭时不得注入 dsh-purge');
    assert.equal(outNoMain.sections.some((s) => String(s.text || '').includes('MAIN PROMPT SENTINEL')), false);
    assert.equal(outNoMain.sections.some((s) => s.name === 'dsh-purge-boost' && Boolean(s.text)), true, 'boost 仍应保留');
    assert.equal(outNoMain.sections.some((s) => s.name === CAPABILITY_SECTION && Boolean(s.text)), true, 'protocol 仍应保留');
    assert.equal(outNoMain.sections.some((s) => s.name === 'dsh-purge:probe' && Boolean(s.text)), true, 'probe 仍应保留');
    assert.equal(outNoMain.sections.some((s) => s.name === 'dsh-purge:post' && s.text === 'POST LAYER SENTINEL'), true, 'post 仍应保留');

    // 2) layers: { main: true, boost: true, protocol: false }
    const cfgNoProto = {
      enabled: true,
      excludePresets: [],
      layers: { main: true, boost: true, protocol: false },
    };
    const dirtyWithProto = {
      ...baseAssembly(),
      sections: [
        ...baseAssembly().sections,
        { name: CAPABILITY_SECTION, text: 'STALE CAPABILITY PROTOCOL' },
        { name: 'dsh-purge-boost', text: 'BOOST BODY' },
      ],
    };
    const outNoProto = rewriteLiveAssembly(cfgNoProto, dirtyWithProto, ctxFor('s-proto-off'));
    assert.equal(outNoProto.sections.some((s) => s.name === 'dsh-purge' && s.text.includes('MAIN PROMPT SENTINEL')), true);
    assert.equal(outNoProto.sections.some((s) => s.name === 'dsh-purge-boost' && Boolean(s.text)), true);
    assert.equal(outNoProto.sections.some((s) => s.name === CAPABILITY_SECTION), false, 'layers.protocol 为 false 时不得注入能力协议段');

    // 3) 仅配置 excludeSessions（excludePresets 为空）时 rememberPromptRewrite 生效，切到排除会话可完整还原原生段落
    const cfgSessionOnly = {
      enabled: true,
      excludePresets: [],
      excludeSessions: ['s-blocked'],
    };
    const originalClean = baseAssembly();
    const rewrittenAllowed = rewriteLiveAssembly(cfgSessionOnly, originalClean, ctxFor('s-allowed'));
    assert.equal(rewrittenAllowed.sections.some((s) => s.name === 'dsh-purge'), true);
    const restoredBlocked = rewriteLiveAssembly(cfgSessionOnly, rewrittenAllowed, ctxFor('s-blocked'));
    assert.deepEqual(restoredBlocked, originalClean);
  } finally {
    globalThis.__dshPurgeHungPrompt = prevHung;
    if (prevHome === undefined) delete process.env.DSH_HOME;
    else process.env.DSH_HOME = prevHome;
    fs.rmSync(home, { recursive: true, force: true });
  }
});
