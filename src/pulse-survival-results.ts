/** Rex <game88521@gmail.com>. Local summaries only; no official currency or race records. */
import {PULSE_SURVIVAL_RESULTS_KEY,pulseSeed,type SurvivalState} from '../shared/pulse-survival';
export {PULSE_SURVIVAL_RESULTS_KEY};
export interface PulseSurvivalResult{id:string;at:number;seed:string;courseStamp:string;stage:number;elapsedMs:number;travelled:number;reason:'timeout'|'complete'|'invalid-state'}
export interface PulseSurvivalResults{v:1;records:PulseSurvivalResult[]}
const obj=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const num=(v:unknown,a:number,b:number):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>=a&&v<=b;
export function parsePulseSurvivalResults(v:unknown):PulseSurvivalResults|null{
 if(!obj(v)||Object.keys(v).sort().join(',')!=='records,v'||v.v!==1||!Array.isArray(v.records)||v.records.length>30)return null;
 const ids=new Set();for(const r of v.records){if(!obj(r)||Object.keys(r).sort().join(',')!=='at,courseStamp,elapsedMs,id,reason,seed,stage,travelled'||typeof r.id!=='string'||!/^[a-f0-9]{24}$/.test(r.id)||ids.has(r.id)||!num(r.at,0,1e16)||!pulseSeed(r.seed)||typeof r.courseStamp!=='string'||!/^pulse-route:[a-f0-9]{8}$/.test(r.courseStamp)||!num(r.stage,0,12)||!Number.isInteger(r.stage)||!num(r.elapsedMs,0,720001)||!num(r.travelled,0,100000)||!['timeout','complete','invalid-state'].includes(String(r.reason))||(r.reason==='complete')!==(r.stage===12))return null;ids.add(r.id);}
 return structuredClone(v)as unknown as PulseSurvivalResults;
}
export function saveSurvivalResult(storage:Pick<Storage,'getItem'|'setItem'>|null,s:SurvivalState,id:string,at:number):'saved'|'exists'|'unavailable'|'conflict'|'invalid'{
 if(!storage||!s.finished)return'unavailable';try{const before=storage.getItem(PULSE_SURVIVAL_RESULTS_KEY),data=before?parsePulseSurvivalResults(JSON.parse(before)):{v:1 as const,records:[]};if(!data)return'invalid';if(data.records.some(r=>r.id===id))return'exists';
  const record={id,at,seed:s.seed,courseStamp:s.courseStamp,stage:s.stage,elapsedMs:s.elapsedMs,travelled:s.travelled,reason:s.reason as PulseSurvivalResult['reason']};data.records=[record,...data.records].slice(0,30);if(!parsePulseSurvivalResults(data))return'invalid';if(storage.getItem(PULSE_SURVIVAL_RESULTS_KEY)!==before)return'conflict';storage.setItem(PULSE_SURVIVAL_RESULTS_KEY,JSON.stringify(data));return'saved';
 }catch{return'unavailable';}
}
