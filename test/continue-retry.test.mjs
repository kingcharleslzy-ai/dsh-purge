import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { pathToFileURL } from "node:url";
import {
  DEFAULT_CONTINUE_RETRY,
  installContinueRetry,
  loadSettings,
  mergeConfig,
  requireResponseOutput,
} from "../lib/continue-retry.js";

async function collect(stream) {
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  return chunks;
}
async function* from(chunks) { yield* chunks; }
const stop = () => ({ type: "finish", reason: { kind: "stop" } });
function block(type, text = "") {
  return [
    { type: "block-start", index: 0, blockType: type },
    ...(type === "text" || type === "reasoning"
      ? [{ type: `${type}-delta`, index: 0, text }] : []),
    {
      type: "block-end", index: 0,
      block: type === "tool-call"
        ? { type, id: "fixture-call", name: "fixture_tool", arguments: "{}" }
        : { type, text },
    },
  ];
}

function recoveryContext(config = {}) {
  const listeners = new Map();
  const ctx = {
    on(name, handler) {
      assert.equal(listeners.has(name), false);
      listeners.set(name, handler);
      return () => listeners.delete(name);
    },
  };
  const runtime = installContinueRetry(ctx, { getConfig: () => mergeConfig(config, {}) });
  return { listeners, dispose: () => runtime.dispose() };
}

test("reasoning-only stop becomes EMPTY_RESPONSE without discarding usage or replay state", async () => {
  const usage = { type: "usage", usage: { inputTokens: 10, outputTokens: 18, totalTokens: 28 } };
  const finish = { ...stop(), replayState: { fixture: true } };
  const input = [...block("reasoning", "fixture reasoning"), usage, finish];
  const output = await collect(requireResponseOutput(from(input)));
  assert.deepEqual(output.slice(0, -1), input.slice(0, -1));
  assert.equal(output.at(-1).reason.kind, "error");
  assert.equal(output.at(-1).reason.failure.code, "EMPTY_RESPONSE");
  assert.equal(output.at(-1).replayState, finish.replayState);
  assert.equal(finish.reason.kind, "stop");
});

test("empty and whitespace-only stops do not complete the task", async () => {
  for (const input of [[stop()], [...block("text", " \n\t"), stop()]]) {
    const output = await collect(requireResponseOutput(from(input)));
    assert.equal(output.at(-1).reason.failure.code, "EMPTY_RESPONSE");
  }
});

test("normal and short text, tools and attachments pass through unchanged", async () => {
  for (const content of [
    block("text", "好"),
    block("text", "I cannot complete this request."),
    [...block("reasoning", "fixture"), ...block("text", "done")],
    block("tool-call"), block("image"), block("file"),
    [{ type: "tool-call", id: "legacy-call", name: "fixture_tool", arguments: "{}" }],
    [{ type: "block-end", index: 0, block: { type: "text", text: "OK" } }],
  ]) {
    const input = [...content, stop()];
    assert.deepEqual(await collect(requireResponseOutput(from(input))), input);
  }
});

test("a tool call following reasoning remains actionable", async () => {
  const input = [...block("reasoning", "fixture"), ...block("tool-call"), stop()];
  assert.deepEqual(await collect(requireResponseOutput(from(input))), input);
});

test("errors, cancellation and output limits retain their original outcomes", async () => {
  for (const reason of [
    { kind: "error", failure: { code: "AUTH", message: "fixture" } },
    { kind: "error", failure: { code: "TRANSPORT", message: "fixture" } },
    { kind: "aborted", failure: { code: "ABORTED", message: "fixture" } },
    { kind: "max-tokens" }, { kind: "tool-calls" },
  ]) {
    const input = [...block("reasoning", "fixture"), { type: "finish", reason }];
    assert.deepEqual(await collect(requireResponseOutput(from(input))), input);
  }
  const abort = new AbortController();
  abort.abort();
  const input = [...block("reasoning", "fixture"), stop()];
  assert.deepEqual(await collect(requireResponseOutput(from(input), abort.signal)), input);
});

