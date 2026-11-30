// Rex <game88521@gmail.com>. Loopback authority, real city AI and explicit isolated scoring fixtures.
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {setImmediate as yieldIO} from 'node:timers/promises';
import {createMultiplayerServer} from '../../server/index.mjs';
import {CityReplayRecorder} from '../../server/frontier-city-replay-service.mjs';
import {stepCtf,dropCtf,resetCtf} from '../../server/lantern-ctf-service.mjs';
import {stepControl} from '../../server/prism-control-service.mjs';
import {parseCityReplay,cityReplayFrameAt} from '../../shared/frontier-city-replay.ts';
import {SOCIAL_VERSION,parseSocialRoom,parseSocialWatch} from '../../shared/expedition-social.ts';
import {CTF_VERSION} from '../../shared/lantern-ctf.ts';
import {CTF_PRACTICE_VERSION,CONTROL_VERSION,CTF_REPLAY_VERSION,parseControlState,parseCtfPractice} from '../../shared/prism-city-modes.ts';
import {WireClient,ORIGIN,settle} from './multiplayer-test-helpers.mjs';
import {startAudit,finishAudit} from './summit-workshop-audit.mjs';
import {pureUrl} from './pure-module-loader.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),evidence=path.join(root,'tools/dev-tests',`prism-city-modes-evidence-${Date.now()}`);await mkdir(evidence);
const sources=['server/expedition-social-service.mjs','server/lantern-ctf-service.mjs','server/prism-ctf-practice.mjs','server/prism-control-service.mjs','server/frontier-city-replay-service.mjs','shared/frontier-city-replay.ts','shared/expedition-social.ts','shared/prism-city-modes.ts','src/expedition-social-client.ts','src/expedition-social-history.ts','src/frontier-city-replay-ui.ts','src/prism-control-visual.ts','src/car.ts','src/track.ts','src/rivals.ts','src/pitlane.ts'];
const report={status:'FAIL',localOnly:true,externalRequests:0,realLoopbackWebSocket:true,realFreeCar:true,trueCollider:true,evidence,cases:[],...await startAudit(root,new URL(import.meta.url),sources),limitations:['Control and flag scoring assertions explicitly use isolated pose/time/contact fixtures; they do not represent a human completed match.','The AI driving case uses actual production bot controls and real city collision physics without repositioning after spawn; simulated movement is not device FPS, phone balancing or public host capacity evidence.']};
let now=1_000_000,app,svc,url,peers=[];
const caps={ctfVersion:CTF_VERSION,ctfPracticeVersion:CTF_PRACTICE_VERSION,controlVersion:CONTROL_VERSION};
async function until(fn){const end=performance.now()+4000;while(!fn()&&performance.now()<end)await yieldIO();assert.ok(fn(),'loopback condition');}
async function wire(){const c=await new WireClient(url).open();peers.push(c);const h=await c.until(m=>m.type==='hello');assert.equal(h.capabilities.controlVersion,CONTROL_VERSION);assert.equal(h.capabilities.ctfPracticeVersion,CTF_PRACTICE_VERSION);assert.equal(h.capabilities.ctfReplayVersion,CTF_REPLAY_VERSION);return c;}
async function send(c,type,fields={},expected='room'){
 const mark=c.mark(),connection=[...svc.clients].find(s=>s.ws._socket?.remotePort===c.ws._socket?.localPort),count=connection?.count,window=connection?.window;c.send({type,...fields});
 if(connection)await until(()=>!svc.clients.has(connection)||connection.window!==window||connection.count>count);
 // Authority fixtures can leave an older room broadcast in flight. Require the response to this consumed command.
 return c.until(m=>m.type===expected&&(expected!=='room'||JSON.stringify(m.room)===JSON.stringify(svc.snapshot(svc.rooms.get(m.room.code),now))),mark);
}
async function create(mode='ctf',lesson){const c=await wire(),welcome=await send(c,'create',{v:SOCIAL_VERSION,name:'測試房主',vehicle:'sedan',mode,weather:'dry',...caps,...lesson?{practice:{lesson}}:{}},'welcome'),r=svc.rooms.get(welcome.room.code);assert.ok(parseSocialRoom(welcome.room),JSON.stringify(welcome.room));return{r,entries:[{c,welcome,p:r.players.get(welcome.selfId)}]};}
async function join(q,extra={}){const c=await wire(),welcome=await send(c,'join',{v:SOCIAL_VERSION,name:'測試隊員',vehicle:'sedan',code:q.r.code,...caps,...extra},'welcome');const e={c,welcome,p:q.r.players.get(welcome.selfId)};q.entries.push(e);return e;}
async function start(q){for(const e of q.entries)await send(e.c,'ready',{revision:q.r.revision,ready:true});await send(q.entries[0].c,'start',{revision:q.r.revision});assert.equal(q.r.phase,'countdown');now=q.r.startAt;svc.tick(now);assert.equal(q.r.phase,'running');assert.ok(parseSocialRoom(svc.snapshot(q.r,now)));}
async function closeConsumed(c){
 const connection=[...svc.clients].find(s=>s.ws._socket?.remotePort===c.ws._socket?.localPort),player=connection?.player;
 await c.close();
 // A client close event can precede the server's drop callback. Freeze fixture time until that callback consumes it.
 if(connection)await until(()=>!svc.clients.has(connection)&&player?.client!==connection);
}
async function clean(){for(const c of peers.splice(0))await closeConsumed(c);await until(()=>!svc||svc.clients.size===0);now+=16000;svc?.tick(now);await settle();assert.equal(svc?.rooms.size??0,0);}
async function test(name,fn){try{await clean();report.cases.push({name,status:'PASS',details:await fn()});}catch(e){report.cases.push({name,status:'FAIL',error:String(e.stack).slice(0,7000)});}console.log(JSON.stringify(report.cases.at(-1)));}
const place=(p,g)=>{p.car.place(g.x,g.z,g.h??0,g.y);p.car.y=g.y;p.car.vx=p.car.vz=0;};
function away(r){for(const p of r.players.values())place(p,{x:2000+p.slot*20,y:0,z:2000});}
try{
 app=createMultiplayerServer({autoTick:false,prewarmCityRace:false,allowedOrigins:[ORIGIN],now:()=>now,socialOptions:{maxRooms:8,maxClients:32}});svc=app.socialService;await new Promise(resolve=>app.httpServer.listen(0,'127.0.0.1',resolve));url=`ws://127.0.0.1:${app.httpServer.address().port}/city-social`;
 await test('9 權威旗幟事件精確落幀、匿名性、插值及舊檔相容',async()=>{
  const q=await create();for(let i=1;i<4;i++)await join(q);await start(q);const r=q.r,p=q.entries[0].p;away(r);r.recorder=new CityReplayRecorder({source:'social',mode:'ctf'});svc.record(r,now);const t0=now;
  const event=(...args)=>r.recorder.event(...args);place(p,r.ctf.bases.blue);now+=17;stepCtf(r,[],now,()=>{},event);svc.record(r,now);assert.equal(r.ctf.flags[1].carrierSlot,p.slot);
  now+=17;p.car.x+=1;svc.record(r,now);dropCtf(r,p,now);svc.record(r,now);assert.equal(r.ctf.flags[1].state,'dropped');
  now+=2001;place(q.entries[1].p,r.ctf.flags[1]);stepCtf(r,[],now,()=>{},event);svc.record(r,now);assert.equal(r.ctf.flags[1].state,'home');
  away(r);place(p,r.ctf.bases.blue);now+=2001;stepCtf(r,[],now,()=>{},event);svc.record(r,now);now+=17;dropCtf(r,p,now);svc.record(r,now);away(r);now+=15001;stepCtf(r,[],now,()=>{},event);svc.record(r,now);assert.equal(r.ctf.flags[1].state,'home');
  now+=2001;place(p,r.ctf.bases.blue);stepCtf(r,[],now,()=>{},event);svc.record(r,now);now+=17;place(p,r.ctf.bases.red);stepCtf(r,[],now,()=>{},event);svc.record(r,now);assert.equal(r.ctf.scores.red,1);
  now+=1;svc.record(r,now);const descriptor=r.recorder.finish(now,'stopped');assert.equal(descriptor.ready,true);const data=JSON.parse(r.recorder.text);assert.ok(parseCityReplay(data));for(const detail of['ctf-pickup','ctf-drop','ctf-return','ctf-auto-return','ctf-score'])assert.ok(data.events.some(e=>e.detail===detail),detail);assert.equal(cityReplayFrameAt(data,16).ctf.flags[1].state,'home');assert.equal(cityReplayFrameAt(data,17).ctf.flags[1].carrierSlot,0);assert.ok(data.frames.some(f=>f.at===34&&f.ctf.flags[1].state==='dropped'));for(const text of[p.id,r.code,q.entries[0].welcome.token])assert.equal(JSON.stringify(data).includes(text),false);
  const legacy=structuredClone(data);for(const f of legacy.frames)delete f.ctf;legacy.events=legacy.events.filter(e=>e.type!=='ctf');assert.ok(parseCityReplay(legacy));const bad=structuredClone(data);bad.mode='cruise';assert.equal(parseCityReplay(bad),null);return{events:data.events.map(e=>e.detail),frames:data.frames.length,duration:now-t0};
 });
 await test('9 觀眾只得延遲比分，進行中不可提取旗幟軌跡',async()=>{
  const q=await create();for(let i=1;i<4;i++)await join(q);await start(q);const c=await wire(),w=await send(c,'watch',{v:SOCIAL_VERSION,code:q.r.code},'watch-welcome');assert.ok(parseSocialWatch(w.room));assert.deepEqual(Object.keys(w.room.ctf).sort(),['scores','winner']);const connection=[...svc.clients].find(x=>x.observer),before=svc.watchSnapshot(q.r,connection,now);q.r.ctf.scores.red=1;q.r.ctf.events++;q.entries[0].p.points=1;now+=100;svc.broadcast(q.r,now);const after=svc.watchSnapshot(q.r,connection,now);assert.deepEqual(after.ctf,before.ctf);await send(c,'city-replay-chunk',{key:q.r.recorder.key,offset:0},'error');assert.equal('flags'in after.ctf,false);return{delayMs:after.delayMs};
 });
 await test('10 舊版練習拒絕、兩真人同隊、第三真人拒絕、AI席位不可冒用',async()=>{
  const old=await wire();await send(old,'create',{v:SOCIAL_VERSION,name:'舊版',vehicle:'sedan',mode:'ctf',weather:'dry',ctfVersion:CTF_VERSION,practice:{lesson:'capture'}},'error');assert.equal(svc.rooms.size,0);
  const q=await create('ctf','capture');await join(q);assert.deepEqual(q.entries.map(e=>e.p.slot),[0,2]);const third=await wire();await send(third,'join',{v:SOCIAL_VERSION,name:'第三人',vehicle:'sedan',code:q.r.code,...caps},'error');await start(q);assert.equal(q.r.players.size,4);const bots=[...q.r.players.values()].filter(p=>p.bot);assert.deepEqual(bots.map(p=>p.slot).sort(),[1,3]);assert.ok(parseCtfPractice(svc.snapshot(q.r).practice));assert.ok(parseSocialRoom(svc.snapshot(q.r)));const before=bots[0].car.x;await send(q.entries[0].c,'input',{runId:q.r.runId,epoch:q.entries[0].p.epoch,seq:1,steer:0,throttle:true,brake:false,handbrake:false,active:true,x:before+100,points:999},'error');assert.equal(bots[0].car.x,before);return{humans:2,bots:2};
 });
 await test('10 正常出生點後真道路AI連續30秒，只靠正式操控移動',async()=>{
  const q=await create('ctf','scrimmage');await start(q);const bots=[...q.r.players.values()].filter(p=>p.bot),starts=new Map(bots.map(p=>[p.id,{x:p.car.x,z:p.car.z}])),prior=new Map(starts),motion=new Map(bots.map(p=>[p.id,0]));let maxStep=0;
  for(let i=0;i<1800&&q.r.phase==='running';i++){now+=1000/60;svc.tick(now);for(const p of bots){const a=prior.get(p.id),d=Math.hypot(p.car.x-a.x,p.car.z-a.z);assert.ok(d<1.5,'no AI pose jumps');maxStep=Math.max(maxStep,d);motion.set(p.id,motion.get(p.id)+d);prior.set(p.id,{x:p.car.x,z:p.car.z});assert.ok(Number.isFinite(p.car.x)&&Number.isFinite(p.car.z));}if(i%30===0){for(const c of peers)c.messages.splice(0,Math.max(0,c.messages.length-5));await yieldIO();}}
  const traveled=bots.map(p=>({slot:p.slot,meters:motion.get(p.id),distanceFromStart:Math.hypot(p.car.x-starts.get(p.id).x,p.car.z-starts.get(p.id).z)}));assert.ok(traveled.filter(p=>p.meters>15).length>=2,JSON.stringify(traveled));assert.ok(parseSocialRoom(svc.snapshot(q.r)));return{traveled,maxStep,initialSpawnsOnly:true};
 });
 await test('10 明示姿態fixture：真人取旗短關完成，重賽回大廳移除AI',async()=>{
  const q=await create('ctf','capture');await start(q);away(q.r);place(q.entries[0].p,q.r.ctf.bases.blue);now+=1000/60;svc.simulate(q.r,now);assert.equal(q.r.phase,'finished');assert.equal(q.r.practice.completed,true);assert.ok(parseSocialRoom(svc.snapshot(q.r)));await send(q.entries[0].c,'again');assert.equal(q.r.players.size,1);assert.equal(q.r.practice.completed,false);assert.ok(parseSocialRoom(svc.snapshot(q.r)));return{lesson:'capture',success:true};
 });
 await test('10 明示姿態fixture：護送與防守短關依權威得分／歸還事件完成',async()=>{
  const details=[];for(const lesson of['escort','defend']){if(details.length)await clean();const q=await create('ctf',lesson);await start(q);const r=q.r,human=q.entries[0].p;away(r);
   if(lesson==='escort'){const teammate=[...r.players.values()].find(p=>p.slot===2);place(teammate,r.ctf.bases.blue);now+=1000/60;svc.simulate(r,now);assert.equal(r.ctf.flags[1].carrierSlot,2);place(teammate,r.ctf.bases.red);place(human,{...r.ctf.bases.red,x:r.ctf.bases.red.x+15});now+=1000/60;svc.simulate(r,now);assert.equal(r.ctf.scores.red,1);}
   else{const enemy=[...r.players.values()].find(p=>p.slot===1);place(enemy,r.ctf.bases.red);now+=1000/60;svc.simulate(r,now);assert.equal(r.ctf.flags[0].carrierSlot,1);dropCtf(r,enemy,now);const dropped={...r.ctf.flags[0]};away(r);place(human,dropped);now+=2001;svc.simulate(r,now);}
   assert.equal(r.phase,'finished');assert.equal(r.practice.completed,true);assert.ok(parseSocialRoom(svc.snapshot(r)));details.push({lesson,completed:true});}return details;
 });
 await test('10 明示姿態fixture：真人自行帶旗得分不得完成護送隊友短關',async()=>{
  const q=await create('ctf','escort');await start(q);const r=q.r,human=q.entries[0].p;away(r);place(human,r.ctf.bases.blue);now+=1000/60;svc.simulate(r,now);assert.equal(r.ctf.flags[1].carrierSlot,human.slot);place(human,r.ctf.bases.red);now+=1000/60;svc.simulate(r,now);assert.equal(r.ctf.scores.red,1);assert.equal(r.practice.completed,false);assert.equal(r.phase,'running');assert.ok(parseSocialRoom(svc.snapshot(r)));return{soloScore:1,escortCompleted:false};
 });
 await test('10 明示續接／姿態fixture：未確認續接不得充當護送者，確認後隊友得分可完成',async()=>{
  const q=await create('ctf','escort');const scorer=await join(q);await start(q);const r=q.r,escort=q.entries[0].p;away(r);place(scorer.p,r.ctf.bases.blue);now+=1000/60;svc.simulate(r,now);assert.equal(r.ctf.flags[1].carrierSlot,scorer.p.slot);place(escort,{...r.ctf.bases.red,x:r.ctf.bases.red.x+15});await closeConsumed(q.entries[0].c);
  const c=await wire();await send(c,'resume',{v:SOCIAL_VERSION,code:r.code,selfId:escort.id,token:q.entries[0].welcome.token,...caps},'welcome');assert.equal(escort.resumeGrant,null);assert.equal(escort.ctfConfirm,false);place(scorer.p,r.ctf.bases.red);now+=1000/60;svc.simulate(r,now);assert.equal(r.ctf.scores.red,1);assert.equal(r.practice.completed,false);assert.equal(r.phase,'running');assert.ok(parseSocialRoom(svc.snapshot(r)));
  await send(c,'confirm-resume',{code:r.code,selfId:escort.id,resumeKey:null,runId:r.runId,epoch:escort.epoch},'resume-confirmed');assert.equal(escort.ctfConfirm,true);now+=2001;place(scorer.p,r.ctf.bases.blue);svc.simulate(r,now);assert.equal(r.ctf.flags[1].carrierSlot,scorer.p.slot);place(scorer.p,r.ctf.bases.red);now+=1000/60;svc.simulate(r,now);assert.equal(r.ctf.scores.red,2);assert.equal(r.practice.completed,true);assert.equal(r.phase,'finished');assert.ok(parseSocialRoom(svc.snapshot(r)));return{unconfirmedEscortCompleted:false,confirmedEscortCompleted:true,realResumeWithoutNonce:true};
 });
 await test('10 練習零真人戰績寫入，正式搶旗與據點戰可保存且驗證摘要',async()=>{
  const {SocialResults,parseSocialResults}=await import(await pureUrl(root,'expedition-social-history.ts'));const storage=new Map();let writes=0;const store={getItem:k=>storage.get(k)??null,setItem:(k,v)=>{writes++;storage.set(k,v);}},results=new SocialResults(store);
  const q=await create('ctf','capture');await start(q);svc.finish(q.r,'complete',now);const practice=svc.snapshot(q.r);results.add(practice);assert.equal(writes,0);assert.equal(results.records.length,0);const real=structuredClone(practice);delete real.practice;for(const p of real.players)delete p.bot;real.players.forEach(p=>p.connected=true);assert.ok(parseSocialRoom(real));results.add(real);assert.equal(writes,1);assert.equal(results.records.length,1);
  await clean();const control=await create('control');for(let i=1;i<4;i++)await join(control);await start(control);svc.finish(control.r,'complete',now);results.add(svc.snapshot(control.r));assert.equal(results.records.length,2);const raw={v:1,records:results.records};assert.ok(parseSocialResults(raw));const bad=structuredClone(raw);bad.records[0].control.scores.red=999;assert.equal(parseSocialResults(bad),null);return{practiceWrites:0,officialWrites:writes};
 });
 await test('12 真道路三據點、舊版拒絕、四真人同款車與位置偽造拒絕',async()=>{
  const old=await wire();await send(old,'create',{v:SOCIAL_VERSION,name:'舊版',vehicle:'sedan',mode:'control',weather:'dry'},'error');assert.equal(svc.rooms.size,0);const q=await create('control');assert.ok(parseControlState(svc.snapshot(q.r).control));for(let i=1;i<4;i++)await join(q);await start(q);assert.equal([...q.r.players.values()].every(p=>p.vehicle==='sedan'&&!p.bot),true);const p=q.entries[0].p;await send(q.entries[0].c,'input',{runId:q.r.runId,epoch:p.epoch,seq:1,steer:0,throttle:false,brake:false,handbrake:false,active:true,control:{scores:{red:999}}},'error');assert.deepEqual(q.r.control.scores,{red:0,blue:0});return{points:q.r.control.points};
 });
 await test('12 明示姿態fixture：單隊占領、同場停分、錯層高速離線不占領及定時輪換',async()=>{
  const q=await create('control');for(let i=1;i<4;i++)await join(q);await start(q);const r=q.r,c=r.control;away(r);const event=(...a)=>r.recorder.event(...a),step=()=>stepControl(r,now,(reason,t)=>svc.finish(r,reason,t),event),red=q.entries[0].p,blue=q.entries[1].p;place(red,c.points[0]);for(let i=0;i<60;i++){now+=1000/60;step();}assert.ok(Math.abs(c.scores.red-1000)<.01);const earned=c.scores.red;place(blue,c.points[0]);now+=1000/60;step();assert.equal(c.owner,'contested');assert.equal(c.scores.red,earned);blue.car.y+=8;now+=1000/60;step();assert.equal(c.owner,'red');red.car.vx=9;now+=1000/60;step();assert.equal(c.owner,'empty');red.car.vx=0;red.ctfConfirm=false;now+=1000/60;step();assert.equal(c.owner,'empty');red.ctfConfirm=true;now=r.startAt+60000.1;step();assert.equal(c.active,1);assert.equal(c.owner,'empty');assert.ok(parseControlState(svc.snapshot(r).control));return{redMs:Math.round(c.scores.red),active:c.active};
 });
 await test('12 觀眾無據點位置且比分延遲，完成回放可還原據點與事件',async()=>{
  const q=await create('control');for(let i=1;i<4;i++)await join(q);await start(q);const r=q.r,c=await wire(),welcome=await send(c,'watch',{v:SOCIAL_VERSION,code:r.code},'watch-welcome');assert.ok(parseSocialWatch(welcome.room));assert.deepEqual(Object.keys(welcome.room.control).sort(),['scores','winner']);away(r);place(q.entries[0].p,r.control.points[0]);for(let i=0;i<20;i++){now+=1000/60;svc.simulate(r,now);}svc.finish(r,'complete',now);assert.equal(r.control.winner,'red');assert.ok(parseSocialRoom(svc.snapshot(r)));assert.equal(r.recorder.descriptor().ready,true);const archive=JSON.parse(r.recorder.text);assert.ok(parseCityReplay(archive));assert.ok(archive.events.some(e=>e.type==='control'));assert.ok(cityReplayFrameAt(archive,archive.recordedMs).control);return{winner:r.control.winner,events:archive.events.filter(e=>e.type==='control').length};
 });
 await test('12 明示斷線fixture：未確認續接不占領，永久離席中斷不頒勝負',async()=>{
  const q=await create('control');for(let i=1;i<4;i++)await join(q);await start(q);const r=q.r,p=q.entries[0].p;away(r);place(p,r.control.points[0]);await closeConsumed(q.entries[0].c);const c=await wire(),welcome=await send(c,'resume',{v:SOCIAL_VERSION,code:r.code,selfId:p.id,token:q.entries[0].welcome.token,resumeKey:'1'.repeat(24),...caps},'welcome');assert.notEqual(welcome.token,q.entries[0].welcome.token);assert.equal(p.ctfConfirm,false);const earned=r.control.scores.red;now+=1000/60;stepControl(r,now,()=>{},()=>{});assert.equal(r.control.scores.red,earned);const mark=c.mark();c.send({type:'input',runId:r.runId,epoch:p.epoch,seq:1,steer:0,throttle:true,brake:false,handbrake:false,active:true});await settle();assert.equal(p.queue.length,0);await send(c,'confirm-resume',{code:r.code,selfId:p.id,resumeKey:'1'.repeat(24),runId:r.runId,epoch:p.epoch},'resume-confirmed');assert.equal(p.ctfConfirm,true);now+=1000/60;stepControl(r,now,()=>{},()=>{});assert.ok(r.control.scores.red>earned);await closeConsumed(c);now+=15001;r.simAt=now-20;svc.tick(now);assert.equal(r.phase,'finished');assert.equal(r.reason,'left');assert.equal(r.control.winner,null);assert.ok(parseSocialRoom(svc.snapshot(r)));return{confirmedControl:true,reason:r.reason,winner:r.control.winner,mark};
 });
}catch(e){report.cases.push({name:'suite setup/cleanup',status:'FAIL',error:String(e.stack)});}finally{
 try{await clean();report.cleanupComplete=true;}catch(e){report.cleanupComplete=false;report.cases.push({name:'final cleanup',status:'FAIL',error:String(e.stack)});}if(app)await app.close();report.PASS=report.cases.filter(c=>c.status==='PASS').length;report.FAIL=report.cases.filter(c=>c.status==='FAIL').length;report.status=report.FAIL?'FAIL':'PASS';await finishAudit(root,new URL(import.meta.url),report);await writeFile(path.join(evidence,'report.json'),JSON.stringify(report,null,2)+'\n');await writeFile(new URL('prism-city-modes-result.json',import.meta.url),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({status:report.status,PASS:report.PASS,FAIL:report.FAIL,evidence}));if(report.status==='FAIL')process.exitCode=1;
}
