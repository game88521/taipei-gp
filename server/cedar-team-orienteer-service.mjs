// Rex <game88521@gmail.com>. Separate team authority: controls only, shared unique stations, original roster return.
import {randomBytes,timingSafeEqual} from 'node:crypto';
import {FreeCar} from './summit-city-physics.mjs';
import {dawnStep,dawnRooms} from './dawn-runtime-budget.mjs';
import {dawnSendRaw} from './dawn-send.mjs';
import {realCityWorld} from './summit-city-race-service.mjs';
import {cedarIdle,cedarNeutral,parseCedarControl,cedarPose,validCedarPose,cedarExact} from '../shared/cedar-city-games.ts';
import {CEDAR_TEAM_ORIENTEER_VERSION as V,CEDAR_TEAM_DURATION_MS as DURATION,CEDAR_TEAM_GRACE_MS as GRACE,cedarTeamCode,createCedarTeamCourse,assignCedarTeamStation,stepCedarTeamStations,settleCedarTeamStations} from '../shared/cedar-team-orienteer.ts';
const id=bytes=>randomBytes(bytes).toString('hex'),safeName=name=>typeof name==='string'&&name.trim().length>0&&name.trim().length<=20&&!/[\x00-\x1f\x7f<>]/u.test(name);
const token=(a,b)=>typeof a==='string'&&typeof b==='string'&&/^[a-f0-9]{64}$/u.test(a)&&/^[a-f0-9]{64}$/u.test(b)&&timingSafeEqual(Buffer.from(a),Buffer.from(b));
const brake=car=>{car.vx=car.vz=car.w=0;};
export class CedarTeamOrienteerService{
 constructor(options={}){this.now=options.now??Date.now;this.worldFactory=options.worldFactory??realCityWorld;this.worldRef=null;this.rooms=new Map();this.clients=new Set();this.maxRooms=options.maxRooms??2;this.maxClients=options.maxClients??16;this.closed=false;}
 world(){return this.worldRef??=this.worldFactory();}
 sendRaw(client,raw){return dawnSendRaw(client.ws,raw,262144,'團隊定向連線過慢',this.dawnNetwork);}
 send(client,value){this.sendRaw(client,JSON.stringify(value));}
 accept(ws){
  if(this.closed||this.clients.size>=this.maxClients){ws.close(1013,'團隊定向連線已滿');return null;}const client={ws,room:null,player:null,alive:true,count:0,window:this.now()};this.clients.add(client);this.send(client,{type:'hello',v:V});
  ws.on('pong',()=>client.alive=true);ws.on('message',bytes=>{if(this.closed||!this.clients.has(client))return;const now=this.now();if(now-client.window>=1000){client.count=0;client.window=now;}if(++client.count>90||bytes.length>4096){ws.close(1008,'團隊定向訊息超限');return;}try{const value=JSON.parse(String(bytes));if(!value||typeof value!=='object'||Array.isArray(value)||typeof value.type!=='string')throw Error('團隊定向格式無效');this.receive(client,value,now);}catch(error){this.send(client,{type:'error',message:String(error.message).slice(0,120)});}});
  ws.on('close',()=>this.drop(client));ws.on('error',()=>this.drop(client));return client;
 }
 gate(client,message,extra=''){const room=client.room,player=client.player,versionMatches=room&&player&&(message.type==='leave'?Number.isSafeInteger(message.revision)&&message.revision>=1&&message.revision<=room.revision&&Number.isSafeInteger(message.epoch)&&message.epoch>=0&&message.epoch<=player.epoch:message.revision===room.revision&&message.epoch===player.epoch);if(!room||!player||room.players.get(player.id)!==player||player.departed||player.client!==client||!cedarExact(message,'type,v,code,runId,revision,epoch'+(extra?','+extra:''))||message.v!==V||message.code!==room.code||message.runId!==room.runId||!versionMatches)throw Error('團隊定向場次或操控版本已更新');return[room,player];}
 reset(player){player.epoch++;player.seq=player.ack=0;player.ready=player.confirmed=player.neutral=player.active=false;player.input=cedarIdle();player.lastInputAt=-Infinity;player.dwellMs=0;player.station=null;}
 receive(client,message,now=this.now()){
  if(['create','join','resume'].includes(message.type)){
   if(client.room||message.v!==V)throw Error('請先離房或更新團隊定向版本');let room,player;
   if(message.type==='resume'){
    if(!cedarExact(message,'type,v,code,selfId,token')||!cedarTeamCode(message.code))throw Error('續接格式無效');room=this.rooms.get(message.code);player=room?.players.get(message.selfId);
    if(!room||!player||player.client||player.departed||player.disconnectedAt===null||now>=player.disconnectedAt+GRACE||room.phase==='finished'||!token(message.token,player.token))throw Error('原席位已失效或仍在線');this.reset(player);player.disconnectedAt=null;room.revision++;
   }else{
    if(!cedarExact(message,message.type==='create'?'type,v,name':'type,v,name,code')||!safeName(message.name))throw Error('請填1～20字暱稱');
    if(message.type==='create'){
     if(this.rooms.size>=this.maxRooms)throw Error('團隊定向房間已滿');let code;do{code=Array.from(randomBytes(6),byte=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[byte%32]).join('');}while(this.rooms.has(code));
     room={code,runId:id(12),hostId:'',revision:1,phase:'lobby',reason:'',course:createCedarTeamCourse(this.world().roads),players:new Map(),visited:[],assignments:[],score:0,banked:0,settled:false,startAt:null,endsAt:null,pauseUntil:null,simAt:now,createdAt:now,updatedAt:now,lastBroadcast:-Infinity,events:[]};this.rooms.set(code,room);
    }else{if(!cedarTeamCode(message.code))throw Error('請填六碼房間碼');room=this.rooms.get(message.code);if(!room||room.phase!=='lobby'||room.players.size>=4)throw Error('只接受大廳加入，出發後名單鎖定');}
    const slot=[0,1,2,3].find(value=>![...room.players.values()].some(row=>row.slot===value));player={id:id(10),token:id(32),slot,name:message.name.trim(),client:null,departed:false,disconnectedAt:null,epoch:0,seq:0,ack:0,ready:false,confirmed:false,neutral:false,active:false,input:cedarIdle(),lastInputAt:-Infinity,car:null,dwellMs:0,station:null,returned:false,returnedAt:null};room.players.set(player.id,player);if(!room.hostId)room.hostId=player.id;room.revision++;for(const row of room.players.values()){row.ready=row.confirmed=false;}this.place(room);
   }
   client.room=room;client.player=player;player.client=client;room.updatedAt=now;this.send(client,{type:'welcome',selfId:player.id,token:player.token,room:this.snapshot(room,now)});this.broadcast(room,now);return;
  }
  if(message.type==='input'){
   const[room,player]=this.gate(client,message,'seq,input');if(room.phase==='running'&&room.endsAt!==null&&now>=room.endsAt)return;const input=parseCedarControl(message.input);if(!input||!Number.isSafeInteger(message.seq)||message.seq<=player.seq||message.seq>player.seq+120||message.seq>1e9)throw Error('團隊定向輸入或序號無效');if((room.phase!=='running'||!player.confirmed||player.returned)&&!cedarNeutral(input))throw Error('請放開操控並確認；返家後停車等隊友');player.seq=player.ack=message.seq;player.input=input;player.neutral=cedarNeutral(input);player.lastInputAt=now;room.updatedAt=now;return;
  }
  if(message.type==='ready'||message.type==='confirm'){
   const[room,player]=this.gate(client,message,message.type==='ready'?'ready':'');if(!player.neutral||now-player.lastInputAt>800)throw Error('請放開全部操控後確認');
   if(message.type==='ready'){if(room.phase!=='lobby'||typeof message.ready!=='boolean')throw Error('只有大廳可準備');player.ready=player.confirmed=message.ready;}else{if(room.phase!=='paused')throw Error('目前不需要續接確認');player.confirmed=true;}
   if(room.phase==='paused'&&[...room.players.values()].every(row=>row.client&&row.confirmed&&row.neutral&&now-row.lastInputAt<800)){if(now>=room.pauseUntil)throw Error('原續接期限已到');room.phase='countdown';room.startAt=now+3000;room.simAt=room.startAt;room.pauseUntil=null;this.event(room,now,'resume');}this.broadcast(room,now);return;
  }
  if(message.type==='start'){
   const[room,player]=this.gate(client,message);if(player.id!==room.hostId||room.phase!=='lobby'||room.players.size<2||room.players.size>4||![...room.players.values()].every(row=>row.client&&row.ready&&row.confirmed&&row.neutral&&now-row.lastInputAt<800))throw Error('需要2～4真人全部放開並準備');room.phase='countdown';room.startAt=now+3000;room.endsAt=room.startAt+DURATION;room.simAt=room.startAt;this.event(room,now,'start');this.broadcast(room,now);return;
  }
  if(message.type==='assign'){
   const[room,player]=this.gate(client,message,'station');if(!['lobby','running'].includes(room.phase)||player.returned||!(message.station===null||typeof message.station==='string'))throw Error('現在不能預約站點');assignCedarTeamStation(room,player.slot,message.station);this.event(room,now,'assign',player.slot,message.station);this.broadcast(room,now);return;
  }
  if(message.type==='again'){
   const[room,player]=this.gate(client,message);if(player.id!==room.hostId||room.phase!=='finished'||room.players.size<2||![...room.players.values()].every(row=>row.client))throw Error('需房主及原隊員全部在線才能再開');room.runId=id(12);room.revision++;room.phase='lobby';room.reason='';room.startAt=room.endsAt=room.pauseUntil=null;room.visited=[];room.assignments=[];room.score=room.banked=0;room.settled=false;room.events=[];for(const row of room.players.values()){this.reset(row);row.returned=false;row.returnedAt=null;}this.place(room);this.broadcast(room,now);return;
  }
  if(message.type==='leave'){
   const[room,player]=this.gate(client,message);if(!['lobby','finished'].includes(room.phase))this.finish(room,'aborted',now);player.client=null;player.departed=true;player.token='';player.disconnectedAt=now;client.room=client.player=null;
   if(room.phase==='lobby'){room.players.delete(player.id);room.assignments=room.assignments.filter(row=>row.slot!==player.slot);room.events=room.events.filter(event=>event.slot!==player.slot);room.revision++;if(room.hostId===player.id)room.hostId=room.players.keys().next().value;for(const row of room.players.values())row.ready=row.confirmed=false;this.place(room);}if(!room.players.size||[...room.players.values()].every(row=>row.departed))this.rooms.delete(room.code);else this.broadcast(room,now);this.send(client,{type:'left'});return;
  }
  throw Error('團隊定向只接受房間管理、站點預約及控制輸入');
 }
 place(room){const world=this.world();FreeCar.surface=world.surfaceAt;const home=room.course.home;for(const player of room.players.values()){const car=new FreeCar();car.spec=world.spec('sedan');const back=player.slot*8;car.place(home.x-Math.sin(home.h)*back+Math.cos(home.h)*1.8,home.z-Math.cos(home.h)*back-Math.sin(home.h)*1.8,home.h,home.y);player.car=car;player.dwellMs=0;player.station=null;}}
 event(room,at,kind,slot=-1,station=null){room.events.push({t:Math.max(0,Math.round(at-room.createdAt)),kind,slot,station,score:room.score});if(room.events.length>64)room.events.shift();}
 snapshot(room,now=this.now()){return{v:V,mode:'team-orienteer',code:room.code,runId:room.runId,hostId:room.hostId,revision:room.revision,phase:room.phase,reason:room.reason,serverTime:now,startAt:room.startAt,endsAt:room.endsAt,pauseUntil:room.pauseUntil,course:room.course,players:[...room.players.values()].sort((a,b)=>a.slot-b.slot).map(player=>({id:player.id,slot:player.slot,name:player.name,connected:!!player.client,ready:player.ready,confirmed:player.confirmed,epoch:player.epoch,ack:player.ack,pose:cedarPose(player.car),dwellMs:player.dwellMs,station:player.station,returned:player.returned,returnedAt:player.returnedAt,expiresAt:player.disconnectedAt===null?null:player.disconnectedAt+GRACE})),visited:room.visited.map(visit=>({...visit})),assignments:room.assignments.map(row=>({...row})),score:room.score,banked:room.banked,settled:room.settled,events:room.events.slice(-16)};}
 broadcast(room,now=this.now()){room.lastBroadcast=now;const raw=JSON.stringify({type:'room',room:this.snapshot(room,now)});for(const player of room.players.values())if(player.client)this.sendRaw(player.client,raw);}
 pause(room,at){if(!['countdown','running'].includes(room.phase))return;room.phase='paused';room.pauseUntil=at+GRACE;room.revision++;for(const player of room.players.values()){this.reset(player);brake(player.car);}this.event(room,at,'pause');this.broadcast(room,at);}
 finish(room,reason,at){if(room.phase==='finished')return;settleCedarTeamStations(room,room.players.values(),reason==='complete');room.phase='finished';room.reason=reason;room.pauseUntil=null;for(const player of room.players.values()){brake(player.car);player.active=false;player.dwellMs=0;player.station=null;}this.event(room,at,'finish');this.broadcast(room,at);}
 simulate(room,at){const world=this.world();FreeCar.surface=world.surfaceAt;for(const player of room.players.values()){player.active=!!player.client&&player.confirmed&&player.input.active&&!player.returned&&at-player.lastInputAt<500;const input=player.active?player.input:cedarIdle();player.car.drift=false;player.car.update(1/60,input.steer,input.throttle,input.brake,world.collider);if(!player.active)brake(player.car);if(!validCedarPose(cedarPose(player.car))){this.finish(room,'simulation',at);return;}}
  stepCedarTeamStations(room,room.players.values(),at,(kind,slot,station)=>this.event(room,at,kind,slot,station));if(room.visited.length&&[...room.players.values()].every(player=>player.returned))this.finish(room,'complete',at);
 }
 tick(now=this.now()){
  let budget=64;for(const room of dawnRooms(this)){
   for(const player of [...room.players.values()])if(!player.client&&!player.departed&&player.disconnectedAt!==null&&now-player.disconnectedAt>=GRACE){if(!['lobby','finished'].includes(room.phase))this.finish(room,'disconnected',now);else if(room.phase==='lobby'){room.players.delete(player.id);room.assignments=room.assignments.filter(row=>row.slot!==player.slot);room.events=room.events.filter(event=>event.slot!==player.slot);room.revision++;if(room.hostId===player.id)room.hostId=room.players.keys().next().value;for(const row of room.players.values())row.ready=row.confirmed=false;this.place(room);}}
   const allGone=[...room.players.values()].every(player=>!player.client&&(player.departed||player.disconnectedAt!==null&&now-player.disconnectedAt>=GRACE));
   if(!room.players.size||allGone||now-room.updatedAt>900000){this.rooms.delete(room.code);for(const player of room.players.values())if(player.client){this.send(player.client,{type:'expired'});player.client.room=player.client.player=null;}continue;}
   // Paused/countdown time does not create driving credit. A running room must
   // first adjudicate fixed steps already owed before its original deadline.
   if(!['lobby','finished','running'].includes(room.phase)&&room.endsAt!==null&&now>=room.endsAt){this.finish(room,'timeout',room.endsAt);continue;}if(room.phase==='paused'&&now>=room.pauseUntil){this.finish(room,'disconnected',room.pauseUntil);continue;}
   if(room.phase==='countdown'&&now>=room.startAt)room.phase='running';if(room.phase==='running'){
    if([...room.players.values()].some(player=>!player.client||!player.returned&&now-player.lastInputAt>1200)){this.pause(room,now);continue;}if(now-room.simAt>1000){this.finish(room,'simulation',now);continue;}
    let steps=0;while(room.phase==='running'&&room.simAt+1000/60<=Math.min(now,room.endsAt)+.0001&&steps<16&&budget>0){if(!dawnStep(this,()=>{room.simAt+=1000/60;this.simulate(room,room.simAt);}))break;steps++;budget--;}
    if(room.phase==='running'&&now>=room.endsAt&&room.simAt+1000/60>room.endsAt+.0001)this.finish(room,'timeout',room.endsAt);
   }
   if(now-room.lastBroadcast>=100)this.broadcast(room,now);
  }
 }
 drop(client){if(!this.clients.delete(client))return;const room=client.room,player=client.player;if(room&&player&&player.client===client){player.client=null;player.disconnectedAt=this.now();player.ready=player.confirmed=player.active=false;player.input=cedarIdle();player.dwellMs=0;player.station=null;brake(player.car);this.pause(room,player.disconnectedAt);if(room.phase==='lobby')this.broadcast(room,player.disconnectedAt);}client.room=client.player=null;}
 heartbeat(){for(const client of this.clients){if(!client.alive){client.ws.terminate?.();continue;}client.alive=false;try{client.ws.ping();}catch{client.ws.terminate?.();}}}
 close(){this.closed=true;for(const client of this.clients)try{client.ws.close(1001,'團隊定向服務關閉');}catch{}this.clients.clear();this.rooms.clear();}
}
