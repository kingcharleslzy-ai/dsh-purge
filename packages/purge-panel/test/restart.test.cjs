const { test } = require("node:test"),
  assert = require("node:assert/strict"),
  vm = require("node:vm"),
  path = require("node:path");
const { buildSync } = require("esbuild");
const code = buildSync({
  entryPoints: [path.join(__dirname, "../src/components/restart.js")],
  bundle: true,
  write: false,
  format: "cjs",
  platform: "browser",
  external: ["react", "react-dom"],
}).outputFiles[0].text;
test("manualQuit response cancels timeout, clears busy, and never polls/reloads or retries restart", async () => {
  const timers = new Map(),
    calls = [],
    notices = [],
    busy = [];
  let id = 0,
    reloads = 0;
  const ctx = {
    module: { exports: {} },
    exports: {},
    require,
    console,
    window: {
      location: {
        reload() {
          reloads++;
        },
      },
    },
    setTimeout: (fn) => {
      timers.set(++id, fn);
      return id;
    },
    clearTimeout: (n) => timers.delete(n),
    fetch: async (url) => {
      calls.push(url);
      return {
        json: async () => ({
          ok: true,
          manualQuit: true,
          restarting: false,
          note: "Please fully quit manually.",
        }),
      };
    },
  };
  ctx.exports = ctx.module.exports;
  vm.runInNewContext(code, ctx);
  ctx.module.exports.restartDsh(
    (x) => notices.push(x),
    (x) => busy.push(x),
    (x) => x,
    "desktop",
  );
  await new Promise((r) => setImmediate(r));
  assert.deepEqual(calls, ["/dsh-purge/restart"]);
  assert.equal(timers.size, 0);
  assert.equal(busy.at(-1), false);
  assert.equal(notices.at(-1).text, "Please fully quit manually.");
  assert.equal(reloads, 0);
});

test("deferred response is a non-error notice with a force action that retries with force", async () => {
  const timers = new Map(),
    requests = [],
    notices = [],
    busy = [];
  let id = 0,
    reloads = 0;
  const noticesFromHost = [
    {
      ok: false,
      deferred: true,
      restarting: false,
      reason: "turn-in-flight",
      note: "A turn is still running; restart deferred.",
    },
    { ok: true, restarting: true, surface: "web" },
  ];
  const ctx = {
    module: { exports: {} },
    exports: {},
    require,
    console,
    window: {
      location: {
        reload() {
          reloads++;
        },
      },
    },
    setTimeout: (fn) => {
      timers.set(++id, fn);
      return id;
    },
    clearTimeout: (n) => timers.delete(n),
    fetch: async (url, init) => {
      requests.push({ url, body: init && init.body });
      return { json: async () => noticesFromHost.shift() };
    },
  };
  ctx.exports = ctx.module.exports;
  vm.runInNewContext(code, ctx);
  ctx.module.exports.restartDsh(
    (x) => notices.push(x),
    (x) => busy.push(x),
    (x) => x,
    "desktop",
  );
  await new Promise((r) => setImmediate(r));
  const deferred = notices.at(-1);
  assert.equal(deferred.kind, "warn", "a deferred restart is not a failure");
  assert.equal(deferred.text, "A turn is still running; restart deferred.");
  assert.equal(deferred.action.props.children, "restart.force");
  assert.equal(busy.at(-1), false);
  assert.equal(timers.size, 0);
  assert.equal(reloads, 0);
  assert.deepEqual(
    requests.map((r) => r.body),
    ["{}"],
  );

  deferred.action.props.onClick();
  await new Promise((r) => setImmediate(r));
  assert.deepEqual(
    requests.map((r) => r.body),
    ["{}", '{"force":true}'],
  );
  assert.equal(
    reloads,
    0,
    "the web surface keeps polling status, it does not reload",
  );
});
