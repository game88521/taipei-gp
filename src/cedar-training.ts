/** Rex <game88521@gmail.com>. Bounded, immutable TT tasks. No official record or wallet dependency. */
import type {PracticeConfig,PracticeResult} from './tt-practice';
export interface CedarTrainingContext{circuit:string;stamp:string;physics:string;rules:'classic'|'2026';car:'f1';assist:boolean;weather:string;length:number}
export interface CedarTrainingAttempt{id:string;at:number;kind:'complete'|'invalid'|'cancelled'|'conditions-changed';time:number|null;exitSpeed:number|null;rewound:boolean}
export interface CedarTrainingVerification{at:number;time:number;valid:boolean;baseline:number|null}
export interface CedarTrainingTask{id:string;context:CedarTrainingContext;config:PracticeConfig;baseline:number|null;attempts:CedarTrainingAttempt[];verification:CedarTrainingVerification|null}
export interface CedarTrainingData{v:1;tasks:CedarTrainingTask[]}
const obj=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const exact=(v:Record<string,unknown>,keys:string[])=>Object.keys(v).length===keys.length&&keys.every(k=>k in v);
const num=(v:unknown,min:number,max:number):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
const text=(v:unknown,n=160):v is string=>typeof v==='string'&&v.length>0&&v.length<=n&&!/[\u0000-\u001f<>]/.test(v);
const nullable=(v:unknown,max:number)=>v===null||num(v,0,max);
const clone=<T>(v:T):T=>structuredClone(v);
export function parseCedarTrainingContext(value:unknown):CedarTrainingContext|null{
 if(!obj(value)||!exact(value,['circuit','stamp','physics','rules','car','assist','weather','length'])||!text(value.circuit)||!text(value.stamp)||!text(value.physics)||!['classic','2026'].includes(String(value.rules))||value.car!=='f1'||typeof value.assist!=='boolean'||!['day','dusk','night','rain','rainnight'].includes(String(value.weather))||!num(value.length,100,30000))return null;
 return clone(value) as unknown as CedarTrainingContext;
}
export const sameCedarTrainingContext=(a:CedarTrainingContext,b:CedarTrainingContext)=>(Object.keys(a) as (keyof CedarTrainingContext)[]).every(k=>a[k]===b[k]);
/** Whole-lap provenance is sticky, independently of whether a training task is armed. */
export class CedarTtConditionLatch{
 private context:CedarTrainingContext|null=null;private changed=false;
 begin(value:unknown){this.context=parseCedarTrainingContext(value);this.changed=false;}
 observe(rules:string,assist:boolean,weather:string){const c=this.context;if(c&&(c.rules!==rules||c.assist!==assist||c.weather!==weather))this.changed=true;}
 finish(value:unknown,valid:boolean){const c=parseCedarTrainingContext(value);return valid&&!this.changed&&c&&this.context&&sameCedarTrainingContext(this.context,c)?clone(this.context):null;}
}
function configOf(value:unknown,length:number):PracticeConfig|null{
 if(!obj(value)||!exact(value,['segment','flying','targetTime','targetExit'])||typeof value.flying!=='boolean'||!nullable(value.targetTime,3600)||value.targetTime===0||!nullable(value.targetExit,400)||value.targetExit===0||!obj(value.segment))return null;
 const s=value.segment;if(!exact(s,['id','label','start','length'])||!text(s.id,80)||!text(s.label,120)||!num(s.start,0,length-.001)||!num(s.length,.01,length))return null;
 return clone(value) as unknown as PracticeConfig;
}
export function parseCedarTraining(value:unknown):CedarTrainingData|null{
 if(!obj(value)||!exact(value,['v','tasks'])||value.v!==1||!Array.isArray(value.tasks)||value.tasks.length>12)return null;
 const ids=new Set<string>();
 for(const t of value.tasks){
  if(!obj(t)||!exact(t,['id','context','config','baseline','attempts','verification'])||!text(t.id,80)||ids.has(t.id)||!nullable(t.baseline,3600)||t.baseline===0||!Array.isArray(t.attempts)||t.attempts.length>24)return null;ids.add(t.id);
  const context=parseCedarTrainingContext(t.context);if(!context||!configOf(t.config,context.length))return null;
  const attempts=new Set<string>();for(const a of t.attempts){if(!obj(a)||!exact(a,['id','at','kind','time','exitSpeed','rewound'])||!text(a.id,80)||attempts.has(a.id)||!num(a.at,0,1e14)||!['complete','invalid','cancelled','conditions-changed'].includes(String(a.kind))||!nullable(a.time,3600)||!nullable(a.exitSpeed,1000)||typeof a.rewound!=='boolean'||a.kind==='complete'&&(!num(a.time,.001,3600)||!num(a.exitSpeed,0,1000)))return null;attempts.add(a.id);}
  const v=t.verification;if(v!==null&&(!obj(v)||!exact(v,['at','time','valid','baseline'])||!num(v.at,0,1e14)||!num(v.time,10,3600)||typeof v.valid!=='boolean'||v.baseline!==t.baseline))return null;
 }
 return clone(value) as unknown as CedarTrainingData;
}
export function cedarTrainingSummary(task:CedarTrainingTask){
 const clean=task.attempts.filter(a=>a.kind==='complete'&&!a.rewound),met=(a:CedarTrainingAttempt)=>(task.config.targetTime===null||a.time!<=task.config.targetTime)&&(task.config.targetExit===null||a.exitSpeed!>=task.config.targetExit);
 const eligible=task.attempts.filter(a=>!a.rewound).length;
 return{attempts:task.attempts.length,completed:clean.length,met:clean.filter(met).length,completionRate:eligible?clean.length/eligible:0,bestTime:clean.length?Math.min(...clean.map(a=>a.time!)):null,bestExit:clean.length?Math.max(...clean.map(a=>a.exitSpeed!)):null};
}
export class CedarTraining{
 private data:CedarTrainingData;private run:{taskId:string;id:string;rewound:boolean;changed:boolean}|null=null;private verifyId:string|null=null;private verifyChanged=false;message='';
 constructor(private hooks:{read():CedarTrainingData|undefined;write(value:CedarTrainingData):boolean;id():string;now?():number}){this.data=parseCedarTraining(hooks.read())??{v:1,tasks:[]};}
 get tasks(){return clone(this.data.tasks);}get active(){return this.run!==null;}get verifying(){return this.verifyId!==null;}
 private save(){if(!this.hooks.write(clone(this.data)))this.message='本次紀錄留在本頁，儲存未成功；請先處理存檔提示。';else this.message='訓練紀錄已存入本機存檔。';}
 private now(){return this.hooks.now?.()??Date.now();}
 begin(config:PracticeConfig,context:unknown,baseline:number|null=null){
  this.cancel();this.verifyId=null;const c=parseCedarTrainingContext(context),p=c&&configOf(config,c.length);if(!c||!p){this.message='請選固定天候及有效條件，再建立可比較的訓練課題。';return null;}
  let task=this.data.tasks.find(t=>sameCedarTrainingContext(t.context,c)&&JSON.stringify(t.config)===JSON.stringify(p));
  if(!task){task={id:this.hooks.id(),context:c,config:p,baseline:num(baseline,10,3600)?baseline:null,attempts:[],verification:null};this.data.tasks.unshift(task);this.data.tasks.length=Math.min(12,this.data.tasks.length);}
  this.run={taskId:task.id,id:this.hooks.id(),rewound:false,changed:false};this.save();return clone(task);
 }
 observe(rules:string,assist:boolean,weather:string){if(!this.run&&!this.verifyId)return;const t=this.data.tasks.find(t=>t.id===(this.run?.taskId??this.verifyId));if(!t)return;const same=t.context.rules===rules&&t.context.assist===assist&&t.context.weather===weather;if(!same){if(this.run)this.run.changed=true;if(this.verifyId)this.verifyChanged=true;}}
 rewind(){if(this.run)this.run.rewound=true;}
 finish(result:PracticeResult,context:unknown){
  if(!this.run)return false;const run=this.run;this.run=null;const task=this.data.tasks.find(t=>t.id===run.taskId);if(!task)return false;
  const c=parseCedarTrainingContext(context),same=!run.changed&&!!c&&sameCedarTrainingContext(task.context,c),kind=same?(result.valid?'complete':'invalid'):'conditions-changed';
  task.attempts.push({id:run.id,at:this.now(),kind,time:num(result.time,.001,3600)?result.time:null,exitSpeed:num(result.exitSpeed,0,1000)?result.exitSpeed:null,rewound:run.rewound});task.attempts=task.attempts.slice(-24);this.save();return same&&result.valid;
 }
 cancel(){if(!this.run)return;const run=this.run;this.run=null;const task=this.data.tasks.find(t=>t.id===run.taskId);if(!task)return;task.attempts.push({id:run.id,at:this.now(),kind:'cancelled',time:null,exitSpeed:null,rewound:run.rewound});task.attempts=task.attempts.slice(-24);this.save();}
 verify(id:string,context:unknown){this.cancel();this.verifyId=null;this.verifyChanged=false;const t=this.data.tasks.find(t=>t.id===id),c=parseCedarTrainingContext(context);if(!t||!c||!sameCedarTrainingContext(t.context,c))return false;this.verifyId=id;return true;}
 finishVerification(time:number,valid:boolean,context:unknown){if(!this.verifyId)return false;const task=this.data.tasks.find(t=>t.id===this.verifyId);this.verifyId=null;const c=parseCedarTrainingContext(context);if(!task||!c||!sameCedarTrainingContext(task.context,c)||!num(time,10,3600))return false;valid&&=!this.verifyChanged;task.verification={at:this.now(),time,valid,baseline:task.baseline};this.save();return valid;}
 cancelVerification(){this.verifyId=null;}
}
