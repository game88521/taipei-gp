import {dawnSendRaw} from './dawn-send.mjs';
import {dawnStep,dawnRooms,dawnDrained} from './dawn-runtime-budget.mjs';
// Rex <game88521@gmail.com>. Four humans, two equal escort rounds and an independent NPC.
import {randomBytes,timingSafeEqual} from 'node:crypto';
import {FreeCar,streetContact} from './summit-city-physics.mjs';
import {realCityWorld} from './summit-city-race-service.mjs';
import {CtfRoadDriver} from '../shared/orbit-ctf-driver.mjs';
import {createCedarCourse,cedarIdle,cedarNeutral,cedarPose,cedarNear,cedarCrossed,parseCedarControl,validCedarPose,cedarExact} from '../shared/cedar-city-games.ts';
import {CEDAR_ESCORT_VERSION as V,CEDAR_ESCORT_REPLAY_VERSION as RV,CEDAR_ESCORT_GRACE_MS as GRACE,CEDAR_ESCORT_ROUND_MS as DURATION,cedarEscortCode,compareCedarEscortRounds} from '../shared/cedar-escort.ts';
const id=n=>randomBytes(n).toString('hex'),token=(a,b)=>typeof a==='string'&&typeof b==='string'&&/^[a-f0-9]{64}$/.test(a)&&/^[a-f0-9]{64}$/.test(b)&&timingSafeEqual(Buffer.from(a),Buffer.from(b));
const stop=c=>{c.vx=c.vz=c.w=0;},safeName=n=>typeof n==='string'&&n.trim().length>0&&n.trim().length<=20&&!/[\x00-\x1f\x7f<>]/.test(n);
export class CedarEscortService{
 constructor(o={}){this.now=o.now??Date.now;this.worldFactory=o.worldFactory??realCityWorld;this.worldRef=null;this.rooms=new Map();this.clients=new Set();this.maxRooms=o.maxRooms??2;this.maxClients=o.maxClients??24;this.closed=false;}
 world(){return this.worldRef??=this.worldFactory();}
 send(c,m){this.sendRaw(c,JSON.stringify(m));}
 sendRaw(c,raw){return dawnSendRaw(c.ws,raw,262144,'攻防護送連線已關閉',this.dawnNetwork);}
 accept(ws){if(this.closed||this.clients.size>=this.maxClients){ws.close(1013,'攻防護送連線已關閉');return null;}const c={ws,room:null,player:null,alive:true,count:0,window:this.now()};this.clients.add(c);this.send(c,{type:'hello',v:V});ws.on('pong',()=>c.alive=true);ws.on('message',raw=>{if(!this.clients.has(c)||this.closed)return;const now=this.now();if(now-c.window>=1000){c.count=0;c.window=now;}if(++c.count>90||raw.length>4096){ws.close(1008,'攻防護送連線已關閉');return;}try{const m=JSON.parse(String(raw));if(!m||typeof m!=='object'||Array.isArray(m))throw Error('攻防護送要求無效，請核對人數、角色、控制與原期限');this.receive(c,m,now);}catch(e){this.send(c,{type:'error',message:String(e.message).slice(0,120)});}});ws.on('close',()=>this.drop(c));ws.on('error',()=>this.drop(c));return c;}
 gate(c,m,extra=''){const r=c.room,p=c.player;if(!r||!p||p.client!==c||!cedarExact(m,'type,v,code,runId,revision,epoch'+(extra?','+extra:''))||m.v!==V||m.code!==r.code||m.runId!==r.runId||m.revision!==r.revision||m.epoch!==p.epoch)throw Error('攻防護送場次、角色或版本已更新');return[r,p];}
 receive(c,m,now=this.now()){
  if(['create','join','resume'].includes(m.type)){
   if(c.room||m.v!==V)throw Error('請先離房或更新攻防護送版本');let r,p;
   if(m.type==='resume'){
    if(!cedarExact(m,'type,v,code,selfId,token')||!cedarEscortCode(m.code))throw Error('續接格式無效');r=this.rooms.get(m.code);p=r?.players.get(m.selfId);
    if(!r||!p||p.client||p.departed||p.disconnectedAt===null||now>=p.disconnectedAt+GRACE||r.phase==='finished'||!token(m.token,p.token))throw Error('原席失效或仍在線');
    p.epoch++;p.seq=p.ack=0;p.ready=p.confirmed=p.neutral=false;p.input=cedarIdle();p.lastInputAt=-Infinity;p.disconnectedAt=null;r.revision++;
   }else{
    if(!cedarExact(m,m.type==='create'?'type,v,name':'type,v,name,code')||!safeName(m.name))throw Error('請填1～20字暱稱');
    if(m.type==='create'){
     if(this.rooms.size>=this.maxRooms)throw Error('攻防護送要求無效，請核對人數、角色、控制與原期限');let code;do{code=Array.from(randomBytes(6),n=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n%32]).join('');}while(this.rooms.has(code));
     r={code,runId:id(12),hostId:'',revision:1,round:0,phase:'lobby',reason:'',players:new Map(),actors:[],course:createCedarCourse(this.world().roads),results:[],winner:null,next:0,safety:100,nearby:0,dwell:0,startAt:null,endsAt:null,pauseUntil:null,matchEndsAt:null,simAt:now,updatedAt:now,lastBroadcast:-Infinity,roundElapsed:0,recordStart:null,lastFrame:-Infinity,frames:[],events:[],truncated:false,pairHits:new Map(),damageWindow:0,damageTotal:0};this.rooms.set(code,r);
    }else{if(!cedarEscortCode(m.code))throw Error('攻防護送要求無效，請核對人數、角色、控制與原期限');r=this.rooms.get(m.code);if(!r||r.phase!=='lobby'||r.players.size>=4)throw Error('攻防護送要求無效，請核對人數、角色、控制與原期限');}
    const slot=[0,1,2,3].find(s=>![...r.players.values()].some(q=>q.slot===s));p={id:id(10),token:id(32),slot,name:m.name.trim(),client:null,ready:false,confirmed:false,neutral:false,input:cedarIdle(),lastInputAt:-Infinity,epoch:0,seq:0,ack:0,disconnectedAt:null,departed:false};r.players.set(p.id,p);if(!r.hostId)r.hostId=p.id;r.revision++;for(const q of r.players.values())q.ready=q.confirmed=false;this.place(r);
   }
   c.room=r;c.player=p;p.client=c;r.updatedAt=now;this.send(c,{type:'welcome',selfId:p.id,token:p.token,room:this.snapshot(r,now)});this.broadcast(r,now,true);return;
  }
  if(m.type==='input'){
   const[r,p]=this.gate(c,m,'seq,input'),control=parseCedarControl(m.input);
   if(!control||!Number.isSafeInteger(m.seq)||m.seq<=p.seq||m.seq>p.seq+120||m.seq>1e9)throw Error('攻防護送輸入或序號無效');
   if((r.phase!=='running'||!p.confirmed)&&!cedarNeutral(control))throw Error('請放開全部操控並確認目前攻守');
   p.seq=p.ack=m.seq;p.input=control;p.lastInputAt=now;p.neutral=cedarNeutral(control);r.updatedAt=now;return;
  }
  if(m.type==='ready'||m.type==='confirm'){
   const[r,p]=this.gate(c,m,m.type==='ready'?'ready':'');if(!p.neutral||now-p.lastInputAt>800)throw Error('請先放開全部操控');
   if(m.type==='ready'){if(r.phase!=='lobby'||typeof m.ready!=='boolean')throw Error('攻防護送要求無效，請核對人數、角色、控制與原期限');p.ready=p.confirmed=m.ready;}
   else{if(!['paused','intermission'].includes(r.phase))throw Error('攻防護送要求無效，請核對人數、角色、控制與原期限');p.confirmed=true;}
   if(['paused','intermission'].includes(r.phase)&&[...r.players.values()].every(q=>q.client&&q.confirmed&&q.neutral&&now-q.lastInputAt<=800)){
    if(r.pauseUntil!==null&&now>=r.pauseUntil)throw Error('原續接期限已到');r.phase='countdown';r.startAt=now+3000;r.endsAt??=r.startAt+DURATION;r.simAt=r.startAt;r.pauseUntil=null;this.event(r,now,'resume');
   }this.broadcast(r,now,true);return;
  }
  if(m.type==='start'){
   const[r,p]=this.gate(c,m);if(p.id!==r.hostId||r.phase!=='lobby'||r.players.size!==4||![...r.players.values()].every(q=>q.client&&q.ready&&q.confirmed&&q.neutral&&now-q.lastInputAt<800))throw Error('攻防護送需要4位真人全部放開並準備');
   r.recordStart=now;r.matchEndsAt=now+420000;r.phase='countdown';r.startAt=now+3000;r.endsAt=r.startAt+DURATION;r.simAt=r.startAt;this.event(r,now,'start');this.record(r,now);this.broadcast(r,now,true);return;
  }
  if(m.type==='leave'){
   const[r,p]=this.gate(c,m);if(!['lobby','finished'].includes(r.phase))this.finish(r,'aborted',now);p.client=null;p.token='';p.departed=true;p.disconnectedAt=now;c.room=c.player=null;
   if(r.phase==='lobby'){r.players.delete(p.id);r.revision++;if(r.hostId===p.id)r.hostId=r.players.keys().next().value;this.place(r);}if([...r.players.values()].every(q=>q.departed))this.rooms.delete(r.code);else this.broadcast(r,now,true);this.send(c,{type:'left'});return;
  }
  if(m.type==='again'){
   const[r,p]=this.gate(c,m);if(p.id!==r.hostId||r.phase!=='finished'||r.players.size!==4||![...r.players.values()].every(q=>q.client))throw Error('攻防護送要求無效，請核對人數、角色、控制與原期限');
   r.runId=id(12);r.revision++;r.round=0;r.phase='lobby';r.reason='';r.results=[];r.winner=null;r.startAt=r.endsAt=r.pauseUntil=r.matchEndsAt=r.recordStart=null;r.frames=[];r.events=[];r.replayRaw=null;r.truncated=false;r.lastFrame=-Infinity;for(const q of r.players.values())this.resetInput(q);this.place(r);this.broadcast(r,now,true);return;
  }
  if(m.type==='replay'){
   const[r]=this.gate(c,m,'offset');if(r.phase!=='finished'||!Number.isSafeInteger(m.offset)||m.offset<0||m.offset%16000)throw Error('攻防護送要求無效，請核對人數、角色、控制與原期限');
   r.replayRaw??=JSON.stringify({v:RV,mode:'escort-versus',course:r.course,results:r.results,winner:r.winner,reason:r.reason,truncated:r.truncated,frames:r.frames,events:r.events});if(r.replayRaw.length>2200000||m.offset>=r.replayRaw.length)throw Error('攻防護送要求無效，請核對人數、角色、控制與原期限');this.send(c,{type:'replay-part',v:RV,runId:r.runId,offset:m.offset,total:r.replayRaw.length,data:r.replayRaw.slice(m.offset,m.offset+16000)});return;
  }
  throw Error('攻防護送要求無效，請核對人數、角色、控制與原期限');
 }
 resetInput(p){p.epoch++;p.seq=p.ack=0;p.ready=p.confirmed=p.neutral=false;p.input=cedarIdle();p.lastInputAt=-Infinity;}
 actor(r,p){return r.actors.find(a=>a.slot===p.slot);}
 place(r){
  const w=this.world();FreeCar.surface=w.surfaceAt;r.actors=[];r.next=0;r.safety=100;r.nearby=r.dwell=r.roundElapsed=0;r.pairHits=new Map();r.damageLog=[];r.recovering=false;r.driver=new CtfRoadDriver('casual');
  const add=(slot,s,back=0)=>{const car=new FreeCar();car.spec=w.spec('sedan');const p=r.course.path[Math.min(r.course.path.length-1,s+2)],q=r.course.path[s],h=Math.atan2(p.x-q.x,p.z-q.z);car.place(q.x-Math.sin(h)*back+Math.cos(h)*1.85,q.z-Math.cos(h)*back-Math.sin(h)*1.85,h,q.y);r.actors.push({id:slot===4?'target':'player-'+slot,slot,car,lastWall:-Infinity});};
  add(4,0);let d=0,a=0;for(const p of[...r.players.values()].sort((a,b)=>a.slot-b.slot)){if(p.slot%2===r.round)add(p.slot,0,12+d++*9);else add(p.slot,20+a++*5);}
 }
 event(r,at,kind,slot=-1,impact=0,damage=0){if(r.recordStart===null)return;if(r.events.length>=(kind==='finish'?1000:999)){r.truncated=true;return;}r.events.push({t:Math.max(0,Math.round(at-r.recordStart)),round:r.round,kind,slot,impact:Math.round(Math.min(150,impact)*100)/100,damage:Math.round(damage*1000)/1000});}
 record(r,at,force=false){if(r.recordStart===null||!force&&at-r.lastFrame<200-.001)return;if(r.frames.length>=2200){r.truncated=true;return;}r.lastFrame=at;r.frames.push({t:Math.max(0,Math.round(at-r.recordStart)),round:r.round,next:r.next,safety:Math.round(r.safety*1000)/1000,actors:r.actors.map(a=>({id:a.id,pose:Object.fromEntries(Object.entries(cedarPose(a.car)).map(([k,v])=>[k,k==='h'?Math.atan2(Math.sin(Math.round(v*10000)/10000),Math.cos(Math.round(v*10000)/10000)):Math.round(v*10000)/10000]))}))});}
 snapshot(r,now=this.now()){return{v:V,mode:'escort-versus',code:r.code,runId:r.runId,hostId:r.hostId,revision:r.revision,round:r.round,defendTeam:r.round,phase:r.phase,reason:r.reason,serverTime:now,startAt:r.startAt,endsAt:r.endsAt,pauseUntil:r.pauseUntil,course:r.course,players:[...r.players.values()].sort((a,b)=>a.slot-b.slot).map(p=>({id:p.id,slot:p.slot,name:p.name,team:p.slot%2,role:p.slot%2===r.round?'defend':'attack',connected:!!p.client,ready:p.ready,confirmed:p.confirmed,neutral:p.neutral,epoch:p.epoch,ack:p.ack,expiresAt:p.disconnectedAt===null?null:p.disconnectedAt+GRACE})),actors:r.actors.map(a=>({id:a.id,slot:a.slot,pose:cedarPose(a.car)})),next:r.next,safety:r.safety,nearby:r.nearby,spawnProtected:r.next<3,results:r.results.map(x=>({...x})),winner:r.winner,events:r.events.slice(-16)};}
 broadcast(r,now=this.now(),full=false){r.lastBroadcast=now;const room=this.snapshot(r,now);if(!full)delete room.course;const raw=JSON.stringify({type:full?'room':'state',room});for(const p of r.players.values())if(p.client)this.sendRaw(p.client,raw);}
 pause(r,at){if(!['countdown','running','intermission'].includes(r.phase))return;r.phase='paused';r.pauseUntil??=at+GRACE;r.revision++;for(const p of r.players.values()){p.input=cedarIdle();p.confirmed=p.neutral=false;}for(const a of r.actors)stop(a.car);this.event(r,at,'pause');}
 finish(r,reason,at){if(r.phase==='finished')return;r.phase='finished';r.reason=reason;r.startAt??=at;r.endsAt??=at;r.pauseUntil=null;for(const a of r.actors)stop(a.car);for(const p of r.players.values())p.input=cedarIdle();if(reason==='complete'){const cmp=compareCedarEscortRounds(r.results[0],r.results[1]);r.winner=cmp===0?null:cmp>0?0:1;}else r.winner=null;this.event(r,at,'finish');this.record(r,at,true);this.broadcast(r,at,true);}
 endRound(r,reason,at){
  if(r.phase!=='running')return;r.results.push({defendTeam:r.round,reason,completed:reason==='complete',gates:r.next,safety:Math.round(r.safety*1000)/1000,elapsedMs:Math.min(DURATION,Math.max(0,Math.round(r.roundElapsed)))});this.event(r,at,'round-end');this.record(r,at,true);
  if(r.round===1){this.finish(r,'complete',at);return;}
  r.round=1;r.phase='intermission';r.revision++;r.startAt=at;r.endsAt=null;r.pauseUntil=null;for(const p of r.players.values())this.resetInput(p);this.place(r);this.event(r,at,'round');this.broadcast(r,at,true);
 }
 damage(r,at,slot,impact,scale){r.damageLog=r.damageLog.filter(hit=>at-hit.at<1000);const total=r.damageLog.reduce((n,hit)=>n+hit.amount,0),amount=Math.min(25,impact*scale,35-total,r.safety);if(amount<=1e-9)return;r.damageLog.push({at,amount});r.safety=Math.max(0,r.safety-amount);this.event(r,at,'collision',slot,impact,amount);}
 simulate(r,at){
  const w=this.world(),fresh=p=>!!p.client&&p.confirmed&&p.input.active&&at-p.lastInputAt<500,target=r.actors.find(a=>a.slot===4),before={x:target.car.x,z:target.car.z,y:target.car.y};FreeCar.surface=w.surfaceAt;r.roundElapsed+=1000/60;
  r.nearby=[...r.players.values()].filter(p=>p.slot%2===r.round&&fresh(p)&&cedarNear(this.actor(r,p).car,target.car,85)).length;
  for(const a of r.actors){let input=cedarIdle();if(a.slot===4&&r.nearby){input=r.driver.input(a.car,r.course.gates[r.next]??r.course.gates.at(-1),w.roads,at);if(r.driver.reverseUntil>at&&!r.recovering){r.recovering=true;this.event(r,at,'recovery',4);}if(r.driver.reverseUntil<=at)r.recovering=false;}else if(a.slot!==4){const p=[...r.players.values()].find(p=>p.slot===a.slot);if(p&&fresh(p))input=p.input;}
   a.car.drift=false;const hit=a.car.update(1/60,input.steer,input.active&&input.throttle,input.active&&input.brake,w.collider);if(!input.active){a.car.vx*=.78;a.car.vz*=.78;a.car.w*=.65;}if(!validCedarPose(cedarPose(a.car))){this.finish(r,'simulation',at);return;}if(a.slot===4&&hit>2&&at-a.lastWall>700){a.lastWall=at;this.damage(r,at,4,hit,1.4);}
  }
  // The first ordered 60m is a one-way, non-colliding birth corridor. Never respawn on reconnect.
  if(r.next>=3)for(let i=0;i<r.actors.length;i++)for(let j=i+1;j<r.actors.length;j++){const a=r.actors[i],b=r.actors[j],hit=streetContact(a.car,b.car),key=[a.slot,b.slot].sort().join(':');if(hit.touch&&hit.impact>1&&at-(r.pairHits.get(key)??-Infinity)>600){r.pairHits.set(key,at);if(a.slot===4||b.slot===4)this.damage(r,at,a.slot===4?b.slot:a.slot,hit.impact,1.5);}}
  const goal=r.course.gates[r.next],last=r.next===r.course.gates.length-1;if(goal&&r.next<r.course.gates.length-1&&cedarCrossed(before,target.car,goal)){r.next++;r.driver.goal=null;this.event(r,at,'gate',4);}
  if(last&&cedarNear(target.car,goal)&&Math.hypot(target.car.vx,target.car.vz)<1.8&&r.nearby>0)r.dwell+=1000/60;else r.dwell=0;
  r.safety=Math.max(0,r.safety-(r.nearby?.035:.4)/60);if(r.safety<=0){this.endRound(r,'safety',at);return;}if(r.dwell>=1000){r.next++;this.endRound(r,'complete',at);return;}this.record(r,at);
 }
 tick(now=this.now()){
  for(const r of dawnRooms(this)){
   const all=[...r.players.values()];if(!all.length){this.rooms.delete(r.code);continue;}
   if(all.every(p=>!p.client&&(p.departed||p.disconnectedAt!==null&&now>=p.disconnectedAt+GRACE))){if(!['lobby','finished'].includes(r.phase))this.finish(r,'disconnected',r.pauseUntil??now);this.rooms.delete(r.code);continue;}
   if(now-r.updatedAt>20*60000){if(!['lobby','finished'].includes(r.phase))this.finish(r,'aborted',now);for(const p of all)if(p.client){this.send(p.client,{type:'expired'});p.client.room=p.client.player=null;}this.rooms.delete(r.code);continue;}
   for(const p of all)if(!p.client&&p.disconnectedAt!==null&&now>=p.disconnectedAt+GRACE){if(!['lobby','finished'].includes(r.phase)){this.finish(r,'disconnected',Math.min(now,p.disconnectedAt+GRACE));break;}if(r.phase==='lobby'){r.players.delete(p.id);r.revision++;if(r.hostId===p.id)r.hostId=r.players.keys().next().value;this.place(r);}}
   if(r.phase==='finished')continue;
   if(['countdown','running'].includes(r.phase)&&all.some(p=>now-p.lastInputAt>1200))this.pause(r,now);
   if(r.phase==='paused'&&now>=r.pauseUntil){this.finish(r,'disconnected',r.pauseUntil);continue;}
   if(r.matchEndsAt!==null&&now>=r.matchEndsAt){this.finish(r,'aborted',r.matchEndsAt);continue;}
   if(['countdown','running'].includes(r.phase)&&r.endsAt!==null&&now>=r.endsAt&&(r.phase!=='running'||dawnDrained(this,r,r.endsAt))){r.phase='running';this.endRound(r,'timeout',now);continue;}
   if(r.phase==='countdown'&&now>=r.startAt){r.phase='running';r.simAt=now;}
   if(r.phase==='running'){if(now-r.simAt>1000){this.finish(r,'simulation',now);continue;}let steps=0;while(r.phase==='running'&&r.simAt+1000/60<=Math.min(now,this.dawnManaged?(r.endsAt??now):now)+.0001&&steps++<16){if(!dawnStep(this,()=>{r.simAt+=1000/60;this.simulate(r,r.simAt);}))break;}}
   if(now-r.lastBroadcast>=100)this.broadcast(r,now);
  }
 }
 drop(c){if(!this.clients.delete(c))return;const r=c.room,p=c.player;c.room=c.player=null;if(r&&p&&p.client===c){p.client=null;p.disconnectedAt=this.now();p.input=cedarIdle();p.confirmed=p.neutral=false;this.pause(r,this.now());this.broadcast(r,this.now(),true);}}
 heartbeat(){for(const c of this.clients){if(!c.alive){c.ws.terminate?.();this.drop(c);}else{c.alive=false;try{c.ws.ping();}catch{this.drop(c);}}}}
 close(){this.closed=true;for(const c of this.clients){c.room=c.player=null;try{c.ws.close(1001,'攻防護送連線已關閉');}catch{}}this.clients.clear();this.rooms.clear();this.worldRef=null;}
}
