/** Rex <game88521@gmail.com>. Offline authority: same FreeCar, contacts, road driver and CTF rules. */
import {FreeCar} from './freecar';
import {streetContact} from '../shared/atlas-city-contact';
import {ROAD_Y} from './surface';
import type {Collider} from './citydata';
import type {WorkshopRoads} from './nexus-workshop';
import {COOP_STATIONS} from '../shared/nexus-coop';
import {CTF_VERSION,ctfTeam,type CtfState} from '../shared/lantern-ctf';
import {CTF_PRACTICE_VERSION,type PracticeLesson,type CtfPractice} from '../shared/prism-city-modes';
import {resetCtf,stepCtf,finishCtf,type CtfAuthorityRoom} from '../shared/orbit-ctf-authority.mjs';
import {practiceInput,practiceEvent,type PracticeActor} from '../shared/orbit-ctf-driver.mjs';
import {createOrienteer,resetOrienteer,stepOrienteer,finishOrienteer,ORBIT_CITY_DURATION_MS,type OrbitActor,type OrienteerState} from '../shared/orbit-city-modes';
import {SOCIAL_VERSION,type SocialRoom,type SocialInput,type SocialPlayer} from '../shared/expedition-social';
import {createSurvival,stepSurvival,type SurvivalState,type SurvivalRuntime,type PulseOfflineOptions,type PulseDifficulty} from '../shared/pulse-survival';
import {CityReplayRecorder} from '../shared/pulse-city-recorder.mjs';
const idle=():SocialInput=>({steer:0,throttle:false,brake:false,handbrake:false,active:false});
const id=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),v=>v.toString(16).padStart(2,'0')).join('');
const pose=(c:FreeCar)=>({x:c.x,z:c.z,y:c.y,h:Math.atan2(Math.sin(c.h),Math.cos(c.h)),vx:c.vx,vz:c.vz,w:c.w,vy:c.vy,steer:c.steer,pitch:c.pitch,roll:c.roll});
interface LocalActor extends PracticeActor{vehicle:string;name:string;epoch:number;ack:number;outcome:''|'left';role:'driver';ready:boolean;connected:boolean;combo:number;maxCombo:number;captureMs:number}
function offlineCtf(roads:WorkshopRoads):CtfState{
 const a=COOP_STATIONS[0],b=COOP_STATIONS.find(s=>s.id==='station-6')!,from=roads.nearest(a.x,a.z,'ground',150),to=roads.nearest(b.x,b.z,'ground',150);if(!from||!to)throw Error('離線搶旗基地無法連接道路');const route=roads.route([from.id,to.id]),red={...route.start,y:route.start.y+ROAD_Y};let traveled=0,blue:null|typeof red=null;
 for(let i=1;i<route.path.length;i++){const a=route.path[i-1],b=route.path[i],d=Math.hypot(b[0]-a[0],b[1]-a[1]);if(d>.001&&traveled+d>=360){const t=(360-traveled)/d;blue={x:a[0]+(b[0]-a[0])*t,z:a[1]+(b[1]-a[1])*t,y:route.ys[i-1]+(route.ys[i]-route.ys[i-1])*t+ROAD_Y,h:Math.atan2(a[0]-b[0],a[1]-b[1])};break;}traveled+=d;}
 if(!blue||Math.hypot(red.x-blue.x,red.z-blue.z)<40)throw Error('搶旗道路長度不足');return{v:CTF_VERSION,bases:{red,blue},flags:[],scores:{red:0,blue:0},winner:null,events:0};
}
export class OrbitLocalAuthority{
 readonly selfId='local-human';readonly runId=id();readonly players=new Map<string,LocalActor>();readonly practice:CtfPractice;readonly ctf:CtfState;readonly orienteer:OrienteerState|null;readonly survival:SurvivalState|null;readonly aiDifficulty:PulseDifficulty;readonly recorder:CityReplayRecorder;
 private survivalRuntime:SurvivalRuntime={last:null,segmentTravel:0};private recordedAt=-Infinity;private recordedEvents=-1;
 phase:'countdown'|'running'|'finished'='countdown';reason:SocialRoom['reason']='';now=Date.now();readonly startAt=this.now+3000;readonly endsAt:number;simAt=this.now;private accumulator=0;
 get colliderForRestart(){return this.collider;}
 constructor(readonly kind:'ctf'|'orienteer'|'survival',readonly roads:WorkshopRoads,private collider:()=>Collider|null,lesson:PracticeLesson='scrimmage',name='離線車手',readonly options:PulseOfflineOptions={}){
  this.aiDifficulty=options.difficulty??'casual';if(!['casual','tactical'].includes(this.aiDifficulty))throw Error('離線AI難度無效');
  this.practice={v:CTF_PRACTICE_VERSION,lesson,completed:false};this.ctf=offlineCtf(roads);this.orienteer=kind==='orienteer'?createOrienteer(roads):null;this.survival=kind==='survival'?createSurvival(roads,options.seed):null;this.endsAt=this.startAt+(kind==='ctf'?180000:kind==='survival'?720000:ORBIT_CITY_DURATION_MS);this.recorder=new CityReplayRecorder({source:'social',mode:kind});
  for(let slot=0;slot<(kind==='ctf'?4:1);slot++){const p:LocalActor={id:slot?'local-ai-'+slot:this.selfId,slot,car:new FreeCar(),points:0,client:slot?null:{},...slot?{bot:true}:{},outcome:'',vehicle:'sedan',name:slot?'離線AI '+slot:name,epoch:1,ack:0,ready:true,connected:true,role:'driver',combo:0,maxCombo:0,captureMs:0};const s=this.survival?.home??this.orienteer?.home??this.ctf.bases[ctfTeam(slot)],back=Math.floor(slot/2)*7,side=kind==='ctf'?(slot%2?1.7:-1.7):0;p.car.place(s.x+Math.cos(s.h)*side-Math.sin(s.h)*back,s.z-Math.sin(s.h)*side-Math.cos(s.h)*back,s.h,s.y);this.players.set(p.id,p);}
  if(kind==='ctf')resetCtf(this as unknown as CtfAuthorityRoom);else if(this.orienteer)resetOrienteer(this.orienteer,this.players.values());this.record(true);
 }
 private record(force=false){const events=this.survival?.events??this.orienteer?.events??this.ctf.events;if(!force&&events===this.recordedEvents&&this.now-this.recordedAt<200-.01)return;this.recordedAt=this.now;this.recordedEvents=events;this.recorder.sample(this.now,[...this.players.values()].map(p=>({key:p.id,slot:p.slot,vehicle:p.vehicle,pose:pose(p.car),epoch:p.epoch,connected:true,role:'driver',outcome:p.outcome})),{weather:'dry',...this.survival?{survival:this.survival}:this.orienteer?{orienteer:this.orienteer}:{ctf:this.ctf}});}
 private finish=(reason:string,at:number)=>{if(this.phase==='finished')return;this.reason=(reason==='invalid-state'?'server-stall':reason)as SocialRoom['reason'];this.simAt=at;if(this.kind==='ctf')finishCtf(this as unknown as CtfAuthorityRoom,reason);else if(this.orienteer)finishOrienteer(this.orienteer,this.players.values(),reason==='complete');if(this.survival&&!this.survival.finished){this.survival.finished=true;this.survival.reason='invalid-state';this.survival.dwellMs=0;this.survival.events++;}this.phase='finished';if(this.kind==='ctf'&&this.practice.lesson==='scrimmage'&&reason==='complete')this.practice.completed=true;this.record(true);this.recorder.event(this.now,'finish',[],reason);this.recorder.finish(this.now,reason);for(const p of this.players.values())p.car.vx=p.car.vz=p.car.w=0;};
 advance(dt:number,input:SocialInput,playing:boolean){if(this.phase==='finished'||!playing||!Number.isFinite(dt)||dt<=0)return;this.accumulator=Math.min(.2,this.accumulator+dt);
  while(this.accumulator>=1/60&&(this.phase as string)!=='finished'){this.accumulator-=1/60;this.now+=1000/60;this.simAt=this.now;if(this.now<this.startAt)continue;this.phase='running';
   for(const p of this.players.values()){const control=p.bot?practiceInput(this,p,this.roads,this.now):input;p.car.drift=control.active&&control.handbrake&&Math.abs(p.car.v)>8;p.car.update(1/60,control.active?control.steer:0,control.active&&control.throttle,control.active&&control.brake,this.collider());if(!control.active){p.car.vx*=.8;p.car.vz*=.8;p.car.w*=.8;}if(!Object.values(pose(p.car)).every(Number.isFinite)){this.finish('server-stall',this.now);return;}}
   if(this.kind==='ctf'){const all=[...this.players.values()],contacts:string[][]=[];if(this.now>=this.startAt+3000)for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++)if(streetContact(all[i].car,all[j].car).touch)contacts.push([all[i].id,all[j].id]);stepCtf(this as unknown as CtfAuthorityRoom,contacts,this.now,this.finish,(at,type,keys=[],detail='')=>{this.recorder.event(at,type,keys,detail);practiceEvent(this,type,keys,detail);});if(this.practice.completed)this.finish('complete',this.now);}
   else if(this.survival){const p=this.players.get(this.selfId)!;stepSurvival(this.survival,this.survivalRuntime,p.car,1000/60,detail=>this.recorder.event(this.now,'survival',[p.id],detail));p.points=this.survival.stage;if(this.survival.finished)this.finish(this.survival.reason,this.now);}
   else {stepOrienteer(this.orienteer!,this.players.values(),this.now,(detail,slot)=>{const p=[...this.players.values()].find(p=>p.slot===slot);this.recorder.event(this.now,'orienteer',p?[p.id]:[],detail);});if(this.orienteer!.participants.every(p=>p.returned))this.finish('complete',this.now);}
   this.record();
   if(this.now>=this.endsAt&&this.phase==='running')this.finish('complete',this.endsAt);
  }
 }
 snapshot():SocialRoom{return{v:SOCIAL_VERSION,code:'LCAL22',hostId:this.selfId,mode:this.kind,weather:'dry',phase:this.phase,revision:1,locked:true,runId:this.runId,round:1,leg:0,serverTime:this.now,startAt:this.startAt,endsAt:this.survival?this.now<this.startAt?this.startAt+this.survival.timeLeftMs:this.now+this.survival.timeLeftMs:this.endsAt,reason:this.reason,players:[...this.players.values()].map(p=>({id:p.id,name:p.name,slot:p.slot,connected:true,ready:true,vehicle:p.vehicle,role:p.role,pose:pose(p.car),ack:0,epoch:p.epoch,points:p.points,combo:0,maxCombo:0,captureMs:0,outcome:p.outcome,...p.bot?{bot:true}:{}} as SocialPlayer)),marks:[],...this.kind==='ctf'?{ctf:structuredClone(this.ctf),practice:{...this.practice},aiDifficulty:this.aiDifficulty}:this.survival?{survival:structuredClone(this.survival)}:{orienteer:structuredClone(this.orienteer!)}};}
}
