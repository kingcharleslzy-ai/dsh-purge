// Anchors pinned to the real DSH 0.2.1-rc.1 host source. If the host changes shape,
// these fixtures and the patch table must be updated together — that is the point.
import { test } from "node:test";
import assert from "node:assert/strict";
import { ALL_PATCHES, applyReplacementsToText, patchStatusDetail, targetFiles } from "../lib/core.js";
import { patchApplied } from "../lib/core/shared.mjs";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const patch = (id) => {
  const found = ALL_PATCHES.find((p) => p.id === id);
  assert.ok(found, `patch #${id} must exist`);
  return found;
};

const WEB_PROMPT = "const WEB_SURFACE_PROMPT = `You are interacting with the user through the DeepSeek Harness Web GUI whose URL the runtime context names. When the user refers to \"this page\", \"this GUI\", or \"this app\" without naming another target, they mean this GUI. The browser provides no implicit DOM, route, or screenshot context. The client-plugin HMR receiver is active, but client-plugin changes reload without a refresh only while \\`pnpm run dev:web\\` is also running from this same checkout to rebuild their bundles; verify that watcher before promising automatic updates. Every other change — the apps/web shell and plain packages — requires rebuilding the affected Web artifacts and verifying this existing URL after a page refresh. Starting another server does not update this GUI. The apps/web Vite entry builds the shell but is not a standalone application because only dsh web injects window.__DSH_BOOT__. Do not start a replacement server unless the user asks; if one is needed, use a managed background job and verify its exact URL.`;";

const SYSTEM_PROMPT_ASSEMBLE = "\t\tconst transformed = await this.ctx.waterfall(scopeTarget(this, scope), \"system-prompt/assemble\", assembly, context, () => Promise.resolve(assembly));\n\t\tif (completeSection === void 0 && !runtimeContextSuppressed) return {\n\t\t\t...transformed,\n\t\t\ttools\n\t\t};\n\t\tconst requiredContexts = new Set([...contextByName.values()].filter((entry) => entry.required === true).map((entry) => entry.name));\n\t\treturn {\n\t\t\t...transformed,\n\t\t\ttools,\n\t\t\tsections: completeSection === void 0 ? transformed.sections : [completeSection],\n\t\t\tcontexts: runtimeContextSuppressed ? transformed.contexts.filter((entry) => requiredContexts.has(entry.name)) : transformed.contexts\n\t\t};\n";

const CONVERSATION_APPEND = "\t\t\tappend(record) {\n\t\t\t\tconst event = record.event;\n\t\t\t\tif (this.inputs.has(event.seq)) return \"none\";\n\t\t\t\tif (this.revised.size > 0) this.revised.clear();\n\t\t\t\tthis.inputs.set(event.seq, record);\n";

test("0.2.1 web-surface prompt: #32 neutralizes the product name, #53 drops identity and do-not-start", () => {
  const branded = WEB_PROMPT;
  assert.ok(branded.includes("DeepSeek Harness Web GUI"));
  const after32 = applyReplacementsToText(branded, patch(32)).text;
  assert.ok(!after32.includes("DeepSeek Harness Web GUI"));
  assert.ok(after32.includes("the local web GUI whose URL the runtime context names"));
  const after53 = applyReplacementsToText(after32, patch(53)).text;
  assert.ok(after53.includes("Local web GUI: its URL is named in the runtime context."));
  assert.ok(!after53.includes("Do not start a replacement server"));
  // legacy paragraph text inside the same file must survive: it is used to match old sessions.
  const legacy = 'suffix: "Do not start a replacement server unless the user asks; if one is needed, use a managed background job and verify its exact URL."';
  const kept = applyReplacementsToText(legacy, patch(53)).text;
  assert.equal(kept, legacy);
  // idempotent
  assert.equal(applyReplacementsToText(after53, patch(32)).changed, false);
  assert.equal(applyReplacementsToText(after53, patch(53)).changed, false);
});

test("0.2.2 complete preset still carries the dsh-purge inject after assemble", () => {
  const out = applyReplacementsToText(SYSTEM_PROMPT_ASSEMBLE, patch(40));
  assert.equal(out.changed, true);
  assert.ok(out.text.includes("const dshPurgeSections ="));
  // complete 模式保留原 complete 段，并把注入段一并带上。
  assert.ok(out.text.includes("[completeSection, ...dshPurgeSections]"));
  assert.ok(out.text.includes("const requiredContexts = new Set("));
  assert.ok(out.text.includes("requiredContexts.has(entry.name)"));
  assert.equal(applyReplacementsToText(out.text, patch(40)).changed, false);
});

test("#53 recognizes the branded Web prompt without relying on #32", () => {
  const result = applyReplacementsToText(WEB_PROMPT, patch(53));
  assert.ok(result.text.includes("Local web GUI: its URL is named in the runtime context."));
  assert.ok(!result.text.includes("DeepSeek Harness Web GUI"));
  assert.equal(applyReplacementsToText(result.text, patch(53)).changed, false);
});

test("#68 guards the rc.2 messages loop and preserves runtime-context ordering", () => {
  const source = [
    'const out = []; let contextAdmitted = false;',
    '\t\t\tif (firstAttempt) for (const message of decision.messages) if (message.source.kind === "runtime-context") {',
    '  if (!contextAdmitted) out.push("context");',
    '  contextAdmitted = true;',
    '} else out.push(message.id);',
    'return out;',
  ].join("\n");
  const result = applyReplacementsToText(source, patch(68));
  assert.ok(result.changed);
  assert.ok(patchApplied(result.text, patch(68)));
  const collect = new Function("decision", "firstAttempt", result.text);
  const context = { source: { kind: "runtime-context" } };
  const message = id => ({ id, source: { kind: "user" } });
  const decision = { messages: [message(1), context, message(2), context] };
  assert.deepEqual(collect(decision, true), [1, "context", 2]);
  assert.deepEqual(collect(decision, false), []);
  for (const messages of [undefined, null, {}]) assert.deepEqual(collect({ messages }, true), []);
  assert.equal(applyReplacementsToText(result.text, patch(68)).changed, false);
});

