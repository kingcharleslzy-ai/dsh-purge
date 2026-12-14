// 0.3.0-rc.2 regression:
//  - sessionOwner() must resolve every 0.3.x session owner to its sibling module;
//  - #72 is retired as `na` on 0.3 layouts (named-section prompt updates replace
//    the old whole-string historySystem handling), and applying must never
//    rewrite dsh-llm-deepseek/lib/index.js;
//  - a missing sibling module must stay visible as an explicit diagnostic,
//    not silently fall back to the legacy file.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  ALL_PATCHES,
  applyPatches,
  patchStatusDetail,
  targetFiles,
} from "../lib/core.js";
import { removeTreeNoFollowSync } from "../lib/remove-tree.js";

// Keep the test independent of whatever anchor overrides the developer's own
// DSH home carries; this file asserts the shipped patch table.
const isolatedHome = fs.mkdtempSync(path.join(os.tmpdir(), "purge-rc2-home-"));
process.env.DSH_HOME = isolatedHome;
test.after(() => removeTreeNoFollowSync(isolatedHome));

const VERSION = "0.3.0-rc.2";

// Enough of the real 0.3.0-rc.2 shapes for sessionPatchDisposition() to find
// its positive evidence: the shared-projection consumer in dsh-agent-loop, the
// named-section producer in dsh-system-prompt, and the long-string history
// fallback in dsh-llm-deepseek.
const AGENT_LOOP =
  "\t\t\tfor (const { message, intent } of assembly.systemUpdates(!firstAttempt)) this.session.append(\"system/message\", {\n" +
  "\t\t\t\tturn,\n" +
  "\t\t\t\tstep,\n" +
  "\t\t\t\tmessage\n" +
  "\t\t\t}, intent);";
const SYSTEM_PROMPT = [
  "function rebuildSystemPrompt(previous, eligibleSections, complete) {",
  "\treturn previous;",
  "}",
  "class SystemPrompt {",
  "\t\t\tsystemUpdates: (retry) => this.systemUpdates(session, renderedSections, retry)",
  "}",
  "const admission = assembleSystemAdmission(state, sections);",
].join("\n");
const LLM_RC2 = [
  "\t\t\tif (inHistory && messages.length > 0) systemUpdates.push({",
  "\t\t\t\trole: \"system\",",
  "\t\t\t\tcontent: [{",
  "\t\t\t\t\ttype: \"text\",",
  "\t\t\t\t\ttext",
  "\t\t\t\t}]",
  "\t\t\t});",
  "\t\t\telse historySystem = [historySystem, text].filter(Boolean).join(\"\\n\\n\");",
].join("\n");

function desktopFixture({ version = VERSION, withSystemPrompt = true, withSessionStore = true } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "purge-rc2-"));
  const resources = path.join(root, "resources");
  const host = path.join(resources, "app", "dsh", "node_modules", "@deepseek-ai");
  const home = path.join(root, "home");
  fs.mkdirSync(path.join(home, "profiles", "desktop"), { recursive: true });
  const files = {};
  const put = (pkg, text) => {
    const dir = path.join(host, pkg, "lib");
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(
      path.join(host, pkg, "package.json"),
      JSON.stringify({ name: "@deepseek-ai/" + pkg, version }),
    );
    const file = path.join(dir, "index.js");
    fs.writeFileSync(file, text);
    files[pkg] = file;
  };
  put("dsh-agent-loop", AGENT_LOOP);
  if (withSystemPrompt) put("dsh-system-prompt", SYSTEM_PROMPT);
  put("dsh-llm-deepseek", LLM_RC2);
  put("dsh-session", "// session\n");
  if (withSessionStore) put("dsh-session-store", "// session store\n");
  return {
    root,
    host,
    home,
    files,
    close: () => removeTreeNoFollowSync(root),
  };
}

