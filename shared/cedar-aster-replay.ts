// Rex <game88521@gmail.com>. A separate envelope; the Aster v1 wire/archive contract stays strict.
import {ASTER_GAMES_VERSION,parseAsterGamesReplay,type AsterGamesReplay,type AsterGameRoom,type AsterGamePoint} from './aster-games.ts';
export const CEDAR_ASTER_REPLAY_VERSION='cedar-aster-replay-v1';
export const CEDAR_ASTER_REPLAY_MAX_CHARS=2_400_000;
export interface CedarAsterReplay{schema:1;version:typeof CEDAR_ASTER_REPLAY_VERSION;cityStamp:string;rulesVersion:typeof ASTER_GAMES_VERSION;course:AsterGameRoom['course'];record:AsterGamesReplay}
const object=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value);
const exact=(value:Record<string,unknown>,keys:string)=>Object.keys(value).sort().join(',')===keys.split(',').sort().join(',');
const finite=(value:unknown,min:number,max:number):value is number=>typeof value==='number'&&Number.isFinite(value)&&value>=min&&value<=max;
const point=(value:unknown):value is AsterGamePoint=>object(value)&&exact(value,'x,y,z')&&finite(value.x,-15000,15000)&&finite(value.z,-15000,15000)&&finite(value.y,-150,800);
const stamp=(value:unknown):value is string=>typeof value==='string'&&value.length>0&&value.length<=120&&!/[\x00-\x20\x7f<>]/u.test(value);
export function parseCedarAsterReplay(value:unknown,expectedCityStamp:string):CedarAsterReplay|null{
 if(!object(value)||!exact(value,'schema,version,cityStamp,rulesVersion,course,record')||value.schema!==1||value.version!==CEDAR_ASTER_REPLAY_VERSION||!stamp(expectedCityStamp)||value.cityStamp!==expectedCityStamp||value.rulesVersion!==ASTER_GAMES_VERSION)return null;
 const course=value.course;if(!object(course)||!exact(course,'path,gates,station,length')||!Array.isArray(course.path)||course.path.length<2||course.path.length>600||!course.path.every(point)||!Array.isArray(course.gates)||course.gates.length<4||course.gates.length>80||!course.gates.every(point)||!Number.isSafeInteger(course.station)||!finite(course.station,1,course.gates.length-2)||!finite(course.length,100,2000))return null;
 const gateCount=course.gates.length,record=parseAsterGamesReplay(value.record);if(!record||record.frames[0].t!==0||Math.abs(record.frames.at(-1)!.t-record.duration)>1||record.frames.some(frame=>frame.actors.some(actor=>actor.next>gateCount)))return null;
 return value as unknown as CedarAsterReplay;
}
/** Stamp must come from the server's own validated city catalog, never inferred from an imported legacy file. */
export function createCedarAsterReplay(record:AsterGamesReplay,course:AsterGameRoom['course'],cityStamp:string):CedarAsterReplay{
 const value={schema:1,version:CEDAR_ASTER_REPLAY_VERSION,cityStamp,rulesVersion:ASTER_GAMES_VERSION,course,record};
 const parsed=parseCedarAsterReplay(value,cityStamp);if(!parsed)throw Error('無法打包帶地圖識別的Aster匿名記錄');return structuredClone(parsed);
}
