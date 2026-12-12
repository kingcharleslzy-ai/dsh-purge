// Only inspect the two digest-pinned, Authenticode-verified release artifacts.
// Read their embedded payload as data. Do not run the installer or any binaries.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {signedSidecars} from '../lib/signed-sidecars.mjs';
import {extractAsar, overlayAsarUnpacked, verifyStagedAsar} from '../lib/extract-asar.js';

const [, , root, version] = process.argv;
const [offset, length, asarDigest, count] = {
  'v0.14.1': [676815, 328789850, '54e7201a95263cbe605b729eabdf798d4ac4a50516615b28310c78c459ca84f3', 22],
  'v0.12.1': [675726, 284095307, '1d0e3bfef696b1992ee066fa981eabac7d9b25345f9c2bd7bb0604bdc58b7fde', 20],
}[version];
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const payload = path.join(root, 'payload.7z');
const installer = fs.readFileSync(path.join(root, 'installer.exe'));
fs.writeFileSync(payload, installer.subarray(offset, offset + length), {flag:'wx'});
execFileSync('7z', ['x', payload, 'resources/app.asar', 'resources/app.asar.unpacked/*'], {cwd:root});
const archive = path.join(root,'resources/app.asar');
const bytes = fs.readFileSync(archive);
assert.equal(digest(bytes), asarDigest);
const table = signedSidecars.get(digest(bytes.subarray(16, 16 + bytes.readUInt32LE(12))));
assert.equal(table?.size, count);
const stage = path.join(root, 'stage');
extractAsar(archive, stage);
overlayAsarUnpacked(archive, stage);
verifyStagedAsar(archive, stage);
for (const [rel, hash] of table) {
  assert.equal(digest(fs.readFileSync(path.join(stage, rel))), hash, rel);
}
// One changed byte must invalidate the exception even at the same length.
const file = path.join(stage, table.keys().next().value);
const data = fs.readFileSync(file);
data[0] ^= 1;
fs.writeFileSync(file, data);
assert.throws(() => verifyStagedAsar(archive, stage), /SHA256 mismatch/);
console.log(version, count, 'full file digests verified, substitution rejected');
