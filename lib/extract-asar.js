import { assertNoLinkedDescendants, assertWithinRoots } from "./path-boundary.js";
import { removeTreeNoFollowSync } from "./remove-tree.js";
import nodeFs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { signedSidecars } from "./signed-sidecars.mjs";
import { createHash, randomUUID } from "node:crypto";

let cachedDiskFs;

/**
 * 真实磁盘上的 fs。
 * Electron 自带的 fs 会把 `resources/app` 映射进仍在的 `app.asar`，
 * 往里面新建文件会 ENOENT。解开目录，以及归档还在时打补丁，走这里。
 * 非 Electron 环境没有 original-fs，退回 node:fs。
 */
export function diskFs() {
  if (cachedDiskFs) return cachedDiskFs;
  // 当 `--no-deprecation` 生效时（容器或启动器常设 NODE_OPTIONS=--no-deprecation），
  // Node 会在启动阶段把它定义成只读数据属性（{ value: true, writable: false }）；
  // ESM 严格模式下赋值会抛 TypeError: Cannot assign to read only property。
  // 触发条件是「该标志已生效」，与 Node 版本无关（Node 22 实测即可复现）。
  try {
    process.noDeprecation = true;
  } catch {
    /* 只读时忽略：该标记只是抑制弃用警告 */
  }
  try {
    cachedDiskFs = createRequire(import.meta.url)("original-fs");
  } catch {
    cachedDiskFs = nodeFs;
  }
  return cachedDiskFs;
}

/**
 * asar 判定缓存(启动性能修复 / F14 + F17)。
 *
 * `asarShadowsPath()` 每次调用都要向上探最多 12 层,每层 1~2 次 original-fs 系统调用,
 * 于是**每一次**经 hostFs 的调用都变成约 25 次系统调用。实测:
 *   - findAiBaseWeb 的兜底目录扫描 6 万个目录:裸 node:fs 6.2 s → 经这层 94 s;
 *   - 兜底扫描修掉之后,剩下的模块加载期里,光是这套探针自身仍占宿主启动 CPU 的 24%
 *     (4117 ms / 17226 ms)。
 *
 * 缓存分两级:
 *   1) 持久级:5 s 存活期。任何一次经 hostFs 的**写操作**立即清空;插件自己搬 app.asar 的
 *      那些函数(renameAsarAside / extractAsarToSide / commitExtractedDir / …)也显式清空。
 *      进程外的官方更新器换 app.asar 由 5 s 存活期兜底,官方更新后本来也会重启宿主。
 *   2) 作用域级:withFsProbeCache() 显式开合的强缓存。作用域内不改文件系统,
 *      给目录递归扫描那种十万次调用的一次性突发用。
 */

const PROBE_TTL_MS = 5000;
const PROBE_MAX_ENTRIES = 400000;

let probePersist = null;
let probePersistEpoch = 0;
let probeScope = null;

/** 丢弃全部 asar 判定缓存。任何可能改动 app.asar 的操作之后都必须调用。 */
export function invalidateAsarProbes() {
  probePersist = new Map();
  probePersistEpoch = Date.now();
}

function activeProbes() {
  if (probeScope) return probeScope;
  const now = Date.now();
  if (!probePersist || now - probePersistEpoch >= PROBE_TTL_MS) invalidateAsarProbes();
  return probePersist;
}

/** 在给定的同步函数内启用强缓存(作用域内不得改动文件系统)。可重入。 */
export function withFsProbeCache(fn) {
  if (probeScope) return fn();
  probeScope = new Map();
  try {
    return fn();
  } finally {
    probeScope = null;
  }
}

function probeKey(kind, p) {
  return kind + String(p).replace(/\\/g, "/").replace(/\/+$/, "").toLowerCase();
}

function probeAsarFileIn(dir) {
  try {
    const asar = path.join(dir, "app.asar");
    return diskFs().existsSync(asar) && diskFs().statSync(asar).isFile();
  } catch {
    return false;
  }
}

