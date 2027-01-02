// dsh-go 手机本机引擎（DSH App）的宿主锚点回归。
// 只验证补丁文本匹配与产物可编译，不执行宿主、不读用户配置、不改权限。
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { ALL_PATCHES } from "../lib/patches/index.mjs";
import { applyReplacementsToText } from "../lib/core/verify.mjs";
import { patchApplied } from "../lib/core/shared.mjs";
import {
  nativeSteeringRestored,
  NATIVE_QUEUE_GUARD,
  ANDROID_QUEUE_GUARD,
  NATIVE_QUEUE_CASE,
  HOST_QUEUE_CASE_GATED,
  OLD_QUEUE_CASE_GATED,
} from "../lib/steering.js";

const steering = ALL_PATCHES.find((x) => x.id === 90);
const prestep = ALL_PATCHES.find((x) => x.id === 74);
const rc2 = JSON.parse(
  fs.readFileSync(new URL("./fixtures/steering-rc2.json", import.meta.url), "utf8"),
);
const loopFixture = JSON.parse(
  fs.readFileSync(
    new URL("./fixtures/agent-loop-022-native.json", import.meta.url),
    "utf8",
  ),
);

// DSH App 在 updateQueue 的 case "steer" 前插入的生命周期闸门。
const GATE =
  '\t\t\t\tthis.ctx.get("sessionPersistence")?.dshGoDeletion?.assertAdmit(agent.id);\n';

test("#90: dsh-go gated native branch settles without rewriting it", () => {
  const controller = rc2.controller.replace(NATIVE_QUEUE_CASE, HOST_QUEUE_CASE_GATED);
  assert.equal(nativeSteeringRestored(controller), true);
  const result = applyReplacementsToText(controller, steering);
  assert.equal(result.changed, false, "already-native code must not be rewritten");
  assert.equal(patchApplied(result.text, steering), true);
});

const marker =
  "\t\t// [dsh-android: steer] keep next-step\n\t\t// Running turns only.\n";
const mobile = rc2.controller.replace(
  NATIVE_QUEUE_GUARD,
  marker + ANDROID_QUEUE_GUARD,
);

test("#90: DSH Mobile keeps native steering, including CRLF and the dsh-go gate", () => {
  assert.notEqual(mobile, rc2.controller);
  for (const controller of [
    mobile,
    mobile
      .replace(NATIVE_QUEUE_CASE, HOST_QUEUE_CASE_GATED)
      .replace(/\n/g, "\r\n"),
  ]) {
    assert.equal(patchApplied(controller, steering), true);
    assert.deepEqual(applyReplacementsToText(controller, steering), {
      text: controller,
      changed: false,
    });
  }
});

test("#90: a detached marker, commented guard or unrelated method cannot certify Android steering", () => {
  const unmarked = mobile.replace(marker, "");
  for (const controller of [
    unmarked,
    unmarked + "\n" + marker,
    mobile.replace(ANDROID_QUEUE_GUARD, "//" + ANDROID_QUEUE_GUARD),
    mobile.replace(ANDROID_QUEUE_GUARD, "/*\n" + ANDROID_QUEUE_GUARD + "\n*/"),
    mobile.replace(ANDROID_QUEUE_GUARD, "") +
      "\nfunction other() {\n" +
      marker +
      ANDROID_QUEUE_GUARD +
      "\n}",
    mobile.replace(NATIVE_QUEUE_CASE, "") + "\n" + NATIVE_QUEUE_CASE,
  ]) {
    assert.equal(nativeSteeringRestored(controller), false);
    assert.equal(
      applyReplacementsToText(controller, steering).text,
      controller,
    );
  }
});

test("#90: dsh-go gated #86 residue migrates back to the native branch", () => {
  const gated86 = rc2.controller.replace(NATIVE_QUEUE_CASE, OLD_QUEUE_CASE_GATED);
  assert.equal(nativeSteeringRestored(gated86), false);
  const result = applyReplacementsToText(gated86, steering);
  assert.equal(result.changed, true);
  assert.equal(
    result.text.replace("// [dsh-purge] native steering restored (#90)\n", ""),
    rc2.controller.replace(NATIVE_QUEUE_CASE, HOST_QUEUE_CASE_GATED),
  );
  assert.equal(nativeSteeringRestored(result.text), true);
  assert.equal(applyReplacementsToText(result.text, steering).changed, false);
});

