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

const HANDOFF_MD =
  "# Purge safe recovery handoff (dsh-purge/handoff/v1)\n" +
  "reason: compaction_blocked_by_provider_filter\n" +
  "failure_class: content_filter\n" +
  "failed_compactions: 2\n" +
  "failed_duration_ms: 1500\n";

function record(key, extra) {
  return Object.assign(
    {
      key,
      state: "blocked",
      failure_class: "content_filter",
      failed_compactions: 2,
      failed_duration_ms: 1500,
      last_failure_seq: 42,
      last_failure_time: 1000,
      first_failure_time: 900,
      source_turn: 7,
      dismissed: false,
      handoff_id: "0123456789abcdef0123456789abcdef",
      handoff_path: "dsh-purge/handoffs/0123456789abcdef0123456789abcdef.md",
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
  mode: "guard",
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
      else if (body?.op === "handoff")
        payload = {
          ok: true,
          key: body.key,
          filename: "0123456789abcdef0123456789abcdef.md",
          path: "dsh-purge/handoffs/0123456789abcdef0123456789abcdef.md",
          markdown: HANDOFF_MD,
        };
      else if (body?.op === "dismiss") {
        guardState.sessions = guardState.sessions.map((row) =>
          row.key === body.key
            ? Object.assign({}, row, { dismissed: true })
            : row,
        );
        payload = { ok: true, session: guardState.sessions[0] };
      } else if (body?.op === "reset") {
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
  // 1) Notice visible warning with counts/reason, export, copy, open clean session.
  let tree = await mount(React.createElement(overlay.body));
  let text = visible(tree);
  assert(text.includes("自动上下文压缩已被 Provider 内容过滤拦截"));
  assert(text.includes("content_filter"));
  assert(text.includes("已失败 2 次"));
  assert(text.includes("1.5 s"));
  assert(
    text.includes("dsh-purge/handoffs/0123456789abcdef0123456789abcdef.md"),
  );
  assert(text.includes("步骤 3"));
  assert.equal(writes.length, 0, "opening the overlay never writes");

  await act(async () => {
    button(tree.root, "导出安全 HANDOFF").props.onClick();
    await new Promise((r) => setTimeout(r, 20));
  });
  assert.deepEqual(writes.at(-1), {
    path: "/dsh-purge/compaction-guard",
    body: { op: "handoff", key: "a".repeat(32) },
  });
  assert.equal(anchors.length, 1);
  assert.equal(anchors[0].download, "0123456789abcdef0123456789abcdef.md");
  assert.equal(anchors[0].clicked, 1);
  assert(visible(tree).includes("已导出安全 HANDOFF"));

  await act(async () => {
    button(tree.root, "复制 HANDOFF").props.onClick();
    await new Promise((r) => setTimeout(r, 20));
  });
  assert.equal(clipboardWrites.at(-1), HANDOFF_MD);
  assert(visible(tree).includes("已复制安全 HANDOFF"));

  await act(async () => {
    button(tree.root, "打开干净会话").props.onClick();
    await new Promise((r) => setTimeout(r, 20));
  });
  assert.equal(
    startCalls.length,
    1,
    "clean session is created by explicit click",
  );
  assert.equal(startCalls[0][0], undefined);
  assert.deepEqual(startCalls[0][1], {
    prompt: HANDOFF_MD,
    whenDraftExists: "keep",
  });
  assert.equal(
    writes.at(-1).body.op,
    "dismiss",
    "moving to a clean session dismisses the old notice",
  );
  assert(
    !visible(tree).includes("自动上下文压缩已被 Provider 内容过滤拦截"),
    "notice disappears after opening the clean session",
  );
  await act(async () => tree.unmount());

  // 2) Surfaces without uiWorkspace.startSession: copy the draft and guide manually.
  guardState.sessions = [record("b".repeat(32))];
  const savedStart = ctx.uiWorkspace.startSession;
  delete ctx.uiWorkspace.startSession;
  clipboardWrites.length = 0;
  tree = await mount(React.createElement(overlay.body));
  await act(async () => {
    button(tree.root, "打开干净会话").props.onClick();
    await new Promise((r) => setTimeout(r, 20));
  });
  assert.equal(
    startCalls.length,
    1,
    "no new-session API call on unsupported surface",
  );
  assert.equal(clipboardWrites.at(-1), HANDOFF_MD);
  assert.match(visible(tree), /当前表面不支持一键新建会话：已复制安全 HANDOFF/);
  await act(async () => tree.unmount());
  ctx.uiWorkspace.startSession = savedStart;

  // 3) Dismiss hides the notice without clearing the guard.
  guardState.sessions = [record("c".repeat(32))];
  tree = await mount(React.createElement(overlay.body));
  writes.length = 0;
  await act(async () => {
    button(tree.root, "忽略提示").props.onClick();
    await new Promise((r) => setTimeout(r, 20));
  });
  assert.deepEqual(writes.at(-1), {
    path: "/dsh-purge/compaction-guard",
    body: { op: "dismiss", key: "c".repeat(32) },
  });
  assert(
    !visible(tree).includes("自动上下文压缩已被 Provider 内容过滤拦截"),
    "dismiss hides the warning",
  );
  await act(async () => tree.unmount());

  // 4) A dismissed record stays hidden; an observed record never shows the warning.
  guardState.sessions = [record("d".repeat(32), { dismissed: true })];
  tree = await mount(React.createElement(overlay.body));
  assert(!visible(tree).includes("自动上下文压缩已被 Provider 内容过滤拦截"));
  await act(async () => tree.unmount());
  guardState.sessions = [record("e".repeat(32), { state: "observed" })];
  tree = await mount(React.createElement(overlay.body));
  assert(!visible(tree).includes("自动上下文压缩已被 Provider 内容过滤拦截"));
  await act(async () => tree.unmount());

  console.log(
    "PASS: compaction guard notice, safe handoff export/copy, clean-session entry and dismiss",
  );
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