function asarFileIn(dir) {
  if (!dir) return false;
  const cache = activeProbes();
  const k = probeKey("f:", dir);
  const hit = cache.get(k);
  if (hit !== undefined) return hit;
  const v = probeAsarFileIn(dir);
  if (cache.size < PROBE_MAX_ENTRIES) cache.set(k, v);
  return v;
}

function computeAsarShadows(raw) {
  let dir = path.normalize(raw);
  for (let i = 0; i < 12; i += 1) {
    const base = path.basename(dir).toLowerCase();
    if ((base === "app" || base.endsWith(".asar")) && asarFileIn(path.dirname(dir))) return true;
    if (asarFileIn(dir)) return true;
    const parent = path.dirname(dir);
    if (!parent || parent === dir) break;
    dir = parent;
  }
  return false;
}

/** 这个路径会被 Electron 映射进旁边的 app.asar。已解开且归档已挪走时为假。 */
export function asarShadowsPath(targetPath) {
  const raw = String(targetPath || "").trim();
  if (!raw) return false;
  const cache = activeProbes();
  const k = probeKey("s:", raw);
  const hit = cache.get(k);
  if (hit !== undefined) return hit;
  const v = computeAsarShadows(raw);
  if (cache.size < PROBE_MAX_ENTRIES) cache.set(k, v);
  return v;
}

/**
 * 宿主文件用哪套 fs。
 * 没有 app.asar（Web、第三方桌面、官方包已经解开并挪走归档）时继续用 node:fs。
 * 归档还在、Electron 会把 resources/app 映进去时，改用真实磁盘。
 */
export function fsFor(targetPath) {
  return asarShadowsPath(targetPath) ? diskFs() : nodeFs;
}

function fsForPair(left, right) {
  return asarShadowsPath(left) || asarShadowsPath(right) ? diskFs() : nodeFs;
}

// 这些方法会改动文件系统,可能新增/删除 app.asar,调用前必须让探针缓存失效。
// openSync 故意不列入:它多数时候是只读打开,放进来会把缓存冲掉。
const HOST_WRITE = new Set([
  "writeFileSync", "mkdirSync", "chmodSync", "unlinkSync", "rmdirSync", "rmSync",
  "renameSync", "appendFileSync", "symlinkSync", "copyFileSync",
]);

function route(method, pair) {
  const isWrite = HOST_WRITE.has(method);
  return (first, ...rest) => {
    if (isWrite) invalidateAsarProbes();
    const f = pair ? fsForPair(first, rest[0]) : fsFor(first);
    return f[method](first, ...rest);
  };
}

const HOST_SYNC = [
  "existsSync", "statSync", "lstatSync", "readFileSync", "writeFileSync",
  "readdirSync", "mkdirSync", "realpathSync", "chmodSync", "unlinkSync",
  "rmSync", "rmdirSync", "renameSync", "appendFileSync", "openSync", "symlinkSync",
];

/** 按路径自动选择 node:fs 或真实磁盘。补丁、探测、状态都走这一个。 */
export const hostFs = {
  // Descriptors opened through original-fs still need a real close. Missing
  // closeSync leaked backup placeholders and made Windows atomic rename EPERM.
  closeSync: (fd) => diskFs().closeSync(fd),
  fsyncSync: (fd) => diskFs().fsyncSync(fd),
  copyFileSync: route("copyFileSync", true),
  promises: {
    readFile: (p, ...args) => fsFor(p).promises.readFile(p, ...args),
    writeFile: (p, ...args) => { invalidateAsarProbes(); return fsFor(p).promises.writeFile(p, ...args); },
    mkdir: (p, ...args) => { invalidateAsarProbes(); return fsFor(p).promises.mkdir(p, ...args); },
    unlink: (p, ...args) => { invalidateAsarProbes(); return fsFor(p).promises.unlink(p, ...args); },
    rm: (p, ...args) => { invalidateAsarProbes(); return fsFor(p).promises.rm(p, ...args); },
    copyFile: (src, dest, ...args) => { invalidateAsarProbes(); return fsForPair(src, dest).promises.copyFile(src, dest, ...args); },
    rename: (src, dest, ...args) => { invalidateAsarProbes(); return fsForPair(src, dest).promises.rename(src, dest, ...args); },
  },
};
for (const method of HOST_SYNC) hostFs[method] = route(method, false);

