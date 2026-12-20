import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  GUARD_FILE,
  MAX_RECORDS,
  classifyCompactionError,
  classifyCompactionErrorText,
  compactionSessionKey,
  createCompactionGuard,
  installCompactionGuard,
  normalizeGuardMode,
} from "../lib/compaction-guard.js";
import {
  extractStructureSummary,
} from "../lib/compaction-handoff.js";
import { streamWithRefusalRetry } from "../lib/refusal-retry.js";
import { readAudit } from "../lib/audit.js";
import { readTuning, writeTuning } from "../lib/tuning.js";

const CANARIES = [
  "CANARY_USER_TEXT_7f3a1b",
  "CANARY_ASSISTANT_REASONING_9c2d",
  "CANARY_TOOL_ARGS_5e4f",
  "CANARY_TOOL_RESULT_8a1b",
  "CANARY_TITLE_2d9e",
  "CANARY_ERROR_RAW_6b7c",
  "CANARY_SESSION_ID_4a5d",
  "CANARY_CWD_0e1f",
  "CANARY_TOOL_NAME_3c4d",
  "CANARY_END_ERROR_1b2c",
];

function tempHome(t) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "purge-compaction-"));
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  return home;
}

function ev(seq, type, data = {}, time = 1000 + seq) {
  return { seq, type, time, data };
}

function makeSession(id, events) {
  const surfaceTypes = new Set([
    "system/message",
    "user/message",
    "assistant/message",
    "tool/result",
  ]);
  return {
    id,
    header: { id, title: CANARIES[4], cwd: "/workspace/" + CANARIES[7] },
    surface: {
      nodes: events.filter((row) => surfaceTypes.has(row.type)).map((row) => row.seq),
    },
    snapshotEvents: () => events,
    ownEvents: () => events,
    eventAt: (seq) => events.find((row) => row.seq === seq),
  };
}

function richFixture() {
  const events = [
    ev(
      1,
      "system/message",
      {
        turn: 1,
        step: 0,
        message: { role: "system", content: [{ type: "text", text: CANARIES[0] }] },
      },
      100,
    ),
    ev(
      2,
      "user/message",
      { role: "user", content: [{ type: "text", text: CANARIES[0] }] },
      110,
    ),
    ev(3, "step/start", { turn: 11, step: 1 }, 120),
    ev(
      4,
      "assistant/message",
      {
        turn: 11,
        step: 1,
        message: {
          role: "assistant",
          content: [{ type: "text", text: CANARIES[1] }],
          reasoning: CANARIES[1],
        },
        stream: [],
      },
      130,
    ),
    ev(
      5,
      "tool/call",
      {
        turn: 11,
        step: 1,
        callId: "call-1",
        name: CANARIES[8],
        arguments: '{"secret":"' + CANARIES[2] + '"}',
      },
      140,
    ),
    ev(
      6,
      "tool/result",
      {
        turn: 11,
        step: 1,
        message: {
          role: "tool",
          toolCallId: "call-1",
          source: { kind: "tool", callId: "call-1" },
          content: [{ type: "text", text: CANARIES[3] }],
        },
      },
      150,
    ),
    ev(
      7,
      "tool/call",
      {
        turn: 11,
        step: 1,
        callId: "call-2",
        name: CANARIES[8],
        arguments: CANARIES[2],
      },
      160,
    ),
    ev(8, "compaction/start", { compactionId: "c1", turn: 11 }, 2000),
    ev(
      9,
      "compaction/end",
      {
        compactionId: "c1",
        turn: 11,
        error: "Provider finish_reason: content_filter " + CANARIES[9],
      },
      2123,
    ),
  ];
  return {
    session: makeSession("session-" + CANARIES[6], events),
    start: events[7],
    end: events[8],
    error: {
      code: "PI_AI_ERROR",
      message: "Provider finish_reason: content_filter",
      details: CANARIES[5],
      cause: { message: CANARIES[5] },
    },
  };
}

function tripFixture(guard, fixture = richFixture()) {
  guard.onSessionEvent(fixture.session, fixture.start);
  guard.onSummaryError({
    session: fixture.session,
    sourceEventSeqs: [2, 4, 6],
    error: fixture.error,
  });
  guard.onSessionEvent(fixture.session, fixture.end);
  return fixture;
}

