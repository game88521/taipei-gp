import {receivePulseTeamSignal} from './pulse-team-service.mjs';
import {PULSE_TEAM_VERSION} from '../shared/pulse-team-signals.ts';
// Rex <game88521@gmail.com>. NG4 shares Meridian's real city/seat safety, with an isolated protocol and rooms.
import {randomBytes,timingSafeEqual} from 'node:crypto';
import {prepareOrbitMessage} from './orbit-broadcast.mjs';
import {MeridianCityService} from './meridian-city-service.mjs';
import {SummitCityRaceService} from './summit-city-race-service.mjs';
import * as physics from './summit-city-physics.mjs';
import {CITY_RACE_VERSION} from '../shared/summit-city-race.ts';
import {PRISM_STORY_VERSION} from '../shared/prism-story-coop.ts';
const id=n=>randomBytes(n).toString('hex'),idle=()=>({steer:0,throttle:false,brake:false,handbrake:false,active:false});
const obj=v=>!!v&&typeof v==='object'&&!Array.isArray(v),exact=(v,keys)=>Object.keys(v).length===keys.length&&Object.keys(v).every(k=>keys.includes(k));
const tokenEqual=(a,b)=>typeof a==='string'&&typeof b==='string'&&/^[a-f0-9]{64}$/.test(a)&&/^[a-f0-9]{64}$/.test(b)&&timingSafeEqual(Buffer.from(a),Buffer.from(b));
const seatError=(code,message)=>Object.assign(Error(message),{code});
export class PrismStoryService extends MeridianCityService {
 constructor(options={}){super(options);this.branchModels=options.branchModels??physics;}
 send(c,m,prepared){const sent=super.send(c,m,prepared);if(sent&&m.room?.storyCode)c.orbitStoryCode=m.room.storyCode;return sent;}
 broadcast(r,now=this.now(),state=false){
  const full=this.snapshot(r,now),delta={...full};delete delta.storyCode;
  if(state){delete delta.route;delete delta.definition;delete delta.v;}
  // Existing clients hydrate state packets from their validated welcome. Changed
  // route/definition fields still accompany each explicit branch transition.
  const current={type:'state',room:delta},changed={type:'room',room:full};let currentPacket,changedPacket;
  for(const p of r.players.values())if(p.client){const known=p.client.orbitStoryCode===full.storyCode;this.send(p.client,known?current:changed,known?(currentPacket??=prepareOrbitMessage(current)):(changedPacket??=prepareOrbitMessage(changed)));}
  r.lastBroadcast=now;
 }
 accept(ws){
  if(this.closed||this.clients.size>=this.maxClients){ws.close(1013,'NG4合作連線已滿');return null;}
  const c={ws,room:null,player:null,window:this.now(),count:0,lastSeen:this.now(),alive:true};this.clients.add(c);this.send(c,{type:'hello',v:PRISM_STORY_VERSION,resumeGraceMs:15000,capabilities:{storyVersion:PRISM_STORY_VERSION,teamSignalVersion:PULSE_TEAM_VERSION}});
  ws.on('pong',()=>c.alive=true);ws.on('message',bytes=>{if(this.closed||!this.clients.has(c))return;const now=this.now();if(now-c.window>=1000){c.window=now;c.count=0;}if(++c.count>90||bytes.length>32768){ws.close(1008,'NG4合作指令超限');return;}try{const m=JSON.parse(String(bytes));if(!obj(m)||typeof m.type!=='string')throw Error('NG4指令格式無效');c.lastSeen=now;this.receive(c,m,now);}catch(e){this.send(c,{type:'error',message:String(e.message).slice(0,180),code:e.code??'COMMAND_REJECTED'});}});ws.on('close',()=>this.drop(c));ws.on('error',()=>this.drop(c));return c;
 }
 place(r,p){
  if(!Object.hasOwn(r,'mode')){if(!this.creating)throw Error('NG4合作設定尚未建立');Object.assign(r,this.creating);r.definition=r.plan.definition;r.route=r.plan.routes.get('-1:0');r.mission=null;r.capture=null;}
  super.place(r,p);
 }
 snapshot(r,now=this.now()){
  const base=SummitCityRaceService.prototype.snapshot.call(this,r,now);
  return{...base,storyVersion:PRISM_STORY_VERSION,storyCode:r.storyCode,branch:r.mission?.snapshot()??null,players:base.players.sort((a,b)=>a.slot-b.slot).map(p=>({...p,needsConfirm:!!r.players.get(p.id).needsConfirm}))};
 }
 actors(r,at){return[...r.players.values()].sort((a,b)=>a.slot-b.slot).map(p=>({id:p.id,slot:p.slot,connected:!!p.client&&!p.needsConfirm,pose:p.car,held:!!p.client&&!p.needsConfirm&&p.held&&at-p.actionAt<700}));}
 syncBranch(r,now,oldRevision){
  const run=r.mission;if(!run||run.revision===oldRevision)return;
  if(r.route!==run.route){r.route=run.route;r.revision++;for(const p of r.players.values())p.next=0;}
  for(const p of r.players.values()){p.motionRevision++;p.input=idle();p.queue=[];p.received=p.ack;p.actionSeq=0;p.held=false;}
  // Both opening and resolving a vote stop queued controls without moving any car.
  if(run.phase==='vote'||run.done)for(const p of r.players.values()){p.input=idle();p.queue=[];p.held=false;p.car.vx=p.car.vz=p.car.w=0;}
  this.broadcast(r,now);
 }
 resume(c,m,now){
  if(!exact(m,['type','v','code','selfId','token','resumeKey'])||typeof m.selfId!=='string'||!/^[a-f0-9]{20}$/.test(m.selfId)||typeof m.resumeKey!=='string'||!/^[a-f0-9]{24}$/.test(m.resumeKey))throw seatError('SEAT_REJECTED','續接憑證無效');
  const r=this.rooms.get(m.code),p=r?.players.get(m.selfId),grant=p?.needsConfirm?p.resumeGrant:null,expiresAt=grant?grant.expiresAt:(p?.disconnectedAt??0)+15000,same=grant&&grant.key===m.resumeKey&&(tokenEqual(m.token,grant.oldToken)||tokenEqual(m.token,grant.newToken));
  if(p?.client)throw seatError('SEAT_BUSY','原席位的舊連線仍在釋放中');
  if(!p||!p.disconnectedAt||!Number.isFinite(expiresAt)||now>=expiresAt||now-p.disconnectedAt>=15000||!same&&!tokenEqual(m.token,p.token))throw seatError('SEAT_EXPIRED','原席位不存在、仍在線或已超過原15秒保席');
  // Unconfirmed retries (including a new nonce with the current token) share the original deadline.
  if(!same){const oldToken=p.token;p.token=id(32);p.motionRevision++;p.resumeGrant={key:m.resumeKey,oldToken,newToken:p.token,expiresAt};}
  p.client=c;p.disconnectedAt=0;p.input=idle();p.queue=[];p.held=false;p.needsConfirm=true;p.lastInputAt=now;p.received=p.ack;p.actionSeq=0;c.room=r;c.player=p;this.send(c,{type:'welcome',selfId:p.id,token:p.token,resumed:true,room:this.snapshot(r,now)});this.broadcast(r,now);
 }
 drop(c){
  if(!this.clients.has(c))return;this.clients.delete(c);const now=this.now(),p=c.player;
  if(p?.client===c){p.client=null;p.disconnectedAt=p.needsConfirm&&Number.isFinite(p.resumeGrant?.expiresAt)?p.resumeGrant.expiresAt-15000:now;p.input=idle();p.queue=[];p.held=false;}
  c.room=c.player=null;if(!this.closed)this.tick(now);
 }
 tick(now=this.now()){
  // NG4's fixed-step active clock is authoritative; reading/voting never spends it.
  // Meridian still bounds catch-up to 12 steps and cancels a >1s simulation stall.
  for(const r of this.rooms.values())if(r.phase==='racing'&&r.mission&&!r.mission.done)r.deadlineAt=now+Math.max(1,(r.definition.seconds-r.mission.elapsed)*1000);
  return super.tick(now);
 }
 receive(c,m,now=this.now()){
  if(this.closed||!this.clients.has(c))throw Error('NG4合作服務已關閉');
  if(['create','join','resume'].includes(m.type)){
   if(c.room)throw Error('請先離開目前NG4合作房');if(m.v!==PRISM_STORY_VERSION)throw Object.assign(Error('NG4合作需要更新前後端'),{code:'VERSION_MISMATCH'});
   if(m.type==='resume')return this.resume(c,m,now);
   if(m.type==='create'){
    if(!exact(m,['type','v','name','storyCode'])||typeof m.storyCode!=='string'||m.storyCode.length>22000)throw Error('NG4合作建立格式無效');
    const story=this.branchModels.decodeBranch(m.storyCode),plan=this.branchModels.buildBranchPlan(this.world().roads,story);
    if([...plan.routes.values()].some(r=>r.gates.length>700))throw Error('NG4分支道路過長');
    this.creating={mode:'branch',storyCode:this.branchModels.encodeBranch(story),includeOptional:false,story,plan};
    try{const first=plan.definition;SummitCityRaceService.prototype.receive.call(this,c,{type:'create',v:CITY_RACE_VERSION,name:m.name,challenge:physics.encodeWorkshop({...first,nodes:first.nodes.slice(0,2)}),collisions:false},now);}finally{this.creating=null;}return;
   }
   if(!exact(m,['type','v','name','code']))throw Error('NG4入房格式無效');SummitCityRaceService.prototype.receive.call(this,c,{type:'join',v:CITY_RACE_VERSION,name:m.name,code:m.code},now);return;
  }
  const r=c.room,p=c.player;
  if(m.type==='ping')return super.receive(c,m,now);
  if(!r||!p||p.client!==c)throw Error('請先加入NG4合作房');r.updatedAt=now;
  if(receivePulseTeamSignal(this,r,p,m,now,'branch'))return;
  if(m.type==='confirm-resume'){super.receive(c,m,now);p.resumeGrant=null;return;}
  if(m.type==='start'){
   if(!exact(m,['type','revision','matchId','motionRevision'])||!this.context(r,p,m)||p.id!==r.hostId||r.phase!=='lobby'||r.players.size<2||![...r.players.values()].every(q=>q.client&&q.ready&&!q.needsConfirm))throw Error('需要房主與2～4位隊員確認NG4後準備');
   r.route=r.plan.routes.get('-1:0');r.phase='countdown';r.matchId=id(12);r.startAt=now+3000;r.deadlineAt=r.startAt+r.definition.seconds*1000;r.simAt=r.startAt;r.mission=new this.branchModels.PrismStoryRun(r.story,r.plan,this.actors(r,now),r.hostId);
   for(const q of r.players.values()){this.place(r,q);q.finishMs=q.dnf=null;q.motionRevision++;q.input=idle();q.queue=[];q.received=q.ack=0;q.next=0;q.completedLaps=0;q.lapTimes=[];}this.broadcast(r,now);return;
  }
  if(m.type==='again'){
   if(!exact(m,['type','revision','matchId','motionRevision'])||!this.context(r,p,m)||r.phase!=='results'||p.id!==r.hostId)throw Error('只有房主能在NG4結算後重新準備');r.phase='lobby';r.revision++;r.matchId=r.startAt=r.deadlineAt=null;r.mission=null;r.route=r.plan.routes.get('-1:0');for(const q of r.players.values()){q.ready=false;q.finishMs=q.dnf=null;q.next=0;q.completedLaps=0;q.lapTimes=[];q.motionRevision++;this.place(r,q);}this.broadcast(r,now);return;
  }
  if(['branch-work','branch-confirm','branch-vote'].includes(m.type)){
   const fields=['type','revision','matchId','motionRevision','storyRevision','stage','seq',m.type==='branch-work'?'held':m.type==='branch-vote'?'choice':'confirm'];
   if(!exact(m,fields)||!this.context(r,p,m)||p.needsConfirm||r.phase!=='racing'||!r.mission||m.storyRevision!==r.mission.revision||m.stage!==r.mission.index||!Number.isSafeInteger(m.seq)||m.seq<=p.actionSeq||m.seq>p.actionSeq+10000)throw Error('NG4作業、投票或操控世代已更新');
   const run=r.mission,revision=run.revision;
   if(m.type==='branch-work'){if(typeof m.held!=='boolean'||run.phase!=='driving')throw Error('目前不能執行NG4作業');p.held=m.held;p.actionAt=now;}
   else if(m.type==='branch-confirm'){if(m.confirm!==true||!run.confirm(p.id,now,r.hostId))throw Error('領隊需等待全員同層停穩完成作業後確認裝卸');}
   else if(!run.cast(p.id,m.choice,now))throw Error('投票已結束或選項無效');
   p.actionSeq=m.seq;this.syncBranch(r,now,revision);if(m.type==='branch-vote'&&run.revision===revision)this.broadcast(r,now);return;
  }
  if(m.type==='operate')throw Error('NG4作業必須綁定目前分支版本');
  super.receive(c,m,now);
  if(m.type==='input'&&r.mission?.phase==='vote'){p.input=idle();p.queue=[];p.car.vx=p.car.vz=p.car.w=0;}
 }
 simulate(r,at){
  const run=r.mission,revision=run.revision,w=this.world();physics.FreeCar.surface=w.surfaceAt;let impact=0;
  const voting=run.phase==='vote';
  for(const p of r.players.values()){
   if(voting){p.input=idle();p.queue=[];p.car.vx=p.car.vz=p.car.w=0;continue;}
   if(p.queue.length){p.input=p.queue.shift();p.ack=p.input.seq;}
   const active=!!p.client&&!p.needsConfirm&&at-p.lastInputAt<700&&p.input.active!==false,inp=active?p.input:idle();p.car.drift=inp.handbrake&&Math.abs(p.car.v)>8;impact=Math.max(impact,p.car.update(1/60,inp.steer,inp.throttle,inp.brake,w.collider));
   if(!active){p.queue=[];p.car.vx*=.8;p.car.vz*=.8;p.car.w*=.8;if(Math.hypot(p.car.vx,p.car.vz)<.2)p.car.vx=p.car.vz=p.car.w=0;}
   if(![p.car.x,p.car.y,p.car.z,p.car.vx,p.car.vz].every(Number.isFinite)){run.fail('車輛物理狀態中斷');this.place(r,p);}
  }
  // The independent bounded vote deadline advances while NG4 active time stays paused.
  run.step(1/60,this.actors(r,at),at,r.hostId,impact);this.syncBranch(r,at,revision);
  for(const p of r.players.values())p.next=Math.min(r.route.gates.length,run.gate);
 }
}
