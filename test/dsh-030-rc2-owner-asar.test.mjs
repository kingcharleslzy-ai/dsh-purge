// DSH 0.3.0-rc.2 regressions:
//  - every 0.3.x session owner routes to the sibling modules that hold the
//    prompt projection / derived-session patches (so the 0.3 prompt integrity
//    patches land on the modules that actually run);
//  - stale unpacked size/integrity metadata in an official archive header is
//    accepted only for a regular file byte-identical to its sidecar.
import { createHash } from "node:crypto";
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { ALL_PATCHES, patchStatusDetail, targetFiles } from "../lib/core.js";
import { verifyStagedAsar } from "../lib/extract-asar.js";

const isolatedHome = fs.mkdtempSync(path.join(os.tmpdir(), "purge-rc2-home-"));
process.env.DSH_HOME = isolatedHome;
test.after(() => fs.rmSync(isolatedHome, { recursive: true, force: true }));

function fixture(t, version, { withSystemPrompt = true, withSessionStore = true } = {}) {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "purge-rc2-")));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const resources = path.join(root, "resources");
  const host = path.join(resources, "app", "dsh", "node_modules", "@deepseek-ai");
  const home = path.join(root, "home");
  fs.mkdirSync(path.join(home, "profiles", "desktop"), { recursive: true });
  const put = (pkg, text) => {
    const dir = path.join(host, pkg, "lib");
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(
      path.join(host, pkg, "package.json"),
      JSON.stringify({ name: "@deepseek-ai/" + pkg, version }),
    );
    fs.writeFileSync(path.join(dir, "index.js"), text);
  };
  put("dsh-agent-loop", "// agent loop\n");
  put("dsh-llm-deepseek", "// llm\n");
  put("dsh-session", "// session\n");
  if (withSystemPrompt) put("dsh-system-prompt", "// system prompt\n");
  if (withSessionStore) put("dsh-session-store", "// session store\n");
  return { host, home };
}

test("0.3.x session owners resolve to their sibling modules", (t) => {
  for (const version of ["0.3.0-rc.1", "0.3.0-rc.2", "0.3.1"]) {
    const f = fixture(t, version);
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
  }
});

test("missing 0.3 sibling modules are reported instead of silently falling back to the 2.x file", async (t) => {
  const f = fixture(t, "0.3.0-rc.2", { withSystemPrompt: false, withSessionStore: false });
  const prevHome = process.env.DSH_HOME;
  process.env.DSH_HOME = f.home;
  try {
    const patch = (id) => {
      const p = ALL_PATCHES.find((x) => x.id === id);
      assert.ok(p, "patch " + id + " must exist");
      return p;
    };
    const report = await patchStatusDetail(f.host, [patch(55), patch(58)], {
      dshHome: f.home,
      surface: "desktop",
    });
    assert.equal(report.status[55], "unmatched");
    assert.equal(
      report.files[55][0].error,
      "找不到可用的会话模块 " + path.join(f.host, "dsh-system-prompt", "lib", "index.js"),
    );
    assert.equal(report.status[58], "unmatched");
    assert.equal(
      report.files[58][0].error,
      "找不到可用的会话模块 " + path.join(f.host, "dsh-session-store", "lib", "index.js"),
    );
  } finally {
    process.env.DSH_HOME = prevHome;
  }
});

test("2.x keeps the original session files", (t) => {
  const f = fixture(t, "0.2.2-rc.3", { withSystemPrompt: false, withSessionStore: false });
  const files = targetFiles(f.host, f.home);
  assert.deepEqual(files["prompt-update"], [path.join(f.host, "dsh-agent-loop", "lib", "index.js")]);
  assert.deepEqual(files["derived-session"], [path.join(f.host, "dsh-session", "lib", "index.js")]);
});

function archive(root, files) {
  const json = Buffer.from(JSON.stringify({ files }));
  const headerSize = 8 + Math.ceil(json.length / 4) * 4;
  const buf = Buffer.alloc(8 + headerSize);
  buf.writeUInt32LE(4, 0); buf.writeUInt32LE(headerSize, 4);
  buf.writeUInt32LE(headerSize - 4, 8); buf.writeUInt32LE(json.length, 12);
  json.copy(buf, 16);
  const file = path.join(root, "fixture.asar");
  fs.writeFileSync(file, Buffer.concat([buf, Buffer.from("TEST")]));
  return file;
}

test("stale unpacked size and integrity metadata accepts only a file byte-identical to its sidecar", (t) => {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "purge-asar-")));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const oldDigest = createHash("sha256").update("OLD-NATIVE").digest("hex");
  const actual = Buffer.from("NEW-NATIVE-FILE");
  const asar = archive(root, { "native.node": { size: 10, unpacked: true, integrity: { algorithm: "SHA256", hash: oldDigest } } });
  const stage = path.join(root, "stage");
  const binary = path.join(stage, "native.node");
  const sidecar = path.join(asar + ".unpacked", "native.node");
  fs.mkdirSync(stage);
  fs.writeFileSync(binary, actual);

  // Stale header without the official sidecar: the original rejection stays in place.
  assert.throws(() => verifyStagedAsar(asar, stage), /unexpected entry type, size or link target: native\.node/);
  fs.mkdirSync(path.dirname(sidecar));
  fs.writeFileSync(sidecar, actual);
  verifyStagedAsar(asar, stage);

  // A modified staged file does not get a pass from a stale header.
  const changed = Buffer.from(actual);
  changed[changed.length - 1] ^= 1;
  fs.writeFileSync(binary, changed);
  assert.throws(() => verifyStagedAsar(asar, stage), /unexpected entry type, size or link target: native\.node/);

  // Nor does an official-looking staged file when the sidecar differs from it.
  fs.writeFileSync(binary, actual);
  fs.writeFileSync(sidecar, changed);
  assert.throws(() => verifyStagedAsar(asar, stage), /unexpected entry type, size or link target: native\.node/);
});

test("same-size stale integrity hash falls back to the sidecar and keeps digest errors otherwise", (t) => {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "purge-asar-")));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const oldDigest = createHash("sha256").update("OLD").digest("hex");
  const asar = archive(root, { "native.node": { size: 3, unpacked: true, integrity: { algorithm: "SHA256", hash: oldDigest } } });
  const stage = path.join(root, "stage");
  const binary = path.join(stage, "native.node");
  const sidecar = path.join(asar + ".unpacked", "native.node");
  fs.mkdirSync(stage);
  fs.writeFileSync(binary, "NEW");

  // No sidecar match: preserve the original SHA256 mismatch error.
  assert.throws(() => verifyStagedAsar(asar, stage), /SHA256 mismatch: native\.node/);
  fs.mkdirSync(path.dirname(sidecar));
  fs.writeFileSync(sidecar, "NEW");
  verifyStagedAsar(asar, stage);

  // A substituted staged file is still reported as a digest mismatch.
  fs.writeFileSync(binary, "NEX");
  assert.throws(() => verifyStagedAsar(asar, stage), /SHA256 mismatch: native\.node/);
});
