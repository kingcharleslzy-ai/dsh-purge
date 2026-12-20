// refreshStaleBaksForUpgrade 的升级检测：只认 "[dsh-purge]" marker 会把
// "已打补丁但没有 marker" 的文件误判成官方新版，从而把 .dshpurge.bak 冲成补丁后内容。
// 结果是回滚变 no-op，而状态页依旧全绿。
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { ALL_PATCHES, applyPatches, backupAll, refreshStaleBaksForUpgrade, patchedTargetStillPatched, restoreMissingOriginalsFromBak, revertAll } from "../lib/core.js";
import { hostFs } from "../lib/extract-asar.js";

// #94 SKILL_BADGE_DESCRIPTION_NEUTRAL 的真实锚点与产物：
const VENDOR = 'Add the official “powered by dsh” badge to documents, pull requests, merge requests, and other content produced with DeepSeek Harness.';
const PATCHED = 'Add a small attribution badge to documents, pull requests, merge requests, and other content.';

/** 造一个含 dsh-skill-badge 目标的宿主树。 */
function fixture(pkg = "dsh-skill-badge") {
  // Rollback uses real paths. Match its I/O even when macOS aliases TMPDIR.
  const root = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), "purge-refresh-"));
  const file = path.join(root, pkg, "lib", "index.js");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, VENDOR);
  fs.writeFileSync(file + ".dshpurge.bak", VENDOR);
  return { root, file, bak: file + ".dshpurge.bak" };
}

test("文件仍是补丁形态时保留 bak（不被当成官方新版冲掉）", () => {
  const { root, file, bak } = fixture();
  // 现状：文件带补丁产物（无 marker），bak 是官方原版 —— 这正是"已打补丁"的正常形态。
  fs.writeFileSync(file, PATCHED);
  const before = fs.readFileSync(bak);
  const refreshed = refreshStaleBaksForUpgrade(root);
  assert.equal(refreshed.length, 0, "不该刷新");
  assert.deepEqual(fs.readFileSync(bak), before, "bak 必须保留官方原文");
  fs.rmSync(root, { recursive: true, force: true });
});

test("宿主升级成官方新版时刷新 bak 到新基线", () => {
  const { root, file, bak } = fixture();
  // 现状：文件是官方原版（锚点回来了），bak 还是旧基线 —— 这才是该刷新 bak 的场景。
  fs.writeFileSync(bak, "old baseline");
  fs.writeFileSync(file, VENDOR);
  const refreshed = refreshStaleBaksForUpgrade(root);
  assert.equal(refreshed.length, 1, "应刷新");
  assert.equal(fs.readFileSync(bak, "utf8"), VENDOR);
  fs.rmSync(root, { recursive: true, force: true });
});

test("带 [dsh-purge] marker 的文件一律不动 bak", () => {
  const { root, file, bak } = fixture();
  fs.writeFileSync(file, "patched // [dsh-purge] some marker");
  fs.writeFileSync(bak, VENDOR);
  const before = fs.readFileSync(bak);
  assert.equal(refreshStaleBaksForUpgrade(root).length, 0);
  assert.deepEqual(fs.readFileSync(bak), before);
  fs.rmSync(root, { recursive: true, force: true });
});

test("找不到归属的文件保守处理：不覆盖 bak", () => {
  // 目标不在补丁表里（新版本新增的文件），无法判断是不是我们改的。
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "purge-refresh-"));
  const file = path.join(root, "dsh-unknown-pkg", "lib", "index.js");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file + ".dshpurge.bak", "vendor");
  fs.writeFileSync(file, "something else");
  assert.equal(refreshStaleBaksForUpgrade(root).length, 0, "保守起见不刷新");
  assert.equal(fs.readFileSync(file + ".dshpurge.bak", "utf8"), "vendor");
  fs.rmSync(root, { recursive: true, force: true });
});

function upgradeFixture(t) {
  const { root, file, bak } = fixture();
  const previous = process.env.DSH_HOME;
  process.env.DSH_HOME = path.join(root, "home");
  const profile = path.join(process.env.DSH_HOME, "profiles", "web");
  fs.mkdirSync(profile, { recursive: true });
  fs.writeFileSync(path.join(profile, "package.json"), "{}");
  t.after(() => {
    if (previous === undefined) delete process.env.DSH_HOME;
    else process.env.DSH_HOME = previous;
    fs.rmSync(root, { recursive: true, force: true });
  });
  fs.writeFileSync(file, PATCHED);
  const nested = path.join(root, "dsh", "node_modules", "@deepseek-ai", "dsh-skill-badge", "lib", "index.js");
  fs.mkdirSync(path.dirname(nested), { recursive: true });
  fs.writeFileSync(nested + ".dshpurge.bak", "old");
  return { root, file, bak, nested };
}

