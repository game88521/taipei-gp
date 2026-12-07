// Rex <game88521@gmail.com>. Controlled-clock scheduling checks, not FPS or capacity measurements.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {runCedarFairSlice} from '../../server/cedar-fair-scheduler.mjs';

const helper=new URL('../../server/cedar-fair-scheduler.mjs',import.meta.url),digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const sourceHash=digest(await readFile(helper)),cases=[],FIXED_MS=1000/60;
const test=async(name,work)=>{try{const detail=await work();cases.push({name,status:'PASS',...detail});}catch(error){cases.push({name,status:'FAIL',error:String(error.stack||error)});}};
function fixture(debts,{costs=debts.map(()=>0),fixedMs=FIXED_MS}={}){
 let clock=0;const order=[],states=debts.map((target,index)=>({key:'room-'+index,target,simAt:0,history:[]}));
 const jobs=Object.freeze(states.map((state,index)=>Object.freeze({key:state.key,due:()=>state.simAt+fixedMs<=state.target+1e-6,
  step(){const before=state.simAt;state.simAt+=fixedMs;state.history.push({before,after:state.simAt});order.push(state.key);clock+=costs[index];},debtMs:()=>Math.max(0,state.target-state.simAt)})));
 return{states,jobs,order,now:()=>clock};
}
function fixedStepsOnly(f){for(const state of f.states)for(const{before,after}of state.history)assert.ok(Math.abs(after-before-FIXED_MS)<1e-8);}

