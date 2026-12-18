// The WMI launch path on Windows: the broker may only receive one raw command
// line, so the shell that runs the helper must be chosen for that path and the
// arguments must arrive as argv, not as one quoted literal.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { EventEmitter } from 'node:events';
import { spawn } from 'node:child_process';
import { setTimeout as wait } from 'node:timers/promises';
import {
  scheduleWindowsAsarHandoff,
  readWindowsAsarHandoff,
  resolvePowerShellCli,
} from '../lib/windows-asar-handoff.js';

const win = process.platform === 'win32';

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
  // No PowerShell 7 under DevTools: the Store alias is next, then Program Files.
  fs.rmSync(path.join(devtools), { recursive: true, force: true });
  assert.equal(resolvePowerShellCli(fakeEnv(root + '/local', root + '/pf')), store);
  fs.rmSync(path.join(root, 'local/Microsoft'), { recursive: true, force: true });
  assert.equal(resolvePowerShellCli(fakeEnv(root + '/local', root + '/pf')), programFiles);
  fs.rmSync(path.join(root, 'pf'), { recursive: true, force: true });
  assert.equal(resolvePowerShellCli(fakeEnv(root + '/local', root + '/pf')), 'powershell.exe');
});

test('broker and helper run on the resolved shell, and WMI gets a cmd-wrapped command line', () => {
  const f = fixture();
  const shell = resolvePowerShellCli();
  const child = new EventEmitter();
  child.unref = () => {};
  let command, args;
  try {
    scheduleWindowsAsarHandoff({ exe: 'test.exe', asar: f.asar }, {
      spawn(cmd, argv) { command = cmd; args = argv; return child; },
    });
  } finally {
    fs.rmSync(f.root, { recursive: true, force: true });
  }
  assert.equal(command, shell, 'the broker must start on the shell chosen for this host');
  const s = Buffer.from(args.at(-1), 'base64').toString('utf16le');
  assert.ok(s.includes(`$exe='${shell.replaceAll("'", "''")}'`), 'helper path is embedded as a PowerShell literal');
  assert.ok(s.includes("cmd.exe /d /s /c "), 'WMI must go through cmd.exe so the arguments are parsed as argv');
  // The old shape handed the flags to powershell.exe as one single-quoted literal.
  // cmd.exe must receive one quoted command line whose executable path is
  // itself quoted, so a path with spaces survives the /c quote stripping.
  const create = /[.]Create[(]'((?:[^']|'')*)',[$]env:TEMP,[$]startup[)]/.exec(s);
  assert.ok(create, 'WMI Create must embed a PowerShell single-quoted literal');
  const commandLine = create[1].replaceAll("''", "'");
  assert.ok(commandLine.startsWith('cmd.exe /d /s /c '), commandLine);
  assert.ok(commandLine.includes(`"${shell}"`), 'the resolved shell path is quoted for cmd');
});

test('real Windows: WMI-routed broker acknowledges, waits for the host to quit, then swaps with hash intact', {
  skip: !win,
}, async t => {
  const f = fixture();
  const exe = path.join(f.root, 'holder.exe');
  fs.copyFileSync(process.execPath, exe);
  const ready = path.join(f.root, 'holder-ready');
  const holder = spawn(exe, ['-e', "require('node:fs').writeFileSync(process.argv[1],'ready');setInterval(()=>{},1000)", ready], { stdio: 'ignore' });
  t.after(() => { try { holder.kill(); } catch {} });
  while (!fs.existsSync(ready)) await wait(50);
  const original = fs.readFileSync(f.asar);
  let helperPid;
  scheduleWindowsAsarHandoff({ exe, asar: f.asar }, {
    spawn(command, args, options) {
      // Exercise the job-bound branch on a host where the test runner is not
      // inside a Job Object: force membership, keep every other instruction.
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
  const logPath = statePath + '.broker.log';
  let state;
  for (let i = 0; i < 150; i++) {
    await wait(200);
    state = readWindowsAsarHandoff(f.asar);
    if (state?.phase === 'waiting_for_quit' || state?.phase === 'failed') break;
  }
  assert.equal(state?.phase, 'waiting_for_quit', JSON.stringify(state));
  const log = fs.readFileSync(logPath, 'utf8');
  assert.match(log, /WMI\.Create return=0 child_pid=[1-9]\d*/, 'the helper must be created through WMI');
  assert.doesNotMatch(log, /exited before acknowledging startup/);
  assert.equal(fs.readFileSync(f.asar).equals(original), true, 'archive stays in place until the host quits');
  helperPid = state.pid;
  holder.kill();
  for (let i = 0; i < 150 && readWindowsAsarHandoff(f.asar)?.phase !== 'complete'; i++) await wait(200);
  state = readWindowsAsarHandoff(f.asar);
  assert.equal(state.phase, 'complete', JSON.stringify(state));
  assert.equal(fs.existsSync(f.asar), false);
  assert.equal(fs.existsSync(statePath + '.log'), true);
  const helperLog = fs.readFileSync(statePath + '.log', 'utf8');
  assert.match(helperLog, /ready/);
  assert.doesNotMatch(helperLog, /failed_to_save_failure/);
  assert.equal(fs.readFileSync(state.backup).equals(original), true, 'backup is byte-identical to the sealed archive');
  try { process.kill(helperPid, 0); process.kill(helperPid); } catch {}
});