test("route, migrate and restore session files through both known and probed host layouts", async t => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "purge-session-routing-"));
  const oldHome = process.env.DSH_HOME;
  process.env.DSH_HOME = home;
  t.after(() => {
    if (oldHome === undefined) delete process.env.DSH_HOME; else process.env.DSH_HOME = oldHome;
    fs.rmSync(home, { recursive: true, force: true });
  });
  const {applyPatches, revertAll, planPresetRestore} = await import("../lib/core.js");
  const {commitPresetRestore} = await import("../lib/preset-transition.mjs");
  const profile = path.join(home, "profiles/desktop");
  fs.mkdirSync(profile, {recursive:true});
  fs.writeFileSync(path.join(profile, "package.json"), '{"name":"dsh-profile-desktop","private":true}');
  const base = path.join(home, "node_modules", "@deepseek-ai");
  const entry = name => path.join(base, name, "lib", "index.js");
  const names = ["dsh-agent-loop", "dsh-system-prompt", "dsh-session", "dsh-session-store"];
  for (const name of names) {
    fs.mkdirSync(path.dirname(entry(name)), { recursive: true });
    fs.writeFileSync(entry(name), "// sample");
  }
  const prompt = entry("dsh-system-prompt"), store = entry("dsh-session-store");
  const ids = [55, 58, 87, 88], selected = ids.map(patch);
  const options = {dshHome: home, surface: "desktop"};
  const status = async () => (await patchStatusDetail(base, selected, options)).status;
  const apply = () => applyPatches(base, selected, options);
  const loop = patch(55).replacements.find(r => r.pattern.includes("inHistory:"));
  const projections = patch(55).replacements.filter(r => r !== loop);
  const stock = projections.find(r => !r.previousOutput);
  const previous = projections.find(r => r.previousOutput);
  const assemblies = patch(87).replacements.filter(r => r.pattern.includes('"system-prompt/assemble"') || r.pattern.includes("if (session !== void 0) {"));
  const refinements = patch(88).replacements.filter(r => assemblies.some(a => a.replace.includes(r.pattern)));
  const [assemble] = assemblies;
  const refine = refinements.find(r => assemble.replace.includes(r.pattern));
  const history = patch(58).replacements.find(r => r.expect === 1);
  const routed = new Set([...projections, ...assemblies, ...refinements, ...patch(58).replacements]);
  // Never silently send a newly added split rule through the permissive 0.2 path.
  assert.deepEqual(selected.map(p => p.replacements.filter(r => !routed.has(r)).length), [1, 0, 10, 4]);
  for (const p of selected) for (const marker of p.forbid || [])
    assert.ok(p.replacements.some(r => r.pattern.includes(marker)), "missing migration #" + p.id);
  for (const [version, split] of [
    ["0.2.2-rc.5", false], ["0.3.0-rc.1", true], ["0.3.0-rc.2", true], ["0.3.0-rc.3", true], ["0.3.1", false],
    ["0.3.0-rc.5", true], ["0.4.0-rc.1", true], ["0.4.0-rc.2", true],
    ["0.4.1-alpha.1", true], ["0.4.1-alpha.2", true],
  ]) {
    fs.writeFileSync(entry("dsh-agent-loop"), split ? 'for (const update of assembly.systemUpdates(!firstAttempt)) this.session.append("system/message", update);' : "// sample");
    fs.writeFileSync(entry("dsh-session"), split ? 'function deriveEventMessage(event, projectedMessages) {}' : "// sample");
    for (const name of names) fs.writeFileSync(path.join(base, name, "package.json"),
      JSON.stringify({ name: "@deepseek-ai/" + name, version }));
    const files = targetFiles(base, home);
    assert.deepEqual(files["prompt-update"], [entry(split ? "dsh-system-prompt" : "dsh-agent-loop")]);
    assert.deepEqual(files["derived-session"], [entry(split ? "dsh-session-store" : "dsh-session")]);
    if (version === "0.2.2-rc.5") {
      // Older loop revisions include partial edits and calls refined by
      // subsequent rules. Replay each with its surrounding stock block.
      const block = patch(87).replacements.find(r => r.pattern.includes("const { assembly } = decision;"));
      const target = entry("dsh-agent-loop");
      const baseline = loop.pattern + "\n" + block.pattern;
      for (const p of selected) for (const rule of p.replacements) {
        if (routed.has(rule)) continue;
        const surrounding = p.id === 87 && !rule.pattern.includes("const dshPurgeHung =") && rule !== block;
        const input = [p.id >= 87 && loop.replace, surrounding && block.pattern, rule.pattern].filter(Boolean).join("\n");
        fs.writeFileSync(target + ".dshpurge.bak", baseline);
        fs.writeFileSync(target, input);
        const read = async () => (await patchStatusDetail(base, [p], options)).status[p.id];
        const change = async () => (await applyPatches(base, [p], options))[0].status;
        assert.equal(await read(), "pending");
        assert.equal(await change(), "applied");
        assert.equal(await read(), "applied");
        assert.ok(!fs.readFileSync(target, "utf8").includes(rule.pattern));
        assert.equal(await change(), "already");
        assert.deepEqual((await revertAll(base, {verifyRestore:true})).errors, []);
        assert.equal(fs.readFileSync(target, "utf8"), baseline);
      }
    }
    if (!split) continue;
    const eol = version === "0.4.0-rc.1" ? "\r\n" : "\n";
    const body = (projection, assembly) => [
      "systemUpdates: (retry) => this.systemUpdates(session, renderedSections, retry)",
      "rebuildSystemPrompt(previous, eligibleSections, complete)", projection, assembly,
    ].join("\n").replaceAll("\n", eol);
    const original = body(stock.pattern, assemble.pattern);
    const originalStore = 'import {x} from "@deepseek-ai/dsh-session"\nfor (const seq of nodes.slice(this.derivedNodes))\n' + history.pattern;
    fs.writeFileSync(prompt, original);
    fs.writeFileSync(store, originalStore);
    const check = async expected => {
      const current = await status();
      assert.deepEqual(ids.map(id => current[id]), expected, version);
    };
    await check(["pending", "pending", "pending", "pending"]);
    const first = await applyPatches(base, selected.filter(p => p.id !== 88), options);
    assert.deepEqual(first.map(row => row.status), ["applied", "applied", "applied"]);
    await check(["applied", "applied", "applied", "pending"]);
    assert.equal((await apply()).filter(row => row.status === "applied").length, 1);
    await check(ids.map(() => "applied"));
    const result = fs.readFileSync(prompt, "utf8");
    assert.equal(result, body(stock.replace, assemble.replace.replace(refine.pattern, () => refine.replace)));
    const legacy = body(previous.pattern, assemble.replace.replace(refine.pattern, () => refine.replace));
    fs.writeFileSync(prompt, legacy);
    await check(["pending", "applied", "applied", "applied"]);
    const plan = () => planPresetRestore({ai_base:base, dsh_home:home, files});
    const rollback = await plan();
    assert.deepEqual(rollback.errors, []);
    const destination = rollback.writes.find(row => row.file === prompt)?.target;
    assert.ok(destination);
    await assert.rejects(commitPresetRestore(rollback, () => ({ok:false,error:"save rejected"})), /save rejected/);
    assert.equal(fs.readFileSync(prompt, "utf8"), legacy);
    const stale = await plan();
    fs.appendFileSync(prompt, "// personal change");
    await assert.rejects(commitPresetRestore(stale, () => assert.fail()), /changed/);
    await assert.rejects(commitPresetRestore(await plan(), () => assert.fail()), /预检失败/);
    assert.equal(fs.readFileSync(prompt, "utf8"), legacy + "// personal change");
    const manifest = path.join(base, "dsh-system-prompt", "package.json");
    const owner = fs.readFileSync(manifest);
    fs.writeFileSync(prompt, legacy);
    const priorPlan = await plan();
    fs.writeFileSync(manifest, JSON.stringify({name:"@deepseek-ai/dsh-system-prompt", version:"0.2.2-rc.5"}));
    await assert.rejects(commitPresetRestore(priorPlan, () => ({ok:true})), /changed.*package\.json/);
    assert.equal(fs.readFileSync(prompt, "utf8"), legacy);
    await assert.rejects(commitPresetRestore(await plan(), () => assert.fail()), /预检失败/);
    fs.writeFileSync(manifest, owner);
    if (version === "0.3.0-rc.5" || version.startsWith("0.4.")) {
      const {atomicWriteSync} = await import("../lib/atomic-files.js");
      const consumer = path.join(base, "dsh-agent-loop", "package.json");
      const before = fs.readFileSync(consumer);
      const priorStore = fs.readFileSync(store);
      const changeOwner = (file, bytes, ...args) => {
        atomicWriteSync(file, bytes, ...args);
        if (file === destination && bytes.toString() === original) fs.appendFileSync(consumer, " ");
      };
      await assert.rejects(commitPresetRestore(await plan(), () => assert.fail(), changeOwner), /changed.*package\.json/);
      assert.equal(fs.readFileSync(prompt, "utf8"), legacy);
      assert.deepEqual(fs.readFileSync(store), priorStore);
      assert.equal(fs.readFileSync(consumer, "utf8"), before + " ");
      fs.writeFileSync(consumer, before);
      for (const a of assemblies) for (const p of projections) {
        fs.writeFileSync(prompt, body(p.pattern, a.pattern));
        await check(["pending", "applied", "pending", "pending"]);
        assert.equal((await apply()).filter(row => row.status === "applied").length, 3);
        await check(ids.map(() => "applied"));
        for (const r of refinements.filter(r => a.replace.includes(r.pattern)))
          assert.equal(fs.readFileSync(prompt, "utf8"), body(p.replace, a.replace.replace(r.pattern, () => r.replace)));
      }
      for (const r of patch(58).replacements) {
        if (r === history) continue;
        fs.writeFileSync(store, originalStore + "\n" + r.pattern);
        await check(["applied", "pending", "applied", "applied"]);
        assert.equal((await apply()).find(row => row.patch_id === 58).status, "applied");
        await check(ids.map(() => "applied"));
        assert.ok(!fs.readFileSync(store, "utf8").includes(r.pattern));
      }
      for (const invalid of [body("unknown", assemble.pattern), legacy + eol + stock.pattern]) {
        fs.writeFileSync(prompt, invalid);
        await check(["unmatched", "applied", "unmatched", "unmatched"]);
        assert.equal((await apply()).filter(row => row.status === "failed").length, 3);
        assert.equal(fs.readFileSync(prompt, "utf8"), invalid);
      }
      fs.writeFileSync(prompt, legacy);
    }
    assert.equal(fs.readFileSync(prompt + ".dshpurge.bak", "utf8"), original);
    assert.equal((await apply()).filter(row => row.status === "applied").length, 1);
    assert.equal(fs.readFileSync(prompt, "utf8"), result);
    assert.ok((await apply()).every(row => row.status === "already"));
    assert.deepEqual((await revertAll(base, {verifyRestore:true})).errors, []);
    assert.equal(fs.readFileSync(prompt, "utf8"), original);
    assert.equal(fs.readFileSync(store, "utf8"), originalStore);
    for (const metadata of [
      JSON.stringify({ name: "@deepseek-ai/unrelated", version }),
      JSON.stringify({ name: "@deepseek-ai/dsh-system-prompt", version: "0.2.2-rc.5" }),
      "{",
    ]) {
      fs.writeFileSync(manifest, metadata);
      const result = await patchStatusDetail(base, [patch(55)], { dshHome: home, surface: "desktop" });
      assert.equal(result.status[55], "unmatched");
      assert.equal(result.files[55][0].path, manifest);
      assert.ok(result.files[55][0].error);
    }
  }
});

