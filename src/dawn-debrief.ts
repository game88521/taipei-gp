/** Rex <game88521@gmail.com>. Read-only reports, separate from official results and imported replay rewards. */
import type {AnalysisDriver,AnalysisLap} from './race-analysis';
import type {AuroraStrategySession} from './aurora-strategy';
export const DAWN_GP_KEY='taipei-gp-dawn-gp-reports-v1';
export const DAWN_GP_LIMIT=5,DAWN_GP_MAX_CHARS=1_200_000,DAWN_GP_MAX_BYTES=1_200_000;
export interface DawnRaceContext{circuit:string;stamp:string;physics:string;rules:string;difficulty:string;laps:number;assist:boolean}
export interface DawnStrategySummary{context:{trackId:string;trackStamp:string;rules:string;laps:number};name:string;expected:{min:number;max:number};actualSeconds:number;observedLaps:number;complete:boolean;finished:boolean;stops:{lap:number;compound:string}[]}
export type DawnConditionStatus='stable'|'changed'|'unknown';
export interface DawnGpReport{type:'taipei-gp-dawn-gp-report';v:1;id:string;at:number;context:DawnRaceContext;conditionStatus:DawnConditionStatus;drivers:AnalysisDriver[];strategy:DawnStrategySummary|null}
export interface DawnGpData{v:1;reports:DawnGpReport[]}
const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const exact=(v:Record<string,unknown>,keys:string)=>Object.keys(v).sort().join(',')===keys.split(',').sort().join(',');
const number=(v:unknown,min=0,max=1e12):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
const integer=(v:unknown,min:number,max:number)=>number(v,min,max)&&Number.isSafeInteger(v);
const text=(v:unknown,max=160):v is string=>typeof v==='string'&&v.length>0&&v.length<=max&&!/[\x00-\x1f<>]/u.test(v);
function lap(v:unknown):v is AnalysisLap{
 if(!object(v)||!exact(v,'lap,time,compound,endCompound,wear,wet,safetyCar,pit,partial,invalid,conditionsUnknown,stint'))return false;
 return integer(v.lap,1,10000)&&(v.time===null||number(v.time,.000001,86400))&&integer(v.compound,0,3)&&integer(v.endCompound,0,3)&&number(v.wear,0,1)&&integer(v.stint,1,10000)&&['wet','safetyCar','pit','partial','invalid','conditionsUnknown'].every(k=>typeof v[k]==='boolean')&&v.partial===(v.time===null)&&(v.pit===true||v.compound===v.endCompound);
}
function driver(v:unknown):v is AnalysisDriver{
 if(!object(v)||!exact(v,'name,laps,stops,truncated,incomplete')||!text(v.name,40)||typeof v.truncated!=='boolean'||typeof v.incomplete!=='boolean'||!Array.isArray(v.laps)||v.laps.length>100||!v.laps.every(lap)||new Set(v.laps.map(l=>l.lap)).size!==v.laps.length||!Array.isArray(v.stops)||v.stops.length>100)return false;
 return v.stops.every(s=>object(s)&&exact(s,'lap,time,compound,count,uncertain')&&integer(s.lap,0,10000)&&number(s.time,0,86400)&&integer(s.compound,0,3)&&integer(s.count,1,10000)&&typeof s.uncertain==='boolean');
}
export function parseDawnGpReport(value:unknown):DawnGpReport|null{
 if(!object(value)||!exact(value,'type,v,id,at,context,conditionStatus,drivers,strategy')||value.type!=='taipei-gp-dawn-gp-report'||value.v!==1||!['stable','changed','unknown'].includes(String(value.conditionStatus))||typeof value.id!=='string'||!/^[a-f0-9]{24}$/u.test(value.id)||!integer(value.at,0,8.64e15)||!object(value.context))return null;
 const c=value.context;if(!exact(c,'circuit,stamp,physics,rules,difficulty,laps,assist')||![c.circuit,c.stamp,c.physics,c.rules,c.difficulty].every(v=>text(v))||!integer(c.laps,1,100)||typeof c.assist!=='boolean'||!Array.isArray(value.drivers)||value.drivers.length<1||value.drivers.length>24||!value.drivers.every(driver)||new Set(value.drivers.map(d=>d.name)).size!==value.drivers.length)return null;
 const s=value.strategy;if(s!==null&&(!object(s)||!exact(s,'context,name,expected,actualSeconds,observedLaps,complete,finished,stops')||!object(s.context)||!exact(s.context,'trackId,trackStamp,rules,laps')||s.context.trackId!==c.circuit||s.context.trackStamp!==c.stamp||s.context.rules!==c.rules||s.context.laps!==c.laps||!text(s.name,30)||!object(s.expected)||!exact(s.expected,'min,max')||!number(s.expected.min,0,86400)||!number(s.expected.max,s.expected.min as number,86400)||!number(s.actualSeconds,0,86400)||!integer(s.observedLaps,0,c.laps as number)||typeof s.complete!=='boolean'||s.complete!==(s.observedLaps===c.laps)||typeof s.finished!=='boolean'||!Array.isArray(s.stops)||s.stops.length>8||!s.stops.every((p,i,all)=>object(p)&&exact(p,'lap,compound')&&integer(p.lap,1,(c.laps as number)-1)&&(!i||(all[i-1] as {lap:number}).lap<Number(p.lap))&&['soft','medium','hard','wet'].includes(String(p.compound)))))return null;
 return structuredClone(value) as unknown as DawnGpReport;
}
export function parseDawnGpData(value:unknown):DawnGpData|null{
 if(!object(value)||!exact(value,'v,reports')||value.v!==1||!Array.isArray(value.reports)||value.reports.length>DAWN_GP_LIMIT)return null;
 try{const raw=JSON.stringify(value);if(raw.length>DAWN_GP_MAX_CHARS||new TextEncoder().encode(raw).length>DAWN_GP_MAX_BYTES)return null;}catch{return null;}
 const reports=value.reports.map(parseDawnGpReport);if(reports.some(r=>!r)||new Set(reports.map(r=>r!.id)).size!==reports.length)return null;return{v:1,reports:reports as DawnGpReport[]};
}
export function createDawnGpReport(context:DawnRaceContext,drivers:AnalysisDriver[],strategy:ReturnType<AuroraStrategySession['report']>,id:string,at=Date.now(),conditionStatus:DawnConditionStatus='unknown'):DawnGpReport|null{
 const matches=strategy&&strategy.context.trackId===context.circuit&&strategy.context.trackStamp===context.stamp&&strategy.context.rules===context.rules&&strategy.context.laps===context.laps;
 const summary:DawnStrategySummary|null=strategy&&matches?{context:{trackId:strategy.context.trackId,trackStamp:strategy.context.trackStamp,rules:strategy.context.rules,laps:strategy.context.laps},name:strategy.plan.name,expected:{...strategy.expectedSeconds},actualSeconds:strategy.actualSeconds,observedLaps:strategy.actual.length,complete:strategy.complete,finished:strategy.finished,stops:strategy.plan.stops.map(p=>({...p}))}:null;
 return parseDawnGpReport({type:'taipei-gp-dawn-gp-report',v:1,id,at,context,conditionStatus,drivers,strategy:summary});
}
/** Comparable laps must be complete, valid, dry, outside pit/SC and without sampling gaps. */
export function dawnComparableLaps(d:AnalysisDriver){return d.laps.filter(l=>l.time!==null&&!l.wet&&!l.safetyCar&&!l.pit&&!l.partial&&!l.invalid&&!l.conditionsUnknown);}
export function dawnRaceComparison(a:DawnGpReport,b:DawnGpReport,name:string,compound?:number){
 if(a.conditionStatus!=='stable'||b.conditionStatus!=='stable')return{comparable:false,reason:a.conditionStatus==='changed'||b.conditionStatus==='changed'?'採樣期間條件曾改變，不能作為同條件比較':'採樣條件未全程確認（例如續賽），資料不足以同條件比較',a:null,b:null,difference:null};
 const same=(Object.keys(a.context) as (keyof DawnRaceContext)[]).every(k=>a.context[k]===b.context[k]);
 if(!same)return{comparable:false,reason:'賽道版本、物理、規則、難度、圈數或輔助不同',a:null,b:null,difference:null};
 const mean=(r:DawnGpReport)=>{const d=r.drivers.find(d=>d.name===name),laps=d?dawnComparableLaps(d).filter(l=>compound===undefined||l.compound===compound):[];return laps.length?laps.reduce((sum,l)=>sum+l.time!,0)/laps.length:null;},x=mean(a),y=mean(b);
 return{comparable:x!==null&&y!==null,reason:x===null||y===null?'沒有可比較的完整有效乾地圈':'僅比較完整有效乾地、非安全車及非進出站圈；交通、胎耗等條件仍可能不同，不是因果或彎角遙測結論',a:x,b:y,difference:x!==null&&y!==null?x-y:null};
}
export interface DawnGpReplacement{id:string;expected:DawnGpReport}
export class DawnGpArchive{
 private raw:string|null=null;private rows:DawnGpReport[]=[];error='';blocked=false;
 constructor(private storage:Pick<Storage,'getItem'|'setItem'>|null,private canWrite:()=>boolean=()=>false){try{if(!storage)throw Error();this.raw=storage.getItem(DAWN_GP_KEY);if(this.raw!==null){if(!this.bounded(this.raw))throw Error();const parsed=parseDawnGpData(JSON.parse(this.raw));if(!parsed)throw Error();this.rows=parsed.reports;}}catch{this.blocked=true;this.error='原賽後報告格式無法讀取，原文保留；請先備份。';}}
 get reports(){return structuredClone(this.rows);}
 get originalText(){return this.raw;}
 private bounded(raw:string){return raw.length<=DAWN_GP_MAX_CHARS&&new TextEncoder().encode(raw).length<=DAWN_GP_MAX_BYTES;}
 private current(){if(this.blocked||!this.storage)return false;try{if(this.storage.getItem(DAWN_GP_KEY)===this.raw)return true;}catch{/* Unknown current text cannot be replaced. */}this.blocked=true;this.error='其他分頁或還原已變更報告，停止本頁寫入，請重新載入。';return false;}
 private write(rows:DawnGpReport[]){
  if(!this.current())return false;let allowed=false;try{allowed=this.canWrite()===true;}catch{}if(!allowed){this.error='目前writer不允許保存報告，仍可下載JSON。';return false;}
  const raw=JSON.stringify({v:1,reports:rows});if(!this.bounded(raw)||!parseDawnGpData(JSON.parse(raw))){this.error='報告容量已滿或格式不符，可下載或明確刪除一場後重試。';return false;}
  try{if(!this.current())return false;this.storage!.setItem(DAWN_GP_KEY,raw);}catch{
   if(!this.current())return false;this.error='本機空間不足或保存失敗，既有報告保留；可下載或明確刪除後重試。';return false;
  }
  try{if(this.storage!.getItem(DAWN_GP_KEY)!==raw)throw Error();}catch{this.blocked=true;this.error='寫入後內容無法確認，本頁停止寫回，請重新載入。';return false;}
  this.raw=raw;this.rows=structuredClone(rows);this.error='';return true;
 }
 add(value:unknown):'saved'|'full'|'changed'|'invalid'|'unavailable'{const report=parseDawnGpReport(value);if(!report)return'invalid';if(!this.current())return'changed';const old=this.rows.find(r=>r.id===report.id);if(old)return JSON.stringify(old)===JSON.stringify(report)?'saved':'changed';if(this.rows.length>=DAWN_GP_LIMIT)return'full';return this.write([report,...this.rows])?'saved':'unavailable';}
 replace(value:unknown,replacement:DawnGpReplacement):'saved'|'changed'|'invalid'|'unavailable'{const report=parseDawnGpReport(value),expected=parseDawnGpReport(replacement.expected);if(!report||!expected||expected.id!==replacement.id)return'invalid';if(!this.current())return'changed';const chosen=this.rows.find(r=>r.id===replacement.id);if(!chosen||JSON.stringify(chosen)!==JSON.stringify(expected)||this.rows.some(r=>r.id===report.id&&r.id!==replacement.id))return'changed';return this.write([report,...this.rows.filter(r=>r.id!==replacement.id)])?'saved':'unavailable';}
 remove(id:string){return this.rows.some(r=>r.id===id)&&this.write(this.rows.filter(r=>r.id!==id));}
}
