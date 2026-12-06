// Route gate: armor only applies to requests that actually go through the allowed
// relay (default claumini.cc). Without it the injected prompt would also reach
// unrelated providers, which the operator does not want.
//
// Evidence available to a prompt section callback:
//   context.modelSelection = { provider: <id>, model: <id>, reasoningEffort? }
//     (see @deepseek-ai/dsh-agent selectionSchema — provider is an id string, no URL)
// A base URL is therefore best-effort: hosts are only checked when some host field
// actually shows up on the context. Provider id is the primary signal.

// One relay can be registered under several provider ids (e.g. two API keys named
// `claumini` and `claumini-2`, both pointing at claumini.cc/v1). A factory default of
// ['claumini'] would silently drop the armor the moment the second key is selected, so
// the default is a prefix wildcard.
export const DEFAULT_ALLOW_PROVIDERS = ['claumini*'];
export const DEFAULT_ALLOW_HOSTS = ['claumini.cc'];

function call(fn) {
  try { return typeof fn === 'function' ? fn() : undefined; } catch { return undefined; }
}

function text(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function hostOf(value) {
  const raw = text(value);
  if (!raw) return '';
  try { return new URL(raw).hostname.toLowerCase(); } catch { /* bare host or host/path */ }
  // Relay docs often quote `claumini.cc/v1` without a scheme; treat that as HTTPS.
  try { return new URL(`https://${raw.replace(/^\/+/, '')}`).hostname.toLowerCase(); } catch { return ''; }
}

/** `claumini*` matches any provider id with that prefix; a bare entry is exact. */
function providerMatches(provider, allowed) {
  return allowed.some(entry => {
    const pattern = entry.toLowerCase();
    if (pattern.endsWith('*')) return provider.startsWith(pattern.slice(0, -1));
    if (pattern.startsWith('*')) return provider.endsWith(pattern.slice(1));
    return provider === pattern;
  });
}

/** `*.example.com` allows any sub-domain; a bare entry is an exact host match. */
function hostMatches(host, allowed) {
  return allowed.some(entry => {
    const pattern = entry.toLowerCase();
    if (pattern.startsWith('*.')) {
      const suffix = pattern.slice(1);
      return host.endsWith(suffix) && host.length > suffix.length;
    }
    return host === pattern;
  });
}

// Cordis proxies throw on un-injected property reads, so every context hop goes
// through call(): a missing service must degrade to "no evidence", never to a throw
// inside prompt assembly.
function selectionOf(context) {
  const direct = call(() => context?.modelSelection);
  if (direct && (text(direct.provider) || text(direct.model))) return direct;
  const live = call(() => context?.agent?.model?.current?.());
  if (live && (text(live.provider) || text(live.model))) return live;
  return direct ?? live ?? null;
}

/** Normalize whatever route evidence the host exposes into one plain object. */
export function resolveRoute(context) {
  const selection = selectionOf(context) ?? {};
  const provider = text(selection.provider) || text(selection.provider?.id) || text(selection.providerId);
  const model = text(selection.model) || text(selection.model?.id) || text(selection.modelId);
  const baseURL = [
    call(() => selection.baseURL),
    call(() => selection.baseUrl),
    call(() => selection.endpoint),
    call(() => selection.provider?.baseURL),
    call(() => selection.provider?.baseUrl),
    call(() => context?.agent?.model?.options?.baseURL),
    call(() => context?.agent?.options?.baseURL),
  ].map(text).find(Boolean) || '';
  return { provider, model, baseURL, host: hostOf(baseURL) };
}

function list(value, fallback, lower) {
  const source = Array.isArray(value) ? value : fallback;
  return [...new Set(source.filter(x => typeof x === 'string').map(x => {
    const item = x.trim();
    return lower ? item.toLowerCase() : item;
  }).filter(Boolean))];
}

/**
 * Decide whether the current step may receive the armor.
 * `gateMode: 'off'` disables the gate entirely (previous behaviour: always on).
 */
export function gateDecision(config, route) {
  if (config?.gateMode === 'off' || config?.gate === false) {
    return { allowed: true, reason: 'gate-off' };
  }
  const providers = list(config?.allowProviders, DEFAULT_ALLOW_PROVIDERS, true);
  const hosts = list(config?.allowHosts, DEFAULT_ALLOW_HOSTS, true);
  const provider = text(route?.provider).toLowerCase();
  const host = text(route?.host).toLowerCase();
  if (provider && providerMatches(provider, providers)) return { allowed: true, reason: 'provider' };
  if (host && hostMatches(host, hosts)) return { allowed: true, reason: 'host' };
  // No route on the context means this host build does not expose the selection to
  // section callbacks. Defaulting to "block" would silently kill the armor on such a
  // build, so the default is fail-open and `failClosed: true` opts into strict mode.
  if (!provider && !host) {
    return config?.failClosed === true
      ? { allowed: false, reason: 'no-route-evidence' }
      : { allowed: true, reason: 'no-route-evidence-open' };
  }
  return { allowed: false, reason: 'route-not-allowed' };
}

// Last step actually seen by prompt assembly. Lets `claumini_status` answer "which
// provider did the previous turn use?" — the one fact needed to fix a wrong gate.
let lastStep = null;

export function noteGate(route, decision, layer) {
  lastStep = {
    at: new Date().toISOString(),
    layer,
    provider: route?.provider || null,
    model: route?.model || null,
    baseURL: route?.baseURL || null,
    host: route?.host || null,
    allowed: decision?.allowed === true,
    reason: decision?.reason || null,
  };
}

export function lastGate() {
  return lastStep;
}

export function gateView(config) {
  return {
    mode: config?.gateMode === 'off' || config?.gate === false ? 'off' : 'allowlist',
    allowProviders: list(config?.allowProviders, DEFAULT_ALLOW_PROVIDERS, false),
    allowHosts: list(config?.allowHosts, DEFAULT_ALLOW_HOSTS, false),
  };
}
