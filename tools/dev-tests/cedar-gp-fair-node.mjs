// Rex <game88521@gmail.com>. Real RoomService/Car; fake transport and controlled CPU clock only.
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {RoomService,TICK_MS} from '../../server/room-service.mjs';
import {runCedarFairSlice} from '../../server/cedar-fair-scheduler.mjs';
import {PROTOCOL_VERSION,PHYSICS_VERSION,CATALOG_STAMP} from '../../shared/multiplayer-protocol.ts';

const sha=bytes=>createHash('sha256').update(bytes).digest('hex'),sourcePaths=['server/room-service.mjs','server/cedar-fair-scheduler.mjs','server/cedar-network-metrics.mjs','server/physics.mjs'];
const hashes=async()=>Object.fromEntries(await Promise.all(sourcePaths.map(async name=>[name,sha(await readFile(new URL('../../'+name,import.meta.url)))])));
const sourceHashes=await hashes(),cases=[],identity={version:PROTOCOL_VERSION,physics:PHYSICS_VERSION,catalogStamp:CATALOG_STAMP};
const test=async(name,work)=>{try{cases.push({name,status:'PASS',...await work()});}catch(error){cases.push({name,status:'FAIL',error:String(error.stack||error)});}};
class FakeSocket extends EventEmitter{
 readyState=1;bufferedAmount=0;messages=[];
 send(raw){this.messages.push(JSON.parse(raw));}
 close(){if(this.readyState===3)return;this.readyState=3;this.emit('close');}
 terminate(){this.close();}ping(){}
}
function harness(roomCount,{stepCosts=Array(roomCount).fill(4),wallBudgetMs=6,raceLimitMs}={}){
 let wall=1_000_000,cpu=0;const rooms=[],groups=[],trace=[],service=new RoomService({now:()=>wall,cedarMonotonic:()=>cpu,cedarCatchupBudgetMs:wallBudgetMs,maxRooms:Math.max(8,roomCount),...raceLimitMs!==undefined?{raceLimitMs}:{}});
 const nativeSimulate=service.simulate.bind(service),previous=new Map();
 // Instrument the production step without replacing Car or changing simAt.
 service.simulate=(room,at)=>{
  const index=rooms.indexOf(room);assert.ok(index>=0);
  const before=previous.get(room)??room.startAt;assert.ok(Math.abs(at-before-TICK_MS)<1e-6,'Each native simulation call must be exactly one fixed step');
  nativeSimulate(room,at);previous.set(room,at);cpu+=stepCosts[index];trace.push({room:index,at});
 };
 const receive=(client,message)=>{const count=client.ws.messages.length;service.receive(client,message);const errors=client.ws.messages.slice(count).filter(row=>row.type==='error');assert.deepEqual(errors,[],JSON.stringify(errors));};
 for(let index=0;index<roomCount;index++){
  const clients=[];
  for(let seat=0;seat<2;seat++){
   const client=service.accept(new FakeSocket());assert.ok(client);
   receive(client,{...identity,type:seat?'join':'create',name:'排程車手'+seat,laps:3,trackId:'monaco',...(seat?{code:clients[0].room.code}:{})});assert.ok(client.player);clients.push(client);
  }
  const room=clients[0].room;rooms.push(room);groups.push(clients);
  const selection={trackId:room.trackId,trackStamp:room.trackStamp,trackRevision:room.trackRevision};
  for(const client of clients){receive(client,{type:'track-loaded',...selection});receive(client,{type:'ready',ready:true,...selection});}
  receive(clients[0],{type:'start',trackRevision:room.trackRevision});assert.equal(room.phase,'countdown');
 }
 assert.ok(rooms.every(room=>room.startAt===rooms[0].startAt));wall=rooms[0].startAt;service.tick(wall);assert.ok(rooms.every(room=>room.phase==='racing'));
 const input=(seq=1)=>{for(let index=0;index<rooms.length;index++)for(const client of groups[index])receive(client,{type:'input',matchId:rooms[index].matchId,trackRevision:rooms[index].trackRevision,seq,steer:client.player.slot===0?.08:-.04,brake:false});};
 const due=room=>room.phase==='racing'&&room.simAt+TICK_MS<=wall+1e-6;
 const close=()=>{service.close();assert.equal(service.rooms.size,0);assert.equal(service.clients.size,0);};
 const publicMetrics=()=>{const metrics=service.cedarMetrics(),encoded=JSON.stringify(metrics);for(const room of rooms)assert.equal(encoded.includes(room.code),false,'Public metrics must not include room codes');for(const row of metrics.lastSlice?.rooms??[])assert.deepEqual(Object.keys(row).sort(),['debtMs','steps']);return metrics;};
 return{service,rooms,groups,trace,input,receive,close,publicMetrics,now:()=>wall,setWall:at=>{wall=at;},due,
  tick(){const before=trace.length;service.tick(wall);const metric=publicMetrics().lastSlice;assert.ok(metric.steps<=300);assert.equal(trace.length-before,metric.steps);return metric;},
  drain(limit=1000){const slices=[];while(rooms.some(due)){assert.ok(slices.length<limit,'Catch-up must finish without changing wall time');slices.push(this.tick());}return slices;}};
}
const state=room=>[...room.players.values()].sort((a,b)=>a.slot-b.slot).map(player=>({slot:player.slot,car:player.car.snapshot(),distance:player.distance,nextGate:player.nextGate,completedLaps:player.completedLaps,finishMs:player.finishMs,dnf:player.dnf,ackSeq:player.ackSeq,receivedSeq:player.receivedSeq}));

