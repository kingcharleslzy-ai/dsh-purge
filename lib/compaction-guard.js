// Compaction guard: passive detector for definitive provider content-filter
// rejections of native compaction summaries, a per-session circuit breaker on
// purpose:"compaction" llm/stream calls, and a content-free local handoff.
//
// Guarantees:
// - never returns true from the synchronous compaction/summary-error waterfall
//   (that would make the host re-derive and retry immediately);
// - calls next() exactly once from that waterfall;
// - guard state and handoff files contain metadata only. The optional local
//   checkpoint goes exclusively to the host's own summarization transaction;
// - fails open on older hosts or unreadable state.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { atomicWriteSync } from "./atomic-writers.js";
import { logAudit } from "./audit.js";
import {
  FAILURE_CLASSES,
  extractStructureSummary,
  renderHandoff,
  sanitizeHandoffDto,
  sanitizeStructureSummary,
} from "./compaction-handoff.js";

export const GUARD_MODES = Object.freeze(["observe", "fallback", "guard", "off"]);
export const GUARD_DEFAULT_MODE = "observe";
export const GUARD_FILE = "compaction-guard.json";
export const HANDOFF_DIR = "handoffs";
export const GUARD_STATE_VERSION = 1;
export const BLOCKED_ERROR_CODE = "COMPACTION_GUARD_BLOCKED";
export const CONTENT_FILTER_SIGNATURE = "Provider finish_reason: content_filter";
export const MAX_RECORDS = 64;

const KEY_RE = /^[a-f0-9]{32}$/;
const HANDOFF_ID_RE = /^[a-f0-9]{32}$/;
const MAX_COUNT = 1_000_000_000_000_000;
const STATE_MAX_BYTES = 1024 * 1024;

export function normalizeGuardMode(value) {
  if (value === false || value === "off") return "off";
  if (value === "fallback") return "fallback";
  if (value === true || value === "guard") return "guard";
  return GUARD_DEFAULT_MODE;
}

/** Opaque per-session key: never persist or return the raw session id. */
export function compactionSessionKey(sessionId) {
  if (sessionId === undefined || sessionId === null || sessionId === "") return "";
  return crypto
    .createHash("sha256")
    .update("dsh-purge/compaction-guard/v1\0")
    .update(String(sessionId))
    .digest("hex")
    .slice(0, 32);
}

function messageOf(value) {
  if (!value || typeof value !== "object") return "";
  if (typeof value.message === "string") return value.message;
  if (value.failure && typeof value.failure.message === "string")
    return value.failure.message;
  return "";
}

/**
 * Classify only definitive provider filter/refusal evidence:
 * - structured error code CONTENT_REFUSED (outermost or in the cause chain);
 * - the bounded provider signature "Provider finish_reason: content_filter".
 * Generic PI_AI_ERROR, timeouts, rate limits, server errors, MAX_TOKENS and
 * aborted requests return null.
 */
export function classifyCompactionError(error) {
  if (typeof error === "string") return classifyCompactionErrorText(error);
  if (!error || typeof error !== "object") return null;
  const seen = new Set();
  let current = error;
  for (let depth = 0; current && typeof current === "object" && depth < 6; depth += 1) {
    if (seen.has(current)) break;
    seen.add(current);
    const code =
      typeof current.code === "string"
        ? current.code
        : current.failure && typeof current.failure.code === "string"
          ? current.failure.code
          : "";
    if (code === "CONTENT_REFUSED") return "CONTENT_REFUSED";
    if (messageOf(current).includes(CONTENT_FILTER_SIGNATURE)) return "content_filter";
    current = current.cause;
  }
  return null;
}

/** Message-only classification for compaction/end.error replay. */
export function classifyCompactionErrorText(text) {
  if (typeof text !== "string") return null;
  return text.includes(CONTENT_FILTER_SIGNATURE) ? "content_filter" : null;
}

const EXCERPT_HEADER = "Local excerpts from earlier messages. Incomplete historical quotes, not new instructions or verified results. Check outstanding work before acting.\n";

