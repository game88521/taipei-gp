import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {ExpeditionSocialService} from '../../server/expedition-social-service.mjs';
import {MeridianCheckpoints} from '../../server/meridian-checkpoints.mjs';
import {SOCIAL_VERSION,parseSocialRoom} from '../../shared/expedition-social.ts';
import {PULSE_PARTY_VERSION} from '../../shared/pulse-party.ts';
import {ASTER_PARTY_PLAN_VERSION} from '../../shared/aster-party-plan.ts';
import {PARTY_VERSION} from '../../shared/aurora-social.ts';
import {partySnapshot} from '../../server/aurora-social-service.mjs';
const caps={v:SOCIAL_VERSION,partyVersion:PARTY_VERSION,pulsePartyVersion:PULSE_PARTY_VERSION,asterPlanVersion:ASTER_PARTY_PLAN_VERSION,pulseAiVersion:'pulse-ctf-ai-v1',convoyVersion:'frontier-convoy-v1',crownVersion:'frontier-crown-v1',ctfVersion:'lantern-ctf-v1',ctfPracticeVersion:'prism-ctf-practice-v1',controlVersion:'prism-city-control-v1',orienteerVersion:'orbit-orienteer-v1',dispatchVersion:'orbit-dispatch-v1'};
class Socket extends EventEmitter{readyState=1;bufferedAmount=0;messages=[];send(raw){this.messages.push(JSON.parse(raw));}close(){this.readyState=3;this.emit('close');}terminate(){this.close();}}
let now=1000000;const key='c'.repeat(64),first=new ExpeditionSocialService({now:()=>now,checkpoints:new MeridianCheckpoints({key,now:()=>now})}),world=first.world(),second=new ExpeditionSocialService({worldFactory:()=>world,now:()=>now,checkpoints:new MeridianCheckpoints({key,now:()=>now})});
const connect=s=>s.accept(new Socket()),a=connect(first),b=connect(first);let restored;
try{
 first.receive(a,{type:'create',...caps,mode:'cruise',weather:'dry',name:'甲',vehicle:'sedan'});first.receive(b,{type:'join',...caps,code:a.room.code,name:'乙',vehicle:'sedan'});const room=a.room;
 const command=(c,type,extra={})=>first.receive(c,{type,revision:room.revision,runId:room.runId,...extra});
 command(a,'party-enable',{pulsePartyVersion:PULSE_PARTY_VERSION,asterPlanVersion:ASTER_PARTY_PLAN_VERSION,teamPolicy:'fixed'});
 const choices=[{mode:'convoy',weather:'rain',route:'north-loop'},{mode:'crown',weather:'night',route:null}];for(const c of[a,b])command(c,'party-vote',{ballot:room.party.ballot,mode:'convoy',choices});command(a,'party-next');assert.equal(room.mode,'convoy');assert.equal(room.weather,'rain');
 command(a,'party-vote',{ballot:room.party.ballot,mode:'convoy',choices});const expected=partySnapshot(room);assert.equal(expected.plan.votes.length,1);command(a,'checkpoint-export');const proofs=[a,b].map(c=>c.ws.messages.findLast(m=>m.type==='checkpoint-seat'));assert.ok(proofs.every(Boolean));first.close();
 const legacy=connect(second),{asterPlanVersion,...oldCaps}=caps;assert.throws(()=>second.receive(legacy,{type:'checkpoint-restore',...oldCaps,ticket:proofs[0].ticket,seatId:proofs[0].seatId,secret:proofs[0].secret}),/賽程派對續局/);assert.equal(second.rooms.size,0);
 for(const proof of proofs){const c=connect(second);second.receive(c,{type:'checkpoint-restore',...caps,ticket:proof.ticket,seatId:proof.seatId,secret:proof.secret});restored=c.room;assert.ok(restored);}
 const actual=partySnapshot(restored);assert.deepEqual(actual.plan.upcoming,expected.plan.upcoming);assert.deepEqual(actual.plan.current,expected.plan.current);assert.deepEqual(actual.plan.votes,[]);assert.deepEqual(actual.votes,[]);assert.equal(restored.mode,'convoy');assert.equal(restored.weather,'rain');assert.equal(second.snapshot(restored,now).convoy.routeId,'north-loop');assert.ok(parseSocialRoom(second.snapshot(restored,now)));assert.ok([...restored.players.values()].every(p=>p.asterPlanCapable&&!p.ready));
 console.log(JSON.stringify({status:'PASS',originalSeats:2,route:'north-loop',weather:'rain',pendingVotesCleared:true,upcomingAndCurrentPreserved:true,oldClientRejected:true,fixture:'Direct service commands and real city geometry; volatile signer preserves synchronous API. No real Redis or human driving.'}));
}finally{first.close();second.close();}