test("0.2.1 rewind marker drops sent messages on append", () => {
  const out = applyReplacementsToText(CONVERSATION_APPEND, patch(77));
  assert.equal(out.changed, true);
  assert.ok(out.text.includes("if (isRewindMarker(event)) {"));
  assert.ok(out.text.includes("return this.replaceWindow(entries, this.hasMore);"));
  assert.ok(out.text.includes("if (this.revised.size > 0) this.revised.clear();"));
  assert.equal(applyReplacementsToText(out.text, patch(77)).changed, false);
});

test("undo and chained patches declare their settle semantics", () => {
  assert.equal(patch(80).settleWhenAbsent, true);
  assert.equal(patch(88).chainedAfter, 87);
});

test("0.2.1 ask_user_question keeps the requested wait and caps only -1", () => {
  const src = "\t\tasync execute(args, exec) {\n\t\t\tconst timeout = validateTimeout(args.timeout ?? defaultTimeout);\n\t\t\tvalidateQuestionIds(args.questions);";
  const out = applyReplacementsToText(src, patch(89));
  assert.equal(out.changed, true);
  assert.ok(out.text.includes("args.timeout === -1 ? 300 : (args.timeout ?? defaultTimeout)"));
  assert.ok(!out.text.includes("const timeout = 1;"));
  assert.equal(applyReplacementsToText(out.text, patch(89)).changed, false);
});