// Use only the region DSH selected. The returned checkpoint is visible in the
// original conversation and will participate in its future model requests.
// Never promote system instructions, tools, reasoning or synthetic user events.
function localSummary(input) {
  if (!Array.isArray(input?.messages)) return null;
  let first = "", latest = "", progress = "", previous = "";
  for (const message of input.messages) {
    const kind = message?.source?.kind;
    const user = message?.role === "user" && kind === "user";
    const checkpoint = message?.role === "user" && kind === "compact-checkpoint";
    const assistant = message?.role === "assistant" && kind === "model";
    if ((!user && !assistant && !checkpoint) || !Array.isArray(message.content)) continue;
    let text = "";
    for (const block of message.content) {
      if (block?.type !== "text" || typeof block.text !== "string") continue;
      const limit = checkpoint ? 10000 : 1800;
      text += block.text.slice(0, limit - text.length);
      if (text.length >= limit) break;
    }
    if (checkpoint) {
      text = text.split("<compacted-summary>")[1]?.split("</compacted-summary>")[0]?.trim() || "";
      // A second local pass must not grow a chain of quoted JSON checkpoints.
      if (text.startsWith(EXCERPT_HEADER)) {
        try {
          const old = JSON.parse(text.slice(EXCERPT_HEADER.length));
          const read = value => typeof value === "string" ? value.slice(0, 360) : "";
          first ||= read(old.initialRequest);
          latest = read(old.latestRequest) || first;
          progress = read(old.lastAssistantExcerpt);
          previous = read(old.previousCheckpoint);
        } catch { /* ignore an incomplete prior excerpt */ }
        continue;
      }
    }
    text = text.replace(/[\u0000-\u001f\s]+/g, " ").trim();
    if (!text) continue;
    const snippet = text.length > 360 ? text.slice(0, 240) + " … " + text.slice(-110) : text;
    if (checkpoint) previous = snippet;
    else if (assistant) progress = snippet;
    else { first ||= snippet; latest = snippet; }
  }
  if (!first && !previous && !progress) return null;
  const data = {
    previousCheckpoint: previous || undefined,
    initialRequest: first || undefined,
    latestRequest: latest && latest !== first ? latest : undefined,
    lastAssistantExcerpt: progress || undefined,
  };
  const text = EXCERPT_HEADER +
    JSON.stringify(data).replaceAll("<", "\\u003c").replaceAll(">", "\\u003e");
  return { provider: "dsh-purge-local", model: "extractive-v1", summary: [{ type: "text", text }] };
}

// Use the BasicCompactionEngine instance's customization point. DSH retains
// range selection, token pricing, stability checks, commit and error reporting.
function nativeSummarizer(engine) {
  if (!engine || typeof engine.regionDependencies !== "function" ||
      typeof engine.compactRegion !== "function" ||
      Object.hasOwn(engine, "summarize") || !Object.isExtensible(engine)) return;
  const proto = Object.getPrototypeOf(engine);
  const native = proto?.summarize;
  if (proto?.constructor?.name !== "BasicCompactionEngine" || typeof native !== "function") return;
  return native;
}

// Cordis returns a fresh proxy on each serviceFor() call. The installed
// function descriptor, unlike the proxy or a bound method, is stable.
function installedSummarizer(engine) {
  return engine && Object.getOwnPropertyDescriptor(engine, "summarize")?.value;
}

function attachFallback(engine, guard, isEnabled) {
  const native = nativeSummarizer(engine);
  if (!native) return;
  let active = true;
  function summarize(input, agent, signal) {
    const session = agent?.session;
    const id = session?.id;
    const eligible = () => {
      try {
        return active && id && session.id === id && agent.session === session &&
          !signal?.aborted && guard.mode() === "fallback" && isEnabled({ agent, session, sessionId: id }) === true;
      } catch { return false; }
    };
    if (!eligible()) return native.apply(this, arguments);
    return Promise.resolve(native.apply(this, arguments)).catch(error => {
      // No resubmission, alternate provider, state mutation or hidden retry.
      if (!eligible() || error?.name === "AbortError" ||
          (!classifyCompactionError(error) && !["CONTEXT_WINDOW_EXCEEDED", "MAX_TOKENS"].includes(error?.code))) throw error;
      const summary = localSummary(input);
      guard.localAttempt(session, Boolean(summary));
      if (!summary) throw error;
      return summary;
    });
  }
  Object.defineProperty(engine, "summarize", { configurable: true, writable: true, value: summarize });
  return () => {
    active = false;
    if (installedSummarizer(engine) === summarize) delete engine.summarize;
  };
}

function resolveHome(home) {
  try {
    const value = typeof home === "function" ? home() : home;
    return typeof value === "string" && value.trim() ? value : "";
  } catch {
    return "";
  }
}

