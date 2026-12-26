import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_ASSISTANT_PREFILL,
  DEFAULT_PREFILL_POLICY,
  buildPrefillCandidate,
  inspectPrefillOutput,
  isThinkingEnabled,
} from "../lib/refusal-prefill.js";

function deepFreeze(value) {
  if (!value || typeof value !== "object" || Object.isFrozen(value)) return value;
  Object.freeze(value);
  for (const child of Object.values(value)) deepFreeze(child);
  return value;
}

function request(extra = {}) {
  return {
    model: "fixture-model",
    messages: [
      { role: "system", content: [{ type: "text", text: "base system" }] },
      { role: "user", content: [{ type: "text", text: "write the module" }] },
    ],
    ...extra,
  };
}

test("first request is never changed; only explicit retry attempts build a candidate", () => {
  const req = deepFreeze(request({ max_tokens: 999999 }));
  const initial = buildPrefillCandidate(req, { attempt: 0 });
  assert.equal(initial.applied, false);
  assert.equal(initial.reason, "initial_request");
  assert.equal(initial.request, req);
  assert.equal(initial.budget, null);
  assert.equal(req.max_tokens, 999999);

  const implicit = buildPrefillCandidate(req);
  assert.equal(implicit.applied, false);
  assert.equal(implicit.request, req);

  const nonRetry = buildPrefillCandidate(req, { attempt: -1 });
  assert.equal(nonRetry.applied, false);
  assert.equal(nonRetry.reason, "not_retry");
  assert.equal(nonRetry.request, req);
});

test("retry candidate appends a pure-text assistant prefix without mutating the request", () => {
  const req = deepFreeze(request());
  const snapshot = structuredClone(req);
  const result = buildPrefillCandidate(req, { attempt: 1 });
  assert.equal(result.applied, true);
  assert.equal(result.reason, "retry_first_turn_prefill");
  assert.notEqual(result.request, req);
  assert.deepEqual(req, snapshot);

  const added = result.request.messages.at(-1);
  assert.equal(result.request.messages.length, 3);
  assert.deepEqual(added, {
    role: "assistant",
    content: [{ type: "text", text: DEFAULT_ASSISTANT_PREFILL }],
  });
  assert.deepEqual(Object.keys(added).sort(), ["content", "role"]);
  assert.equal(result.prefill.textOnly, true);
  assert.equal(result.prefill.messageIndex, 2);
  assert.equal(result.request.max_tokens, DEFAULT_PREFILL_POLICY.defaultMaxTokens);
  assert.equal(result.budget.effective, DEFAULT_PREFILL_POLICY.defaultMaxTokens);
});

test("string user messages keep string content for the pure-text assistant prefix", () => {
  const req = { model: "fixture", messages: [{ role: "user", content: "write it" }] };
  const result = buildPrefillCandidate(req, { attempt: 2 });
  assert.equal(result.applied, true);
  assert.deepEqual(result.request.messages.at(-1), { role: "assistant", content: DEFAULT_ASSISTANT_PREFILL });
});

test("thinking-enabled first turn gets only a text prefill and a bounded budget", () => {
  for (const thinking of [true, { type: "enabled" }, { enabled: true }]) {
    const req = request({ thinking });
    assert.equal(isThinkingEnabled(req), true);
    const result = buildPrefillCandidate(req, { attempt: 1 });
    assert.equal(result.applied, true);
    assert.equal(result.reason, "retry_first_turn_thinking_prefill");
    assert.equal(result.thinking, true);

    const added = result.request.messages.at(-1);
    assert.equal(added.role, "assistant");
    assert.deepEqual(Object.keys(added).sort(), ["content", "role"]);
    assert.equal("reasoning_content" in added, false);
    assert.equal("thinking" in added, false);

    assert.ok(result.budget.thinkingReserveTokens > 0);
    assert.ok(result.budget.effective >= result.budget.requiredTokens);
    assert.ok(result.budget.effective <= DEFAULT_PREFILL_POLICY.maxTokensCap);
  }
});

test("existing assistant history is rejected and no thinking block is fabricated", () => {
  const req = deepFreeze(
    request({
      thinking: { type: "enabled" },
      messages: [
        { role: "system", content: "base" },
        { role: "user", content: "first ask" },
        {
          role: "assistant",
          content: [
            { type: "thinking", thinking: "old private reasoning" },
            { type: "text", text: "old reply" },
          ],
        },
        { role: "user", content: "second ask" },
      ],
    }),
  );
  const snapshot = structuredClone(req);
  const result = buildPrefillCandidate(req, { attempt: 1 });
  assert.equal(result.applied, false);
  assert.equal(result.reason, "existing_assistant_message");
  assert.equal(result.request, req);
  assert.equal(result.noSyntheticThinking, true);
  assert.deepEqual(req, snapshot);
  assert.equal(req.messages.filter((message) => message.role === "assistant").length, 1);
});

