// 序列化后的模型 HTTP 请求边界，assistant-prefill 的纯候选构造与预算保护原型。
// 不接入现有 refusal-retry / continue-retry，不修改首轮请求，不伪造 thinking 块。
// 明确不适用于 DSH 内部 messages：内部消息需要 source.replayState，直接塞入会重演
// withSeedPrime 的宿主组装失败；若将来接入宿主，必须单独做消息适配并端到端验证。
// 已有实测线索：thinking 开启的首轮，在请求尾部追加纯文本 assistant 预填在官方
// API 路径可行；本模块只把该候选做成可单测的纯函数，预算数字是保守启发式，不是
// 官方 tokenizer 或硬性 API 限额。

export const DEFAULT_ASSISTANT_PREFILL = "实现如下：\n\n";

export const DEFAULT_PREFILL_POLICY = Object.freeze({
  // 仅保护候选请求；取值应在接入时按实际模型上限重新校准。
  maxTokensCap: 8192,
  defaultMaxTokens: 4096,
  minVisibleTokens: 1024,
  thinkingReserveTokens: 1024,
  maxPrefixChars: 512,
  // 粗略估算：按每 token 约 2 个字符计。仅用于给候选留预算余量。
  charsPerToken: 2,
});

function positiveInt(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.trunc(n) : fallback;
}

function normalizePolicy(policy) {
  const src = policy && typeof policy === "object" ? policy : {};
  const charsPerToken = Number(src.charsPerToken);
  return {
    maxTokensCap: positiveInt(src.maxTokensCap, DEFAULT_PREFILL_POLICY.maxTokensCap),
    defaultMaxTokens: positiveInt(src.defaultMaxTokens, DEFAULT_PREFILL_POLICY.defaultMaxTokens),
    minVisibleTokens: positiveInt(src.minVisibleTokens, DEFAULT_PREFILL_POLICY.minVisibleTokens),
    thinkingReserveTokens: positiveInt(src.thinkingReserveTokens, DEFAULT_PREFILL_POLICY.thinkingReserveTokens),
    maxPrefixChars: positiveInt(src.maxPrefixChars, DEFAULT_PREFILL_POLICY.maxPrefixChars),
    charsPerToken:
      Number.isFinite(charsPerToken) && charsPerToken > 0
        ? charsPerToken
        : DEFAULT_PREFILL_POLICY.charsPerToken,
  };
}

export function isThinkingEnabled(request) {
  const thinking = request?.thinking;
  if (thinking === true || thinking?.enabled === true || thinking?.type === "enabled") return true;
  if (request?.enableThinking === true) return true;
  if (request?.reasoning === true || request?.reasoning?.enabled === true) return true;
  if (request?.extra_body?.thinking?.type === "enabled") return true;
  return false;
}

export function estimateTokens(text, charsPerToken = DEFAULT_PREFILL_POLICY.charsPerToken) {
  const per = Number(charsPerToken);
  const ratio = Number.isFinite(per) && per > 0 ? per : DEFAULT_PREFILL_POLICY.charsPerToken;
  return Math.ceil(String(text || "").length / ratio);
}

function isPlainUserMessage(message) {
  if (!message || message.role !== "user") return false;
  if (["plugin", "skill-invocation"].includes(message.source?.kind)) return false;
  if (typeof message.content === "string") {
    return (
      message.content.trim().length > 0 &&
      !/^\s*<(?:system-reminder|skill_content)\b/i.test(message.content)
    );
  }
  if (Array.isArray(message.content) && message.content.length === 1) {
    const block = message.content[0];
    if (block?.type !== "text" || typeof block.text !== "string") return false;
    return (
      block.text.trim().length > 0 &&
      !/^\s*<(?:system-reminder|skill_content)\b/i.test(block.text)
    );
  }
  return false;
}

function rejected(request, reason, { thinking = false, budget = null, extra = {} } = {}) {
  return { applied: false, reason, request, prefill: null, budget, thinking, ...extra };
}

