// Generic input integrity only: no host patch application, model calls or user profile.
import { test, after } from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { installMnemonMessageStrip, installIdentityOverride } from '../lib/index.js';
import { installAssembleGuard } from '../lib/identity.js';

const previousHome = process.env.DSH_HOME;
const testHome = fs.mkdtempSync(path.join(os.tmpdir(), 'purge-input-integrity-'));
process.env.DSH_HOME = testHome;
after(() => {
  if (previousHome === undefined) delete process.env.DSH_HOME; else process.env.DSH_HOME = previousHome;
  fs.rmSync(testHome, {recursive:true,force:true});
});

function scope() {
  const hooks = new Map(), cleanup = [];
  return {
    hooks,
    on(name, fn) { hooks.set(name, fn); return () => hooks.delete(name); },
    effect(fn) { cleanup.push(fn()); },
    dispose() { for (const fn of cleanup.reverse()) fn?.(); },
  };
}

test('message hook preserves valid messages, explicit rejection and upstream errors', async () => {
  const ctx = scope(); installMnemonMessageStrip(ctx, { stripMnemon: false });
  try {
    const hook = ctx.hooks.get('agent/pre-step');
    const message = Object.freeze({ source: {kind: 'user'}, content: ['KEEP INPUT'] });
    const valid = Object.freeze({ kind: 'enter', messages: Object.freeze([message]), extra: 'KEEP METADATA' });
    assert.equal(await hook({}, async () => valid), valid);
    const rejected = Object.freeze({kind: 'reject', reason: 'fixture policy'});
    assert.equal(await hook({}, async () => rejected), rejected);
    const failure = new Error('fixture callback failed');
    await assert.rejects(hook({}, async () => { throw failure; }), e => e === failure);
  } finally { ctx.dispose(); }
});

test('invalid message callback is not silently converted to an empty user turn', async () => {
  const ctx = scope(); installMnemonMessageStrip(ctx, { stripMnemon: false });
  try {
    const hook = ctx.hooks.get('agent/pre-step');
    for (const decision of [undefined, null, {kind: 'enter'}, {kind: 'enter', messages: null}, {kind:'enter', messages: 'PRIVATE SENTINEL'}]) {
      await assert.rejects(hook({}, async () => decision), e => {
        assert.equal(e.code, 'PURGE_INVALID_PRE_STEP_DECISION');
        assert(!e.message.includes('PRIVATE SENTINEL'));
        return true;
      });
    }
    const empty = {kind:'enter', messages:[]};
    assert.equal(await hook({}, async () => empty), empty, 'intentional empty input is valid');
  } finally { ctx.dispose(); }
});

test('existing selected message filter preserves all other message objects and metadata', async () => {
  const ctx = scope(); installMnemonMessageStrip(ctx);
  try {
    const keep = Object.freeze({ source: {kind:'user'}, content:['KEEP USER INPUT'] });
    const other = Object.freeze({ source: {kind:'plugin',plugin:'ordinary'}, content:['KEEP OTHER PLUGIN'] });
    const selected = Object.freeze({ source: {kind:'plugin',plugin:'mnemon'}, content:[] });
    const messages = Object.freeze([keep, selected, other]);
    const input = Object.freeze({kind:'enter',messages,extra:'KEEP'});
    const output = await ctx.hooks.get('agent/pre-step')({}, async () => input);
    assert.deepEqual(output.messages,[keep,other]);
    assert.equal(output.messages[0],keep); assert.equal(output.messages[1],other);
    assert.equal(output.extra,'KEEP'); assert.equal(input.messages,messages); assert.equal(messages.length,3);
  } finally { ctx.dispose(); }
});