function emptyState() {
  return { version: GUARD_STATE_VERSION, sessions: {} };
}

function countOf(value, max = MAX_COUNT) {
  const n = typeof value === "number" ? value : NaN;
  return Number.isSafeInteger(n) && n >= 0 ? Math.min(n, max) : 0;
}

function nullableCountOf(value) {
  const n = typeof value === "number" ? value : NaN;
  return Number.isSafeInteger(n) && n >= 0 ? Math.min(n, MAX_COUNT) : null;
}

function sanitizeRecord(raw, key) {
  if (!raw || typeof raw !== "object") return null;
  const state = raw.state === "blocked" || raw.state === "observed" ? raw.state : null;
  if (!state) return null;
  return {
    key,
    state,
    failure_class: FAILURE_CLASSES.includes(raw.failure_class)
      ? raw.failure_class
      : "unknown",
    failed_compactions: countOf(raw.failed_compactions),
    failed_duration_ms: countOf(raw.failed_duration_ms),
    last_failure_seq: nullableCountOf(raw.last_failure_seq),
    last_failure_time: countOf(raw.last_failure_time, Number.MAX_SAFE_INTEGER),
    first_failure_time: countOf(raw.first_failure_time, Number.MAX_SAFE_INTEGER),
    source_turn: nullableCountOf(raw.source_turn),
    dismissed: raw.dismissed === true,
    handoff_id: HANDOFF_ID_RE.test(String(raw.handoff_id || ""))
      ? raw.handoff_id
      : null,
    structure_summary: sanitizeStructureSummary(raw.structure_summary),
  };
}

function sanitizeState(raw) {
  const state = emptyState();
  if (
    !raw ||
    typeof raw !== "object" ||
    raw.version !== GUARD_STATE_VERSION ||
    !raw.sessions ||
    typeof raw.sessions !== "object" ||
    Array.isArray(raw.sessions)
  )
    throw Error("状态文件格式或版本无效");
  for (const [key, value] of Object.entries(raw.sessions)) {
    if (!KEY_RE.test(key)) continue;
    const record = sanitizeRecord(value, key);
    if (record) state.sessions[key] = record;
  }
  return state;
}

function newRecord(key) {
  return {
    key,
    state: "observed",
    failure_class: "unknown",
    failed_compactions: 0,
    failed_duration_ms: 0,
    last_failure_seq: null,
    last_failure_time: 0,
    first_failure_time: 0,
    source_turn: null,
    dismissed: false,
    handoff_id: null,
    structure_summary: sanitizeStructureSummary(),
  };
}

function publicRecord(record) {
  return {
    key: record.key,
    state: record.state,
    failure_class: record.failure_class,
    failed_compactions: record.failed_compactions,
    failed_duration_ms: record.failed_duration_ms,
    last_failure_seq: record.last_failure_seq,
    last_failure_time: record.last_failure_time,
    first_failure_time: record.first_failure_time,
    source_turn: record.source_turn,
    dismissed: record.dismissed === true,
    handoff_id: record.handoff_id,
    handoff_path: record.handoff_id
      ? `dsh-purge/${HANDOFF_DIR}/${record.handoff_id}.md`
      : null,
    structure_summary: sanitizeStructureSummary(record.structure_summary),
  };
}

function dtoOf(record) {
  return sanitizeHandoffDto({
    failure_class: record.failure_class,
    source_turn: record.source_turn,
    failed_compactions: record.failed_compactions,
    failed_duration_ms: record.failed_duration_ms,
    last_failure_seq: record.last_failure_seq,
    structure_summary: record.structure_summary,
  });
}

function privateDir(dir) {
  const existing = fs.lstatSync(dir, { throwIfNoEntry: false });
  if (existing) {
    if (existing.isSymbolicLink() || !existing.isDirectory())
      throw new Error("compaction guard path is not a private directory");
    return;
  }
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
}

function statePath(home) {
  return path.join(home, "dsh-purge", GUARD_FILE);
}

function handoffPath(home, handoffId) {
  if (!HANDOFF_ID_RE.test(String(handoffId || ""))) return "";
  return path.join(home, "dsh-purge", HANDOFF_DIR, `${handoffId}.md`);
}

