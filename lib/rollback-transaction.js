import { removeTreeNoFollowSync } from "./remove-tree.js";
import { atomicFiles } from "./atomic-files.js";
import { assertNoLinkedDescendants, within } from "./path-boundary.js";
// Maintenance-only recovery. Never writes user settings or starts the host.
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
const exec = promisify(execFile);
const {atomicWriteSync} = atomicFiles(fs);
const tar = () => process.platform === 'win32' ? path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe') : 'tar';

export async function packRestoredPackage(source, output) {
  // Pack the complete verified snapshot, not npm's files/ignore rules. This also
  // supports old snapshots whose manifests predate our current package layout.
  await exec(tar(), ['-czf', path.basename(output), '-C', path.dirname(source), 'package'], {
    cwd: path.dirname(output), timeout: 60000, maxBuffer: 1024 * 1024,
  });
}

export async function verifyInstalledPackage(profile, expected) {
  const dependencyName = expected.dependencyName || expected.name;
  if (!['dsh-purge-community','dsh-purge','dsh-purge-panel'].includes(dependencyName)) throw Error('安装依赖名无效');
  const dir = fs.realpathSync(path.join(profile, 'node_modules', dependencyName));
  const meta = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'));
  if (meta.name !== expected.name || meta.version !== expected.version) throw Error('回滚后包名或版本不匹配');
  const entry = path.resolve(dir, meta.main || 'index.js');
  if (!entry.startsWith(dir + path.sep)) throw Error('插件入口越出包目录');
  // A fresh process avoids the running host's module cache. Import only: do not
  // invoke apply(), register tools, patch host files, or restart any application.
  const code = `import {createRequire} from 'node:module'; const r=createRequire(${JSON.stringify(pathToFileURL(path.join(dir, 'package.json')).href)}); for(const name of ${JSON.stringify(Object.keys(meta.dependencies || {}))}) r.resolve(name); await import(${JSON.stringify(pathToFileURL(entry).href)});`;
  await exec(process.execPath, ['--input-type=module', '-e', code], {
    cwd: profile, timeout: 30000, maxBuffer: 1024 * 1024, windowsHide: true,
    env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' },
  });
}

// dsh-ohos manages ordinary local packages. Never resolve through a global
// installation, another profile, or the running plugin's module cache.
function dependencyRoot(root, name) {
  if (!/^(?:@[\w-][\w.-]*\/)?[\w-][\w.-]*$/.test(name)) throw Error("无效的运行依赖名");
  return assertNoLinkedDescendants(root, path.join(root, "node_modules", name));
}

function hasDependency(root, name, version) {
  const file = assertNoLinkedDescendants(root, path.join(dependencyRoot(root, name), "package.json"));
  if (!fs.lstatSync(file, {throwIfNoEntry:false})) return false;
  const installed = JSON.parse(fs.readFileSync(file, "utf8"));
  return installed.name === name && installed.version === version;
}

function verifyLocalPackage(dir, expected) {
  const file = assertNoLinkedDescendants(dir, path.join(dir, "package.json"));
  const meta = JSON.parse(fs.readFileSync(file, "utf8"));
  if (meta.name !== expected.name || meta.version !== expected.version) throw Error("插件包名或版本不匹配");
  const entry = assertNoLinkedDescendants(dir, path.resolve(dir, meta.main || "index.js"));
  if (!fs.lstatSync(entry, {throwIfNoEntry:false})?.isFile()) throw Error("插件入口缺失或不是普通文件：" + entry);
  fs.accessSync(entry, fs.constants.R_OK);
  const resolve = createRequire(file).resolve;
  for (const [name, version] of Object.entries(meta.dependencies || {})) {
    const root = dependencyRoot(dir, name);
    if (!hasDependency(dir, name, version)) throw Error(`缺少匹配的本地依赖 ${name}@${version}`);
    const resolved = resolve(name);
    if (!within(root, resolved) || !fs.statSync(assertNoLinkedDescendants(root, resolved)).isFile())
      throw Error("无法核实插件的本地依赖入口：" + name);
  }
}

