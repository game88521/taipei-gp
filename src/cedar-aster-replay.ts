// Rex <game88521@gmail.com>. Aster-only adapter; never masquerades as frontier-city-replay-v1.
import {parseAsterGamesReplay,type AsterGamesReplay,type AsterGamePose} from '../shared/aster-games';
import {parseCedarAsterReplay,CEDAR_ASTER_REPLAY_VERSION,CEDAR_ASTER_REPLAY_MAX_CHARS,type CedarAsterReplay} from '../shared/cedar-aster-replay';
import {cedarAsterEvent} from './cedar-games-presentation';
export interface CedarReplayInspection{record:AsterGamesReplay;envelope:CedarAsterReplay|null;cityStamp:string|null;canUseCity:boolean;notice:string}
export function inspectCedarAsterReplay(value:unknown,expectedCityStamp:string):CedarReplayInspection{
 const legacy=parseAsterGamesReplay(value);if(legacy)return{record:structuredClone(legacy),envelope:null,cityStamp:null,canUseCity:false,notice:'舊Aster記錄沒有地圖識別；只能查看匿名事件或中性軌跡，不能驗證或載入目前城市。'};
 const parsed=parseCedarAsterReplay(value,expectedCityStamp);if(!parsed){const version=value&&typeof value==='object'?'version'in value?value.version:null:null;throw Error(version===CEDAR_ASTER_REPLAY_VERSION?'Aster記錄的地圖、規則或內容不相容；未載入城市場景。':'Aster記錄格式或版本不相容。');}
 const envelope=structuredClone(parsed);return{record:envelope.record,envelope,cityStamp:envelope.cityStamp,canUseCity:true,notice:'地圖與規則版本已核對；匿名權威軌跡，不判定碰撞肇責。'};
}
export function decodeCedarAsterReplay(text:string,expectedCityStamp:string){if(text.length>CEDAR_ASTER_REPLAY_MAX_CHARS)throw Error('Aster記錄超過2.4 MB字元上限');let value:unknown;try{value=JSON.parse(text);}catch{throw Error('Aster記錄不是有效JSON');}return inspectCedarAsterReplay(value,expectedCityStamp);}
const angle=(a:number,b:number,t:number)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;
export function cedarReplayActorLabel(id:string){return id==='target'?'AI目標車':id.startsWith('team-')?'第'+(Number(id.slice(-1))+1)+'隊共用車':'第'+(Number(id.slice(-1))+1)+'席護送車';}
export class CedarAsterReplaySampler{
 readonly duration:number;
 constructor(readonly source:CedarReplayInspection){this.duration=source.record.duration;}
 events(){return this.source.record.events.map(event=>({at:event.t,type:event.kind,label:cedarAsterEvent(this.source.record.mode,event).replace(/^[\d.]+秒 · /u,'')}));}
 sample(value:number){
  const record=this.source.record,at=Math.max(0,Math.min(record.duration,Number.isFinite(value)?value:0)),frames=record.frames;
  let low=0,high=frames.length;while(low<high){const middle=(low+high)>>>1;if(frames[middle].t<=at)low=middle+1;else high=middle;}
  const before=frames[Math.max(0,low-1)],after=frames[Math.min(frames.length-1,low)],fraction=after.t>before.t?Math.max(0,Math.min(1,(at-before.t)/(after.t-before.t))):0;
  const actors=before.actors.map(actor=>{const other=after.actors.find(next=>next.id===actor.id)??actor,a=actor.pose,b=other.pose,continuous=Math.hypot(b.x-a.x,b.z-a.z)<=40&&Math.abs(b.y-a.y)<=10,t=continuous?fraction:0,pose={...a};for(const key of Object.keys(pose) as (keyof AsterGamePose)[])pose[key]=key==='h'?Math.atan2(Math.sin(angle(a.h,b.h,t)),Math.cos(angle(a.h,b.h,t))):a[key]+(b[key]-a[key])*t;return{id:actor.id,label:cedarReplayActorLabel(actor.id),pose,next:actor.next};});
  const safety=before.safety===null||after.safety===null?null:before.safety+(after.safety-before.safety)*fraction;
  return{at,actors,safety,canUseCity:this.source.canUseCity,course:this.source.envelope?.course??null};
 }
}
