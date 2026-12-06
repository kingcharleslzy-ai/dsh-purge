import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { randomBytes } from 'node:crypto';

export const PROBE_TTL_MS = 30 * 60 * 1000;

// Android / iOS hosts differ: some App builds export DSH_HOME, others leave it unset
// and only guarantee $HOME/.dsh. Fall back rather than failing every path lookup.
export function mobileHome(env = process.env) {
  const home = String(env.DSH_HOME || '').trim();
  if (path.isAbsolute(home)) return path.normalize(home);
  try {
    const fallback = path.join(os.homedir(), '.dsh');
    if (fs.existsSync(fallback)) return fallback;
  } catch { /* ignore */ }
  return '';
}

// Profile directory name is not portable: iOS App uses `web`, Android builds may use
// `default` or another name. Prefer an explicit hint, then the profile that actually
// carries a cordis.patch.yml, then the historical `web`.
export function resolveProfile(home, env = process.env) {
  const hint = String(env.DSH_PROFILE || env.DSH_PROFILE_NAME || '').trim();
  if (hint) return hint;
  if (!home) return 'web';
  try {
    const root = path.join(home, 'profiles');
    const names = fs.readdirSync(root, { withFileTypes: true })
      .filter(entry => entry.isDirectory())
      .map(entry => entry.name)
      .filter(name => fs.existsSync(path.join(root, name, 'cordis.patch.yml')));
    if (names.includes('web')) return 'web';
    if (names.length) return names[0];
  } catch { /* ignore */ }
  return 'web';
}

export function paths(home) {
  return {
    prompt: path.join(home, 'prompt-inject.md'),
    probe: path.join(home, 'dsh-purge', 'probe.json'),
  };
}

export function readProbe(home, now = Date.now()) {
  if (!home) return null;
  try {
    const value = JSON.parse(fs.readFileSync(paths(home).probe, 'utf8'));
    if (typeof value?.nonce !== 'string' || !value.nonce) return null;
    const createdAt = Date.parse(value.createdAt);
    if (!Number.isFinite(createdAt) || now - createdAt > PROBE_TTL_MS) return null;
    return { nonce: value.nonce, createdAt: value.createdAt, expiresAt: new Date(createdAt + PROBE_TTL_MS).toISOString() };
  } catch { return null; }
}

export function createProbe(home, now = Date.now()) {
  if (!home) throw new Error('DSH_HOME 未设置或不是绝对路径');
  const file = paths(home).probe;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const probe = { nonce: `purge-${randomBytes(4).toString('hex')}`, createdAt: new Date(now).toISOString() };
  const temporary = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(temporary, `${JSON.stringify(probe, null, 2)}\n`, { mode: 0o600 });
  fs.renameSync(temporary, file);
  return readProbe(home, now);
}

export function clearProbe(home) {
  if (!home) return false;
  try { fs.unlinkSync(paths(home).probe); return true; } catch (error) {
    if (error?.code === 'ENOENT') return false;
    throw error;
  }
}
