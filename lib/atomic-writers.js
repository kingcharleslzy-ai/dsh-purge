/** Atomic replacement with ordinary POSIX permissions retained (issue #20). */
import path from "node:path";
import { randomUUID } from "node:crypto";
import { constants } from "node:fs";
import { fsFor, hostFs } from "./extract-asar.js";

// A Windows volume without hard links cannot use chmod(0) to make an
// interrupted backup unreadable. Keep the marker until the copy is verified.
export function assertBackupPublished(file, io = hostFs) {
  if (process.platform === "win32" && io.lstatSync(file + ".incomplete", { throwIfNoEntry: false })) {
    throw Error("备份尚未完成，已保留现场。请核对原文件和备份后再试 " + file);
  }
}

function androidStorage(dest) {
  return process.platform === "android" || (process.platform === "linux" &&
    (process.env.ANDROID_ROOT === "/system" || /^\/data\/(?:user\/\d+|data)\/[^/]+\/files\//.test(dest)));
}

export function atomicFiles(fs = hostFs) {
  const fsp = fs.promises;
  const modeOf = (file, allowMissing = false) => {
    try { return fs.statSync(file).mode & 0o777; }
    catch (error) {
      if (allowMissing && error.code === "ENOENT") return undefined;
      throw error;
    }
  };
  const temporary = file => `${file}.${process.pid}.${randomUUID()}.tmp`;
  // Windows 上目标文件被面板轮询/杀软短暂打开时，rename 会抛 EPERM/EACCES/EBUSY。
  // extract-asar.js 已有同类退避（renameBusy），这里补齐写状态文件的路径。
  const RENAME_BUSY_CODES = new Set(["EPERM", "EACCES", "EBUSY"]);
  const sleepSync = ms => { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms); };
  function renameSyncRetry(from, to, beforeRename, tries = 5) {
    for (let i = 0; ; i += 1) {
      beforeRename?.();
      try { return fs.renameSync(from, to); }
      catch (error) {
        if (!error || !RENAME_BUSY_CODES.has(error.code) || i >= tries - 1) throw error;
        sleepSync(50 * (i + 1));
      }
    }
  }
  async function renameRetry(from, to, beforeRename, tries = 5) {
    for (let i = 0; ; i += 1) {
      // Revalidate outside the busy-error handler, also after a retry delay.
      beforeRename?.();
      try {
        // A guarded write checks and publishes in the same JS turn. An
        // independent process can still change the files between syscalls.
        if (beforeRename) return fs.renameSync(from, to);
        return await fsp.rename(from, to);
      }
      catch (error) {
        if (!error || !RENAME_BUSY_CODES.has(error.code) || i >= tries - 1) throw error;
        await new Promise(resolve => setTimeout(resolve, 50 * (i + 1)));
      }
    }
  }
  function atomicWriteSync(file, content, encoding = "utf8", options = {}) {
    const mode = options.exactMode ?? modeOf(file, true) ?? options.mode, tmp = temporary(file);
    fs.mkdirSync(path.dirname(file), { recursive: true, mode: options.directoryMode });
    try {
      if (options.durable) {
        const fd = fs.openSync(tmp, "wx", mode);
        try {
          fs.writeFileSync(fd, content, { encoding });
          fs.fsyncSync(fd);
        } finally {
          fs.closeSync(fd);
        }
      } else {
        fs.writeFileSync(tmp, content, { encoding, mode, flag: "wx" });
      }
      // writeFile's mode is masked by umask. Apply the exact previous rwx bits
      // before publication, preserving private configs as well as executables.
      if (mode !== undefined) fs.chmodSync(tmp, mode);
      renameSyncRetry(tmp, file, options.beforeRename);
    } catch (error) {
      try { fs.unlinkSync(tmp); } catch {}
      throw error;
    }
  }
  async function atomicWriteFile(file, content, encoding = "utf8", options = {}) {
    const mode = modeOf(file, true) ?? options.mode, tmp = temporary(file);
    await fsp.mkdir(path.dirname(file), { recursive: true });
    try {
      await fsp.writeFile(tmp, content, { encoding, mode, flag: "wx" });
      if (mode !== undefined) fs.chmodSync(tmp, mode);
      await renameRetry(tmp, file, options.beforeRename);
    } catch (error) {
      try { await fsp.unlink(tmp); } catch {}
      throw error;
    }
  }
  function atomicCopyFileSync(src, dest) {
    const mode = modeOf(src), tmp = temporary(dest);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    try {
      fs.copyFileSync(src, tmp, constants.COPYFILE_EXCL);
      fs.chmodSync(tmp, mode);
      renameSyncRetry(tmp, dest);
    } catch (error) {
      try { fs.unlinkSync(tmp); } catch {}
      throw error;
    }
  }
  async function atomicCopyFile(src, dest) {
    const mode = modeOf(src), tmp = temporary(dest);
    await fsp.mkdir(path.dirname(dest), { recursive: true });
    try {
      await fsp.copyFile(src, tmp, constants.COPYFILE_EXCL);
      fs.chmodSync(tmp, mode);
      await renameRetry(tmp, dest);
    } catch (error) {
      try { await fsp.unlink(tmp); } catch {}
      throw error;
    }
  }
  // Reserve the name exclusively on Android private storage and Windows
  // volumes without hard links. A competing backup must never be replaced.
  async function publishExclusiveBackup(src, staged, dest, mode) {
    const io = fs === hostFs ? fsFor(dest).promises : fsp;
    const bytes = fs.readFileSync(staged);
    const marker = process.platform === "win32" ? dest + ".incomplete" : null;
    if (marker) {
      const flag = await io.open(marker, "wx", 0o600);
      try { await flag.sync(); } finally { await flag.close(); }
    }
    let out, created = false, createdStat = null, failedError = null;
    try {
      out = await io.open(dest, "wx", marker ? 0o600 : 0);
      created = true;
      try { createdStat = await out.stat(); } catch {}
    } catch (error) {
      if (marker) await io.unlink(marker).catch(() => {});
      throw error;
    }
    try {
      await out.writeFile(bytes);
      await out.sync();
      const written = await out.stat();
      const entry = fs.lstatSync(dest);
      if (!entry.isFile() || entry.dev !== written.dev || entry.ino !== written.ino ||
          written.size !== bytes.length || !fs.lstatSync(src).isFile() || !bytes.equals(fs.readFileSync(src)) ||
          (marker && !bytes.equals(fs.readFileSync(dest)))) {
        throw Error("Backup source or destination changed during copy: " + dest);
      }
      await out.chmod(mode);
    } catch (error) {
      failedError = error;
    } finally {
      await out.close().catch(() => {});
      // The marker is only valid while the copy is in flight; always clear it
      // here so a failure never wedges assertBackupPublished forever.
      if (marker) await io.unlink(marker).catch(() => {});
    }
    if (failedError) {
      // A failed copy must not permanently block future backups: remove the
      // partial destination (only if it is still the inode we created) after
      // the handle is closed (Windows refuses to unlink an open file).
      try {
        const cur = fs.lstatSync(dest, { throwIfNoEntry: false });
        if (created && cur && cur.isFile() && createdStat &&
            cur.ino === createdStat.ino && cur.dev === createdStat.dev) {
          fs.unlinkSync(dest);
        }
      } catch {}
      throw Error(`${marker ? "Windows" : "Android"} backup incomplete, check ${dest}: ${failedError.message}`, { cause: failedError });
    }
  }
  async function atomicCopyFileNoReplace(src, dest) {
    assertBackupPublished(dest, fs);
    const source = fs.lstatSync(src);
    if (!source.isFile() || !source.size) throw Error("Cannot back up an empty or non-regular source: " + src);
    const mode = source.mode & 0o777;
    const stage = temporary(dest);
    const staged = path.join(stage, "backup");
    // Only clean up our own stage. Never unlink a competing destination.
    await fsp.mkdir(stage, { mode: 0o700 });
    try {
      await fsp.copyFile(src, staged, constants.COPYFILE_EXCL);
      const stat = fs.lstatSync(staged);
      if (!stat.isFile() || stat.size === 0) {
        throw Error("Cannot publish an empty or non-regular backup: " + dest);
      }
      // The host updater can replace a file during the asynchronous copy.
      // Compare bytes even if both revisions have exactly the same length.
      const current = fs.lstatSync(src);
      if (!current.isFile() || current.size !== stat.size || source.size !== stat.size ||
          !fs.readFileSync(staged).equals(fs.readFileSync(src))) {
        throw Error("Backup source changed during copy: " + src);
      }
      fs.chmodSync(staged, mode);
      // A same-volume hard link publishes the complete file only if the
      // destination is absent. Keep this path on all supporting filesystems.
      // A cached pre-upgrade hostFs lacks link. Both paths share a parent
      // volume, so use the same disk adapter as the destination in that case.
      const publisher = fs === hostFs && !fsp.link ? fsFor(dest).promises : fsp;
      try {
        await publisher.link(staged, dest);
      } catch (error) {
        const unsupported = process.platform === "win32" &&
          ["EISDIR", "ENOTSUP", "EOPNOTSUPP", "ENOSYS"].includes(error.code);
        if (!unsupported && !(androidStorage(dest) && ["EACCES", "EPERM"].includes(error.code))) throw error;
        if (unsupported && fs.lstatSync(dest, { throwIfNoEntry: false })) throw error;
        await publishExclusiveBackup(src, staged, dest, mode);
      }
    } finally {
      try { await fsp.unlink(staged); } catch {}
      try { fs.rmdirSync(stage); } catch {}
    }
  }
  return { atomicWriteSync, atomicWriteFile, atomicCopyFileSync, atomicCopyFile, atomicCopyFileNoReplace };
}

export const { atomicWriteSync, atomicWriteFile, atomicCopyFileSync, atomicCopyFile, atomicCopyFileNoReplace } = atomicFiles();