await test('100/500/1000 ms debts drain with native fixed steps and no skipped simulation time',()=>{
 const f=fixture([100,500,1000]),result=runCedarFairSlice(f.jobs,{maxMilliseconds:Infinity,now:f.now});
 assert.deepEqual(result.perRoom.map(row=>row.steps),[6,30,60]);assert.equal(result.steps,96);assert.ok(result.perRoom.every(row=>row.debtMs<1e-6));fixedStepsOnly(f);
 return{modelDebtMs:[100,500,1000],nativeSteps:96,stepsPerRoom:[6,30,60],skippedSteps:0};
});
await test('service total is 300 steps across rooms and preserves all unserved debt',()=>{
 const f=fixture([10000,10000,10000,10000,10000]),result=runCedarFairSlice(f.jobs,{maxMilliseconds:Infinity,now:f.now});
 assert.equal(result.steps,300);assert.equal(result.stepBudgetExhausted,true);assert.deepEqual(result.perRoom.map(row=>row.steps),[60,60,60,60,60]);
 for(const state of f.states)assert.ok(Math.abs(state.simAt-1000)<1e-7);for(const row of result.perRoom)assert.ok(Math.abs(row.debtMs-9000)<1e-7);fixedStepsOnly(f);
 return{maxSteps:300,stepsPerRoom:result.perRoom.map(row=>row.steps),remainingDebtMs:9000};
});
await test('next start cursor persists across calls instead of favoring the first room',()=>{
 const f=fixture([1000,1000]),first=runCedarFairSlice(f.jobs,{maxSteps:3,maxMilliseconds:Infinity,now:f.now});
 assert.equal(first.cursor,1);assert.deepEqual(first.perRoom.map(row=>row.steps),[2,1]);
 const second=runCedarFairSlice(f.jobs,{cursor:first.cursor,maxSteps:3,maxMilliseconds:Infinity,now:f.now});
 assert.equal(second.cursor,0);assert.deepEqual(second.perRoom.map(row=>row.steps),[1,2]);assert.deepEqual(f.order,['room-0','room-1','room-0','room-1','room-0','room-1']);
 return{sliceSteps:3,combinedStepsPerRoom:[3,3]};
});
await test('one busy room cannot monopolize a slice while other rooms are due',()=>{
 const f=fixture([1000,100,100]),result=runCedarFairSlice(f.jobs,{maxSteps:12,maxMilliseconds:Infinity,now:f.now});
 assert.deepEqual(result.perRoom.map(row=>row.steps),[4,4,4]);assert.deepEqual(f.order.slice(0,6),['room-0','room-1','room-2','room-0','room-1','room-2']);fixedStepsOnly(f);
 return{stepsPerRoom:[4,4,4],busyRoomSkippedAhead:false};
});
await test('6 ms wall budget records an indivisible native-step overrun and advances cursor',()=>{
 const f=fixture([1000,1000,1000],{costs:[4,4,4]}),first=runCedarFairSlice(f.jobs,{now:f.now});
 assert.equal(first.steps,2);assert.equal(first.elapsedMs,8);assert.equal(first.overrunMs,2);assert.equal(first.cursor,2);assert.equal(first.wallBudgetExhausted,true);
 assert.deepEqual(first.overruns,[{key:'room-1',stepMilliseconds:4,overrunMs:2}]);
 const second=runCedarFairSlice(f.jobs,{cursor:first.cursor,now:f.now});assert.equal(second.perRoom[2].steps,1);assert.equal(f.order[2],'room-2');fixedStepsOnly(f);
 return{modelBudgetMs:6,modelElapsedMs:8,nativeStepOverrunMs:2,nextRoom:'room-2'};
});
await test('an expensive native step is not split and the next slice starts at another room',()=>{
 const f=fixture([1000,1000,1000],{costs:[20,1,1]}),first=runCedarFairSlice(f.jobs,{now:f.now});
 assert.equal(first.steps,1);assert.equal(first.largestStepMs,20);assert.equal(first.overrunMs,14);assert.equal(first.cursor,1);
 runCedarFairSlice(f.jobs,{cursor:first.cursor,now:f.now});assert.deepEqual(f.order.slice(0,4),['room-0','room-1','room-2','room-0']);fixedStepsOnly(f);
 return{indivisibleModelStepMs:20,nextSliceStarts:'room-1'};
});
await test('single active room with Infinity wall limit retains the legacy 300-step drain',()=>{
 const f=fixture([10000],{costs:[2]}),result=runCedarFairSlice(f.jobs,{maxMilliseconds:Infinity,now:f.now});
 assert.equal(result.steps,300);assert.equal(result.wallBudgetExhausted,false);assert.equal(result.overrunMs,0);assert.equal(result.perRoom[0].steps,300);fixedStepsOnly(f);
 return{legacyMaxSteps:300,wallBudget:'Infinity',modelOnly:true};
});
await test('empty/idle/zero-budget slices do not mutate state or erase debt',()=>{
 const empty=runCedarFairSlice([],{cursor:99,now:()=>0});assert.equal(empty.steps,0);assert.equal(empty.cursor,0);assert.deepEqual(empty.perRoom,[]);
 const idle=fixture([0,0,0]),idleResult=runCedarFairSlice(idle.jobs,{cursor:-1,now:idle.now});assert.equal(idleResult.steps,0);assert.equal(idleResult.cursor,2);
 const pending=fixture([1000]);for(const options of [{maxSteps:0},{maxMilliseconds:0}]){const result=runCedarFairSlice(pending.jobs,{...options,now:pending.now});assert.equal(result.steps,0);assert.equal(result.perRoom[0].debtMs,1000);}
 assert.equal(pending.states[0].simAt,0);return{simAtChanged:false,debtPreserved:true};
});
await test('invalid budgets/contracts are rejected instead of dropping work silently',()=>{
 const f=fixture([1000]);assert.throws(()=>runCedarFairSlice(f.jobs,{maxSteps:301}),RangeError);assert.throws(()=>runCedarFairSlice(f.jobs,{maxSteps:-1}),RangeError);
 assert.throws(()=>runCedarFairSlice(f.jobs,{maxMilliseconds:NaN}),RangeError);assert.throws(()=>runCedarFairSlice(f.jobs,{maxMilliseconds:-1}),RangeError);
 assert.throws(()=>runCedarFairSlice([f.jobs[0],f.jobs[0]]),TypeError);let clock=1;assert.throws(()=>runCedarFairSlice(f.jobs,{now:()=>clock--}),RangeError);
 assert.equal(f.states[0].simAt,0);return{silentlySkippedWork:false};
});

const unchanged=sourceHash===digest(await readFile(helper)),report={status:cases.some(row=>row.status==='FAIL')||!unchanged?'FAIL':'PASS',
 summary:{PASS:cases.filter(row=>row.status==='PASS').length,FAIL:cases.filter(row=>row.status==='FAIL').length},cases,
 sourceHash,sourceUnchangedDuringTests:unchanged,modelClockOnly:true,productSimulationRan:false,externalRequests:0,
 limitations:['Controlled clocks and synthetic jobs verify scheduling only; no FPS, server capacity, real wall-time latency, room-service integration or gameplay claim.']};
await writeFile(new URL('cedar-fair-scheduler-node-result.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report));if(report.status!=='PASS')process.exitCode=1;