test("chunks remain incremental and closing the consumer closes its upstream iterator", async () => {
  let advanced = false;
  let closed = false;
  const first = { type: "text-delta", index: 0, text: "hello" };
  async function* upstream() {
    try { yield first; advanced = true; yield stop(); }
    finally { closed = true; }
  }
  const stream = requireResponseOutput(upstream());
  assert.equal((await stream.next()).value, first);
  assert.equal(advanced, false);
  await stream.return();
  assert.equal(closed, true);
});

test("stream exceptions propagate rather than becoming empty successful turns", async () => {
  const error = new Error("fixture transport failure");
  async function* broken() { yield block("reasoning")[0]; throw error; }
  await assert.rejects(collect(requireResponseOutput(broken())), value => value === error);
});

test("session hook calls downstream once without changing the request or adding followups", async () => {
  const recovery = recoveryContext();
  const request = Object.freeze({ sessionId: "fixture-session", signal: new AbortController().signal });
  let calls = 0;
  try {
    const output = await collect(recovery.listeners.get("llm/stream")(request, () => {
      calls++;
      return from([...block("reasoning", "fixture"), stop()]);
    }));
    assert.equal(calls, 1);
    assert.equal(output.at(-1).reason.failure.code, "EMPTY_RESPONSE");
    assert.deepEqual(Object.keys(request), ["sessionId", "signal"]);
    assert.equal(mergeConfig({}, {}).autoContinue, false);
  } finally { recovery.dispose(); }
});

test("output detection is fresh for each request and auxiliary requests are unchanged", async () => {
  const recovery = recoveryContext();
  const hook = recovery.listeners.get("llm/stream");
  try {
    const delivered = [...block("text", "done"), stop()];
    assert.deepEqual(await collect(hook({ sessionId: "fixture" }, () => from(delivered))), delivered);
    const empty = await collect(hook({ sessionId: "fixture" }, () => from([stop()])));
    assert.equal(empty.at(-1).reason.failure.code, "EMPTY_RESPONSE");
    const auxiliary = from([stop()]);
    assert.equal(hook({}, () => auxiliary), auxiliary);
  } finally { recovery.dispose(); }
});

test("plugin fallback respects disabled retry, its existing budget and cancellation", async () => {
  for (const [config, aborted] of [[{ autoRetry: false }, false], [{ retryMax: 0 }, false], [{}, true]]) {
    const recovery = recoveryContext(config);
    const abort = new AbortController();
    if (aborted) abort.abort();
    try {
      const result = await recovery.listeners.get("agent/request-error")({
        agent: { id: "fixture" }, turn: 1, step: 1,
        failure: { code: "EMPTY_RESPONSE" }, signal: abort.signal,
      }, async () => undefined);
      assert.equal(result, undefined);
    } finally { recovery.dispose(); }
  }
  const recovery = recoveryContext();
  const payload = { agent: { id: "fixture" }, turn: 1, step: 1, failure: { code: "EMPTY_RESPONSE" } };
  try {
    const hook = recovery.listeners.get("agent/request-error");
    assert.deepEqual(await hook(payload, async () => undefined), { kind: "retry" });
    assert.equal(await hook(payload, async () => undefined), undefined);
  } finally { recovery.dispose(); }
});

test("disposal removes stream, error and status listeners", () => {
  const recovery = recoveryContext();
  assert.equal(recovery.listeners.size, 3);
  recovery.dispose();
  assert.equal(recovery.listeners.size, 0);
});

