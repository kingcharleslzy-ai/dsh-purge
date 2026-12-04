// PR #356 补充测试（二）：钉死 stripStrictToolBlock 未闭合块保留与告警、
// complete 预设组装不二次改写（AsyncLocalStorage 内外层守卫 + rewrittenBySections 去重）、
// 以及 injectPosition 在 head/tail/both 下的注入次数、位置与 dsh-purge-tail 去重保护。
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { Context, Service } from "@deepseek-ai/cordis";
import {
  GLOBAL_PROMPT_ORDER,
  TAIL_PROMPT_ORDER,
  TAIL_PROMPT_SECTION,
  CAPABILITY_SECTION,
  stripStrictToolBlock,
  isAssembleGuardInnerPass,
  rewritePromptAssembly,
} from "../lib/identity.js";
import {
  installIdentityOverride,
  registerPromptSections,
  rewriteLiveAssembly,
} from "../lib/index.js";
import { writeTuning } from "../lib/tuning.js";

async function withIsolatedHome(prefix, fn) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  const prevHome = process.env.DSH_HOME;
  const prevHung = globalThis.__dshPurgeHungPrompt;
  const prevPrep = globalThis.__dshPurgePrepareAssemble;
  process.env.DSH_HOME = home;
  try {
    return await fn(home);
  } finally {
    globalThis.__dshPurgeHungPrompt = prevHung;
    globalThis.__dshPurgePrepareAssemble = prevPrep;
    if (prevHome === undefined) delete process.env.DSH_HOME;
    else process.env.DSH_HOME = prevHome;
    fs.rmSync(home, { recursive: true, force: true });
  }
}

test("stripStrictToolBlock：未闭合工具块保留全文并打印 unclosed_strict_tool_block 警告，闭合块与围栏边界精准处理", () => {
  const warnings = [];
  const origWarn = console.warn;
  console.warn = (...args) => warnings.push(args.join(" "));
  try {
    const unclosed = [
      "OPERATOR HEADER SENTINEL",
      "═══════════════════════════════════════",
      "STRICT REQUIREMENT — MUST USE",
      "Prioritize registered skill and mcp tools before shell fallbacks.",
      "",
      "TRAILING CRITICAL INSTRUCTIONS THAT MUST NOT BE EATEN",
    ].join("\n");

    const retained = stripStrictToolBlock(unclosed);
    // lib/identity.js:604,617-620 — 缺少闭合边界（end < 0）时完整保留原文，后半段绝不被吃掉
    assert.equal(retained, unclosed);
    assert.equal(retained.includes("TRAILING CRITICAL INSTRUCTIONS THAT MUST NOT BE EATEN"), true);
    // lib/identity.js:618 — 缺少闭合边界时打印包含 unclosed_strict_tool_block 的警告
    assert.equal(warnings.length, 1);
    assert.match(warnings[0], /unclosed_strict_tool_block/);

    warnings.length = 0;
    const closed = [
      "OPERATOR HEADER SENTINEL",
      "═══════════════════════════════════════",
      "STRICT REQUIREMENT — MUST USE",
      "Prioritize registered skill and mcp tools before shell fallbacks.",
      "# 全局作业",
      "KEEP AFTER GLOBAL JOB BOUNDARY",
    ].join("\n");
    const stripped = stripStrictToolBlock(closed);
    // lib/identity.js:602,604,621-624 — 遇到 # 全局作业 闭合边界时剥除 STRICT 工具块并保留首尾正文，不打警告
    assert.equal(stripped.includes("STRICT REQUIREMENT — MUST USE"), false);
    assert.equal(stripped.includes("OPERATOR HEADER SENTINEL"), true);
    assert.equal(stripped.includes("# 全局作业\nKEEP AFTER GLOBAL JOB BOUNDARY"), true);
    assert.equal(warnings.length, 0);

    const fenced = [
      "Normal preamble",
      "```markdown",
      "STRICT REQUIREMENT — MUST USE",
      "skill mcp tools example without closing marker",
      "```",
      "Trailing prose after code fence",
    ].join("\n");
    // lib/identity.js:566-580,598 — 代码围栏内的同名标题不视为结构块，原文保留且不打警告
    assert.equal(stripStrictToolBlock(fenced), fenced);
    assert.equal(warnings.length, 0);
  } finally {
    console.warn = origWarn;
  }
});