export function verifyInstalledPackageOhos(profile, expected) {
  const name = expected.dependencyName || expected.name;
  if (!["dsh-purge-community","dsh-purge","dsh-purge-panel"].includes(name)) throw Error("安装依赖名无效");
  verifyLocalPackage(dependencyRoot(profile, name), expected);
}

// The embedded installer changes only the requested package directories.
// Keep originals by rename; never swap another plugin's node_modules or lockfile.
export function checkpointOpenHarmony(profile, folder) {
  const manifest = assertNoLinkedDescendants(profile, path.join(profile, "package.json"));
  const stat = fs.lstatSync(manifest, {throwIfNoEntry:false});
  const original = stat ? fs.readFileSync(manifest) : null;
  const mode = stat ? stat.mode & 0o777 : 0o600;
  const swaps = [];
  let published;
  fs.mkdirSync(folder, {recursive:true, mode:0o700});
  if (original) fs.writeFileSync(path.join(folder, "package.json"), original, {flag:"wx", mode:0o600});
  const checkManifest = () => {
    assertNoLinkedDescendants(profile, manifest);
    const expected = published || original;
    if (expected ? !fs.readFileSync(manifest).equals(expected) : fs.lstatSync(manifest, {throwIfNoEntry:false}))
      throw Error("配置被并发修改，未覆盖");
  };
  const owns = (file, expected) => {
    const active = fs.lstatSync(assertNoLinkedDescendants(profile, file), {bigint:true,throwIfNoEntry:false});
    return active && expected && active.dev === expected.dev && active.ino === expected.ino;
  };
  return {
    folder,
    readManifest() {
      checkManifest();
      return original ? JSON.parse(original) : {private:true};
    },
    replace(name, staged, expected, spec, beat) {
      const target = dependencyRoot(profile, name);
      const roots = [target, profile];
      // A legacy profile can register the community package under its old name.
      if (expected.name === "dsh-purge-community") {
        const alias = dependencyRoot(profile, name === expected.name ? "dsh-purge" : expected.name);
        const file = assertNoLinkedDescendants(alias, path.join(alias, "package.json"));
        if (fs.lstatSync(file, {throwIfNoEntry:false}) && JSON.parse(fs.readFileSync(file, "utf8")).name === expected.name)
          roots.push(alias);
      }
      for (const [dep, version] of Object.entries(expected.dependencies || {})) {
        const dest = dependencyRoot(staged, dep);
        if (fs.lstatSync(dest, {throwIfNoEntry:false})) continue;
        const source = roots.find(root => hasDependency(root, dep, version));
        if (!source) throw Error(`离线安装缺少匹配的依赖 ${dep}@${version}，请保留当前插件`);
        fs.mkdirSync(path.dirname(dest), {recursive:true});
        copyDependencyTree(dependencyRoot(source, dep), dest, true);
      }
      verifyLocalPackage(staged, expected);
      const previous = fs.lstatSync(target, {throwIfNoEntry:false}) ? path.join(folder, "old-" + name) : null;
      const next = fs.statSync(staged, {bigint:true});
      beat();
      checkManifest();
      fs.mkdirSync(path.dirname(target), {recursive:true});
      if (previous) fs.renameSync(target, previous);
      const swap = { target, previous, name, spec };
      swaps.push(swap);
      fs.renameSync(staged, target);
      swap.next = next;
    },
    register(pkg) {
      checkManifest();
      pkg.dependencies ??= {};
      if (typeof pkg.dependencies !== "object" || Array.isArray(pkg.dependencies)) throw Error("profile 依赖清单无效");
      for (const {name,spec} of swaps) pkg.dependencies[name] = spec;
    },
    publish(text) {
      atomicWriteSync(manifest, text, "utf8", {exactMode:mode, durable:true, beforeRename() {
        checkManifest();
        for (const {target,next} of swaps) if (!owns(target,next)) throw Error("安装目录已变化，未提交清单");
      }});
      published = Buffer.from(text);
    },
    finish() { removeTreeNoFollowSync(folder); },
    restore() {
      for (const {target,previous,name,next} of swaps.reverse()) {
        const actual = fs.lstatSync(target, {bigint:true,throwIfNoEntry:false});
        if (actual) {
          if (!owns(target, next)) throw Error("安装目录已变化，原件保留于 " + folder);
          fs.renameSync(target, path.join(folder, "failed-" + name));
        }
        if (previous) fs.renameSync(previous, target);
      }
      if (published) {
        checkManifest();
        if (original) atomicWriteSync(manifest,original,"utf8",{exactMode:mode,durable:true,beforeRename:checkManifest});
        else fs.unlinkSync(manifest);
      }
    },
  };
}

