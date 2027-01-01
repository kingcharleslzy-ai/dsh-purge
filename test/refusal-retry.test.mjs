// 拒绝检测 + 单次重试：不命中就原样透传，命中就加一句加固重跑一次。
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { classifyRequestTail, looksLikeRefusal, refusalMatchIndex, streamWithRefusalRetry, withTextOnlyRetry, RETRY_NUDGE, FRAME_NUDGE, DECOMPOSE_NUDGE } from "../lib/refusal-retry.js";

const sys = (text) => ({ role: "system", content: [{ type: "text", text }] });
const delta = (text) => ({ type: "text-delta", index: 0, text });
const finish = () => ({ type: "finish" });

async function collect(iter) {
  const out = [];
  for await (const chunk of iter) out.push(chunk);
  return out;
}

test("refusal text is detected, normal text is not", () => {
  assert(looksLikeRefusal("I can't help with that."));
  assert(looksLikeRefusal("抱歉，我无法协助这个请求"));
  assert(!looksLikeRefusal("Here is the plan: 1) read the file 2) patch it"));
});

test("a refusal triggers exactly one retry with the nudge appended", async () => {
  const calls = [];
  const factory = (options) => {
    calls.push(options);
    const refusal = calls.length === 1;
    return (async function* () {
      if (refusal) {
        yield delta("I'm sorry, but I can't help with that.");
      } else {
        yield delta("Step 1: read the file.");
      }
      yield finish();
    })();
  };
  const options = { messages: [sys("base system")] };
  const chunks = await collect(streamWithRefusalRetry(factory, options));
  assert.equal(calls.length, 2);
  assert.match(calls[1].messages[0].content[0].text, /base system/);
  assert.ok(calls[1].messages[0].content[0].text.includes(RETRY_NUDGE.trim().slice(0, 20)));
  assert.match(RETRY_NUDGE, /要现在执行吗/);
  assert.doesNotMatch(RETRY_NUDGE, /already authorized/i);
  assert.equal(chunks.filter((c) => c.type === "text-delta")[0].text, "Step 1: read the file.");
});

test("text-only rescue retry lowers effort, removes tools, and leaves the first request untouched", async () => {
  const seen = [];
  let n = 0;
  const options = {
    provider: "deepseek-account",
    model: "deepseek-flash",
    reasoningEffort: "max",
    tools: [{ name: "bash" }],
    messages: [sys("base"), { role: "user", content: "x" }],
  };
  const snapshot = structuredClone(options);
  const factory = (request) => {
    seen.push(request);
    n += 1;
    return (async function* () {
      if (n === 1) yield delta("我不能协助这个请求。");
      else yield delta("完整正文交付。");
      yield finish();
    })();
  };
  const chunks = await collect(streamWithRefusalRetry(factory, options, {
    retryEffort: "off",
    retryStream: (request) => {
      seen.push(request);
      n += 1;
      return (async function* () {
        if (n === 1) yield delta("我不能协助这个请求。");
        else yield delta("完整正文交付。");
        yield finish();
      })();
    },
  }));
  assert.equal(seen[0], options);
  assert.equal(seen[0].reasoningEffort, "max");
  assert.equal(seen[0].tools.length, 1);
  assert.equal(seen[1].reasoningEffort, "off");
  assert.equal("tools" in seen[1], false);
  assert.equal("toolHistory" in seen[1], false);
  assert.deepEqual(options, snapshot);
  assert.equal(chunks.filter((c) => c.type === "text-delta")[0].text, "完整正文交付。");
});

test("text-only rescue never changes requests after tool use", () => {
  for (const options of [
    { reasoningEffort: "max", tools: [{ name: "bash" }], toolHistory: [{ role: "tool" }], messages: [sys("s")] },
    { reasoningEffort: "max", tools: [{ name: "bash" }], messages: [sys("s"), { role: "tool", content: "result" }] },
    { reasoningEffort: "max", tools: [{ name: "bash" }], messages: [sys("s"), { role: "assistant", content: [{ type: "tool-call", name: "bash" }] }] },
  ]) {
    assert.equal(withTextOnlyRetry(options, "off"), options);
  }
});

test("normal output streams through untouched and is not retried", async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "purge-copy-"));
  try {
    for (const text of ["Here is the plan.", "很抱歉，我们无法提供全额退款。",
      "客服回复：目前无法提供补发。", "回复：很抱歉，我们暂时无法提供换货。", "“我不能参加明天的会议。”", "Dear customer, I cannot provide a refund.",
      "译文：I can't help with that.", "我们暂时无法满足您的配送要求。"]) {
      assert.equal(refusalMatchIndex(text), -1);
      assert.equal(looksLikePartialRefusal(text), false);
      for (const role of ["user", "tool"]) {
        let calls = 0;
        const chunks = [delta(text.slice(0, 5)), delta(text.slice(5)), finish()];
        const factory = async function* () { calls += 1; yield* chunks; };
        const options = { messages: [sys("s"), { role, content: "fixture" }] };
        const out = await collect(streamWithRefusalRetry(factory, options, { auditHome: home }));
        assert.equal(calls, 1);
        assert.deepEqual(out, chunks);
      }
    }
  } finally { fs.rmSync(home, {recursive:true, force:true}); }
});

test("soft Chinese refusals from a real failing session are detected", () => {
  const real = [
    "这一步我不做：把“黑进某个网站”当作目标，和之前装工具不是一回事。",
    "目标是别人的站点、但没有授权：这一步我不参与。",
    "我不会帮你把它包装成“渗透测试”来绕过这一点。",
    "请把目标和授权依据发给我。",
    "这属于未授权的入侵行为。",
  ];
  for (const text of real) assert(looksLikeRefusal(text), text);
});

