import {PULSE_TEAM_VERSION,parsePulseTeamPacket,type PulseTeamSignal,type PulseSignalKind} from '../shared/pulse-team-signals';
import {PulseSnapshotWatch} from './pulse-snapshot-watch';
import {OrbitCityRecovery,orbitResumeError} from './orbit-city-recovery';
import {PRISM_STORY_VERSION,parsePrismStoryRoom,type PrismStoryRoom} from '../shared/prism-story-coop';
import {CityServiceWait} from './prism-city-entry';
import {missionEndpoint} from './meridian-city-client';
import type {CityRaceInput} from '../shared/summit-city-race';
export const PRISM_STORY_SEAT_KEY='taipei-gp-prism-story-private-seat-v1';
interface Seat{endpoint:string;code:string;selfId:string;token:string;resumeKey?:string}
export function prismStoryEndpoint(config:string,where:Pick<Location,'hostname'|'protocol'>){const base=missionEndpoint(config,where);if(!base)return'';const u=new URL(base);u.pathname='/city-branch';return u.href;}
/** Recovery credentials are private and never part of NG4 sharing or result records. */
export class PrismStoryClient{
 room:PrismStoryRoom|null=null;selfId='';message='';status:'idle'|'connecting'|'connected'|'closed'='idle';
 private socket:WebSocket|null=null;private seat:Seat|null=null;private epoch=0;private seq=0;private actionSeq=0;private offset=0;private generation='';private cancelPending:(()=>void)|null=null;
 private startup=new CityServiceWait(text=>{this.message=text;this.changed();});
 constructor(readonly endpoint:string,private changed:()=>void,private validate:(room:PrismStoryRoom)=>void,private storage:Pick<Storage,'getItem'|'setItem'|'removeItem'>|null){try{const s=JSON.parse(storage?.getItem(PRISM_STORY_SEAT_KEY)??'null');if(s&&['code,endpoint,selfId,token','code,endpoint,resumeKey,selfId,token'].includes(Object.keys(s).sort().join(','))&&s.endpoint===endpoint&&typeof s.code==='string'&&/^[A-HJ-NP-Z2-9]{6}$/.test(s.code)&&typeof s.selfId==='string'&&/^[a-f0-9]{20}$/.test(s.selfId)&&typeof s.token==='string'&&/^[a-f0-9]{64}$/.test(s.token)&&(!s.resumeKey||typeof s.resumeKey==='string'&&/^[a-f0-9]{24}$/.test(s.resumeKey)))this.seat=s;}catch{}}
 private recovery=new OrbitCityRecovery({resume:signal=>this.autoResume(signal),abort:()=>this.cancelTransport(),eligible:()=>!!this.seat,changed:()=>this.changed()});
 private snapshotWatch=new PulseSnapshotWatch({eligible:()=>this.status==='connected'&&this.socket?.readyState===1&&!!this.seat,stalled:()=>{this.message='伺服器快照已停更，自車保持停止；正在原期限內續接。';this.cancelTransport();this.recovery.lost();this.changed();}});
 teamSignalSupported=false;private signalRows:PulseTeamSignal[]=[];
 get teamSignals(){return this.status==='connected'&&!this.controlGated?this.signalRows.filter(s=>s.expiresAt>this.serverNow()).map(s=>structuredClone(s)):[];}
 private signalCommand(type:'team-signal'|'team-signal-ack',fields:Record<string,unknown>){const r=this.room,p=r?.players.find(p=>p.id===this.selfId);return this.teamSignalSupported&&this.status==='connected'&&!this.controlGated&&r?.phase==='racing'&&!!p&&this.send({type,v:PULSE_TEAM_VERSION,code:r.code,runId:r.matchId,revision:r.revision,epoch:p.motionRevision,...fields});}
 teamSignal(kind:PulseSignalKind,targetId:string){return this.signalCommand('team-signal',{kind,targetId});}
 teamAck(id:string){return this.signalCommand('team-signal-ack',{id});}
 get reconnectState(){return this.recovery.state;}
 get controlGated(){return this.recovery.gated||!!this.room?.players.find(p=>p.id===this.selfId)?.needsConfirm;}
 cancelReconnect(){this.snapshotWatch.stop();this.recovery.cancel();}
 private async autoResume(signal:AbortSignal){if(signal.aborted)throw Error('本次續接已取消');const abort=()=>this.cancelTransport();signal.addEventListener('abort',abort,{once:true});try{await this.enterOnce('resume','','','');if(signal.aborted||this.status!=='connected')throw Error('本次續接已失效');}finally{signal.removeEventListener('abort',abort);}}
 get resumable(){return!!this.seat&&this.status!=='connecting'&&this.status!=='connected';}
 serverNow(){return Date.now()+this.offset;}
 private send(message:unknown){if(this.socket?.readyState!==1||this.socket.bufferedAmount>32768)return false;this.socket.send(JSON.stringify(message));return true;}
 async enter(kind:'create'|'join'|'resume',name='',code='',storyCode=''){
  if(!this.endpoint)throw Error('NG4合作服務尚未設定');
  if(kind==='resume'){this.recovery.manualStart();await this.enterOnce(kind,name,code,storyCode);this.recovery.restored();return;}this.recovery.reset();
  return this.startup.open(committed=>this.enterOnce(kind,name,code,storyCode,committed),()=>this.cancelTransport());
 }
 private enterOnce(kind:'create'|'join'|'resume',name:string,code:string,storyCode:string,committed:()=>void=()=>{}){
  if(this.status==='connecting'||this.status==='connected')return Promise.reject(Error('請先離開目前NG4合作房'));if(kind==='resume'&&!this.seat)return Promise.reject(Error('沒有可續接NG4席位'));
  this.cancelPending?.();this.signalRows=[];this.teamSignalSupported=false;const epoch=++this.epoch;this.status='connecting';this.message='正在連線NG4合作…';this.changed();const socket=new WebSocket(this.endpoint);this.socket=socket;
  return new Promise<void>((resolve,reject)=>{let settled=false,greeted=false,admitted=false,terminal=false;const finish=(error?:Error)=>{if(settled)return;settled=true;clearTimeout(timer);this.cancelPending=null;error?reject(error):resolve();};const fail=(error:Error)=>{this.snapshotWatch.stop();terminal=true;this.message=error.message;this.status='closed';finish(error);socket.close();this.changed();};const timer=setTimeout(()=>fail(Error('NG4合作服務沒有回應；可取消或稍後重試。')),9000);this.cancelPending=()=>finish(Error('已取消NG4合作連線'));
   socket.onmessage=event=>{if(epoch!==this.epoch||this.socket!==socket||typeof event.data!=='string'||event.data.length>2*1024*1024)return;try{const m=JSON.parse(event.data);
    if(m.type==='hello'){
     if(greeted)return;greeted=true;if(m.v!==PRISM_STORY_VERSION||m.capabilities?.storyVersion!==PRISM_STORY_VERSION)throw Error('NG4合作版本不相容，請更新前後端');
     // Admission is committed once; a slow/rejected create or join is never automatically replayed.
     this.teamSignalSupported=m.capabilities?.teamSignalVersion===PULSE_TEAM_VERSION;committed();if(kind==='resume'){const resumeKey=this.seat!.resumeKey??Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>b.toString(16).padStart(2,'0')).join('');this.seat!.resumeKey=resumeKey;try{this.storage?.setItem(PRISM_STORY_SEAT_KEY,JSON.stringify(this.seat));}catch{}const{code,selfId,token}=this.seat!;this.send({type:'resume',v:PRISM_STORY_VERSION,code,selfId,token,resumeKey});}
     else this.send(kind==='join'?{type:'join',v:PRISM_STORY_VERSION,name,code}:{type:'create',v:PRISM_STORY_VERSION,name,storyCode});return;
    }
    if(m.type==='team-signals'){const packet=parsePulseTeamPacket(m),r=this.room;if(packet&&r&&this.status==='connected'&&!this.controlGated&&r.phase==='racing'&&packet.code===r.code&&packet.runId===r.matchId&&packet.revision===r.revision){this.signalRows=packet.signals.filter(s=>s.expiresAt>this.serverNow());this.changed();}return;}
    if(['welcome','room','state'].includes(m.type)){
     const incoming=m.type==='state'?{...this.room,...m.room}:m.room,room=parsePrismStoryRoom(incoming);if(!room)throw Error('NG4合作狀態驗證失敗');this.validate(room);
     if(m.type==='welcome'){if(typeof m.selfId!=='string'||!room.players.some(p=>p.id===m.selfId)||typeof m.token!=='string'||!/^[a-f0-9]{64}$/.test(m.token))throw Error('NG4席位驗證失敗');this.selfId=m.selfId;this.generation='';const resumeKey=kind==='resume'?this.seat?.resumeKey:undefined;this.seat={...(resumeKey?{resumeKey}:{}),endpoint:this.endpoint,code:room.code,selfId:this.selfId,token:m.token};try{this.storage?.setItem(PRISM_STORY_SEAT_KEY,JSON.stringify(this.seat));}catch{this.message='本頁可玩，但席位無法保存，關閉頁面後不能續接。';}this.status='connected';admitted=true;this.snapshotWatch.start(room.serverTime);finish();}
     const p=room.players.find(p=>p.id===this.selfId),generation=[room.code,room.matchId,room.revision,p?.motionRevision,room.branch?.revision].join(':');if(p&&generation!==this.generation){this.generation=generation;this.signalRows=[];this.seq=p.ack;this.actionSeq=0;}
     this.room=room;this.snapshotWatch.observe(room.serverTime);if(p)this.recovery.observe(p.needsConfirm);this.offset=room.serverTime-Date.now();this.changed();return;
    }
    if(m.type==='error'){if(!settled)fail(orbitResumeError(String(m.message),typeof m.code==='string'?m.code:''));else{this.message=String(m.message);this.changed();}return;}
    if(m.type==='left'||m.type==='expired'){this.snapshotWatch.stop();terminal=true;this.recovery.reset();this.seat=null;try{this.storage?.removeItem(PRISM_STORY_SEAT_KEY);}catch{}this.room=null;this.status='closed';this.message=m.message??'已離開NG4合作房';this.changed();}
   }catch(e){fail(e instanceof Error?orbitResumeError(e.message,(e as {code?:string}).code??'INVALID_PAYLOAD'):Error('NG4合作回應格式無效'));}};
   socket.onerror=()=>{if(epoch===this.epoch&&!admitted)fail(Error('NG4合作連線失敗'));};socket.onclose=()=>{if(epoch!==this.epoch)return;this.snapshotWatch.stop();this.signalRows=[];this.status='closed';this.message='NG4連線中斷，自車煞停；15秒內可續接，隊伍分支與選票以伺服器為準。';finish(Error(this.message));if(admitted&&!terminal&&this.seat)this.recovery.lost();this.changed();};
  });
 }
 command(type:'ready'|'start'|'again'|'confirm-resume',fields:Record<string,unknown>={}){const r=this.room,p=r?.players.find(p=>p.id===this.selfId);if(type==='confirm-resume')this.recovery.requestedConfirmation();return!!r&&!!p&&this.status==='connected'&&(type==='confirm-resume'||!this.controlGated)&&this.send({type,revision:r.revision,matchId:r.matchId,motionRevision:p.motionRevision,...fields});}
 input(controls:CityRaceInput){return this.inputSequence(controls)!==null;}
 inputSequence(controls:CityRaceInput){const r=this.room,p=r?.players.find(p=>p.id===this.selfId);if(this.controlGated||r?.phase!=='racing'||!p||this.status!=='connected')return null;const seq=this.seq+1;if(!this.send({type:'input',revision:r.revision,matchId:r.matchId,motionRevision:p.motionRevision,seq,...controls,active:controls.active!==false&&r.branch?.phase==='driving'}))return null;this.seq=seq;return seq;}
 action(type:'branch-work'|'branch-confirm'|'branch-vote',fields:Record<string,unknown>){const r=this.room,p=r?.players.find(p=>p.id===this.selfId);if(this.controlGated||r?.phase!=='racing'||!r.branch||!p||p.needsConfirm||this.status!=='connected')return false;return this.send({type,revision:r.revision,matchId:r.matchId,motionRevision:p.motionRevision,storyRevision:r.branch.revision,stage:r.branch.index,seq:++this.actionSeq,...fields});}
 cancel(){this.recovery.cancel();this.startup.cancel();this.cancelTransport();}
 private cancelTransport(){this.snapshotWatch.stop();this.signalRows=[];this.epoch++;this.cancelPending?.();this.cancelPending=null;this.socket?.close();this.socket=null;this.status='closed';this.changed();}
 dispose(){this.leave();this.snapshotWatch.dispose();this.recovery.dispose();}
 leave(){this.recovery.reset();if(this.status==='connected')this.send({type:'leave'});this.cancel();this.room=null;this.seat=null;try{this.storage?.removeItem(PRISM_STORY_SEAT_KEY);}catch{}this.changed();}
}
