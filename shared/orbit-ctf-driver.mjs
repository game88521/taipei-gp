// Rex <game88521@gmail.com>. Route-following controls only: never assigns poses, velocities, flags or scores.
import {ctfTeam,ctfOther} from './lantern-ctf.ts';
import {CTF_PRACTICE_VERSION,PRACTICE_LESSONS} from './prism-city-modes.ts';
import {ROAD_Y} from './orbit-road-offset.ts';
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x)),angle=x=>Math.atan2(Math.sin(x),Math.cos(x));
const idle=()=>({steer:0,throttle:false,brake:false,handbrake:false,active:false});
export const PULSE_CTF_AI_VERSION='pulse-ctf-ai-v1';
export function createPulseAi(raw,version){if(version!==PULSE_CTF_AI_VERSION||!['casual','tactical'].includes(raw))throw Error('AI難度或版本不相容');return raw;}
export function createPractice(raw,version){if(version!==CTF_PRACTICE_VERSION||!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).length!==1||!PRACTICE_LESSONS.includes(raw.lesson))throw Error('搶旗練習設定或版本無效');return{v:CTF_PRACTICE_VERSION,lesson:raw.lesson,completed:false};}
export class CtfRoadDriver {
 constructor(difficulty='legacy',profile='road'){this.difficulty=difficulty;this.profile=profile;this.path=null;this.arc=[];this.progress=0;this.goal=null;this.nextPlan=0;this.last=null;this.stuckAt=0;this.reverseUntil=0;}
 at(s){const p=this.path,a=this.arc;s=clamp(s,0,a.at(-1));let lo=1,hi=a.length-1;while(lo<hi){const mid=(lo+hi)>>1;if(a[mid]<s)lo=mid+1;else hi=mid;}const i=lo,t=(s-a[i-1])/(a[i]-a[i-1]||1);return{x:p[i-1][0]+(p[i][0]-p[i-1][0])*t,z:p[i-1][1]+(p[i][1]-p[i-1][1])*t};}
 plan(car,goal,roads,at){this.nextPlan=at+(this.difficulty==='tactical'?1200:1600);this.goal={...goal};const route=roads.router?.route(car.x,car.z,goal.x,goal.z,car.y-ROAD_Y,goal.y-ROAD_Y);if(!route||route.path.length<2||route.path.length>20000){this.path=null;return;}this.path=route.path;this.arc=[0];for(let i=1;i<this.path.length;i++)this.arc.push(this.arc.at(-1)+Math.hypot(this.path[i][0]-this.path[i-1][0],this.path[i][1]-this.path[i-1][1]));this.progress=0;}
 input(car,goal,roads,at){
  const distance=Math.hypot(goal.x-car.x,goal.z-car.z);if(distance<6&&Math.abs(car.y-goal.y)<1.5)return idle();
  if(!this.goal||at>=this.nextPlan&&(!this.path||Math.hypot(this.goal.x-goal.x,this.goal.z-goal.z)>12||this.progress>=this.arc.at(-1)-5))this.plan(car,goal,roads,at);
  if(!this.path)return idle();let best={distance:Infinity,s:this.progress};
  for(let i=1;i<this.path.length;i++){if(this.arc[i]<this.progress-12||this.arc[i-1]>this.progress+90)continue;const a=this.path[i-1],b=this.path[i],dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((car.x-a[0])*dx+(car.z-a[1])*dz)/(dx*dx+dz*dz||1),0,1),d=Math.hypot(a[0]+dx*t-car.x,a[1]+dz*t-car.z);if(d<best.distance)best={distance:d,s:this.arc[i-1]+(this.arc[i]-this.arc[i-1])*t};}
  this.progress=Math.max(this.progress,best.s);if(best.distance>22&&at>=this.nextPlan)this.plan(car,goal,roads,at);if(!this.path)return idle();
  const speed=Math.hypot(car.vx,car.vz),look=clamp(4+speed*.55,4,9),target=this.at(this.progress+look);
  // CTF explicitly opts into opposing traffic lanes; generic road driving preserves the fixed baseline.
  // A fixed right-hand lane is a steering target only; actual FreeCar contacts remain authoritative.
  if(this.profile==='ctf'&&this.difficulty!=='legacy'&&distance<22&&Math.abs(car.y-goal.y)<1.5){target.x=goal.x;target.z=goal.z;}
  else if(this.profile==='ctf'&&this.difficulty!=='legacy'){
   const near=this.at(this.progress+Math.max(0,look-2)),far=this.at(this.progress+look+2),heading=Math.atan2(far.x-near.x,far.z-near.z),lane=1.85*Math.min(1,Math.max(0,(distance-5)/12));
   target.x+=Math.cos(heading)*lane;target.z-=Math.sin(heading)*lane;
  }
  const heading=Math.atan2(target.x-car.x,target.z-car.z),error=angle(heading-car.h-car.w*.12),maxSteer=.62/(1+Math.abs(car.v)/16),steer=clamp(-Math.atan2(2*2.7*Math.sin(error),Math.max(2,Math.hypot(target.x-car.x,target.z-car.z)))/maxSteer,-1,1);
  if(!this.last){this.last={x:car.x,z:car.z};this.stuckAt=at;}else if(Math.hypot(car.x-this.last.x,car.z-this.last.z)>2){this.last={x:car.x,z:car.z};this.stuckAt=at;}
  if(at-this.stuckAt>3500&&speed<1){this.reverseUntil=at+1500;this.stuckAt=at+1500;this.nextPlan=at;}
  if(at<this.reverseUntil)return{steer:-steer,throttle:false,brake:true,handbrake:false,active:true};
  const a=this.at(this.progress+2),b=this.at(this.progress+10),c=this.at(this.progress+20),turn=Math.abs(angle(Math.atan2(c.x-b.x,c.z-b.z)-Math.atan2(b.x-a.x,b.z-a.z))),scale=this.difficulty==='casual'?(this.profile==='ctf'?.9:.8):this.difficulty==='tactical'?1.1:1,top=8*scale,curve=(turn>.9?3.5:turn>.4?5:turn>.18?6.5:8)*scale,remaining=this.arc.at(-1)-this.progress,wanted=Math.min(curve,remaining<18?Math.sqrt(Math.max(1,(remaining-4)*6)):top,distance<18?Math.sqrt(Math.max(1,(distance-4)*5)):top);
  return{steer,throttle:car.v<wanted-.3,brake:car.v>wanted+.5,handbrake:false,active:true};
 }
}
/** Tactics choose road goals only. Authority remains solely responsible for driving and flag transactions. */
export function pulsePracticeGoal(r,p){
 const c=r.ctf,team=ctfTeam(p.slot),own=c.flags.find(f=>f.team===team),enemy=c.flags.find(f=>f.team===ctfOther(team)),all=[...r.players.values()],carrier=all.find(q=>q.slot===own.carrierSlot);
 if(enemy.carrierSlot===p.slot)return{role:'return',goal:c.bases[team]};
 if(own.state==='dropped')return{role:'recover',goal:own};
 if(own.state==='carried'&&carrier){const leading=r.aiDifficulty==='tactical'?1.2:0;return{role:'intercept',goal:{x:carrier.car.x+clamp(carrier.car.vx*leading,-12,12),z:carrier.car.z+clamp(carrier.car.vz*leading,-12,12),y:carrier.car.y}};}
 const friend=all.find(q=>q.slot===enemy.carrierSlot);
 if(friend)return{role:'escort',goal:r.aiDifficulty==='tactical'?friend.car:c.bases[team]};
 // The second blue car guards until an opponent enters the defensive half; it then closes on that road actor.
 if(p.slot===3&&r.practice.lesson==='scrimmage'){
  const base=c.bases[team],intruder=all.filter(q=>ctfTeam(q.slot)!==team&&!q.outcome).sort((a,b)=>Math.hypot(a.car.x-base.x,a.car.z-base.z)-Math.hypot(b.car.x-base.x,b.car.z-base.z))[0];
  if(r.aiDifficulty==='tactical'&&intruder&&Math.hypot(intruder.car.x-base.x,intruder.car.z-base.z)<95)return{role:'defend',goal:intruder.car};
  return{role:'defend',goal:base};
 }
 return{role:'attack',goal:enemy};
}
export function practiceInput(r,p,roads,at){
 if(!r.practice||!p.bot||!r.ctf||at<r.startAt+(p.slot%2)*700)return idle();
 if(r.aiDifficulty){const task=pulsePracticeGoal(r,p);p.botRole=task.role;return(p.botDriver??=new CtfRoadDriver(r.aiDifficulty,'ctf')).input(p.car,task.goal,roads,at);}
 const c=r.ctf,team=ctfTeam(p.slot),own=c.flags.find(f=>f.team===team),enemy=c.flags.find(f=>f.team===ctfOther(team));let goal;
 if(enemy.carrierSlot===p.slot)goal=c.bases[team];
 else if(own.state==='dropped')goal=own;
 else if(own.state==='carried')goal=[...r.players.values()].find(q=>q.slot===own.carrierSlot)?.car??c.bases[team];
 else if(enemy.state==='carried')goal=c.bases[team];
 else if(p.slot===3&&r.practice.lesson==='scrimmage')goal=c.bases[team];
 else goal=enemy;
 return(p.botDriver??=new CtfRoadDriver()).input(p.car,goal,roads,at);
}
export function practiceEvent(r,type,keys,detail){
 const practice=r.practice;if(!practice||type!=='ctf'||practice.lesson==='scrimmage')return;
 const actor=keys.length===1?r.players.get(keys[0]):null,human=actor&&!actor.bot&&ctfTeam(actor.slot)==='red';
 if(practice.lesson==='capture'&&detail==='ctf-pickup'&&human||practice.lesson==='defend'&&detail==='ctf-return'&&human)practice.completed=true;
 if(practice.lesson==='escort'&&detail==='ctf-score'&&actor&&ctfTeam(actor.slot)==='red'&&[...r.players.values()].some(p=>p.id!==actor.id&&!p.bot&&p.client&&!p.resumeGrant&&p.ctfConfirm!==false&&!p.outcome&&ctfTeam(p.slot)==='red'&&Math.hypot(p.car.x-r.ctf.bases.red.x,p.car.z-r.ctf.bases.red.z)<=35&&Math.abs(p.car.y-r.ctf.bases.red.y)<1.5))practice.completed=true;
}
