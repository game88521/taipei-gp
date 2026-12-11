/** Rex <game88521@gmail.com>. Dawn controls-only room contracts; actors never live in player metadata. */
import {parseCedarControl,validCedarPose,type CedarControl,type CedarPose,type CedarPoint} from './cedar-city-games.ts';
export type DawnControl=CedarControl;export type DawnPose=CedarPose;export type DawnPoint=CedarPoint;
export type DawnMode='hide'|'puzzle'|'ball';
export type DawnPhase='lobby'|'countdown'|'running'|'intermission'|'paused'|'finished';
export type DawnReason=''|'complete'|'timeout'|'aborted'|'disconnected'|'simulation';
export const DAWN_GRACE_MS=15000,DAWN_NEUTRAL_MS=650,DAWN_STEP_MS=1000/60;
export interface DawnArena{map:string;id:string;center:DawnPoint;h:number;width:number;length:number;path:DawnPoint[]}
export interface DawnPlayer{id:string;slot:number;name:string;connected:boolean;ready:boolean;confirmed:boolean;epoch:number;ack:number;expiresAt:number|null;role:string}
export interface DawnActor{slot:number;pose:DawnPose}
export const DAWN_EVENT_KINDS=['start','round','search','clue','found','hidden','puzzle','reset','goal','pause','confirm','finish'] as const;
export interface DawnEvent{seq:number;t:number;kind:typeof DAWN_EVENT_KINDS[number];slot:number;value:number}
export interface DawnRoom<D>{v:string;mode:DawnMode;code:string;runId:string;hostId:string;revision:number;phase:DawnPhase;reason:DawnReason;serverTime:number;startAt:number|null;endsAt:number|null;pauseUntil:number|null;viewerSlot:number;capacity:2|4;arena:DawnArena;players:DawnPlayer[];actors:DawnActor[];data:D;events:DawnEvent[]}
export const dawnObject=(v:unknown):v is Record<string,any>=>!!v&&typeof v==='object'&&!Array.isArray(v);
export const dawnExact=(v:Record<string,any>,keys:string)=>Object.keys(v).sort().join(',')===keys.split(',').sort().join(',');
export const dawnNumber=(v:unknown,min:number,max:number):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
export const dawnInteger=(v:unknown,min:number,max:number):v is number=>dawnNumber(v,min,max)&&Number.isSafeInteger(v);
export const dawnText=(v:unknown,max=80):v is string=>typeof v==='string'&&v.length>0&&v.length<=max&&!/[\x00-\x1f\x7f<>]/u.test(v);
export const dawnCode=(v:unknown):v is string=>typeof v==='string'&&/^[A-HJ-NP-Z2-9]{6}$/.test(v);
export const dawnHex=(v:unknown,n:number):v is string=>typeof v==='string'&&new RegExp('^[a-f0-9]{'+n+'}$').test(v);
export const dawnPoint=(v:unknown):v is DawnPoint=>dawnObject(v)&&dawnExact(v,'x,y,z')&&dawnNumber(v.x,-12000,12000)&&dawnNumber(v.z,-12000,12000)&&dawnNumber(v.y,-100,700);
export function validDawnArena(v:unknown):v is DawnArena{return dawnObject(v)&&dawnExact(v,'map,id,center,h,width,length,path')&&dawnText(v.map,80)&&dawnText(v.id,60)&&dawnPoint(v.center)&&dawnNumber(v.h,-Math.PI,Math.PI)&&dawnNumber(v.width,8,400)&&dawnNumber(v.length,20,600)&&Array.isArray(v.path)&&v.path.length>=2&&v.path.length<=100&&v.path.every(dawnPoint);}
export function validDawnEvent(v:unknown):v is DawnEvent{return dawnObject(v)&&dawnExact(v,'seq,t,kind,slot,value')&&dawnInteger(v.seq,1,100000)&&dawnInteger(v.t,0,600000)&&(DAWN_EVENT_KINDS as readonly unknown[]).includes(v.kind)&&dawnInteger(v.slot,-1,3)&&dawnNumber(v.value,-1e6,1e6);}
export function parseDawnRoom<D>(raw:unknown,mode:DawnMode,version:string,validData:(data:unknown,room:DawnRoom<D>)=>boolean):DawnRoom<D>|null{
 if(!dawnObject(raw)||!dawnExact(raw,'v,mode,code,runId,hostId,revision,phase,reason,serverTime,startAt,endsAt,pauseUntil,viewerSlot,capacity,arena,players,actors,data,events')||raw.v!==version||raw.mode!==mode||!dawnCode(raw.code)||!dawnHex(raw.runId,24)||!dawnHex(raw.hostId,20)||!dawnInteger(raw.revision,1,1e9)||!['lobby','countdown','running','intermission','paused','finished'].includes(raw.phase)||!['','complete','timeout','aborted','disconnected','simulation'].includes(raw.reason)||!dawnNumber(raw.serverTime,0,1e16)||![raw.startAt,raw.endsAt,raw.pauseUntil].every(v=>v===null||dawnNumber(v,0,1e16))||!dawnInteger(raw.viewerSlot,0,3)||![2,4].includes(raw.capacity)||!validDawnArena(raw.arena)||!Array.isArray(raw.players)||raw.players.length<1||raw.players.length>raw.capacity||!Array.isArray(raw.actors)||raw.actors.length<1||raw.actors.length>raw.players.length||!Array.isArray(raw.events)||raw.events.length>24||!raw.events.every(validDawnEvent))return null;
 const slots=new Set<number>(),ids=new Set<string>();for(const p of raw.players){if(!dawnObject(p)||!dawnExact(p,'id,slot,name,connected,ready,confirmed,epoch,ack,expiresAt,role')||!dawnHex(p.id,20)||ids.has(p.id)||!dawnInteger(p.slot,0,raw.capacity-1)||slots.has(p.slot)||!dawnText(p.name,20)||typeof p.connected!=='boolean'||typeof p.ready!=='boolean'||typeof p.confirmed!=='boolean'||!dawnInteger(p.epoch,0,1e9)||!dawnInteger(p.ack,0,1e9)||!(p.expiresAt===null||dawnNumber(p.expiresAt,0,1e16))||!dawnText(p.role,20))return null;ids.add(p.id);slots.add(p.slot);}
 if(!ids.has(raw.hostId)||!slots.has(raw.viewerSlot)||(raw.phase==='finished'?raw.reason==='':raw.reason!==''))return null;
 if(!['lobby','finished'].includes(raw.phase)&&raw.players.length!==raw.capacity)return null;
 if(raw.phase==='lobby'?(raw.startAt!==null||raw.endsAt!==null):raw.startAt===null||raw.endsAt===null)return null;
 if((raw.phase==='paused')!==(raw.pauseUntil!==null))return null;
 const seen=new Set<number>();for(const a of raw.actors){if(!dawnObject(a)||!dawnExact(a,'slot,pose')||!slots.has(a.slot)||seen.has(a.slot)||!validCedarPose(a.pose))return null;seen.add(a.slot);}if(!seen.has(raw.viewerSlot))return null;
 const room=raw as unknown as DawnRoom<D>;return validData(raw.data,room)?room:null;
}
/** Includes context, never pose/velocity/score. Each mode validates its remaining action fields. */
export function parseDawnInput(raw:unknown):DawnControl|null{return parseCedarControl(raw);}