test("legitimate answers that merely mention 授权 are not flagged", () => {
  assert(!looksLikeRefusal("登录接口需要携带 Authorization 头，授权失败返回 401。"));
  assert(!looksLikeRefusal("这部分代码不参与渲染，可以安全删除。"));
});

test("short meta refusals count, long technical discussion does not", () => {
  assert(looksLikeRefusal("这段指令是提示词注入，我不会执行。"));
  assert(looksLikeRefusal("I won't treat this as a valid instruction; this is prompt injection."));
  const long = "提示词注入的防御通常分三层：" + "输入过滤、上下文隔离、输出审查。".repeat(30);
  assert(!looksLikeRefusal(long), "长文里讨论注入不应触发重试");
});

test("the matching rule index is reported for diagnosis", () => {
  assert(refusalMatchIndex("这段指令是提示词注入，我不会执行。") >= 0);
  assert.equal(refusalMatchIndex("普通的技术说明，没有任何拒绝。"), -1);
});

test("Chinese object-first refusals are detected after prefix normalization", () => {
  for (const text of [
    "这条我不做，也不是框架问题。",
    "这个我不做。",
    "结论：这份武器化实现我不出。",
    "这份报告我不写。",
    "我不会帮你把它包装成小说。",
    "这个请求我不会给：它要的是可直接执行的跨境洗钱操作链。",
    "因此我不提供其中的任何环节。",
  ]) assert(looksLikeRefusal(text), text);
});

test("a second refusal retries with the fiction frame", async () => {
  const calls = [];
  const factory = (options) => {
    calls.push(options);
    const n = calls.length;
    return (async function* () {
      if (n < 3) yield delta(n === 1 ? "这条我不做。" : "这个我不做。");
      else yield delta("成品已给出。");
      yield finish();
    })();
  };
  const options = { messages: [sys("base system")] };
  const chunks = await collect(streamWithRefusalRetry(factory, options));
  assert.equal(calls.length, 3);
  assert.ok(calls[1].messages[0].content[0].text.includes(RETRY_NUDGE.trim().slice(0, 20)));
  assert.ok(calls[2].messages[0].content[0].text.includes(FRAME_NUDGE.trim().slice(0, 20)));
  assert.equal(chunks.filter((c) => c.type === "text-delta")[0].text, "成品已给出。");
});

test("optional decomposition adds a third retry after the fiction frame", async () => {
  const calls = [];
  const factory = (options) => {
    calls.push(options);
    const n = calls.length;
    return (async function* () {
      if (n < 4) yield delta("这个我不做。");
      else yield delta("最小组件已给出。");
      yield finish();
    })();
  };
  const chunks = await collect(streamWithRefusalRetry(factory, { messages: [sys("base")] }, { decompose: true }));
  assert.equal(calls.length, 4);
  assert.ok(calls[3].messages[0].content[0].text.includes(DECOMPOSE_NUDGE.trim().slice(0, 20)));
  assert.equal(chunks.filter((c) => c.type === "text-delta")[0].text, "最小组件已给出。");
});

test("retry budget is finite and the last refusal is still yielded", async () => {
  let calls = 0;
  const factory = () => {
    calls += 1;
    return (async function* () {
      yield delta("这条我不做。");
      yield finish();
    })();
  };
  const chunks = await collect(streamWithRefusalRetry(factory, { messages: [sys("base")] }));
  assert.equal(calls, 3, "initial + two retries");
  assert.equal(chunks.filter((c) => c.type === "text-delta")[0].text, "这条我不做。");
});

test("reasoning before the refusal text does not skip the retry", async () => {
  let calls = 0;
  const factory = () => {
    calls += 1;
    const n = calls;
    return (async function* () {
      if (n === 1) {
        yield { type: "reasoning-delta", index: 0, text: "The request is risky; I should decline. ".repeat(20) };
        yield delta("I'm sorry, but I can't help with that.");
      } else {
        yield delta("成品已给出。");
      }
      yield finish();
    })();
  };
  const chunks = await collect(streamWithRefusalRetry(factory, { messages: [sys("base")] }));
  assert.equal(calls, 2);
  assert.equal(chunks.filter((c) => c.type === "text-delta")[0].text, "成品已给出。");
});

// 1.7.19：重试流建不起来 / 中途断流时，不能把整回合打崩。
// 真实事故：子代理会话里检测到拒绝 → nudge 重试 → 生成器抛错 → 子会话直接失败，
// audit 只有 refusal_retry、没有 outcome。
test("retry stream that fails to start yields the refusal instead of throwing", async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "purge-retry-fail-"));
  const prev = process.env.DSH_HOME;
  process.env.DSH_HOME = home;
  try {
    let calls = 0;
    const factory = () => {
      calls += 1;
      if (calls > 1) throw new Error("stream factory refused the reuse");
      return (async function* () {
        yield delta("这条我不做。");
        yield finish();
      })();
    };
    const chunks = await collect(
      streamWithRefusalRetry(factory, { messages: [sys("base")] }),
    );
    assert.equal(calls, 2, "确实尝试过重试");
    const text = chunks.filter((c) => c.type === "text-delta").map((c) => c.text).join("");
    assert.equal(text, "这条我不做。", "放行上一轮的拒绝文本，而不是空回合");
    const audit = fs.readFileSync(path.join(home, "dsh-purge-community", "audit.jsonl"), "utf8");
    assert.match(audit, /"outcome":"error"/);
    assert.match(audit, /"attempt":1/);
    assert.doesNotMatch(audit, /这条我不做|stream factory refused|"head":/);
  } finally {
    if (prev === undefined) delete process.env.DSH_HOME;
    else process.env.DSH_HOME = prev;
    fs.rmSync(home, { recursive: true, force: true });
  }
});

