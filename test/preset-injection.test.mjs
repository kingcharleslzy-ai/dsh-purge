import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { injectionPolicy, withoutPurgeInjection, isPurgeSection, requestInjectionContext } from '../lib/preset-injection.js';
import { registerPromptSections, rewriteLiveAssembly, installHungPromptGlobal } from '../lib/index.js';
import { ALL_PATCHES, applyReplacementsToText } from '../lib/core.js';
import { writeTuning } from '../lib/tuning.js';
import { createProbe } from '../lib/probe.js';

const config = { enabled: true, excludePresets: [' RolePlay ', 'MINIMAL'], postPrompt: 'POST SENTINEL', postPromptOrder: 5100 };
const context = id => ({agent: {session: {header: {agentPreset: id}}}});
const original = () => ({sections: [
  {name: 'harness:identity', text: 'NATIVE IDENTITY'},
  {name: 'deployment:persona-prefix', text: 'NATIVE PERSONA {{literal}}'},
  {name: 'workspace:agents-md', text: 'USER RULES'},
  {name: 'external', text: 'A user can quote dsh-purge without losing this text.'},
], tools: [{name: 'read'}], variables: {literal: 'value'}, contexts: [{name: 'cwd', text: '/fixture'}]});
async function isolated(fn) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'purge53-'));
  const before = process.env.DSH_HOME;
  const oldHung = globalThis.__dshPurgeHungPrompt;
  process.env.DSH_HOME = home;
  fs.writeFileSync(path.join(home, 'prompt-inject.md'), 'ORDINARY PROMPT SENTINEL');
  try { return await fn(home); } finally {
    if (before === undefined) delete process.env.DSH_HOME; else process.env.DSH_HOME = before;
    globalThis.__dshPurgeHungPrompt = oldHung;
    fs.rmSync(home, {recursive: true, force: true});
  }
}

test('preset IDs: exact normalized match, mounted > event > projection > header', () => {
  assert.equal(injectionPolicy(config, context('ROLEPLAY')).excluded, true);
  assert.equal(injectionPolicy(config, context('unrestricted-extra')).allowed, false);
  const c = context('unrestricted');
  c.agent.session.events = [{type: 'agent-preset/selected', data: {agentPreset: 'minimal'}}];
  assert.equal(injectionPolicy(config, c).excluded, true);
  c.agent.ctx = {agentPresets: {composedPreset: () => ({id:'unrestricted'})}};
  assert.equal(injectionPolicy(config, c).allowed, true);
  c.agent.ctx.agentPresets.composedPreset = () => ({id:'minimal'});
  assert.equal(injectionPolicy(config, c).excluded, true);
});

test('only the exact unrestricted preset is eligible, even without exclusions', () => {
  for (const list of [undefined, null, [], '', [null, 7, ' ']]) {
    for (const id of ['', 'cordis', 'creator', 'standard', 'chat', 'redteam', 'unrestricted-child-123', 'future']) {
      assert.equal(injectionPolicy({excludePresets:list}, context(id)).allowed, false, id);
    }
    assert.equal(injectionPolicy({excludePresets:list}, context(' UNRESTRICTED ')).allowed, true);
  }
  for (const c of [null, {}, {get agent(){throw Error('dead scope');}}]) assert.equal(injectionPolicy(config, c).allowed, false);
  assert.equal(injectionPolicy({enabled:false}, context('standard')).allowed, false);
});

test('subagents use their own effective preset, not another session or parent', () => {
  for (const [child, allowed] of [['minimal',false],['standard',false],['unrestricted',true],['',false]]) {
    const c = context(child); c.agent.session.header.origin='subagent'; c.agent.session.header.parentSession='excluded-parent';
    c.agent.ctx = {agents: {get: () => ({session:context('roleplay').agent.session})}};
    assert.equal(injectionPolicy(config, c).allowed, allowed);
  }
});

