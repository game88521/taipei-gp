/** Rex <game88521@gmail.com>. Deterministic, offline-only timed route. */
import type {WorkshopRoads} from '../src/nexus-workshop.ts';
import {COOP_CITY_STAMP} from './nexus-coop.ts';
import {ROAD_Y} from './orbit-road-offset.ts';
import {createOrbitCourse,type OrbitPoint} from './orbit-city-modes.ts';
export const PULSE_SURVIVAL_VERSION='pulse-survival-v1';
export const PULSE_SURVIVAL_RESULTS_KEY='taipei-gp-pulse-survival-results-v1';
export const PULSE_SURVIVAL_STAGES=12;
export const PULSE_SURVIVAL_INITIAL_MS=55000;
export const SURVIVAL_RULES='55秒起跑，依序經過12個真道路補給站。距站9公尺、同層、低於26km/h停留0.5秒才補時間；補時由28秒逐站降至17秒，路段逐漸加長。每站只計一次，時間歸零結算。開選單或背景暫停，不連伺服器，不影響正式成績。';
export type PulseDifficulty='casual'|'tactical';
export interface PulseOfflineOptions{difficulty?:PulseDifficulty;seed?:string}
export interface SurvivalCheckpoint extends OrbitPoint{id:string;length:number;bonusMs:number}
export interface SurvivalState{v:typeof PULSE_SURVIVAL_VERSION;seed:string;courseStamp:string;home:OrbitPoint;checkpoints:SurvivalCheckpoint[];stage:number;timeLeftMs:number;elapsedMs:number;dwellMs:number;finished:boolean;reason:'running'|'timeout'|'complete'|'invalid-state';events:number;travelled:number}
export interface SurvivalRuntime{last:{x:number;y:number;z:number}|null;segmentTravel:number}
type Car={x:number;y:number;z:number;vx:number;vz:number};
export const pulseSeed=(v:unknown):string|null=>typeof v==='string'&&/^[a-zA-Z0-9-]{1,24}$/.test(v)?v:null;
const hash=(s:string)=>{let n=2166136261;for(const c of s)n=Math.imul(n^c.charCodeAt(0),16777619);return n>>>0;};
export function createSurvival(roads:WorkshopRoads,seed='taipei-01'):SurvivalState{
 if(!pulseSeed(seed))throw Error('路線種子限1～24個英數字或連字號');
 const course=createOrbitCourse(roads),home=course.home,stops=[...course.stations];let rnd=hash(PULSE_SURVIVAL_VERSION+seed);
 const next=()=>{rnd^=rnd<<13;rnd^=rnd>>>17;rnd^=rnd<<5;return(rnd>>>0)/4294967296;};
 for(let i=stops.length-1;i>0;i--){const j=Math.floor(next()*(i+1));[stops[i],stops[j]]=[stops[j],stops[i]];}
 const points:[number,number,number][]=[[home.x,home.z,home.y]],checkpoints:SurvivalCheckpoint[]=[];let from=home,total=0,nextAt=145;
 // Every leg is independently routed through the directed road graph. The seed only orders reachable stops.
 for(let leg=0;leg<24&&checkpoints.length<PULSE_SURVIVAL_STAGES;leg++){
  const to=leg%7===6?home:stops[leg%7%stops.length],a=roads.nearest(from.x,from.z,'ground',150),b=roads.nearest(to.x,to.z,'ground',150);if(!a||!b)throw Error('生存路線無法連接道路');
  const route=roads.route([a.id,b.id]);if(!route.path.length)throw Error('生存路線中斷');
  if(Math.hypot(points.at(-1)![0]-route.path[0][0],points.at(-1)![1]-route.path[0][1])>8)throw Error('生存路線接點不連續');
  for(let i=1;i<route.path.length;i++){
   const p=route.path[i-1],q=route.path[i],d=Math.hypot(q[0]-p[0],q[1]-p[1]);if(d<.001)continue;
   while(total+d>=nextAt&&checkpoints.length<PULSE_SURVIVAL_STAGES){const t=(nextAt-total)/d,stage=checkpoints.length;checkpoints.push({id:'supply-'+(stage+1),name:'補給站 '+(stage+1),x:p[0]+(q[0]-p[0])*t,z:p[1]+(q[1]-p[1])*t,y:route.ys[i-1]+(route.ys[i]-route.ys[i-1])*t+ROAD_Y,h:Math.atan2(q[0]-p[0],q[1]-p[1]),length:Math.round(nextAt-(stage?checkpoints.slice(0,stage).reduce((n,c)=>n+c.length,0):0)),bonusMs:Math.max(16000,28000-stage*1000)});nextAt+=155+Math.min(65,stage*7);}
   total+=d;points.push([q[0],q[1],route.ys[i]+ROAD_Y]);
  }
  from=to;
 }
 if(checkpoints.length!==PULSE_SURVIVAL_STAGES)throw Error('找不到足夠長的連續生存路線');
 const courseStamp='pulse-route:'+hash(COOP_CITY_STAMP+JSON.stringify(checkpoints)).toString(16).padStart(8,'0');
 return{v:PULSE_SURVIVAL_VERSION,seed,courseStamp,home:{...home,name:'時間補給起點'},checkpoints,stage:0,timeLeftMs:PULSE_SURVIVAL_INITIAL_MS,elapsedMs:0,dwellMs:0,finished:false,reason:'running',events:0,travelled:0};
}
export function stepSurvival(s:SurvivalState,r:SurvivalRuntime,car:Car,dtMs:number,event:(detail:'survival-supply'|'survival-timeout'|'survival-complete'|'survival-invalid')=>void){
 if(s.finished||!Number.isFinite(dtMs)||dtMs<=0||dtMs>34)return;
 const prev=r.last;r.last={x:car.x,y:car.y,z:car.z};
 const d=prev?Math.hypot(car.x-prev.x,car.z-prev.z):0;
 if(![car.x,car.y,car.z,car.vx,car.vz].every(Number.isFinite)||prev&&(d>8||Math.abs(car.y-prev.y)>4)){s.finished=true;s.reason='invalid-state';s.dwellMs=0;s.events++;event('survival-invalid');return;}
 r.segmentTravel+=d;s.travelled+=d;s.elapsedMs+=dtMs;s.timeLeftMs=Math.max(0,s.timeLeftMs-dtMs);
 // Deadline precedes credit: arriving at zero never grants an extra life.
 if(s.timeLeftMs<=.001||s.elapsedMs>=720000){s.timeLeftMs=0;s.finished=true;s.reason='timeout';s.dwellMs=0;s.events++;event('survival-timeout');return;}
 const target=s.checkpoints[s.stage],valid=Math.hypot(car.x-target.x,car.z-target.z)<=9&&Math.abs(car.y-target.y)<1.5&&Math.hypot(car.vx,car.vz)<7.2&&r.segmentTravel>=target.length*.6;
 s.dwellMs=valid?Math.min(500,s.dwellMs+dtMs):0;if(s.dwellMs<499.999)return;
 s.dwellMs=0;s.stage++;s.events++;r.segmentTravel=0;s.timeLeftMs=Math.min(120000,s.timeLeftMs+target.bonusMs);event('survival-supply');
 if(s.stage===s.checkpoints.length){s.finished=true;s.reason='complete';s.events++;event('survival-complete');}
}
const obj=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const exact=(v:Record<string,unknown>,s:string)=>Object.keys(v).sort().join(',')===s;
const num=(v:unknown,a:number,b:number):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>=a&&v<=b;
const int=(v:unknown,a:number,b:number):v is number=>num(v,a,b)&&Number.isSafeInteger(v);
function point(v:Record<string,unknown>){return typeof v.name==='string'&&v.name.length<=60&&!/[\x00-\x1f<>]/.test(v.name)&&num(v.x,-12000,12000)&&num(v.z,-12000,12000)&&num(v.y,-120,600)&&num(v.h,-Math.PI,Math.PI);}
export function parseSurvival(v:unknown):SurvivalState|null{
 if(!obj(v)||!exact(v,'checkpoints,courseStamp,dwellMs,elapsedMs,events,finished,home,reason,seed,stage,timeLeftMs,travelled,v')||v.v!==PULSE_SURVIVAL_VERSION||!pulseSeed(v.seed)||typeof v.courseStamp!=='string'||!/^pulse-route:[a-f0-9]{8}$/.test(v.courseStamp)||!obj(v.home)||!exact(v.home,'h,name,x,y,z')||!point(v.home)||!Array.isArray(v.checkpoints)||v.checkpoints.length!==12||!int(v.stage,0,12)||!num(v.timeLeftMs,0,120000)||!num(v.elapsedMs,0,720001)||!num(v.dwellMs,0,500)||typeof v.finished!=='boolean'||!['running','timeout','complete','invalid-state'].includes(String(v.reason))||v.finished===(v.reason==='running')||!int(v.events,0,14)||!num(v.travelled,0,100000)||v.reason==='complete'&&v.stage!==12||v.stage===12&&v.reason!=='complete'||v.reason==='timeout'&&v.timeLeftMs!==0||v.finished&&v.dwellMs!==0)return null;
 for(let i=0;i<12;i++){const c=v.checkpoints[i];if(!obj(c)||!exact(c,'bonusMs,h,id,length,name,x,y,z')||!point(c)||c.id!=='supply-'+(i+1)||!int(c.length,100,250)||c.bonusMs!==Math.max(16000,28000-i*1000))return null;}
 if(v.events<v.stage||v.events>v.stage+2)return null;return structuredClone(v)as unknown as SurvivalState;
}
export const survivalReadout=(s:SurvivalState)=>s.finished?'完成 '+s.stage+'/12站 · '+Math.round(s.travelled)+'公尺 · '+(s.reason==='complete'?'路線完成':s.reason==='timeout'?'時間耗盡':'車輛狀態無效'):'第 '+(s.stage+1)+'/12站 · 剩 '+Math.ceil(s.timeLeftMs/1000)+'秒 · 到站補 '+s.checkpoints[s.stage].bonusMs/1000+'秒';