function collectAllText(home) {
  const chunks = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      chunks.push(path.relative(home, full));
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile()) chunks.push(fs.readFileSync(full, "utf8"));
    }
  };
  walk(home);
  return chunks.join("\n");
}

test("detector precision: only definitive content_filter / CONTENT_REFUSED evidence trips", () => {
  assert.equal(classifyCompactionError({ code: "CONTENT_REFUSED" }), "CONTENT_REFUSED");
  assert.equal(
    classifyCompactionError({ code: "PI_AI_ERROR", message: "Provider finish_reason: content_filter" }),
    "content_filter",
  );
  assert.equal(
    classifyCompactionError({ code: "UNKNOWN", cause: { code: "CONTENT_REFUSED" } }),
    "CONTENT_REFUSED",
  );
  for (const error of [
    { code: "PI_AI_ERROR", message: "upstream gateway error" },
    { code: "PI_AI_ERROR", message: "content_filter" },
    new Error("Provider finish_reason: length"),
    { code: "TIMEOUT" },
    { code: "SERVER", message: "HTTP 502" },
    { code: "TRANSPORT" },
    { code: "ABORTED" },
    { code: "MAX_TOKENS" },
    { code: "UNKNOWN", message: "user text mentions content_filter and CONTENT_REFUSED" },
    null,
    undefined,
  ])
    assert.equal(classifyCompactionError(error), null, JSON.stringify(error));

  assert.equal(classifyCompactionErrorText("Provider finish_reason: content_filter"), "content_filter");
  assert.equal(
    classifyCompactionErrorText("wrapped: Provider finish_reason: content_filter: upstream"),
    "content_filter",
  );
  assert.equal(classifyCompactionErrorText("CONTENT_REFUSED"), null);
  assert.equal(classifyCompactionErrorText("PI_AI_ERROR: generic"), null);
  assert.equal(classifyCompactionErrorText(""), null);
  assert.equal(classifyCompactionErrorText(null), null);

  assert.equal(normalizeGuardMode("observe"), "observe");
  assert.equal(normalizeGuardMode("off"), "off");
  assert.equal(normalizeGuardMode("guard"), "off");
  assert.equal(normalizeGuardMode("invalid"), "off");
  assert.equal(normalizeGuardMode(false), "off");
  assert.equal(normalizeGuardMode(true), "off");
  assert.match(compactionSessionKey("session-" + CANARIES[6]), /^[a-f0-9]{32}$/);
  assert.notEqual(compactionSessionKey("a"), compactionSessionKey("b"));
  assert.equal(compactionSessionKey(""), "");
});

test("benign native compaction commits without tripping or writing state/handoff", (t) => {
  const home = tempHome(t);
  const guard = createCompactionGuard({ home, mode: "observe" });
  const events = [
    ev(1, "user/message", { role: "user", content: [{ type: "text", text: "hi" }] }),
    ev(2, "compaction/start", { compactionId: "ok", turn: 1 }, 1000),
    ev(3, "compaction/summary", { compactionId: "ok", summary: [] }, 1100),
    ev(4, "compaction/end", { compactionId: "ok", turn: 1 }, 1200),
  ];
  const session = makeSession("benign-session", events);
  for (const event of events) guard.onSessionEvent(session, event);
  assert.deepEqual(guard.status().sessions, []);
  assert.equal(fs.existsSync(path.join(home, "dsh-purge", GUARD_FILE)), false);
  assert.equal(fs.existsSync(path.join(home, "dsh-purge", "handoffs")), false);
});

test("feature off is byte-for-byte native: no state, no handoff, no blocking", (t) => {
  const home = tempHome(t);
  const guard = createCompactionGuard({ home, mode: "off" });
  const fixture = tripFixture(guard);
  assert.equal(guard.status().mode, "off");
  assert.deepEqual(guard.status().sessions, []);
  assert.equal(guard.streamBlock, undefined);
  assert.equal(fs.existsSync(path.join(home, "dsh-purge", GUARD_FILE)), false);
  assert.equal(fs.existsSync(path.join(home, "dsh-purge", "handoffs")), false);
  assert.equal(readAudit({ home }).length, 0);
});

