/** Shared bounded lifecycle; engines own only mode rules, never client-supplied poses. */
import {randomBytes,timingSafeEqual} from 'node:crypto';
import {realCityWorld} from './summit-city-race-service.mjs';
import {FreeCar,cedarPose} from './dawn-game-world.mjs';
import {cedarIdle,cedarNeutral,parseCedarControl} from '../shared/cedar-city-games.ts';
import {dawnExact,dawnObject,dawnCode,DAWN_GRACE_MS,DAWN_NEUTRAL_MS,DAWN_STEP_MS} from '../shared/dawn-games.ts';
import {dawnSendRaw} from './dawn-send.mjs';
import {dawnRooms,dawnStep} from './dawn-runtime-budget.mjs';
const id=n=>randomBytes(n).toString('hex'),nameOkay=n=>typeof n==='string'&&n.trim().length>0&&n.trim().length<=20&&!/[\x00-\x1f\x7f<>]/u.test(n),sameToken=(a,b)=>typeof a==='string'&&typeof b==='string'&&/^[a-f0-9]{64}$/.test(a)&&a.length===b.length&&timingSafeEqual(Buffer.from(a),Buffer.from(b));
export class DawnGameService{
 constructor(options,definition){this.now=options.now??Date.now;this.worldFactory=options.worldFactory??realCityWorld;this.worldRef=null;this.definition=definition;this.mode=definition.mode;this.version=definition.version;this.rooms=new Map();this.clients=new Set();this.maxRooms=options.maxRooms??2;this.maxClients=options.maxClients??24;this.closed=false;}
 world(){return this.worldRef??=this.worldFactory();}
 send(c,message){return dawnSendRaw(c.ws,JSON.stringify(message),262144,'新玩法連線過慢',this.dawnNetwork);}
 accept(ws){if(this.closed||this.clients.size>=this.maxClients){ws.close(1013,'新玩法連線已滿');return null;}const c={ws,room:null,player:null,alive:true,window:this.now(),count:0};this.clients.add(c);this.send(c,{type:'hello',v:this.version});ws.on('pong',()=>c.alive=true);ws.on('message',raw=>{if(!this.clients.has(c)||this.closed)return;const now=this.now();if(now-c.window>=1000){c.window=now;c.count=0;}if(++c.count>90||Buffer.byteLength(raw)>4096){ws.close(1008,'新玩法訊息超限');return;}try{const m=JSON.parse(String(raw));if(!dawnObject(m))throw Error('訊息格式無效');this.receive(c,m,now);}catch(error){this.send(c,{type:'error',message:String(error.message).slice(0,120)});}});ws.on('close',()=>this.drop(c));ws.on('error',()=>this.drop(c));return c;}
 gate(c,m,extra=''){const r=c.room,p=c.player;if(!r||!p||p.client!==c||!dawnObject(m)||!dawnExact(m,'type,v,code,runId,revision,epoch'+(extra?','+extra:''))||m.v!==this.version||m.code!==r.code||m.runId!==r.runId||m.revision!==r.revision||m.epoch!==p.epoch)throw Error('場次、版本或操控世代已更新');return[r,p];}
 resetInput(p,at){p.epoch++;p.seq=p.ack=0;p.ready=p.confirmed=false;p.input=p.simInput=cedarIdle();p.queue=[];p.lastInputAt=p.simInputAt=at;p.neutralSince=null;}
 neutral(p,at){return !!p.client&&p.neutralSince!==null&&at-p.neutralSince>=DAWN_NEUTRAL_MS&&at-p.lastInputAt<=500&&cedarNeutral(p.input);}
 entry(c,m,at){
  if(c.room||m.v!==this.version)throw Error('請先離房或更新新玩法版本');let r,p;
  if(m.type==='resume'){
   if(!dawnExact(m,'type,v,code,selfId,token')||!dawnCode(m.code))throw Error('原席格式無效');r=this.rooms.get(m.code);p=r?.players.get(m.selfId);
   if(!r||!p||p.client||p.departed||p.disconnectedAt===null||at>=p.disconnectedAt+DAWN_GRACE_MS||r.phase==='finished'||!sameToken(m.token,p.token))throw Error('原席已過原15秒期限或仍在線');
   this.resetInput(p,at);p.token=id(32);r.revision++;
  }else{
   const ball=this.mode==='ball';if(!dawnExact(m,m.type==='create'?'type,v,name'+(ball?',seats':''):'type,v,name,code')||!nameOkay(m.name))throw Error('請填1～20字暱稱與正確房規');
   if(m.type==='create'){
    if(this.rooms.size>=this.maxRooms||ball&&![2,4].includes(m.seats))throw Error('房間已滿或人數設定無效');let code;do{code=Array.from(randomBytes(6),n=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n%32]).join('');}while(this.rooms.has(code));
    r={code,runId:id(12),hostId:'',revision:1,capacity:ball?m.seats:2,phase:'lobby',reason:'',players:new Map(),startAt:null,startedAt:null,originAt:null,endsAt:null,pauseUntil:null,simAt:at,lastBroadcast:-Infinity,updatedAt:at,events:[],eventSeq:0,engine:null};r.engine=this.definition.engine(this.mode==='ball'?null:this.world(),r.capacity);r.engine.init(r,this);this.rooms.set(code,r);
   }else{if(!dawnCode(m.code))throw Error('請填六碼房間碼');r=this.rooms.get(m.code);if(!r||r.phase!=='lobby'||r.players.size>=r.capacity)throw Error('房間不存在、已開始或已滿');}
   const slot=Array.from({length:r.capacity},(_,i)=>i).find(i=>![...r.players.values()].some(q=>q.slot===i));p={id:id(10),token:id(32),slot,name:m.name.trim(),client:null,ready:false,confirmed:false,epoch:0,seq:0,ack:0,input:cedarIdle(),simInput:cedarIdle(),queue:[],lastInputAt:at,simInputAt:at,neutralSince:null,disconnectedAt:null,departed:false,car:new FreeCar()};r.players.set(p.id,p);r.hostId||=p.id;r.revision++;for(const q of r.players.values())q.ready=q.confirmed=false;r.engine.place(r,this);
  }
  p.client=c;p.disconnectedAt=null;c.room=r;c.player=p;r.updatedAt=at;this.send(c,{type:'welcome',selfId:p.id,token:p.token,room:this.snapshot(r,p,at)});this.broadcast(r,at);
 }
 receive(c,m,at=this.now()){
  if(this.closed||!this.clients.has(c)||!dawnObject(m))throw Error('新玩法連線已關閉');if(['create','join','resume'].includes(m.type))return this.entry(c,m,at);
  if(m.type==='input'){
   const[r,p]=this.gate(c,m,'seq,input'),input=parseCedarControl(m.input);if(!input||!Number.isSafeInteger(m.seq)||m.seq<=p.seq||m.seq>p.seq+120||m.seq>1e9)throw Error('只接受目前場次的合法操控，不接受車況或分數');
   if((r.phase!=='running'||!p.confirmed)&&!cedarNeutral(input))throw Error('請先放開操控並確認角色');if(r.endsAt!==null&&at>=r.endsAt&&!cedarNeutral(input))throw Error('原比賽期限已到');
   if(r.phase==='running'&&p.queue.length>=64)throw Error('操控佇列已滿');if(!cedarNeutral(input)||at-p.lastInputAt>500)p.neutralSince=null;else if(p.neutralSince===null)p.neutralSince=at;p.lastInputAt=at;p.input=input;p.seq=p.ack=m.seq;r.updatedAt=at;
   if(r.phase==='running')p.queue.push({at,input,seq:m.seq});else{p.simInput=cedarIdle();p.simInputAt=at;}return;
  }
  const extra=m.type==='ready'?'ready':m.type==='replay'?'offset':'';const[r,p]=this.gate(c,m,extra);r.updatedAt=at;
  if(m.type==='leave')return this.leave(c,r,p,at);
  if(m.type==='ready'){
   if(r.phase!=='lobby'||typeof m.ready!=='boolean'||!this.neutral(p,at))throw Error('需要實際放開操控至少0.65秒');p.ready=p.confirmed=m.ready;this.broadcast(r,at);return;
  }
  if(m.type==='start'){
   if(p.id!==r.hostId||r.phase!=='lobby'||r.players.size!==r.capacity||![...r.players.values()].every(q=>q.ready&&q.confirmed&&this.neutral(q,at)))throw Error('需要房主及全員放開並準備');r.originAt=at;r.startedAt=at+3000;r.startAt=r.startedAt;r.endsAt=(this.mode==='ball'?r.startedAt:at)+r.engine.matchMs;r.phase='countdown';r.simAt=r.startAt;r.engine.start(r,this,at);this.event(r,at,'start');this.broadcast(r,at);return;
  }
  if(m.type==='confirm'){
   if(!['intermission','paused'].includes(r.phase)||!this.neutral(p,at)||r.pauseUntil!==null&&at>=r.pauseUntil)throw Error('請在原期限內放開並確認');p.confirmed=true;
   if([...r.players.values()].every(q=>q.confirmed&&this.neutral(q,at))){if(r.phase==='intermission'||r.pausedFrom==='intermission'){if(at>=r.engine.intermissionUntil)throw Error('中場確認期限已到');r.pauseUntil=null;delete r.pausedFrom;r.engine.next(r,this,at);}else{r.phase='countdown';r.startAt=at+3000;r.simAt=r.startAt;r.pauseUntil=null;delete r.pausedFrom;r.resuming=true;}this.event(r,at,'confirm');}this.broadcast(r,at);return;
  }
  if(m.type==='again'){
   if(p.id!==r.hostId||r.phase!=='finished'||r.players.size!==r.capacity||![...r.players.values()].every(q=>q.client))throw Error('只有全員在線的房主能再開');r.runId=id(12);r.revision++;r.phase='lobby';r.reason='';r.startAt=r.startedAt=r.originAt=r.endsAt=r.pauseUntil=null;r.events=[];r.eventSeq=0;delete r.replayRaw;for(const q of r.players.values())this.resetInput(q,at);r.engine=this.definition.engine(this.mode==='ball'?null:this.world(),r.capacity);r.engine.init(r,this);r.engine.place(r,this);this.broadcast(r,at);return;
  }
  if(m.type==='replay'){
   if(this.mode!=='ball'||r.phase!=='finished'||!Number.isSafeInteger(m.offset)||m.offset<0||m.offset%16000)throw Error('本模式或目前階段沒有可下載記錄');const raw=r.replayRaw??=JSON.stringify(r.engine.replay(r));if(raw.length>2400000||m.offset>=raw.length)throw Error('記錄已超限或偏移無效');this.send(c,{type:'replay-part',v:'dawn-ball-replay-v1',runId:r.runId,offset:m.offset,total:raw.length,data:raw.slice(m.offset,m.offset+16000)});return;
  }
  if(m.type==='clue'&&this.mode==='hide'){r.engine.clue(r,this,p,at);this.broadcast(r,at);return;}
  if(m.type==='reset'&&this.mode==='puzzle'){
   if(p.id!==r.hostId||r.phase!=='running'||![...r.players.values()].every(q=>this.neutral(q,at)&&Math.hypot(q.car.vx,q.car.vz)<1.5))throw Error('單關重置需要房主及全員停穩放開');r.engine.reset(r,this,at);this.broadcast(r,at);return;
  }
  throw Error('不支援的新玩法指令');
 }
 event(r,at,kind,slot=-1,value=0){if(r.startedAt===null)return;const e={seq:++r.eventSeq,t:Math.max(0,Math.round(at-r.startedAt)),kind,slot,value};r.events.push(e);if(r.events.length>1000)r.events.shift();return e;}
 snapshot(r,viewer,at=this.now()){
  const p=typeof viewer==='number'?[...r.players.values()].find(p=>p.slot===viewer):viewer;if(!p||!r.players.has(p.id))throw Error('必須提供目前接收席位，禁止全知快照');const view=r.engine.view(r,this,p,at);
  return{v:this.version,mode:this.mode,code:r.code,runId:r.runId,hostId:r.hostId,revision:r.revision,phase:r.phase,reason:r.reason,serverTime:at,startAt:r.startAt,endsAt:r.endsAt,pauseUntil:r.pauseUntil,viewerSlot:p.slot,capacity:r.capacity,arena:r.engine.arena,players:[...r.players.values()].sort((a,b)=>a.slot-b.slot).map(q=>({id:q.id,slot:q.slot,name:q.name,connected:!!q.client,ready:q.ready,confirmed:q.confirmed,epoch:this.mode==='hide'&&q.slot!==p.slot?0:q.epoch,ack:this.mode==='hide'&&q.slot!==p.slot?0:q.ack,expiresAt:q.disconnectedAt===null?null:q.disconnectedAt+DAWN_GRACE_MS,role:r.engine.role(q.slot)})),actors:view.actors,data:view.data,events:r.events.slice(-24)};
 }
 broadcast(r,at=this.now()){for(const p of r.players.values())if(p.client)this.send(p.client,{type:'room',room:this.snapshot(r,p,at)});r.lastBroadcast=at;}
 pause(r,at){if(!['running','countdown','intermission'].includes(r.phase))return;r.pausedFrom=r.phase;r.phase='paused';r.pauseUntil??=at+DAWN_GRACE_MS;r.revision++;for(const q of r.players.values()){q.confirmed=q.ready=false;q.input=q.simInput=cedarIdle();q.queue=[];q.neutralSince=null;q.car.vx=q.car.vz=q.car.w=0;}this.event(r,at,'pause');}
 finish(r,reason,at){if(r.phase==='finished')return;r.phase='finished';r.reason=reason;r.pauseUntil=null;for(const p of r.players.values()){p.input=p.simInput=cedarIdle();p.queue=[];p.car.vx=p.car.vz=p.car.w=0;}this.event(r,at,'finish');r.engine.finish?.(r,this,at);this.broadcast(r,at);}
 leave(c,r,p,at){if(!['lobby','finished'].includes(r.phase))this.finish(r,'aborted',at);p.client=null;p.departed=true;p.token='';p.disconnectedAt=at;c.room=c.player=null;if(r.phase==='lobby'){r.players.delete(p.id);r.revision++;if(r.hostId===p.id)r.hostId=r.players.keys().next().value??'';if(r.players.size)r.engine.place(r,this);}if(!r.players.size||[...r.players.values()].every(q=>q.departed))this.rooms.delete(r.code);else this.broadcast(r,at);this.send(c,{type:'left'});}
 tick(at=this.now()){
  for(const r of dawnRooms(this)){
   let all=[...r.players.values()];if(!all.length){this.rooms.delete(r.code);continue;}
   if(at-r.updatedAt>20*60000){if(!['lobby','finished'].includes(r.phase))this.finish(r,'aborted',at);for(const p of all)if(p.client){this.send(p.client,{type:'expired'});p.client.room=p.client.player=null;}this.rooms.delete(r.code);continue;}
   for(const p of all)if(!p.client&&p.disconnectedAt!==null&&at>=p.disconnectedAt+DAWN_GRACE_MS){if(!['lobby','finished'].includes(r.phase)){this.finish(r,'disconnected',p.disconnectedAt+DAWN_GRACE_MS);break;}if(r.phase==='lobby'){r.players.delete(p.id);r.revision++;if(r.hostId===p.id)r.hostId=r.players.keys().next().value??'';}}
   all=[...r.players.values()];if(!all.length||all.every(p=>!p.client&&(p.departed||p.disconnectedAt!==null&&at>=p.disconnectedAt+DAWN_GRACE_MS))){this.rooms.delete(r.code);continue;}
   if(r.phase==='finished'){if(at-r.lastBroadcast>=250)this.broadcast(r,at);continue;}
   if(r.phase==='paused'){const boundary=r.pausedFrom==='intermission'?r.engine.intermissionUntil:Infinity,limit=Math.min(r.pauseUntil,r.endsAt??Infinity,boundary);if(at>=limit)this.finish(r,limit===r.pauseUntil?'disconnected':'timeout',limit);else if(at-r.lastBroadcast>=100)this.broadcast(r,at);continue;}
   if(r.phase==='countdown'&&r.endsAt!==null&&at>=r.endsAt&&r.startAt>r.endsAt){this.finish(r,'timeout',r.endsAt);continue;}
   if(['running','countdown','intermission'].includes(r.phase)&&all.some(p=>!p.client||at-p.lastInputAt>1200)){this.pause(r,at);this.broadcast(r,at);continue;}
   if(r.phase==='intermission'){if(at>=Math.min(r.engine.intermissionUntil,r.endsAt))this.finish(r,'timeout',Math.min(r.engine.intermissionUntil,r.endsAt));else if(at-r.lastBroadcast>=100)this.broadcast(r,at);continue;}
   if(r.phase==='countdown'&&at>=r.startAt){r.phase='running';r.simAt=r.startAt;if(r.resuming)r.resuming=false;r.engine.running?.(r,this,r.startAt);}
   if(r.phase==='running'){
    if(at-r.simAt>1000){this.finish(r,'simulation',at);continue;}let count=0,until=Math.min(at,r.endsAt);
    while(r.phase==='running'&&r.simAt+DAWN_STEP_MS<=until+.0001&&count++<60){if(!dawnStep(this,()=>{r.simAt+=DAWN_STEP_MS;for(const p of all)while(p.queue.length&&p.queue[0].at<=r.simAt+.0001){const q=p.queue.shift();p.simInput=q.input;p.simInputAt=q.at;}r.engine.step(r,this,r.simAt);}))break;}
    if(r.phase==='running'&&at>=r.endsAt&&r.simAt+DAWN_STEP_MS>r.endsAt+.0001)r.engine.timeout?.(r,this,r.endsAt)??this.finish(r,'timeout',r.endsAt);
   }
   if(at-r.lastBroadcast>=100)this.broadcast(r,at);
  }
 }
 drop(c){if(!this.clients.delete(c))return;const r=c.room,p=c.player;c.room=c.player=null;if(r&&p&&p.client===c){p.client=null;p.disconnectedAt=this.now();p.input=p.simInput=cedarIdle();p.queue=[];p.neutralSince=null;p.confirmed=false;this.pause(r,this.now());this.broadcast(r,this.now());}}
 heartbeat(){for(const c of this.clients){if(!c.alive){c.ws.terminate?.();this.drop(c);}else{c.alive=false;try{c.ws.ping();}catch{this.drop(c);}}}}
 close(){this.closed=true;for(const c of this.clients){c.room=c.player=null;try{c.ws.close(1001,'新玩法服務關閉');}catch{}}this.clients.clear();this.rooms.clear();this.worldRef=null;}
}
