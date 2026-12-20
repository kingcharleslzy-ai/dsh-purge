// Retain the original module path for upgrades. Only structural counts are used.
export const FAILURE_CLASSES = Object.freeze(["content_filter", "CONTENT_REFUSED"]);

const MAX_COUNT = 1_000_000_000_000_000;

function toCount(value) {
  const n = typeof value === "number" ? value : NaN;
  if (!Number.isSafeInteger(n) || n < 0) return 0;
  return Math.min(n, MAX_COUNT);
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
