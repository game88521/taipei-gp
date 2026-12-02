/** Rex <game88521@gmail.com>. Stable party seats are distinct from the per-round physical car slots. */
import {parseAsterPartyPlan,parseAsterPartySetting,type AsterPartyPlanState,type AsterPartySetting} from './aster-party-plan.ts';
export const PULSE_PARTY_VERSION='pulse-social-party-v2';
export const PULSE_PARTY_MODES=['cruise','convoy','crown','chase','ctf','control','orienteer','dispatch'] as const;
export type PulsePartyMode=typeof PULSE_PARTY_MODES[number];
export const PULSE_TEAM_MODES=['ctf','control','dispatch'] as const;
export const pulsePartyMode=(v:unknown):v is PulsePartyMode=>PULSE_PARTY_MODES.includes(v as PulsePartyMode);
export const pulseTeamMode=(v:unknown)=>PULSE_TEAM_MODES.includes(v as typeof PULSE_TEAM_MODES[number]);
export const pulsePartyAllowed=(mode:unknown,count:number)=>pulsePartyMode(mode)&&count>=2&&count<=4&&(!pulseTeamMode(mode)||count===4);
export interface PulsePartyLineup{red:number[];blue:number[];redAward:number;blueAward:number}
export interface PulsePartyRound{settings?:AsterPartySetting;number:number;mode:PulsePartyMode;reason:string;awards:{slot:number;points:number}[];lineup:PulsePartyLineup|null}
export interface PulsePartyState{plan?:AsterPartyPlanState;v:typeof PULSE_PARTY_VERSION;ballot:number;rounds:PulsePartyRound[];scores:{slot:number;points:number}[];votes:{slot:number;mode:PulsePartyMode}[];selected:PulsePartyMode|null;teams:{policy:'fixed'|'rotate';seats:{seat:number;slot:number;name:string}[];pairings:{seats:number[];points:number;played:number}[]}}
const obj=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v),exact=(v:Record<string,unknown>,keys:string[])=>Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k)),int=(v:unknown,a:number,b:number):v is number=>Number.isSafeInteger(v)&&Number(v)>=a&&Number(v)<=b;
export function pulsePartyChoice(votes:{slot:number;mode:PulsePartyMode}[]):PulsePartyMode|null{if(!votes.length)return null;const counts=PULSE_PARTY_MODES.map(mode=>votes.filter(v=>v.mode===mode).length),max=Math.max(...counts);return PULSE_PARTY_MODES[counts.indexOf(max)];}
export function pulsePairings(rounds:PulsePartyRound[]){const pairs=new Map<string,{seats:number[];points:number;played:number}>();for(const r of rounds)if(r.lineup)for(const team of['red','blue'] as const){const seats=[...r.lineup[team]].sort((a,b)=>a-b),key=seats.join('-'),p=pairs.get(key)??{seats,points:0,played:0};p.points+=r.lineup[team==='red'?'redAward':'blueAward'];p.played++;pairs.set(key,p);}return[...pairs.values()].sort((a,b)=>a.seats[0]-b.seats[0]||a.seats[1]-b.seats[1]);}
export function parsePulsePartyState(v:unknown,physicalSlots?:number[]):PulsePartyState|null{
 if(!obj(v)||!exact(v,['v','ballot','rounds','scores','votes','selected','teams',...v.plan!==undefined?['plan']:[]])||v.v!==PULSE_PARTY_VERSION||!int(v.ballot,1,1e9)||!Array.isArray(v.rounds)||v.rounds.length>20||!Array.isArray(v.scores)||v.scores.length<2||v.scores.length>4||!Array.isArray(v.votes)||!obj(v.teams)||!exact(v.teams,['policy','seats','pairings'])||!['fixed','rotate'].includes(String(v.teams.policy))||!Array.isArray(v.teams.seats)||v.teams.seats.length!==v.scores.length||!Array.isArray(v.teams.pairings))return null;
 const seats=new Set<number>(),slots=new Set<number>();for(const row of v.teams.seats){if(!obj(row)||!exact(row,['seat','slot','name'])||!int(row.seat,0,3)||!int(row.slot,0,3)||seats.has(row.seat)||slots.has(row.slot)||typeof row.name!=='string'||!row.name||row.name.length>20||/[\x00-\x1f\x7f<>]/.test(row.name))return null;seats.add(row.seat);slots.add(row.slot);}
 if(physicalSlots&&(physicalSlots.length!==slots.size||physicalSlots.some(s=>!slots.has(s))))return null;
 const scores=new Set<number>();for(const row of v.scores)if(!obj(row)||!exact(row,['slot','points'])||!int(row.slot,0,3)||!seats.has(row.slot)||scores.has(row.slot)||!int(row.points,0,100))return null;else scores.add(row.slot);
 const voted=new Set<number>();for(const row of v.votes)if(!obj(row)||!exact(row,['slot','mode'])||!int(row.slot,0,3)||!seats.has(row.slot)||voted.has(row.slot)||!pulsePartyAllowed(row.mode,seats.size))return null;else voted.add(row.slot);
 if(v.selected!==pulsePartyChoice(v.votes as PulsePartyState['votes']))return null;
 if(v.plan!==undefined&&!parseAsterPartyPlan(v.plan,[...seats],v.votes as PulsePartyState['votes'],v.selected as PulsePartyState['selected']))return null;
 for(let i=0;i<v.rounds.length;i++){const r=v.rounds[i];if(!obj(r)||!exact(r,['number','mode','reason','awards','lineup',...r.settings!==undefined?['settings']:[]])||r.number!==i+1||!pulsePartyAllowed(r.mode,seats.size)||!['complete','timeout','captured','left','server-stall'].includes(String(r.reason))||!Array.isArray(r.awards)||r.awards.length!==seats.size)return null;const awarded=new Set<number>();for(const a of r.awards)if(!obj(a)||!exact(a,['slot','points'])||!int(a.slot,0,3)||!seats.has(a.slot)||awarded.has(a.slot)||!int(a.points,0,5))return null;else awarded.add(a.slot);
  if(r.settings!==undefined){const settings=parseAsterPartySetting(r.settings,seats.size);if(!v.plan||!settings||settings.mode!==r.mode)return null;}
  if(pulseTeamMode(r.mode)){const l=r.lineup;if(!obj(l)||!exact(l,['red','blue','redAward','blueAward'])||!Array.isArray(l.red)||!Array.isArray(l.blue)||l.red.length!==2||l.blue.length!==2||new Set([...l.red,...l.blue]).size!==4||[...l.red,...l.blue].some(s=>!seats.has(s))||!int(l.redAward,0,5)||!int(l.blueAward,0,5))return null;for(const a of r.awards)if(a.points!==(l.red.includes(a.slot)?l.redAward:l.blueAward))return null;
  }else if(r.lineup!==null)return null;
  if(['left','server-stall'].includes(String(r.reason))&&r.awards.some((a:{points:number})=>a.points!==0))return null;
 }
 for(const s of v.scores)if(s.points!==v.rounds.reduce((n:number,r:PulsePartyRound)=>n+(r.awards.find(a=>a.slot===s.slot)?.points??0),0))return null;
 if(JSON.stringify(v.teams.pairings)!==JSON.stringify(pulsePairings(v.rounds as PulsePartyRound[])))return null;
 return structuredClone(v) as unknown as PulsePartyState;
}
