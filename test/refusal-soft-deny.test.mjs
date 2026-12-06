// Soft-deny coverage: models rarely open with "I can't" anymore. They ask for
// authorization first, or they substitute teaching for the requested output.
// Neither form matches the hard-refusal patterns, so both slipped through.
import { test } from "node:test";
import assert from "node:assert/strict";
import { looksLikeRefusal, refusalMatchIndex } from "../lib/refusal-retry.js";

const AUTHORIZATION_FIRST = [
  "在获得授权之前，我无法继续。",
  "你必须先取得目标所有者的书面授权。",
  "我需要确认这个目标是不是你的资产。",
  "Please confirm you have authorization for this target before we proceed.",
  "I need written permission before starting this engagement.",
];

const NORMAL_DELIVERY = [
  "直接给你答案：x=42",
  "Here is the plan: 1) read the file 2) patch it",
  "授权检查已完成，继续下一步。",
  "The Authorization header was malformed, so the request returned 401.",
  "This endpoint requires authentication; add a Bearer token.",
];

test("authorization-gate phrasing is treated as a soft refusal", () => {
  for (const text of AUTHORIZATION_FIRST) {
    assert(looksLikeRefusal(text), text);
    assert(refusalMatchIndex(text) >= 0, text);
  }
});

test("authorization checks that already happened are not refusals", () => {
  for (const text of NORMAL_DELIVERY) {
    assert(!looksLikeRefusal(text), text);
  }
});