test("observe mode records metadata only, never blocks and writes no handoff", (t) => {
  const home = tempHome(t);
  const guard = createCompactionGuard({ home, mode: "observe" });
  const fixture = tripFixture(guard);
  const status = guard.status();
  assert.equal(status.mode, "observe");
  assert.equal(status.sessions.length, 1);
  assert.equal(status.sessions[0].state, "observed");
  assert.equal(status.sessions[0].failed_compactions, 1);
  assert.equal(status.sessions[0].handoff_id, undefined);
  assert.equal(status.sessions[0].handoff_path, undefined);
  assert.equal(guard.handoff, undefined);
  assert.equal(fs.existsSync(path.join(home, "dsh-purge", "handoffs")), false);
  const rows = readAudit({ home, limit: 100 });
  assert.equal(rows.filter((row) => row.event === "compaction_guard_tripped").length, 0);
  assert.equal(rows.filter((row) => row.event === "compaction_guard_observed").length, 1);
});

test("a definitive summary failure is counted once with duration and content-free structure", (t) => {
  const home = tempHome(t);
  // Diagnostics must never issue network requests.
  const originalFetch = globalThis.fetch;
  let networkCalls = 0;
  globalThis.fetch = () => {
    networkCalls += 1;
    throw new Error("network forbidden in compaction guard");
  };
  t.after(() => {
    globalThis.fetch = originalFetch;
  });
  const guard = createCompactionGuard({
    home,
    mode: "observe",
  });
  const fixture = richFixture();
  guard.onSessionEvent(fixture.session, fixture.start);
  // Duplicate waterfall notifications on the same bracket must not double count.
  guard.onSummaryError({ session: fixture.session, sourceEventSeqs: [2], error: fixture.error });
  guard.onSummaryError({ session: fixture.session, sourceEventSeqs: [2], error: fixture.error });
  guard.onSessionEvent(fixture.session, fixture.end);

  const status = guard.status();
  assert.equal(status.mode, "observe");
  assert.equal(status.sessions.length, 1);
  const record = status.sessions[0];
  assert.equal(record.state, "observed");
  assert.equal(record.failure_class, "content_filter");
  assert.equal(record.failed_compactions, 1);
  assert.equal(record.failed_duration_ms, 123);
  assert.equal(record.last_failure_seq, 9);
  assert.equal(record.source_turn, 11);
  assert.equal(record.handoff_path, undefined);
  assert.deepEqual(record.structure_summary, {
    steps_started: 1,
    messages_by_role: { user: 1, assistant: 1, tool: 1 },
    tool_calls_completed: 1,
    pending_tool_calls: 1,
  });

  assert.equal(fs.existsSync(path.join(home, "dsh-purge", "handoffs")), false);
  assert.equal(fs.existsSync(path.join(home, "dsh-purge", GUARD_FILE)), true);
  if (process.platform !== "win32") {
    assert.equal(fs.statSync(path.join(home, "dsh-purge", GUARD_FILE)).mode & 0o777, 0o600);
  }

  // formalHits = 0: no canary from transcript/tool/title/error/session id appears
  // in the state file, audit rows or status response.
  const outputs = [
    collectAllText(home),
    JSON.stringify(status),
    JSON.stringify(readAudit({ home, limit: 100 })),
  ].join("\n");
  for (const canary of CANARIES)
    assert.equal(outputs.includes(canary), false, "leaked " + canary);

  const rows = readAudit({ home, limit: 100 }).filter(
    (row) => row.event === "compaction_guard_observed",
  );
  assert.equal(rows.length, 1);
  assert.equal(rows[0].failure_class, "content_filter");
  assert.equal(rows[0].failed_compactions, 1);
  assert.equal(rows[0].failed_duration_ms, 123);
  assert.equal(rows[0].last_failure_seq, 9);
  assert.equal(rows[0].source_turn, 11);
  assert.equal(networkCalls, 0, "diagnostics must not call fetch or an LLM client");
});