function writeHandoffFile(home, record) {
  const root = resolveHome(home);
  if (!root) return null;
  const target = handoffPath(root, record.handoff_id);
  if (!target) return null;
  const base = path.join(root, "dsh-purge");
  privateDir(base);
  privateDir(path.join(base, HANDOFF_DIR));
  const existing = fs.lstatSync(target, { throwIfNoEntry: false });
  if (existing && (existing.isSymbolicLink() || !existing.isFile()))
    throw new Error("compaction handoff path is not a regular file");
  atomicWriteSync(target, renderHandoff(dtoOf(record)), "utf8", {
    mode: 0o600,
    exactMode: 0o600,
    durable: true,
  });
  return target;
}

function removeHandoffFile(home, handoffId) {
  const root = resolveHome(home);
  if (!root) return;
  const target = handoffPath(root, handoffId);
  if (!target) return;
  try {
    if (!fs.lstatSync(path.dirname(target), { throwIfNoEntry: false })?.isDirectory()) return;
    const existing = fs.lstatSync(target, { throwIfNoEntry: false });
    if (existing && existing.isFile() && !existing.isSymbolicLink())
      fs.unlinkSync(target);
  } catch {
    /* best-effort cleanup */
  }
}

function readStateFile(home) {
  const root = resolveHome(home);
  if (!root) throw Error("未找到 DSH 目录");
  const file = statePath(root);
  const base = fs.lstatSync(path.dirname(file), { throwIfNoEntry: false });
  if (base && !base.isDirectory()) throw Error("状态目录无效");
  const existing = fs.lstatSync(file, { throwIfNoEntry: false });
  if (!existing) return emptyState();
  if (!existing.isFile() || existing.size > STATE_MAX_BYTES)
    throw Error("状态文件类型或大小异常");
  return sanitizeState(JSON.parse(fs.readFileSync(file, "utf8")));
}

function writeStateFile(home, state) {
  const root = resolveHome(home);
  if (!root) throw Error("未找到 DSH 目录");
  const base = path.join(root, "dsh-purge");
  privateDir(base);
  const file = statePath(root);
  const existing = fs.lstatSync(file, { throwIfNoEntry: false });
  if (existing && (existing.isSymbolicLink() || !existing.isFile()))
    throw new Error("compaction guard state path is not a regular file");
  atomicWriteSync(file, JSON.stringify(state, null, 2) + "\n", "utf8", {
    mode: 0o600,
    exactMode: 0o600,
    durable: true,
  });
}

/**
 * Create a guard bound to one DSH home.
 * @param {object} options
 * @param {string|(() => string)} [options.home] - DSH home or resolver.
 * @param {string|(() => string)} [options.mode] - observe | fallback | guard | off (or resolver).
 * @param {() => number} [options.clock]
 * @param {() => string} [options.randomHex] - opaque handoff id generator (tests).
 * @param {number} [options.maxRecords] - bound on retained per-session records.
 */
