// Local Postman CLI dependency fault path; never a real Redis Lua claim.
import assert from 'node:assert/strict';
import {spawn,spawnSync} from 'node:child_process';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {connect as connectTcp} from 'node:net';
import {startAudit,finishAudit} from './summit-workshop-audit.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url)),files=['postman/cedar/verify-fixture.mjs','postman/cedar/verify-simulation.mjs','postman/simulations/cedar-recovery/cedar-recovery.sim.yaml','postman/mocks/cedar-redis-rest/default.js','postman/mocks/cedar-redis-rest/config.yaml','server/cedar-checkpoint-recovery.mjs','server/aster-checkpoint-ledger.mjs','server/lantern-persistence.mjs'];
const evidence=path.join(root,'tools/dev-tests','cedar-recovery-simulation-'+Date.now());await mkdir(evidence);
const report={...await startAudit(root,new URL(import.meta.url),files),cases:[],localOnly:true,externalRequests:0,realRedisLuaValidated:false,evidence:path.relative(root,evidence).replaceAll('\\','/'),limitations:['Real REST caller through local Postman simulation and explicit JavaScript EVAL model; not real Redis, provider credentials, Redis Lua or public deployment.']};
let simulation,simulationClose,simulationPort,fatal;
async function node(file,args=[]){return new Promise((resolve,reject)=>{const child=spawn(process.execPath,[file,...args],{cwd:root,windowsHide:true}),stdout=[],stderr=[];child.stdout.on('data',b=>stdout.push(b));child.stderr.on('data',b=>stderr.push(b));child.on('error',reject);const timer=setTimeout(()=>child.kill(),45000);child.on('close',code=>{clearTimeout(timer);resolve({code,stdout:Buffer.concat(stdout).toString('utf8'),stderr:Buffer.concat(stderr).toString('utf8')});});});}
function jsonTail(text){return text.trim().split(/\r?\n/).flatMap(line=>{try{return[JSON.parse(line)]}catch{return[]}}).at(-1);}
function observeSimulationClose(child){
 const state={observed:false,promise:null};
 state.promise=new Promise(resolve=>child.once('close',(code,signal)=>{state.observed=true;resolve({closed:true,code,signal});}));
 return state;
}
async function stopSimulation(child,closeState){
 if(!child){report.simulationCleanup={status:'NOT_STARTED'};return;}
 assert.ok(closeState?.promise,'Simulation close observer must be attached immediately after spawn');
 let closeTimer;const closed=closeState.promise;
 try{
  const alreadyExited=child.exitCode!==null||child.signalCode!==null,closeObservedBeforeStop=closeState.observed;
  const stopped=!child.pid||alreadyExited?null:process.platform==='win32'?spawnSync('taskkill.exe',['/PID',String(child.pid),'/T','/F'],{windowsHide:true,timeout:10000}):{status:child.kill('SIGTERM')?0:1,stdout:'',stderr:''};
  const result=await Promise.race([closed,new Promise(resolve=>{closeTimer=setTimeout(()=>resolve({closed:false}),5000);})]);
  report.simulationCleanup={pid:child.pid??null,alreadyExited,closeObservedBeforeStop,killExitCode:stopped?.status??null,killStdoutBase64:Buffer.from(stopped?.stdout??'').toString('base64'),killStderrBase64:Buffer.from(stopped?.stderr??'').toString('base64'),killError:stopped?.error?String(stopped.error):null,...result};
  assert.ok(!child.pid||alreadyExited||stopped?.status===0,'The exact owned Postman process tree must be stopped: '+JSON.stringify(report.simulationCleanup));
  assert.equal(result.closed,true,'Postman child close event must arrive; detached pipes cannot count as cleanup');
  if(simulationPort){
   const release=await new Promise(resolve=>{let done=false;const socket=connectTcp({host:'127.0.0.1',port:simulationPort}),finish=value=>{if(done)return;done=true;socket.destroy();resolve(value);};socket.once('connect',()=>finish({released:false,reason:'still-accepting'}));socket.once('error',error=>finish({released:error.code==='ECONNREFUSED',code:error.code}));socket.setTimeout(1000,()=>finish({released:false,reason:'timeout'}));});
   report.simulationCleanup.portRelease={port:simulationPort,...release};assert.equal(release.released,true,'The owned local simulation port must refuse connections after cleanup');
  }
  report.simulationCleanup.status='PASS';
 }finally{
  clearTimeout(closeTimer);
  // A cleanup failure must produce a bounded FAIL, rather than hang after writing a PASS receipt.
  child.stdin?.destroy();child.stdout?.destroy();child.stderr?.destroy();child.unref();
 }
}
try{
 const direct=await node('postman/cedar/verify-fixture.mjs');await writeFile(path.join(evidence,'direct.stdout.txt'),direct.stdout,{flag:'wx'});await writeFile(path.join(evidence,'direct.stderr.txt'),direct.stderr,{flag:'wx'});assert.equal(direct.code,0,direct.stderr);const directResult=jsonTail(direct.stdout);assert.equal(directResult.status,'PASS');assert.equal(directResult.cases.length,7);assert.ok(directResult.cases.every(c=>c.status==='PASS'));report.cases.push({name:'real REST caller with direct storage model and injected commit-before-timeout faults',status:'PASS',details:directResult});
 const resolved=process.platform==='win32'?spawnSync('powershell.exe',['-NoProfile','-Command','(Get-Command postman -ErrorAction Stop).Source'],{cwd:root,windowsHide:true,encoding:'utf8',timeout:15000}):null;
 const binary=resolved?resolved.stdout.trim():'postman';if(resolved){assert.equal(resolved.status,0,'Resolve Postman CLI: '+resolved.stderr);assert.ok(path.isAbsolute(binary)&&binary.toLowerCase().endsWith('.exe'));}
 // CLI process startup has its own budget; the application's injected timeout remains 250 ms.
 const versionStarted=Date.now(),version=spawnSync(binary,['--version'],{cwd:root,windowsHide:true,encoding:'utf8',timeout:45000});report.postmanVersionProbeMs=Date.now()-versionStarted;assert.equal(version.status,0,'Postman CLI must be available for this complete suite: '+String(version.error??version.stderr));report.postmanVersion=version.stdout.trim();
 simulation=spawn(binary,['simulation','run','postman/simulations/cedar-recovery/cedar-recovery.sim.yaml','--port','auto','--output','ndjson','--no-history'],{cwd:root,windowsHide:true,stdio:['pipe','pipe','pipe']});simulationClose=observeSimulationClose(simulation);const output=[],errors=[];let buffer='';
 const listening=new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Local Postman listening event timed out')),25000);simulation.once('error',e=>{clearTimeout(timer);reject(e)});simulation.once('exit',code=>{clearTimeout(timer);reject(Error('Local Postman exited before listening: '+code))});simulation.stdout.on('data',chunk=>{output.push(Buffer.from(chunk));buffer+=chunk;let newline;while((newline=buffer.indexOf('\n'))>=0){const line=buffer.slice(0,newline);buffer=buffer.slice(newline+1);try{const event=JSON.parse(line);if(event.event==='listening'){assert.equal(event.routing,'path');assert.ok(Number.isSafeInteger(event.port)&&event.port>0&&event.port<65536);clearTimeout(timer);resolve(event.port);}}catch{}}});});simulation.stderr.on('data',b=>errors.push(Buffer.from(b)));
 let verified;try{const port=simulationPort=await listening,caller=await node('postman/cedar/verify-simulation.mjs',['http://127.0.0.1:'+port+'/cedar']);await writeFile(path.join(evidence,'simulation-caller.stdout.txt'),caller.stdout,{flag:'wx'});await writeFile(path.join(evidence,'simulation-caller.stderr.txt'),caller.stderr,{flag:'wx'});assert.equal(caller.code,0,caller.stderr);verified=jsonTail(caller.stdout);assert.equal(verified.status,'PASS');assert.equal(verified.externalRequests,0);assert.equal(verified.commitBeforeTimeout,true);assert.equal(verified.consumeRetryAfterDeadline,true);assert.equal(verified.duplicateOwnerRejected,true);assert.equal(verified.ticketTtlExtended,false);assert.ok(verified.dependencyHttpRequests>=6);report.cases.push({name:'actual Postman CLI simulation plus real application caller; trace records committed timeout and retry',status:'PASS',details:verified});}
 finally{try{await stopSimulation(simulation,simulationClose);}finally{await writeFile(path.join(evidence,'postman.ndjson'),Buffer.concat(output),{flag:'wx'});await writeFile(path.join(evidence,'postman.stderr.txt'),Buffer.concat(errors),{flag:'wx'});}}
 const events=Buffer.concat(output).toString('utf8').split(/\r?\n/).flatMap(line=>{try{return[JSON.parse(line)]}catch{return[]}});assert.ok(events.some(e=>e.event==='request'&&e.routeKey==='cedar'));report.observedRequestEvents=events.filter(e=>e.event==='request').length;assert.ok(report.observedRequestEvents>=verified.dependencyHttpRequests);
}catch(e){fatal=e;report.fatal=String(e.stack);report.cases.push({name:'local dependency fault verification',status:'FAIL',error:String(e.stack)});}
await finishAudit(root,new URL(import.meta.url),report);report.cleanupComplete=report.simulationCleanup?.status==='PASS';report.summary={PASS:report.cases.filter(c=>c.status==='PASS').length,FAIL:report.cases.filter(c=>c.status==='FAIL').length};report.status=!fatal&&!report.summary.FAIL&&report.cleanupComplete&&report.sourceUnchangedDuringTests&&report.scriptUnchangedDuringTests?'PASS':'FAIL';const bytes=JSON.stringify(report,null,2)+'\n';await writeFile(path.join(evidence,'report.json'),bytes,{flag:'wx'});await writeFile(path.join(root,'tools/dev-tests/cedar-recovery-simulation-result.json'),bytes);console.log(JSON.stringify({status:report.status,...report.summary,postmanVersion:report.postmanVersion,observedRequestEvents:report.observedRequestEvents,evidence:report.evidence,fatal:report.fatal}));if(report.status!=='PASS')process.exitCode=1;
