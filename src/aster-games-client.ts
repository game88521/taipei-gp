import {dawnTask} from './dawn-task-probe';
import {ASTER_GAMES_VERSION as V,ASTER_GAMES_REPLAY_VERSION,parseAsterGameRoom,parseAsterGamesReplay,parseAsterGameInput,type AsterGameRoom,type AsterGameInput,type AsterGameMode,type AsterGamesReplay} from '../shared/aster-games';
import {CEDAR_ASTER_REPLAY_VERSION,CEDAR_ASTER_REPLAY_MAX_CHARS,parseCedarAsterReplay,type CedarAsterReplay} from '../shared/cedar-aster-replay';
import {COOP_CITY_STAMP} from '../shared/nexus-coop';
import {CEDAR_ASTER_STATE_VERSION,mergeCedarAsterState} from './cedar-aster-state';
export const ASTER_GAMES_SEAT_KEY='taipei-gp-aster-games-seat-v1';
function privateSession():Pick<Storage,'getItem'|'setItem'|'removeItem'>|null{try{return typeof window!=='undefined'?window.sessionStorage:null;}catch{return null;}}
export function asterGamesEndpoint(config:string,where:Pick<Location,'hostname'|'protocol'>){try{if(config.trim()){const u=new URL(config.trim());if(!['ws:','wss:'].includes(u.protocol)||u.username||u.password||u.search||u.hash||where.protocol==='https:'&&u.protocol!=='wss:')return'';u.pathname='/city-games';return u.href;}if(where.protocol==='http:'&&/^(localhost|127\.0\.0\.1|\[::1\]|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)$/.test(where.hostname))return'ws://'+where.hostname+':4320/city-games';}catch{}return'';}
export class AsterGamesClient{
 room:AsterGameRoom|null=null;selfId='';status:'idle'|'connecting'|'connected'|'closed'='idle';message='';replay:AsterGamesReplay|null=null;cedarReplay:CedarAsterReplay|null=null;cedarReplaySupported=false;cedarStateSupported=false;
 private lastSync=-Infinity;
 private stateNegotiated=false;
 private socket:WebSocket|null=null;private generation=0;private seq=0;private inputKey='';private lastAt=0;private lastPersist=-Infinity;private seat:{code:string;selfId:string;token:string;expiresAt:number}|null=null;private handshake:Promise<void>|null=null;private cancelConnect:(()=>void)|null=null;
 private pending:{resolve():void;reject(e:Error):void;timer:ReturnType<typeof setTimeout>}|null=null;private replayPending:{runId:string;data:string;total:number;resolve(a:AsterGamesReplay):void;reject(e:Error):void;timer:ReturnType<typeof setTimeout>;next:ReturnType<typeof setTimeout>|null}|null=null;
 private cedarPending:{runId:string;data:string;total:number;resolve(a:CedarAsterReplay):void;reject(e:Error):void;timer:ReturnType<typeof setTimeout>;next:ReturnType<typeof setTimeout>|null}|null=null;
 constructor(readonly endpoint:string,private changed:()=>void,private storage:Pick<Storage,'getItem'|'setItem'|'removeItem'>|null=privateSession()){
  try{const text=storage?.getItem(ASTER_GAMES_SEAT_KEY);if(text&&text.length<=1800){const s=JSON.parse(text),now=Date.now();if(s&&typeof s==='object'&&!Array.isArray(s)&&Object.keys(s).sort().join(',')==='code,endpoint,expiresAt,selfId,token,v'&&s.v===V&&s.endpoint===endpoint&&typeof s.code==='string'&&/^[A-HJ-NP-Z2-9]{6}$/.test(s.code)&&typeof s.selfId==='string'&&/^[a-f0-9]{20}$/.test(s.selfId)&&typeof s.token==='string'&&/^[a-f0-9]{64}$/.test(s.token)&&typeof s.expiresAt==='number'&&Number.isFinite(s.expiresAt)&&s.expiresAt>now&&s.expiresAt<=now+15000){this.seat={code:s.code,selfId:s.selfId,token:s.token,expiresAt:s.expiresAt};this.status='closed';}else storage?.removeItem(ASTER_GAMES_SEAT_KEY);}}catch{}
 }
 private persistSeat(force=false){const now=Date.now();if(!force&&now-this.lastPersist<1000)return;this.lastPersist=now;try{if(this.seat)this.storage?.setItem(ASTER_GAMES_SEAT_KEY,JSON.stringify({v:V,endpoint:this.endpoint,...this.seat,expiresAt:Number.isFinite(this.seat.expiresAt)?this.seat.expiresAt:now+15000}));else this.storage?.removeItem(ASTER_GAMES_SEAT_KEY);}catch{}}
 get self(){return this.room?.players.find(p=>p.id===this.selfId)??null;}
 get resumable(){return !!this.seat&&this.status==='closed'&&Date.now()<this.seat.expiresAt;}
 get replayBusy(){return !!this.replayPending||!!this.cedarPending;}
 get fresh(){return this.status==='connected'&&Date.now()-this.lastAt<1500;}
 private send(m:unknown){if(this.status!=='connected'||this.socket?.readyState!==1)return false;try{this.socket.send(JSON.stringify(m));return true;}catch{return false;}}
 async connect(){
  if(this.status==='connected')return;if(this.handshake)return this.handshake;if(!this.endpoint)throw Error('尚未設定城市合作服務');const generation=++this.generation;this.status='connecting';this.changed();
  this.handshake=new Promise<void>((resolve,reject)=>{
   let settled=false,joined=false;const ws=new WebSocket(this.endpoint);this.socket=ws;
   const timer=setTimeout(()=>finish(Error('合作服務連線逾時')),10000);
   const finish=(error?:Error)=>{if(settled)return;settled=true;clearTimeout(timer);if(generation===this.generation){this.handshake=null;this.cancelConnect=null;}if(error){reject(error);ws.close();}else resolve();};
   this.cancelConnect=()=>finish(Error('已取消合作連線'));
   ws.onmessage=event=>{
    if(generation!==this.generation||typeof event.data!=='string'||event.data.length>65536)return;let m:Record<string,unknown>;try{m=dawnTask('network',()=>JSON.parse(event.data));if(!m||typeof m!=='object'||Array.isArray(m))return;}catch{return;}
    if(m.type==='hello'){if(m.v!==V||m.replayVersion!==ASTER_GAMES_REPLAY_VERSION){finish(Error('雙控／護送需要同步更新前後端'));return;}this.cedarReplaySupported=m.cedarReplayVersion===CEDAR_ASTER_REPLAY_VERSION;this.cedarStateSupported=m.cedarStateVersion===CEDAR_ASTER_STATE_VERSION;this.lastSync=-Infinity;this.stateNegotiated=false;this.status='connected';this.lastAt=Date.now();finish();this.changed();}
    else if(settled&&this.status==='connected'){this.receive(m);if(m.type==='welcome'&&this.room&&this.selfId)joined=true;}
   };
   ws.onclose=()=>{if(generation!==this.generation)return;finish(Error('合作連線已中斷'));this.status='closed';this.socket=null;this.failPending('連線已中斷');if(this.seat){if(joined)this.seat.expiresAt=Date.now()+15000;this.message='連線中斷，全部煞停。請在15秒內續接原席，放開操控並再次確認。';}this.persistSeat(true);this.cancelReplay('連線中斷，已取消下載');this.changed();};
   ws.onerror=()=>{if(!settled)finish(Error('無法連到城市合作服務'));};
  });return this.handshake;
 }
 private failPending(message:string){const p=this.pending;this.pending=null;if(p){clearTimeout(p.timer);p.reject(Error(message));}}
 private receive(m:Record<string,unknown>){
  if(m.type==='state'){
   if(!this.cedarStateSupported)return;const merged=mergeCedarAsterState(m,this.room,this.selfId);if(merged.room)this.receive({type:'room',room:merged.room});else if(merged.requestSync&&Date.now()-this.lastSync>=250){this.lastSync=Date.now();this.command('sync');}return;
  }
  if(m.type==='welcome'||m.type==='room'){
   const r=parseAsterGameRoom(m.room);if(!r||m.type==='welcome'&&(typeof m.selfId!=='string'||!r.players.some(p=>p.id===m.selfId)||typeof m.token!=='string'||!/^[a-f0-9]{64}$/.test(m.token))){this.message='合作資料驗證失敗，已停止連線';this.disconnect(false);return;}
   if(m.type==='room'&&(!this.room||r.code!==this.room.code||r.runId===this.room.runId&&r.serverTime<this.room.serverTime||!r.players.some(p=>p.id===this.selfId)))return;
   if(m.type==='welcome'){this.selfId=String(m.selfId);this.seat={code:r.code,selfId:this.selfId,token:String(m.token),expiresAt:Infinity};this.persistSeat(true);this.message='';const p=this.pending;this.pending=null;if(p){clearTimeout(p.timer);p.resolve();}}
   const key=r.runId+':'+r.players.find(p=>p.id===this.selfId)?.epoch;if(key!==this.inputKey){this.inputKey=key;this.seq=0;this.replay=null;this.cedarReplay=null;this.cancelReplay('場次已更新');}this.room=r;this.lastAt=Date.now();this.persistSeat();if(this.cedarStateSupported&&!this.stateNegotiated){this.stateNegotiated=true;this.lastSync=Date.now();this.command('sync');}this.changed();return;
  }
  if(m.type==='error'){this.message=typeof m.message==='string'?m.message.slice(0,150):'合作指令遭拒';this.failPending(this.message);this.changed();return;}
  if(m.type==='expired'){this.message='房間已到期';this.seat=null;this.disconnect(false);this.changed();return;}
  if(m.type==='cedar-replay-part'){
   const p=this.cedarPending;if(!p||Object.keys(m).sort().join(',')!=='data,offset,runId,total,type,v'||m.v!==CEDAR_ASTER_REPLAY_VERSION||m.runId!==p.runId||m.offset!==p.data.length||typeof m.total!=='number'||!Number.isSafeInteger(m.total)||m.total<1||m.total>CEDAR_ASTER_REPLAY_MAX_CHARS||p.total&&p.total!==m.total||typeof m.data!=='string'||m.data.length<1||m.data.length>16000||p.data.length+m.data.length>m.total){if(p)this.cancelReplay('帶地圖記錄分塊驗證失敗');return;}p.total=m.total;p.data+=m.data;if(p.data.length===p.total){let archive:CedarAsterReplay|null=null;try{archive=parseCedarAsterReplay(dawnTask('network',()=>JSON.parse(p.data)),COOP_CITY_STAMP);}catch{}if(!archive||archive.record.mode!==this.room?.mode||archive.record.reason!==this.room.reason||[...archive.record.slots].sort().join(',')!==this.room.players.map(player=>player.slot).sort().join(',')){this.cancelReplay('帶地圖記錄的版本或內容不相容');return;}clearTimeout(p.timer);if(p.next)clearTimeout(p.next);this.cedarPending=null;this.cedarReplay=archive;p.resolve(archive);this.changed();}else p.next=setTimeout(()=>{if(this.cedarPending===p){p.next=null;this.command('replay-envelope',{offset:p.data.length});}},25);return;
  }
  if(m.type==='replay-part'){
   const p=this.replayPending;if(!p||Object.keys(m).sort().join(',')!=='data,offset,runId,total,type,v'||m.v!==ASTER_GAMES_REPLAY_VERSION||m.runId!==p.runId||m.offset!==p.data.length||typeof m.total!=='number'||!Number.isSafeInteger(m.total)||m.total<1||m.total>2200000||p.total&&p.total!==m.total||typeof m.data!=='string'||m.data.length<1||m.data.length>16000||p.data.length+m.data.length>m.total){if(p)this.cancelReplay('回放分塊驗證失敗');return;}p.total=m.total;p.data+=m.data;if(p.data.length===p.total){let archive:AsterGamesReplay|null=null;try{archive=parseAsterGamesReplay(dawnTask('network',()=>JSON.parse(p.data)));}catch{}if(!archive||archive.mode!==this.room?.mode||archive.reason!==this.room.reason||[...archive.slots].sort().join(',')!==this.room.players.map(p=>p.slot).sort().join(',')){this.cancelReplay('匿名記錄驗證失敗');return;}clearTimeout(p.timer);if(p.next)clearTimeout(p.next);this.replayPending=null;this.replay=archive;p.resolve(archive);this.changed();}else p.next=setTimeout(()=>{if(this.replayPending===p){p.next=null;this.command('replay',{offset:p.data.length});}},25);return;
  }
 }
 async enter(kind:'create'|'join',name:string,mode:AsterGameMode,code=''){await this.connect();await this.join(kind==='create'?{type:kind,v:V,name,mode}:{type:kind,v:V,name,code});}
 async resume(){const s=this.seat;if(!s||!this.resumable)throw Error('原席位保留期限已過');const expiresAt=s.expiresAt;try{await this.connect();await this.join({type:'resume',v:V,code:s.code,selfId:s.selfId,token:s.token});}catch(e){this.disconnect(false);if(this.seat)this.seat.expiresAt=Math.min(this.seat.expiresAt,expiresAt);this.persistSeat(true);this.message=e instanceof Error?e.message:String(e);this.changed();throw e;}}
 private join(m:unknown){if(this.pending)return Promise.reject(Error('進房中'));return new Promise<void>((resolve,reject)=>{this.pending={resolve,reject,timer:setTimeout(()=>{this.failPending('進房逾時');},10000)};if(!this.send(m))this.failPending('合作服務尚未連線');});}
 command(type:string,extra:Record<string,unknown>={}){const r=this.room,p=this.self;if(!r||!p)return false;return this.send({type,v:V,code:r.code,runId:r.runId,revision:r.revision,epoch:p.epoch,...extra});}
 input(raw:AsterGameInput){const p=this.self;if(!p||this.pending)return false;const input=parseAsterGameInput(raw,p.role);if(!input)return false;return this.command('input',{seq:++this.seq,role:p.role,input});}
 checkConnection(){if(this.status==='connected'&&this.room&&Date.now()-this.lastAt>3000){this.message='合作位置停更，已停止輸入；請續接並確認操控';this.socket?.close();}}
 downloadReplay(){if(this.replay)return Promise.resolve(this.replay);if(this.room?.phase!=='finished'||!this.fresh)return Promise.reject(Error('請在連線中的結果房下載記錄'));this.cancelReplay();const runId=this.room.runId;return new Promise<AsterGamesReplay>((resolve,reject)=>{this.replayPending={runId,data:'',total:0,resolve,reject,next:null,timer:setTimeout(()=>this.cancelReplay('記錄下載逾時'),20000)};if(!this.command('replay',{offset:0}))this.cancelReplay('合作連線已中斷');this.changed();});}
 downloadCedarReplay(){if(this.cedarReplay)return Promise.resolve(this.cedarReplay);if(!this.cedarReplaySupported)return Promise.reject(Error('此服務未提供帶地圖識別的回放；可下載舊匿名JSON查看事件。'));if(this.room?.phase!=='finished'||!this.fresh)return Promise.reject(Error('請在連線中的結果房取得帶地圖記錄'));this.cancelReplay();const runId=this.room.runId;return new Promise<CedarAsterReplay>((resolve,reject)=>{this.cedarPending={runId,data:'',total:0,resolve,reject,next:null,timer:setTimeout(()=>this.cancelReplay('帶地圖記錄下載逾時'),20000)};if(!this.command('replay-envelope',{offset:0}))this.cancelReplay('合作連線已中斷');this.changed();});}
 cancelReplay(message='已取消記錄下載'){const pending=[this.replayPending,this.cedarPending];this.replayPending=this.cedarPending=null;let changed=false;for(const p of pending)if(p){clearTimeout(p.timer);if(p.next)clearTimeout(p.next);p.reject(Error(message));changed=true;}if(changed)this.changed();}
 disconnect(clearSeat=true){++this.generation;this.cancelConnect?.();this.cancelConnect=null;const ws=this.socket;this.socket=null;this.handshake=null;this.status='closed';this.failPending('已停止進房');this.cancelReplay();try{ws?.close();}catch{}if(clearSeat)this.seat=null;else if(this.seat)this.seat.expiresAt=Math.min(this.seat.expiresAt,Date.now()+15000);this.persistSeat(true);this.room=null;this.selfId='';this.seq=0;this.inputKey='';this.changed();}
 leave(){this.command('leave');this.disconnect();}
 dispose(){this.leave();}
}
