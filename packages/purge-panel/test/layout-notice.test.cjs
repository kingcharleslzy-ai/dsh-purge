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
const { LayoutNotice, layoutVerdict } = sandbox.module.exports;

const render = (info) =>
  renderToStaticMarkup(React.createElement(LayoutNotice, { info }));

test("normal unpacked launch is reported as one concise ok line", () => {
  const info = {
    surface: "desktop",
    asar_still_sealed: false,
    host_layout: {
      state: "unpacked_entry",
      process: { matches_target: true },
      disk: { archive_exists: false, runtime_link: false },
    },
    asar_handoff: { phase: "complete" },
  };
  assert.equal(layoutVerdict(info).kind, "ok");
  const html = render(info);
  assert.match(html, /dshpp-layout-ok/);
  assert.match(html, /运行状态正常/);
  assert.doesNotMatch(html, /dshpp-warn/);
  assert.doesNotMatch(html, /换包助手|broker_exit_code|D:\\\\/);
});

test("archive entry, active handoff and failed handoff each get one concise warning", () => {
  const archive = render({
    surface: "desktop",
    asar_still_sealed: true,
    host_layout: {
      state: "archive_entry",
      process: { matches_target: true },
      disk: { archive_exists: true },
    },
    asar_handoff: { phase: "unknown_target" },
  });
  assert.match(archive, /dshpp-warn/);
  assert.match(archive, /需要换包/);
  assert.doesNotMatch(archive, /目标磁盘仍有|换包助手/);

  const active = render({
    surface: "desktop",
    asar_still_sealed: true,
    host_layout: { state: "archive_entry", process: {}, disk: { archive_exists: true } },
    asar_handoff: { phase: "waiting_for_quit" },
  });
  assert.match(active, /正在换包/);

  const failed = render({
    surface: "desktop",
    asar_still_sealed: true,
    host_layout: { state: "unknown_runtime", process: {}, disk: { archive_exists: true } },
    asar_handoff: {
      phase: "failed",
      detail: "换包助手在确认就绪前退出（broker_exit_code=1）",
      error: { win32_code: 183 },
    },
  });
  assert.match(failed, /换包未完成/);
  // 长诊断只留在悬停标题里，不再铺在提示正文中。
  const visible = failed.replace(/title="[^"]*"/, "");
  assert.doesNotMatch(visible, /broker_exit_code|win32|换包助手/);
  assert.match(failed, /title="[^"]*broker_exit_code/);
});

test("unknown and unreadable layouts are concise warnings, never a normal claim", () => {
  for (const state of ["unknown_runtime", "different_instance", "unreadable"]) {
    const html = render({
      surface: "desktop",
      host_layout: {
        state,
        process: { matches_target: state !== "different_instance" },
        disk: { archive_exists: false },
        note: state,
        errors: state === "unreadable" ? [{ code: "EACCES" }] : [],
      },
      asar_handoff: { phase: "failed", detail: "<failure>" },
    });
    assert.match(html, /dshpp-warn/);
    assert.doesNotMatch(html, /运行状态正常/);
    assert.match(html, /换包未完成/);
  }
  const unknown = render({
    surface: "desktop",
    host_layout: {
      state: "unknown_runtime",
      disk: { archive_exists: false },
      errors: [{ code: "EACCES" }],
    },
    asar_handoff: { phase: "not_scheduled" },
  });
  assert.match(unknown, /运行状态未确认/);
});

test("Web hosts show no desktop archive warning; Tauri keeps no archive notice", () => {
  const web = render({
    ok: true,
    surface: "web",
    host_layout: {
      state: "unknown_runtime",
      disk: { surface: "web", archive_exists: null, unpacked_exists: null },
      process: { entry_layout: "unknown", matches_target: null },
    },
    asar_handoff: { phase: "unknown_target" },
  });
  assert.equal(web, "");
  const tauri = render({
    surface: "desktop",
    host_layout: { family: "tauri", note: "tauri note" },
  });
  assert.equal(tauri, "");
});

test("Liangshen drift remains visible alongside a successfully patched copy", () => {
  const html = renderToStaticMarkup(
    React.createElement(sandbox.module.exports.LiangshenNotice, {
      info: {
        liangshen_prompt: {
          status: "pattern_miss",
          ok: false,
          files: [
            { file: "a/minimal-prompt.mjs", status: "already" },
            { file: "b/minimal-prompt.mjs", status: "pattern_miss", error: "<changed>" },
          ],
        },
      },
    }),
  );
  assert.match(html, /过滤条件不匹配/);
  assert.match(html, /b\/minimal-prompt.mjs/);
  assert.match(html, /&lt;changed&gt;/);
});