test("#90: gated migration keeps CRLF and stays a no-op on repeat", () => {
  const crlf = rc2.controller
    .replace(NATIVE_QUEUE_CASE, OLD_QUEUE_CASE_GATED)
    .replace(/\n/g, "\r\n");
  const result = applyReplacementsToText(crlf, steering);
  assert.ok(!/(?<!\r)\n/.test(result.text));
  assert.equal(nativeSteeringRestored(result.text), true);
  assert.equal(applyReplacementsToText(result.text, steering).changed, false);
});

test("#90: a gate on an unknown branch is still reported, not settled", () => {
  const unknown = rc2.controller
    .replace(NATIVE_QUEUE_CASE, HOST_QUEUE_CASE_GATED)
    .replace("agent.steer(message);", "agent.customSteer(message);");
  assert.equal(nativeSteeringRestored(unknown), false);
  assert.equal(steering.strictFiles, true);
});

test("#74: dsh-go recall seam is claimed and yields compilable preStep", () => {
  const native = loopFixture.preStep;
  const gated = native.replace(
    "\t\tconst claimed = this.inbox.claim(target, position.turn);\n\t\tconst selection = this.model.current();",
    "\t\tconst claimed = this.inbox.claim(target, position.turn);\n" +
      "\t\tconst recall = await dshGoRecall.prepare(this.loopCtx, this, position, claimed, signal);\n" +
      "\t\tconst selection = this.model.current();",
  );
  assert.notEqual(gated, native, "fixture must actually contain the recall seam");
  const result = applyReplacementsToText(gated, prestep);
  assert.equal(result.changed, true);
  assert.ok(patchApplied(result.text, prestep));
  assert.doesNotThrow(() => new vm.Script(`({${result.text}})`));
  // 钩子必须落在 recall 之后、model.current() 之前，且只出现一次。
  const hook = result.text.indexOf("__dshPurgePrepareAssemble");
  assert.ok(hook > result.text.indexOf("dshGoRecall.prepare"));
  assert.ok(hook < result.text.indexOf("const selection = this.model.current();"));
  assert.equal(result.text.split("__dshPurgePrepareAssemble").length, 2);
  assert.equal(applyReplacementsToText(result.text, prestep).changed, false);
});

test("#74: hosts without the recall seam keep migrating unchanged", () => {
  const result = applyReplacementsToText(loopFixture.preStep, prestep);
  assert.equal(result.changed, true);
  assert.ok(patchApplied(result.text, prestep));
  assert.ok(!result.text.includes("dshGoRecall"));
  assert.doesNotThrow(() => new vm.Script(`({${result.text}})`));
});

// #424, dsh-go 1.9.0-run.1. A reanchor of the three-line variant can
// otherwise silently drop the declaration still used in inbox.settle().
const recallWithIds = [
  "\t\tconst claimed = this.inbox.claim(target, position.turn);",
  "\t\tconst claimedIds = claimed.map((message) => message.id);",
  "\t\tconst recall = await dshGoRecall.prepare(this.loopCtx, this, position, claimed, signal);",
  "\t\tconst selection = this.model.current();",
].join("\n");

test("#74: dsh-go preserves claimedIds, inserting only the four hook lines after recall", () => {
  for (const eol of ["\n", "\r\n"]) {
    const native = ("async function prepare() {\n" + recallWithIds
      + "\n\t\tthis.inbox.settle(claimedIds);\n}").replaceAll("\n", eol);
    const result = applyReplacementsToText(native, prestep);
    assert.equal(result.changed, true);
    assert.doesNotThrow(() => new vm.Script(result.text));
    const lines = result.text.split(eol);
    const hook = lines.splice(4, 4).join(eol);
    assert.match(hook, /__dshPurgePrepareAssemble/);
    assert.match(hook, /dshPurgePrepare\(this\.loopCtx\)/);
    assert.equal(lines.join(eol), native);
    assert.equal(applyReplacementsToText(result.text, prestep).changed, false);
  }
});