async function withEnv(home, fn) {
  const prevHome = process.env.DSH_HOME;
  const prevSurface = process.env.DSH_SURFACE;
  process.env.DSH_HOME = home;
  process.env.DSH_SURFACE = "desktop";
  try {
    return await fn();
  } finally {
    if (prevHome === undefined) delete process.env.DSH_HOME;
    else process.env.DSH_HOME = prevHome;
    if (prevSurface === undefined) delete process.env.DSH_SURFACE;
    else process.env.DSH_SURFACE = prevSurface;
  }
}

function patch(id) {
  const p = ALL_PATCHES.find((x) => x.id === id);
  assert.ok(p, "patch " + id + " must exist");
  return p;
}

test("0.3 round session owners resolve to their sibling modules, later releases included", () => {
  for (const version of ["0.3.0-rc.1", "0.3.0-rc.2", "0.3.1"]) {
    const f = desktopFixture({ version });
    try {
      const files = targetFiles(f.host, f.home);
      assert.deepEqual(
        files["prompt-update"],
        [path.join(f.host, "dsh-system-prompt", "lib", "index.js")],
        version + " prompt-update",
      );
      assert.deepEqual(
        files["derived-session"],
        [path.join(f.host, "dsh-session-store", "lib", "index.js")],
        version + " derived-session",
      );
    } finally {
      f.close();
    }
  }
});

test("2.x keeps the original session files", () => {
  const f = desktopFixture({ version: "0.2.2-rc.3", withSystemPrompt: false, withSessionStore: false });
  try {
    const files = targetFiles(f.host, f.home);
    assert.deepEqual(files["prompt-update"], [f.files["dsh-agent-loop"]]);
    assert.deepEqual(files["derived-session"], [path.join(f.host, "dsh-session", "lib", "index.js")]);
  } finally {
    f.close();
  }
});

test("0.3.0-rc.2 retires #72 as na and never rewrites dsh-llm-deepseek", async () => {
  const f = desktopFixture();
  try {
    const p72 = patch(72);
    const before = fs.readFileSync(f.files["dsh-llm-deepseek"]);
    const report = await withEnv(f.home, () =>
      patchStatusDetail(f.host, [p72], { dshHome: f.home, surface: "desktop" }),
    );
    assert.equal(report.status[72], "na");
    const [row] = report.files[72];
    assert.equal(row.status, "na");
    assert.equal(row.path, f.files["dsh-system-prompt"]);
    assert.match(row.reason, /按具名段落更新会话/);

    const outcome = await withEnv(f.home, () =>
      applyPatches(f.host, [p72], { dshHome: f.home, surface: "desktop" }),
    );
    assert.equal(outcome[0].status, "na");
    assert.equal(outcome[0].applied, 0);
    assert.deepEqual(fs.readFileSync(f.files["dsh-llm-deepseek"]), before);
  } finally {
    f.close();
  }
});

test("missing sibling session modules are reported, not silently skipped", async () => {
  const f = desktopFixture({ withSystemPrompt: false, withSessionStore: false });
  try {
    const expectedPrompt = path.join(f.host, "dsh-system-prompt", "lib", "index.js");
    const expectedStore = path.join(f.host, "dsh-session-store", "lib", "index.js");
    const report = await withEnv(f.home, () =>
      patchStatusDetail(f.host, [patch(55), patch(58), patch(87), patch(88)], {
        dshHome: f.home,
        surface: "desktop",
      }),
    );
    for (const id of [55, 87, 88]) {
      assert.equal(report.status[id], "unmatched", "patch " + id + " status");
      assert.equal(report.files[id][0].error, "找不到可用的会话模块 " + expectedPrompt);
    }
    assert.equal(report.status[58], "unmatched");
    assert.equal(report.files[58][0].error, "找不到可用的会话模块 " + expectedStore);

    const applied = await withEnv(f.home, () =>
      applyPatches(f.host, [patch(55), patch(58)], { dshHome: f.home, surface: "desktop" }),
    );
    assert.equal(applied[0].status, "failed");
    assert.equal(applied[0].error, "找不到可用的会话模块 " + expectedPrompt);
    assert.equal(applied[1].status, "failed");
    assert.equal(applied[1].error, "找不到可用的会话模块 " + expectedStore);
  } finally {
    f.close();
  }
});
