// Rex <game88521@gmail.com>. Team-owned stations and a separate outcome, never individual Orienteer history.
import {orbitDocked,type OrbitPoint,type OrbitStation} from './orbit-city-modes.ts';
import {COOP_STATIONS} from './nexus-coop.ts';
import {ROAD_Y} from './orbit-road-offset.ts';
import {cedarObject,cedarExact,cedarNumber,cedarInteger,validCedarPose,type CedarPose} from './cedar-city-games.ts';
import type {WorkshopRoads} from '../src/nexus-workshop.ts';
export const CEDAR_TEAM_ORIENTEER_VERSION='cedar-team-orienteer-v1';
export const CEDAR_TEAM_DURATION_MS=300000,CEDAR_TEAM_GRACE_MS=15000,CEDAR_TEAM_DWELL_MS=1200;
export const CEDAR_TEAM_RULES='2～4位真人共同定向：五分鐘內分配站點、分頭取分。每站全隊只計一次；同層10m內、低於7.2km/h停妥1.2秒自動取分。至少取一站後，各車可返家停妥1.2秒；返家者停車等候，必須原出發名單全員期限內回家才共同入帳。站點預約只協助分工，不阻止隊友代取。比賽開始後不接受遲入；斷線全房煞停，原15秒內續接並全員放開確認；逾時或中途離隊全隊不入帳。與個人定向、派對、單人錢包和正式成績完全分開。';
export type CedarTeamPhase='lobby'|'countdown'|'running'|'paused'|'finished';
export type CedarTeamReason=''|'complete'|'timeout'|'disconnected'|'aborted'|'simulation';
export interface CedarTeamStation extends OrbitStation{returnLength:number;branch:string}
export interface CedarTeamCourse{map:string;home:OrbitPoint;stations:CedarTeamStation[]}
export interface CedarTeamVisit{id:string;bySlot:number;at:number}
export interface CedarTeamAssignment{id:string;slot:number}
export interface CedarTeamLogicPlayer{slot:number;car:{x:number;y:number;z:number;vx:number;vz:number};active:boolean;dwellMs:number;station:string|null;returned:boolean;returnedAt:number|null}
export interface CedarTeamLogic{course:CedarTeamCourse;visited:CedarTeamVisit[];assignments:CedarTeamAssignment[];score:number;banked:number;settled:boolean}
export interface CedarTeamPlayer{id:string;slot:number;name:string;connected:boolean;ready:boolean;confirmed:boolean;epoch:number;ack:number;pose:CedarPose;dwellMs:number;station:string|null;returned:boolean;returnedAt:number|null;expiresAt:number|null}
export interface CedarTeamEvent{t:number;kind:'start'|'station'|'home'|'assign'|'pause'|'resume'|'finish';slot:number;station:string|null;score:number}
export interface CedarTeamRoom extends CedarTeamLogic{v:typeof CEDAR_TEAM_ORIENTEER_VERSION;mode:'team-orienteer';code:string;runId:string;hostId:string;revision:number;phase:CedarTeamPhase;reason:CedarTeamReason;serverTime:number;startAt:number|null;endsAt:number|null;pauseUntil:number|null;players:CedarTeamPlayer[];events:CedarTeamEvent[]}
export const cedarTeamCode=(value:unknown):value is string=>typeof value==='string'&&/^[A-HJ-NP-Z2-9]{6}$/u.test(value);
const courseCache=new WeakMap<WorkshopRoads,CedarTeamCourse>();
/** Cedar's five-minute team game uses nearby branches, separate from the original individual course. */
export function createCedarTeamCourse(roads:WorkshopRoads):CedarTeamCourse{
 const cached=courseCache.get(roads);if(cached)return structuredClone(cached);const seed=COOP_STATIONS[0],from=roads.nearest(seed.x,seed.z,'ground',150);if(!from)throw Error('團隊定向起點無法連接道路');
 const buckets=Array.from({length:8},()=>[] as {id:number;sector:number;point:typeof from.point;distance:number}[]);
 for(const[id,point]of roads.nodes){const distance=Math.hypot(point.x-from.point.x,point.z-from.point.z);if(point.elevated||distance<170||distance>640)continue;const sector=Math.min(7,Math.floor((Math.atan2(point.x-from.point.x,point.z-from.point.z)+Math.PI)/(Math.PI/4)));buckets[sector].push({id,sector,point,distance});}
 const candidates=[...new Map(buckets.flatMap(bucket=>[220,350,500].flatMap(distance=>[...bucket].sort((a,b)=>Math.abs(a.distance-distance)-Math.abs(b.distance-distance)||a.id-b.id).slice(0,4))).map(candidate=>[candidate.id,candidate])).values()],possible:{station:CedarTeamStation;start:OrbitPoint}[]=[];
 for(const candidate of candidates)try{const out=roads.route([from.id,candidate.id]),back=roads.route([candidate.id,from.id]);if(out.length<200||out.length>650||back.length>750)continue;const last=out.path.at(-1)!,prior=out.path.at(-2)!;possible.push({start:{...out.start,y:out.start.y+ROAD_Y,name:'團隊中央起終點'},station:{id:'cedar-team-'+candidate.id,name:'團隊站 · '+candidate.point.name,x:last[0],z:last[1],y:out.ys.at(-1)!+ROAD_Y,h:Math.atan2(last[0]-prior[0],last[1]-prior[1]),length:Math.round(out.length),returnLength:Math.round(back.length),branch:candidate.point.name,points:out.length>=450||back.length>=550?200:100}});}catch{/* A disconnected or one-way non-returnable branch is not offered. */}
 possible.sort((a,b)=>a.station.length+a.station.returnLength-b.station.length-b.station.returnLength||a.station.id.localeCompare(b.station.id));const stations:CedarTeamStation[]=[],home=possible[0]?.start??null;
 const add=(station:CedarTeamStation)=>{if(stations.some(prior=>prior.id===station.id||Math.hypot(prior.x-station.x,prior.z-station.z)<100))return;stations.push({...station,name:'團隊站'+(stations.length+1)+' · '+station.branch});};
 if(possible.length){add(possible[0].station);const alternate=possible.find(row=>row.station.branch!==stations[0].branch&&Math.hypot(row.station.x-stations[0].x,row.station.z-stations[0].z)>=180);if(alternate)add(alternate.station);}for(const row of possible){if(stations.length===6)break;add(row.station);}
 if(!home||stations.length<4||new Set(stations.map(station=>station.branch)).size<2)throw Error('找不到四個多支路近程團隊站點');const course={map:roads.stamp,home,stations};courseCache.set(roads,course);return structuredClone(course);
}
export function assignCedarTeamStation(state:CedarTeamLogic,slot:number,id:string|null){
 if(state.settled)throw Error('本場已結算');if(id===null){state.assignments=state.assignments.filter(row=>row.slot!==slot);return;}
 if(!state.course.stations.some(station=>station.id===id)||state.visited.some(visit=>visit.id===id))throw Error('站點不存在或全隊已完成');const taken=state.assignments.find(row=>row.id===id);if(taken&&taken.slot!==slot)throw Error('隊友已預約此站，請選其他站點或代取');
 state.assignments=state.assignments.filter(row=>row.slot!==slot);state.assignments.push({id,slot});
}
/** Stable slot order breaks same-tick ties; each award is committed before processing another car. */
export function stepCedarTeamStations(state:CedarTeamLogic,players:Iterable<CedarTeamLogicPlayer>,at:number,event:(kind:'station'|'home',slot:number,id:string|null)=>void){
 if(state.settled)return;for(const player of [...players].sort((a,b)=>a.slot-b.slot)){
  if(player.returned)continue;if(!player.active){player.dwellMs=0;player.station=null;continue;}
  const target=state.visited.length&&orbitDocked(player.car,state.course.home)?{id:'home',points:0}:state.course.stations.find(station=>!state.visited.some(visit=>visit.id===station.id)&&orbitDocked(player.car,station));
  if(!target){player.dwellMs=0;player.station=null;continue;}if(player.station!==target.id){player.station=target.id;player.dwellMs=0;}player.dwellMs=Math.min(CEDAR_TEAM_DWELL_MS,player.dwellMs+1000/60);if(player.dwellMs<CEDAR_TEAM_DWELL_MS-.001)continue;
  player.dwellMs=0;player.station=null;if(target.id==='home'){player.returned=true;player.returnedAt=at;event('home',player.slot,null);}else{state.visited.push({id:target.id,bySlot:player.slot,at});state.score+=target.points;state.assignments=state.assignments.filter(row=>row.id!==target.id);event('station',player.slot,target.id);}
 }
}
export function settleCedarTeamStations(state:CedarTeamLogic,players:Iterable<Pick<CedarTeamLogicPlayer,'returned'>>,complete:boolean){
 if(state.settled)return false;const roster=[...players];if(complete&&(roster.length<2||roster.length>4||!roster.every(player=>player.returned)||!state.visited.length))throw Error('原出發隊員尚未全部返家');state.settled=true;state.banked=complete?state.score:0;return true;
}
const text=(value:unknown,max:number):value is string=>typeof value==='string'&&value.length>0&&value.length<=max&&!/[\x00-\x1f\x7f<>]/u.test(value);
const hex=(value:unknown,length:number)=>typeof value==='string'&&new RegExp('^[a-f0-9]{'+length+'}$','u').test(value);
const point=(value:unknown)=>cedarObject(value)&&cedarExact(value,'x,y,z,h,name')&&text(value.name,60)&&cedarNumber(value.x,-12000,12000)&&cedarNumber(value.z,-12000,12000)&&cedarNumber(value.y,-120,700)&&cedarNumber(value.h,-Math.PI,Math.PI);
export function parseCedarTeamRoom(value:unknown):CedarTeamRoom|null{
 if(!cedarObject(value)||!cedarExact(value,'v,mode,code,runId,hostId,revision,phase,reason,serverTime,startAt,endsAt,pauseUntil,course,players,visited,assignments,score,banked,settled,events')||value.v!==CEDAR_TEAM_ORIENTEER_VERSION||value.mode!=='team-orienteer'||!cedarTeamCode(value.code)||!hex(value.runId,24)||!hex(value.hostId,20)||!cedarInteger(value.revision,1,1e9)||!['lobby','countdown','running','paused','finished'].includes(String(value.phase))||!['','complete','timeout','disconnected','aborted','simulation'].includes(String(value.reason))||!cedarNumber(value.serverTime,0,1e16)||![value.startAt,value.endsAt,value.pauseUntil].every(time=>time===null||cedarNumber(time,0,1e16))||typeof value.settled!=='boolean')return null;
 const course=value.course;if(!cedarObject(course)||!cedarExact(course,'map,home,stations')||typeof course.map!=='string'||!/^roads-v1:[a-f0-9]{8}$/u.test(course.map)||!point(course.home)||!Array.isArray(course.stations)||course.stations.length<4||course.stations.length>6||!course.stations.every(station=>cedarObject(station)&&cedarExact(station,'x,y,z,h,name,id,points,length,returnLength,branch')&&point({x:station.x,y:station.y,z:station.z,h:station.h,name:station.name})&&text(station.id,50)&&text(station.branch,60)&&[100,200].includes(Number(station.points))&&cedarInteger(station.length,200,650)&&cedarInteger(station.returnLength,100,750)))return null;
 const stations=course.stations as unknown as CedarTeamStation[],stationIds=new Set(stations.map(station=>station.id));if(stationIds.size!==stations.length||stationIds.has('home'))return null;
 if(!Array.isArray(value.players)||value.players.length<1||value.players.length>4)return null;const ids=new Set<string>(),slots=new Set<number>();
 for(const player of value.players){if(!cedarObject(player)||!cedarExact(player,'id,slot,name,connected,ready,confirmed,epoch,ack,pose,dwellMs,station,returned,returnedAt,expiresAt')||!hex(player.id,20)||ids.has(String(player.id))||!cedarInteger(player.slot,0,3)||slots.has(player.slot)||!text(player.name,20)||!['connected','ready','confirmed','returned'].every(key=>typeof player[key]==='boolean')||!cedarInteger(player.epoch,0,1e9)||!cedarInteger(player.ack,0,1e9)||!validCedarPose(player.pose)||!cedarNumber(player.dwellMs,0,CEDAR_TEAM_DWELL_MS)||!(player.station===null||player.station==='home'||stationIds.has(String(player.station)))||![player.returnedAt,player.expiresAt].every(time=>time===null||cedarNumber(time,0,1e16))||player.returned!==(player.returnedAt!==null)||player.returned&&(player.dwellMs!==0||player.station!==null))return null;ids.add(String(player.id));slots.add(player.slot);}
 if(!ids.has(String(value.hostId))||!Array.isArray(value.visited)||value.visited.length>stations.length||!Array.isArray(value.assignments)||value.assignments.length>4||!Array.isArray(value.events)||value.events.length>16)return null;
 const visited=new Set<string>();for(const visit of value.visited){if(!cedarObject(visit)||!cedarExact(visit,'id,bySlot,at')||!stationIds.has(String(visit.id))||visited.has(String(visit.id))||!slots.has(Number(visit.bySlot))||!cedarInteger(visit.bySlot,0,3)||!cedarNumber(visit.at,0,1e16))return null;visited.add(String(visit.id));}
 const assigned=new Set<string>(),owners=new Set<number>();for(const assignment of value.assignments){if(!cedarObject(assignment)||!cedarExact(assignment,'id,slot')||!stationIds.has(String(assignment.id))||visited.has(String(assignment.id))||assigned.has(String(assignment.id))||!cedarInteger(assignment.slot,0,3)||!slots.has(assignment.slot)||owners.has(assignment.slot))return null;assigned.add(String(assignment.id));owners.add(assignment.slot);}
 for(const event of value.events)if(!cedarObject(event)||!cedarExact(event,'t,kind,slot,station,score')||!cedarNumber(event.t,0,1e16)||!['start','station','home','assign','pause','resume','finish'].includes(String(event.kind))||!cedarInteger(event.slot,-1,3)||event.slot!==-1&&!slots.has(event.slot)||!(event.station===null||stationIds.has(String(event.station)))||!cedarInteger(event.score,0,1200))return null;
 const score=stations.filter(station=>visited.has(station.id)).reduce((sum,station)=>sum+station.points,0),complete=value.reason==='complete';if(value.score!==score||!cedarInteger(value.banked,0,1200)||value.banked!==(value.settled&&complete?score:0)||value.settled!==(value.phase==='finished')||(value.phase==='finished'?value.reason==='':value.reason!=='')||complete&&(!visited.size||value.players.length<2||value.players.some(player=>!player.returned)))return null;
 if(value.phase==='lobby'?(value.startAt!==null||value.endsAt!==null||value.pauseUntil!==null):(value.startAt===null||value.endsAt===null))return null;if((value.phase==='paused')!==(value.pauseUntil!==null)||!visited.size&&value.players.some(player=>player.returned))return null;
 return value as unknown as CedarTeamRoom;
}
