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

// [dsh-purge] 1.7.27 起面板不再常驻布局/换包警告横幅：入口证据与换包失败详情
// 改由 `host-status` / `selfcheck` 提供。这里断言组件对任何证据状态都渲染为空，
// 保证横幅不会随状态数据变化而复活；历史行为见 1.7.26 与之前的用例。
test("layout notice banner is suppressed for every evidence state", () => {
  const render = (info) =>
    renderToStaticMarkup(React.createElement(LayoutNotice, { info }));
  assert.equal(render(undefined), "");
  assert.equal(render({}), "");
  assert.equal(render({ asar_still_sealed: true }), "");
  assert.equal(
    render({
      asar_still_sealed: true,
      host_layout: {
        note: "当前服务入口与所选目标安装不同。",
        disk: { archive_exists: true },
      },
      asar_handoff: {
        phase: "failed",
        detail: "<failure>",
        error: { win32_code: 183 },
      },
    }),
    "",
  );
  for (const state of [
    "unknown_runtime",
    "different_instance",
    "unreadable",
    "unpacked_entry",
  ]) {
    assert.equal(
      render({
        asar_still_sealed: false,
        host_layout: {
          state,
          process: { matches_target: true },
          disk: { archive_exists: false },
          note: state,
        },
        asar_handoff: { phase: "failed", detail: "<failure>" },
      }),
      "",
    );
  }
});

test("suppression claims neither completion nor loading", () => {
  const html = renderToStaticMarkup(
    React.createElement(LayoutNotice, {
      info: {
        asar_still_sealed: false,
        host_layout: {
          state: "unpacked_entry",
          process: { matches_target: true },
          disk: { archive_exists: false },
        },
        asar_handoff: { phase: "complete" },
      },
    }),
  );
  assert.doesNotMatch(html, /换包完成|已加载/);
  assert.equal(html, "");
});
