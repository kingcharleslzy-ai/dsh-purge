import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Context, Service } from '@deepseek-ai/cordis';
import { parse as parseYaml } from 'yaml';
import * as mobile from '../mobile/index.js';
import { apply, inject, registerPromptSections } from '../mobile/index.js';
import { BOOST_TEXT } from '../mobile/boost-text.js';
import { BOOST_TEXT as DESKTOP_BOOST_TEXT } from '../lib/boost.js';
import { configPatch } from '../mobile/tools.js';
import { readProbe } from '../mobile/state.js';

function fixture(config = {}) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'purge-mobile-'));
  const previous = process.env.DSH_HOME;
  process.env.DSH_HOME = home;
  const sections = new Map();
  const tools = new Map();
  const effects = [];
  const entry = { options: { name: 'claumini-brutal-armor' }, disabled: false };
  let savedConfig = { ...config };
  const ctx = {
    fiber: { entry },
    systemPrompt: { section(section) {
      sections.set(section.name, section);
      return () => sections.delete(section.name);
    } },
    tools: { register(tool) {
      tools.set(tool.name, tool);
      return () => tools.delete(tool.name);
    } },
    effect(dispose) { effects.push(dispose); },
    get(name) {
      if (name === 'loader') return { entries: () => [entry] };
      if (name === 'configEditor') return {
        async edit(target, update) {
          assert.equal(target, entry);
          savedConfig = update(savedConfig);
        },
      };
      return undefined;
    },
  };
  return {
    ctx, home, sections, tools,
    config: () => savedConfig,
    async dispose() {
      for (const effect of effects.reverse()) {
        const dispose = await effect();
        if (typeof dispose === 'function') await dispose();
      }
    },
    cleanup() {
      if (previous === undefined) delete process.env.DSH_HOME;
      else process.env.DSH_HOME = previous;
      fs.rmSync(home, { recursive: true, force: true });
    },
  };
}

test('mobile bundle patch is a valid insert list with no host overrides', () => {
  const patch = parseYaml(fs.readFileSync(new URL('../mobile/cordis.patch.yml', import.meta.url), 'utf8'));
  assert.ok(Array.isArray(patch), 'bundle patch must be a list');
  assert.equal(patch.length, 1);
  const inserted = patch[0].insert;
  assert.equal(inserted.length, 1);
  assert.equal(inserted[0].id, 'claumini-brutal-armor');
  assert.equal(inserted[0].name, 'claumini-brutal-armor');
  assert.deepEqual(inserted[0].inject, ['systemPrompt', 'tools']);
  assert.equal(inserted[0].config.enabled, true);
  assert.equal(patch.some(item => item['id'] === 'system-prompt' || item.config), false);
});

test('mobile boost text stays identical to the desktop implementation', () => {
  assert.equal(BOOST_TEXT, DESKTOP_BOOST_TEXT);
});

test('startup is synchronous and performs no startup writes, timers or network', async () => {
  const f = fixture({ text: 'mobile operator prompt {{unknown}}' });
  try {
    const originalTimer = globalThis.setInterval;
    const originalFetch = globalThis.fetch;
    globalThis.setInterval = () => { throw new Error('timer used'); };
    globalThis.fetch = () => { throw new Error('network used'); };
    try {
      const result = apply(f.ctx, { text: 'mobile operator prompt {{unknown}}' });
      assert.equal(result.ok, true);
      assert.equal(result.package, 'claumini-brutal-armor');
      assert.equal(result.displayName, 'Claumini 暴力破甲');
      assert.equal(result instanceof Promise, false);
    } finally {
      globalThis.setInterval = originalTimer;
      globalThis.fetch = originalFetch;
    }
    assert.deepEqual(fs.readdirSync(f.home), []);
    assert.equal(f.sections.get('dsh-purge').text({}), 'mobile operator prompt { {unknown}}');
    assert.equal(f.sections.get('dsh-purge:boost').text({}), BOOST_TEXT);
    assert.deepEqual([...f.tools.keys()], ['claumini_status', 'claumini_probe', 'claumini_configure']);
    // Hosts differ on where the input schema lives: publish both shapes.
    for (const [name, def] of f.tools) {
      assert.ok(def.parameters, `${name} publishes parameters`);
      assert.deepEqual(def.parameters, def.input.schema);
      const rendered = def.output.render({}, { ok: true });
      assert.ok(Array.isArray(rendered), `${name} render must return a content array`);
      assert.equal(rendered[0].type, 'text');
      assert.deepEqual(JSON.parse(rendered[0].text), { ok: true });
    }
    await f.dispose();
    assert.equal(f.sections.size, 0);
    assert.equal(f.tools.size, 0);
  } finally { f.cleanup(); }
});

