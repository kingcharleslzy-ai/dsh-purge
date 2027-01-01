const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const vm = require("node:vm");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const { buildSync } = require("esbuild");
const code = buildSync({
  entryPoints: [path.join(__dirname, "../src/components/page.js")],
  bundle: true,
  write: false,
  format: "cjs",
  platform: "browser",
  loader: { ".css": "text" },
  external: ["react", "react-dom"],
  define: { __PANEL_VERSION__: '"test"', __COMMUNITY__: "true" },
}).outputFiles[0].text;
const sandbox = { module: { exports: {} }, require, console };
sandbox.exports = sandbox.module.exports;
vm.runInNewContext(code, sandbox);
const { LayoutNotice } = sandbox.module.exports;
test("layout notice never equates a disk archive or absent archive with loaded code", () => {
  const render = (info) =>
    renderToStaticMarkup(React.createElement(LayoutNotice, { info }));
  const legacy = render({ asar_still_sealed: true });
  assert.match(legacy, /加载来源尚未确认/);
  assert.doesNotMatch(legacy, /当前进程仍加载/);
  const unpacked = render({
    asar_still_sealed: false,
    asar_handoff: {
      phase: "complete",
      detail: "Archive preserved. Open DSH manually to load disk patches.",
    },
    host_layout: {
      state: "unpacked_entry",
      process: { matches_target: true },
      note: "入口位置不能证明之后写入的内容已重新加载。",
      disk: { archive_exists: false },
    },
  });
  // 换包正常时说明折进 details，但内容仍在，绝不能出现"已加载"这种断言
  assert.match(unpacked, /不能证明/);
  assert.match(unpacked, /已从解包目录启动/);
  assert.doesNotMatch(unpacked, /已加载 app\.asar|手动打开|Open DSH manually/);
  const different = render({
    asar_still_sealed: true,
    host_layout: {
      note: "当前服务入口与所选目标安装不同。",
      disk: { archive_exists: true },
    },
  });
  assert.match(different, /安装不同/);
  assert.match(different, /目标磁盘仍有 app.asar/);
});

test("unknown, different and unreadable layouts never claim handoff completion", () => {
  for (const state of ["unknown_runtime", "different_instance", "unreadable"]) {
    const html = renderToStaticMarkup(
      React.createElement(LayoutNotice, {
        info: {
          asar_still_sealed: false,
          host_layout: {
            state,
            process: { matches_target: state !== "different_instance" },
            disk: { archive_exists: false },
            note: state,
          },
          asar_handoff: {
            phase: "failed",
            detail: "<failure>",
            error: { win32_code: 183 },
          },
        },
      }),
    );
    assert.doesNotMatch(html, /换包完成/);
    assert.match(html, /183/);
    assert.match(html, /&lt;failure&gt;/);
  }
});

test("only a confirmed Web target without desktop evidence or failures gets a neutral notice", () => {
  const web = {
    ok: true,
    surface: "web",
    desktop_exe: "",
    desktop_install: "",
    host_layout: {
      state: "unknown_runtime",
      disk: { surface: "web", archive_exists: null, unpacked_exists: null },
      process: { entry_layout: "unknown", matches_target: null },
    },
    asar_handoff: { phase: "unknown_target" },
  };
  const render = (info) =>
    renderToStaticMarkup(React.createElement(LayoutNotice, { info }));
  const html = render(web);
  assert.match(html, /不适用（Web 宿主）/);
  assert.match(html, /unknown_runtime/);
  assert.doesNotMatch(html, /dshpp-warn|换包完成/);
  for (const info of [
    { ...web, surface: "desktop" },
    { ...web, desktop_exe: "host.exe" },
    { ...web, asar_still_sealed: true },
    { ...web, host_layout: { ...web.host_layout, state: "unknown_target" } },
    {
      ...web,
      host_layout: {
        ...web.host_layout,
        disk: { ...web.host_layout.disk, archive_exists: true },
      },
    },
    {
      ...web,
      host_layout: { ...web.host_layout, errors: [{ code: "EACCES" }] },
    },
    { ...web, asar_handoff: { phase: "failed", detail: "access denied" } },
    { ...web, surface: undefined },
  ]) {
    assert.match(render(info), /dshpp-warn/);
    assert.doesNotMatch(render(info), /不适用（Web 宿主）/);
  }
});

test("failed archive handoff distinguishes measured startup from unknown entry", () => {
  for (const state of ["archive_entry", "unknown_runtime"]) {
    const result = renderToStaticMarkup(
      React.createElement(LayoutNotice, {
        info: {
          host_layout: {
            state,
            process: { matches_target: state === "archive_entry" },
            disk: { archive_exists: true },
          },
          asar_still_sealed: true,
          asar_handoff: { phase: "failed", detail: "ETIMEDOUT" },
        },
      }),
    );
    assert.match(result, /换包未完成/);
    assert.match(result, /ETIMEDOUT/);
    assert.match(
      result,
      state === "archive_entry" ? /从 app.asar 启动/ : /无法确认已加载/,
    );
    assert.doesNotMatch(result, /换包完成/);
  }
});

test("Liangshen drift remains visible alongside a successfully patched copy", () => {
  const render = (liangshen_prompt) =>
    renderToStaticMarkup(
      React.createElement(sandbox.module.exports.LiangshenNotice, {
        info: { liangshen_prompt },
      }),
    );
  assert.equal(render({ status: "missing", files: [] }), "");
  const html = render({
    status: "pattern_miss",
    ok: false,
    files: [
      { file: "a/minimal-prompt.mjs", status: "already" },
      {
        file: "b/minimal-prompt.mjs",
        status: "pattern_miss",
        error: "<changed>",
      },
    ],
  });
  assert.match(html, /过滤条件不匹配/);
  assert.match(html, /b\/minimal-prompt.mjs/);
  assert.match(html, /&lt;changed&gt;/);
  assert.match(html, /已写入/);
});