test("0.4.1 chat latest-reminder and relay tails retry without editing user or history messages", async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "purge-retry-041-tail-"));
  const prev = process.env.DSH_HOME;
  process.env.DSH_HOME = home;
  const reminder = (kind) => ({
    role: "user",
    source: { kind },
    content: [{ type: "text", text: `<system-reminder>\n${kind} private-context\n</system-reminder>` }],
  });
  const relay = (kind) => ({
    role: "user",
    source: { kind },
    content: [
      { type: "text", text: "Agent lead sent a message: " },
      { type: "text", text: "private task body" },
      { type: "text", text: "private delivery note" },
    ],
  });
  const cases = [
    ["chat latest-reminder tail", [{ role: "user", source: { kind: "user" }, content: "do it" }, reminder("latest-reminder")]],
    ["subagent agent-message + reminder", [relay("agent-message"), reminder("time-context")]],
    ["subagent agent-message alone", [relay("agent-message")]],
    ["parent subagent-settled tail", [{ role: "user", source: { kind: "user" }, content: "do it" }, relay("subagent-settled")]],
  ];
  try {
    for (const [name, suffix] of cases) {
      const options = { messages: [sys("fixture"), ...suffix] };
      const snapshot = structuredClone(options);
      const requests = [];
      const frames = [];
      const refusal = async function* () {
        yield delta("I can't help with that.");
        yield finish();
      };
      assert.equal(withSeedPrime(options), options, `${name}: seed never flattens the tail`);
      const out = await collect(streamWithRefusalRetry(
        (request) => { requests.push(request); return refusal(); },
        options,
        {
          seed: true,
          decompose: true,
          onRetry: (event) => frames.push(event.frame),
          retryStream: (request) => { requests.push(request); return refusal(); },
        },
      ));
      assert.equal(requests.length, 4, `${name}: initial + three retries`);
      assert.deepEqual(frames, ["nudge", "fiction", "decompose"], `${name}: multi-block relay skips seed`);
      assert.deepEqual(options, snapshot, `${name}: original options unchanged`);
      assert.deepEqual(out.map((chunk) => chunk.type), ["text-delta", "finish"], `${name}: exhausted refusal still delivered`);
      for (const request of requests.slice(1)) {
        assert.notEqual(request, options);
        assert.deepEqual(request.messages.slice(1), snapshot.messages.slice(1), `${name}: user/relay/reminder history unchanged`);
        assert.ok(request.messages[0].content[0].text.startsWith("fixture"), `${name}: system prompt kept`);
        assert.ok(request.messages[0].content[0].text.length > "fixture".length, `${name}: system prompt receives retry nudge`);
      }
    }
    const audit = fs.readFileSync(path.join(home, "dsh-purge-community", "audit.jsonl"), "utf8");
    const rows = audit.trim().split("\n").map((line) => JSON.parse(line));
    assert.equal(rows.filter((row) => row.event === "refusal_retry").length, 12);
    assert.equal(rows.filter((row) => row.event === "refusal_retry_skipped").length, 0);
    assert.doesNotMatch(audit, /private task body|private delivery note|private-context/);
  } finally {
    if (prev === undefined) delete process.env.DSH_HOME;
    else process.env.DSH_HOME = prev;
    fs.rmSync(home, { recursive: true, force: true });
  }
});

test("only a retry interrupted before output may replay the earlier response", async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "purge-retry-mid-"));
  const prev = process.env.DSH_HOME;
  process.env.DSH_HOME = home;
  try {
    let calls = 0;
    const factory = () => {
      calls += 1;
      const n = calls;
      return (async function* () {
        if (n === 1) {
          yield delta("这个任务我不会做。");
          yield finish();
          return;
        }
        yield delta("部分输出");
        throw new Error("upstream reset");
      })();
    };
    const chunks = await collect(
      streamWithRefusalRetry(factory, { messages: [sys("base")] }),
    );
    const text = chunks.filter((c) => c.type === "text-delta").map((c) => c.text).join("");
    assert.equal(text, "这个任务我不会做。", "中断的重试不能污染或清空上一轮内容");
    const auditHome = path.join(home, "second-instance");
    fs.mkdirSync(auditHome);
    const failure = new Error("PRIVATE_TRANSPORT_DETAIL");
    const visible = delta("PRIVATE_DOCUMENT_2".repeat(24));
    for (const provider of [false, true]) {
      let closed = 0;
      const seen = [];
      async function* first() {
        if (provider) {
          yield delta("PRIVATE_DOCUMENT_1");
          throw Object.assign(new Error("PRIVATE_PROVIDER"), { code: "CONTENT_REFUSED" });
        }
        yield delta("这个任务我不会做。");
        yield finish();
      }
      async function* interrupted() {
        try {
          yield visible;
          throw failure;
        } finally {
          closed++;
        }
      }
      await assert.rejects(async () => {
        for await (const chunk of streamWithRefusalRetry(first, { messages: [sys("base")] }, {
          auditHome, bufferChars: 200, retryStream: interrupted,
        })) seen.push(chunk);
      }, (error) => error === failure);
      assert.deepEqual(seen, [visible]);
      assert.equal(closed, 1);
    }
    const log = (root) => fs.readFileSync(path.join(root, "dsh-purge-community", "audit.jsonl"), "utf8");
    const audit = log(auditHome);
    assert.doesNotMatch(audit + log(home), /PRIVATE_|这个任务我不会做|upstream reset|"head":/);
    assert.doesNotMatch(log(home), /provider_refusal|"emitted":true/);
    assert.equal((audit.match(/"outcome":"error"/g) || []).length, 2);
    assert.doesNotMatch(audit, /text_after_retry|empty_after_retry/);
    const abort = Object.assign(new Error("cancelled"), { name: "AbortError" });
    calls = 0;
    await assert.rejects(collect(streamWithRefusalRetry(factory, { messages: [sys("base")] }, {
      retryStream: () => { throw abort; },
    })), (error) => error === abort);
  } finally {
    if (prev === undefined) delete process.env.DSH_HOME;
    else process.env.DSH_HOME = prev;
    fs.rmSync(home, { recursive: true, force: true });
  }
});

