// Rex <game88521@gmail.com>. Bots use ordinary controls and the same authoritative scoring.
import {ASTER_MIXED_VERSION,ASTER_MIXED_MODES} from '../shared/aster-mixed.ts';
import {CtfRoadDriver,practiceInput} from '../shared/orbit-ctf-driver.mjs';
import {CTF_PRACTICE_VERSION} from '../shared/prism-city-modes.ts';
import {claimDispatch,orbitDocked} from '../shared/orbit-city-modes.ts';
const idle=()=>({steer:0,throttle:false,brake:false,handbrake:false,active:false});
export function createAsterMixed(raw,mode,version){
 if(raw===undefined)return null;
 if(version!==ASTER_MIXED_VERSION||!ASTER_MIXED_MODES.includes(mode)||!raw||Object.keys(raw).join(',')!=='difficulty'||!['casual','tactical'].includes(raw.difficulty))throw Error('混合AI隊戰設定或版本無效');
 return{difficulty:raw.difficulty};
}
export function requireAsterMixed(r,m){if(r.mixed&&m.asterMixedVersion!==ASTER_MIXED_VERSION)throw Object.assign(Error('混合AI隊戰需要同步更新前後端'),{code:'VERSION_MISMATCH'});}
export function asterMixedSnapshot(r){return r.mixed?{mixed:{v:ASTER_MIXED_VERSION,difficulty:r.mixed.difficulty,humans:[...r.players.values()].filter(p=>!p.bot).length,ranked:false}}:{};}
export function mixedBotInput(s,r,p,roads,at){
 if(!r.mixed||!p.bot)return idle();
 // Mixed opponents have equal attacking opportunities; slot 3 is not the lesson's permanent guard.
 if(r.ctf)return practiceInput({...r,practice:{v:CTF_PRACTICE_VERSION,lesson:'capture',completed:false},aiDifficulty:r.mixed.difficulty},p,roads,at);
 const driver=p.botDriver??=new CtfRoadDriver(r.mixed.difficulty);let goal;
 if(r.control)goal=r.control.points[r.control.active];
 else if(r.dispatch){
  const d=r.dispatch,owned=d.orders.find(o=>o.state==='carried'&&o.ownerSlot===p.slot);
  if(owned)goal=d.stations.find(q=>q.id===owned.destination);
  else if(orbitDocked(p.car,d.depot)){
   const order=d.orders.filter(o=>o.state==='available').sort((a,b)=>{const x=d.stations.find(q=>q.id===a.destination),y=d.stations.find(q=>q.id===b.destination);return Math.hypot(x.x-p.car.x,x.z-p.car.z)-Math.hypot(y.x-p.car.x,y.z-p.car.z)||a.id.localeCompare(b.id);})[0];
   if(order){claimDispatch(d,p,order.id,at,r.endsAt);r.recorder.event(at,'dispatch',[p.id],'dispatch-claimed');goal=d.stations.find(q=>q.id===order.destination);}else return idle();
  }else goal=d.depot;
 }
 if(!goal)return idle();
 const input=driver.input(p.car,goal,roads,at);
 // Delivery docking is stricter than capture: brake on approach and stay still for dwell.
 if(r.dispatch&&Math.hypot(p.car.x-goal.x,p.car.z-goal.z)<9&&Math.abs(p.car.y-goal.y)<1.5)return idle();
 return input;
}
