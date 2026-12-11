// One lobby only. Observes the real client; never replaces clocks, input or guards.
import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import {FrontierBrowserHarness,click,focus,set} from './frontier-browser-harness.mjs';
process.env.GP_MULTIPLAYER_CDP_PORT??='9338';
const h=new FrontierBrowserHarness('dawn-games-stale-diagnostic',new URL(import.meta.url),['src/main.ts','src/dawn-games-ui.ts','src/dawn-games-client.ts','src/dawn-lazy-games.ts','server/dawn-game-service.mjs'],{server:{autoTick:true,prewarmCityRace:true},beforeNavigate:instrument});
let fatal,timer,pumping=false;
const seen=[];
async function instrument(p,index){
 p.on('Network.webSocketFrameReceived',e=>{try{const m=JSON.parse(e.response.payloadData);if(['room','welcome','hello'].includes(m.type)){seen.push({page:index+1,at:Date.now(),kind:m.type,serverTime:m.room?.serverTime??null,phase:m.room?.phase??null});if(seen.length>400)seen.shift();}}catch{}});
 p.on('Network.webSocketClosed',()=>seen.push({page:index+1,at:Date.now(),kind:'closed'}));
 await p.send('Page.addScriptToEvaluateOnNewDocument',{source:`(()=>{window.__dawnStaleRows=[];window.__dawnLongTasks=[];window.__dawnSample=kind=>{const g=window.__gp?.dawnBall,c=g?.client;if(!c?.room)return;const now=Date.now(),row={kind,now,perf:performance.now(),lastRoom:c.lastRoom,age:now-c.lastRoom,roomServerTime:c.room.serverTime,status:c.status,message:c.message,busy:g.busy,active:g.active,opened:g.opened,phase:c.room.phase};__dawnStaleRows.push(row);if(__dawnStaleRows.length>400)__dawnStaleRows.shift();};setInterval(()=>__dawnSample('timer'),100);try{new PerformanceObserver(list=>{for(const e of list.getEntries()){__dawnLongTasks.push({start:e.startTime,duration:e.duration});if(__dawnLongTasks.length>80)__dawnLongTasks.shift();}}).observe({entryTypes:['longtask']});}catch{}new MutationObserver(rows=>{if(rows.some(r=>r.target.id==='dawn-ball-status'))__dawnSample('status-dom');}).observe(document,{subtree:true,childList:true});})()`});
}
async function action(p,id){await focus(p);await click(p,id);}
async function catalog(p){await action(p,'aster-path-all');await action(p,'atlas-launch-dawn-ball');await p.until('__gp.dawnBall.opened',180000);}
try{
 await h.start(2);
 timer=setInterval(async()=>{if(pumping)return;pumping=true;try{await Promise.all(h.pages.map(p=>p.evaluate(`(()=>{const g=__gp.dawnBall;if(!g)return;__dawnSample('pump-before');if(g.active&&!g.opened)g.step(.1);g.frame(.1);__dawnSample('pump-after');})()`)));}catch(error){(h.report.pumpErrors??=[]).push(String(error));}finally{pumping=false;}},150);
 await h.test('只讀定位單球大廳快照停更與進場長task',async()=>{const[a,b]=h.pages;await catalog(a);await set(a,'dawn-ball-name','診斷甲');await action(a,'dawn-ball-create');await a.until('__gp.dawnBall.client?.room?.phase==="lobby"',180000);const code=await a.evaluate('__gp.dawnBall.client.room.code');await catalog(b);await set(b,'dawn-ball-name','診斷乙');await set(b,'dawn-ball-code',code);await action(b,'dawn-ball-join');await b.until('__gp.dawnBall.client?.room?.phase==="lobby"',180000);await delay(2500);for(const p of h.pages)await p.evaluate('__dawnSample("final")');const end=await Promise.all(h.pages.map(p=>p.evaluate('({rows:__dawnStaleRows,longTasks:__dawnLongTasks,timeOrigin:performance.timeOrigin})')));h.report.observations=end;const service=h.app.dawnBallService,r=service.rooms.get(code);h.report.authority={phase:r.phase,now:Date.now(),lastBroadcast:r.lastBroadcast,players:[...r.players.values()].map(p=>({slot:p.slot,connected:!!p.client,disconnectedAt:p.disconnectedAt}))};for(const row of end)assert.equal(row.rows.at(-1).status,'connected');return{pages:2,readOnlyClientProbes:true};});
}catch(error){fatal=error;h.report.observations=await Promise.all(h.pages.map(async p=>{try{return await p.evaluate('({rows:__dawnStaleRows,longTasks:__dawnLongTasks,timeOrigin:performance.timeOrigin})');}catch(e){return{error:String(e)};}}));}
finally{clearInterval(timer);for(let i=0;i<100&&pumping;i++)await delay(50);h.report.socketDiagnostics=seen;await h.finish(fatal);}
