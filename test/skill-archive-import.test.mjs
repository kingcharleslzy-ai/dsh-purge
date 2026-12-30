import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { importArchive, importFromPath, listSkills, readSkill, saveSkill } from "../lib/skills.js";

// Produce ordinary archives with an independent standard-library writer on all three CI platforms.
const fixtures = `
import io, os, sys, tarfile, zipfile
root = sys.argv[1]
doc = b"---\\nname: sample-art\\ndescription: Test fixture\\n---\\n\\nExample\\n"
for fmt, label in [(tarfile.USTAR_FORMAT, "ustar"), (tarfile.PAX_FORMAT, "pax"), (tarfile.GNU_FORMAT, "gnu")]:
    with tarfile.open(os.path.join(root, label + ".tgz"), "w:gz", format=fmt) as bundle:
        for name, data in [("pkg/SKILL.md", doc), ("pkg/" + "a" * 90 + "/" + "b" * 35, b"sample")]:
            entry = tarfile.TarInfo(name)
            entry.size = len(data)
            bundle.addfile(entry, io.BytesIO(data))
with tarfile.open(os.path.join(root, "link.tar"), "w") as bundle:
    entry = tarfile.TarInfo("pkg/alias")
    entry.type = tarfile.SYMTYPE
    entry.linkname = "SKILL.md"
    bundle.addfile(entry)
for kind in ("normal", "link", "many"):
    with zipfile.ZipFile(os.path.join(root, kind + ".zip"), "w", zipfile.ZIP_DEFLATED) as bundle:
        bundle.writestr("pkg/SKILL.md", doc)
        if kind == "link":
            entry = zipfile.ZipInfo("pkg/alias")
            entry.create_system = 3
            entry.external_attr = 0o120777 << 16
            bundle.writestr(entry, "SKILL.md")
        if kind == "many":
            for n in range(205):
                bundle.writestr("pkg/file" + str(n), b"x")
`;

test("skill imports preserve long paths, reject links and enforce the entry limit before installation", async t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "skill-archive-import-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  execFileSync(process.platform === "win32" ? "python" : "python3", ["-c", fixtures, root]);
  for (const name of ["ustar.tgz", "pax.tgz", "gnu.tgz", "normal.zip"]) {
    const home = path.join(root, "home-" + name);
    await importArchive(home, fs.readFileSync(path.join(root, name)), name);
    const result = await readSkill(home, "sample-art");
    assert.equal(result.id, "sample-art");
    if (name.endsWith(".tgz")) {
      const extra = path.join(path.dirname(result.path), "a".repeat(90), "b".repeat(35));
      assert.equal(fs.readFileSync(extra, "utf8"), "sample");
    }
  }
  for (const name of ["link.tar", "link.zip", "many.zip"]) {
    const home = path.join(root, "rejected-" + name);
    await assert.rejects(importArchive(home, fs.readFileSync(path.join(root, name)), name), /仅支持普通文件|链接条目|文件太多/);
    assert.equal(fs.existsSync(home), false);
  }
});

const skillDoc = (id, desc, body) => `---\nname: ${id}\ndescription: ${desc}\n---\n\n${body}\n`;
const putFile = (fp, text) => { fs.mkdirSync(path.dirname(fp), { recursive: true }); fs.writeFileSync(fp, text); };

