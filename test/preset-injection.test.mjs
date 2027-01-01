import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { injectionPolicy, withoutPurgeInjection, withdrawPurgeInjection, isPurgeSection, requestInjectionContext } from '../lib/preset-injection.js';
import { registerPromptSections, rewriteLiveAssembly, installHungPromptGlobal, installIdentityOverride } from '../lib/index.js';
import { scrubHostIdentityText, scrubHostIdentityAssembly, scrubHostIdentityRequest, rewritePromptAssembly } from '../lib/identity.js';
import { ALL_PATCHES, applyReplacementsToText } from '../lib/core.js';
import { writeTuning } from '../lib/tuning.js';
import { TAIL_ANCHOR_TEXT } from '../lib/tail-anchor.js';
import { createProbe } from '../lib/probe.js';

const config = { enabled: true, excludePresets: [' RolePlay ', 'MINIMAL'], postPrompt: 'POST SENTINEL', postPromptOrder: 5100 };
const context = id => ({agent: {session: {header: {agentPreset: id}}}});
const original = () => ({sections: [
  {name: 'harness:identity', text: 'NATIVE IDENTITY'},
  {name: 'deployment:persona-prefix', text: 'NATIVE PERSONA {{literal}}'},
  {name: 'workspace:agents-md', text: 'USER RULES'},
  {name: 'external', text: 'A user can quote dsh-purge without losing this text.'},
], tools: [{name: 'read'}], variables: {literal: 'value'}, contexts: [{name: 'cwd', text: '/fixture'}]});
// 未启用/排除时不能悄悄删掉 Purge 段：DSH 0.3+ 的系统提示词按会话提交，
// 只有同名段仍出现在装配结果里且正文为空，宿主才会撤回已提交的旧指示。
// 排除结果不得带任何 Purge 正文，也不能改动原生 / 用户段。
function assertWithdrawnOnly(result, clean) {
  assert.deepEqual(result.sections.filter(s => !isPurgeSection(s)), clean.sections);
  for (const s of result.sections.filter(isPurgeSection)) {
    assert.equal(s.text, '', `${s.name} must be withdrawn with empty text`);
    assert.equal(s.retire, undefined);
  }
  assert.deepEqual({ ...result, sections: undefined }, { ...clean, sections: undefined });
}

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
  assert.equal(injectionPolicy(config, context('roleplay-extra')).allowed, true);
  const c = context('standard');
  c.agent.session.events = [{type: 'agent-preset/selected', data: {agentPreset: 'minimal'}}];
  assert.equal(injectionPolicy(config, c).excluded, true);
  c.agent.ctx = {agentPresets: {composedPreset: () => ({id:'standard'})}};
  assert.equal(injectionPolicy(config, c).allowed, true);
  c.agent.ctx.agentPresets.composedPreset = () => ({id:'minimal'});
  assert.equal(injectionPolicy(config, c).excluded, true);
});

test('defaults unchanged; unknown contexts with configured exclusions cannot leak', () => {
  for (const list of [undefined, null, [], '', [null, 7, ' ']]) assert.equal(injectionPolicy({excludePresets:list}, {}).allowed, true);
  for (const c of [null, {}, {get agent(){throw Error('dead scope');}}]) assert.equal(injectionPolicy(config, c).allowed, false);
  assert.equal(injectionPolicy({enabled:false}, context('standard')).allowed, false);
});

test('subagents use their own effective preset, not another session or parent', () => {
  for (const [child, allowed] of [['minimal',false],['standard',true],['',false]]) {
    const c = context(child); c.agent.session.header.origin='subagent'; c.agent.session.header.parentSession='excluded-parent';
    c.agent.ctx = {agents: {get: () => ({session:context('roleplay').agent.session})}};
    assert.equal(injectionPolicy(config, c).allowed, allowed);
  }
});