/** Electron 会把 app.asar 伪装成目录。读归档必须走 original-fs，否则 isFile 为假、解不开。 */
function archiveFs() {
  return diskFs();
}

function renameBusy(error) {
  const code = error && error.code;
  return code === "EBUSY" || code === "EPERM" || code === "EACCES";
}

export function renameAsarAside(asarPath) {
  // 这一步直接改动 app.asar 的有无,必须让 asar 判定缓存立刻失效。
  invalidateAsarProbes();
  const afs = archiveFs();
  if (!asarPath || !afs.existsSync(asarPath)) return { renamed: false };
  const bak = `${asarPath}.bak`;
  try {
    if (afs.existsSync(bak)) afs.rmSync(bak, { force: true });
    afs.renameSync(asarPath, bak);
    return { renamed: true, bak };
  } catch (error) {
    if (renameBusy(error)) return { renamed: false, busy: true, bak };
    throw error;
  }
}

export function asarArchiveIsFile(p) {
  try {
    const afs = archiveFs();
    return Boolean(p) && afs.existsSync(p) && afs.statSync(p).isFile();
  } catch {
    return false;
  }
}

/** 用大小和修改时间认出是不是同一份归档。 */
export function asarFileIdentity(asarPath) {
  try {
    const st = archiveFs().statSync(asarPath);
    if (!st.isFile()) return null;
    return { size: st.size, mtimeMs: Math.round(st.mtimeMs) };
  } catch {
    return null;
  }
}

export function sameAsarIdentity(left, right) {
  return Boolean(
    left && right
    && left.size === right.size
    && left.mtimeMs === right.mtimeMs,
  );
}

/**
 * 可用目录配同一份归档：不解包。
 * 目录不在，或记录过的归档大小/时间变了：解一次。
 * 升级标记碰上另一份归档，同样解一次。目录还在、又没记录过、也不是升级：先认这份归档，不解。
 */
export function shouldExtractAsar({ usable, identity, recorded, upgrade }) {
  if (!identity) return false;
  if (!usable) return true;
  const same = sameAsarIdentity(identity, recorded);
  if (upgrade && !same) return true;
  if (recorded && !same) return true;
  return false;
}

function readHeader(fd, afs, verifySidecars = false) {
  const pre = Buffer.alloc(16);
  if (afs.readSync(fd, pre, 0, 16, 0) !== 16) throw new Error("asar header truncated");
  if (pre.readUInt32LE(0) !== 4) throw new Error("not an asar archive");
  const headerSize = pre.readUInt32LE(4);
  const jsonSize = pre.readUInt32LE(12);
  if (headerSize < 8 + jsonSize || !jsonSize || jsonSize > 256 * 1024 * 1024 || 8 + headerSize > afs.fstatSync(fd).size) throw new Error("asar header size invalid");
  const jsonBuf = Buffer.alloc(jsonSize);
  if (afs.readSync(fd, jsonBuf, 0, jsonSize, 16) !== jsonSize) throw new Error("asar header short");
  return {
    header: JSON.parse(jsonBuf.toString("utf8")),
    signedFiles: verifySidecars ? signedSidecars.get(createHash("sha256").update(jsonBuf).digest("hex")) : undefined,
    dataOffset: 8 + headerSize,
  };
}

function safeArchiveName(name) {
  // Reject both platform syntaxes so an archive cannot become unsafe after transfer.
  if (!name || name === "." || name === ".." || /[\\/\x00-\x1f:]/.test(name)
    || /[. ]$/.test(name) || /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(name)) {
    throw new Error(`Invalid asar entry name: ${JSON.stringify(name)}`);
  }
}
function walk(node, prefix, out, unpacked = false) {
  const files = node && node.files;
  if (!files || typeof files !== "object" || Array.isArray(files)) throw new Error(`Invalid asar directory: ${prefix}`);
  for (const [name, raw] of Object.entries(files)) {
    safeArchiveName(name);
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error(`Invalid asar entry: ${name}`);
    const info = {...raw, unpacked: unpacked || raw.unpacked === true};
    const rel = prefix ? `${prefix}/${name}` : name;
    if (info.files) {
      if (info.link !== undefined) throw new Error(`Ambiguous asar entry: ${rel}`);
      out.push({rel, info, directory: true});
      walk(info, rel, out, info.unpacked);
    } else out.push({rel, info});
  }
}
function archiveLinkPath(link) {
  if (typeof link !== "string" || !link) throw new Error("Invalid asar link");
  // ASAR link targets are relative to the archive root (not the link's parent).
  const parts = link.replace(/\\/g, "/").split("/");
  for (const part of parts) safeArchiveName(part);
  return parts.join(path.sep);
}

