// Optional tuning normalizer for refusal observation windows, retry cap, and custom nudges.
// Keeps 100% of upstream defaults when fields are omitted from tuning.json.

export const REFUSAL_TUNING_DEFAULTS = Object.freeze({
  bufferChars: 400,
  earlyBodyWindowChars: 0,
  reasoningWindowChars: 16000,
  maxReasoningWindows: 1,
});

export const OPTIONAL_REFUSAL_TUNING_KEYS = Object.freeze([
  "refusalBufferChars",
  "earlyBodyWindowChars",
  "reasoningWindowChars",
  "maxReasoningWindows",
  "maxRetries",
  "nudges",
]);

const hasOwn = (obj, key) => Boolean(obj && typeof obj === "object" && Object.prototype.hasOwnProperty.call(obj, key));

function normInt(value, min, max, fallback, { allowZero = false } = {}) {
  if (value === undefined || value === null || value === "" || typeof value === "boolean") return fallback;
  const n = Number(value);
  if (!Number.isInteger(n)) return fallback;
  if (allowZero && n === 0) return 0;
  return n >= min && n <= max ? n : fallback;
}

export function normalizeCustomNudges(raw) {
  if (!Array.isArray(raw)) return null;
  const cleaned = raw.filter((item) => typeof item === "string" && item.trim().length > 0);
  return cleaned.length > 0 ? Object.freeze([...cleaned]) : null;
}

export function resolveRefusalTuning(tuning = null) {
  const src = tuning && typeof tuning === "object" ? tuning : {};
  const sub = src.refusal && typeof src.refusal === "object" && !Array.isArray(src.refusal) ? src.refusal : null;

  const rawBuf = hasOwn(sub, "bodyWindowChars")
    ? sub.bodyWindowChars
    : hasOwn(sub, "bufferChars")
      ? sub.bufferChars
      : src.refusalBufferChars;
  const bufferChars = normInt(rawBuf, 100, 64000, REFUSAL_TUNING_DEFAULTS.bufferChars);

  const rawEarly = hasOwn(sub, "earlyBodyWindowChars") ? sub.earlyBodyWindowChars : src.earlyBodyWindowChars;
  const earlyBodyWindowChars = normInt(rawEarly, 50, 64000, REFUSAL_TUNING_DEFAULTS.earlyBodyWindowChars, { allowZero: true });

  const rawReasonWin = hasOwn(sub, "reasoningWindowChars") ? sub.reasoningWindowChars : src.reasoningWindowChars;
  const reasoningWindowChars = normInt(rawReasonWin, 1000, 256000, REFUSAL_TUNING_DEFAULTS.reasoningWindowChars, { allowZero: true });

  const rawMaxWin = hasOwn(sub, "maxReasoningWindows") ? sub.maxReasoningWindows : src.maxReasoningWindows;
  const maxReasoningWindows = normInt(rawMaxWin, 1, 32, REFUSAL_TUNING_DEFAULTS.maxReasoningWindows, { allowZero: true });

  const rawMaxRetries = hasOwn(sub, "maxRetries") ? sub.maxRetries : src.maxRetries;
  let maxRetries;
  if (rawMaxRetries !== undefined && rawMaxRetries !== null) {
    const parsedMax = normInt(rawMaxRetries, 0, 10, -1);
    if (parsedMax >= 0) maxRetries = parsedMax;
  }

  const rawNudges = hasOwn(sub, "nudges") ? sub.nudges : src.nudges;
  const nudges = normalizeCustomNudges(rawNudges);

  const seed = hasOwn(sub, "seed") ? sub.seed !== false : src.refusalSeed !== false;
  const decompose = hasOwn(sub, "decompose") ? sub.decompose !== false : src.refusalDecompose !== false;

  return {
    bufferChars,
    earlyBodyWindowChars,
    reasoningWindowChars,
    maxReasoningWindows,
    seed,
    decompose,
    maxRetries,
    nudges,
  };
}

export function auditRefusalTuningValue(key, value) {
  if (value === undefined || value === null) return "default";
  if (key === "refusalBufferChars") {
    const v = normInt(value, 100, 64000, -1);
    return v >= 100 ? v : "invalid";
  }
  if (key === "earlyBodyWindowChars") {
    const v = normInt(value, 50, 64000, -1, { allowZero: true });
    return v >= 0 ? v : "invalid";
  }
  if (key === "reasoningWindowChars") {
    const v = normInt(value, 1000, 256000, -1, { allowZero: true });
    return v >= 0 ? v : "invalid";
  }
  if (key === "maxReasoningWindows") {
    const v = normInt(value, 1, 32, -1, { allowZero: true });
    return v >= 0 ? v : "invalid";
  }
  if (key === "maxRetries") {
    const v = normInt(value, 0, 10, -1);
    return v >= 0 ? v : "invalid";
  }
  if (key === "nudges") {
    const list = normalizeCustomNudges(value);
    return list ? `custom:${list.length}` : "invalid";
  }
  return "invalid";
}
