// Run on a copy of Contents/Resources from a verified DSH NEXT macOS release.
// The expected DMG SHA256 and signing Team ID are recorded in signed-sidecars.mjs.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {signedSidecars} from '../lib/signed-sidecars.mjs';
import {extractAsar, overlayAsarUnpacked, verifyStagedAsar} from '../lib/extract-asar.js';

const digest = bytes => createHash('sha256').update(bytes).digest('hex');
for (const dir of process.argv.slice(2)) {
  const archive = path.join(dir, 'app.asar');
  const bytes = fs.readFileSync(archive);
  const table = signedSidecars.get(digest(bytes.subarray(16, 16 + bytes.readUInt32LE(12))));
  assert.ok(table && [...table.keys()].some(key => key.endsWith('/bin/uv')), 'unknown NEXT release');
  const stage = fs.mkdtempSync(path.join(os.tmpdir(), 'next-verify-'));
  try {
    extractAsar(archive, stage);
    overlayAsarUnpacked(archive, stage);
    verifyStagedAsar(archive, stage);
    for (const [rel, hash] of table) {
      const file = path.join(stage, rel);
      const original = fs.readFileSync(file);
      assert.equal(digest(original), hash, rel);
      if (!/\/(uv|meshcall|CodeResources)$/.test(rel)) continue;
      const changed = Buffer.from(original);
      changed[0] ^= 1;
      fs.writeFileSync(file, changed);
      assert.throws(() => verifyStagedAsar(archive, stage), error =>
        /SHA256 mismatch/.test(error.message) && error.message.includes(rel));
      fs.writeFileSync(file, original);
    }
    verifyStagedAsar(archive, stage);
    console.log(path.basename(dir), table.size, 'full digests verified, substitution rejected');
  } finally {
    fs.rmSync(stage, {recursive:true,force:true});
  }
}