function copyDependencyTree(source, dest, local = false) {
  const stat = fs.lstatSync(source);
  if (stat.isSymbolicLink()) {
    if (local) throw Error("本地运行依赖含链接，无法离线复制");
    const target = fs.readlinkSync(source);
    // fs.cpSync(recursive) can abort Node 22 on Windows junction trees. Walk
    // explicitly and retain link targets without recursively following them.
    if (process.platform === 'win32') {
      const absolute = path.resolve(path.dirname(source),target);
      fs.symlinkSync(absolute,dest,fs.statSync(source).isDirectory() ? 'junction' : 'file');
    } else fs.symlinkSync(target,dest);
  } else if (stat.isDirectory()) {
    fs.mkdirSync(dest,{recursive:true,mode:stat.mode & 0o777});
    for(const name of fs.readdirSync(source)) copyDependencyTree(path.join(source,name),path.join(dest,name),local);
    if (process.platform !== 'win32') fs.chmodSync(dest,stat.mode & 0o777);
  } else if (stat.isFile()) {
    fs.copyFileSync(source,dest);
    fs.chmodSync(dest,stat.mode & 0o777);
  } else throw Error('依赖目录含不支持的特殊文件');
}

// Keep memory bounded even for native dependencies.
function sameContents(left, right, size) {
  if (size < 65536) return fs.readFileSync(left).equals(fs.readFileSync(right));
  const a = fs.openSync(left,'r'), x = Buffer.allocUnsafe(65536), y = Buffer.allocUnsafe(65536);
  try {
    const b = fs.openSync(right,'r');
    try {
      for (let offset=0; offset<size; offset+=x.length) {
        const length = Math.min(size-offset,x.length);
        if (fs.readSync(a,x,0,length,offset)!==length || fs.readSync(b,y,0,length,offset)!==length ||
            !x.subarray(0,length).equals(y.subarray(0,length))) return false;
      }
      return true;
    } finally { fs.closeSync(b); }
  } finally { fs.closeSync(a); }
}

const generated = new Set(['.modules.yaml','.pnpm/lock.yaml','.pnpm-workspace-state-v1.json','.bin','.pnpm/node_modules/.bin']);
function checkPluginFiles(saved, live, relative = null) {
  const before = fs.lstatSync(saved), after = fs.lstatSync(live);
  if (before.isSymbolicLink()) {
    if (!after.isSymbolicLink()) throw Error("迁移后依赖链接被替换：" + live);
    // Relative links in the copy refer to the original directory. On Windows
    // a junction and a relative link can use the long and DOS names of it.
    const resolveLink = file => path.resolve(path.dirname(live), fs.readlinkSync(file));
    const a = resolveLink(saved), b = resolveLink(live);
    if (!path.relative(a,b)) return;
    if (process.platform === 'win32' && /^[A-Z]:\\/i.test(a) && /^[A-Z]:\\/i.test(b) &&
        fs.realpathSync.native(a) === fs.realpathSync.native(b)) return;
    throw Error("迁移后依赖链接指向已改变：" + live);
  } else if (before.isDirectory() && after.isDirectory()) {
    for (const entry of fs.readdirSync(saved)) {
      const child = relative === null ? null : path.posix.join(relative,entry);
      if (!generated.has(child)) checkPluginFiles(path.join(saved,entry),path.join(live,entry),child);
    }
    return;
  } else if (before.isFile() && after.isFile() && before.size === after.size &&
      !((before.mode ^ after.mode) & 0o111) && sameContents(saved,live,before.size)) return;
  throw Error("迁移时依赖文件发生变化：" + live);
}

