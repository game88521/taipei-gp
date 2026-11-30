import {PULSE_TEAM_VERSION,parsePulseTeamPacket,type PulseTeamSignal,type PulseSignalKind} from '../shared/pulse-team-signals';
import {PulseSnapshotWatch} from './pulse-snapshot-watch';
import {OrbitCityRecovery,orbitResumeError} from './orbit-city-recovery';
import {MERIDIAN_CITY_VERSION,parseCityMissionRoom,type CityMissionRoom,type CityMissionMode,type CityMissionAction} from '../shared/meridian-city';
import {CityServiceWait} from './prism-city-entry';
import {coopEndpoint} from './nexus-coop-client';
import type {CityRaceInput} from '../shared/summit-city-race';
export const MERIDIAN_CITY_SEAT_KEY='taipei-gp-meridian-city-private-seat-v1';
interface Seat{endpoint:string;code:string;selfId:string;token:string;resumeKey?:string}
export function missionEndpoint(config:string,where:Pick<Location,'hostname'|'protocol'>){const value=coopEndpoint(config,where);if(!value)return'';const url=new URL(value);url.pathname='/city-mission';return url.href;}
export class MeridianCityClient {
 room:CityMissionRoom|null=null;selfId='';message='';status:'idle'|'connecting'|'connected'|'closed'='idle';private socket:WebSocket|null=null;private seat:Seat|null=null;private epoch=0;private seq=0;private actionSeq=0;private offset=0;private generation='';private cancelPending:(()=>void)|null=null;
 constructor(readonly endpoint:string,private changed:()=>void,private validate:(r:CityMissionRoom)=>void,private storage:Pick<Storage,'getItem'|'setItem'|'removeItem'>|null){try{const raw=JSON.parse(storage?.getItem(MERIDIAN_CITY_SEAT_KEY)??'null');if(raw&&['code,endpoint,selfId,token','code,endpoint,resumeKey,selfId,token'].includes(Object.keys(raw).sort().join(','))&&(!('resumeKey'in raw)||typeof raw.resumeKey==='string'&&/^[a-f0-9]{24}$/.test(raw.resumeKey))&&raw.endpoint===endpoint&&typeof raw.code==='string'&&/^[A-HJ-NP-Z2-9]{6}$/.test(raw.code)&&typeof raw.selfId==='string'&&/^[a-f0-9]{20}$/.test(raw.selfId)&&typeof raw.token==='string'&&/^[a-f0-9]{64}$/.test(raw.token))this.seat=raw;}catch{}}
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
 private async autoResume(signal:AbortSignal){if(signal.aborted)throw Error('本次續接已取消');const abort=()=>this.cancelTransport();signal.addEventListener('abort',abort,{once:true});try{await this.enterOnce('resume','','','story');if(signal.aborted||this.status!=='connected')throw Error('本次續接已失效');}finally{signal.removeEventListener('abort',abort);}}
 get resumable(){return!!this.seat&&this.status!=='connecting'&&this.status!=='connected';}
 serverNow(){return Date.now()+this.offset;}
 private send(message:unknown){if(this.socket?.readyState!==1||this.socket.bufferedAmount>32768)return false;this.socket.send(JSON.stringify(message));return true;}
  private startup=new CityServiceWait(text=>{this.message=text;this.changed();});
 async enter(kind:'create'|'join'|'resume',name='',code='',mode:CityMissionMode='story',storyCode='',includeOptional=true){
  if(!this.endpoint)throw Error('城市任務服務尚未設定');
  if(kind==='resume'){this.recovery.manualStart();await this.enterOnce(kind,name,code,mode,storyCode,includeOptional);this.recovery.restored();return;}this.recovery.reset();
  return this.startup.open(committed=>this.enterOnce(kind,name,code,mode,storyCode,includeOptional,committed),()=>this.cancelTransport());
 }
 private enterOnce(kind:'create'|'join'|'resume',name='',code='',mode:CityMissionMode='story',storyCode='',includeOptional=true,committed:()=>void=()=>{}){
  if(this.status==='connecting'||this.status==='connected')return Promise.reject(Error('請先離開目前房間'));if(!this.endpoint)return Promise.reject(Error('城市任務服務尚未設定'));if(kind==='resume'&&!this.seat)return Promise.reject(Error('沒有可續接席位'));
  this.cancelPending?.();this.signalRows=[];this.teamSignalSupported=false;const epoch=++this.epoch;this.status='connecting';this.message='正在連線城市任務…';this.changed();const socket=new WebSocket(this.endpoint);this.socket=socket;
  return new Promise<void>((resolve,reject)=>{let settled=false,greeted=false,admitted=false,terminal=false;const finish=(error?:Error)=>{if(settled)return;settled=true;clearTimeout(timer);this.cancelPending=null;error?reject(error):resolve();};const fail=(error:Error)=>{this.snapshotWatch.stop();terminal=true;this.message=error.message;this.status='closed';finish(error);socket.close();this.changed();};const timer=setTimeout(()=>fail(Error('城市任務服務沒有回應；可取消或稍後再試。')),9000);this.cancelPending=()=>{finish(Error('已取消連線'));};
   socket.onmessage=event=>{if(epoch!==this.epoch||this.socket!==socket||typeof event.data!=='string'||event.data.length>2*1024*1024)return;try{const m=JSON.parse(event.data);
    if(m.type==='hello'){if(greeted)return;greeted=true;if(m.v!==MERIDIAN_CITY_VERSION)throw Error('城市任務前後端版本不同');this.teamSignalSupported=m.capabilities?.teamSignalVersion===PULSE_TEAM_VERSION;committed();if(kind==='resume'){const resumeKey=this.seat!.resumeKey??Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>b.toString(16).padStart(2,'0')).join('');this.seat!.resumeKey=resumeKey;try{this.storage?.setItem(MERIDIAN_CITY_SEAT_KEY,JSON.stringify(this.seat));}catch{}const {code,selfId,token}=this.seat!;this.send({type:'resume',v:MERIDIAN_CITY_VERSION,code,selfId,token,resumeKey});}else this.send(kind==='join'?{type:'join',v:MERIDIAN_CITY_VERSION,name,code}:{type:'create',v:MERIDIAN_CITY_VERSION,name,mode,storyCode,includeOptional});return;}
    if(m.type==='team-signals'){const packet=parsePulseTeamPacket(m),r=this.room;if(packet&&r&&this.status==='connected'&&!this.controlGated&&r.phase==='racing'&&packet.code===r.code&&packet.runId===r.matchId&&packet.revision===r.revision){this.signalRows=packet.signals.filter(s=>s.expiresAt>this.serverNow());this.changed();}return;}
    if(['welcome','room','state'].includes(m.type)){const incoming=m.type==='state'?{...this.room,...m.room}:m.room,r=parseCityMissionRoom(incoming);if(!r)throw Error('城市任務狀態驗證失敗');this.validate(r);if(m.type==='welcome'){if(typeof m.selfId!=='string'||!r.players.some(p=>p.id===m.selfId)||typeof m.token!=='string'||!/^[a-f0-9]{64}$/.test(m.token))throw Error('席位回應無效');this.selfId=m.selfId;this.generation='';const resumeKey=kind==='resume'?this.seat?.resumeKey:undefined;this.seat={...(resumeKey?{resumeKey}:{}),endpoint:this.endpoint,code:r.code,selfId:this.selfId,token:m.token};try{this.storage?.setItem(MERIDIAN_CITY_SEAT_KEY,JSON.stringify(this.seat));}catch{this.message='本頁可玩，但席位無法保存；關閉頁面後不能續接。';}this.status='connected';admitted=true;this.snapshotWatch.start(r.serverTime);finish();}const p=r.players.find(p=>p.id===this.selfId),generation=[r.code,r.matchId,r.revision,p?.motionRevision].join(':');if(p&&generation!==this.generation){this.generation=generation;this.signalRows=[];this.seq=p.ack;this.actionSeq=0;}this.room=r;this.snapshotWatch.observe(r.serverTime);if(p)this.recovery.observe(p.needsConfirm);this.offset=r.serverTime-Date.now();this.changed();return;}
    if(m.type==='error'){if(!settled)fail(orbitResumeError(String(m.message),typeof m.code==='string'?m.code:''));else{this.message=String(m.message);this.changed();}return;}if(m.type==='left'||m.type==='expired'){this.snapshotWatch.stop();terminal=true;this.recovery.reset();this.seat=null;try{this.storage?.removeItem(MERIDIAN_CITY_SEAT_KEY);}catch{}this.room=null;this.status='closed';this.changed();}
   }catch(e){fail(e instanceof Error?orbitResumeError(e.message,(e as {code?:string}).code??'INVALID_PAYLOAD'):Error('城市任務回應無效'));}};
   socket.onerror=()=>{if(epoch===this.epoch&&!admitted)fail(Error('城市任務連線失敗'));};socket.onclose=()=>{if(epoch!==this.epoch)return;this.snapshotWatch.stop();this.signalRows=[];this.status='closed';this.message='連線中斷，自車煞停；15秒內可續接並確認恢復操控。';finish(Error(this.message));if(admitted&&!terminal&&this.seat)this.recovery.lost();this.changed();};
  });
 }
 command(type:'ready'|'start'|'again'|'confirm-resume',fields:Record<string,unknown>={}){const r=this.room,p=r?.players.find(p=>p.id===this.selfId);if(type==='confirm-resume')this.recovery.requestedConfirmation();return!!r&&!!p&&this.status==='connected'&&(type==='confirm-resume'||!this.controlGated)&&this.send({type,revision:r.revision,matchId:r.matchId,motionRevision:p.motionRevision,...fields});}
 input(controls:CityRaceInput){return this.inputSequence(controls)!==null;}
 inputSequence(controls:CityRaceInput){const r=this.room,p=r?.players.find(p=>p.id===this.selfId);if(this.controlGated||r?.phase!=='racing'||!p||this.status!=='connected')return null;const seq=this.seq+1;if(!this.send({type:'input',revision:r.revision,matchId:r.matchId,motionRevision:p.motionRevision,seq,...controls,active:controls.active!==false}))return null;this.seq=seq;return seq;}
 operate(action:CityMissionAction,held:boolean){const r=this.room,p=r?.players.find(p=>p.id===this.selfId);if(this.controlGated||r?.phase!=='racing'||!r.mission||!p||this.status!=='connected'||p.needsConfirm)return false;return this.send({type:'operate',revision:r.revision,matchId:r.matchId,motionRevision:p.motionRevision,stage:r.mission.index,seq:++this.actionSeq,action,held});}
 cancel(){this.recovery.cancel();this.startup.cancel();this.cancelTransport();}
 private cancelTransport(){this.snapshotWatch.stop();this.signalRows=[];this.epoch++;this.cancelPending?.();this.cancelPending=null;this.socket?.close();this.socket=null;this.status='closed';this.changed();}
 dispose(){this.leave();this.snapshotWatch.dispose();this.recovery.dispose();}
 leave(){this.recovery.reset();if(this.status==='connected')this.send({type:'leave'});this.cancel();this.room=null;this.seat=null;try{this.storage?.removeItem(MERIDIAN_CITY_SEAT_KEY);}catch{}this.changed();}
}
