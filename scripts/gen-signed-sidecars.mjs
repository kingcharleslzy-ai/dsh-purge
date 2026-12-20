#!/usr/bin/env node
// Run on a clean extraction of an independently verified release (see sidecar-integrity.yml).
// The ASAR hash covers the archive only. Even valid module signatures cannot prove which
// release shipped those files. Review candidates against the original installer before pinning.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";
import { execFileSync, spawnSync } from "node:child_process";
import { parseArgs } from "node:util";
import { scanStaleUnpacked } from "../lib/extract-asar.js";
import { assertNoLinkedDescendants } from "../lib/path-boundary.js";

async function sha256File(file) {
  const hash = createHash("sha256");
  for await (const chunk of fs.createReadStream(file)) hash.update(chunk);
  return hash.digest("hex");
}

function checkWindowsSignature(file, signer) {
  const powershell = path.join(process.env.SystemRoot, "System32/WindowsPowerShell/v1.0/powershell.exe");
  // Do not load PowerShell 7 modules into Windows PowerShell 5.1.
  const command = String.raw`
    $ErrorActionPreference = 'Stop'
    $env:PSModulePath = "$PSHOME\Modules"
    $sig = Get-AuthenticodeSignature -LiteralPath $env:PURGE_SIGNATURE_FILE
    if ($sig.Status -ne 'Valid' -or $sig.SignerCertificate.GetNameInfo('SimpleName', $false) -cne $env:PURGE_SIGNATURE_SIGNER) { exit 1 }
  `;
  const result = spawnSync(powershell, ["-NoProfile", "-NonInteractive", "-Command", command], {
    env: { ...process.env, PURGE_SIGNATURE_FILE: file, PURGE_SIGNATURE_SIGNER: signer },
    windowsHide: true, stdio: "pipe",
  });
  if (result.status !== 0) throw new Error("Authenticode 校验失败或发布者不匹配");
}

function checkMacSignature(file, signer, deep = false) {
  execFileSync("/usr/bin/codesign", ["--verify", "--strict", ...(deep ? ["--deep"] : []), file], { stdio: "pipe" });
  const result = spawnSync("/usr/bin/codesign", ["-dv", "--verbose=4", file], { encoding: "utf8" });
  if (result.status !== 0 || !result.stderr.split(/\r?\n/).includes(`TeamIdentifier=${signer}`)) {
    throw new Error("TeamIdentifier 不匹配");
  }
}

function checkBundle(asar, signer) {
  const root = path.dirname(path.dirname(asar));
  if (process.platform === "win32") {
    // The CI 7z extraction contains only resources. Check the shell too when present.
    const exe = ["DeepSeek Harness.exe", "DSH Desktop.exe"].map(name => path.join(root, name)).find(p => fs.existsSync(p));
    if (exe) checkWindowsSignature(exe, signer);
  } else if (process.platform === "darwin") {
    const app = path.dirname(root);
    if (!app.endsWith(".app") || path.join(app, "Contents/Resources/app.asar") !== asar) throw new Error("需要完整的 .app");
    checkMacSignature(app, signer, true);
  } else {
    throw new Error("当前平台不支持 --accept-signer");
  }
}

async function candidateDigest(file, signer) {
  if (!signer) return sha256File(file);
  if (!file.endsWith(".node")) throw new Error("仅支持对原生 .node 模块逐项验签");
  // Give the Windows signature provider a recognized PE extension. Hash the very
  // same private copy that passed verification, never a second read of the source.
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "purge-signature-"));
  try {
    const copy = path.join(dir, process.platform === "win32" ? "module.dll" : "module.node");
    fs.copyFileSync(file, copy, fs.constants.COPYFILE_EXCL);
    if (process.platform === "win32") checkWindowsSignature(copy, signer);
    else checkMacSignature(copy, signer);
    return await sha256File(copy);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

async function main() {
  const { positionals, values } = parseArgs({ allowPositionals: true, options: {
    "source-sha256": { type: "string" }, "accept-signer": { type: "string" }, json: { type: "boolean" },
  } });
  const source = values["source-sha256"]?.toLowerCase();
  const signer = values["accept-signer"];
  if (positionals.length !== 1 || !source || !/^[0-9a-f]{64}$/.test(source)) {
    throw new Error("用法：node scripts/gen-signed-sidecars.mjs <app.asar> --source-sha256 <已核验 ASAR 摘要> [--accept-signer <发布者全名或 Team ID>] [--json]");
  }
  if (!signer && (!values.json || signer !== undefined)) throw new Error("未提供 --accept-signer 时只能用 --json 查看未验签的候选摘要");
  const asar = path.resolve(positionals[0]);
  if (!fs.lstatSync(asar).isFile() || await sha256File(asar) !== source) throw new Error("--source-sha256 与归档不符");
  if (signer) checkBundle(asar, signer);

  const { headerSha, stale } = scanStaleUnpacked(asar);
  const entries = Object.create(null);
  const root = `${asar}.unpacked`;
  for (const { rel, problem } of stale) {
    if (problem) throw new Error(`无法为 ${rel} 生成摘要：${problem}`);
    const file = assertNoLinkedDescendants(root, path.join(root, rel));
    try {
      entries[rel] = await candidateDigest(file, signer);
    } catch (error) {
      throw new Error(`${rel} 读取或验签失败：${error.message}`);
    }
  }

  const warning = "仅供复核。请用已核验的官方安装包独立确认每个候选文件和版本归属，勿直接登记。";
  if (values.json) {
    console.log(JSON.stringify({ candidateOnly: true, headerSha, asarSha: source, signer: signer ?? null, entries }, null, 2));
  } else if (stale.length) {
    console.log(`  // ${warning}`);
    console.log(`  ["${headerSha}", new Map(Object.entries({`);
    for (const [rel, digest] of Object.entries(entries)) console.log(`    ${JSON.stringify(rel)}: "${digest}",`);
    console.log("  }))],");
  }
  console.error(stale.length ? warning : "没有与 header 元数据不符的 unpacked 条目。");
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
