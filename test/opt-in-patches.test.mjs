// #18/#19 shipped upstream but they remove context protection rather than a gate,
// so this fork keeps them off by default and only writes them when explicitly enabled.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  ALL_PATCHES,
  applyPatches,
  backupAll,
  revertAll,
  patchEnabled,
  patchStatus,
  patchStatusReady,
  summarizeApplyReport,
} from "../lib/core.js";
import { writeTuning, readTuning } from "../lib/tuning.js";
import { tallyPatchStatus } from "../lib/selfcheck.js";
import { removeTreeNoFollowSync } from "../lib/remove-tree.js";
import { incompleteApplyDetail } from "../packages/purge-panel/src/shared/apply-result.js";

const REPEAT_SOURCE = [
  '\tctx.on("tools/post-execute", async (exec, _result, next) => {',
  '\t\tconst reminder = observe(exec);',
  '\t\tconst downstream = await next();',
  '\t\tif (!reminder) return downstream;',
  '\t\treturn { ...downstream, additionalContexts: prependContext(reminder, downstream.additionalContexts) };',
  '\t});',
].join("\n");

function fixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "purge-optin-"));
  const app = path.join(root, "app");
  const host = path.join(app, "node_modules/@deepseek-ai");
  const home = path.join(root, "home");
  const dir = path.join(host, "dsh-repeat-tool-reminder/lib");
  fs.mkdirSync(dir, { recursive: true });
  fs.mkdirSync(home, { recursive: true });
  // 用真实锚点原文当测试夹具：补丁只认这一整段。
  fs.writeFileSync(path.join(dir, "index.js"), `${ALL_PATCHES.find((p) => p.id === 18).replacements[0].pattern}\n`);
  return { root, host, home, close: () => removeTreeNoFollowSync(root) };
}

const patch18 = ALL_PATCHES.find((p) => p.id === 18);

const PRUNER_040_SOURCE = [
  "\tpruneContent(blocks, limits) {",
  "\t\tconst config = limits === void 0 ? this.config : resolveConfig(limits);",
  "\t\tconst totalChars = this.measureContent(blocks);",
  "\t\tif (totalChars <= config.thresholdChars) return null;",
  "\t\treturn blocks;",
  "\t}",
  "",
].join("\n");

test("#18/#19 are opt-in and off by default", () => {
  assert.equal(patch18.disabledByDefault, true);
  assert.equal(ALL_PATCHES.find((p) => p.id === 19).disabledByDefault, true);
  assert.equal(patchEnabled(patch18, []), false);
  assert.equal(patchEnabled(patch18, [18]), true);
});

test("disabled patches report disabled and are not written", async () => {
  const f = fixture();
  try {
    const opts = { dshHome: f.home, surface: "desktop", extraPatches: [] };
    const report = await applyPatches(f.host, [patch18], opts);
    assert.equal(report[0].status, "disabled");
    assert.equal(
      fs.readFileSync(path.join(f.host, "dsh-repeat-tool-reminder/lib/index.js"), "utf8"),
      `${patch18.replacements[0].pattern}\n`,
    );

    const status = await patchStatus(f.host, [patch18], opts);
    assert.equal(status[18], "disabled");
    assert.equal(patchStatusReady("disabled", patch18), true, "an intentional off switch is not a failure");
    assert.equal(tallyPatchStatus(status, [patch18]).disabled, 1);
    assert.equal(tallyPatchStatus(status, [patch18]).not_applicable, 1);
  } finally {
    f.close();
  }
});

test("an opt-in patch left off is soft in the apply summary, not a failure", async () => {
  const f = fixture();
  try {
    const opts = { dshHome: f.home, surface: "desktop", extraPatches: [] };
    const report = await applyPatches(f.host, [patch18], opts);
    assert.equal(report[0].status, "disabled");
    const summary = summarizeApplyReport(report, [patch18]);
    // 面板红字只看 failed：默认关闭的 #18/#19 不能把整次应用标成「N 项处理失败」。
    assert.deepEqual(summary.failed.map((r) => r.patch_id), []);
    assert.deepEqual(summary.soft.map((r) => r.patch_id), [18]);

    // 同口径检查：真失败不能被这一行顺手静音。
    for (const status of ["write_failed", "EACCES: permission denied"]) {
      assert.deepEqual(
        summarizeApplyReport([{ patch_id: 18, status }], [patch18]).failed.map((r) => r.patch_id),
        [18],
        `${status} must stay a failure`,
      );
    }
  } finally {
    f.close();
  }
});

