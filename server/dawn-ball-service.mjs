import {DawnGameService} from './dawn-game-service.mjs';
import {FreeCar,streetContact,arenaCollider,flatSurface,moveDawnCar,cedarPose} from './dawn-game-world.mjs';
import {DAWN_BALL_VERSION,DAWN_BALL_MS,DAWN_BALL_REPLAY_VERSION} from '../shared/dawn-ball.ts';
/** Shared pure boundary primitive: the entire ball crosses the plane between the posts. */
export function dawnBallGoal(before,after,radius=1.25){for(const[side,team]of[[1,0],[-1,1]]){const plane=side*(48+radius),a=side*(before.z-plane),b=side*(after.z-plane);if(a<=0&&b>0&&b>a){const t=-a/(b-a),x=before.x+(after.x-before.x)*t;if(Math.abs(x)<=10-radius)return team;}}return null;}
export function dawnBallCarContact(ball,car){let best=null;for(const offset of[-1.45,0,1.45]){const x=car.x+Math.sin(car.h)*offset,z=car.z+Math.cos(car.h)*offset,dx=ball.x-x,dz=ball.z-z,d=Math.hypot(dx,dz),depth=ball.radius+.95-d;if(depth>0&&(!best||depth>best.depth)){const nx=d>1e-7?dx/d:Math.sin(car.h),nz=d>1e-7?dz/d:Math.cos(car.h);best={nx,nz,depth,cx:x+nx*.95,cz:z+nz*.95};}}
 if(!best)return false;const{nx,nz,depth,cx,cz}=best,ratio=car.spec.mass/.35;car.contact(-nx,-nz,depth*.15,cx,cz,ball.vx,ball.vz,.65,.08,ratio);ball.vx-=car.jx*ratio;ball.vz-=car.jz*ratio;ball.x+=nx*depth*.85;ball.z+=nz*depth*.85;return true;}
class BallEngine{
 constructor(_world,capacity){this.capacity=capacity;this.matchMs=DAWN_BALL_MS;this.arena={map:'dawn-ball-flat-v1',id:'dawn-ball-symmetric-v1',center:{x:0,y:0,z:0},h:0,width:64,length:96,path:[{x:0,y:0,z:-48},{x:0,y:0,z:48}]};this.collider=arenaCollider(this.arena);}
 init(){this.ball={x:0,y:1.25,z:0,vx:0,vz:0,radius:1.25};this.scores=[0,0];this.goalSeq=0;this.kickoffUntil=0;this.winner=null;this.lastTouch=null;this.frames=[];this.lastFrame=-Infinity;this.truncated=false;}
 role(slot){return slot%2?'red':'blue';}
 place(r){FreeCar.surface=flatSurface;for(const p of r.players.values()){p.car.spec={...new FreeCar().spec,vmax:18};const side=p.slot%2?-1:1,x=this.capacity===2?0:p.slot<2?-6:6;p.car.place(side*x,-side*(p.slot<2?18:26),p.slot%2?Math.PI:0,0);}}
 start(r,_s){this.kickoffUntil=r.startAt;this.record(r,r.startAt,true);}
 record(r,at,force=false){const t=Math.min(180000,Math.max(0,Math.round(at-r.startedAt)));if(!force&&at-this.lastFrame<200-.001)return;if(this.frames.length>=999){this.truncated=true;if(!force)return;this.frames.pop();}const f={t,actors:[...r.players.values()].sort((a,b)=>a.slot-b.slot).map(p=>({slot:p.slot,pose:cedarPose(p.car)})),ball:{...this.ball},goalSeq:this.goalSeq};if(this.frames.at(-1)?.t===t)this.frames[this.frames.length-1]=f;else this.frames.push(f);this.lastFrame=at;}
 score(r,s,at,team){this.scores[team]++;this.goalSeq++;s.event(r,at,'goal',this.lastTouch??-1,team);this.ball={x:0,y:1.25,z:0,vx:0,vz:0,radius:1.25};this.kickoffUntil=at+2000;this.lastTouch=null;this.place(r);this.record(r,at,true);}
 step(r,s,at){const all=[...r.players.values()].sort((a,b)=>a.slot-b.slot),live=at>=this.kickoffUntil;for(const p of all)moveDawnCar(s,r,p,at,{collider:this.collider,surface:flatSurface,allowed:live});if(r.phase==='finished')return;if(!live){this.record(r,at);return;}for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++)streetContact(all[i].car,all[j].car);
  const b=this.ball,n=Math.max(1,Math.ceil(Math.hypot(b.vx,b.vz)/60/.2)),dt=1/60/n;for(let sub=0;sub<n;sub++){
   const before={x:b.x,z:b.z};for(const p of all)if(dawnBallCarContact(b,p.car))this.lastTouch=p.slot;const speed=Math.hypot(b.vx,b.vz);if(speed>38){b.vx*=38/speed;b.vz*=38/speed;}b.x+=b.vx*dt;b.z+=b.vz*dt;
   const goal=dawnBallGoal(before,b,b.radius);if(goal!==null){this.score(r,s,at,goal);return;}
   const side=32-b.radius;if(Math.abs(b.x)>side){b.x=Math.sign(b.x)*side;b.vx=-Math.sign(b.x)*Math.abs(b.vx)*.72;}
   const end=48-b.radius;if(Math.abs(b.z)>end&&Math.abs(b.x)>10-b.radius){b.z=Math.sign(b.z)*end;b.vz=-Math.sign(b.z)*Math.abs(b.vz)*.72;}
   b.vx*=Math.exp(-.25*dt);b.vz*=Math.exp(-.25*dt);if(![b.x,b.z,b.vx,b.vz].every(Number.isFinite)||Math.abs(b.z)>60){s.finish(r,'simulation',at);return;}
  }this.record(r,at);
 }
 view(r){return{actors:[...r.players.values()].map(p=>({slot:p.slot,pose:cedarPose(p.car)})),data:{ball:{...this.ball},scores:[...this.scores],goalSeq:this.goalSeq,kickoffUntil:this.kickoffUntil,winner:this.winner,lastTouch:this.lastTouch}};}
 timeout(r,s,at){s.finish(r,'complete',at);}
 finish(r,_s,at){this.winner=r.reason==='complete'?(this.scores[0]===this.scores[1]?null:this.scores[0]>this.scores[1]?0:1):null;this.record(r,at,true);}
 replay(r){const duration=this.frames.at(-1)?.t??0;return{schema:1,v:DAWN_BALL_REPLAY_VERSION,arena:this.arena,capacity:r.capacity,duration,reason:r.reason,truncated:this.truncated,scores:[...this.scores],frames:this.frames,events:r.events.map(e=>({...e,t:Math.min(duration,e.t)}))};}
}
export class DawnBallService extends DawnGameService{constructor(options={}){super(options,{mode:'ball',version:DAWN_BALL_VERSION,engine:(world,capacity)=>new BallEngine(world,capacity)});}}
