// Rex <game88521@gmail.com>. Bounded native observation; never wraps or advances a production method.
import {performance,monitorEventLoopDelay} from 'node:perf_hooks';

const finite=Number.isFinite;
const scalar=value=>typeof value==='number'&&!finite(value)?{nonFinite:String(value)}:value??null;
const carKeys=['x','y','z','h','vx','vz','w','vy','steer','pitch','roll'];
function roomView(r,wallAt){
 if(!r)return null;
 const finishEvent=Array.isArray(r.events)?r.events.findLast(e=>e.kind==='finish'):null,recorder=r.recorder;
 return{phase:r.phase,reason:r.reason,runId:r.runId,revision:r.revision,startAt:scalar(r.startAt),startedAt:scalar(r.startedAt),endsAt:scalar(r.endsAt),simAt:scalar(r.simAt),wallDebtMs:finite(r.simAt)?wallAt-r.simAt:null,resets:scalar(r.engine?.resets),lastFinishEvent:finishEvent?{seq:finishEvent.seq,t:finishEvent.t,kind:finishEvent.kind}:null,recorder:recorder?{startedAt:scalar(recorder.startedAt),durationMs:scalar(recorder.data?.durationMs),recordedMs:scalar(recorder.data?.recordedMs),complete:recorder.complete??null,stopped:recorder.stopped??null,reason:recorder.data?.reason??null}:null,players:[...r.players.values()].map(p=>({slot:p.slot,bot:!!p.bot,connected:!!(p.client||p.bot),epoch:p.epoch,ack:p.ack,lastInputAt:scalar(p.lastInputAt),inputAgeMs:finite(p.lastInputAt)?wallAt-p.lastInputAt:null,simInputAt:scalar(p.simInputAt),queueLength:p.queue?.length??null,car:p.car?Object.fromEntries(carKeys.map(key=>[key,scalar(p.car[key])])):null}))};
}
function classify(room){
 if(!room||room.phase!=='finished')return null;
 if(room.reason==='simulation'&&finite(room.startedAt)&&finite(room.lastFinishEvent?.t)&&finite(room.simAt)){
  const finishAt=room.startedAt+room.lastFinishEvent.t,debtMs=finishAt-room.simAt;
  return{branch:Math.abs(debtMs)<=.5001?'invalid-pose-guard-consistent':debtMs>999.4999?'simulation-debt-guard-consistent':'undetermined',clockSource:'startedAt + rounded finish event.t',finishAt,finishAtUncertaintyMs:.5,debtMs,terminalVelocitiesMayBeCleared:true};
 }
 const rec=room.recorder;
 if(room.reason==='server-stall'&&rec?.reason===room.reason&&finite(rec.startedAt)&&finite(rec.durationMs)&&finite(room.simAt)){
  const finishAt=rec.startedAt+rec.durationMs,debtMs=finishAt-room.simAt;
  return{branch:debtMs>1000?'simulation-debt-guard':'undetermined',clockSource:'native recorder startedAt + durationMs',finishAt,finishAtUncertaintyMs:0,debtMs,terminalVelocitiesMayBeCleared:true};
 }
 return{branch:['simulation','server-stall'].includes(room.reason)?'undetermined':'other-finish-reason',reason:room.reason};
}

/** getRoom returns the actual room; getScheduler returns its existing snapshot. Attach report directly to suite evidence. */
export function observeDawnAuthority({getRoom,getScheduler,intervalMs=20,maxSamples=256}){
 if(typeof getRoom!=='function'||typeof getScheduler!=='function'||!Number.isInteger(intervalMs)||intervalMs<1||!Number.isInteger(maxSamples)||maxSamples<1||maxSamples>600)throw TypeError('Invalid bounded authority observer options');
 const histogram=monitorEventLoopDelay({resolution:10});histogram.enable();
 const readClock=()=>({wallAt:Date.now(),performanceAt:performance.now(),hrtime:process.hrtime.bigint(),cpu:process.cpuUsage()}),began=readClock();let previous=null,timer=null,stopped=false;
 const report={author:'Rex <game88521@gmail.com>',intervalMs,maxSamples,productionMethodsWrapped:false,authorityWrites:false,clockNote:'CPU covers this Node process, including the server, CDP and observer; timing does not identify a CPU, VM or GC cause.',samples:[],totalSamples:0,omittedSamples:0,maxTurnGapMs:{wall:0,performance:0,hrtime:0},maxAbsWallMinusPerformanceMs:0,terminal:null,classification:null,errors:[],stopReason:null};
 const eventLoop=()=>{const count=Number(histogram.count);return{samples:count,p95Ms:count?histogram.percentile(95)/1e6:null,maxMs:count?histogram.max/1e6:null};};
 function finish(reason){if(stopped)return;stopped=true;clearInterval(timer);histogram.disable();report.stopReason=reason;report.eventLoop=eventLoop();}
 function sample(){
  if(stopped)return;
  try{
   const clock=readClock(),gap=previous?{wallMs:clock.wallAt-previous.wallAt,performanceMs:clock.performanceAt-previous.performanceAt,hrtimeMs:Number(clock.hrtime-previous.hrtime)/1e6,cpuUserMs:(clock.cpu.user-previous.cpu.user)/1000,cpuSystemMs:(clock.cpu.system-previous.cpu.system)/1000}:null;
   if(gap){report.maxTurnGapMs.wall=Math.max(report.maxTurnGapMs.wall,gap.wallMs);report.maxTurnGapMs.performance=Math.max(report.maxTurnGapMs.performance,gap.performanceMs);report.maxTurnGapMs.hrtime=Math.max(report.maxTurnGapMs.hrtime,gap.hrtimeMs);report.maxAbsWallMinusPerformanceMs=Math.max(report.maxAbsWallMinusPerformanceMs,Math.abs(gap.wallMs-gap.performanceMs));}
   const room=roomView(getRoom(),clock.wallAt),row={wallAt:clock.wallAt,performanceAt:clock.performanceAt,hrtimeNs:clock.hrtime.toString(),elapsedMs:clock.performanceAt-began.performanceAt,turnGap:gap,cpuSinceStartMs:{user:(clock.cpu.user-began.cpu.user)/1000,system:(clock.cpu.system-began.cpu.system)/1000},eventLoop:eventLoop(),room,scheduler:getScheduler()};previous=clock;report.totalSamples++;report.samples.push(row);if(report.samples.length>maxSamples){report.samples.shift();report.omittedSamples++;}
   if(room?.phase==='finished'&&!report.terminal){report.terminal=row;report.classification=classify(room);finish('terminal');}
  }catch(error){report.errors.push(String(error.stack??error));finish('observer-error');}
 }
 timer=setInterval(sample,intervalMs);sample();
 return{report,stop(reason='test-finally'){if(!stopped)sample();finish(reason);return report;}};
}