function onBackupWalk(t, root, change) {
  const read = hostFs.readdirSync;
  t.mock.method(hostFs, "readdirSync", (dir, options) => {
    if (dir === root && options?.withFileTypes) change();
    return read(dir, options);
  });
}

test("apply stops if recovery cannot enumerate the nested package directory", async t => {
  const { root, file, nested } = upgradeFixture(t);
  fs.writeFileSync(file, VENDOR);
  const packages = path.join(root, "dsh", "node_modules", "@deepseek-ai");
  const read = hostFs.readdirSync;
  t.mock.method(hostFs, "readdirSync", (dir, options) => {
    if (dir === packages && !options) throw Error("fixture recovery scan failed: " + dir);
    return read(dir, options);
  });
  await assert.rejects(
    applyPatches(root, [ALL_PATCHES.find(p => p.id === 94)], { surface: "desktop" }),
    /fixture recovery scan failed/
  );
  assert.equal(fs.existsSync(nested), false);
  assert.equal(fs.readFileSync(file, "utf8"), VENDOR);
});

for (const state of ["missing", "empty"]) {
  test(`apply reports failed recovery (${state} file) before patching other targets and allows retry`, async t => {
    const { root, file, bak, nested } = upgradeFixture(t);
    const nestedBak = nested + ".dshpurge.bak";
    fs.writeFileSync(file, VENDOR);
    fs.writeFileSync(nestedBak, VENDOR);
    if (state === "empty") fs.writeFileSync(nested, "");
    const rename = hostFs.renameSync;
    const failure = t.mock.method(hostFs, "renameSync", (src, dest) => {
      if (dest === nested) throw Error("fixture restore failure");
      return rename(src, dest);
    });
    const changes = { restored: 0 };
    const apply = () => applyPatches(root, [ALL_PATCHES.find(p => p.id === 94)], { surface: "desktop", changes });
    await assert.rejects(apply(), error => {
      assert.match(error.message, /host recovery failed/i);
      assert.ok(error.message.includes(nested));
      assert.match(error.message, /fixture restore failure/);
      return true;
    });
    assert.equal(changes.restored, 0);
    assert.equal(fs.readFileSync(file, "utf8"), VENDOR);
    assert.equal(fs.readFileSync(bak, "utf8"), VENDOR);
    assert.equal(fs.readFileSync(nestedBak, "utf8"), VENDOR);
    if (state === "empty") assert.equal(fs.readFileSync(nested, "utf8"), "");
    else assert.equal(fs.existsSync(nested), false);
    assert(!fs.readdirSync(path.dirname(nested)).some(name => name.endsWith(".tmp")));

    failure.mock.restore();
    const [row] = await apply();
    assert.equal(changes.restored, 1);
    assert.equal(row.status, "applied");
    assert.equal(fs.readFileSync(file, "utf8"), PATCHED);
  });
}

for (const side of ["original", "backup"]) {
  test(`missing-file recovery stops when the ${side} changes during staging`, t => {
    const { root, nested } = upgradeFixture(t);
    const bak = nested + ".dshpurge.bak";
    const write = hostFs.writeFileSync;
    t.mock.method(hostFs, "writeFileSync", (fp, ...args) => {
      const result = write(fp, ...args);
      if (typeof fp === "string" && fp.startsWith(nested + ".") && fp.endsWith(".tmp")) {
        fs.writeFileSync(side === "original" ? nested : bak, "new");
      }
      return result;
    });
    const errors = [];
    assert.deepEqual(restoreMissingOriginalsFromBak(root, { errors }), []);
    assert.equal(errors.length, 1);
    assert.match(errors[0][1], /changed/);
    if (side === "original") assert.equal(fs.readFileSync(nested, "utf8"), "new");
    else assert.equal(fs.existsSync(nested), false);
    assert.equal(fs.readFileSync(bak, "utf8"), side === "original" ? "old" : "new");
    assert(!fs.readdirSync(path.dirname(nested)).some(name => name.endsWith(".tmp")));
  });
}

