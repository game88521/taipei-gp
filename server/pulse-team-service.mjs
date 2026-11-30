// Rex <game88521@gmail.com>. Team-only socket packets, fixed public objectives and bounded lifetime.
import {randomBytes} from 'node:crypto';
import {PULSE_TEAM_VERSION,PULSE_TEAM_TTL_MS,PULSE_TEAM_COOLDOWN_MS,PULSE_SIGNAL_KINDS} from '../shared/pulse-team-signals.ts';
import {COOP_STATIONS} from '../shared/nexus-coop.ts';
const rooms=new WeakMap(),exact=(m,k)=>Object.keys(m).sort().join(',')===k;
const active=p=>p?.client&&!p.client.observer&&!p.bot&&!p.outcome&&!p.resumeGrant&&!p.needsConfirm&&p.ctfConfirm!==false&&p.rotationConfirm!==false;
const supported=(r,f)=>f!=='social'||['cruise','convoy','ctf','control','dispatch'].includes(r.mode);
const sameTeam=(r,a,b,f)=>f!=='social'||!['ctf','control','dispatch'].includes(r.mode)||a.slot%2===b.slot%2;
const run=(r,f)=>f==='social'?r.runId:r.matchId;
const epoch=(p,f)=>f==='social'?p.epoch:p.motionRevision;
const point=p=>p&&[p.x,p.y,p.z].every(Number.isFinite)?{x:p.x,y:p.y,z:p.z}:null;
function target(r,p,m,f){
 if(m.kind==='escort')return m.targetId==='self'?{label:'護送我（席位'+(p.slot+1)+'）',point:null}:null;
 if(f!=='social'){
  if(m.kind==='defend'||m.targetId!=='objective')return null;
  const end=r.route?.gates?.at(-1)??(r.route?.path?.length?{x:r.route.path.at(-1)[0],y:r.route.ys.at(-1),z:r.route.path.at(-1)[1]}:null);
  return end?{label:f==='mission'?(m.kind==='claim'?'我來處理路線終點':'前往公開路線終點'):(m.kind==='claim'?'我來處理本段目標':'前往本段目標'),point:point(end)}:null;
 }
 if(r.ctf){const team=p.slot%2===0?'red':'blue',t=m.targetId==='base-red'?'red':m.targetId==='base-blue'?'blue':null;if(!t||m.kind==='defend'&&t!==team||m.kind==='claim'&&t===team)return null;return{label:(m.kind==='defend'?'防守':m.kind==='claim'?'我去取旗：':'前往')+(t==='red'?'紅隊基地':'藍隊基地'),point:point(r.ctf.bases[t])};}
 if(r.control){const i=['point-A','point-B','point-C'].indexOf(m.targetId);if(i<0||i!==r.control.active)return null;return{label:(m.kind==='defend'?'防守':m.kind==='claim'?'我去占領':'前往')+'據點'+('ABC'[i]),point:point(r.control.points[i])};}
 if(r.dispatch){if(m.targetId==='depot')return m.kind==='claim'?null:{label:(m.kind==='defend'?'守住':'前往')+'共用倉庫',point:point(r.dispatch.depot)};const order=r.dispatch.orders.find(o=>o.id===m.targetId);if(!order||m.kind==='defend'||m.kind==='claim'&&order.state!=='available')return null;const station=r.dispatch.stations.find(s=>s.id===order.destination);return station?{label:(m.kind==='claim'?'我想接單：':'前往交貨點：')+station.name,point:point(station)}:null;}
 if(m.kind!=='goto')return null;
 if(r.convoy&&m.targetId==='objective')return{label:'前往：'+r.convoy.leg.target.name,point:point(r.convoy.leg.target)};
 if(r.mode==='cruise'){const station=COOP_STATIONS.find(s=>s.id===m.targetId);if(station)return{label:'集合：'+station.name,point:point(station)};}
 return null;
}
/** Unknown types return false. Recognised invalid commands throw before any delivery. */
export function receivePulseTeamSignal(service,r,p,m,now,flavor='social'){
 if(m.type!=='team-signal'&&m.type!=='team-signal-ack')return false;
 const fields=m.type==='team-signal'?'code,epoch,kind,revision,runId,targetId,type,v':'code,epoch,id,revision,runId,type,v';
 if(!exact(m,fields)||m.v!==PULSE_TEAM_VERSION||!supported(r,flavor)||r.phase!==(flavor==='social'?'running':'racing')||!run(r,flavor)||m.code!==r.code||m.runId!==run(r,flavor)||m.revision!==r.revision||m.epoch!==epoch(p,flavor)||!active(p)||p.client.room!==r||p.client.player!==p)throw Error('隊內訊號的場次或操控世代已更新');
 const runId=run(r,flavor),key=runId+':'+r.revision;let state=rooms.get(r);if(!state||state.key!==key){state={key,runId,last:state?.runId===runId?state.last:new Map(),ackLast:state?.runId===runId?state.ackLast:new Map(),signals:new Map()};rooms.set(r,state);}
 for(const[id,row]of state.signals){const sender=[...r.players.values()].find(q=>q.slot===row.signal.senderSlot);if(row.signal.expiresAt<=now||!active(sender)||row.epoch!==epoch(sender,flavor))state.signals.delete(id);}
 if(m.type==='team-signal'){
  if(!PULSE_SIGNAL_KINDS.includes(m.kind)||typeof m.targetId!=='string'||m.targetId.length>60)throw Error('隊內訊號種類或目標無效');const resolved=target(r,p,m,flavor);if(!resolved||m.kind!=='escort'&&!resolved.point)throw Error('只能標記目前公開的固定目標');
  if(now-(state.last.get(p.slot)??-Infinity)<PULSE_TEAM_COOLDOWN_MS)throw Error('每兩秒只能送出一則隊內訊號');
  state.last.set(p.slot,now);for(const[id,row]of state.signals)if(row.signal.senderSlot===p.slot)state.signals.delete(id);
  const signal={id:randomBytes(12).toString('hex'),senderSlot:p.slot,kind:m.kind,targetId:m.targetId,...resolved,createdAt:now,expiresAt:now+PULSE_TEAM_TTL_MS,acknowledged:[]};state.signals.set(signal.id,{signal,epoch:epoch(p,flavor)});
 }else{
  const row=state.signals.get(m.id),sender=row&&[...r.players.values()].find(q=>q.slot===row.signal.senderSlot);if(!row||!sender||sender===p||!sameTeam(r,p,sender,flavor))throw Error('訊號已到期或不屬於你的隊伍');
  if(!row.signal.acknowledged.includes(p.slot)){if(now-(state.ackLast.get(p.slot)??-Infinity)<250)throw Error('回覆過於頻繁');state.ackLast.set(p.slot,now);row.signal.acknowledged.push(p.slot);}
 }
 for(const q of r.players.values())if(active(q)&&sameTeam(r,p,q,flavor)){
  const signals=[...state.signals.values()].map(row=>row.signal).filter(s=>{const sender=[...r.players.values()].find(t=>t.slot===s.senderSlot);return sender&&sameTeam(r,q,sender,flavor);});
  service.send(q.client,{type:'team-signals',v:PULSE_TEAM_VERSION,code:r.code,runId:run(r,flavor),revision:r.revision,serverTime:now,signals});
 }
 return true;
}
