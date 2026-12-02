/** Rex <game88521@gmail.com>. Three explicit proposals; all players re-confirm every round. */
import {convoyDefinition,type ConvoyRouteId} from './frontier-convoy.ts';
import type {PulsePartyMode} from './pulse-party.ts';
export const ASTER_PARTY_PLAN_VERSION='aster-party-plan-v1';
const modes=['cruise','convoy','crown','chase','ctf','control','orienteer','dispatch'] as const;
export interface AsterPartySetting{mode:PulsePartyMode;weather:'dry'|'rain'|'night';route:ConvoyRouteId|null}
export interface AsterPartyPlanState{v:typeof ASTER_PARTY_PLAN_VERSION;votes:{slot:number;choices:AsterPartySetting[]}[];upcoming:AsterPartySetting[];current:AsterPartySetting|null}
const obj=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
export function parseAsterPartySetting(v:unknown,count?:number):AsterPartySetting|null{
 if(!obj(v))return null;
 if(Object.keys(v).sort().join(',')!=='mode,route,weather'||!modes.includes(v.mode as typeof modes[number])||!['dry','rain','night'].includes(String(v.weather))||(v.mode==='convoy'?!convoyDefinition(v.route):v.route!==null))return null;
 const x=v as unknown as AsterPartySetting;if(count!==undefined&&(count<2||count>4||['ctf','control','dispatch'].includes(x.mode)&&count!==4))return null;
 return{mode:x.mode,weather:x.weather,route:x.route};
}
export function parseAsterChoices(v:unknown,count:number):AsterPartySetting[]|null{if(!Array.isArray(v)||v.length<1||v.length>3)return null;const result=v.map(x=>parseAsterPartySetting(x,count));return result.some(x=>!x)?null:result as AsterPartySetting[];}
const key=(s:AsterPartySetting)=>[modes.indexOf(s.mode),['dry','rain','night'].indexOf(s.weather),s.route??''].join(':');
export function asterPlanChoice(votes:{slot:number;choices:AsterPartySetting[]}[],firstMode?:PulsePartyMode|null):AsterPartySetting[]{
 const selected:AsterPartySetting[]=[];for(let i=0;i<3;i++){
  const candidates=votes.flatMap(v=>v.choices[i]?[v.choices[i]]:[]);if(!candidates.length)break;
  const counts=modes.map(m=>candidates.filter(c=>c.mode===m).length),mode=i===0&&firstMode?firstMode:modes[counts.indexOf(Math.max(...counts))],eligible=candidates.filter(c=>c.mode===mode);
  const ranked=[...eligible].sort((a,b)=>eligible.filter(c=>key(c)===key(b)).length-eligible.filter(c=>key(c)===key(a)).length||key(a).localeCompare(key(b)));if(!ranked.length)break;selected.push({...ranked[0]});
 }return selected;
}
export function parseAsterPartyPlan(v:unknown,seats:number[],primary:{slot:number;mode:PulsePartyMode}[],selected:PulsePartyMode|null):AsterPartyPlanState|null{
 if(!obj(v)||Object.keys(v).sort().join(',')!=='current,upcoming,v,votes'||v.v!==ASTER_PARTY_PLAN_VERSION||!Array.isArray(v.votes)||v.votes.length!==primary.length||!Array.isArray(v.upcoming)||v.upcoming.length>3||v.current!==null&&!parseAsterPartySetting(v.current,seats.length))return null;
 const seen=new Set<number>();for(const row of v.votes){if(!obj(row)||Object.keys(row).sort().join(',')!=='choices,slot'||!Number.isInteger(row.slot)||!seats.includes(Number(row.slot))||seen.has(Number(row.slot)))return null;const choices=parseAsterChoices(row.choices,seats.length);if(!choices||primary.find(p=>p.slot===row.slot)?.mode!==choices[0].mode)return null;seen.add(Number(row.slot));}
 if(v.upcoming.some(x=>!parseAsterPartySetting(x,seats.length)))return null;
 if(v.votes.length&&JSON.stringify(v.upcoming)!==JSON.stringify(asterPlanChoice(v.votes as AsterPartyPlanState['votes'],selected)))return null;
 return structuredClone(v) as unknown as AsterPartyPlanState;
}
