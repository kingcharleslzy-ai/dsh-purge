// Release downloads have a different budget from small version queries.
// Mirrors only transport archives; their bytes must match an official digest.
import { normalizeMirror } from './update-mirror.js';
import { requestUpdate, currentUpdateEnvironment } from './update-http.js';

export const releaseHosts = new Set(['github.com', 'release-assets.githubusercontent.com', 'objects.githubusercontent.com']);

export function downloadTimeout(env = currentUpdateEnvironment()) {
  const raw = env.PURGE_DOWNLOAD_TIMEOUT_MS;
  if (raw === undefined || raw === '') return 180000;
  const value = Number(raw);
  if (!/^\d+$/.test(raw) || !Number.isSafeInteger(value) || value < 30000 || value > 900000)
    throw Error('PURGE_DOWNLOAD_TIMEOUT_MS 必须为 30000–900000 毫秒');
  return value;
}
export function mirrorPrefix(env = currentUpdateEnvironment()) {
  const prefix = normalizeMirror(env.PURGE_GH_MIRROR || '');
  return prefix ? new URL(prefix) : null;
}
export async function downloadArchive(url, { request, env = currentUpdateEnvironment() } = {}) {
  const target = new URL(url);
  if (target.protocol !== 'https:' || target.username || target.password || !releaseHosts.has(target.host))
    throw Error('发行包下载来源无效');
  const result = await requestUpdate(target.href, { timeout: downloadTimeout(env), fetch: request, env, allowedHosts: releaseHosts });
  return result.body;
}

// Keep identical in scripts/bootstrap-install.mjs and lib/update-download.js.
// The standalone installer runs before the package exists.
export function checksumRedirect(url, repo, version) {
  if (url.hostname !== "github.com") {
    if (["release-assets.githubusercontent.com", "objects.githubusercontent.com"].includes(url.host)) return version;
    throw Error("Invalid SHA256 redirect host");
  }
  const tag = url.pathname.split("/").at(-2);
  if (!/^v\d+\.\d+\.\d+$/.test(tag) || url.host !== "github.com" ||
      url.pathname !== `/${repo}/releases/download/${tag}/SHA256SUMS.txt` ||
      (version && tag !== "v" + version)) throw Error("Invalid SHA256 release tag");
  return tag.slice(1);
}

export function parseReleaseChecksums(text, version) {
  let listed, alias;
  for (const line of text.trim().split(/\r?\n/)) {
    const row = /^([a-fA-F0-9]{64})[ \t]+\*?dsh-purge-community(?:-(\d+\.\d+\.\d+))?\.tgz$/.exec(line.trim());
    if (!row) throw Error("Invalid SHA256SUMS.txt");
    const sha256 = row[1].toLowerCase();
    if (row[2] && !listed) listed = { version: row[2], sha256 };
    else if (!row[2] && !alias) alias = sha256;
    else throw Error("Duplicate or ambiguous SHA256 entries");
  }
  if (!listed || (version && version !== listed.version) || (alias && alias !== listed.sha256))
    throw Error("SHA256 version or alias mismatch");
  return listed;
}