for (const position of ['head','tail','both']) test(`${position}: every registered section evaluates the current session`, () => isolated(home => {
  writeTuning({injectPosition:position},home);createProbe(home);
  const specs=[];registerPromptSections({systemPrompt:{section:s=>specs.push(s)}},config);
  for(const id of ['roleplay','unrestricted','minimal','standard','cordis','unrestricted']) {
    const values=specs.map(s=>s.text(context(id)));
    if(id==='unrestricted') {
      assert(values.filter(Boolean).length>=5);
      const assembled={...original(),sections: [...original().sections,...specs.map(s=>({name:s.name,text:s.text(context(id))}))]};
      const result=rewriteLiveAssembly(config,assembled,context(id));
      for(const name of ['dsh-purge-boost','dsh-purge:post','dsh-purge:probe'])assert(result.sections.some(s=>s.name===name&&s.text),name);
      const baseline=rewriteLiveAssembly({...config,excludePresets:[]},assembled,context(id));
      assert.deepEqual(JSON.parse(JSON.stringify(result)),JSON.parse(JSON.stringify(baseline)), 'unexcluded presets keep existing assembled behavior');
    }
    else assert(values.every(s=>s===''));
  }
}));

test('exclusion removes stale plugin sections but preserves native/user content exactly', () => isolated(() => {
  const clean=original();const dirty={...clean,sections:[...clean.sections,...['dsh-purge','dsh-purge-tail','dsh-purge-boost','dsh-purge:probe','dshpg-capabilities','dsh-purge:post'].map(name=>({name,text:'STALE'}))]};
  const snapshot=structuredClone(dirty);
  assert.deepEqual(rewriteLiveAssembly(config,dirty,context('minimal')),clean);
  assert.deepEqual(dirty,snapshot);
}));

test('switching removes owned rewrites and restores removed native sections without losing downstream edits', () => isolated(() => {
  const clean=original(); const active=rewriteLiveAssembly({},clean,context('unrestricted'));
  assert(active.sections.some(isPurgeSection));
  const copy={...active,sections:[...active.sections,{name:'other:late',text:'KEEP'}]};
  const restored=rewriteLiveAssembly({},copy,context('cordis'));
  assert.deepEqual(restored,{...clean,sections:[...clean.sections,{name:'other:late',text:'KEEP'}]});
  const changed={...active,sections:active.sections.map(s=>s.name==='external'?{...s,text:'DOWNSTREAM CHANGE'}:s)};
  assert.equal(withoutPurgeInjection(changed).sections.find(s=>s.name==='external').text,'DOWNSTREAM CHANGE');
  const again=rewriteLiveAssembly({},restored,context('unrestricted'));
  assert(again.sections.some(isPurgeSection));
  assert.deepEqual(clean,original());
}));

test('empty and missing exclusion lists leave ordinary and unknown sessions intact', () => isolated(() => {
  for (const cfg of [{}, {excludePresets:[]}]) {
    const hung = installHungPromptGlobal(cfg);
    for (const c of [context('standard'), context('cordis'), undefined]) {
      assert.deepEqual(rewriteLiveAssembly(cfg,original(),c),original());
      assert.equal(hung(c),'');
    }
  }
}));

test('interleaved sessions and host fallback never share an exclusion decision', () => isolated(async () => {
  const hung=installHungPromptGlobal(config);
  await Promise.all(Array.from({length:100},async(_,i)=>{
    const c=context(i%2?'unrestricted':'standard');
    await new Promise(r=>setImmediate(r));
    const result=rewriteLiveAssembly(config,original(),c);
    assert.equal(result.sections.some(isPurgeSection),!!(i%2));
    assert.equal(Boolean(hung(c)),!!(i%2));
  }));
  assert.equal(hung(),'', 'legacy no-argument host fallback must not reinsert into an excluded session');
  assert.equal(installHungPromptGlobal({})(), '', 'missing context stays out of scope by default');
}));

const patch=ALL_PATCHES.find(p=>p.id===87);
for(const call of ['globalThis.__dshPurgeHungPrompt()', 'dshPurgeHungFn()']) for(const nl of ['\n','\r\n']) test(`old host migration ${call} ${JSON.stringify(nl)} is idempotent and executes with current agent`, () => isolated(() => {
  const old=['// [dsh-purge-87] hang needle uses LF','const dshPurgeHungFn = globalThis.__dshPurgeHungPrompt;',`return ${call};`].join(nl);
  const next=applyReplacementsToText(old,patch);
  assert.equal(next.changed,true);assert.equal(applyReplacementsToText(next.text,patch).changed,false);
  if(nl==='\r\n')assert(!/(?<!\r)\n/.test(next.text));
  installHungPromptGlobal(config);
  const run=new Function(next.text);
  assert.equal(run.call(context('minimal').agent),'');
  assert.equal(run.call(context('standard').agent),'');
  assert(run.call(context('unrestricted').agent));
}));

