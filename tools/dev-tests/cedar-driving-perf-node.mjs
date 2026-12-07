// Rex <game88521@gmail.com>. Actual frozen/current presentation methods, real Three buffers, explicit fixtures.
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {stripTypeScriptTypes} from 'node:module';
import * as Three from 'three';
import {createCedarBaseline} from './cedar-baseline-source.mjs';
import {pureUrl} from './pure-module-loader.mjs';
import {startAudit,finishAudit} from './summit-workshop-audit.mjs';

const root=fileURLToPath(new URL('../../',import.meta.url)),script=new URL(import.meta.url),evidence=path.join(root,'tools/dev-tests/cedar-driving-perf-node-evidence-'+Date.now());
await mkdir(evidence);
const files=['src/traffic.ts','src/main.ts','src/cedar-driving-budget.ts'];
const report={status:'RUNNING',localOnly:true,externalRequests:0,cases:[],limitations:['Node real Three instance buffers; poses and callback clocks are deterministic test fixtures.','Construction counts are instrumented Three API calls, not allocated bytes, GPU time, Safari FPS, thermal or battery.'],...await startAudit(root,script,files)};
const baseline=await createCedarBaseline(root),beforeTraffic=(await baseline.rawSource('src/traffic.ts')).toString('utf8'),beforeMain=(await baseline.rawSource('src/main.ts')).toString('utf8');
const currentTraffic=await readFile(path.join(root,files[0]),'utf8'),currentMain=await readFile(path.join(root,files[1]),'utf8');
const {CedarHeardPool,CedarNavCache}=await import(await pureUrl(root,'cedar-driving-budget.ts'));
const stripped=source=>stripTypeScriptTypes(source,{mode:'transform'});
function block(source,pattern){const match=pattern.exec(source);assert.ok(match,'Missing actual source block '+pattern);const open=source.indexOf('{',match.index);let depth=1,at=open+1;for(;at<source.length&&depth;at++){if(source[at]==='{')depth++;else if(source[at]==='}')depth--;}assert.equal(depth,0);return source.slice(match.index,at).trim();}
const method=(source,name)=>block(stripped(source),new RegExp('(?:^|\\n)\\s*'+name+'\\([^\\n]*?\\)\\s*\\{'));
function trafficRenderer(source,counts){
 const tracked={...Three};for(const key of ['Matrix4','Quaternion','Vector3','Color'])tracked[key]=new Proxy(Three[key],{construct(target,args){counts[key]=(counts[key]??0)+1;return Reflect.construct(target,args);}});
 const code=stripped(source),scratch=code.includes('function cedarTrafficScratch')?block(code,/function cedarTrafficScratch\(\)\s*\{/):'';
 return Function('THREE','prismReduceFlashes','KIND_LEN',`${scratch};const CEDAR_LIGHT_SIDES=[[-.6,.6],[-.6,.6],[-.9,.9],[0],[-.6,.6]];return ({${method(source,'render')}}).render;`)(tracked,()=>false,[4.6,4.6,11,1.9,4.3]);
}
function trafficFixture(){
 const geometry=new Three.BoxGeometry(1,1,1),material=new Three.MeshBasicMaterial(),mesh=()=>new Three.InstancedMesh(geometry,material,256),agents=[];
 for(let i=0;i<25;i++)agents.push({alive:i%7!==0,kind:i%5,x:i*3,z:-i*2,y:i%3,h:i*.16,vh:i*.1,kh:.03,kx:.1,kz:-.1,fall:i%5===3?.1:0,laneBlink:i%3===0?1:0,laneSide:1,blink:i%4===0?-1:0,color:new Three.Color(i%2?'#c73d62':'#547fa9'),e:{way:{e:i%2},ya:i%2,yb:2,len:30}});
 const fixture={agents,renderVisible:true,lightsOn:true,t:1,meshes:Array.from({length:5},()=>({paint:mesh(),fixed:mesh()})),blob:mesh(),carLights:mesh()};
 fixture.dispose=()=>{for(const m of [...fixture.meshes.flatMap(pair=>[pair.paint,pair.fixed]),fixture.blob,fixture.carLights])m.dispose();geometry.dispose();material.dispose();};return fixture;
}
function buffers(f){const brief=m=>({count:m.count,matrix:Array.from(m.instanceMatrix.array),color:m.instanceColor?Array.from(m.instanceColor.array):null});return{meshes:f.meshes.map(p=>({paint:brief(p.paint),fixed:brief(p.fixed)})),blob:brief(f.blob),lights:brief(f.carLights)};}
async function test(name,fn){try{report.cases.push({name,status:'PASS',details:await fn()});}catch(error){report.cases.push({name,status:'FAIL',error:String(error.stack)});}console.log(JSON.stringify(report.cases.at(-1)));}

await test('實際traffic.render在日夜／方向燈／坡道／摔車及120次更新與固定Git版本全部instance buffers一致',()=>{
 const oldCounts={},newCounts={},old=trafficRenderer(beforeTraffic,oldCounts),next=trafficRenderer(currentTraffic,newCounts),a=trafficFixture(),b=trafficFixture();
 try{for(let tick=0;tick<120;tick++){a.t=b.t=tick/30;a.lightsOn=b.lightsOn=tick%20<10;for(let i=0;i<a.agents.length;i++){a.agents[i].h=b.agents[i].h=i*.16+tick*.005;a.agents[i].x=b.agents[i].x=i*3+tick*.1;}old.call(a,1/60);next.call(b,1/60);assert.deepEqual(a.agents,b.agents);assert.deepEqual(buffers(a),buffers(b));}const count=x=>Object.values(x).reduce((s,n)=>s+n,0);assert.ok(count(newCounts)<count(oldCounts)/20);return{callbacks:120,beforeConstructions:oldCounts,afterConstructions:newCounts,actualInstanceBuffersIdentical:true};}finally{a.dispose();b.dispose();}
});
await test('warm render不重建Three暫存；隱藏時不提交instance且保留heading連續性，重現時輸出一致',()=>{
 const oldCounts={},newCounts={},old=trafficRenderer(beforeTraffic,oldCounts),next=trafficRenderer(currentTraffic,newCounts),a=trafficFixture(),b=trafficFixture();
 try{old.call(a,1/60);next.call(b,1/60);const warm={...newCounts},hidden=buffers(b);a.renderVisible=b.renderVisible=false;for(let tick=0;tick<100;tick++){for(let i=0;i<a.agents.length;i++)a.agents[i].h=b.agents[i].h=i*.2+tick*.01;old.call(a,1/60);next.call(b,1/60);}assert.deepEqual(newCounts,warm);assert.deepEqual(buffers(b),hidden);assert.deepEqual(a.agents,b.agents);a.renderVisible=b.renderVisible=true;old.call(a,1/60);next.call(b,1/60);assert.deepEqual(buffers(a),buffers(b));assert.deepEqual(newCounts,warm);return{hiddenCallbacks:100,hiddenInstanceUploads:0,headingAndVisibleBuffersPreserved:true};}finally{a.dispose();b.dispose();}
});
await test('near保留原矩形範圍／次序，顯式buffer可重用且不保留上一輪車輛',()=>{
 const old=Function(`return ({${method(beforeTraffic,'near')}}).near;`)(),next=Function(`return ({${method(currentTraffic,'near')}}).near;`)(),agents=Array.from({length:80},(_,i)=>({alive:i%3!==0,x:i-40,z:(i%9)*10})),view={agents},out=[];
 for(const[x,z,r]of [[0,0,20],[40,50,15],[-15,15,70],[1000,1000,1]]){const expected=old.call(view,x,z,r);assert.equal(next.call(view,x,z,r,out),out);assert.deepEqual(out,expected);assert.deepEqual(next.call(view,x,z,r),expected);}return{scenarios:4,reusesExplicitBuffer:true};
});
function audioFunction(source,log,identities){
 const free=block(stripped(source),/function freeAudio\(dt\)\s*\{/),near=Function(`return ({${method(source.includes('CedarHeardPool')?currentTraffic:beforeTraffic,'near')}}).near;`)();
 const traffic={agents:Array.from({length:60},(_,i)=>({alive:i%4!==0,kind:i%5,x:i*4-120,z:i%5*15,h:i*.09,v:i%16,y:i%13===0?15:0})),near};
 const sound={started:true,otherEngines(cars,...rest){identities.lists.add(cars);for(const car of cars)identities.rows.add(car);log.push({cars:structuredClone(cars),rest});},ambience(value){log.push({ambience:value});}};
 const fcar={x:0,z:0,y:0,h:1,vx:2,vz:1,deck:null},police={units:[{car:{x:10,z:20,h:.1,v:8}},{car:{x:180,z:150,h:2,v:0}}],suspect:{car:{x:140,z:10,h:2,v:20}}},sr={active:true,phase:'running',rivals:[{done:null,pos:{x:18,z:-5,h:2,v:30}},{done:5,pos:{x:5,z:1,h:3,v:3}}]},weather={rain01:.6};
 const run=Function('sound','traffic','fcar','police','sr','weather','CedarHeardPool',`let audioAcc=0;const NO_TRAFFIC=false,CIRCUIT=null,surface=null,CEIL=3,cedarHeard=new CedarHeardPool(),cedarNearTraffic=[];${free};return{run:freeAudio,pool:cedarHeard};`)(sound,traffic,fcar,police,sr,weather,CedarHeardPool);
 return{...run,move(t){fcar.x=t%40;fcar.z=t%13;weather.rain01=(t%100)/100;for(const a of traffic.agents)a.v=(a.x+t)%17;}};
}
await test('實際freeAudio與固定Git的排序、語音、距離、都卜勒輸入及環境參數一致，rows/list重用',()=>{
 const oldLog=[],newLog=[],oldIds={lists:new Set(),rows:new Set()},newIds={lists:new Set(),rows:new Set()},old=audioFunction(beforeMain,oldLog,oldIds),next=audioFunction(currentMain,newLog,newIds);
 for(let tick=0;tick<360;tick++){old.move(tick);next.move(tick);old.run(1/120);next.run(1/120);}assert.deepEqual(newLog,oldLog);assert.ok(newIds.rows.size<oldIds.rows.size/10);assert.equal(newIds.lists.size,1);return{callbacks:360,audioUpdates:oldIds.lists.size,beforeDistinctRows:oldIds.rows.size,afterDistinctRows:newIds.rows.size,afterAllocatedRows:next.pool.allocatedRows,allParametersIdentical:true};
});
await test('導航固定run重用path/ys/view，僅更新next，新run不沿用舊路徑',()=>{
 const c=new CedarNavCache(),points=[{x:1,y:2,z:3},{x:5,y:6,z:7}],first=c.read('a',points,points[0]),pathRef=first.path,ys=first.ys;
 for(let i=0;i<1000;i++){const view=c.read('a',points,{x:i,y:0,z:-i});assert.equal(view,first);assert.equal(view.path,pathRef);assert.equal(view.ys,ys);assert.deepEqual(view.next,[i,-i]);}
 const second=c.read('b',[{x:10,y:0,z:20},{x:30,y:1,z:40}],points[1]);assert.notEqual(second,first);assert.deepEqual(second.path,[[10,20],[30,40]]);c.clear();assert.notEqual(c.read('b',points,points[0]),second);return{stableCalls:1000,newRunRefresh:true};
});

report.baseline=baseline.evidence();report.cleanupComplete=true;await finishAudit(root,script,report);report.summary={PASS:report.cases.filter(c=>c.status==='PASS').length,FAIL:report.cases.filter(c=>c.status==='FAIL').length};report.status=!report.summary.FAIL&&report.sourceUnchangedDuringTests&&report.scriptUnchangedDuringTests?'PASS':'FAIL';
const bytes=JSON.stringify(report,null,2)+'\n';await writeFile(path.join(evidence,'report.json'),bytes,{flag:'wx'});await writeFile(new URL('cedar-driving-perf-node-result.json',import.meta.url),bytes);console.log(JSON.stringify({status:report.status,...report.summary,evidence}));if(report.status!=='PASS')process.exitCode=1;