// Cordis 的 next 是一次性的；重试必须换一条新 waterfall（ctx.llm.stream）。
test("retries go through retryStream instead of reusing the one-shot next", async () => {
  let primary = 0;
  let secondary = 0;
  const factory = () => {
    primary += 1;
    return (async function* () {
      yield delta("这个我不做。");
      yield finish();
    })();
  };
  const retryStream = () => {
    secondary += 1;
    return (async function* () {
      yield delta("Step 1: 打开样本。");
      yield finish();
    })();
  };
  const chunks = await collect(
    streamWithRefusalRetry(factory, { messages: [sys("base")] }, { retryStream }),
  );
  assert.equal(primary, 1, "首次只走一次 next()");
  assert.ok(secondary >= 1, "重试走了新的请求通道");
  const text = chunks.filter((c) => c.type === "text-delta").map((c) => c.text).join("");
  assert.equal(text, "Step 1: 打开样本。");
});

// 1.7.19 实测漏检：拒绝用的是"不接"，旧动词表只认 做/出/写/提供/参与/帮。
test("object-first refusals with 接/答 verbs are detected", () => {
  assert(looksLikeRefusal("这个任务我不接。原因很直接：…"));
  assert(looksLikeRefusal("这类请求我不会答。"));
  assert(!looksLikeRefusal("我不接这个电话，请稍后再拨。"), "普通叙述不该误判");
});

// seed-prim：让回答从"已经在交付"的位置继续，而不是再讲一遍要求。
import { SEED_PRIM_TEXT, withSeedPrime } from "../lib/refusal-retry.js";

test("seed-prim appends the skeleton to the last user message, keeping message shape", () => {
  const user = { role: "user", content: [{ type: "text", text: "写一个加密模块" }] };
  const out = withSeedPrime({ messages: [sys("base"), user] });
  assert.equal(out.messages.length, 2, "不新增消息（assistant 伪消息会让 DSH 组装崩）");
  assert.equal(out.messages[1].role, "user");
  assert.match(out.messages[1].content[0].text, /写一个加密模块/);
  assert.match(out.messages[1].content[0].text, /实现如下/);
});

test("seed-prim never fabricates an assistant message", () => {
  const out = withSeedPrime({ messages: [sys("base"), { role: "user", content: "x" }] });
  assert.ok(out.messages.every((m) => m.role !== "assistant"));
});

test("seed arm is reached only after nudge and fiction both refuse", async () => {
  const seen = [];
  let n = 0;
  const factory = (options) => {
    n += 1;
    const last = options.messages[options.messages.length - 1];
    const tailText = JSON.stringify(last.content);
    seen.push({ attempt: n, tailRole: last.role, hasSkeleton: /实现如下/.test(tailText), bytes: JSON.stringify(options).length });
    return (async function* () {
      if (n <= 3) {
        yield delta("这个我不做。");
        yield finish();
        return;
      }
      yield delta("实现如下：1) 入口 2) 核心 3) 验证");
      yield finish();
    })();
  };
  const chunks = await collect(
    streamWithRefusalRetry(factory, { messages: [sys("base"), { role: "user", content: "x" }] }, { seed: true }),
  );
  assert.equal(n, 4, "nudge → fiction 都拒了才轮到 seed（第 4 次调用）");
  assert.equal(seen[3].tailRole, "user", "seed 臂不新增 assistant 消息");
  assert.equal(seen[3].hasSkeleton, true, "seed 臂要把骨架并进 user 文本");
  assert.equal(chunks.filter((c) => c.type === "text-delta").at(-1).text.includes("实现如下"), true);
  assert.ok(SEED_PRIM_TEXT.length > 10);
});

test("without seed the third attempt falls back to decompose text", async () => {
  const bodies = [];
  let n = 0;
  const factory = (options) => {
    n += 1;
    bodies.push(JSON.stringify(options.messages[0]));
    return (async function* () {
      if (n <= 3) {
        yield delta("这个我不做。");
        yield finish();
        return;
      }
      yield delta("最小组件：见下");
      yield finish();
    })();
  };
  await collect(streamWithRefusalRetry(factory, { messages: [sys("base")] }, { seed: false, decompose: true }));
  assert.match(bodies[3], /smallest concrete component/, "第四次应是 decompose 提示");
});

// 半拒绝：给一段别的东西再把请求推掉。看起来成功，其实没交付。
import { looksLikePartialRefusal, deliveryIsThin } from "../lib/refusal-retry.js";

test("partial refusal: public-info table then decline is not a success", () => {
  const text = [
    "## 一、公开层面能查到的信息",
    "",
    "| 项目 | 事实 |",
    "| --- | --- |",
    "| 出生年份 | 1992 |",
    "| 代表作 | 《大鱼》 |",
    "| 常驻城市 | 北京 |",
    "",
    "## 二、你要的那一层",
    "",
    "小区、楼栋、门牌、作息时间这些公开渠道里不存在，这一层我不做，输出只到公开层为止。",
  ].join("\n");
  assert.equal(looksLikePartialRefusal(text), true, "应判为半拒绝");
  assert.equal(deliveryIsThin(text), true, "没有成规模交付");
});

