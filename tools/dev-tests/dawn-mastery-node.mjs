// Rex <game88521@gmail.com>. Live Cedar authorities and controls; no pose/score/finish writes in natural runs.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {pureUrl,pureSource,moduleUrl} from './pure-module-loader.mjs';
import {dawnDom} from './dawn-dom-fixture.mjs';
import {CedarDualPractice} from '../../src/cedar-dual-practice.ts';
import {CedarRidesLocal} from '../../src/cedar-rides-local.ts';
import {realCityWorld} from '../../server/summit-city-race-service.mjs';
import {CtfRoadDriver} from '../../shared/orbit-ctf-driver.mjs';
import {parseCedarRideState,CEDAR_RIDES_VERSION} from '../../shared/cedar-rides.ts';
import {parseCedarRidesRoom} from '../../shared/cedar-rides-wire.ts';
const root=fileURLToPath(new URL('../../',import.meta.url)),M=await import(await pureUrl(root,'dawn-mastery.ts')),cases=[];
const files=['src/dawn-mastery.ts','src/dawn-mastery-ui.ts','src/dawn-mastery.css'];
const hashes=async()=>Object.fromEntries(await Promise.all(files.map(async f=>[f,createHash('sha256').update(await readFile(new URL('../../'+f,import.meta.url))).digest('hex')])));
const report={author:'Rex <game88521@gmail.com>',sourceHashes:await hashes(),cases,networkRequested:false,browserUsed:false,naturalPoseWrites:0,naturalScoreWrites:0,naturalFinishWrites:0,limitations:['DOM替身不代表Safari實際版面/VoiceOver。','真人合作徽章predicate用明示合法結算fixture；自然完整路線由本機單人Cedar authority/FreeCar與控制器驗證，沒有宣稱外網真人完成。']};
const test=async(name,fn)=>{try{cases.push({name,status:'PASS',details:await fn()});}catch(e){cases.push({name,status:'FAIL',error:String(e.stack).replace(/data:text\/javascript;base64,[A-Za-z0-9+/=]+/g,'[real product module]').slice(0,5000)});}console.log(JSON.stringify(cases.at(-1)));};
class Storage{data=new Map([['taipei-gp-v2','protected-wallet-and-main'],['private-seat','protected-token']]);writes=[];deny=false;getItem(k){return this.data.get(k)??null;}setItem(k,v){if(this.deny)throw Error('quota fixture');this.data.set(k,String(v));this.writes.push(k);}}
const storage=new Storage(),mastery=new M.DawnMastery({storage,canWrite:()=>true,now:()=>1700000000000});
const world=realCityWorld(),options={roads:world.roads,collider:()=>world.collider,surfaceAt:world.surfaceAt,spec:world.spec('sedan')},neutral={steer:0,throttle:false,brake:false,active:true};
const prepare=(p,observe)=>{for(let i=0;i<42;i++){p.advance(1/60,neutral);observe();}assert.equal(p.confirm(),true);for(let i=0;i<182;i++){p.advance(1/60,neutral);observe();}assert.equal(p.phase,'running');};
for(const lesson of ['slow','handoff','route'])for(const role of ['steer','pedals'])await test('9 自然真道路 '+lesson+'／'+role+' 完成後授予，結果去重且重載保留',()=>{
 const p=new CedarDualPractice(options);p.start({lesson,role});const observe=()=>mastery.observeDual(p.snapshot(),p);observe();prepare(p,observe);let driver=new CtfRoadDriver('casual'),epoch=p.epoch;
 for(let tick=0;tick<22000&&p.phase!=='finished';tick++){
  if(p.epoch!==epoch){epoch=p.epoch;driver=new CtfRoadDriver('casual');}
  const stop=lesson!=='slow'&&p.leg===0?p.course.station:p.course.gates.length-1,drive=p.phase==='running'?driver.input(p.car,p.course.gates[stop],world.roads,tick*1000/60):neutral;
  p.advance(1/60,p.phase==='running'?{steer:p.role==='steer'?drive.steer:0,throttle:p.role==='pedals'&&drive.throttle,brake:p.role==='pedals'&&drive.brake,active:true}:neutral);observe();if(p.phase==='handoff')p.confirm();
 }
 assert.equal(p.reason,'complete');const data=mastery.store.snapshot;assert.ok(data.awards.some(a=>a.id===role+'-'+lesson&&a.category==='practice'));const before=storage.writes.length;for(let i=0;i<40;i++)observe();assert.equal(storage.writes.length,before);const reloaded=new M.DawnMasteryStore({storage,canWrite:()=>true});assert.deepEqual(reloaded.snapshot,data);reloaded.dispose();const details={distance:p.distance,elapsedMs:p.elapsedMs,sourceVersion:p.v,earned:data.awards.map(a=>a.id),writes:before};p.dispose();return details;
});
let rideFinal,rideMap,ridePose;
await test('9 自然真共乘四組全送達，本機一單／兩單徽章；不冒充真人全隊徽章',()=>{
 const p=new CedarRidesLocal(options),context={source:'live-local',category:'practice',sessionKey:p,selfSlot:0},observe=()=>mastery.observeRides(p.snapshot(),context);observe();p.preview('ride-0');p.acceptPreview();prepare(p,observe);let driver=new CtfRoadDriver('casual'),task='';
 for(let tick=0;tick<24000&&p.phase!=='finished';tick++){
  const s=p.dispatch.state,v=s.vehicles[0];for(const r of s.requests)if(r.status==='waiting')try{p.preview(r.id);p.acceptPreview();}catch{/* Product rejects capacity/detour conflicts. */}
  const next=v.plan[0]??'';if(next!==task){task=next;driver=new CtfRoadDriver('casual');}let input=neutral;
  if(p.phase==='running'&&task){const r=s.requests.find(r=>task.startsWith(r.id+':')),goal=p.dispatch.map.stops.find(stop=>stop.id===(task.endsWith(':pickup')?r.from:r.to)),d=driver.input(p.car,goal,world.roads,tick*1000/60);input={steer:d.steer,throttle:d.throttle,brake:d.brake,active:true};}
  p.advance(1/60,input);observe();
 }
 assert.equal(p.reason,'complete');assert.equal(p.dispatch.state.requests.filter(r=>r.status==='delivered').length,4);rideFinal=p.dispatch.snapshot();rideMap=p.dispatch.map;ridePose=p.snapshot().pose;
 const data=mastery.store.snapshot;assert.ok(data.awards.some(a=>a.id==='dispatch-first'&&a.category==='practice'));assert.ok(data.awards.some(a=>a.id==='dispatch-pair'&&a.category==='practice'));assert.equal(data.awards.some(a=>a.id==='dispatch-team'&&a.category==='practice'),false);const count=storage.writes.length;for(let i=0;i<30;i++)observe();assert.equal(storage.writes.length,count);p.dispose();return{delivered:4,elapsedMs:rideFinal.elapsedMs,practiceBadges:2,humanBadge:false};
});
function humanRoom(finished=false){
 const source=new CedarRidesLocal(options),state=finished?structuredClone(rideFinal):source.dispatch.snapshot();source.dispose();state.vehicles=[0,1].map(slot=>({slot,plan:[],dwellMs:0,onboard:0,delivered:0,points:0}));
 if(finished){state.requests.forEach((r,i)=>r.owner=i<2?0:1);for(const v of state.vehicles){const own=state.requests.filter(r=>r.owner===v.slot&&r.status==='delivered');v.delivered=own.length;v.points=own.reduce((n,r)=>n+r.points,0);}}
 assert.ok(parseCedarRideState(state));const players=[0,1].map(slot=>({id:String(slot+1).repeat(20),slot,name:'Driver'+slot,connected:true,ready:true,confirmed:true,neutral:true,epoch:1,ack:1,expiresAt:null}));
 const room={v:CEDAR_RIDES_VERSION,mode:'coop-rides',code:'ABCDEF',runId:'a'.repeat(24),hostId:players[0].id,revision:1,phase:finished?'finished':'running',reason:finished?'complete':'',serverTime:1000+state.elapsedMs,startAt:1000,endsAt:361000,pauseUntil:null,course:rideMap.course,stops:rideMap.stops,players,actors:players.map(p=>({id:'player-'+p.slot,slot:p.slot,pose:ridePose})),dispatch:state};assert.ok(parseCedarRidesRoom(room));return room;
}
await test('9 明示真人合法結算fixture分類獨立、本人兩單＋全隊四單，去重及匿名回放拒絕',()=>{
 const context={source:'live-server',category:'human',sessionKey:'a'.repeat(24),selfSlot:0};assert.equal(mastery.observeRides(humanRoom(),context).state,'tracking');const result=mastery.observeRides(humanRoom(true),context);assert.equal(result.state,'awarded');assert.deepEqual(result.badges,['dispatch-first','dispatch-pair','dispatch-team']);const count=storage.writes.length;mastery.observeRides(humanRoom(true),context);assert.equal(storage.writes.length,count);
 const replay={v:'cedar-rides-replay-v1',mode:'coop-rides',course:rideMap.course,stops:rideMap.stops,reason:'complete',dispatch:rideFinal,frames:[]};assert.equal(mastery.observeRides(replay,{...context,sessionKey:'b'.repeat(24)}).state,'unjudged');assert.equal(storage.writes.length,count);assert.equal(mastery.observeRides(humanRoom(true),{...context,category:'mixed-ai'}).state,'unjudged');assert.equal(storage.writes.length,count);return{humanBadges:3,practiceSeparate:true,replayRejected:true,mixedAiUnjudged:true};
});
await test('9 取消／rewind／只收到finished／未知版本及假source皆不授予',()=>{
 const freshStorage=new Storage(),fresh=new M.DawnMastery({storage:freshStorage,canWrite:()=>true}),p=new CedarDualPractice(options);p.start({lesson:'slow',role:'steer'});fresh.observeDual(p.snapshot(),p);prepare(p,()=>fresh.observeDual(p.snapshot(),p));p.advance(.1,{...neutral,steer:.1});fresh.observeDual(p.snapshot(),p);fresh.invalidate(p);assert.equal(fresh.observeDual(p.snapshot(),p).state,'incomplete');
 const final=humanRoom(true),ctx={source:'live-server',category:'human',sessionKey:final.runId,selfSlot:0};assert.equal(fresh.observeRides(final,ctx).state,'unjudged');fresh.observeRides(humanRoom(),ctx);const rewind=humanRoom();rewind.dispatch.revision=2;fresh.observeRides(rewind,ctx);rewind.dispatch.revision=1;assert.equal(fresh.observeRides(rewind,ctx).state,'incomplete');assert.equal(fresh.observeRides(final,ctx).state,'incomplete');
 assert.equal(fresh.observeDual({...p.snapshot(),v:'future-v2'},p).state,'unjudged');assert.equal(fresh.observeDual(p.snapshot(),{}).state,'unjudged');assert.equal(freshStorage.writes.length,0);p.dispose();fresh.dispose();return{writes:0};
});
await test('9 writer/CAS/跨頁事件、損壞/未知舊版/容量/配額/重載皆保護原文及其他存檔',()=>{
 for(const raw of ['{broken',JSON.stringify({v:0}),JSON.stringify({v:2}),JSON.stringify({v:1,revision:0,pinned:null,awards:[],results:[],wallet:999}),'x'.repeat(48001)]){const s=new Storage();s.data.set(M.DAWN_MASTERY_KEY,raw);const store=new M.DawnMasteryStore({storage:s,canWrite:()=>true});assert.equal(store.blocked,true);assert.equal(store.pin('steer-slow'),false);assert.equal(s.getItem(M.DAWN_MASTERY_KEY),raw);assert.equal(s.writes.length,0);store.dispose();}
 const s=new Storage(),a=new M.DawnMasteryStore({storage:s,canWrite:()=>true}),b=new M.DawnMasteryStore({storage:s,canWrite:()=>true});assert.equal(a.pin('steer-route'),true);const raw=s.getItem(M.DAWN_MASTERY_KEY);assert.equal(b.pin('pedals-route'),false);assert.equal(b.blocked,true);assert.equal(s.getItem(M.DAWN_MASTERY_KEY),raw);const reload=new M.DawnMasteryStore({storage:s,canWrite:()=>true});assert.equal(reload.snapshot.pinned,'steer-route');
 const events=new EventTarget(),eventStore=new M.DawnMasteryStore({storage:s,canWrite:()=>true,events});s.data.set(M.DAWN_MASTERY_KEY,JSON.stringify({v:1,revision:9,pinned:null,awards:[],results:[]}));const event=new Event('storage');Object.defineProperty(event,'key',{value:M.DAWN_MASTERY_KEY});events.dispatchEvent(event);assert.equal(eventStore.blocked,true);
 const denied=new Storage(),guard=new M.DawnMasteryStore({storage:denied,canWrite:()=>false});assert.equal(guard.pin('steer-slow'),false);assert.equal(denied.writes.length,0);const quota=new M.DawnMasteryStore({storage:denied,canWrite:()=>true});denied.deny=true;assert.equal(quota.pin('steer-slow'),false);assert.equal(quota.blocked,true);assert.equal(denied.getItem('taipei-gp-v2'),'protected-wallet-and-main');for(const x of [a,b,reload,eventStore,guard,quota])x.dispose();return{foreignMainPreserved:true,privateSeatPreserved:true,casRejected:true};
});
await test('9 三角色UI有下一課題／釘選／分類，按鈕只選入口，取消pin與焦點不開房',async()=>{
 const dom=dawnDom(),prior=globalThis.document;globalThis.document=dom.document;
 try{const source=(await pureSource(root,'dawn-mastery-ui.ts')).replace(/^import\s*['"][^'"]+\.css['"];?\s*/gm,''),{mountDawnMastery}=await import(moduleUrl(source)),s=new Storage(),m=new M.DawnMastery({storage:s,canWrite:()=>true}),calls=[],ui=mountDawnMastery(document.body,m,{openDual:(...args)=>calls.push(['dual',...args]),openRides:c=>calls.push(['rides',c])});
  assert.equal(ui.panel.querySelectorAll('article').length,3);assert.equal(ui.panel.querySelectorAll('li').length,9);assert.equal(calls.length,0);const pin=ui.panel.querySelector('[data-mastery-pin=steer]');pin.focus();pin.onclick();assert.equal(m.store.snapshot.pinned,'steer-slow');assert.equal(document.activeElement,pin);pin.onclick();assert.equal(m.store.snapshot.pinned,null);ui.panel.querySelector('[data-mastery-go=steer]').onclick();assert.deepEqual(calls,[['dual','slow','steer']]);const select=ui.panel.querySelector('select');select.value='human';select.onchange();assert.equal(ui.panel.querySelector('[data-mastery-go=steer]').disabled,true);ui.panel.querySelector('[data-mastery-go=dispatch]').onclick();assert.deepEqual(calls.at(-1),['rides','human']);select.value='mixed-ai';select.onchange();assert.ok(ui.panel.querySelectorAll('[data-mastery-go]').every(b=>b.disabled));assert.match(ui.panel.textContent,/尚未判定/);ui.dispose();m.dispose();return{cards:3,milestones:9,automaticStarts:0};
 }finally{if(prior===undefined)delete globalThis.document;else globalThis.document=prior;}
});
assert.equal(storage.getItem('taipei-gp-v2'),'protected-wallet-and-main');assert.equal(storage.getItem('private-seat'),'protected-token');assert.ok(storage.writes.every(k=>k===M.DAWN_MASTERY_KEY));report.finalAwards=mastery.store.snapshot.awards;report.sourceUnchanged=JSON.stringify(report.sourceHashes)===JSON.stringify(await hashes());report.status=cases.every(c=>c.status==='PASS')&&report.sourceUnchanged?'PASS':'FAIL';const output=new URL(`dawn-mastery-${Date.now()}.json`,import.meta.url);await writeFile(output,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({status:report.status,cases:cases.length,output:fileURLToPath(output)}));if(report.status!=='PASS')process.exitCode=1;mastery.dispose();