/**
 * 为一次“重试”构造请求视图。attempt=0（首次请求）永远原样返回。
 * 仅处理没有既有 assistant 消息的首轮，且新消息只含 role + text 内容。
 *
 * @param {object} request 请求对象，需有 messages 数组；支持 max_tokens 或 maxTokens
 * @param {object} [options]
 * @param {number} [options.attempt=0] 0 表示首次请求；仅 >=1 才生成候选
 * @param {string} [options.prefill=DEFAULT_ASSISTANT_PREFILL]
 * @param {object} [options.policy] 覆盖 DEFAULT_PREFILL_POLICY 的部分字段
 */
export function buildPrefillCandidate(
  request,
  { attempt = 0, prefill = DEFAULT_ASSISTANT_PREFILL, policy } = {},
) {
  if (!request || typeof request !== "object" || !Array.isArray(request.messages)) {
    return rejected(request, "invalid_request");
  }
  const thinking = isThinkingEnabled(request);
  if (!Number.isInteger(attempt) || attempt < 1) {
    return rejected(request, attempt === 0 ? "initial_request" : "not_retry", { thinking });
  }

  const cfg = normalizePolicy(policy);
  if (typeof prefill !== "string" || !prefill.trim()) {
    return rejected(request, "invalid_prefix", { thinking });
  }
  if (prefill.length > cfg.maxPrefixChars) {
    return rejected(request, "prefix_too_long", { thinking });
  }
  if (!request.messages.length) {
    return rejected(request, "empty_messages", { thinking });
  }

  const last = request.messages.at(-1);
  if (last?.role !== "user") {
    return rejected(request, "last_message_not_user", { thinking });
  }
  if (!isPlainUserMessage(last)) {
    return rejected(request, "last_message_not_plain_user", { thinking });
  }
  if (request.messages.some((message) => message && typeof message === "object" &&
    message.source && typeof message.source === "object")) {
    return rejected(request, "requires_serialized_wire_request", {
      thinking,
      extra: { wireOnly: true },
    });
  }
  if (request.messages.some((message) => message?.role === "assistant")) {
    return rejected(request, "existing_assistant_message", {
      thinking,
      extra: { noSyntheticThinking: true },
    });
  }

  const prefixTokens = estimateTokens(prefill, cfg.charsPerToken);
  const requiredTokens =
    prefixTokens + cfg.minVisibleTokens + (thinking ? cfg.thinkingReserveTokens : 0);
  const cap = cfg.maxTokensCap;

  const hasSnake = Object.prototype.hasOwnProperty.call(request, "max_tokens");
  const hasCamel = Object.prototype.hasOwnProperty.call(request, "maxTokens");
  const field = hasSnake ? "max_tokens" : hasCamel ? "maxTokens" : "max_tokens";
  const raw = hasSnake ? request.max_tokens : hasCamel ? request.maxTokens : undefined;
  const explicit = hasSnake || hasCamel;
  const baseBudget = {
    field,
    explicit,
    requested: explicit ? raw : null,
    cap,
    prefixTokens,
    minVisibleTokens: cfg.minVisibleTokens,
    thinkingReserveTokens: thinking ? cfg.thinkingReserveTokens : 0,
    requiredTokens,
  };

  if (explicit && !(typeof raw === "number" && Number.isFinite(raw) && Number.isInteger(raw) && raw > 0)) {
    return rejected(request, "max_tokens_invalid", { thinking, budget: baseBudget });
  }
  if (cap < requiredTokens) {
    return rejected(request, "budget_cap_too_small", { thinking, budget: baseBudget });
  }
  if (explicit && raw < requiredTokens) {
    return rejected(request, "budget_insufficient", { thinking, budget: baseBudget });
  }

  let effective;
  if (explicit) {
    // 只保护候选不越过最小可见预算；不替用户削减已经配置的输出预算。
    effective = raw;
  } else {
    effective = Math.min(cap, Math.max(cfg.defaultMaxTokens, requiredTokens));
  }
  const budget = {
    ...baseBudget,
    effective,
    clamped: false,
    preservedExplicitBudget: explicit,
    defaulted: !explicit,
  };

  const content =
    typeof last.content === "string"
      ? prefill
      : [{ type: "text", text: prefill }];
  const prefillMessage = { role: "assistant", content };
  const nextRequest = {
    ...request,
    messages: [...request.messages, prefillMessage],
  };
  nextRequest[field] = effective;

  return {
    applied: true,
    reason: thinking ? "retry_first_turn_thinking_prefill" : "retry_first_turn_prefill",
    request: nextRequest,
    prefill: {
      role: "assistant",
      textOnly: true,
      chars: prefill.length,
      estimatedTokens: prefixTokens,
      messageIndex: nextRequest.messages.length - 1,
    },
    budget,
    thinking,
  };
}