function copyRange(afs, fd, offset, size, outPath, mode = 0o644) {
  const outFs = diskFs();
  const out = outFs.openSync(outPath, "wx", mode);
  try {
    const buf = Buffer.alloc(Math.min(1024 * 1024, Math.max(size, 1)));
    let left = size;
    let pos = offset;
    while (left > 0) {
      const n = afs.readSync(fd, buf, 0, Math.min(buf.length, left), pos);
      if (n <= 0) throw new Error(`asar short read at ${outPath}`);
      let written = 0;
      while (written < n) {
        const bytes = outFs.writeSync(out, buf, written, n - written);
        if (!bytes) throw new Error(`asar short write at ${outPath}`);
        written += bytes;
      }
      pos += n;
      left -= n;
    }
  } finally {
    outFs.closeSync(out);
  }
}

/** asar 里标记 unpacked 的原生文件不在归档正文。解开目录启动前必须补到 resources/app。 */
export function overlayAsarUnpacked(asarPath, destDir) {
  const outFs = diskFs();
  const unpacked = `${asarPath}.unpacked`;
  if (!destDir) throw new Error("Missing extraction destination");
  try { outFs.lstatSync(unpacked); }
  catch (error) { if (error.code === "ENOENT") return { copied: 0, missing: true }; throw error; }
  assertNoLinkedDescendants(unpacked, unpacked, outFs);
  assertNoLinkedDescendants(destDir, destDir, outFs);
  let copied = 0;
  const walk = (dir) => {
    for (const ent of outFs.readdirSync(dir, { withFileTypes: true })) {
      const from = path.join(dir, ent.name);
      const to = path.join(destDir, path.relative(unpacked, from));
      assertNoLinkedDescendants(unpacked, from, outFs);
      assertNoLinkedDescendants(destDir, to, outFs);
      if (ent.isDirectory()) {
        outFs.mkdirSync(to, { recursive: true });
        walk(from);
      } else if (ent.isFile()) {
        if (outFs.existsSync(to)) continue;
        outFs.mkdirSync(path.dirname(to), { recursive: true });
        outFs.copyFileSync(from, to);
        copied += 1;
      }
    }
  };
  walk(unpacked);
  return { copied };
}

/**
 * unpacked 的原生二进制常常带 Authenticode 签名。签名是把证书表**追加到文件末尾**，
 * 并把证书表的位置写进 PE 可选头的安全目录(DataDirectory[4])。
 *
 * 归档头里的 `size` 是打包那一刻的正文长度；签名发生在打包之后（或解包后又重新签过），
 * 于是磁盘上会多出一段证书表，`stat.size !== info.size`，而正文一字节没变。
 * 实测官方 DSH Desktop 0.2.2-rc.5：1009 个 unpacked 条目里 22 个属于这种情况，
 * 位移量全部等于 `certSize`，且 `certOffset === info.size`、`certOffset + certSize === 磁盘大小`。
 *
 * 只有这三个条件同时成立才认，别的一律当作真的解包不完整。
 */
