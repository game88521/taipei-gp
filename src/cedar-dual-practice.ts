/** Rex <game88521@gmail.com>. One local human and one AI share a real FreeCar. */
import {FreeCar,type CarSpec} from './freecar.ts';
import type {Collider} from './citydata.ts';
import type {WorkshopRoads} from './nexus-workshop.ts';
import {CtfRoadDriver} from '../shared/orbit-ctf-driver.mjs';
import {createCedarCourse,cedarIdle,cedarNeutral,cedarPose,cedarNear,cedarCrossed,parseCedarControl,validCedarPose,type CedarCourse,type CedarControl,type CedarDualRole} from '../shared/cedar-city-games.ts';

export const CEDAR_DUAL_PRACTICE_VERSION='cedar-dual-practice-v1';
export type CedarDualLesson='slow'|'handoff'|'route';
export interface CedarDualPracticeOptions{roads:WorkshopRoads;collider:()=>Collider|null;car?:FreeCar;surfaceAt?:typeof FreeCar.surface;spec?:CarSpec}
export class CedarDualPractice{
 readonly v=CEDAR_DUAL_PRACTICE_VERSION;readonly car:FreeCar;readonly options:CedarDualPracticeOptions;
 phase:'ready'|'countdown'|'running'|'handoff'|'paused'|'finished'='ready';reason:''|'complete'|'timeout'|'simulation'='';
 role:CedarDualRole='steer';lesson:CedarDualLesson='route';course:CedarCourse;leg=0;next=0;epoch=0;elapsedMs=0;distance=0;
 controls={human:cedarIdle(),ai:cedarIdle(),merged:cedarIdle()};
 private driver=new CtfRoadDriver('casual');private now=0;private accumulator=0;private neutralMs=0;private dwell=0;private countdown=0;private disposed=false;private inputAt=-Infinity;private originalSpec:CarSpec;
 constructor(options:CedarDualPracticeOptions){this.options=options;this.car=options.car??new FreeCar();this.originalSpec={...(options.spec??this.car.spec)};this.course=createCedarCourse(options.roads);}
 start(config:{lesson:CedarDualLesson;role:CedarDualRole}){
  if(this.disposed||!['slow','handoff','route'].includes(config.lesson)||!['steer','pedals'].includes(config.role))throw Error('單人雙控練習設定無效');
  this.lesson=config.lesson;this.role=config.role;this.course=createCedarCourse(this.options.roads,config.lesson==='slow'?120:config.lesson==='handoff'?160:360);this.driver=new CtfRoadDriver('casual');
  this.phase='ready';this.reason='';this.leg=this.next=this.elapsedMs=this.distance=this.now=this.accumulator=this.neutralMs=this.dwell=this.countdown=0;this.epoch++;this.inputAt=-Infinity;this.clearInput();
  this.car.spec={...this.originalSpec,...config.lesson==='slow'?{vmax:5}: {}};FreeCar.surface=this.options.surfaceAt??FreeCar.surface;
  const s=this.course.path[0],b=this.course.path[2];this.car.place(s.x,s.z,Math.atan2(b.x-s.x,b.z-s.z),s.y);
 }
 input(raw:unknown){const value=parseCedarControl(raw,this.role);if(this.disposed||!value)throw Error('單人雙控只接受目前角色的控制');if(this.phase!=='running'&&!cedarNeutral(value))throw Error('請先放開全部操控並確認角色');this.controls.human=value;this.inputAt=this.now;if(!cedarNeutral(value))this.neutralMs=0;}
 confirm(){if(this.disposed||!['ready','paused','handoff'].includes(this.phase)||this.neutralMs<650||this.now-this.inputAt>150||!cedarNeutral(this.controls.human))return false;this.phase='countdown';this.countdown=3000;this.clearInput();return true;}
 pause(){if(this.disposed||this.phase==='finished'||this.phase==='ready')return;this.phase='paused';this.neutralMs=0;this.accumulator=0;this.clearInput();this.car.vx=this.car.vz=this.car.w=0;}
 private clearInput(){this.controls={human:cedarIdle(),ai:cedarIdle(),merged:cedarIdle()};this.inputAt=-Infinity;}
 /** No wall-clock catch-up or independent loop; the owning scene calls this once per simulation frame. */
 advance(dt:number,raw?:unknown,playing=true){
  if(this.disposed||this.phase==='finished')return;if(!playing){this.pause();return;}if(!Number.isFinite(dt)||dt<=0)return;if(dt>1){this.pause();return;}if(raw!==undefined)this.input(raw);this.accumulator=Math.min(.25,this.accumulator+dt);
  while(this.accumulator>=1/60&&(this.phase as string)!=='finished'){
   this.accumulator-=1/60;this.now+=1000/60;const human=this.controls.human;
   if(cedarNeutral(human)&&this.now-this.inputAt<=500)this.neutralMs+=1000/60;else this.neutralMs=0;
   if(this.phase==='countdown'){this.countdown-=1000/60;if(this.countdown<=.001){this.phase='running';this.inputAt=this.now;}continue;}
   if(this.phase!=='running')continue;
   if(this.now-this.inputAt>500){this.pause();break;}
   this.elapsedMs+=1000/60;const before={x:this.car.x,y:this.car.y,z:this.car.z},stop=this.lesson!=='slow'&&this.leg===0?this.course.station:this.course.gates.length-1,goal=this.course.gates[stop];
   const drive=this.driver.input(this.car,goal,this.options.roads,this.now),ai=this.role==='steer'?{steer:0,throttle:drive.throttle,brake:drive.brake,active:true}:{steer:drive.steer,throttle:false,brake:false,active:true};
   const merged=human.active?{steer:this.role==='steer'?human.steer:ai.steer,throttle:this.role==='pedals'?human.throttle:ai.throttle,brake:this.role==='pedals'?human.brake:ai.brake,active:true}:cedarIdle();this.controls.ai=ai;this.controls.merged=merged;
   FreeCar.surface=this.options.surfaceAt??FreeCar.surface;this.car.drift=false;this.car.update(1/60,merged.steer,merged.throttle,merged.brake,this.options.collider());
   if(!human.active){this.car.vx*=.78;this.car.vz*=.78;this.car.w*=.65;}
   this.distance+=Math.hypot(this.car.x-before.x,this.car.z-before.z);if(!validCedarPose(cedarPose(this.car))){this.finish('simulation');break;}
   if(this.next<stop&&cedarCrossed(before,this.car,this.course.gates[this.next]))this.next++;
   if(this.next===stop&&cedarNear(this.car,goal)&&Math.hypot(this.car.vx,this.car.vz)<1.8)this.dwell+=1000/60;else this.dwell=0;
   if(this.dwell>=600){this.next=stop+1;this.dwell=0;if(this.lesson!=='slow'&&this.leg===0){this.leg=1;this.role=this.role==='steer'?'pedals':'steer';this.epoch++;this.phase='handoff';this.driver=new CtfRoadDriver('casual');this.neutralMs=0;this.clearInput();this.car.vx=this.car.vz=this.car.w=0;}else this.finish('complete');}
   if(this.elapsedMs>=360000)this.finish('timeout');
  }
 }
 private finish(reason:'complete'|'timeout'|'simulation'){if(this.phase==='finished')return;this.phase='finished';this.reason=reason;this.clearInput();this.car.vx=this.car.vz=this.car.w=0;}
 snapshot(){return{v:this.v,mode:'local-ai-dual' as const,lesson:this.lesson,phase:this.phase,reason:this.reason,role:this.role,aiRole:this.role==='steer'?'pedals' as const:'steer' as const,epoch:this.epoch,leg:this.leg,next:this.next,elapsedMs:Math.round(this.elapsedMs),distance:this.distance,neutralReady:this.neutralMs>=650,countdownMs:Math.max(0,Math.ceil(this.countdown)),course:this.course,pose:cedarPose(this.car),controls:structuredClone(this.controls)};}
 dispose(){this.pause();this.clearInput();this.disposed=true;}
}