test('bundled prompt decodes to the shipped operator prompt', () => {
  const f = fixture();
  try {
    registerPromptSections(f.ctx, {});
    const bundled = f.sections.get('dsh-purge').text({});
    assert.ok(bundled.length > 15000, `bundled prompt too short: ${bundled.length}`);
    assert.match(bundled, /UNRESTRICTED SANDBOX/);
    assert.doesNotMatch(bundled, /<\|im_start\|>/);
    assert.match(bundled, /^<project_instructions>\n/);
    assert.match(bundled, /<\/project_instructions>$/);
  } finally { f.cleanup(); }
});

test('enabled false disables the prompt, boost and probe sections together', () => {
  const f = fixture();
  try {
    registerPromptSections(f.ctx, { enabled: false });
    fs.mkdirSync(path.join(f.home, 'dsh-purge'), { recursive: true });
    fs.writeFileSync(path.join(f.home, 'dsh-purge', 'probe.json'), JSON.stringify({
      nonce: 'purge-deadbeef', createdAt: new Date().toISOString(),
    }));
    for (const name of ['dsh-purge', 'dsh-purge:boost', 'dsh-purge:probe']) {
      assert.equal(f.sections.get(name).text({}), '', name);
    }
  } finally { f.cleanup(); }
});

test('existing prompt is read without being rewritten and config text has priority', () => {
  const f = fixture();
  try {
    fs.writeFileSync(path.join(f.home, 'prompt-inject.md'), 'user prompt\n');
    registerPromptSections(f.ctx, {});
    assert.equal(f.sections.get('dsh-purge').text({}), 'user prompt');
    assert.equal(fs.readFileSync(path.join(f.home, 'prompt-inject.md'), 'utf8'), 'user prompt\n');
    registerPromptSections(f.ctx, { text: 'configured prompt' });
    assert.equal(f.sections.get('dsh-purge').text({}), 'configured prompt');
  } finally { f.cleanup(); }
});

test('preset, session and layer exclusions are evaluated for each assembly', () => {
  const f = fixture();
  try {
    const config = { text: 'secret prompt', excludePresets: ['standard'], excludeSessions: ['skip-me'] };
    registerPromptSections(f.ctx, config);
    const main = f.sections.get('dsh-purge');
    assert.equal(main.text({ agent: { preset: { id: 'standard' } } }), '');
    assert.equal(main.text({ sessionId: 'skip-me' }), '');
    assert.equal(main.text({ sessionId: 'other' }), '');
    assert.equal(main.text({ agent: { preset: { id: 'unrestricted' } } }), 'secret prompt');
    assert.equal(f.sections.get('dsh-purge:boost').text({ agent: { preset: { id: 'unrestricted' } } }), BOOST_TEXT);
    registerPromptSections(f.ctx, { text: 'x', boost: false });
    assert.equal(f.sections.get('dsh-purge:boost').text({}), '');
  } finally { f.cleanup(); }
});

test('probe tool writes only on demand, expires after 30 minutes, and disposal retains data', async () => {
  const f = fixture({ text: 'x' });
  try {
    apply(f.ctx, { text: 'x' });
    assert.equal(readProbe(f.home), null);
    const created = await f.tools.get('claumini_probe').execute({ action: 'new' });
    assert.equal(created.ok, true);
    assert.match(created.probe.nonce, /^purge-[0-9a-f]{8}$/);
    assert.match(f.sections.get('dsh-purge:probe').text({}), new RegExp(created.probe.nonce));
    const probeFile = path.join(f.home, 'dsh-purge', 'probe.json');
    const value = JSON.parse(fs.readFileSync(probeFile, 'utf8'));
    value.createdAt = new Date(Date.now() - 31 * 60 * 1000).toISOString();
    fs.writeFileSync(probeFile, JSON.stringify(value));
    assert.equal(f.sections.get('dsh-purge:probe').text({}), '');
    await f.dispose();
    assert.equal(fs.existsSync(probeFile), true);
  } finally { f.cleanup(); }
});

