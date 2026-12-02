// Rex <game88521@gmail.com>. Actual FreeCar controls; no post-spawn poses or score fixtures.
import assert from 'node:assert/strict';import {EventEmitter} from 'node:events';import {readFile,writeFile,mkdir} from 'node:fs/promises';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {ExpeditionSocialService} from '../../server/expedition-social-service.mjs';
import {realCityWorld} from '../../server/summit-city-race-service.mjs';import {SOCIAL_VERSION,parseSocialRoom} from '../../shared/expedition-social.ts';
import {ASTER_MIXED_VERSION,parseAsterMixed} from '../../shared/aster-mixed.ts';import {CtfRoadDriver,pulsePracticeGoal} from '../../shared/orbit-ctf-driver.mjs';import {pureUrl} from './pure-module-loader.mjs';
import {createAsterBaseline} from './aster-baseline-source.mjs';
import {createSurvival} from '../../shared/pulse-survival.ts';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),evidence=path.join(root,'tools/dev-tests/aster-ai-mixed-evidence-'+Date.now());await mkdir(evidence);
const report={status:'FAIL',poseFixturesAfterSpawn:0,networkRequests:0,realPhoneUsed:false,cases:[]};
const test=async(name,fn)=>{try{const result=await fn();report.cases.push({name,status:'PASS',result});}catch(e){report.cases.push({name,status:'FAIL',error:String(e.stack)});}};
const world=realCityWorld(),{OrbitLocalAuthority}=await import(await pureUrl(root,'orbit-local-authority.ts')),{FreeCar}=await import(await pureUrl(root,'freecar.ts'));FreeCar.surface=world.surfaceAt;
await test('8: generic road default/casual/tactical controls and real FreeCar preserve fixed main baseline',async()=>{
 const baseline=await createAsterBaseline(root),{CtfRoadDriver:BeforeDriver}=await import(await baseline.pureUrl('shared/orbit-ctf-driver.mjs'));
 const course=createSurvival(world.roads,'TAIPEI-17'),goal=course.checkpoints[0],runs=[];
 for(const difficulty of[undefined,'casual','tactical']){
  const current=difficulty===undefined?new CtfRoadDriver():new CtfRoadDriver(difficulty),before=difficulty===undefined?new BeforeDriver():new BeforeDriver(difficulty),car=new FreeCar(),oldCar=new FreeCar();
  for(const actor of[car,oldCar])actor.place(course.home.x,course.home.z,course.home.h,course.home.y);
  for(let i=0;i<600;i++){
   const at=10000+i*1000/60,input=current.input(car,goal,world.roads,at),oldInput=before.input(oldCar,goal,world.roads,at);
   assert.deepEqual(input,oldInput,(difficulty??'default')+' control step '+i);
   car.update(1/60,input.steer,input.throttle,input.brake,world.collider);oldCar.update(1/60,oldInput.steer,oldInput.throttle,oldInput.brake,world.collider);
   assert.deepEqual(car,oldCar,(difficulty??'default')+' complete FreeCar state step '+i);
  }
  runs.push({difficulty:difficulty??'default',controlSteps:600,identicalCarStates:600});
 }
 report.driverBaseline=baseline.evidence();return{runs,poseFixturesAfterSpawn:0};
});
await test('8: both levels naturally pick up and score from both sides, real controls and contacts',()=>{
 const runs=[];for(const difficulty of['casual','tactical']){const e=new OrbitLocalAuthority('ctf',world.roads,()=>world.collider,'scrimmage','自動操控測試',{difficulty}),d=new CtfRoadDriver(difficulty,'ctf');let maxStep=0;
  for(let i=0;i<11000&&e.phase!=='finished';i++){const p=e.players.get(e.selfId),old=[...e.players.values()].map(q=>({id:q.id,x:q.car.x,z:q.car.z}));e.advance(1/60,d.input(p.car,pulsePracticeGoal(e,p).goal,world.roads,e.now),true);for(const q of e.players.values()){const a=old.find(a=>a.id===q.id);maxStep=Math.max(maxStep,Math.hypot(q.car.x-a.x,q.car.z-a.z));}}
  assert.equal(e.phase,'finished');assert.ok(e.ctf.scores.red>0&&e.ctf.scores.blue>0);assert.ok(maxStep<1);const scores=e.recorder.data.events.filter(v=>v.detail==='ctf-score');assert.ok(scores.length>=2);runs.push({difficulty,scores:e.ctf.scores,firstScoreAt:scores[0].at,maxStep,events:e.recorder.data.events.filter(v=>v.type==='ctf').length});}
 assert.ok(runs[1].firstScoreAt<runs[0].firstScoreAt);return runs;
});
class Socket extends EventEmitter{readyState=1;bufferedAmount=0;messages=[];send(x){this.messages.push(JSON.parse(x));}close(){this.readyState=3;this.emit('close');}terminate(){this.close();}ping(){}}
await test('9: two/three humans, all three team games, strict parsing, bots, rematch and old-client rejection',()=>{
 const results=[];for(const mode of['ctf','control','dispatch'])for(const humans of[2,3]){let now=100000;const s=new ExpeditionSocialService({now:()=>now,worldFactory:()=>world,maxRooms:2}),clients=[];try{
  for(let i=0;i<humans;i++){const ws=new Socket(),c=s.accept(ws),caps=ws.messages[0].capabilities;clients.push(c);s.receive(c,{type:i?'join':'create',v:SOCIAL_VERSION,...caps,name:'真人'+i,vehicle:'sedan',mode,weather:'dry',...i?{code:clients[0].room.code}:{mixed:{difficulty:'tactical'}}},now);assert.ok(parseSocialRoom(s.snapshot(c.room,now)),'lobby '+mode);}
  const r=clients[0].room;assert.deepEqual([...r.players.values()].map(p=>p.slot),Array.from({length:humans},(_,i)=>i));
  const old=s.accept(new Socket());assert.throws(()=>s.receive(old,{type:'join',v:SOCIAL_VERSION,name:'舊版',vehicle:'sedan',code:r.code,ctfVersion:'lantern-ctf-v1',controlVersion:'prism-city-control-v1',dispatchVersion:'orbit-dispatch-v1'},now));
  for(const c of clients)s.receive(c,{type:'ready',ready:true,revision:r.revision},now);s.receive(clients[0],{type:'start',revision:r.revision},now);assert.equal(r.players.size,4);assert.equal([...r.players.values()].filter(p=>p.bot).length,4-humans);assert.ok(parseSocialRoom(s.snapshot(r,now)),'countdown '+mode);
  now=r.startAt;for(let i=0;i<19000&&r.phase!=='finished';i++){now+=1000/60;s.tick(now);}assert.ok(parseSocialRoom(s.snapshot(r,now)),'completed natural round '+mode);const bots=[...r.players.values()].filter(p=>p.bot);assert.ok(bots.some(p=>p.botDriver),'real driving controller assigned');
  assert.equal(r.phase,'finished');if(r.control)assert.ok(r.control.scores.red+r.control.scores.blue>0,'bots naturally earn control score');if(r.dispatch)assert.ok(r.dispatch.orders.some(o=>o.state==='delivered'&&bots.some(p=>p.slot===o.ownerSlot)),'a bot naturally claims and delivers');
  const snapshot=s.snapshot(r,now);assert.equal(snapshot.mixed.ranked,false);snapshot.mixed.humans=4;assert.equal(parseSocialRoom(snapshot),null);
  const scores=r.ctf?.scores??r.control?.scores??r.dispatch?.scores;s.receive(clients[0],{type:'again'},now);assert.equal(r.phase,'lobby');assert.equal(r.players.size,humans);assert.ok(parseSocialRoom(s.snapshot(r,now)));results.push({mode,humans,bots:4-humans,rematch:true,naturalScores:scores});
 }finally{s.close();}}
 assert.equal(parseAsterMixed({v:ASTER_MIXED_VERSION,difficulty:'cheat',humans:2,ranked:false}),null);return results;
});
await test('9: mixed summaries remain distinct and malformed provenance is rejected',async()=>{
 const {SocialResults,parseSocialResults}=await import(await pureUrl(root,'expedition-social-history.ts'));let now=100000;const s=new ExpeditionSocialService({now:()=>now,worldFactory:()=>world});try{const peers=[s.accept(new Socket()),s.accept(new Socket())];for(let i=0;i<2;i++){const c=peers[i],caps=c.ws.messages[0].capabilities;s.receive(c,{type:i?'join':'create',v:SOCIAL_VERSION,...caps,name:'玩家'+i,vehicle:'sedan',mode:'ctf',weather:'dry',...i?{code:peers[0].room.code}:{mixed:{difficulty:'casual'}}},now);}const r=peers[0].room;for(const c of peers)s.receive(c,{type:'ready',ready:true,revision:r.revision},now);s.receive(peers[0],{type:'start',revision:r.revision},now);s.finish(r,'left',now+1);const store=new Map(),history=new SocialResults({getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)});history.add(s.snapshot(r,now+1));assert.equal(history.records.length,1);assert.equal(history.records[0].mixed.ranked,false);assert.ok(parseSocialResults({v:1,records:history.records}));const bad=structuredClone(history.records);bad[0].mixed.ranked=true;assert.equal(parseSocialResults({v:1,records:bad}),null);return{classification:'mixed',records:history.records.length};}finally{s.close();}
});
report.PASS=report.cases.filter(c=>c.status==='PASS').length;report.FAIL=report.cases.length-report.PASS;report.status=report.FAIL?'FAIL':'PASS';await writeFile(path.join(evidence,'report.json'),JSON.stringify(report,null,2));await writeFile(new URL('aster-ai-mixed-node-result.json',import.meta.url),JSON.stringify({...report,evidence},null,2));console.log(JSON.stringify({...report,evidence}));if(report.FAIL)process.exitCode=1;
