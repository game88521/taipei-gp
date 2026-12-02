// Rex <game88521@gmail.com>. Natural controls only after ordinary spawn.
import {writeFile,mkdir} from 'node:fs/promises';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {pureUrl} from './pure-module-loader.mjs';
import {realCityWorld} from '../../server/summit-city-race-service.mjs';
import {CtfRoadDriver,pulsePracticeGoal} from '../../shared/orbit-ctf-driver.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const {OrbitLocalAuthority}=await import(await pureUrl(root,'orbit-local-authority.ts')),{FreeCar}=await import(await pureUrl(root,'freecar.ts'));
const world=realCityWorld();FreeCar.surface=world.surfaceAt;const results=[];
for(const difficulty of['casual','tactical']){
 const engine=new OrbitLocalAuthority('ctf',world.roads,()=>world.collider,'scrimmage','診斷',{difficulty}),rows=[],humanDriver=new CtfRoadDriver(difficulty);let maxStep=0;
 for(let n=0;n<11000&&engine.phase!=='finished';n++){
  const before=[...engine.players.values()].map(p=>({id:p.id,x:p.car.x,z:p.car.z}));
  const human=engine.players.get(engine.selfId),input=process.argv.includes('--auto-human')?humanDriver.input(human.car,pulsePracticeGoal(engine,human).goal,world.roads,engine.now):{steer:0,throttle:false,brake:false,handbrake:false,active:true};
  engine.advance(1/60,input,true);
  for(const p of engine.players.values()){const a=before.find(q=>q.id===p.id);maxStep=Math.max(maxStep,Math.hypot(p.car.x-a.x,p.car.z-a.z));}
  if(n%1800===0)rows.push({second:n/60,scores:{...engine.ctf.scores},cars:[...engine.players.values()].map(p=>{const goal=pulsePracticeGoal(engine,p);return{slot:p.slot,role:goal.role,x:p.car.x,z:p.car.z,speed:p.car.v,goalDistance:Math.hypot(p.car.x-goal.goal.x,p.car.z-goal.goal.z),routeLength:p.botDriver?.arc?.at(-1),progress:p.botDriver?.progress};})});
 }
 results.push({difficulty,scores:engine.ctf.scores,maxStep,rows,events:engine.recorder.data?.events?.filter(e=>e.type==='ctf')});
}
const evidence=path.join(root,'tools/dev-tests/aster-ai-diagnosis-'+Date.now());await mkdir(evidence);await writeFile(path.join(evidence,'report.json'),JSON.stringify({results,poseFixtures:0,autoHuman:process.argv.includes('--auto-human')},null,2));console.log(JSON.stringify({evidence,results:results.map(r=>({...r,rows:r.rows.filter(q=>q.second===180)}))}));
