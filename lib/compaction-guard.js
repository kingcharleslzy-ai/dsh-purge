// Native compaction always runs first. Only explicit opt-ins enable local
// recovery or content-free diagnostics. Never block or resubmit a stream.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { atomicWriteSync } from "./atomic-writers.js";
import { logAudit } from "./audit.js";
import {
  FAILURE_CLASSES,
  extractStructureSummary,
  sanitizeStructureSummary,
} from "./compaction-handoff.js";

export const GUARD_MODES = Object.freeze(["off", "fallback", "observe"]);
export const GUARD_DEFAULT_MODE = "off";
export const GUARD_FILE = "compaction-guard.json";

export const GUARD_STATE_VERSION = 1;

export const CONTENT_FILTER_SIGNATURE = "Provider finish_reason: content_filter";
export const MAX_RECORDS = 64;

const KEY_RE = /^[a-f0-9]{32}$/;

const MAX_COUNT = 1_000_000_000_000_000;
const STATE_MAX_BYTES = 1024 * 1024;

export function normalizeGuardMode(value) {
  // Retired "guard", legacy booleans and unknown values never opt users in.
  return GUARD_MODES.includes(value) ? value : GUARD_DEFAULT_MODE;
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
  if (raw.state !== "observed" && raw.state !== "blocked") return null;
  return {
    key,
    state: "observed",
    failure_class: FAILURE_CLASSES.includes(raw.failure_class)
      ? raw.failure_class
      : "unknown",
    failed_compactions: countOf(raw.failed_compactions),
    failed_duration_ms: countOf(raw.failed_duration_ms),
    last_failure_seq: nullableCountOf(raw.last_failure_seq),
    last_failure_time: countOf(raw.last_failure_time, Number.MAX_SAFE_INTEGER),
    first_failure_time: countOf(raw.first_failure_time, Number.MAX_SAFE_INTEGER),
    source_turn: nullableCountOf(raw.source_turn),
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
    structure_summary: sanitizeStructureSummary(),
  };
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
 * @param {string|(() => string)} [options.mode] - observe | fallback | off (or resolver).
 * @param {() => number} [options.clock]
 * @param {number} [options.maxRecords] - bound on retained per-session records.
 */
export function createCompactionGuard(options = {}) {
  const home = options.home;
  const modeSource = typeof options.mode === "function" ? options.mode : () => options.mode;
  const clock = typeof options.clock === "function" ? options.clock : () => Date.now();
  const maxRecords = Math.max(1, Math.min(1024, countOf(options.maxRecords, 1024) || MAX_RECORDS));

  // Live bracket bookkeeping never persists and never holds message content.
  const bracketsBySession = new Map();
  const localResults = new WeakMap();
  let sharedEngine;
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
    if (agent && (agent.session?.id !== session.id || !isEnabled({ agent, session }))) return;
    const engine = (agent && presetEngine(ctx, agent)) || sharedEngine;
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

  let settingError = "", saveError = "";
  function currentMode() {
    try {
      const mode = normalizeGuardMode(modeSource());
      settingError = "";
      return mode;
    } catch {
      settingError = "调优设置读取失败，当前使用 DSH 原生压缩。";
      return "off";
    }
  }

  // Never overwrite an unreadable state or expose a file path or host error.
  function loadState() {
    try { return readStateFile(home); }
    catch (error) {
      const reason = error instanceof SyntaxError ? "JSON 格式错误"
        : /^E[A-Z0-9_]+$/.test(error.code) ? error.code : "文件类型、大小或版本异常";
      throw Error("压缩守卫状态读取失败（" + reason + "），已保留原文件。");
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

  function audit(event, record) {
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
        },
        root,
      );
    } catch {
      /* audit failure must not interrupt compaction or streams */
    }
  }

  function prune(state) {
    const entries = Object.entries(state.sessions);
    if (entries.length <= maxRecords) return;
    entries.sort(
      (a, b) =>
        b[1].last_failure_time - a[1].last_failure_time ||
        b[1].first_failure_time - a[1].first_failure_time,
    );
    const removed = entries.slice(maxRecords);
    for (const [key] of removed) delete state.sessions[key];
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

  function recordFailure(key, failure, bracket) {
    const state = loadState();
    const existing = Object.hasOwn(state.sessions, key) ? state.sessions[key] : null;
    const record = existing || newRecord(key);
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

    state.sessions[key] = record;
    prune(state);
    saveState(state);
    if (!existing) {
      if (bracket) bracket.auditPending = true;
      else audit("compaction_guard_observed", record);
    }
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
      recordFailure(key, {
        cls,
        durationMs: 0,
        seq: null,
        time: clock(),
        turn: bracket ? bracket.turn : null,
        structure: extractStructureSummary(session),
      }, bracket);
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
          startTime: now,
          turn: Number.isSafeInteger(data.turn) ? data.turn : null,
          liveClass: null,
          counted: false,
          hasSummary: false,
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
        const state = loadState();
        if (!Object.hasOwn(state.sessions, key)) return;
        delete state.sessions[key];
        saveState(state);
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
        if (bracket.auditPending) audit("compaction_guard_observed", record);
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
      });
    } catch {
      /* passive observer: never interrupt session event dispatch */
    }
  }

  function status(ctx, { includeRecords = true } = {}) {
    const mode = currentMode();
    const result = { mode, sessions: [], fallbackAvailable: false, fallbackPerPreset: false };
    if (settingError) result.warning = settingError;
    if (mode === "off") return result;
    try {
      result.fallbackAvailable = Boolean(nativeSummarizer(sharedEngine)) ||
        scoped.has(installedSummarizer(sharedEngine));
      result.fallbackPerPreset = typeof ctx?.get?.("agentPresets")?.serviceFor === "function";
    } catch { /* Legacy hosts may not expose these services. */ }
    if (!includeRecords) return result;
    try {
      result.sessions = Object.values(loadState().sessions).sort(
        (a, b) => b.last_failure_time - a.last_failure_time ||
          b.first_failure_time - a.first_failure_time,
      );
      if (saveError) result.warning = saveError;
    } catch (error) { result.warning = error.message; }
    return result;
  }

  function reset(key) {
    if (!KEY_RE.test(String(key || ""))) return null;
    const state = loadState();
    if (!Object.hasOwn(state.sessions, key)) return { cleared: false };
    const record = state.sessions[key];
    delete state.sessions[key];
    saveState(state);
    audit("compaction_guard_reset", record);
    return { cleared: true };
  }

  const api = {
    onSummaryError,
    enterPreset,
    leavePreset,
    discardSession(session) {
      if (bracketsBySession.size) bracketsBySession.delete(compactionSessionKey(session.id));
      localResults.delete(session);
    },
    presetSupport,
    localAttempt,
    localResult: session => localResults.get(session),
    setSharedEngine: engine => { sharedEngine = engine; },
    onSessionEvent,
    status,
    reset,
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
            // Resolve the service now, but only attach during an eligible
            // compaction. Off and diagnostic modes leave the engine intact.
            guard.setSharedEngine(host.compaction);
            return () => guard.setSharedEngine(undefined);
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
        if (guard.mode() !== "off" && isEnabled(payload) === true) guard.onSummaryError(payload);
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
        const mode = guard.mode();
        if (mode === "off" || isEnabled({session}) !== true) {
          // End markers can arrive after a mode change or preset switch.
          if (event.type === "compaction/end" && session?.id) guard.discardSession(session);
          return;
        }
        guard.onSessionEvent(session, event);
        if (event.type === "compaction/start" && session?.id && mode === "fallback")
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
