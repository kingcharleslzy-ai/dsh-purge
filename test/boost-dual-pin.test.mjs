// Dual-pin: register the reinforcement block at both the head and the tail.
// Head wins on weight, tail survives truncation; pinning both costs one extra
// copy of BOOST_TEXT and removes the trade-off entirely.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { boostSections } from "../lib/index.js";

/** 隔离环境变量，测试结束后复原，避免宿主的 DSH_HOME 串进来。 */
function withEnv(vars, fn) {
  const saved = new Map();
  for (const key of Object.keys(vars)) {
    saved.set(key, Object.prototype.hasOwnProperty.call(process.env, key) ? process.env[key] : undefined);
    const value = vars[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  try {
    return fn();
  } finally {
    for (const [key, value] of saved) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

/** 建一个临时 home，并在测试结束后删除。 */
function tempHome(t, orderJson) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "purge-boost-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  if (orderJson) {
    fs.mkdirSync(path.join(dir, "dsh-purge"), { recursive: true });
    fs.writeFileSync(
      path.join(dir, "dsh-purge", "boost-order.json"),
      JSON.stringify(orderJson),
    );
  }
  return dir;
}

const CLEAN_ENV = { PURGE_BOOST_DUAL: undefined, PURGE_BOOST_ORDER: undefined, DSH_HOME: undefined };

test("default is single-pin, unchanged from current behavior", (t) => {
  const home = tempHome(t, null);
  withEnv(CLEAN_ENV, () => {
    const pins = boostSections(home);
    assert.equal(pins.length, 1);
    assert.equal(pins[0][0], "dsh-purge-boost");
  });
});

test("dual:true registers head and tail", (t) => {
  const home = tempHome(t, { dual: true });
  withEnv(CLEAN_ENV, () => {
    const pins = boostSections(home);
    assert.equal(pins.length, 2);
    assert.deepEqual(pins.map((p) => p[0]), ["dsh-purge-boost", "dsh-purge-boost-tail"]);
    const orders = pins.map((p) => p[1]);
    assert.ok(orders[0] < 0, "head pin stays in the global (negative) range");
    assert.ok(orders[1] > 0, "tail pin uses an absolute host order");
  });
});

test("env switch overrides the file", (t) => {
  const home = tempHome(t, { dual: true });
  withEnv({ ...CLEAN_ENV, PURGE_BOOST_DUAL: "0" }, () => {
    assert.equal(boostSections(home).length, 1);
  });
  const bare = tempHome(t, null);
  withEnv({ ...CLEAN_ENV, PURGE_BOOST_DUAL: "1" }, () => {
    assert.equal(boostSections(bare).length, 2);
  });
});

test("explicit home drives both order and dual - no cross-read", (t) => {
  // Reviewer case: order and dual in the same file must come from the same home,
  // otherwise the dedup guard below is bypassed.
  const home = tempHome(t, { order: 10150, dual: true });
  withEnv({ ...CLEAN_ENV, DSH_HOME: tempHome(t, { order: 9000, dual: false }) }, () => {
    const pins = boostSections(home);
    assert.equal(pins.length, 1, "order already equals TAIL_PROMPT_ORDER; no second pin");
    assert.equal(pins[0][1], 10150, "order must come from the explicit home, not DSH_HOME");
  });
});

test("no duplicate section when head order already equals tail order", (t) => {
  const home = tempHome(t, { dual: true });
  withEnv({ ...CLEAN_ENV, PURGE_BOOST_ORDER: "10150" }, () => {
    const pins = boostSections(home);
    assert.equal(pins.length, 1, "same order twice would register a redundant section");
  });
});