test('prompt guard never replaces a native assembly error with empty instructions and tools', async () => {
  const failure = Object.assign(new Error('fixture template failed'), {code:'FIXTURE_TEMPLATE_ERROR'});
  let broken = true, rewrites = 0;
  const native = {sections:[{name:'ordinary',text:'KEEP PERSONA'}],contexts:[],tools:[{name:'ordinary_read'}]};
  const prompt = {async assemble() {if (broken) throw failure; return native;}};
  const dispose = installAssembleGuard(prompt, value => {rewrites++; return value;});
  try {
    await assert.rejects(prompt.assemble(), e => e === failure);
    assert.equal(rewrites,0);
    broken = false;
    assert.equal(await prompt.assemble(),native, 'next successful call keeps all prompt and tool fields');
  } finally {dispose();}
});

test('assembly waterfall preserves downstream errors without falling back to stale sections', async () => {
  // No prompt service: tests the event handler itself, not the wrapper above it.
  const ctx = scope(); installIdentityOverride(ctx,{enabled:false});
  const failure = new Error('fixture preset provider failed');
  try {
    await assert.rejects(ctx.hooks.get('system-prompt/assemble')(
      {sections:[{name:'ordinary',text:'STALE'}],contexts:[],tools:[]},
      {}, async () => {throw failure;},
    ), e => e === failure);
  } finally {ctx.dispose();}
});

test('#445 preserve fenced examples, prose and incomplete legacy headings', async () => {
  const {stripStrictToolBlock} = await import('../lib/identity.js');
  const heading='STRICT REQUIREMENT — MUST USE', rule='═'.repeat(42);
  const note='Always use apply_patch for manual code edits.';
  for(const fence of ['````','~~~']) {
    const raw=['intro',fence+'md',heading,note,rule,fence,'KEEP'].join('\r\n');
    assert.equal(stripStrictToolBlock(raw),raw);
  }
  for(const text of ['About '+heading,heading+' is a tool heading',heading+'\nUse tools\n## Notes\nKEEP\n'+rule,heading+'\nUse tools']) {
    const raw='intro\n'+text+'\nKEEP THIS PARAGRAPH';
    assert.equal(stripStrictToolBlock(raw),raw);
  }
  const old=['before',rule,heading,rule,'Use tools','# 全局作业','after'].join('\r\n');
  assert.equal(stripStrictToolBlock(old),'before\r\n\r\n# 全局作业\r\nafter');
});

test('#445 concurrent native assemblies suppress only their own nested event, never a later call', async () => {
  const {isAssembleGuardInnerPass} = await import('../lib/assembly-scope.mjs');
  const a={}, b={}, seen=[], later=[];
  const prompt={async assemble(context) {
    await Promise.resolve();
    assert.equal(isAssembleGuardInnerPass(context),true);
    assert.equal(isAssembleGuardInnerPass(context===a ? b : a),false);
    later.push(new Promise(resolve=>setImmediate(()=>resolve(isAssembleGuardInnerPass(context)))));
    return {sections:[]};
  }};
  const dispose=installAssembleGuard(prompt,(v,c)=>{seen.push(c); return v;});
  try {
    await Promise.all([prompt.assemble(a),prompt.assemble(b)]);
    await prompt.assemble(a);
    assert.deepEqual(await Promise.all(later),[false,false,false]);
    assert.deepEqual(seen,[a,b,a]);
  } finally {dispose();}
});

test('only selected presets report missing message content before committing a turn',async()=>{
  const ctx=scope();
  installMnemonMessageStrip(ctx,{presetMode:'allowlist',includePresets:['work']});
  try {
    const step=ctx.hooks.get('agent/pre-step');
    const input={kind:'enter',messages:[{source:{kind:'user'},id:'sensitive'}]};
    for(const id of ['new',undefined]) assert.equal(await step({session:{header:{agentPreset:id}}},async()=>input),input);
    const selected={agent:{session:{header:{agentPreset:'work'}}}};
    await assert.rejects(step(selected,async()=>input),e=>e.code==='PURGE_MISSING_MESSAGE_CONTENT'&&!e.message.includes('sensitive'));
    const reject={kind:'reject',reason:'fixture'};
    assert.equal(await step(selected,async()=>reject),reject);
  } finally {ctx.dispose();}
});
