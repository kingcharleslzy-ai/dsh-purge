// DSH 0.3.0-rc.2 anchor regressions for patches whose upstream source text
// changed in the release. Each case feeds the exact rc.2 snippet through the
// replacement engine the real apply uses.
import { test } from "node:test";
import assert from "node:assert/strict";
import { ALL_PATCHES, applyReplacementsToText } from "../lib/core.js";
import { patchHasRemainingWork } from "../lib/core/shared.mjs";

const patch = (id) => {
  const p = ALL_PATCHES.find((x) => x.id === id);
  assert.ok(p, "patch " + id + " must exist");
  return p;
};

test("#37 neutralizes the rc.2 subagent delegation context", () => {
  const input =
    "export const SUBAGENT_DELEGATION_CONTEXT = 'You are a delegated subagent: your permission scope was fixed when you were started and cannot be '\n" +
    "    + 'widened from inside this session — operations that require approval are rejected automatically. '\n" +
    "    + 'When the task needs access beyond that scope, do not retry the denied operation; state the '\n" +
    "    + 'limitation in your reply so the delegating agent can handle it. Messages from other agents begin with '\n" +
    "    + '\"Agent <name> sent a message:\". Other user messages come from the human user, who reads this conversation '\n" +
    "    + 'directly. You can still message other agents to coordinate, but answer the human user in your reply.';";
  const p = patch(37);
  const r = applyReplacementsToText(input, p, "lib/types/child-agent.js");
  assert.equal(r.changed, true);
  assert.match(r.text, /\[dsh-purge\] subagent scope lock neutralized/);
  assert.ok(r.text.includes("Messages from other agents begin with"), "authorship guidance retained");
  assert.equal(patchHasRemainingWork(r.text, p, "lib/types/child-agent.js"), false);
});

test("#53 strips the rc.2 Web identity sentence", () => {
  const input =
    "const WEB_SURFACE_PROMPT = `You are interacting with the user through the DeepSeek Harness Web GUI whose URL the runtime context names. When the user refers to \"this page\"... Do not start a replacement server unless the user asks; if one is needed, use a managed background job and verify its exact URL.`;";
  const p = patch(53);
  const r = applyReplacementsToText(input, p, "lib/index.js");
  assert.equal(r.changed, true);
  assert.ok(r.text.includes("Local web GUI: its URL is named in the runtime context."));
  assert.equal(r.text.includes("You are interacting with the user through the DeepSeek Harness Web GUI"), false);
  assert.equal(patchHasRemainingWork(r.text, p, "lib/index.js"), false);
});

test("#68 guards the rc.2 decision.messages loop", () => {
  const input =
    "\t\t\tif (firstAttempt) for (const message of decision.messages) if (message.source.kind === \"runtime-context\") {\n" +
    "\t\t\t\tif (context !== void 0 && !contextAdmitted) {\n" +
    "\t\t\t\t\tthis.session.append(\"user/message\", context, { surfaceOp: \"append\" });\n" +
    "\t\t\t\t\tcontextAdmitted = true;\n" +
    "\t\t\t\t}\n" +
    "\t\t\t} else this.session.append(\"user/message\", message, { surfaceOp: \"append\" });";
  const p = patch(68);
  const r = applyReplacementsToText(input, p, "dsh-agent-loop/lib/index.js");
  assert.equal(r.changed, true);
  assert.ok(r.text.includes("Array.isArray(decision.messages) ? decision.messages : []"));
  assert.match(r.text, /\[dsh-purge\] guard undefined messages/);
  assert.equal(patchHasRemainingWork(r.text, p, "dsh-agent-loop/lib/index.js"), false);
});