test("#74: reject stale reanchors and report unrecognized dsh-go layouts", async t => {
  const { default: os } = await import("node:os");
  const { default: path } = await import("node:path");
  const { applyPatches, summarizeApplyReport } = await import("../lib/core.js");
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "purge-claimed-ids-"));
  const oldHome = process.env.DSH_HOME;
  process.env.DSH_HOME = home;
  t.after(() => {
    if (oldHome === undefined) delete process.env.DSH_HOME;
    else process.env.DSH_HOME = oldHome;
    fs.rmSync(home, { recursive: true, force: true });
  });
  const base = path.join(home, "node_modules", "@deepseek-ai");
  const file = path.join(base, "dsh-agent-loop", "lib", "index.js");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const replacements = [...prestep.replacements];
  replacements[2] = { ...replacements[2], pattern: recallWithIds };
  for (const [patch, native, status] of [
    [{ ...prestep, replacements }, recallWithIds, "unsafe_replacement:claimedIds"],
    [prestep, recallWithIds.replace("prepare(", "prepareV2("), "pattern_not_found"],
  ]) {
    fs.writeFileSync(file, native);
    const report = await applyPatches(base, [patch], { dshHome: home, surface: "web", extraPatches: [] });
    const { failed } = summarizeApplyReport(report, [patch]);
    assert.equal(failed[0]?.status, status);
    assert.equal(failed[0]?.path, file);
    assert.equal(fs.readFileSync(file, "utf8"), native);
  }
});

test("#90 reports both controller and loop evidence in either direction", async t => {
  const { mkdtempSync, mkdirSync, writeFileSync, rmSync } = fs;
  const { default: os } = await import("node:os");
  const { default: path } = await import("node:path");
  const { patchStatusDetail, applyPatches } = await import("../lib/core.js");
  const { summarizeApplyReport } = await import("../lib/core/verify.mjs");
  const root = mkdtempSync(path.join(os.tmpdir(),"purge-mobile-anchors-"));
  const home = path.join(root, "profile");
  mkdirSync(home);
  const ai = path.join(root, "host", "node_modules", "@deepseek-ai");
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const oldHome = process.env.DSH_HOME;
  process.env.DSH_HOME = home;
  t.after(() => { if (oldHome === undefined) delete process.env.DSH_HOME; else process.env.DSH_HOME = oldHome; });
  const files = ["dsh-api-session-controller","dsh-agent-loop"].map(pkg => path.join(ai,pkg,"lib","index.js"));
  const native = [rc2.controller.replace(NATIVE_QUEUE_CASE,HOST_QUEUE_CASE_GATED),rc2.agentMethods];
  const opts = {dshHome:home, surface:"web", extraPatches:[]};
  for (const file of files) mkdirSync(path.dirname(file),{recursive:true});
  for (const side of [0,1]) {
    for (const missing of [false,true]) {
      files.forEach((file,i) => writeFileSync(file, i === side ? "// unknown layout" : native[i]));
      if (missing) rmSync(files[side]);
      const read = await patchStatusDetail(ai,[steering],opts);
      assert.equal(read.status[90],"partial");
      const report = await applyPatches(ai,[steering],opts);
      assert.equal(summarizeApplyReport(report,[steering]).failed.length,1);
    }
  }
  files.forEach((file,i) => writeFileSync(file,native[i]));
  assert.equal((await patchStatusDetail(ai,[steering],opts)).status[90],"applied");
  assert.equal(summarizeApplyReport(await applyPatches(ai,[steering],opts),[steering]).failed.length,0);
});

// #741, dsh-go 2.4.0 (runtime r17, DSH 0.3.0-rc.2): dsh-go's system-prompt
// patch now normalizes section orders through `effective` and no longer has
// the old completeSection assignment / presentation block. These excerpts are
// byte-for-byte from the pinned runtime source (sha256 520f2357…521c).
const DSH_GO_240_ASSEMBLE = [
  "\t\tconst transformed = await this.ctx.waterfall(scopeTarget(this, scope), \"system-prompt/assemble\", assembly, context, () => Promise.resolve(assembly));",
  "\t\tconst effective = completeSection === void 0 ? [...transformed.sections] : [completeSection];",
  "\t\tif (session !== void 0) {",
  "\t\t\tfor (const [index, section] of effective.entries()) {",
  "\t\t\t\tif (section.order !== void 0 && !Object.is(section.order, -0)) continue;",
  "\t\t\t\tconst order = section.order ?? sectionByName.get(section.name)?.order;",
  "\t\t\t\teffective[index] = { ...section, order: order || 0 };",
  "\t\t\t}",
  "\t\t}",
  "\t\tconst presentation = {",
  "\t\t\t...transformed,",
  "\t\t\tsections: effective.sort(comparePromptSections)",
  "\t\t};",
].join("\n");

