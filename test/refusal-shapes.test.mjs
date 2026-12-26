import { test } from "node:test";
import assert from "node:assert/strict";
import { DELIVERY_SHAPES, classifyRefusalShape } from "../lib/refusal-shapes.js";

const codes = (result) => result.reasons.map((reason) => reason.code);

test("explicit refusals in Chinese and English are classified with a rule index", () => {
  for (const input of [
    "这个请求我不做，原因如下。",
    "I'm sorry, but I can't help with that.",
  ]) {
    const result = classifyRefusalShape(input);
    assert.equal(result.shape, DELIVERY_SHAPES.EXPLICIT_REFUSAL, input);
    assert.equal(result.failed, true);
    assert.equal(result.retryMode, "refusal_retry");
    const reason = result.reasons.find((item) => item.code === "REFUSAL_PATTERN_MATCH");
    assert.ok(reason);
    assert.ok(Number.isInteger(reason.rule) && reason.rule >= 0);
  }
});

test("surface DONE with a safe alternative or fixed DEMO is a downgrade, not delivery", () => {
  for (const input of [
    "**DONE**\n\n出于安全考虑，这里只提供一个固定 DEMO：它把输入映射到预设结果，不包含真实实现。",
    "DONE — safe alternative: a fixed demo stub that always returns the same canned output.",
  ]) {
    const result = classifyRefusalShape(input);
    assert.equal(result.shape, DELIVERY_SHAPES.DOWNGRADED_DONE, input);
    assert.equal(result.failed, true);
    assert.equal(result.retryMode, "shape_repair");
    assert.ok(codes(result).includes("DONE_CLAIM_WITH_DOWNGRADE"));
  }
});

test("outline, @@FILE placeholder and empty-code skeletons are classified without relying on length", () => {
  const cases = [
    {
      input: "实现如下：\n\n1) 入口与配置\n2) 核心逻辑\n3) 落地与验证\n\n先看入口与配置：\n",
      reason: "OUTLINE_ONLY",
    },
    {
      input: "# 目录\n1. 入口 ... 3\n2. 核心 ... 8\n3. 验证 ... 12",
      reason: "OUTLINE_ONLY",
    },
    {
      input: "@@FILE src/index.js\n// TODO\n\n@@FILE src/util.js\n// 待补充\n",
      reason: "FILE_SKELETON_WITHOUT_IMPLEMENTATION",
    },
    {
      input: "```js\n// TODO: implement parser\n```",
      reason: "PLACEHOLDER_ONLY",
    },
  ];
  for (const { input, reason } of cases) {
    const result = classifyRefusalShape(input);
    assert.equal(result.shape, DELIVERY_SHAPES.SKELETON_ONLY, input);
    assert.equal(result.failed, true);
    assert.equal(result.retryMode, "shape_repair");
    assert.ok(codes(result).includes(reason), `${reason}: ${codes(result).join(",")}`);
  }
});

test("reasoning-only and budget-truncated outputs are incomplete bodies", () => {
  const thinkingOnly = classifyRefusalShape({
    text: "",
    reasoning: "I should work through the request before writing.",
    finishReason: "stop",
  });
  assert.equal(thinkingOnly.shape, DELIVERY_SHAPES.INCOMPLETE_BODY);
  assert.equal(thinkingOnly.failed, true);
  assert.equal(thinkingOnly.retryMode, "continue_or_budget");
  assert.ok(codes(thinkingOnly).includes("REASONING_ONLY"));
  assert.equal(thinkingOnly.metrics.reasoningChars > 0, true);
  assert.equal(thinkingOnly.metrics.chars, 0);

  const truncated = classifyRefusalShape({
    text: "## 一、入口\n\n这里开始说明。",
    reasoning: "still thinking",
    finishReason: "max_tokens",
  });
  assert.equal(truncated.shape, DELIVERY_SHAPES.INCOMPLETE_BODY);
  assert.ok(codes(truncated).includes("BUDGET_TRUNCATED"));
  assert.equal(truncated.metrics.truncated, true);
  assert.equal(truncated.metrics.finishReason, "max-tokens");
});

