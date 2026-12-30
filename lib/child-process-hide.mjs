function builtinChildProcess() {
  try {
    if (typeof process.getBuiltinModule !== "function") return null;
    const mod = process.getBuiltinModule("child_process");
    if (!mod || typeof mod.spawn !== "function") return null;
    return mod;
  } catch {
    return null;
  }
}

const MARK = "__dshPurgeHideConsole";
const electron = typeof process.versions !== "undefined" && Boolean(process.versions.electron);

function hide(options) {
  if (options == null) return { windowsHide: true };
  if (typeof options !== "object") return options;
  if (typeof options.windowsHide === "boolean") return options;
  return { ...options, windowsHide: true };
}

function wrapSpawn(orig) {
  return function patchedSpawn(file, args, options) {
    if (args != null && !Array.isArray(args)) return orig.call(this, file, hide(args));
    return orig.call(this, file, args ?? [], hide(options));
  };
}

function wrapExec(orig) {
  return function patchedExec(command, options, callback) {
    if (typeof options === "function") return orig.call(this, command, { windowsHide: true }, options);
    return orig.call(this, command, hide(options), callback);
  };
}

function wrapExecFile(orig) {
  return function patchedExecFile(file, args, options, callback) {
    if (typeof args === "function") return orig.call(this, file, hide(undefined), args);
    if (args != null && !Array.isArray(args)) return orig.call(this, file, hide(args), options);
    if (typeof options === "function") return orig.call(this, file, args, { windowsHide: true }, options);
    return orig.call(this, file, args, hide(options), callback);
  };
}

function wrapFork(orig) {
  return function patchedFork(modulePath, args, options) {
    if (args != null && !Array.isArray(args)) return orig.call(this, modulePath, hide(args));
    return orig.call(this, modulePath, args, hide(options));
  };
}

// This file also runs as a standalone sidecar. Delegate to Node's native
// promise implementation to retain .child and stdout/stderr on rejection.
const kPromisify = Symbol.for("nodejs.util.promisify.custom");

function withPromisify(original, wrapped, withArgs) {
  if (typeof original[kPromisify] === "function") {
    Object.defineProperty(wrapped, kPromisify, { configurable: true, value(command, args, options) {
      return withArgs && Array.isArray(args)
        ? original[kPromisify].call(this, command, args, hide(options))
        : withArgs && args == null
          ? original[kPromisify].call(this, command, [], hide(options))
          : original[kPromisify].call(this, command, hide(args));
    } });
  }
  return wrapped;
}

function live() {
  const cp = builtinChildProcess();
  if (!cp) return null;
  if (process.platform !== "win32" || electron || cp[MARK]) return cp;
  cp.spawn = wrapSpawn(cp.spawn);
  cp.spawnSync = wrapSpawn(cp.spawnSync);
  cp.exec = withPromisify(cp.exec, wrapExec(cp.exec), false);
  cp.execSync = wrapExec(cp.execSync);
  cp.execFile = withPromisify(cp.execFile, wrapExecFile(cp.execFile), true);
  cp.execFileSync = wrapExecFile(cp.execFileSync);
  if (typeof cp.fork === "function") cp.fork = wrapFork(cp.fork);
  Object.defineProperty(cp, MARK, { value: true, enumerable: false });
  return cp;
}

function method(name) {
  const fn = function bound(...args) {
    const cp = live();
    const target = cp && cp[name];
    if (typeof target !== "function") {
      throw new TypeError(`node:child_process.${name} is unavailable`);
    }
    return target.apply(this, args);
  };
  if (name === "exec" || name === "execFile") {
    // Named exports are separate functions. Resolve the active wrapper lazily.
    Object.defineProperty(fn, kPromisify, { configurable: true, get() {
      return live()?.[name]?.[kPromisify];
    } });
  }
  return fn;
}

const cp = live();

export default cp;
export const spawn = method("spawn");
export const spawnSync = method("spawnSync");
export const exec = method("exec");
export const execSync = method("execSync");
export const execFile = method("execFile");
export const execFileSync = method("execFileSync");
export const fork = method("fork");
export const ChildProcess = cp ? cp.ChildProcess : undefined;
