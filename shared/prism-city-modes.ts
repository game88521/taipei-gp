/** Rex <game88521@gmail.com>. Authority-owned practice and control point contracts. */
import {ctfTeam,type CtfPoint,type CtfTeam} from './lantern-ctf.ts';
export const CTF_PRACTICE_VERSION='prism-ctf-practice-v1';
export const CONTROL_VERSION='prism-city-control-v1';
export const CTF_REPLAY_VERSION='prism-ctf-replay-v1';
export const CONTROL_DURATION_MS=180000,CONTROL_ROTATION_MS=60000,CONTROL_RADIUS=24;
export const PRACTICE_LESSONS=['scrimmage','capture','escort','defend'] as const;
export type PracticeLesson=typeof PRACTICE_LESSONS[number];
export interface CtfPractice {v:typeof CTF_PRACTICE_VERSION;lesson:PracticeLesson;completed:boolean}
export interface ControlSummary {scores:{red:number;blue:number};winner:CtfTeam|'draw'|null}
export interface ControlState extends ControlSummary {v:typeof CONTROL_VERSION;points:CtfPoint[];active:number;nextAt:number;owner:CtfTeam|'contested'|'empty';events:number}
export const PRACTICE_LABELS:Record<PracticeLesson,string>={scrimmage:'自由練習：三分鐘攻防',capture:'取旗短關：由真人取得敵旗',escort:'護送短關：在基地旁護送隊友得分',defend:'防守短關：由真人歸還掉落的己旗'};
export const PRACTICE_RULES='1～2位真人同屬紅隊，AI補足四台車。AI遵守道路、車輛物理與相同取還旗規則；沒有傳送或自動得分。短關成功即結束，最長三分鐘。練習結果不寫入真人搶旗戰績。';
export const CONTROL_RULES='四位真人2對2，同款轎車，三秒倒數後進行三分鐘。A／B／C三個真道路據點每60秒依序啟用；同層24公尺內、低於28.8km/h的有效車手可占領。只有一隊在場時累積占領秒數，雙隊爭奪立即停分。時間到累積較多者勝，同分平手。斷線不占領，15秒原席保留；永久離席或服務中斷不頒勝負。';
const obj=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const exact=(v:Record<string,unknown>,keys:string[])=>Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const n=(v:unknown,lo:number,hi:number):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>=lo&&v<=hi;
export function parseCtfPractice(raw:unknown):CtfPractice|null{if(!obj(raw)||!exact(raw,['v','lesson','completed'])||raw.v!==CTF_PRACTICE_VERSION||!PRACTICE_LESSONS.includes(raw.lesson as PracticeLesson)||typeof raw.completed!=='boolean')return null;return{v:CTF_PRACTICE_VERSION,lesson:raw.lesson as PracticeLesson,completed:raw.completed};}
export function parseControlSummary(raw:unknown):ControlSummary|null{if(!obj(raw)||!exact(raw,['scores','winner'])||!obj(raw.scores)||!exact(raw.scores,['red','blue'])||!n(raw.scores.red,0,CONTROL_DURATION_MS)||!n(raw.scores.blue,0,CONTROL_DURATION_MS)||!Number.isInteger(raw.scores.red)||!Number.isInteger(raw.scores.blue)||raw.scores.red+raw.scores.blue>CONTROL_DURATION_MS+1||!['red','blue','draw',null].includes(raw.winner as null))return null;const {red,blue}=raw.scores;if(raw.winner==='red'&&red<=blue||raw.winner==='blue'&&blue<=red||raw.winner==='draw'&&red!==blue)return null;return{scores:{red,blue},winner:raw.winner as ControlSummary['winner']};}
export function parseControlState(raw:unknown):ControlState|null{
 if(!obj(raw)||!exact(raw,['v','points','active','nextAt','owner','events','scores','winner'])||raw.v!==CONTROL_VERSION||!Array.isArray(raw.points)||raw.points.length!==3||!Number.isInteger(raw.active)||!n(raw.active,0,2)||!n(raw.nextAt,0,1e16)||!['red','blue','contested','empty'].includes(String(raw.owner))||!Number.isSafeInteger(raw.events)||!n(raw.events,0,100000)||!parseControlSummary({scores:raw.scores,winner:raw.winner}))return null;
 for(const p of raw.points)if(!obj(p)||!exact(p,['x','y','z','h'])||!n(p.x,-12000,12000)||!n(p.z,-12000,12000)||!n(p.y,-120,600)||!n(p.h,-Math.PI,Math.PI))return null;
 for(let i=0;i<3;i++)for(let j=i+1;j<3;j++)if(Math.hypot(Number(raw.points[i].x)-Number(raw.points[j].x),Number(raw.points[i].z)-Number(raw.points[j].z))<35)return null;
 return structuredClone(raw) as unknown as ControlState;
}
export const controlTeam=ctfTeam;
export function controlReadout(state:ControlState){return `據點${'ABC'[state.active]} · ${state.owner==='contested'?'雙方爭奪，暫停計分':state.owner==='empty'?'等待占領':state.owner==='red'?'紅隊占領':'藍隊占領'} · 紅 ${(state.scores.red/1000).toFixed(1)}秒：${(state.scores.blue/1000).toFixed(1)}秒 藍`;}