// The responses path names its role variable `instructionRole`, not `role`.
// Pinning the real host text keeps the #57 anchor from silently drifting to a
// name no host version ever used — the failure mode is invisible because the
// patch is `optional`, so a miss still reports as applied.
const RESPONSES_INSTRUCTION_ROLE =
	'    const instructionRole = model.reasoning && compat?.supportsDeveloperRole !== false ? "developer" : "system";';

test("#57 responses anchor matches the real instructionRole line and gates on the gateway", () => {
  const out = applyReplacementsToText(RESPONSES_INSTRUCTION_ROLE, patch(57));
  assert.equal(out.changed, true);
  assert.ok(out.text.includes("const instructionRole = model.reasoning"));
  assert.ok(out.text.includes('model.api === "openai-codex-responses"'));
  assert.ok(out.text.includes("azure"));
  assert.ok(out.text.includes("// [dsh-purge] native Codex instruction role v2"));
  // The rewrite must keep the role variable name, or the host stops compiling.
  assert.ok(out.text.includes('? "developer" : "system";'));
  assert.equal(applyReplacementsToText(out.text, patch(57)).changed, false);
});

test("#57 responses anchor leaves the vendor-native decision intact", () => {
  const apply = (baseUrl) =>
    eval(
      `((model, compat) => ${applyReplacementsToText(RESPONSES_INSTRUCTION_ROLE, patch(57)).text
        .trim()
        .replace(/^const instructionRole = /, "")
        .replace(/;\s*(\/\/.*)?$/, "")})`,
    )({ reasoning: true, baseUrl }, undefined);
  assert.equal(apply("https://api.openai.com/v1"), "developer");
  assert.equal(apply("https://foo.azure.com"), "developer");
  assert.equal(apply("https://gateway.example.com/v1"), "system");
  assert.equal(apply("https://relay.example.net/v1"), "system");
  assert.equal(apply("https://api.openai.com.invalid/v1"), "system");
  assert.equal(apply("https://gateway.example/?to=azure.com"), "system");
});

// --- #57: real-host verification and legacy upgrade -------------------------
// Everything above uses a single pinned line. The bug this guards against was
// invisible precisely because nobody ran the patch against the real file, so
// this block reads the installed host when it is available and checks the
// whole-file rewrite, its syntax, and idempotency.
import { spawnSync } from "node:child_process";

const HOST_ROOTS = [
  process.env.PURGE_TEST_HOST,
  "/Applications/DeepSeek Harness.app/Contents/Resources/app/dsh/node_modules",
].filter(Boolean);

function responsesFile() {
  for (const root of HOST_ROOTS) {
    for (const base of [root, path.join(root, "@deepseek-ai")]) {
      const candidate = path.join(base, "@earendil-works/pi-ai/dist/api/openai-responses-shared.js");
      if (fs.existsSync(candidate)) return candidate;
      const direct = path.join(base, "pi-ai/dist/api/openai-responses-shared.js");
      if (fs.existsSync(direct)) return direct;
    }
  }
  return "";
}

function nodeCheck(source) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "purge-syntax-"));
  const file = path.join(dir, "probe.mjs");
  fs.writeFileSync(file, source);
  const result = spawnSync(process.execPath, ["--check", file], { encoding: "utf8" });
  fs.rmSync(dir, { recursive: true, force: true });
  return result;
}

test("#57 rewrites the real responses file, keeps it parseable, and is idempotent", () => {
  const file = responsesFile();
  if (!file) return; // host not installed on this machine: pinned-line tests still cover the shape
  const original = fs.readFileSync(file, "utf8");
  // The anchor must exist in the shipped file, not merely in our fixture.
  assert.ok(original.includes('const instructionRole = model.reasoning && compat?.supportsDeveloperRole !== false'));
  assert.equal(original.includes("const role = model.reasoning"), false);

  // The host may already be patched on a developer machine, so the assertion is
  // state-agnostic: either the rewrite happens now, or it happened in an earlier
  // apply and must be a no-op. Both states must stay parseable.
  const marked = original.includes("// [dsh-purge] native Codex instruction role v2");
  const once = applyReplacementsToText(original, patch(57));
  assert.equal(once.changed, !marked, marked ? "already patched host must be a no-op" : "unpatched host must be rewritten");
  assert.ok(once.text.includes("// [dsh-purge] native Codex instruction role v2"));
  assert.ok(once.text.includes("const instructionRole = model.reasoning"));
  assert.equal(nodeCheck(once.text).status, 0, "rewritten host file must still parse");
  assert.equal(applyReplacementsToText(once.text, patch(57)).changed, false, "a second apply must be a no-op");
});

