import assert from "node:assert/strict";
import React from "react";
import { create, act } from "react-test-renderer";
import {
  bindSessionContext,
  clientCurrentCwd,
  useCurrentCwd,
} from "../src/state/session-context.js";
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
await act(async () => {
  stop();
  view.unmount();
});
assert.equal(selection.count, 0);
assert.equal(list.count, 0);
assert.equal(clientCurrentCwd(), "");
console.log("PASS: current workspace, live session switch and cleanup");