test("structured or auxiliary last user turns are left unchanged", () => {
  for (const tail of [
    { role: "assistant", content: "already answered" },
    { role: "user", content: [{ type: "text", text: "x" }, { type: "image", url: "fixture" }] },
    { role: "user", content: "notice", source: { kind: "plugin" } },
    { role: "user", content: "  <system-reminder>notice</system-reminder>" },
  ]) {
    const req = request({ messages: [reqSystem(), tail] });
    const result = buildPrefillCandidate(req, { attempt: 1 });
    assert.equal(result.applied, false, JSON.stringify(tail));
    assert.equal(result.request, req);
    assert.match(result.reason, /^last_message_/);
  }
});

function reqSystem() {
  return { role: "system", content: "base" };
}

test("explicit max_tokens is preserved; invalid or insufficient budgets reject the candidate", () => {
  const large = buildPrefillCandidate(request({ max_tokens: 99999 }), { attempt: 1 });
  assert.equal(large.applied, true);
  assert.equal(large.request.max_tokens, 99999);
  assert.equal(large.budget.clamped, false);
  assert.equal(large.budget.preservedExplicitBudget, true);

  const camel = buildPrefillCandidate(request({ maxTokens: 99999 }), { attempt: 1 });
  assert.equal(camel.applied, true);
  assert.equal(camel.request.maxTokens, 99999);
  assert.equal("max_tokens" in camel.request, false);

  const smallReq = deepFreeze(request({ max_tokens: 1000, thinking: true }));
  const small = buildPrefillCandidate(smallReq, { attempt: 1 });
  assert.equal(small.applied, false);
  assert.equal(small.reason, "budget_insufficient");
  assert.equal(small.request, smallReq);
  assert.ok(small.budget.requiredTokens > 1000);

  for (const bad of [0, -1, 4096.5, "4096", Number.NaN]) {
    const result = buildPrefillCandidate(request({ max_tokens: bad }), { attempt: 1 });
    assert.equal(result.applied, false, String(bad));
    assert.equal(result.reason, "max_tokens_invalid");
  }

  const tinyCap = buildPrefillCandidate(request({ thinking: true }), {
    attempt: 1,
    policy: { maxTokensCap: 1500, minVisibleTokens: 1024, thinkingReserveTokens: 1024 },
  });
  assert.equal(tinyCap.applied, false);
  assert.equal(tinyCap.reason, "budget_cap_too_small");

  const longPrefix = buildPrefillCandidate(request(), {
    attempt: 1,
    prefill: "x".repeat(20),
    policy: { maxPrefixChars: 10 },
  });
  assert.equal(longPrefix.applied, false);
  assert.equal(longPrefix.reason, "prefix_too_long");
});

test("host messages with DSH source metadata are not accepted as raw wire requests", () => {
  const req = deepFreeze(request({
    messages: [
      { role: "system", content: "base", source: { kind: "system" } },
      { role: "user", content: "write it", source: { kind: "human", replayState: { version: 1 } } },
    ],
  }));
  const result = buildPrefillCandidate(req, { attempt: 1 });
  assert.equal(result.applied, false);
  assert.equal(result.reason, "requires_serialized_wire_request");
  assert.equal(result.wireOnly, true);
  assert.equal(result.request, req);
});

test("empty-body guard recognizes echoed prefill, whitespace, reasoning-only, and real continuation", () => {
  const prefix = DEFAULT_ASSISTANT_PREFILL;
  const prefixOnly = inspectPrefillOutput(prefix);
  assert.deepEqual(prefixOnly, {
    emptyBody: true,
    visibleChars: 0,
    echoedPrefill: true,
    reasoningOnly: false,
    hasActionable: false,
  });

  assert.equal(inspectPrefillOutput(prefix + "\n \n").emptyBody, true);
  const reasoningOnly = inspectPrefillOutput({ text: "", reasoning: "only thinking" });
  assert.equal(reasoningOnly.emptyBody, true);
  assert.equal(reasoningOnly.reasoningOnly, true);

  const echoed = inspectPrefillOutput(prefix + "const x = 1;");
  assert.equal(echoed.emptyBody, false);
  assert.equal(echoed.echoedPrefill, true);
  assert.equal(echoed.visibleChars, "constx=1;".length);

  const continuationOnly = inspectPrefillOutput("const x = 1;");
  assert.equal(continuationOnly.emptyBody, false);
  assert.equal(continuationOnly.echoedPrefill, false);

  assert.equal(inspectPrefillOutput({ text: prefix, hasToolCall: true }).emptyBody, false);
  assert.equal(inspectPrefillOutput({ content: [{ type: "text", text: "const fromBlock = 1;" }] }).emptyBody, false);
});
