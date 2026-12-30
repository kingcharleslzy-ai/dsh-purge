// Bounded, read-only package evidence. Display names and the existence of an
// Electron archive are not evidence that an application is a DSH host.
import path from 'node:path';
import { nextIdentity } from "./next-host.js";
import { memoDesktopRead, clearDesktopReadScope } from './desktop-read-scope.js';
import {execFileSync} from 'node:child_process';
import {diskFs} from './extract-asar.js';
const fs=diskFs();
const HOST='@deepseek-ai/dsh-desktop-host';
const hostRoots=['dsh/node_modules/'+HOST,'node_modules/'+HOST];
const inside=(root,file)=>{const rel=path.relative(root,file);return rel!==''&&!rel.startsWith('..'+path.sep)&&rel!=='..'&&!path.isAbsolute(rel);};
const safeRelative=rel=>typeof rel==='string'&&rel.length>0&&!rel.includes('\\')&&!path.posix.isAbsolute(rel)&&!rel.split('/').some(p=>p==='..'||p==='');
function directoryReader(root) {
  const base=fs.realpathSync(root);
  const file=rel=>{
    if(!safeRelative(rel))throw Error('Invalid desktop package path');
    const p=fs.realpathSync(path.join(root,rel));
    if(!inside(base,p)||!fs.statSync(p).isFile())throw Error('Desktop package entry escapes its application');
    return p;
  };
  return {has(rel){try{return Boolean(file(rel));}catch{return false;}},json(rel){const p=file(rel);if(fs.statSync(p).size>65536)throw Error('Oversized desktop manifest');return JSON.parse(fs.readFileSync(p,'utf8'));}};
}
function archiveReader(archive,callback) {
  const fd=fs.openSync(archive,'r');
  try {
    const total=fs.fstatSync(fd).size,pre=Buffer.alloc(16);
    if(fs.readSync(fd,pre,0,16,0)!==16||pre.readUInt32LE(0)!==4)throw Error('Invalid desktop ASAR');
    const dataOffset=8+pre.readUInt32LE(4),size=pre.readUInt32LE(12);
    if(size<1||size>32*1024*1024||16+size>dataOffset||dataOffset>total)throw Error('Invalid desktop ASAR header');
    const buf=Buffer.alloc(size);if(fs.readSync(fd,buf,0,size,16)!==size)throw Error('Truncated desktop ASAR');
    const header=JSON.parse(buf.toString('utf8'));
    const entry=(rel,depth=0)=>{
      if(!safeRelative(rel)||depth>8)throw Error('Invalid desktop ASAR path');
      let node=header,parts=rel.split('/');
      for(let i=0;i<parts.length;i++) {
        node=node?.files?.[parts[i]];if(!node)throw Error('Missing desktop ASAR entry');
        if(node.link)return entry([node.link,...parts.slice(i+1)].join('/'),depth+1);
      }
      if(node.files||!Number.isSafeInteger(node.size)||node.size<0)throw Error('Invalid desktop ASAR entry');
      if(node.unpacked)return {node,rel};
      const offset=Number(node.offset);
      if(!Number.isSafeInteger(offset)||offset<0||dataOffset+offset+node.size>total)throw Error('Truncated desktop ASAR entry');
      return {node,rel,offset:dataOffset+offset};
    };
    const unpacked=()=>directoryReader(archive+'.unpacked');
    return callback({
      has(rel){try{const e=entry(rel);return e.node.unpacked?unpacked().has(e.rel):true;}catch{return false;}},
      hasBackups(){return buf.includes('.dshpurge.bak"');},
      json(rel){const e=entry(rel);if(e.node.size>65536)throw Error('Oversized desktop manifest');
        if(e.node.unpacked)return unpacked().json(e.rel);
        const bytes=Buffer.alloc(e.node.size);if(fs.readSync(fd,bytes,0,bytes.length,e.offset)!==bytes.length)throw Error('Truncated desktop manifest');
        return JSON.parse(bytes.toString('utf8'));
      }
    });
  } finally {fs.closeSync(fd);}
}
/**
 * Read the NEXT family identity from the archive root manifest.
 *
 * Package evidence only: the shell must name itself dsh-desktop-next AND have a
 * resolvable main entry. The executable filename is never consulted, because
 * third-party shells do not follow the official naming list.
 *
 * Shared with the legacy branch below so the two probes cannot drift apart.
 */
