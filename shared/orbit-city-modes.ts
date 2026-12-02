/** Rex <game88521@gmail.com>. Authority-owned free-order scoring and competitive delivery. */
import type {WorkshopRoads} from '../src/nexus-workshop.ts';
import {ROAD_Y} from './orbit-road-offset.ts';
import {COOP_STATIONS} from './nexus-coop.ts';
export const ORIENTEER_VERSION='orbit-orienteer-v1';
export const DISPATCH_VERSION='orbit-dispatch-v1';
export const ORBIT_CITY_DURATION_MS=300000;
export const ORBIT_DWELL_MS=1200;
export interface OrbitPoint{x:number;y:number;z:number;h:number;name:string}
export interface OrbitStation extends OrbitPoint{id:string;points:number;length:number}
export interface OrienteerParticipant{slot:number;visited:string[];dwellMs:number;station:string|null;returned:boolean;returnedAt:number|null;banked:number}
export interface OrienteerState{v:typeof ORIENTEER_VERSION;home:OrbitPoint;stations:OrbitStation[];participants:OrienteerParticipant[];settled:boolean;winners:number[];events:number}
export interface DispatchOrder{id:string;destination:string;value:number;limitMs:number;state:'available'|'carried'|'delivered'|'expired';ownerSlot:number|null;deadlineAt:number|null;dwellMs:number}
export interface DispatchState{v:typeof DISPATCH_VERSION;depot:OrbitPoint;stations:OrbitStation[];orders:DispatchOrder[];scores:{red:number;blue:number};winner:'red'|'blue'|'draw'|null;events:number}
export const ORIENTEER_RULES='自由選站積分定向賽：五分鐘內自行安排站點順序；每站同層十公尺內、低於7.2km/h連續停妥1.2秒，每站每人只計一次。回起終點同樣停妥後鎖定路線並結算；未在期限內返回者為0分。至少取一站才能回場，回場後不能繼續取分；同分並列。線上2～4人使用伺服器物理與計分，友車穿透。';
export const DISPATCH_RULES='四人2對2搶單配送：席位1／3紅隊、2／4藍隊，五分鐘共用六張貨單。在倉庫同層十公尺內、低於7.2km/h按搶單；每車一件，第一個通過伺服器檢查者取得。近程100分／180秒；遠程200分／240秒。目的地同層低速停妥1.2秒自動交貨，期限已到不計分。斷線貨單失效；15秒保席，永久離席取消勝負。收入只計一次；同收入平手，所有分數與單人錢包隔離。';
type Car={x:number;y:number;z:number;vx:number;vz:number};
export interface OrbitActor{bot?:boolean;slot:number;id:string;car:Car;client:unknown;outcome:string;resumeGrant?:unknown;ctfConfirm?:boolean;points:number}
export const orbitDocked=(car:Car,p:{x:number;y:number;z:number})=>Math.hypot(car.x-p.x,car.z-p.z)<=10&&Math.abs(car.y-p.y)<1.5&&Math.hypot(car.vx,car.vz)<2;
const active=(p:OrbitActor)=>!!(p.client||p.bot)&&!p.outcome&&!p.resumeGrant&&p.ctfConfirm!==false;
/** Uses directed, returnable roads. No arbitrary coordinate or straight-line reward. */
export function createOrbitCourse(roads:WorkshopRoads){
 const seed=COOP_STATIONS[0],from=roads.nearest(seed.x,seed.z,'ground',150);if(!from)throw Error('起點無法連接道路');
 const stations:OrbitStation[]=[];let home:OrbitPoint|null=null;
 for(const stop of COOP_STATIONS.slice(1)){
  const to=roads.nearest(stop.x,stop.z,'ground',150);if(!to||to.id===from.id)continue;
  try{const route=roads.route([from.id,to.id]);roads.route([to.id,from.id]);if(route.length>4200)continue;
   const last=route.path.at(-1)!,prior=route.path.at(-2)!;home??={...route.start,y:route.start.y+ROAD_Y,name:'中央起終點／共用倉庫'};
   stations.push({id:stop.id,name:stop.name,x:last[0],z:last[1],y:route.ys.at(-1)!+ROAD_Y,h:Math.atan2(last[0]-prior[0],last[1]-prior[1]),length:Math.round(route.length),points:route.length<2000?100:200});
  }catch{/* An unreturnable directed road is not offered to players. */}
 }
 if(!home||stations.length<3)throw Error('找不到至少三個可往返的真道路站點');
 return{home,stations:stations.slice(0,6)};
}
export function createOrienteer(roads:WorkshopRoads):OrienteerState{const c=createOrbitCourse(roads);return{v:ORIENTEER_VERSION,...c,participants:[],settled:false,winners:[],events:0};}
export function resetOrienteer(state:OrienteerState,actors:Iterable<OrbitActor>){state.participants=[...actors].map(p=>({slot:p.slot,visited:[],dwellMs:0,station:null,returned:false,returnedAt:null,banked:0}));state.settled=false;state.winners=[];state.events=0;}
export function stepOrienteer(state:OrienteerState,actors:Iterable<OrbitActor>,at:number,event:(type:string,slot:number)=>void){
 if(state.settled)return;for(const p of actors){const row=state.participants.find(q=>q.slot===p.slot);if(!row||row.returned)continue;if(!active(p)){row.dwellMs=0;row.station=null;continue;}
  const target=row.visited.length&&orbitDocked(p.car,state.home)?{id:'home',points:0}:state.stations.find(s=>!row.visited.includes(s.id)&&orbitDocked(p.car,s));
  if(!target){row.dwellMs=0;row.station=null;continue;}if(row.station!==target.id){row.station=target.id;row.dwellMs=0;}row.dwellMs=Math.min(ORBIT_DWELL_MS,row.dwellMs+1000/60);
  if(row.dwellMs<ORBIT_DWELL_MS-.001)continue;row.dwellMs=0;row.station=null;state.events++;
  if(target.id==='home'){row.returned=true;row.returnedAt=at;row.banked=row.visited.reduce((n,id)=>n+(state.stations.find(s=>s.id===id)?.points??0),0);p.points=row.banked;event('orienteer-return',p.slot);}else{row.visited.push(target.id);event('orienteer-station',p.slot);}
 }
}
export function finishOrienteer(state:OrienteerState,actors:Iterable<OrbitActor>,complete:boolean){if(state.settled)return;state.settled=true;const all=[...actors];for(const p of all){const row=state.participants.find(q=>q.slot===p.slot);p.points=complete&&row?.returned&&!p.outcome?row.banked:0;}const maximum=Math.max(0,...all.map(p=>p.points));state.winners=complete&&maximum>0?all.filter(p=>!p.outcome&&p.points===maximum).map(p=>p.slot):[];}
export function createDispatch(roads:WorkshopRoads):DispatchState{const c=createOrbitCourse(roads);const state:DispatchState={v:DISPATCH_VERSION,depot:c.home,stations:c.stations,orders:[],scores:{red:0,blue:0},winner:null,events:0};resetDispatch(state);return state;}
export function resetDispatch(state:DispatchState){state.orders=state.stations.map((s,i)=>({id:'order-'+(i+1),destination:s.id,value:s.points,limitMs:s.points===100?180000:240000,state:'available',ownerSlot:null,deadlineAt:null,dwellMs:0}));state.scores={red:0,blue:0};state.winner=null;state.events=0;}
export function claimDispatch(state:DispatchState,p:OrbitActor,id:unknown,at:number,endsAt:number){if(!active(p)||!orbitDocked(p.car,state.depot)||state.orders.some(o=>o.state==='carried'&&o.ownerSlot===p.slot))throw Error('請空車回倉庫同層低速停妥再搶單');const order=state.orders.find(o=>o.id===id);if(!order||order.state!=='available')throw Error('貨單已被領取或已失效');if(at>=endsAt)throw Error('本場已到期');order.state='carried';order.ownerSlot=p.slot;order.deadlineAt=Math.min(endsAt,at+order.limitMs);order.dwellMs=0;state.events++;return order;}
export function dispatchDisconnect(state:DispatchState,slot:number){for(const o of state.orders)if(o.state==='carried'&&o.ownerSlot===slot){o.state='expired';o.dwellMs=0;state.events++;}}
export function stepDispatch(state:DispatchState,actors:Iterable<OrbitActor>,at:number,event:(type:string,slot:number)=>void){
 const all=[...actors];for(const order of state.orders){if(order.state!=='carried')continue;const p=all.find(p=>p.slot===order.ownerSlot);
  if(!p||!active(p)||at>=Number(order.deadlineAt)){order.state='expired';order.dwellMs=0;state.events++;event('dispatch-expired',order.ownerSlot!);continue;}
  const target=state.stations.find(s=>s.id===order.destination)!;order.dwellMs=orbitDocked(p.car,target)?Math.min(ORBIT_DWELL_MS,order.dwellMs+1000/60):0;
  if(order.dwellMs<ORBIT_DWELL_MS-.001)continue;order.state='delivered';order.dwellMs=0;p.points+=order.value;state.scores[p.slot%2===0?'red':'blue']+=order.value;state.events++;event('dispatch-delivered',p.slot);
 }
}
export function finishDispatch(state:DispatchState,complete:boolean){for(const order of state.orders)if(order.state==='carried'){order.state='expired';order.dwellMs=0;}state.winner=complete?(state.scores.red===state.scores.blue?'draw':state.scores.red>state.scores.blue?'red':'blue'):null;}
const obj=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const keys=(v:Record<string,unknown>,s:string)=>Object.keys(v).sort().join(',')===s;
const num=(v:unknown,a:number,b:number):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>=a&&v<=b;
const int=(v:unknown,a:number,b:number):v is number=>num(v,a,b)&&Number.isSafeInteger(v);
const label=(v:unknown,max:number):v is string=>typeof v==='string'&&v.length>0&&v.length<=max&&!/[\x00-\x1f\x7f<>]/.test(v);
const point=(v:unknown)=>obj(v)&&keys(v,'h,name,x,y,z')&&label(v.name,60)&&num(v.x,-12000,12000)&&num(v.z,-12000,12000)&&num(v.y,-120,600)&&num(v.h,-Math.PI,Math.PI);
function stations(v:unknown):v is OrbitStation[]{return Array.isArray(v)&&v.length>=3&&v.length<=6&&new Set(v.map(s=>s.id)).size===v.length&&v.every(s=>obj(s)&&keys(s,'h,id,length,name,points,x,y,z')&&point({x:s.x,y:s.y,z:s.z,h:s.h,name:s.name})&&label(s.id,50)&&int(s.length,100,4200)&&[100,200].includes(s.points as number));}
export function parseOrienteer(v:unknown):OrienteerState|null{
 if(!obj(v)||!keys(v,'events,home,participants,settled,stations,v,winners')||v.v!==ORIENTEER_VERSION||!point(v.home)||!stations(v.stations)||typeof v.settled!=='boolean'||!int(v.events,0,100000)||!Array.isArray(v.participants)||v.participants.length>4||!Array.isArray(v.winners)||v.winners.length>4||new Set(v.winners).size!==v.winners.length||v.winners.some(s=>!int(s,0,3))||!v.settled&&v.winners.length)return null;
 const ids=new Set((v.stations as OrbitStation[]).map(s=>s.id));for(const p of v.participants)if(!obj(p)||!keys(p,'banked,dwellMs,returned,returnedAt,slot,station,visited')||!int(p.slot,0,3)||!Array.isArray(p.visited)||p.visited.length>ids.size||new Set(p.visited).size!==p.visited.length||p.visited.some(id=>!ids.has(id))||!num(p.dwellMs,0,ORBIT_DWELL_MS)||!(p.station===null||p.station==='home'||ids.has(String(p.station)))||typeof p.returned!=='boolean'||!(p.returnedAt===null||num(p.returnedAt,0,1e16))||p.returned!==(p.returnedAt!==null)||!int(p.banked,0,1200)||p.banked!==(p.returned?p.visited.reduce((n,id)=>n+(v.stations as OrbitStation[]).find(s=>s.id===id)!.points,0):0))return null;
 if(v.participants.some(p=>p.returned&&(!p.visited.length||p.dwellMs!==0||p.station!==null))||new Set(v.participants.map(p=>p.slot)).size!==v.participants.length||v.winners.some(s=>!(v.participants as OrienteerParticipant[]).some(p=>p.slot===s&&p.returned)))return null;return structuredClone(v)as unknown as OrienteerState;
}
export function parseDispatch(v:unknown):DispatchState|null{
 if(!obj(v)||!keys(v,'depot,events,orders,scores,stations,v,winner')||v.v!==DISPATCH_VERSION||!point(v.depot)||!stations(v.stations)||!obj(v.scores)||!keys(v.scores,'blue,red')||!int(v.scores.red,0,1200)||!int(v.scores.blue,0,1200)||!int(v.events,0,100000)||!['red','blue','draw',null].includes(v.winner as null)||!Array.isArray(v.orders)||v.orders.length!==v.stations.length)return null;
 const claimed=new Set(),ids=new Set(),destinations=new Set();for(const o of v.orders){if(!obj(o)||!keys(o,'deadlineAt,destination,dwellMs,id,limitMs,ownerSlot,state,value')||!label(o.id,30)||ids.has(o.id)||destinations.has(o.destination)||!(v.stations as OrbitStation[]).some(s=>s.id===o.destination&&s.points===o.value)||!['available','carried','delivered','expired'].includes(String(o.state))||o.limitMs!==(o.value===100?180000:240000)||!num(o.dwellMs,0,ORBIT_DWELL_MS)||!(o.ownerSlot===null||int(o.ownerSlot,0,3))||!(o.deadlineAt===null||num(o.deadlineAt,0,1e16))||(o.state==='available')!==(o.ownerSlot===null)||o.state==='available'&&o.deadlineAt!==null||o.state!=='available'&&o.deadlineAt===null)return null;ids.add(o.id);destinations.add(o.destination);if(o.state!=='carried'&&o.dwellMs!==0)return null;if(o.state==='carried'){if(claimed.has(o.ownerSlot))return null;claimed.add(o.ownerSlot);}}
 for(const team of ['red','blue']as const)if(v.scores[team]!==v.orders.filter(o=>o.state==='delivered'&&(o.ownerSlot%2===0?'red':'blue')===team).reduce((n,o)=>n+o.value,0))return null;
 const {red,blue}=v.scores;if(v.winner==='red'&&red<=blue||v.winner==='blue'&&blue<=red||v.winner==='draw'&&red!==blue)return null;return structuredClone(v)as unknown as DispatchState;
}
export function orbitModeReadout(state:OrienteerState|DispatchState,slot:number){if(state.v===ORIENTEER_VERSION){const p=state.participants.find(p=>p.slot===slot),sum=p?.visited.reduce((n,id)=>n+(state.stations.find(s=>s.id===id)?.points??0),0)??0;return p?.returned?'已返回／結算 '+p.banked+'分':'已取 '+sum+'分 · '+(p?.visited.length??0)+'/'+state.stations.length+'站 · 期限內返回起點才計分';}const o=state.orders.find(o=>o.state==='carried'&&o.ownerSlot===slot);return '▲紅 '+state.scores.red+'：'+state.scores.blue+' ◆藍 · '+(o?'配送 '+state.stations.find(s=>s.id===o.destination)!.name+'／'+o.value+'分':'空車回倉庫選單搶單');}
