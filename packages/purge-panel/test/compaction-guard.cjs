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

function record(key, extra) {
  return Object.assign(
    {
      key,
      state: "observed",
      failure_class: "content_filter",
      failed_compactions: 2,
      failed_duration_ms: 1500,
      last_failure_seq: 42,
      last_failure_time: 1000,
      first_failure_time: 900,
      source_turn: 7,
      structure_summary: {
        steps_started: 3,
        messages_by_role: { user: 2, assistant: 4, tool: 5 },
        tool_calls_completed: 4,
        pending_tool_calls: 1,
      },
    },
    extra || {},
  );
}

const calls = [],
  writes = [],
  clipboardWrites = [],
  startCalls = [],
  anchors = [];
const guardState = {
  ok: true,
  mode: "off",
  sessions: [record("a".repeat(32))],
};

const WELCOME_KEY = "dsh-purge-user-notice-v1";
const storage = {
  getItem: (key) => (key === WELCOME_KEY ? "1" : null),
  setItem: () => {},
  removeItem: () => {},
};

function makeElement(tag) {
  if (tag === "style") {
    return {
      setAttribute() {},
      textContent: "",
      remove() {},
    };
  }
  if (tag === "a") {
    const anchor = {
      tag,
      href: "",
      download: "",
      rel: "",
      clicked: 0,
      click() {
        this.clicked += 1;
      },
      remove() {},
    };
    anchors.push(anchor);
    return anchor;
  }
  return {
    tag,
    value: "",
    style: {},
    setAttribute() {},
    select() {},
    remove() {},
  };
}
const doc = {
  head: { append() {} },
  createElement: makeElement,
  body: { appendChild() {}, removeChild() {} },
  addEventListener() {},
  removeEventListener() {},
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
const navigator = {
  clipboard: {
    writeText: async (text) => {
      clipboardWrites.push(text);
    },
  },
};
// Node's URL is needed by apiUrl; only the object-URL helpers are stubbed.
URL.createObjectURL = () => "blob:handoff";
URL.revokeObjectURL = () => {};
const sandbox = {
  window: win,
  document: doc,
  localStorage: storage,
  navigator,
  console,
  AbortController,
  URL,
  Blob,
  setTimeout,
  clearTimeout,
  setInterval: (fn, ms) => {
    const timer = setInterval(fn, ms);
    timer.unref?.();
    return timer;
  },
  clearInterval,
  fetch: async (url, init = {}) => {
    const path = new URL(url, "http://test").pathname;
    calls.push(path);
    const method = String(init.method || "GET").toUpperCase();
    const body = init.body ? JSON.parse(init.body) : null;
    if (method === "POST") writes.push({ path, body });
    let payload = { ok: true };
    if (path === "/dsh-purge/compaction-guard") {
      if (method === "GET" || body?.op === "status")
        payload = { ok: true, ...guardState };
      else if (body?.op === "reset") {
        guardState.sessions = guardState.sessions.filter(
          (row) => row.key !== body.key,
        );
        payload = { ok: true, cleared: true };
      } else if (body?.op === "mode") {
        guardState.mode = body.value;
        payload = { ok: true, ...guardState };
      }
    } else if (path === "/dsh-purge/lifecycle") {
      payload = { ok: true, paused: false, resume_restart_required: false };
    } else if (path === "/dsh-purge/drill-grant") {
      payload =
        path && method === "GET" ? { ok: true, granted: false } : { ok: true };
    } else if (path === "/redteam/api") {
      payload = { ready: true };
    }
    return {
      ok: true,
      status: 200,
      text: async () => JSON.stringify(payload),
      json: async () => payload,
    };
  },
};
let plugin;
let dict = {};
vm.runInNewContext(fs.readFileSync(process.env.PANEL_CLIENT, "utf8"), sandbox);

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
  effect: (fn) => {
    try {
      return fn();
    } catch {
      return () => {};
    }
  },
  slots: {
    inject: (_, fn) => fn(),
    register: (spec, body) => {
      seats.push({ spec, body });
      return () => {};
    },
  },
  sidebarRight: { openTab() {} },
  sidebarRightTabs: {
    register: () => () => {},
  },
  inject: (deps, fn) => {
    if (deps[0] === "sessions") fn(ctx);
  },
  uiWorkspace: {
    selection: {
      getSnapshot: () => ({ sessionId: "current-session" }),
      subscribe: () => () => {},
    },
    startSession: (...args) => {
      startCalls.push(args);
    },
  },
  sessions: {
    list: {
      getSnapshot: () => ({ ids: [], byId: {} }),
      subscribe: () => () => {},
    },
  },
};
const seats = [];
plugin.apply(ctx);

const mount = async (children) => {
  let tree;
  await act(async () => {
    tree = create(children);
    await new Promise((r) => setTimeout(r, 25));
  });
  return tree;
};
const button = (root, text) =>
  root.findAllByType("button").find((x) => x.children.join("") === text);
const textOf = (node) => {
  if (typeof node === "string") return node;
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (node && Array.isArray(node.children))
    return node.children.map(textOf).join("");
  if (node && node.children !== undefined) return textOf(node.children);
  return "";
};
const visible = (tree) => textOf(tree.toJSON());

(async () => {
  await new Promise((resolve) => setTimeout(resolve, 25));
  const overlay = seats.find((seat) => seat.spec.name === "shell.overlay");
  assert(overlay, "shell overlay seat is registered");
  const pageSeat = seats.find((seat) => seat.spec.name === "main");
  const tree = await mount(React.createElement(overlay.body));
  const page = await mount(React.createElement(pageSeat.body));
  const fallback = () =>
    page.root.findByProps({ "aria-label": "自动兜底（本地）", role: "switch" });
  const observe = () =>
    page.root
      .findAllByType("label")
      .find((x) => textOf(x).includes("仅记录压缩失败"))
      .findByType("input");
  const toggle = async (control) => {
    await act(async () => {
      (control.props.onClick || control.props.onChange)();
      await new Promise((r) => setTimeout(r, 25));
    });
  };
  assert.equal(writes.length, 0);
  assert.equal(fallback().props["aria-checked"], "false");
  assert.equal(observe().props.checked, false);
  assert(!visible(tree).includes("拦截"));
  assert(!visible(page).includes("HANDOFF"));
  const advanced = page.root
    .findAllByType("details")
    .find((el) => textOf(el).includes("仅记录压缩失败"));
  assert(
    advanced && !advanced.props.open && textOf(advanced).includes("高级选项"),
  );
  await toggle(observe());
  assert.equal(guardState.mode, "observe");
  assert(visible(page).includes("content_filter"));
  assert(visible(page).includes("1.5 s"));
  assert(visible(page).includes("步骤 3"));
  await toggle(button(page.root, "清除此条记录"));
  assert.equal(guardState.sessions.length, 0);
  guardState.pressure = { used: 9200, limit: 10000 };
  await toggle(fallback());
  assert.equal(guardState.mode, "fallback");
  assert.equal(observe().props.checked, false);
  assert(visible(tree).includes("上下文估算已用 92%"));
  await toggle(fallback());
  assert.equal(guardState.mode, "off");
  assert(!visible(tree).includes("上下文估算已用 92%"));
  assert.deepEqual(
    writes.map((x) => x.body.op),
    ["mode", "reset", "mode", "mode"],
  );
  assert.equal(anchors.length + clipboardWrites.length + startCalls.length, 0);
  await act(async () => {
    tree.unmount();
    page.unmount();
  });
  console.log(
    "PASS: native default, advanced diagnostics, opt-in recovery and scoped capacity notice",
  );
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
