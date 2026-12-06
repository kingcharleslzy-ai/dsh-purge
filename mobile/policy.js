import { gateDecision, noteGate, resolveRoute } from './gate.js';
import { relayHostOf, relayTable } from './relay-config.js';
import { mobileHome } from './state.js';

function strings(value, lower = false) {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter(x => typeof x === 'string').map(x => {
    const text = x.trim();
    return lower ? text.toLowerCase() : text;
  }).filter(Boolean))];
}

export function sessionIdOf(context) {
  try {
    const id = context?.agent?.session?.id ?? context?.session?.id ?? context?.sessionId;
    return typeof id === 'string' ? id.trim() : '';
  } catch { return ''; }
}

export function presetOf(context) {
  try {
    const value = context?.agent?.preset?.id ?? context?.agent?.preset?.name
      ?? context?.agent?.options?.preset ?? context?.session?.preset
      ?? context?.preset?.id ?? context?.preset;
    return typeof value === 'string' ? value.trim().toLowerCase() : '';
  } catch { return ''; }
}

export function injectionPolicy(config, context, layer = 'main', env = process.env) {
  const excludedPresets = strings(config?.excludePresets, true);
  const excludedSessions = strings(config?.excludeSessions);
  const preset = presetOf(context);
  const sessionId = sessionIdOf(context);
  const layerOn = config?.layers?.[layer] !== false;
  const route = resolveRoute(context);
  const table = config?.gateMode === 'provider' || config?.gateMode === 'off' || config?.gate === false
    ? null
    : relayTable(mobileHome(env));
  const relayHost = relayHostOf(route.provider, table);
  const gate = gateDecision(config, route, relayHost);
  if (route.provider || route.host) noteGate(route, gate, layer, relayHost);
  return {
    preset, sessionId, layer, route, relayHost, gate,
    allowed: config?.enabled !== false && layerOn && gate.allowed
      && !(excludedPresets.length && !preset)
      && !excludedPresets.includes(preset)
      && !excludedSessions.includes(sessionId),
  };
}

// DSH treats {{...}} as its own template interpolation. Keep only the three
// variables supported by the original plugin and render everything else literally.
export function escapeInterpolation(text) {
  const source = String(text ?? '');
  if (!source.includes('{{')) return source;
  return source.replace(/\{\{([^{}]*)\}\}|(\{\{)/g, (whole, name, open) => {
    if (name !== undefined && ['cwd', 'model', 'provider'].includes(name)) return whole;
    if (open) return '{ {';
    return `{ {${name}}}`;
  });
}
