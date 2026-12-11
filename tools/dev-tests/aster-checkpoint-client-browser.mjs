// Rex <game88521@gmail.com>. Local browser/client regression for capability-bearing party checkpoint restore.
// Run serially after the intended build on 4317 / dedicated CDP 9336. This file never builds or launches Chrome.
import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import {FrontierBrowserHarness,click,focus,protectedSave} from './frontier-browser-harness.mjs';
import {AsterCheckpointLedger} from '../../server/aster-checkpoint-ledger.mjs';
import {partyCheckpointForget} from '../../server/meridian-party-checkpoints.mjs';
import {ASTER_MIXED_VERSION} from '../../shared/aster-mixed.ts';
import {ASTER_PARTY_PLAN_VERSION} from '../../shared/aster-party-plan.ts';
import {PULSE_PARTY_VERSION} from '../../shared/pulse-party.ts';

process.env.GP_MULTIPLAYER_CDP_PORT??='9336';
const ledger=new AsterCheckpointLedger();
const files=['src/expedition-social-ui.ts','src/expedition-social-client.ts','src/meridian-checkpoint-ui.ts','src/meridian-checkpoint-client.ts','src/pulse-party-ui.ts','src/aster-party-plan-ui.ts','src/aster-mixed-ui.ts','shared/meridian-checkpoints.ts','shared/aster-mixed.ts','shared/aster-party-plan.ts','shared/pulse-party.ts','shared/aurora-social.ts','server/meridian-party-checkpoints.mjs','server/meridian-checkpoints.mjs','server/aster-checkpoint-ledger.mjs','server/aster-party-plan.mjs','server/pulse-party-service.mjs','server/expedition-social-service.mjs','server/index.mjs'];
const h=new FrontierBrowserHarness('aster-checkpoint-client-browser',new URL(import.meta.url),files,{server:{autoTick:true,capacityEnv:{},checkpointLedger:ledger,meridianCheckpointKey:'a'.repeat(64),roomOptions:{seriesResumeSecret:'b'.repeat(64)}}});
h.report.limitations.push(
 '兩個獨立 Chrome context 透過實際 ExpeditionSocialClient 操作；非外網雙真人、手機實機或正式環境。',
 '固定測試簽章金鑰與顯式 volatile AsterCheckpointLedger，沒有讀取持久儲存配置、呼叫 Redis 或宣稱跨程序防重播。',
 '站間 fixture 只在兩席 client.disconnect(false) 後移除記憶體房間與 active checkpoint handle；同一程序重新從簽章摘要建房，不是服務程序重啟或行駛狀態復活。',
 'ack 私席由真 client 自動處理；建立、加入、啟用派對、提案、切場、準備、保存及恢復均由 trusted DOM 操作。證據不輸出票據、私密 proof、seat token、storage 或原始 WS 訊息。'
);
const c='__gp.expeditionSocial.client',r=c+'.room',checkpoint='meridian-party-checkpoint';
const proposals=[{mode:'convoy',weather:'rain',route:'north-loop'},{mode:'cruise',weather:'night',route:null},{mode:'convoy',weather:'dry',route:'city-loop'}];
let fatal,room,before;

