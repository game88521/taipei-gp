// Rex <game88521@gmail.com>. Real authority + FreeCar, explicit terminal-state fixtures.
// Fixtures position cars near the finish/dock only to isolate deadline ordering, not natural-driving proof.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {SummitCityRaceService} from '../../server/summit-city-race-service.mjs';
import {CedarTeamOrienteerService} from '../../server/cedar-team-orienteer-service.mjs';
import {FreeCar,ROAD_Y} from '../../server/summit-city-physics.mjs';
const STEP=1000/60,END=100000,root=new URL('../../',import.meta.url);
const paths=['server/summit-city-race-service.mjs','server/cedar-team-orienteer-service.mjs','tools/dev-tests/dawn-deadline-node.mjs'];
const hashes=async()=>Object.fromEntries(await Promise.all(paths.map(async p=>[p,createHash('sha256').update(await readFile(new URL(p,root))).digest('hex')])));
const before=await hashes(),world={collider:null,surfaceAt:(_x,_z,_y,out={})=>Object.assign(out,{y:ROAD_Y,seg:null}),spec:()=>({engine:8.5,vmax:46,brake:16,grip:13.5,mass:1})};
const wire=()=>({ws:{readyState:1,bufferedAmount:0,send(){},close(){}}});
function basePlayer(slot,simAt){FreeCar.surface=world.surfaceAt;const car=new FreeCar();car.place(slot*2,0,0,ROAD_Y);return{id:'p'+slot,name:'甲'+slot,slot,car,client:wire(),ready:true,confirmed:true,epoch:0,ack:0,received:0,input:{steer:0,throttle:false,brake:false,handbrake:false,active:true},queue:[],lastInputAt:simAt,disconnectedAt:null,departed:false,next:0,distance:0,finishMs:null,dnf:null,completedLaps:0,lapTimes:[],lastLapAt:END-2000,ghostUntil:0,contactCount:0,motionRevision:0,dwellMs:0,station:null,returned:false,returnedAt:null};}
function fixture(kind,debt,{late=false,paused=false}={}){
 const simAt=END-debt,service=kind==='race'?new SummitCityRaceService({now:()=>END,worldFactory:()=>world}):new CedarTeamOrienteerService({now:()=>END,worldFactory:()=>world});
 const players=new Map([0,1].map(slot=>{const p=basePlayer(slot,simAt);return[p.id,p];}));
 const room={code:'ABCDEF',hostId:'p0',revision:1,phase:paused?'paused':kind==='race'?'racing':'running',matchId:'a'.repeat(24),runId:'b'.repeat(24),startAt:END-2000,endsAt:END,deadlineAt:END,pauseUntil:paused?END+5000:null,simAt,createdAt:END-2000,updatedAt:END-1000,lastBroadcast:END,players,reason:'',events:[],collisions:false};
 if(kind==='race'){
  for(const p of players.values())p.car.v=10;
  room.definition={v:1,car:'sedan',weather:'day',seconds:120};room.route={length:50,start:{x:0,z:0,y:0,h:0},gates:[{x:1,z:8+(late?50:debt/1000*7),y:0}],path:[[0,0],[0,50]],ys:[0,0]};
 }else{
  room.course={map:'roads-v1:12345678',home:{x:0,z:0,y:ROAD_Y,h:0,name:'家'},stations:[{id:'station-1',x:200,z:0,y:ROAD_Y,h:0,name:'站',points:100,length:200,returnLength:200,branch:'甲路'}]};
  room.visited=[{id:'station-1',bySlot:0,at:END-3000}];room.assignments=[];room.score=100;room.banked=0;room.settled=false;
  for(const p of players.values()){p.dwellMs=late?0:1200-Math.min(350,debt*.7);p.station='home';}
 }
 service.rooms.set(room.code,room);return{service,room,players};
}
function execute(kind,debt,stalled,options){const f=fixture(kind,debt,options),start=f.room.simAt;let maxSteps=0;
 if(!stalled){for(let at=start+STEP;at<=END+.0001;at+=STEP)f.service.tick(at);}
 else{for(let i=0;i<20&&!['results','finished'].includes(f.room.phase);i++){const previous=f.room.simAt;f.service.tick(END);maxSteps=Math.max(maxSteps,Math.round((f.room.simAt-previous)/STEP));}}
 return{phase:f.room.phase,reason:f.room.reason,simAt:f.room.simAt,deadline:END,maxSteps,banked:f.room.banked??null,players:[...f.players.values()].map(p=>({finishMs:p.finishMs,dnf:p.dnf,returned:p.returned,returnedAt:p.returnedAt,z:p.car.z}))};
}
const report={status:'FAIL',localOnly:true,networkRequested:false,realFreeCar:true,explicitDeadlineFixtures:true,naturalDrivingClaim:false,cases:[],sourceHashes:before};
function test(name,fn){try{const detail=fn();report.cases.push({name,status:'PASS',detail});}catch(error){report.cases.push({name,status:'FAIL',error:error.message});}}
for(const kind of['race','team'])for(const debt of[100,500,900])test(kind+' deadline debt '+debt+'ms',()=>{
 const control=execute(kind,debt,false),delayed=execute(kind,debt,true);assert.equal(control.phase,kind==='race'?'results':'finished','control fixture must conclude');
 if(kind==='race'){assert.ok(control.players.every(p=>p.finishMs!==null&&!p.dnf),'control must finish before deadline');assert.ok(delayed.players.every(p=>p.finishMs!==null&&!p.dnf),'delayed valid pre-deadline movement must still finish');for(let i=0;i<2;i++)assert.ok(Math.abs(control.players[i].finishMs-delayed.players[i].finishMs)<.001);}
 else{assert.equal(control.reason,'complete');assert.equal(delayed.reason,'complete','pre-deadline docking must not be settled early');assert.equal(delayed.banked,100);assert.deepEqual(delayed.players.map(p=>p.returned),[true,true]);}
 assert.ok(delayed.maxSteps<=(kind==='race'?12:16),'per-call step bound must remain');assert.ok(delayed.simAt<=END+.001);return{control,delayed};
});
for(const kind of['race','team'])test(kind+' late movement cannot score',()=>{const result=execute(kind,500,true,{late:true});assert.equal(result.phase,kind==='race'?'results':'finished');if(kind==='race')assert.ok(result.players.every(p=>p.finishMs===null&&p.dnf));else{assert.equal(result.reason,'timeout');assert.equal(result.banked,0);}assert.ok(result.simAt<=END+.001);return result;});
for(const kind of['race','team'])test(kind+' post-deadline input cannot alter the owed interval',()=>{
 const{service,room,players}=fixture(kind,500),p=players.get('p0'),client=p.client;client.player=p;client.room=room;const input=structuredClone(p.input),last=p.lastInputAt;
 if(kind==='race')service.receive(client,{type:'input',matchId:room.matchId,revision:1,motionRevision:0,seq:1,steer:1,throttle:true,brake:false,handbrake:false},END+1);
 else{service.gate=()=>[room,p];service.receive(client,{type:'input',seq:1,input:{steer:1,throttle:true,brake:false,active:true}},END+1);}
 assert.deepEqual(p.input,input);assert.equal(p.lastInputAt,last);return{lastAcceptedAt:last,deadline:END,rejectedAt:END+1};
});
test('paused team expires without replaying its paused interval',()=>{const result=execute('team',500,true,{paused:true});assert.equal(result.reason,'timeout');assert.equal(result.banked,0);return result;});
for(const kind of['race','team'])test(kind+' deferred shared slice does not adjudicate or spend a step',()=>{
 const{service,room,players}=fixture(kind,500),at=room.simAt;service.dawnBudget={run:()=>false};service.tick(END);assert.equal(room.simAt,at);assert.equal(room.phase,kind==='race'?'racing':'running');
 service.dawnBudget=null;for(let i=0;i<20&&!['results','finished'].includes(room.phase);i++)service.tick(END);
 if(kind==='race')assert.ok([...players.values()].every(p=>p.finishMs!==null&&!p.dnf));else assert.equal(room.reason,'complete');return{phase:room.phase,reason:room.reason};
});
test('over one second simulation interruption stays explicit',()=>{const result=execute('race',1200,true);assert.ok(result.players.every(p=>p.dnf==='伺服器模擬中斷'));return result;});
report.sourceUnchanged=JSON.stringify(before)===JSON.stringify(await hashes());report.summary={PASS:report.cases.filter(c=>c.status==='PASS').length,FAIL:report.cases.filter(c=>c.status==='FAIL').length};report.status=!report.summary.FAIL&&report.sourceUnchanged?'PASS':'FAIL';
const evidence='dawn-deadline-'+Date.now()+'.json';await writeFile(new URL(evidence,import.meta.url),JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({status:report.status,...report.summary,evidence,cases:report.cases.map(({name,status,error})=>({name,status,error}))}));if(report.status!=='PASS')process.exitCode=1;
