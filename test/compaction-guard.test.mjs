import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  BLOCKED_ERROR_CODE,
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
  HANDOFF_REASON,
  HANDOFF_SCHEMA,
  extractStructureSummary,
  renderHandoff,
  sanitizeHandoffDto,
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
  assert.equal(normalizeGuardMode("guard"), "guard");
  assert.equal(normalizeGuardMode("invalid"), "observe");
  assert.equal(normalizeGuardMode(false), "off");
  assert.equal(normalizeGuardMode(true), "guard");
  assert.match(compactionSessionKey("session-" + CANARIES[6]), /^[a-f0-9]{32}$/);
  assert.notEqual(compactionSessionKey("a"), compactionSessionKey("b"));
  assert.equal(compactionSessionKey(""), "");
});

test("benign native compaction commits without tripping or writing state/handoff", (t) => {
  const home = tempHome(t);
  const guard = createCompactionGuard({ home, mode: "guard" });
  const events = [
    ev(1, "user/message", { role: "user", content: [{ type: "text", text: "hi" }] }),
    ev(2, "compaction/start", { compactionId: "ok", turn: 1 }, 1000),
    ev(3, "compaction/summary", { compactionId: "ok", summary: [] }, 1100),
    ev(4, "compaction/end", { compactionId: "ok", turn: 1 }, 1200),
  ];
  const session = makeSession("benign-session", events);
  for (const event of events) guard.onSessionEvent(session, event);
  assert.deepEqual(guard.status().sessions, []);
  assert.equal(guard.streamBlock({ purpose: "compaction", sessionId: session.id }), null);
  assert.equal(fs.existsSync(path.join(home, "dsh-purge", GUARD_FILE)), false);
  assert.equal(fs.existsSync(path.join(home, "dsh-purge", "handoffs")), false);
});

test("feature off is byte-for-byte native: no state, no handoff, no blocking", (t) => {
  const home = tempHome(t);
  const guard = createCompactionGuard({ home, mode: "off" });
  const fixture = tripFixture(guard);
  assert.equal(guard.status().mode, "off");
  assert.deepEqual(guard.status().sessions, []);
  assert.equal(guard.streamBlock({ purpose: "compaction", sessionId: fixture.session.id }), null);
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
  assert.equal(status.sessions[0].handoff_id, null);
  assert.equal(status.sessions[0].handoff_path, null);
  assert.equal(guard.streamBlock({ purpose: "compaction", sessionId: fixture.session.id }), null);
  assert.equal(guard.handoff(status.sessions[0].key), null);
  assert.equal(fs.existsSync(path.join(home, "dsh-purge", "handoffs")), false);
  const rows = readAudit({ home, limit: 100 });
  assert.equal(rows.filter((row) => row.event === "compaction_guard_tripped").length, 0);
  assert.equal(rows.filter((row) => row.event === "compaction_guard_observed").length, 1);
});