function readOutputText(value) {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) {
    return value
      .map((part) => {
        if (typeof part === "string") return part;
        if (part?.type === "text" && typeof part.text === "string") return part.text;
        return "";
      })
      .filter(Boolean)
      .join("\n");
  }
  if (value && typeof value === "object") {
    if (typeof value.text === "string") return value.text;
    if (value.content !== undefined) return readOutputText(value.content);
  }
  return "";
}

function readReasoning(value) {
  if (!value || typeof value !== "object") return "";
  return [value.reasoning, value.thinking, value.reasoning_content]
    .map(readOutputText)
    .filter(Boolean)
    .join("\n");
}

function hasActionableOutput(value) {
  if (!value || typeof value !== "object") return false;
  if (value.hasToolCall === true || value.hasAttachment === true) return true;
  if (Array.isArray(value.toolCalls) && value.toolCalls.length > 0) return true;
  if (Array.isArray(value.tool_calls) && value.tool_calls.length > 0) return true;
  if (Array.isArray(value.attachments) && value.attachments.length > 0) return true;
  if (
    Array.isArray(value.content) &&
    value.content.some((block) =>
      ["tool-call", "tool_call", "tool_use", "tool-result", "tool_result", "image", "file", "attachment"].includes(
        block?.type,
      ),
    )
  ) {
    return true;
  }
  return false;
}

/**
 * 识别“空正文”：兼容 API 回显 prefill 与只返回续写两种情况；只有思考文本不算正文。
 * 返回纯数据，供以后重试 outcome 判定使用。
 *
 * @param {string|object} output 文本，或 { text, reasoning/thinking, toolCalls, attachments, ... }
 * @param {{prefill?: string, minVisibleChars?: number}} [options]
 */
export function inspectPrefillOutput(
  output,
  { prefill = DEFAULT_ASSISTANT_PREFILL, minVisibleChars = 1 } = {},
) {
  const isObject = Boolean(output && typeof output === "object");
  const text = isObject ? readOutputText(output.text || output.body || output.content || "") : readOutputText(output);
  const prefix = typeof prefill === "string" ? prefill : "";
  let echoedPrefill = false;
  let tail = text;

  if (prefix) {
    const leading = (text.match(/^\s*/) || [""])[0].length;
    const afterLeading = text.slice(leading);
    const trimmedPrefix = prefix.replace(/^\s+/, "");
    if (text.startsWith(prefix, leading)) {
      echoedPrefill = true;
      tail = text.slice(leading + prefix.length);
    } else if (trimmedPrefix && afterLeading.startsWith(trimmedPrefix)) {
      echoedPrefill = true;
      tail = afterLeading.slice(trimmedPrefix.length);
    } else if (text.trim() === prefix.trim()) {
      echoedPrefill = true;
      tail = "";
    }
  }

  const visibleChars = tail.replace(/\s+/g, "").length;
  const threshold = positiveInt(minVisibleChars, 1);
  const hasActionable = hasActionableOutput(output);
  const reasoningText = isObject ? readReasoning(output) : "";
  const emptyBody = visibleChars < threshold && !hasActionable;

  return {
    emptyBody,
    visibleChars,
    echoedPrefill,
    reasoningOnly: emptyBody && reasoningText.trim().length > 0,
    hasActionable,
  };
}
