import assert from "node:assert/strict";
import React from "react";
import { create, act } from "react-test-renderer";
import {
  bindSessionContext,
  clientCurrentCwd,
  useCurrentCwd,
  useCurrentSessionId,
} from "../src/state/session-context.js";
import { RulesSection } from "../src/components/rules.js";
function store(initial) {
  let value = initial;
  const listeners = new Set();
  return {
    getSnapshot: () => value,
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    set(next) {
      value = next;
      listeners.forEach((fn) => fn());
    },
    get count() {
      return listeners.size;
    },
  };
}
const selection = store({ sessionId: "a" });
const list = store({
  byId: {
    a: { projectionValues: { cwd: "/fixture/a" } },
    b: { header: { cwd: "/fixture/b" } },
  },
});
const stop = bindSessionContext({
  uiWorkspace: { selection },
  sessions: { list },
});
let view;
function Probe() {
  return React.createElement("span", null, useCurrentCwd());
}
await act(async () => {
  view = create(React.createElement(Probe));
});
assert.equal(clientCurrentCwd(), "/fixture/a");
assert.equal(view.toJSON().children[0], "/fixture/a");
await act(async () => selection.set({ sessionId: "b" }));
assert.equal(view.toJSON().children[0], "/fixture/b");
const requests = [];
let resolveA;
globalThis.window = { location: { origin: "http://test" } };
globalThis.fetch = async (url, init) => {
  const body = JSON.parse(init.body);
  requests.push(body);
  if (body.cwd === "/fixture/a")
    await new Promise((resolve) => (resolveA = resolve));
  return {
    ok: true,
    text: async () =>
      JSON.stringify({
        ok: true,
        rules: [],
        cwd: body.cwd,
        local: [],
        workspacePolicy: "fallback",
      }),
  };
};
let rules;
await act(async () => {
  selection.set({ sessionId: "a" });
  rules = create(React.createElement(RulesSection));
});
await act(async () => selection.set({ sessionId: "b" }));
assert.equal(
  requests.at(-1).cwd,
  "/fixture/b",
  "Rules must read the selected session, not the process cwd",
);
await act(async () => resolveA());
assert(JSON.stringify(rules.toJSON()).includes("/fixture/b"));
assert(
  !JSON.stringify(rules.toJSON()).includes("/fixture/a"),
  "Late old-workspace response must not win",
);
await act(async () => {
  stop();
  view.unmount();
  rules.unmount();
});
assert.equal(selection.count, 0);
assert.equal(list.count, 0);
assert.equal(clientCurrentCwd(), "");
// A phone and an SSH host can expose the same session ID in different stores.
const bind = (ns) => {
  const current = store({ sessionId: "same" });
  const list = store({ byId: { same: { cwd: "/fixture/" + ns } } });
  const stop = bindSessionContext(
    {
      uiWorkspace: { selection: current },
      sessions: { list },
    },
    ns,
  );
  return { current, stop };
};
function Scoped({ ns }) {
  return React.createElement(
    "span",
    null,
    useCurrentSessionId(ns),
    useCurrentCwd(ns),
  );
}
const first = bind("phone");
let remote;
await act(async () => {
  view = create(React.createElement(Scoped, { ns: "phone" }));
  rules = create(React.createElement(RulesSection, { namespace: "phone" }));
});
const start = requests.length;
await act(async () => {
  remote = bind("remote");
});
assert.deepEqual(view.toJSON().children, ["same", "/fixture/phone"]);
assert.equal(clientCurrentCwd("remote"), "/fixture/remote");
assert.equal(clientCurrentCwd("missing"), "");
assert.equal(clientCurrentCwd(), "");
await act(async () => remote.current.set({ sessionId: "other" }));
assert.equal(
  requests.length,
  start,
  "remote changes must not rescan the local workspace",
);
assert.equal(requests.at(-1).cwd, "/fixture/phone");
await act(async () => remote.stop());
assert.equal(clientCurrentCwd("phone"), "/fixture/phone");
assert.equal(clientCurrentCwd("remote"), "");
await act(async () => {
  rules.unmount();
  view.unmount();
  first.stop();
});
assert.equal(first.current.count + remote.current.count, 0);
console.log(
  "PASS: current workspace, live session switch, stale response rejection, subscription cleanup",
);