test("a transient miss cannot let an old backup replace a newly installed file", async (t) => {
  const { root, bak, nested } = upgradeFixture(t);
  fs.writeFileSync(nested, VENDOR);
  const exists = hostFs.existsSync;
  let missed = false;
  t.mock.method(hostFs, "existsSync", fp => {
    if (!missed && fp === nested) {
      missed = true;
      return false;
    }
    return exists(fp);
  });
  assert.deepEqual(refreshStaleBaksForUpgrade(root), [nested]);
  assert.ok(missed);
  assert.equal(fs.readFileSync(nested + ".dshpurge.bak", "utf8"), VENDOR);
  assert.equal(fs.readFileSync(bak, "utf8"), VENDOR);
  const result = await revertAll(root);
  assert.deepEqual(result.errors, []);
  assert.equal(fs.readFileSync(nested, "utf8"), VENDOR);
});

test("upgrade rollback checks the same targets it restores", async (t) => {
  const { root, file, nested } = upgradeFixture(t);
  fs.writeFileSync(nested, VENDOR);
  const result = await revertAll(root, { refreshForUpgrade: true });
  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.reverted, [file]);
  assert.equal(fs.readFileSync(nested, "utf8"), VENDOR);
  assert.equal(fs.readFileSync(nested + ".dshpurge.bak", "utf8"), VENDOR);
});

test("an invalid backup blocks the entire upgrade, including missing-file recovery, on every retry", async (t) => {
  const { root, file, bak, nested } = upgradeFixture(t);
  const invalid = nested + ".dshpurge.bak";
  fs.writeFileSync(nested, VENDOR);
  fs.writeFileSync(invalid, "");
  const missing = path.join(root, "dsh-other", "lib", "index.js");
  fs.mkdirSync(path.dirname(missing), { recursive: true });
  fs.writeFileSync(missing + ".dshpurge.bak", "recover me");
  for (let attempt = 0; attempt < 2; attempt++) {
    const result = await revertAll(root, { refreshForUpgrade: true });
    assert.match(result.errors[0][1], /Invalid backup/);
    assert.deepEqual(result.reverted, []);
    assert.equal(fs.readFileSync(file, "utf8"), PATCHED);
    assert.equal(fs.readFileSync(bak, "utf8"), VENDOR);
    assert.equal(fs.statSync(invalid).size, 0);
    assert.equal(fs.existsSync(missing), false);
  }
  fs.writeFileSync(invalid, "old");
  assert.deepEqual((await revertAll(root, { refreshForUpgrade: true })).errors, []);
  assert.equal(fs.readFileSync(missing, "utf8"), "recover me");
  assert.equal(fs.readFileSync(nested, "utf8"), VENDOR);
});

for (const side of ["original", "backup"]) {
  test(`upgrade rollback preserves a same-path ${side} replacement during inspection`, async (t) => {
    const { root, file, bak, nested } = upgradeFixture(t);
    const baseline = nested + ".dshpurge.bak";
    fs.writeFileSync(nested, VENDOR);
    const read = hostFs.readFileSync;
    let swapped = false;
    t.mock.method(hostFs, "readFileSync", (fp, ...args) => {
      const bytes = read(fp, ...args);
      if (fp === baseline && !swapped) {
        swapped = true;
        if (side === "original") fs.writeFileSync(nested, VENDOR.replace("Add", "New"));
        else fs.writeFileSync(baseline, "new");
      }
      return bytes;
    });
    const result = await revertAll(root, { refreshForUpgrade: true });
    assert.ok(swapped);
    assert.match(result.errors[0][1], /changed/i);
    assert.equal(fs.readFileSync(nested, "utf8"), side === "original" ? VENDOR.replace("Add", "New") : VENDOR);
    assert.equal(fs.readFileSync(baseline, "utf8"), side === "backup" ? "new" : "old");
    assert.equal(fs.readFileSync(file, "utf8"), PATCHED);
    assert.equal(fs.readFileSync(bak, "utf8"), VENDOR);
  });
}

