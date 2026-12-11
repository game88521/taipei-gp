// Rex <game88521@gmail.com>. Controlled scheduler/transport boundaries plus real GP Car and city FreeCar.
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {DawnStepBudget,DawnRuntimeScheduler,dawnStep,dawnRooms,dawnDrained} from '../../server/dawn-runtime-budget.mjs';
import {DawnSendMetrics,dawnSendRaw} from '../../server/dawn-send.mjs';
import {RoomService,TICK_MS} from '../../server/room-service.mjs';
import {NexusCoopService} from '../../server/nexus-coop-service.mjs';
import {realCityWorld} from '../../server/summit-city-race-service.mjs';
import {PROTOCOL_VERSION,PHYSICS_VERSION,CATALOG_STAMP} from '../../shared/multiplayer-protocol.ts';
import {COOP_VERSION,COOP_CITY_STAMP,COOP_VEHICLES} from '../../shared/nexus-coop.ts';
import {AtlasRuntime} from '../../server/atlas-runtime.mjs';
import {createMultiplayerServer} from '../../server/index.mjs';
import {SOCIAL_VERSION} from '../../shared/expedition-social.ts';
import {PARTY_VERSION} from '../../shared/aurora-social.ts';
import {createDawnBaseline} from './dawn-baseline-source.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url)),historical=await createDawnBaseline(root),before=historical.revision,cases=[];
const report={author:'Rex <game88521@gmail.com>',root,before,cases,externalRequests:0,transport:'in-process FakeSocket',limitations:['Synthetic fixed CPU costs verify budget/fairness, not measured machine capacity.','Actual Car/FreeCar use normal service entry; no browser, real WS, GPU, thermal or public deployment is involved.']};
const test=async(name,fn)=>{try{cases.push({name,status:'PASS',details:await fn()});}catch(e){cases.push({name,status:'FAIL',error:String(e.stack)});}console.log(JSON.stringify(cases.at(-1)));};
class Socket extends EventEmitter {readyState=1;bufferedAmount=0;messages=[];closed=[];send(raw){this.messages.push(JSON.parse(raw));}close(code,reason){this.closed.push({code,reason});if(this.readyState===3)return;this.readyState=3;this.emit('close');}terminate(){this.close(1006,'terminated');}ping(){}}
await test('5：真before/after GP與其餘send入口，queue+UTF8超限包不送；剛好上限可送、健康socket照常',async()=>{
 const entries=[['room-service.mjs','RoomService',256*1024,'send'],['nexus-coop-service.mjs','NexusCoopService',192*1024,'send'],['summit-city-race-service.mjs','SummitCityRaceService',1024*1024,'send'],['expedition-social-service.mjs','ExpeditionSocialService',262144,'send'],['expedition-duty-service.mjs','ExpeditionDutyService',262144,'send'],['frontier-rally-service.mjs','FrontierRallyService',262144,'send'],['meridian-city-service.mjs','MeridianCityService',512*1024,'send'],['aster-games-service.mjs','AsterGamesService',262144,'send'],['cedar-escort-service.mjs','CedarEscortService',262144,'sendRaw'],['cedar-team-orienteer-service.mjs','CedarTeamOrienteerService',262144,'sendRaw'],['cedar-rides-service.mjs','CedarRidesService',262144,'sendRaw']];
 const payload={text:'繁體中文字元'},raw=JSON.stringify(payload),bytes=Buffer.byteLength(raw),rows=[];assert.ok(bytes>raw.length);
 for(const[file,name,limit,method]of entries){const old=await import(await historical.pureUrl('server/'+file)),now=await import(pathToFileURL(resolve(root,'server',file))),counts=[];
  for(const[which,module]of [['before',old],['after',now]]){const ws=new Socket(),context={dawnNetwork:new DawnSendMetrics()};ws.bufferedAmount=limit-bytes+1;module[name].prototype[method].call(context,{ws},method==='sendRaw'?raw:payload);const sent=ws.messages.length;counts.push(sent);if(which==='after'){assert.equal(sent,0,file);assert.equal(ws.closed[0].code,1013);const exact=new Socket();exact.bufferedAmount=limit-bytes;module[name].prototype[method].call(context,{ws:exact},method==='sendRaw'?raw:payload);assert.equal(exact.messages.length,1,file);const healthy=new Socket();module[name].prototype[method].call(context,{ws:healthy},method==='sendRaw'?raw:payload);assert.equal(healthy.messages.length,1);}}
  rows.push({service:name,beforeOversizeSent:counts[0],afterOversizeSent:counts[1]});
 }return{utf8Bytes:bytes,utf16Chars:raw.length,rows};
});
await test('5：回放大小Unicode塊／關閉socket／send例外，有界600 payload統計且不含內容',()=>{
 const metrics=new DawnSendMetrics(),raw=JSON.stringify({data:'界'.repeat(16000)}),ws=new Socket();ws.bufferedAmount=262144-Buffer.byteLength(raw)+1;assert.equal(dawnSendRaw(ws,raw,262144,'slow',metrics),false);const closed=new Socket();closed.readyState=3;assert.equal(dawnSendRaw(closed,raw,262144,'slow',metrics),false);const bad=new Socket();bad.send=()=>{throw Error('socket failed');};assert.equal(dawnSendRaw(bad,'{}',262144,'slow',metrics),false);
 for(let i=0;i<1000;i++)dawnSendRaw(new Socket(),'{}',262144,'slow',metrics);const s=metrics.snapshot();assert.equal(s.payloadWindow,600);assert.equal(s.sent,1000);assert.equal(s.sendErrors,1);assert.equal(JSON.stringify(s).includes('界'),false);return s;
});
await test('5：三服務各三房混合工作量，整輪共6ms／300步，服務與房序輪轉，不跳步不丟積欠',()=>{
 let cpu=0;const make=()=>({rooms:new Map(Array.from({length:3},(_,i)=>[i,{simAt:0,phase:'running',steps:0}])),clients:new Set(),tick(){for(const r of dawnRooms(this))while(r.steps<12){if(!dawnStep(this,()=>{cpu+=2;r.simAt+=TICK_MS;r.steps++;}))break;}}});
 const services=[make(),make(),make()],scheduler=new DawnRuntimeScheduler(services.map((s,i)=>['service'+i,s,60]),{clock:()=>cpu});let slices=0;
 while(services.some(s=>[...s.rooms.values()].some(r=>r.steps<12))){const row=scheduler.tick(slices*1000/60);assert.ok(row.steps<=3);assert.ok(row.elapsedMs<=6);assert.ok(++slices<100);}
 assert.equal(services.flatMap(s=>[...s.rooms.values()]).every(r=>r.steps===12),true);assert.equal(cpu,216);return{nativeSteps:108,cpuCostFixtureMs:cpu,slices,metrics:scheduler.snapshot()};
});
await test('5：單步8ms不可切割但超出2ms可見，下一服務優先；零CPU工作仍共用300步硬上限',()=>{
 let cpu=0;const order=[],make=name=>({rooms:new Map([[1,{}]]),clients:new Set(),tick(){while(dawnStep(this,()=>{cpu+=8;order.push(name);})){}}});const a=make('a'),b=make('b'),s=new DawnRuntimeScheduler([['a',a],['b',b]],{clock:()=>cpu});const first=s.tick(0);assert.equal(first.steps,1);assert.equal(first.overrunMs,2);s.tick(20);assert.deepEqual(order,['a','b']);
 const budget=new DawnStepBudget({clock:()=>0});let count=0;while(budget.run('cheap',()=>count++)){}assert.equal(count,300);return{order,indivisibleOverrunMs:first.overrunMs,cheapStepCap:count};
});
await test('5：30Hz服務只隔輪呼叫，未啟用budget的standalone保留原序；deadline未排空不先結算',()=>{
 const order=[],a={rooms:new Map([[1,{id:1}],[2,{id:2}]]),clients:new Set(),tick(){order.push('30');}},b={rooms:new Map([[1,{}]]),clients:new Set(),tick(){order.push('60');}};assert.deepEqual(dawnRooms(a).map(r=>r.id),[1,2]);assert.deepEqual(dawnRooms(a).map(r=>r.id),[1,2]);const s=new DawnRuntimeScheduler([['slow',a,30],['fast',b,60]],{clock:()=>0});for(let i=0;i<6;i++)s.tick(i*1000/60);assert.equal(order.filter(v=>v==='30').length,3);assert.equal(order.filter(v=>v==='60').length,6);assert.equal(dawnDrained(a,{simAt:500},1000),false);assert.equal(dawnDrained(a,{simAt:1000-1000/60},1000),false);assert.equal(dawnDrained(a,{simAt:1000},1000),true);return{slowCalls:3,fastCalls:6};
});
await test('5：六秒16ms與整數Date.now抖動保留60／30Hz到期餘額，不降成約32／20Hz',()=>{
 const patterns=[{name:'fixed-16ms',intervals:[16]},{name:'integer-Date.now-jitter',intervals:[15,17,16,18,14,16,17,15]}],rows=[];
 for(const pattern of patterns){let sixty=0,thirty=0;const fast={rooms:new Map([[1,{}]]),clients:new Set(),tick(){sixty++;}},slow={rooms:new Map([[1,{}]]),clients:new Set(),tick(){thirty++;}},scheduler=new DawnRuntimeScheduler([['60',fast,60],['30',slow,30]],{clock:()=>0});let at=0,index=0,callbacks=0;for(;;){scheduler.tick(at);callbacks++;const next=at+pattern.intervals[index++%pattern.intervals.length];if(next>=6000)break;at=next;}rows.push({pattern:pattern.name,lastAt:at,callbacks,sixty,thirty});}
 report.cadencePatterns=rows;for(const row of rows){assert.ok(Math.abs(row.sixty-360)<=1,JSON.stringify(row)+' expected about 360 true 60Hz calls');assert.ok(Math.abs(row.thirty-180)<=1,JSON.stringify(row)+' expected about 180 true 30Hz calls');}return rows;
});
await test('5：budget拒絕保持到期；長stall每service每turn最多一次且不改simAt或原期限',()=>{
 let cpu=0;const rooms=[{simAt:123,endsAt:9000},{simAt:456,endsAt:12000}],calls=[0,0],make=i=>({rooms:new Map([[1,rooms[i]]]),clients:new Set(),tick(){calls[i]++;dawnStep(this,()=>{cpu+=6;});}}),services=[make(0),make(1)],scheduler=new DawnRuntimeScheduler([['a',services[0],60],['b',services[1],30]],{clock:()=>cpu});
 scheduler.tick(0);assert.deepEqual(calls,[1,0]);assert.equal(scheduler.snapshot().services[1].deferred,1);scheduler.tick(1);assert.deepEqual(calls,[1,1],'budget-denied service remains due on the next turn');
 const before=[...calls];scheduler.tick(6000);assert.equal(calls.reduce((n,c,i)=>n+c-before[i],0),1);scheduler.tick(6001);assert.deepEqual(calls,[2,2]);assert.deepEqual(rooms,[{simAt:123,endsAt:9000},{simAt:456,endsAt:12000}]);let restartedRuns=0;const inactive={rooms:new Map([[1,{}]]),clients:new Set(),tick(){restartedRuns++;}},idleScheduler=new DawnRuntimeScheduler([['idle30',inactive,30]],{clock:()=>0});idleScheduler.tick(0);inactive.rooms.clear();idleScheduler.tick(16);inactive.rooms.set(1,{});restartedRuns=0;for(let at=6000;at<12000;at+=16)idleScheduler.tick(at);assert.ok(Math.abs(restartedRuns-180)<=1,'empty service must not accrue callback debt');return{afterStall:calls,simAtAndDeadlinesUnchanged:true,restartedRuns};
});
function realPair(){
 let wall=100000,cpu=0;const gp=new RoomService({now:()=>wall,cedarMonotonic:()=>cpu}),world=realCityWorld(),coop=new NexusCoopService({now:()=>wall,worldFactory:()=>world}),groups=[];
 const receive=(c,m)=>{const n=c.ws.messages.length;gp.receive(c,m);assert.deepEqual(c.ws.messages.slice(n).filter(x=>x.type==='error'),[]);};
 for(let roomIndex=0;roomIndex<2;roomIndex++){const clients=[];for(let i=0;i<2;i++){const c=gp.accept(new Socket());receive(c,{type:i?'join':'create',version:PROTOCOL_VERSION,physics:PHYSICS_VERSION,catalogStamp:CATALOG_STAMP,name:'Driver'+i,laps:3,trackId:'monaco',...(i?{code:clients[0].room.code}:{})});clients.push(c);}const r=clients[0].room,selection={trackId:r.trackId,trackStamp:r.trackStamp,trackRevision:r.trackRevision};for(const c of clients){receive(c,{type:'track-loaded',...selection});receive(c,{type:'ready',ready:true,...selection});}receive(clients[0],{type:'start',trackRevision:r.trackRevision});groups.push(clients);}
 wall=groups[0][0].room.startAt;gp.tick(wall);const cities=[];for(let i=0;i<2;i++){coop.accept(new Socket());const c=[...coop.clients].at(-1);coop.command(c,{type:i?'join':'create',v:COOP_VERSION,cityStamp:COOP_CITY_STAMP,name:'Courier'+i,vehicle:COOP_VEHICLES[0],request:1,...i?{code:cities[0].room.code}:{}});assert.ok(c.player);cities.push(c);}for(const c of cities)coop.command(c,{type:'ready',ready:true,request:2});coop.command(cities[0],{type:'start',request:3});assert.equal(cities[0].room.phase,'running');
 for(const group of groups)for(const c of group)receive(c,{type:'input',matchId:c.room.matchId,trackRevision:c.room.trackRevision,seq:1,steer:.08,brake:false});for(const c of cities)coop.input(c,{type:'input',code:c.room.code,runId:c.room.runId,seq:1,steer:.1,throttle:true,brake:false,handbrake:false,active:true});
 const nativeGp=gp.simulate.bind(gp),nativeCoop=coop.simulate.bind(coop);gp.simulate=(r,at)=>{nativeGp(r,at);cpu+=2;};coop.simulate=(r,at)=>{nativeCoop(r,at);cpu+=2;};const gpTick=gp.tick.bind(gp),coopTick=coop.tick.bind(coop);gp.tick=()=>gpTick(wall);coop.tick=()=>coopTick();
 return{gp,coop,groups,cities,get wall(){return wall;},advance(ms){wall+=ms;},get cpu(){return cpu;},clock:()=>cpu,state(){return{gp:groups.map(group=>group.map(c=>c.player.car.snapshot())),coop:cities.map(c=>Object.fromEntries(['x','z','y','h','vx','vz','w','steer','pitch','roll'].map(k=>[k,c.player.car[k]]))) };},close(){gp.close();coop.close();}};
}
await test('5：真GP Car兩房＋合作FreeCar同時積欠500ms，共用slice排空後逐欄等同直接對照',()=>{
 const f=realPair(),control=realPair();try{f.advance(500);control.advance(500);while([...control.gp.rooms.values()].some(r=>r.simAt+TICK_MS<=control.wall+.001))control.gp.tick();control.coop.tick();const scheduler=new DawnRuntimeScheduler([['gp',f.gp,60],['coop',f.coop,30]],{clock:f.clock});let slices=0;const due=()=>[...f.gp.rooms.values()].some(r=>r.simAt+TICK_MS<=f.wall+.001)||[...f.coop.rooms.values()].some(r=>r.simAt+1000/30<=f.wall+.001);while(due()){const row=scheduler.tick(f.wall+slices*1000/60);assert.ok(row.steps<=3);assert.ok(++slices<100);}assert.deepEqual(f.state(),control.state());return{gpRooms:2,coopRooms:1,actualCar:true,actualFreeCar:true,slices,budgetFixtureCpu:f.cpu};}finally{f.close();control.close();}
});
await test('5：既有runtime增GC有界摘要，snapshot無房碼與玩家內容，close關閉observer',()=>{
 const runtime=new AtlasRuntime();try{const s=runtime.snapshot();assert.equal(typeof s.gc.count,'number');assert.equal(s.gc.window.samples<=600,true);assert.equal(typeof s.eventLoop.samples,'number');return{gc:s.gc,eventLoop:s.eventLoop};}finally{runtime.close();}
});
await test('5：正常index autoTick:false保持手動service語意，social create仍有welcome，close清理15服務',async()=>{
 const app=createMultiplayerServer({autoTick:false,prewarmCityRace:false,checkpointPersistence:{url:'',token:''},meridianCheckpointKey:'a'.repeat(64),roomOptions:{seriesResumeSecret:'dawn-local-test-series-secret-at-least-32-bytes'}});
 try{assert.equal(app.dawnScheduler.snapshot().slices,0);assert.equal(app.socialService.dawnManaged,undefined);const ws=new Socket(),client=app.socialService.accept(ws);app.socialService.receive(client,{type:'create',v:SOCIAL_VERSION,partyVersion:PARTY_VERSION,convoyVersion:'frontier-convoy-v1',crownVersion:'frontier-crown-v1',mode:'cruise',name:'Driver',vehicle:'sedan',weather:'dry'});assert.equal(ws.messages.some(m=>m.type==='welcome'),true);assert.equal(app.socialService.dawnNetwork.snapshot().sent>=2,true);assert.equal(app.dawnScheduler.snapshot().services.length,15);assert.deepEqual(app.dawnScheduler.snapshot().services.map(s=>s.name),['gp','coop','city','citySocial','cityDuty','cityRally','cityMission','cityBranch','cityGames','cedarEscort','cedarTeamOrienteer','cedarRides','dawnHide','dawnPuzzle','dawnBall']);return{autoTicks:0,welcome:true,services:15};}finally{await app.close();}
});
report.baselineEvidence=historical.evidence();report.status=cases.every(c=>c.status==='PASS')?'PASS':'FAIL';const output=new URL(`dawn-network-${Date.now()}.json`,import.meta.url);await writeFile(output,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({status:report.status,output:fileURLToPath(output)}));if(report.status!=='PASS')process.exitCode=1;
