import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { saveSkill, readSkill } from "../lib/skills.js";

const root = (home) => home;

const DOC = (name, description) =>
  `---\nname: ${name}\ndescription: ${description}\n---\n\nBody of ${name}.\n`;

test("saving an existing bundle keeps its companion files", async t => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "save-skill-bundle-"));
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  const dir = path.join(home, "skills", "pdf-helper");
  fs.mkdirSync(path.join(dir, "scripts"), { recursive: true });
  fs.mkdirSync(path.join(dir, "references"), { recursive: true });
  fs.writeFileSync(path.join(dir, "SKILL.md"), DOC("pdf-helper", "v1"));
  fs.writeFileSync(path.join(dir, "scripts", "extract.py"), "print('hi')\n");
  fs.writeFileSync(path.join(dir, "references", "spec.md"), "# spec\n");

  const out = await saveSkill(home, "pdf-helper", DOC("pdf-helper", "v2"), "v2");
  assert.equal(out.ok !== false, true);
  assert.equal(fs.readFileSync(path.join(dir, "SKILL.md"), "utf8"), DOC("pdf-helper", "v2"), "SKILL.md is updated");
  assert.equal(fs.readFileSync(path.join(dir, "scripts", "extract.py"), "utf8"), "print('hi')\n", "companion script survives");
  assert.equal(fs.readFileSync(path.join(dir, "references", "spec.md"), "utf8"), "# spec\n", "companion reference survives");
  const skill = await readSkill(home, "pdf-helper");
  assert.ok(skill);
});

test("saving refuses a symlinked skill directory without touching its target", async t => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "save-skill-link-"));
  t.after(() => fs.rmSync(root(home), { recursive: true, force: true }));
  const outside = fs.mkdtempSync(path.join(os.tmpdir(), "save-skill-outside-"));
  t.after(() => fs.rmSync(outside, { recursive: true, force: true }));
  fs.mkdirSync(path.join(home, "skills"), { recursive: true });
  fs.symlinkSync(outside, path.join(home, "skills", "linked-skill"), "dir");
  fs.writeFileSync(path.join(outside, "SKILL.md"), "outside\n");

  await assert.rejects(
    () => saveSkill(home, "linked-skill", DOC("linked-skill", "v1"), "v1"),
    /not a directory/,
  );
  assert.equal(fs.readFileSync(path.join(outside, "SKILL.md"), "utf8"), "outside\n", "the linked target is untouched");
  assert.ok(fs.existsSync(path.join(home, "skills", "linked-skill")), "the symlink itself is kept");
});

test("saving a skill that is not there yet still creates it", async t => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "save-skill-fresh-"));
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  await saveSkill(home, "fresh-one", DOC("fresh-one", "first"), "first");
  assert.equal(fs.readFileSync(path.join(home, "skills", "fresh-one", "SKILL.md"), "utf8"), DOC("fresh-one", "first"));
});