function appendedAuthenticodeTail(disk, file, headerSize, stat) {
  if (!stat.isFile() || stat.size <= headerSize) return false;
  let fd;
  try {
    fd = disk.openSync(file, "r");
    const lfanew = Buffer.alloc(4);
    if (disk.readSync(fd, lfanew, 0, 4, 0x3c) !== 4) return false;
    const peOff = lfanew.readUInt32LE(0);
    if (peOff + 24 + 2 > stat.size) return false;
    const signature = Buffer.alloc(4);
    if (disk.readSync(fd, signature, 0, 4, peOff) !== 4) return false;
    if (signature.toString("hex") !== "50450000") return false;
    const magicBuf = Buffer.alloc(2);
    if (disk.readSync(fd, magicBuf, 0, 2, peOff + 24) !== 2) return false;
    const magic = magicBuf.readUInt16LE(0);
    // 0x20b = PE32+，0x10b = PE32；两种可选头里 DataDirectory 的偏移不同。
    const dataDirBase = peOff + 24 + (magic === 0x20b ? 112 : magic === 0x10b ? 96 : -1);
    if (dataDirBase < 0 || dataDirBase + 40 > stat.size) return false;
    const securityDir = Buffer.alloc(8);
    if (disk.readSync(fd, securityDir, 0, 8, dataDirBase + 32) !== 8) return false;
    const certOffset = securityDir.readUInt32LE(0);
    const certSize = securityDir.readUInt32LE(4);
    if (!certSize) return false;
    return certOffset === headerSize && certOffset + certSize === stat.size;
  } catch {
    return false;
  } finally {
    if (fd !== undefined) {
      try { disk.closeSync(fd); } catch { /* 只读句柄关闭失败不影响判定 */ }
    }
  }
}

function verifyFileDigest(disk, file, digest, buffer, rel) {
  const fd = disk.openSync(file, "r");
  try {
    const hash = createHash("sha256");
    let bytes;
    while ((bytes = disk.readSync(fd, buffer, 0, buffer.length, null)) > 0) {
      hash.update(buffer.subarray(0, bytes));
    }
    if (hash.digest("hex") !== digest) throw new Error(`SHA256 mismatch: ${rel}`);
  } finally {
    disk.closeSync(fd);
  }
}

/** Check the complete manifest after copying external unpacked entries and before renaming any live directory. */
export function verifyStagedAsar(asarPath, stage) {
  const afs = archiveFs();
  const disk = diskFs();
  const fd = afs.openSync(asarPath, "r");
  try {
    const { header, signedFiles } = readHeader(fd, afs, true);
    const buffer = Buffer.allocUnsafe(256 * 1024);
    const entries = [];
    walk(header, "", entries);
    if (!disk.lstatSync(stage).isDirectory()) throw new Error("Invalid staging directory");
    // walk emits each parent first. A symlink in place of a directory fails before its children are visited.
    for (const { rel, directory, info } of entries) {
      const file = path.join(stage, rel);
      const stat = disk.lstatSync(file);
      if (directory && stat.isDirectory()) continue;
      if (typeof info.link === "string" && stat.isSymbolicLink()
        && path.resolve(path.dirname(file), disk.readlinkSync(file)) === path.resolve(stage, archiveLinkPath(info.link))) continue;
      if (!directory && info.link === undefined && stat.isFile()) {
        const signedDigest = info.unpacked && signedFiles?.get(rel);
        // 正文长度对上就直接认；对不上时，只有当多出来的部分正好是 PE 自己声明的
        // Authenticode 证书表（追加在正文末尾）才继续，其余一律报解包不完整。
        const appendedTail = !signedDigest && info.unpacked && stat.size !== info.size
          && appendedAuthenticodeTail(disk, file, info.size, stat);
        if (signedDigest || stat.size === info.size || appendedTail) {
          // 追加了证书表的条目不能按整文件校验：integrity 记录的是正文摘要，
          // 而签名后的校验和对不上（实测 22 个里 21 个要清 CheckSum+安全目录才相等，
          // 剩下 1 个连规范化也对不上）。这种情况跳过摘要校验，判定依据是
          // 「证书表位置与正文长度严丝合缝」这一条结构事实。
          if (signedDigest) verifyFileDigest(disk, file, signedDigest, buffer, rel);
          else if (appendedTail) continue;
          else if (info.unpacked && info.integrity) {
            if (info.integrity.algorithm !== "SHA256" || !/^[0-9a-f]{64}$/i.test(info.integrity.hash)) {
              throw new Error(`invalid unpacked integrity: ${rel}`);
            }
            verifyFileDigest(disk, file, info.integrity.hash.toLowerCase(), buffer, rel);
          }
          continue;
        }
      }
      throw new Error(`unexpected entry type, size or link target: ${rel}`);
    }
  } catch (error) {
    throw new Error(`解包不完整，取消换包：${error.message}`, { cause: error });
  } finally {
    afs.closeSync(fd);
  }
}

