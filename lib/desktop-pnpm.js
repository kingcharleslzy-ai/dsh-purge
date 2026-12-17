// Only Purge's installer may use this fallback. The desktop, its PATH and
// its normal package manager stay untouched. Never run a user-supplied shim.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {createHash} from "node:crypto";
import {fileURLToPath} from "node:url";
import {assertNoLinkedDescendants} from "./path-boundary.js";
import {removeTreeNoFollowSync} from "./remove-tree.js";
import {repairRuntimeForCli} from "./desktop-runtime.mjs?guard=280-1";

// Windows x64. Reproduced from official signed installers. The manifest
// binds the payload to a desktop version, but is not proof of file integrity.
const manifests = new Map([
  ["0.2.2-rc.5", "67eb75d68a29871e04e245346351e89224c86d0d0d5298984f9a9de519c074f6"],
  ["0.3.0-rc.1", "3394b4d8151456cd4cf60aa273cc0d24557ad8891fe18d71bec6abff9d400eeb"],
  ["0.3.0-rc.3", "c64437859bdb17d3a4e350766187b0a95d0874d300ed7fa0f95eaba8be2d9fe1"],
  ["0.3.0-rc.4", "3613f7eeeab24a25ebc4849639e5227a625d7b911cbc17d73405ebdec51e1d84"],
  ["0.3.0-rc.2", "585d15ea23be02008b74f77f560115cd35370eaaaa442da54ebba440335ee4c7"],
]);
const cliDigests = new Set([
  "ae3ca48751bead01d968c197420082a327f4e9f734ceb08c2e5bc2a9f2f037c1",
  // Same official bytes with only the unpacked sibling-runtime call (#413).
  "5144b284528a6dea4f608475a818b797e6525f1f22f9ccc79039bc9c10c2b919",
]);
const pnpmDigest = "0d488c1cc1667f223a598fc673f4f19fdde878c787250c3b8a549b0c5b02cc07";
const pnpmRoot = "dependencies/pnpm";
const nodeCmd = '@echo off\r\nset ELECTRON_RUN_AS_NODE=1\r\n"%DSH_DESKTOP_NODE_EXECUTABLE%" --expose-internals %*\r\n';
const sha256 = bytes => createHash("sha256").update(bytes).digest("hex");

export function checkDesktopCli(cli) {
  const pkg = JSON.parse(fs.readFileSync(path.resolve(cli, "../../package.json"), "utf8"));
  if (pkg.name !== "@deepseek-ai/dsh-desktop-host" || !manifests.has(pkg.version) ||
      !cliDigests.has(sha256(fs.readFileSync(cli)))) {
    throw Error("未验证此版本的桌面 CLI，不能使用备用 pnpm");
  }
  return pkg.version;
}

// Hash path, size and bytes of every file, in sorted depth-first order.
// Only publish the bytes actually hashed. Never follow links into another
// install, re-copy the source after verification or run it to learn its version.
export function readVerifiedPnpm(home, version) {
  const primary = path.join(home, "dsh-runtimes", "dsh-primary-runtime");
  const manifest = assertNoLinkedDescendants(home, path.join(primary, "runtime.json"));
  const meta = fs.lstatSync(manifest);
  if (!meta.isFile() || meta.size > 8192 || sha256(fs.readFileSync(manifest)) !== manifests.get(version)) {
    throw Error("用户目录 runtime.json 与当前 Windows x64 DSH " + version + " 不匹配");
  }
  const root = assertNoLinkedDescendants(home, path.join(primary, pnpmRoot));
  const files = new Map();
  const digest = createHash("sha256");
  let remaining = 21519945;
  let entries = 0;
  const walk = (dir, prefix) => {
    for (const name of fs.readdirSync(dir).sort()) {
      const file = path.join(dir, name);
      const stat = fs.lstatSync(file);
      if (++entries > 600 || stat.isSymbolicLink() || /[\\/:]/.test(name)) throw Error("无效的 pnpm 路径 " + file);
      if (stat.isDirectory()) {
        walk(file, prefix + name + "/");
        continue;
      }
      if (!stat.isFile() || stat.size > remaining) throw Error("无效的 pnpm 文件 " + file);
      const data = fs.readFileSync(file);
      if (stat.size !== data.length) throw Error("读取期间 pnpm 文件发生变化 " + file);
      remaining -= data.length;
      const relative = prefix + name;
      digest.update(JSON.stringify([relative, data.length])).update(data);
      files.set(relative, data);
    }
  };
  walk(root, "");
  for (const key of ["bin/pnpm.mjs", "dist/pnpm.mjs", "package.json"]) {
    if (!files.has(key)) throw Error("备用 pnpm 缺少 " + path.join(root, key));
  }
  if (digest.digest("hex") !== pnpmDigest) throw Error("用户目录 pnpm 完整性校验失败 " + root);
  return files;
}

export function desktopPnpmFiles(runtime, home) {
  const layout = repairRuntimeForCli(runtime.cli);
  if (layout.ok) return null;
  const failure = layout.error || layout.reason;
  const missing = layout.reason === "missing_runtime" && ["absent", "empty"].includes(layout.inventory);
  if ((!missing && layout.reason !== "linked_primary") ||
      process.platform !== "win32" || process.arch !== "x64") {
    throw Error("Desktop runtime repair failed: " + failure + "; existing files retained.");
  }
  try {
    if (layout.reason === "linked_primary") {
      const local = path.join(home, "dsh-runtimes", "dsh-primary-runtime");
      if (path.relative(local, fs.realpathSync(layout.primary)) !== "") {
        throw Error("目录联接不属于当前 DSH_HOME，已保留原链接");
      }
    }
    const resources = path.resolve(runtime.cli, "../../../../../../..");
    if (!runtime.node || runtime.args.length !== 2 || runtime.args[1] !== runtime.cli ||
        path.relative(path.dirname(runtime.command), path.dirname(resources)) !== "" ||
        path.basename(runtime.command).toLowerCase() !== "deepseek harness.exe") {
      throw Error("无法确认所选 DSH 桌面实例");
    }
    return readVerifiedPnpm(home, checkDesktopCli(runtime.cli));
  } catch (cause) {
    throw Error(failure + " 备用运行时不可用：" + cause.message + "。请使用同版本、同架构的官方签名安装器修复。", {cause});
  }
}

// runDesktopCli accepts a support directory. Give it an invocation-local
// snapshot, never a junction or a path controlled by DSH_PRIMARY_RUNTIME.
export async function withDesktopPnpm(runtime, files, run, cleanupWarning) {
  if (!files) return run(runtime);
  const stage = fs.mkdtempSync(path.join(os.tmpdir(), "purge-pnpm-"));
  try {
    const write = (relative, data) => {
      const file = path.join(stage, relative);
      fs.mkdirSync(path.dirname(file), {recursive:true});
      fs.writeFileSync(file, data, {flag:"wx"});
    };
    for (const [key, data] of files) write(path.join("primary-runtime", pnpmRoot, key), data);
    write("bin/node.cmd", nodeCmd);
    const launcher = fileURLToPath(new URL("./run-desktop-pnpm.mjs", import.meta.url));
    return await run({...runtime, args:["--expose-internals", launcher, runtime.cli, stage]});
  } finally {
    try { removeTreeNoFollowSync(stage, {maxRetries:3, retryDelay:80}); }
    catch (error) {
      console.warn("[dsh-purge] 临时 pnpm 清理失败", stage, error.message);
      cleanupWarning?.(error);
    }
  }
}