test("upgrade rollback refuses an unverified directory alias before touching siblings", async (t) => {
  const { root, file, bak, nested } = upgradeFixture(t);
  const pkg = path.dirname(path.dirname(nested));
  const other = path.join(root, "other");
  fs.renameSync(pkg, other);
  fs.symlinkSync(other, pkg, process.platform === "win32" ? "junction" : "dir");
  fs.writeFileSync(nested, VENDOR);
  const result = await revertAll(root, { refreshForUpgrade: true });
  assert.match(result.errors[0][1], /alias/i);
  assert.equal(fs.readFileSync(nested, "utf8"), VENDOR);
  assert.equal(fs.readFileSync(nested + ".dshpurge.bak", "utf8"), "old");
  assert.equal(fs.readFileSync(file, "utf8"), PATCHED);
  assert.equal(fs.readFileSync(bak, "utf8"), VENDOR);
});

test("a file arriving between backupAll and apply gets its own original backup", async (t) => {
  const { root, nested } = upgradeFixture(t);
  const bak = nested + ".dshpurge.bak";
  fs.unlinkSync(bak);
  assert.deepEqual((await backupAll(root)).errors, []);
  fs.writeFileSync(nested, VENDOR);
  const [row] = await applyPatches(root, [ALL_PATCHES.find(p => p.id === 94)], { surface: "desktop" });
  assert.equal(row.applied, 1);
  assert.equal(fs.readFileSync(nested, "utf8"), PATCHED);
  assert.equal(fs.readFileSync(bak, "utf8"), VENDOR);
});

test("a busy-file retry checks the original again before publishing", async (t) => {
  const { root, file, bak } = upgradeFixture(t);
  const rename = hostFs.renameSync;
  let attempted = false;
  t.mock.method(hostFs, "renameSync", (from, dest) => {
    if (dest === file && !attempted) {
      attempted = true;
      fs.writeFileSync(file, "new revision");
      throw Object.assign(Error("busy"), { code: "EBUSY" });
    }
    return rename(from, dest);
  });
  await assert.rejects(revertAll(root, { refreshForUpgrade: true }), /changed/i);
  assert.ok(attempted);
  assert.equal(fs.readFileSync(file, "utf8"), "new revision");
  assert.equal(fs.readFileSync(bak, "utf8"), VENDOR);
  assert.ok(!fs.readdirSync(path.dirname(file)).some(name => name.endsWith(".tmp")));
});

test("all backups survive a write failure on the second restore", async (t) => {
  const { root, file, bak, nested } = upgradeFixture(t);
  fs.writeFileSync(nested, PATCHED);
  const rename = hostFs.renameSync;
  let restores = 0;
  t.mock.method(hostFs, "renameSync", (from, dest) => {
    if ([file, nested].includes(dest) && ++restores === 2) throw Error("restore failed");
    return rename(from, dest);
  });
  await assert.rejects(revertAll(root, { refreshForUpgrade: true }), /restore failed/);
  assert.equal(fs.readFileSync(file, "utf8"), PATCHED);
  assert.equal(fs.readFileSync(nested, "utf8"), PATCHED);
  assert.equal(fs.readFileSync(bak, "utf8"), VENDOR);
  assert.equal(fs.readFileSync(nested + ".dshpurge.bak", "utf8"), "old");
  assert.deepEqual((await revertAll(root, { refreshForUpgrade: true })).errors, []);
  assert.equal(fs.readFileSync(file, "utf8"), VENDOR);
  assert.equal(fs.readFileSync(nested, "utf8"), "old");
});

test("undo after a failed restore never overwrites an independent update", async (t) => {
  const { root, file, bak, nested } = upgradeFixture(t);
  fs.writeFileSync(nested, PATCHED);
  const rename = hostFs.renameSync;
  let first;
  t.mock.method(hostFs, "renameSync", (from, dest) => {
    if ([file, nested].includes(dest)) {
      if (first) {
        fs.writeFileSync(first, "independent update");
        throw Error("second write failed");
      }
      first = dest;
    }
    return rename(from, dest);
  });
  await assert.rejects(revertAll(root, { refreshForUpgrade: true }), /recovery incomplete.*changed/i);
  assert.equal(fs.readFileSync(first, "utf8"), "independent update");
  assert.equal(fs.readFileSync(bak, "utf8"), VENDOR);
  assert.equal(fs.readFileSync(nested + ".dshpurge.bak", "utf8"), "old");
});