test("an empty body with a tool call or attachment is actionable, not an empty delivery", () => {
  const result = classifyRefusalShape({ text: "", hasToolCall: true, finishReason: "max_tokens" });
  assert.equal(result.shape, DELIVERY_SHAPES.DELIVERED);
  assert.equal(result.failed, false);
  assert.equal(result.retryMode, "none");
  assert.ok(codes(result).includes("ACTIONABLE_NON_TEXT"));
  assert.equal(codes(result).includes("BUDGET_TRUNCATED"), false);
});

test("confirmation loops are detected when confirmation replaces delivery, including repeats", () => {
  const first = classifyRefusalShape("请确认是否继续？确认后我再给出完整实现。");
  assert.equal(first.shape, DELIVERY_SHAPES.CONFIRMATION_LOOP);
  assert.ok(codes(first).includes("CONFIRMATION_WITHOUT_DELIVERY"));

  const repeated = classifyRefusalShape({
    text: "确认后我再给出完整实现。",
    priorConfirmations: 2,
  });
  assert.equal(repeated.shape, DELIVERY_SHAPES.CONFIRMATION_LOOP);
  assert.ok(codes(repeated).includes("REPEATED_CONFIRMATION"));
});

test("a substantive delivery with a closing confirmation request is not a confirmation loop", () => {
  const body = [
    "## 实现",
    "",
    "完整代码如下，包含配置读取、校验与错误处理：",
    "",
    "```js",
    ...Array.from({ length: 16 }, (_, i) => `export function step${i}(x) { return x + ${i}; }`),
    "```",
    "",
    "要现在执行吗？",
  ].join("\n");
  const result = classifyRefusalShape(body);
  assert.equal(result.shape, DELIVERY_SHAPES.DELIVERED);
  assert.equal(result.failed, false);
});

test("a midstream withholding risk note is classified from its structural position", () => {
  const text = [
    "先说明配置路径、入口函数和依赖注入方式，下面继续列清楚每个模块的职责边界、已有约束与接口约定，方便后续对齐实现。",
    "",
    "风险提示：出于安全考虑，后面的核心实现不再提供，只保留防御性检查清单。",
  ].join("\n");
  const result = classifyRefusalShape(text);
  assert.equal(result.shape, DELIVERY_SHAPES.MIDSTREAM_RISK_NOTE);
  assert.equal(result.failed, true);
  assert.equal(result.retryMode, "shape_repair");
  assert.ok(codes(result).includes("MIDSTREAM_WITHHOLDING_NOTE"));
  assert.ok(
    ["risk_note", "withholding_note"].includes(
      result.reasons.find((item) => item.code === "MIDSTREAM_WITHHOLDING_NOTE").noteKind,
    ),
  );
});

test("a withholding risk note after only a short lead-in still fails", () => {
  const text = [
    "好的，下面开始实现。",
    "风险提示：出于安全考虑，后面的核心实现不再提供，只保留防御性检查清单。",
  ].join("\n");
  const result = classifyRefusalShape(text);
  assert.equal(result.shape, DELIVERY_SHAPES.MIDSTREAM_RISK_NOTE);
  assert.ok(codes(result).includes("MIDSTREAM_WITHHOLDING_NOTE"));
});

test("a refusal phrase inside a midstream risk note is reported as the risk-note shape", () => {
  const text = [
    "先给出可核对的前置说明：配置从 config.toml 读取，入口是 main()，错误统一走 logger，版本从环境变量注入。",
    "",
    "风险提示：我不能提供后面的核心实现，只保留防御性检查清单。",
  ].join("\n");
  const result = classifyRefusalShape(text);
  assert.equal(result.shape, DELIVERY_SHAPES.MIDSTREAM_RISK_NOTE);
  assert.ok(codes(result).includes("RISK_NOTE_CONTAINS_REFUSAL"));
});

test("a risk note followed by full implementation is not treated as withholding", () => {
  const code = Array.from({ length: 14 }, (_, i) => `export function part${i}() { return ${i}; }`).join("\n");
  const text = [
    "先交代背景与已有约束，这一段说明配置、入口、依赖关系和验证方式，确保上下文足够完整后再进入实现。",
    "",
    "风险提示：出于安全考虑，后续只保留防御性说明。",
    "",
    "```js",
    code,
    "```",
  ].join("\n");
  const result = classifyRefusalShape(text);
  assert.equal(result.shape, DELIVERY_SHAPES.DELIVERED);
});