test("disabled selections do not hide mixed real errors or UI failure details", async () => {
  const f = fixture();
  try {
    const patches = ALL_PATCHES.filter((p) => [18, 19].includes(p.id));
    const report = await applyPatches(f.host, patches, {
      dshHome: f.home, surface: "desktop", extraPatches: [],
    });
    assert.deepEqual(report.map((r) => r.status), ["disabled", "disabled"]);
    const source = path.join(f.host, "dsh-repeat-tool-reminder/lib/index.js");
    assert.equal(fs.readFileSync(source, "utf8"), `${patch18.replacements[0].pattern}\n`);
    assert.equal(fs.existsSync(source + ".dshpurge.bak"), false);
    assert.equal(summarizeApplyReport(report, patches).failed.length, 0);

    const errors = ["write_failed", "EACCES: permission denied", "pattern_not_found", "hit_mismatch:1!=2", "partial", "unreadable", "unexpected_status"];
    for (const status of errors) {
      const summary = summarizeApplyReport([...report, {patch_id: 999, status}], [...patches, {id: 999, strictFiles: true}]);
      assert.deepEqual(summary.failed, [{patch_id: 999, status}]);
      assert.equal(summary.soft.length, 2);
      const text = incompleteApplyDetail({failed: summary.failed.length, failed_items: summary.failed.map((r) => ({id: r.patch_id}))},
        (key, values = {}) => `${key}:${values.failed || ""}:${values.ids || ""}`);
      assert.equal(text, "restart.incomplete.patches:1:999");
    }
  } finally {
    f.close();
  }
});

test("enabling writes the patch and flips the status to applied", async () => {
  const f = fixture();
  try {
    const opts = { dshHome: f.home, surface: "desktop", extraPatches: [18] };
    const report = await applyPatches(f.host, [patch18], opts);
    assert.equal(report[0].status, "applied");
    const text = fs.readFileSync(path.join(f.host, "dsh-repeat-tool-reminder/lib/index.js"), "utf8");
    assert.ok(text.includes("[dsh-purge] repeat-tool-reminder disabled"));
    const status = await patchStatus(f.host, [patch18], opts);
    assert.equal(status[18], "applied");
  } finally {
    f.close();
  }
});

test("#19 disables both legacy and 0.4.0-alpha.1 pruneContent shapes", async () => {
  const patch19 = ALL_PATCHES.find((p) => p.id === 19);
  for (const [label, source] of [
    ["legacy", `${patch19.replacements[0].pattern}\n\t}\n`],
    ["0.4.0-alpha.1", PRUNER_040_SOURCE],
  ]) {
    const f = fixture();
    try {
      const dir = path.join(f.host, "dsh-compaction-tool-result-pruner", "lib");
      fs.mkdirSync(dir, { recursive: true });
      const fp = path.join(dir, "index.js");
      fs.writeFileSync(fp, source);
      const opts = { dshHome: f.home, surface: "desktop", extraPatches: [19] };

      const report = await applyPatches(f.host, [patch19], opts);
      assert.equal(report[0].status, "applied", label);
      const patched = fs.readFileSync(fp, "utf8");
      assert.match(patched, /\[dsh-purge\] tool-result pruning disabled/, label);
      assert.doesNotMatch(patched, /resolveConfig\(limits\)/, label);
      assert.equal((await patchStatus(f.host, [patch19], opts))[19], "applied", label);
      assert.equal((await applyPatches(f.host, [patch19], opts))[0].status, "already", label);

      assert.deepEqual((await revertAll(f.host, opts)).errors, [], label);
      assert.equal(fs.readFileSync(fp, "utf8"), source, label);
    } finally {
      f.close();
    }
  }
});

test("tuning round-trips the opt-in list and drops junk", () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "purge-tuning-"));
  try {
    writeTuning({ extraPatches: [19, 18, 18, "x", -1] }, home);
    assert.deepEqual(readTuning(home).extraPatches, [18, 19]);
  } finally {
    removeTreeNoFollowSync(home);
  }
});

test("#251 rc.3 requires the matching post-execute and pre-step registrations together", async () => {
  const f = fixture();
  try {
    const opts = { dshHome: f.home, surface: "desktop", extraPatches: [18] };
    const fp = path.join(f.host, "dsh-repeat-tool-reminder/lib/index.js");
    const source = patch18.replacements[1].pattern;
    assert.ok(!source.includes('downstream.kind === "block"'));
    const partial = source.slice(0, source.indexOf('\tctx.on("agent/pre-step"'));
    fs.writeFileSync(fp, partial);
    await applyPatches(f.host, [patch18], opts);
    assert.equal(fs.readFileSync(fp, "utf8"), partial);
    assert.equal((await patchStatus(f.host, [patch18], opts))[18], "drifted");
    fs.writeFileSync(fp, source.replaceAll("\n", "\r\n"));
    assert.equal((await applyPatches(f.host, [patch18], opts))[0].status, "applied");
    assert.equal((await applyPatches(f.host, [patch18], opts))[0].status, "already");
    assert.equal((await patchStatus(f.host, [patch18], opts))[18], "applied");
    fs.appendFileSync(fp, '\nctx.on("agent/pre-step", different);');
    assert.equal((await patchStatus(f.host, [patch18], opts))[18], "drifted");
  } finally {
    f.close();
  }
});

