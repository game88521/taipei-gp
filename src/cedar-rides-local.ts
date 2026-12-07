/** Rex <game88521@gmail.com>. Local shared-rule authority; zero sockets and no wallet writes. */
import {FreeCar,type CarSpec} from './freecar.ts';
import type {Collider} from './citydata.ts';
import type {WorkshopRoads} from './nexus-workshop.ts';
import {CedarRidesDispatch,CEDAR_RIDES_LOCAL_VERSION,type CedarRidePreview} from '../shared/cedar-rides.ts';
import {cedarIdle,cedarNeutral,cedarPose,parseCedarControl,validCedarPose} from '../shared/cedar-city-games.ts';
export class CedarRidesLocal{
 readonly v=CEDAR_RIDES_LOCAL_VERSION;readonly car=new FreeCar();readonly dispatch:CedarRidesDispatch;phase:'ready'|'countdown'|'running'|'paused'|'finished'='ready';reason='';
 private collider:()=>Collider|null;private surface:typeof FreeCar.surface;private input=cedarIdle();private accumulator=0;private neutralMs=0;private countdown=3000;private disposed=false;private elapsed=0;private quote:{value:CedarRidePreview;expiresAt:number}|null=null;
 constructor(o:{roads:WorkshopRoads;collider:()=>Collider|null;surfaceAt?:typeof FreeCar.surface;spec?:CarSpec;seed?:number}){this.collider=o.collider;this.surface=o.surfaceAt??FreeCar.surface;this.dispatch=new CedarRidesDispatch(o.roads,[0],o.seed);this.car.spec={...(o.spec??this.car.spec)};FreeCar.surface=this.surface;const [s,b]=this.dispatch.map.course.path;this.car.place(s.x,s.z,Math.atan2(b.x-s.x,b.z-s.z),s.y);this.dispatch.step(0,[{slot:0,car:this.car,enabled:true}]);}
 confirm(){if(!['ready','paused'].includes(this.phase)||this.neutralMs<650||!cedarNeutral(this.input))return false;this.input=cedarIdle();this.countdown=3000;this.phase='countdown';return true;}
 pause(){if(this.phase==='finished'||this.disposed)return;this.phase='paused';this.input=cedarIdle();this.accumulator=this.neutralMs=0;this.car.vx=this.car.vz=this.car.w=0;}
 preview(id:string){if(this.disposed||this.phase==='finished')throw Error('本機共乘已結束');const value=this.dispatch.preview(0,id);this.quote={value,expiresAt:this.elapsed+5000};return structuredClone(value);}
 acceptPreview(){const q=this.quote;this.quote=null;if(!q||this.elapsed>q.expiresAt)throw Error('共乘預覽已過期');this.dispatch.claim(0,q.value.orderId,q.value.revision,q.value.plan);}
 reorder(plan:string[]){if(this.disposed||this.phase==='finished')throw Error('本機共乘已結束');this.dispatch.reorder(0,plan);this.quote=null;}
 advance(dt:number,raw:unknown,playing=true){if(this.disposed||this.phase==='finished')return;const input=parseCedarControl(raw);if(!input)throw Error('共乘只接受操控輸入');if(!playing||dt>1){this.pause();return;}if(!Number.isFinite(dt)||dt<=0)return;if(this.phase!=='running'&&!cedarNeutral(input))throw Error('請先放開並確認共乘操控');this.input=input;this.accumulator=Math.min(.25,this.accumulator+dt);
  while(this.accumulator>=1/60&&(this.phase as string)!=='finished'){this.accumulator-=1/60;if(cedarNeutral(input))this.neutralMs+=1000/60;else this.neutralMs=0;if(this.phase==='countdown'){this.countdown-=1000/60;if(this.countdown<=.001)this.phase='running';continue;}if(this.phase!=='running')continue;this.elapsed+=1000/60;FreeCar.surface=this.surface;this.car.drift=false;this.car.update(1/60,input.active?input.steer:0,input.active&&input.throttle,input.active&&input.brake,this.collider());if(!input.active){this.car.vx*=.78;this.car.vz*=.78;this.car.w*=.65;}try{if(!validCedarPose(cedarPose(this.car)))throw Error('物理狀態無效');this.dispatch.step(this.elapsed,[{slot:0,car:this.car,enabled:true}]);}catch{this.dispatch.finish('aborted');this.reason='simulation';}if(this.dispatch.state.finished){this.phase='finished';this.reason||=this.dispatch.state.reason;this.car.vx=this.car.vz=this.car.w=0;}}
 }
 snapshot(){return{v:this.v,mode:'solo-rides' as const,phase:this.phase,reason:this.reason,neutralReady:this.neutralMs>=650,map:this.dispatch.map,state:this.dispatch.snapshot(),pose:cedarPose(this.car)};}
 dispose(){if(this.disposed)return;this.pause();this.quote=null;this.disposed=true;}
}