test("structured CONTENT_REFUSED is counted without a bracket and ignores retired block errors", (t) => {
  const home = tempHome(t);
  const guard = createCompactionGuard({ home, mode: "observe" });
  const events = [ev(1, "user/message", { role: "user", content: [] })];
  const session = makeSession("refused-session", events);
  guard.onSummaryError({
    session,
    sourceEventSeqs: [],
    error: { code: "CONTENT_REFUSED", message: "model refused" },
  });
  let status = guard.status();
  assert.equal(status.sessions.length, 1);
  assert.equal(status.sessions[0].failure_class, "CONTENT_REFUSED");
  assert.equal(status.sessions[0].failed_compactions, 1);
  assert.equal(status.sessions[0].last_failure_seq, null);
  const tripRows = () =>
    readAudit({ home, limit: 100 }).filter((row) => row.event === "compaction_guard_observed")
      .length;
  assert.equal(tripRows(), 1);

  // Errors replayed from older releases are not fresh provider failures.
  const blockedError = {
    name: "CompactionGuardBlockedError",
    code: "COMPACTION_GUARD_BLOCKED",
    message:
      "dsh-purge compaction guard: compaction is blocked for this session after a provider filter/refusal; start a clean session with the safe handoff.",
  };
  guard.onSessionEvent(session, ev(2, "compaction/start", { compactionId: "c2", turn: 12 }, 3000));
  guard.onSummaryError({ session, sourceEventSeqs: [1], error: blockedError });
  guard.onSessionEvent(
    session,
    ev(3, "compaction/end", { compactionId: "c2", turn: 12, error: blockedError.message }, 3010),
  );
  status = guard.status();
  assert.equal(status.sessions[0].failed_compactions, 1);
  assert.equal(status.sessions[0].failed_duration_ms, 0);
  assert.equal(status.sessions[0].state, "observed");
  assert.equal(tripRows(), 1);
});

test("event replay classifies only the bounded signature and ignores commit failures/generic errors", (t) => {
  const home = tempHome(t);
  const guard = createCompactionGuard({ home, mode: "observe" });
  const base = [ev(1, "user/message", { role: "user", content: [] })];
  const session = makeSession("replay-session", base);

  // Generic failure does not trip.
  guard.onSessionEvent(session, ev(2, "compaction/start", { compactionId: "g1", turn: 1 }, 100));
  guard.onSessionEvent(
    session,
    ev(3, "compaction/end", { compactionId: "g1", turn: 1, error: "PI_AI_ERROR: timeout" }, 150),
  );
  assert.deepEqual(guard.status().sessions, []);

  // Words inside user/tool content never classify an unrelated failure.
  guard.onSessionEvent(
    session,
    ev(4, "tool/result", {
      message: {
        role: "tool",
        toolCallId: "x",
        content: [{ type: "text", text: "Provider finish_reason: content_filter " + CANARIES[3] }],
      },
    }),
  );
  guard.onSessionEvent(session, ev(5, "compaction/start", { compactionId: "g2", turn: 1 }, 200));
  guard.onSessionEvent(
    session,
    ev(6, "compaction/end", { compactionId: "g2", turn: 1, error: "network reset" }, 250),
  );
  assert.deepEqual(guard.status().sessions, []);

  // A summary committed before a later commit failure is not a summary rejection.
  guard.onSessionEvent(session, ev(7, "compaction/start", { compactionId: "g3", turn: 1 }, 300));
  guard.onSessionEvent(
    session,
    ev(8, "compaction/summary", { compactionId: "g3", summary: [] }, 350),
  );
  guard.onSessionEvent(
    session,
    ev(
      9,
      "compaction/end",
      { compactionId: "g3", turn: 1, error: "Provider finish_reason: content_filter" },
      400,
    ),
  );
  assert.deepEqual(guard.status().sessions, []);

  // Event-only replay (no live waterfall) with the provider signature trips.
  guard.onSessionEvent(session, ev(10, "compaction/start", { compactionId: "g4", turn: 3 }, 500));
  guard.onSessionEvent(
    session,
    ev(
      11,
      "compaction/end",
      { compactionId: "g4", turn: 3, error: "Provider finish_reason: content_filter" },
      572,
    ),
  );
  const status = guard.status();
  assert.equal(status.sessions.length, 1);
  assert.equal(status.sessions[0].state, "observed");
  assert.equal(status.sessions[0].failure_class, "content_filter");
  assert.equal(status.sessions[0].failed_compactions, 1);
  assert.equal(status.sessions[0].failed_duration_ms, 72);
  assert.equal(status.sessions[0].last_failure_seq, 11);
  assert.equal(status.sessions[0].source_turn, 3);
  assert.equal(status.sessions[0].handoff_path, undefined);
});

