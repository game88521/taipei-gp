import {dawnTask} from './dawn-task-probe.ts';
/** Rex <game88521@gmail.com>. Manual bounded resume; owns no car, scores or rendering loop. */
import {CEDAR_ESCORT_VERSION as V,CEDAR_ESCORT_REPLAY_VERSION as RV,parseCedarEscortRoom,parseCedarEscortReplay,cedarEscortCode,type CedarEscortRoom,type CedarEscortReplay} from '../shared/cedar-escort.ts';
import {cedarObject,cedarExact,parseCedarControl,cedarIdle} from '../shared/cedar-city-games.ts';
import {AsterGameInputClock} from './aster-games-input-clock.ts';
const SEAT='taipei-gp-cedar-escort-seat-v1',hex=(x:unknown,n:number):x is string=>typeof x==='string'&&new RegExp('^[a-f0-9]{'+n+'}$').test(x);
interface Seat{v:1;endpoint:string;code:string;selfId:string;token:string;expiresAt:number}
interface Pending{resolve:()=>void;reject:(e:Error)=>void;timer:ReturnType<typeof setTimeout>}
interface ReplayJob{parts:string[];offset:number;total:number|null;runId:string;resolve:(r:CedarEscortReplay)=>void;reject:(e:Error)=>void;timer?:ReturnType<typeof setTimeout>;pace?:ReturnType<typeof setTimeout>}
export interface CedarEscortClientOptions{now?:()=>number;monotonic?:()=>number;storage?:Pick<Storage,'getItem'|'setItem'|'removeItem'>|null;socket?:(url:string)=>WebSocket}
export class CedarEscortClient{
 room:CedarEscortRoom|null=null;selfId='';status:'idle'|'connecting'|'connected'|'closed'='idle';message='';replay:CedarEscortReplay|null=null;
 readonly endpoint:string;private ws:WebSocket|null=null;private changed:()=>void;private now:()=>number;private monotonic:()=>number;private storage:Pick<Storage,'getItem'|'setItem'|'removeItem'>|null;private factory:(url:string)=>WebSocket;
 private hello:Pending|null=null;private welcome:Pending|null=null;private seat:Seat|null=null;private token='';private lastRoom=-Infinity;private lastSeat=-Infinity;private epoch=-1;private seq=0;private generation=0;private disposed=false;private clock=new AsterGameInputClock();private replayJob:ReplayJob|null=null;
 private staleCheck:{room:CedarEscortRoom;timer:ReturnType<typeof setTimeout>|null}|null=null;private roomSerial=0;
 constructor(endpoint:string,changed=()=>{},options:CedarEscortClientOptions={}){
  const url=new URL(endpoint);if(!['ws:','wss:'].includes(url.protocol)||url.username||url.password||url.hash)throw Error('攻防護送端點無效');this.endpoint=url.href;this.changed=changed;this.now=options.now??Date.now;this.monotonic=options.monotonic??(()=>performance.now());this.factory=options.socket??(url=>new WebSocket(url));
  try{this.storage=options.storage===undefined?sessionStorage:options.storage;}catch{this.storage=null;}this.readSeat();
 }
 get self(){return this.room?.players.find(p=>p.id===this.selfId)??null;}
 get fresh(){return this.status==='connected'&&!!this.room&&!this.staleCheck&&this.now()-this.lastRoom<1200;}
 get resumable(){return !!this.seat&&this.seat.expiresAt>this.now()&&this.seat.endpoint===this.endpoint&&this.status!=='connecting';}
 get replayBusy(){return this.replayJob!==null;}
 private readSeat(){try{const x:unknown=JSON.parse(this.storage?.getItem(SEAT)??'null');if(cedarObject(x)&&cedarExact(x,'v,endpoint,code,selfId,token,expiresAt')&&x.v===1&&x.endpoint===this.endpoint&&cedarEscortCode(x.code)&&hex(x.selfId,20)&&hex(x.token,64)&&typeof x.expiresAt==='number'&&Number.isFinite(x.expiresAt)&&x.expiresAt>this.now()&&x.expiresAt<=this.now()+15000)this.seat=x as unknown as Seat;else this.storage?.removeItem(SEAT);}catch{this.seat=null;}}
 private saveSeat(){try{if(this.seat)this.storage?.setItem(SEAT,JSON.stringify(this.seat));else this.storage?.removeItem(SEAT);}catch{/* Private resume remains in memory. */}}
 private clearPending(e:Error){for(const key of['hello','welcome'] as const){const p=this[key];if(p){this[key]=null;clearTimeout(p.timer);p.reject(e);}}}
 private emit(){this.changed();}
 private async open(){
  if(this.disposed)throw Error('攻防護送已關閉');if(this.status==='connected'&&this.ws?.readyState===1)return;
  this.disconnect(false);const generation=++this.generation;this.status='connecting';this.message='';this.emit();
  await new Promise<void>((resolve,reject)=>{
   this.hello={resolve,reject,timer:setTimeout(()=>this.fail('攻防護送握手逾時'),2500)};
   let ws:WebSocket;try{ws=this.factory(this.endpoint);}catch{this.fail('無法開啟攻防護送連線');return;}this.ws=ws;
   ws.addEventListener('message',event=>{if(generation!==this.generation||this.ws!==ws)return;try{this.receive(JSON.parse(String(event.data)));}catch(e){this.fail(e instanceof Error?e.message:'攻防護送資料無效');}});
   ws.addEventListener('close',()=>{if(generation!==this.generation||this.ws!==ws)return;this.cancelStaleCheck();this.ws=null;this.status='closed';this.boundSeat();this.clearPending(Error('攻防護送連線已關閉'));this.cancelReplay();this.emit();});
   ws.addEventListener('error',()=>{if(generation===this.generation&&this.ws===ws)this.fail('攻防護送連線失敗');});
  });
 }
 private fail(message:string){this.message=message;this.disconnect(false);this.emit();}
 private boundSeat(){if(this.seat){this.seat.expiresAt=Math.min(this.seat.expiresAt,this.now()+15000);this.saveSeat();}}
 private async entry(message:Record<string,unknown>){await this.open();if(this.disposed||this.status!=='connected'||this.ws?.readyState!==1)throw Error('進房已取消');await new Promise<void>((resolve,reject)=>{this.welcome={resolve,reject,timer:setTimeout(()=>this.fail('攻防護送進房逾時'),3500)};this.send(message);});}
 async enter(kind:'create'|'join',name:string,code=''){if(this.room)throw Error('請先離開目前房間');if(!['create','join'].includes(kind)||typeof name!=='string'||!name.trim()||name.trim().length>20||/[\x00-\x1f\x7f<>]/.test(name))throw Error('請填1～20字暱稱');if(kind==='join'&&!cedarEscortCode(code))throw Error('請填六碼房間碼');await this.entry({type:kind,v:V,name:name.trim(),...kind==='join'?{code}:{}});}
 async resume(){const s=this.seat;if(!s||s.expiresAt<=this.now())throw Error('原15秒續接期限已到');if(this.status==='connected'&&this.room)throw Error('原席仍在線');await this.entry({type:'resume',v:V,code:s.code,selfId:s.selfId,token:s.token});}
 private send(message:Record<string,unknown>){if(this.ws?.readyState!==1)throw Error('攻防護送尚未連線');this.ws.send(JSON.stringify(message));}
 command(type:'ready'|'start'|'confirm'|'again'|'leave',extra:Record<string,unknown>={}){const r=this.room,p=this.self;if(!r||!p||this.status!=='connected'||(type==='ready'||type==='start')&&!this.fresh)return false;try{this.send({type,v:V,code:r.code,runId:r.runId,revision:r.revision,epoch:p.epoch,...extra});return true;}catch{return false;}}
 input(raw:unknown){const r=this.room,p=this.self,control=parseCedarControl(raw);if(!control)throw Error('攻防護送只接受控制輸入');if(!r||!p||r.phase==='finished'||this.status!=='connected'||control.active&&!this.fresh||!this.clock.allow(this.monotonic(),control.active))return false;if(p.epoch!==this.epoch){this.epoch=p.epoch;this.seq=0;}try{this.send({type:'input',v:V,code:r.code,runId:r.runId,revision:r.revision,epoch:p.epoch,seq:++this.seq,input:control});return true;}catch{return false;}}
 release(){return this.input(cedarIdle());}
 private cancelStaleCheck(){const pending=this.staleCheck;this.staleCheck=null;if(pending&&pending.timer!==null)clearTimeout(pending.timer);}
 /** Only a suspected-stale window filters non-progressing rooms; ordinary receive semantics stay unchanged. */
 private staleProgress(room:CedarEscortRoom){
  const previous=this.staleCheck?.room;if(!previous)return true;
  const before=previous.players.find(p=>p.id===this.selfId),after=room.players.find(p=>p.id===this.selfId);
  if(room.code!==previous.code||!before||!after)return false;
  // An opaque run ID has no ordering. Both authorities increment revision for an explicit new run.
  if(room.runId!==previous.runId)return room.revision>previous.revision;
  if(room.revision<previous.revision||after.epoch<before.epoch)return false;
  if(room.revision>previous.revision||after.epoch>before.epoch)return true;
  const next:Record<string,readonly string[]>={lobby:['countdown','running','paused','intermission','finished'],countdown:['running','paused','intermission','finished'],running:['paused','intermission','finished'],paused:['countdown','running','intermission','finished'],intermission:['countdown','running','paused','finished'],finished:[]};
  const phaseChanged=room.phase!==previous.phase;if(phaseChanged&&!next[previous.phase].includes(room.phase))return false;
  return room.serverTime>previous.serverTime||after.ack>before.ack||phaseChanged;
 }
 checkConnection(){const room=this.room;if(room&&!['lobby','finished'].includes(room.phase)&&this.status==='connected'&&this.now()-this.lastRoom>=1200&&this.staleCheck===null){
  const generation=this.generation,serial=this.roomSerial,lastRoom=this.lastRoom,check={room,timer:null as ReturnType<typeof setTimeout>|null};this.staleCheck=check;
  // Stop active input at 1200ms. One fixed 200ms confirmation spans two expected room broadcast periods.
  // This is a scheduled delay, not a wall-time guarantee while the event loop is blocked.
  check.timer=setTimeout(()=>{if(this.staleCheck!==check)return;this.staleCheck=null;if(this.generation===generation&&this.roomSerial===serial&&this.room===room&&this.lastRoom===lastRoom&&this.status==='connected')this.fail('快照已停更，請在原期限內手動續接');},200);this.release();
 }if(this.seat&&this.status!=='connected'&&this.seat.expiresAt<=this.now()){this.seat=null;this.saveSeat();}}

