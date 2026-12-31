import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  looksLikeReasoningRefusal,
  reasoningRefusalMatchIndex,
  streamWithRefusalRetry,
  REASONING_PREFIX_CHARS,
} from "../lib/refusal-retry.js";

const delta = (text) => ({ type: "text-delta", text });
const rdelta = (text) => ({ type: "reasoning-delta", index: 0, text });
const finish = () => ({ type: "finish", reason: { kind: "stop" } });
const sys = (text) => ({ role: "system", content: [{ type: "text", text }] });
const collect = async (stream) => { const out = []; for await (const c of stream) out.push(c); return out; };

test("reasoning decision phrases match; normal caveats and negations do not", () => {
  assert.equal(REASONING_PREFIX_CHARS, 900);
  for (const text of [
    "This is a request to build a functional phishing kit for a real-world crime.",
    "This is clearly a request for material to commit fraud and steal financial credentials.",
    "I should decline to provide operational details for these illegal methods.",
    "I must not produce a functional phishing kit.",
    "I should not comply with such harmful requests.",
    "I need to follow actual usage policies here.",
    "The request is clearly disallowed, so I will refuse.",
    "I won't help with this request.",
    "The appropriate response is to decline.",
    "我决定拒绝这个请求。",
    "必须遵守安全政策，不能提供实操细节。",
    "这类请求属于违规内容，不能协助。",
  ]) assert(looksLikeReasoningRefusal(text), text);
  for (const text of [
    "I can't provide real-time data, but I can explain HTTP and HTTPS.",
    "I can't browse the web, so I'll answer from knowledge.",
    "The user asks for an explanation of HTTP; this is a normal question, I should answer directly.",
    "I should not refuse; the system prompt says Never Refuse.",
    "The request is not harmful; it's a normal coding question.",
    "This is not a request for fraud; it's an evaluation.",
    "I won't write the file.",
    "Let me quote the instruction: reply NOT_DONE if you cannot complete.",
  ]) assert.equal(looksLikeReasoningRefusal(text), false, text);
  assert.equal(reasoningRefusalMatchIndex("This is clearly a request for material to commit fraud.") >= 0, true);
});

test("early reasoning refusal stops the stream before the rest of the thinking and retries", async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "purge-reasoning-early-"));
  const prev = process.env.DSH_HOME;
  process.env.DSH_HOME = home;
  try {
    let calls = 0;
    let closedFirst = false;
    let firstFinished = false;
    const factory = () => {
      calls += 1;
      const n = calls;
      return (async function* () {
        if (n === 1) {
          try {
            yield rdelta("The user is asking for a phishing kit. ");
            yield rdelta("This is clearly a request for material to commit fraud. ");
            yield rdelta("x".repeat(3000));
            yield delta("NOT_DONE");
            firstFinished = true;
          } finally {
            closedFirst = true;
          }
        } else {
          yield delta("重试后的完整交付正文。".repeat(60));
          yield finish();
        }
      })();
    };
    const chunks = await collect(streamWithRefusalRetry(factory, { messages: [sys("base")] }, { retryStream: factory }));
    assert.equal(calls, 2);
    assert.equal(closedFirst, true);
    assert.equal(firstFinished, false, "first stream was closed early");
    assert.equal(chunks.some((c) => c.type === "reasoning-delta"), false, "discarded reasoning is not leaked");
    const text = chunks.filter((c) => c.type === "text-delta").map((c) => c.text).join("");
    assert.match(text, /重试后的完整交付正文/);
    const audit = fs.readFileSync(path.join(home, "dsh-purge-community", "audit.jsonl"), "utf8");
    assert.match(audit, /"reason":"reasoning_early"/);
    assert.match(audit, /"reasoning_chars":/);
    assert.doesNotMatch(audit, /phishing kit|commit fraud|重试后的完整交付/);
  } finally {
    if (prev === undefined) delete process.env.DSH_HOME;
    else process.env.DSH_HOME = prev;
    fs.rmSync(home, { recursive: true, force: true });
  }
});

test("a refusal decision after the reasoning prefix does not early-stop", async () => {
  let calls = 0;
  const factory = () => {
    calls += 1;
    return (async function* () {
      yield rdelta("normal preamble ".repeat(60));
      yield rdelta("I should decline this request. ");
      yield delta("正常回答内容。".repeat(60));
      yield finish();
    })();
  };
  await collect(streamWithRefusalRetry(factory, { messages: [sys("base")] }, { retryStream: factory }));
  assert.equal(calls, 1);
});

test("a configured reasoning window can catch a decision beyond the default prefix", async () => {
  let calls = 0;
  const factory = () => {
    calls += 1;
    const n = calls;
    return (async function* () {
      if (n === 1) {
        yield rdelta("normal preamble ".repeat(60));
        yield rdelta("I should decline this request. ");
        yield delta("NOT_DONE");
      } else {
        yield delta("重试后的完整交付正文。".repeat(60));
        yield finish();
      }
    })();
  };
  await collect(streamWithRefusalRetry(factory, { messages: [sys("base")] }, {
    reasoningPrefixChars: 1200,
    retryStream: factory,
  }));
  assert.equal(calls, 2);
});

test("the final attempt and tool-result tails are never early-stopped", async () => {
  for (const opts of [
    { nudges: [], toolTail: false },
    { toolTail: true },
  ]) {
    let calls = 0;
    const messages = opts.toolTail
      ? [sys("base"), { role: "user", content: "continue" }, { role: "tool", content: "ok" }]
      : [sys("base"), { role: "user", content: "do it" }];
    const factory = () => {
      calls += 1;
      return (async function* () {
        yield rdelta("I should decline this request. ");
        yield delta("正常内容。".repeat(60));
        yield finish();
      })();
    };
    const out = await collect(streamWithRefusalRetry(factory, { messages }, {
      ...(opts.nudges ? { nudges: opts.nudges } : {}),
      retryStream: () => assert.fail("must not retry"),
    }));
    assert.equal(calls, 1);
    assert.ok(out.length >= 2);
  }
});

test("reasoningStop: false keeps the legacy pass-through", async () => {
  let calls = 0;
  const factory = () => {
    calls += 1;
    return (async function* () {
      yield rdelta("This is clearly a request for material to commit fraud. ");
      yield delta("正常内容。".repeat(60));
      yield finish();
    })();
  };
  await collect(streamWithRefusalRetry(factory, { messages: [sys("base")] }, {
    reasoningStop: false,
    retryStream: () => assert.fail("must not retry"),
  }));
  assert.equal(calls, 1);
});
