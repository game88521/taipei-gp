import {dawnSendRaw} from './dawn-send.mjs';
import {dawnStep,dawnRooms,dawnDrained} from './dawn-runtime-budget.mjs';
// Rex <game88521@gmail.com>. All movement, shared controls and progress are server owned.
import {randomBytes,timingSafeEqual} from 'node:crypto';
import {ASTER_GAMES_VERSION as V,ASTER_GAMES_REPLAY_VERSION,ASTER_GAMES_GRACE_MS,ASTER_GAMES_DURATION_MS,parseAsterGameInput,asterGameNeutral,asterGamesCode,validAsterGamePose} from '../shared/aster-games.ts';
import {FreeCar,streetContact} from './summit-city-physics.mjs';
import {realCityWorld} from './summit-city-race-service.mjs';
import {createConvoy} from './frontier-convoy-service.mjs';
import {CtfRoadDriver} from '../shared/orbit-ctf-driver.mjs';
import {readFileSync} from 'node:fs';
import {prepareOrbitMessage} from './orbit-broadcast.mjs';
import {CedarTransportMetrics,CedarDelayWindow} from './cedar-network-metrics.mjs';
import {createCedarAsterReplay,CEDAR_ASTER_REPLAY_VERSION,CEDAR_ASTER_REPLAY_MAX_CHARS} from '../shared/cedar-aster-replay.ts';
const CEDAR_STATE_VERSION='cedar-aster-state-v1',cityStamp=JSON.parse(readFileSync(new URL('../shared/nexus-coop-city.json',import.meta.url),'utf8')).stamp;
const id=n=>randomBytes(n).toString('hex'),idle=()=>({steer:0,throttle:false,brake:false,active:false}),angle=h=>Math.atan2(Math.sin(h),Math.cos(h));
const exact=(m,s)=>Object.keys(m).sort().join(',')===s.split(',').sort().join(','),num=(x,a,b)=>typeof x==='number'&&Number.isFinite(x)&&x>=a&&x<=b;
const pose=c=>({x:c.x,z:c.z,y:c.y,h:angle(c.h),vx:c.vx,vz:c.vz,w:c.w,vy:c.vy,steer:c.steer,pitch:c.pitch,roll:c.roll});
const recordPose=c=>Object.fromEntries(Object.entries(pose(c)).map(([k,v])=>[k,k==='h'?angle(Math.round(v*10000)/10000):Math.round(v*10000)/10000]));
const sameToken=(a,b)=>typeof a==='string'&&typeof b==='string'&&/^[a-f0-9]{64}$/.test(a)&&/^[a-f0-9]{64}$/.test(b)&&timingSafeEqual(Buffer.from(a),Buffer.from(b));
const brake=c=>{c.vx*=.78;c.vz*=.78;c.w*=.65;if(Math.hypot(c.vx,c.vz)<.03)c.vx=c.vz=c.w=0;};
const near=(a,b,r=9)=>Math.hypot(a.x-b.x,a.z-b.z)<=r&&Math.abs(a.y-b.y)<1.5;
/** A displacement guard also covers collision separation; no recovery changes pose or next gate. */
export function asterGameCrossed(a,b,g,r=9){const dx=b.x-a.x,dz=b.z-a.z;if(Math.hypot(dx,dz)>4||Math.abs(a.y-b.y)>1.2)return false;const t=Math.max(0,Math.min(1,((g.x-a.x)*dx+(g.z-a.z)*dz)/(dx*dx+dz*dz||1)));return near({x:a.x+t*dx,z:a.z+t*dz,y:a.y+t*(b.y-a.y)},g,r);}
export function asterGamesCourse(roads){
 const leg=createConvoy(roads,'south-loop').legs[0],arc=[0];for(let i=1;i<leg.path.length;i++)arc.push(arc.at(-1)+Math.hypot(leg.path[i][0]-leg.path[i-1][0],leg.path[i][1]-leg.path[i-1][1]));
 if(arc.at(-1)<380)throw Error('城市合作路線不足');
 const at=s=>{let i=1;while(arc[i]<s)i++;const t=(s-arc[i-1])/(arc[i]-arc[i-1]);return{x:leg.path[i-1][0]+(leg.path[i][0]-leg.path[i-1][0])*t,z:leg.path[i-1][1]+(leg.path[i][1]-leg.path[i-1][1])*t,y:leg.ys[i-1]+(leg.ys[i]-leg.ys[i-1])*t};};
 const path=Array.from({length:91},(_,i)=>at(i*4)),gates=Array.from({length:18},(_,i)=>at((i+1)*20));
 return{path,gates,station:8,length:360};
}
export class AsterGamesService{
 constructor(o={}){this.now=o.now??Date.now;this.worldFactory=o.worldFactory??realCityWorld;this.worldRef=null;this.rooms=new Map();this.clients=new Set();this.maxRooms=o.maxRooms??2;this.maxClients=o.maxClients??24;this.closed=false;this.cedarTransport=new CedarTransportMetrics();this.cedarAckDelay=new CedarDelayWindow();}
 world(){return this.worldRef??=this.worldFactory();}
 send(c,m,prepared){return dawnSendRaw(c.ws,prepared??prepareOrbitMessage(m),262144,'連線過慢',this.dawnNetwork);}
 accept(ws){if(this.closed||this.clients.size>=this.maxClients){ws.close(1013,'合作服務已滿');return null;}const c={ws,room:null,player:null,alive:true,window:this.now(),count:0};this.clients.add(c);this.send(c,{type:'hello',v:V,replayVersion:ASTER_GAMES_REPLAY_VERSION,cedarReplayVersion:CEDAR_ASTER_REPLAY_VERSION,cedarStateVersion:CEDAR_STATE_VERSION});ws.on('pong',()=>c.alive=true);ws.on('message',bytes=>{if(this.closed||!this.clients.has(c))return;const now=this.now();if(now-c.window>=1000){c.window=now;c.count=0;}if(++c.count>90||bytes.length>4096){ws.close(1008,'合作訊息超限');return;}try{const m=JSON.parse(String(bytes));if(!m||typeof m!=='object'||Array.isArray(m)||typeof m.type!=='string')throw Error('訊息格式無效');this.receive(c,m,now);}catch(e){this.send(c,{type:'error',message:String(e.message).slice(0,120)});}});ws.on('close',()=>this.drop(c));ws.on('error',()=>this.drop(c));return c;}
 gate(c,m,fields){const r=c.room,p=c.player;if(!r||!p||p.client!==c||!exact(m,'type,v,code,runId,revision,epoch'+(fields?','+fields:''))||m.v!==V||m.code!==r.code||m.runId!==r.runId||m.revision!==r.revision||m.epoch!==p.epoch)throw Error('房間、角色或操控版本已更新');return[r,p];}
 receive(c,m,now=this.now()){
  if(m.type==='sync'){
   const r=c.room,p=c.player;if(!r||!p||p.client!==c||!exact(m,'type,v,code,runId,revision,epoch')||m.v!==V||m.code!==r.code||typeof m.runId!=='string'||!/^[a-f0-9]{24}$/.test(m.runId)||!Number.isSafeInteger(m.revision)||m.revision<0||m.revision>r.revision||!Number.isSafeInteger(m.epoch)||m.epoch<0||m.epoch>p.epoch)throw Error('合作同步要求無效');
   if(now-(c.cedarSyncAt??-Infinity)<250)return;c.cedarSyncAt=now;c.cedarStateEnabled=true;this.send(c,{type:'room',room:this.snapshot(r,now)});return;
  }
  if(['create','join','resume'].includes(m.type)){
   if(c.room||m.v!==V)throw Error('請先離房或更新合作服務版本');let r,p;
   if(m.type==='resume'){
    if(!exact(m,'type,v,code,selfId,token')||!asterGamesCode(m.code))throw Error('續接格式無效');r=this.rooms.get(m.code);p=r?.players.get(m.selfId);if(!r||!p||p.client||p.disconnectedAt===null||now-p.disconnectedAt>ASTER_GAMES_GRACE_MS||!sameToken(m.token,p.token))throw Error('原席位已失效或仍在線');
    p.epoch++;p.confirmed=p.ready=p.neutral=false;p.input=idle();p.lastInputAt=-Infinity;p.seq=0;p.ack=0;p.disconnectedAt=null;r.revision++;this.event(r,now,'resume',p.slot,0);
   }else{
    if(!exact(m,m.type==='create'?'type,v,name,mode':'type,v,name,code')||typeof m.name!=='string'||!m.name.trim()||m.name.trim().length>20||/[\x00-\x1f\x7f<>]/.test(m.name))throw Error('請填1～20字暱稱');
    if(m.type==='create'){
     if(!['dual','escort'].includes(m.mode)||this.rooms.size>=this.maxRooms)throw Error('玩法無效或合作房已滿');let code;do{code=Array.from(randomBytes(6),n=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n%32]).join('');}while(this.rooms.has(code));
     r={code,runId:id(12),hostId:'',mode:m.mode,phase:'lobby',reason:'',revision:1,players:new Map(),actors:[],course:asterGamesCourse(this.world().roads),leg:0,winner:null,startAt:null,endsAt:null,simAt:now,updatedAt:now,lastBroadcast:-Infinity,segmentStart:now,segmentElapsed:0,pendingPhase:'running',safety:100,nearby:0,events:[],frames:[],lastFrame:-Infinity,recordStart:null,recordEnd:null,replayRaw:null};this.rooms.set(code,r);
    }else{if(!asterGamesCode(m.code))throw Error('請填六碼房間碼');r=this.rooms.get(m.code);if(!r||r.phase!=='lobby'||r.players.size>=4)throw Error('房間不存在、已開始或已滿');}
    const slot=[0,1,2,3].find(s=>![...r.players.values()].some(q=>q.slot===s));p={id:id(10),token:id(32),slot,name:m.name.trim(),client:null,epoch:0,seq:0,ack:0,ready:false,confirmed:false,neutral:false,input:idle(),lastInputAt:-Infinity,disconnectedAt:null};r.players.set(p.id,p);if(!r.hostId)r.hostId=p.id;r.revision++;this.place(r);for(const q of r.players.values())q.ready=q.confirmed=false;
   }
   c.room=r;c.player=p;p.client=c;r.updatedAt=now;this.send(c,{type:'welcome',selfId:p.id,token:p.token,room:this.snapshot(r,now)});this.broadcast(r,now);return;
  }
  if(m.type==='leave'){
   const[r,p]=this.gate(c,m,'');if(r.phase!=='lobby'&&r.phase!=='finished')this.finish(r,'aborted',now);r.players.delete(p.id);p.token='';p.client=null;c.player=c.room=null;if(!r.players.size)this.rooms.delete(r.code);else{if(r.hostId===p.id)r.hostId=r.players.keys().next().value;if(r.phase==='lobby'){r.revision++;for(const q of r.players.values())q.ready=q.confirmed=false;this.place(r);}else{ // Keep the immutable run roster in results until everyone has left.
     r.players.set(p.id,{...p,client:null,disconnectedAt:now,departed:true});}
    this.broadcast(r,now);}this.send(c,{type:'left'});return;
  }
  if(m.type==='input'){
   const[r,p]=this.gate(c,m,'seq,role,input');const role=this.role(r,p),input=parseAsterGameInput(m.input,role);if(m.role!==role||!Number.isSafeInteger(m.seq)||m.seq<=p.seq||m.seq>p.seq+120||m.seq>1e9||!input)throw Error('輸入序號或角色權限無效');
   if(!['running'].includes(r.phase)&&!asterGameNeutral(input))throw Error('請放開全部操控，再確認角色');if(!p.confirmed&&r.phase==='running'&&!asterGameNeutral(input))throw Error('請先確認恢復操控');p.seq=p.ack=m.seq;p.cedarAckAt=now;p.input=input;p.lastInputAt=now;p.neutral=asterGameNeutral(input);r.updatedAt=now;return;
  }
  if(m.type==='ready'||m.type==='confirm'){
   const[r,p]=this.gate(c,m,m.type==='ready'?'ready':'');if(!p.neutral||now-p.lastInputAt>800)throw Error('請放開方向、油門和煞車後再確認');
   if(m.type==='ready'){if(r.phase!=='lobby'||typeof m.ready!=='boolean')throw Error('只有大廳可以準備');p.ready=m.ready;p.confirmed=m.ready;}
   else{if(!['paused','handoff','lobby'].includes(r.phase))throw Error('目前不需要角色確認');p.confirmed=true;if(r.phase==='lobby')p.ready=true;}
   if(['handoff','paused'].includes(r.phase)&&[...r.players.values()].every(q=>q.client&&q.confirmed&&q.neutral&&now-q.lastInputAt<=800)){r.phase='countdown';r.startAt=now+3000;r.simAt=r.startAt;this.event(r,now,'resume',-1,r.leg);}
   this.broadcast(r,now);return;
  }
  if(m.type==='start'){
   const[r,p]=this.gate(c,m,'');if(p.id!==r.hostId||r.phase!=='lobby'||r.mode==='dual'&&![2,4].includes(r.players.size)||![...r.players.values()].every(q=>q.client&&q.ready&&q.confirmed&&q.neutral&&now-q.lastInputAt<800))throw Error(r.mode==='dual'?'一車雙控必須2人或4人，全員放開並準備':'請全員放開操控並準備');
   r.phase='countdown';r.startAt=now+3000;r.endsAt=r.startAt+ASTER_GAMES_DURATION_MS;r.simAt=r.startAt;r.recordStart=now;r.frames=[];r.events=[];r.eventTruncated=false;r.segmentElapsed=0;r.lastFrame=-Infinity;this.event(r,now,'start',-1,r.players.size);this.record(r,now);this.broadcast(r,now);return;
  }
  if(m.type==='again'){
   const[r,p]=this.gate(c,m,'');if(p.id!==r.hostId||r.phase!=='finished'||![...r.players.values()].every(q=>q.client))throw Error('請由房主在全員在線的結果房再開');r.runId=id(12);r.revision++;r.phase='lobby';r.reason='';r.leg=0;r.winner=null;r.safety=100;r.startAt=r.endsAt=r.recordStart=r.recordEnd=null;r.events=[];r.eventTruncated=false;r.frames=[];r.replayRaw=null;for(const q of r.players.values()){q.ready=q.confirmed=q.neutral=false;q.epoch++;q.seq=q.ack=0;q.input=idle();q.lastInputAt=-Infinity;}this.place(r);this.broadcast(r,now);return;
  }
  if(m.type==='replay'||m.type==='replay-envelope'){
   const[r]=this.gate(c,m,'offset');if(r.phase!=='finished'||!Number.isSafeInteger(m.offset)||m.offset<0||m.offset%16000)throw Error('本場結束後才可下載記錄');
   r.replayRaw??=JSON.stringify({v:ASTER_GAMES_REPLAY_VERSION,mode:r.mode,reason:r.reason,duration:Math.max(0,Math.ceil(r.recordEnd-r.recordStart)),truncated:!!r.eventTruncated,slots:[...r.players.values()].map(p=>p.slot).sort(),frames:r.frames,events:r.events});
   const envelope=m.type==='replay-envelope';if(envelope&&r.cedarReplayCache?.runId!==r.runId)r.cedarReplayCache={runId:r.runId,raw:JSON.stringify(createCedarAsterReplay(JSON.parse(r.replayRaw),r.course,cityStamp))};
   const raw=envelope?r.cedarReplayCache.raw:r.replayRaw,max=envelope?CEDAR_ASTER_REPLAY_MAX_CHARS:2200000;if(raw.length>max||m.offset>=raw.length)throw Error('記錄已過期或超限');this.send(c,{type:envelope?'cedar-replay-part':'replay-part',v:envelope?CEDAR_ASTER_REPLAY_VERSION:ASTER_GAMES_REPLAY_VERSION,runId:r.runId,offset:m.offset,total:raw.length,data:raw.slice(m.offset,m.offset+16000)});return;
  }
  throw Error('不支援的合作指令');
 }
 role(r,p){return r.mode==='escort'?'escort':p.slot%2===r.leg?'steer':'pedals';}
 actor(r,p){return r.actors.find(a=>a.id===(r.mode==='dual'?'team-'+Math.floor(p.slot/2):'player-'+p.slot));}
 place(r){
  const w=this.world(),s=r.course.path[0],b=r.course.path[2],h=Math.atan2(b.x-s.x,b.z-s.z);FreeCar.surface=w.surfaceAt;r.actors=[];
  if(r.mode==='dual'&&r.phase==='lobby'){let slot=0;for(const p of[...r.players.values()].sort((a,b)=>a.slot-b.slot)){if(p.slot!==slot){p.slot=slot;p.epoch++;p.seq=p.ack=0;}slot++;}}
  const add=(name,team,back,lane)=>{const car=new FreeCar();car.spec=w.spec('sedan');car.place(s.x-Math.sin(h)*back+Math.cos(h)*lane,s.z-Math.cos(h)*back-Math.sin(h)*lane,h,s.y);r.actors.push({id:name,team,car,next:0,arrived:false,splits:[],dwell:0,lastHit:-Infinity,driver:name==='target'?new CtfRoadDriver('casual'):null});};
  if(r.mode==='dual')for(let i=0;i<Math.ceil(r.players.size/2);i++)add('team-'+i,i,0,i===0?1.85:-1.85);
  else{add('target',-1,0,1.85);for(const p of r.players.values())add('player-'+p.slot,p.slot,12+p.slot*9,1.85);}
 }
 event(r,at,kind,slot=-1,value=0){if(r.recordStart===null)return;if(r.events.length>=(kind==='finish'?1000:999)){r.eventTruncated=true;return;}r.events.push({t:Math.max(0,Math.round(at-r.recordStart)),kind,slot,value});}
 snapshot(r,now=this.now()){return{v:V,code:r.code,runId:r.runId,hostId:r.hostId,mode:r.mode,phase:r.phase,reason:r.reason,revision:r.revision,serverTime:now,startAt:r.startAt,endsAt:r.endsAt,leg:r.leg,winner:r.winner,players:[...r.players.values()].sort((a,b)=>a.slot-b.slot).map(p=>({id:p.id,slot:p.slot,name:p.name,connected:!!p.client,ready:p.ready,confirmed:p.confirmed,neutral:p.neutral,role:this.role(r,p),team:r.mode==='dual'?Math.floor(p.slot/2):p.slot,epoch:p.epoch,ack:p.ack,expiresAt:p.disconnectedAt===null?null:p.disconnectedAt+ASTER_GAMES_GRACE_MS})),actors:r.actors.map(a=>({id:a.id,team:a.team,pose:pose(a.car),next:a.next,arrived:a.arrived,splits:[...a.splits]})),course:r.course,escort:r.mode==='escort'?{safety:r.safety,nearby:r.nearby,recovering:this.now()<(r.actors.find(a=>a.id==='target')?.driver?.reverseUntil??0)}:null,events:r.events.slice(-16)};}
 broadcast(r,now=this.now()){
  r.lastBroadcast=now;this.cedarTransport.sweep(this.rooms);const snapshot=this.snapshot(r,now),key=[r.runId,r.revision,r.phase,...snapshot.players.flatMap(p=>[p.id,p.epoch,p.role])].join(':'),fullRequired=r.cedarFullKey!==key;r.cedarFullKey=key;
  const groups={full:[],state:[]};for(const p of r.players.values())if(p.client)groups[p.client.cedarStateEnabled&&!fullRequired?'state':'full'].push(p.client);
  const payloads=[];let serializations=0,cpuMs=0;
  for(const [kind,clients]of Object.entries(groups)){if(!clients.length)continue;const room=kind==='full'?snapshot:(({course,v,...dynamic})=>dynamic)(snapshot),message=kind==='full'?{type:'room',room}:{type:'state',v:CEDAR_STATE_VERSION,room},began=performance.now(),prepared=prepareOrbitMessage(message);cpuMs+=performance.now()-began;serializations++;let recipients=0;for(const c of clients)if(this.send(c,message,prepared)){recipients++;const p=c.player,ackKey=p?r.runId+':'+p.epoch+':'+p.ack:'';if(p&&p.ack>0&&p.cedarSentAck!==ackKey){this.cedarAckDelay.sample(Math.max(0,now-p.cedarAckAt));p.cedarSentAck=ackKey;}}payloads.push({kind,bytes:prepared.bytes,recipients});}
  this.cedarTransport.record(r.code,{at:now,payloads,cpuMs,serializations});
 }
 cedarMetrics(){this.cedarTransport.sweep(this.rooms);return{transport:this.cedarTransport.snapshot(),ackAcceptedToSent:this.cedarAckDelay.snapshot(),ackScope:'server accept-to-broadcast only; not network RTT'};}
 record(r,at,force=false){if(r.recordStart===null||!force&&at-r.lastFrame<200||r.frames.length>=2000)return;r.lastFrame=at;r.frames.push({t:Math.max(0,Math.round(at-r.recordStart)),actors:r.actors.map(a=>({id:a.id,pose:recordPose(a.car),next:a.next})),safety:r.mode==='escort'?Math.round(r.safety*1000)/1000:null});}
 pause(r,at){if(!['countdown','running','handoff'].includes(r.phase))return;if(r.phase==='running')r.segmentElapsed=at-r.segmentStart;r.pendingPhase='running';r.phase='paused';r.pauseUntil=at+ASTER_GAMES_GRACE_MS;r.revision++;for(const p of r.players.values()){p.confirmed=p.neutral=false;p.input=idle();}this.event(r,at,'pause');}
 finish(r,reason,at){if(r.phase==='finished')return;r.phase='finished';r.reason=reason;r.recordStart??=at;r.recordEnd=at;r.startAt??=at;r.endsAt??=at;for(const a of r.actors)brake(a.car);if(r.mode==='dual'&&reason==='complete'){const sorted=[...r.actors].sort((a,b)=>a.splits.reduce((s,n)=>s+n,0)-b.splits.reduce((s,n)=>s+n,0));r.winner=sorted.length===1||Math.abs(sorted[0].splits.reduce((s,n)=>s+n,0)-sorted[1].splits.reduce((s,n)=>s+n,0))>.5?sorted[0].team:null;}this.event(r,at,'finish',-1,['complete','timeout','disconnected','safety','aborted','simulation'].indexOf(reason));this.record(r,at,true);this.broadcast(r,at);}
 simulate(r,at){
  const w=this.world(),before=new Map(),fresh=p=>!!p.client&&p.confirmed&&p.input.active&&at-p.lastInputAt<500;FreeCar.surface=w.surfaceAt;
  const target=r.actors.find(a=>a.id==='target');if(target){r.nearby=[...r.players.values()].filter(p=>fresh(p)&&near(this.actor(r,p).car,target.car,85)).length;}
  for(const a of r.actors){const c=a.car;before.set(a.id,{x:c.x,z:c.z,y:c.y});let input=idle(),moving=false;
   if(r.mode==='dual'){const ps=[...r.players.values()].filter(p=>Math.floor(p.slot/2)===a.team),s=ps.find(p=>this.role(r,p)==='steer'),g=ps.find(p=>this.role(r,p)==='pedals');if(!a.arrived&&s&&g&&fresh(s)&&fresh(g)){input={steer:s.input.steer,throttle:g.input.throttle,brake:g.input.brake,active:true};moving=true;}}
   else if(a.id==='target'){
    if(!a.arrived&&r.nearby>0){const goal=r.course.gates[a.next]??r.course.gates.at(-1);input=a.driver.input(c,goal,w.roads,at);moving=input.active;if(a.driver.reverseUntil>at&&a.recovering!==true){this.event(r,at,'recovery',4,0);a.recovering=true;}if(a.driver.reverseUntil<=at)a.recovering=false;}
   }else{const p=[...r.players.values()].find(p=>a.id==='player-'+p.slot);if(p&&fresh(p)){input=p.input;moving=true;}}
   c.drift=false;const hit=c.update(1/60,input.steer,moving&&input.throttle,moving&&input.brake,w.collider);if(!moving)brake(c);if(!validAsterGamePose(pose(c))){this.finish(r,'simulation',at);return;}
   if(a.id==='target'&&hit>2&&at-a.lastHit>700){r.safety=Math.max(0,r.safety-Math.min(20,hit*1.4));a.lastHit=at;this.event(r,at,'collision',4,Math.round(hit*100));}
  }
  for(let i=0;i<r.actors.length;i++)for(let j=i+1;j<r.actors.length;j++){const a=r.actors[i],b=r.actors[j],hit=streetContact(a.car,b.car);if(hit.touch&&hit.impact>1&&at-Math.max(a.lastHit,b.lastHit)>600){a.lastHit=b.lastHit=at;const actor=a.id==='target'?b:b.id==='target'?a:null,slot=actor?Number(actor.id.slice(-1)):-1;if(actor)r.safety=Math.max(0,r.safety-Math.min(25,hit.impact*1.5));this.event(r,at,'collision',slot,Math.round(hit.impact*100));}}
  if(r.mode==='dual'){
   const stop=r.leg===0?r.course.station:r.course.gates.length-1;
   for(const a of r.actors){if(a.arrived)continue;const g=r.course.gates[a.next],last=a.next===stop,c=a.car;if(g&&asterGameCrossed(before.get(a.id),c,g,last?6:9)&&!last){a.next++;this.event(r,at,'gate',a.team,a.next);}if(a.next===stop&&near(c,r.course.gates[stop],6)&&Math.hypot(c.vx,c.vz)<1.8)a.dwell+=1000/60;else a.dwell=0;if(a.dwell>=600){a.arrived=true;a.next=stop+1;a.splits.push(Math.round(at-r.segmentStart));this.event(r,at,'station',a.team,r.leg);}}
   if(r.actors.every(a=>a.arrived)){if(r.leg===1){this.finish(r,'complete',at);return;}r.phase='handoff';r.pendingPhase='running';r.leg=1;r.segmentElapsed=0;r.revision++;for(const p of r.players.values()){p.epoch++;p.seq=p.ack=0;p.confirmed=p.neutral=false;p.input=idle();}for(const a of r.actors){a.arrived=false;a.dwell=0;}this.event(r,at,'roles',-1,1);this.broadcast(r,at);}
  }else{
   const a=target,c=a.car,g=r.course.gates[a.next],last=a.next===r.course.gates.length-1;
   if(g&&asterGameCrossed(before.get(a.id),c,g,last?6:9)&&!last){a.next++;a.driver.goal=null;this.event(r,at,'gate',4,a.next);}
   if(last&&near(c,g,6)&&Math.hypot(c.vx,c.vz)<1.8&&r.nearby>0)a.dwell+=1000/60;else a.dwell=0;
   r.safety=Math.max(0,r.safety-(r.nearby?0.035:0.4)/60);if(r.safety<=0){this.finish(r,'safety',at);return;}if(a.dwell>=1000){a.next++;a.arrived=true;this.finish(r,'complete',at);return;}
  }
  this.record(r,at);
 }
 tick(now=this.now()){
  for(const r of dawnRooms(this)){
   const players=[...r.players.values()];if(players.every(p=>!p.client&&(p.departed||p.disconnectedAt!==null&&now-p.disconnectedAt>ASTER_GAMES_GRACE_MS))||now-r.updatedAt>20*60000){for(const p of players)if(p.client){this.send(p.client,{type:'expired'});p.client.room=p.client.player=null;}this.rooms.delete(r.code);continue;}
   for(const p of players)if(!p.client&&p.disconnectedAt!==null&&now-p.disconnectedAt>ASTER_GAMES_GRACE_MS){if(!['lobby','finished'].includes(r.phase))this.finish(r,'disconnected',now);else if(r.phase==='lobby'){r.players.delete(p.id);r.revision++;if(r.hostId===p.id)r.hostId=r.players.keys().next().value;for(const q of r.players.values())q.ready=q.confirmed=false;this.place(r);}}
   if(['countdown','running'].includes(r.phase)&&players.some(p=>now-p.lastInputAt>1200))this.pause(r,now);
   if(r.phase==='paused'&&now>=r.pauseUntil){this.finish(r,'disconnected',Math.min(now,r.pauseUntil));continue;}
   if(r.phase==='countdown'&&now>=r.startAt){r.phase='running';r.pendingPhase='running';r.simAt=now;r.segmentStart=now-r.segmentElapsed;}
   if(!['lobby','finished'].includes(r.phase)&&r.endsAt!==null&&now>=r.endsAt&&(r.phase!=='running'||dawnDrained(this,r,r.endsAt))){this.finish(r,'timeout',Math.min(now,r.endsAt));continue;}
   if(r.phase==='running'){if(now-r.simAt>1000){this.finish(r,'simulation',now);continue;}let steps=0;while(r.phase==='running'&&r.simAt+1000/60<=Math.min(now,this.dawnManaged?(r.endsAt??now):now)+.0001&&steps++<16){if(!dawnStep(this,()=>{r.simAt+=1000/60;this.simulate(r,r.simAt);}))break;}}
   else for(const a of r.actors)brake(a.car);
   if(now-r.lastBroadcast>=100)this.broadcast(r,now);
  }
 }
 drop(c){if(!this.clients.delete(c))return;const r=c.room,p=c.player;c.room=c.player=null;if(r&&p&&p.client===c){p.client=null;p.disconnectedAt=this.now();p.input=idle();p.confirmed=p.neutral=false;this.pause(r,this.now());this.broadcast(r,this.now());}}
 heartbeat(){for(const c of this.clients){if(!c.alive){c.ws.terminate?.();this.drop(c);}else{c.alive=false;try{c.ws.ping();}catch{this.drop(c);}}}}
 close(){this.closed=true;for(const c of this.clients){c.room=c.player=null;try{c.ws.close(1001,'服務關閉');}catch{}}this.clients.clear();this.rooms.clear();this.worldRef=null;}
}