test("a definitive summary failure trips once with counts, duration, structure and a content-free handoff", (t) => {
  const home = tempHome(t);
  // No LLM or network client may be called by detection, export or handoff writes.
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
    mode: "guard",
    randomHex: () => "0123456789abcdef0123456789abcdef",
  });
  const fixture = richFixture();
  guard.onSessionEvent(fixture.session, fixture.start);
  // Duplicate waterfall notifications on the same bracket must not double count.
  guard.onSummaryError({ session: fixture.session, sourceEventSeqs: [2], error: fixture.error });
  guard.onSummaryError({ session: fixture.session, sourceEventSeqs: [2], error: fixture.error });
  guard.onSessionEvent(fixture.session, fixture.end);

  const status = guard.status();
  assert.equal(status.mode, "guard");
  assert.equal(status.sessions.length, 1);
  const record = status.sessions[0];
  assert.equal(record.state, "blocked");
  assert.equal(record.failure_class, "content_filter");
  assert.equal(record.failed_compactions, 1);
  assert.equal(record.failed_duration_ms, 123);
  assert.equal(record.last_failure_seq, 9);
  assert.equal(record.source_turn, 11);
  assert.equal(record.handoff_id, "0123456789abcdef0123456789abcdef");
  assert.equal(
    record.handoff_path,
    "dsh-purge/handoffs/0123456789abcdef0123456789abcdef.md",
  );
  assert.deepEqual(record.structure_summary, {
    steps_started: 1,
    messages_by_role: { user: 1, assistant: 1, tool: 1 },
    tool_calls_completed: 1,
    pending_tool_calls: 1,
  });

  const handoff = guard.handoff(record.key);
  assert.equal(handoff.filename, "0123456789abcdef0123456789abcdef.md");
  assert.match(handoff.markdown, /^# Purge safe recovery handoff \(dsh-purge\/handoff\/v1\)/);
  assert.match(handoff.markdown, /^reason: compaction_blocked_by_provider_filter$/m);
  assert.match(handoff.markdown, /^failure_class: content_filter$/m);
  assert.match(handoff.markdown, /^source_turn: 11$/m);
  assert.match(handoff.markdown, /^failed_compactions: 1$/m);
  assert.match(handoff.markdown, /^failed_duration_ms: 123$/m);
  assert.match(handoff.markdown, /^last_failure_seq: 9$/m);
  assert.match(handoff.markdown, /^  steps_started: 1$/m);
  assert.match(
    handoff.markdown,
    /^  messages_by_role: \{ user: 1, assistant: 1, tool: 1 \}$/m,
  );
  assert.match(handoff.markdown, /^  tool_calls_completed: 1$/m);
  assert.match(handoff.markdown, /^  pending_tool_calls: 1$/m);
  assert.match(
    handoff.markdown,
    /objective: "\[TO BE FILLED SAFELY BY THE USER OR IN THE NEW SESSION\]"/,
  );
  assert.match(handoff.markdown, /confirmed_facts: \[\]/);
  assert.match(handoff.markdown, /next_action: "\[TO BE FILLED SAFELY\]"/);

  const handoffFile = path.join(home, "dsh-purge", "handoffs", handoff.filename);
  assert.equal(fs.readFileSync(handoffFile, "utf8"), handoff.markdown);
  assert.equal(fs.existsSync(path.join(home, "dsh-purge", GUARD_FILE)), true);
  if (process.platform !== "win32") {
    assert.equal(fs.statSync(handoffFile).mode & 0o777, 0o600);
    assert.equal(fs.statSync(path.join(home, "dsh-purge", GUARD_FILE)).mode & 0o777, 0o600);
    assert.equal(fs.statSync(path.join(home, "dsh-purge", "handoffs")).mode & 0o777, 0o700);
  }

  // formalHits = 0: no canary from transcript/tool/title/error/session id appears
  // in the handoff, state file, audit rows, status response or export response.
  const outputs = [
    collectAllText(home),
    JSON.stringify(status),
    JSON.stringify(handoff),
    JSON.stringify(readAudit({ home, limit: 100 })),
  ].join("\n");
  for (const canary of CANARIES)
    assert.equal(outputs.includes(canary), false, "leaked " + canary);

  const rows = readAudit({ home, limit: 100 }).filter(
    (row) => row.event === "compaction_guard_tripped",
  );
  assert.equal(rows.length, 1);
  assert.equal(rows[0].failure_class, "content_filter");
  assert.equal(rows[0].failed_compactions, 1);
  assert.equal(rows[0].failed_duration_ms, 123);
  assert.equal(rows[0].last_failure_seq, 9);
  assert.equal(rows[0].source_turn, 11);
  assert.equal(networkCalls, 0, "handoff/export must not call fetch or an LLM client");
});

