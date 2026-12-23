import { test } from "node:test";
import assert from "node:assert/strict";
import { categoryCounts } from "../src/shared/category-counts.js";

const office = { code: "office", n: 2 };
const empty = { code: "finance", n: 0 };
const files = (total, ...values) =>
  categoryCounts({
    total,
    byCategory: values.map((n) => ({ code: office.code, n })),
  });

test("a category cannot exceed the number of files, even for an empty source", () => {
  for (const result of [files(0, 4), files(3, 5)]) {
    assert.equal(result.conflict, true);
    assert.equal(result.localCount(office), null);
    assert.equal(result.catShown(office), "库 2");
    assert.equal(result.catShown({ ...office, n: 0 }), "—");
  }
});

test("conflicting duplicates do not overwrite one another or affect valid rows", () => {
  const result = categoryCounts({
    total: 10,
    byCategory: [office, { ...office, n: 3 }, office, empty],
  });
  assert.equal(result.conflict, true);
  assert.equal(result.catShown(office), "库 2");
  assert.equal(result.catShown(empty), "0");
});

test("matching duplicates count once and a category can equal the total", () => {
  const result = files(3, 3, 3);
  assert.equal(result.conflict, false);
  assert.equal(result.catShown(office), "5");
});

test("missing, invalid and confirmed zero counts remain distinct", () => {
  assert.equal(files(0).catShown(empty), "0");
  assert.equal(files(3).catShown(empty), "—");
  assert.equal(files(3, 0).catShown(office), "2");
  for (const n of [-1, 1.5, "2", null]) {
    assert.equal(files(3, n).catShown(office), "库 2");
  }
  assert.equal(files(undefined, 3).catShown(office), "5");
});
