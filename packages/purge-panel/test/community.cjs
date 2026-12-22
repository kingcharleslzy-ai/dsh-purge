process.env.PANEL_CLIENT = require("path").join(
  __dirname,
  "../../..",
  "client.js",
);
const fs = require("fs"),
  vm = require("vm"),
  assert = require("assert");
const React = require("react"),
  { create, act } = require("react-test-renderer");
const calls = [],
  writes = [],
  seats = [];
const headStyles = [],
  lifecycle = [];
const doc = {
  head: {
    append(node) {
      headStyles.push(node);
    },
  },
  createElement(tag) {
    assert.equal(tag, "style");
    return {
      setAttribute() {},
      textContent: "",
      remove() {
        const index = headStyles.indexOf(this);
        if (index >= 0) headStyles.splice(index, 1);
      },
    };
  },
};
let plugin,
  dict = {};
const responses = {
  "/dsh-purge/status": {
    ok: true,
    paused: false,
    surface: "desktop",
    ai_base: "/fixture",
    patches_total: 68,
    patches_applied: 66,
    patches_skipped: 2,
    patches_pending: 0,
    patch_status: {},
    patches: [],
    plugin_version: "1.8.21",
    has_backup: true,
    asar_still_sealed: true,
    compatibility: {
      host_version: "0.3.0-rc.4",
      level: "qualified",
      message: "qualified fixture",
    },
    host_layout: {
      state: "archive_entry",
      process: { matches_target: true },
      disk: { archive_exists: true },
    },
    asar_handoff: { phase: "unknown_target" },
  },
  "/dsh-purge/hooks-deny": { ok: true, hooksDenyBypass: false },
  "/dsh-purge/compaction-guard": { ok: true },
  "/dsh-purge/selfcheck": {
    ok: true,
    layers: [
      {
        title: "观察策略放行",
        kind: "host",
        ids: [17],
        ok: true,
        applied: 1,
        required: 1,
        total: 1,
      },
      {
        title: "宿主磁盘布局",
        kind: "layout",
        ids: [],
        ok: false,
        state: "broken",
        applied: 0,
        required: 1,
        total: 1,
      },
    ],
  },
};
const storage = {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
};
const win = {
  location: { origin: "http://test", href: "http://test" },
  localStorage: storage,
  sessionStorage: storage,
  setTimeout,
  clearTimeout,
  addEventListener() {},
  removeEventListener() {},
  __ModuleLoader__: {
    load: ({ factory }) => {
      plugin = factory((n) => (n === "react" ? React : require(n)));
    },
  },
};
const sandbox = {
  window: win,
  document: doc,
  localStorage: storage,
  console,
  AbortController,
  URL,
  setTimeout,
  clearTimeout,
  setInterval,
  clearInterval,
  fetch: async (url, init = {}) => {
    const path = new URL(url, "http://test").pathname;
    calls.push(path);
    if (init.method === "POST")
      writes.push({ path, body: JSON.parse(init.body) });
    return {
      ok: true,
      status: 200,
      text: async () => JSON.stringify(responses[path] || { ok: true }),
      json: async () => responses[path] || { ok: true },
    };
  },
};
vm.runInNewContext(
  fs.readFileSync(
    process.env.PANEL_CLIENT || "../dsh-purge-ui/client.js",
    "utf8",
  ),
  sandbox,
);
const ctx = {
  locale: {
    register: (_, v) => {
      dict = v.zh;
      return () => {};
    },
    bind:
      () =>
      (k, args = {}) =>
        String(dict[k] || k).replace(/\{(\w+)\}/g, (_, n) => args[n] ?? ""),
  },
  effect: (fn, name) => {
    const dispose = fn();
    lifecycle.push({ name, dispose });
    return dispose;
  },
  slots: {
    inject: (_, fn) => fn(),
    register: (spec, body) => {
      seats.push({ spec, body });
      return () => {};
    },
  },
  inject: (deps, fn) => {
    if (deps[0] === "sidebarRightTabs" || deps[0] === "sessions") fn(ctx);
  },
};
plugin.apply(ctx);
assert.equal(
  headStyles.length,
  1,
  "Legacy visibility must install before any overlay is rendered",
);
assert(
  headStyles[0].textContent.includes(".dshp-dock{display:none!important}"),
);
assert.equal(plugin.name, "dsh-purge-community");
assert(!seats.some((seat) => seat.spec.id === "dsh-purge-rewind"));
const railSeat = seats.find((x) => x.spec.name === "sidebar.panellist");
assert(railSeat, "left rail entry is registered");
assert.equal(railSeat.spec.id, "dsh-purge");
const pageSeat = seats.find((x) => x.spec.name === "main");
assert(pageSeat, "full page is registered on the main slot");
assert.equal(pageSeat.spec.key, "dsh-purge");
const body = pageSeat.body;
win.confirm = () => true;
(async () => {
  let tree;
  await act(async () => {
    tree = create(React.createElement(body, { t: ctx.locale.bind() }));
    await new Promise((r) => setTimeout(r, 20));
  });
  const root = tree.root,
    visible = () => JSON.stringify(tree.toJSON()),
    button = (text) =>
      root.findAllByType("button").find((x) => x.children.join("") === text);
  assert(
    root.findAllByType("h1").some((x) => x.children.join("") === "Purge"),
    "page title renders",
  );
  assert(visible().includes("0.3.0-rc.4"), "status strip reports host version");
  // 精简项：标签页、上下文管理、底部开关/证据、维护更新与备份都不再渲染。
  for (const removed of [
    "上下文管理",
    "破甲强化段",
    "纯文本救援",
    "关闭思考",
    "已加载插件",
    "补丁运行证据",
    "探针回显",
    "维护：更新与本机备份",
    "立即备份",
    "回滚插件",
    "启用注入",
  ]) {
    assert(!visible().includes(removed), "removed UI must not render: " + removed);
  }
  assert.equal(root.findAllByProps({ role: "tablist" }).length, 0);
  assert.equal(root.findAllByProps({ role: "tab" }).length, 0);
  assert.equal(root.findAllByProps({ "aria-label": "社区版维护" }).length, 0);
  assert(visible().includes("破甲自检"), "self-check block renders");
  assert(visible().includes("宿主磁盘布局"), "self-check renders every layer");
  assert(visible().includes("需要换包"), "layout warning is concise");
  assert(!visible().includes("broker_exit_code"), "raw handoff error is hidden");
  assert(
    root
      .findAllByType("button")
      .some((x) => String(x.props.className || "").includes("dshpp-scan")),
    "status page renders the scan button",
  );
  assert.equal(writes.length, 0, "opening never writes configuration");
  for (const label of ["应用", "还原", "卸载"])
    assert.equal(button(label).props.disabled, false, label + " stays usable");
  const click = async (label) =>
    act(async () => {
      button(label).props.onClick();
      await new Promise((r) => setTimeout(r, 15));
    });
  const restore = "/dsh-purge/revert";
  const status = responses["/dsh-purge/status"];
  responses[restore] = { ok: true, errors: 2 };
  await click("还原");
  assert.match(visible(), /还原未完成.*2/);
  responses[restore] = { ok: true, complete: true, errors: 0 };
  await click("还原");
  assert.match(visible(), /插件仍启用/);
  const beforePause = writes.length;
  win.confirm = () => false;
  await click("完全停用");
  assert.equal(writes.length, beforePause);
  win.confirm = () => true;
  const pause = "/dsh-purge/pause";
  responses[pause] = {
    ok: false,
    complete: false,
    error: "index.js · bad backup",
  };
  Object.assign(status, { paused: true, pause_phase: "restoring" });
  await click("完全停用");
  assert.match(visible(), /index.js · bad backup/);
  responses[pause] = { ok: true, complete: true, paused: true };
  Object.assign(status, {
    pause_phase: "paused",
    pause_restart_required: true,
  });
  await click("重试停用");
  assert.match(visible(), /请完整退出并重开/);
  assert.equal(button("应用").props.disabled, false);
  assert.deepEqual(writes.at(-1), { path: pause, body: {} });
  status.pause_restart_required = false;
  await act(async () => {
    root.findByProps({ className: "dshpp-scan" }).props.onClick();
    await new Promise((r) => setTimeout(r, 15));
  });
  assert.match(visible(), /已完全停用/);
  const apply = "/dsh-purge/apply";
  responses[apply] = { ok: true, complete: true, resumed: true };
  Object.assign(status, { paused: false, resume_restart_required: true });
  await click("应用");
  assert.deepEqual(writes.at(-1), { path: apply, body: { resume: true } });
  assert.match(visible(), /已按原配置应用/);
  await act(async () => tree.unmount());
  for (const life of lifecycle.reverse())
    if (typeof life.dispose === "function") life.dispose();
  console.log(
    "PASS: trimmed community UI renders status, self-check and layout notice",
  );
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
