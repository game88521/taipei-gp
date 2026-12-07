// Rex <game88521@gmail.com>. Exercise the real REST client against the local model.
import assert from 'node:assert/strict';
import {createCedarFixture} from '../../tools/dev-tests/cedar-recovery-http-fixture.mjs';
import {createStore} from '../../server/lantern-persistence.mjs';
import {AsterCheckpointLedger,CHECKPOINT_ATOMIC} from '../../server/aster-checkpoint-ledger.mjs';
import {CedarCheckpointRecovery,CEDAR_CHECKPOINT_ATOMIC} from '../../server/cedar-checkpoint-recovery.mjs';

const NORMAL_TIMEOUT_MS=3000,FAULT_TIMEOUT_MS=250,FAULT_RESPONSE_DELAY_MS=1000;
const fixture=createCedarFixture({now:1_000_000,responseDelayMs:FAULT_RESPONSE_DELAY_MS}),cases=[],clientTrace=[];
let monotonic=0,url;
const sourceKey=p=>'taipei-gp:aster:checkpoint:party:'+p.lineage;
const leaseKey=p=>'taipei-gp:cedar:checkpoint:party:'+p.lineage;
const payload=name=>({lineage:name,generation:1,id:name,expiresAt:fixture.now+120_000});
const step=ms=>{fixture.advance(ms);monotonic+=ms;};
const run=async(name,work)=>{await work();cases.push({name,status:'PASS'});};
let store,ledger;
const recovery=()=>new CedarCheckpointRecovery({store,autoRenew:false,monotonicNow:()=>monotonic});
const publish=async p=>ledger.publish('party',p,0,fixture.now);
try{
 url=await fixture.start();const options={url,token:'local-fixture-token',timeoutMs:NORMAL_TIMEOUT_MS};store=createStore(options);
 const command=store.command.bind(store);store.command=async(...args)=>{const began=performance.now();try{const result=await command(...args);clientTrace.push({op:args[3+Number(args[2])],timeoutMs:options.timeoutMs,elapsedMs:Math.round(performance.now()-began),outcome:'ok'});return result;}catch(error){clientTrace.push({op:args[3+Number(args[2])],timeoutMs:options.timeoutMs,elapsedMs:Math.round(performance.now()-began),outcome:error.message,status:error.status??null});throw error;}};
 ledger=new AsterCheckpointLedger({store});
 const committedTimeout=async(mode,operation)=>{
  options.timeoutMs=FAULT_TIMEOUT_MS;fixture.mode(mode);
  try{await assert.rejects(operation(),{code:'CHECKPOINT_STORAGE_UNAVAILABLE'});assert.equal(clientTrace.at(-1).status,504);assert.equal(clientTrace.at(-1).outcome,'upstream-timeout');assert.equal(fixture.trace.at(-1).committedBeforeDelay,true);assert.equal(fixture.trace.at(-1).delayMs,FAULT_RESPONSE_DELAY_MS);}
  finally{options.timeoutMs=NORMAL_TIMEOUT_MS;}
 };
 const a=recovery(),b=recovery(),p=payload('lease-handoff');let leaseA,leaseB;
 await run('HTTP prepare mount and renew retain both original key expiries',async()=>{
  await publish(p);leaseA=await a.prepare('party',p,'owner-a');await leaseA.mount();
  assert.equal(fixture.rows.get(sourceKey(p)).expiresAt,p.expiresAt);
  assert.equal(fixture.rows.get(leaseKey(p)).expiresAt,p.expiresAt);
  assert.equal(fixture.rows.get(leaseKey(p)).value.state,'mounted');step(1000);await leaseA.renew();
  assert.equal(fixture.rows.get(sourceKey(p)).expiresAt,p.expiresAt);assert.equal(fixture.rows.get(leaseKey(p)).expiresAt,p.expiresAt);
  assert.equal(fixture.rows.get(leaseKey(p)).value.leaseUntil,fixture.now+30000);
  await assert.rejects(b.prepare('party',p,'owner-b'),{code:'CHECKPOINT_REJECTED'});
 });
 await run('elapsed lease hands off with higher epoch and rejects old fence',async()=>{
  step(31_000);leaseB=await b.prepare('party',p,'owner-b');assert.equal(leaseB.epoch,2);await leaseB.mount();
  const result=await store.command('EVAL',CEDAR_CHECKPOINT_ATOMIC,2,sourceKey(p),leaseKey(p),'mount',p.generation,p.id,'owner-a',leaseA.epoch,30_000);
  assert.deepEqual(result,['fenced']);assert.equal(fixture.rows.get(sourceKey(p)).expiresAt,p.expiresAt);
 });
 await run('committed consume timeout retries after lease expiry without reopening ticket',async()=>{
  await committedTimeout('timeout-after-consume',()=>leaseB.consume());
  assert.equal(fixture.rows.get(leaseKey(p)).value.state,'started');step(31_000);await leaseB.consume();
  assert.equal(leaseB.started,true);await assert.rejects(recovery().prepare('party',p,'owner-c'),{code:'CHECKPOINT_REJECTED'});
  assert.equal(fixture.rows.get(leaseKey(p)).expiresAt,p.expiresAt);
 });
 await run('committed prepare timeout retries same owner without increasing epoch',async()=>{
  const p2=payload('prepare-response-lost'),manager=recovery();await publish(p2);
  await committedTimeout('timeout-after-prepare',()=>manager.prepare('party',p2,'owner-d'));
  const lease=await manager.prepare('party',p2,'owner-d');assert.equal(lease.epoch,1);assert.equal(fixture.mode(),'normal');
 });
 await run('legacy owner blocks Cedar takeover and legacy duplicate owner',async()=>{
  const old=payload('legacy-owner');await publish(old);await ledger.claim('party',old,'old-process');
  await assert.rejects(recovery().prepare('party',old,'new-process'),{code:'CHECKPOINT_REJECTED'});
  const result=await store.command('EVAL',CHECKPOINT_ATOMIC,1,sourceKey(old),'claim',old.generation,old.id,'other-process','{}',1);
  assert.equal(result,'claimed');
 });
 await run('renewal transport failure invalidates lease and HTML fails closed',async()=>{
  const fresh=payload('renewal'),manager=recovery();await publish(fresh);const lease=await manager.prepare('party',fresh,'owner-e');await lease.mount();
  fixture.mode('fail-renew');await assert.rejects(lease.renew(),{code:'CHECKPOINT_STORAGE_UNAVAILABLE'});assert.equal(lease.lost,true);
  fixture.mode('html');await assert.rejects(ledger.check('party',fresh),{code:'CHECKPOINT_STORAGE_UNAVAILABLE'});fixture.mode('normal');
 });
 await run('started markers expire at ticket TTL and unmodeled routes return 501',async()=>{
  step(p.expiresAt-fixture.now);assert.equal(fixture.ttl(sourceKey(p)),-2);assert.equal(fixture.ttl(leaseKey(p)),-2);
  assert.equal((await fetch(url+'/unmodeled')).status,501);
 });
 assert.ok(fixture.trace.filter(entry=>entry.committedBeforeDelay).length===2);
 assert.ok(fixture.trace.some(entry=>entry.failure==='fail-renew'));
 assert.equal(clientTrace.filter(row=>row.timeoutMs===NORMAL_TIMEOUT_MS&&row.status===504).length,0);
 console.log(JSON.stringify({status:'PASS',cases,realLoopbackRequests:fixture.trace.length,externalRequests:0,
  timingBudgets:{normalTimeoutMs:NORMAL_TIMEOUT_MS,injectedFaultTimeoutMs:FAULT_TIMEOUT_MS,injectedResponseDelayMs:FAULT_RESPONSE_DELAY_MS},
  clientTiming:{first:clientTrace[0],faults:clientTrace.filter(row=>row.status===504)},
  timeoutWrites:fixture.trace.filter(entry=>entry.committedBeforeDelay).map(entry=>({op:entry.op,delayMs:entry.delayMs,result:entry.result})),
  limitations:['Explicit JavaScript model; Redis Lua syntax, Redis TIME, provider execution and production configuration were not tested.']}));
}catch(error){
 console.error(JSON.stringify({status:'FAIL',errorCode:error.code??null,error:error.message,fixtureMode:fixture.mode(),completedCases:cases.length,clientTrace,
  trace:fixture.trace.map(({sequence,op,status,result,error,committedBeforeDelay,responseWritten})=>({sequence,op,status,result,error,committedBeforeDelay,responseWritten})),
  rows:[...fixture.rows].map(([key,row])=>({key,value:row.value,expiresAt:row.expiresAt}))}));throw error;
}finally{await fixture.close();}
