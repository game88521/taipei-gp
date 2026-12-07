// Executes exact product UI.step bodies with real local authorities and explicit DOM-shell hooks.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import {stripTypeScriptTypes} from 'node:module';
import {CedarDualPractice} from '../../src/cedar-dual-practice.ts';
import {CedarRidesLocal} from '../../src/cedar-rides-local.ts';
import {realCityWorld} from '../../server/summit-city-race-service.mjs';
const capture=process.argv.includes('--capture-before'),world=realCityWorld(),neutral={steer:0,throttle:false,brake:false,active:true},files={dual:'src/cedar-dual-ui.ts',rides:'src/cedar-rides-ui.ts'},sources={};
for(const[k,path]of Object.entries(files)){const raw=await readFile(new URL('../../'+path,import.meta.url),'utf8'),step=raw.split(/\r?\n/).find(line=>/^\s*function step\(/.test(line));assert.ok(step&&step.trim().endsWith('}'),'exact complete one-line product UI.step');sources[k]={path,sourceSha256:createHash('sha256').update(raw).digest('hex'),step};}
const fixtureURL=new URL('cedar-local-pause-before.mjs',import.meta.url);if(capture)await writeFile(fixtureURL,'// Captured verbatim before the UI lifecycle correction. No modified product is loaded here.\nexport default '+JSON.stringify(sources,null,2)+';\n');
const before=capture?sources:(await import(fixtureURL.href)).default;
function exercise(kind,entry,reason,initial){
 const options={roads:world.roads,collider:()=>world.collider,surfaceAt:world.surfaceAt,spec:world.spec('sedan')},run=kind==='dual'?new CedarDualPractice(options):new CedarRidesLocal(options);if(kind==='dual')run.start({lesson:'slow',role:'steer'});else{run.preview('ride-0');run.acceptPreview();}
 for(let i=0;i<42;i++)run.advance(1/60,neutral);assert.ok(run.confirm());if(initial==='running')for(let i=0;i<182;i++)run.advance(1/60,neutral);assert.equal(run.phase,initial);const snapshot=()=>kind==='dual'?{phase:run.phase,elapsed:run.elapsedMs,next:run.next}: {phase:run.phase,elapsed:run.dispatch.state.elapsedMs,order:run.dispatch.state.requests[0].status,points:run.dispatch.state.vehicles[0].points};
 const start=snapshot(),panel={opened:reason==='room-panel'},o={isDriving:()=>reason==='room-panel',input:()=>({...neutral,handbrake:false})},context={entered:true,disposed:false,practice:kind==='dual'?run:null,local:kind==='rides'?run:null,client:null,panel,o,document:{hidden:false,hasFocus:()=>true},phase:()=>run.phase,lastPhase:run.phase,render(){},open(){panel.opened=true;}};
 const js=stripTypeScriptTypes('('+entry.step+')',{mode:'strip'}),step=vm.runInNewContext(js,context);step(.1);const first=snapshot();for(let i=0;i<2500;i++)step(.1);const end=snapshot(),passed=first.phase==='paused'&&end.elapsed===start.elapsed&&(kind==='dual'||end.order===start.order&&end.points===start.points);run.dispose();return{passed,start,first,end,hook:{isDriving:o.isDriving(),opened:reason==='room-panel',documentHidden:false,hasFocus:true},sourceSha256:entry.sourceSha256};
}
const report={status:'FAIL',localOnly:true,realFreeCar:true,realLocalAuthorities:true,fixture:'DOM shell only; exact UI.step is TypeScript-transpiled verbatim; no timer/pose/state writes by harness',cases:[]};
try{for(const kind of['dual','rides'])for(const reason of['main-pause','map','hud-editor','room-panel'])for(const initial of['running','countdown']){
 const old=exercise(kind,before[kind],reason,initial),current=exercise(kind,sources[kind],reason,initial),ok=capture?current.passed:!old.passed&&current.passed;report.cases.push({name:kind+' '+reason+' '+initial,status:ok?'PASS':'FAIL',before:old,current});}
 report.status=report.cases.every(c=>c.status==='PASS')?'PASS':'FAIL';if(report.status!=='PASS')process.exitCode=1;
}catch(e){report.error=String(e.stack);process.exitCode=1;console.error(e);}
finally{report.sourceUnchanged=await Promise.all(Object.values(sources).map(async e=>createHash('sha256').update(await readFile(new URL('../../'+e.path,import.meta.url))).digest('hex')===e.sourceSha256)).then(x=>x.every(Boolean));await writeFile(new URL(capture?'cedar-local-pause-before-result.json':'cedar-local-pause-node-result.json',import.meta.url),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({status:report.status,cases:report.cases.length,failures:report.cases.filter(c=>c.status==='FAIL').length,sourceUnchanged:report.sourceUnchanged}));}
