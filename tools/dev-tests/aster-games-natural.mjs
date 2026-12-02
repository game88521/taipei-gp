import assert from 'node:assert/strict';
import {AsterGamesService} from '../../server/aster-games-service.mjs';
import {ASTER_GAMES_VERSION as V,parseAsterGameRoom,parseAsterGamesReplay,ASTER_GAMES_REPLAY_VERSION} from '../../shared/aster-games.ts';
import {CtfRoadDriver} from '../../shared/orbit-ctf-driver.mjs';
for(const count of[1,4]){
let now=100000;const service=new AsterGamesService({now:()=>now});
const connect=()=>service.accept({readyState:1,bufferedAmount:0,send(){},on(){}});
const c=connect();service.receive(c,{type:'create',v:V,name:'自然護送',mode:'escort'},now);
const r=c.room,clients=[c];for(let n=1;n<count;n++){const peer=connect();service.receive(peer,{type:'join',v:V,name:'自然護送'+n,code:r.code},now);clients.push(peer);}
const base=(peer,type,extra={})=>({type,v:V,code:r.code,runId:r.runId,revision:r.revision,epoch:peer.player.epoch,...extra}),seqs=new Map();
const input=(peer,i)=>{const seq=(seqs.get(peer)??0)+1;seqs.set(peer,seq);service.receive(peer,base(peer,'input',{seq,role:'escort',input:{steer:i.steer,throttle:i.throttle,brake:i.brake,active:true}}),now);};
for(const peer of clients){input(peer,{steer:0,throttle:false,brake:false});service.receive(peer,base(peer,'ready',{ready:true}),now);}service.receive(c,base(c,'start'),now);
const drivers=clients.map(()=>new CtfRoadDriver('casual'));let maxProgress=0,distance=0,last=null;
for(let tick=0;tick<22000&&r.phase!=='finished';tick++){
 now+=1000/60;
 if(tick%2===0)for(let n=0;n<clients.length;n++){const peer=clients[n],a=service.actor(r,peer.player),target=r.actors.find(a=>a.id==='target'),goal={x:target.car.x-Math.sin(target.car.h)*(17+n*10),z:target.car.z-Math.cos(target.car.h)*(17+n*10),y:target.car.y};input(peer,r.phase==='running'?drivers[n].input(a.car,goal,service.world().roads,now):{steer:0,throttle:false,brake:false});}
 service.tick(now);const target=r.actors.find(a=>a.id==='target');maxProgress=Math.max(maxProgress,target.next);if(last)distance+=Math.hypot(last.x-target.car.x,last.z-target.car.z);last={x:target.car.x,z:target.car.z};
 if(tick%1800===0)console.log('escort',count,Math.round((now-100000)/1000),r.phase,target.next,target.car.x.toFixed(1),target.car.z.toFixed(1),'safety',r.safety.toFixed(1),'near',r.nearby);
 assert.ok(parseAsterGameRoom(service.snapshot(r,now)),'strict live snapshot');
}
console.log('natural escort result',count,r.reason,'gates',maxProgress,'distance',distance.toFixed(1),'safety',r.safety.toFixed(1));
assert.equal(r.reason,'complete');assert.ok(distance>300);const archive={v:ASTER_GAMES_REPLAY_VERSION,mode:r.mode,reason:r.reason,duration:Math.ceil(r.recordEnd-r.recordStart),truncated:!!r.eventTruncated,slots:clients.map(p=>p.player.slot),frames:r.frames,events:r.events};assert.ok(parseAsterGamesReplay(archive));service.close();
}