export function checkpointProfile(profile, folder) {
  fs.mkdirSync(folder, { recursive: true, mode: 0o700 });
  const files = ['package.json', 'pnpm-lock.yaml'];
  const saved = files.map(name => {
    const file = path.join(profile,name);
    try { return {name, bytes:fs.readFileSync(file), mode:fs.statSync(file).mode & 0o777}; }
    catch (error) { if (error.code === 'ENOENT') return {name,bytes:null}; throw error; }
  });
  const modules = path.join(profile, 'node_modules');
  const existed = fs.existsSync(modules);
  // Preserve the dependency graph before pnpm touches it. Links retain their
  // original targets; package-manager store contents are immutable.
  if (existed) copyDependencyTree(modules, path.join(folder, 'node_modules'));
  for (const {name, bytes} of saved) if (bytes) fs.writeFileSync(path.join(folder, name), bytes, {mode: 0o600});
  return {
    checkUnchanged({frozen = false} = {}) {
      for (const {name,bytes} of saved) {
        const file = assertNoLinkedDescendants(profile,path.join(profile,name));
        if (frozen && !bytes?.length) throw Error(name + " 缺失或为空，不能按锁文件迁移依赖");
        if (bytes ? !bytes.equals(fs.readFileSync(file)) : fs.existsSync(file))
          throw Error(name + " 已变化，停止操作");
      }
    },
    checkReinstalledTree() {
      // A frozen migration must retain hoisted and indirect packages too,
      // including compiled files that --ignore-scripts cannot regenerate.
      checkPluginFiles(path.join(folder,'node_modules'),modules,'');
    },
    checkPlugins(exclude) {
      const pkg = JSON.parse(saved[0].bytes);
      const names = new Set([...Object.keys(pkg.dependencies || {}), ...Object.keys(pkg.optionalDependencies || {}),
        ...Object.keys(pkg.devDependencies || {}), ...(pkg.dsh?.profile?.bundles || [])]);
      for (const name of names) {
        if (exclude.includes(name)) continue;
        if (!/^(?:@[\w.-]+\/)?[\w-][\w.-]*$/.test(name)) throw Error("无法核实其他插件目录");
        const source = path.join(folder,'node_modules',name);
        if (!fs.lstatSync(source,{throwIfNoEntry:false})) continue;
        checkPluginFiles(source,path.join(modules,name));
      }
    },
    finish() { removeTreeNoFollowSync(folder); },
    restore() {
      // Do not erase another plugin's concurrent dependency changes.
      const unrelated = raw => {
        const p = JSON.parse(raw);
        for (const section of ['dependencies', 'devDependencies', 'optionalDependencies']) {
          for (const name of ['dsh-purge-community','dsh-purge','dsh-purge-panel']) delete p[section]?.[name];
        }
        if (p.dsh?.profile?.bundles) p.dsh.profile.bundles = p.dsh.profile.bundles.filter(n => !['dsh-purge-community','dsh-purge','dsh-purge-panel'].includes(n));
        return JSON.stringify(p);
      };
      const before = saved.find(f => f.name === 'package.json').bytes;
      if (unrelated(fs.readFileSync(path.join(profile,'package.json'))) !== unrelated(before)) throw Error('检测到并发配置变化，未覆盖；恢复快照保留于 ' + folder);
      const failed = path.join(folder, 'failed-node_modules');
      if (fs.existsSync(modules)) fs.renameSync(modules, failed);
      try {
        if (existed) fs.renameSync(path.join(folder,'node_modules'), modules);
      } catch (e) {
        if (fs.existsSync(failed)) fs.renameSync(failed, modules);
        throw e;
      }
      for (const {name,bytes,mode} of saved) {
        const target = path.join(profile,name);
        if (bytes) atomicWriteSync(target,bytes,"utf8",{exactMode:mode,durable:true});
        else fs.rmSync(target,{force:true});
      }
    },
  };
}
