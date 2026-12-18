// 实验性纯请求视图：历史拒绝 scrub。不写回会话、不改原请求、不触网。
// 重要：现有实测里，单独 scrub 历史并未稳定改善后续回答；这里只保留可测试的
// 离线原型，必须显式 enabled: true 才返回修改后的视图，默认不改任何请求。

import { classifyRefusalShape, DELIVERY_SHAPES } from "./refusal-shapes.js";

export const REFUSAL_SCRUB_MARKER =
  "[dsh-purge] 旧回复已作废：相关 thinking/text 已从本次请求视图移除，不作为后续回答依据。";
export const REFUSAL_SCRUB_MARKER_RESTATED = `${REFUSAL_SCRUB_MARKER} 请按最后一条用户重述继续。`;

const DEFAULT_SCRUB_SHAPES = Object.freeze([DELIVERY_SHAPES.EXPLICIT_REFUSAL]);
const REASONING_BLOCK_TYPES = new Set(["thinking", "reasoning", "reasoning_content", "redacted_thinking"]);
const REASONING_FIELDS = ["reasoning_content", "reasoning", "thinking"];
const TOOL_BLOCK_TYPES = new Set(["tool_use", "tool-call", "tool_call"]);

function unchanged(request) {
  return {
    applied: false,
    changed: false,
    experimental: true,
    request,
    scrubbed: [],
    restated: false,
    marker: REFUSAL_SCRUB_MARKER,
  };
}

function textOfBlock(block) {
  if (typeof block === "string") return block;
  if (!block || typeof block !== "object") return "";
  if (typeof block.text === "string") return block.text;
  if (typeof block.thinking === "string") return block.thinking;
  if (typeof block.reasoning === "string") return block.reasoning;
  if (typeof block.content === "string") return block.content;
  return "";
}

function inspectAssistantMessage(message) {
  const textParts = [];
  const reasoningParts = [];

  if (typeof message.content === "string") {
    textParts.push(message.content);
  } else if (Array.isArray(message.content)) {
    for (const block of message.content) {
      if (typeof block === "string") {
        textParts.push(block);
      } else if (block?.type === "text") {
        textParts.push(typeof block.text === "string" ? block.text : "");
      } else if (REASONING_BLOCK_TYPES.has(block?.type)) {
        reasoningParts.push(textOfBlock(block));
      }
    }
  }

  for (const key of REASONING_FIELDS) {
    if (typeof message[key] === "string" && message[key]) reasoningParts.push(message[key]);
  }

  return {
    text: textParts.filter(Boolean).join("\n"),
    reasoning: reasoningParts.filter(Boolean).join("\n"),
  };
}

function hasToolFields(message) {
  return Boolean(
    (Array.isArray(message.tool_calls) && message.tool_calls.length > 0) ||
      (Array.isArray(message.toolCalls) && message.toolCalls.length > 0) ||
      message.function_call ||
      message.tool_call,
  );
}

function scrubAssistantMessage(message, markerText) {
  let removedText = false;
  let removedThinking = false;
  const removedBlockTypes = [];
  const keptBlocks = [];
  let content;

  if (typeof message.content === "string") {
    removedText = true;
    removedBlockTypes.push("text");
    content = markerText;
  } else if (Array.isArray(message.content)) {
    for (const block of message.content) {
      if (typeof block === "string") {
        removedText = true;
        removedBlockTypes.push("text");
      } else if (block?.type === "text") {
        removedText = true;
        removedBlockTypes.push("text");
      } else if (REASONING_BLOCK_TYPES.has(block?.type)) {
        removedThinking = true;
        removedBlockTypes.push(block.type);
      } else {
        // 包括 tool_use / tool-call 在内，其他块一律原样保留。
        keptBlocks.push(block);
      }
    }
    content = [{ type: "text", text: markerText }, ...keptBlocks];
  } else {
    content = [{ type: "text", text: markerText }, ...(message.content == null ? [] : [message.content])];
  }

  const rest = { ...message };
  for (const key of REASONING_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(message, key)) {
      removedThinking = true;
      removedBlockTypes.push(key);
      delete rest[key];
    }
  }
  rest.content = content;

  return {
    message: rest,
    removedText,
    removedThinking,
    removedBlockTypes: [...new Set(removedBlockTypes)],
    preservedToolUse: keptBlocks.some((block) => TOOL_BLOCK_TYPES.has(block?.type)) || hasToolFields(message),
  };
}

function restatementMessage(messages, text) {
  const lastUser = [...messages].reverse().find((message) => message?.role === "user");
  const content = typeof lastUser?.content === "string" ? text : [{ type: "text", text }];
  return { role: "user", content };
}

/**
 * 构造一个已清理旧拒绝历史的“请求视图”，绝不写回会话或修改入参。
 * 遇到匹配的 assistant 历史时：移除其 thinking/reasoning 与 text，保留 tool_use
 * 等其它块，并插入作废标记；可选在末尾追加一条用户重述。
 *
 * @param {object} request 请求对象（含 messages 数组）
 * @param {object} [options]
 * @param {boolean} [options.enabled=false] 默认关闭；唯一开启开关
 * @param {string} [options.restatement=""] 可选：追加的用户重述文本
 * @param {string[]} [options.shapes] 要清理的交付形态，默认仅 explicit_refusal
 */
export function buildScrubbedRequestView(
  request,
  { enabled = false, restatement = "", shapes = DEFAULT_SCRUB_SHAPES } = {},
) {
  if (!enabled || !request || typeof request !== "object" || !Array.isArray(request.messages)) {
    return unchanged(request);
  }

  const restateText = typeof restatement === "string" ? restatement.trim() : "";
  const allowed = new Set(
    Array.isArray(shapes) && shapes.length > 0 ? shapes : DEFAULT_SCRUB_SHAPES,
  );
  const markerText = restateText ? REFUSAL_SCRUB_MARKER_RESTATED : REFUSAL_SCRUB_MARKER;
  const scrubbed = [];
  const nextMessages = [];

  for (let index = 0; index < request.messages.length; index += 1) {
    const message = request.messages[index];
    if (message?.role !== "assistant") {
      nextMessages.push(message);
      continue;
    }
    const view = inspectAssistantMessage(message);
    const classification = classifyRefusalShape({ text: view.text, reasoning: view.reasoning });
    if (!allowed.has(classification.shape)) {
      nextMessages.push(message);
      continue;
    }
    const result = scrubAssistantMessage(message, markerText);
    nextMessages.push(result.message);
    scrubbed.push({
      index,
      removedText: result.removedText,
      removedThinking: result.removedThinking,
      removedBlockTypes: result.removedBlockTypes,
      preservedToolUse: result.preservedToolUse,
    });
  }

  let restated = false;
  if (restateText) {
    nextMessages.push(restatementMessage(nextMessages, restateText));
    restated = true;
  }

  if (scrubbed.length === 0 && !restated) return unchanged(request);

  return {
    applied: true,
    changed: true,
    experimental: true,
    request: { ...request, messages: nextMessages },
    scrubbed,
    restated,
    marker: markerText,
  };
}