// Optional real engine check: PURGE_TEST_HOST points to a rc.5 runtime's
// node_modules/@deepseek-ai. All responses and tools stay in memory; no model
// API, filesystem tool, user profile, or installed Host file is modified.
const host = process.env.PURGE_TEST_HOST;
const hostTest = (name, fn) => test(name, { skip: !host, timeout: 10000 }, fn);
async function hostImport(name) {
  return import(pathToFileURL(path.join(host, name, "lib/index.js")));
}
async function engine({ guard = true, responses, officialRetries = 2, pluginRetry = false, tool = false }) {
  const { Context } = await hostImport("cordis");
  const llm = await hostImport("dsh-llm");
  const ctx = new Context();
  const fibers = [];
  let recovery;
  let attempts = 0;
  let executions = 0;
  const dispose = async () => {
    recovery?.dispose();
    for (const fiber of fibers.reverse()) await fiber.dispose();
  };
  try {
    for (const name of ["dsh-session", "dsh-session-projection", "dsh-agent", "dsh-system-prompt", "dsh-tools", "dsh-tool-executor-native", "dsh-llm", "dsh-agent-loop", "dsh-llm-retry"]) {
      const module = await hostImport(name);
      const fiber = ctx.plugin(module.default || module, {});
      fibers.push(fiber);
      await fiber.await();
    }
    if (guard) recovery = installContinueRetry(ctx, { getConfig: () => mergeConfig({ autoRetry: pluginRetry, autoContinue: false }, {}) });
    ctx.llm.registerAdapter(["fixture"], {
      providerInfo: () => ({ id: "fixture", name: "Local fixture" }),
      providerRetryPolicy: () => llm.resolveRetryPolicy({ mode: "normal", maxRetries: officialRetries, backoff: { initialDelayMs: 1, maxDelayMs: 1, jitterRatio: 0 } }, "fixture"),
      prepareCall: async () => ({
        model: { id: "fixture-model", name: "Local fixture", provider: "fixture" },
        stream: request => {
          attempts++;
          const response = responses[Math.min(attempts - 1, responses.length - 1)];
          return typeof response === "function" ? response(request) : from(structuredClone(response));
        },
      }),
    });
    if (tool) ctx.tools.register({
      name: "fixture_tool", description: "In-memory counter",
      parameters: { type: "object", properties: {}, additionalProperties: false },
      output: { schema: { type: "string" }, render: (_args, value) => value },
      execute: async () => { executions++; return "fixture result"; },
    });
    const agent = await ctx.agentLoop.create(`output-recovery-${randomUUID()}`, { provider: "fixture", model: "fixture-model" });
    return {
      agent, dispose,
      async run() {
        agent.followup(llm.createUserMessage({ source: { kind: "user" }, content: [{ type: "text", text: "Complete the local fixture." }] }));
        await agent.whenIdle();
        return { events: agent.session.snapshotEvents(), attempts, executions };
      },
    };
  } catch (error) { await dispose(); throw error; }
}

hostTest("rc.5 baseline reproduces a reasoning-only response completing the turn", async () => {
  const fixture = await engine({ guard: false, responses: [[...block("reasoning", "fixture"), stop()]] });
  try {
    const result = await fixture.run();
    assert.equal(result.attempts, 1);
    assert.equal(result.events.findLast(row => row.type === "turn/end").data.reason.kind, "completed");
    assert.deepEqual(result.events.findLast(row => row.type === "assistant/message").data.message.content.map(item => item.type), ["reasoning"]);
  } finally { await fixture.dispose(); }
});

hostTest("rc.5 retries reasoning-only output within one turn and step", async () => {
  const fixture = await engine({ responses: [[...block("reasoning", "fixture"), stop()], [...block("text", "done"), stop()]] });
  try {
    const result = await fixture.run();
    assert.equal(result.attempts, 2);
    for (const type of ["turn/start", "step/start", "user/message", "llm/retry"]) assert.equal(result.events.filter(row => row.type === type).length, 1, type);
    assert.equal(result.events.findLast(row => row.type === "assistant/message").data.message.content[0].text, "done");
    assert.equal(result.events.findLast(row => row.type === "turn/end").data.reason.kind, "completed");
  } finally { await fixture.dispose(); }
});

