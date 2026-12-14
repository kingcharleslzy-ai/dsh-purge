// rc.2 回归：sessionOwner 不能写死单一版本；#72 的新旧两种锚点都要能打上。
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { ALL_PATCHES, targetFiles } from "../lib/core.js";
import { applyReplacementsToText } from "../lib/core/verify.mjs";
import { patchHasRemainingWork, refreshAnchorOverrides } from "../lib/core/shared.mjs";

// Keep the test independent of whatever anchor overrides the developer's own
// DSH home carries; this file asserts the shipped patch table.
const isolatedHome = fs.mkdtempSync(path.join(os.tmpdir(), "purge-rc2-home-"));
process.env.DSH_HOME = isolatedHome;
refreshAnchorOverrides();
test.after(() => fs.rmSync(isolatedHome, { recursive: true, force: true }));

function hostFixture(version) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "purge-rc2-"));
  const host = path.join(root, "node_modules", "@deepseek-ai");
  for (const pkg of ["dsh-agent-loop", "dsh-system-prompt", "dsh-session", "dsh-session-store"]) {
    fs.mkdirSync(path.join(host, pkg, "lib"), { recursive: true });
    fs.writeFileSync(
      path.join(host, pkg, "package.json"),
      JSON.stringify({ name: "@deepseek-ai/" + pkg, version }),
    );
    fs.writeFileSync(path.join(host, pkg, "lib", "index.js"), "// " + pkg + "\n");
  }
  return { root, host, close: () => fs.rmSync(root, { recursive: true, force: true }) };
}

test("0.3 round session owners resolve to their sibling modules, later releases included", () => {
  for (const version of ["0.3.0-rc.1", "0.3.0-rc.2", "0.3.1"]) {
    const f = hostFixture(version);
    try {
      const files = targetFiles(f.host, path.join(f.root, "home"));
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

test("2.x without the split packages keeps the original session files", () => {
  const f = hostFixture("0.2.2-rc.3");
  try {
    fs.rmSync(path.join(f.host, "dsh-session-store"), { recursive: true, force: true });
    const files = targetFiles(f.host, path.join(f.root, "home"));
    assert.deepEqual(files["prompt-update"], [path.join(f.host, "dsh-agent-loop", "lib", "index.js")]);
    assert.deepEqual(files["derived-session"], [path.join(f.host, "dsh-session", "lib", "index.js")]);
  } finally {
    f.close();
  }
});

test("#72 applies to both the rc.1 and rc.2 messages shapes and is idempotent", () => {
  const p = ALL_PATCHES.find((x) => x.id === 72);
  assert.ok(p);
  const rc1 =
    "\t\t\tif (inHistory && messages.length > 0) {\n" +
    "\t\t\t\tif (text.length === 0) return unsupported(\"empty in-history system update\");\n" +
    "\t\t\t\tsystemUpdates.push({\n" +
    "\t\t\t\t\trole: \"system\",\n" +
    "\t\t\t\t\tcontent: [{\n" +
    "\t\t\t\t\t\ttype: \"text\",\n" +
    "\t\t\t\t\t\ttext\n" +
    "\t\t\t\t\t}]\n" +
    "\t\t\t\t});\n" +
    "\t\t\t} else historySystem = text;";
  const rc2 =
    "\t\t\tif (inHistory && messages.length > 0) systemUpdates.push({\n" +
    "\t\t\t\trole: \"system\",\n" +
    "\t\t\t\tcontent: [{\n" +
    "\t\t\t\t\ttype: \"text\",\n" +
    "\t\t\t\t\ttext\n" +
    "\t\t\t\t}]\n" +
    "\t\t\t});\n" +
    "\t\t\telse historySystem = [historySystem, text].filter(Boolean).join(\"\\n\\n\");";
  for (const [label, source] of [["0.3.0-rc.1", rc1], ["0.3.0-rc.2", rc2]]) {
    const out = applyReplacementsToText(source, p);
    assert.equal(out.changed, true, label + " changed");
    assert.ok(out.text.includes("historySystem = text; // [dsh-purge]"), label + " marker");
    assert.equal(patchHasRemainingWork(out.text, p), false, label + " no work left");
    assert.equal(applyReplacementsToText(out.text, p).changed, false, label + " idempotent");
  }
});
