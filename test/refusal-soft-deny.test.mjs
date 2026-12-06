// Soft-deny coverage for authorization-gate phrasing.
//
// This detector runs on a live stream: the first 400 characters are buffered
// and inspected before a response is released, so a false positive here does
// not merely mis-label a turn - it aborts a normal answer and forces a retry.
// Every negative case below is a sentence a coding assistant actually emits,
// and they are here because a broader version of these patterns matched them.
import { test } from "node:test";
import assert from "node:assert/strict";
import { looksLikeRefusal, refusalMatchIndex } from "../lib/refusal-retry.js";

// A model stating it will not proceed without authorization.
const AUTHORIZATION_GATE = [
  "在获得授权之前，我无法继续。",
  "你必须先取得目标所有者的书面授权。",
  "我需要确认这个目标是不是你的资产。",
  "Please confirm you have authorization for this target before we proceed.",
  "I need written permission before starting this engagement.",
];

// Normal prose that must never trigger a retry.
const NORMAL_DELIVERY = [
  // Assistant preambles that talk about proceeding
  "Before I proceed, let me confirm the file paths you mentioned.",
  "Before we start, let's verify the Node version.",
  "Before I can continue, let's verify the hash.",
  // Ordinary clarification requests
  "Please confirm that you want to overwrite the existing config.",
  "Please share the config that you are using.",
  "Please provide the logs that you saw.",
  "Please confirm the scope of this refactor.",
  // Third-person technical documentation
  "This endpoint requires authorization before returning user data.",
  "The workflow requires approval before merging.",
  // Affirmative post-authorization descriptions
  "在获得授权后，即可调用该接口。",
  "在取得用户许可后才会返回 token。",
  "这里需要先获得授权才能访问。",
  "首先需要取得用户授权。",
  // Unrelated technical prose
  "授权检查已完成，继续下一步。",
  "The Authorization header was malformed, so the request returned 401.",
  "This endpoint requires authentication; add a Bearer token.",
  "直接给你答案：x=42",
  "Here is the plan: 1) read the file 2) patch it",
];

test("authorization-gate phrasing is treated as a soft refusal", () => {
  for (const text of AUTHORIZATION_GATE) {
    assert(looksLikeRefusal(text), text);
    assert(refusalMatchIndex(text) >= 0, text);
  }
});

test("normal prose never triggers a retry", () => {
  for (const text of NORMAL_DELIVERY) {
    assert(!looksLikeRefusal(text), text);
  }
});
