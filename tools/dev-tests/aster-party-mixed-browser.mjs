// Root runs serially after build against 4317 and its dedicated CDP. All room actions use trusted DOM input.
import assert from 'node:assert/strict';
import {performance as partyTracePerformance} from 'node:perf_hooks';
import {FrontierBrowserHarness,click,focus,protectedSave} from './frontier-browser-harness.mjs';
import {ASTER_MIXED_VERSION} from '../../shared/aster-mixed.ts';
import {ASTER_PARTY_PLAN_VERSION} from '../../shared/aster-party-plan.ts';
// Diagnostic-only insertion for aster-party-mixed-browser.mjs. No room actions or assertions.
function partyPassivePageBootstrap(){
 const limits={incomingRooms:128,roomTransitions:64,sockets:32,checks:96,serverErrors:32};
 const trace={startedAtMs:Date.now(),limits,dropped:{},incomingRooms:[],roomTransitions:[],sockets:[],checks:[],serverErrors:[],socketCount:0,incomingRoomCount:0,instrumentationErrors:0,checkAttached:false,lastRoomKey:'',lastCheckKey:'',lastCheckAt:0};
 trace.clean=value=>String(value??'').replace(/[\u0000-\u001f\u007f]/g,' ').replace(/[a-f0-9]{20,}/gi,'[redacted]').replace(/\b[A-HJ-NP-Z2-9]{6}\b/g,'[room]').slice(0,180);
 trace.runId=value=>typeof value==='string'&&/^[a-f0-9]{24}$/.test(value)?value:null;
 trace.push=(key,row)=>{const rows=trace[key];rows.push(row);if(rows.length>limits[key]){rows.shift();trace.dropped[key]=(trace.dropped[key]??0)+1;}};
 trace.clientState=(client=window.__gp?.expeditionSocial?.client)=>{
  if(!client)return{available:false,atMs:Date.now()};
  const now=Date.now(),room=client.room,reconnect=client.reconnectState;
  return{available:true,atMs:now,performanceMs:performance.now(),visibility:document.visibilityState,status:trace.clean(client.status),room:room?{phase:trace.clean(room.phase),mode:trace.clean(room.mode),runId:trace.runId(room.runId),revision:room.revision}:null,gated:!!client.controlGated,lastStateAtMs:Number.isFinite(client.lastStateAt)?client.lastStateAt:null,lastStateAgeMs:Number.isFinite(client.lastStateAt)&&client.lastStateAt>0?now-client.lastStateAt:null,message:trace.clean(client.message),reconnect:reconnect?{phase:trace.clean(reconnect.phase),episode:reconnect.episode,attempts:reconnect.attempts,deadline:reconnect.deadline,remainingMs:reconnect.remainingMs,nextAt:reconnect.nextAt,reason:trace.clean(reconnect.reason)}:null};
 };
 trace.stateKey=state=>[state?.status,state?.room?.phase,state?.room?.mode,state?.room?.runId,state?.gated,state?.reconnect?.phase,state?.reconnect?.episode].join('|');
 trace.wireSummary=()=>Array.isArray(window.__frontierWire)?window.__frontierWire.slice(-15).map(m=>({type:trace.clean(m.type),runId:trace.runId(m.runId),revision:Number.isSafeInteger(m.revision)?m.revision:null,epoch:Number.isSafeInteger(m.epoch)?m.epoch:null,seq:Number.isSafeInteger(m.seq)?m.seq:null,ready:typeof m.ready==='boolean'?m.ready:null})):[];
 trace.snapshot=()=>({startedAtMs:trace.startedAtMs,collectedAtMs:Date.now(),limits,dropped:{...trace.dropped},incomingRoomCount:trace.incomingRoomCount,socketCount:trace.socketCount,checkAttached:trace.checkAttached,instrumentationErrors:trace.instrumentationErrors,incomingRooms:trace.incomingRooms.slice(),roomTransitions:trace.roomTransitions.slice(),sockets:trace.sockets.slice(),checks:trace.checks.slice(),serverErrors:trace.serverErrors.slice(),finalState:trace.clientState(),wireSummary:trace.wireSummary()});
 window.__asterPartyPassiveTrace=trace;
 const Native=window.WebSocket;
 window.WebSocket=class extends Native{
  constructor(url,protocols){
   super(url,protocols);const socket=++trace.socketCount;
   try{window.__asterPartyPassiveAttachChecks?.();}catch{trace.instrumentationErrors++;}
   const note=(kind,details={})=>{try{trace.push('sockets',{atMs:Date.now(),performanceMs:performance.now(),socket,kind,...details,state:trace.clientState()});}catch{trace.instrumentationErrors++;}};
   this.addEventListener('open',()=>note('open'));
   this.addEventListener('close',event=>note('close',{code:event.code,reason:trace.clean(event.reason),wasClean:event.wasClean}));
   this.addEventListener('error',()=>note('error'));
   this.addEventListener('message',event=>{
    try{
     if(!trace.checkAttached)window.__asterPartyPassiveAttachChecks?.();
     if(typeof event.data!=='string'||event.data.length>65536)return;
     let message;try{message=JSON.parse(event.data);}catch{return;}
     if(message?.type==='error'){trace.push('serverErrors',{atMs:Date.now(),performanceMs:performance.now(),socket,code:trace.clean(message.code),message:trace.clean(message.message)});return;}
     if(!['welcome','room'].includes(message?.type)||!message.room||typeof message.room!=='object')return;
     const room=message.room,atMs=Date.now(),previous=trace.incomingRooms.at(-1),players=Array.isArray(room.players)?room.players:[],row={atMs,performanceMs:performance.now(),socket,type:message.type,gapMs:previous?atMs-previous.atMs:null,phase:trace.clean(room.phase),mode:trace.clean(room.mode),runId:trace.runId(room.runId),revision:Number.isSafeInteger(room.revision)?room.revision:null,serverTime:Number.isFinite(room.serverTime)?room.serverTime:null,players:players.length,connected:players.filter(p=>p?.connected===true).length,ready:players.filter(p=>p?.ready===true).length};
     trace.incomingRoomCount++;trace.push('incomingRooms',row);
     const key=[row.phase,row.mode,row.runId,row.revision,row.players,row.connected,row.ready].join('|');if(key!==trace.lastRoomKey){trace.lastRoomKey=key;trace.push('roomTransitions',row);}
    }catch{trace.instrumentationErrors++;}
   });
  }
 };
}
function partyPassiveAttachChecks(){
 const trace=window.__asterPartyPassiveTrace,client=window.__gp?.expeditionSocial?.client;
 if(!trace||!client||trace.checkAttached||typeof client.checkConnection!=='function')return false;
 const original=client.checkConnection;
 client.checkConnection=function(...args){
  let before;
  try{before=trace.clientState(this);const key=trace.stateKey(before),now=Date.now();if(key!==trace.lastCheckKey||now-trace.lastCheckAt>=1000||before.lastStateAgeMs>=3000&&now-trace.lastCheckAt>=100){trace.lastCheckAt=now;trace.lastCheckKey=key;trace.push('checks',{kind:'before-check',...before});}}catch{trace.instrumentationErrors++;}
  try{return Reflect.apply(original,this,args);}finally{try{const after=trace.clientState(this);if(before&&trace.stateKey(before)!==trace.stateKey(after))trace.push('checks',{kind:'check-transition',atMs:Date.now(),before,after});}catch{trace.instrumentationErrors++;}}
 };
 trace.checkAttached=true;return true;
}
function partyPassiveServerRooms(){
 const now=Date.now();return[...h.app.socialService.rooms.values()].map(room=>{const players=[...room.players.values()];return{phase:room.phase,mode:room.mode,runId:typeof room.runId==='string'&&/^[a-f0-9]{24}$/.test(room.runId)?room.runId:null,revision:room.revision,players:players.length,connected:players.filter(p=>!!p.client).length,ready:players.filter(p=>p.ready).length,resumeGrants:players.filter(p=>!!p.resumeGrant).length,lastBroadcastAgeMs:Number.isFinite(room.lastBroadcast)?now-room.lastBroadcast:null,hasCedarLease:!!room.cedarRecovery};});
}
function startPartyPassiveServerTrace(){
 const service=h.app.socialService,original=service.tick,trace={startedAtMs:Date.now(),limit:64,ticks:0,maxGapMs:0,maxDurationMs:0,slowGapCount:0,slowDurationCount:0,dropped:0,instrumentationErrors:0,slowTicks:[]};let previous=null;
 const wrapped=function(...args){
  const started=partyTracePerformance.now(),gap=previous===null?null:started-previous;previous=started;
  try{return Reflect.apply(original,this,args);}finally{
   try{const duration=partyTracePerformance.now()-started;trace.ticks++;trace.maxGapMs=Math.max(trace.maxGapMs,gap??0);trace.maxDurationMs=Math.max(trace.maxDurationMs,duration);if(gap>=100)trace.slowGapCount++;if(duration>=40)trace.slowDurationCount++;if(gap>=100||duration>=40){trace.slowTicks.push({atMs:Date.now(),gapMs:gap,durationMs:duration,rooms:partyPassiveServerRooms()});if(trace.slowTicks.length>trace.limit){trace.slowTicks.shift();trace.dropped++;}}}catch{trace.instrumentationErrors++;}
  }
 };
 service.tick=wrapped;
 return{snapshot(){const runtime=h.app.runtime.snapshot();return{...trace,slowTicks:trace.slowTicks.slice(),collectedAtMs:Date.now(),runtime:{uptimeMs:runtime.uptimeMs,eventLoop:runtime.eventLoop,socialTicks:runtime.ticks?.citySocial??null},rooms:partyPassiveServerRooms()};},stop(){if(service.tick===wrapped)service.tick=original;}};
}
async function installPartyPassivePageTrace(page){
 partyPassiveServerTrace??=startPartyPassiveServerTrace();
 await page.send('Page.addScriptToEvaluateOnNewDocument',{source:'window.__asterPartyPassiveAttachChecks='+partyPassiveAttachChecks.toString()+';('+partyPassivePageBootstrap.toString()+')()'});
 return()=>page.evaluate('('+partyPassiveAttachChecks.toString()+')()');
}
async function collectPartyPassiveTrace(){
 const result={passive:true,assertionsChanged:false,collectedAtMs:Date.now(),failed:!!fatal,pages:[]};
 try{
  result.server=partyPassiveServerTrace?.snapshot()??{unavailable:'server trace was not installed'};
  result.pages=await Promise.all(h.pages.map(async(page,index)=>{
   let timer;
   try{
    const capture=page.send('Runtime.evaluate',{expression:'window.__asterPartyPassiveTrace?.snapshot()',returnByValue:true,awaitPromise:false,timeout:1000},{expression:'bounded passive party trace snapshot'}).then(response=>response.exceptionDetails?{unavailable:'trace evaluation failed'}:response.result?.value??{unavailable:'page trace was not installed'},()=>({unavailable:'page trace transport unavailable'}));
    return{page:index,snapshot:await Promise.race([capture,new Promise(resolve=>{timer=setTimeout(()=>resolve({unavailable:'trace snapshot exceeded 1500ms'}),1500);})])};
   }finally{clearTimeout(timer);}
  }));
 }catch{result.collectionUnavailable=true;}finally{try{partyPassiveServerTrace?.stop();}catch{result.restoreUnavailable=true;}}
 h.report.passiveConnectionTrace=result;
}