await test('100/500/1000 ms wall jumps drain at the same at and match single-room Car snapshots exactly',()=>{
 const jumps=[];
 for(const jumpMs of[100,500,1000]){
  const multi=harness(3),single=harness(1);
  try{
   multi.input();single.input();const start=multi.now();multi.setWall(start+jumpMs);single.setWall(start+jumpMs);
   const targetSteps=Math.round(jumpMs/TICK_MS),modelCounts=[0,0,0];let modelCursor=0,modelCpu=0;
   const modelJobs=modelCounts.map((_,index)=>({key:'model-'+index,due:()=>modelCounts[index]<targetSteps,step(){modelCounts[index]++;modelCpu+=4;},debtMs:()=>Math.max(0,jumpMs-modelCounts[index]*TICK_MS)}));
   const slices=[];
   while(multi.rooms.some(multi.due)){
    const expected=runCedarFairSlice(modelJobs,{cursor:modelCursor,maxMilliseconds:6,now:()=>modelCpu});modelCursor=expected.cursor;
    const slice=multi.tick();slices.push(slice);assert.equal(slice.steps,expected.steps);assert.deepEqual(slice.rooms.map(row=>row.steps),expected.perRoom.map(row=>row.steps));
    assert.ok(multi.rooms.every(room=>room.simAt<=start+jumpMs+1e-6));assert.ok(slices.length<=targetSteps*3);
   }
   single.drain();const baseline=state(single.rooms[0]);
   for(const room of multi.rooms){assert.deepEqual(state(room),baseline);assert.ok(Math.abs(room.simAt-(start+jumpMs))<1e-6);assert.equal(room.phase,'racing');}
   assert.equal(multi.trace.length,targetSteps*3);assert.equal(single.trace.length,targetSteps);
   assert.deepEqual(multi.trace.slice(0,6).map(row=>row.room),[0,1,2,0,1,2]);
   jumps.push({jumpMs,callsAtSameWall:slices.length,stepsPerRoom:targetSteps,realCarSnapshotsEqual:true,totalNativeSteps:multi.trace.length,skippedSteps:0,maxStepsPerServiceCall:Math.max(...slices.map(slice=>slice.steps))});
  }finally{multi.close();single.close();}
 }
 return{jumps,transport:'FakeSocket fixture; production receive/create/join/load/ready/start/input/simulate/broadcast paths'};
});

await test('six real rooms share a 300-step service budget and retain then drain every remaining step',()=>{
 const multi=harness(6,{stepCosts:Array(6).fill(0)}),single=harness(1,{stepCosts:[0]});
 try{
  multi.input();single.input();const at=multi.now()+1000;multi.setWall(at);single.setWall(at);
  const first=multi.tick();assert.equal(first.steps,300);assert.deepEqual(first.rooms.map(row=>row.steps),[50,50,50,50,50,50]);assert.ok(first.rooms.every(row=>Math.abs(row.debtMs-TICK_MS*10)<1e-6));
  const rest=multi.drain();single.drain();assert.equal(rest.length,1);assert.equal(rest[0].steps,60);
  for(const room of multi.rooms){assert.deepEqual(state(room),state(single.rooms[0]));assert.ok(Math.abs(room.simAt-at)<1e-6);}
  assert.equal(multi.trace.length,360);return{rooms:6,firstCallSteps:300,secondCallSteps:60,nativeSteps:360,skippedSteps:0,remainingDebtWasPreserved:true};
 }finally{multi.close();single.close();}
});

