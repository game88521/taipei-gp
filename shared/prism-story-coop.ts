/** Rex <game88521@gmail.com>. NG4 cooperation has its own protocol, records and recovery seat. */
import {parseCityRaceRoom,type CityRaceRoom} from './summit-city-race.ts';
export const PRISM_STORY_VERSION='prism-story-coop-v1';
export const PRISM_STORY_RECORDS_KEY='taipei-gp-prism-story-records-v1';
export const PRISM_STORY_VOTE_MS=30000;
export interface PrismStoryTask{id:string;role:string;seconds:number;required:number;done:boolean}
export interface PrismStoryDecision{stage:number;choice:0|1;reason:'all'|'timeout';hostTie:boolean}
export interface PrismStoryState{
 v:typeof PRISM_STORY_VERSION;revision:number;index:number;from:number;total:number;phase:'driving'|'vote'|'done';
 elapsed:number;stageTime:number;dwell:number;hits:number;gate:number;done:boolean;success:boolean;reason:string;
 path:number[];timedOut:number[];tasks:PrismStoryTask[];
 vote:{endsAt:number;hostId:string;ballots:Record<string,0|1>}|null;decisions:PrismStoryDecision[];
}
export interface PrismStoryRoom extends CityRaceRoom{storyVersion:typeof PRISM_STORY_VERSION;storyCode:string;branch:PrismStoryState|null;players:(CityRaceRoom['players'][number]&{needsConfirm:boolean})[]}
export interface PrismStoryRecord{id:string;code:string;at:number;seconds:number;players:number;success:boolean;ending:string;path:number[];timedOut:number[];decisions:PrismStoryDecision[]}
const obj=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const num=(v:unknown,a:number,b:number):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>=a&&v<=b;
const integer=(v:unknown,a:number,b:number):v is number=>Number.isSafeInteger(v)&&num(v,a,b);
const text=(v:unknown,max:number):v is string=>typeof v==='string'&&v.length<=max&&!/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f<>]/.test(v);
export const prismStoryCode=(v:unknown):v is string=>typeof v==='string'&&v.length<=22000&&/^NG4\.[A-Za-z0-9_-]{10,21000}\.[a-f0-9]{8}$/.test(v);
const ordered=(v:unknown):v is number[]=>Array.isArray(v)&&v.length<=11&&v.every((n,i,a)=>integer(n,0,10)&&(i===0||n>a[i-1]));
function decisions(v:unknown):v is PrismStoryDecision[]{return Array.isArray(v)&&v.length<=11&&v.every((d,i,a)=>obj(d)&&Object.keys(d).sort().join(',')==='choice,hostTie,reason,stage'&&integer(d.stage,0,10)&&integer(d.choice,0,1)&&['all','timeout'].includes(String(d.reason))&&typeof d.hostTie==='boolean'&&(i===0||Number(d.stage)>a[i-1].stage));}
export function parsePrismStoryState(v:unknown):PrismStoryState|null{
 if(!obj(v)||Object.keys(v).sort().join(',')!=='decisions,done,dwell,elapsed,from,gate,hits,index,path,phase,reason,revision,stageTime,success,tasks,timedOut,total,v,vote'||v.v!==PRISM_STORY_VERSION||!integer(v.revision,1,100000)||!integer(v.index,0,10)||!integer(v.from,-1,9)||Number(v.from)>=Number(v.index)||!integer(v.total,1,11)||Number(v.index)>=Number(v.total)||!['driving','vote','done'].includes(String(v.phase))||!num(v.elapsed,0,1801)||!num(v.stageTime,0,601)||!num(v.dwell,0,30)||!integer(v.hits,0,100000)||!integer(v.gate,0,700)||typeof v.done!=='boolean'||v.done!==(v.phase==='done')||typeof v.success!=='boolean'||v.success&&!v.done||!text(v.reason,180)||!ordered(v.path)||!ordered(v.timedOut)||v.timedOut.some(n=>!(v.path as number[]).includes(n))||!decisions(v.decisions)||!Array.isArray(v.tasks)||v.tasks.length<2||v.tasks.length>4)return null;
 const ids=new Set<string>();for(const t of v.tasks){if(!obj(t)||Object.keys(t).sort().join(',')!=='done,id,required,role,seconds'||typeof t.id!=='string'||!/^[a-f0-9]{20}$/.test(t.id)||ids.has(t.id)||!text(t.role,40)||!num(t.required,.1,30)||!num(t.seconds,0,t.required)||typeof t.done!=='boolean'||t.done!==(t.seconds>=t.required))return null;ids.add(t.id);}
 if(v.vote!==null){if(!obj(v.vote)||Object.keys(v.vote).sort().join(',')!=='ballots,endsAt,hostId'||!num(v.vote.endsAt,0,8.64e15)||typeof v.vote.hostId!=='string'||!ids.has(v.vote.hostId)||!obj(v.vote.ballots)||Object.keys(v.vote.ballots).some(id=>!ids.has(id)||!integer((v.vote as {ballots:Record<string,unknown>}).ballots[id],0,1)))return null;}
 if((v.phase==='vote')!==(v.vote!==null))return null;
 return structuredClone(v)as unknown as PrismStoryState;
}
export function parsePrismStoryRoom(v:unknown):PrismStoryRoom|null{
 const base=parseCityRaceRoom(v,1800000);if(!base||!obj(v)||v.storyVersion!==PRISM_STORY_VERSION||!prismStoryCode(v.storyCode)||!base.players.every(p=>typeof(p as unknown as Record<string,unknown>).needsConfirm==='boolean')||!(v.branch===null||parsePrismStoryState(v.branch)))return null;
 const state=v.branch as PrismStoryState|null;if(state&&(state.gate>base.route.gates.length||state.tasks.some(t=>!base.players.some(p=>p.id===t.id))&&base.phase!=='results'))return null;
 return v as unknown as PrismStoryRoom;
}
export function parsePrismStoryRecords(v:unknown):PrismStoryRecord[]|null{
 if(!Array.isArray(v)||v.length>40)return null;const ids=new Set();for(const r of v){if(!obj(r)||Object.keys(r).sort().join(',')!=='at,code,decisions,ending,id,path,players,seconds,success,timedOut'||typeof r.id!=='string'||!/^[a-f0-9]{24}$/.test(r.id)||ids.has(r.id)||!prismStoryCode(r.code)||!num(r.at,0,8.64e15)||!num(r.seconds,0,1801)||!integer(r.players,2,4)||typeof r.success!=='boolean'||!text(r.ending,180)||!ordered(r.path)||!ordered(r.timedOut)||r.timedOut.some(n=>!(r.path as number[]).includes(n))||!decisions(r.decisions))return null;ids.add(r.id);}return structuredClone(v)as PrismStoryRecord[];
}