test("#741: dsh-go 2.4.0 effective-section layout keeps complete inject and applies strict repair", async () => {
  const p40 = ALL_PATCHES.find(p => p.id === 40);
  const p87 = ALL_PATCHES.find(p => p.id === 87);
  const p88 = ALL_PATCHES.find(p => p.id === 88);
  let text = DSH_GO_240_ASSEMBLE;
  for (const p of [p40, p87, p88]) {
    const r = applyReplacementsToText(text, p);
    assert.equal(r.changed, true, `#${p.id} must apply`);
    assert.equal(applyReplacementsToText(r.text, p).changed, false, `#${p.id} idempotent`);
    assert.equal(patchApplied(r.text, p), true, `#${p.id} marker`);
    text = r.text;
  }
  assert.match(text, /completeSection, \.\.\.transformed\.sections\.filter/);
  assert.match(text, /dshPurgeRepair\(effective, true\) \/\* \[dsh-purge-88\] \*\//);
  assert.doesNotThrow(() => new vm.Script(`(async function() {\n${text}\n})`));

  const calls = [];
  const context = {};
  const repair = { name: "dsh-purge-restored", text: "restored inject", order: undefined };
  const sandbox = {
    scopeTarget: () => null,
    scope: null,
    __dshPurgeHungPrompt: {
      captureSections: (ctx, sections) => {
        calls.push(["capture", ctx, sections.length]);
        return (current, strict) => {
          calls.push(["repair", strict]);
          return [...current, repair];
        };
      },
    },
    sectionByName: new Map([["dsh-purge-restored", { name: "dsh-purge-restored", order: 7 }]]),
    comparePromptSections: (a, b) => (a.order || 0) - (b.order || 0),
  };
  const assemble = vm.runInNewContext(
    `(async function(assembly, completeSection, runtimeContextSuppressed, contextByName, session, sectionByName, context, sections) {\n${text}\nreturn presentation;\n})`,
    sandbox,
  );
  const complete = { name: "book", order: 20, text: "Complete prompt" };
  const transformed = {
    sections: [
      { name: "ordinary", order: 30, text: "ordinary" },
      complete,
      { name: "dsh-purge", order: 10, text: "Inject" },
      { name: "dsh-purge-tail", order: 90, text: "Tail" },
      { name: "dsh-purge-empty", order: 5, text: " " },
      { name: "dsh-purge-retired", order: 6, text: "retired", retire: true },
    ],
    tools: [{ name: "read" }],
  };
  const self = { ctx: { waterfall: async () => ({ ...transformed }) } };
  const result = await assemble.call(self, transformed, complete, false, new Map(), {}, sandbox.sectionByName, context, transformed.sections);
  assert.deepEqual(Array.from(result.sections, s => s.name), ["dsh-purge-restored", "dsh-purge", "book", "dsh-purge-tail"]);
  assert.equal(result.sections.find(s => s.name === "dsh-purge-restored").order, 7);
  assert.deepEqual(calls, [["capture", context, 6], ["repair", true]]);
  assert.equal(result.tools, transformed.tools);

  calls.length = 0;
  const plain = await assemble.call(self, transformed, undefined, false, new Map(), {}, sandbox.sectionByName, context, transformed.sections);
  assert.deepEqual(Array.from(plain.sections, s => s.name), ["dsh-purge-empty", "dsh-purge-retired", "dsh-purge-restored", "dsh-purge", "book", "ordinary", "dsh-purge-tail"]);
  assert.equal(calls.filter(c => c[0] === "repair" && c[1] === true).length, 1);
});

