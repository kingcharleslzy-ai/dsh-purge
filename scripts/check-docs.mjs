// 提交和发版共用同一份离线检查。只有维护者确认译文后才写入同步记录。
import fs from "node:fs";
import { createHash } from "node:crypto";
import { checkInstallExamples } from "./lib/check-install-examples.mjs";

const read = (file) => fs.readFileSync(file, "utf8");
const pkg = JSON.parse(read("package.json"));
const version = pkg.version;
const notesFirst = read("release-notes.md").split("\n")[0].trim();
const readme = read("README.md");
const translations = new Map([
  ["docs/README.en.md", "Current version"],
  ["docs/README.ru.md", "Текущая версия"],
]);
const agents = read("AGENTS.md");

const problems = [];
const lock = JSON.parse(read("package-lock.json"));
if (lock.version !== version || lock.packages?.[""]?.version !== version)
  problems.push("package-lock.json 两处根包版本须与 package.json 一致");
const releaseSummary = `docs/releases/${version}.md`;
if (!fs.existsSync(releaseSummary)) {
  problems.push(`${releaseSummary} 缺少本版发行摘要`);
} else if (fs.statSync(releaseSummary).size > 8 * 1024) {
  problems.push(`${releaseSummary} 超过 8 KiB。请保留本版变化和已知限制，将详细记录改为链接。`);
}
if (read("README.zh-CN.md") !== readme) problems.push("README.zh-CN.md 必须与 README.md 保持一致");
for (const file of ["docs/MAINTENANCE.md", "docs/INSTALLATION.md"]) {
  if (!read(file).includes(`当前版本 **${version}**`)) problems.push(`${file} 当前版本未同步到 ${version}`);
}
for (const [file, needles] of [
  ["README.md", ["scripts/install.ps1", "issue #7", "插件加载前", "不修改全局 npm 源"]],
  ["AGENTS.md", ["scripts/install.ps1", "minimumReleaseAge=0", "不要安装后自动 apply/restart"]],
]) {
  for (const needle of needles) if (!read(file).includes(needle)) problems.push(`${file} 缺少安装边界：${needle}`);
}
if (notesFirst !== `# ${version}`) {
  problems.push(`release-notes.md 首行应为 "# ${version}"，实际是 "${notesFirst}"`);
}
if (!readme.includes(`当前版本 **${version}**`)) {
  problems.push(`README.md 首屏缺少版本号 **${version}**`);
}
if (!readme.includes("raw.githubusercontent.com/kingcharleslzy-ai/dsh-purge/master/scripts/install.sh")) {
  problems.push("README.md 缺少安装器下载命令");
}
if (!agents.includes(`当前版本：**${version}**`)) {
  problems.push(`AGENTS.md 缺少 "当前版本：**${version}**"`);
}
if (!agents.includes(`\`dsh-purge-community\` ${version}`)) {
  problems.push(`AGENTS.md §9 版本表未同步到 ${version}`);
}
const hostLine = readme.match(/适配 \*\*DSH Desktop ([0-9a-z.\-]+)\*\*/i);
if (!hostLine) problems.push("README.md 缺少「适配 DSH Desktop …」的版本行");

// Compare the intro and each level-two section independently, even on shallow tag checkouts.
// A release number bump and the generated avatar table are not translation work.
const record = process.argv.includes("--record-translations");
const writes = new Map();
const sections = text => text.split(/(?=^## )/m);
const source = sections(readme);
const stamp = /^<!-- zh-sync: ([a-f0-9]{16}) ([a-f0-9]{16}) -->\r?\n/m;
function fingerprint(text) {
  const content = text.replace(/\r\n/g, "\n")
    .replace(/<!-- CONTRIBUTORS:START -->\n<table>[^]*?<\/table>\n<!-- CONTRIBUTORS:END -->/g, "")
    .replaceAll(version, "{version}").trim();
  return createHash("sha256").update(content).digest("hex").slice(0, 16);
}
for (const [file, label] of translations) {
  const text = read(file);
  const parts = sections(text);
  if (!parts[0].includes(`${label} ${version} ·`))
    problems.push(`${file} 首屏缺少 ${label} ${version}`);
  if (parts.length !== source.length) {
    problems.push(`${file} 二级章节数量与中文不同，请对照 README.md 检查增删和顺序`);
    continue;
  }
  const updated = parts.map((part, i) => {
    const title = i ? source[i].split("\n", 1)[0] : "首屏";
    const previous = part.match(stamp);
    const body = part.replace(stamp, "");
    const zh = fingerprint(source[i]), local = fingerprint(body);
    if (body.includes("<!-- zh-sync:") || !body.slice(body.indexOf("\n") + 1).trim() || zh === local) {
      problems.push(`${file}「${title}」缺少译文或同步标记异常`);
    } else if (previous?.[1] === zh && previous[2] === local) {
      return part;
    } else if (!record || previous?.[2] === local) {
      problems.push(`${file}「${title}」${previous?.[2] === local ? "中文已改，译文未更新" : "请核对译文并记录同步"}`);
    }
    const eol = part.includes("\r\n") ? "\r\n" : "\n";
    return body.replace(/^(?:## .+|<\/div>)$/m, `$&${eol}<!-- zh-sync: ${zh} ${local} -->`);
  }).join("");
  if (record && updated !== text) writes.set(file, updated);
}

// Copyable release commands must move with the package version, not retain an old TGZ.
for (const file of ["README.md", ...translations.keys()]) {
  const doc = read(file);
  if (!doc.includes("`dsh-purge-community` " + version + " "))
    problems.push(`${file} 兼容性表的插件版本应为 ${version}`);
  const links = [...doc.matchAll(/releases\/download\/v([0-9.]+)\/dsh-purge-community-([0-9.]+)\.tgz/g)];
  if (!links.length) problems.push(`${file} 缺少固定版本的官方 CLI 安装来源`);
  for (const [, tag, archive] of links) if (tag !== version || archive !== version)
    problems.push(`${file} CLI 安装链接版本必须为 ${version}`);
}
if (/安装器不会改动 DSH 本体|installer leaves DSH itself untouched/.test(readme + read("docs/README.en.md")))
  problems.push("安装说明不能承诺安装器完全不写宿主目录");

// Historical examples remain intact, with a warning attached to the actual YAML.
// Parse entries so quote style cannot bypass the guard and prose is not mistaken for config.
for (const file of ["docs/upstream/README.md", "docs/upstream/README.zh-CN.md"])
  for (const problem of checkInstallExamples(read(file), { archive: true })) problems.push(`${file}: ${problem}`);
for (const file of ["README.md", "README.zh-CN.md", ...translations.keys(), "docs/INSTALLATION.md", "docs/MAINTENANCE.md", "AGENTS.md"])
  for (const problem of checkInstallExamples(read(file))) problems.push(`${file}: ${problem}`);

if (problems.length) {
  console.error("✗ 文档与版本不一致：");
  for (const p of problems) console.error("  - " + p);
  process.exit(1);
}
for (const [file, contents] of writes) fs.writeFileSync(file, contents);
console.log(`✓ 文档版本一致：${version}，中英俄首页同步记录已核对`);
