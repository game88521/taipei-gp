// Rex <game88521@gmail.com>. Real Cedar REST caller through a local Postman simulation.
import assert from 'node:assert/strict';
import {createStore} from '../../server/lantern-persistence.mjs';
import {AsterCheckpointLedger} from '../../server/aster-checkpoint-ledger.mjs';
import {CedarCheckpointRecovery} from '../../server/cedar-checkpoint-recovery.mjs';

const base=process.argv[2];
assert.match(base??'',/^http:\/\/127\.0\.0\.1:\d+\/cedar$/);
const control=async request=>{const response=await fetch(base+'/__fixture-control',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(request)});assert.equal(response.status,200);return response.json();};
const NORMAL_TIMEOUT_MS=3000,FAULT_TIMEOUT_MS=250,FAULT_RESPONSE_DELAY_MS=1000;
const initial=await control({action:'inspect'}),options={url:base+'/',token:'local-fixture-token',timeoutMs:NORMAL_TIMEOUT_MS},store=createStore(options);
let monotonic=0;const ledger=new AsterCheckpointLedger({store}),recovery=new CedarCheckpointRecovery({store,autoRenew:false,monotonicNow:()=>monotonic});
const payload={lineage:'postman-local-claim',generation:1,id:'postman-local-ticket',expiresAt:initial.now+120000};
await ledger.publish('party',payload,0,initial.now);
const lease=await recovery.prepare('party',payload,'postman-owner');await lease.mount();
await control({action:'mode',name:'timeout-after-consume'});
options.timeoutMs=FAULT_TIMEOUT_MS;
try{await assert.rejects(lease.consume(),{code:'CHECKPOINT_STORAGE_UNAVAILABLE'});}finally{options.timeoutMs=NORMAL_TIMEOUT_MS;}
const ambiguous=await control({action:'inspect'}),row=ambiguous.rows.find(([key])=>key==='taipei-gp:cedar:checkpoint:party:'+payload.lineage)?.[1];
assert.equal(row.value.state,'started');assert.equal(row.expiresAt,payload.expiresAt);
await control({action:'advance',ms:31000});monotonic+=31000;await lease.consume();assert.equal(lease.started,true);
await assert.rejects(new CedarCheckpointRecovery({store,autoRenew:false,monotonicNow:()=>monotonic}).prepare('party',payload,'postman-other-owner'),{code:'CHECKPOINT_REJECTED'});
const final=await control({action:'inspect'}),trace=final.trace;
assert.ok(trace.some(entry=>entry.op==='consume'&&entry.committedBeforeDelay&&entry.delayMs===FAULT_RESPONSE_DELAY_MS));
assert.ok(trace.some(entry=>entry.op==='consume'&&entry.result?.[3]==='started'&&!entry.committedBeforeDelay));
console.log(JSON.stringify({status:'PASS',through:'local Postman simulation',dependencyHttpRequests:trace.length,externalRequests:0,commitBeforeTimeout:true,consumeRetryAfterDeadline:true,duplicateOwnerRejected:true,ticketTtlExtended:false,timingBudgets:{normalTimeoutMs:NORMAL_TIMEOUT_MS,injectedFaultTimeoutMs:FAULT_TIMEOUT_MS,injectedResponseDelayMs:FAULT_RESPONSE_DELAY_MS},limitations:['JavaScript state model, not real Redis Lua/provider/production validation.']}));
