import { removeTreeNoFollowSync } from "./remove-tree.js";
import { atomicFiles } from "./atomic-files.js";
import { assertNoLinkedDescendants } from "./path-boundary.js";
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

// OpenHarmony app sandboxes cannot spawn the DSH CLI. Verify in-process:
// identity, entry location and resolvable runtime dependencies, without importing
// the restored module into the running host's module cache.
export function verifyInstalledPackageOhos(profile, expected) {
  const dependencyName = expected.dependencyName || expected.name;
  if (!['dsh-purge-community','dsh-purge','dsh-purge-panel'].includes(dependencyName)) throw Error('安装依赖名无效');
  const dir = fs.realpathSync(path.join(profile, 'node_modules', dependencyName));
  const meta = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'));
  if (meta.name !== expected.name || meta.version !== expected.version) throw Error('回滚后包名或版本不匹配');
  const entry = path.resolve(dir, meta.main || 'index.js');
  if (!entry.startsWith(dir + path.sep)) throw Error('插件入口越出包目录');
  if (!fs.existsSync(entry)) throw Error('插件入口缺失：' + entry);
  const requireFromHere = createRequire(path.join(dir, 'package.json'));
  for (const name of Object.keys(meta.dependencies || {})) requireFromHere.resolve(name);
  return { name: meta.name, version: meta.version, entry };
}

function copyDependencyTree(source, dest) {
  const stat = fs.lstatSync(source);
  if (stat.isSymbolicLink()) {
    const target = fs.readlinkSync(source);
    // fs.cpSync(recursive) can abort Node 22 on Windows junction trees. Walk
    // explicitly and retain link targets without recursively following them.
    if (process.platform === 'win32') {
      const absolute = path.resolve(path.dirname(source),target);
      fs.symlinkSync(absolute,dest,fs.statSync(source).isDirectory() ? 'junction' : 'file');
    } else fs.symlinkSync(target,dest);
  } else if (stat.isDirectory()) {
    fs.mkdirSync(dest,{recursive:true,mode:stat.mode & 0o777});
    for(const name of fs.readdirSync(source)) copyDependencyTree(path.join(source,name),path.join(dest,name));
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