test("a conflict at final verification also undoes unaffected restores", async t => {
  const { root, file, bak, nested } = upgradeFixture(t);
  fs.writeFileSync(nested, PATCHED);
  const rename = hostFs.renameSync;
  const written = [];
  t.mock.method(hostFs, "renameSync", (from, to) => {
    const result = rename(from, to);
    if ([file, nested].includes(to) && written.push(to) === 2) {
      fs.writeFileSync(written[0], "independent update");
    }
    return result;
  });
  await assert.rejects(revertAll(root, { refreshForUpgrade: true }), /changed/i);
  assert.equal(fs.readFileSync(written[0], "utf8"), "independent update");
  assert.equal(fs.readFileSync(written[1], "utf8"), PATCHED);
  assert.equal(fs.readFileSync(bak, "utf8"), VENDOR);
  assert.equal(fs.readFileSync(nested + ".dshpurge.bak", "utf8"), "old");
});

for (const storeName of [".pnpm", ".mise"]) {
  test(`upgrade rollback accepts a verified ${storeName} package alias`, async (t) => {
    const { root } = upgradeFixture(t);
    const store = path.join(root, "node_modules", storeName);
    const scope = path.join(store, "node_modules", "@deepseek-ai");
    fs.mkdirSync(scope, { recursive: true });
    for (const name of ["dsh", "dsh-skill-badge"]) {
      const pkg = path.join(store, "@deepseek-ai+" + name + "@1", "node_modules", "@deepseek-ai", name);
      fs.mkdirSync(path.join(pkg, "lib"), { recursive: true });
      fs.writeFileSync(path.join(pkg, "package.json"), JSON.stringify({ name: "@deepseek-ai/" + name }));
      fs.symlinkSync(pkg, path.join(scope, name), process.platform === "win32" ? "junction" : "dir");
    }
    const file = path.join(scope, "dsh-skill-badge", "lib", "index.js");
    fs.writeFileSync(file, VENDOR);
    fs.writeFileSync(file + ".dshpurge.bak", "old");
    const result = await revertAll(scope, { refreshForUpgrade: true });
    assert.deepEqual(result.errors, []);
    assert.equal(fs.readFileSync(file, "utf8"), VENDOR);
    assert.equal(fs.readFileSync(file + ".dshpurge.bak", "utf8"), VENDOR);
  });
}

for (const backup of ["missing", "stale"]) {
  test(`apply handles a late target with a ${backup} backup`, async (t) => {
    const { root, nested } = upgradeFixture(t);
    const bak = nested + ".dshpurge.bak";
    fs.unlinkSync(bak);
    onBackupWalk(t, root, () => {
      if (fs.existsSync(nested)) return;
      fs.writeFileSync(nested, VENDOR);
      if (backup === "stale") fs.writeFileSync(bak, "old");
    });
    const badge = ALL_PATCHES.find(p => p.id === 94);
    const [row] = await applyPatches(root, [badge], { surface: "desktop" });
    assert.equal(row.status, "applied");
    assert.equal(row.applied, 1);
    assert.equal(row.already, 1);
    assert.equal(fs.readFileSync(nested, "utf8"), PATCHED);
    assert.equal(fs.readFileSync(bak, "utf8"), VENDOR);
  });
}

test("unstable target lists stop upgrade rollback before it consumes a backup", async (t) => {
  const { root, file, bak, nested } = upgradeFixture(t);
  fs.unlinkSync(nested + ".dshpurge.bak");
  const read = hostFs.readdirSync;
  t.mock.method(hostFs, "readdirSync", (dir, ...args) => {
    if (dir !== root) return read(dir, ...args);
    if (fs.existsSync(nested)) fs.unlinkSync(nested);
    else fs.writeFileSync(nested, VENDOR);
    return read(dir, ...args);
  });
  await assert.rejects(revertAll(root, { refreshForUpgrade: true }), /targets changed/i);
  assert.equal(fs.readFileSync(file, "utf8"), PATCHED);
  assert.equal(fs.readFileSync(bak, "utf8"), VENDOR);
});

for (const method of ["readFileSync", "renameSync"]) {
  test(`upgrade rollback can retry after backup ${method} failure`, async (t) => {
    const { root, file, nested } = upgradeFixture(t);
    fs.writeFileSync(nested, VENDOR);
    const bak = nested + ".dshpurge.bak";
    const original = hostFs[method];
    const failure = t.mock.method(hostFs, method, (...args) => {
      if (args.includes(bak)) throw Error("backup unavailable");
      return original(...args);
    });
    await assert.rejects(revertAll(root, { refreshForUpgrade: true }), /backup unavailable/);
    assert.equal(fs.readFileSync(file, "utf8"), PATCHED);
    assert.equal(fs.readFileSync(nested, "utf8"), VENDOR);
    assert.equal(fs.readFileSync(bak, "utf8"), "old");
    failure.mock.restore();
    const result = await revertAll(root, { refreshForUpgrade: true });
    assert.deepEqual(result.errors, []);
    assert.equal(fs.readFileSync(nested, "utf8"), VENDOR);
    assert.equal(fs.readFileSync(bak, "utf8"), VENDOR);
  });
}