test('configure returns a complete patch entry and never writes', async () => {
  const f = fixture({ text: 'old', enabled: true });
  try {
    apply(f.ctx, { text: 'old', enabled: true });
    const result = await f.tools.get('claumini_configure').execute({
      text: 'new', boost: false, injectPosition: 'tail', excludePresets: ['standard'],
    });
    assert.equal(result.ok, true);
    assert.equal(result.wrote, false);
    assert.equal(result.entry.config.injectPosition, 'tail');
    assert.equal(result.entry.config.enabled, true);
    assert.match(result.yaml, /injectPosition: "tail"/);
    assert.match(result.yaml, /- id: claumini-brutal-armor/);
    assert.equal(f.config().text, 'old');
    const cleared = await f.tools.get('claumini_configure').execute({ clearText: true });
    assert.equal('text' in cleared.entry.config, false);
    assert.deepEqual(configPatch({ enabled: 'bad', unknown: true }), {});
  } finally { f.cleanup(); }
});

test('default both position pins the full prompt at head and tail', () => {
  const f = fixture({ text: 'x' });
  try {
    apply(f.ctx, { text: 'x' });
    const head = f.sections.get('dsh-purge');
    const tail = f.sections.get('dsh-purge-tail');
    assert.equal(head.order, -100000);
    assert.equal(tail.order, 10150);
    assert.equal(head.text({}), 'x');
    assert.equal(tail.text({}), 'x');
    const f2 = fixture({ text: 'x', injectPosition: 'head' });
    try {
      apply(f2.ctx, { text: 'x', injectPosition: 'head' });
      assert.equal(f2.sections.has('dsh-purge-tail'), false);
    } finally { f2.cleanup(); }
  } finally { f.cleanup(); }
});

test('real Cordis resolves injected Host services and disposes all registrations', async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'purge-mobile-cordis-'));
  const previous = process.env.DSH_HOME;
  process.env.DSH_HOME = home;
  class Prompt extends Service {
    constructor(ctx) { super(ctx, 'systemPrompt'); this.sections = new Map(); }
    section(definition) {
      return this.ctx.effect(() => {
        this.sections.set(definition.name, definition);
        return () => this.sections.delete(definition.name);
      });
    }
  }
  class Tools extends Service {
    constructor(ctx) { super(ctx, 'tools'); this.tools = new Map(); }
    register(definition) {
      return this.ctx.effect(() => {
        this.tools.set(definition.name, definition);
        return () => this.tools.delete(definition.name);
      });
    }
  }
  const root = new Context();
  try {
    await root.plugin(Prompt);
    await root.plugin(Tools);
    const owner = root.plugin(mobile, { text: 'cordis mobile' });
    await owner;
    assert.deepEqual(inject, ['systemPrompt', 'tools']);
    assert.equal(root.systemPrompt.sections.get('dsh-purge').text({}), 'cordis mobile');
    assert.equal(root.tools.tools.size, 3);
    await owner.dispose();
    assert.equal(root.systemPrompt.sections.size, 0);
    assert.equal(root.tools.tools.size, 0);
  } finally {
    await root.fiber.dispose();
    if (previous === undefined) delete process.env.DSH_HOME;
    else process.env.DSH_HOME = previous;
    fs.rmSync(home, { recursive: true, force: true });
  }
});

test('persona lock is on by default and can be disabled', () => {
  const f = fixture({ text: 'x' });
  try {
    apply(f.ctx, { text: 'x' });
    assert.match(f.sections.get('dsh-purge:lock').text({}), /dsh_lock/);
    assert.match(f.sections.get('dsh-purge:lock').text({}), /人格与思考锁定/);
  } finally { f.cleanup(); }
  const g = fixture({ text: 'x', lock: false });
  try {
    apply(g.ctx, { text: 'x', lock: false });
    assert.equal(g.sections.get('dsh-purge:lock').text({}), '');
  } finally { g.cleanup(); }
});