async function authorityUntil(check,label,timeout=15000){const end=Date.now()+timeout;while(Date.now()<end){if(check())return;await delay(40);}assert.fail('authority timeout: '+label);}
async function key(p,keyName,code=keyName,virtual=undefined,modifiers=0){for(const type of['keyDown','keyUp'])await p.send('Input.dispatchKeyEvent',{type,key:keyName,code,windowsVirtualKeyCode:virtual,modifiers});}
async function action(p,id){await focus(p);await click(p,id);}
async function controlClick(p,id){
 await focus(p);await p.evaluate(`document.getElementById(${JSON.stringify(id)}).scrollIntoView({block:'center',inline:'nearest'})`);
 const q=await p.evaluate(`(()=>{const e=document.getElementById(${JSON.stringify(id)}),r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,hit=document.elementFromPoint(x,y);return{x,y,available:!e.disabled&&!e.hidden&&r.width>0&&r.height>0,reachable:hit===e||e.contains(hit)};})()`);
 assert.equal(q.available,true,id+' available');assert.equal(q.reachable,true,id+' reachable');for(const type of['mousePressed','mouseReleased'])await p.send('Input.dispatchMouseEvent',{type,x:q.x,y:q.y,button:'left',clickCount:1});
}
async function fill(p,id,value){await controlClick(p,id);await key(p,'a','KeyA',65,2);await p.send('Input.insertText',{text:value});await p.until(`document.getElementById(${JSON.stringify(id)}).value===${JSON.stringify(value)}`);}
async function choose(p,id,value){
 const index=await p.evaluate(`[...document.getElementById(${JSON.stringify(id)}).options].filter(o=>!o.disabled).findIndex(o=>o.value===${JSON.stringify(value)})`);assert.ok(index>=0,id+' supports requested setting');await controlClick(p,id);await key(p,'Home','Home',36);for(let i=0;i<index;i++)await key(p,'ArrowDown','ArrowDown',40);await key(p,'Enter','Enter',13);await p.until(`document.getElementById(${JSON.stringify(id)}).value===${JSON.stringify(value)}`);
}
async function selectSavedCheckpoint(p){
 // Select the saved option with trusted keyboard input; its ticket never leaves the page.
 await p.until(`document.getElementById('${checkpoint}-saved').options.length===2`);await controlClick(p,checkpoint+'-saved');await key(p,'Home','Home',36);await key(p,'ArrowDown','ArrowDown',40);await key(p,'Enter','Enter',13);
 await p.until(`(()=>{const s=document.getElementById('${checkpoint}-saved'),t=document.getElementById('${checkpoint}-ticket');return s.selectedIndex===1&&s.value.length>0&&t.value===s.value;})()`);
}
async function summary(p){
 return p.evaluate(`(()=>{const client=${c},room=client.room,self=room?.players.find(p=>p.id===client.selfId),p=room?.party;return{status:client.status,gated:client.controlGated,phase:room?.phase,settings:room?{mode:room.mode,weather:room.weather,route:room.convoy?.routeId??null}:null,slot:self?.slot,originalSelf:client.selfId===window.__asterCheckpointOriginalSelf,newRun:room?room.runId!==window.__asterCheckpointOriginalRun:false,host:room?.hostId===client.selfId,players:room?.players.map(p=>({slot:p.slot,vehicle:p.vehicle,connected:p.connected,ready:p.ready})),party:p?{v:p.v,ballot:p.ballot,rounds:p.rounds,scores:p.scores,policy:p.teams?.policy,seats:p.teams?.seats.map(s=>({slot:s.slot,seat:s.seat})),pairings:p.teams?.pairings,plan:p.plan,votes:p.votes.length}:null,startDisabled:document.getElementById('social-start').disabled,checkpoint:client.checkpoints.status?{acks:client.checkpoints.status.acks,required:client.checkpoints.status.required,ready:client.checkpoints.status.ready,persistentSigning:client.checkpoints.status.persistentSigning}:null,capabilities:{mixed:client.asterMixedSupported,plan:client.asterPlanSupported,pulseParty:client.pulsePartySupported,checkpoint:client.checkpointSupported}};})()`);
}
async function wireSummary(p){
 // Deliberately allowlist public capability fields. Never serialize a checkpoint message itself.
 return p.evaluate(`(()=>{const wire=__frontierWire;return{counts:wire.reduce((counts,m)=>(counts[m.type]=(counts[m.type]??0)+1,counts),{}),restores:wire.filter(m=>m.type==='checkpoint-restore').map(m=>({asterMixedVersion:m.asterMixedVersion,asterPlanVersion:m.asterPlanVersion,pulsePartyVersion:m.pulsePartyVersion,convoyVersion:m.convoyVersion,crownVersion:m.crownVersion,partyVersion:m.partyVersion,ctfVersion:m.ctfVersion,ctfPracticeVersion:m.ctfPracticeVersion,controlVersion:m.controlVersion,orienteerVersion:m.orienteerVersion,dispatchVersion:m.dispatchVersion})),incoming:__asterCheckpointIncoming,actions:__asterCheckpointActions};})()`);
}
async function assertProtected(p){assert.equal(await p.evaluate(protectedSave),await p.evaluate('__frontierProtected'));assert.equal(await p.evaluate("localStorage.getItem('taipei-gp-v2')===window.__asterCheckpointLegacyRaw"),true,'legacy save raw bytes unchanged');}
async function maskCheckpointScreenshots(){
 // The harness captures a screenshot on failure. Mask ticket-bearing controls first,
 // without reading or returning their values, so even failure artifacts remain safe.
 for(const p of h.pages)await p.evaluate(`for(const e of document.querySelectorAll('#${checkpoint}-ticket,#${checkpoint}-saved'))e.style.visibility='hidden'`).catch(()=>{});
}
function roomCounts(){return Object.fromEntries(['service','coopService','cityRaceService','socialService','dutyService','rallyService','missionService','branchService','gamesService'].map(k=>[k,h.app[k].rooms.size]));}
function serverDiagnostics(){
 const now=Date.now(),service=h.app?.socialService;if(!service)return null;const age=at=>Number.isFinite(at)?Math.max(0,now-at):null;
 return{at:now,connections:service.clients.size,rooms:[...service.rooms.values()].map(r=>({phase:r.phase,mode:r.mode,weather:r.weather,revision:r.revision,players:r.players.size,connected:[...r.players.values()].filter(p=>!!p.client).length,ready:[...r.players.values()].filter(p=>p.ready).length,lastBroadcastAgeMs:age(r.lastBroadcast),updatedAgeMs:age(r.updatedAt),seats:[...r.players.values()].map(p=>({slot:p.slot,connected:!!p.client,ready:p.ready,disconnectedAgeMs:p.disconnectedAt===null?null:age(p.disconnectedAt)}))})),transports:[...service.clients].map(c=>({readyState:c.ws.readyState,bufferedAmount:c.ws.bufferedAmount,alive:c.alive,inRoom:!!c.room}))};
}