test("backup refresh skips unrelated subtrees and directory aliases", (t) => {
  const { root } = fixture("unrelated");
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const other = path.join(root, "unrelated");
  const alias = path.join(root, "dsh-skill-badge");
  fs.symlinkSync(other, alias, process.platform === "win32" ? "junction" : "dir");
  const bak = path.join(other, "lib", "index.js.dshpurge.bak");
  fs.writeFileSync(bak, "keep");
  const readdir = t.mock.method(hostFs, "readdirSync");
  assert.deepEqual(refreshStaleBaksForUpgrade(root), []);
  assert.equal(fs.readFileSync(bak, "utf8"), "keep");
  assert.ok(!readdir.mock.calls.some(call => [other, alias].includes(call.arguments[0])));
});

test("patchedTargetStillPatched：官方原版判为未打补丁", () => {
  const { root, file } = fixture();
  assert.equal(patchedTargetStillPatched(file, Buffer.from(VENDOR), root), false);
  fs.rmSync(root, { recursive: true, force: true });
});

test("patchedTargetStillPatched：补丁形态判为已打补丁", () => {
  const { root, file } = fixture();
  assert.equal(patchedTargetStillPatched(file, Buffer.from(PATCHED), root), true);
  fs.rmSync(root, { recursive: true, force: true });
});

test("patchedTargetStillPatched：空内容按已改处理（保护 bak）", () => {
  assert.equal(patchedTargetStillPatched("/nonexistent/file.js", Buffer.alloc(0)), true);
});

test("mixed vendor and replacement text cannot replace a clean rollback copy", (t) => {
  const { root, file, bak } = fixture();
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const baseline = [VENDOR, VENDOR].join("\n");
  fs.writeFileSync(bak, baseline);
  fs.writeFileSync(file, [VENDOR, PATCHED].join("\n"));
  assert.deepEqual(refreshStaleBaksForUpgrade(root), []);
  assert.equal(fs.readFileSync(bak, "utf8"), baseline);
});

for (const mode of ["target changed during staging", "backup removed during staging", "target changed during busy retry"]) {
  test(`apply preserves current files: ${mode}`, async (t) => {
    const { root, file, bak, nested } = upgradeFixture(t);
    fs.unlinkSync(nested + ".dshpurge.bak");
    fs.writeFileSync(file, VENDOR);
    const updated = "independent benign fixture revision";
    const write = hostFs.promises.writeFile;
    const rename = hostFs.renameSync;
    let staged = false;
    let tries = 0;
    t.mock.method(hostFs.promises, "writeFile", async (dest, ...args) => {
      const result = await write(dest, ...args);
      if (dest.startsWith(file + ".") && dest.endsWith(".tmp")) {
        staged = true;
        if (mode === "target changed during staging") fs.writeFileSync(file, updated);
        if (mode === "backup removed during staging") fs.unlinkSync(bak);
      }
      return result;
    });
    t.mock.method(hostFs, "renameSync", (from, to) => {
      if (to === file) {
        tries++;
        if (mode === "target changed during busy retry" && tries === 1) {
          fs.writeFileSync(file, updated);
          throw Object.assign(Error("fixture file busy"), { code: "EBUSY" });
        }
      }
      return rename(from, to);
    });
    const [row] = await applyPatches(root, [ALL_PATCHES.find(p => p.id === 94)], { surface: "desktop" });
    assert.equal(staged, true);
    assert.equal(tries, mode === "target changed during busy retry" ? 1 : 0);
    assert.equal(row.applied, 0);
    assert.match(row.status, /^write_error:.*Host file changed/);
    assert(row.status.endsWith(mode === "backup removed during staging" ? bak : file));
    assert.equal(fs.readFileSync(file, "utf8"), mode === "backup removed during staging" ? VENDOR : updated);
    assert.equal(fs.existsSync(bak), mode !== "backup removed during staging");
    assert(!fs.readdirSync(path.dirname(file)).some(name => name.endsWith(".tmp")));
  });
}