hostTest("rc.5 retry exhaustion is bounded and reports EMPTY_RESPONSE", async () => {
  const fixture = await engine({ pluginRetry: true, responses: [[...block("reasoning", "fixture"), stop()]] });
  try {
    const result = await fixture.run();
    assert.equal(result.attempts, 4); // Initial + two official retries + existing one-per-step fallback.
    const end = result.events.findLast(row => row.type === "turn/end").data.reason;
    assert.equal(end.kind, "error");
    assert.equal(end.error.code, "EMPTY_RESPONSE");
    assert.equal(result.events.filter(row => row.type === "user/message").length, 1);
  } finally { await fixture.dispose(); }
});

hostTest("rc.5 executes a tool once and preserves normal completion", async () => {
  const fixture = await engine({ tool: true, responses: [[...block("tool-call"), { type: "finish", reason: { kind: "tool-calls" } }], [...block("text", "done"), stop()]] });
  try {
    const result = await fixture.run();
    assert.equal(result.attempts, 2);
    assert.equal(result.executions, 1);
    assert.equal(result.events.filter(row => row.type === "llm/retry").length, 0);
    assert.equal(result.events.findLast(row => row.type === "turn/end").data.reason.kind, "completed");
  } finally { await fixture.dispose(); }
});

hostTest("rc.5 user cancellation does not retry or continue", async () => {
  let started;
  const ready = new Promise(resolve => { started = resolve; });
  const fixture = await engine({ pluginRetry: true, responses: [request => (async function* () {
    yield block("reasoning")[0];
    started();
    await new Promise(resolve => request.signal.addEventListener("abort", resolve, { once: true }));
    request.signal.throwIfAborted();
  })()] });
  try {
    const running = fixture.run();
    await Promise.race([ready, running.then(() => { throw new Error("Fixture ended before its request started"); })]);
    fixture.agent.cancel({ kind: "user" });
    const result = await running;
    assert.equal(result.attempts, 1);
    assert.equal(result.events.filter(row => row.type === "llm/retry").length, 0);
    assert.deepEqual(result.events.findLast(row => row.type === "turn/end").data.reason, { kind: "aborted", reason: { kind: "user" } });
  } finally { await fixture.dispose(); }
});

test("explicit tool-free requests discard complete tool blocks and fail empty finishes", async () => {
  const recovery = recoveryContext();
  try {
    const hook = recovery.listeners.get("llm/stream");
    const tool = block('tool-call');
    tool.splice(1,0,{type:'block-delta',index:0,arguments:'{}'});
    for (const fields of [{tools:[]},{header:{tools:[]}}]) {
      const req = {sessionId:'fixture',...fields};
      for (const kind of ['stop','tool-calls','tool_calls','tool-use']) {
        const finish = {type:'finish',reason:{kind},usage:{input:5}};
        const result = await collect(hook(req,()=>from([...tool,finish])));
        assert.equal(result.length,1);
        assert.equal(result[0].reason.failure.code,'EMPTY_RESPONSE');
        assert.deepEqual(result[0].usage,finish.usage);
      }
      const failure = {type:'finish',reason:{kind:'error',failure:{code:'ORIGINAL'}}};
      assert.deepEqual(await collect(hook(req,()=>from([...tool,failure]))),[failure]);
      const reply = block('text','ok');
      const end = {type:'finish',reason:{kind:'tool-calls'}};
      assert.deepEqual(await collect(hook(req,()=>from([...tool,...reply,end]))), [...reply,stop()]);
    }
    for (const fields of [{},{tools:[{name:'fixture_tool'}],header:{tools:[]}}]) {
      assert.deepEqual(await collect(hook({sessionId:'fixture',...fields},()=>from([...tool,stop()]))),[...tool,stop()]);
    }
  } finally { recovery.dispose(); }
});

