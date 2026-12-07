// Only the human input stream is a controller fixture. Real roads, FreeCar and AI are unchanged.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {CedarDualPractice} from '../../src/cedar-dual-practice.ts';
import {realCityWorld} from '../../server/summit-city-race-service.mjs';
import {CtfRoadDriver} from '../../shared/orbit-ctf-driver.mjs';
import {cedarCrossed,validCedarCourse} from '../../shared/cedar-city-games.ts';
const world=realCityWorld(),make=()=>new CedarDualPractice({roads:world.roads,collider:()=>world.collider,surfaceAt:world.surfaceAt,spec:world.spec('sedan')}),neutral={steer:0,throttle:false,brake:false,active:true};
const report={status:'FAIL',localOnly:true,webSockets:0,realRoads:true,realFreeCar:true,humanInputFixture:'independent road controller; controls only',poseWritesByHarness:0,cases:[]};
const test=(name,fn)=>{const details=fn();report.cases.push({name,status:'PASS',...details?{details}:{}});console.log('PASS',name);};
const prepare=p=>{for(let i=0;i<42;i++)p.advance(1/60,neutral);assert.equal(p.confirm(),true);for(let i=0;i<182;i++)p.advance(1/60,neutral);assert.equal(p.phase,'running');};
try{
 test('strict role separation and release gate reject unauthorized controls',()=>{const p=make();p.start({lesson:'route',role:'steer'});assert.equal(p.confirm(),false);assert.throws(()=>p.input({...neutral,throttle:true}));assert.throws(()=>p.input({...neutral,pose:{x:1}}));assert.ok(validCedarCourse(p.course));prepare(p);p.input({...neutral,steer:.2});p.advance(1/60);assert.equal(p.controls.merged.steer,.2);assert.equal(p.controls.ai.steer,0);p.pause();assert.deepEqual(p.controls.human,{steer:0,throttle:false,brake:false,active:false});assert.ok(Math.abs(p.car.v)<1e-9);assert.equal(p.confirm(),false);assert.throws(()=>p.input({...neutral,steer:.1}));prepare(p);p.dispose();});
 test('stale controls pause without extending a run or keeping throttle',()=>{const p=make();p.start({lesson:'slow',role:'pedals'});prepare(p);p.input({...neutral,throttle:true});for(let i=0;i<40;i++)p.advance(1/60);assert.equal(p.phase,'paused');assert.ok(Math.abs(p.car.v)<1e-9);assert.equal(p.controls.merged.throttle,false);p.start({lesson:'route',role:'pedals'});assert.equal(p.car.spec.vmax,world.spec('sedan').vmax);assert.throws(()=>p.input({...neutral,steer:.1}));p.dispose();});
 test('ordered gates reject jumps and wrong road layers',()=>{assert.equal(cedarCrossed({x:0,y:0,z:0},{x:100,y:0,z:0},{x:50,y:0,z:0}),false);assert.equal(cedarCrossed({x:0,y:0,z:0},{x:1,y:0,z:0},{x:1,y:3,z:0}),false);});
 for(const lesson of['slow','handoff','route'])for(const role of['steer','pedals'])test('natural '+lesson+' human '+role+' and AI other role',()=>{
  const p=make();p.start({lesson,role});prepare(p);let driver=new CtfRoadDriver('casual'),epoch=p.epoch,handoffs=0;
  for(let tick=0;tick<22000&&p.phase!=='finished';tick++){
   if(p.epoch!==epoch){epoch=p.epoch;driver=new CtfRoadDriver('casual');handoffs++;}
   const stop=lesson!=='slow'&&p.leg===0?p.course.station:p.course.gates.length-1;
   const drive=p.phase==='running'?driver.input(p.car,p.course.gates[stop],world.roads,tick*1000/60):neutral;
   const raw=p.phase==='running'?{steer:p.role==='steer'?drive.steer:0,throttle:p.role==='pedals'&&drive.throttle,brake:p.role==='pedals'&&drive.brake,active:true}:neutral;
   p.advance(1/60,raw);if(p.phase==='handoff')p.confirm();
   const c=p.controls;if(p.role==='steer')assert.equal(c.ai.steer,0);else assert.equal(c.ai.throttle||c.ai.brake,false);
  }
  assert.equal(p.reason,'complete',JSON.stringify(p.snapshot()));assert.equal(p.next,p.course.gates.length);assert.equal(handoffs,lesson==='slow'?0:1);assert.ok(p.distance>p.course.length-20);const details={distance:p.distance,elapsedMs:p.elapsedMs,gates:p.next,handoffs};p.dispose();return details;
 });
 report.status='PASS';
}catch(e){report.error=String(e.stack);console.error(e);process.exitCode=1;}
finally{await writeFile(new URL('cedar-dual-node-result.json',import.meta.url),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({status:report.status,cases:report.cases.length}));}