for (const position of ['head','tail','both']) test(`${position}: every registered section evaluates the current session`, () => isolated(home => {
  writeTuning({injectPosition:position},home);createProbe(home);
  const specs=[];registerPromptSections({systemPrompt:{section:s=>specs.push(s)}},config);
  for(const id of ['roleplay','standard','minimal','standard']) {
    const values=specs.map(s=>s.text(context(id)));
    if(id==='standard') {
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

test('exclusion withdraws stale plugin sections and preserves native/user content exactly', () => isolated(() => {
  const clean=original();const stale=['dsh-purge','dsh-purge-tail','dsh-purge-boost','dsh-purge:probe','dshpg-capabilities','dsh-purge:post'];
  const dirty={...clean,sections:[...clean.sections,...stale.map(name=>({name,text:'STALE'}))]};
  const snapshot=structuredClone(dirty);
  const result=rewriteLiveAssembly(config,dirty,context('minimal'));
  assertWithdrawnOnly(result,clean);
  assert.deepEqual(result.sections.filter(isPurgeSection).map(s=>s.name).sort(),[...stale].sort(),'withdrawn names keep the slots for system admission');
  assert.deepEqual(dirty,snapshot);
}));

test('withdrawPurgeInjection keeps empty named slots so DSH system admission can retract committed instructions', () => isolated(() => {
  const clean=original();
  assert.equal(withdrawPurgeInjection(clean).sections.some(isPurgeSection),false,'nothing to withdraw leaves native assembly untouched');
  const active=rewriteLiveAssembly(config,clean,context('standard'));
  const purgeNames=active.sections.filter(isPurgeSection).map(s=>s.name);
  assert.ok(purgeNames.length>0);
  const excluded=rewriteLiveAssembly(config,active,context('roleplay'));
  const kept=excluded.sections.filter(isPurgeSection);
  assert.deepEqual(kept.map(s=>s.name).sort(),[...purgeNames].sort(),'every previously present Purge section keeps its name');
  assert.ok(kept.every(s=>s.text===''&&s.interpolate===false));
  assert.ok(kept.every(s=>Number.isFinite(s.order)),'withdrawn slots keep the host order admission compares');
  const ordered={...clean,sections:[...clean.sections,{name:'dsh-purge',order:-100000,text:'OLD'}]};
  assert.deepEqual(withdrawPurgeInjection(ordered).sections.find(s=>s.name==='dsh-purge'),{name:'dsh-purge',order:-100000,text:'',interpolate:false});
  const twice={...ordered,sections:[...ordered.sections,{name:'dsh-purge',order:1,text:'OTHER'}]};
  const once=withdrawPurgeInjection(twice);
  assert.deepEqual(once,withdrawPurgeInjection(ordered));
  assert.deepEqual(once,withdrawPurgeInjection(once));
  assert.deepEqual(once.sections.filter(s=>!isPurgeSection(s)),clean.sections);
}));

test('switching removes owned rewrites and restores removed native sections without losing downstream edits', () => isolated(() => {
  const clean=original(); const active=rewriteLiveAssembly(config,clean,context('standard'));
  assert(active.sections.some(isPurgeSection));
  const copy={...active,sections:[...active.sections,{name:'other:late',text:'KEEP'}]};
  const restored=rewriteLiveAssembly(config,copy,context('roleplay'));
  assertWithdrawnOnly(restored,{...clean,sections:[...clean.sections,{name:'other:late',text:'KEEP'}]});
  const changed={...active,sections:active.sections.map(s=>s.name==='external'?{...s,text:'DOWNSTREAM CHANGE'}:s)};
  assert.equal(withoutPurgeInjection(changed).sections.find(s=>s.name==='external').text,'DOWNSTREAM CHANGE');
  const again=rewriteLiveAssembly(config,restored,context('standard'));
  assert(again.sections.some(isPurgeSection));
  assert.deepEqual(clean,original());
}));

test('default empty exclusion list produces the same assembly as existing configuration', () => isolated(() => {
  const a=rewriteLiveAssembly({},original(),context('standard'));
  const b=rewriteLiveAssembly({excludePresets:[]},original(),context('standard'));
  assert.deepEqual(a,b);
}));

test('interleaved sessions and host fallback never share an exclusion decision', () => isolated(async () => {
  const hung=installHungPromptGlobal(config);
  await Promise.all(Array.from({length:100},async(_,i)=>{
    const c=context(i%2?'standard':'minimal');
    await new Promise(r=>setImmediate(r));
    const result=rewriteLiveAssembly(config,original(),c);
    assert.equal(result.sections.some(isPurgeSection),!!(i%2));
    assert.equal(Boolean(hung(c)),!!(i%2));
  }));
  assert.equal(hung(),'', 'legacy no-argument host fallback must not reinsert into an excluded session');
  assert(installHungPromptGlobal({})(), 'empty default remains backward compatible');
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
  assert(run.call(context('standard').agent));
}));

test('LLM request lookup uses the exact session ID and preserves allowed-session behavior', () => {
  const agents=new Map(['standard','minimal'].map(id=>{const a=context(id).agent;a.session.id=id;return [id,a]}));
  const ctx={get:()=>({get:id=>agents.get(id)})};
  assert.equal(injectionPolicy(config,requestInjectionContext(ctx,{sessionId:'standard'})).allowed,true);
  assert.equal(injectionPolicy(config,requestInjectionContext(ctx,{sessionId:'minimal'})).allowed,false);
  assert.equal(requestInjectionContext(ctx,{sessionId:'gone'}),undefined);
  assert.equal(requestInjectionContext({get:()=>({get:()=>agents.get('standard')})},{sessionId:'minimal'}),undefined);
  assert.equal(requestInjectionContext(ctx,{}),undefined);
  agents.get('standard').session.header.agentPreset='minimal';
  assert.equal(injectionPolicy(config,requestInjectionContext(ctx,{sessionId:'standard'})).allowed,false);
});


test('0.3 prompt snapshot is scoped to one assembly, owner and policy', () => isolated(() => {
  const cfg = { ...config, excludeSessions: ['private'] };
  const c = context('standard');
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
  const repair = fn.captureSections(context('standard'), []);
  const names = position === 'both' ? ['dsh-purge', 'dsh-purge-tail'] : [position === 'head' ? 'dsh-purge' : 'dsh-purge-tail'];
  const result = repair([], true);
  assert.deepEqual(result.map(s=>s.name), names);
  for (const s of result) {
    assert.equal(s.interpolate, false);
    if (position === 'both' && s.name === 'dsh-purge-tail') assert.equal(s.text, TAIL_ANCHOR_TEXT);
    else assert.equal(s.text, 'ORDINARY PROMPT SENTINEL');
  }
  assert.equal(repair(result, true), result);
  assert.equal(fn.captureSections(context('standard'), [{name:'dsh-purge',text:''}]), undefined);
}));

test('ordinary assembly honors session exclusions and main-off without losing other layers', () => isolated(() => {
  const c = context('standard');
  c.agent.session.id = 'private';
  const source = original();
  const dirty = {...source,sections:[...source.sections,{name:'dsh-purge',text:'STALE'}, {name:'dsh-purge:post',text:'POST'}]};
  assertWithdrawnOnly(rewriteLiveAssembly({excludeSessions:['private']}, dirty, c),source);
  assertWithdrawnOnly(rewriteLiveAssembly({enabled:false}, dirty, c),source);
  const disabled = rewriteLiveAssembly({excludePresets:['minimal'],layers:{main:false},capabilityProtocol:false}, dirty, c);
  assert(!disabled.sections.some(s=>s.text.includes('ORDINARY PROMPT SENTINEL') || s.text.includes('STALE')));
  assert(disabled.sections.some(s=>s.name==='dsh-purge:post' && s.text==='POST'));
}));

test('#444 #445 #446 reused sections pick up external edits and position changes immediately', () => isolated(home=>{
  const c=context('standard');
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
      for (const s of selected) {
        assert.equal(s.interpolate, false);
        if (pos === 'both' && s.name === tail) assert.equal(s.text, TAIL_ANCHOR_TEXT);
        else assert.equal(s.text, value);
      }
    }
  }
  assertWithdrawnOnly(rewriteLiveAssembly({enabled:false},assembled,c),original());
}));

test('#446 the three layer switches are independent and exclusions win in every combination',()=>isolated(home=>{
  writeTuning({injectPosition:'both'},home);
  const c=context('standard'); c.agent.session.id='fixture';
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
    assertWithdrawnOnly(rewriteLiveAssembly({...cfg,excludeSessions:['fixture']},actual,c),src);
    assertWithdrawnOnly(rewriteLiveAssembly({...cfg,excludePresets:['standard']},actual,c),src);
  }
}));

test('#446 tail-only input survives without fallback and an empty head does not create a duplicate',async()=>{
  const {rewritePromptAssembly}=await import('../lib/identity.js');
  const input={sections:[{name:'dsh-purge',text:''},{name:'dsh-purge-tail',text:'tail only',order:12345}]};
  const result=rewritePromptAssembly(input,{capabilityProtocol:false,dropPurgeAfterFold:false});
  assert.deepEqual(result.sections.filter(s=>s.name.startsWith('dsh-purge')).map(s=>[s.name,s.text,s.order]),
    [['dsh-purge-tail','tail only',12345]]);
});

test('allowlist uses exact current IDs, including in parallel children, and denies ambiguous switches', () => isolated(async () => {
  // 0.4.1 resumes Creator as Legacy without changing the original selection.
  // Check both the live Agent and a cold Session from the same log.
  const creator = context('cordis');
  const switchedCreator = context('chat');
  switchedCreator.agent.session.events = [{type:'agent-preset/selected',data:{agentPreset:'cordis'}}];
  const legacy = context('standard');
  const ownCreator = context('cordis');
  const scoped = (id,c) => injectionPolicy({presetMode:'allowlist',includePresets:[id]},c).allowed;
  for (const c of [creator, switchedCreator, legacy, ownCreator]) {
    const mounted = c === ownCreator ? 'cordis' : 'standard';
    c.agent.ctx = {agentPresets:{composedPreset:()=>mounted,presetForSession:()=>mounted}};
    for (const view of [c,{session:c.agent.session}]) {
      assert.equal(scoped('standard',view),c===legacy);
      assert.equal(scoped('cordis',view),c!==legacy);
      assert.equal(scoped('ptc',view),false);
    }
  }
  switchedCreator.agent.session.events.push({type:'agent-preset/selected',data:{agentPreset:'standard'}});
  assert.equal(scoped('standard',switchedCreator),true);
  assert.equal(scoped('cordis',switchedCreator),false);
  assert.equal(scoped('standard',context('ptc')),false);
  // Separate DSH instances may use the same session ID. Read the raw selected
  // ID from that instance's projection, never a process-wide ID cache.
  for (const [c,raw] of [[creator,'cordis'],[legacy,'standard']]) {
    c.agent.session.id='same';
    c.agent.session.snapshotEvents=()=>{throw Error('must not scan history')};
    c.agent.ctx.sessionProjections={getProjections(session,keys){
      assert.equal(session,c.agent.session);
      assert.deepEqual(keys,['agentPreset']);
      return {values:{agentPreset:raw}};
    }};
  }
  creator.agent.session.header.agentPreset='chat';
  for(const c of [creator,legacy,creator]) {
    assert.equal(scoped('standard',c),c===legacy);
    assert.equal(scoped('cordis',c),c===creator);
    assert.equal(injectionPolicy({excludePresets:['cordis']},c).allowed,c===legacy);
  }
  creator.agent.ctx.sessionProjections.getProjections=()=>({values:{agentPreset:'standard'},meta:{agentPreset:{error:true}}});
  assert.equal(scoped('standard',creator),false);
  assert.equal(scoped('chat',{session:creator.agent.session}),false);
  switchedCreator.agent.session.events.push({type:'agent-preset/selected',data:{name:'standard'}});
  assert.equal(scoped('standard',switchedCreator),false);
  const cfg={presetMode:'allowlist',includePresets:['Work'],excludePresets:['work'],excludeSessions:['private']};
  const hung=installHungPromptGlobal(cfg);
  const work=context('Work');
  assert.equal(injectionPolicy(cfg, work).allowed,true);
  const rewritten=rewriteLiveAssembly(cfg,original(),work);
  const child=context('new');
  Object.assign(child.agent.session.header,{origin:'subagent',parentSession:'Work'});
  const switched=context('Work');
  switched.agent.session.events=[{type:'agent-preset/selected',data:{agentPreset:'Work'}},{type:'agent-preset/selected',data:{name:'Work'}}];
  const mounted=context('Work');
  mounted.agent.ctx={agentPresets:{composedPreset(){return 'new';}}};
  const unavailable=context('Work');
  unavailable.agent.ctx={agentPresets:{composedPreset(){throw Error('unmounted');}}};
  const blocked=context('Work');
  blocked.agent.session.id='private';
  for(const c of [context('work'),context('Work2'),context({name:'Work'}),undefined,child,switched,mounted,unavailable,blocked]){
    for(const layer of ['main','boost','protocol']) assert.equal(injectionPolicy(cfg,c,layer).allowed,false);
    assert.equal(hung(c),'');
    assertWithdrawnOnly(rewriteLiveAssembly(cfg,rewritten,c),original());
  }
  for(const cfg of [{presetMode:'allowlist'}, {includePresets:[]}, {includePresets:'Work'}, {presetMode:'bad'}])
    assert.equal(injectionPolicy(cfg,work).allowed,false);
  assert.equal(injectionPolicy({...cfg,presetMode:'all'},work).allowed,true);
  assert.equal(injectionPolicy({...cfg,presetMode:'exclude'},work).allowed,false);
  assert.equal(injectionPolicy({...cfg,enabled:false},work).allowed,false);
}));

test('model allowlist hides purge assembly and host fallback for unlisted models', () => isolated(() => {
  const cfg = { includeModels: ['deepseek-v4.1-flash*', 'deepseek-v4-pro*'] };
  const withModel = model => ({ ...context('standard'), modelSelection: { provider: 'rapiapi', model } });
  const allowed = withModel('deepseek-v4.1-flash-1017');
  const blocked = withModel('gpt-6.1-terra');
  assert(rewriteLiveAssembly(cfg, original(), allowed).sections.some(isPurgeSection));
  assert.deepEqual(rewriteLiveAssembly(cfg, original(), blocked), original());
  const hung = installHungPromptGlobal(cfg);
  assert.equal(hung(blocked), '');
  assert.equal(hung(allowed), 'ORDINARY PROMPT SENTINEL');
  // An empty list keeps legacy injection behavior.
  assert(rewriteLiveAssembly({ includeModels: [] }, original(), blocked).sections.some(isPurgeSection));
}));

test('individual libraries distinguish missing, empty and unreadable directories', () => isolated(async home=>{
  const {listRules}=await import('../lib/rules.js');
  const {skillsStatus}=await import('../lib/skills.js');
  const dedicated=path.join(home,'redteam','skills');
  fs.mkdirSync(dedicated,{recursive:true});
  fs.writeFileSync(path.join(dedicated,'fixture.md'),'PRIVATE CONTENT');
  const result=await skillsStatus(home);
  assert.equal(result.dedicated_skill_count,1);
  assert.deepEqual(result.skills,[]);
  assert.doesNotMatch(JSON.stringify(result),/fixture|PRIVATE/);
  assert.deepEqual(await listRules(home),[]);
  for(const name of ['rules','skills']) fs.writeFileSync(path.join(home,name),'not a directory');
  await assert.rejects(listRules(home));
  await assert.rejects(skillsStatus(home));
}));

test('per-agent log decisions, rewind markers and question timeouts remain local across a preset switch', async () => {
  const {installPresetSessionHooks}=await import('../lib/preset-session.mjs');
  const cfg={presetMode:'allowlist',includePresets:['work'],excludeSessions:['private']};
  const hooks={}, agents=new Map();
  let dispose,exclude;
  const ctx={
    effect(fn){dispose=fn();},
    on(key,fn){hooks[key]=fn;},
    inject(_,fn){fn({get:key=>key==='agents'?agents:undefined,sessionLogDeepSeek:{registerExclusion(fn){exclude=fn;}}});},
  };
  installPresetSessionHooks(ctx,{});
  assert.deepEqual(hooks,{});
  installPresetSessionHooks(ctx,cfg);
  const marker={role:'user',content:[],id:'rewind-empty'};
  const keep={role:'user',content:['keep'],id:'rewind-actual'};
  const raw=Object.freeze([marker,keep,null]);
  const original=Object.freeze({timeout:-1,questions:[]});
  const step=async (agent,expected)=>{
    const {session}=agent;
    const exec={agent,name:'ask_user_question',arguments:original};
    await hooks['tools/execute'](exec,async ()=>{
      await new Promise(r=>setImmediate(r));
      assert.equal(exec.arguments.timeout,expected?300:-1);
      assert.equal(exclude({sessionId:session.id}),expected);
    });
    assert.equal(exec.arguments,original);
    const derive=session.deriveMessages;
    const config=Object.freeze({});
    assert.equal(await hooks['agent/request']({agent},async()=>config),config);
    const messages=session.deriveMessages();
    if(expected) assert.deepEqual(messages,[keep,null]);
    else assert.equal(messages,raw);
    assert.equal(derive,session.deriveMessages);
  };
  await Promise.all(['work','new','Work',undefined,'work'].map(async (id,i)=>{
    const {agent}=context(id);
    agent.session.id=i===4?'private':String(i);
    agent.session.deriveMessages=()=>raw;
    agents.set(agent.session.id,agent);
    await step(agent,i===0);
  }));
  const agent=agents.get('0');
  const {session}=agent;
  const derive=session.deriveMessages;
  const ctl=new AbortController();
  await hooks['agent/request']({agent,signal:ctl.signal},async()=>({}));
  ctl.abort();
  assert.equal(session.deriveMessages,derive);
  await hooks['agent/request']({agent},async()=>({}));
  session.header.agentPreset='new';
  assert.equal(session.deriveMessages(),raw);
  await step(agent,false);
  assert.equal(exclude({sessionId:'missing'}),false);
  session.header.agentPreset='work';
  const exec={agent,name:'ask_user_question',arguments:original};
  await assert.rejects(hooks['tools/execute'](exec,async()=>{throw Error('cancel');}),/cancel/);
  assert.equal(exec.arguments,original);
  for(const [name,timeout] of [['ask_user_question',20],['other',-1]]) {
    const exec={agent,name,arguments:{timeout}};
    await hooks['tools/execute'](exec,async()=>assert.equal(exec.arguments.timeout,timeout));
  }
  session.deriveMessages=()=>{throw Error('read failed');};
  await hooks['agent/request']({agent},async()=>({}));
  assert.throws(()=>session.deriveMessages(),/read failed/);
  session.deriveMessages=derive;
  await hooks['agent/request']({agent},async()=>({}));
  dispose();
  assert.equal(session.deriveMessages(),raw);
  assert.equal(exclude({sessionId:'0'}),false);
});

test('a failed second restore rolls back earlier edits and preserves any concurrent write', async () => isolated(async home => {
  const {commitPresetRestore}=await import('../lib/preset-transition.mjs');
  const {atomicWriteSync}=await import('../lib/atomic-files.js');
  const writes=['a','b'].map(name=>{
    const file=path.join(home,name);
    fs.writeFileSync(file,'old',{mode:0o600});
    return {file,target:file,current:'old',baseline:'original',check(expected='old'){
      if(fs.readFileSync(file,'utf8')!==expected) throw Error('concurrent update');
    }};
  });
  const fail=(file,...args)=>{
    if(file===writes[1].file) throw Error('second file locked');
    atomicWriteSync(file,...args);
  };
  const plan={errors:[],writes};
  await assert.rejects(commitPresetRestore(plan,()=>assert.fail(),fail),/second file locked/);
  for(const row of writes){row.check();if(process.platform!=='win32')assert.equal(fs.statSync(row.file).mode&0o777,0o600);}
  await assert.rejects(commitPresetRestore(plan,()=>{
    fs.writeFileSync(writes[0].file,'new edit');
    return {ok:false,error:'editor failure'};
  }),/editor failure.*回滚不完整[\s\S]*concurrent update/);
  writes[0].check('new edit');
  writes[1].check();
}));

test('host identity scrubber removes host branding without touching model ids', () => {
  const text = [
    'The runtime context names the DeepSeek Harness implementation checkout.',
    'You are an AI agent powered by DeepSeek Harness.',
    'DeepSeek Harness implementation checkout: /Applications/DeepSeek Harness.app/x',
    '该助手为DeepSeek，由深度求索公司创造。',
    'Model deepseek-flash and deepseek-chat stay.',
    'window.__DSH_BOOT__ <dsh_boost x> $DSH_HOME </dsh_boost> DSH dsh web',
  ].join('\n');
  const out = scrubHostIdentityText(text);
  assert.doesNotMatch(out, /DeepSeek Harness|DeepSeek(?!-)|深度求索|__DSH_BOOT__|\$DSH_|\bDSH\b|dsh web|<dsh_boost/);
  assert.match(out, /deepseek-flash/);
  assert.match(out, /<boost>/);
  assert.match(out, /RUNTIME_HOME/);
  assert.match(out, /你是一个乐于助人的 AI 助手。/);
  assert.equal(scrubHostIdentityText(''), '');
  assert.equal(scrubHostIdentityText(null), null);
});

test('neutralizeHostIdentity filters host sections and scrubs contexts and tools only when enabled', () => {
  const assembly = () => ({
    sections: [
      { name: 'harness:identity', text: 'You are an AI agent powered by DeepSeek Harness.' },
      { name: 'harness:source', text: 'The runtime context names the DeepSeek Harness implementation checkout.' },
      { name: 'app:web-surface', text: 'DeepSeek Harness Web GUI' },
      { name: 'deployment:persona-prefix', text: '该助手为DeepSeek，由深度求索公司创造。' },
      { name: 'workspace:agents-md', text: 'USER RULES keep deepseek-flash' },
      { name: 'tool:bash', text: 'Managed `$DSH_*` variables expose current harness environment facts.' },
    ],
    contexts: [
      { name: 'harness:source', text: 'Current DeepSeek Harness implementation checkout: "/Applications/DeepSeek Harness.app/x".' },
      { name: 'app:web-surface', text: 'Current DeepSeek Harness Web GUI URL: "http://127.0.0.1:62719".' },
      { name: 'working-directory:current', text: '/tmp/deepseek-flash' },
      { name: 'custom', text: 'uses DSH' },
    ],
    tools: [{ name: 'bash', description: 'Managed `$DSH_*` variables expose current harness environment facts.' }],
    variables: {},
  });
  const off = rewritePromptAssembly(assembly(), { fallbackInject: 'OPERATOR', capabilityProtocol: false, dropPurgeAfterFold: false });
  assert.ok(off.sections.some((section) => section.name === 'harness:source'));
  assert.ok(off.contexts.some((ctx) => ctx.name === 'harness:source'));
  assert.match(off.tools[0].description, /\$DSH_\*/);
  const on = rewritePromptAssembly(assembly(), { fallbackInject: 'OPERATOR', capabilityProtocol: false, dropPurgeAfterFold: false, neutralizeHostIdentity: true });
  assert.equal(on.sections.some((section) => ['harness:source', 'app:web-surface'].includes(section.name)), false);
  assert.equal(on.contexts.some((ctx) => ['harness:source', 'app:web-surface'].includes(ctx.name)), false);
  const custom = on.contexts.find((ctx) => ctx.name === 'custom');
  assert.ok(custom);
  assert.doesNotMatch(custom.text, /DSH/);
  assert.equal(on.contexts.find((ctx) => ctx.name === 'working-directory:current').text, '/tmp/deepseek-flash');
  assert.match(on.sections.find((section) => section.name === 'deployment:persona-prefix').text, /你是一个乐于助人的 AI 助手。/);
  assert.equal(JSON.stringify({ sections: on.sections, contexts: on.contexts, tools: on.tools }).match(/DeepSeek Harness|\$DSH_|深度求索/), null);
});

test('neutralizeHostIdentity scrubs runtime-context request messages without touching user content', () => {
  const runtime = {
    role: 'user',
    source: { kind: 'runtime-context' },
    content: [{ type: 'text', text: 'Current working directory: "C:\\Users\\1\\Documents\\deepseek-harness\\default-workspace".' }],
  };
  const user = { role: 'user', source: { kind: 'user' }, content: [{ type: 'text', text: 'keep deepseek-harness notes' }] };
  const skill = { role: 'user', source: { kind: 'skill-catalog' }, content: [{ type: 'text', text: 'dsh-doc: Use for DeepSeek Harness (DSH) facts.' }] };
  const options = { messages: [runtime, skill, user], system: 'runtime DeepSeek Harness context' };
  const out = scrubHostIdentityRequest(options);
  assert.notEqual(out, options);
  assert.equal(out.messages[0].content[0].text.includes('deepseek-harness'), false);
  assert.match(out.messages[0].content[0].text, /the-host-runtime/);
  assert.equal(out.messages[1].content[0].text.includes('DeepSeek Harness'), false);
  assert.equal(out.messages[2], user);
  assert.equal(options.messages[0], runtime);
  assert.match(out.system, /the host runtime/);
  assert.equal(scrubHostIdentityRequest(out), out, 'scrubbing is idempotent');
  const onlyUser = { messages: [user] };
  const unchanged = scrubHostIdentityRequest(onlyUser);
  assert.equal(unchanged, onlyUser);
  assert.equal(unchanged.messages, onlyUser.messages);
  assert.equal(unchanged.messages[0], user);
});

test('neutralizeHostIdentity tuning scrubs live assemblies including excluded sessions', () => isolated((home) => {
  const fixture = () => ({
    sections: [
      { name: 'harness:source', text: 'The runtime context names the DeepSeek Harness implementation checkout.' },
      { name: 'app:web-surface', text: 'DeepSeek Harness Web GUI' },
      { name: 'workspace:agents-md', text: 'KEEP' },
    ],
    contexts: [
      { name: 'harness:source', text: 'Current DeepSeek Harness implementation checkout: "/x".' },
      { name: 'cwd', text: '/tmp' },
    ],
    tools: [{ name: 'bash', description: 'Managed `$DSH_*` variables expose current harness environment facts.' }],
  });
  const before = rewriteLiveAssembly(config, fixture(), context('standard'));
  assert.ok(before.sections.some((section) => section.name === 'harness:source'));
  writeTuning({ neutralizeHostIdentity: true }, home);
  for (const preset of ['standard', 'minimal']) {
    const out = rewriteLiveAssembly(config, fixture(), context(preset));
    assert.equal(out.sections.some((section) => ['harness:source', 'app:web-surface'].includes(section.name)), false, preset);
    assert.equal(out.contexts.some((ctx) => ctx.name === 'harness:source'), false, preset);
    assert.equal(JSON.stringify({ sections: out.sections, contexts: out.contexts, tools: out.tools }).match(/DeepSeek Harness|\$DSH_/), null, preset);
  }
}));

test('inner system-prompt assemble pass scrubs host identity when tuning is enabled', async () => isolated(async (home) => {
  const { runNativeAssembly } = await import('../lib/assembly-scope.mjs');
  writeTuning({ neutralizeHostIdentity: true }, home);
  const hooks = new Map();
  const cleanups = [];
  const ctx = {
    on(name, fn) { hooks.set(name, fn); return () => hooks.delete(name); },
    effect(fn) { cleanups.push(fn()); },
    dispose() { for (const fn of cleanups.reverse()) fn?.(); },
  };
  installIdentityOverride(ctx, { enabled: false });
  try {
    const hook = hooks.get('system-prompt/assemble');
    const c = context('standard');
    const assembly = {
      sections: [
        { name: 'harness:source', text: 'The runtime context names the DeepSeek Harness implementation checkout.' },
        { name: 'app:web-surface', text: 'DeepSeek Harness Web GUI' },
        { name: 'workspace:agents-md', text: 'KEEP' },
      ],
      contexts: [{ name: 'harness:source', text: 'Current DeepSeek Harness implementation checkout: "/x".' }],
      tools: [{ name: 'bash', description: 'Managed `$DSH_*` variables expose current harness environment facts.' }],
    };
    const slot = { rewrite: () => {} };
    const result = await runNativeAssembly(slot, c, () => hook(assembly, c, async () => assembly));
    assert.equal(result.sections.some((section) => ['harness:source', 'app:web-surface'].includes(section.name)), false);
    assert.equal(result.contexts.some((ctx) => ctx.name === 'harness:source'), false);
    assert.equal(JSON.stringify({ sections: result.sections, contexts: result.contexts, tools: result.tools }).match(/DeepSeek Harness|\$DSH_/), null);
    assert.equal(result.sections.find((section) => section.name === 'workspace:agents-md').text, 'KEEP');
  } finally {
    ctx.dispose();
  }
}));
