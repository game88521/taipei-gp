// Rex <game88521@gmail.com>. Separate authority and anonymous records for city games.
export const ASTER_GAMES_VERSION='aster-city-games-v1';
export const ASTER_GAMES_REPLAY_VERSION='aster-games-replay-v1';
export const ASTER_GAMES_GRACE_MS=15000;
export const ASTER_GAMES_DURATION_MS=360000;
export type AsterGameMode='dual'|'escort';
export type AsterGameRole='steer'|'pedals'|'escort';
export type AsterGamePhase='lobby'|'countdown'|'running'|'handoff'|'paused'|'finished';
export type AsterGameReason=''|'complete'|'timeout'|'disconnected'|'safety'|'aborted'|'simulation';
export interface AsterGamePose{x:number;z:number;y:number;h:number;vx:number;vz:number;w:number;vy:number;steer:number;pitch:number;roll:number}
export interface AsterGamePoint{x:number;z:number;y:number}
export interface AsterGameInput{steer:number;throttle:boolean;brake:boolean;active:boolean}
export interface AsterGamePlayer{id:string;slot:number;name:string;connected:boolean;ready:boolean;confirmed:boolean;neutral:boolean;role:AsterGameRole;team:number;epoch:number;ack:number;expiresAt:number|null}
export interface AsterGameActor{id:string;team:number;pose:AsterGamePose;next:number;arrived:boolean;splits:number[]}
export interface AsterGameEvent{t:number;kind:'start'|'gate'|'station'|'roles'|'pause'|'resume'|'collision'|'recovery'|'finish';slot:number;value:number}
export interface AsterGameRoom{v:typeof ASTER_GAMES_VERSION;code:string;runId:string;hostId:string;mode:AsterGameMode;phase:AsterGamePhase;reason:AsterGameReason;revision:number;serverTime:number;startAt:number|null;endsAt:number|null;leg:number;winner:number|null;players:AsterGamePlayer[];actors:AsterGameActor[];course:{path:AsterGamePoint[];gates:AsterGamePoint[];station:number;length:number};escort:{safety:number;nearby:number;recovering:boolean}|null;events:AsterGameEvent[]}
export interface AsterGamesReplay{v:typeof ASTER_GAMES_REPLAY_VERSION;mode:AsterGameMode;reason:Exclude<AsterGameReason,''>;duration:number;truncated:boolean;slots:number[];frames:{t:number;actors:{id:string;pose:AsterGamePose;next:number}[];safety:number|null}[];events:AsterGameEvent[]}
const obj=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x);
const num=(x:unknown,a:number,b:number):x is number=>typeof x==='number'&&Number.isFinite(x)&&x>=a&&x<=b;
const int=(x:unknown,a:number,b:number):x is number=>num(x,a,b)&&Number.isSafeInteger(x);
const keys=(x:Record<string,unknown>,fields:string)=>Object.keys(x).sort().join(',')===fields.split(',').sort().join(',');
export const asterGamesCode=(x:unknown):x is string=>typeof x==='string'&&/^[A-HJ-NP-Z2-9]{6}$/.test(x);
const hex=(x:unknown,n:number):x is string=>typeof x==='string'&&new RegExp('^[a-f0-9]{'+n+'}$').test(x);
const modes=['dual','escort'],phases=['lobby','countdown','running','handoff','paused','finished'],reasons=['','complete','timeout','disconnected','safety','aborted','simulation'];
export function parseAsterGameInput(x:unknown,role:AsterGameRole):AsterGameInput|null{
 if(!obj(x)||!keys(x,'steer,throttle,brake,active')||!num(x.steer,-1,1)||typeof x.throttle!=='boolean'||typeof x.brake!=='boolean'||typeof x.active!=='boolean'||x.throttle&&x.brake||!x.active&&(x.steer!==0||x.throttle||x.brake)||role==='steer'&&(x.throttle||x.brake)||role==='pedals'&&x.steer!==0)return null;
 return{steer:x.steer,throttle:x.throttle,brake:x.brake,active:x.active};
}
export const asterGameNeutral=(x:AsterGameInput)=>x.steer===0&&!x.throttle&&!x.brake;
function point(x:unknown):x is AsterGamePoint{return obj(x)&&keys(x,'x,z,y')&&num(x.x,-12000,12000)&&num(x.z,-12000,12000)&&num(x.y,-100,700);}
export function validAsterGamePose(x:unknown):x is AsterGamePose{return obj(x)&&keys(x,'x,z,y,h,vx,vz,w,vy,steer,pitch,roll')&&num(x.x,-12000,12000)&&num(x.z,-12000,12000)&&num(x.y,-100,700)&&num(x.h,-Math.PI-1e-9,Math.PI+1e-9)&&['vx','vz','vy'].every(k=>num(x[k],-150,150))&&num(x.w,-10,10)&&num(x.steer,-2,2)&&num(x.pitch,-4,4)&&num(x.roll,-4,4);}
function event(x:unknown):x is AsterGameEvent{return obj(x)&&keys(x,'t,kind,slot,value')&&num(x.t,0,400000)&&['start','gate','station','roles','pause','resume','collision','recovery','finish'].includes(String(x.kind))&&int(x.slot,-1,4)&&num(x.value,-1,1000000);}
export function parseAsterGameRoom(x:unknown):AsterGameRoom|null{
 if(!obj(x)||!keys(x,'v,code,runId,hostId,mode,phase,reason,revision,serverTime,startAt,endsAt,leg,winner,players,actors,course,escort,events')||x.v!==ASTER_GAMES_VERSION||!asterGamesCode(x.code)||!hex(x.runId,24)||!hex(x.hostId,20)||!modes.includes(String(x.mode))||!phases.includes(String(x.phase))||!reasons.includes(String(x.reason))||!int(x.revision,1,1e9)||!num(x.serverTime,0,1e16)||!int(x.leg,0,1)||!(x.winner===null||int(x.winner,0,1))||!Array.isArray(x.players)||x.players.length<1||x.players.length>4||!Array.isArray(x.actors)||!obj(x.course)||!keys(x.course,'path,gates,station,length')||!Array.isArray(x.course.path)||x.course.path.length<2||x.course.path.length>600||!x.course.path.every(point)||!Array.isArray(x.course.gates)||x.course.gates.length<4||x.course.gates.length>80||!x.course.gates.every(point)||!int(x.course.station,1,x.course.gates.length-2)||!num(x.course.length,100,2000)||!Array.isArray(x.events)||x.events.length>16||!x.events.every(event))return null;
 if(![x.startAt,x.endsAt].every(t=>t===null||num(t,0,1e16))||(x.phase==='finished'?x.reason==='':x.reason!==''))return null;
 if(x.phase==='lobby'?(x.startAt!==null||x.endsAt!==null):(x.startAt===null||x.endsAt===null))return null;
 const ids=new Set(),slots=new Set();
 for(const p of x.players){if(!obj(p)||!keys(p,'id,slot,name,connected,ready,confirmed,neutral,role,team,epoch,ack,expiresAt')||!hex(p.id,20)||ids.has(p.id)||!int(p.slot,0,3)||slots.has(p.slot)||typeof p.name!=='string'||p.name.length<1||p.name.length>20||/[\x00-\x1f\x7f<>]/.test(p.name)||!['connected','ready','confirmed','neutral'].every(k=>typeof p[k]==='boolean')||!['steer','pedals','escort'].includes(String(p.role))||!int(p.team,0,3)||!int(p.epoch,0,1e9)||!int(p.ack,0,1e9)||!(p.expiresAt===null||num(p.expiresAt,0,1e16)))return null;ids.add(p.id);slots.add(p.slot);if(x.mode==='escort'?(p.role!=='escort'||p.team!==p.slot):(p.role!==(p.slot%2===x.leg?'steer':'pedals')||p.team!==Math.floor(p.slot/2)))return null;}
 if(!ids.has(x.hostId))return null;
 const actorIds=new Set();for(const a of x.actors){if(!obj(a)||!keys(a,'id,team,pose,next,arrived,splits')||typeof a.id!=='string'||!(/^(team-[01]|player-[0-3]|target)$/.test(a.id))||actorIds.has(a.id)||!int(a.team,-1,3)||!validAsterGamePose(a.pose)||!int(a.next,0,x.course.gates.length)||typeof a.arrived!=='boolean'||!Array.isArray(a.splits)||a.splits.length>2||!a.splits.every(v=>num(v,0,400000)))return null;actorIds.add(a.id);}
 if(x.mode==='dual'){if(x.escort!==null||x.actors.length!==Math.ceil(x.players.length/2)||x.players.some((p,i)=>p.slot!==i)||x.actors.some((a,i)=>a.id!=='team-'+i||a.team!==i)||x.winner!==null&&!x.actors.some(a=>a.team===x.winner)||!['lobby','finished'].includes(String(x.phase))&&![2,4].includes(x.players.length))return null;}
 else{if(x.leg!==0||x.winner!==null||x.actors.length!==x.players.length+1||!actorIds.has('target')||x.players.some(p=>!obj(p)||!actorIds.has('player-'+p.slot))||x.actors.some(a=>a.id==='target'?a.team!==-1:a.team!==Number(a.id.slice(-1))||a.next!==0||a.arrived||a.splits.length!==0)||!obj(x.escort)||!keys(x.escort,'safety,nearby,recovering')||!num(x.escort.safety,0,100)||!int(x.escort.nearby,0,4)||typeof x.escort.recovering!=='boolean')return null;}
 return x as unknown as AsterGameRoom;
}
export function parseAsterGamesReplay(x:unknown):AsterGamesReplay|null{
 if(!obj(x)||!keys(x,'v,mode,reason,duration,truncated,slots,frames,events')||x.v!==ASTER_GAMES_REPLAY_VERSION||!modes.includes(String(x.mode))||!reasons.slice(1).includes(String(x.reason))||!num(x.duration,0,400000)||typeof x.truncated!=='boolean'||!Array.isArray(x.slots)||x.slots.length<1||x.slots.length>4||!x.slots.every(s=>int(s,0,3))||new Set(x.slots).size!==x.slots.length||x.mode==='dual'&&![2,4].includes(x.slots.length)||!Array.isArray(x.frames)||x.frames.length<1||x.frames.length>2000||!Array.isArray(x.events)||x.events.length>1000||!x.events.every(event))return null;
 let last=-1;for(const f of x.frames){if(!obj(f)||!keys(f,'t,actors,safety')||!num(f.t,0,x.duration)||f.t<last||!Array.isArray(f.actors)||f.actors.length!==(x.mode==='dual'?x.slots.length/2:x.slots.length+1)||!(x.mode==='dual'?f.safety===null:num(f.safety,0,100)))return null;last=f.t;const seen=new Set();for(const a of f.actors){if(!obj(a)||!keys(a,'id,pose,next')||typeof a.id!=='string'||seen.has(a.id)||!validAsterGamePose(a.pose)||!int(a.next,0,80)||!(x.mode==='dual'?['team-0','team-1'].slice(0,x.slots.length/2).includes(a.id):['target',...x.slots.map(s=>'player-'+s)].includes(a.id)))return null;seen.add(a.id);}}
 const duration=x.duration;if(x.events.some(e=>e.t>duration))return null;return x as unknown as AsterGamesReplay;
}
