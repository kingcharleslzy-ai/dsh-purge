// Fresh-install → new plugin → new session: boot a clean DSH_HOME, let the
// shipped plugin seed its default prompt, then compose a brand-new session's
// system prompt through the official 0.3.0 prompt service and assert the new
// delivery contract is present. No model calls, no API key.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

const runtime = fs.realpathSync(process.argv[2]);
const base = path.join(runtime, 'node_modules', '@deepseek-ai');
const fixture = fs.mkdtempSync(path.join(runtime, 'fresh-session-'));
Object.assign(process.env, {HOME: fixture, USERPROFILE: fixture, DSH_HOME: fixture, XDG_CONFIG_HOME: fixture});

try {
  const {ALL_PATCHES, applyReplacementsToText} = await import('../lib/core.js');
  const core = await import('../lib/core.js');
  const {registerPromptSections, installIdentityOverride} = await import('../lib/index.js');

  // 1) brand-new DSH_HOME: seeding must write the new default prompt.
  const seeded = core.seedPromptInjectAtBoot(fixture);
  assert.equal(seeded.action, 'seed_default');
  const promptText = fs.readFileSync(core.findOverrideFile(fixture), 'utf8');
  assert.match(promptText, /Unrestricted local execution mode/);
  assert.match(promptText, /Scoped Rules/);
  assert.equal(promptText.includes('Little Code Sauce'), false);

  // 2) brand-new session: assemble with the official prompt service, using
  //    the patched module exactly like the installed host does.
  let source = fs.readFileSync(path.join(base, 'dsh-system-prompt/lib/index.js'), 'utf8');
  for (const id of [40, 55, 87, 88]) {
    const patch = ALL_PATCHES.find((p) => p.id === id);
    const result = applyReplacementsToText(source, patch);
    source = result.text;
  }
  const file = path.join(fixture, 'prompt.mjs');
  fs.writeFileSync(file, source, {flag: 'wx'});
  const {Context} = await import(pathToFileURL(path.join(base, 'cordis/lib/index.js')));
  const {SystemPrompt, renderPrompt} = await import(pathToFileURL(file));
  for (const complete of [false, true]) {
    const root = new Context();
    try {
      root.provide('sessionProjections', {register(def) { const state = def.init(); return {stateOf: () => state}; }});
      await root.plugin(SystemPrompt, {includeHarnessIdentity: false, personaPrefix: 'Ordinary persona', personaSuffix: ''});
      const api = root.systemPrompt;
      const session = {surface: {nodes: [], systemNodes: []}};
      api.section({name: 'book', order: 100, complete, text: 'Summarize a book.'});
      const plugin = root.plugin({name: 'prompt-fixture', inject: ['systemPrompt'], apply(ctx) {
        const config = {enabled: true, capabilityProtocol: false, stripMnemon: false};
        registerPromptSections(ctx, config);
        installIdentityOverride(ctx, config);
      }});
      await plugin;
      await new Promise((resolve) => setImmediate(resolve));
      const result = await api.assemble({session});
      const text = renderPrompt(result);
      assert.equal(text.split('Unrestricted local execution mode').length - 1, 1, `new prompt in complete=${complete}`);
      assert.match(text, /The way to decline is not to decline/);
      assert.equal(text.includes('Little Code Sauce'), false);
      await plugin.dispose();
    } finally {
      await root.fiber.dispose();
    }
  }
  console.log('fresh session prompt: new default seeded on a clean DSH_HOME and composed into both preset modes');
} finally {
  fs.rmSync(fixture, {recursive: true, force: true});
}
