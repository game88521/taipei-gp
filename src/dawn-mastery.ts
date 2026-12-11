/** Rex <game88521@gmail.com>. Cosmetic local milestones from live product observations; no wallet or physics writes. */
import {randomUuid} from './identity';
import {validCedarCourse,validCedarPose,cedarObject,cedarInteger,cedarNumber,type CedarDualRole} from '../shared/cedar-city-games';
import {parseCedarRideState,CEDAR_RIDES_RULES_VERSION,CEDAR_RIDES_LOCAL_VERSION} from '../shared/cedar-rides';
import {parseCedarRidesRoom} from '../shared/cedar-rides-wire';
import type {CedarDualPractice,CedarDualLesson} from './cedar-dual-practice';

export const DAWN_MASTERY_KEY='taipei-gp-dawn-mastery-v1',DAWN_MASTERY_BYTES=48000;
export const DAWN_DUAL_SOURCE_VERSION='cedar-dual-practice-v1';
export type MasteryRole='steer'|'pedals'|'dispatch';
export type MasteryCategory='practice'|'human'|'mixed-ai';
export type MasteryBadge='steer-slow'|'steer-handoff'|'steer-route'|'pedals-slow'|'pedals-handoff'|'pedals-route'|'dispatch-first'|'dispatch-pair'|'dispatch-team';
export interface MasteryDefinition{id:MasteryBadge;role:MasteryRole;title:string;detail:string;lesson?:CedarDualLesson;version:string}
export const DAWN_MASTERY_DEFINITIONS:readonly MasteryDefinition[]=[
 {id:'steer-slow',role:'steer',title:'方向入門',detail:'擔任方向手，完成120m慢速課程。',lesson:'slow',version:DAWN_DUAL_SOURCE_VERSION},
 {id:'steer-handoff',role:'steer',title:'方向交接',detail:'完成160m換手課程，實際完成方向手路段及換手確認。',lesson:'handoff',version:DAWN_DUAL_SOURCE_VERSION},
 {id:'steer-route',role:'steer',title:'方向領航',detail:'完成360m完整課程，實際完成方向手路段及換手確認。',lesson:'route',version:DAWN_DUAL_SOURCE_VERSION},
 {id:'pedals-slow',role:'pedals',title:'油煞入門',detail:'擔任油煞手，完成120m慢速課程。',lesson:'slow',version:DAWN_DUAL_SOURCE_VERSION},
 {id:'pedals-handoff',role:'pedals',title:'油煞交接',detail:'完成160m換手課程，實際完成油煞手路段及換手確認。',lesson:'handoff',version:DAWN_DUAL_SOURCE_VERSION},
 {id:'pedals-route',role:'pedals',title:'油煞節奏',detail:'完成360m完整課程，實際完成油煞手路段及換手確認。',lesson:'route',version:DAWN_DUAL_SOURCE_VERSION},
 {id:'dispatch-first',role:'dispatch',title:'派遣起步',detail:'已結算共乘場次中，本車合法送達至少一組。',version:CEDAR_RIDES_RULES_VERSION},
 {id:'dispatch-pair',role:'dispatch',title:'多單調度',detail:'同一已結算共乘場次，本車合法送達至少兩組。',version:CEDAR_RIDES_RULES_VERSION},
 {id:'dispatch-team',role:'dispatch',title:'全隊交付',detail:'真人合作全數四組送達；本人及至少另一車各有送達。',version:CEDAR_RIDES_RULES_VERSION},
];
export interface MasteryAward{id:MasteryBadge;category:MasteryCategory;version:string;at:number;resultId:string}
export interface MasteryData{v:1;revision:number;pinned:MasteryBadge|null;awards:MasteryAward[];results:string[]}
const ids=new Set(DAWN_MASTERY_DEFINITIONS.map(d=>d.id));
const exact=(o:Record<string,unknown>,keys:string)=>Object.keys(o).sort().join(',')===keys.split(',').sort().join(',');
const resultId=(x:unknown):x is string=>typeof x==='string'&&/^[a-z0-9:-]{1,120}$/.test(x);
const bounded=(s:string)=>s.length<=DAWN_MASTERY_BYTES&&new TextEncoder().encode(s).length<=DAWN_MASTERY_BYTES;
const empty=():MasteryData=>({v:1,revision:0,pinned:null,awards:[],results:[]});
const awardKey=(a:Pick<MasteryAward,'id'|'category'|'version'>)=>[a.id,a.category,a.version].join(':');
/** Unknown/old malformed data is retained verbatim; callers must not replace it with empty defaults. */
export function parseDawnMastery(raw:string|null):MasteryData|null{
 if(raw===null)return empty();if(typeof raw!=='string'||!bounded(raw))return null;let x:unknown;try{x=JSON.parse(raw);}catch{return null;}
 if(!cedarObject(x)||!exact(x,'v,revision,pinned,awards,results')||x.v!==1||!cedarInteger(x.revision,0,1e9)||!(x.pinned===null||ids.has(x.pinned as MasteryBadge))||!Array.isArray(x.awards)||x.awards.length>27||!Array.isArray(x.results)||x.results.length>64||new Set(x.results).size!==x.results.length||!x.results.every(resultId))return null;
 const seen=new Set();for(const a of x.awards){if(!cedarObject(a)||!exact(a,'id,category,version,at,resultId')||!ids.has(a.id as MasteryBadge)||!['practice','human','mixed-ai'].includes(String(a.category))||!cedarInteger(a.at,0,8.64e15)||!resultId(a.resultId)||!x.results.includes(a.resultId))return null;
  const definition=DAWN_MASTERY_DEFINITIONS.find(d=>d.id===a.id)!;
  if(a.version!==definition.version||a.category==='mixed-ai'||definition.role!=='dispatch'&&a.category!=='practice'||a.id==='dispatch-team'&&a.category!=='human')return null;
  const key=awardKey(a as unknown as MasteryAward);if(seen.has(key))return null;seen.add(key);
 }
 return structuredClone(x) as unknown as MasteryData;
}
type StorageLike=Pick<Storage,'getItem'|'setItem'>;
export interface DawnMasteryOptions{storage:StorageLike|null;canWrite:()=>boolean;now?:()=>number;events?:Pick<Window,'addEventListener'|'removeEventListener'>}
export class DawnMasteryStore{
 blocked=false;error='';private raw:string|null=null;private data=empty();private listeners=new Set<()=>void>();
 private events:DawnMasteryOptions['events'];
 private changed=(e:Event)=>{const event=e as StorageEvent;if(event.key===DAWN_MASTERY_KEY||event.key===null)this.current();};
 constructor(private options:DawnMasteryOptions){this.events=options.events??(typeof window==='undefined'?undefined:window);try{if(!options.storage)throw Error('unavailable');this.raw=options.storage.getItem(DAWN_MASTERY_KEY);const parsed=parseDawnMastery(this.raw);if(!parsed)throw Error('invalid');this.data=parsed;}catch{this.blocked=true;this.error='專精舊資料無法讀取或格式不同，原文保留；請先備份並重新載入，不會自動覆寫。';}this.events?.addEventListener('storage',this.changed);}
 get snapshot(){return structuredClone(this.data);}
 subscribe(listener:()=>void){this.listeners.add(listener);return()=>{this.listeners.delete(listener);};}
 private emit(){for(const f of this.listeners)try{f();}catch{/* UI cannot release guards. */}}
 private current(){if(this.blocked||!this.options.storage)return false;try{if(this.options.storage.getItem(DAWN_MASTERY_KEY)===this.raw)return true;}catch{/* Do not guess unreadable current text. */}this.blocked=true;this.error='專精資料已被其他頁面變更或無法讀取，停止本頁寫入，請重新載入。';this.emit();return false;}
 private commit(next:MasteryData){
  if(!this.current())return false;let allowed=false;try{allowed=this.options.canWrite()===true;}catch{/* A failed writer check cannot grant permission. */}if(!allowed){this.error='目前存檔writer未允許寫入，專精未保存；請先完成存檔檢查。';this.emit();return false;}
  const text=JSON.stringify(next);if(!bounded(text)||!parseDawnMastery(text)){this.error='專精資料超過格式／容量界線，未寫入。';this.emit();return false;}
  try{if(!this.current())return false;this.options.storage!.setItem(DAWN_MASTERY_KEY,text);if(this.options.storage!.getItem(DAWN_MASTERY_KEY)!==text)throw Error('changed');this.raw=text;this.data=next;this.error='';this.emit();return true;}
  catch{this.blocked=true;this.error='專精保存未能確認，停止本頁寫入；請重新載入確認，原有遊戲存檔不受影響。';this.emit();return false;}
 }
 pin(id:MasteryBadge|null){if(id!==null&&!ids.has(id))return false;return this.commit({...this.data,revision:this.data.revision+1,pinned:id});}
 award(result:string,category:MasteryCategory,version:string,badges:MasteryBadge[]):MasteryBadge[]{
  if(!resultId(result)||this.data.results.includes(result))return[];
  const fresh=[...new Set(badges)].filter(id=>!this.data.awards.some(a=>awardKey(a)===awardKey({id,category,version})));
  if(!fresh.length)return[];const at=Math.floor((this.options.now??Date.now)()),next:MasteryData={...this.data,revision:this.data.revision+1,results:[...this.data.results,result],awards:[...this.data.awards,...fresh.map(id=>({id,category,version,at,resultId:result}))]};
  return this.commit(next)?fresh:[];
 }
 hasResult(id:string){return this.data.results.includes(id);}
 dispose(){this.events?.removeEventListener('storage',this.changed);this.listeners.clear();}
}
export interface MasteryObservation{state:'tracking'|'awarded'|'duplicate'|'incomplete'|'unjudged'|'blocked';message:string;badges:MasteryBadge[]}
interface DualRun{id:string;lesson:CedarDualLesson;role:CedarDualRole;epoch:number;elapsed:number;distance:number;next:number;leg:number;started:boolean;handoff:boolean;second:boolean;invalid:boolean;done:boolean;course:unknown}
interface RideRun{id:string;elapsed:number;revision:number;invalid:boolean;started:boolean;done:boolean;category:MasteryCategory;slot:number;seed:number}
export interface MasteryRidesContext{source:'live-local'|'live-server';category:MasteryCategory;sessionKey:object|string;selfSlot:number}
const observation=(state:MasteryObservation['state'],message:string,badges:MasteryBadge[]=[]):MasteryObservation=>({state,message,badges});
export class DawnMastery{
 readonly store:DawnMasteryStore;private dual=new WeakMap<object,DualRun>();private ridesLocal=new WeakMap<object,RideRun>();private ridesRemote=new Map<string,RideRun>();
 private currentObservation:MasteryObservation=observation('unjudged','尚無可判定的真實遊玩結果；匯入回放不授予專精。');private listeners=new Set<()=>void>();
 get last(){return structuredClone(this.currentObservation);}
 private set last(value:MasteryObservation){if(JSON.stringify(value)===JSON.stringify(this.currentObservation))return;this.currentObservation=value;for(const f of this.listeners)try{f();}catch{/* Presentation does not grant awards. */}}
 subscribe(listener:()=>void){this.listeners.add(listener);return()=>{this.listeners.delete(listener);};}
 constructor(options:DawnMasteryOptions){this.store=new DawnMasteryStore(options);}
 private finish(run:{id:string;done:boolean},badges:MasteryBadge[],category:MasteryCategory,version:string){
  if(!badges.length){run.done=true;return this.last=observation('incomplete','本場尚未達到可判定的專精課題門檻，未授予。');}
  if(this.store.hasResult(run.id)){run.done=true;return this.last=observation('duplicate','同一結果已處理，不重複授予。');}
  const fresh=this.store.award(run.id,category,version,badges);run.done=!this.store.error;
  return this.last=fresh.length?observation('awarded','已保存本機專精徽章，不改變車輛性能或正式成績。',fresh):this.store.error?observation('blocked',this.store.error):observation('duplicate','這些課題已完成，不重複累加。');
 }
 observeDual(value:unknown,source:object):MasteryObservation{
  if(!source||typeof source!=='object')return this.last=observation('unjudged','缺少真實課程身份，未判定。');
  const s=value as ReturnType<CedarDualPractice['snapshot']>,live=source as Partial<CedarDualPractice>;
  if(!cedarObject(value)||!exact(value,'v,mode,lesson,phase,reason,role,aiRole,epoch,leg,next,elapsedMs,distance,neutralReady,countdownMs,course,pose,controls')||s.v!==DAWN_DUAL_SOURCE_VERSION||s.mode!=='local-ai-dual'||live.v!==s.v||typeof live.snapshot!=='function'||live.course!==s.course||live.phase!==s.phase||live.epoch!==s.epoch||live.role!==s.role||live.lesson!==s.lesson||live.next!==s.next||live.leg!==s.leg||live.reason!==s.reason||Math.round(live.elapsedMs??NaN)!==s.elapsedMs||live.distance!==s.distance||!validCedarCourse(s.course)||!validCedarPose(s.pose)||!['slow','handoff','route'].includes(s.lesson)||!['steer','pedals'].includes(s.role)||!cedarInteger(s.epoch,0,1e9)||!cedarNumber(s.elapsedMs,0,360001)||!cedarNumber(s.distance,0,100000)||!cedarInteger(s.next,0,s.course.gates.length)||!cedarInteger(s.leg,0,1))return this.last=observation('unjudged','資料不足或來源版本不符，未判定方向／油煞專精。');
  let run=this.dual.get(source);
  if(s.phase==='ready'&&s.elapsedMs===0&&s.next===0&&s.leg===0&&(!run||s.epoch!==run.epoch)){
   run={id:'dual:'+randomUuid()+':'+s.epoch,lesson:s.lesson,role:s.role,epoch:s.epoch,elapsed:0,distance:0,next:0,leg:0,started:false,handoff:false,second:false,invalid:false,done:false,course:s.course};this.dual.set(source,run);
  }
  if(!run)return this.last=observation('unjudged','未觀察到本堂課開始，單獨的完成快照不授予專精。');
  if(run.done)return this.last=observation('duplicate','同一課程結果已處理。');
  const secondRole=run.role==='steer'?'pedals':'steer',expectedEpoch=run.epoch+(s.leg===1?1:0);
  if(s.elapsedMs<run.elapsed||s.distance+.001<run.distance||s.next<run.next||s.leg<run.leg||s.lesson!==run.lesson||s.course!==run.course||s.epoch!==expectedEpoch||s.role!==(s.leg===1?secondRole:run.role))run.invalid=true;
  if(s.phase==='running'){run.started=true;if(s.leg===1&&run.handoff)run.second=true;}
  if(s.phase==='handoff'&&s.leg===1&&s.next===s.course.station+1&&run.started)run.handoff=true;
  run.elapsed=s.elapsedMs;run.distance=s.distance;run.next=s.next;run.leg=s.leg;
  if(run.invalid)return this.last=observation('incomplete','觀察到回退、重播或條件變更，本堂不授予；請重新開始完整課程。');
  if(s.phase!=='finished')return this.last=observation('tracking','正在觀察本機真實課程；完成後才判定。');
  if(s.reason!=='complete'||!run.started||s.elapsedMs<1000||s.distance<s.course.length-20||s.next!==s.course.gates.length||s.lesson!=='slow'&&(!run.handoff||!run.second||s.leg!==1)){run.done=true;return this.last=observation('incomplete','本堂未完整完成、已取消或缺少換手證據，沒有授予專精。');}
  const roles:CedarDualRole[]=s.lesson==='slow'?[run.role]:['steer','pedals'];
  return this.finish(run,roles.map(role=>`${role}-${s.lesson}` as MasteryBadge),'practice',s.v);
 }
 observeRides(value:unknown,context:MasteryRidesContext):MasteryObservation{
  if(context.category==='mixed-ai')return this.last=observation('unjudged','目前共乘協定沒有混合AI身份資料；此分類尚未判定。');
  if(!cedarObject(value)||!cedarInteger(context.selfSlot,0,3))return this.last=observation('unjudged','共乘資料不足，未判定。');
  let state,phase:string,reason:string,key:object|string=context.sessionKey;
  if(context.source==='live-local'){
   const live=key as {v?:unknown;phase?:unknown;snapshot?:unknown;dispatch?:{state?:unknown}};
   if(typeof key!=='object'||key===null||context.category!=='practice'||value.v!==CEDAR_RIDES_LOCAL_VERSION||value.mode!=='solo-rides'||live.v!==value.v||live.phase!==value.phase||typeof live.snapshot!=='function'||context.selfSlot!==0)return this.last=observation('unjudged','不是可判定的本機共乘來源。');
   state=parseCedarRideState(value.state);const actual=live.dispatch?.state as {seed?:unknown;revision?:unknown;elapsedMs?:unknown}|undefined;
   if(!state||!actual||actual.seed!==state.seed||actual.revision!==state.revision||actual.elapsedMs!==state.elapsedMs)return this.last=observation('unjudged','本機快照與實際任務不同，未判定。');phase=String(value.phase);reason=String(value.reason);
  }else{
   const room=parseCedarRidesRoom(value);
   if(!room||context.category!=='human'||typeof key!=='string'||key!==room.runId||!room.players.some(p=>p.slot===context.selfSlot))return this.last=observation('unjudged','不是可判定的真人合作結果；匿名回放不授予專精。');
   state=room.dispatch;phase=room.phase;reason=room.reason;
  }
  if(!state||!state.vehicles.some(v=>v.slot===context.selfSlot))return this.last=observation('unjudged','共乘任務狀態未通過原驗證，未判定。');
  let run=typeof key==='string'?this.ridesRemote.get(key):this.ridesLocal.get(key);
  if(!run&&phase!=='finished'){
   run={id:typeof key==='string'?'rides:'+key+':'+context.selfSlot:'rides:'+randomUuid(),elapsed:state.elapsedMs,revision:state.revision,invalid:false,started:phase==='running',done:false,category:context.category,slot:context.selfSlot,seed:state.seed};
   if(typeof key==='string'){if(this.ridesRemote.size>=16)this.ridesRemote.delete(this.ridesRemote.keys().next().value!);this.ridesRemote.set(key,run);}else this.ridesLocal.set(key,run);
  }
  if(!run)return this.last=observation('unjudged','只有結算快照，缺少本場實際遊玩觀察，未授予專精。');
  if(run.done||this.store.hasResult(run.id))return this.last=observation('duplicate','同一共乘結果已處理。');
  if(state.elapsedMs<run.elapsed||state.revision<run.revision||state.seed!==run.seed||run.category!==context.category||run.slot!==context.selfSlot)run.invalid=true;
  run.elapsed=state.elapsedMs;run.revision=state.revision;if(phase==='running')run.started=true;
  if(run.invalid)return this.last=observation('incomplete','共乘紀錄回退或分類改變，本場不授予專精。');
  if(phase!=='finished')return this.last=observation('tracking','正在觀察共乘派遣，依本車及全隊已結算需求判定。');
  if(!state.finished||!run.started||!['complete','timeout'].includes(reason)||!['complete','timeout'].includes(state.reason)){run.done=true;return this.last=observation('incomplete','中止、取消或缺少遊玩過程，本場不授予專精。');}
  const own=state.requests.filter(r=>r.owner===context.selfSlot&&r.status==='delivered'),badges:MasteryBadge[]=[];
  if(own.length>=1)badges.push('dispatch-first');if(own.length>=2)badges.push('dispatch-pair');
  if(context.category==='human'&&own.length&&state.requests.every(r=>r.status==='delivered')&&state.vehicles.filter(v=>v.delivered>0).length>=2)badges.push('dispatch-team');
  return this.finish(run,badges,context.category,state.v);
 }
 invalidate(key:object|string){if(typeof key==='string'){const r=this.ridesRemote.get(key);if(r)r.invalid=true;}else{const d=this.dual.get(key),r=this.ridesLocal.get(key);if(d)d.invalid=true;if(r)r.invalid=true;}}
 dispose(){this.store.dispose();this.ridesRemote.clear();this.listeners.clear();}
}
