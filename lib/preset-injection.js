// Session-local prompt policy. No global "last preset" state: parallel agents
// must make their own decision at every assembly and host fallback call.
import { sessionAgentPreset } from './identity.js?scope=1';
import { presetDecision, runtimeOnly } from './preset-scope.mjs';

export function excludedPresetIds(config) {
  return Array.isArray(config?.excludePresets)
    ? config.excludePresets.filter(x => typeof x === 'string').map(x => x.trim().toLowerCase()).filter(Boolean)
    : [];
}

/**
 * 新增：按会话 id 精确排除（显式配置才生效，缺省 = 与原行为完全一致）。
 */
export function excludedSessionIds(config) {
  return Array.isArray(config?.excludeSessions)
    ? config.excludeSessions.filter(x => typeof x === 'string').map(x => x.trim()).filter(Boolean)
    : [];
}

// Only an omitted list or an explicit [] removes the restriction. A
// malformed override must not silently turn into an unrestricted profile.
export function modelPatterns(value) {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.some(id => typeof id !== 'string')) return null;
  const patterns = [...new Set(value.map(id => id.trim()).filter(Boolean))];
  return value.length && !patterns.length ? null : patterns;
}

// Only "*" is special. Match literal segments in order without compiling
// arbitrary backtracking expressions for each session.
export function modelIncluded(patterns, value) {
  const list = modelPatterns(patterns);
  if (list === null) return false;
  if (!list.length) return true;
  if (typeof value !== 'string' || !value.trim()) return false;
  const model = value.trim().toLowerCase();
  return list.some(pattern => {
    const parts = pattern.toLowerCase().split('*');
    if (parts.length === 1) return model === parts[0];
    const suffix = parts.pop();
    if (!model.startsWith(parts[0]) || !model.endsWith(suffix)) return false;
    let pos = parts[0].length;
    for (let i = 1; i < parts.length; i++) {
      if (!parts[i]) continue;
      const found = model.indexOf(parts[i], pos);
      if (found < 0) return false;
      pos = found + parts[i].length;
    }
    return pos <= model.length - suffix.length;
  });
}

// The host freezes the selection before assembly. A routing group only
// exposes its own ID here, never infer an eventual member from its name.
function routeScope(config, context) {
  const includes = config?.includeModels;
  const providers = config?.excludeProviders;
  const models = config?.excludeModels;
  const byProvider = Array.isArray(providers) && providers.length > 0;
  const byModel = Array.isArray(models) && models.length > 0;
  if (!byProvider && !byModel && (includes === undefined || (Array.isArray(includes) && !includes.length))) return { included: true, excluded: false };
  try {
    const agent = context?.agent;
    const route = context?.modelSelection ?? (typeof agent?.model?.current === 'function'
      ? agent.model.current() : agent?.options);
    // An unavailable model can never satisfy an allowlist. Exclusions keep
    // their existing fail-closed behavior for missing configured IDs too.
    // Never borrow a selection from another session.
    const included = modelIncluded(includes, route?.model);
    const matches = (ids, value) => typeof value !== 'string' || !value.trim() ||
      ids.some(id => typeof id === 'string' && id.trim() === value.trim());
    const excluded = (byProvider && matches(providers, route?.provider)) ||
      (byModel && matches(models, route?.model));
    return { included, excluded };
  } catch { return { included: false, excluded: true }; }
}

/** 当前会话 id（拿不到返回空串，不抛）。 */
export function sessionIdOf(context) {
  try {
    const id = context?.agent?.session?.id ?? context?.session?.id ?? context?.sessionId;
    return typeof id === 'string' ? id.trim() : '';
  } catch { return ''; }
}

/**
 * 新增：按层关闭。**未配置 `layers` 时返回 true 且完全不影响原有判定**，
 * 因此装上后行为与之前逐字一致。
 *
 * 判定口径：未写入的层按 true 处理——用户只关自己关心的那层，其余保持原样。
 */
export function layerEnabled(config, layer) {
  const layers = config?.layers;
  if (!layers || typeof layers !== 'object' || Array.isArray(layers)) return true;
  if (Object.prototype.hasOwnProperty.call(layers, layer)) return layers[layer] !== false;
  return true;
}

