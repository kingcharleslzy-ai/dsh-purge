// Compare an untouched DSH system-prompt service with the shipped session
// hooks on the same, unpatched host. No model, credentials or desktop needed.
import assert from 'node:assert/strict';
import {mkdtemp, writeFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const home=await mkdtemp(path.join(tmpdir(),'purge-native-'));
process.env.DSH_HOME=home;
const base=path.resolve(process.argv[2],'node_modules/@deepseek-ai');
const load=name=>import(pathToFileURL(path.join(base,name,'lib/index.js')));
const {Context}=await load('cordis');
const {SystemPrompt,renderPrompt}=await load('dsh-system-prompt');
const {registerPromptSections,installIdentityOverride}=await import('../../lib/index.js');
const {installPresetSessionHooks}=await import('../../lib/preset-session.mjs');
const {isPurgeSection}=await import('../../lib/preset-injection.js');
const native=new Context();
const scoped=new Context();
const cfg={enabled:true, presetMode:'allowlist',includePresets:['work'],capabilityProtocol:false};
const sentinel='Fixture personal instruction.';
const diagnostics={};
const projections={};
try {
  const {ALL_PATCHES,patchStatusDetail}=await import('../../lib/core.js');
  const session=ALL_PATCHES.filter(p=>[37,55,58,87,88].includes(p.id));
  const {status}=await patchStatusDetail(base,session,{surface:'web',dshHome:home});
  for(const {id} of session) assert.equal(status[id],'pending','clean session component '+id);
  await writeFile(path.join(home,'prompt-inject.md'),sentinel);
  for(const [name,root] of [['native',native],['scoped',scoped]]){
    // 按 session 记 admission 状态，才能复现“已提交的段被排除后是否撤回”。
    const states=new WeakMap();
    root.provide('sessionProjections',{register(def){
      const store=session=>{let state=states.get(session);if(!state){state=def.init();states.set(session,state);}return state;};
      projections[name]={stateOf:store,record(session,event){const next=def.apply(store(session),event);states.set(session,next);return next;}};
      return {stateOf:store};
    }});
    await root.plugin(SystemPrompt,{includeHarnessIdentity:false,personaPrefix:'Original persona',personaSuffix:'Original suffix'});
    root.systemPrompt.section({name:'workspace:agents-md',order:700,text:'Original workspace instruction'});
  }
  let logPrepare, reachedNative, tool, waitMs;
  const {SessionLogDeepSeekService}=await load('dsh-session-log-deepseek');
  const {apply:registerQuestion}=await load('dsh-tool-ask-user');
  registerQuestion({
    tools:{register(item){tool=item;}},
    userQuestions:{
      askTimed:async (_request,_id,ms)=>{waitMs=ms;return {pending:true};},
      ask:async ()=>{waitMs=-1;return {answers:[]};},
    },
  },{mode:'timed'});
  const agents=new Map();
  scoped.provide('agents',agents);
  const sessions=new Map();
  scoped.provide('sessions',sessions);
  scoped.provide('deepseekLlmApiExtensions',{
    registerHeader(){},
    register(name,api){if(name==='dsh_session_log') logPrepare=api.prepare;},
  });
  await scoped.plugin(SessionLogDeepSeekService,{enabled:{get:()=>true},maxBytes:8192});
  await scoped.plugin({name:'selection-test',inject:['systemPrompt'],apply(ctx){
    registerPromptSections(ctx,cfg);
    installPresetSessionHooks(ctx,cfg);
    installIdentityOverride(ctx,cfg,diagnostics);
  }});
  await new Promise(resolve=>setImmediate(resolve));
  // Stop even native requests before snapshotting or uploading any events.
  scoped.get('sessionLogDeepSeek').registerExclusion(()=>{reachedNative=true;return true;});
  for (const id of ['work','new','Work',undefined]) {
    const marker={role:'user',content:[],id:'rewind-marker'};
    const user={role:'user',content:['ordinary'],id:'real'};
    const session={id:'s-'+id,header:{agentPreset:id},deriveMessages:()=>[marker,user]};
    const agent={session};
    agents.set(session.id,agent);
    sessions.set(session.id,session);
    reachedNative=false;
    await logPrepare({hostname:'api.deepseek.com',sessionId:session.id});
    assert.equal(reachedNative,id!=='work');
    const exec={agent,name:'ask_user_question',arguments:Object.freeze({timeout:-1,questions:[{id:'q',question:'Fixture?'}]})};
    const result=await scoped.waterfall('tools/execute',exec,()=>tool.execute(exec.arguments,exec));
    assert.equal(waitMs,id==='work'?300000:-1);
    assert.equal(!!result.pending,id==='work');
    assert.equal(exec.arguments.timeout,-1);
    await scoped.waterfall('agent/request',{agent},async()=>({}));
    assert.deepEqual(session.deriveMessages(),id==='work'?[user]:[marker,user]);
  }
  function contextWithPreset(id,child=false) {
    const session={header:{agentPreset:id,...(child?{origin:'subagent',parentSession:'parent'}:{})},surface:{nodes:[],systemNodes:[]}};
    return {session,agent:{session}};
  }
  async function compare(id,child=false) {
    const c=contextWithPreset(id,child);
    const actual=await scoped.systemPrompt.assemble(c);
    const baseline=await native.systemPrompt.assemble(c);
    if(id==='work' && cfg.includePresets.length){
      assert.ok(renderPrompt(actual).includes(sentinel));
      assert.ok(JSON.stringify(actual.systemUpdates(false)).includes(sentinel));
    } else {
      assert.equal(renderPrompt(actual),renderPrompt(baseline));
      // DSH 0.3+ 的系统提示词按会话提交：排除时不能直接删段（删段不会撤回旧指示），
      // 而是保留同名空段让宿主发撤回通知。因此这里只比较非 Purge 段，Purge 段必须为空。
      assert.deepEqual(actual.sections.filter(s=>!isPurgeSection(s)),baseline.sections);
      for(const section of actual.sections.filter(isPurgeSection)) assert.equal(section.text,'',section.name+' must be withdrawn with empty text');
      // DSH generates a new message UUID on each independent render.
      const updates=a=>a.systemUpdates(false).map(({message,...entry})=>({...entry,message:{...message,id:undefined}}));
      assert.deepEqual(updates(actual),updates(baseline));
    }
  }
  await Promise.all(Array.from({length:40},(_,i)=>compare(['work','new','Work','standard',undefined][i%5],i%2===0)));
  const switched={header:{agentPreset:'work'},surface:{nodes:[],systemNodes:[]}};
  const context={session:switched,agent:{session:switched}};
  assert.ok(renderPrompt(await scoped.systemPrompt.assemble(context)).includes(sentinel));
  switched.header.agentPreset='new';
  assert.equal(renderPrompt(await scoped.systemPrompt.assemble(context)),renderPrompt(await native.systemPrompt.assemble(context)));
  cfg.includePresets=[];
  await compare('work');
  // 已提交过 Purge 指示的会话被排除后，宿主必须收到撤回通知并把提交的正文清空。
  cfg.includePresets=['work'];
  const admittedSession={header:{agentPreset:'work'},surface:{nodes:[],systemNodes:[]}};
  const admittedContext={session:admittedSession,agent:{session:admittedSession}};
  const commit=updates=>{
    for(const {message} of updates) {
      projections.scoped.record(admittedSession,{type:'system/message',data:{message}});
      admittedSession.surface.nodes.push({message});
    }
  };
  const first=await scoped.systemPrompt.assemble(admittedContext);
  assert.ok(renderPrompt(first).includes(sentinel));
  const initial = first.systemUpdates(false);
  commit(initial);
  assert.ok(projections.scoped.stateOf(admittedSession).sections.some(s=>s.name==='dsh-purge'&&s.text.includes(sentinel)),'purge section committed before exclusion');
  // Replay an old session where a previously registered source is absent
  // after restart. A different session reusing its id must stay untouched.
  const restored = contextWithPreset('work');
  restored.session.id = admittedSession.id = 'same-id';
  for (const {message} of initial) {
    const previous = structuredClone(message);
    for (const section of previous.source.sections) {
      if (section.name === 'dsh-purge') section.name = 'dsh-purge-tail';
    }
    projections.scoped.record(restored.session,{type:'system/message',data:{message:previous}});
  }
  assert.ok(projections.scoped.stateOf(restored.session).sections.some(s=>s.name==='dsh-purge-tail' && s.text.includes(sentinel)));
  cfg.includePresets=[];
  const excluded=await scoped.systemPrompt.assemble(admittedContext);
  assert.ok(!renderPrompt(excluded).includes(sentinel));
  const retract=excluded.systemUpdates(false);
  const retractText=JSON.stringify(retract.map(entry=>entry.message));
  assert.ok(retractText.includes('The earlier instructions from dsh-purge no longer apply.'),retractText);
  assert.ok(!retractText.includes(sentinel),retractText);
  assert.ok(!retractText.includes('dsh-purge-tail'));
  const other=await scoped.systemPrompt.assemble(restored);
  const removed=other.systemUpdates(false);
  assert.ok(JSON.stringify(removed).includes('The earlier instructions from dsh-purge-tail no longer apply.'));
  for(const {message} of removed) projections.scoped.record(restored.session,{type:'system/message',data:{message}});
  assert.ok(!projections.scoped.stateOf(restored.session).sections.some(s=>isPurgeSection(s)&&s.text));
  commit(retract);
  assert.deepEqual((await scoped.systemPrompt.assemble(admittedContext)).systemUpdates(false),[]);
  assert.ok(!projections.scoped.stateOf(admittedSession).sections.some(s=>isPurgeSection(s)&&s.text),'committed purge text withdrawn');
  cfg.includePresets=['work'];
  const reAdmitted=await scoped.systemPrompt.assemble(admittedContext);
  assert.ok(renderPrompt(reAdmitted).includes(sentinel));
  commit(reAdmitted.systemUpdates(false));
  assert.ok(projections.scoped.stateOf(admittedSession).sections.some(s=>s.name==='dsh-purge'&&s.text.includes(sentinel)),'purge section re-admitted when preset enabled again');
  for (const root of [native,scoped]) root.systemPrompt.section({name:'fixture:complete',order:1,complete:true,text:'Original complete preset'});
  cfg.includePresets=['work'];
  await compare('new');
  const complete=await scoped.systemPrompt.assemble(contextWithPreset('work'));
  assert.equal(renderPrompt(complete),renderPrompt(await native.systemPrompt.assemble(contextWithPreset('work'))));
  const admitted=JSON.stringify(complete.systemUpdates(false));
  assert.ok(admitted.includes('Original complete preset'));
  assert.ok(!admitted.includes(sentinel));
  assert.deepEqual([...diagnostics.completePresets],['work']);
  console.log('PASS: empty list, new and unselected presets, native rendered prompt, sections and session updates, admission withdrawal, interleaved agents, log exclusions, timed questions and rewind marker');
} finally {
  await scoped.fiber.dispose();
  await native.fiber.dispose();
  await rm(home,{recursive:true,force:true});
}