try{
 await h.start(2);const[a,b]=h.pages;assert.equal(h.contexts.length,2);assert.notEqual(h.contexts[0],h.contexts[1]);assert.equal(h.app.checkpoints.ledger,ledger);assert.equal(ledger.persistent,false);assert.equal(ledger.mode,'volatile');assert.equal(h.app.checkpoints.persistentSigning,true);
 h.report.checkpointConfiguration={fixedLocalSigningKey:true,explicitLedger:true,mode:ledger.mode,persistent:false,crossProcessTest:false};
 for(const p of h.pages)await p.evaluate(`(()=>{window.__asterCheckpointLegacyRaw=localStorage.getItem('taipei-gp-v2');window.__asterCheckpointActions=[];window.__asterCheckpointIncoming=[];window.__asterCheckpointSocketSequence=0;window.__asterCheckpointLastRoomAt=null;window.__asterCheckpointRoomMessages=0;for(const type of['click','change'])document.addEventListener(type,e=>{const target=e.target instanceof Element?e.target.closest('button,input,select'):null,id=target?.id??'';if(/^(social-|pulse-party-|aster-party-|meridian-party-checkpoint-|atlas-launch-)/.test(id))__asterCheckpointActions.push({type,id,trusted:e.isTrusted});},true);const Native=window.WebSocket;window.WebSocket=class extends Native{constructor(url,protocols){super(url,protocols);const socket=++__asterCheckpointSocketSequence;this.addEventListener('close',event=>{const safeReasons=['','城市社交連線過慢','城市社交連線已滿','訊息超限','Checkpoint message queue full'];__asterCheckpointIncoming.push({type:'close',at:Date.now(),socket,code:event.code,wasClean:event.wasClean,reason:safeReasons.includes(event.reason)?event.reason:'[redacted]',reasonChars:event.reason.length});});this.addEventListener('message',event=>{let m;try{m=JSON.parse(event.data);}catch{return;}const at=Date.now();if(m.type==='room'||m.type==='welcome'){__asterCheckpointLastRoomAt=at;__asterCheckpointRoomMessages++;}if(m.type==='hello')__asterCheckpointIncoming.push({type:m.type,at,socket,asterMixedVersion:m.capabilities?.asterMixedVersion,asterPlanVersion:m.capabilities?.asterPlanVersion});else if(['welcome','checkpoint-seat','checkpoint-state','error'].includes(m.type))__asterCheckpointIncoming.push({type:m.type,at,socket,...m.type==='checkpoint-state'?{acks:m.acks,required:m.required,ready:m.ready}:m.type==='error'?{code:typeof m.code==='string'&&/^[A-Z][A-Z0-9_]{0,63}$/.test(m.code)?m.code:null,messagePresent:typeof m.message==='string'}:{}});});}};})()`);

 await h.test('雙context真DOM建立兩席派對，實際client已協商Aster mixed／plan能力',async()=>{
  await h.social(a,'party');await fill(a,'social-name','續局甲');await action(a,'social-create');await a.until(`${r}?.phase==='lobby'`,180000);const code=await a.evaluate(`${r}.code`);room=h.app.socialService.rooms.get(code);assert.ok(room);
  await h.social(b,'party');await fill(b,'social-name','續局乙');await fill(b,'social-code',code);await action(b,'social-join');await b.until('__gp.expeditionSocial.active&&!__gp.expeditionSocial.busy&&__gp.expeditionSocial.client.status==="connected"&&__gp.expeditionSocial.client.room?.phase==="lobby"',180000);for(const p of h.pages){await p.until(`${r}?.players.length===2`);await p.evaluate(`window.__asterCheckpointOriginalSelf=${c}.selfId;window.__asterCheckpointOriginalRun=${r}.runId`);assert.deepEqual((await summary(p)).capabilities,{mixed:true,plan:true,pulseParty:true,checkpoint:true});}
  await a.until('!document.getElementById("aster-party-plan-enabled").disabled');await controlClick(a,'aster-party-plan-enabled');await choose(a,'pulse-party-policy','rotate');await action(a,'pulse-party-enable');for(const p of h.pages)await p.until(`${r}.party?.plan?.v===${JSON.stringify(ASTER_PARTY_PLAN_VERSION)}`);
  const state=await summary(a);assert.equal(state.party.v,PULSE_PARTY_VERSION);assert.equal(state.party.policy,'rotate');return{contexts:2,humans:room.players.size,capabilities:state.capabilities,partyVersion:state.party.v,planVersion:state.party.plan.v,teamPolicy:state.party.policy};
 });

 await h.test('真DOM三場提案與切場，保存非預設路線／天候且原席已準備',async()=>{
  for(const p of h.pages){await choose(p,'aster-party-plan-count','3');for(const[s,i]of proposals.map((s,i)=>[s,i])){await choose(p,i?'aster-party-mode-'+i:'pulse-party-mode',s.mode);await choose(p,'aster-party-weather-'+i,s.weather);if(s.route)await choose(p,'aster-party-route-'+i,s.route);}await action(p,'pulse-party-vote');}
  for(const p of h.pages)await p.until(`${r}.party.plan.votes.length===2&&${r}.party.votes.length===2`);assert.deepEqual((await summary(a)).party.plan.upcoming,proposals);await action(a,'pulse-party-next');
  for(const p of h.pages){await p.until(`${r}.phase==='lobby'&&${r}.mode==='convoy'&&${r}.weather==='rain'&&${r}.convoy.routeId==='north-loop'`);await p.evaluate(`window.__asterCheckpointOriginalRun=${r}.runId`);}
  for(const p of [...h.pages].reverse())await action(p,'social-ready');for(const p of h.pages)await p.until(`${r}.players.every(q=>q.ready)`);before=await summary(a);
  assert.deepEqual(before.settings,proposals[0]);assert.deepEqual(before.party.plan.current,proposals[0]);assert.deepEqual(before.party.plan.upcoming,proposals.slice(1));assert.equal(before.party.plan.votes.length,0);assert.equal(before.startDisabled,false);assert.equal(before.phase,'lobby');return{settings:before.settings,plan:before.party.plan,policy:before.party.policy,readyBeforeSave:before.players.map(p=>({slot:p.slot,ready:p.ready})),started:false};
 });

 await h.test('房主UI保存，兩個實際client自動私席ack並讀回保存證明',async()=>{
  await a.until(`!document.getElementById('${checkpoint}-create').disabled`);await action(a,checkpoint+'-create');
  for(const p of h.pages){await p.until(`${c}.checkpoints.status?.ready===true&&${c}.checkpoints.status.acks===2&&${c}.checkpoints.status.required===2`,30000);const status=(await summary(p)).checkpoint;assert.deepEqual(status,{acks:2,required:2,ready:true,persistentSigning:true});
   const proofReady=await p.evaluate(`(()=>{const client=${c},records=client.checkpoints.records;if(records.length!==1)return false;try{const proof=client.checkpoints.proof(records[0].ticket,'party');return typeof proof.secret==='string'&&proof.secret.length===64&&typeof proof.seatId==='string'&&proof.seatId.length===24;}catch{return false;}})()`);assert.equal(proofReady,true,'private proof read-back succeeds without exporting proof');
   const wire=await wireSummary(p);assert.equal(wire.counts['checkpoint-ack'],1,'each actual client automatically acknowledges once');assert.equal(wire.incoming.filter(m=>m.type==='checkpoint-seat').length,1);assert.equal(wire.incoming.filter(m=>m.type==='error').length,0);assert.match(await p.evaluate(`document.getElementById('${checkpoint}-status').textContent`),/全員.*保存/);
  }
  assert.equal(room.checkpointSession.acks.size,2);return{savedViaHostDom:true,automaticClientAcks:2,proofReadBack:true,rawProofExported:false,ticketExported:false};
 });

 await h.test('明示站間記憶體移除fixture保留各瀏覽器proof，不使用leave冒充斷線',async()=>{
  const leaveBefore=await Promise.all(h.pages.map(async p=>(await wireSummary(p)).counts.leave??0));for(const p of h.pages){await p.evaluate(`${c}.disconnect(false)`);await p.until(`!${r}&&${c}.status==='idle'`);}
  await authorityUntil(()=>h.app.socialService.clients.size===0&&[...room.players.values()].every(p=>p.client===null),'both original transports disconnected');assert.equal(h.app.socialService.rooms.has(room.code),true,'original party still exists before explicit fixture');
  partyCheckpointForget(h.app.socialService,room);assert.equal(h.app.socialService.rooms.delete(room.code),true);assert.equal(h.app.socialService.rooms.size,0);assert.equal(h.app.checkpoints.live.size,0);
  for(const[p,i]of h.pages.map((p,i)=>[p,i])){const wire=await wireSummary(p);assert.equal(wire.counts.leave??0,leaveBefore[i]);assert.equal(await p.evaluate(`${c}.checkpoints.records.length`),1);await assertProtected(p);}
  const fixture={kind:'in-process-station-room-removal',method:'client.disconnect(false), partyCheckpointForget, socialService.rooms.delete',roomCountBefore:1,roomCountAfter:0,connectedSeatsBeforeRemoval:0,clientLeaveSent:false,signingManagerReused:true,ledgerMode:'volatile',crossProcessPersistence:false,drivingStateRestored:false};h.report.stationFixture=fixture;return fixture;
 });

 await h.test('兩席UI以自己的本機證明恢復，含asterMixedVersion的真client握手成功',async()=>{
  for(const[p,i]of h.pages.map((p,i)=>[p,i])){
   await selectSavedCheckpoint(p);await action(p,checkpoint+'-restore');await p.until(`${c}.status==='connected'&&${r}?.phase==='lobby'`,30000);await p.until(`document.getElementById('${checkpoint}-status').textContent.includes('原席已恢復')`);
   const state=await summary(p),wire=await wireSummary(p);assert.equal(state.originalSelf,true,'browser restores its original identity');assert.equal(state.newRun,true,'station restore creates a fresh run');assert.equal(state.slot,i);assert.equal(state.host,i===0);assert.equal(state.gated,false);assert.equal(state.phase,'lobby');assert.equal(state.players.length,2);assert.ok(state.players.every(q=>q.ready===false));assert.equal(state.startDisabled,true);assert.equal(wire.counts['checkpoint-restore'],1);assert.equal(wire.restores.length,1);
   const cap=wire.restores[0];assert.equal(cap.asterMixedVersion,ASTER_MIXED_VERSION,'regression: real client attaches mixed capability during checkpoint restore');assert.equal(cap.asterPlanVersion,ASTER_PARTY_PLAN_VERSION);assert.equal(cap.pulsePartyVersion,PULSE_PARTY_VERSION);assert.equal(wire.incoming.filter(m=>m.type==='error').length,0);assert.equal(wire.incoming.filter(m=>m.type==='welcome').length,2);assert.ok(wire.incoming.filter(m=>m.type==='hello').every(m=>m.asterMixedVersion===ASTER_MIXED_VERSION&&m.asterPlanVersion===ASTER_PARTY_PLAN_VERSION));
   if(i===0){assert.equal(state.players.filter(q=>q.connected).length,1);assert.equal(h.app.socialService.rooms.size,1);}else assert.equal(state.players.filter(q=>q.connected).length,2);
  }
  const code=await a.evaluate(`${r}.code`);room=h.app.socialService.rooms.get(code);assert.ok(room);for(const p of h.pages)await p.until(`${r}.players.every(q=>q.connected&&!q.ready)`);assert.equal(h.app.socialService.rooms.size,1);assert.equal(h.app.socialService.clients.size,2);
  const rows=await Promise.all(h.pages.map(summary));for(const state of rows){assert.deepEqual(state.settings,before.settings);assert.equal(state.party.v,before.party.v);assert.equal(state.party.policy,before.party.policy);assert.deepEqual(state.party.scores,before.party.scores);assert.deepEqual(state.party.rounds,before.party.rounds);assert.deepEqual(state.party.seats,before.party.seats);assert.deepEqual(state.party.pairings,before.party.pairings);assert.deepEqual(state.party.plan,before.party.plan);assert.equal(state.party.votes,0);assert.ok(state.party.ballot>before.party.ballot);assert.equal(state.startDisabled,true);}assert.deepEqual(rows[0].players,rows[1].players);
  h.report.restoredSettings=rows[0].settings;h.report.restoredPlan=rows[0].party.plan;return{originalSeats:rows.map(q=>({slot:q.slot,originalSelf:q.originalSelf,host:q.host,newRun:q.newRun})),rooms:1,connections:2,asterMixedVersion:ASTER_MIXED_VERSION,asterPlanVersion:ASTER_PARTY_PLAN_VERSION,readyReset:true,settingsPreserved:true,planPreserved:true,automaticStart:false};
 });

 await h.test('恢復後仍須兩席手動重新準備，原save不變且清理全部房間',async()=>{
  for(const p of h.pages)await action(p,'social-ready');for(const p of h.pages)await p.until(`${r}.players.every(q=>q.ready)`);assert.equal(await a.evaluate('document.getElementById("social-start").disabled'),false);assert.equal(room.phase,'lobby');
  const evidence=[];for(const p of h.pages){await assertProtected(p);const wire=await wireSummary(p);assert.equal(wire.counts.start??0,0);assert.ok(wire.actions.every(e=>e.trusted));for(const id of['social-ready',checkpoint+'-restore'])assert.ok(wire.actions.some(e=>e.id===id&&e.type==='click'&&e.trusted));evidence.push(wire);}
  for(const[id,type]of[['social-create','create'],['social-join','join'],['pulse-party-enable','party-enable'],['pulse-party-vote','party-vote'],['pulse-party-next','party-next'],[checkpoint+'-create','checkpoint-export'],[checkpoint+'-restore','checkpoint-restore']])assert.ok(evidence.some(e=>e.counts[type]>0&&e.actions.some(a=>a.id===id&&a.type==='click'&&a.trusted)),id+' trusted DOM and real client command');
  h.report.domAndCapabilityEvidence=evidence;for(const p of h.pages){await h.leaveSocial(p);await assertProtected(p);}await authorityUntil(()=>h.app.socialService.rooms.size===0&&h.app.socialService.clients.size===0,'restored room and sockets cleanup');assert.ok(Object.values(roomCounts()).every(n=>n===0));assert.deepEqual(h.report.exceptions,[]);assert.deepEqual(h.report.externalRequests,[]);h.report.roomsBeforeShutdown=roomCounts();return{manualReadyAfterRestore:2,started:false,legacySavesUnchanged:true,roomCounts:roomCounts(),connections:0,exceptions:0,externalRequests:0};
 });
}catch(error){
 fatal=error;
 h.report.serverAtFailureStart=serverDiagnostics();
 // Failure diagnostics deliberately contain neither storage, ticket-bearing DOM values,
 // checkpoint status.id/ticket, nor raw incoming/outgoing WS messages.
 h.report.failureState=await Promise.all(h.pages.map(p=>p.evaluate(`(()=>{const client=window.__gp?.expeditionSocial?.client,room=client?.room,now=Date.now();return{at:now,status:client?.status,statusText:document.getElementById('social-status')?.textContent,message:client?.message,reconnectPhase:client?.reconnectState?.phase,reconnectStatusText:document.getElementById('social-reconnect-status')?.textContent,gameState:window.__gp?.state,visibility:document.visibilityState,focused:document.hasFocus(),lastSnapshotAgeMs:typeof client?.lastStateAt==='number'?now-client.lastStateAt:null,lastRoomReceivedAgeMs:typeof window.__asterCheckpointLastRoomAt==='number'?now-__asterCheckpointLastRoomAt:null,roomMessages:window.__asterCheckpointRoomMessages??0,inbound:window.__asterCheckpointIncoming??[],phase:room?.phase,mode:room?.mode,weather:room?.weather,players:room?.players.map(p=>({slot:p.slot,ready:p.ready,connected:p.connected})),gated:client?.controlGated,capabilities:{mixed:client?.asterMixedSupported,plan:client?.asterPlanSupported,checkpoint:client?.checkpointSupported},checkpoint:client?.checkpoints.status?{acks:client.checkpoints.status.acks,required:client.checkpoints.status.required,ready:client.checkpoints.status.ready}:null,controls:[...document.querySelectorAll('#${checkpoint} button,#pulse-party button,#aster-party-plan input')].map(e=>({id:e.id,hidden:e.hidden,disabled:e.disabled}))};})()`).catch(()=>({inspectionFailed:true}))));if(h.app){h.report.roomsAtFailure=roomCounts();h.report.serverAtFailureEnd=serverDiagnostics();}
}finally{
 await maskCheckpointScreenshots();await h.finish(fatal);
}