test("structured CONTENT_REFUSED trips without a bracket; later local guard errors never re-trip", (t) => {
  const home = tempHome(t);
  const guard = createCompactionGuard({ home, mode: "guard" });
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
  assert.equal(guard.handoff(status.sessions[0].key) !== null, true);
  assert.match(
    guard.handoff(status.sessions[0].key).markdown,
    /^failure_class: CONTENT_REFUSED$/m,
  );
  const tripRows = () =>
    readAudit({ home, limit: 100 }).filter((row) => row.event === "compaction_guard_tripped")
      .length;
  assert.equal(tripRows(), 1);

  // A later native pre-step bracket fails locally with the stable guard error.
  // It must count nothing and must not log a second trip.
  const blockedError = {
    name: "CompactionGuardBlockedError",
    code: BLOCKED_ERROR_CODE,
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
  assert.equal(status.sessions[0].state, "blocked");
  assert.equal(tripRows(), 1);
});

test("event replay classifies only the bounded signature and ignores commit failures/generic errors", (t) => {
  const home = tempHome(t);
  const guard = createCompactionGuard({ home, mode: "guard" });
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
  assert.equal(status.sessions[0].state, "blocked");
  assert.equal(status.sessions[0].failure_class, "content_filter");
  assert.equal(status.sessions[0].failed_compactions, 1);
  assert.equal(status.sessions[0].failed_duration_ms, 72);
  assert.equal(status.sessions[0].last_failure_seq, 11);
  assert.equal(status.sessions[0].source_turn, 3);
  assert.equal(status.sessions[0].handoff_path !== null, true);
});

test("per-session breaker fails fast locally, stays isolated and survives restart/override", async (t) => {
  const home = tempHome(t);
  const guard = createCompactionGuard({ home, mode: "guard" });
  const fixture = richFixture();
  // Observe mode never blocks.
  const observer = createCompactionGuard({ home: tempHome(t), mode: "observe" });
  tripFixture(observer, fixture);
  assert.equal(
    observer.streamBlock({ purpose: "compaction", sessionId: fixture.session.id }),
    null,
  );

  tripFixture(guard, fixture);
  const sessionId = fixture.session.id;
  const otherSession = "session-other-clean";
  const block = guard.streamBlock({ purpose: "compaction", sessionId });
  assert.ok(block);
  assert.equal(block.failure_class, "content_filter");
  assert.equal(block.failed_compactions, 1);
  assert.equal(guard.streamBlock({ purpose: "chat", sessionId }), null);
  assert.equal(guard.streamBlock({ purpose: "timeline-report", sessionId }), null);
  assert.equal(guard.streamBlock({ purpose: "compaction", sessionId: otherSession }), null);
  assert.equal(guard.streamBlock({ purpose: "compaction" }), null);
  assert.equal(guard.streamBlock(null), null);

  const chunks = [];
  let thrown = null;
  try {
    for await (const chunk of guard.blockedStream(block)) chunks.push(chunk);
  } catch (error) {
    thrown = error;
  }
  assert.equal(chunks.length, 0);
  assert.ok(thrown instanceof Error);
  assert.equal(thrown.code, BLOCKED_ERROR_CODE);
  assert.equal(thrown.failure_class, "content_filter");
  assert.doesNotMatch(thrown.message, /Provider finish_reason/);
  for (const canary of CANARIES) assert.equal(thrown.message.includes(canary), false);

  // Restart: a fresh instance restores the blocked state from disk without content logs.
  const restarted = createCompactionGuard({ home, mode: "guard" });
  assert.ok(restarted.streamBlock({ purpose: "compaction", sessionId }));
  const restored = restarted.status().sessions[0];
  assert.equal(restored.failed_compactions, 1);
  assert.equal(restored.failed_duration_ms, 123);
  assert.equal(restored.handoff_path, guard.status().sessions[0].handoff_path);
  const stateText = fs.readFileSync(path.join(home, "dsh-purge", GUARD_FILE), "utf8");
  assert.equal(stateText.includes(sessionId), false, "raw session id must not be persisted");
  for (const canary of CANARIES) assert.equal(stateText.includes(canary), false);

  // Dismiss hides the warning UI but keeps the breaker active.
  const key = restored.key;
  const dismissed = restarted.dismiss(key);
  assert.equal(dismissed.dismissed, true);
  assert.ok(restarted.streamBlock({ purpose: "compaction", sessionId }));
  assert.equal(restarted.status().sessions[0].dismissed, true);

  // A new failure re-shows the warning.
  restarted.onSessionEvent(
    fixture.session,
    ev(20, "compaction/start", { compactionId: "c-new", turn: 12 }, 4000),
  );
  restarted.onSessionEvent(
    fixture.session,
    ev(
      21,
      "compaction/end",
      { compactionId: "c-new", turn: 12, error: "Provider finish_reason: content_filter" },
      4050,
    ),
  );
  const afterNew = restarted.status().sessions[0];
  assert.equal(afterNew.dismissed, false);
  assert.equal(afterNew.failed_compactions, 2);
  assert.equal(afterNew.failed_duration_ms, 173);

  // Deliberate override clears the breaker and removes the draft.
  const handoffBefore = restarted.handoff(key);
  const handoffFile = path.join(home, "dsh-purge", "handoffs", handoffBefore.filename);
  assert.equal(fs.existsSync(handoffFile), true);
  assert.deepEqual(restarted.reset(key), { cleared: true });
  assert.equal(restarted.streamBlock({ purpose: "compaction", sessionId }), null);
  assert.equal(restarted.handoff(key), null);
  assert.equal(fs.existsSync(handoffFile), false);
  assert.deepEqual(restarted.status().sessions, []);
  assert.equal(restarted.reset(key).cleared, false);
  assert.equal(restarted.reset("not-a-key"), null);
  assert.equal(restarted.dismiss("../../etc/passwd"), null);
});

test("a successful native compaction clears a stale blocked record and its draft", (t) => {
  const home = tempHome(t);
  const guard = createCompactionGuard({ home, mode: "guard" });
  const fixture = tripFixture(guard);
  const key = guard.status().sessions[0].key;
  const handoffFile = path.join(
    home,
    "dsh-purge",
    "handoffs",
    guard.status().sessions[0].handoff_id + ".md",
  );
  assert.equal(fs.existsSync(handoffFile), true);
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
  assert.equal(fs.existsSync(handoffFile), false);
  assert.equal(guard.streamBlock({ purpose: "compaction", sessionId: fixture.session.id }), null);
  assert.ok(
    readAudit({ home, limit: 100 }).some(
      (row) => row.event === "compaction_guard_cleared" && row.session_key === key,
    ),
  );
});

test("record retention is bounded and evicts old drafts", (t) => {
  const home = tempHome(t);
  let tick = 0;
  const guard = createCompactionGuard({
    home,
    mode: "guard",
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
  const files = fs.readdirSync(dir).filter((name) => name.endsWith(".md"));
  assert.equal(files.length, 2);
  assert.equal(MAX_RECORDS, 64);
});

test("handoff renderer is allowlist-based and deterministic; structure counts are safe", () => {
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
  const dto = sanitizeHandoffDto(poisoned);
  assert.deepEqual(Object.keys(dto).sort(), [
    "failed_compactions",
    "failed_duration_ms",
    "failure_class",
    "last_failure_seq",
    "reason",
    "source_turn",
    "structure_summary",
  ]);
  assert.equal(dto.reason, HANDOFF_REASON);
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
  const first = renderHandoff(poisoned);
  const second = renderHandoff(poisoned);
  assert.equal(first, second);
  for (const canary of ["CANARY_FAKE", "CANARY_TURN", "CANARY_STRUCT", "CANARY_TITLE", "CANARY_RAW", "CANARY_MESSAGE"])
    assert.equal(first.includes(canary), false);
  assert.match(first, new RegExp("^# Purge safe recovery handoff \\(" + HANDOFF_SCHEMA + "\\)$", "m"));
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
    mode: "guard",
    clock: () => 1000,
    randomHex: () => "f".repeat(32),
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

test("tuning stores compactionGuard modes and defaults to observation", (t) => {
  const home = tempHome(t);
  assert.equal(readTuning(home).compactionGuard, "observe");
  for (const value of ["guard", "observe", "fallback", "off"]) {
    writeTuning({ compactionGuard: value }, home);
    assert.equal(readTuning(home).compactionGuard, value);
  }
  const file = path.join(home, "dsh-purge", "tuning.json");
  const saved = JSON.parse(fs.readFileSync(file, "utf8"));
  fs.writeFileSync(file, JSON.stringify({ ...saved, compactionGuard: "invalid", custom: 1 }));
  assert.equal(readTuning(home).compactionGuard, "observe");
  assert.equal(readTuning(home).custom, 1);
  fs.writeFileSync(file, JSON.stringify({ ...saved, compactionGuard: false }));
  assert.equal(readTuning(home).compactionGuard, "off");
  fs.writeFileSync(file, JSON.stringify({ ...saved, compactionGuard: true }));
  assert.equal(readTuning(home).compactionGuard, "guard");
  const rows = readAudit({ home, limit: 100 }).filter((row) => row.event === "tuning_setting");
  assert.ok(rows.some((row) => row.key === "compactionGuard" && row.to === "off"));
});

test("apply() llm/stream breaker: zero upstream calls for blocked compaction, normal path elsewhere", async (t) => {
  const home = tempHome(t);
  writeTuning({compactionGuard: "guard"}, home);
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
  let blockedError = null;
  try {
    await collect(
      streamHandler(
        { purpose: "compaction", sessionId: fixture.session.id, messages: [] },
        () => {
          upstream += 1;
          return upstreamOk();
        },
      ),
    );
  } catch (error) {
    blockedError = error;
  }
  assert.equal(upstream, 0, "blocked compaction must not call next()");
  assert.ok(blockedError);
  assert.equal(blockedError.code, BLOCKED_ERROR_CODE);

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