function nextIdentityFromRoot(reader) {
  if (!reader.has('package.json')) return null;
  const meta = reader.json('package.json');
  if (!safeRelative(meta.main) || !reader.has(meta.main)) return null;
  return nextIdentity(meta);
}
function identity(reader) {
  for(const root of hostRoots) {
    if(!reader.has(root+'/package.json'))continue;
    const meta=reader.json(root+'/package.json');
    if(meta.name===HOST&&reader.has(root+'/lib/cli.js'))return {kind:'bundled-host',package:meta.name};
  }
  // NEXT is decided before the bundled-cli probe below. A NEXT archive also
  // carries node_modules/@deepseek-ai/dsh (the kernel), so the bundled-cli probe
  // would win the race and nextIdentity() would never be reached; the CLI gate
  // then reads not_official instead of not_applicable and blocks the swap.
  //
  // Ordering only: the bundled-cli condition itself is untouched, so official
  // hosts and unknown shells keep the verdict they had before.
  const nextFamily = nextIdentityFromRoot(reader);
  if (nextFamily) return nextFamily;

  for (const prefix of ['dsh/node_modules/@deepseek-ai', 'node_modules/@deepseek-ai']) {
    const root = prefix + '/dsh';
    if (!reader.has(root + '/package.json')) continue;
    const meta = reader.json(root + '/package.json');
    const bin = typeof meta.bin === 'string' ? meta.bin : meta.bin?.dsh;
    if (meta.name === '@deepseek-ai/dsh' && safeRelative(bin) && reader.has(root + '/' + bin)) {
      const shell = reader.has('package.json') && reader.json('package.json');
      const communityShell = ['dsh-desktop', 'dsh-plugin-desktop'].includes(shell?.name) &&
        safeRelative(shell.main) && reader.has(shell.main.replace(/^\.\//, '')) &&
        !hostRoots.some(dir => reader.has(dir + '/package.json'));
      return {kind:'bundled-cli', package:meta.name, ...(communityShell ? {communityShell:true} : {})};
    }
  }
  // Legacy community desktop shells remain distinct from the bundled host path.
  if(reader.has('package.json')) {
    const meta=reader.json('package.json');
    if (safeRelative(meta.main) && reader.has(meta.main.replace(/^\.\//, ''))) {
      if (["dsh-desktop", "dsh-plugin-desktop"].includes(meta.name)) return { kind: "community", package: meta.name };
      // NEXT 家族走独立模块判定：只看包证据，不看 exe 文件名
      const next = nextIdentity(meta);
      if (next) return next;
    }
  }
  return null;
}
export function clearDesktopIdentityCache(){clearDesktopReadScope();}
export function desktopIdentity(resources) {
  if(!resources)return null;
  return memoDesktopRead('identity',path.resolve(resources),()=>{
    // Do not fall through a damaged or unreadable preferred archive.
    const archive=path.join(resources,'app.asar');
    let sealed;
    try { sealed=fs.lstatSync(archive); }
    catch(error) { if(error.code!=='ENOENT'&&error.code!=='ENOTDIR')throw error; sealed=false; }
    // Use physical filesystem metadata. Electron's virtual ASAR directory is
    // normal, a real directory at this path is not a readable archive.
    if(sealed && (sealed.isSymbolicLink() ? fs.statSync(archive) : sealed).isDirectory()) {
      const message = "桌面归档 app.asar 是目录，无法核实桌面外壳。请核对 DSH 安装路径和安装包：" + archive;
      const issue = {code:"EISDIR", path:archive, error:message, repairable:false};
      throw Object.assign(Error(message), {code:issue.code, path:archive, archiveIssue:issue});
    }
    if(sealed)return archiveReader(archive,identity);
    for(const layout of ['app','app.asar.unpacked']) {
      const root=path.join(resources,layout);
      try { fs.lstatSync(root); }
      catch(error) { if(error.code==='ENOENT'||error.code==='ENOTDIR')continue; throw error; }
      return identity(directoryReader(root));
    }
    return null;
  });
}
export function hasDesktopIdentity(resources,kind) {
  try {const found=desktopIdentity(resources);return Boolean(found&&(!kind||found.kind===kind));}catch{return false;}
}
export function bundleExecutable(bundle) {
  if(process.platform!=='darwin')throw Error('macOS bundle metadata requires macOS plutil');
  const root=fs.realpathSync(bundle),plist=path.join(root,'Contents/Info.plist');
  if(fs.lstatSync(plist).isSymbolicLink()||!inside(root,fs.realpathSync(plist)))throw Error('Bundle metadata escapes application');
  const name=execFileSync('/usr/bin/plutil',['-extract','CFBundleExecutable','raw','-expect','string','-o','-',plist],{encoding:'utf8',timeout:5000,maxBuffer:65536}).replace(/\n$/,'');
  if(!name||name==='.'||name==='..'||/[\\/\x00-\x1f\x7f]/.test(name))throw Error('Invalid CFBundleExecutable');
  const dir=path.join(root,'Contents/MacOS'),file=path.join(dir,name);
  if(fs.realpathSync(dir)!==dir||fs.lstatSync(file).isSymbolicLink()||!inside(dir,fs.realpathSync(file))||!fs.statSync(file).isFile())throw Error('Bundle executable escapes Contents/MacOS');
  fs.accessSync(file,fs.constants.X_OK);
  return file;
}

export function cliManifestEvidence(pkg) {
  if (pkg?.name !== "@deepseek-ai/dsh") return { error: "包名不匹配" };
  if (typeof pkg.version !== "string" || !pkg.version.trim()) return { error: "缺少版本号" };
  return { version: pkg.version };
}

// Only compare components from the same official desktop installation. Some
// older packages have no separate CLI or shell version.
export function desktopVersionConflict(desktop, loop, prompt, cli) {
  if (!desktop) return "";
  const mismatch = [["dsh-agent-loop", loop], ["dsh-system-prompt", prompt], ["dsh", cli]]
    .find(([, version]) => version && version !== desktop);
  return mismatch ? `桌面版 ${desktop} 与组件 ${mismatch[0]} ${mismatch[1]} 版本不一致` : "";
}

/** Read sealed package metadata without extracting or making archive paths writable. */
export function sealedHostEvidence(resources, webEntry) {
  const archive = path.join(resources, 'app.asar');
  try { if (!fs.statSync(archive).isFile()) return null; }
  catch (error) { if (['ENOENT','ENOTDIR'].includes(error.code)) return null; throw error; }
  return archiveReader(archive, reader => {
    const shell = identity(reader);
    if (!shell) return null;
    // Node cannot walk an ASAR as a directory. Verify the exact script
    // against the same archive as the selected core, not its basename.
    if (webEntry && !hostRoots.some(root =>
        !path.relative(webEntry, path.join(archive, root, 'lib/cli.js')) &&
        reader.has(root + '/lib/cli.js') && reader.json(root + '/package.json').name === HOST)) return null;
    for (const relative of ['dsh/node_modules/@deepseek-ai', 'node_modules/@deepseek-ai']) {
      if (!reader.has(relative + '/dsh-agent-instructions/package.json')) continue;
      const version = pkg => reader.has(relative + '/' + pkg + '/package.json') ? reader.json(relative + '/' + pkg + '/package.json').version || '' : '';
      if (webEntry && reader.json(relative + '/dsh-agent-instructions/package.json').name !== '@deepseek-ai/dsh-agent-instructions') return null;
      const cli = relative + '/dsh/package.json';
      const evidence = shell.kind === 'bundled-host' && reader.has(cli) ? cliManifestEvidence(reader.json(cli)) : {};
      return {relative, ...(webEntry ? {webEntry, backups:reader.hasBackups()} : {}),
        ...(shell.kind === 'bundled-host' ? {desktopVersion:version('dsh-desktop-host'),cliVersion:evidence.version,cliError:evidence.error} : {}),
        version:version('dsh-agent-loop'), promptVersion:version('dsh-system-prompt')};
    }
    return null;
  });
}
