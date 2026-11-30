/** Rex <game88521@gmail.com>. Real FreeCar prediction; authoritative mission decisions stay on the server. */
import {VoyagerCityClock,VoyagerCityPrediction} from './voyager-city-prediction';
import {MultiplayerNetworkWindow} from './multiplayer-network';
import type {FreeCar} from './freecar';
import type {Collider} from './citydata';
import type {CityRaceInput,CityRacePlayer,CityRacePose} from '../shared/summit-city-race';

interface Actor extends CityRacePlayer{needsConfirm?:boolean}
export interface OrbitMotionRoom{code:string;revision:number;matchId:string|null;phase:string;serverTime:number;players:Actor[];branch?:{phase:string;revision:number}|null}
const angle=(a:number,b:number,f:number)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*f;
const pose=(p:CityRacePose):CityRacePose=>({...p});
interface Remote{generation:string;samples:{at:number;pose:CityRacePose}[];target:number}

export class OrbitCityMotion{
 readonly prediction:VoyagerCityPrediction;private clock=new VoyagerCityClock();private network=new MultiplayerNetworkWindow();
 private peers=new Map<string,Remote>();private displayed=new Map<string,CityRacePose>();private lastSnapshot=-Infinity;private elapsed=0;private driving=false;private gate=0;private lastGeneration='';
 readonly diagnostics={steps:0,reconciliations:0,corrections:0,initializations:0,maxCorrectionMetres:0,lastCorrectionMetres:0,layerSnaps:0,remoteInterpolations:0,resets:0,queued:0,ack:0,interpolationMs:110};
 constructor(readonly car:FreeCar,collider:()=>Collider|null){this.prediction=new VoyagerCityPrediction(car,collider);}
 reset(){this.prediction.reset();this.clock.reset();this.network.reset();this.peers.clear();this.displayed.clear();this.lastSnapshot=-Infinity;this.elapsed=0;this.driving=false;this.gate++;this.lastGeneration='';this.diagnostics.resets++;this.diagnostics.queued=0;}
 suspend(){this.prediction.suspend();this.diagnostics.queued=0;this.clock.reset();if(this.driving){this.driving=false;this.gate++;}}
 remotePose(id:string){return this.displayed.get(id)??null;}
 frame(room:OrbitMotionRoom,selfId:string,dt:number,serverNow:number,canDrive:boolean,input:()=>CityRaceInput,send:(input:CityRaceInput)=>number|null){
  if(!Number.isFinite(dt)||dt<0||dt>.1){this.suspend();return;}
  this.elapsed+=dt;const own=room.players.find(p=>p.id===selfId),objective=room.phase==='racing'&&(!room.branch||room.branch.phase==='driving');
  const driving=!!own&&own.connected&&!own.needsConfirm&&own.finishMs===null&&!own.dnf&&objective&&canDrive&&serverNow-room.serverTime<=180;
  if(driving!==this.driving){if(this.driving)send({steer:0,throttle:false,brake:false,handbrake:false,active:false});this.gate++;this.driving=driving;this.clock.reset();}
  if(own){
   const generation=[room.code,room.matchId,room.revision,own.motionRevision,room.branch?.revision,this.gate].join(':');
   // A deck change or teleport cannot blend through the road underneath it.
   if(room.serverTime>this.lastSnapshot&&Math.abs(this.car.y-own.pose.y)>2.2){this.prediction.reset();this.diagnostics.layerSnaps++;}
   const before={x:this.car.x,z:this.car.z},initialized=generation===this.lastGeneration;
   if(this.prediction.reconcile(own,room.serverTime,generation,driving)){
    const correction=Math.hypot(before.x-this.prediction.simulated.x,before.z-this.prediction.simulated.z);
    this.diagnostics.reconciliations++;if(initialized){this.diagnostics.lastCorrectionMetres=correction;this.diagnostics.maxCorrectionMetres=Math.max(this.diagnostics.maxCorrectionMetres,correction);if(correction>.001)this.diagnostics.corrections++;}else this.diagnostics.initializations++;this.lastGeneration=generation;this.diagnostics.ack=own.ack;
   }
   if(driving){if(!this.clock.advance(dt,()=>{const controls={...input(),active:true},seq=send(controls);if(seq!==null&&this.prediction.advance(seq,controls))this.diagnostics.steps++;})){this.suspend();}}
   else this.prediction.suspend();
   this.prediction.render(dt);this.diagnostics.queued=this.prediction.queued;
  }
  const ids=new Set(room.players.filter(p=>p.id!==selfId).map(p=>p.id));for(const id of this.peers.keys())if(!ids.has(id)){this.peers.delete(id);this.displayed.delete(id);}
  if(room.serverTime>this.lastSnapshot){this.network.observe(this.elapsed*1000,room.serverTime,serverNow);this.lastSnapshot=room.serverTime;}
  this.diagnostics.interpolationMs=this.network.delayMs;
  for(const p of room.players){
   if(p.id===selfId)continue;const generation=[room.code,room.matchId,room.revision,p.motionRevision,room.branch?.revision].join(':');let remote=this.peers.get(p.id);const latest=remote?.samples.at(-1);
   if(!remote||remote.generation!==generation||latest&&(Math.abs(latest.pose.y-p.pose.y)>2.2||Math.hypot(latest.pose.x-p.pose.x,latest.pose.z-p.pose.z)>40)){remote={generation,samples:[],target:-Infinity};this.peers.set(p.id,remote);}
   if(!remote.samples.length||room.serverTime>remote.samples.at(-1)!.at){remote.samples.push({at:room.serverTime,pose:pose(p.pose)});if(remote.samples.length>12)remote.samples.shift();}
   if(!objective||!p.connected||p.needsConfirm){this.displayed.set(p.id,pose(p.pose));continue;}
   const target=Math.max(remote.target,Math.min(room.serverTime,serverNow-this.network.delayMs));remote.target=target;let a=remote.samples[0],b=a;
   for(const sample of remote.samples){if(sample.at<=target)a=sample;if(sample.at>=target){b=sample;break;}b=sample;}
   const f=Math.max(0,Math.min(1,(target-a.at)/(b.at-a.at||1))),out=pose(a.pose);
   for(const key of['x','y','z','vx','vz','steer']as const)out[key]=a.pose[key]+(b.pose[key]-a.pose[key])*f;
   for(const key of['h','pitch','roll']as const)out[key]=angle(a.pose[key],b.pose[key],f);
   this.displayed.set(p.id,out);if(a!==b)this.diagnostics.remoteInterpolations++;
  }
 }
}