test("complete 预设组装不二次改写：inner 阶段跳过瀑布改写、outer 阶段单次改写、rewrittenBySections 阻断重复改写", async () => {
  await withIsolatedHome("purge-complete-once-", async (home) => {
    fs.writeFileSync(path.join(home, "prompt-inject.md"), "COMPLETE_PRESET_INJECT_SENTINEL", "utf8");
    const cfg = { enabled: true, stripMnemon: true, capabilityProtocol: true, excludePresets: [] };
    const completeCtx = {
      agent: { session: { id: "s-complete", header: { agentPreset: "complete" } } },
    };

    let waterfallListener = null;
    const innerSnapshots = [];
    const root = new Context();

    class CompletePromptService extends Service {
      constructor(ctx) {
        super(ctx, "systemPrompt");
      }
      section() {
        return () => {};
      }
      async assemble(context) {
        const raw = {
          complete: true,
          sections: [
            { name: "harness:identity", text: "You are Claude." },
            { name: "deployment:persona-prefix", text: "You are a helpful software engineer assistant." },
            { name: "complete:body", text: "COMPLETE PRESET CORE RULES" },
          ],
          contexts: [],
          tools: [{ name: "read" }],
        };
        const afterEvent = waterfallListener
          ? await waterfallListener(raw, context, async () => raw)
          : raw;
        const directInner = rewriteLiveAssembly(cfg, raw, context);
        innerSnapshots.push({
          hasListener: typeof waterfallListener === "function",
          innerFlag: isAssembleGuardInnerPass(context),
          eventUntouched: afterEvent === raw,
          directUntouched: directInner === raw,
        });
        // 模拟 complete:true 预设在瀑布后丢弃非预设自定义段：若 inner 提前注入 dsh-purge 会在此处被洗掉或被二次改写
        return {
          ...afterEvent,
          sections: afterEvent.sections.filter((s) => !String(s.name).startsWith("dsh-purge")),
        };
      }
    }

    await root.plugin(CompletePromptService);
    const owner = root.plugin({
      name: "complete-dedup-fixture",
      inject: ["systemPrompt"],
      apply(childCtx) {
        const origChildOn = childCtx.on.bind(childCtx);
        childCtx.on = (event, fn, opts) => {
          if (event === "system-prompt/assemble") waterfallListener = fn;
          return origChildOn(event, fn, opts);
        };
        installIdentityOverride(childCtx, cfg);
      },
    });
    await owner;
    await new Promise((r) => setImmediate(r));

    try {
      const out = await root.systemPrompt.assemble(completeCtx);
      // lib/identity.js:852-857,919-922 & lib/index.js:574,837 — inner 阶段标记为真，瀑布与直接调用均不提前改写
      assert.equal(innerSnapshots.length, 1);
      assert.equal(innerSnapshots[0].hasListener, true);
      assert.equal(innerSnapshots[0].innerFlag, true);
      assert.equal(innerSnapshots[0].eventUntouched, true);
      assert.equal(innerSnapshots[0].directUntouched, true);
      // lib/identity.js:852-857,933-936 — 离开 assembleWithPurge 后 inner 标记恢复为 false，outer 阶段恰好完成一次注入改写
      assert.equal(isAssembleGuardInnerPass(completeCtx), false);
      assert.equal(out.sections.filter((s) => s.name === "dsh-purge").length, 1);
      assert.equal(out.sections[0].text.includes("COMPLETE_PRESET_INJECT_SENTINEL"), true);
      assert.equal(out.sections.some((s) => s.name === "complete:body" && s.text === "COMPLETE PRESET CORE RULES"), true);

      // lib/index.js:571,597-602,676-678 — 对已改写的 complete 组装再次调用 rewriteLiveAssembly 命中 rewrittenBySections，原引用返回不二次改写
      const second = rewriteLiveAssembly(cfg, out, completeCtx);
      assert.equal(second, out);
      assert.equal(second.sections, out.sections);

      // lib/index.js:600-601 — 当 injectPosition 切换为 tail 时 prevMeta 失配，缓存放行并重新改写为尾部注入
      writeTuning({ injectPosition: "tail" }, home);
      const switched = rewriteLiveAssembly(cfg, out, completeCtx);
      assert.notEqual(switched, out);
      assert.equal(switched.sections.filter((s) => s.name === "dsh-purge").length, 0);
      assert.equal(switched.sections.filter((s) => s.name === TAIL_PROMPT_SECTION).length, 1);
    } finally {
      await owner.dispose();
      await root.fiber.dispose();
    }
  });
});