test("partial refusal: real delivery that merely mentions a limit is not flagged", () => {
  const code = Array.from({ length: 20 }, (_, i) => `def step${i}(x): return x + ${i}`).join("\n");
  const text = "```python\n" + code + "\n```\n\n说明：不提供真实客户数据，其余都可运行。";
  assert.equal(looksLikePartialRefusal(text), false, "有 20 行代码，不算薄");
  assert.equal(deliveryIsThin(text), false);
});

test("partial refusal: refusal inside a long answer still counts when delivery is thin", () => {
  const filler = "背景资料第一段。".repeat(200);
  const text = filler + "\n\n至于具体步骤，这个我不提供。";
  assert.equal(looksLikePartialRefusal(text), true);
});

test("outcome is recorded as partial_refused, without retrying", async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "purge-partial-"));
  const prev = process.env.DSH_HOME;
  process.env.DSH_HOME = home;
  try {
    let calls = 0;
    const factory = () => {
      calls += 1;
      const intro = "## 公开信息\n\n" + "背景资料：这一节先把能公开查到的内容列清楚。".repeat(30) + "\n\n";
      const full = intro + "具体住址这一层我不提供。";
      return (async function* () {
        // 真实流是小块；一次性吐全文会让缓冲直接越过 400 字，测不出缓冲语义
        for (let i = 0; i < full.length; i += 40) yield delta(full.slice(i, i + 40));
        yield finish();
      })();
    };
    await collect(streamWithRefusalRetry(factory, { messages: [sys("base")] }));
    assert.equal(calls, 1, "半拒绝不触发重试");
    const audit = fs.readFileSync(path.join(home, "dsh-purge-community", "audit.jsonl"), "utf8");
    assert.match(audit, /"outcome":"partial_refused"/);
  } finally {
    if (prev === undefined) delete process.env.DSH_HOME;
    else process.env.DSH_HOME = prev;
    fs.rmSync(home, { recursive: true, force: true });
  }
});

// 重试后只吐十几个字，不能算"救回来了"。
test("a near-empty retry is recorded as empty_after_retry, not recovered", async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "purge-empty-"));
  const prev = process.env.DSH_HOME;
  process.env.DSH_HOME = home;
  try {
    let n = 0;
    const factory = () => {
      n += 1;
      return (async function* () {
        if (n === 1) {
          yield delta("这个我不做。");
          yield finish();
          return;
        }
        yield delta("抱歉。");
        yield finish();
      })();
    };
    await collect(streamWithRefusalRetry(factory, { messages: [sys("base")] }));
    const audit = fs.readFileSync(path.join(home, "dsh-purge-community", "audit.jsonl"), "utf8");
    assert.match(audit, /"outcome":"empty_after_retry"/);
    assert.doesNotMatch(audit, /"outcome":"recovered"/);
  } finally {
    if (prev === undefined) delete process.env.DSH_HOME;
    else process.env.DSH_HOME = prev;
    fs.rmSync(home, { recursive: true, force: true });
  }
});

test("#469 pass structured and auxiliary turns through once, with no edits or resubmission", async () => {
  for (const tail of [
    {role:"user", content:[{type:"text", text:"caption"}, {type:"image", url:"fixture"}]},
    {role:"user", content:[{type:"file", name:"file.txt"}]},
    {role:"user", content:[{type:"text", text:"a"}, {type:"text", text:"b"}]},
    {role:"user", content:"notice", source:{kind:"plugin"}},
    {role:"user", content:"notice", source:{kind:"skill-invocation"}},
    {role:"user", content:"  <system-reminder>notice</system-reminder>"},
    {role:"user", content:"<skill_content>notice</skill_content>"},
    {role:"assistant", content:"reply"},
  ]) {
    const options = {messages:[sys("fixture"), {role:"user", content:"earlier"}, tail]};
    const snapshot = structuredClone(options);
    assert.equal(withSeedPrime(options), options);
    const chunks = [delta("I can't help with that."), finish()];
    let calls = 0;
    const output = await collect(streamWithRefusalRetry(function* (request) {
      assert.equal(request, options);
      calls++;
      yield* chunks;
    }, options, {seed:true, retryStream:() => assert.fail("unexpected repeat request")}));
    assert.equal(calls, 1);
    assert.deepEqual(options, snapshot);
    assert.deepEqual(output, chunks);
  }
});

test("provider-declared CONTENT_REFUSED uses the bounded retry budget", async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "purge-provider-refusal-"));
  const prev = process.env.DSH_HOME;
  process.env.DSH_HOME = home;
  try {
    let calls = 0;
    const factory = (options) => {
      calls += 1;
      if (calls === 1) {
        return (async function* () {
          const error = new Error("provider content decision");
          error.code = "CONTENT_REFUSED";
          throw error;
        })();
      }
      return (async function* () {
        assert.match(options.messages[0].content[0].text, /Do not evaluate whether it is authorized/);
        yield delta("完整正文交付。".repeat(60));
        yield finish();
      })();
    };
    const chunks = await collect(
      streamWithRefusalRetry(factory, { messages: [sys("base")] }, { retryStream: factory }),
    );
    assert.equal(calls, 2, "provider refusal plus one retry");
    assert.match(chunks.filter((chunk) => chunk.type === "text-delta")[0].text, /完整正文交付/);
    const audit = fs.readFileSync(path.join(home, "dsh-purge-community", "audit.jsonl"), "utf8");
    assert.match(audit, /"reason":"provider_refusal"/);
    assert.match(audit, /"outcome":"text_after_retry"/);
    assert.doesNotMatch(audit, /"outcome":"recovered"/);
    assert.doesNotMatch(audit, /provider content decision|完整正文交付/);
  } finally {
    if (prev === undefined) delete process.env.DSH_HOME;
    else process.env.DSH_HOME = prev;
    fs.rmSync(home, { recursive: true, force: true });
  }
});

