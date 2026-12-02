import assert from 'node:assert/strict';
import {AsterGamesService} from '../../server/aster-games-service.mjs';
import {ASTER_GAMES_VERSION as V,parseAsterGameRoom,parseAsterGamesReplay,ASTER_GAMES_REPLAY_VERSION} from '../../shared/aster-games.ts';
import {CtfRoadDriver} from '../../shared/orbit-ctf-driver.mjs';
for(const count of[2,4]){
 let now=100000;const service=new AsterGamesService({now:()=>now}),clients=[],seqs=new Map(),drivers=new Map();const connect=()=>service.accept({readyState:1,bufferedAmount:0,send(){},on(){}});
 for(let i=0;i<count;i++){const c=connect();service.receive(c,i?{type:'join',v:V,name:'角色'+i,code:clients[0].room.code}:{type:'create',v:V,name:'角色0',mode:'dual'},now);clients.push(c);}
 const r=clients[0].room,base=(c,type,extra={})=>({type,v:V,code:r.code,runId:r.runId,revision:r.revision,epoch:c.player.epoch,...extra});
 const input=(c,i)=>{const p=c.player,key=p.id+':'+p.epoch,seq=(seqs.get(key)??0)+1;seqs.set(key,seq);service.receive(c,base(c,'input',{seq,role:service.role(r,p),input:i}),now);};
 const neutral=c=>input(c,{steer:0,throttle:false,brake:false,active:true});
 for(const c of clients){neutral(c);service.receive(c,base(c,'ready',{ready:true}),now);}service.receive(clients[0],base(clients[0],'start'),now);
 let handoffs=0,totalDistance=0,last=new Map();
 for(let tick=0;tick<22000&&r.phase!=='finished';tick++){
  now+=1000/60;
  if(r.phase==='handoff'){handoffs++;for(const c of clients){neutral(c);service.receive(c,base(c,'confirm'),now);}assert.equal(r.phase,'countdown');}
  if(tick%2===0){const controls=new Map();for(const a of r.actors){const key=a.id+':'+r.leg;let driver=drivers.get(key);if(!driver){driver=new CtfRoadDriver('casual');drivers.set(key,driver);}const goal=r.course.gates[r.leg===0?r.course.station:r.course.gates.length-1];controls.set(a.team,r.phase==='running'&&!a.arrived?driver.input(a.car,goal,service.world().roads,now):{steer:0,throttle:false,brake:false});}
   for(const c of clients){const role=service.role(r,c.player),i=controls.get(Math.floor(c.player.slot/2));input(c,{steer:role==='steer'?i.steer:0,throttle:role==='pedals'&&i.throttle,brake:role==='pedals'&&i.brake,active:true});}}
  service.tick(now);for(const a of r.actors){const p=last.get(a.id);if(p)totalDistance+=Math.hypot(a.car.x-p.x,a.car.z-p.z);last.set(a.id,{x:a.car.x,z:a.car.z});}assert.ok(parseAsterGameRoom(service.snapshot(r,now)),'strict dual snapshot');
  if(tick%3600===0)console.log('dual',count,Math.round((now-100000)/1000),r.phase,r.leg,r.actors.map(a=>[a.next,a.car.x.toFixed(1),a.car.z.toFixed(1),Math.hypot(a.car.vx,a.car.vz).toFixed(1)]));
 }
 console.log('natural dual result',count,r.reason,'handoffs',handoffs,'distance',totalDistance.toFixed(1),r.actors.map(a=>a.splits));assert.equal(r.reason,'complete');assert.equal(handoffs,1);assert.ok(totalDistance>count/2*300);assert.ok(r.actors.every(a=>a.splits.length===2));
 const archive={v:ASTER_GAMES_REPLAY_VERSION,mode:r.mode,reason:r.reason,duration:Math.ceil(r.recordEnd-r.recordStart),truncated:!!r.eventTruncated,slots:Array.from({length:count},(_,i)=>i),frames:r.frames,events:r.events};assert.ok(parseAsterGamesReplay(archive));service.close();
}
