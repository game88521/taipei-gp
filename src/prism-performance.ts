// Rex <game88521@gmail.com>. Presentation-only policies; never changes a simulation clock.
import type {RoomSnapshot} from '../shared/multiplayer-protocol';
/** Same 90/120m hysteresis as the single-player F1 fleet. */
export function prismFarCar(wasFar:boolean,distanceSquared:number,focus=false){
  if(focus||!Number.isFinite(distanceSquared)||distanceSquared<0)return false;
  return distanceSquared>(wasFar?90*90:120*120);
}

/** Roster, lifecycle and race-control changes bypass UI coalescing. Poses never do. */
export function prismRoomUiKey(room:RoomSnapshot|null|undefined){
  if(!room)return '';
  // observeReplay advances frame/duration counters on every snapshot. Only identity, availability,
  // truncation and the saved-duration text change replay controls or their readable result.
  const replay=room.replay?[room.replay.id,room.replay.ready,room.replay.truncated,room.replay.ready?room.replay.recordedMs:null]:null;
  // A frozen Harbor clock translates both absolute times on every snapshot. Compare their
  // original pause origin and deadline offset, while retaining every actual pause-state event.
  const network=room.harborNetwork,frozen=network?.enabled&&network.phase!=='idle'&&network.pausedAt!==null&&network.elapsedMs!==null&&room.startAt!==null;
  const startAt=frozen?network.pausedAt!-network.elapsedMs!:room.startAt;
  const deadlineAt=frozen&&room.deadlineAt!=null?startAt!+(room.deadlineAt-room.startAt!):room.deadlineAt;
  return JSON.stringify([room.code,room.phase,room.matchId,room.trackId,room.trackRevision,room.trackStamp,room.hostId,room.hostManagement?.lobbyRevision,startAt,deadlineAt,room.deadlineReason,
    room.summit?.revision,room.summit?.stage,room.arena?.revision,room.cup?.revision,room.meridian?.revision,room.meridian?.stage,room.meridian?.complete,room.meridian?.aborted,
    room.series?.roundIndex,room.series?.complete,room.elimination?.nextAt,room.harborNetwork,
    room.players.map(p=>[p.id,p.name,p.color,p.connected,p.ready,p.loaded,p.rank,p.completedLaps,p.finishMs,p.bestLapMs,p.dnf,p.dnfReason,p.timeTrialDone,p.eliminated,p.eliminationWinner,p.block?.ghost,p.cup?.active,p.arena,p.meridian?.active,p.meridian?.generation,p.summit?.pitUntil]),
    room.spectators,replay]);
}

type TimerDriver={set:(callback:()=>void,milliseconds:number)=>unknown;clear:(handle:unknown)=>void};
/** Bounded latest-state UI dispatch; every transport snapshot still reaches the scene immediately. */
export class PrismUiDispatch {
  readonly stats={snapshots:0,dispatches:0,critical:0,coalesced:0};
  private last=-Infinity;private key:string|null=null;private timer:unknown|null=null;private active=true;
  constructor(private render:()=>void,private interval=200,private now=()=>performance.now(),private timers:TimerDriver={set:(fn,ms)=>setTimeout(fn,ms),clear:id=>clearTimeout(id as ReturnType<typeof setTimeout>)}){}
  snapshot(key:string){
    if(!this.active)return;this.stats.snapshots++;
    const at=this.now(),critical=key!==this.key;this.key=key;
    if(critical||at<this.last||at-this.last>=this.interval){if(critical)this.stats.critical++;this.state();return;}
    this.stats.coalesced++;
    if(this.timer===null)this.timer=this.timers.set(()=>{this.timer=null;if(this.active)this.dispatch();},Math.max(0,this.interval-(at-this.last)));
  }
  state(){if(!this.active)return;this.cancel();this.dispatch();}
  private dispatch(){this.last=this.now();this.stats.dispatches++;this.render();}
  private cancel(){if(this.timer!==null)this.timers.clear(this.timer);this.timer=null;}
  suspend(){this.active=false;this.cancel();}
  resume(){this.active=true;this.last=-Infinity;this.key=null;}
}

let storageEpoch=0;
if(typeof addEventListener==='function'){
  addEventListener('storage',()=>{storageEpoch++;});
  addEventListener('pageshow',()=>{storageEpoch++;});
}
/** Cache both missing and populated storage records, including failures; explicit actions can refresh. */
export class PrismStorageMemo<T> {
  readonly stats={reads:0,hits:0};private valid=false;private epoch=-1;private at=-Infinity;private value!:T;
  constructor(private read:()=>T,private now=()=>Date.now(),private ttl=1000){}
  get(force=false):T{
    const at=this.now();
    if(!force&&this.valid&&this.epoch===storageEpoch&&at>=this.at&&at-this.at<this.ttl){this.stats.hits++;return this.value;}
    this.value=this.read();this.at=at;this.epoch=storageEpoch;this.valid=true;this.stats.reads++;return this.value;
  }
  invalidate(){this.valid=false;}
}