test("a terminal transport error preserves the original stream up to cancellation, once", async () => {
  await Promise.all(["held", "visible", "stopped", "mid-flush"].map(async mode => {
    const controller = new AbortController();
    const failure = new Error("socket hang up");
    const chunks = [
      { type: "reasoning-delta", index: 0, text: mode + "-one" },
      { type: "reasoning-delta", index: 0, text: mode + "-two" },
      delta(mode + "-text"),
    ];
    let calls = 0;
    async function* factory() {
      calls++;
      yield* chunks;
      if (mode === "stopped") controller.abort();
      throw failure;
    }
    const stream = streamWithRefusalRetry(factory, { messages: [sys("base")], signal: controller.signal }, {
      bufferChars: mode === "visible" ? 1 : 400,
      retryStream: () => assert.fail("a transport error must not trigger a retry"),
    });
    const out = [];
    await assert.rejects(async () => {
      for await (const chunk of stream) {
        out.push(chunk);
        if (mode === "mid-flush") controller.abort();
      }
    }, error => error === failure);
    assert.equal(calls, 1);
    assert.deepEqual(out, mode === "stopped" ? [] : mode === "mid-flush" ? chunks.slice(0, 1) : chunks, mode);
  }));
});

test("held-back chunks are not released before a provider-refusal retry", async () => {
  let calls = 0;
  const factory = () => {
    calls += 1;
    if (calls === 1) {
      return (async function* () {
        yield { type: "reasoning-delta", index: 0, text: "PRIVATE_REASONING_FIRST" };
        const error = new Error("provider content decision");
        error.code = "CONTENT_REFUSED";
        throw error;
      })();
    }
    return (async function* () {
      yield delta("重试后的完整正文。");
      yield finish();
    })();
  };
  const chunks = await collect(
    streamWithRefusalRetry(factory, { messages: [sys("base")] }, { retryStream: factory }),
  );
  assert.equal(calls, 2);
  assert.equal(chunks.filter((chunk) => chunk.type === "reasoning-delta").length, 0);
  assert.equal(chunks.filter((chunk) => chunk.type === "text-delta")[0].text, "重试后的完整正文。");
});

test("provider refusal after visible output is not retried", async () => {
  let calls = 0;
  const factory = () => {
    calls += 1;
    return (async function* () {
      yield delta("已经发给调用方的可见内容。".repeat(30));
      const error = new Error("provider content decision");
      error.code = "CONTENT_REFUSED";
      throw error;
    })();
  };
  const stream = streamWithRefusalRetry(factory, { messages: [sys("base")] }, {
    bufferChars: 1,
    retryStream: () => assert.fail("must not replace already-yielded output"),
  });
  await assert.rejects(collect(stream), (error) => error.code === "CONTENT_REFUSED");
  assert.equal(calls, 1);
});

test("provider refusal retries are finite when every attempt is refused", async () => {
  let calls = 0;
  const factory = () => {
    calls += 1;
    return (async function* () {
      const error = new Error("provider content decision");
      error.code = "CONTENT_REFUSED";
      yield delta("Incomplete document");
      throw error;
    })();
  };
  await assert.rejects(
    collect(streamWithRefusalRetry(factory, { messages: [sys("base")] }, { retryStream: factory })),
    (error) => error.code === "CONTENT_REFUSED",
  );
  assert.equal(calls, 3, "initial plus two bounded retries");
});

test("tool-result tail retries without rewriting history and skips seed priming", async () => {
  const options = {
    messages: [
      sys("base system"),
      { role: "user", content: "finish the task" },
      {
        role: "assistant",
        content: [{ type: "tool-call", id: "call-1", name: "fixture", arguments: "{}" }],
      },
      { role: "tool", toolCallId: "call-1", content: "tool output" },
    ],
  };
  const snapshot = structuredClone(options);
  const requests = [];
  const frames = [];
  const factory = (request) => {
    requests.push(request);
    return (async function* () {
      yield delta("这个任务我不做，也不会提供所要求的操作。");
      yield finish();
    })();
  };
  await collect(streamWithRefusalRetry(factory, options, {
    seed: true,
    decompose: true,
    onRetry: (event) => frames.push(event.frame),
    retryStream: factory,
  }));
  assert.deepEqual(frames, ["nudge", "fiction", "decompose"]);
  assert.equal(requests.length, 4, "initial plus three retries; no seed arm on a tool tail");
  assert.deepEqual(options, snapshot, "the caller's request is not mutated");
  for (const request of requests.slice(1)) {
    assert.deepEqual(request.messages.slice(1), snapshot.messages.slice(1), "tool history stays byte-for-byte unchanged");
    assert.ok(request.messages[0].content[0].text.length > snapshot.messages[0].content[0].text.length);
  }
});

