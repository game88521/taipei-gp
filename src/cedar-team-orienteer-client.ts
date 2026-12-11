import {dawnTask} from './dawn-task-probe';
// Rex <game88521@gmail.com>. A separate manual-resume client; no local position, score or bank commands.
import {CEDAR_TEAM_ORIENTEER_VERSION as V,parseCedarTeamRoom,cedarTeamCode,type CedarTeamRoom} from '../shared/cedar-team-orienteer';
import {cedarObject,cedarExact,parseCedarControl,cedarIdle} from '../shared/cedar-city-games';
import {AsterGameInputClock} from './aster-games-input-clock';
const KEY='taipei-gp-cedar-team-seat-v1',hex=(value:unknown,n:number)=>typeof value==='string'&&new RegExp('^[a-f0-9]{'+n+'}$','u').test(value);
interface Seat{v:1;endpoint:string;code:string;selfId:string;token:string;expiresAt:number}
interface Pending{resolve():void;reject(error:Error):void;timer:ReturnType<typeof setTimeout>}
export interface CedarTeamClientOptions{now?:()=>number;monotonic?:()=>number;storage?:Pick<Storage,'getItem'|'setItem'|'removeItem'>|null;socket?:(url:string)=>WebSocket}
export class CedarTeamOrienteerClient{
 room:CedarTeamRoom|null=null;selfId='';status:'idle'|'connecting'|'connected'|'closed'='idle';message='';
 private socket:WebSocket|null=null;private hello:Pending|null=null;private welcome:Pending|null=null;private seat:Seat|null=null;private generation=0;private disposed=false;private seq=0;private epoch=-1;private lastAt=-Infinity;private lastSeat=-Infinity;private clock=new AsterGameInputClock();
 private now:()=>number;private monotonic:()=>number;private storage:Pick<Storage,'getItem'|'setItem'|'removeItem'>|null;private factory:(url:string)=>WebSocket;
 constructor(readonly endpoint:string,private changed:()=>void=()=>{},options:CedarTeamClientOptions={}){
  const url=new URL(endpoint);if(!['ws:','wss:'].includes(url.protocol)||url.username||url.password||url.search||url.hash)throw Error('團隊定向端點無效');this.now=options.now??Date.now;this.monotonic=options.monotonic??(()=>performance.now());this.factory=options.socket??(value=>new WebSocket(value));try{this.storage=options.storage===undefined?sessionStorage:options.storage;}catch{this.storage=null;}
  try{const value:unknown=JSON.parse(this.storage?.getItem(KEY)??'null');if(cedarObject(value)&&cedarExact(value,'v,endpoint,code,selfId,token,expiresAt')&&value.v===1&&value.endpoint===endpoint&&cedarTeamCode(value.code)&&hex(value.selfId,20)&&hex(value.token,64)&&typeof value.expiresAt==='number'&&value.expiresAt>this.now()&&value.expiresAt<=this.now()+15000)this.seat=value as unknown as Seat;else this.storage?.removeItem(KEY);}catch{}
 }
 get self(){return this.room?.players.find(player=>player.id===this.selfId)??null;}
 get fresh(){return this.status==='connected'&&this.now()-this.lastAt<1500;}
 get resumable(){return !!this.seat&&this.seat.expiresAt>this.now()&&this.status!=='connected'&&this.status!=='connecting';}
 private save(){try{if(this.seat)this.storage?.setItem(KEY,JSON.stringify(this.seat));else this.storage?.removeItem(KEY);}catch{}}
 private rejectPending(message:string){for(const key of['hello','welcome']as const){const pending=this[key];this[key]=null;if(pending){clearTimeout(pending.timer);pending.reject(Error(message));}}}
 private boundSeat(){if(this.seat){this.seat.expiresAt=Math.min(this.seat.expiresAt,this.now()+15000);this.save();}}
 private send(value:Record<string,unknown>){if(this.socket?.readyState!==1||this.status!=='connected')return false;try{this.socket.send(JSON.stringify(value));return true;}catch{return false;}}
 private async connect(){
  if(this.disposed)throw Error('團隊定向已關閉');if(this.status==='connected')return;this.disconnect(false);const generation=++this.generation;this.status='connecting';this.message='';this.changed();
  await new Promise<void>((resolve,reject)=>{this.hello={resolve,reject,timer:setTimeout(()=>this.fail('團隊定向握手逾時'),4000)};let socket:WebSocket;try{socket=this.factory(this.endpoint);}catch{this.fail('無法開啟團隊定向連線');return;}this.socket=socket;
   socket.addEventListener('message',event=>{if(generation!==this.generation)return;try{if(typeof event.data!=='string'||event.data.length>65536)throw Error('團隊定向封包超限');this.receive(dawnTask('network',()=>JSON.parse(event.data)));}catch(error){this.fail(error instanceof Error?error.message:'團隊定向資料無效');}});
   socket.addEventListener('close',()=>{if(generation!==this.generation)return;this.socket=null;this.status='closed';this.boundSeat();this.rejectPending('團隊定向連線已中斷');this.changed();});socket.addEventListener('error',()=>{if(generation===this.generation)this.fail('團隊定向連線失敗');});
  });
 }
 private fail(message:string){this.disconnect(false);this.message=message;this.changed();}
 private async entry(value:Record<string,unknown>){await this.connect();if(this.disposed||this.status!=='connected')throw Error('進房已取消');await new Promise<void>((resolve,reject)=>{this.welcome={resolve,reject,timer:setTimeout(()=>this.fail('團隊定向進房逾時'),4000)};if(!this.send(value))this.fail('團隊定向尚未連線');});}
 async enter(kind:'create'|'join',name:string,code=''){if(this.room)throw Error('請先離開目前房間');if(!['create','join'].includes(kind)||!name.trim()||name.trim().length>20||/[\x00-\x1f\x7f<>]/u.test(name))throw Error('請填1～20字暱稱');if(kind==='join'&&!cedarTeamCode(code))throw Error('請填六碼房間碼');await this.entry({type:kind,v:V,name:name.trim(),...kind==='join'?{code}:{}});}
 async resume(){const seat=this.seat;if(!this.resumable||!seat)throw Error('原15秒續接期限已到');await this.entry({type:'resume',v:V,code:seat.code,selfId:seat.selfId,token:seat.token});}
 command(type:'ready'|'confirm'|'start'|'again'|'leave'|'assign',extra:Record<string,unknown>={}){const room=this.room,player=this.self;if(!room||!player)return false;const sent=this.send({type,v:V,code:room.code,runId:room.runId,revision:room.revision,epoch:player.epoch,...extra});if(sent)this.message='';return sent;}
 input(value:unknown){const input=parseCedarControl(value),room=this.room,player=this.self;if(!input)throw Error('只接受方向與油煞控制');if(!room||!player||room.phase==='finished'||!this.clock.allow(this.monotonic(),input.active))return false;if(this.epoch!==player.epoch){this.epoch=player.epoch;this.seq=0;}return this.send({type:'input',v:V,code:room.code,runId:room.runId,revision:room.revision,epoch:player.epoch,seq:++this.seq,input});}
 release(){return this.input(cedarIdle());}
 checkConnection(){if(this.room&&this.status==='connected'&&this.now()-this.lastAt>1500)this.fail('團隊位置停更，操控已停止；請在原期限內續接');if(this.seat&&this.seat.expiresAt<=this.now()){this.seat=null;this.save();}}
 private receive(value:unknown){
  if(!cedarObject(value)||typeof value.type!=='string')throw Error('團隊定向封包無效');if(value.type==='hello'){if(!cedarExact(value,'type,v')||value.v!==V||!this.hello)throw Error('團隊定向版本不相容');const pending=this.hello;this.hello=null;clearTimeout(pending.timer);this.status='connected';pending.resolve();this.changed();return;}
  if(value.type==='error'){if(!cedarExact(value,'type,message')||typeof value.message!=='string'||value.message.length>120)throw Error('團隊定向錯誤格式無效');this.message=value.message;if(this.welcome){const pending=this.welcome;this.welcome=null;clearTimeout(pending.timer);pending.reject(Error(value.message));this.disconnect(false);}this.changed();return;}
  if(value.type==='left'){if(!cedarExact(value,'type'))throw Error('離房格式無效');this.disconnect(true);this.changed();return;}if(value.type==='expired'){this.disconnect(true);this.message='團隊定向房間已到期';this.changed();return;}
  if(!['welcome','room'].includes(value.type)||!cedarExact(value,value.type==='welcome'?'type,selfId,token,room':'type,room'))throw Error('不支援的團隊定向封包');const room=parseCedarTeamRoom(value.room);if(!room)throw Error('團隊定向房間資料不相容');
  if(value.type==='welcome'){if(!this.welcome||!hex(value.selfId,20)||!hex(value.token,64)||!room.players.some(player=>player.id===value.selfId))throw Error('團隊定向席位無效');this.selfId=String(value.selfId);this.seat={v:1,endpoint:this.endpoint,code:room.code,selfId:this.selfId,token:String(value.token),expiresAt:this.now()+15000};const pending=this.welcome;this.welcome=null;clearTimeout(pending.timer);pending.resolve();}
  else if(!this.room||room.code!==this.room.code||room.runId===this.room.runId&&room.serverTime<this.room.serverTime)return;
  if(value.type==='welcome'||this.room?.runId!==room.runId||this.room?.phase!==room.phase)this.message='';if(this.room?.runId!==room.runId)this.clock.reset();this.room=room;this.lastAt=this.now();this.status='connected';
  if(this.seat&&(value.type==='welcome'||this.now()-this.lastSeat>=1000)){this.lastSeat=this.now();const remaining=room.phase==='paused'&&room.pauseUntil!==null?Math.max(0,Math.min(15000,room.pauseUntil-room.serverTime)):15000;this.seat.expiresAt=this.now()+remaining;this.save();}if(room.phase==='finished'){this.seat=null;this.save();}this.changed();
 }
 disconnect(clear=true){this.generation++;const socket=this.socket;this.socket=null;this.status='closed';this.rejectPending('團隊定向連線已取消');this.clock.reset();this.seq=0;this.epoch=-1;try{socket?.close();}catch{}if(clear){this.room=null;this.selfId='';this.seat=null;this.save();}else this.boundSeat();}
 leave(){this.command('leave');this.disconnect(true);this.message='';this.changed();}
 dispose(){if(this.disposed)return;this.leave();this.disposed=true;}
}
