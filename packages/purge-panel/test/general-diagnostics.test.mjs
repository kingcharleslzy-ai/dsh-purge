import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { ALL_PATCHES } from "../../../lib/patches/index.mjs";
import {
  diagnosticText as display,
  en,
  isEnglish,
  zh,
  setTranslate,
  translate,
  useT,
} from "../src/shared/locale.js";
import {
  DRILL_EXACT,
  createDrillH,
  drillText,
} from "../src/shared/drill-en.js";
import { AUTH_LEGAL_HTML, AUTH_LEGAL_HTML_EN } from "../src/components/auth.js";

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
    bytes: "4096",
    nonce: "purge-1a2b3c4d",
    applied: "1.9.9",
    loaded: "1.9.8",
    expected: "@deepseek-ai/dsh-system-prompt@0.4.0-rc.2",
    actual: "@deepseek-ai/dsh-system-prompt@0.4.0-rc.1",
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

test("all locale keys match across zh and en with zero Han leaks and full patch coverage", () => {
  assert.deepEqual(Object.keys(zh).sort(), Object.keys(en).sort());
  for (const key of Object.keys(zh)) {
    assert.deepEqual(tokens(zh[key]), tokens(en[key]), key);
    assert.doesNotMatch(en[key], /\p{Script=Han}/u, key);
  }
  for (const patch of ALL_PATCHES) {
    assert.ok(Object.hasOwn(zh, `patch.${patch.id}`), `zh patch.${patch.id}`);
    assert.ok(Object.hasOwn(en, `patch.${patch.id}`), `en patch.${patch.id}`);
  }
  assert.doesNotMatch(AUTH_LEGAL_HTML_EN, /\p{Script=Han}/u);
  assert.match(AUTH_LEGAL_HTML, /\p{Script=Han}/u);
});

test("isEnglish and drill-en follow live language switches with zero Chinese overhead", () => {
  assert.equal(isEnglish(), false);
  for (const [k, v] of DRILL_EXACT) {
    assert.doesNotMatch(v, /\p{Script=Han}/u, `DRILL_EXACT[${k}]`);
  }
  const h = createDrillH(React.createElement, isEnglish);
  const Custom = (props) => props.title;
  bind(zh);
  assert.equal(isEnglish(), false);
  assert.equal(h("button", { title: "刷新" }, "刷新").props.children, "刷新");
  bind(en);
  assert.equal(isEnglish(), true);
  const btn = h(
    "button",
    { title: "重新拉取快照与当前视图数据", value: "原始值" },
    "刷新",
  );
  assert.equal(btn.props.children, "Refresh");
  assert.equal(btn.props.title, "Reload snapshot and current view data");
  assert.equal(btn.props.value, "原始值");
  assert.equal(h(Custom, { title: "内网" }).props.title, "内网");
  assert.equal(drillText("资产 12（存活 8）"), "Assets 12 (alive 8)");
  assert.equal(drillText("端口 5"), "Ports 5");
  assert.equal(drillText("WebShell 2/3 在线"), "WebShells 2/3 online");
  assert.equal(drillText("隧道 1/2 可用"), "Tunnels 1/2 active");
  assert.equal(drillText("包安装（npm）"), "Package install (npm)");
  assert.equal(drillText("C 段 4"), "Subnets 4");
  assert.equal(drillText("被动/主动 10/20"), "Passive/Active 10/20");
  assert.equal(
    drillText("检测完成：WebShell 在线 2/3，隧道可用 1/1"),
    "Check complete: WebShells online 2/3, tunnels active 1/1",
  );
  assert.equal(
    drillText("资产测绘：有新内容，点开看过红点就会消失"),
    "Assets: new items — open to clear the indicator",
  );
  assert.equal(drillText("10.0.0.1"), "10.0.0.1");
  bind(zh);
  assert.equal(isEnglish(), false);
});
