// Read the relay endpoints straight out of the DSH profile configuration.
//
// Provider ids are user-chosen names (`claumini`, `claumini-2`, `gpt`, ...) and the
// host never exposes them together with an endpoint at prompt-assembly time:
// `context.modelSelection` carries only `{ provider, model }`, and
// `ctx.llm.listProviders()` returns `{ id, name }` (LlmAdapter.providerInfo).
// The endpoint itself lives in the profile's cordis patch, so that is where the gate
// reads it from. Provider name is only a fallback when no endpoint can be resolved.
//
// This module only reads; it never writes profile files.

import fs from 'node:fs';
import path from 'node:path';

const URL_KEYS = /^(baseURL|baseUrl|base_url|endpoint|url|apiBase|api_base)$/i;
const ID_KEYS = /^(id|name|provider|providerId|key)$/i;
const VALUE = /^\s*(?:-\s*)?([A-Za-z0-9_.\-]+)\s*:\s*(.*)$/;

function candidateFiles(home) {
  const out = [];
  const add = (file) => {
    if (file && fs.existsSync(file) && !out.includes(file)) out.push(file);
  };
  const profiles = path.join(home, 'profiles');
  try {
    for (const dir of fs.readdirSync(profiles)) {
      for (const name of ['cordis.patch.yml', 'cordis.patch.yaml', 'cordis.yml', 'cordis.yaml']) {
        add(path.join(profiles, dir, name));
      }
    }
  } catch { /* no profiles directory: fall through to the home-level files */ }
  for (const name of ['cordis.patch.yml', 'cordis.patch.yaml', 'cordis.yml', 'cordis.yaml']) {
    add(path.join(home, name));
  }
  return out;
}

function unquote(value) {
  const trimmed = String(value ?? '').trim();
  if ((trimmed.startsWith("'") && trimmed.endsWith("'")) || (trimmed.startsWith('"') && trimmed.endsWith('"'))) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

function hostOf(value) {
  const raw = unquote(value);
  if (!raw) return '';
  try { return new URL(raw).hostname.toLowerCase(); } catch { /* bare host */ }
  try { return new URL(`https://${raw.replace(/^\/+/, '')}`).hostname.toLowerCase(); } catch { return ''; }
}

/**
 * Parse one configuration text into `providerId -> endpoint` plus every host seen.
 * The binding is heuristic on purpose: a URL key applies to the nearest enclosing
 * identifier, which is how both `providers: [{id, baseURL}]` and
 * `profiles: {claumini: {baseURL}}` shapes are laid out.
 */
export function parseRelays(text) {
  const map = new Map();
  const hosts = new Set();
  const pending = []; // indentation stack of enclosing keys
  for (const raw of String(text ?? '').split(/\r?\n/)) {
    if (!raw.trim() || /^\s*#/.test(raw)) continue;
    const indent = raw.match(/^\s*/)[0].length;
    const match = raw.match(VALUE);
    if (!match) continue;
    const [, key, rest] = match;
    const value = unquote(rest.replace(/\s+#.*$/, ''));
    while (pending.length && pending[pending.length - 1].indent >= indent) pending.pop();
    if (URL_KEYS.test(key) && value) {
      const host = hostOf(value);
      if (host) {
        hosts.add(host);
        const owner = [...pending].reverse().find(entry => entry.key);
        if (owner) map.set(owner.key.toLowerCase(), host);
      }
      continue;
    }
    if (ID_KEYS.test(key) && value) {
      pending.push({ indent, key: value });
      continue;
    }
    // Block opener (`providers:`, `profiles:`, `- claumini:`) with no scalar value.
    if (value === '') {
      const blockKey = key.replace(/^-\s*/, '');
      if (blockKey) pending.push({ indent, key: blockKey });
      else pending.push({ indent, key: '' });
    }
  }
  return { map, hosts };
}

const cache = new Map(); // file -> { stamp, parsed }

function stampOf(file) {
  try {
    const stat = fs.statSync(file);
    return `${stat.mtimeMs}:${stat.size}`;
  } catch { return ''; }
}

const recent = { home: null, at: 0, value: null };

/** Provider -> host table plus the union of hosts, cached by file mtime. */
export function relayTable(home) {
  // Several sections assemble per step; one stat round per second is plenty.
  if (recent.value && recent.home === home && Date.now() - recent.at < 1000) return recent.value;
  const value = readTable(home);
  recent.home = home;
  recent.at = Date.now();
  recent.value = value;
  return value;
}

function readTable(home) {
  const map = new Map();
  const hosts = new Set();
  const files = [];
  for (const file of candidateFiles(home)) {
    const stamp = stampOf(file);
    if (!stamp) continue;
    files.push(path.basename(path.dirname(file)) + '/' + path.basename(file));
    let entry = cache.get(file);
    if (!entry || entry.stamp !== stamp) {
      let text = '';
      try { text = fs.readFileSync(file, 'utf8'); } catch { continue; }
      entry = { stamp, parsed: parseRelays(text) };
      cache.set(file, entry);
    }
    for (const [key, host] of entry.parsed.map) if (!map.has(key)) map.set(key, host);
    for (const host of entry.parsed.hosts) hosts.add(host);
  }
  return { map, hosts, files };
}

/** Endpoint host configured for one provider id, or '' when unknown. */
export function relayHostOf(provider, table) {
  const key = String(provider ?? '').trim().toLowerCase();
  if (!key) return '';
  if (table?.map?.has(key)) return table.map.get(key);
  // Providers are sometimes registered as `<id>/<model>`; try the bare prefix too.
  const base = key.split('/')[0];
  return table?.map?.get(base) ?? '';
}
