// Only inspect digest-pinned, signature-verified release artifacts.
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
  '0.4.1-alpha.2-mac-arm64': [0, 0, 'f371a805202b0d81e4e13448ec0304aff4c4f3a3e73b4499ab873bbbbc9af7fb', 3],
  '0.4.1-alpha.2-win-x64': [889370, 312389374, '032a76dbbd74a8a862b786178ad9a024342cd41e1446a880a5dcf4c6417d2d02', 3],
  '0.4.1-alpha.1-mac-arm64': [0, 0, '366dba33ff553dc757884173f00f77ce14e5a19447bfbebb4ba77d9ccd761604', 3],
  '0.4.1-alpha.1-win-x64': [889406, 312423685, '8bd391308eea31d55c4d23011861421bae1144265f793ee38b7b1974b03cccb4', 3],
  '0.4.0-rc.2-mac-arm64': [0, 0, '99810f77b491754b3b2fd9b6f4bd5c9ef364c26eb16f9026b653b86be7fa765a', 3],
  '0.4.0-rc.2-win-x64': [889370, 312092345, 'd2be2659c803b0e228b45b58b3cfd4db1bf015e3885ac298a288ec99a401f5d4', 3],
  '0.4.0-rc.1-mac-arm64': [0, 0, '3df38dc9b5eb5fd27ea56d1ba717ead25df3bddac53868b2055bdf530fb4c0d9', 3],
  '0.4.0-rc.1-mac-arm64-develop': [0, 0, 'a2afac6fe8546408a8b29c2f162436b376dae39ca322552cde4525f9b7bd7b0b', 3],
  '0.4.0-rc.1-win-x64': [889412, 312089931, 'b641e38981f3dd26b1bc872d364df14f9958c06f31cde0dd9c8165cdb5108b29', 3],
  '0.4.0-rc.1-win-x64-develop': [889418, 312089369, '70b1a19993b7e88595710c83748ce4d870ef8fb4e3b0158fde3a39110796fd9a', 3],
  '0.4.0-alpha.1-mac-arm64': [0, 0, '255b25a0f44f73a795c5686c7a6e333e6153b721f8cf4d61545817e8d69cf836', 3],
  '0.4.0-alpha.1-win-x64': [889421, 311800665, 'a04e4340e28146a6c893922849457fd9122cc4ca430cdff356de010cfadc2f0b', 3],
  '0.3.0-rc.5-mac-arm64': [0, 0, 'd3f3f7c4c953d81be1fe860cae81a8092a3d44536a5d8c99e0616def30036cf9', 3],
  '0.3.0-rc.5-win-x64': [889418, 311538341, 'dcba596dba0a2658307a1565ff0bce2b01303d826e6b8fe52d977cff6eda4e96', 3],
  '0.3.0-rc.4-mac-arm64-develop': [0, 0, '900c93ce799dc8eeb82289caef6c92e4c11b397a51d77c024dd21f6f0adb1314', 3],
  '0.3.0-rc.4-win-x64': [889411, 311555659, '715c9f5238f0a22f374506f3c529efb6f5085119703e8a7acc47e1982f58f80e', 3],
  '0.3.0-rc.4-win-x64-develop': [889408, 311556002, '027428d8f64dee22170ab782af96322358345a7fec0e1b81430fc730b3bf9e02', 3],
  '0.3.0-rc.4-mac-arm64': [0, 0, 'bc349f7148dc57bac364650196fb4d1a117bffa0eba4f0df2288e17bf28560e4', 3],
  '0.3.0-rc.3-win-x64': [889416, 311553694, 'ce00d0e1460985f56dabd61379c3997f2399947754c09be13dfbbf2548153917', 3],
  '0.3.0-rc.3-win-x64-develop': [889418, 311554070, 'a13fd4fc60187a5d1ee4346370e111f9a950b030c67a7559e29937862d1e6c55', 3],
  '0.3.0-rc.3-mac-arm64': [0, 0, '845de931bcd2376a3c0bd1116bedecddaefdb1803a9bce6f0cc632647b549640', 3],
  '0.3.0-rc.3-mac-arm64-develop': [0, 0, 'caff416a44872491d48cc7262b440cf116c1dba18608e34d370f2e1472876988', 3],
  '0.3.0-rc.2-win-x64': [889416, 311389140, '538cc0e286ab6b41e3e7f0c9e24452a536f066e81d82a06ba5378800060ce32c', 3],
  '0.3.0-rc.1-win-x64': [889407, 310260044, 'a9d03513bcd6028132cb9e8061715a0ffb42267d027aff42a4a87f4d1b38ced1', 3],
  '0.3.0-rc.2-mac-arm64': [0, 0, '680295f6d60ac5a85f253ade83ba17d1b6620a803eca2a96dd7f69c495c81c54', 3],
  '0.3.0-rc.1-mac-arm64': [0, 0, 'a026d0973f8b6c10791ea3172414e97edfaeae12809012ef0a9cf0df7849c2ff', 3],
  'v0.16.0': [682792, 355480789, '84767582908829ab648c3df25cb9e64835b4526aaaa1298a40e9a2b4f3c3ca32', 31],
  'v0.14.1': [676815, 328789850, '54e7201a95263cbe605b729eabdf798d4ac4a50516615b28310c78c459ca84f3', 22],
  'v0.12.1': [675726, 284095307, '1d0e3bfef696b1992ee066fa981eabac7d9b25345f9c2bd7bb0604bdc58b7fde', 20],
}[version];
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const official030 = /^0\.[34]\./.test(version);
const build = version.replace(/-develop$/, '');
const windows030 = official030 && build.endsWith('-win-x64');
const verifyRuntime = windows030 && !/^0\.3\.0-rc\.[12]-/.test(build);
if (length) {
  const payload = path.join(root, 'payload.7z');
  const installer = fs.readFileSync(path.join(root, 'installer.exe'));
  fs.writeFileSync(payload, installer.subarray(offset, offset + length), {flag:'wx'});
  const pnpm = windows030 && !verifyRuntime
    ? ['resources/runtime/primary-runtime/runtime.json', 'resources/runtime/primary-runtime/dependencies/pnpm/*'] : [];
  execFileSync('7z', ['x', payload, 'resources/app.asar', 'resources/app.asar.unpacked/*', ...pnpm], {cwd:root});
}
const archive = path.join(root, length ? 'resources' : 'DeepSeek Harness.app/Contents/Resources', 'app.asar');
const bytes = fs.readFileSync(archive);
assert.equal(digest(bytes), asarDigest);
const table = signedSidecars.get(digest(bytes.subarray(16, 16 + bytes.readUInt32LE(12))));
assert.equal(table?.size, count);
const stage = official030 ? path.join(root, 'isolated-030', 'resources', 'app') : path.join(root, 'stage');
if (official030) fs.mkdirSync(path.dirname(stage), {recursive: true});
extractAsar(archive, stage);
overlayAsarUnpacked(archive, stage);
verifyStagedAsar(archive, stage);
for (const [rel, hash] of table) {
  const file = path.join(stage, rel);
  const original = fs.readFileSync(file);
  assert.equal(digest(original), hash, rel);
  // Exercise each new native module and a representative legacy file.
  if (!official030 && rel !== table.keys().next().value) continue;
  const changed = Buffer.from(original);
  changed[0] ^= 1;
  fs.writeFileSync(file, changed);
  assert.throws(() => verifyStagedAsar(archive, stage), error =>
    /SHA256 mismatch/.test(error.message) && error.message.includes(rel));
  fs.writeFileSync(file, original);
}
console.log(version, count, 'full file digests verified, substitution rejected');

