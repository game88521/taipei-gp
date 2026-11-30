// Rex <game88521@gmail.com>. Optional v2 party; legacy parties and authentication remain unchanged.
import {randomBytes} from 'node:crypto';
import {PULSE_PARTY_VERSION,pulsePartyAllowed,pulsePartyChoice,pulseTeamMode,pulsePairings} from '../shared/pulse-party.ts';
import {CityReplayRecorder} from './frontier-city-replay-service.mjs';
import {createConvoy,resetConvoy} from './frontier-convoy-service.mjs';
import {createCrown,resetCrown} from './frontier-crown-service.mjs';
import {createCtf,resetCtf} from './lantern-ctf-service.mjs';
import {createControl,resetControl} from './prism-control-service.mjs';
import {createOrbitModes,resetOrbitModes} from './orbit-city-service.mjs';
const seat=(r,p)=>r.party.seats.get(p.id),idle=()=>({steer:0,throttle:false,brake:false,handbrake:false,active:false});
export function pulsePartySnapshot(r){const p=r.party;if(!p?.pulse)return;const votes=[...p.votes].filter(([id])=>r.players.has(id)).map(([id,mode])=>({slot:p.seats.get(id),mode})).sort((a,b)=>a.slot-b.slot);return{v:PULSE_PARTY_VERSION,ballot:p.ballot,rounds:structuredClone(p.rounds),scores:[...r.players.values()].map(q=>({slot:seat(r,q),points:p.scores.get(q.id)??0})).sort((a,b)=>a.slot-b.slot),votes,selected:pulsePartyChoice(votes),teams:{policy:p.policy,seats:[...r.players.values()].map(q=>({seat:seat(r,q),slot:q.slot,name:q.name})).sort((a,b)=>a.seat-b.seat),pairings:pulsePairings(p.rounds)}};}
export function scorePulseParty(r,reason){const party=r.party;if(!party?.pulse||party.scored.has(r.runId)||party.rounds.length>=20)return;party.scored.add(r.runId);const players=[...r.players.values()].sort((a,b)=>seat(r,a)-seat(r,b)),valid=players.filter(p=>p.client&&p.outcome!=='left'),competitive=['complete','captured','timeout'].includes(reason)&&valid.length===players.length;let lineup=null;
 const state=r.ctf??r.control??r.dispatch;if(pulseTeamMode(r.mode)){const scores=state?.scores??{red:0,blue:0},award=team=>competitive?(scores.red===scores.blue?3:scores[team]>scores[team==='red'?'blue':'red']?5:1):0;lineup={red:players.filter(q=>q.slot%2===0).map(q=>seat(r,q)),blue:players.filter(q=>q.slot%2===1).map(q=>seat(r,q)),redAward:award('red'),blueAward:award('blue')};}
 const ranked=[...new Set(valid.filter(q=>r.mode!=='orienteer'||r.orienteer.participants.find(x=>x.slot===q.slot)?.returned).map(q=>q.points))].sort((a,b)=>b-a);
 const awards=players.map(q=>{let points=0;if(competitive){if(lineup)points=q.slot%2===0?lineup.redAward:lineup.blueAward;else if(r.mode==='convoy'&&reason==='complete')points=3;else if(r.mode==='chase')points=(q.role==='pursuer'?reason==='captured':q.outcome==='escaped')?3:1;else if(r.mode==='crown'||r.mode==='orienteer'&&r.orienteer.participants.find(x=>x.slot===q.slot)?.returned)points=[5,3,1,1][ranked.indexOf(q.points)]??1;}party.scores.set(q.id,(party.scores.get(q.id)??0)+points);return{slot:seat(r,q),points};});party.rounds.push({number:party.rounds.length+1,mode:r.mode,reason,awards,lineup});party.votes.clear();party.ballot++;
}
export function configurePulsePartyRound(s,r,mode){
 if(!pulsePartyAllowed(mode,r.players.size))throw Error('這個派對玩法需要四位真人');const roads=s.world().roads,next={...createOrbitModes(roads,mode),convoy:mode==='convoy'?createConvoy(roads,'south-loop'):null,crown:mode==='crown'?createCrown():null,ctf:mode==='ctf'?createCtf(roads):null,control:mode==='control'?createControl(roads):null};
 const ordered=[...r.players.values()].sort((a,b)=>seat(r,a)-seat(r,b));if(pulseTeamMode(mode)){const pairings=[[[0,2],[1,3]],[[0,1],[2,3]],[[0,3],[1,2]]],index=r.party.policy==='rotate'?r.party.rounds.filter(x=>pulseTeamMode(x.mode)).length%3:0,teams=pairings[index],physical=[teams[0][0],teams[1][0],teams[0][1],teams[1][1]];for(const q of ordered)q.slot=physical.indexOf(seat(r,q));}else for(const q of ordered)q.slot=seat(r,q);
 r.recorder.reset();Object.assign(r,next,{mode,practice:null,rotation:null,phase:'lobby',runId:randomBytes(12).toString('hex'),startAt:null,endsAt:null,reason:'',leg:0,watchHistory:[],marks:[]});r.recorder=new CityReplayRecorder({source:'social',mode});r.revision++;r.party.votes.clear();r.party.ballot++;
 resetConvoy(r);resetCrown(r);resetCtf(r);resetControl(r);resetOrbitModes(r);for(const q of ordered){q.ready=false;q.role='driver';q.points=q.combo=q.maxCombo=q.captureMs=0;q.outcome='';q.resumeGrant=null;q.resumeExpiresAt=null;q.input=idle();q.queue=[];q.epoch++;q.received=q.ack=0;q.ctfConfirm=true;s.place(r,q);}
}
export function handlePulseParty(s,r,p,m,now){
 if(!m.type.startsWith('party-')||!r.party?.pulse&&!(m.type==='party-enable'&&m.pulsePartyVersion!==undefined))return false;
 const fields=['type','revision','runId',...m.type==='party-enable'?['pulsePartyVersion','teamPolicy']:[],...m.type==='party-vote'?['ballot','mode']:[]];if(Object.keys(m).length!==fields.length||Object.keys(m).some(k=>!fields.includes(k))||m.revision!==r.revision||m.runId!==r.runId||p.resumeGrant)throw Error('派對場次已更新，請重新確認');
 if(m.type==='party-finish'){if(p.id!==r.hostId||r.mode!=='cruise'||r.phase!=='running'||[...r.players.values()].some(q=>Math.hypot(q.car.vx,q.car.vz)>2))throw Error('全員低速後房主才能結束巡航');s.finish(r,'complete',now);return true;}
 if(!['lobby','finished'].includes(r.phase))throw Error('請在派對站間操作');
 if(m.type==='party-enable'){if(p.id!==r.hostId||r.party||m.pulsePartyVersion!==PULSE_PARTY_VERSION||!['fixed','rotate'].includes(m.teamPolicy)||!pulsePartyAllowed(r.mode,r.players.size)||[...r.players.values()].some(q=>!q.client||!q.pulsePartyCapable||q.resumeGrant))throw Error('跨模式派對需要全部原隊員更新並連線確認');r.party={pulse:true,policy:m.teamPolicy,seats:new Map([...r.players.values()].map(q=>[q.id,q.slot])),ballot:1,rounds:[],votes:new Map(),scores:new Map([...r.players.keys()].map(id=>[id,0])),scored:new Set()};r.revision++;for(const q of r.players.values())q.ready=false;
 }else if(m.type==='party-vote'){if(m.ballot!==r.party.ballot||r.party.rounds.length>=20||!pulsePartyAllowed(m.mode,r.players.size))throw Error('投票已更新，或真人數不符');r.party.votes.set(p.id,m.mode);
 }else if(m.type==='party-next'){if(p.id!==r.hostId||r.party.rounds.length>=20||[...r.players.values()].some(q=>!q.client||q.resumeGrant||!q.pulsePartyCapable||!r.party.votes.has(q.id)))throw Error('請等原隊員到齊確認並全部投票');configurePulsePartyRound(s,r,pulsePartySnapshot(r).selected);
 }else if(m.type==='party-end'){if(p.id!==r.hostId)throw Error('只有房主可結束派對');configurePulsePartyRound(s,r,'cruise');r.party=null;
 }else throw Error('不支援的跨模式派對指令');s.broadcast(r,now);return true;
}