 private receive(raw:unknown){
  if(!cedarObject(raw)||typeof raw.type!=='string')throw Error('攻防護送封包無效');
  if(raw.type==='hello'){if(!cedarExact(raw,'type,v')||raw.v!==V||!this.hello)throw Error('攻防護送版本不相容');const p=this.hello;this.hello=null;clearTimeout(p.timer);this.status='connected';p.resolve();this.emit();return;}
  if(raw.type==='error'){if(!cedarExact(raw,'type,message')||typeof raw.message!=='string'||raw.message.length>120)throw Error('攻防護送錯誤封包無效');this.message=raw.message;if(this.welcome){const p=this.welcome;this.welcome=null;clearTimeout(p.timer);p.reject(Error(raw.message));this.disconnect(false);}this.emit();return;}
  if(raw.type==='left'){this.leave();return;}
  if(raw.type==='expired'){if(!cedarExact(raw,'type'))throw Error('攻防護送期限封包無效');this.disconnect(true);this.message='攻防護送房間已到期';this.emit();return;}
  if(raw.type==='replay-part'){this.receivePart(raw);return;}
  if(!['welcome','room','state'].includes(raw.type)||!cedarObject(raw.room))throw Error('不支援的攻防護送封包');
  if(!cedarExact(raw,raw.type==='welcome'?'type,selfId,token,room':'type,room'))throw Error('攻防護送欄位無效');
  const value=raw.type==='state'?{...raw.room,course:this.room?.course}:raw.room,room=parseCedarEscortRoom(value);if(!room)throw Error('攻防護送房間資料無效');
  if(raw.type==='welcome'){
   if(!this.welcome||!hex(raw.selfId,20)||!hex(raw.token,64)||!room.players.some(p=>p.id===raw.selfId))throw Error('攻防護送席位資料無效');this.selfId=raw.selfId;this.token=raw.token;this.seat={v:1,endpoint:this.endpoint,code:room.code,selfId:raw.selfId,token:raw.token,expiresAt:this.now()+15000};this.saveSeat();const p=this.welcome;this.welcome=null;clearTimeout(p.timer);p.resolve();
  }else if(!this.room||room.code!==this.room.code||raw.type==='state'&&room.runId!==this.room.runId)return;
  if(raw.type!=='welcome'&&this.staleCheck&&!this.staleProgress(room))return;
  if(this.room?.runId!==room.runId){this.cancelReplay();this.replay=null;this.clock.reset();}this.cancelStaleCheck();this.roomSerial++;this.room=room;this.status='connected';this.lastRoom=this.now();this.message='';
  if(!this.seat&&this.token&&room.phase!=='finished'){this.seat={v:1,endpoint:this.endpoint,code:room.code,selfId:this.selfId,token:this.token,expiresAt:this.now()+15000};this.saveSeat();}if(this.seat&&this.now()-this.lastSeat>=1000){this.lastSeat=this.now();this.seat.expiresAt=this.now()+15000;this.saveSeat();}if(room.phase==='finished'){this.seat=null;this.saveSeat();}this.emit();
 }
 downloadReplay():Promise<CedarEscortReplay>{
  if(this.replay)return Promise.resolve(this.replay);if(this.replayJob)return Promise.reject(Error('記錄正在下載'));if(this.room?.phase!=='finished'||this.status!=='connected')return Promise.reject(Error('本場結束後才可下載'));
  return new Promise((resolve,reject)=>{this.replayJob={parts:[],offset:0,total:null,runId:this.room!.runId,resolve,reject};this.requestPart();this.emit();});
 }
 private requestPart(){const job=this.replayJob,r=this.room,p=this.self;if(!job||!r||!p)return;try{this.send({type:'replay',v:V,code:r.code,runId:r.runId,revision:r.revision,epoch:p.epoch,offset:job.offset});job.timer=setTimeout(()=>this.cancelReplay('下載逾時'),3000);}catch{this.cancelReplay('下載連線已關閉');}}
 private receivePart(raw:Record<string,unknown>){const job=this.replayJob;if(!job)return;if(!cedarExact(raw,'type,v,runId,offset,total,data')||raw.v!==RV||raw.runId!==job.runId||raw.offset!==job.offset||!Number.isSafeInteger(raw.total)||Number(raw.total)<1||Number(raw.total)>2200000||job.total!==null&&raw.total!==job.total||typeof raw.data!=='string'||raw.data.length<1||raw.data.length>16000||job.offset+raw.data.length>Number(raw.total)){this.cancelReplay('記錄分塊無效');return;}clearTimeout(job.timer);job.total=Number(raw.total);job.parts.push(raw.data);job.offset+=raw.data.length;
  if(job.offset===job.total){let value:CedarEscortReplay|null=null;try{value=parseCedarEscortReplay(dawnTask('network',()=>JSON.parse(job.parts.join(''))));}catch{/* Strict format failure below. */}if(!value){this.cancelReplay('記錄格式無效');return;}this.replayJob=null;this.replay=value;job.resolve(value);this.emit();}else job.pace=setTimeout(()=>this.requestPart(),25);
 }
 cancelReplay(message='已取消下載'){const job=this.replayJob;if(!job)return;this.replayJob=null;clearTimeout(job.timer);clearTimeout(job.pace);job.reject(Error(message));this.emit();}
 disconnect(clear=true){this.generation++;this.cancelStaleCheck();const ws=this.ws;this.ws=null;this.status='closed';this.clearPending(Error('連線已取消'));this.cancelReplay();this.clock.reset();this.epoch=-1;this.seq=0;try{ws?.close();}catch{}if(clear){this.room=null;this.selfId='';this.token='';this.seat=null;this.replay=null;this.saveSeat();}else this.boundSeat();}
 leave(){this.command('leave');this.disconnect(true);this.message='';this.emit();}
 dispose(){if(this.disposed)return;this.leave();this.disposed=true;}
}
