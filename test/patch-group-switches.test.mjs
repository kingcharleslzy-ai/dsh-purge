// 1.7.18：权限补丁与上下文管理从"逐条 opt-in"改成"两个组开关"。
//
// 本分支变更：权限 / 沙箱 / 审批补丁（#6 #7 #8 #9 #10 #13 #14 #15 #16 #35 #51 #59 #60 #62）
// 已整体移除——其效果可由 DSH 原生 danger-full-access + approval policy: never 完全达成，
// 无需改写宿主源码。因此本文件只保留**上下文管理**开关的断言。
// 旧 tuning.json 里的 permissionPatches / askNoBlock 可读入，但会被忽略并清出有效配置。
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { ALL_PATCHES, patchEnabled } from "../lib/core.js";
import { TUNING_DEFAULTS, readTuning, writeTuning } from "../lib/tuning.js";
import { removeTreeNoFollowSync } from "../lib/remove-tree.js";

const patch = (id) => ALL_PATCHES.find((p) => p.id === id);

function home() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "purge-gate-"));
  fs.mkdirSync(path.join(root, "dsh-purge"), { recursive: true });
  return { root, close: () => removeTreeNoFollowSync(root) };
}

test("权限补丁已移除：14 条权限补丁均不在 ALL_PATCHES 中", () => {
  for (const id of [6, 7, 8, 9, 10, 13, 14, 15, 16, 35, 51, 59, 60, 62]) {
    assert.equal(patch(id), undefined, `#${id} 应已被移除`);
  }
  assert.equal(
    ALL_PATCHES.filter((p) => p && p.permissionOverride).length,
    0,
    "不应再有 permissionOverride 补丁",
  );
});

test("默认：上下文管理关", () => {
  assert.equal(TUNING_DEFAULTS.contextManagement, false);
  assert.equal(patchEnabled(patch(18), { contextManagement: false }), false);
  assert.equal(patchEnabled(patch(19), { contextManagement: false }), false);
});

test("上下文管理开关独立生效", () => {
  assert.equal(patchEnabled(patch(17), { contextManagement: false }), true);
  assert.equal(patchEnabled(patch(18), { contextManagement: false }), false);
  assert.equal(patchEnabled(patch(18), { contextManagement: true }), true);
  assert.equal(patchEnabled(patch(19), { contextManagement: true }), true);
  // 旧调用若仍带 permissionPatches，也不影响结果。
  assert.equal(patchEnabled(patch(18), { permissionPatches: false, contextManagement: true }), true);
});

test("旧口径（数组清单）语义保持不变，CLI 与老测试仍可用", () => {
  assert.equal(patchEnabled(patch(18), []), false);
  assert.equal(patchEnabled(patch(18), [18]), true);
});

test("readTuning 把旧的 extraPatches #18/#19 迁移成 contextManagement=true", () => {
  const h = home();
  try {
    fs.writeFileSync(
      path.join(h.root, "dsh-purge", "tuning.json"),
      JSON.stringify({ refusalRetry: true, extraPatches: [19] }),
    );
    const tuning = readTuning(h.root);
    assert.equal(tuning.contextManagement, true);
    assert.deepEqual(tuning.extraPatches, [19], "清单本身不清空，CLI 仍可读");
  } finally {
    h.close();
  }
});

test("旧 tuning 的 permissionPatches / askNoBlock 可读入但被忽略并清出有效配置", () => {
  const h = home();
  try {
    fs.writeFileSync(
      path.join(h.root, "dsh-purge", "tuning.json"),
      JSON.stringify({ permissionPatches: false, askNoBlock: false, contextManagement: true }),
    );
    const tuning = readTuning(h.root);
    assert.equal(tuning.contextManagement, true);
    assert.equal(tuning.boost, true);
    assert.equal("permissionPatches" in tuning, false);
    assert.equal("askNoBlock" in tuning, false);
    assert.equal("permissionPatches" in TUNING_DEFAULTS, false);
    assert.equal("askNoBlock" in TUNING_DEFAULTS, false);
    const saved = writeTuning({ contextManagement: false }, h.root);
    assert.equal(saved.contextManagement, false);
    assert.equal("permissionPatches" in saved, false);
  } finally {
    h.close();
  }
});

test("CLI 关闭 extraPatches #18/#19 与面板关闭 contextManagement 都能真正关闭", () => {
  const h1 = home();
  try {
    writeTuning({ extraPatches: [18, 19] }, h1.root);
    assert.equal(readTuning(h1.root).contextManagement, true);

    const afterCliDisable = writeTuning({ extraPatches: [] }, h1.root);
    assert.equal(afterCliDisable.contextManagement, false);
    assert.deepEqual(afterCliDisable.extraPatches, []);
    assert.equal(patchEnabled(patch(18), afterCliDisable), false);
    assert.equal(patchEnabled(patch(19), afterCliDisable), false);
  } finally {
    h1.close();
  }

  const h2 = home();
  try {
    fs.writeFileSync(
      path.join(h2.root, "dsh-purge", "tuning.json"),
      JSON.stringify({ refusalRetry: true, extraPatches: [18, 19, 99] }),
    );
    const afterUiOff = writeTuning({ contextManagement: false }, h2.root);
    assert.equal(afterUiOff.contextManagement, false);
    assert.deepEqual(afterUiOff.extraPatches, [99], "仅剥离 #18/#19，保留其他 opt-in 编号");
    assert.equal(patchEnabled(patch(18), afterUiOff), false);
    assert.equal(patchEnabled(patch(19), afterUiOff), false);
  } finally {
    h2.close();
  }
});