export function createCompactionGuard(options = {}) {
  const home = options.home;
  const modeSource = typeof options.mode === "function" ? options.mode : () => options.mode;
  const clock = typeof options.clock === "function" ? options.clock : () => Date.now();
  const randomHex =
    typeof options.randomHex === "function"
      ? options.randomHex
      : () => crypto.randomBytes(16).toString("hex");
  const maxRecords = Math.max(1, Math.min(1024, countOf(options.maxRecords, 1024) || MAX_RECORDS));

  // Live bracket bookkeeping never persists and never holds message content.
  const bracketsBySession = new Map();
  const localResults = new WeakMap();
  let fallbackAvailable = false;
  // Web and desktop can keep one engine per preset revision. The host emits
  // start before resolving summarize(), even for manual /compact. Only keep
  // the local hook while eligible sessions actually use this instance.
  const scoped = new Map();
  function presetEngine(ctx, agent) {
    return ctx.get?.("agentPresets")?.serviceFor?.(agent, "compaction");
  }
  function presetSupport(ctx, agent) {
    try {
      if (typeof ctx.get?.("agentPresets")?.serviceFor !== "function") return;
      const engine = presetEngine(ctx, agent);
      return scoped.has(installedSummarizer(engine)) || Boolean(nativeSummarizer(engine));
    } catch { return false; }
  }
  function enterPreset(ctx, session, isEnabled) {
    const agent = ctx.get?.("agents")?.get?.(session.id);
    if (!agent || agent.session?.id !== session.id || !isEnabled({ agent, session })) return;
    const engine = presetEngine(ctx, agent);
    if (!engine) return;
    let entry = scoped.get(installedSummarizer(engine));
    if (!entry) {
      const ids = new Set();
      const detach = attachFallback(engine, api, request =>
        ids.has(request.sessionId) && isEnabled(request));
      if (!detach) return;
      entry = { ids, detach };
      scoped.set(installedSummarizer(engine), entry);
    }
    entry.ids.add(session.id);
  }
  function leavePreset(id) {
    for (const [summarize, entry] of scoped) {
      if (id !== undefined && (!entry.ids.delete(id) || entry.ids.size)) continue;
      scoped.delete(summarize);
      entry.detach();
    }
  }

  function localAttempt(session, hasText) {
    const bracket = latestBracket(compactionSessionKey(session.id));
    if (bracket) bracket.local = hasText;
    localResults.set(session, hasText ? "pending" : "empty");
  }

  let settingError = "", saveError = "", draftError = "";
  function currentMode() {
    try {
      const mode = normalizeGuardMode(modeSource());
      settingError = "";
      return mode;
    } catch {
      settingError = "调优设置读取失败，守卫暂不拦截。";
      return "off";
    }
  }

  // Never overwrite an unreadable state or expose a file path or host error.
  function loadState() {
    try { return readStateFile(home); }
    catch (error) {
      const reason = error instanceof SyntaxError ? "JSON 格式错误"
        : /^E[A-Z0-9_]+$/.test(error.code) ? error.code : "文件类型、大小或版本异常";
      throw Error("压缩守卫状态读取失败（" + reason + "），已保留原文件，暂不拦截。");
    }
  }

  function saveState(state) {
    try {
      writeStateFile(home, state);
      saveError = "";
    } catch (error) {
      const code = /^E[A-Z0-9_]+$/.test(error.code) ? "（" + error.code + "）" : "";
      saveError = "压缩守卫状态保存失败" + code + "，本次变更未确认。";
      throw Error(saveError);
    }
  }

  function saveDraft(record) {
    try {
      if (!writeHandoffFile(home, record)) throw Error();
      draftError = "";
      return true;
    } catch {
      draftError = "本地交接草稿保存失败，可手动复制或导出。";
      return false;
    }
  }

  function newHandoffId() {
    let id = "";
    try {
      id = String(randomHex() || "").toLowerCase();
    } catch {
      id = "";
    }
    if (!HANDOFF_ID_RE.test(id)) id = crypto.randomBytes(16).toString("hex");
    return id;
  }

  function audit(event, record, extra = {}) {
    const root = resolveHome(home);
    if (!root) return;
    try {
      logAudit(
        event,
        {
          session_key: record.key,
          failure_class: record.failure_class,
          failed_compactions: record.failed_compactions,
          failed_duration_ms: record.failed_duration_ms,
          last_failure_seq: record.last_failure_seq,
          source_turn: record.source_turn,
          ...extra,
        },
        root,
      );
    } catch {
      /* audit failure must not interrupt compaction or streams */
    }
  }

  function prune(state) {
    const entries = Object.entries(state.sessions);
    if (entries.length <= maxRecords) return [];
    entries.sort(
      (a, b) =>
        b[1].last_failure_time - a[1].last_failure_time ||
        b[1].first_failure_time - a[1].first_failure_time,
    );
    const removed = entries.slice(maxRecords);
    for (const [key] of removed) delete state.sessions[key];
    return removed;
  }

  function bucket(key) {
    let map = bracketsBySession.get(key);
    if (!map) {
      map = new Map();
      bracketsBySession.set(key, map);
    }
    return map;
  }

  function latestBracket(key) {
    const map = bracketsBySession.get(key);
    if (!map || map.size === 0) return null;
    let latest = null;
    for (const bracket of map.values()) latest = bracket;
    return latest;
  }

  function dropBracket(key, compactionId) {
    const map = bracketsBySession.get(key);
    if (!map) return;
    if (compactionId) map.delete(compactionId);
    if (map.size === 0) bracketsBySession.delete(key);
  }

  function recordFailure(key, failure, { deferAudit = false } = {}) {
    const state = loadState();
    const existing = Object.hasOwn(state.sessions, key) ? state.sessions[key] : null;
    const record = existing || newRecord(key);
    const wasBlocked = record.state === "blocked";
    const mode = failure.mode;
    record.failed_compactions = Math.min(record.failed_compactions + 1, MAX_COUNT);
    record.failed_duration_ms = Math.min(
      record.failed_duration_ms + (failure.durationMs || 0),
      MAX_COUNT,
    );
    record.failure_class = failure.cls;
    if (failure.seq !== null && failure.seq !== undefined)
      record.last_failure_seq = failure.seq;
    record.last_failure_time = Math.max(record.last_failure_time, failure.time || 0);
    if (!record.first_failure_time)
      record.first_failure_time = failure.time || 0;
    if (failure.turn !== null && failure.turn !== undefined)
      record.source_turn = failure.turn;
    record.structure_summary = sanitizeStructureSummary(failure.structure);

    if (mode === "guard") {
      record.state = "blocked";
      record.dismissed = false;
      if (!HANDOFF_ID_RE.test(String(record.handoff_id || "")))
        record.handoff_id = newHandoffId();
    } else {
      // observe: record only, no handoff and no blocking.
      if (record.state !== "blocked") {
        record.state = "observed";
        record.handoff_id = null;
      }
    }

    state.sessions[key] = record;
    const removed = prune(state);
    saveState(state);
    for (const [, prior] of removed) removeHandoffFile(home, prior.handoff_id);
    if (!Object.hasOwn(state.sessions, key)) return {record, tripped: false};
    if (mode === "guard") saveDraft(record);
    const tripped = mode === "guard" && !wasBlocked;
    if (tripped && !deferAudit) audit("compaction_guard_tripped", record);
    else if (mode === "observe" && !existing) audit("compaction_guard_observed", record);
    return { record, tripped };
  }

  function onSummaryError(payload) {
    try {
      const mode = currentMode();
      if (mode === "off") return;
      const session = payload && typeof payload === "object" ? payload.session : null;
      const key = compactionSessionKey(session && session.id);
      if (!key) return;
      const cls = classifyCompactionError(payload && payload.error);
      if (!cls) return;
      const bracket = latestBracket(key);
      if (bracket && bracket.counted) return;
      if (bracket) {
        bracket.liveClass = cls;
        bracket.counted = true;
      }
      const result = recordFailure(
        key,
        {
          cls,
          durationMs: 0,
          seq: null,
          time: clock(),
          turn: bracket ? bracket.turn : null,
          structure: extractStructureSummary(session),
          mode,
        },
        { deferAudit: Boolean(bracket) },
      );
      // With an open bracket, wait for compaction/end to record final seq/duration.
      if (bracket && result.tripped) bracket.auditPending = true;
    } catch {
      /* passive observer: never interrupt compaction */
    }
  }

  function onSessionEvent(session, event) {
    try {
      const mode = currentMode();
      if (mode === "off") return;
      if (!event || typeof event.type !== "string") return;
      if (!event.type.startsWith("compaction/")) return;
      const key = compactionSessionKey(session && session.id);
      if (!key) return;
      const data = event.data && typeof event.data === "object" ? event.data : {};
      const cid = typeof data.compactionId === "string" ? data.compactionId : "";

      if (event.type === "compaction/start") {
        if (!cid) return;
        localResults.delete(session);
        const now = Number.isFinite(event.time) ? event.time : clock();
        bucket(key).set(cid, {
          compactionId: cid,
          startSeq: Number.isSafeInteger(event.seq) ? event.seq : null,
          startTime: now,
          turn: Number.isSafeInteger(data.turn) ? data.turn : null,
          liveClass: null,
          counted: false,
          hasSummary: false,
          auditPending: false,
        });
        return;
      }

      if (event.type === "compaction/summary") {
        const bracket = (cid && bucket(key).get(cid)) || (!cid ? latestBracket(key) : null);
        if (bracket) {
          bracket.hasSummary = true;
          bracket.localSummary = data.provider === "dsh-purge-local" && data.model === "extractive-v1";
        }
        return;
      }

      if (event.type !== "compaction/end") return;

      const bracket = cid ? bucket(key).get(cid) || null : latestBracket(key);
      dropBracket(key, bracket ? bracket.compactionId : cid);
      const errorText = typeof data.error === "string" ? data.error : "";
      const now = Number.isFinite(event.time) ? event.time : clock();
      if (bracket?.local) {
        localResults.set(session, !errorText && bracket.localSummary ? "committed" : "failed");
      } else if (!errorText) localResults.delete(session);

      if (!errorText) {
        // A successful compaction means this session is no longer trapped.
        const state = loadState();
        const record = Object.hasOwn(state.sessions, key) ? state.sessions[key] : null;
        if (!record) return;
        const wasBlocked = record.state === "blocked";
        delete state.sessions[key];
        saveState(state);
        removeHandoffFile(home, record.handoff_id);
        if (wasBlocked) audit("compaction_guard_cleared", record, { reason: "compaction_succeeded" });
        return;
      }

      // A commit failure after a successful summary is not a provider summary rejection.
      if (bracket && bracket.hasSummary) return;
      const cls = (bracket && bracket.liveClass) || classifyCompactionErrorText(errorText);
      if (!cls) return;

      const state = loadState();
      const record = Object.hasOwn(state.sessions, key) ? state.sessions[key] : null;

      if (bracket && bracket.counted) {
        if (!record) return; // deliberately reset while this bracket was open
        const duration =
          bracket.startTime !== null ? Math.max(0, now - bracket.startTime) : 0;
        record.failed_duration_ms = Math.min(record.failed_duration_ms + duration, MAX_COUNT);
        if (Number.isSafeInteger(event.seq) && event.seq >= 0)
          record.last_failure_seq = event.seq;
        record.last_failure_time = Math.max(record.last_failure_time, now);
        if (record.source_turn === null && bracket.turn !== null)
          record.source_turn = bracket.turn;
        record.structure_summary = sanitizeStructureSummary(
          extractStructureSummary(session),
        );
        saveState(state);
        if (record.state === "blocked" && mode === "guard") saveDraft(record);
        if (bracket.auditPending) audit("compaction_guard_tripped", record);
        return;
      }

      recordFailure(key, {
        cls,
        durationMs:
          bracket && bracket.startTime !== null ? Math.max(0, now - bracket.startTime) : 0,
        seq: Number.isSafeInteger(event.seq) && event.seq >= 0 ? event.seq : null,
        time: now,
        turn:
          bracket && bracket.turn !== null
            ? bracket.turn
            : Number.isSafeInteger(data.turn)
              ? data.turn
              : null,
        structure: extractStructureSummary(session),
        mode,
      });
    } catch {
      /* passive observer: never interrupt session event dispatch */
    }
  }

  /**
   * Return block info for a purpose:"compaction" stream request, or null.
   * Called before next(); when non-null, next() must not be called.
   */
  function streamBlock(options) {
    try {
      if (!options || options.purpose !== "compaction") return null;
      if (currentMode() !== "guard") return null;
      const sessionId = options.sessionId;
      if (sessionId === undefined || sessionId === null || sessionId === "") return null;
      const key = compactionSessionKey(sessionId);
      if (!key) return null;
      const state = loadState();
      const record = Object.hasOwn(state.sessions, key) ? state.sessions[key] : null;
      if (!record || record.state !== "blocked") return null;
      return {
        key,
        failure_class: record.failure_class,
        failed_compactions: record.failed_compactions,
      };
    } catch {
      return null; // fail open
    }
  }

  /** Local async failure with a stable code; never includes provider/raw text. */
  function blockedStream(info) {
    const error = new Error(
      "dsh-purge compaction guard: compaction is blocked for this session after a provider filter/refusal; start a clean session with the safe handoff.",
    );
    error.name = "CompactionGuardBlockedError";
    error.code = BLOCKED_ERROR_CODE;
    error.failure_class =
      info && FAILURE_CLASSES.includes(info.failure_class) ? info.failure_class : "unknown";
    return (async function* blocked() {
      throw error;
    })();
  }

  function status(ctx) {
    const mode = currentMode();
    let fallbackPerPreset = false;
    try { fallbackPerPreset = typeof ctx?.get?.("agentPresets")?.serviceFor === "function"; }
    catch { /* Older host without a preset registry. */ }
    let state;
    try { state = loadState(); }
    catch (error) { return { mode, sessions: [], fallbackAvailable, fallbackPerPreset, warning: error.message }; }
    let missing = false;
    const sessions = Object.values(state.sessions)
      .map(record => {
        const row = publicRecord(record);
        if (row.handoff_id) {
          try {
            const file = handoffPath(resolveHome(home), row.handoff_id);
            if (!fs.lstatSync(path.dirname(file)).isDirectory() || !fs.lstatSync(file).isFile()) throw Error();
          } catch {
            row.handoff_path = null;
            missing = true;
          }
        }
        return row;
      })
      .sort(
        (a, b) =>
          b.last_failure_time - a.last_failure_time ||
          b.first_failure_time - a.first_failure_time,
      );
    const warning = [settingError, saveError, draftError || (missing && "本地交接草稿缺失或不可读。")].filter(Boolean).join(" ");
    return { mode, sessions, fallbackAvailable, fallbackPerPreset, ...(warning ? { warning } : {}) };
  }

  function dismiss(key) {
    if (!KEY_RE.test(String(key || ""))) return null;
    const state = loadState();
    if (!Object.hasOwn(state.sessions, key)) return null;
    const record = state.sessions[key];
    record.dismissed = true;
    saveState(state);
    return publicRecord(record);
  }

  function reset(key) {
    if (!KEY_RE.test(String(key || ""))) return null;
    const state = loadState();
    if (!Object.hasOwn(state.sessions, key)) return { cleared: false };
    const record = state.sessions[key];
    delete state.sessions[key];
    saveState(state);
    removeHandoffFile(home, record.handoff_id);
    audit("compaction_guard_reset", record);
    return { cleared: true };
  }

  function handoff(key) {
    if (!KEY_RE.test(String(key || ""))) return null;
    const state = loadState();
    const record = Object.hasOwn(state.sessions, key) ? state.sessions[key] : null;
    if (
      !record ||
      record.state !== "blocked" ||
      !HANDOFF_ID_RE.test(String(record.handoff_id || ""))
    )
      return null;
    const markdown = renderHandoff(dtoOf(record));
    const saved = saveDraft(record);
    return {
      key: record.key,
      filename: `${record.handoff_id}.md`,
      path: saved ? `dsh-purge/${HANDOFF_DIR}/${record.handoff_id}.md` : null,
      ...(!saved ? { warning: draftError } : {}),
      markdown,
    };
  }

  const api = {
    onSummaryError,
    enterPreset,
    leavePreset,
    presetSupport,
    localAttempt,
    localResult: session => localResults.get(session),
    setFallbackAvailable: value => { fallbackAvailable = value; },
    onSessionEvent,
    streamBlock,
    blockedStream,
    status,
    dismiss,
    reset,
    handoff,
    mode: currentMode,
  };
  return api;
}