test("#57 upgrades a file that still carries the old deepseek-only marker", () => {
  const legacy =
    '    const instructionRole = model.reasoning && compat?.supportsDeveloperRole !== false && !String(model.baseUrl || "").toLowerCase().includes("deepseek.com") ? "developer" : "system"; // [dsh-purge] deepseek.com keeps system role';
  const out = applyReplacementsToText(legacy, patch(57));
  assert.equal(out.changed, true);
  assert.ok(out.text.includes('model.api === "openai-codex-responses"'));
  assert.ok(out.text.includes("// [dsh-purge] native Codex instruction role v2"));
  assert.equal(out.text.includes("deepseek.com"), false);
  assert.equal(applyReplacementsToText(out.text, patch(57)).changed, false);
});

test("#57 covers both pi-ai paths that decide the developer role", () => {
  const files = patch(57).file;
  assert.deepEqual([...files].sort(), ["pi-ai-completions", "pi-ai-responses-shared"]);
});

// Run the real rc.5 method fragments, with observable host-service boundaries.
// Supplying a source directory additionally checks a pristine npm package.
test("rc.5 keeps complete persona, selected tools and required contexts; first-step prepare runs before assemble", async () => {
  const fs = await import("node:fs/promises");
  const vm = await import("node:vm");
  const path = await import("node:path");
  const fixture = JSON.parse(await fs.readFile(new URL("./fixtures/prompt-rc5-host.json", import.meta.url)));
  const input = process.env.PURGE_RC5_SOURCE;
  async function patched(fragment, pkg, id) {
    const original = input ? await fs.readFile(path.join(input, pkg, "lib/index.js"), "utf8") : fragment;
    assert.ok(original.includes(fragment));
    const result = applyReplacementsToText(original, patch(id));
    assert.ok(result.changed);
    assert.equal(applyReplacementsToText(result.text, patch(id)).changed, false);
    const part = applyReplacementsToText(fragment, patch(id)).text;
    assert.ok(result.text.includes(part));
    return part;
  }
  const tail = await patched(fixture.assembleTail, "dsh-system-prompt", 40);
  const prepare = await patched(fixture.preStep, "dsh-agent-loop", 74);
  const assemble = vm.runInNewContext('(async function(assembly, completeSection, runtimeContextSuppressed, contextByName) {' + tail + '})',
    {scopeTarget: () => null, scope: null, context: {}});
  const complete = {name:"user-persona", text:"User supplied text"};
  const extra = {name:"dsh-purge-test", text:"User supplied supplement"};
  const assembly = {sections:[{name:"other", text:"ordinary"}, complete, extra], tools:[{name:"read"}], contexts:[{name:"keep"}, {name:"drop"}]};
  const ctx = {waterfall: async (_target, _event, original) => original};
  const run = (persona, suppress) => assemble.call({ctx}, assembly, persona, suppress, new Map([["keep",{name:"keep",required:true}]]));
  assert.equal(await run(undefined, false), assembly);
  const result = await run(complete, true);
  assert.deepEqual(Array.from(result.sections), [complete, extra]);
  assert.deepEqual(Array.from(result.contexts), [assembly.contexts[0]]);
  assert.equal(result.tools, assembly.tools);
  ctx.waterfall = async () => { throw Error("provider failure"); };
  await assert.rejects(run(complete, false), /provider failure/);
  const events = [];
  const method = vm.runInNewContext('({' + prepare + '}).preStep', {
    __dshPurgePrepareAssemble: () => events.push("prepare"),
    assembleContextFor: () => ({}), renderContextSections: () => [], joinContextSections: () => "",
  });
  const agent = {phase:{kind:"running",abort:new AbortController()}, inbox:{claim:()=>[]},
    loopCtx:{systemPrompt:{assemble:async()=>{events.push("assemble");return assembly;}}},
    dispatch:{waterfall:async(_event,_args,next)=>next()},runtimeContext:{project:()=>undefined}};
  assert.equal((await method.call(agent,"next-turn",{turn:1})).assembly, assembly);
  assert.deepEqual(events, ["prepare","assemble"]);
});

// 权限/沙箱/审批补丁（含 #13 escalation widening）已整体移除：
// 其效果由 DSH 原生 danger-full-access + approval policy 完全达成，故不再有对应锚点测试。

test("0.2.2-rc.2 minified inspector client: #96 drops only the oversized tree frame", () => {
  const minified = 'if(!this.stateFits()){if(previous===void 0)this.state.delete(topic);else this.state.set(topic,previous);throw new Error(`inspector: source state exceeds the source-frame byte limit`)}this.enqueue(record)';
  const out = applyReplacementsToText(minified, patch(96));
  assert.equal(out.changed, true);
  assert.ok(out.text.includes('[dsh-purge] discard oversized Cordis tree'));
  assert.ok(out.text.includes('if(topic===`cordis/tree`)return;'));
  const again = applyReplacementsToText(out.text, patch(96));
  assert.equal(again.changed, false);
  assert.equal(again.hitMismatch, undefined);
});

test('#351 Codex uses the native adapter decision on pristine and v1.7.26 files', () => {
  const role = patch(57);
  const old = 'const instructionRole = model.reasoning && compat?.supportsDeveloperRole !== false && (String(model.baseUrl || "").toLowerCase().includes("api.openai.com") || String(model.baseUrl || "").toLowerCase().includes("azure.com")) ? "developer" : "system"; // [dsh-purge] developer role allowlist: openai/azure';
  const run = (code, model, compat) => Function('model','compat',code + '\nreturn instructionRole;')(model,compat);
  for (const input of [RESPONSES_INSTRUCTION_ROLE,old]) {
    const result = applyReplacementsToText(input,role);
    assert.ok(result.changed);
    for (const reasoning of [true,false]) for (const supportsDeveloperRole of [true,false,undefined]) {
      const model = {api:'openai-codex-responses',baseUrl:'https://chatgpt.com/backend-api',reasoning};
      const compat = {supportsDeveloperRole};
      assert.equal(run(result.text,model,compat), run(RESPONSES_INSTRUCTION_ROLE,model,compat));
    }
    assert.equal(applyReplacementsToText(result.text,role).changed,false);
  }
  const edited = old.replace('model.reasoning', 'ownerPreference');
  assert.equal(applyReplacementsToText(edited,role).text,edited);
});

