// Rex <game88521@gmail.com>. A local CAS stand-in; no HTTP, Redis, browser or build.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {MeridianCheckpoints} from '../../server/meridian-checkpoints.mjs';
import {AsterCheckpointLedger,CHECKPOINT_ATOMIC} from '../../server/aster-checkpoint-ledger.mjs';
const key='a'.repeat(64),seats=[{ref:'a',slot:0,name:'甲'},{ref:'b',slot:1,name:'乙'}];
const source=new URL('../../server/meridian-checkpoints.mjs',import.meta.url),hash=async()=>createHash('sha256').update(await readFile(source)).digest('hex');
const sourceBefore=await hash(),cases=[];
function fixture(){
 const records=new Map(),trace=[];let failure='';
 const store={configured:true,async command(...args){
  assert.equal(args[0],'EVAL');assert.equal(args[1],CHECKPOINT_ATOMIC);assert.equal(args[2],1);
  const[,,,recordKey,op,generation,id,expected,raw]=args;
  trace.push({op,generation,id});
  if(failure==='before'){failure='';throw Error('local 503 before commit');}
  const old=records.get(recordKey);let result='ok';
  if(op==='publish'){
   if(old?.generation===generation&&old.id===id){}
   else if((old?.generation??0)!==Number(expected))result='stale';
   else records.set(recordKey,JSON.parse(raw));
  }else if(!old||old.generation!==generation||old.id!==id)result='stale';
  else if(op==='claim'){if(old.owner&&old.owner!==expected)result='claimed';else records.set(recordKey,{...old,owner:expected});}
  if(failure==='after'&&op==='publish'){failure='';throw Error('local timeout after commit');}
  return result;
 }};
 const manager=()=>new MeridianCheckpoints({key,ledger:new AsterCheckpointLedger({store}),now:()=>100000});
 return{records,trace,manager,fail:mode=>{failure=mode;}};
}
const request=(state,previous)=>({kind:'party',state,seats,previous});
async function test(name,fn){try{cases.push({name,status:'PASS',details:await fn()});}catch(e){cases.push({name,status:'FAIL',error:String(e.stack)});}console.log(JSON.stringify(cases.at(-1)));}
await test('503 before commit, then changed vote: retry succeeds without poisoning latest',async()=>{
 const f=fixture(),m=f.manager(),first=await m.seal(request({votes:[]}));
 f.fail('before');await assert.rejects(m.seal(request({votes:['convoy']},first)),{code:'CHECKPOINT_STORAGE_UNAVAILABLE'});
 const latestAfterFailure=m.latest.get('party:'+first.lineage)?.generation;
 const next=await m.seal(request({votes:['crown']},first));
 assert.equal(latestAfterFailure,first.generation);assert.ok(next.generation>first.generation);
 assert.deepEqual((await m.verify(next.ticket,'party')).state,{votes:['crown']});
 return{latestAfterFailure,returnedGeneration:next.generation,publishAttempts:f.trace.filter(x=>x.op==='publish').length};
});
await test('timeout after commit, then changed vote: reconcile candidate and publish latest state',async()=>{
 const f=fixture(),m=f.manager(),first=await m.seal(request({votes:[]}));
 f.fail('after');await assert.rejects(m.seal(request({votes:['convoy']},first)),{code:'CHECKPOINT_STORAGE_UNAVAILABLE'});
 const committed=structuredClone([...f.records.values()][0]),next=await m.seal(request({votes:['crown']},first));
 assert.ok(next.generation>committed.generation);assert.notEqual(next.id,committed.id);
 assert.deepEqual((await m.verify(next.ticket,'party')).state,{votes:['crown']});
 await assert.rejects(async()=>m.verify(first.ticket,'party'),{code:'CHECKPOINT_REJECTED'});
 return{unconfirmedGeneration:committed.generation,returnedGeneration:next.generation};
});
await test('identical retry after commit timeout keeps the candidate id and one generation',async()=>{
 const f=fixture(),m=f.manager(),first=await m.seal(request({rounds:[]})),args=request({rounds:[1]},first);
 f.fail('after');await assert.rejects(m.seal(args),{code:'CHECKPOINT_STORAGE_UNAVAILABLE'});
 const committed=structuredClone([...f.records.values()][0]),next=await m.seal(args);
 assert.equal(next.id,committed.id);assert.equal(next.generation,first.generation+1);assert.equal(m.pendingSeals.size,0);
 return{sameId:true,generation:next.generation};
});
await test('concurrent publishers from one predecessor leave one authoritative next generation',async()=>{
 const f=fixture(),a=f.manager(),b=f.manager(),first=await a.seal(request({rounds:[]}));
 const results=await Promise.allSettled([a.seal(request({rounds:[1]},first)),b.seal(request({rounds:[2]},first))]);
 assert.equal(results.filter(x=>x.status==='fulfilled').length,1);assert.equal(results.filter(x=>x.status==='rejected').length,1);
 const winner=results.find(x=>x.status==='fulfilled').value;
 assert.equal(winner.generation,first.generation+1);assert.equal((await b.verify(winner.ticket,'party')).id,winner.id);
 assert.equal(a.pendingSeals.size+b.pendingSeals.size,0);
 await assert.rejects(async()=>b.verify(first.ticket,'party'),{code:'CHECKPOINT_REJECTED'});
 return{successfulPublishers:1,generation:winner.generation};
});
await test('same-process concurrent changed votes serialize to distinct generations, only latest is valid',async()=>{
 const f=fixture(),m=f.manager(),first=await m.seal(request({rounds:[]}));
 const results=await Promise.all([m.seal(request({votes:['convoy']},first)),m.seal(request({votes:['crown']},first)),m.seal(request({votes:['cruise']},first))]);
 assert.deepEqual(results.map(x=>x.generation),[2,3,4]);assert.equal(new Set(results.map(x=>x.id)).size,3);
 for(const old of results.slice(0,-1))await assert.rejects(async()=>m.verify(old.ticket,'party'),{code:'CHECKPOINT_REJECTED'});
 assert.deepEqual((await m.verify(results.at(-1).ticket,'party')).state,{votes:['cruise']});assert.equal(m.pendingSeals.size,0);
 return{generations:results.map(x=>x.generation),validTickets:1};
});
await test('first unconfirmed export with changed content recovers one lineage',async()=>{
 const f=fixture(),m=f.manager();f.fail('after');await assert.rejects(m.seal(request({votes:['convoy']})),{code:'CHECKPOINT_STORAGE_UNAVAILABLE'});
 const initial=structuredClone([...f.records.values()][0]),next=await m.seal(request({votes:['crown']}));
 assert.equal(f.records.size,1);assert.equal(next.generation,initial.generation+1);assert.deepEqual((await m.verify(next.ticket,'party')).state,{votes:['crown']});
 return{lineages:f.records.size,generation:next.generation};
});
await test('volatile checkpoints retain their synchronous return contract',()=>{
 const m=new MeridianCheckpoints({key,now:()=>100000}),first=m.seal(request({rounds:[]}));
 assert.equal(typeof first.then,'undefined');assert.equal(m.verify(first.ticket,'party').generation,1);return{synchronous:true};
});
const phase=process.argv[2]==='before'?'before':'after',report={phase,status:cases.some(x=>x.status==='FAIL')?'FAIL':'PASS',cases,sourceHash:sourceBefore,sourceUnchangedDuringTests:sourceBefore===await hash(),externalRequests:0,limitations:['In-memory stand-in follows CHECKPOINT_ATOMIC CAS outcomes; real Redis Lua/provider behavior was not tested.']};
await writeFile(new URL('aster-checkpoint-publish-retry-'+phase+'-'+Date.now()+'.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({phase,status:report.status,PASS:cases.filter(x=>x.status==='PASS').length,FAIL:cases.filter(x=>x.status==='FAIL').length}));
if(report.status!=='PASS'||!report.sourceUnchangedDuringTests)process.exitCode=1;