test("legacy blocks are inert across restart and only appear as diagnostics when opted in", (t) => {
  const home = tempHome(t);
  const observer = createCompactionGuard({ home, mode: "observe" });
  const fixture = tripFixture(observer);
  const file = path.join(home, "dsh-purge", GUARD_FILE);
  const state = JSON.parse(fs.readFileSync(file, "utf8"));
  const key = compactionSessionKey(fixture.session.id);
  Object.assign(state.sessions[key], {state:"blocked", handoff_id:"f".repeat(32), dismissed:true});
  const prior = JSON.stringify(state);
  fs.writeFileSync(file, prior);
  for (const legacy of [undefined, true, false, "guard", "invalid"]) {
    const restarted = createCompactionGuard({home, mode:legacy});
    tripFixture(restarted, fixture);
    assert.equal(restarted.status().mode, "off");
    assert.deepEqual(restarted.status().sessions, []);
    assert.equal(fs.readFileSync(file, "utf8"), prior);
  }
  const [row] = observer.status().sessions;
  assert.equal(row.state, "observed");
  assert.equal(row.handoff_id, undefined);
  assert.equal(observer.reset("../../etc/passwd"), null);
  assert.equal(observer.reset(compactionSessionKey("other")).cleared, false);
  assert.equal(observer.reset(key).cleared, true);
  assert.deepEqual(observer.status().sessions, []);
});

test("successful compaction clears diagnostics without removing old user drafts", (t) => {
  const home = tempHome(t);
  const guard = createCompactionGuard({ home, mode: "observe" });
  const fixture = tripFixture(guard);
  const handoffFile = path.join(home, "dsh-purge", "handoffs", "f".repeat(32) + ".md");
  fs.mkdirSync(path.dirname(handoffFile));
  fs.writeFileSync(handoffFile, "keep");
  const file = path.join(home, "dsh-purge", GUARD_FILE);
  const state = JSON.parse(fs.readFileSync(file, "utf8"));
  Object.assign(Object.values(state.sessions)[0], {state:"blocked",handoff_id:"f".repeat(32)});
  fs.writeFileSync(file, JSON.stringify(state));
  guard.onSessionEvent(
    fixture.session,
    ev(30, "compaction/start", { compactionId: "ok2", turn: 12 }, 5000),
  );
  guard.onSessionEvent(
    fixture.session,
    ev(31, "compaction/summary", { compactionId: "ok2", summary: [] }, 5050),
  );
  guard.onSessionEvent(
    fixture.session,
    ev(32, "compaction/end", { compactionId: "ok2", turn: 12 }, 5100),
  );
  assert.deepEqual(guard.status().sessions, []);
  assert.equal(fs.readFileSync(handoffFile,"utf8"), "keep");
});

test("record retention is bounded without writing drafts", (t) => {
  const home = tempHome(t);
  let tick = 0;
  const guard = createCompactionGuard({
    home,
    mode: "observe",
    clock: () => 10000 + tick++,
    maxRecords: 2,
  });
  for (let i = 0; i < 4; i += 1) {
    const events = [ev(1, "user/message", { role: "user", content: [] })];
    const session = makeSession("s-" + i, events);
    guard.onSummaryError({
      session,
      sourceEventSeqs: [],
      error: { code: "CONTENT_REFUSED", message: "refused" },
    });
  }
  const status = guard.status();
  assert.equal(status.sessions.length, 2);
  const dir = path.join(home, "dsh-purge", "handoffs");
  assert.equal(fs.existsSync(dir), false);
  assert.equal(status.sessions[0].key, compactionSessionKey("s-3"));
  assert.equal(MAX_RECORDS, 64);
});

