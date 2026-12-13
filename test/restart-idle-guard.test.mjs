import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  DEFAULT_TURN_WINDOW_MS,
  deferredRestartNote,
  processStartedAt,
  restartForced,
  restartIdleCheck,
  scanBusySessions,
} from '../lib/idle-guard.js';
import {scheduleRestart} from '../lib/web.js';

function sessionsRoot(t){
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'purge-idle-guard-'));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  return root;
}

function session(root,workspace,session,{ageMs=0,name='session.v4.jsonl.zstd'}={}){
  const dir=path.join(root,workspace,session);
  fs.mkdirSync(dir,{recursive:true});
  const file=path.join(dir,name);
  fs.writeFileSync(file,'{}');
  const at=new Date(Date.now()-ageMs);
  fs.utimesSync(file,at,at);
  return file;
}

test('scanBusySessions treats a session written inside the window as an in-flight turn',(t)=>{
  const root=sessionsRoot(t);
  const fresh=session(root,'ws-a','session-1',{ageMs:1000});
  session(root,'ws-a','session-2',{ageMs:120000});

  const scan=scanBusySessions({sessionsRoot:root,windowMs:DEFAULT_TURN_WINDOW_MS});
  assert.equal(scan.busy,true);
  assert.equal(scan.evidence.length,1);
  assert.equal(scan.evidence[0].file,fresh);
  assert.equal(scan.scanned,2);
});

test('scanBusySessions ignores writes before floor so a fresh restart does not look busy',(t)=>{
  const root=sessionsRoot(t);
  session(root,'ws-a','session-1',{ageMs:1000});

  const now=Date.now();
  const scan=scanBusySessions({sessionsRoot:root,windowMs:60000,now,floor:now-500});
  assert.equal(scan.busy,false);
  assert.equal(scan.evidence.length,0);
});

test('scanBusySessions tolerates a missing sessions directory',()=>{
  const scan=scanBusySessions({sessionsRoot:'/nonexistent/dsh/sessions'});
  assert.equal(scan.busy,false);
  assert.equal(scan.scanned,0);
});

test('restartIdleCheck reports the evidence it used and honours an explicit floor',(t)=>{
  const root=sessionsRoot(t);
  session(root,'ws-b','session-9',{ageMs:500});
  const gate=restartIdleCheck({sessionsRoot:root,windowMs:5000,now:Date.now(),floor:0});
  assert.equal(gate.busy,true);
  assert.equal(gate.windowMs,5000);
  assert.equal(gate.floor,0);
  assert.ok(gate.newest.file.endsWith('session.v4.jsonl.zstd'));
});

test('processStartedAt falls back to 0 for nonsensical uptime',()=>{
  assert.equal(processStartedAt({uptimeSec:Number.NaN,now:1000}),0);
  assert.equal(processStartedAt({uptimeSec:-1,now:1000}),0);
  assert.equal(processStartedAt({uptimeSec:2,now:10000}),8000);
});

test('restartForced accepts the explicit flag and the environment escape hatch',()=>{
  assert.equal(restartForced({},true),true);
  assert.equal(restartForced({DSH_PURGE_RESTART_FORCE:'1'}),true);
  assert.equal(restartForced({DSH_PURGE_RESTART_FORCE:'0'}),false);
  assert.equal(restartForced({}),false);
});

test('scheduleRestart defers instead of exiting the host while a turn is in flight',()=>{
  const spawns=[];
  const result=scheduleRestart(null,null,{
    openBrowser:false,
    spawnHelper:(helper,payload)=>spawns.push({helper,payload}),
    idleGuard:()=>({busy:true,windowMs:20000,evidence:[{file:'/tmp/x/session.v4.jsonl.zstd',mtime:Date.now()}]}),
  });
  assert.equal(spawns.length,0,'busy host must not spawn the restart helper');
  assert.equal(result.restarting,false);
  assert.equal(result.deferred,true);
  assert.equal(result.reason,'turn-in-flight');
  assert.match(result.note,/推迟重启/);
  assert.equal(result.evidence.length,1);
});

test('scheduleRestart still restarts when the guard says idle',()=>{
  const spawns=[];
  const result=scheduleRestart(null,null,{
    openBrowser:false,
    spawnHelper:(helper,payload)=>spawns.push({helper,payload}),
    idleGuard:()=>({busy:false,windowMs:20000,evidence:[]}),
  });
  assert.equal(spawns.length,1);
  assert.equal(result.restarting,true);
  assert.equal(result.deferred,undefined);
});

test('scheduleRestart force bypasses the guard',()=>{
  const spawns=[];
  const result=scheduleRestart(null,null,{
    openBrowser:false,
    force:true,
    spawnHelper:(helper,payload)=>spawns.push({helper,payload}),
    idleGuard:()=>({busy:true,windowMs:20000,evidence:[]}),
  });
  assert.equal(spawns.length,1);
  assert.equal(result.restarting,true);
});

test('scheduleRestart without a guard keeps the old behaviour (settle / self-heal paths)',()=>{
  const spawns=[];
  const result=scheduleRestart(null,null,{openBrowser:false,spawnHelper:(h,p)=>spawns.push({h,p})});
  assert.equal(spawns.length,1);
  assert.equal(result.restarting,true);
});

test('deferredRestartNote mentions the detection window in seconds',()=>{
  assert.match(deferredRestartNote(20000),/20s/);
  assert.match(deferredRestartNote(0),/1s/);
});
