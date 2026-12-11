// Rex <game88521@gmail.com>. Cooperative process budget: a native physics step remains indivisible.
import {performance} from 'node:perf_hooks';
const safe = value => Number.isFinite(value) && value >= 0;
export class DawnStepBudget {
 constructor({milliseconds=6,maxSteps=300,clock=()=>performance.now()}={}) {
  if(!safe(milliseconds)||!Number.isInteger(maxSteps)||maxSteps<1||maxSteps>300)throw RangeError('Invalid Dawn process budget');
  this.milliseconds=milliseconds;this.maxSteps=maxSteps;this.clock=clock;this.reset();
 }
 reset(){this.began=this.clock();this.steps=0;this.largestStepMs=0;this.blocked=false;this.byService=new Map();}
 get remainingSteps(){return Math.max(0,this.maxSteps-this.steps);}
 get remainingMs(){return Math.max(0,this.milliseconds-(this.clock()-this.began));}
 get available(){return this.remainingSteps>0&&this.remainingMs>0;}
 run(name,work){
  if(!this.available){this.blocked=true;return false;}
  const at=this.clock();this.steps++;
  try{work();}finally{const elapsed=Math.max(0,this.clock()-at);this.largestStepMs=Math.max(this.largestStepMs,elapsed);this.byService.set(name,(this.byService.get(name)??0)+1);}
  return true;
 }
 snapshot(){const elapsedMs=Math.max(0,this.clock()-this.began);return{steps:this.steps,elapsedMs,largestStepMs:this.largestStepMs,overrunMs:Math.max(0,elapsedMs-this.milliseconds),blocked:this.blocked,stepBudgetExhausted:this.remainingSteps===0,wallBudgetExhausted:elapsedMs>=this.milliseconds,byService:Object.fromEntries(this.byService)};}
}
export function dawnStep(service,work){return service.dawnBudget?service.dawnBudget.run(service.dawnName??'service',work):(work(),true);}
/** A managed room may adjudicate its original deadline only after all complete due fixed steps are drained. */
export function dawnDrained(service,room,deadline,step=1000/60){return !service.dawnManaged||!Number.isFinite(deadline)||room.simAt+step>deadline+.001;}
/** Only scheduled services rotate room order; isolated service callers preserve historic ordering. */
export function dawnRooms(service){
 const rooms=[...service.rooms.values()];if(!service.dawnBudget||rooms.length<2)return rooms;
 const cursor=(service.dawnRoomCursor??0)%rooms.length;service.dawnRoomCursor=(cursor+1)%rooms.length;
 return rooms.slice(cursor).concat(rooms.slice(0,cursor));
}
/** One 60Hz driver. 30Hz services retain their interval; unserved work stays due for the next turn. */
export class DawnRuntimeScheduler {
 constructor(entries,{milliseconds=6,maxSteps=300,clock=()=>performance.now(),runtime}={}){
  this.entries=entries.map(([name,service,hz=60])=>({name,service,interval:1000/hz,lastAt:-Infinity,nextAt:null,runs:0,deferred:0}));this.cursor=0;this.clock=clock;this.runtime=runtime;this.budget=new DawnStepBudget({milliseconds,maxSteps,clock});this.slices=0;this.overruns=0;this.maxOverrunMs=0;this.last=null;this.at=0;
 }
 tick(at){
  if(!Number.isFinite(at))return;this.at=at;this.budget.reset();const count=this.entries.length;let next=this.cursor;
  for(let offset=0;offset<count;offset++){
   const index=(this.cursor+offset)%count,e=this.entries[index];
   if(!(e.service.rooms.size||e.service.clients.size)){e.nextAt=null;continue;}
   const due=e.nextAt??at;
   if(at<due-.0001)continue;
   if(!this.budget.available){e.deferred++;continue;}
   e.lastAt=at;e.runs++;e.service.dawnManaged=true;e.service.dawnName=e.name;e.service.dawnBudget=this.budget;
   const run=()=>e.service.tick(at);
   try{this.runtime?this.runtime.run(e.name,run):run();}finally{e.service.dawnBudget=null;}
   // Preserve fractional cadence across integer wall-clock callbacks. Advance only after
   // actual work; budget-denied services remain due. Even after a long stall the loop
   // calls each service at most once per turn. The service still owns its original simAt
   // and match deadline; inactive services accrue no callback debt.
   e.nextAt=due+e.interval;
   next=(index+1)%count;
  }
  this.cursor=next;this.slices++;this.last=this.budget.snapshot();if(this.last.overrunMs>0){this.overruns++;this.maxOverrunMs=Math.max(this.maxOverrunMs,this.last.overrunMs);}
  return this.last;
 }
 snapshot(){return{version:'dawn-process-budget-v1',limits:{milliseconds:this.budget.milliseconds,maxSteps:this.budget.maxSteps},slices:this.slices,overruns:this.overruns,maxOverrunMs:this.maxOverrunMs,last:this.last,services:this.entries.map(e=>{let simDebtMs=0;for(const r of e.service.rooms.values())if(['running','racing'].includes(r.phase)&&Number.isFinite(r.simAt))simDebtMs=Math.max(simDebtMs,this.at-r.simAt);return{name:e.name,runs:e.runs,deferred:e.deferred,rooms:e.service.rooms.size,simDebtMs:Math.max(0,simDebtMs)};})};}
}