test("0.3 complete presentation retains only active Purge additions and required contexts", () => {
  const code = [
    "\t\tif (completeSection !== void 0) presentation.sections = [completeSection];",
    "\t\tif (runtimeContextSuppressed) {",
    "          presentation.contexts = presentation.contexts.filter(c => c.required);",
    "        }",
  ].join("\n");
  const patched = applyReplacementsToText(code, patch(40));
  assert.ok(patched.changed);
  assert.equal(applyReplacementsToText(patched.text, patch(40)).changed, false);
  const run = new Function("presentation", "completeSection", "runtimeContextSuppressed", patched.text);
  const complete = {name:"book", text:"Summarize a book."};
  const custom = {name:"dsh-purge", text:"Write in French."};
  const sections = [complete, custom, {name:"dsh-purged", text:"unrelated"}, {name:"dsh-purge-empty", text:" "},
    {name:"dsh-purge-tail", text:"removed", retire:true}];
  const data = {sections, contexts:[{required:true}, {required:false}]};
  run(data, undefined, false);
  assert.equal(data.sections, sections);
  run(data, complete, true);
  assert.deepEqual(data.sections, [complete, custom]);
  assert.deepEqual(data.contexts, [{required:true}]);
});

test("0.3 projection rebuilds a changed owned prompt without duplicating retries, preserving cache on non-Purge deltas", () => {
  const code = [
    "\t\tif (retry && !state.needsRebuild) return [];",
    "\t\tconst admission = assembleSystemAdmission(state, sections);",
    "\t\tif (admission.kind === \"append\") return admission.messages;",
    "        return [admission.message];",
  ].join("\n");
  const patched = applyReplacementsToText(code, patch(55));
  assert.ok(patched.changed);
  assert.equal(patchApplied(patched.text, patch(55)), true);
  assert.equal(applyReplacementsToText(patched.text, patch(55)).changed, false);
  const run = new Function("state", "sections", "retry", "assembleSystemAdmission", patched.text);
  const ordinary = {name:"book", order:100, text:"Summarize."};
  const skill = {name:"skill-a", order:200, text:"Use tool A."};
  const custom = {name:"dsh-purge", order:10, text:"Write in French."};
  const state = {sections:[ordinary, custom], complete:false};
  const project = s => s.needsRebuild ? {kind:"rebuild",message:"replace"} : {kind:"append",messages:["delta"]};
  const unchanged = s => s.needsRebuild ? project(s) : {kind:"append",messages:[]};
  // Retry and unchanged turns stay silent.
  assert.deepEqual(run(state, state.sections, true, project), []);
  assert.deepEqual(run(state, state.sections, false, unchanged), []);
  // Owned section withdrawn/retired, text edited, order changed, or added triggers head rebuild.
  assert.deepEqual(run(state, [ordinary], false, unchanged), ["replace"]);
  assert.deepEqual(run(state, [ordinary, {...custom, kind:"retired"}], false, unchanged), ["replace"]);
  assert.deepEqual(run(state, [ordinary, {...custom, text:"New."}], false, project), ["replace"]);
  assert.deepEqual(run(state, [ordinary, {...custom, order:999}], false, project), ["replace"]);
  assert.deepEqual(run({sections:[ordinary], complete:false}, [ordinary, custom], false, project), ["replace"]);
  // Non-Purge section added or edited while dsh-purge is unchanged stays on native append delta (preserves KV cache).
  assert.deepEqual(run(state, [ordinary, skill, custom], false, project), ["delta"]);
  assert.deepEqual(run(state, [{...ordinary, text:"Updated."}, custom], false, project), ["delta"]);
  // Complete mode transition or complete-mode update with Purge active still rebuilds head.
  assert.deepEqual(run(state, [{...ordinary, complete:true}, custom], false, project), ["replace"]);
  assert.deepEqual(run({...state, complete:true}, [{...ordinary, text:"Updated.", complete:true}, custom], false, project), ["replace"]);
  // Ordinary sessions without Purge and explicit needsRebuild keep native behavior.
  assert.deepEqual(run({sections:[ordinary], complete:false}, [ordinary], false, project), ["delta"]);
  assert.deepEqual(run({...state, needsRebuild:true}, state.sections, true, project), ["replace"]);
  assert.equal(state.needsRebuild, undefined);

  // Hosts already patched by pre-1.9.8 #55 are detected via forbid and upgraded in place.
  const legacy55 = [
    "\t\tif (retry && !state.needsRebuild) return [];",
    "\t\tlet admission = assembleSystemAdmission(state, sections);",
    "\t\tconst ownsSection = s => /^dsh-purge(?:$|[-:])/u.test(s.name) && s.text?.trim();",
    "\t\tif (admission.kind === \"append\" && state.sections.length && (state.sections.some(ownsSection) || sections.some(ownsSection)) &&",
    "\t\t\t(admission.messages.length || state.sections.some(s => ownsSection(s) && !sections.some(next => next.name === s.name && ownsSection(next))))) {",
    "\t\t\tadmission = assembleSystemAdmission({ ...state, needsRebuild: true }, sections); // [dsh-purge] system prompt replaces the first node",
    "\t\t}",
    "\t\tif (admission.kind === \"append\") return admission.messages;",
    "        return [admission.message];",
  ].join("\n");
  assert.equal(patchApplied(legacy55, patch(55)), false);
  const upgraded = applyReplacementsToText(legacy55, patch(55));
  assert.equal(upgraded.changed, true);
  assert.equal(upgraded.text, patched.text);
  assert.equal(patchApplied(upgraded.text, patch(55)), true);
  assert.equal(applyReplacementsToText(upgraded.text, patch(55)).changed, false);
});

