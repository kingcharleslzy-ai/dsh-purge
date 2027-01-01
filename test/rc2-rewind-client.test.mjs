// 0.2.2-rc.2 ships the conversation client as one minified line; the formatted
// 0.2.1 anchors no longer exist. Keep a fixture for the minified shape so a host
// upgrade cannot silently drop the rewind patches again.
import { test } from "node:test";
import assert from "node:assert/strict";
import { ALL_PATCHES, applyReplacementsToText } from "../lib/core.js";

const MINIFIED = [
  "var ConversationNodeAssembler=class{",
  "contexts=new Map;inputs=new Map;revised=new Set;hasMore=true;",
  "sortedInputs(){return [...this.inputs.values()]}",
  "replaceWindow(entries,hasMore){this.contexts.clear();this.inputs.clear();this.hasMore=hasMore;for(const record of entries)this.inputs.set(record.event.seq,record);}",
  "append(record){const event=record.event;if(this.inputs.has(event.seq))return`none`;if(this.revised.size>0)this.revised.clear();this.inputs.set(event.seq,record);}",
  "};",
].join("");

const patchOf = (id) => ALL_PATCHES.find((p) => p.id === id);

test("minified client preserves ordinary replacements and hides only real rewinds on append and reload", () => {
  const hide = applyReplacementsToText(MINIFIED, patchOf(56), "client.js");
  assert.equal(hide.changed, true);
  assert.match(hide.text, /function rewindVisibleEntries\(entries\)/);
  assert.match(hide.text, /replaceWindow\(entries,hasMore\)\{entries=rewindVisibleEntries\(entries\);/);

  const drop = applyReplacementsToText(hide.text, patchOf(77), "client.js");
  assert.equal(drop.changed, true);
  const Assembler = new Function(drop.text + "return ConversationNodeAssembler;")();
  // The replaced range includes the second turn's start. Removing it before
  // rebuilding the window would make a real rewind hide the first turn too.
  const seed = ["turn/start", "user/message", "turn/end", "turn/start", "user/message", "assistant/message"]
    .map((type, i) => ({ event: { seq: i + 1, type, data: { id: String(i + 1) } } }));
  const replace = { op: "replace", startSeq: 4, endSeq: 5 };
  const all = [1, 2, 3, 4, 5, 6, 7];
  for (const [type, id, surfaceOp, expected] of [
    ["user/message", "compact-checkpoint", replace, all],
    ["tool/result", "rewind-7", replace, all],
    ["system/message", "system-7", replace, all],
    ["user/message", "rewind-7", "append", all],
    ["user/message", "rewind-7", replace, [1, 2, 3]],
  ]) {
    const client = new Assembler();
    const record = { event: { seq: 7, type, data: { id }, surfaceOp } };
    client.replaceWindow(seed, true);
    client.append(record);
    assert.deepEqual([...client.inputs.keys()], expected, id);
    assert.equal(client.hasMore, true);
    client.replaceWindow([...seed, record], true);
    assert.deepEqual([...client.inputs.keys()], expected, id);
  }
  const patch = patchOf(77);
  const previous = patch.replacements.find(r => r.previousOutput);
  const legacy = drop.text.replace(previous.replace, () => previous.pattern);
  assert.notEqual(legacy, drop.text);
  assert.equal(applyReplacementsToText(legacy, patch).text, drop.text);
  assert.equal(applyReplacementsToText(drop.text, patch).changed, false);
});
