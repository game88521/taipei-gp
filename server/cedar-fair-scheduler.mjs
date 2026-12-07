// Rex <game88521@gmail.com>. One indivisible fixed step per turn; never changes a room's simulation clock.
export const CEDAR_FAIR_MAX_STEPS=300,CEDAR_FAIR_WALL_MS=6;

/**
 * jobs stay in the caller's stable order. cursor identifies the next job index.
 * Only job.step() advances product state; due() and debtMs() must be observations.
 * A native step may cross the wall deadline and is recorded rather than split.
 * Infinity disables the wall budget (the legacy single-room drain behavior).
 */
export function runCedarFairSlice(jobs,{cursor=0,maxSteps=CEDAR_FAIR_MAX_STEPS,maxMilliseconds=CEDAR_FAIR_WALL_MS,now=()=>performance.now()}={}){
 if(!Array.isArray(jobs))throw new TypeError('Cedar jobs must be an array');
 if(!Number.isSafeInteger(cursor))throw new RangeError('Cedar cursor must be an integer');
 if(!Number.isSafeInteger(maxSteps)||maxSteps<0||maxSteps>CEDAR_FAIR_MAX_STEPS)throw new RangeError('Cedar maxSteps must be between 0 and 300');
 if(!(maxMilliseconds===Infinity||Number.isFinite(maxMilliseconds)&&maxMilliseconds>=0))throw new RangeError('Invalid Cedar wall budget');
 if(typeof now!=='function')throw new TypeError('Cedar now must be a monotonic clock function');
 const keys=new Set();
 for(const job of jobs){
  if(!job||typeof job.key!=='string'||!job.key||keys.has(job.key)||['due','step','debtMs'].some(name=>typeof job[name]!=='function'))throw new TypeError('Cedar jobs require unique keys and due/step/debtMs functions');
  keys.add(job.key);
 }
 let previous=-Infinity;
 const clock=()=>{const at=now();if(!Number.isFinite(at)||at<previous)throw new RangeError('Cedar clock must be finite and monotonic');previous=at;return at;};
 const began=clock(),count=jobs.length,perRoom=jobs.map(job=>({key:job.key,steps:0,debtMs:0})),overruns=[];
 let next=count?(cursor%count+count)%count:0,steps=0,idleChecks=0,wallBudgetExhausted=false,largestStepMs=0;
 while(count&&steps<maxSteps&&idleChecks<count){
  if(clock()-began>=maxMilliseconds){wallBudgetExhausted=true;break;}
  const index=next,job=jobs[index];next=(next+1)%count;
  if(!job.due()){idleChecks++;continue;}
  const stepBegan=clock();
  // A due predicate can itself take time. Preserve this room's turn if it used the remaining budget.
  if(stepBegan-began>=maxMilliseconds){next=index;wallBudgetExhausted=true;break;}
  job.step();steps++;perRoom[index].steps++;idleChecks=0;
  const finished=clock(),stepMilliseconds=finished-stepBegan;
  largestStepMs=Math.max(largestStepMs,stepMilliseconds);
  if(finished-began>=maxMilliseconds){
   wallBudgetExhausted=true;
   if(finished-began>maxMilliseconds)overruns.push({key:job.key,stepMilliseconds,overrunMs:finished-began-maxMilliseconds});
   break;
  }
 }
 for(let index=0;index<count;index++){
  const debt=jobs[index].debtMs();if(!Number.isFinite(debt)||debt<0)throw new RangeError('Cedar debtMs must be a finite nonnegative observation');
  perRoom[index].debtMs=debt;
 }
 const elapsedMs=clock()-began,stepBudgetExhausted=count>0&&steps>=maxSteps;
 return{cursor:next,steps,elapsedMs,budgetExhausted:wallBudgetExhausted||stepBudgetExhausted,wallBudgetExhausted,stepBudgetExhausted,
  overrunMs:Number.isFinite(maxMilliseconds)?Math.max(0,elapsedMs-maxMilliseconds):0,largestStepMs,overruns,perRoom};
}