test("saveSkill preserves companion files in place, migrates alias bundles and flat files", async t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "skill-save-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const skillsRoot = path.join(root, "skills");

  // Canonical bundle: edit SKILL.md while preserving nested companion files.
  const bundle = path.join(skillsRoot, "demo-skill");
  putFile(path.join(bundle, "SKILL.md"), skillDoc("demo-skill", "v1", "old body"));
  putFile(path.join(bundle, "scripts", "run.sh"), "echo ok\n");
  putFile(path.join(bundle, "references", "guide.md"), "ref\n");
  const saved = await saveSkill(root, "demo-skill", skillDoc("demo-skill", "v2", "new body"), "v2");
  assert.equal(saved.path, path.join(bundle, "SKILL.md"));
  assert.match(fs.readFileSync(saved.path, "utf8"), /new body/);
  assert.equal(fs.readFileSync(path.join(bundle, "scripts", "run.sh"), "utf8"), "echo ok\n");
  assert.equal(fs.readFileSync(path.join(bundle, "references", "guide.md"), "utf8"), "ref\n");

  assert.match(fs.readFileSync(path.join(saved.backup, "demo-skill", "SKILL.md"), "utf8"), /old body/);
  assert.equal(fs.readFileSync(path.join(saved.backup, "demo-skill", "references", "guide.md"), "utf8"), "ref\n");
  const second = path.join(root, "other-home");
  await Promise.all([
    saveSkill(root, "demo-skill", undefined, "description only"),
    saveSkill(second, "demo-skill", "other library", "second"),
  ]);
  assert.match((await readSkill(root, "demo-skill")).content, /new body/);
  assert.match((await readSkill(second, "demo-skill")).content, /other library/);
  await assert.rejects(saveSkill(root, "demo-skill", "", "duplicate", { createOnly: true }), /已存在/);

  // Alias bundle directory: move companion files (including dotfiles) to canonical dir.
  const alias = path.join(skillsRoot, "legacy-alias");
  putFile(path.join(alias, "SKILL.md"), skillDoc("moved-skill", "old", "before"));
  putFile(path.join(alias, "assets", "data.txt"), "payload");
  putFile(path.join(alias, ".keep"), "dotfile");
  await saveSkill(root, "moved-skill", skillDoc("moved-skill", "updated", "after"), "updated");
  assert.equal(fs.existsSync(alias), false);
  assert.match(fs.readFileSync(path.join(skillsRoot, "moved-skill", "SKILL.md"), "utf8"), /after/);
  assert.equal(fs.readFileSync(path.join(skillsRoot, "moved-skill", "assets", "data.txt"), "utf8"), "payload");
  assert.equal(fs.readFileSync(path.join(skillsRoot, "moved-skill", ".keep"), "utf8"), "dotfile");

  // Flat <id>.md: migrate to <id>/SKILL.md and remove the old flat file.
  const flat = path.join(skillsRoot, "flat-skill.md");
  putFile(flat, skillDoc("flat-skill", "flat", "v1"));
  await saveSkill(root, "flat-skill", skillDoc("flat-skill", "bundle", "v2"), "bundle");
  assert.equal(fs.existsSync(flat), false);
  assert.match(fs.readFileSync(path.join(skillsRoot, "flat-skill", "SKILL.md"), "utf8"), /v2/);
});

