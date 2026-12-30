import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Worker } from 'node:worker_threads';
import { once } from 'node:events';
import os from 'node:os';
import path from 'node:path';
import {restartArgv,scheduleRestart} from '../lib/web.js';

test('Web restart retains the selected custom profile, arguments and a single no-open flag',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'purge-web-restart-'));
 try{
  fs.mkdirSync(path.join(root,'lib'));const bin=path.join(root,'lib/bin.js');fs.writeFileSync(bin,'');
  for(const args of [['web','--port','3082'],['custom-profile','--port','3082'],['--profile','custom-profile','--port','3082'],['--profile=custom-profile','--port','3082']]){
   assert.deepEqual(restartArgv({argv:['node','/launcher',...args,'--no-open'],findBinRoot:()=>root}),[bin,...args,'--no-open']);
  }
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});

test('Web restart returns an acknowledgement matching the scheduled action',()=>{
 const calls=[];
 const result=scheduleRestart(null,null,{openBrowser:false,spawnHelper:(helper,payload)=>calls.push({helper,payload})});
 assert.equal(result.restarting,true);assert.equal(calls.length,1);
 assert.equal(calls[0].payload.kind,'web');assert.equal(calls[0].payload.openBrowser,false);
 assert(calls[0].helper.endsWith('restart-web.js'));
});

test('Web restart refuses active turns and unavailable status before starting the helper',()=>{
 const calls=[];
 const opts={spawnHelper:(...args)=>calls.push(args)};
 for (const request of [null, {headers:{host:'localhost:3080'}}]) {
   const running=scheduleRestart(request,{get:key=>key==='agents'?{list:()=>[{status:'idle'},{status:'running'}]}:undefined},opts);
   assert.equal(running.reason,'turn-in-flight');
   assert.equal(running.restarting,false);
   assert.match(running.error,/任务完成/);
   for(const ctx of [
     {}, {get(){throw Error('PRIVATE_FIXTURE');}}, {agents:{list(){throw Error('PRIVATE_FIXTURE');}}},
     {agents:{list:()=>Promise.reject(Error('PRIVATE_FIXTURE'))}},
     {agents:{list:()=>[{}]}}, {agents:{list:()=>[{status:'unknown'}]}},
   ]){
     const result=scheduleRestart(request,ctx,opts);
     assert.equal(result.reason,'turn-status-unavailable');
     assert.equal(result.restarting,false);
     assert.doesNotMatch(result.error,/PRIVATE_FIXTURE/);
   }
 }
 assert.equal(calls.length,0);
});

test('Web restart checks live turns again at exit and still allows an idle host',async t=>{
 const calls=[],agent={status:'idle'};
 const ctx={get:key=>key==='agents'?{list:()=>[agent]}:undefined};
 const opts={spawnHelper:(...args)=>calls.push(args)};
 const warn=t.mock.method(console,'warn',()=>{});
 assert.equal(scheduleRestart(null,ctx,opts).restarting,true);
 agent.status='running';
 await new Promise(resolve=>setTimeout(resolve,300));
 assert.equal(calls.length,0);
 assert.match(warn.mock.calls[0].arguments.join(' '),/任务完成/);
 agent.status='idle';
 assert.equal(scheduleRestart({headers:{host:'localhost:3080'}},ctx,opts).restarting,true);
 await new Promise(resolve=>setTimeout(resolve,300));
 assert.equal(calls.length,1);
 assert.equal(calls[0][1].openBrowser,true);

 // Run the embedded branch in an actual disposable worker. The fixture must
 // survive an unverified launch and an active turn, and acknowledge before exit.
 const run = async () => {
   const {workerData, parentPort} = await import("node:worker_threads");
   const path = await import("node:path");
   const {EventEmitter} = await import("node:events");
   const {scheduleRestart} = await import(workerData.url);
   const {default: assert} = await import("node:assert/strict");
   process.env.DSH_HOME = workerData.home;
   const {readAppliedStamp, markPatchesApplied, verifyBoot, pluginVersion} = await import(new URL("reapply.js",workerData.url));
   const {buildRuntimeEvidence, manualApplyNeedsFullQuit} = await import(new URL("runtime-evidence.js",workerData.url));
   Object.defineProperty(process,"platform",{value:"openharmony"});
   process.env.HOME = process.cwd();
   process.env.DSH_ROOT = path.join(process.env.HOME,"payload","dsh");
   process.env.DSH_RESFILE = path.join(process.env.HOME,"resources");
   process.env.DSH_PORT = "3081";
   const agent = {status:"idle"};
   const ctx = {agents:{list:()=>[agent]}};
   const response = new EventEmitter();
   const restart = () => scheduleRestart({},ctx,{response,spawnHelper:()=>parentPort.postMessage("unexpected helper")});
   parentPort.postMessage(restart().reason);
   process.argv = [process.execPath,path.join(process.env.DSH_ROOT,"lib","bin.js"),
     "--profile","web","--port","3081","--host","127.0.0.1","--no-open"];
   const check = strict => verifyBoot({strict, desktop:false});
   const state = stamp => buildRuntimeEvidence({stamp,loadedVersion:pluginVersion()}).host_patches.state;
   if (workerData.restarted) {
     const pending = readAppliedStamp();
     assert.equal(pending.pid,process.pid);
     assert.notEqual(pending.core_thread_id,(await import("node:worker_threads")).threadId);
     assert.equal(state(pending),"unconfirmed_after_reload");
     assert.equal(manualApplyNeedsFullQuit({prior:pending}),false);
     assert.equal(state({...pending,core_thread_id:undefined}),"pending_reload");
     assert.equal(state({...pending,phase:"boot-verified"}),"stale_record");
     assert.equal(check(false),false);
     assert.equal(readAppliedStamp().phase,"pending-reload");
     assert.equal(check(true),true);
     assert.equal(state(readAppliedStamp()),"loaded_observed");
     parentPort.postMessage("new core verified");
     return;
   }
   markPatchesApplied(undefined,{phase:"pending-reload"});
   assert.equal(readAppliedStamp().core_thread_id,(await import("node:worker_threads")).threadId);
   assert.equal(check(true),false);
   assert.equal(state(readAppliedStamp()),"pending_reload");
   const wait = () => new Promise(resolve=>setTimeout(resolve,350));
   if (!restart().restarting) throw Error("managed worker refused");
   await wait();
   parentPort.postMessage("response pending");
   agent.status = "running";
   response.emit("finish");
   await wait();
   parentPort.postMessage("turn protected");
   agent.status = "idle";
   if (!restart().restarting) throw Error("idle worker refused");
   response.emit("finish");
   setTimeout(()=>process.exit(2),3000);
 };
 const home = fs.mkdtempSync(path.join(os.tmpdir(),"purge-core-"));
 t.after(()=>fs.rmSync(home,{recursive:true,force:true}));
 const launch = restarted => new Worker("(" + run + ")()", {
   eval:true, workerData:{home,restarted,url:new URL("../lib/web.js",import.meta.url).href}
 });
 const worker = launch(false);
 const events = [];
 worker.on("message", event=>events.push(event));
 assert.deepEqual(await once(worker,"exit"),[0]);
 assert.deepEqual(events,["unverified-supervisor","response pending","turn protected"]);
 const next = launch(true);
 next.on("message",event=>events.push(event));
 assert.deepEqual(await once(next,"exit"),[0]);
 assert.equal(events.at(-1),"new core verified");
});