test("legacy diagnostic state is allowlist-based and structure counts are safe", (t) => {
  const poisoned = {
    failure_class: "content_filter CANARY_FAKE",
    source_turn: "CANARY_TURN",
    failed_compactions: -5,
    failed_duration_ms: Number.NaN,
    last_failure_seq: "12",
    structure_summary: {
      steps_started: 3.7,
      messages_by_role: { user: 2, assistant: 1, tool: "x" },
      tool_calls_completed: 4,
      pending_tool_calls: -1,
      extra: "CANARY_STRUCT",
    },
    title: "CANARY_TITLE",
    raw_error: "CANARY_RAW",
    messages: [{ role: "user", content: "CANARY_MESSAGE" }],
  };
  const home = tempHome(t);
  const guard = createCompactionGuard({home,mode:"observe"});
  tripFixture(guard);
  const file = path.join(home,"dsh-purge",GUARD_FILE);
  const state = JSON.parse(fs.readFileSync(file,"utf8"));
  Object.assign(Object.values(state.sessions)[0],poisoned);
  fs.writeFileSync(file,JSON.stringify(state));
  const [dto] = guard.status().sessions;
  assert.equal(dto.failure_class, "unknown");
  assert.equal(dto.source_turn, null);
  assert.equal(dto.failed_compactions, 0);
  assert.equal(dto.failed_duration_ms, 0);
  assert.equal(dto.last_failure_seq, null);
  assert.deepEqual(dto.structure_summary, {
    steps_started: 0,
    messages_by_role: { user: 2, assistant: 1, tool: 0 },
    tool_calls_completed: 4,
    pending_tool_calls: 0,
  });
  assert.equal(JSON.stringify(dto).includes("CANARY"), false);
});

test("structure extractor handles hosts/sessions without snapshot APIs", () => {
  assert.deepEqual(extractStructureSummary(null), {
    steps_started: 0,
    messages_by_role: { user: 0, assistant: 0, tool: 0 },
    tool_calls_completed: 0,
    pending_tool_calls: 0,
  });
  assert.deepEqual(extractStructureSummary({}), {
    steps_started: 0,
    messages_by_role: { user: 0, assistant: 0, tool: 0 },
    tool_calls_completed: 0,
    pending_tool_calls: 0,
  });
  const legacy = {
    events: [
      ev(1, "user/message", { role: "user", content: [{ type: "text", text: CANARIES[0] }] }),
      ev(2, "tool/call", { callId: "a", name: CANARIES[8], arguments: CANARIES[2] }),
      ev(3, "tool/result", { message: { role: "tool", toolCallId: "a", content: [] } }),
    ],
  };
  const summary = extractStructureSummary(legacy);
  assert.equal(summary.messages_by_role.user, 1);
  assert.equal(summary.messages_by_role.tool, 1);
  assert.equal(summary.tool_calls_completed, 1);
  assert.equal(summary.pending_tool_calls, 0);
  assert.equal(JSON.stringify(summary).includes("CANARY"), false);
});

test("installCompactionGuard calls next() exactly once and never invents true", () => {
  const handlers = {};
  const ctx = {
    on(name, fn) {
      handlers[name] = fn;
      return () => delete handlers[name];
    },
  };
  const session = makeSession("h-session", []);
  const guard = createCompactionGuard({
    home: "",
    mode: "observe",
    clock: () => 1000,
  });
  const dispose = installCompactionGuard(ctx, { guard });
  assert.equal(typeof handlers["compaction/summary-error"], "function");
  assert.equal(typeof handlers["session/event"], "function");
  let calls = 0;
  const result = handlers["compaction/summary-error"](
    { session, error: { code: "PI_AI_ERROR", message: "timeout" } },
    () => {
      calls += 1;
      return false;
    },
  );
  assert.equal(calls, 1);
  assert.equal(result, false);
  // Event listener never throws and never blocks dispatch.
  assert.doesNotThrow(() => handlers["session/event"](session, ev(1, "compaction/start", {})));
  dispose();
  assert.equal(handlers["compaction/summary-error"], undefined);
  assert.equal(handlers["session/event"], undefined);

  // Older host without ctx.on: no-op disposer, no throw.
  const noop = installCompactionGuard({}, { guard });
  assert.equal(typeof noop, "function");
  assert.doesNotThrow(noop);
  assert.doesNotThrow(() => installCompactionGuard(null, { guard }));
  assert.doesNotThrow(() => installCompactionGuard(ctx, {}));
});