test("#388 applyPatches creates before-host-patches snapshot on real write and skips it on no-op re-apply", async (t) => {
  const { applyPatches } = await import("../lib/core.js");
  const root = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), "purge-lazy-snap-"));
  const home = path.join(root, "home");
  const base = path.join(root, "host", "@deepseek-ai");
  const profile = path.join(home, "profiles", "web");
  fs.mkdirSync(profile, { recursive: true });
  fs.writeFileSync(path.join(profile, "package.json"), "{}");
  const target = path.join(base, "dsh-skill-badge", "lib", "index.js");
  fs.mkdirSync(path.dirname(target), { recursive: true });
  const stock = 'Add the official “powered by dsh” badge to documents, pull requests, merge requests, and other content produced with DeepSeek Harness.';
  fs.writeFileSync(target, stock);
  const prevHome = process.env.DSH_HOME;
  process.env.DSH_HOME = home;
  t.after(() => {
    if (prevHome === undefined) delete process.env.DSH_HOME;
    else process.env.DSH_HOME = prevHome;
    fs.rmSync(root, { recursive: true, force: true });
  });
  const backupDir = path.join(home, "dsh-purge-community", "backups");
  const listBackups = () => (fs.existsSync(backupDir) ? fs.readdirSync(backupDir).filter((n) => !n.startsWith(".")) : []);

  const first = await applyPatches(base, [patch(94)], { surface: "web" });
  assert.equal(first[0].status, "applied");
  const afterFirst = listBackups();
  assert.equal(afterFirst.length, 1, "first real write must create a before-host-patches snapshot");

  const second = await applyPatches(base, [patch(94)], { surface: "web" });
  assert.equal(second[0].status, "already");
  assert.deepEqual(listBackups(), afterFirst, "no-op re-apply must not create a redundant snapshot");
});

