import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  DEFAULT_MAX_EVIDENCE,
  DEFAULT_TURN_WINDOW_MS,
  deferredRestartNote,
  findSessionsRoot,
  processStartedAt,
  restartForceFromBody,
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

test('scanBusySessions walks every session instead of stopping at 500 (#421 P1-3)',(t)=>{
  const root=sessionsRoot(t);
  for(let i=0;i<505;i+=1) session(root,'ws-big',`session-${String(i).padStart(4,'0')}`,{ageMs:300000});
  const fresh=session(root,'ws-big','session-9999-fresh',{ageMs:500});

  const scan=scanBusySessions({sessionsRoot:root,windowMs:DEFAULT_TURN_WINDOW_MS});
  assert.equal(scan.scanned,506,'the scan must not silently stop at a session count cap');
  assert.equal(scan.truncated,false);
  assert.equal(scan.busy,true);
  assert.ok(scan.evidence.some((item)=>item.file===fresh),'evidence must include the running session');
});

test('scanBusySessions caps evidence even for a large busy workspace (#421 P1-3)',(t)=>{
  const root=sessionsRoot(t);
  for(let i=0;i<12;i+=1) session(root,'ws-cap',`session-${i}`,{ageMs:100});

  const scan=scanBusySessions({sessionsRoot:root,windowMs:DEFAULT_TURN_WINDOW_MS});
  assert.equal(scan.busy,true);
  assert.equal(scan.evidence.length,DEFAULT_MAX_EVIDENCE);
});

test('scanBusySessions reports truncation when an explicit bound is reached (#421 P1-3)',()=>{
  const now=Date.now();
  const names=['s0','s1','s2','s3'];
  const readdir=(dir)=>dir==='/root'
    ? [{name:'ws',isDirectory:()=>true}]
    : names.map((name)=>({name,isDirectory:()=>true}));
  const stat=(file)=>{
    if(!file.endsWith('.zstd')) throw new Error('ENOENT');
    return {mtimeMs:file.includes('/s3/')?now-100:now-60000};
  };

  const scan=scanBusySessions({sessionsRoot:'/root',windowMs:20000,now,maxSessions:3,readdir,stat});
  assert.equal(scan.scanned,3);
  assert.equal(scan.truncated,true);
  assert.equal(scan.busy,false,'an incomplete scan must not be reported as a completed idle verdict');
});

test('scheduleRestart treats a truncated scan as not-idle instead of restarting (#421 P1-3)',()=>{
  const spawns=[];
  const result=scheduleRestart(null,null,{
    openBrowser:false,
    spawnHelper:(helper,payload)=>spawns.push({helper,payload}),
    idleGuard:()=>({busy:false,windowMs:20000,evidence:[],scanned:500,truncated:true}),
  });
  assert.equal(spawns.length,0);
  assert.equal(result.restarting,false);
  assert.equal(result.deferred,true);
  assert.equal(result.reason,'scan-truncated');
  assert.match(result.note,/上限/);
});

test('restartForceFromBody only requests a forced restart for a literal true (#421 P1-2)',()=>{
  assert.equal(restartForceFromBody(undefined),undefined);
  assert.equal(restartForceFromBody({}),undefined);
  assert.equal(restartForceFromBody({force:false}),undefined);
  assert.equal(restartForceFromBody({force:'1'}),undefined);
  assert.equal(restartForceFromBody({force:true}),true);
});

test('DSH_PURGE_RESTART_FORCE=1 survives a request body without force (#421 P1-2)',()=>{
  const previous=process.env.DSH_PURGE_RESTART_FORCE;
  process.env.DSH_PURGE_RESTART_FORCE='1';
  try{
    const spawns=[];
    const result=scheduleRestart(null,null,{
      openBrowser:false,
      force:restartForceFromBody({}),
      spawnHelper:(helper,payload)=>spawns.push({helper,payload}),
      idleGuard:()=>({busy:true,windowMs:20000,evidence:[]}),
    });
    assert.equal(spawns.length,1,'the env escape hatch must not be masked by an omitted force flag');
    assert.equal(result.restarting,true);
    assert.equal(result.deferred,undefined);
  }finally{
    if(previous===undefined) delete process.env.DSH_PURGE_RESTART_FORCE;
    else process.env.DSH_PURGE_RESTART_FORCE=previous;
  }
});

test('findSessionsRoot follows the DSH home it is given (#421 P2-1)',()=>{
  assert.equal(findSessionsRoot({home:'/opt/portable/.dsh'}),path.join('/opt/portable/.dsh','sessions'));
  assert.equal(findSessionsRoot({env:{DSH_HOME:'/env/.dsh'}}),path.join('/env/.dsh','sessions'));
  assert.equal(findSessionsRoot({home:'',env:{},homedir:'/home/x'}),path.join('/home/x','.dsh','sessions'));
});

test('restartIdleCheck forwards the scan counters so the caller can report truncation',(t)=>{
  const root=sessionsRoot(t);
  session(root,'ws-a','session-1',{ageMs:300000});
  session(root,'ws-a','session-2',{ageMs:300000});

  const gate=restartIdleCheck({sessionsRoot:root,windowMs:1000,now:Date.now(),floor:0,maxSessions:1});
  assert.equal(gate.scanned,1);
  assert.equal(gate.truncated,true);
  assert.equal(gate.busy,false);
});
