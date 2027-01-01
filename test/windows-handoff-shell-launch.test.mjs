// The unbuilt-source Windows launcher: the broker must run on a shell WMI can
// actually start on this host, its command line must be parsed by cmd.exe, and
// the .NET Framework helper must still run on Windows PowerShell 5.1.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { EventEmitter } from 'node:events';
import { spawn } from 'node:child_process';
import { setTimeout as wait } from 'node:timers/promises';
import {
  scheduleWindowsAsarHandoff as schedule,
  readWindowsAsarHandoff,
  resolvePowerShellCli,
} from '../lib/windows-asar-handoff.js';

const win = process.platform === 'win32';
const scheduleSource = (target, io) => schedule(target, { selectWorker: () => null, ...io });

function fixture() {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'purge-shell 中文 ')));
  fs.mkdirSync(path.join(root, 'app'));
  fs.writeFileSync(path.join(root, 'app/package.json'), '{}');
  const asar = path.join(root, 'app.asar');
  fs.writeFileSync(asar, 'original archive');
  return { root, asar };
}

function fakeShell(file) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, 'fixture');
  return file;
}

function fakeEnv(local, programFiles = '') {
  return { LOCALAPPDATA: local, ProgramFiles: programFiles, DSH_PURGE_POWERSHELL: '' };
}

test('shell resolution: explicit override wins, then newest PowerShell 7 install, then powershell.exe', t => {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'purge-shell-pick-')));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const explicit = fakeShell(path.join(root, 'explicit/pwsh.exe'));
  const devtools = path.join(root, 'local/Programs/DevTools');
  const older = fakeShell(path.join(devtools, 'PowerShell-7.4.1/pwsh.exe'));
  const newer = fakeShell(path.join(devtools, 'PowerShell-7.6.4/pwsh.exe'));
  const store = fakeShell(path.join(root, 'local/Microsoft/WindowsApps/pwsh.exe'));
  const programFiles = fakeShell(path.join(root, 'pf/PowerShell/7/pwsh.exe'));

  assert.equal(resolvePowerShellCli({ ...fakeEnv(root + '/local', root + '/pf'), DSH_PURGE_POWERSHELL: explicit }), explicit);
  assert.equal(resolvePowerShellCli(fakeEnv(root + '/local', root + '/pf')), newer);
  assert.ok(fs.existsSync(older));
  fs.rmSync(devtools, { recursive: true, force: true });
  assert.equal(resolvePowerShellCli(fakeEnv(root + '/local', root + '/pf')), store);
  fs.rmSync(path.join(root, 'local/Microsoft'), { recursive: true, force: true });
  assert.equal(resolvePowerShellCli(fakeEnv(root + '/local', root + '/pf')), programFiles);
  fs.rmSync(path.join(root, 'pf'), { recursive: true, force: true });
  assert.equal(resolvePowerShellCli(fakeEnv(root + '/local', root + '/pf')), 'powershell.exe');
});

test('broker runs on the resolved shell and WMI gets a cmd-wrapped command line', () => {
  const f = fixture();
  const shell = resolvePowerShellCli();
  const child = new EventEmitter();
  child.unref = () => {};
  let command, args;
  try {
    scheduleSource({ exe: 'test.exe', asar: f.asar }, { spawn(cmd, argv) { command = cmd; args = argv; return child; } });
  } finally {
    fs.rmSync(f.root, { recursive: true, force: true });
  }
  assert.equal(command, shell, 'the broker must start on the shell chosen for this host');
  const s = Buffer.from(args.at(-1), 'base64').toString('utf16le');
  if (process.platform === 'win32' && !/^powershell\.exe$/i.test(path.basename(shell))) {
    assert.ok(s.includes('cmd.exe /d /s /c '), 'WMI must go through cmd.exe so argv is parsed');
    const create = /[.]Create[(]'((?:[^']|'')*)',[$]env:TEMP,[$]startup[)]/.exec(s);
    assert.ok(create, 'WMI Create must embed a PowerShell single-quoted literal');
    const commandLine = create[1].replaceAll("''", "'");
    assert.ok(commandLine.includes(`"${shell}"`), 'the resolved shell path is quoted for cmd');
    // The helper itself stays on Windows PowerShell 5.1 (C# Add-Type is .NET Framework only).
    assert.ok(s.includes('WindowsPowerShell'), 'the .NET Framework helper is launched on Windows PowerShell');
  } else {
    assert.ok(!s.includes(`('" + $exe + '" ' + $argsText)`), 'flags must not be concatenated into one literal argument');
  }
});

test('real Windows: WMI-routed source broker acknowledges, waits for the host to quit, then swaps', { skip: !win }, async t => {
  const f = fixture();
  const exe = path.join(f.root, 'holder.exe');
  fs.copyFileSync(process.execPath, exe);
  const ready = path.join(f.root, 'holder-ready');
  const holder = spawn(exe, ['-e', "require('node:fs').writeFileSync(process.argv[1],'ready');setInterval(()=>{},1000)", ready], { stdio: 'ignore' });
  t.after(() => { try { holder.kill(); } catch {} });
  while (!fs.existsSync(ready)) await wait(50);
  const original = fs.readFileSync(f.asar);
  let helperPid;
  scheduleSource({ exe, asar: f.asar }, {
    spawn(command, args, options) {
      const i = args.indexOf('-EncodedCommand') + 1;
      let script = Buffer.from(args[i], 'base64').toString('utf16le');
      const probe = '$inJob=[PurgeJob]::Membership([Diagnostics.Process]::GetCurrentProcess().Handle)';
      assert.ok(script.includes(probe), 'broker must decide membership through IsProcessInJob');
      script = script.replace(probe, '$inJob=$true');
      args[i] = Buffer.from(script, 'utf16le').toString('base64');
      return spawn(command, args, options);
    },
  });
  const statePath = f.asar + '.purge-handoff.json';
  let state;
  for (let i = 0; i < 150; i++) {
    await wait(200);
    state = readWindowsAsarHandoff(f.asar);
    if (state?.phase === 'waiting_for_quit' || state?.phase === 'failed') break;
  }
  assert.equal(state?.phase, 'waiting_for_quit', JSON.stringify(state));
  const log = fs.readFileSync(statePath + '.broker.log', 'utf8');
  assert.match(log, /WMI\.Create return=0 child_pid=[1-9]\d*/, 'the helper must be created through WMI');
  assert.doesNotMatch(log, /exited before acknowledging startup/);
  assert.equal(fs.readFileSync(f.asar).equals(original), true, 'archive stays in place until the host quits');
  helperPid = state.pid;
  holder.kill();
  for (let i = 0; i < 150 && readWindowsAsarHandoff(f.asar)?.phase !== 'complete'; i++) await wait(200);
  state = readWindowsAsarHandoff(f.asar);
  assert.equal(state.phase, 'complete', JSON.stringify(state));
  assert.equal(fs.existsSync(f.asar), false);
  const helperLog = fs.readFileSync(statePath + '.log', 'utf8');
  assert.match(helperLog, /waiting_for_quit/);
  assert.doesNotMatch(helperLog, /failed_to_save_failure/);
  assert.equal(fs.readFileSync(state.backup).equals(original), true, 'backup is byte-identical to the sealed archive');
  try { process.kill(helperPid, 0); process.kill(helperPid); } catch {}
});