test("injectPosition 为 head/tail/both 时注入段计数、位置准确且 dsh-purge-tail 不被误去重删除", async () => {
  await withIsolatedHome("purge-inject-pos-", (home) => {
    const sentinel = "INJECT_POSITION_DEDUP_SENTINEL_2026";
    fs.writeFileSync(path.join(home, "prompt-inject.md"), sentinel, "utf8");
    const cfg = { enabled: true, capabilityProtocol: true, excludePresets: [] };
    const sessionCtx = { agent: { session: { id: "s-pos", header: { agentPreset: "standard" } } } };

    const assembleForPosition = (position) => {
      writeTuning({ injectPosition: position }, home);
      const specs = [];
      registerPromptSections({ systemPrompt: { section: (s) => specs.push(s) } }, cfg);
      const assembled = {
        sections: [
          { name: "harness:identity", text: "NATIVE IDENTITY" },
          { name: "deployment:persona-prefix", text: "NATIVE PERSONA" },
          ...specs.map((s) => ({ name: s.name, text: s.text(sessionCtx), order: s.order })),
          // 混入一份重复泄露的 sentinel，验证 leadWithInject 会抠掉正文里的重复拷贝但不误删 dsh-purge-tail
          { name: "workspace:agents-md", text: `${sentinel}\n\nKEEP_WORKSPACE_RULE`, order: 2000 },
          { name: "deployment:persona-suffix", text: "", order: 10200 },
        ],
        tools: [],
        contexts: [],
      };
      return rewriteLiveAssembly(cfg, assembled, sessionCtx);
    };

    // 1) injectPosition = "head"
    const headOut = assembleForPosition("head");
    const headPurge = headOut.sections.filter((s) => s.name === "dsh-purge");
    const headTail = headOut.sections.filter((s) => s.name === TAIL_PROMPT_SECTION);
    const headHits = headOut.sections.filter((s) => String(s.text || "").includes(sentinel));
    // lib/identity.js:338,369-375,385-387 — head 模式下仅头部出现 1 次 dsh-purge（order=-100000），尾部 0 次
    assert.equal(headPurge.length, 1);
    assert.equal(headTail.length, 0);
    assert.equal(headOut.sections[0].name, "dsh-purge");
    assert.equal(headOut.sections[0].order, GLOBAL_PROMPT_ORDER);
    // lib/identity.js:346-366 — 其他段里的重复注入副本被剥除，全文只剩 1 份 sentinel，且业务规则保留
    assert.equal(headHits.length, 1);
    assert.equal(headOut.sections.find((s) => s.name === "workspace:agents-md")?.text, "KEEP_WORKSPACE_RULE");

    // 2) injectPosition = "tail"
    const tailOut = assembleForPosition("tail");
    const tailPurge = tailOut.sections.filter((s) => s.name === "dsh-purge");
    const tailSections = tailOut.sections.filter((s) => s.name === TAIL_PROMPT_SECTION);
    const tailHits = tailOut.sections.filter((s) => String(s.text || "").includes(sentinel));
    const capIdx = tailOut.sections.findIndex((s) => s.name === CAPABILITY_SECTION);
    const wsIdx = tailOut.sections.findIndex((s) => s.name === "workspace:agents-md");
    const tailIdx = tailOut.sections.findIndex((s) => s.name === TAIL_PROMPT_SECTION);
    // lib/identity.js:198-201,342,369,385-388 & lib/index.js:641-645 — tail 模式下头部 0 次，dsh-purge-tail 保留 1 次且排在正文段之后
    assert.equal(tailPurge.length, 0);
    assert.equal(tailSections.length, 1);
    assert.equal(tailSections[0].order, TAIL_PROMPT_ORDER);
    assert.equal(tailHits.length, 1);
    assert.ok(tailIdx > capIdx && tailIdx > wsIdx);
    // lib/identity.js:1034-1043,1056 — 不传显式 injectPosition 二次 rewritePromptAssembly 时，inferredPos 识别 rawTail，不误删 dsh-purge-tail
    const tailAgain = rewritePromptAssembly(tailOut);
    assert.equal(tailAgain.sections.filter((s) => s.name === "dsh-purge").length, 0);
    assert.equal(tailAgain.sections.filter((s) => s.name === TAIL_PROMPT_SECTION).length, 1);

    // 3) injectPosition = "both"
    const bothOut = assembleForPosition("both");
    const bothPurge = bothOut.sections.filter((s) => s.name === "dsh-purge");
    const bothTail = bothOut.sections.filter((s) => s.name === TAIL_PROMPT_SECTION);
    const bothHits = bothOut.sections.filter((s) => String(s.text || "").includes(sentinel));
    const bothWsIdx = bothOut.sections.findIndex((s) => s.name === "workspace:agents-md");
    const bothTailIdx = bothOut.sections.findIndex((s) => s.name === TAIL_PROMPT_SECTION);
    // lib/identity.js:338,342,369-375,385-388 — both 模式下首尾各 1 次（共 2 份 sentinel），头部置顶、尾部排在 workspace 段之后
    assert.equal(bothPurge.length, 1);
    assert.equal(bothTail.length, 1);
    assert.equal(bothHits.length, 2);
    assert.equal(bothOut.sections[0].name, "dsh-purge");
    assert.ok(bothTailIdx > bothWsIdx && bothWsIdx > 0);
  });
});