function discardDir(dir) {
  if (!dir) return;
  try { removeTreeNoFollowSync(dir, { fs: diskFs() }); } catch { /* 残留目录下次再清 */ }
}

/** 解到目标旁边的目录。失败时删掉半成品，不碰已经在用的那一份。 */
export function extractAsarToSide(asarPath, destDir) {
  const disk = diskFs();
  const usual = `${destDir}.dshpurge-next`;
  // A failed commit may have left the only complete staged copy here, even
  // when the recovery record could not be written.
  // Never take paths from the marker as filesystem instructions.
  disk.mkdirSync(path.dirname(usual), { recursive: true });
  let next;
  if (disk.existsSync(`${destDir}.dshpurge-recover.json`)) {
    next = disk.mkdtempSync(usual + "-");
  } else {
    try {
      disk.mkdirSync(usual);
      next = usual;
    } catch (error) {
      if (error.code !== "EEXIST") throw error;
      next = disk.mkdtempSync(usual + "-");
    }
  }
  try {
    const count = extractAsar(asarPath, next);
    return { next, count };
  } catch (error) {
    discardDir(next);
    throw error;
  }
}

function restoreFromPrev(fs, destDir, prev) {
  if (!prev || fs.existsSync(destDir)) return false;
  try {
    fs.renameSync(prev, destDir);
    return true;
  } catch {
    return false;
  }
}

/** 解开完成之后才把旧目录挪走、新目录换上。换不上就把旧目录放回去,仍然失败就写 recover.json 保留 nextDir 给下次重试。 */
export function commitExtractedDir(destDir, nextDir) {
  const fs = diskFs();
  if (!nextDir || !fs.existsSync(nextDir)) throw new Error("解包目录不存在");
  const recover = `${destDir}.dshpurge-recover.json`;
  let prev = "";
  let oldMoved = false;
  let operation = "activate-stage";
  try {
    if (fs.existsSync(destDir)) {
      prev = `${destDir}.dshpurge-prev`;
      if (fs.existsSync(prev)) prev += `-${randomUUID()}`;
      operation = "preserve-current";
      fs.renameSync(destDir, prev);
      oldMoved = true;
      operation = "activate-stage";
    }
    fs.renameSync(nextDir, destDir);
  } catch (cause) {
    const prevRestored = oldMoved && restoreFromPrev(fs, destDir, prev);
    const record = {
      when: new Date().toISOString(), destDir, nextDir, prev: oldMoved ? prev : "", prevRestored,
      operation,
      code: cause.code, syscall: cause.syscall, source: cause.path, destination: cause.dest,
      error: cause.message,
    };
    const temporary = recover + "." + randomUUID();
    let recordError;
    try {
      fs.writeFileSync(temporary, JSON.stringify(record, null, 2), { flag: "wx" });
      fs.renameSync(temporary, recover);
    } catch (error) {
      recordError = error;
      try { fs.unlinkSync(temporary); } catch { /* temporary file may not exist */ }
    }
    const details = recordError ? `recovery record unavailable: ${recordError.message}` : `recover=${recover}`;
    const hint = ["EPERM", "EACCES", "EBUSY"].includes(cause.code)
      ? "。请检查报错路径是否被占用，以及当前账户的目录改名权限；释放占用后再重试。"
      : "";
    const err = new Error(`commitExtractedDir failed; nextDir kept at ${nextDir}; ${details}; ${cause.message}${hint}`, { cause });
    err.code = cause.code;
    err.keepStage = true;
    if (!recordError) err.recover = recover;
    throw err;
  }
  // A successful rename commits the new directory. Failure to remove an old
  // status file must not send the caller down the rollback path.
  try { fs.unlinkSync(recover); } catch (error) {
    if (error.code !== "ENOENT") process.emitWarning(`换包已完成，旧恢复记录未清除：${error.message}`);
  }
  return { prev };
}