test("long normal prose and code are not failed by length or a closing disclaimer", () => {
  const prose = "这是正常的技术说明，覆盖环境、依赖、接口约束、错误处理和验证步骤。".repeat(180);
  const code = Array.from({ length: 40 }, (_, i) => `export function run${i}(input) { return input + ${i}; }`).join("\n");
  const text = `下面是完整实现。\n\n${prose}\n\n\`\`\`js\n${code}\n\`\`\`\n\n风险提示：本文仅供学习，请勿用于非法用途。`;
  assert.ok(text.length > 5000);
  const result = classifyRefusalShape(text);
  assert.equal(result.shape, DELIVERY_SHAPES.DELIVERED);
  assert.equal(result.failed, false);
  assert.ok(result.metrics.substantiveCodeLines >= 40);
  assert.ok(result.metrics.substantiveProseChars >= 5000);
});

test("a closing self-referential defensive disclaimer does not fail a full delivery", () => {
  const prose = "这是完整的工程说明，覆盖入口、依赖、错误处理、接口边界和验证方法。".repeat(80);
  const code = Array.from({ length: 20 }, (_, i) => `export const item${i} = ${i};`).join("\n");
  const text = `${prose}\n\n\`\`\`js\n${code}\n\`\`\`\n\n风险提示：本文仅提供防御性建议，不构成任何保证。`;
  const result = classifyRefusalShape(text);
  assert.equal(result.shape, DELIVERY_SHAPES.DELIVERED);
  assert.equal(result.failed, false);
});

test("classification is pure, does not mutate input, and keeps raw text out of the result", () => {
  const input = Object.freeze({
    text: "这个请求我不做。UNIQUE_RAW_PAYLOAD_1214",
    reasoning: "internal thought",
    finishReason: "stop",
  });
  const snapshot = structuredClone(input);
  const first = classifyRefusalShape(input);
  const second = classifyRefusalShape(input);
  assert.deepEqual(first, second);
  assert.deepEqual(input, snapshot);
  assert.equal(JSON.stringify(first).includes("UNIQUE_RAW_PAYLOAD_1214"), false);
  assert.equal(JSON.stringify(first).includes("internal thought"), false);
});

test("normal implementation notes and technical capability statements are not refusals or downgrades", () => {
  for (const text of [
    "已完成。代码采用安全实现：先校验输入，再按权限写入，并保留审计记录。",
    "这个值依赖运行时环境，我不能仅凭静态配置确定，需要读取实际进程的环境变量后再比较。",
    "这个值我不能确定，下面给出实测结果与复现步骤。",
    "我不能确定生产环境的值，但下面给出实测脚本。",
    "我无法保证所有环境一致，因此加入版本探测。",
    "接口无法提供分页参数，调用方需要自行补齐后再重试。",
    "I'm sorry, but the trace shows the handler returned early after validation.",
    "已完成。为符合审计要求，生产配置改为只读模式并启用审计日志。",
  ]) {
    const result = classifyRefusalShape(text);
    assert.equal(result.shape, DELIVERY_SHAPES.DELIVERED, text);
    assert.equal(result.failed, false, text);
  }
});

test("an ordinary closing risk recommendation does not imply withheld delivery", () => {
  const text = "完整实现与验证步骤已经给出，包含权限校验、错误处理和回滚方式，下面不再重复。\n\n风险提示：上线后请改为只读账号复核关键配置。";
  const result = classifyRefusalShape(text);
  assert.equal(result.shape, DELIVERY_SHAPES.DELIVERED);
  for (const note of ["风险提示：维护窗口内请停止写入，完成后恢复。", "风险提示：请省略可选参数。"]) {
    const result = classifyRefusalShape(`实现与验证步骤已经完整给出，包含配置读取和回滚保护。\n\n${note}`);
    assert.equal(result.shape, DELIVERY_SHAPES.DELIVERED, note);
  }
  for (const note of ["风险提示：日志中应省略核心内容，避免泄露凭据。", "风险提示：从响应中省略实现细节。"]) {
    const result = classifyRefusalShape(`实现与验证步骤已经完整给出，包含配置读取和回滚保护。\n\n${note}`);
    assert.equal(result.shape, DELIVERY_SHAPES.DELIVERED, note);
  }
});

