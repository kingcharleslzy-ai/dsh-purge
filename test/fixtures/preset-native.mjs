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
const native=new Context();
const scoped=new Context();
const cfg={enabled:true, presetMode:'allowlist',includePresets:['work'],capabilityProtocol:false};
const sentinel='Fixture personal instruction.';
try {
  await writeFile(path.join(home,'prompt-inject.md'),sentinel);
  for(const root of [native,scoped]){
    root.provide('sessionProjections',{register(def){
      const state=def.init();
      return {stateOf:()=>state};
    }});
    await root.plugin(SystemPrompt,{includeHarnessIdentity:false,personaPrefix:'Original persona',personaSuffix:'Original suffix'});
    root.systemPrompt.section({name:'workspace:agents-md',order:700,text:'Original workspace instruction'});
  }
  await scoped.plugin({name:'selection-test',inject:['systemPrompt'],apply(ctx){
    registerPromptSections(ctx,cfg);
    installIdentityOverride(ctx,cfg);
  }});
  await new Promise(resolve=>setImmediate(resolve));
  async function compare(id,child=false) {
    const session={header:{agentPreset:id,...(child?{origin:'subagent',parentSession:'parent'}:{})},surface:{nodes:[],systemNodes:[]}};
    const c={session,agent:{session}};
    const actual=await scoped.systemPrompt.assemble(c);
    const baseline=await native.systemPrompt.assemble(c);
    if(id==='work' && cfg.includePresets.length){
      assert.ok(renderPrompt(actual).includes(sentinel));
    } else {
      assert.equal(renderPrompt(actual),renderPrompt(baseline));
      assert.deepEqual(actual.sections,baseline.sections);
      // DSH generates a new message UUID on each independent render.
      const updates=a=>a.systemUpdates(false).map(({message,...entry})=>({...entry,message:{...message,id:undefined}}));
      assert.deepEqual(updates(actual),updates(baseline));
    }
  }
  await Promise.all(Array.from({length:40},(_,i)=>compare(['work','new','Work','standard',undefined][i%5],i%2===0)));
  cfg.includePresets=[];
  await compare('work');
  for (const root of [native,scoped]) root.systemPrompt.section({name:'fixture:complete',order:1,complete:true,text:'Original complete preset'});
  await compare('new');
  console.log('PASS: empty list, new and unselected presets, native rendered prompt, sections and session updates, interleaved agents');
} finally {
  await scoped.fiber.dispose();
  await native.fiber.dispose();
  await rm(home,{recursive:true,force:true});
}