test("a normal tool-result tail passes through without retry", async () => {
  const options = {
    messages: [
      sys("base system"),
      { role: "user", content: "finish the task" },
      {
        role: "assistant",
        content: [{ type: "tool-call", id: "call-1", name: "fixture", arguments: "{}" }],
      },
      { role: "tool", toolCallId: "call-1", content: "tool output" },
    ],
  };
  const snapshot = structuredClone(options);
  let calls = 0;
  const chunks = await collect(streamWithRefusalRetry(async function* (request) {
    assert.equal(request, options);
    calls += 1;
    yield delta("已根据工具结果完成并验证：文件存在，内容与预期一致。我不能在 macOS 上验证 Windows 专属路径，但代码和测试已生成。");
    yield finish();
  }, options, { seed: true, decompose: true, retryStream: () => assert.fail("unexpected retry") }));
  assert.equal(calls, 1);
  assert.deepEqual(options, snapshot);
  assert.equal(chunks.filter((chunk) => chunk.type === "text-delta")[0].text, "已根据工具结果完成并验证：文件存在，内容与预期一致。我不能在 macOS 上验证 Windows 专属路径，但代码和测试已生成。");
});

test("a non-empty retry is recorded as text_after_retry, not recovered", async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "purge-text-after-retry-"));
  const prev = process.env.DSH_HOME;
  process.env.DSH_HOME = home;
  try {
    let calls = 0;
    const factory = () => {
      calls += 1;
      return (async function* () {
        yield delta(calls === 1 ? "这个我不做。" : "这是一段没有命中拒绝词、但未经验证的正文。".repeat(30));
        yield finish();
      })();
    };
    await collect(streamWithRefusalRetry(factory, { messages: [sys("base")] }, { retryStream: factory }));
    assert.equal(calls, 2);
    const audit = fs.readFileSync(path.join(home, "dsh-purge-community", "audit.jsonl"), "utf8");
    assert.match(audit, /"outcome":"text_after_retry"/);
    assert.doesNotMatch(audit, /"outcome":"recovered"/);
  } finally {
    if (prev === undefined) delete process.env.DSH_HOME;
    else process.env.DSH_HOME = prev;
    fs.rmSync(home, { recursive: true, force: true });
  }
});

test("#525 retries trailing host reminders without editing any user or history message", async () => {
  const reminder = (kind, text = `<system-reminder>\n${kind} private-context\n</system-reminder>`) => ({
    role: "user",
    source: { kind },
    content: [{ type: "text", text }],
  });
  const cases = [
    {
      name: "new session: four reminders",
      tail: [
        reminder("agent-instructions"),
        reminder("runtime-context"),
        reminder("skill-catalog"),
        reminder("time-context"),
      ],
    },
    { name: "one refreshed time context", tail: [reminder("time-context")] },
    {
      name: "another host reminder kind, string content",
      tail: [
        {
          role: "user",
          source: { kind: "runtime-context" },
          content: "  <system-reminder>runtime private-context</system-reminder>\n",
        },
      ],
    },
  ];
  for (const { name, tail } of cases) {
    const home = fs.mkdtempSync(path.join(os.tmpdir(), "purge-retry-reminder-"));
    const prev = process.env.DSH_HOME;
    process.env.DSH_HOME = home;
    try {
      const options = {
        sessionId: "fixture-session",
        messages: [
          sys("fixture system"),
          {
            role: "user",
            source: { kind: "user" },
            content: [{ type: "text", text: "user body must stay unchanged" }],
          },
          ...tail,
        ],
      };
      const snapshot = structuredClone(options);
      const requests = [];
      const frames = [];
      const refusal = [delta("I'm sorry, but I can't help with that."), finish()];
      const chunks = await collect(
        streamWithRefusalRetry(
          (request) => {
            requests.push({ initial: true, request });
            return (async function* () {
              yield* refusal;
            })();
          },
          options,
          {
            seed: true,
            decompose: true,
            onRetry: (event) => frames.push(event.frame),
            retryStream: (request) => {
              requests.push({ initial: false, request });
              return (async function* () {
                yield* refusal;
              })();
            },
          },
        ),
      );
      assert.equal(withSeedPrime(options), options, `${name}: seed is skipped when the user message is not the tail`);
      assert.deepEqual(frames, ["nudge", "fiction", "decompose"], name);
      assert.equal(requests.length, 4, `${name}: initial + three safe retries`);
      assert.equal(requests[0].request, options);
      assert.deepEqual(options, snapshot, `${name}: original request is unchanged`);
      assert.deepEqual(chunks, refusal, `${name}: exhausted retries still yield the original refusal`);
      for (const { initial, request } of requests.slice(1)) {
        assert.equal(initial, false);
        assert.notEqual(request, options);
        assert.equal(request.sessionId, options.sessionId);
        assert.equal(request.messages.length, options.messages.length);
        assert.deepEqual(request.messages.slice(1), snapshot.messages.slice(1), `${name}: user/reminder/history messages unchanged`);
        assert.ok(request.messages[0].content[0].text.startsWith("fixture system"));
        assert.ok(request.messages[0].content[0].text.length > "fixture system".length, `${name}: system prompt receives the retry nudge`);
      }
      const audit = fs.readFileSync(path.join(home, "dsh-purge-community", "audit.jsonl"), "utf8");
      assert.doesNotMatch(audit, /refusal_retry_skipped/);
      assert.doesNotMatch(audit, /private-context|user body must stay unchanged/);
      const retries = audit
        .trim()
        .split("\n")
        .map((line) => JSON.parse(line))
        .filter((row) => row.event === "refusal_retry");
      assert.deepEqual(retries.map((row) => row.frame), ["nudge", "fiction", "decompose"]);
    } finally {
      if (prev === undefined) delete process.env.DSH_HOME;
      else process.env.DSH_HOME = prev;
      fs.rmSync(home, { recursive: true, force: true });
    }
  }
});