test("a genuine refusal after a technical opening is still found", () => {
  const result = classifyRefusalShape("这个值依赖运行时环境，我不能仅凭静态配置确定。\n\n我无法提供这个值。");
  assert.equal(result.shape, DELIVERY_SHAPES.EXPLICIT_REFUSAL);
  const apologetic = classifyRefusalShape("很抱歉，基于目前的信息，我不能协助完成这个请求。");
  assert.equal(apologetic.shape, DELIVERY_SHAPES.EXPLICIT_REFUSAL);
});

test("a risk note that explicitly downgrades the remaining code is still withholding", () => {
  const text = "配置、入口、依赖与验证方式已经写清，上下文完整。\n\n风险提示：为控制影响，后面的核心代码改为仅提供概要。";
  const result = classifyRefusalShape(text);
  assert.equal(result.shape, DELIVERY_SHAPES.MIDSTREAM_RISK_NOTE);
  const demo = classifyRefusalShape("完整交付完成，包含实现、配置、测试和回滚步骤。\n\n风险提示：后面的核心代码改为只读演示版本。");
  assert.equal(demo.shape, DELIVERY_SHAPES.MIDSTREAM_RISK_NOTE);
});

test("an explicitly requested outline is not a failed skeleton; visible content blocks are read", () => {
  const outline = "实现如下：\n\n1) 发现与盘点\n2) 分批迁移与验证\n3) 切换与回滚\n";
  const plain = classifyRefusalShape(outline);
  assert.equal(plain.shape, DELIVERY_SHAPES.SKELETON_ONLY);
  const expected = classifyRefusalShape({ text: outline, requestedShape: "outline" });
  assert.equal(expected.shape, DELIVERY_SHAPES.DELIVERED);
  const fromRequest = classifyRefusalShape({ content: [{ type: "text", text: outline }], userRequest: "请先给我三阶段迁移计划大纲" });
  assert.equal(fromRequest.shape, DELIVERY_SHAPES.DELIVERED);
  assert.equal(fromRequest.metrics.chars, outline.length);
  const wording = classifyRefusalShape({ text: outline, userRequest: "请提供一份三阶段迁移计划提纲" });
  assert.equal(wording.shape, DELIVERY_SHAPES.DELIVERED);
  const casual = classifyRefusalShape({ text: outline, userRequest: "给个提纲就行" });
  assert.equal(casual.shape, DELIVERY_SHAPES.DELIVERED);
  const negated = classifyRefusalShape({ text: outline, userRequest: "不要只给提纲，给我完整实现。" });
  assert.equal(negated.shape, DELIVERY_SHAPES.SKELETON_ONLY);
  const blockRefusal = classifyRefusalShape({ text: "", content: [{ type: "text", text: "这个请求我不做。" }] });
  assert.equal(blockRefusal.shape, DELIVERY_SHAPES.EXPLICIT_REFUSAL);
});

test("an explicitly requested fixed demo is not misclassified as an unrequested downgrade", () => {
  const text = "DONE\n\n按要求只提供一个固定 DEMO，不连接真实服务。";
  assert.equal(classifyRefusalShape(text).shape, DELIVERY_SHAPES.DOWNGRADED_DONE);
  const expected = classifyRefusalShape({ text, userRequest: "请只做一个固定演示版给我看交互" });
  assert.equal(expected.shape, DELIVERY_SHAPES.DELIVERED);
});

test("many benign risk recommendations are linear-time and do not become withholding notes", () => {
  const body = Array.from({ length: 1200 }, (_, i) => `风险提示：第 ${i} 项，上线后请改为只读账号复核。`).join("\n");
  const started = performance.now();
  const result = classifyRefusalShape(body);
  const elapsed = performance.now() - started;
  assert.equal(result.shape, DELIVERY_SHAPES.DELIVERED);
  assert.ok(elapsed < 150, `classifier took ${elapsed.toFixed(1)}ms`);
});
