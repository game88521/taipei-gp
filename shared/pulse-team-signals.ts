/** Rex <game88521@gmail.com>. Ephemeral, team-scoped intentions; never a source of actor positions. */
export const PULSE_TEAM_VERSION='pulse-team-signals-v1';
export const PULSE_TEAM_TTL_MS=8000;
export const PULSE_TEAM_COOLDOWN_MS=2000;
export const PULSE_SIGNAL_KINDS=['defend','escort','claim','goto'] as const;
export type PulseSignalKind=typeof PULSE_SIGNAL_KINDS[number];
export interface PulseTeamSignal{id:string;senderSlot:number;kind:PulseSignalKind;targetId:string;label:string;point:null|{x:number;y:number;z:number};createdAt:number;expiresAt:number;acknowledged:number[]}
export interface PulseTeamPacket{type:'team-signals';v:typeof PULSE_TEAM_VERSION;code:string;runId:string;revision:number;serverTime:number;signals:PulseTeamSignal[]}
const obj=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const exact=(v:Record<string,unknown>,keys:string)=>Object.keys(v).sort().join(',')===keys;
const num=(v:unknown,a:number,b:number):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>=a&&v<=b;
const integer=(v:unknown,a:number,b:number):v is number=>num(v,a,b)&&Number.isSafeInteger(v);
const text=(v:unknown,max:number):v is string=>typeof v==='string'&&v.length>0&&v.length<=max&&!/[\x00-\x1f\x7f<>]/.test(v);
/** Callers additionally match code/runId/revision to their current room and discard expired rows. */
export function parsePulseTeamPacket(raw:unknown):PulseTeamPacket|null{
 if(!obj(raw)||!exact(raw,'code,revision,runId,serverTime,signals,type,v')||raw.type!=='team-signals'||raw.v!==PULSE_TEAM_VERSION||!text(raw.code,12)||!text(raw.runId,40)||!integer(raw.revision,1,1e9)||!num(raw.serverTime,0,1e16)||!Array.isArray(raw.signals)||raw.signals.length>4)return null;
 const ids=new Set(),senders=new Set();for(const s of raw.signals){
  if(!obj(s)||!exact(s,'acknowledged,createdAt,expiresAt,id,kind,label,point,senderSlot,targetId')||typeof s.id!=='string'||!(/^[a-f0-9]{24}$/).test(s.id)||ids.has(s.id)||!integer(s.senderSlot,0,3)||senders.has(s.senderSlot)||!PULSE_SIGNAL_KINDS.includes(s.kind as PulseSignalKind)||!text(s.targetId,60)||!text(s.label,80)||!num(s.createdAt,0,raw.serverTime)||(!num(s.expiresAt,raw.serverTime,1e16)||s.expiresAt<=raw.serverTime)||s.expiresAt-s.createdAt!==PULSE_TEAM_TTL_MS||!Array.isArray(s.acknowledged)||s.acknowledged.length>3||new Set(s.acknowledged).size!==s.acknowledged.length||s.acknowledged.some(a=>!integer(a,0,3)||a===s.senderSlot))return null;
  if(s.kind==='escort'?(s.targetId!=='self'||s.point!==null):!obj(s.point)||!exact(s.point,'x,y,z')||!num(s.point.x,-15000,15000)||!num(s.point.z,-15000,15000)||!num(s.point.y,-150,800))return null;
  ids.add(s.id);senders.add(s.senderSlot);
 }
 return structuredClone(raw) as unknown as PulseTeamPacket;
}