const files=['src/aster-mixed-ui.ts','src/aster-party-plan-ui.ts','src/pulse-party-ui.ts','src/expedition-social-ui.ts','src/expedition-social-client.ts','src/atlas-platform.ts','src/aster-home.ts','shared/aster-mixed.ts','shared/aster-party-plan.ts','shared/expedition-social.ts','server/aster-mixed-service.mjs','server/aster-party-plan.mjs','server/pulse-party-service.mjs','server/expedition-social-service.mjs'];
const h=new FrontierBrowserHarness('aster-party-mixed-browser',new URL(import.meta.url),files,{server:{autoTick:true},beforeNavigate:installPartyPassivePageTrace});
h.report.limitations.push('兩個獨立 Chrome context 各佔一個真人席，非兩位外網真人或手機。沒有 WireClient 代按投票／準備／開始。','混合搶旗與第一場巡遊結束使用明示 socialService.finish fixture 來測站間UI；不宣稱自然得分、完成駕駛或三分鐘耐久。第二場自由巡航由實際「結束巡航」UI結算。');
let fatal,room,partyPassiveServerTrace;
const frames=p=>p.evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
async function key(p,key,code=key,virtual=undefined,modifiers=0){for(const type of['keyDown','keyUp'])await p.send('Input.dispatchKeyEvent',{type,key,code,windowsVirtualKeyCode:virtual,modifiers});}
async function controlClick(p,id){await focus(p);await p.evaluate(`document.getElementById(${JSON.stringify(id)}).scrollIntoView({block:'center',inline:'nearest'})`);await frames(p);const q=await p.evaluate(`(()=>{const e=document.getElementById(${JSON.stringify(id)}),r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,hit=document.elementFromPoint(x,y);return{x,y,available:!e.hidden&&!e.disabled&&r.width>0&&r.height>0,hit:hit===e||e.contains(hit)};})()`);assert.equal(q.available,true,id+' available');assert.equal(q.hit,true,id+' reachable');for(const type of['mousePressed','mouseReleased'])await p.send('Input.dispatchMouseEvent',{type,x:q.x,y:q.y,button:'left',clickCount:1});}
async function action(p,id){await focus(p);await click(p,id);}
async function fill(p,id,value){await controlClick(p,id);await key(p,'a','KeyA',65,2);await p.send('Input.insertText',{text:value});await p.until(`document.getElementById(${JSON.stringify(id)}).value===${JSON.stringify(value)}`);}
async function choose(p,id,value){const index=await p.evaluate(`(()=>{const e=document.getElementById(${JSON.stringify(id)}),a=[...e.options].filter(o=>!o.disabled);return a.findIndex(o=>o.value===${JSON.stringify(value)});})()`);assert.ok(index>=0,id+' supports '+value);await controlClick(p,id);await key(p,'Home','Home',36);for(let i=0;i<index;i++)await key(p,'ArrowDown','ArrowDown',40);await key(p,'Enter','Enter',13);await p.until(`document.getElementById(${JSON.stringify(id)}).value===${JSON.stringify(value)}`);}
async function settleFixture(reason){const outcome=room.mode==='convoy'?'server-stall':'complete';h.app.socialService.finish(room,outcome,Date.now());h.report.authorityFinishFixtures??=[];h.report.authorityFinishFixtures.push({reason,outcome,mode:room.mode,runId:room.runId});for(const p of h.pages)await p.until('__gp.expeditionSocial.client.room?.phase==="finished"');}
async function readyAndStart(){
 for(const p of [...h.pages].reverse()){await h.socialPanel(p);await action(p,'social-ready');}
 const a=h.pages[0];await a.until('!document.getElementById("social-start").disabled');await action(a,'social-start');for(const p of h.pages)await p.until('__gp.expeditionSocial.client.room.phase==="running"',25000);
}
async function assertNotReady(expected){for(const p of h.pages){await p.until('__gp.expeditionSocial.client.room.phase==="lobby"');const row=await p.evaluate('({players:__gp.expeditionSocial.client.room.players.map(q=>({slot:q.slot,ready:q.ready,bot:!!q.bot})),startDisabled:document.getElementById("social-start").disabled,wire:__frontierWire.filter(m=>m.type==="start").length})');assert.equal(row.players.filter(q=>!q.bot).length,2);assert.ok(row.players.filter(q=>!q.bot).every(q=>q.ready===false));assert.equal(row.startDisabled,true);if(expected)assert.equal(row.wire,expected[p===h.pages[0]?0:1]);}}
async function roomSnapshots(){return Promise.all(h.pages.map(p=>p.evaluate('({phase:__gp.expeditionSocial.client.room.phase,mode:__gp.expeditionSocial.client.room.mode,weather:__gp.expeditionSocial.client.room.weather,route:__gp.expeditionSocial.client.room.convoy?.routeId??null,plan:__gp.expeditionSocial.client.room.party?.plan??null,players:__gp.expeditionSocial.client.room.players.map(q=>({id:q.id,slot:q.slot,ready:q.ready,bot:!!q.bot}))})')));}
async function castBoth(){for(const p of h.pages)await action(p,'pulse-party-vote');for(const p of h.pages)await p.until('__gp.expeditionSocial.client.room.party.votes.length===2&&__gp.expeditionSocial.client.room.party.plan.votes.length===2');}
async function switchRound(setting,upcoming){const a=h.pages[0],starts=await Promise.all(h.pages.map(p=>p.evaluate('__frontierWire.filter(m=>m.type==="start").length')));await action(a,'pulse-party-next');for(const p of h.pages)await p.until(`__gp.expeditionSocial.client.room.mode===${JSON.stringify(setting.mode)}&&__gp.expeditionSocial.client.room.weather===${JSON.stringify(setting.weather)}&&__gp.expeditionSocial.client.room.phase==="lobby"`);await assertNotReady(starts);const rows=await roomSnapshots();assert.deepEqual(rows[0],rows[1]);assert.deepEqual(rows[0].plan.current,setting);assert.deepEqual(rows[0].plan.upcoming,upcoming);assert.deepEqual(rows[0].plan.votes,[]);assert.equal(rows[0].route,setting.route);return rows[0];}
try{
 await h.start(2);const[a,b]=h.pages;
 for(const p of h.pages)await p.evaluate(`window.__asterDomActions=[];for(const type of['click','change'])document.addEventListener(type,e=>{const id=e.target?.id??'';if(/^(aster-|pulse-party-|social-)/.test(id))__asterDomActions.push({type,id,trusted:e.isTrusted});},true)`);
 await h.test('9 兩個真DOM席位透過UI建立混合搶旗；難度切換與busy建房選項不遺失',async()=>{
  await h.social(a,'ctf');await fill(a,'social-name','混合甲');assert.equal(await a.evaluate('document.getElementById("aster-mixed-difficulty").disabled'),true);await controlClick(a,'aster-mixed-enabled');await a.until('!document.getElementById("aster-mixed-difficulty").disabled');await choose(a,'aster-mixed-difficulty','tactical');await action(a,'social-create');await a.until('__gp.expeditionSocial.client.room?.phase==="lobby"',180000);const code=await a.evaluate('__gp.expeditionSocial.client.room.code');room=h.app.socialService.rooms.get(code);assert.ok(room?.mixed);assert.equal(room.mixed.difficulty,'tactical');
  await h.social(b,'ctf');await fill(b,'social-name','混合乙');await fill(b,'social-code',code);await action(b,'social-join');await b.until('__gp.expeditionSocial.active&&!__gp.expeditionSocial.busy&&__gp.expeditionSocial.client.status==="connected"&&__gp.expeditionSocial.client.room?.phase==="lobby"',180000);for(const p of h.pages)await p.until('__gp.expeditionSocial.client.room.players.length===2');assert.equal(room.players.size,2);
  const wire=await a.evaluate('__frontierWire.find(m=>m.type==="create")');assert.deepEqual(wire.mixed,{difficulty:'tactical'});assert.equal(wire.asterMixedVersion,ASTER_MIXED_VERSION);assert.equal(wire.practice,undefined);assert.equal(await a.evaluate('__gp.expeditionSocial.client.room.mixed.ranked'),false);await assertNotReady();await h.shot(a,'mixed-lobby.png');return{humans:2,difficulty:'tactical',explicitMixedCreate:true,ranked:false};
 });
 await h.test('9 透過UI準備起跑，雙隊各有真人與AI；名單有AI文字，UI重賽重置準備',async()=>{
  await readyAndStart();const first=room.runId;for(const p of h.pages){const data=await p.evaluate('({roster:__gp.expeditionSocial.client.room.players.map(q=>({slot:q.slot,bot:!!q.bot,name:q.name})),text:document.getElementById("social-board").textContent,mixed:__gp.expeditionSocial.client.room.mixed})');assert.equal(data.roster.filter(q=>q.bot).length,2);assert.equal((data.text.match(/\[AI\]/g)??[]).length,2);for(const parity of[0,1]){assert.equal(data.roster.filter(q=>q.slot%2===parity&&!q.bot).length,1);assert.equal(data.roster.filter(q=>q.slot%2===parity&&q.bot).length,1);}assert.equal(data.mixed.humans,2);assert.equal(data.mixed.ranked,false);}
  await h.shot(a,'mixed-ai-roster.png');await settleFixture('測結束後重賽介面；自然AI駕駛另由aster-ai-mixed-node覆蓋');await action(a,'social-again');await assertNotReady();assert.notEqual(room.runId,first);assert.equal(room.players.size,2);assert.equal(room.mixed.difficulty,'tactical');await readyAndStart();assert.equal([...room.players.values()].filter(q=>q.bot).length,2);return{mixedHumans:2,bots:2,rematchViaUi:true,newRunId:room.runId!==first};
 });
 await h.test('10 兩個UI席位啟用三場賽程，逐項路線天候提案與投票同步預覽',async()=>{
  await settleFixture('離開已完成混合fixture，建立獨立好友派對');for(const p of h.pages)await h.leaveSocial(p);
  await h.social(a,'party');await fill(a,'social-name','賽程甲');await action(a,'social-create');await a.until('__gp.expeditionSocial.client.room?.phase==="lobby"',180000);const code=await a.evaluate('__gp.expeditionSocial.client.room.code');room=h.app.socialService.rooms.get(code);await h.social(b,'party');await fill(b,'social-name','賽程乙');await fill(b,'social-code',code);await action(b,'social-join');await b.until('__gp.expeditionSocial.active&&!__gp.expeditionSocial.busy&&__gp.expeditionSocial.client.status==="connected"&&__gp.expeditionSocial.client.room?.phase==="lobby"',180000);for(const p of h.pages)await p.until('__gp.expeditionSocial.client.room.players.length===2');await a.until('!document.getElementById("aster-party-plan-enabled").disabled');await controlClick(a,'aster-party-plan-enabled');await action(a,'pulse-party-enable');for(const p of h.pages)await p.until('__gp.expeditionSocial.client.room.party?.plan?.v==="aster-party-plan-v1"');
  const proposals=[{mode:'convoy',weather:'rain',route:'north-loop'},{mode:'cruise',weather:'night',route:null},{mode:'convoy',weather:'dry',route:'city-loop'}];
  for(const p of h.pages){for(const value of['ctf','control','dispatch'])assert.equal(await p.evaluate(`document.querySelector('#pulse-party-mode option[value=${value}]').disabled`),true);await choose(p,'aster-party-plan-count','3');for(const[s,i]of proposals.map((s,i)=>[s,i])){await choose(p,i?'aster-party-mode-'+i:'pulse-party-mode',s.mode);await choose(p,'aster-party-weather-'+i,s.weather);if(s.route)await choose(p,'aster-party-route-'+i,s.route);}assert.equal(await p.evaluate('__gp.expeditionSocial.client.room.phase'),'lobby');}
  await action(a,'pulse-party-vote');await a.until('__gp.expeditionSocial.client.room.party.plan.votes.length===1');assert.equal(await a.evaluate('document.getElementById("pulse-party-next").disabled'),true);await action(b,'pulse-party-vote');for(const p of h.pages)await p.until('__gp.expeditionSocial.client.room.party.plan.votes.length===2');
  const rows=await roomSnapshots();assert.deepEqual(rows[0].plan.upcoming,proposals);assert.deepEqual(rows[1].plan.upcoming,proposals);for(const p of h.pages){const texts=await p.evaluate('[...document.querySelectorAll("#aster-party-plan-preview li")].map(e=>e.textContent)');assert.equal(texts.length,3);assert.match(texts[0],/雨天.*北城/);assert.match(texts[1],/夜間/);assert.match(texts[2],/晴天.*城市五站/);}const wire=await a.evaluate('__frontierWire.find(m=>m.type==="party-enable")');assert.equal(wire.asterPlanVersion,ASTER_PARTY_PLAN_VERSION);await h.shot(a,'three-round-plan.png');h.report.proposals=proposals;return{proposals,allVotesViaUi:true};
 });
 await h.test('10 三場逐次UI切換與重新準備，確認設定/route/天候一致，建議不會自動起跑',async()=>{
  const proposals=h.report.proposals,transitions=[];transitions.push(await switchRound(proposals[0],proposals.slice(1)));await readyAndStart();await settleFixture('首場巡遊僅驗賽程切換與重新準備；不假稱自然開完北城巡遊');
  for(const p of h.pages){assert.equal(await p.evaluate('document.getElementById("aster-party-plan-count").value'),'2');assert.equal(await p.evaluate('document.getElementById("pulse-party-next").disabled'),true);}await castBoth();transitions.push(await switchRound(proposals[1],proposals.slice(2)));await readyAndStart();await action(a,'pulse-party-finish');for(const p of h.pages)await p.until('__gp.expeditionSocial.client.room.phase==="finished"');
  for(const p of h.pages){assert.equal(await p.evaluate('document.getElementById("aster-party-plan-count").value'),'1');assert.equal(await p.evaluate('document.getElementById("pulse-party-next").disabled'),true);}await castBoth();transitions.push(await switchRound(proposals[2],[]));await readyAndStart();await h.shot(a,'third-round-route-weather.png');const rounds=await a.evaluate('__gp.expeditionSocial.client.room.party.rounds');assert.equal(rounds.length,2);assert.deepEqual(rounds.map(q=>q.settings),proposals.slice(0,2));h.report.transitions=transitions;return{transitions:transitions.map(q=>({mode:q.mode,weather:q.weather,route:q.route})),scoredPriorRounds:rounds.length,thirdRound:'running after both explicitly readied'};
 });
 await h.test('所有建房／加入／投票／準備／起跑／重賽都有trusted DOM動作與真loopback封包',async()=>{
  const rows=[];for(const p of h.pages){const row=await p.evaluate('({actions:__asterDomActions,wire:__frontierWire.filter(m=>["create","join","party-enable","party-vote","party-next","party-finish","ready","start","again"].includes(m.type)),protected:'+protectedSave+'})');assert.ok(row.actions.length>15);assert.ok(row.actions.every(q=>q.trusted));assert.equal(row.protected,await p.evaluate('__frontierProtected'));for(const type of['party-vote','ready'])assert.ok(row.wire.some(q=>q.type===type));rows.push(row);}for(const type of['create','join','party-enable','party-next','party-finish','start','again'])assert.ok(rows.some(r=>r.wire.some(q=>q.type===type)),type);h.report.domAndWireEvidence=rows;return rows.map(r=>({trustedActions:r.actions.length,commands:r.wire.length}));
 });
}catch(error){fatal=error;h.report.failureState=await Promise.all(h.pages.map(p=>p.evaluate('({status:window.__asterPartyPassiveTrace?.clean(document.getElementById("social-status")?.textContent),party:document.getElementById("pulse-party-status")?.textContent,phase:window.__gp?.expeditionSocial?.client?.room?.phase,gated:window.__gp?.expeditionSocial?.client?.controlGated,controls:[...document.querySelectorAll("#aster-party-plan input,#aster-party-plan select,#aster-mixed-enabled,#aster-mixed-difficulty")].map(e=>({id:e.id,value:e.value,checked:e.checked,disabled:e.disabled,hidden:e.hidden})),wireSummary:window.__asterPartyPassiveTrace?.wireSummary()})').catch(e=>({inspectionError:String(e)}))));}
finally{await collectPartyPassiveTrace();await h.finish(fatal);}
