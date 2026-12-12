/** Atomic replacement with ordinary POSIX permissions retained (issue #20). */
import path from "node:path";
import { randomUUID } from "node:crypto";
import { constants } from "node:fs";
import { fsFor, hostFs } from "./extract-asar.js";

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
  async function atomicCopyFileNoReplace(src, dest) {
    const source = fs.lstatSync(src);
    if (!source.isFile() || !source.size) throw Error("Cannot back up an empty or non-regular source: " + src);
    const mode = source.mode & 0o777;
    const stage = temporary(dest);
    const staged = path.join(stage, "backup");
    // This directory is exclusively ours. Never create an empty destination
    // placeholder or delete the destination as part of failure cleanup.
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
      // destination is absent. Fail closed if the filesystem cannot do this.
      // A cached pre-upgrade hostFs lacks link. Both paths share a parent
      // volume, so use the same disk adapter as the destination in that case.
      const publisher = fs === hostFs && !fsp.link ? fsFor(dest).promises : fsp;
      await publisher.link(staged, dest);
    } finally {
      try { await fsp.unlink(staged); } catch {}
      try { fs.rmdirSync(stage); } catch {}
    }
  }
  return { atomicWriteSync, atomicWriteFile, atomicCopyFileSync, atomicCopyFile, atomicCopyFileNoReplace };
}

export const { atomicWriteSync, atomicWriteFile, atomicCopyFileSync, atomicCopyFile, atomicCopyFileNoReplace } = atomicFiles();
