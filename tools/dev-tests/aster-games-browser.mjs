// Rex <game88521@gmail.com>. Run serially after the intended build on local 4317 / dedicated CDP 9338.
// Preparing this file does not launch Chrome, preview, or a server. Executing it starts a loopback test server.
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import path from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {FrontierBrowserHarness,ROOT,click,focus,protectedSave} from './frontier-browser-harness.mjs';
import {loadCedarCatalogControl,CEDAR_LEGACY_CATALOG_FILES} from './cedar-legacy-catalog-control.mjs';
import {pureUrl} from './pure-module-loader.mjs';
import {ASTER_GAMES_VERSION,ASTER_GAMES_REPLAY_VERSION,parseAsterGameInput,parseAsterGamesReplay} from '../../shared/aster-games.ts';

process.env.GP_MULTIPLAYER_CDP_PORT??='9338';
assert.equal(process.env.GP_MULTIPLAYER_CDP_PORT,'9338','This suite uses the dedicated local root CDP on 9338.');
const {parseCedarAsterReplay,CEDAR_ASTER_REPLAY_VERSION}=await import(await pureUrl(ROOT,'../shared/cedar-aster-replay.ts'));
const {COOP_CITY_STAMP}=await import(await pureUrl(ROOT,'../shared/nexus-coop.ts'));
const files=['src/main.ts','src/aster-games-ui.ts','src/aster-games-client.ts','src/aster-games-release.ts','src/aster-games.css','src/input.ts','src/atlas-modes.ts','src/atlas-platform.ts','src/beacon-mode-launch.ts','src/aster-home.ts','shared/aster-games.ts','shared/cedar-aster-replay.ts','shared/nexus-coop.ts','server/aster-games-service.mjs','server/index.mjs'];
const h=new FrontierBrowserHarness('aster-games-browser',new URL(import.meta.url),[...files,...CEDAR_LEGACY_CATALOG_FILES],{server:{autoTick:true}});h.report.cdpPort=9338;
h.report.limitations.push(
 '兩個獨立 Chrome context 各有一個真 DOM 席位；不是外網雙真人、Safari 或手機實機。',
 '為免無頭 Chrome 低幀與背景分頁節流誤觸心跳逾時，CDP 每150ms呼叫既有 frame/step；不呼叫 client.input/command，不代按任何房間操作，不改 input.read 或權威車姿態。',
 '雙控換手使用明示權威 phase/epoch fixture；護送完成使用明示 gamesService.finish fixture。此套驗證階段介面、確認、圖形及下載，不宣稱自然完成360m；自然駕駛另見 aster-games-natural / aster-games-dual-natural。',
 '下載按鈕以真DOM與Browser下載完成事件驗證協商後的Cedar envelope；另明示呼叫原client.downloadReplay()驗v1真WS相容，該API相容fixture不是DOM手勢。'
);
let fatal,room,pumpTimer,pumping=false;
const pumpErrors=[],downloads=new Map(),completedDownloads=new Set();
const roomExpression='__gp.asterGames.client.room';
const selfExpression='__gp.asterGames.client.self';
const seatKey='taipei-gp-aster-games-seat-v1';
const idle=()=>({steer:0,throttle:false,brake:false,active:false});
// Passive diagnostics only: no room command, transport, input, focus, or layout operation is replaced.
const diagnosticBootstrap=`(()=>{
 const d=window.__asterGameDiag={version:1,commandCounts:{},maxCommandsIn1000Ms:0,maxInputsIn1000Ms:0,commandWindows:[],nonInputCommands:[],leaveEvents:[],socketEvents:[],messageCounts:{},serverErrors:[],serverSnapshots:[],instrumentationErrors:[]};
 const commandTypes=new Set(['create','join','resume','leave','input','ready','confirm','start','again','replay','replay-envelope']),times=[],inputTimes=[];let gestureUntil=-Infinity,socketSerial=0;const watched=new WeakSet();
 const bounded=(rows,value,limit)=>{rows.push(value);if(rows.length>limit)rows.splice(0,rows.length-limit);};
 const element=e=>e instanceof Element?{tag:e.tagName,id:e.id||null}:null;
 const box=e=>{if(!(e instanceof Element))return null;const r=e.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height,left:r.left,top:r.top,right:r.right,bottom:r.bottom};};
 const state=()=>{const g=window.__gp?.asterGames,c=g?.client,r=c?.room,seen=Number(c?.lastAt);return{active:g?.active,opened:g?.opened,status:c?.status,phase:r?.phase,revision:r?.revision,epoch:c?.self?.epoch,role:c?.self?.role,snapshotAgeMs:Number.isFinite(seen)&&seen>0?Math.max(0,Date.now()-seen):null,serverSnapshotAgeMs:Number.isFinite(r?.serverTime)?Date.now()-r.serverTime:null,visibility:document.visibilityState,focused:document.hasFocus(),focusedElement:element(document.activeElement),socketReadyState:c?.socket?.readyState??null,socketBufferedAmount:c?.socket?.bufferedAmount??null};};
 const countCommand=m=>{if(!m||m.v!==${JSON.stringify(ASTER_GAMES_VERSION)})return;const at=performance.now(),type=commandTypes.has(m.type)?m.type:'other';d.commandCounts[type]=(d.commandCounts[type]??0)+1;times.push(at);while(times.length&&times[0]<at-1000)times.shift();if(type==='input'){inputTimes.push(at);while(inputTimes.length&&inputTimes[0]<at-1000)inputTimes.shift();}d.maxCommandsIn1000Ms=Math.max(d.maxCommandsIn1000Ms,times.length);d.maxInputsIn1000Ms=Math.max(d.maxInputsIn1000Ms,inputTimes.length);const second=Math.floor(at/1000);let window=d.commandWindows.at(-1);if(!window||window.second!==second){window={second,counts:{}};bounded(d.commandWindows,window,45);}window.counts[type]=(window.counts[type]??0)+1;if(type!=='input')bounded(d.nonInputCommands,{type,at,wallAt:Date.now(),revision:Number.isFinite(m.revision)?m.revision:null,epoch:Number.isFinite(m.epoch)?m.epoch:null},64);};
 const wire=window.__frontierWire;if(Array.isArray(wire)){for(const m of wire)countCommand(m);const push=wire.push;wire.push=function(...rows){for(const m of rows)countCommand(m);return Reflect.apply(push,this,rows);};}
 function observeSocket(ws){try{if(!ws||watched.has(ws)||new URL(ws.url,location.href).pathname!=='/city-games')return;watched.add(ws);const socket=++socketSerial;bounded(d.socketEvents,{kind:'created',socket,at:performance.now(),wallAt:Date.now(),readyState:ws.readyState},32);ws.addEventListener('open',()=>bounded(d.socketEvents,{kind:'open',socket,at:performance.now(),wallAt:Date.now(),readyState:ws.readyState},32));ws.addEventListener('message',event=>{let m;try{m=JSON.parse(event.data);}catch{return;}const type=['hello','welcome','room','error','left','expired','replay-part'].includes(m?.type)?m.type:'other';d.messageCounts[type]=(d.messageCounts[type]??0)+1;if(type==='error')bounded(d.serverErrors,{socket,at:performance.now(),wallAt:Date.now(),category:m.message==='房間、角色或操控版本已更新'?'gate-version':'other',state:state()},32);if((type==='room'||type==='welcome')&&m.room)bounded(d.serverSnapshots,{socket,at:performance.now(),wallAt:Date.now(),serverTime:Number.isFinite(m.room.serverTime)?m.room.serverTime:null,revision:Number.isFinite(m.room.revision)?m.room.revision:null,phase:['lobby','countdown','running','handoff','paused','finished'].includes(m.room.phase)?m.room.phase:'other'},24);});ws.addEventListener('close',event=>{const common={socket,code:event.code,wasClean:event.wasClean};bounded(d.socketEvents,{kind:'close',...common,at:performance.now(),wallAt:Date.now(),readyState:ws.readyState,bufferedAmount:ws.bufferedAmount,state:state()},32);queueMicrotask(()=>bounded(d.socketEvents,{kind:'after-client-close',...common,at:performance.now(),wallAt:Date.now(),state:state()},32));});ws.addEventListener('error',()=>bounded(d.socketEvents,{kind:'error',socket,at:performance.now(),wallAt:Date.now(),readyState:ws.readyState,state:state()},32));}catch{bounded(d.instrumentationErrors,{kind:'socket-observer'},8);}}
 const sockets=window.__frontierSockets;if(Array.isArray(sockets)){for(const ws of sockets)observeSocket(ws);const push=sockets.push;sockets.push=function(...rows){for(const ws of rows)observeSocket(ws);return Reflect.apply(push,this,rows);};}
 function recordLeave(event,stage){const at=performance.now(),target=event.target instanceof Element?event.target:null,x=Number.isFinite(event.clientX)?event.clientX:null,y=Number.isFinite(event.clientY)?event.clientY:null,hit=x===null||y===null?null:document.elementFromPoint(x,y),leave=document.getElementById('aster-games-leave'),onLeave=!!target?.closest('#aster-games-leave'),hitsLeave=!!hit?.closest('#aster-games-leave');if((event.type==='pointerdown'||event.type==='mousedown')&&(onLeave||hitsLeave))gestureUntil=at+2000;if(!onLeave&&!hitsLeave&&at>gestureUntil)return;bounded(d.leaveEvents,{type:event.type,stage,at,wallAt:Date.now(),trusted:event.isTrusted,defaultPrevented:event.defaultPrevented,x,y,pointerId:Number.isFinite(event.pointerId)?event.pointerId:null,target:element(target),targetControl:element(target?.closest('button,input,select')),hit:element(hit),hitControl:element(hit?.closest('button,input,select')),onLeave,hitsLeave,leaveBox:box(leave),leaveDisabled:leave?.disabled,leaveHidden:leave?.hidden,layout:{viewport:{width:innerWidth,height:innerHeight,scrollX,scrollY},card:box(document.querySelector('.aster-games-card')),status:box(document.getElementById('aster-games-status')),board:box(document.getElementById('aster-games-board')),result:box(document.getElementById('aster-games-result')),roomActions:box(leave?.parentElement)},commandCounts:{...d.commandCounts},state:state()},120);}
 for(const type of['pointerdown','pointerup','pointercancel','mousedown','mouseup','click']){window.addEventListener(type,event=>{recordLeave(event,'capture');if(type==='click')queueMicrotask(()=>recordLeave(event,'after-click'));},true);document.addEventListener(type,event=>recordLeave(event,'bubble'));}
})()`;