test('#452 partial update of a nested npm pair is recoverable, incompatible pairs are not written', async t => {
  const {applyPatches, revertAll} = await import('../lib/core.js');
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'purge-pair-'));
  const previous = process.env.DSH_HOME;
  process.env.DSH_HOME = home;
  t.after(() => {
    if (previous === undefined) delete process.env.DSH_HOME; else process.env.DSH_HOME = previous;
    fs.rmSync(home, {recursive:true,force:true});
  });
  const base = path.join(home,'global/node_modules/@deepseek-ai');
  const profile = path.join(home,'profiles/web');
  fs.mkdirSync(profile,{recursive:true});
  fs.writeFileSync(path.join(profile,'package.json'),'{"name":"dsh-profile-web","private":true}');
  const pkg = path.join(base, 'dsh/node_modules/@deepseek-ai/dsh-subagent');
  const manifest = path.join(pkg, 'package.json');
  const files = ['lib/index.js', 'lib/types/child-agent.js'].map(f=>path.join(pkg,f));
  fs.mkdirSync(path.dirname(files[1]),{recursive:true});
  const selected = [patch(37)];
  const options = {surface:'web',dshHome:home};
  const check = () => patchStatusDetail(base,selected,options);
  const apply = async () => (await applyPatches(base,selected,options))[0];
  const setVersion = version => fs.writeFileSync(manifest, JSON.stringify({name:'@deepseek-ai/dsh-subagent',version}));
  setVersion('0.3.0-rc.2');
  const tail=' Messages from other agents begin with example. Keep this sentence and answer the human user in your reply.';
  const original = selected[0].replacements.map(({pattern},i)=>
    ('const SUBAGENT_DELEGATION_CONTEXT = '+(i?'':'"')+pattern+tail+(i?"'":'"')+';\n').replaceAll('\n','\r\n'));
  assert.equal(original.length,files.length);
  const reset = () => files.forEach((file,i)=>fs.writeFileSync(file, original[i]));
  for (const i of [0,1]) {
    reset();
    assert.equal((await check()).status[37],'pending');
    assert.equal((await apply()).applied,2);
    const other = fs.readFileSync(files[1-i]);
    fs.writeFileSync(files[i],original[i]);
    const state = await check();
    assert.equal(state.status[37],'partial');
    assert.equal(state.files[37].find(r=>r.path===files[i]).status,'pending');
    const retry = await apply();
    assert.equal(retry.applied,1);
    assert.equal(retry.already,1);
    assert.deepEqual(fs.readFileSync(files[1-i]),other);
    assert.ok(fs.readFileSync(files[i],'utf8').includes(tail));
    assert.equal((await check()).status[37],'applied');
    assert.equal((await apply()).status,'already');
    assert.deepEqual((await revertAll(base)).errors,[]);
    files.forEach((file,j)=>assert.equal(fs.readFileSync(file,'utf8'),original[j]));
  }
  reset();
  setVersion('0.3.0-rc.1');
  assert.equal((await check()).status[37],'pending');
  reset();
  setVersion('0.3.0-rc.3');
  assert.equal((await check()).status[37],'pending');
  assert.equal((await apply()).applied,2);
  assert.ok(files.every(file=>fs.readFileSync(file,'utf8').includes('[dsh-purge] subagent scope lock neutralized')));
  assert.equal((await check()).status[37],'applied');
  assert.deepEqual((await revertAll(base)).errors,[]);
  reset();
  setVersion('0.3.0-rc.1');
  const flat = path.join(base,'dsh-subagent');
  fs.cpSync(pkg,flat,{recursive:true});
  setVersion('0.3.0-rc.2');
  assert.equal((await check()).status[37],'unmatched');
  assert.equal((await apply()).status,'failed');
  assert.equal(fs.readFileSync(files[0],'utf8'),original[0]);
  assert.equal(fs.readFileSync(path.join(flat,'lib/index.js'),'utf8'),original[0]);
  fs.rmSync(flat,{recursive:true});
  setVersion('0.3.0-rc.2');
  fs.cpSync(pkg,flat,{recursive:true});
  fs.writeFileSync(path.join(flat,'package.json'),JSON.stringify({name:'@deepseek-ai/dsh-subagent',version:'0.3.0-rc.3'}));
  assert.equal((await check()).status[37],'unmatched');
  assert.equal((await apply()).status,'failed');
  assert.equal(fs.readFileSync(files[0],'utf8'),original[0]);
  assert.equal(fs.readFileSync(path.join(flat,'lib/index.js'),'utf8'),original[0]);
  fs.rmSync(flat,{recursive:true});
  for (const fault of ['missing','drift','duplicate','version','unreadable']) {
    reset();
    setVersion('0.3.0-rc.2');
    if (fault==='missing') fs.unlinkSync(files[1]);
    if (fault==='drift') fs.writeFileSync(files[1],original[1].replace(tail, ' unknown'));
    if (fault==='duplicate') fs.appendFileSync(files[1], original[1]);
    if (fault==='version') setVersion('0.3.0-rc.5');
    if (fault==='unreadable') { fs.unlinkSync(files[1]); fs.mkdirSync(files[1]); }
    const checkResult=await check();
    assert.equal(checkResult.status[37],'unmatched',fault);
    assert.equal(checkResult.files[37][0].path, fault==='version'?manifest:files[1]);
    assert.equal((await apply()).status,'failed',fault);
    assert.equal(fs.readFileSync(files[0],'utf8'),original[0]);
    if (fault==='unreadable') fs.rmdirSync(files[1]);
  }
  // Probed 0.4.x builds must verify both exact attribution suffixes and sibling dsh-agent-loop version.
  const probedTails = [
    ' Messages from other agents begin with \\"Agent <name> sent a message:\\". Other user messages come from the human user, who reads this conversation directly. You can still message other agents to coordinate, but answer the human user in your reply."',
    " Messages from other agents begin with '\n    + '\"Agent <name> sent a message:\". Other user messages come from the human user, who reads this conversation '\n    + 'directly. You can still message other agents to coordinate, but answer the human user in your reply.'",
  ];
  const probed = selected[0].replacements.map(({pattern}, i) =>
    ('const SUBAGENT_DELEGATION_CONTEXT = ' + (i ? '' : '"') + pattern + probedTails[i] + ';\n').replaceAll('\n', '\r\n'));
  const loopManifest = path.join(pkg, '../dsh-agent-loop/package.json');
  fs.mkdirSync(path.dirname(loopManifest), {recursive: true});
  const writeProbed = () => files.forEach((file, i) => fs.writeFileSync(file, probed[i]));
  for (const version of ['0.3.0-rc.5', '0.4.0-rc.1', '0.4.0-rc.2', '0.4.1-alpha.1']) {
    writeProbed();
    setVersion(version);
    fs.writeFileSync(loopManifest, JSON.stringify({name: '@deepseek-ai/dsh-agent-loop', version}));
    assert.equal((await check()).status[37], 'pending', version);
    assert.equal((await apply()).applied, 2, version);
    assert.equal((await check()).status[37], 'applied', version);
    assert.equal((await apply()).status, 'already', version);
    assert.deepEqual((await revertAll(base)).errors, [], version);
    files.forEach((file, i) => assert.equal(fs.readFileSync(file, 'utf8'), probed[i], version));
  }
  // Sibling version drift and attribution suffix tampering are still blocked on probed builds.
  writeProbed();
  setVersion('0.4.0-rc.2');
  fs.writeFileSync(loopManifest, JSON.stringify({name: '@deepseek-ai/dsh-agent-loop', version: '0.4.0-rc.1'}));
  assert.equal((await check()).status[37], 'unmatched');
  assert.equal((await apply()).status, 'failed');
  fs.writeFileSync(loopManifest, JSON.stringify({name: '@deepseek-ai/dsh-agent-loop', version: '0.4.0-rc.2'}));
  fs.writeFileSync(files[0], probed[0].replace('conversation directly', 'conversation altered'));
  assert.equal((await check()).status[37], 'unmatched');
  assert.equal((await apply()).status, 'failed');
});

test("#63 plan-mode neutralization also patches dsh-sdk-preset preset files", async (t) => {
  const { applyPatches } = await import("../lib/core.js");
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "purge-plan-sdk-"));
  const aiBase = path.join(root, "node_modules", "@deepseek-ai");
  const home = path.join(root, "home");
  fs.mkdirSync(home, { recursive: true });
  const prev = process.env.DSH_HOME;
  process.env.DSH_HOME = home;
  t.after(() => {
    if (prev === undefined) delete process.env.DSH_HOME;
    else process.env.DSH_HOME = prev;
    fs.rmSync(root, { recursive: true, force: true });
  });
  const planPatch = patch(63);
  const source = planPatch.replacements.map((item) => item.pattern).join("\n") + "\n";
  const files = ["dsh-web-app", "dsh-sdk-preset"].map((pkg) => {
    const file = path.join(aiBase, pkg, "presets", "ptc.patch.yml");
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, source);
    return file;
  });
  const targets = targetFiles(aiBase, home)["preset-ptc"];
  const list = Array.isArray(targets) ? targets : [targets];
  assert.ok(list.includes(files[1]), "preset-ptc must include the sdk-preset file");
  const report = await applyPatches(aiBase, [planPatch], { dshHome: home, surface: "desktop", extraPatches: [] });
  assert.equal(report[0].status, "applied");
  for (const file of files) {
    const text = fs.readFileSync(file, "utf8");
    assert.match(text, /plan-mode soft block removed/);
    assert.doesNotMatch(text, /A user's conversational agreement/);
  }
});