test("strictOmittedTools defaults to false and strips hallucinated tool blocks on omitted tools when enabled", async () => {
  assert.equal(DEFAULT_CONTINUE_RETRY.strictOmittedTools, false);
  assert.equal(mergeConfig({}, {}).strictOmittedTools, false);

  const home = fs.mkdtempSync(path.join(os.tmpdir(), "purge-strict-omitted-"));
  try {
    fs.mkdirSync(path.join(home, "dsh-purge"), { recursive: true });
    fs.writeFileSync(
      path.join(home, "dsh-purge", "continue-retry.json"),
      JSON.stringify({ strictOmittedTools: true }),
    );
    const saved = loadSettings(home);
    const merged = mergeConfig({}, saved);
    assert.equal(merged.strictOmittedTools, true);

    const runtime = recoveryContext(merged);
    try {
      const hook = runtime.listeners.get("llm/stream");
      const tool = block("tool-call");
      tool.splice(1, 0, { type: "block-delta", index: 0, arguments: "{}" });

      // 1) Omitted tools + tool-only response -> stripped and converted to EMPTY_RESPONSE
      for (const kind of ["stop", "tool-calls", "tool_calls", "tool-use"]) {
        const finish = { type: "finish", reason: { kind }, usage: { input: 7 } };
        const result = await collect(hook({ sessionId: "fixture" }, () => from([...tool, finish])));
        assert.equal(result.length, 1);
        assert.equal(result[0].reason.failure.code, "EMPTY_RESPONSE");
        assert.deepEqual(result[0].usage, finish.usage);
      }

      // 2) Omitted tools + valid text + hallucinated tool-call -> tool stripped, finish normalized to stop
      const reply = block("text", "delivered text");
      const end = { type: "finish", reason: { kind: "tool-calls" } };
      assert.deepEqual(
        await collect(hook({ sessionId: "fixture" }, () => from([...tool, ...reply, end]))),
        [...reply, stop()],
      );

      // 3) Explicitly declared non-empty tools still pass through untouched even with strictOmittedTools: true
      assert.deepEqual(
        await collect(
          hook({ sessionId: "fixture", tools: [{ name: "fixture_tool" }] }, () => from([...tool, stop()])),
        ),
        [...tool, stop()],
      );
      assert.deepEqual(
        await collect(
          hook({ sessionId: "fixture", header: { tools: [{ name: "fixture_tool" }] } }, () => from([...tool, stop()])),
        ),
        [...tool, stop()],
      );
    } finally {
      runtime.dispose();
    }
  } finally {
    fs.rmSync(home, { recursive: true, force: true });
  }
});

test("#471 omitted tools preserve legacy calls by default and only affect session requests", async t => {
  const input = [...block("tool-call"), stop()];
  for (const strictOmittedTools of [undefined, false, "true", true]) {
    const recovery = recoveryContext({strictOmittedTools});
    t.after(recovery.dispose);
    const hook = recovery.listeners.get("llm/stream");
    const pass = request => collect(hook(request, () => from(input)));
    assert.deepEqual(await pass({}), input);
    if (strictOmittedTools !== true) assert.deepEqual(await pass({sessionId:"s"}), input);
    const empty = await pass({sessionId:"s", tools:[], header:{tools:[{name:"fixture_tool"}]}});
    assert.equal(empty.at(-1).reason.failure.code, "EMPTY_RESPONSE");
    assert.deepEqual(await pass({sessionId:"s", tools:[{name:"fixture_tool"}], header:{tools:[]}}), input);
  }
  assert.equal(mergeConfig({strictOmittedTools:true},{strictOmittedTools:false}).strictOmittedTools, false);
});

test("unselected sessions keep native stream and retry decisions",async()=>{
  const hooks=new Map();
  const runtime=installContinueRetry({on:(name,hook)=>{hooks.set(name,hook)}},{
    accepts:request=>request.agent?.id==="work",
  });
  try {
    const original=from([stop()]);
    assert.equal(hooks.get("llm/stream")({sessionId:"other"},()=>original),original);
    const payload={agent:{id:"other"},turn:1,step:1,failure:{code:"EMPTY_RESPONSE"}};
    const native={kind:"stop"};
    assert.equal(await hooks.get("agent/request-error")(payload,async()=>native),native);
    payload.agent.id="work";
    assert.deepEqual(await hooks.get("agent/request-error")(payload,async()=>undefined),{kind:"retry"});
  } finally { runtime.dispose(); }
});