async function authorityUntil(check,label,timeout=15000){const end=Date.now()+timeout;while(Date.now()<end){if(check())return;await delay(40);}assert.fail('authority timeout: '+label);}
async function key(p,key,code=key,down=true,virtual=undefined,modifiers=0){await p.send('Input.dispatchKeyEvent',{type:down?'keyDown':'keyUp',key,code,windowsVirtualKeyCode:virtual,modifiers});}
async function press(p,keyName,code=keyName,virtual=undefined,modifiers=0){await key(p,keyName,code,true,virtual,modifiers);await key(p,keyName,code,false,virtual,modifiers);}
async function action(p,id){await focus(p);await click(p,id);}
async function controlClick(p,id){
 await focus(p);await p.evaluate(`document.getElementById(${JSON.stringify(id)}).scrollIntoView({block:'center',inline:'nearest'})`);
 const q=await p.evaluate(`(()=>{const e=document.getElementById(${JSON.stringify(id)}),r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,hit=document.elementFromPoint(x,y);return{x,y,available:!e.hidden&&!e.disabled&&r.width>0&&r.height>0,hit:hit===e||e.contains(hit)};})()`);
 assert.equal(q.available,true,id+' available');assert.equal(q.hit,true,id+' reachable');
 for(const type of['mousePressed','mouseReleased'])await p.send('Input.dispatchMouseEvent',{type,x:q.x,y:q.y,button:'left',clickCount:1});
}
async function fill(p,id,value){await controlClick(p,id);await press(p,'a','KeyA',65,2);await p.send('Input.insertText',{text:value});await p.until(`document.getElementById(${JSON.stringify(id)}).value===${JSON.stringify(value)}`);}
async function panel(p){await focus(p);if(await p.evaluate('document.getElementById("aster-games-overlay").classList.contains("hidden")'))await action(p,'aster-games-room');await p.until('__gp.asterGames.opened');}
async function catalog(p,mode){
 await action(p,'aster-path-all');const id='atlas-launch-'+(mode==='dual'?'shared-drive':'ai-escort');await p.until(`!!document.getElementById(${JSON.stringify(id)})&&!document.getElementById(${JSON.stringify(id)}).disabled`);await action(p,id);
 await p.until(`__gp.asterGames.opened&&!document.getElementById("aster-games-overlay").classList.contains("hidden")&&document.getElementById("aster-games-mode").value===${JSON.stringify(mode)}`,180000);
}
async function phase(expected,pages=h.pages){for(const p of pages)await p.until(`${roomExpression}?.phase===${JSON.stringify(expected)}`,25000);assert.equal(room.phase,expected);}
async function countWire(p,type){return p.evaluate(`__frontierWire.filter(m=>m.v===${JSON.stringify(ASTER_GAMES_VERSION)}&&m.type===${JSON.stringify(type)}).length`);}
async function neutralAction(p,id){
 await focus(p);for(const code of['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyS','KeyD','Space','ShiftLeft'])await key(p,code==='Space'?' ':code,code,false);
 const releasedAt=Date.now();await delay(740);await action(p,id);return{neutralWaitMs:Date.now()-releasedAt};
}
async function readyAndStart(pages){
 const waits=[];for(const p of [...pages].reverse()){await panel(p);waits.push(await neutralAction(p,'aster-games-ready'));await p.until(`${selfExpression}?.ready===true`);}
 const host=pages[0];await host.until('!document.getElementById("aster-games-start").disabled');await action(host,'aster-games-start');
 await phase('countdown',pages);const started=room.startAt;assert.ok(started>Date.now());await phase('running',pages);assert.ok(Date.now()>=started);return{waits,countdownMs:3000,startViaTrustedDom:true};
}
function startPump(){
 pumpTimer=setInterval(async()=>{if(pumping)return;pumping=true;try{
  await Promise.all(h.pages.map(p=>p.evaluate('(()=>{const g=window.__gp?.asterGames;if(!g)return;if(g.active&&!g.opened)g.step(.1);g.frame(.1);})()')));
 }catch(error){pumpErrors.push(String(error));}finally{pumping=false;}},150);
 h.report.presentationPump={intervalMs:150,method:'existing frame/step only',roomCommands:false,inputReplacement:false,authorityPoseChanges:false};
}
async function stopPump(){clearInterval(pumpTimer);await authorityUntil(()=>!pumping,'presentation pump completion',35000);}
async function sceneState(p){
 return p.evaluate(`(()=>{const g=__gp.asterGames,r=g.client.room,s=g.client.self,own=r?.actors.find(a=>a.id===(r.mode==='dual'?'team-'+s.team:'player-'+s.slot));
 const visible=o=>{if(!o)return false;for(let n=o;n;n=n.parent)if(!n.visible)return false;return true;},group=__gp.scene.getObjectByName('aster-city-games');
 const actor=a=>{const m=__gp.scene.getObjectByName('aster-actor-'+a.id);let meshes=0;m?.traverse(n=>{if(n.isMesh&&visible(n))meshes++;});return{id:a.id,visible:visible(m),meshes,poseError:m?Math.hypot(m.position.x-a.pose.x,m.position.y-a.pose.y,m.position.z-a.pose.z):null};};
 const canvas=__gp.renderer.domElement,rect=canvas.getBoundingClientRect();return{state:__gp.state,opened:g.opened,groupVisible:visible(group),ownId:own?.id,actors:r?.actors.map(actor),canvasVisible:rect.width>0&&rect.height>0&&getComputedStyle(canvas).visibility!=='hidden',hudVisible:!document.getElementById('aster-games-hud').hidden,hud:document.getElementById('aster-games-hud').textContent,courseVisible:visible(__gp.scene.getObjectByName('aster-real-road-course')),gateVisible:visible(__gp.scene.getObjectByName('aster-next-checkpoint')),targetBeaconVisible:visible(__gp.scene.getObjectByName('aster-escort-target')),routePoints:g.navInfo()?.path.length??0};})()`);
}
async function driveAndAssertActors(p){
 await panel(p);await action(p,'aster-games-drive');await p.until('__gp.state==="free"&&!__gp.asterGames.opened&&document.activeElement===__gp.renderer.domElement');
 await p.until(`(()=>{const r=${roomExpression},g=__gp.scene.getObjectByName('aster-city-games');return g?.visible&&r.actors.every(a=>!!__gp.scene.getObjectByName('aster-actor-'+a.id));})()`);
 const state=await sceneState(p);assert.equal(state.state,'free');assert.equal(state.opened,false);assert.equal(state.groupVisible,true);assert.equal(state.canvasVisible,true);assert.equal(state.hudVisible,true);assert.equal(state.courseVisible,true);assert.equal(state.gateVisible,true);assert.ok(state.routePoints>=2);
 for(const a of state.actors){assert.equal(a.visible,true,a.id+' world-visible');assert.ok(a.meshes>0,a.id+' visible vehicle mesh');assert.ok(a.poseError<2,a.id+' follows authority');}return state;
}
async function inputProbe(p,role){
 await driveAndAssertActors(p);const marker=await p.evaluate('__gp.asterGames.client.self.ack');let sample;
 try{
  await key(p,'ArrowRight','ArrowRight',true,39);await key(p,'ArrowUp','ArrowUp',true,38);
  const wanted=role==='steer'?'m.input.steer>0&&!m.input.throttle&&!m.input.brake':role==='pedals'?'m.input.steer===0&&m.input.throttle&&!m.input.brake':'m.input.steer>0&&m.input.throttle&&!m.input.brake';
  await p.until(`__frontierWire.some(m=>m.type==='input'&&m.v===${JSON.stringify(ASTER_GAMES_VERSION)}&&m.seq>${marker}&&m.role===${JSON.stringify(role)}&&m.input.active&&${wanted})`);
  sample=await p.evaluate(`__frontierWire.filter(m=>m.type==='input'&&m.v===${JSON.stringify(ASTER_GAMES_VERSION)}&&m.seq>${marker}&&m.role===${JSON.stringify(role)}&&m.input.active&&${wanted}).map(m=>({role:m.role,seq:m.seq,epoch:m.epoch,input:m.input})).at(-1)`);
  assert.ok(parseAsterGameInput(sample.input,role));const id=await p.evaluate('__gp.asterGames.client.selfId');await authorityUntil(()=>room.players.get(id)?.ack>=sample.seq,'trusted role input accepted');
 }finally{await key(p,'ArrowUp','ArrowUp',false,38);await key(p,'ArrowRight','ArrowRight',false,39);}
 await panel(p);await p.until('__frontierWire.filter(m=>m.type==="input").at(-1)?.input.active===false');return sample;
}
async function heldConfirmRejected(p,id){
 await focus(p);const type=id==='aster-games-ready'?'ready':'confirm',before=await countWire(p,type);
 try{await key(p,'ArrowUp','ArrowUp',true,38);await delay(740);await action(p,id);assert.equal(await countWire(p,type),before);assert.match(await p.evaluate('document.getElementById("aster-games-status").textContent'),/放開.*操控|放開.*按鍵/);}
 finally{await key(p,'ArrowUp','ArrowUp',false,38);}
 return{heldPhysicalKeyRejected:true,commandSentWhileHeld:false};
}
async function phonePanel(p,stage){
 await panel(p);
 for(const[width,height]of[[390,844],[844,390]]){
  await p.send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:true});
  const result=await p.evaluate(`(()=>{window.scrollTo(0,0);const overlay=document.getElementById('aster-games-overlay');const controls=[...overlay.querySelectorAll('button,input,select')].filter(e=>e.getClientRects().length&&!e.hidden).map(e=>{e.scrollIntoView({block:'center',inline:'nearest'});const r=e.getBoundingClientRect(),hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return{id:e.id,width:r.width,height:r.height,left:r.left,right:r.right,top:r.top,bottom:r.bottom,reachable:hit===e||e.contains(hit)};});return{width:innerWidth,height:innerHeight,documentWidth:document.documentElement.scrollWidth,dialogRole:overlay.getAttribute('role'),modal:overlay.getAttribute('aria-modal'),controls};})()`);
  assert.equal(result.dialogRole,'dialog');assert.equal(result.modal,'true');assert.ok(result.documentWidth<=width+1,stage+' horizontal overflow');assert.ok(result.controls.length>0);
  for(const c of result.controls){assert.ok(c.width>=44&&c.height>=44,stage+' target '+JSON.stringify(c));assert.ok(c.left>=-1&&c.right<=width+1&&c.top>=-1&&c.bottom<=height+1,stage+' inaccessible '+JSON.stringify(c));assert.equal(c.reachable,true,stage+' covered '+c.id);}
  h.report.layouts.push({stage,...result});await h.shot(p,stage+'-'+width+'x'+height+'.png');
 }
 await p.send('Emulation.setDeviceMetricsOverride',{width:1280,height:800,deviceScaleFactor:1,mobile:false});await p.evaluate('window.scrollTo(0,0)');assert.equal(await p.evaluate('innerWidth'),1280);
}
async function leave(p){
 await panel(p);await action(p,'aster-games-leave');await p.until('!__gp.asterGames.active&&!__gp.asterGames.client.room');
 const state=await p.evaluate(`(()=>{const g=__gp.scene.getObjectByName('aster-city-games');return{seatPresent:sessionStorage.getItem(${JSON.stringify(seatKey)})!==null,persistentSeat:localStorage.getItem(${JSON.stringify(seatKey)})!==null,groupVisible:!!g?.visible,vehicleChildren:g?.children.filter(n=>n.name.startsWith('aster-actor-')).length??0,route:!!g?.getObjectByName('aster-real-road-course'),protected:${protectedSave},rawUnchanged:localStorage.getItem('taipei-gp-v2')===window.__asterLegacyRaw};})()`);
 assert.equal(state.seatPresent,false);assert.equal(state.persistentSeat,false);assert.equal(state.groupVisible,false);assert.equal(state.vehicleChildren,0);assert.equal(state.route,false);assert.equal(state.protected,await p.evaluate('__frontierProtected'));assert.equal(state.rawUnchanged,true,'legacy save raw bytes unchanged');
 await action(p,'aster-games-close');await p.until('!__gp.asterGames.opened&&document.getElementById("aster-games-overlay").classList.contains("hidden")');return{seatCleared:true,actorsCleared:true,legacySaveUnchanged:true};
}
function roomCounts(){return Object.fromEntries(['service','coopService','cityRaceService','socialService','dutyService','rallyService','missionService','branchService','gamesService'].map(k=>[k,h.app[k].rooms.size]));}