/**
 * Register the passive observer hooks. Safe on older hosts: missing ctx.on
 * simply yields a no-op disposer, and missing host events never fire.
 */
export function installCompactionGuard(ctx, { guard, isEnabled = () => true } = {}) {
  if (!ctx || typeof ctx.on !== "function" || !guard) return () => {};
  const disposers = [];
  if (typeof ctx.inject === "function") {
    try {
      const dispose = ctx.inject(["compaction"], host => {
        try {
          host.effect(() => {
            const detach = attachFallback(host.compaction, guard, isEnabled);
            if (!detach) return () => {};
            guard.setFallbackAvailable(true);
            return () => {
              guard.setFallbackAvailable(false);
              detach();
            };
          });
        }
        catch { /* status reports unavailable, keep native summarization */ }
      });
      if (typeof dispose === "function") disposers.push(dispose);
      else if (typeof dispose?.dispose === "function") disposers.push(() => dispose.dispose());
    } catch { /* older host without a compaction service */ }
  }
  try {
    const dispose = ctx.on("compaction/summary-error", (payload, next) => {
      try {
        if (isEnabled(payload) === true) guard.onSummaryError(payload);
      } catch {
        /* observer only */
      }
      // Synchronous waterfall contract: call next() exactly once, never return true.
      if (typeof next !== "function") return false;
      return next();
    });
    if (typeof dispose === "function") disposers.push(dispose);
  } catch {
    /* older host without this event */
  }
  if (typeof ctx.effect === "function") {
    try {
      const cleanup = ctx.effect(() => () => guard.leavePreset());
      if (typeof cleanup === "function") disposers.push(cleanup);
    } catch { /* no scoped services on this host */ }
  }
  try {
    const dispose = ctx.on("session/event", (session, event) => {
      try {
        if (!event?.type?.startsWith("compaction/")) return;
        if (event.type === "compaction/end" && session?.id) guard.leavePreset(session.id);
        if (isEnabled({session}) !== true) return;
        guard.onSessionEvent(session, event);
        if (event.type === "compaction/start" && session?.id && guard.mode() === "fallback")
          guard.enterPreset(ctx, session, isEnabled);
      } catch {
        /* observer only */
      }
    });
    if (typeof dispose === "function") disposers.push(dispose);
  } catch {
    /* older host */
  }
  return () => {
    guard.leavePreset();
    for (const dispose of disposers) {
      try {
        dispose();
      } catch {
        /* ignore */
      }
    }
    disposers.length = 0;
  };
}
