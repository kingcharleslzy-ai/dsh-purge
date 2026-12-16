import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import * as core from "../lib/core.js";

function write(file, content = "// fixture\n") {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content, "utf8");
}

function symlinkDir(target, linkPath) {
  fs.mkdirSync(path.dirname(linkPath), { recursive: true });
  fs.symlinkSync(target, linkPath, process.platform === "win32" ? "junction" : "dir");
}

test("targetFiles resolves monorepo source checkout packages missing from apps/cli/node_modules", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "dsh-purge-monorepo-"));
  const dshHome = path.join(root, ".dsh");
  fs.mkdirSync(dshHome, { recursive: true });

  try {
    const basePkg = path.join(root, "packages", "bundle", "base");
    write(path.join(basePkg, "package.json"), JSON.stringify({ name: "@deepseek-ai/dsh-base", version: "0.3.0-rc.2" }));
    write(path.join(basePkg, "cordis.patch.yml"), "[]\n");

    const aiBase = path.join(root, "apps", "cli", "node_modules", "@deepseek-ai");
    symlinkDir(basePkg, path.join(aiBase, "dsh-base"));

    const expected = {
      "harness-dev-context": ["packages", "context", "harness-dev-context", "lib", "index.js"],
      "api-session-controller": ["packages", "api", "session-controller", "lib", "index.js"],
      "client-connection": ["packages", "client", "connection", "lib", "index.js"],
      "experimental-inspector": ["packages", "experimental", "inspector", "lib", "index.js"],
      "experimental-inspector-client": ["packages", "experimental", "inspector", "lib", "client.js"],
      "tool-bash": ["packages", "shell", "tool-bash", "lib", "index.js"],
      "tool-pwsh": ["packages", "shell", "tool-pwsh", "lib", "index.js"],
      "persona": ["packages", "preset", "persona", "lib", "index.js"],
      "tool-web": ["packages", "web", "tool-web", "lib", "index.js"],
      "session-reference": ["packages", "context", "session-reference", "lib", "index.js"],
      "permission-presets": ["packages", "interaction", "permission-presets", "lib", "index.js"],
      "conversation-client": ["packages", "client", "ui-conversation", "lib", "client.js"],
      "deliverable-file-references": ["packages", "deliverables", "deliverable-file-references", "lib", "index.js"],
    };

    for (const rel of Object.values(expected)) {
      write(path.join(root, ...rel));
    }

    // Also link one workspace package into aiBase to verify realpath deduplication.
    const toolFsPkg = path.join(root, "packages", "fs", "tool-fs");
    write(path.join(toolFsPkg, "lib", "index.js"));
    symlinkDir(toolFsPkg, path.join(aiBase, "dsh-tool-fs"));

    const files = core.targetFiles(aiBase, dshHome);

    for (const [key, rel] of Object.entries(expected)) {
      const want = fs.realpathSync(path.join(root, ...rel));
      const actual = files[key];
      assert.ok(actual, `expected targetFiles()[${JSON.stringify(key)}] to resolve`);
      const list = Array.isArray(actual) ? actual : [actual];
      assert.ok(
        list.some((fp) => fs.realpathSync(fp) === want),
        `expected ${key} to include ${want}, got ${JSON.stringify(list)}`,
      );
    }

    assert.equal(
      files["tool-fs"].length,
      1,
      `symlinked workspace package should be deduplicated by realpath, got ${JSON.stringify(files["tool-fs"])}`,
    );
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("legacy fallback is exclusive, scoped to a source checkout and cannot escape through a link", t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "purge-layout-"));
  t.after(() => fs.rmSync(root, {recursive:true, force:true}));
  const home = path.join(root, "home");
  const base = path.join(root, "node_modules/@deepseek-ai");
  const source = path.join(root, "apps/cli/node_modules/@deepseek-ai");
  const sourceBase = path.join(root, "packages/bundle/base");
  write(path.join(base, "dsh-base/package.json"), "{}");
  write(path.join(sourceBase, "package.json"), "{}");
  symlinkDir(sourceBase, path.join(source, "dsh-base"));
  const legacy = path.join(root, "packages/api/api-session-controller/lib/index.js");
  const next = path.join(root, "packages/api/session-controller/lib/index.js");
  write(legacy);
  const resolve = ai => core.targetFiles(ai, home)["api-session-controller"];
  assert.equal(resolve(base), undefined);
  assert.equal(fs.realpathSync(resolve(source)), fs.realpathSync(legacy));
  write(next);
  assert.equal(fs.realpathSync(resolve(source)), fs.realpathSync(next));
  const outside = path.join(root, "unrelated");
  write(path.join(outside, "lib/index.js"));
  symlinkDir(outside, path.join(root, "packages/experimental/inspector"));
  assert.equal(core.targetFiles(source, home)["experimental-inspector"], undefined);
});