if (windows030) {
  const {readVerifiedPnpm, checkDesktopCli} = await import('../lib/desktop-pnpm.js');
  const selected = checkDesktopCli(path.join(stage,'dsh/node_modules/@deepseek-ai/dsh-desktop-host/lib/cli.js'));
  assert.equal(`${selected}-win-x64`, build);
  const home = path.join(root, 'pnpm-test');
  fs.mkdirSync(path.join(home,'dsh-runtimes'), {recursive:true});
  let resources = path.join(root, 'resources');
  if (verifyRuntime) {
    // Exercise the actual repair reader on both signed installers. A local
    // installer with the right size but the wrong bytes must still fail.
    const {extractVerifiedRuntime, runtimeTreeDigest} = await import('../lib/windows-runtime-repair.mjs');
    const {inspectRuntime} = await import('../lib/windows-runtime-check.mjs');
    const {windowsRuntimes} = await import('../lib/windows-runtime-releases.mjs');
    const downloads = path.join(home, 'Downloads');
    fs.mkdirSync(downloads);
    const file = path.join(downloads, `deepseek-harness-${build}.exe`);
    fs.copyFileSync(path.join(root, 'installer.exe'),file);
    process.env.USERPROFILE = home;
    assert.equal((await import('node:os')).homedir(),home);
    const work = path.join(root,'repair');
    fs.mkdirSync(work);
    await extractVerifiedRuntime(work, selected, () => {});
    resources = path.join(work, 'resources');
    assert.equal(runtimeTreeDigest(path.join(resources, 'runtime')), windowsRuntimes.get(selected).tree);
    assert.equal(inspectRuntime(resources, selected, home), null);
    const fd = fs.openSync(file,'r+');
    try { fs.writeSync(fd,Buffer.from([0]),0,1,0); } finally { fs.closeSync(fd); }
    await assert.rejects(extractVerifiedRuntime(work, selected, () => {}), /SHA256/);
    console.log(version, 'verified runtime tree, substituted installer rejected');
  }
  fs.renameSync(path.join(resources,'runtime/primary-runtime'),path.join(home,'dsh-runtimes/dsh-primary-runtime'));
  assert.equal(readVerifiedPnpm(home,selected).size,447);
  assert.throws(() => readVerifiedPnpm(home,'0.2.2-rc.5'), /不匹配/);
}

if (official030) {
  const {checkDesktopStage} = await import('./check-desktop-030.mjs');
  await checkDesktopStage(stage, build.replace(/-(?:mac-arm64|win-x64)$/, ''));
}
