// Rex <game88521@gmail.com>. Actual loopback WS, frozen old client and silent OPEN downstream fixture.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {setTimeout as delay} from 'node:timers/promises';
import {WebSocket as Socket} from '../../server/node_modules/ws/wrapper.mjs';
import {createMultiplayerServer} from '../../server/index.mjs';
import * as physics from '../../server/summit-city-physics.mjs';
import {pureUrl} from './pure-module-loader.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url)),before=process.env.GP_PULSE_BEFORE_ROOT??path.resolve(root,'../taipei-gp-orbit-work'),cases=[],clients=[],sockets=[];
const fixture={attribution:'explicit Pulse transport fixture',buildings:[],roads:[],greens:[],trees:[],signals:[],crossings:[],signs:[],places:[],net:{nodes:[0,0,0,150,0,300,0,450],y:[0,0,0,0],ways:[{n:[0,1],w:20,c:0,nm:'測試甲路'},{n:[1,2],w:20,c:0,nm:'測試乙路'},{n:[2,3],w:20,c:0,nm:'測試丙路'}]}};
const world=physics.createCityRaceWorld(fixture),definition={v:1,physics:'city-workshop-v1',map:world.roads.stamp,name:'Pulse silent OPEN fixture',nodes:[0,1],car:'sedan',weather:'day',seconds:1800,hits:20};
const ng3=physics.encodeStory({v:1,physics:'city-story-v1',route:physics.encodeWorkshop(definition),stages:[{label:'Pulse work',action:'cargo',dwell:2,optional:false}]}),ng4=physics.encodeBranch({v:1,physics:'city-branch-v1',route:physics.encodeWorkshop(definition),stages:[{label:'Pulse work',action:'cargo',dwell:2,limit:600,next:null,timeout:null,choices:[],ending:'Pulse done'}]});
const app=createMultiplayerServer({autoTick:false,prewarmCityRace:false,allowedOrigins:['http://127.0.0.1:4317'],missionOptions:{worldFactory:()=>world},branchOptions:{worldFactory:()=>world}});
await new Promise(r=>app.httpServer.listen(0,'127.0.0.1',r));const endpoint='ws://127.0.0.1:'+app.httpServer.address().port;
const original=globalThis.WebSocket;globalThis.WebSocket=class extends Socket{constructor(url){assert.equal(new URL(url).hostname,'127.0.0.1');super(url,{origin:'http://127.0.0.1:4317'});this.messages=[];sockets.push(this);this.on('error',()=>{});}send(raw){this.messages.push(JSON.parse(String(raw)));return super.send(raw);}};
const until=async(fn,ms=6500)=>{const end=performance.now()+ms;while(!fn()){assert.ok(performance.now()<end,'condition timeout');await delay(10);}};
const store=()=>{const m=new Map();return{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};};
const make=async(kind,old=false)=>{const branch=kind==='branch',M=await import(await pureUrl(old?before:root,branch?'prism-story-client.ts':'meridian-city-client.ts')),c=new M[branch?'PrismStoryClient':'MeridianCityClient'](endpoint+(branch?'/city-branch':'/city-mission'),()=>{},()=>{},store());clients.push(c);return c;};
const create=(c,kind)=>kind==='branch'?c.enter('create','Pulse','',''+ng4):c.enter('create','Pulse','','story',ng3,true);
let tick,noise;
try{
 const records=await Promise.all(['mission','branch'].map(async kind=>{
  const service=kind==='branch'?app.branchService:app.missionService,a=await make(kind),partner=await make(kind),old=await make(kind,true);await create(a,kind);await partner.enter('join','Partner',a.room.code);await create(old,kind);
  const room=service.rooms.get(a.room.code),p=room.players.get(a.selfId);a.command('ready',{map:room.definition.map,ready:true});partner.command('ready',{map:room.definition.map,ready:true});await until(()=>[...room.players.values()].every(p=>p.ready));a.command('start');await until(()=>room.phase==='countdown');room.startAt=room.simAt=Date.now();room.deadlineAt=room.startAt+1800000;service.tick();await until(()=>a.room.phase==='racing');
  assert.equal(a.teamSignalSupported,true);assert.equal(a.teamSignal('escort','self'),true);await until(()=>partner.teamSignals.length===1);assert.equal(partner.teamSignals[0].point,null);assert.equal(partner.teamAck(partner.teamSignals[0].id),true);await until(()=>a.teamSignals[0]?.acknowledged.includes(partner.room.players.find(p=>p.id===partner.selfId).slot));
  assert.equal(a.input({steer:.7,throttle:true,brake:false,handbrake:false}),true);kind==='branch'?a.action('branch-work',{held:true}):a.operate('work',true);await delay(30);
  const oldConnection=service.rooms.get(old.room.code).players.get(old.selfId).client,silent=p.client,underlying=a.socket,writer=service.send;let blocked=new Set([silent,oldConnection]);
  service.send=function(c,m,prepared){if(blocked.has(c)&&['state','room'].includes(m.type))return true;return writer.call(this,c,m,prepared);};
  return{kind,service,a,partner,old,room,p,oldConnection,silent,underlying,writer,blocked,firstCommands:underlying.messages.length};
 }));
 tick=setInterval(()=>{app.missionService.tick();app.branchService.tick();},50);
 noise=setInterval(()=>{for(const t of records)for(const c of t.blocked)if(c.ws.readyState===1)t.writer.call(t.service,c,{type:'pong',sentAt:Date.now(),serverTime:Date.now()});},200);
 for(const t of records){
  await until(()=>t.a.reconnectState.phase==='confirm');assert.equal(t.old.status,'connected');assert.equal(t.old.reconnectState.phase,'idle');assert.equal(t.old.socket.readyState,1);assert.equal(t.a.selfId,t.p.id);assert.equal(t.p.held,false);assert.equal(t.p.queue.length,0);assert.equal(t.a.controlGated,true);assert.equal(t.underlying.messages.length,t.firstCommands);assert.equal(t.a.input({steer:0,throttle:true,brake:false,handbrake:false}),false);assert.equal(t.a.teamSignal('escort','self'),false);
  assert.deepEqual(t.a.teamSignals,[]);cases.push({name:t.kind+' silent OPEN resumes; frozen old client remains stuck despite valid pong noise',status:'PASS',details:{oldStatus:t.old.status,oldSocketOpen:true,newPhase:'confirm',sameSeat:true,originalCommandsReplayed:0,teamSignalAndAck:true,escortPosition:null,staleSignalsCleared:true}});
  t.deadline=t.a.reconnectState.deadline;t.episode=t.a.reconnectState.episode;t.blocked.add(t.p.client);
 }
 await Promise.all(records.map(async t=>{await until(()=>t.a.reconnectState.phase==='confirm'&&t.a.reconnectState.attempts===2,6500);assert.equal(t.a.reconnectState.deadline,t.deadline);assert.equal(t.a.reconnectState.episode,t.episode);assert.equal(t.p.held,false);assert.equal(t.p.input.throttle,false);cases.push({name:t.kind+' confirm-stage silent loss preserves original deadline and attempts',status:'PASS',details:{attempts:2,sameDeadline:true,sameEpisode:true,replayedHeld:false}});}));
 for(const t of records){t.a.cancel();assert.equal(t.a.status,'closed');assert.equal(t.a.snapshotWatch.active,false);t.service.send=t.writer;}const count=sockets.length;await delay(150);assert.equal(sockets.length,count);
}catch(e){cases.push({name:'transport integration',status:'FAIL',error:String(e.stack).replace(/data:text\/javascript;base64,[A-Za-z0-9+/=]+/g,'[TS]')});}
finally{clearInterval(tick);clearInterval(noise);for(const c of clients)try{c.dispose();}catch{}for(const s of sockets)try{s.terminate();}catch{}globalThis.WebSocket=original;await app.close();}
const report={status:cases.length===4&&cases.every(c=>c.status==='PASS')?'PASS':'FAIL',cases,cleanupComplete:!app.httpServer.listening&&app.missionService.clients.size===0&&app.branchService.clients.size===0,localOnly:true,trueLoopbackWS:true,externalRequests:0,limitations:['Downstream snapshot loss with OPEN sockets and pong noise is an explicit fixture.','The city graph is a small explicit real-physics fixture; no Internet/Safari/iPhone or server capacity claim.']};
await writeFile(new URL('pulse-snapshot-watch-ws-result.json',import.meta.url),JSON.stringify(report,null,2));console.log(JSON.stringify(report));if(report.status!=='PASS'||!report.cleanupComplete)process.exitCode=1;