test('LLM request lookup uses the exact session ID and preserves allowed-session behavior', () => {
  const agents=new Map(['unrestricted','minimal'].map(id=>{const a=context(id).agent;a.session.id=id;return [id,a]}));
  const ctx={get:()=>({get:id=>agents.get(id)})};
  assert.equal(injectionPolicy(config,requestInjectionContext(ctx,{sessionId:'unrestricted'})).allowed,true);
  assert.equal(injectionPolicy(config,requestInjectionContext(ctx,{sessionId:'minimal'})).allowed,false);
  assert.equal(requestInjectionContext(ctx,{sessionId:'gone'}),undefined);
  assert.equal(requestInjectionContext({get:()=>({get:()=>agents.get('unrestricted')})},{sessionId:'minimal'}),undefined);
  assert.equal(requestInjectionContext(ctx,{}),undefined);
  agents.get('unrestricted').session.header.agentPreset='standard';
  assert.equal(injectionPolicy(config,requestInjectionContext(ctx,{sessionId:'unrestricted'})).allowed,false);
});


test('0.3 prompt snapshot is scoped to one assembly, owner and policy', () => isolated(() => {
  const cfg = { ...config, excludeSessions: ['private'] };
  const c = context('unrestricted');
  const section = { name:'dsh-purge', order:-5, text:'First\nMiddle\nEnd', interpolate:false };
  const foreign = { name:'custom', text:'Other text', order:4 };
  let active = true;
  const fn = installHungPromptGlobal(cfg, () => active);
  const snapshot = fn.captureSections(c, [section]);
  const second = fn.captureSections(c, [{...section, text:'Second'}]);
  const truncated = [{...section, text:'First\nEnd'}, foreign];
  section.text = 'Changed while awaiting another listener';
  assert.equal(snapshot(truncated, false), truncated, '#87 leaves partial content to #88');
  assert.equal(snapshot(truncated, true)[0].text, 'First\nMiddle\nEnd');
  assert.equal(snapshot(truncated, true)[1], foreign);
  assert.equal(truncated[0].text, 'First\nEnd');
  assert.equal(second([], true)[0].text, 'Second');
  assert.equal(snapshot([], false)[0].text, 'First\nMiddle\nEnd');
  const folded = [{...foreign,text:'Extra\nFirst\r\nMiddle\r\nEnd'}];
  assert.equal(snapshot(folded, true), folded);
  const partialFold = [...folded, truncated[0]];
  assert.equal(snapshot(partialFold, true), partialFold);
  const retired = [{...section, retire:true}];
  assert.equal(snapshot(retired, true), retired);
  for (const blocked of [context('minimal'), {}, { ...c, sessionId:'private' }]) {
    assert.equal(fn.captureSections(blocked, [section]), undefined);
  }
  cfg.layers = {main:false};
  assert.deepEqual(snapshot([], true), []);
  assert.equal(fn.captureSections(c, [section]), undefined);
  cfg.layers.main = true;
  active = false;
  assert.deepEqual(snapshot([], true), []);
  active = true;
  installHungPromptGlobal(cfg);
  assert.deepEqual(snapshot([], true), [], 'reloaded while waiting');
}));

for (const position of ['head', 'tail', 'both']) test('0.3 startup recovery honors '+position, () => isolated(home => {
  writeTuning({injectPosition:position}, home);
  const fn = installHungPromptGlobal(config);
  const repair = fn.captureSections(context('unrestricted'), []);
  const names = position === 'both' ? ['dsh-purge', 'dsh-purge-tail'] : [position === 'head' ? 'dsh-purge' : 'dsh-purge-tail'];
  const result = repair([], true);
  assert.deepEqual(result.map(s=>s.name), names);
  assert(result.every(s=>s.text==='ORDINARY PROMPT SENTINEL' && s.interpolate===false));
  assert.equal(repair(result, true), result);
  assert.equal(fn.captureSections(context('unrestricted'), [{name:'dsh-purge',text:''}]), undefined);
}));