test("saveSkill fails closed on symlinks and directory collisions", async t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "skill-save-guard-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const skillsRoot = path.join(root, "skills");
  const outside = path.join(root, "outside");
  fs.mkdirSync(skillsRoot, { recursive: true });
  const extSkill = path.join(outside, "SKILL.md");
  putFile(extSkill, skillDoc("link-dir", "ext", "untouched"));

  const linkedDir = path.join(skillsRoot, "link-dir");
  fs.symlinkSync(outside, linkedDir, process.platform === "win32" ? "junction" : "dir");
  await assert.rejects(saveSkill(root, "link-dir", skillDoc("link-dir", "x", "pwned"), "x"), /symlink|escaped/i);
  assert.equal(fs.lstatSync(linkedDir).isSymbolicLink(), true);
  assert.match(fs.readFileSync(extSkill, "utf8"), /untouched/);

  const collision = path.join(skillsRoot, "file-collision");
  putFile(collision, "not a dir");
  await assert.rejects(saveSkill(root, "file-collision", skillDoc("file-collision", "x", "body"), "x"), /skill directory path is not a directory/);
  assert.equal(fs.readFileSync(collision, "utf8"), "not a dir");

  putFile(path.join(skillsRoot, "legacy-alias", "SKILL.md"), skillDoc("blocked-alias", "old", "alias"));
  putFile(path.join(skillsRoot, "blocked-alias", "notes.txt"), "keep-notes");
  await assert.rejects(saveSkill(root, "blocked-alias", skillDoc("blocked-alias", "new", "body"), "new"), /already exists/i);
  assert.equal(fs.readFileSync(path.join(skillsRoot, "blocked-alias", "notes.txt"), "utf8"), "keep-notes");
  assert.equal(fs.existsSync(path.join(skillsRoot, "legacy-alias", "SKILL.md")), true);

  const declared = path.join(skillsRoot, "first", "SKILL.md");
  const taken = path.join(skillsRoot, "second", "SKILL.md");
  putFile(declared, skillDoc("second", "original", "first body"));
  putFile(taken, skillDoc("third", "different", "second body"));
  assert.equal((await readSkill(root, "second")).path, declared);
  await assert.rejects(saveSkill(root, "second", "edit"), /already exists/);
  assert.match(fs.readFileSync(taken, "utf8"), /second body/);
  putFile(path.join(skillsRoot, "duplicate.md"), skillDoc("second", "duplicate", "do not pick"));
  await assert.rejects(saveSkill(root, "second", "edit"), /重名/);
  assert.equal((await listSkills(root)).find(s => s.id === "second").valid, false);
  assert.match(fs.readFileSync(declared, "utf8"), /first body/);
  assert.equal(fs.existsSync(path.join(root, "dsh-purge-backups")), false);

  // Fail the last rename, after the old file or directory has moved.
  const rename = fs.renameSync;
  const source = path.join(root, "import-source");
  putFile(path.join(source, "SKILL.md"), skillDoc("original", "import", "new"));
  try {
    fs.renameSync = (from, to) => {
      if (from.endsWith(".tmp") || path.basename(from) === "incoming") throw new Error("publish failed");
      return rename(from, to);
    };
    for (const file of ["original/SKILL.md", "old-name/SKILL.md", "old-flat.md"]) {
      const id = file.split("/")[0] === "original" ? "original" : "converted";
      const before = skillDoc(id, "old", "saved");
      const fp = path.join(skillsRoot, file);
      putFile(fp, before);
      if (id === "original") {
        putFile(path.join(path.dirname(fp), ".git", "keep"), "intact");
        await assert.rejects(importFromPath(root, source), /publish failed/);
        assert.equal(fs.readFileSync(path.join(path.dirname(fp), ".git", "keep"), "utf8"), "intact");
      }
      await assert.rejects(saveSkill(root, id, "new"), /publish failed/);
      assert.equal(fs.readFileSync(fp, "utf8"), before);
      assert.equal(fs.existsSync(path.join(skillsRoot, "converted")), false);
      fs.unlinkSync(fp);
    }
  } finally { fs.renameSync = rename; }

  const extTarget = path.join(outside, "target.md");
  putFile(extTarget, skillDoc("link-md", "ext", "keep"));
  fs.mkdirSync(path.join(skillsRoot, "link-md"), { recursive: true });
  const linkedMd = path.join(skillsRoot, "link-md", "SKILL.md");
  try { fs.symlinkSync(extTarget, linkedMd, "file"); }
  catch (err) { if (process.platform === "win32" && ["EPERM", "EACCES"].includes(err?.code)) return; throw err; }
  await assert.rejects(saveSkill(root, "link-md", skillDoc("link-md", "x", "overwrite"), "x"), /symlink|escaped/i);
  assert.equal(fs.lstatSync(linkedMd).isSymbolicLink(), true);
  assert.match(fs.readFileSync(extTarget, "utf8"), /keep/);

  const extFlat = path.join(outside, "flat.md");
  putFile(extFlat, skillDoc("link-flat", "ext", "secret"));
  fs.symlinkSync(extFlat, path.join(skillsRoot, "link-flat.md"), "file");
  await assert.rejects(saveSkill(root, "link-flat", skillDoc("link-flat", "x", "body"), "x"), /symlink|escaped/i);
  assert.equal(fs.lstatSync(path.join(skillsRoot, "link-flat.md")).isSymbolicLink(), true);
  assert.equal(fs.readFileSync(extFlat, "utf8"), skillDoc("link-flat", "ext", "secret"));
});
