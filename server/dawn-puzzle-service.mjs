import {DawnGameService} from './dawn-game-service.mjs';
import {FreeCar,streetContact,roadArena,arenaCollider,toWorld,toLocal,moveDawnCar,parked,cedarPose} from './dawn-game-world.mjs';
import {DAWN_PUZZLE_VERSION,DAWN_PUZZLE_MS} from '../shared/dawn-puzzle.ts';
class PuzzleEngine{
 constructor(world){this.world=world;this.matchMs=DAWN_PUZZLE_MS;this.arena=roadArena(world,'dawn-puzzle-three-v1',20,140);this.collider=arenaCollider(this.arena,world.collider,()=>this.open?[]:[{x0:-10,x1:10,z0:this.gateZ-1,z1:this.gateZ+1}]);}
 init(){this.level=0;this.completed=0;this.resets=0;this.intermissionUntil=null;this.configure();}
 role(slot){return slot===this.level%2?'holder':'traveler';}
 configure(){this.holder=this.level%2;this.traveler=1-this.holder;this.gateZ=[-8,0,8][this.level];this.held=[0,0];this.open=false;this.occupied=false;this.until=null;this.dwell=0;this.stage=this.level===2?'both':'near';
  if(this.level<2){this.pads=[{id:'near',slot:this.holder,point:toWorld(this.arena,this.holder?-3:3,this.gateZ-25)},{id:'far',slot:this.traveler,point:toWorld(this.arena,this.traveler?-3:3,this.gateZ+22)}];this.goals=[0,1].map(slot=>toWorld(this.arena,slot?-3:3,this.gateZ+22));}
  else{this.pads=[0,1].map(slot=>({id:slot?'right':'left',slot,point:toWorld(this.arena,slot?-3:3,this.gateZ-25)}));this.goals=[0,1].map(slot=>toWorld(this.arena,slot?-3:3,this.gateZ+24));}}
 place(r){FreeCar.surface=this.world.surfaceAt;for(const p of r.players.values()){p.car.spec={...this.world.spec('sedan'),vmax:8};const q=toWorld(this.arena,p.slot?-3:3,this.gateZ-40);p.car.place(q.x,q.z,this.arena.h,q.y);}}
 start(){this.intermissionUntil=null;}
 restart(r,s,at){r.phase='countdown';r.startAt=at+3000;r.simAt=r.startAt;r.revision++;for(const p of r.players.values()){s.resetInput(p,at);p.confirmed=true;}this.configure();this.place(r);}
 next(r,s,at){this.level++;this.intermissionUntil=null;this.restart(r,s,at);}
 reset(r,s,at){if(this.resets>=100)throw Error('本場單關重置已達上限');this.resets++;this.restart(r,s,at);s.event(r,at,'reset',-1,this.level);}
 step(r,s,at){const players=[...r.players.values()].sort((a,b)=>a.slot-b.slot);for(let i=0;i<2;i++){const pad=this.pads[i],p=players.find(q=>q.slot===pad.slot);this.held[i]=parked(p,pad.point)?Math.min(2000,this.held[i]+1000/60):0;}
  this.occupied=players.some(p=>{const q=toLocal(this.arena,p.car);return Math.abs(q.z-this.gateZ)<4.5&&Math.abs(q.x)<12;});
  const keepOpen=this.open&&this.occupied;
  if(this.level===2){if(this.held.every(n=>n>=2000-.001))this.until=at+10000;this.open=keepOpen||this.until!==null&&at<this.until;}
  else{if(this.held[1]>=2000-.001)this.stage='far';this.open=keepOpen||this.held.some(n=>n>=2000-.001);}
  for(const p of players)moveDawnCar(s,r,p,at,{collider:this.collider});if(r.phase==='finished')return;streetContact(players[0].car,players[1].car);
  const all=players.every(p=>parked(p,this.goals[p.slot]));this.dwell=all?Math.min(1000,this.dwell+1000/60):0;if(this.dwell>=1000-.001){this.completed++;s.event(r,at,'puzzle',-1,this.level);if(this.completed===3){this.stage='done';s.finish(r,'complete',at);}else{r.phase='intermission';r.revision++;this.intermissionUntil=Math.min(at+20000,r.endsAt);for(const p of players){p.confirmed=p.ready=false;p.neutralSince=null;p.input=p.simInput={steer:0,throttle:false,brake:false,active:false};p.queue=[];p.car.vx=p.car.vz=p.car.w=0;}}}}
 view(r){return{actors:[...r.players.values()].map(p=>({slot:p.slot,pose:cedarPose(p.car)})),data:{level:this.level,completed:this.completed,holderSlot:this.holder,travelerSlot:this.traveler,stage:this.stage,pads:this.pads.map((p,i)=>({...p,radius:3.5,heldMs:Math.round(this.held[i]),requiredMs:2000})),gate:{point:toWorld(this.arena,0,this.gateZ),h:this.arena.h,width:20,depth:2,open:this.open,occupied:this.occupied,until:this.until},goals:this.goals,resets:this.resets,dwellMs:Math.round(this.dwell),intermissionEndsAt:this.intermissionUntil}};}
 timeout(r,s,at){s.finish(r,'timeout',at);}
}
export class DawnPuzzleService extends DawnGameService{constructor(options={}){super(options,{mode:'puzzle',version:DAWN_PUZZLE_VERSION,engine:world=>new PuzzleEngine(world)});}}
