import {DawnGameService} from './dawn-game-service.mjs';
import {FreeCar,roadArena,arenaCollider,moveDawnCar,citySight,cedarPose} from './dawn-game-world.mjs';
import {DAWN_HIDE_VERSION,DAWN_HIDE_MATCH_MS,DAWN_HIDE_MS,DAWN_SEARCH_MS} from '../shared/dawn-hide.ts';
class HideEngine{
 constructor(world){this.world=world;this.matchMs=DAWN_HIDE_MATCH_MS;this.arena=roadArena(world,'dawn-hide-south-v1',160,360);this.collider=arenaCollider(this.arena,world.collider);}
 init(){this.round=0;this.stage='hide';this.hideEndsAt=this.searchEndsAt=this.intermissionUntil=null;this.capture=0;this.clues=[];this.used=0;this.clueReadyAt=0;this.results=[];this.scores=[0,0];this.winner=null;}
 role(slot){return slot===this.round?'hider':'seeker';}
 place(r){FreeCar.surface=this.world.surfaceAt;for(const p of r.players.values()){const index=p.slot===this.round?16:2,s=this.arena.path[index],b=this.arena.path[index+2];p.car.spec={...this.world.spec('sedan'),vmax:12};p.car.place(s.x,s.z,Math.atan2(b.x-s.x,b.z-s.z),s.y);}}
 setup(r,service,at){this.stage='hide';this.capture=0;this.used=0;this.clues=[];this.clueReadyAt=0;this.hideEndsAt=r.startAt+DAWN_HIDE_MS;this.searchEndsAt=this.hideEndsAt+DAWN_SEARCH_MS;this.intermissionUntil=null;this.place(r);service.event(r,at,'round',this.round,this.round);}
 start(r,s,at){this.setup(r,s,at);}
 next(r,s,at){this.round=1;r.revision++;r.phase='countdown';r.startAt=at+3000;r.simAt=r.startAt;for(const p of r.players.values()){s.resetInput(p,at);p.confirmed=true;}this.setup(r,s,at);}
 pair(r){const all=[...r.players.values()];return{hider:all.find(p=>p.slot===this.round),seeker:all.find(p=>p.slot!==this.round)};}
 clue(r,s,p,at){if(r.phase!=='running'||this.stage!=='search'||p.slot===this.round||this.used>=3||at<this.clueReadyAt)throw Error('線索只供搜尋方，每回合3次、每15秒一次');const{hider}=this.pair(r);const center={x:Math.round(hider.car.x/40)*40,y:this.arena.center.y,z:Math.round(hider.car.z/40)*40};this.clues.push({id:++this.used,issuedAt:at,expiresAt:at+8000,center,radius:40});this.clueReadyAt=at+15000;s.event(r,at,'clue',p.slot,this.used);}
 settle(r,s,at,found){if(this.stage!=='search')return;const seekerSlot=1-this.round;this.results.push({round:this.round,seekerSlot,found,searchMs:Math.min(60000,Math.max(0,Math.round(at-this.hideEndsAt)))});this.scores[found?seekerSlot:this.round]++;s.event(r,at,found?'found':'hidden',found?seekerSlot:this.round,this.round);this.capture=0;
  if(this.round===1){this.stage='done';s.finish(r,'complete',at);return;}this.stage='between';r.phase='intermission';r.revision++;this.intermissionUntil=Math.min(at+20000,r.endsAt);for(const p of r.players.values()){p.confirmed=false;p.ready=false;p.input=p.simInput={steer:0,throttle:false,brake:false,active:false};p.queue=[];p.neutralSince=null;p.car.vx=p.car.vz=p.car.w=0;}}
 step(r,s,at){if(this.stage==='hide'&&at>=this.hideEndsAt){this.stage='search';s.event(r,at,'search',1-this.round);}
  for(const p of r.players.values())moveDawnCar(s,r,p,at,{collider:this.collider,allowed:this.stage==='search'||p.slot===this.round});if(r.phase==='finished')return;
  if(this.stage==='search'){const{hider,seeker}=this.pair(r),near=Math.hypot(hider.car.x-seeker.car.x,hider.car.z-seeker.car.z)<=8&&citySight(this.world.collider,seeker.car,hider.car,8);this.capture=near?Math.min(1200,this.capture+1000/60):0;if(this.capture>=1200-.001)this.settle(r,s,at,true);else if(at>=this.searchEndsAt)this.settle(r,s,this.searchEndsAt,false);}}
 view(r,_s,p,at){const other=[...r.players.values()].find(q=>q.slot!==p.slot),visible=r.phase==='running'&&this.stage==='search'&&!!other&&citySight(this.world.collider,p.car,other.car);const actors=[{slot:p.slot,pose:cedarPose(p.car)},...visible?[{slot:other.slot,pose:cedarPose(other.car)}]:[]].sort((a,b)=>a.slot-b.slot);
  return{actors,data:{round:this.round,stage:this.stage,hiderSlot:this.round,seekerSlot:1-this.round,hideEndsAt:this.hideEndsAt,searchEndsAt:this.searchEndsAt,intermissionEndsAt:this.intermissionUntil,visible,captureMs:Math.round(this.capture),cluesLeft:3-this.used,clueReadyAt:this.clueReadyAt,clues:p.slot===1-this.round?this.clues.filter(c=>c.expiresAt>at):[],results:this.results.map(q=>({...q})),scores:[...this.scores],winner:this.winner}};}
 finish(r){this.stage='done';this.winner=r.reason==='complete'?(this.scores[0]===this.scores[1]?null:this.scores[0]>this.scores[1]?0:1):null;}
 timeout(r,s,at){s.finish(r,'timeout',at);}
}
export class DawnHideService extends DawnGameService{constructor(options={}){super(options,{mode:'hide',version:DAWN_HIDE_VERSION,engine:world=>new HideEngine(world)});}}