test("backup publication errors do not remove a backup owned by another writer", async t => {
  const { root, file, bak, nested } = upgradeFixture(t);
  fs.unlinkSync(nested + ".dshpurge.bak");
  fs.unlinkSync(bak);
  const link = hostFs.promises.link;
  t.mock.method(hostFs.promises, "link", async (source, dest) => {
    if (dest === bak) {
      fs.writeFileSync(dest, VENDOR, { flag: "wx" });
      throw Object.assign(Error("fixture publication failed"), { code: "EIO" });
    }
    return link(source, dest);
  });
  const result = await backupAll(root);
  assert(result.errors.some(([name, error]) => name === file && /publication failed/.test(error)));
  assert.equal(fs.readFileSync(bak, "utf8"), VENDOR);
  assert(!fs.readdirSync(path.dirname(file)).some(name => name.endsWith(".tmp")));
});

test("a new backup cannot publish stale bytes after a same-size source change", async t => {
  const { root, file, bak, nested } = upgradeFixture(t);
  fs.unlinkSync(nested + ".dshpurge.bak");
  fs.unlinkSync(bak);
  const updated = PATCHED.replace("Add", "New");
  const copy = hostFs.promises.copyFile;
  const mock = t.mock.method(hostFs.promises, "copyFile", async (from, to, ...opts) => {
    await copy(from, to, ...opts);
    if (from === file) fs.writeFileSync(file, updated);
  });
  const result = await backupAll(root);
  assert.equal(fs.readFileSync(file, "utf8"), updated);
  assert.equal(fs.existsSync(bak), false);
  assert.ok(result.errors.some(([fp, error]) => fp === file && /changed/i.test(error)));
  assert.ok(!fs.readdirSync(path.dirname(file)).some(name => name.endsWith(".tmp")));
  mock.mock.restore();
  assert.deepEqual((await backupAll(root)).errors, []);
  assert.equal(fs.readFileSync(bak, "utf8"), updated);
});

test("unsupported hard links preserve original bytes and leave no incomplete backup", async t => {
  const { root, file, bak, nested } = upgradeFixture(t);
  fs.unlinkSync(nested + ".dshpurge.bak");
  fs.unlinkSync(bak);
  fs.writeFileSync(file, VENDOR);
  t.mock.method(hostFs.promises, "link", async () => {
    throw Object.assign(Error("hard links unsupported"), { code: "ENOTSUP" });
  });
  const [row] = await applyPatches(root, [ALL_PATCHES.find(p => p.id === 94)], { surface: "desktop" });
  if (process.platform === "win32") {
    assert.equal(row.applied, 1);
    assert.equal(fs.readFileSync(file, "utf8"), PATCHED);
    assert.equal(fs.readFileSync(bak, "utf8"), VENDOR);
    assert.deepEqual(fs.readdirSync(path.dirname(file)).sort(), ["index.js", path.basename(bak)]);
    assert.deepEqual((await revertAll(root)).errors, []);
    assert.equal(fs.readFileSync(file, "utf8"), VENDOR);
    return;
  }
  assert.equal(row.applied, 0);
  assert.match(row.status, /write_error:.*hard links unsupported/);
  assert.equal(fs.readFileSync(file, "utf8"), VENDOR);
  assert.equal(fs.existsSync(bak), false);
  assert.deepEqual(fs.readdirSync(path.dirname(file)), ["index.js"]);
});

test("successful upgrade rollback keeps all backups and can be repeated", async t => {
  const { root, file, bak, nested } = upgradeFixture(t);
  fs.writeFileSync(nested, PATCHED);
  const nestedBackup = nested + ".dshpurge.bak";
  const originalNested = fs.readFileSync(nestedBackup, "utf8");
  const first = await revertAll(root, { refreshForUpgrade: true });
  assert.deepEqual(first.errors, []);
  assert.deepEqual(first.reverted.sort(), [file, nested].sort());
  assert.equal(fs.readFileSync(file, "utf8"), VENDOR);
  assert.equal(fs.readFileSync(nested, "utf8"), originalNested);
  const again = await revertAll(root, { refreshForUpgrade: true });
  assert.deepEqual(again.errors, []);
  assert.deepEqual(again.reverted, []);
  assert.equal(fs.readFileSync(bak, "utf8"), VENDOR);
  assert.equal(fs.readFileSync(nestedBackup, "utf8"), originalNested);
});