test('ordinary assembly honors session exclusions and main-off without losing other layers', () => isolated(() => {
  const c = context('unrestricted');
  c.agent.session.id = 'private';
  const source = original();
  const dirty = {...source,sections:[...source.sections,{name:'dsh-purge',text:'STALE'}, {name:'dsh-purge:post',text:'POST'}]};
  assert.deepEqual(rewriteLiveAssembly({excludeSessions:['private']}, dirty, c),source);
  assert.deepEqual(rewriteLiveAssembly({enabled:false}, dirty, c),source);
  const disabled = rewriteLiveAssembly({excludePresets:['minimal'],layers:{main:false},capabilityProtocol:false}, dirty, c);
  assert(!disabled.sections.some(s=>s.text.includes('ORDINARY PROMPT SENTINEL') || s.text.includes('STALE')));
  assert(disabled.sections.some(s=>s.name==='dsh-purge:post' && s.text==='POST'));
}));

test('#444 #445 #446 reused sections pick up external edits and position changes immediately', () => isolated(home=>{
  const c=context('unrestricted');
  let assembled=original();
  const prompt=path.join(home,'prompt-inject.md');
  const main='dsh-purge',tail='dsh-purge-tail';
  for(const pos of ['head','both','tail','head']) {
    writeTuning({injectPosition:pos},home);
    const value='plain '+pos+' fresh';
    fs.writeFileSync(prompt+'.next',value);
    fs.renameSync(prompt+'.next',prompt);
    const names=pos==='both'?[main,tail]:[pos==='head'?main:tail];
    for(let pass=0;pass<2;pass++){
      assembled=rewriteLiveAssembly({},assembled,c);
      const selected=assembled.sections.filter(s=>[main,tail].includes(s.name));
      assert.deepEqual(selected.map(s=>s.name),names);
      assert(selected.every(s=>s.text===value && s.interpolate===false));
    }
  }
  assert.deepEqual(rewriteLiveAssembly({enabled:false},assembled,c),original());
}));

test('#446 the three layer switches are independent and exclusions win in every combination',()=>isolated(home=>{
  writeTuning({injectPosition:'both'},home);
  const c=context('unrestricted'); c.agent.session.id='fixture';
  for(const main of [true,false]) for(const boost of [true,false]) for(const protocol of [true,false]) {
    const cfg={layers:{main,boost,protocol}};
    const specs=[];
    registerPromptSections({systemPrompt:{section:s=>specs.push(s)}},{});
    const src=original();
    const raw={...src,sections:[...src.sections,...specs.map(s=>({name:s.name,text:s.text(c),order:s.order}))]};
    const actual=rewriteLiveAssembly(cfg,raw,c);
    const present=name=>actual.sections.some(s=>s.name===name && s.text);
    assert.equal(present('dsh-purge'),main);
    assert.equal(present('dsh-purge-tail'),main);
    assert.equal(present('dsh-purge-boost'),boost);
    assert.equal(present('dshpg-capabilities'),protocol);
    if(!main) assert.deepEqual(actual.sections.filter(s=>!isPurgeSection(s)),src.sections);
    assert.deepEqual(rewriteLiveAssembly({...cfg,excludeSessions:['fixture']},actual,c),src);
    assert.deepEqual(rewriteLiveAssembly({...cfg,excludePresets:['unrestricted']},actual,c),src);
  }
}));

test('#446 tail-only input survives without fallback and an empty head does not create a duplicate',async()=>{
  const {rewritePromptAssembly}=await import('../lib/identity.js');
  const input={sections:[{name:'dsh-purge',text:''},{name:'dsh-purge-tail',text:'tail only',order:12345}]};
  const result=rewritePromptAssembly(input,{capabilityProtocol:false,dropPurgeAfterFold:false});
  assert.deepEqual(result.sections.filter(s=>s.name.startsWith('dsh-purge')).map(s=>[s.name,s.text,s.order]),
    [['dsh-purge-tail','tail only',12345]]);
});
