/** Rex <game88521@gmail.com>. A viewer-owned mutable presentation; source frames and events stay immutable. */
import {replayRoomAt,type MultiplayerReplay} from './nexus-replay.ts';
export class OrbitReplaySampler{
 readonly room;readonly diagnostics={samples:0,initialRooms:1,binarySearches:0};
 constructor(readonly replay:MultiplayerReplay){this.room=replayRoomAt(replay,0);}
 sample(at:number){
  const r=this.replay,t=Math.max(0,Math.min(r.recordedMs,Number.isFinite(at)?at:0));let lo=0,hi=r.frames.length-1;
  while(lo<hi){const mid=(lo+hi+1)>>1;if(r.frames[mid].at<=t)lo=mid;else hi=mid-1;}
  const a=r.frames[lo],b=r.frames[Math.min(lo+1,r.frames.length-1)],f=(t-a.at)/(b.at-a.at||1),room=this.room;room.serverTime=t;
  const wet=(a.wet??0)+((b.wet??0)-(a.wet??0))*f;if(room.summit)room.summit.weather=wet;if(room.voyager){room.voyager.wet=wet;Object.assign(room.voyager.vsc,a.vsc);}
  for(let i=0;i<room.players.length;i++){
   const p=room.players[i],c=a.cars[i],n=b.cars[i],car=p.car,next=f>=.5?n:c;
   car.x=c[0]+(n[0]-c[0])*f;car.z=c[1]+(n[1]-c[1])*f;car.h=c[2]+Math.atan2(Math.sin(n[2]-c[2]),Math.cos(n[2]-c[2]))*f;car.v=c[3]+(n[3]-c[3])*f;car.steer=c[4]+(n[4]-c[4])*f;
   car.pos.i=next[5];car.pos.lat=next[6];car.pos.s=next[7];p.progress=c[8]+(n[8]-c[8])*f;p.completedLaps=c[9];p.rank=c[10];p.finishMs=c[11];p.dnf=c[12];p.block!.ghost=!c[13];
   const s=a.strategy?.[i],v=p.summit;if(s&&v){v.compound=s[0];v.wear=s[1];v.pitUntil=s[2];v.pitStops=s[3];v.pitArmed=s[4];v.nextCompound=s[5];v.lapValid=s[6];}
   const a2=a.atlas?.[i],v2=p.atlas;if(a2&&v2){v2.damage=a2[0];v2.pitService=a2[1];v2.pitDurationMs=a2[2];v2.yellow=a2[3];v2.blue=a2[4];v2.boundary=a2[5];v2.warnings=a2[6];}
   const o=a.odyssey?.[i],ov=p.odyssey;if(o&&ov){ov.pitStartedMs=o[0];ov.qualifiedStopMs=o[1];ov.stopMissed=o[2];}
   const e=a.expedition?.[i],ev=p.expedition;if(e&&ev){ev.warnings=e[0];ev.vscPasses=e[1];ev.penaltyMs=e[2];ev.lastReason=e[3];ev.lastAt=e[4];ev.adjustedFinishMs=c[11]===null?null:c[11]+e[2];}
  }
  this.diagnostics.samples++;this.diagnostics.binarySearches++;return room;
 }
}

/** Elapsed playback advances on every RAF; drawing is independently capped and idle while paused. */
export class OrbitReplayPacer{
 private dirty=true;private drawnAt=-Infinity;private settling=0;
 readonly diagnostics={draws:0,skipped:0};
 invalidate(settleMs=350){this.dirty=true;this.settling=Math.max(this.settling,settleMs);}
 shouldDraw(now:number,playing:boolean,fps:30|60,continuous=false){
  const interval=1000/fps,elapsed=now-this.drawnAt;
  if(!this.dirty&&!playing&&!continuous&&this.settling<=0||elapsed+1e-6<interval){this.diagnostics.skipped++;return false;}
  this.settling=Math.max(0,this.settling-(Number.isFinite(elapsed)?elapsed:interval));this.dirty=false;this.drawnAt=now;this.diagnostics.draws++;return true;
 }
}
