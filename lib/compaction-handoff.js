// Deterministic, local, content-free handoff for a compaction-blocked session.
// The renderer only reads an allowlisted metadata DTO: never transcript text,
// reasoning, tool arguments/results, titles, session ids, paths, or raw errors.
// No LLM or network call is made here.

export const HANDOFF_SCHEMA = "dsh-purge/handoff/v1";
export const HANDOFF_REASON = "compaction_blocked_by_provider_filter";
export const FAILURE_CLASSES = Object.freeze(["content_filter", "CONTENT_REFUSED"]);

const MAX_COUNT = 1_000_000_000_000_000;

function toCount(value) {
  const n = typeof value === "number" ? value : NaN;
  if (!Number.isSafeInteger(n) || n < 0) return 0;
  return Math.min(n, MAX_COUNT);
}

function toNullableCount(value) {
  const n = typeof value === "number" ? value : NaN;
  if (!Number.isSafeInteger(n) || n < 0) return null;
  return Math.min(n, MAX_COUNT);
}

function failureClassOf(value) {
  return FAILURE_CLASSES.includes(value) ? value : "unknown";
}

/** Keep only the allowlisted structure counts and coerce every field to a safe integer. */
export function sanitizeStructureSummary(input) {
  const source = input && typeof input === "object" ? input : {};
  const roles =
    source.messages_by_role && typeof source.messages_by_role === "object"
      ? source.messages_by_role
      : {};
  return {
    steps_started: toCount(source.steps_started),
    messages_by_role: {
      user: toCount(roles.user),
      assistant: toCount(roles.assistant),
      tool: toCount(roles.tool),
    },
    tool_calls_completed: toCount(source.tool_calls_completed),
    pending_tool_calls: toCount(source.pending_tool_calls),
  };
}

/**
 * Build the only DTO the handoff renderer accepts. Unknown fields are dropped,
 * so even a tampered state file cannot smuggle content into the draft.
 */
export function sanitizeHandoffDto(input) {
  const source = input && typeof input === "object" ? input : {};
  return Object.freeze({
    reason: HANDOFF_REASON,
    failure_class: failureClassOf(source.failure_class),
    source_turn: toNullableCount(source.source_turn),
    failed_compactions: toCount(source.failed_compactions),
    failed_duration_ms: toCount(source.failed_duration_ms),
    last_failure_seq: toNullableCount(source.last_failure_seq),
    structure_summary: sanitizeStructureSummary(source.structure_summary),
  });
}

/**
 * Render the deterministic Markdown handoff (schema dsh-purge/handoff/v1).
 * @param {unknown} input - allowlisted metadata; anything else is ignored.
 * @returns {string} content-free Markdown with empty task-capsule placeholders.
 */
export function renderHandoff(input) {
  const dto = sanitizeHandoffDto(input);
  const structure = dto.structure_summary;
  const roles = structure.messages_by_role;
  const headline = `# Purge safe recovery handoff (${HANDOFF_SCHEMA})`;
  const lines = [
    headline,
    `reason: ${dto.reason}`,
    `failure_class: ${dto.failure_class}`,
    `source_turn: ${dto.source_turn === null ? "null" : dto.source_turn}`,
    `failed_compactions: ${dto.failed_compactions}`,
    `failed_duration_ms: ${dto.failed_duration_ms}`,
    `last_failure_seq: ${dto.last_failure_seq === null ? "null" : dto.last_failure_seq}`,
    "structure_summary:",
    `  steps_started: ${structure.steps_started}`,
    `  messages_by_role: { user: ${roles.user}, assistant: ${roles.assistant}, tool: ${roles.tool} }`,
    `  tool_calls_completed: ${structure.tool_calls_completed}`,
    `  pending_tool_calls: ${structure.pending_tool_calls}`,
    "# This file contains counts and structure only. No user/assistant/tool text,",
    "# reasoning, title, file content, or raw provider error is copied here.",
    "task_capsule:",
    '  objective: "[TO BE FILLED SAFELY BY THE USER OR IN THE NEW SESSION]"',
    "  confirmed_facts: []",
    '  next_action: "[TO BE FILLED SAFELY]"',
    "",
  ];
  return lines.join("\n");
}

function toolCallIdOf(event) {
  const data = event && typeof event.data === "object" ? event.data : null;
  if (!data) return "";
  const message = data.message && typeof data.message === "object" ? data.message : null;
  const direct = message && typeof message.toolCallId === "string" ? message.toolCallId : "";
  if (direct) return direct;
  const sourceCall =
    message && message.source && typeof message.source.callId === "string"
      ? message.source.callId
      : "";
  if (sourceCall) return sourceCall;
  return typeof data.callId === "string" ? data.callId : "";
}

function sessionEventsOf(session) {
  try {
    if (typeof session?.snapshotEvents === "function") {
      const events = session.snapshotEvents();
      if (Array.isArray(events)) return events;
    }
  } catch {
    /* deprecated or unavailable on older hosts */
  }
  try {
    if (typeof session?.ownEvents === "function") {
      const events = session.ownEvents();
      if (Array.isArray(events)) return events;
    }
  } catch {
    /* ignore */
  }
  try {
    if (Array.isArray(session?.events)) return session.events;
  } catch {
    /* ignore */
  }
  return [];
}

/**
 * Derive structural counts only. Content, tool names/arguments, and titles are
 * never read into the result; every branch ends in non-negative integers.
 */
export function extractStructureSummary(session) {
  const events = sessionEventsOf(session);
  let stepsStarted = 0;
  let toolResults = 0;
  let orphanCalls = 0;
  const callIds = new Set();
  const resultIds = new Set();
  const fromEvents = { user: 0, assistant: 0, tool: 0 };
  const bySeq = new Map();

  for (const event of events) {
    if (!event || typeof event.type !== "string") continue;
    if (Number.isSafeInteger(event.seq)) bySeq.set(event.seq, event);
    if (event.type === "step/start") stepsStarted += 1;
    else if (event.type === "user/message") fromEvents.user += 1;
    else if (event.type === "assistant/message") fromEvents.assistant += 1;
    else if (event.type === "tool/result") {
      fromEvents.tool += 1;
      toolResults += 1;
      const id = toolCallIdOf(event);
      if (id) resultIds.add(id);
    } else if (event.type === "tool/call") {
      const id = toolCallIdOf(event);
      if (id) callIds.add(id);
      else orphanCalls += 1;
    }
  }

  let messages = fromEvents;
  let nodes = null;
  try {
    nodes = Array.isArray(session?.surface?.nodes) ? session.surface.nodes : null;
  } catch {
    nodes = null;
  }
  if (nodes && bySeq.size) {
    const surface = { user: 0, assistant: 0, tool: 0 };
    for (const seq of nodes) {
      const event = bySeq.get(seq);
      if (!event) continue;
      if (event.type === "user/message") surface.user += 1;
      else if (event.type === "assistant/message") surface.assistant += 1;
      else if (event.type === "tool/result") surface.tool += 1;
    }
    messages = surface;
  }

  let pendingCalls = orphanCalls;
  for (const id of callIds) if (!resultIds.has(id)) pendingCalls += 1;

  return sanitizeStructureSummary({
    steps_started: stepsStarted,
    messages_by_role: messages,
    tool_calls_completed: toolResults,
    pending_tool_calls: pendingCalls,
  });
}