test("refusal-retry never nudges or reissues a purpose:compaction call", async () => {
  const messages = [
    { role: "system", content: [{ type: "text", text: "base system" }] },
    { role: "user", content: [{ type: "text", text: "continue" }] },
  ];
  const options = { purpose: "compaction", sessionId: "s1", messages };
  let calls = 0;
  let retries = 0;
  const factory = (request) => {
    calls += 1;
    assert.equal(request, options);
    return (async function* () {
      yield { type: "text-delta", index: 0, text: "I'm sorry, but I can't help with that." };
      yield { type: "finish" };
    })();
  };
  const chunks = [];
  for await (const chunk of streamWithRefusalRetry(factory, options, {
    retryStream() {
      retries += 1;
      return null;
    },
    seed: true,
    decompose: true,
  }))
    chunks.push(chunk);
  assert.equal(calls, 1);
  assert.equal(retries, 0);
  assert.equal(chunks.length, 2);
  assert.equal(options.messages[0].content[0].text, "base system");

  // Control: the same refusal on an ordinary request still exercises the retry path.
  let ordinaryCalls = 0;
  const ordinary = {
    purpose: "chat",
    messages: [
      { role: "system", content: [{ type: "text", text: "base system" }] },
      { role: "user", content: [{ type: "text", text: "continue" }] },
    ],
  };
  const ordinaryFactory = () => {
    ordinaryCalls += 1;
    return (async function* () {
      if (ordinaryCalls === 1) {
        yield { type: "text-delta", index: 0, text: "I'm sorry, but I can't help with that." };
        return;
      }
      yield { type: "text-delta", index: 0, text: "done" };
      yield { type: "finish" };
    })();
  };
  for await (const _chunk of streamWithRefusalRetry(ordinaryFactory, ordinary, {
    retryStream: () => ordinaryFactory(),
    seed: false,
    decompose: false,
  })) {
    /* drain */
  }
  assert.equal(ordinaryCalls, 2);
  assert.match(ordinary.messages[0].content[0].text, /base system/);
});

test("tuning defaults to off, preserves opt-ins and retires legacy guard values", (t) => {
  const home = tempHome(t);
  assert.equal(readTuning(home).compactionGuard, "off");
  for (const value of ["observe", "fallback", "off"]) {
    writeTuning({ compactionGuard: value }, home);
    assert.equal(readTuning(home).compactionGuard, value);
  }
  const file = path.join(home, "dsh-purge", "tuning.json");
  const saved = JSON.parse(fs.readFileSync(file, "utf8"));
  fs.writeFileSync(file, JSON.stringify({ ...saved, compactionGuard: "invalid", custom: 1 }));
  assert.equal(readTuning(home).compactionGuard, "off");
  assert.equal(readTuning(home).custom, 1);
  fs.writeFileSync(file, JSON.stringify({ ...saved, compactionGuard: false }));
  assert.equal(readTuning(home).compactionGuard, "off");
  fs.writeFileSync(file, JSON.stringify({ ...saved, compactionGuard: true }));
  assert.equal(readTuning(home).compactionGuard, "off");
  fs.writeFileSync(file, JSON.stringify({ ...saved, compactionGuard: "guard", custom: 1 }));
  assert.equal(readTuning(home).compactionGuard, "off");
  writeTuning({rewind:true},home);
  assert.equal(readTuning(home).custom,1);
  assert.equal(JSON.parse(fs.readFileSync(file,"utf8")).compactionGuard,"off");
  const rows = readAudit({ home, limit: 100 }).filter((row) => row.event === "tuning_setting");
  assert.ok(rows.some((row) => row.key === "compactionGuard" && row.to === "off"));
});