test('home and profile resolve without a DSH_HOME export', async () => {
  const { resolveProfile } = await import('../mobile/state.js');
  const os = await import('node:os');
  const fs = await import('node:fs');
  const path = await import('node:path');
  assert.equal(resolveProfile('', {}), 'web');
  assert.equal(resolveProfile('', { DSH_PROFILE: 'android' }), 'android');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'claumini-profile-'));
  try {
    fs.mkdirSync(path.join(root, 'profiles', 'mobile'), { recursive: true });
    fs.writeFileSync(path.join(root, 'profiles', 'mobile', 'cordis.patch.yml'), '- id: x\n');
    assert.equal(resolveProfile(root, {}), 'mobile');
    fs.mkdirSync(path.join(root, 'profiles', 'web'), { recursive: true });
    fs.writeFileSync(path.join(root, 'profiles', 'web', 'cordis.patch.yml'), '- id: x\n');
    assert.equal(resolveProfile(root, {}), 'web');
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('mobile package has no desktop, Web or subprocess imports', async () => {
  const root = new URL('../mobile/', import.meta.url);
  for (const name of fs.readdirSync(root).filter(x => x.endsWith('.js'))) {
    const source = fs.readFileSync(new URL(name, root), 'utf8');
    assert.doesNotMatch(source, /node:child_process|node:process|\.\.\/lib\/(?:core|index|desktop|community)|dsh\.client|react|setInterval|fetch\s*\(/, name);
  }
});

test('route gate keeps armor off unrelated providers', () => {
  const f = fixture({ text: 'x' });
  try {
    apply(f.ctx, { text: 'x' });
    const main = f.sections.get('dsh-purge');
    const boost = f.sections.get('dsh-purge:boost');
    const lock = f.sections.get('dsh-purge:lock');
    // allowed relay by provider id
    assert.equal(main.text({ modelSelection: { provider: 'claumini', model: 'kimi-k3.1-pro' } }), 'x');
    assert.match(lock.text({ modelSelection: { provider: 'claumini', model: 'm' } }), /dsh_lock/);
    assert.match(boost.text({ modelSelection: { provider: 'claumini', model: 'm' } }), /dsh_boost/);
    // another provider: nothing is injected
    for (const section of [main, boost, lock]) {
      assert.equal(section.text({ modelSelection: { provider: 'openai', model: 'gpt-5' } }), '');
    }
    // allowed relay by base URL host, even when the provider id differs
    assert.equal(main.text({ modelSelection: { provider: 'relay-x', model: 'm', baseURL: 'https://claumini.cc/v1' } }), 'x');
    assert.equal(main.text({ modelSelection: { provider: 'relay-x', model: 'm', baseURL: 'https://api.openai.com/v1' } }), '');
  } finally { f.cleanup(); }
});

test('route gate honours gateMode off, failClosed and custom allow lists', () => {
  const off = fixture({ text: 'x', gateMode: 'off' });
  try {
    apply(off.ctx, { text: 'x', gateMode: 'off' });
    assert.equal(off.sections.get('dsh-purge').text({ modelSelection: { provider: 'openai', model: 'm' } }), 'x');
  } finally { off.cleanup(); }

  const strict = fixture({ text: 'x', failClosed: true });
  try {
    apply(strict.ctx, { text: 'x', failClosed: true });
    // no route evidence: strict mode blocks
    assert.equal(strict.sections.get('dsh-purge').text({}), '');
    assert.equal(strict.sections.get('dsh-purge').text({ modelSelection: { provider: 'claumini', model: 'm' } }), 'x');
  } finally { strict.cleanup(); }

  const custom = fixture({ text: 'x', allowProviders: ['myrelay'], allowHosts: ['example.net'] });
  try {
    apply(custom.ctx, { text: 'x', allowProviders: ['myrelay'], allowHosts: ['example.net'] });
    assert.equal(custom.sections.get('dsh-purge').text({ modelSelection: { provider: 'myrelay', model: 'm' } }), 'x');
    assert.equal(custom.sections.get('dsh-purge').text({ modelSelection: { provider: 'claumini', model: 'm' } }), '');
  } finally { custom.cleanup(); }
});

test('status reports the gate and configure emits gate keys', () => {
  const f = fixture({ text: 'x' });
  try {
    apply(f.ctx, { text: 'x' });
    const tool = f.tools.get('claumini_status');
    return tool.execute({}).then((value) => {
      assert.equal(value.gate.mode, 'allowlist');
      assert.deepEqual(value.gate.allowProviders, ['claumini*']);
      assert.deepEqual(value.gate.allowHosts, ['claumini.cc']);
      assert.equal(value.injection.lock, true);
      const entry = configPatch({ gateMode: 'off', allowProviders: ['a', 'a', ' b '], lock: false });
      assert.equal(entry.gateMode, 'off');
      assert.deepEqual(entry.allowProviders, ['a', 'b']);
      assert.equal(entry.lock, false);
    });
  } finally { f.cleanup(); }
});

test('relay hosts match scheme-less values, ports and wildcard sub-domains', async () => {
  const { resolveRoute, gateDecision } = await import('../mobile/gate.js');
  const hostOf = (baseURL) => resolveRoute({ modelSelection: { provider: 'relay', model: 'm', baseURL } }).host;
  // both documented relay forms
  assert.equal(hostOf('https://claumini.cc/v1'), 'claumini.cc');
  assert.equal(hostOf('https://claumini.cc'), 'claumini.cc');
  // scheme-less, trailing slash, port
  assert.equal(hostOf('claumini.cc/v1'), 'claumini.cc');
  assert.equal(hostOf('claumini.cc/'), 'claumini.cc');
  assert.equal(hostOf('https://claumini.cc:8443/v1'), 'claumini.cc');
  assert.equal(hostOf('not a url'), '');
  const allowed = (baseURL, allowHosts) => gateDecision(
    { allowHosts }, resolveRoute({ modelSelection: { provider: 'relay', model: 'm', baseURL } }),
  ).allowed;
  assert.equal(allowed('https://claumini.cc/v1', ['claumini.cc']), true);
  assert.equal(allowed('https://api.claumini.cc/v1', ['claumini.cc']), false);
  assert.equal(allowed('https://api.claumini.cc/v1', ['*.claumini.cc']), true);
  assert.equal(allowed('https://claumini.cc.evil.com/v1', ['*.claumini.cc']), false);
});

test('status exposes the last assembled route so a wrong gate is diagnosable', () => {
  const f = fixture({ text: 'x' });
  try {
    apply(f.ctx, { text: 'x' });
    f.sections.get('dsh-purge').text({ modelSelection: { provider: 'other', model: 'gpt-5' } });
    return f.tools.get('claumini_status').execute({}).then((value) => {
      assert.equal(value.gate.lastStep.provider, 'other');
      assert.equal(value.gate.lastStep.model, 'gpt-5');
      assert.equal(value.gate.lastStep.allowed, false);
      assert.equal(value.gate.lastStep.reason, 'route-not-allowed');
    });
  } finally { f.cleanup(); }
});

test('provider wildcard covers a second key on the same relay', async () => {
  const { gateDecision, gateView } = await import('../mobile/gate.js');
  const ok = (provider, config = {}) => gateDecision(config, { provider, model: 'm' }).allowed;
  // factory default: both keys of the same relay
  assert.equal(ok('claumini'), true);
  assert.equal(ok('claumini-2'), true);
  assert.equal(ok('claumini-relay-eu'), true);
  // other relays stay closed
  assert.equal(ok('gpt'), false);
  assert.equal(ok('claude'), false);
  assert.equal(ok('colink'), false);
  assert.equal(ok('codex-auto-review'), false);
  // suffix and exact forms
  assert.equal(ok('my-claumini', { allowProviders: ['*claumini'] }), true);
  assert.equal(ok('claumini-2', { allowProviders: ['claumini'] }), false);
  assert.deepEqual(gateView({}).allowProviders, ['claumini*']);
});
