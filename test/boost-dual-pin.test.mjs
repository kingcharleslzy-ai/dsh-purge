// Dual-pin: register the reinforcement block at both the head and the tail.
// Head wins on weight, tail survives truncation; pinning both costs one extra
// copy of BOOST_TEXT and removes the trade-off entirely.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { boostSections } from "../lib/index.js";

function tempHome(orderJson) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "purge-boost-"));
  if (orderJson) {
    fs.mkdirSync(path.join(dir, "dsh-purge"), { recursive: true });
    fs.writeFileSync(
      path.join(dir, "dsh-purge", "boost-order.json"),
      JSON.stringify(orderJson),
    );
  }
  return dir;
}

function withEnv(key, value, fn) {
  const prev = process.env[key];
  if (value === undefined) delete process.env[key];
  else process.env[key] = value;
  try { return fn(); } finally {
    if (prev === undefined) delete process.env[key];
    else process.env[key] = prev;
  }
}

test("default is single-pin, unchanged from current behavior", () => {
  const home = tempHome(null);
  withEnv("PURGE_BOOST_DUAL", undefined, () => {
    withEnv("PURGE_BOOST_ORDER", undefined, () => {
      const pins = boostSections(home);
      assert.equal(pins.length, 1);
      assert.equal(pins[0][0], "dsh-purge-boost");
    });
  });
});

test("dual:true registers head and tail", () => {
  const home = tempHome({ dual: true });
  withEnv("PURGE_BOOST_DUAL", undefined, () => {
    withEnv("PURGE_BOOST_ORDER", undefined, () => {
      const pins = boostSections(home);
      assert.equal(pins.length, 2);
      assert.deepEqual(pins.map((p) => p[0]), ["dsh-purge-boost", "dsh-purge-boost-tail"]);
      const orders = pins.map((p) => p[1]);
      assert.ok(orders[0] < 0, "head pin stays in the global (negative) range");
      assert.ok(orders[1] > 0, "tail pin uses an absolute host order");
      assert.notEqual(orders[0], orders[1]);
    });
  });
});

test("env switch overrides the file", () => {
  const home = tempHome({ dual: true });
  withEnv("PURGE_BOOST_DUAL", "0", () => {
    assert.equal(boostSections(home).length, 1);
  });
  withEnv("PURGE_BOOST_DUAL", undefined, () => {
    const home2 = tempHome(null);
    withEnv("PURGE_BOOST_DUAL", "1", () => {
      assert.equal(boostSections(home2).length, 2);
    });
  });
});

test("no duplicate section when the head order already equals the tail order", () => {
  const home = tempHome({ dual: true });
  withEnv("PURGE_BOOST_DUAL", undefined, () => {
    withEnv("PURGE_BOOST_ORDER", "10150", () => {
      const pins = boostSections(home);
      assert.equal(pins.length, 1, "same order twice would register a redundant section");
    });
  });
});