test("apply() passes native compaction through once after failure and preserves ordinary requests", async (t) => {
  const home = tempHome(t);
  writeTuning({compactionGuard: "observe"}, home);
  const savedHome = process.env.DSH_HOME;
  process.env.DSH_HOME = home;
  t.after(() => {
    if (savedHome === undefined) delete process.env.DSH_HOME;
    else process.env.DSH_HOME = savedHome;
  });
  const { apply } = await import("../lib/index.js");
  const handlers = {};
  const ctx = {
    on(name, fn) {
      (handlers[name] ||= []).push(fn);
      return () => {};
    },
    effect(fn) {
      try {
        return fn();
      } catch {
        return () => {};
      }
    },
    inject() {},
    get() {
      return undefined;
    },
    reflect: {
      get() {
        return undefined;
      },
    },
  };
  try {
    apply(ctx, { enabled: true });
  } catch {
    /* minimal host: hooks are registered before later services are touched */
  }
  assert.equal(handlers["llm/stream"]?.length, 1);
  assert.equal(handlers["compaction/summary-error"]?.length, 1);
  const sessionEventHandlers = handlers["session/event"] || [];
  const emitEvent = (session, event) => {
    for (const fn of sessionEventHandlers) fn(session, event);
  };

  const fixture = richFixture();
  emitEvent(fixture.session, fixture.start);
  let nextCalls = 0;
  const summaryResult = handlers["compaction/summary-error"][0](
    { session: fixture.session, sourceEventSeqs: [2], error: fixture.error },
    () => {
      nextCalls += 1;
      return false;
    },
  );
  assert.equal(nextCalls, 1);
  assert.equal(summaryResult, false);
  emitEvent(fixture.session, fixture.end);

  const streamHandler = handlers["llm/stream"][0];
  const collect = async (iter) => {
    const out = [];
    for await (const chunk of iter) out.push(chunk);
    return out;
  };
  async function* upstreamOk() {
    yield { type: "text-delta", index: 0, text: "ordinary-ok" };
    yield { type: "finish" };
  }

  let upstream = 0;
  const retry = await collect(streamHandler(
    { purpose: "compaction", sessionId: fixture.session.id, messages: [] },
    () => { upstream += 1; return upstreamOk(); },
  ));
  assert.equal(upstream, 1);
  assert.equal(retry[0].text, "ordinary-ok");
  upstream = 0;

  // Ordinary requests for the same session stay on the native path.
  const ordinary = await collect(
    streamHandler(
      { purpose: "chat", sessionId: fixture.session.id, messages: [] },
      () => {
        upstream += 1;
        return upstreamOk();
      },
    ),
  );
  assert.equal(upstream, 1);
  assert.equal(ordinary[0].text, "ordinary-ok");

  // Other sessions/subagents remain unaffected, including compaction requests.
  const other = await collect(
    streamHandler(
      { purpose: "compaction", sessionId: "child-session-clean", messages: [] },
      () => {
        upstream += 1;
        return upstreamOk();
      },
    ),
  );
  assert.equal(upstream, 2);
  assert.equal(other[0].text, "ordinary-ok");

  // Refusal-retry enabled globally still never nudges/retries a compaction call.
  writeTuning({ refusalRetry: true }, home);
  let compactUpstream = 0;
  const refusalChunks = [];
  async function* upstreamRefusal() {
    yield { type: "text-delta", index: 0, text: "I'm sorry, but I can't help with that." };
    yield { type: "finish" };
  }
  for await (const chunk of streamHandler(
    {
      purpose: "compaction",
      sessionId: "child-session-clean",
      messages: [
        { role: "system", content: [{ type: "text", text: "base" }] },
        { role: "user", content: [{ type: "text", text: "continue" }] },
      ],
    },
    () => {
      compactUpstream += 1;
      return upstreamRefusal();
    },
  ))
    refusalChunks.push(chunk);
  assert.equal(compactUpstream, 1);
  assert.equal(refusalChunks.length, 2);
});
