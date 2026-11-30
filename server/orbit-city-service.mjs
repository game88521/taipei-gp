// Rex <game88521@gmail.com>. Social authority integration; client commands never contain poses or rewards.
import {ORIENTEER_VERSION,DISPATCH_VERSION,ORBIT_CITY_DURATION_MS,createOrienteer,resetOrienteer,stepOrienteer,finishOrienteer,createDispatch,resetDispatch,claimDispatch,dispatchDisconnect,stepDispatch,finishDispatch} from '../shared/orbit-city-modes.ts';
export {ORIENTEER_VERSION,DISPATCH_VERSION,ORBIT_CITY_DURATION_MS};
export function requireOrbitVersion(r,m){if(r.mode==='orienteer'&&m.orienteerVersion!==ORIENTEER_VERSION||r.mode==='dispatch'&&m.dispatchVersion!==DISPATCH_VERSION)throw Object.assign(Error('城市新模式需要同步更新前後端'),{code:'VERSION_MISMATCH'});}
export function createOrbitModes(roads,mode){return{orienteer:mode==='orienteer'?createOrienteer(roads):null,dispatch:mode==='dispatch'?createDispatch(roads):null};}
export function resetOrbitModes(r){if(r.orienteer)resetOrienteer(r.orienteer,r.players.values());if(r.dispatch)resetDispatch(r.dispatch);}
export function orbitModeSnapshot(r){return{...r.orienteer?{orienteer:structuredClone(r.orienteer)}:{},...r.dispatch?{dispatch:structuredClone(r.dispatch)}:{}};}
export function finishOrbitModes(r,reason){if(r.orienteer)finishOrienteer(r.orienteer,r.players.values(),reason==='complete');if(r.dispatch)finishDispatch(r.dispatch,reason==='complete');}
export function disconnectOrbitMode(r,p){if(r.dispatch)dispatchDisconnect(r.dispatch,p.slot);if(r.orienteer){const row=r.orienteer.participants.find(q=>q.slot===p.slot);if(row){row.dwellMs=0;row.station=null;}}}
export function receiveOrbitMode(service,r,p,m,now){if(m.type!=='dispatch-claim')return false;
 if(!r.dispatch||r.phase!=='running'||m.runId!==r.runId||m.epoch!==p.epoch||m.revision!==r.revision||Object.keys(m).sort().join(',')!=='epoch,orderId,revision,runId,type')throw Error('貨單或場次已更新，請重新選單');
 const order=claimDispatch(r.dispatch,p,m.orderId,now,r.endsAt);r.recorder.event(now,'dispatch',[p.id],'dispatch-claimed');service.record(r,now);service.broadcast(r,now);return true;
}
export function stepOrbitModes(service,r,at){const event=(type,slot)=>{const p=[...r.players.values()].find(p=>p.slot===slot);r.recorder.event(at,r.orienteer?'orienteer':'dispatch',p?[p.id]:[],type);};
 if(r.orienteer){stepOrienteer(r.orienteer,r.players.values(),at,event);if(r.orienteer.participants.length&&r.orienteer.participants.every(q=>q.returned))service.finish(r,'complete',at);}
 if(r.dispatch){if([...r.players.values()].some(p=>p.outcome)){service.finish(r,'left',at);return;}stepDispatch(r.dispatch,r.players.values(),at,event);if(r.dispatch.orders.every(o=>o.state==='expired'||o.state==='delivered'))service.finish(r,'complete',at);}
}