try{
 await h.start(2);const[a,b]=h.pages;assert.equal(h.contexts.length,2);assert.notEqual(h.contexts[0],h.contexts[1]);
 for(const p of h.pages){await p.until('!!__gp.asterGames');await p.evaluate(`window.__asterLegacyRaw=localStorage.getItem('taipei-gp-v2');window.__asterGameDomActions=[];for(const type of['click','change'])document.addEventListener(type,e=>{const target=e.target instanceof Element?e.target.closest('button,input,select'):null,id=target?.id??'';if(/^(aster-games-|atlas-launch-|aster-path-)/.test(id))__asterGameDomActions.push({type,id,trusted:e.isTrusted,at:performance.now()});},true);`);await p.evaluate(diagnosticBootstrap);}
 startPump();

 await h.test('11 原51筆定義逐欄保持、精確追加4筆與55個DOM入口；雙控關閉重開不自動建房',async()=>{
  const{catalog:catalogControl,baseline}=await loadCedarCatalogControl(ROOT);h.report.catalogControl=baseline;
  await action(a,'aster-path-all');assert.deepEqual(await a.evaluate('[...document.querySelectorAll("#atlas-mode-list .atlas-launch")].map(e=>e.id)'),catalogControl.ATLAS_MODES.map(row=>'atlas-launch-'+row.id),'All 55 DOM IDs and their order must match the frozen 51 plus four exact goldens');
  await catalog(a,'dual');assert.match(await a.evaluate('document.getElementById("aster-games-title").textContent'),/一車雙控/);await phonePanel(a,'dual-selection');
  assert.equal(await a.evaluate('__gp.asterGames.client.room'),null);assert.equal(h.app.gamesService.rooms.size,0);assert.equal(h.app.gamesService.clients.size,0);
  await action(a,'aster-games-close');await a.until('!__gp.asterGames.opened');await catalog(a,'dual');
  for(const type of['create','join','resume','start'])assert.equal(await countWire(a,type),0);assert.equal(h.app.gamesService.rooms.size,0);return{catalogEntries:55,legacyEntries:51,cedarAdded:4,mode:'dual',reopenedWithoutAllocation:true,contexts:2};
 });

 await h.test('11 兩個獨立context由真DOM建房加房，全員需原始操控回中650ms後準備',async()=>{
  await fill(a,'aster-games-name','雙控甲');await action(a,'aster-games-create');await a.until(`${roomExpression}?.phase==='lobby'`,180000);const code=await a.evaluate(`${roomExpression}.code`);room=h.app.gamesService.rooms.get(code);assert.ok(room);assert.equal(room.mode,'dual');assert.equal(room.players.size,1);assert.equal(await a.evaluate('document.getElementById("aster-games-start").disabled'),true);
  await catalog(b,'dual');await fill(b,'aster-games-name','雙控乙');await fill(b,'aster-games-code',code);await action(b,'aster-games-join');await b.until('__gp.asterGames.active&&!__gp.asterGames.busy&&__gp.asterGames.client.status==="connected"&&__gp.asterGames.client.room?.phase==="lobby"',180000);for(const p of h.pages)await p.until(`${roomExpression}.players.length===2`);assert.equal(room.players.size,2);assert.deepEqual([...room.players.values()].map(p=>h.app.gamesService.role(room,p)),['steer','pedals']);
  const held=await heldConfirmRejected(a,'aster-games-ready');assert.equal(await a.evaluate(`${selfExpression}.ready`),false);const start=await readyAndStart(h.pages);await h.shot(a,'dual-running-panel.png');return{humans:2,actors:room.actors.map(a=>a.id),held,...start};
 });

 await h.test('11 回到3D有共享權威車實體，方向手與油煞手只送各自權限',async()=>{
  const rows=[];for(const[p,role]of[[a,'steer'],[b,'pedals']]){const scene=await driveAndAssertActors(p);assert.equal(scene.ownId,'team-0');assert.equal(scene.actors.length,1);await h.shot(p,'dual-3d-'+role+'.png');await panel(p);rows.push({role,scene,input:await inputProbe(p,role)});}return rows;
 });

 await h.test('11 明示換手phase fixture交換角色，角色確認必須由各席放開後手動按UI',async()=>{
  assert.equal(room.phase,'running');const now=Date.now(),before=[...room.players.values()].map(p=>({slot:p.slot,role:h.app.gamesService.role(room,p),epoch:p.epoch}));
  room.phase='handoff';room.pendingPhase='running';room.leg=1;room.segmentElapsed=0;room.revision++;for(const p of room.players.values()){p.epoch++;p.seq=p.ack=0;p.confirmed=p.neutral=false;p.input=idle();}for(const actor of room.actors){actor.arrived=false;actor.dwell=0;}h.app.gamesService.event(room,now,'roles',-1,1);h.app.gamesService.broadcast(room,now);
  const fixture={kind:'authority-phase-fixture',purpose:'換手UI與角色權限；不是自然駛抵換手站',poseChanged:false,checkpointChanged:false,from:'running',to:'handoff',before,after:[...room.players.values()].map(p=>({slot:p.slot,role:h.app.gamesService.role(room,p),epoch:p.epoch}))};(h.report.authorityFixtures??=[]).push(fixture);
  await phase('handoff');for(const p of h.pages){await p.until('__gp.asterGames.opened');assert.equal(await p.evaluate(`${selfExpression}.confirmed`),false);assert.match(await p.evaluate('document.getElementById("aster-games-result").textContent'),/換手/);}
  await heldConfirmRejected(a,'aster-games-confirm');await neutralAction(a,'aster-games-confirm');await a.until(`${selfExpression}.confirmed`);assert.equal(room.phase,'handoff');assert.equal(await b.evaluate(`${selfExpression}.confirmed`),false);await neutralAction(b,'aster-games-confirm');await phase('countdown');await phase('running');
  const probes=[await inputProbe(a,'pedals'),await inputProbe(b,'steer')];await h.shot(b,'dual-handoff-confirmed.png');return{fixture:fixture.kind,rolesAfter:fixture.after.map(p=>p.role),probes,manualConfirmations:2};
 });

 await h.test('11 真socket斷線保留原席15秒，UI續接不會自動恢復且全員須重新確認',async()=>{
  const selfId=await b.evaluate('__gp.asterGames.client.selfId'),previous=room.players.get(selfId),slot=previous.slot,epoch=previous.epoch,code=room.code,runId=room.runId,confirmBefore=await Promise.all(h.pages.map(p=>countWire(p,'confirm')));
  previous.client.ws.terminate();(h.report.authorityFixtures??=[]).push({kind:'transport-disconnect',purpose:'真的終止乙席loopback socket以驗證保席與手動恢復',poseChanged:false});
  await phase('paused',[a]);await b.until('__gp.asterGames.client.status==="closed"&&__gp.asterGames.client.resumable');await a.until('document.getElementById("aster-games-board").textContent.includes("斷線")');
  assert.equal(room.players.size,2);assert.equal(room.players.get(selfId).client,null);const stored=await b.evaluate(`({session:sessionStorage.getItem(${JSON.stringify(seatKey)})!==null,persistent:localStorage.getItem(${JSON.stringify(seatKey)})!==null})`);assert.deepEqual(stored,{session:true,persistent:false});
  await panel(b);await action(b,'aster-games-resume');await b.until('__gp.asterGames.client.status==="connected"');assert.equal(await b.evaluate('__gp.asterGames.client.selfId'),selfId);assert.equal(room.code,code);assert.equal(room.runId,runId);assert.equal(room.players.size,2);assert.equal(room.players.get(selfId).slot,slot);assert.equal(room.players.get(selfId).epoch,epoch+1);
  for(const p of h.pages){await p.until(`${roomExpression}.players.every(q=>q.connected)&&${roomExpression}.phase==='paused'`);assert.equal(await p.evaluate(`${selfExpression}.confirmed`),false);}
  assert.deepEqual(await Promise.all(h.pages.map(p=>countWire(p,'confirm'))),confirmBefore,'resume must not send automatic confirmation');await h.shot(a,'dual-reconnected-needs-confirm.png');
  await neutralAction(a,'aster-games-confirm');assert.equal(room.phase,'paused');await neutralAction(b,'aster-games-confirm');await phase('countdown');await phase('running');return{originalSeat:true,slot,epochIncrement:1,sessionOnlySeat:true,automaticConfirmation:false,manualConfirmations:2};
 });

 await h.test('11 離房清除client／私人席位／3D模型，全部合作room與原save乾淨',async()=>{
  const rows=[];for(const p of h.pages)rows.push(await leave(p));await authorityUntil(()=>h.app.gamesService.rooms.size===0&&h.app.gamesService.clients.size===0,'dual room and sockets cleanup');assert.ok(Object.values(roomCounts()).every(n=>n===0));return{pages:rows,roomCounts:roomCounts(),connections:0};
 });

 await h.test('12 catalog護送由單人真DOM建房，獨立NPC不占玩家席且3D目標導航與安全值可見',async()=>{
  await catalog(a,'escort');assert.equal(await a.evaluate('__gp.asterGames.client.room'),null);assert.equal(h.app.gamesService.rooms.size,0);await fill(a,'aster-games-name','護送甲');await action(a,'aster-games-create');await a.until(`${roomExpression}?.phase==='lobby'`,180000);room=h.app.gamesService.rooms.get(await a.evaluate(`${roomExpression}.code`));assert.equal(room.mode,'escort');assert.equal(room.players.size,1);assert.deepEqual(room.actors.map(a=>a.id),['target','player-0']);assert.ok(room.actors.find(a=>a.id==='target').driver);
  const started=await readyAndStart([a]),scene=await driveAndAssertActors(a);assert.equal(scene.ownId,'player-0');assert.equal(scene.actors.length,2);assert.equal(scene.targetBeaconVisible,true);assert.match(scene.hud,/安全\s*\d+/);assert.match(scene.hud,/黃色目標\s*\d+m/);
  const info=await a.evaluate(`(()=>{const r=${roomExpression},t=r.actors.find(a=>a.id==='target'),s=r.actors.find(a=>a.id==='player-0');return{humans:r.players.length,role:${selfExpression}.role,safety:r.escort.safety,targetIndependent:t.id!==s.id&&Math.hypot(t.pose.x-s.pose.x,t.pose.z-s.pose.z)>1,nearby:r.escort.nearby};})()`);assert.equal(info.humans,1);assert.equal(info.role,'escort');assert.equal(info.targetIndependent,true);assert.ok(info.safety>0&&info.safety<=100);await h.shot(a,'escort-independent-target-3d.png');const input=await inputProbe(a,'escort');return{...info,scene,input,started};
 });

 await h.test('12 完成fixture後手機直橫面板可達；桌面真下載Cedar匿名envelope並另驗舊v1真WS相容',async()=>{
  assert.equal(room.phase,'running');const target=room.actors.find(a=>a.id==='target');const fixture={kind:'authority-finish-fixture',method:'gamesService.finish',purpose:'結果面板及匿名JSON下載，非自然護送完成',reason:'complete',naturalCompletion:false,checkpointBefore:target.next,poseChanged:false};h.app.gamesService.finish(room,'complete',Date.now());(h.report.authorityFixtures??=[]).push(fixture);await phase('finished',[a]);await panel(a);assert.match(await a.evaluate('document.getElementById("aster-games-result").textContent'),/完成/);await phonePanel(a,'escort-results');
  await h.browser.send('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:h.evidence,browserContextId:h.contexts[0],eventsEnabled:true});h.browser.on('Browser.downloadWillBegin',e=>downloads.set(e.guid,e.suggestedFilename));h.browser.on('Browser.downloadProgress',e=>{if(e.state==='completed')completedDownloads.add(e.guid);});
  assert.equal(await a.evaluate('__gp.asterGames.client.cedarReplaySupported'),true,'The current server must advertise the Cedar envelope capability');const envelopeBefore=await countWire(a,'replay-envelope'),legacyBefore=await countWire(a,'replay');
  await action(a,'aster-games-download');await a.until('__gp.asterGames.client.cedarReplay&&!__gp.asterGames.client.replayBusy',30000);const filename='taipei-escort-anonymous.json';await authorityUntil(()=>[...downloads].some(([guid,name])=>name===filename&&completedDownloads.has(guid)),'native anonymous JSON download',30000);assert.ok((await readdir(h.evidence)).includes(filename));
  const raw=await readFile(path.join(h.evidence,filename),'utf8'),archive=JSON.parse(raw);assert.ok(parseCedarAsterReplay(archive,COOP_CITY_STAMP),'Strict Cedar envelope parser and server city identity');assert.equal(archive.schema,1);assert.equal(archive.version,CEDAR_ASTER_REPLAY_VERSION);assert.equal(archive.cityStamp,COOP_CITY_STAMP);assert.equal(archive.rulesVersion,ASTER_GAMES_VERSION);assert.deepEqual(archive.course,room.course);assert.deepEqual(archive,await a.evaluate('__gp.asterGames.client.cedarReplay'));assert.ok(await countWire(a,'replay-envelope')>envelopeBefore);assert.equal(await countWire(a,'replay'),legacyBefore,'The true UI download uses the negotiated envelope protocol');
  const record=archive.record;assert.ok(parseAsterGamesReplay(record));assert.equal(record.v,ASTER_GAMES_REPLAY_VERSION);assert.equal(record.mode,'escort');assert.equal(record.reason,'complete');assert.deepEqual(record.slots,[0]);assert.ok(record.frames.length>1);assert.ok(record.frames.every(f=>f.actors.length===2&&f.actors.some(a=>a.id==='target')));assert.ok(record.events.some(e=>e.kind==='start'));assert.ok(record.events.some(e=>e.kind==='finish'));
  // Explicit compatibility fixture: exercise the retained original client API
  // over the real local WS, without labelling it as a user download gesture.
  const legacy=await a.evaluate('__gp.asterGames.client.downloadReplay()');assert.ok(parseAsterGamesReplay(legacy));assert.equal(legacy.v,ASTER_GAMES_REPLAY_VERSION);assert.deepEqual(legacy,record,'The original v1 protocol returns exactly the envelope record');assert.deepEqual(legacy,await a.evaluate('__gp.asterGames.client.replay'));assert.equal(await a.evaluate('__gp.asterGames.client.replayBusy'),false);assert.ok(await countWire(a,'replay')>legacyBefore);
  for(const source of[raw,JSON.stringify(legacy)]){for(const text of[room.code,room.runId,...[...room.players.values()].flatMap(p=>[p.id,p.name,p.token])])assert.equal(source.includes(text),false,'Both formats exclude room / personal / private seat values');for(const field of['"token"','"selfId"','"name"','"code"','"endpoint"'])assert.equal(source.includes(field),false,'Both anonymous formats exclude '+field);}
  const compatibility={kind:'legacy-v1-api-compatibility',method:'AsterGamesClient.downloadReplay()',protocol:'replay/replay-part',realLoopbackWebSocket:true,trustedDomFlow:false,version:legacy.v,bytes:Buffer.byteLength(JSON.stringify(legacy)),recordEqualsEnvelope:true};(h.report.compatibilityFixtures??=[]).push(compatibility);
  assert.match(await a.evaluate('document.getElementById("aster-games-status").textContent'),/下載/);await h.shot(a,'escort-results-desktop-after-phone.png');h.report.downloadEvidence={filename,bytes:Buffer.byteLength(raw),format:archive.version,mapVerified:true,frames:record.frames.length,events:record.events.length,anonymous:true,nativeDownloadCompleted:true,nativeUiProtocol:'replay-envelope',legacyCompatibility:compatibility,finishFixture:true};return h.report.downloadEvidence;
 });

 await h.test('兩玩法所有房間動作有trusted DOM事件，離房後無room／例外且原save不變',async()=>{
  await leave(a);await authorityUntil(()=>h.app.gamesService.rooms.size===0&&h.app.gamesService.clients.size===0,'all game rooms and sockets cleanup');const rows=[];
  for(const p of h.pages){const row=await p.evaluate(`(()=>{const wire=__frontierWire.filter(m=>m.v===${JSON.stringify(ASTER_GAMES_VERSION)});return{actions:__asterGameDomActions,commandCounts:wire.reduce((counts,m)=>(counts[m.type]=(counts[m.type]??0)+1,counts),{}),inputs:wire.filter(m=>m.type==='input').map(m=>({role:m.role,input:m.input})),protected:${protectedSave},rawUnchanged:localStorage.getItem('taipei-gp-v2')===__asterLegacyRaw,seatPresent:sessionStorage.getItem(${JSON.stringify(seatKey)})!==null,dom:{panelHidden:document.getElementById('aster-games-overlay').classList.contains('hidden'),hudHidden:document.getElementById('aster-games-hud').hidden}};})()`);
   assert.ok(row.actions.length>10);assert.ok(row.actions.every(e=>e.trusted),'all observed catalog and game control events trusted');assert.equal(row.rawUnchanged,true);assert.equal(row.seatPresent,false);assert.deepEqual(row.dom,{panelHidden:true,hudHidden:true});assert.equal(row.protected,await p.evaluate('__frontierProtected'));for(const input of row.inputs)assert.ok(parseAsterGameInput(input.input,input.role));delete row.inputs;delete row.protected;rows.push(row);
  }
  for(const type of['create','join','ready','start','confirm','resume','leave','replay','replay-envelope'])assert.ok(rows.some(r=>r.commandCounts[type]>0),'real loopback '+type);assert.ok(h.report.compatibilityFixtures?.some(f=>f.kind==='legacy-v1-api-compatibility'&&f.realLoopbackWebSocket&&!f.trustedDomFlow),'Legacy v1 replay is separately disclosed as an API compatibility fixture');
  const expected=[['aster-games-create','create'],['aster-games-join','join'],['aster-games-ready','ready'],['aster-games-start','start'],['aster-games-confirm','confirm'],['aster-games-resume','resume'],['aster-games-leave','leave'],['aster-games-download','replay-envelope']];for(const[id,type]of expected)assert.ok(rows.some(r=>r.commandCounts[type]>0&&r.actions.some(e=>e.id===id&&e.type==='click'&&e.trusted)),id+' trusted action and wire evidence');
  assert.deepEqual(pumpErrors,[]);assert.deepEqual(h.report.exceptions,[]);assert.deepEqual(h.report.externalRequests,[]);assert.ok(Object.values(roomCounts()).every(n=>n===0));h.report.domAndWireEvidence=rows;h.report.roomsBeforeShutdown=roomCounts();return{pages:rows.map(r=>({trustedActions:r.actions.length,commandCounts:r.commandCounts,legacySaveUnchanged:r.rawUnchanged})),roomCounts:roomCounts(),exceptions:0,externalRequests:0};
 });
}catch(error){
 fatal=error;h.report.failureState=await Promise.all(h.pages.map(p=>p.evaluate(`(()=>{const g=window.__gp?.asterGames,c=g?.client,r=c?.room,seen=Number(c?.lastAt),box=e=>{const b=e.getBoundingClientRect();return{x:b.x,y:b.y,width:b.width,height:b.height,left:b.left,top:b.top,right:b.right,bottom:b.bottom};},actions=window.__asterGameDomActions??[],trustedCounts=actions.reduce((counts,e)=>{const key=e.type+':'+e.id;if(!counts[key])counts[key]={trusted:0,untrusted:0};counts[key][e.trusted?'trusted':'untrusted']++;return counts;},{});return{state:window.__gp?.state,focus:{tag:document.activeElement?.tagName,id:document.activeElement?.id,text:document.activeElement?.textContent?.slice(0,80),canvasInert:!!window.__gp?.renderer.domElement.closest('[inert]'),canvasTab:window.__gp?.renderer.domElement.tabIndex,top:document.querySelector('[data-harbor-modal-top]')?.id},status:c?.status,phase:r?.phase,mode:r?.mode,revision:r?.revision,epoch:c?.self?.epoch,opened:g?.opened,active:g?.active,visibility:document.visibilityState,focused:document.hasFocus(),snapshotAgeMs:Number.isFinite(seen)&&seen>0?Math.max(0,Date.now()-seen):null,serverSnapshotAgeMs:Number.isFinite(r?.serverTime)?Date.now()-r.serverTime:null,socketReadyState:c?.socket?.readyState??null,socketBufferedAmount:c?.socket?.bufferedAmount??null,self:c?.self?{slot:c.self.slot,role:c.self.role,confirmed:c.self.confirmed,ready:c.self.ready}:null,statusText:document.getElementById('aster-games-status')?.textContent,resultText:document.getElementById('aster-games-result')?.textContent,wire:window.__frontierWire?.slice(-12).map(m=>({type:m.type,role:m.role,input:m.input})),trustedDomCounts:trustedCounts,diagnostics:window.__asterGameDiag??null,controls:[...document.querySelectorAll('#aster-games-overlay button')].map(e=>({id:e.id,disabled:e.disabled,hidden:e.hidden,box:box(e)}))};})()`).catch(e=>({inspectionError:String(e)}))));if(h.app)h.report.roomsAtFailure=roomCounts();
}finally{
 try{await stopPump();}catch(error){fatal??=error;}h.report.presentationPumpErrors=pumpErrors;await h.finish(fatal);
}
