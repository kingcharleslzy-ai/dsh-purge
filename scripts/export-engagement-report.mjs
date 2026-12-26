#!/usr/bin/env node
/**
 * 把一个靶标的得分报告导出成可移动的交付包：`<outDir>/<靶标>-红队成果复现报告.md` + `<outDir>/shots/`。
 *
 * 面板下载的 markdown 里，证据截图走绝对路径，发给别人会碎图。
 * 这里把 shots/ 一并拷到输出目录，markdown 用相对路径。
 *
 * 跑法：
 *   node scripts/export-engagement-report.mjs
 *   node scripts/export-engagement-report.mjs --out ~/交付/靶标名
 *   node scripts/export-engagement-report.mjs --engagement <id>
 */
import { mkdirSync, writeFileSync, copyFileSync, constants, lstatSync, readdirSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { RedteamStore } from "../lib/redteam/store-core.js";

const argv = process.argv.slice(2);
const argOf = (name, fallback) => {
  const i = argv.indexOf("--" + name);
  return i === -1 || argv[i + 1] === undefined ? fallback : argv[i + 1];
};

const root = process.env.REDTEAM_HOME || join(process.env.DSH_HOME || join(homedir(), ".dsh"), "redteam");
const store = new RedteamStore(root);
const id = argOf("engagement", store.activeEngagementId());
if (!id) {
  console.error("没有可用靶标：先用面板创建，或用 --engagement <id> 指定");
  process.exit(1);
}
const outDir = resolve(argOf("out", process.cwd()));
let rep, shotsSrc;
try {
  shotsSrc = store.shotsDirOf(id);
  rep = store.scoreReport(id, { shotRef: "relative" });
} finally {
  store.close();
}
const name = String(rep.target || id).replace(/[/\\:*?"<>|]/g, "_");
const outFile = join(outDir, name + "-红队成果复现报告.md");
const shotsDst = join(outDir, "shots");
// The default destination is the caller's working directory. Never replace
// an existing report, follow links or recursively delete an unrelated shots/.
const entryAt = file => lstatSync(file, { throwIfNoEntry: false });
const source = entryAt(shotsSrc);
if (source && !source.isDirectory()) throw Error("截图目录不可用，已停止导出。");
const shots = source ? readdirSync(shotsSrc, { withFileTypes: true }) : [];
if (shots.some(entry => !entry.isFile())) throw Error("截图目录中有链接或子目录，已停止导出。");
if (entryAt(outFile) || entryAt(shotsDst)) throw Error("目标已有报告或 shots 目录，请用 --out 指定新的目录。");
mkdirSync(outDir, { recursive: true });
if (shots.length) {
  mkdirSync(shotsDst);
  for (const { name } of shots) copyFileSync(join(shotsSrc, name), join(shotsDst, name), constants.COPYFILE_EXCL);
}
writeFileSync(outFile, rep.markdown, { encoding: "utf8", flag: "wx" });

const imgs = (rep.markdown.match(/!\[[^\]]*\]\([^)]+\)/g) || []).length;
console.log("✓ 报告：" + outFile);
console.log("  合计 " + rep.summary.points + " 分 · " + rep.items.length + " 条正文 · 嵌入截图 " + imgs + " 张"
  + (shots.length ? "（shots/ " + shots.length + " 个文件，随报告一起拷走即可）" : ""));