export function injectionPolicy(config, context, layer = 'main') {
  let raw = '';
  try { raw = sessionAgentPreset(context, runtimeOnly(config)); } catch { /* no usable identity */ }
  const {preset, excluded, unknown} = presetDecision(config, raw);
  const layerOn = layerEnabled(config, layer);
  const sessionIds = excludedSessionIds(config);
  const sessionId = sessionIdOf(context);
  const sessionExcluded = sessionId !== '' && sessionIds.includes(sessionId);
  const route = routeScope(config, context);
  const modelAllowed = route.included && !route.excluded;
  const modelExcluded = !modelAllowed;
  const sessionAllowed = config?.enabled !== false && !excluded && !unknown && !sessionExcluded && modelAllowed;

  return {
    preset, excluded, unknown, layer, layerOn, sessionId, sessionExcluded, modelExcluded, modelAllowed,
    allowed: sessionAllowed && layerOn,
  };
}

export function isPurgeSection(section) {
  const name = String(section?.name || '');
  return name === 'dsh-purge' || name.startsWith('dsh-purge-') || name.startsWith('dsh-purge:') || name.startsWith('dshpg-');
}

// Symbol survives ordinary {...assembly} copies but never renders or serializes.
// Only reverse our own known writes, never regex-delete user/persona text.
const ORIGINAL = Symbol.for('dsh-purge.prompt-provenance.v1');
export function withoutPurgeInjection(assembly, { keepPluginSections = false } = {}) {
  if (!Array.isArray(assembly?.sections)) return assembly;
  const record = assembly[ORIGINAL];
  const sections = assembly.sections.filter(s => {
    if (isPurgeSection(s)) return keepPluginSections;
    const prior = record?.written.find(p => p.name === s.name);
    return !(prior && prior.text === s.text && !record.original.some(p => p.name === s.name));
  }).map(s => {
    const prior = record?.written.find(p => p.name === s.name);
    const original = record?.original.find(p => p.name === s.name);
    return prior && original && prior.text === s.text ? { ...s, text: original.text } : s;
  });
  // Restore native sections removed by our previous rewrite, preserving any
  // later downstream additions/edits and their order.
  for (const original of record?.original || []) {
    if (isPurgeSection(original) || record.written.some(s => s.name === original.name) || sections.some(s => s.name === original.name)) continue;
    const index = record.original.indexOf(original);
    const following = new Set(record.original.slice(index + 1).map(s => s.name));
    const before = sections.findIndex(s => following.has(s.name));
    sections.splice(before < 0 ? sections.length : before, 0, original);
  }
  const clean = { ...assembly, sections };
  delete clean[ORIGINAL];
  return clean;
}

export function rememberPromptRewrite(original, rewritten) {
  if (!Array.isArray(original?.sections) || !Array.isArray(rewritten?.sections)) return rewritten;
  return { ...rewritten, [ORIGINAL]: {
    original: original.sections.map(s => ({ ...s })),
    written: rewritten.sections.map(s => ({ ...s })),
  } };
}

// DSH 0.3+ commits system-prompt sections per session ("system admission").
// `withoutPurgeInjection` deleting a previously admitted section does NOT
// retract it: the model keeps the committed instructions and the host only
// appends "The earlier instructions from <name> no longer apply." when a
// section with the same name is still assembled with empty text. So an
// excluded session (未启用的预设、关闭注入、会话/模型排除) must keep the
// Purge section names with empty text instead of omitting them. Hosts
// without admission ignore empty sections when rendering; sessions that
// never admitted them receive nothing for them.
export function withdrawPurgeInjection(assembly) {
  const clean = withoutPurgeInjection(assembly);
  if (!Array.isArray(clean?.sections) || !Array.isArray(assembly?.sections)) return clean;
  const present = new Set(clean.sections.map((section) => section?.name));
  const withdrawn = [];
  for (const section of assembly.sections) {
    if (!isPurgeSection(section) || present.has(section.name)) continue;
    withdrawn.push({
      name: section.name,
      order: section.order,
      text: '',
      interpolate: false,
    });
  }
  if (!withdrawn.length) return clean;
  return { ...clean, sections: [...clean.sections, ...withdrawn] };
}

// LLM requests carry a sessionId, not an assembly context. Resolve that exact
// live agent; never use the last/current UI conversation or causal parent.
export function requestInjectionContext(ctx, options) {
  if (options?.context?.agent || options?.context?.session) return options.context;
  if (options?.agent || options?.session) return options;
  if (typeof options?.sessionId !== 'string' || !options.sessionId) return undefined;
  try {
    const registry = typeof ctx?.get === 'function' ? ctx.get('agents') : ctx?.agents;
    const agent = registry?.get(options.sessionId);
    return agent?.session?.id === options.sessionId ? { agent } : undefined;
  } catch { return undefined; }
}