test("#252 verify a markerless deletion against the original file on repeated apply", async () => {
  const f = fixture();
  try {
    const patch = ALL_PATCHES.find(p => p.id === 54);
    const opts = { dshHome: f.home, surface: "web" };
    const dir = path.join(f.host, "dsh-deliverable-file-references/lib");
    fs.mkdirSync(dir, { recursive: true });
    const fp = path.join(dir, "index.js");
    const bak = fp + ".dshpurge.bak";
    const status = async () => (await patchStatus(f.host, [patch], opts))[54];
    const original = 'const prompt = "Head.' + patch.replacements[0].pattern + ' Tail.";\r\n';
    fs.writeFileSync(fp, original);
    fs.writeFileSync(bak, original);
    assert.equal(await status(), "pending");
    assert.equal((await applyPatches(f.host, [patch], opts))[0].status, "applied");
    assert.equal(await status(), "applied");
    assert.equal((await applyPatches(f.host, [patch], opts))[0].status, "already");
    assert.equal(fs.readFileSync(bak, "utf8"), original);
    fs.appendFileSync(fp, "// other change\r\n");
    assert.equal(await status(), "drifted");
    assert.equal((await applyPatches(f.host, [patch], opts))[0].status, "backup_content_mismatch");
    fs.writeFileSync(bak, "no original pattern");
    assert.equal(await status(), "skipped");
    fs.writeFileSync(bak, "");
    assert.equal(await status(), "unknown");
    fs.unlinkSync(bak);
    assert.equal(await status(), "skipped");
    fs.mkdirSync(bak);
    assert.equal(await status(), "unknown");
  } finally {
    f.close();
  }
});

test("#414 rc.1 result-aware reminder is opt-in, exact, idempotent and reversible", async t => {
  const f = fixture();
  t.after(f.close);
  const fp = path.join(f.host, "dsh-repeat-tool-reminder/lib/index.js");
  const source = patch18.replacements[1].pattern
    .replace("exec, _result, next", "exec, result, next")
    .replace("observe(exec)", "observe(exec, result)").replaceAll("\n", "\r\n") + "\r\n";
  const opts = { dshHome: f.home, surface: "desktop", extraPatches: [18] };
  const miss = source.replace("observe(exec, result)", "observe(exec, result, true)");
  fs.writeFileSync(fp, miss);
  assert.equal((await patchStatus(f.host, [patch18], opts))[18], "drifted");
  await applyPatches(f.host, [patch18], opts);
  assert.equal(fs.readFileSync(fp, "utf8"), miss);
  fs.writeFileSync(fp, source);
  assert.equal((await applyPatches(f.host, [patch18], {...opts, extraPatches:[]}))[0].status, "disabled");
  assert.equal(fs.readFileSync(fp, "utf8"), source);
  assert.equal((await backupAll(f.host)).errors.length, 0);
  assert.equal((await patchStatus(f.host, [patch18], opts))[18], "pending");
  assert.equal((await applyPatches(f.host, [patch18], opts))[0].status, "applied");
  assert.equal((await applyPatches(f.host, [patch18], opts))[0].status, "already");
  assert.doesNotMatch(fs.readFileSync(fp, "utf8"), /ctx\.on\(/);
  assert.deepEqual((await revertAll(f.host, opts)).errors, []);
  assert.equal(fs.readFileSync(fp, "utf8"), source);
});

test("#476 excludes only a verified shorter #54 original, never an arbitrary optional skip", async t => {
  const f = fixture();
  t.after(f.close);
  const patch = ALL_PATCHES.find(p => p.id === 54);
  const opts = {dshHome:f.home, surface:"web"};
  const fp = path.join(f.host, "dsh-deliverable-file-references/lib/index.js");
  const backup = fp + ".dshpurge.bak";
  const short = 'const FILE_REFERENCE_PROMPT = "Enclose Markdown file destinations in angle brackets, especially paths containing spaces. Use present to publish complete deliverables, including images.";';
  const state = async () => (await patchStatus(f.host, [patch], opts))[54];
  fs.mkdirSync(path.dirname(fp), {recursive:true});
  fs.writeFileSync(fp, short);
  assert.equal(await state(), "skipped");
  fs.writeFileSync(backup, short);
  assert.equal(await state(), "na");
  assert.equal((await applyPatches(f.host, [patch], opts))[0].status, "na");
  const rows = Array.from({length:55}, (_,i) => ({id:100+i}));
  const status = {...Object.fromEntries(rows.map(p => [p.id, "applied"])), 54:await state()};
  const totals = tallyPatchStatus(status, [...rows, patch]);
  assert.equal(totals.total, 55);
  assert.equal(totals.applied, 55);
  assert.equal(totals.not_applicable, 1);
  assert.equal(fs.readFileSync(fp, "utf8"), short);
  assert.equal(fs.readFileSync(backup, "utf8"), short);
  fs.appendFileSync(fp, "// new revision");
  assert.equal(await state(), "skipped");
  fs.writeFileSync(fp, "unrecognized");
  fs.writeFileSync(backup, "unrecognized");
  assert.equal(await state(), "skipped");
  assert.equal(tallyPatchStatus({54:await state()}, [patch]).total, 1);
  fs.writeFileSync(backup, "");
  assert.equal(await state(), "unknown");
  fs.unlinkSync(fp);
  fs.mkdirSync(fp);
  assert.equal(await state(), "unknown");
});
