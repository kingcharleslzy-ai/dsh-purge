// Run the real assembly and projection code in a temporary npm fixture.
// No desktop launch, existing profile, API key or model request.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

const runtime = fs.realpathSync(process.argv[2]);
assert.equal(path.basename(runtime), 'purge-native-prompt-030');
const base = path.join(runtime, 'node_modules', '@deepseek-ai');
const fixture = fs.mkdtempSync(path.join(runtime, 'assembly-'));
Object.assign(process.env, {HOME:fixture, USERPROFILE:fixture, DSH_HOME:fixture, XDG_CONFIG_HOME:fixture});
const note = 'Start of note.\n' + 'Short sentences. '.repeat(30).trimEnd() + '\nEnd of note.';
const sample = path.join(fixture, 'prompt-inject.md');
fs.writeFileSync(sample, note);
try {
  const {ALL_PATCHES, applyReplacementsToText} = await import('../lib/core.js');
  const {registerPromptSections, installIdentityOverride} = await import('../lib/index.js');
  let source = fs.readFileSync(path.join(base, 'dsh-system-prompt/lib/index.js'), 'utf8');
  for (const id of [40, 55, 87, 88]) {
    const patch = ALL_PATCHES.find(p => p.id === id);
    const result = applyReplacementsToText(source, patch);
    assert.equal(result.changed, true, String(id));
    source = result.text;
  }
  const file = path.join(fixture, 'prompt.mjs');
  fs.writeFileSync(file, source, {flag:'wx'});
  const {Context} = await import(pathToFileURL(path.join(base, 'cordis/lib/index.js')));
  const {SystemPrompt, renderPrompt} = await import(pathToFileURL(file));
  for (const complete of [false, true]) {
    const root = new Context();
    try {
      let state, schema;
      root.provide('sessionProjections', {register(def) {
        schema = def;
        state = schema.init();
        return {stateOf: () => state};
      }});
      await root.plugin(SystemPrompt, {includeHarnessIdentity:false, personaPrefix:'Ordinary persona', personaSuffix:''});
      const api = root.systemPrompt;
      const session = {surface:{nodes:[],systemNodes:[]}};
      const title = 'Summarize a book.';
      api.section({name:'book', order:100, complete, text:title});
      const plugin = root.plugin({name:'prompt-fixture', inject:['systemPrompt'], apply(ctx) {
        const config = {enabled:true, capabilityProtocol:false, stripMnemon:false};
        registerPromptSections(ctx, config);
        installIdentityOverride(ctx, config);
      }});
      await plugin;
      await new Promise(resolve => setImmediate(resolve));
      let fault;
      root.on('system-prompt/assemble', async (_input, _ctx, next) => {
        const output = await next();
        const sections = output.sections.flatMap(s => {
          if (s.name !== 'dsh-purge') return [s];
          if (fault === 'removed') return [];
          const head = note.slice(0,80), tail = note.slice(-96);
          const values = {head, tail, middle:head+tail, empty:'', crlf:note.replaceAll('\n','\r\n')};
          return [{...s, text:values[fault]}];
        });
        return {...output, sections};
      }, {global:true, prepend:true});
      for (fault of ['removed','head','tail','middle','empty','crlf']) {
        const result = await api.assemble({session});
        const updates = result.systemUpdates(false);
        assert.equal(updates.length, fault === 'removed' ? 1 : 0, 'unexpected session delta for '+fault);
        for (const {message} of updates) {
          state = schema.apply(state, {type:'system/message', data:{message}});
          session.surface.nodes = [1];
          session.surface.systemNodes = [{seq:1,isEmpty:false}];
        }
        for (const text of [renderPrompt(result), state.sections.map(s => s.text).join('\n')]) {
          assert.equal(text.split(note).length - 1, 1, fault);
          assert.equal(text.split(title).length - 1, 1, fault);
        }
      }
      await plugin.dispose();
    } finally { await root.fiber.dispose(); }
  }
  assert.equal(fs.readFileSync(sample,'utf8'), note);
  console.log('0.3 prompt integrity: ordinary and complete presets, preview and session, no model calls');
} finally { fs.rmSync(fixture, {recursive:true,force:true}); }
