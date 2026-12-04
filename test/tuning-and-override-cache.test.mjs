// PR #356 补充测试（一）：钉死 refusalBufferChars 默认 800 与 100..16000 范围钳制，
// 以及 committedOverride / refreshHungOperator 在磁盘 prompt-inject.md 变更时的失效重读。
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { TUNING_DEFAULTS, readTuning, writeTuning } from "../lib/tuning.js";
import { DEFAULT_REFUSAL_BUFFER_CHARS, normalizeRefusalBufferChars } from "../lib/refusal-retry.js";
import {
  findOverrideFile,
  statOverrideFile,
  rememberCommittedOverride,
  peekCommittedOverride,
} from "../lib/core.js";
import { resolveInjectText } from "../lib/rules.js";
import { rewriteLiveAssembly } from "../lib/index.js";

function withIsolatedHome(prefix, fn) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  const prevHome = process.env.DSH_HOME;
  const prevHung = globalThis.__dshPurgeHungPrompt;
  process.env.DSH_HOME = home;
  try {
    return fn(home);
  } finally {
    globalThis.__dshPurgeHungPrompt = prevHung;
    if (prevHome === undefined) delete process.env.DSH_HOME;
    else process.env.DSH_HOME = prevHome;
    fs.rmSync(home, { recursive: true, force: true });
  }
}

test("refusalBufferChars 默认值直接等于 800，并在 100..16000 范围内钳制与回退", () => {
  withIsolatedHome("purge-buf-default-", (home) => {
    // lib/tuning.js:22 — TUNING_DEFAULTS.refusalBufferChars 默认值等于 800
    assert.equal(TUNING_DEFAULTS.refusalBufferChars, 800);
    // lib/refusal-retry.js:7 — 流式拒绝检测常量 DEFAULT_REFUSAL_BUFFER_CHARS 默认值等于 800
    assert.equal(DEFAULT_REFUSAL_BUFFER_CHARS, 800);
    // lib/tuning.js:48,22 — tuning.json 不存在时 readTuning(home) 返回默认 800
    assert.equal(readTuning(home).refusalBufferChars, 800);

    // lib/tuning.js:62-65 — 边界值 100 与 16000 合法保留，浮点数向下去整
    assert.equal(writeTuning({ refusalBufferChars: 100 }, home).refusalBufferChars, 100);
    assert.equal(writeTuning({ refusalBufferChars: 16000 }, home).refusalBufferChars, 16000);
    assert.equal(writeTuning({ refusalBufferChars: 1234.9 }, home).refusalBufferChars, 1234);

    // lib/tuning.js:62-65 — 越界（<100 或 >16000）及非法值回退为默认 800
    for (const invalid of [99, 0, -50, 16001, Number.NaN, "bad", null]) {
      assert.equal(writeTuning({ refusalBufferChars: invalid }, home).refusalBufferChars, 800);
    }

    // lib/tuning.js:46-47,62-65,75 — 磁盘直接写入旧字段名 bufferChars 或新值时按 mtime/size 失效重读
    const tuningFile = path.join(home, "dsh-purge", "tuning.json");
    fs.writeFileSync(tuningFile, JSON.stringify({ bufferChars: 640 }), "utf8");
    const bumped = new Date(Date.now() + 3000);
    fs.utimesSync(tuningFile, bumped, bumped);
    assert.equal(readTuning(home).refusalBufferChars, 640);

    // lib/refusal-retry.js:9-12 — normalizeRefusalBufferChars 对超上限钳制到 16000，非正数/空值回退到 800
    assert.equal(normalizeRefusalBufferChars(undefined), 800);
    assert.equal(normalizeRefusalBufferChars(0), 800);
    assert.equal(normalizeRefusalBufferChars(25000), 16000);
  });
});

test("committedOverride 不再常驻：prompt-inject.md 的 size/mtime/exists 变化时失效并重读", () => {
  withIsolatedHome("purge-override-cache-", (home) => {
    const fp = findOverrideFile(home);
    const sessionCtx = { agent: { session: { id: "s-cache", header: { agentPreset: "standard" } } } };
    const baseAssembly = () => ({
      sections: [
        { name: "harness:identity", text: "NATIVE IDENTITY" },
        { name: "deployment:persona-prefix", text: "NATIVE PERSONA" },
        { name: "workspace:agents-md", text: "WORKSPACE RULES" },
      ],
      tools: [],
      contexts: [],
    });

    // lib/core.js:2340-2347 — 文件尚未落盘时 statOverrideFile 报告 exists: false
    assert.equal(statOverrideFile(home).exists, false);

    // lib/core.js:2349-2353,2369-2379 — 落盘并 rememberCommittedOverride 后，磁盘未变时命中内存值
    fs.writeFileSync(fp, "DISK_INITIAL_V1", "utf8");
    rememberCommittedOverride(home, "PINNED_MEMORY_V1");
    assert.equal(peekCommittedOverride(home), "PINNED_MEMORY_V1");
    // lib/rules.js:247-251 — 磁盘未变时 resolveInjectText 返回已钉住的内存值
    assert.equal(resolveInjectText(home).text, "PINNED_MEMORY_V1");

    // lib/core.js:2373-2377 — 外部修改 prompt-inject.md 使 size 变化后，peekCommittedOverride 立即失效返回 null
    fs.writeFileSync(fp, "DISK_UPDATED_LONGER_PAYLOAD_V2", "utf8");
    assert.equal(peekCommittedOverride(home), null);
    // lib/rules.js:253-258 — 缓存失效后 resolveInjectText 重读磁盘新内容并按新 stat 重新记住
    assert.equal(resolveInjectText(home).text, "DISK_UPDATED_LONGER_PAYLOAD_V2");
    assert.equal(peekCommittedOverride(home), "DISK_UPDATED_LONGER_PAYLOAD_V2");
    // lib/index.js:203-214,228-230,617 — rewriteLiveAssembly / refreshHungOperator 同步拿到磁盘新正文
    const outV2 = rewriteLiveAssembly({ enabled: true }, baseAssembly(), sessionCtx);
    assert.equal(outV2.sections.some((s) => s.name === "dsh-purge" && s.text.includes("DISK_UPDATED_LONGER_PAYLOAD_V2")), true);

    // lib/core.js:2373-2377 — 即使字节长度完全相同（10 字节 -> 10 字节），只要 mtime 变化也必须失效重读
    fs.writeFileSync(fp, "SAME_LEN_A", "utf8");
    const t1 = new Date(Date.now() + 5000);
    fs.utimesSync(fp, t1, t1);
    assert.equal(resolveInjectText(home).text, "SAME_LEN_A");
    assert.equal(peekCommittedOverride(home), "SAME_LEN_A");

    fs.writeFileSync(fp, "SAME_LEN_B", "utf8");
    const t2 = new Date(Date.now() + 10000);
    fs.utimesSync(fp, t2, t2);
    assert.equal(peekCommittedOverride(home), null);
    assert.equal(resolveInjectText(home).text, "SAME_LEN_B");
    // lib/index.js:208-213,228-230 — hungCache 同样校验 mtime，同长度改写后组装立即切换到 SAME_LEN_B
    const outSameLen = rewriteLiveAssembly({ enabled: true }, baseAssembly(), sessionCtx);
    assert.equal(outSameLen.sections.some((s) => s.name === "dsh-purge" && s.text.includes("SAME_LEN_B")), true);

    // lib/core.js:2374-2376 — 删除磁盘文件后 exists 翻转（true -> false），committedOverride 失效清空
    fs.unlinkSync(fp);
    assert.equal(peekCommittedOverride(home), null);
  });
});