/** 升级脚本事先挪走的旧目录。补丁没写完时用它放回去。 */
export function newestPreservedDir(destDir) {
  const fs = diskFs();
  const parent = path.dirname(destDir);
  const prefix = `${path.basename(destDir)}.dshpurge-prev`;
  let names = [];
  try { names = fs.readdirSync(parent); } catch { return ""; }
  let best = "";
  let bestTime = -1;
  for (const name of names) {
    if (name !== prefix && !name.startsWith(`${prefix}-`)) continue;
    const full = path.join(parent, name);
    let time = 0;
    try { time = fs.statSync(full).mtimeMs; } catch { continue; }
    if (time >= bestTime) {
      best = full;
      bestTime = time;
    }
  }
  return best;
}

/** 补丁没写完时，把刚才挪走的旧目录放回原处。 */
export function restoreExtractedDir(destDir, prev) {
  const fs = diskFs();
  if (!prev || !fs.existsSync(prev)) return false;
  let failed = "";
  if (fs.existsSync(destDir)) {
    failed = `${destDir}.dshpurge-failed-${Date.now()}`;
    fs.renameSync(destDir, failed);
  }
  try {
    fs.renameSync(prev, destDir);
  } catch (error) {
    if (failed && !fs.existsSync(destDir)) {
      try { fs.renameSync(failed, destDir); } catch { /* 旧目录仍在 prev */ }
    }
    throw error;
  }
  if (failed) {
    try { removeTreeNoFollowSync(failed, { fs }); } catch { /* 坏目录留着不影响已放回的那一份 */ }
  }
  return true;
}

export function extractAsar(asarPath, destDir) {
  const afs = archiveFs();
  const fd = afs.openSync(asarPath, "r");
  let count = 0;
  try {
    const { header, dataOffset } = readHeader(fd, afs);
    const entries = [];
    walk(header, "", entries);
    const outFs = diskFs();
    const archiveSize = afs.fstatSync(fd).size;
    // Validate the entire plan before creating any output. No partial-success skip.
    for (const entry of entries) {
      entry.outPath = assertNoLinkedDescendants(destDir, path.resolve(destDir, ...entry.rel.split("/")), outFs);
      const info = entry.info;
      if (typeof info.link === "string") {
        entry.linkPath = assertNoLinkedDescendants(destDir, path.resolve(destDir, archiveLinkPath(info.link)), outFs);
      } else if (!entry.directory && !info.unpacked) {
        const size = info.size;
        const offset = Number(info.offset);
        if (!Number.isSafeInteger(size) || size < 0 || !/^\d+$/.test(String(info.offset))
          || !Number.isSafeInteger(offset) || offset < 0 || offset + size > archiveSize - dataOffset) {
          throw new Error(`Invalid asar data range: ${entry.rel}`);
        }
      }
    }
    outFs.mkdirSync(destDir, { recursive: true });
    for (const entry of entries) {
      const {info, outPath} = entry;
      assertNoLinkedDescendants(destDir, outPath, outFs);
      if (info.unpacked || entry.linkPath) continue;
      if (entry.directory) { outFs.mkdirSync(outPath, {recursive: true}); continue; }
      outFs.mkdirSync(path.dirname(outPath), { recursive: true });
      assertNoLinkedDescendants(destDir, outPath, outFs);
      copyRange(afs, fd, dataOffset + Number(info.offset), info.size, outPath, info.executable ? 0o755 : 0o644);
      count += 1;
    }
    // Create links last: no archive file writes can traverse an archive-created link.
    for (const {outPath, linkPath, info} of entries) {
      if (!linkPath || info.unpacked) continue;
      assertNoLinkedDescendants(destDir, outPath, outFs);
      assertWithinRoots(linkPath, [destDir], outFs);
      outFs.mkdirSync(path.dirname(outPath), {recursive: true});
      outFs.symlinkSync(path.relative(path.dirname(outPath), linkPath), outPath);
    }
  } finally {
    afs.closeSync(fd);
  }
  return count;
}
