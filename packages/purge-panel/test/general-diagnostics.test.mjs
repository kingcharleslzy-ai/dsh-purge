import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import {
  diagnosticText as display,
  en,
  zh,
  setTranslate,
  translate,
  useT,
} from "../src/shared/locale.js";

afterEach(() => setTranslate(undefined));

const fill = (template, params = {}) =>
  template?.replace(/\{(\w+)\}/g, (token, name) => params[name] ?? token);
const bind = (dict) => setTranslate((key, params) => fill(dict[key], params));
const keys = (dict) =>
  Object.keys(dict)
    .filter((k) => k.startsWith("diagnostic."))
    .sort();
const tokens = (s) => (s.match(/\{\w+\}/g) || []).sort();
const path = String.raw`C:\用户\A B\{error}\$&\app.asar`;
const archive =
  "桌面归档 app.asar 是目录，无法核实桌面外壳。请核对 DSH 安装路径和安装包：" +
  path;
const changed = "停用状态已改变，请刷新后重试。";
const layout =
  "当前服务启动入口指向解包目录；入口位置不能证明之后写入的内容已重新加载。";

test("all diagnostic templates retain their placeholders in both directions", () => {
  const values = {
    dir: "runtime/cli/bin",
    code: "EACCES",
    version: "0.3.0-rc.4",
    family: "bundled-host",
    agent: "1.2.3",
    prompt: "2.0.0",
    cli: "1.0.2",
    reason: "ENOENT",
    detail: "EPERM {code} $1",
    path,
    modes: "off|fallback|observe",
  };
  assert.deepEqual(keys(zh), keys(en));
  for (const key of keys(zh)) {
    assert.deepEqual(tokens(zh[key]), tokens(en[key]), key);
    assert.doesNotMatch(en[key], /\p{Script=Han}/u, key);
    const raw = fill(zh[key], values);
    for (const dict of [en, zh, en]) {
      bind(dict);
      assert.equal(display(raw), fill(dict[key], values), key);
    }
  }
});

test("a stable host binding follows language changes without mutating input", () => {
  let current = en;
  setTranslate((k, p) => fill(current[k], p));
  const t = useT();
  const params = Object.freeze({ error: changed });
  for (current of [en, zh, en]) {
    assert.equal(
      t("err.action", params),
      fill(current["err.action"], { error: current["diagnostic.changed"] }),
    );
    assert.ok(t("err.status", { error: archive }).endsWith(path));
  }
});

test("older hosts returning templates still expand error notices exactly once", () => {
  setTranslate((k) => en[k]);
  assert.equal(
    translate("err.action", { error: changed }),
    "Failed: The pause status has changed. Refresh and try again.",
  );
  assert.ok(translate("err.status", { error: archive }).endsWith(path));
});

test("missing translations and unbound hosts preserve the diagnostic", () => {
  for (const host of [undefined, (k) => k, () => undefined, () => ""]) {
    setTranslate(host);
    assert.equal(display(archive), archive);
    assert.equal(
      translate("err.action", { error: changed }),
      "失败: " + changed,
    );
    assert.equal(translate("err.save", { error: "EIO" }), "保存失败: EIO");
  }
});

test("unknown messages and near matches are not partially rewritten", () => {
  bind(en);
  for (const raw of [
    null,
    undefined,
    "",
    "ENOENT 中文",
    "new " + layout,
    layout + " runtime/bin 新消息",
    changed + " runtime/bin 未找到",
    "mode 只能是 off|observe（新限制）",
    "DSH 1.2 附加信息：逐条补丁锚点已回归验证，可直接应用；写入前自动备份。",
    "runtime/log 未找到",
    "runtime/bin 无法读取 (EIO) (附加信息)",
  ]) {
    assert.equal(display(raw), raw);
  }
});

test("combined runtime diagnostics retain both directories and OS codes", () => {
  const raw = layout + " runtime/bin 未找到 runtime/cli/bin 无法读取 (EACCES)";
  bind(en);
  assert.equal(
    display(raw),
    en["diagnostic.unpacked"] +
      " runtime/bin was not found. Cannot read runtime/cli/bin (EACCES).",
  );
  bind(zh);
  assert.equal(display(raw), raw);
});

test("nested CLI reasons and version labels are translated only where applicable", () => {
  bind(en);
  const cli = (reason) =>
    "DSH 0.3.0-rc.4 的 Web CLI 版本未核实（" +
    reason +
    "）。请核对当前启动目录的 @deepseek-ai/dsh 包。";
  assert.match(display(cli("包名不匹配")), /Package name mismatch/);
  assert.ok(display(cli(changed)).includes(changed));
  const message =
    "已定位归档中的宿主；组件版本：agent-loop 缺失/未知，system-prompt 1.0.0。尚未解包，不能直接写归档；安装插件不代表宿主改动已生效。";
  assert.match(
    display(message),
    /agent-loop missing or unknown and system-prompt 1\.0\.0/,
  );
});

test("network failure in the status notice has one sentence terminator", () => {
  bind(en);
  const notice = translate("page.error", {
    error: "连不上接口，请确认 dsh 还在跑后 Ctrl+F5",
  });
  assert.match(notice, /press Ctrl\+F5\. Host/);
});