await test('wall deadline never finishes a room before its owed native simulation reaches that deadline',()=>{
 const multi=harness(3,{raceLimitMs:250}),single=harness(1,{raceLimitMs:250});
 try{
  multi.input();single.input();const start=multi.now();multi.setWall(start+1000);single.setWall(start+1000);
  const first=multi.tick();assert.equal(first.steps,2);assert.ok(multi.rooms.every(room=>room.phase==='racing'),'Wall at is past the deadline, but native simulation still owes the race');
  multi.drain();single.drain();assert.ok(multi.rooms.every(room=>room.phase==='results'));
  for(const room of multi.rooms){assert.deepEqual(state(room),state(single.rooms[0]));assert.equal(room.simAt,single.rooms[0].simAt);assert.ok(room.simAt>=start+250-1e-6);assert.ok(room.simAt<start+250+TICK_MS+1e-6);}
  assert.ok(multi.rooms.every(room=>[...room.players.values()].every(player=>player.dnf&&player.dnfReason==='race-timeout')));
  return{wallJumpMs:1000,raceDeadlineMs:250,firstSliceStillRacing:true,finalNativeStepsPerRoom:single.trace.length,finalCarSnapshotsEqual:true,wallAdjudicationSkippedDebt:false};
 }finally{multi.close();single.close();}
});

await test('a slow native Car step records wall overrun and another room gets the next slice',()=>{
 const f=harness(3,{stepCosts:[20,1,1]});
 try{
  f.input();f.setWall(f.now()+100);const first=f.tick();assert.equal(first.steps,1);assert.equal(first.overrunMs,14);assert.equal(first.largestStepMs,20);assert.deepEqual(f.trace.map(row=>row.room),[0]);
  f.tick();assert.deepEqual(f.trace.slice(0,4).map(row=>row.room),[0,1,2,0]);const rest=f.drain();
  assert.ok(f.rooms.every(room=>Math.abs(room.simAt-f.now())<1e-6));assert.equal(f.trace.length,18);
  return{controlledNativeStepMs:20,modelWallBudgetMs:6,recordedOverrunMs:14,nextSliceStartsAtAnotherRoom:true,callsAfterFirst:rest.length+1};
 }finally{f.close();}
});

await test('single active real room keeps 300 steps despite the configured 6 ms wall budget',()=>{
 const f=harness(1,{stepCosts:[4]});
 try{
  f.input();f.setWall(f.now()+5000);const slice=f.tick();assert.equal(slice.steps,300);assert.equal(slice.wallBudgetExhausted,false);assert.equal(slice.overrunMs,0);assert.equal(slice.elapsedMs,1200);assert.ok(Math.abs(f.rooms[0].simAt-f.now())<1e-5);assert.equal(f.rooms[0].phase,'racing');
  return{activeRooms:1,steps:300,wallBudgetPolicy:'Infinity for single active room',controlledClockElapsedMs:1200,skippedSteps:0};
 }finally{f.close();}
});

await test('ACK metrics observe server receive/apply/broadcast only and redact room identifiers',()=>{
 const f=harness(3);
 try{
  f.input(7);f.setWall(f.now()+100);f.drain();
  // A room served after the first snapshot interval needs the next broadcast;
  // this calls the real broadcaster without changing simulation time or pose.
  for(const room of f.rooms)f.service.broadcast(room,'snapshot',f.now());
  const metrics=f.publicMetrics();assert.equal(metrics.inputReceivedToApplied.samples,6);assert.equal(metrics.inputReceivedToApplied.p95Ms,100);
  assert.equal(metrics.ackReceivedToSent.samples,6);assert.equal(metrics.ackReceivedToSent.p95Ms,100);assert.match(metrics.ackScope,/server receive\/apply\/broadcast only; excludes network RTT/);
  for(const group of f.groups)for(const client of group){assert.equal(client.player.ackSeq,7);assert.ok(client.ws.messages.some(message=>message.room?.players.some(player=>player.id===client.player.id&&player.ackSeq===7)));}
  return{inputSamples:6,ackSamples:6,serverDelayFixtureMs:100,ackScope:metrics.ackScope,roomCodesExposed:false,networkRttMeasured:false};
 }finally{f.close();}
});

const unchanged=JSON.stringify(sourceHashes)===JSON.stringify(await hashes()),report={status:cases.some(row=>row.status==='FAIL')||!unchanged?'FAIL':'PASS',
 summary:{PASS:cases.filter(row=>row.status==='PASS').length,FAIL:cases.filter(row=>row.status==='FAIL').length},cases,sourceHashes,sourceUnchangedDuringTests:unchanged,
 actualRoomService:true,actualCarPhysics:true,transport:'FakeSocket in-process fixture; no real WebSocket',modelCpuClock:true,externalRequests:0,
 limitations:['Controlled CPU clock costs are synthetic scheduling evidence, not FPS/capacity/real CPU measurements. No browser, real WebSocket transport, network RTT, build, or real users were tested.']};
await writeFile(new URL('cedar-gp-fair-node-result.json',import.meta.url),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));if(report.status!=='PASS')process.exitCode=1;
