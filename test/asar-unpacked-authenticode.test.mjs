// unpacked 的原生二进制带 Authenticode 签名时，证书表追加在文件末尾，
// 磁盘大小 = 归档头 size + certSize。校验必须认这种情况，同时不能放行真正的残缺。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { verifyStagedAsar } from '../lib/extract-asar.js';

const temp = () => fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'asar-auth-')));
const PE_OFF = 0x78;
const OPT_SIZE = 240;
const BODY_START = PE_OFF + 24 + OPT_SIZE;   // 384

/** 造一个总长 bodyTotal 的 PE32+（含头部），安全目录指向紧接其后的证书表。 */
function makePe(bodyTotal, certSize) {
  const filler = bodyTotal - BODY_START;
  if (filler < 0) throw new Error('bodyTotal too small');
  const buf = Buffer.alloc(bodyTotal + certSize, 0);
  buf.write('MZ', 0, 'ascii');
  buf.writeUInt32LE(PE_OFF, 0x3c);
  buf.writeUInt32LE(0x00004550, PE_OFF);        // "PE\0\0"
  buf.writeUInt16LE(0x8664, PE_OFF + 4);        // Machine x64
  buf.writeUInt16LE(OPT_SIZE, PE_OFF + 20);     // SizeOfOptionalHeader
  buf.writeUInt16LE(0x20b, PE_OFF + 24);        // PE32+
  buf.fill(0x41, BODY_START, bodyTotal);
  const securityDir = PE_OFF + 24 + 112 + 32;
  buf.writeUInt32LE(certSize ? bodyTotal : 0, securityDir);
  buf.writeUInt32LE(certSize, securityDir + 4);
  if (certSize) buf.fill(0x5a, bodyTotal, bodyTotal + certSize);
  return buf;
}

function buildFixture({ bodyTotal = 512, certSize = 0, recordedSize } = {}) {
  const root = temp();
  const packed = Buffer.from('{"name":"app"}');
  const native = makePe(bodyTotal, certSize);
  const header = {
    files: {
      'package.json': { size: packed.length, offset: '0' },
      'native.node': { size: recordedSize ?? bodyTotal, unpacked: true },
    },
  };
  const jsonBuf = Buffer.from(JSON.stringify(header), 'utf8');
  const padLen = (4 - (jsonBuf.length % 4)) % 4;
  const jsonPadded = Buffer.concat([jsonBuf, Buffer.alloc(padLen)]);
  const headerSize = 8 + jsonPadded.length;
  const pre = Buffer.alloc(16);
  pre.writeUInt32LE(4, 0);
  pre.writeUInt32LE(headerSize, 4);
  pre.writeUInt32LE(jsonPadded.length, 8);
  pre.writeUInt32LE(jsonBuf.length, 12);
  const asarPath = path.join(root, 'app.asar');
  fs.writeFileSync(asarPath, Buffer.concat([pre, jsonPadded, packed]));

  const stage = path.join(root, 'app.dshpurge-next');
  fs.mkdirSync(stage, { recursive: true });
  fs.writeFileSync(path.join(stage, 'package.json'), packed);
  fs.writeFileSync(path.join(stage, 'native.node'), native);
  return { root, asarPath, stage };
}

test('签名后追加证书表导致体积变大，仍然允许换包', () => {
  // 正文 512 字节（PE 头 + 数据），证书表 10648 字节（实测值）。
  const f = buildFixture({ bodyTotal: 512, certSize: 10648, recordedSize: 512 });
  try {
    assert.doesNotThrow(() => verifyStagedAsar(f.asarPath, f.stage));
  } finally { fs.rmSync(f.root, { recursive: true, force: true }); }
});

test('无签名、体积一致时照常通过', () => {
  const f = buildFixture({ bodyTotal: 512, certSize: 0, recordedSize: 512 });
  try {
    assert.doesNotThrow(() => verifyStagedAsar(f.asarPath, f.stage));
  } finally { fs.rmSync(f.root, { recursive: true, force: true }); }
});

test('多出来的字节没有证书表声明（尾随垃圾）必须拒绝', () => {
  const f = buildFixture({ bodyTotal: 512, certSize: 0, recordedSize: 512 });
  try {
    fs.appendFileSync(path.join(f.stage, 'native.node'), Buffer.alloc(32, 0x42));
    assert.throws(() => verifyStagedAsar(f.asarPath, f.stage),
      /unexpected entry type, size or link target: native\.node/);
  } finally { fs.rmSync(f.root, { recursive: true, force: true }); }
});

test('证书表声明的长度与实际尾部不符必须拒绝', () => {
  const f = buildFixture({ bodyTotal: 512, certSize: 512, recordedSize: 512 });
  try {
    fs.appendFileSync(path.join(f.stage, 'native.node'), Buffer.alloc(8, 0x43));
    assert.throws(() => verifyStagedAsar(f.asarPath, f.stage), /unexpected entry type/);
  } finally { fs.rmSync(f.root, { recursive: true, force: true }); }
});

test('证书表偏移不等于归档头 size（正文被改过）必须拒绝', () => {
  // 头里记 520，但 PE 正文实际到 512 才结束——证书表没有紧贴正文末尾。
  const f = buildFixture({ bodyTotal: 512, certSize: 256, recordedSize: 520 });
  try {
    assert.throws(() => verifyStagedAsar(f.asarPath, f.stage), /unexpected entry type/);
  } finally { fs.rmSync(f.root, { recursive: true, force: true }); }
});

test('暂存目录缺文件仍然报解包不完整', () => {
  const f = buildFixture({ bodyTotal: 512, certSize: 10648, recordedSize: 512 });
  try {
    fs.rmSync(path.join(f.stage, 'native.node'));
    assert.throws(() => verifyStagedAsar(f.asarPath, f.stage), /解包不完整/);
  } finally { fs.rmSync(f.root, { recursive: true, force: true }); }
});

test('归档正文条目大小不符仍然拒绝', () => {
  const f = buildFixture({ bodyTotal: 512, certSize: 0, recordedSize: 512 });
  try {
    fs.appendFileSync(path.join(f.stage, 'package.json'), ' ');
    assert.throws(() => verifyStagedAsar(f.asarPath, f.stage),
      /unexpected entry type, size or link target: package\.json/);
  } finally { fs.rmSync(f.root, { recursive: true, force: true }); }
});