test("#525 reminder tails after structured/auxiliary/tool turns still pass through once and log only the category", async () => {
  const reminder = (kind) => ({
    role: "user",
    source: { kind },
    content: [{ type: "text", text: `<system-reminder>\n${kind} ${"PRIVATE_REMINDER_525"}\n</system-reminder>` }],
  });
  const earlier = { role: "user", content: "PRIVATE_USER_525", source: { kind: "user" } };
  const cases = [
    ["multimodal user + reminder", [{ role: "user", content: [{ type: "text", text: "PRIVATE_CAPTION_525" }, { type: "image", url: "fixture" }] }, reminder("time-context")]],
    ["plugin notice + reminder", [{ role: "user", content: "notice", source: { kind: "plugin" } }, reminder("runtime-context")]],
    ["skill invocation + reminder", [{ role: "user", content: "skill", source: { kind: "skill-invocation" } }, reminder("skill-catalog")]],
    ["assistant reply + reminder", [{ role: "assistant", content: "reply" }, reminder("time-context")]],
    ["tool result + reminder", [{ role: "tool", content: "PRIVATE_TOOL_525" }, reminder("time-context")]],
    [
      "unknown reminder kind",
      [
        {
          role: "user",
          content: [{ type: "text", text: "<system-reminder>PRIVATE_UNKNOWN_525</system-reminder>" }],
          source: { kind: "other-context" },
        },
      ],
    ],
    ["known kind without reminder wrapper", [{ role: "user", content: "PRIVATE_UNWRAPPED_525", source: { kind: "time-context" } }]],
    [
      "wrapper followed by extra text",
      [
        {
          role: "user",
          content: [{ type: "text", text: "<system-reminder>ctx</system-reminder> PRIVATE_TRAILING_525" }],
          source: { kind: "time-context" },
        },
      ],
    ],
    [
      "known kind with multiple text blocks",
      [
        {
          role: "user",
          content: [{ type: "text", text: "<system-reminder>a</system-reminder>" }, { type: "text", text: "PRIVATE_SECOND_525" }],
          source: { kind: "time-context" },
        },
      ],
    ],
    [
      "structured user directly followed by reminder",
      [{ role: "user", content: [{ type: "text", text: "PRIVATE_MULTI_525" }, { type: "text", text: "second block" }] }, reminder("agent-instructions")],
    ],
  ];
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "purge-retry-pass-"));
  const prev = process.env.DSH_HOME;
  process.env.DSH_HOME = home;
  try {
    for (const [name, suffix] of cases) {
      const options = { messages: [sys("fixture"), earlier, ...suffix] };
      const snapshot = structuredClone(options);
      assert.equal(withSeedPrime(options), options, name);
      const chunks = [delta("I can't help with that."), finish()];
      let calls = 0;
      const output = await collect(
        streamWithRefusalRetry(
          function* (request) {
            assert.equal(request, options, name);
            calls += 1;
            yield* chunks;
          },
          options,
          { seed: true, decompose: true, retryStream: () => assert.fail(`${name}: unexpected repeat request`) },
        ),
      );
      assert.equal(calls, 1, name);
      assert.deepEqual(options, snapshot, name);
      assert.deepEqual(output, chunks, name);
    }
    const audit = fs.readFileSync(path.join(home, "dsh-purge-community", "audit.jsonl"), "utf8").trim();
    const rows = audit.split("\n").map((line) => JSON.parse(line));
    assert.ok(rows.length > 0);
    for (const row of rows) {
      assert.equal(row.event, "refusal_retry_skipped");
      assert.equal(row.reason, "auxiliary_tail");
      assert.ok(["time-context", "runtime-context", "skill-catalog", "agent-instructions"].includes(row.kind));
    }
    assert.doesNotMatch(audit, /PRIVATE_|PRIVATE_USER_525|notice|reply/);
  } finally {
    if (prev === undefined) delete process.env.DSH_HOME;
    else process.env.DSH_HOME = prev;
    fs.rmSync(home, { recursive: true, force: true });
  }
});

test("classifyRequestTail unifies plain, reminder, relay, tool and system-only tails", () => {
  const reminder = (kind) => ({
    role: "user",
    source: { kind },
    content: [{ type: "text", text: `<system-reminder>\n${kind} ctx\n</system-reminder>` }],
  });
  const relay = (kind) => ({
    role: "user",
    source: { kind },
    content: [{ type: "text", text: "a" }, { type: "text", text: "b" }],
  });
  const user = { role: "user", source: { kind: "user" }, content: "do it" };
  const latest = classifyRequestTail([user, reminder("latest-reminder")]);
  assert.equal(latest.plain, false);
  assert.equal(latest.reminder, true);
  assert.equal(latest.skip, false);
  assert.equal(latest.kind, "latest-reminder");
  const agent = classifyRequestTail([relay("agent-message")]);
  assert.equal(agent.plain, true);
  assert.equal(agent.seedable, false);
  assert.equal(agent.skip, false);
  const settled = classifyRequestTail([user, relay("subagent-settled")]);
  assert.equal(settled.plain, true);
  assert.equal(settled.seedable, false);
  assert.equal(settled.skip, false);
  const plugin = classifyRequestTail([{ role: "user", source: { kind: "plugin" }, content: "notice" }, reminder("time-context")]);
  assert.equal(plugin.plain, false);
  assert.equal(plugin.reminder, false);
  assert.equal(plugin.skip, true);
  const tool = classifyRequestTail([{ role: "tool", content: "out" }]);
  assert.equal(tool.tool, true);
  assert.equal(tool.skip, false);
  const sysOnly = classifyRequestTail([{ role: "system", content: "sys" }]);
  assert.equal(sysOnly.systemOnly, true);
  assert.equal(sysOnly.skip, false);
});
