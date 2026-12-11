// Rex <game88521@gmail.com>。真實修前／修後 frame/draw；固定rAF回呼、物理／輸入替身只計工作量，不報FPS。
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {stripTypeScriptTypes} from 'node:module';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';
import {pureUrl} from './pure-module-loader.mjs';
import {createAsterBaseline} from './aster-baseline-source.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url)),baseline=await createAsterBaseline(root);
const {AsterSplitPresentation}=await import(await pureUrl(root,'aster-perf-split.ts'));
const {DawnPhaseCpu}=await import(await pureUrl(root,'dawn-perf.ts'));
const sources={before:(await baseline.rawSource('src/summit-splitscreen.ts')).toString('utf8'),after:await readFile(new URL('../../src/summit-splitscreen.ts',import.meta.url),'utf8')};
const report={author:'Rex <game88521@gmail.com>',before:baseline.evidence(),at:new Date().toISOString(),cases:[],limitations:['Node計畫rAF及renderer替身；證明工作量與控制時序，不是WebGL效能／手機FPS。','實際兩視窗CPU、GPU提交、長幀及真機長玩須本機瀏覽器與手機補驗。']};
const test=async(name,fn)=>{try{report.cases.push({name,status:'PASS',details:await fn()});}catch(e){report.cases.push({name,status:'FAIL',error:String(e.stack)});}console.log(JSON.stringify(report.cases.at(-1)));};
function functions(source){const start=source.indexOf('function draw('),end=source.indexOf('\nrequestAnimationFrame(frame);',start);assert.ok(start>=0&&end>start);return stripTypeScriptTypes(source.slice(start,end),{mode:'transform'});}
function fixture(which,cap=60){
 const nodes=new Map(),counts={input:0,steps:0,renders:0,projections:0,hudWrites:0,submissions:[]};let now=0;
 const node=id=>{if(!nodes.has(id)){let text='';nodes.set(id,{get textContent(){return text;},set textContent(v){counts.hudWrites++;text=v;}});}return nodes.get(id);};
 const vector=()=>({set(){return this;},lerp(){return this;}});
 const drivers=[0,1].map(i=>({id:`P${i+1}`,car:{x:i,z:0,h:0,v:10,steer:0,pos:{i:0,lat:0,s:0}},laps:0,finish:null,dnf:false}));
 const race={drivers,order:drivers,track:{},laps:3,elapsed:0,phase:'race',step(controls){assert.equal(controls.length,2);counts.steps++;this.elapsed+=.02;}};
 const info={autoReset:true,render:{calls:0,triangles:0},memory:{geometries:1,textures:2},reset(){this.render.calls=this.render.triangles=0;}};
 const ctx=vm.createContext({disposed:false,loading:false,document:{hidden:false},last:0,accumulator:0,SPLIT_STEP:.02,performance:{now:()=>now},presentation:new AsterSplitPresentation(),performanceScale:null,
  innerWidth:1200,innerHeight:800,frameLimit:{value:String(cap)},race,menu:{hidden:true},input:{read(){counts.input++;return{controls:[{throttle:true},{throttle:true}],ready:[true,true],pause:false,missing:false};}},pads:()=>[],requiredSeats:()=>[true,true],pause:()=>{throw Error('不應暫停');},finish:()=>{},requestAnimationFrame:()=>{},
  renderer:{info,getContext:()=>({isContextLost:()=>false}),setViewport(){},setScissor(){},render(){if(info.autoReset)info.reset();info.render.calls+=3;info.render.triangles+=100;counts.renders++;}},scene:{},
  models:[0,1].map(()=>({root:{position:vector(),rotation:vector()},steer:[{rotation:{y:0}}],spin:[{rotation:{x:0}}]})),
  cameras:[0,1].map(()=>({aspect:1,position:vector(),lookAt(){},updateProjectionMatrix(){counts.projections++;}})),cameraTargets:[vector(),vector()],surfaceY:()=>0,bankRoll:()=>0,
  $:node,fmt:n=>n.toFixed(2),applyResolution:()=>{},expeditionPerformance:{meter:{phaseCpu:new DawnPhaseCpu(()=>now)},sample(dt,drawn,active,info,extra){if(drawn)counts.submissions.push({calls:info.render.calls,triangles:info.render.triangles,cpu:extra.renderCpuMs});}}});
 vm.runInContext(functions(sources[which]),ctx);
 return{ctx,counts,tick(value){now=value;ctx.frame(value);}};
}
await test('5：相同120Hz回呼／SPLIT_STEP，修前240view→60cap120view→30cap60view；輸入與物理次數完全相同',()=>{
 const rows=[];for(const [which,cap]of [['before',60],['after',60],['after',30]]){const f=fixture(which,cap);for(let i=1;i<=120;i++)f.tick(i*1000/120);rows.push({which,cap,...f.counts,submissions:undefined,work:f.ctx.presentation.stats()});}
 assert.deepEqual(rows.map(r=>r.input),[120,120,120]);assert.equal(new Set(rows.map(r=>r.steps)).size,1);assert.deepEqual(rows.map(r=>r.renders),[240,120,60]);assert.deepEqual(rows.map(r=>r.projections),[240,2,2]);assert.ok(rows[1].hudWrites<=20);assert.ok(rows[2].hudWrites<=20);return rows;
});
await test('5：實際draw兩視窗共用info reset，採樣合計6calls/200triangles；原本只見第二view3/100',()=>{
 const a=fixture('before'),b=fixture('after');a.tick(1000/60);b.tick(1000/60);assert.equal(a.ctx.renderer.info.render.calls,3);assert.equal(b.counts.submissions[0].calls,6);assert.equal(b.counts.submissions[0].triangles,200);assert.equal(b.ctx.renderer.info.autoReset,true);return{beforeCalls:3,afterCalls:6,afterTriangles:200};
});
await test('5：只有aspect改變才更新projection，固定layout重用同一物件，橫直切換仍正確',()=>{
 const f=fixture('after');f.tick(20);f.tick(40);assert.equal(f.counts.projections,2);const layout=f.ctx.presentation.layout(1200,800);assert.equal(layout,f.ctx.presentation.layout(1200,800));
 f.ctx.innerWidth=600;f.ctx.innerHeight=800;f.tick(60);assert.equal(f.counts.projections,4);const v=f.ctx.presentation.layout(600,800);assert.deepEqual(JSON.parse(JSON.stringify(v)),[{x:0,bottom:400,width:600,height:400,aspect:1.5},{x:0,bottom:0,width:600,height:400,aspect:1.5}]);f.tick(80);assert.equal(f.counts.projections,4);return{stableProjectionUpdates:2,rotatedTotal:4};
});
await test('5：背景／暫停保留原輸入／物理守門，30cap積累draw delta；解析度只調呈現',()=>{
 const f=fixture('after',30);f.tick(8);const draws=f.counts.renders;f.tick(16);f.tick(24);assert.equal(f.counts.renders,draws);f.tick(42);assert.equal(f.counts.renders,draws+2);
 const steps=f.counts.steps,input=f.counts.input;f.ctx.document.hidden=true;f.tick(60);assert.equal(f.counts.steps,steps);assert.equal(f.counts.input,input);f.ctx.document.hidden=false;f.ctx.menu.hidden=false;f.tick(80);assert.equal(f.counts.steps,steps);assert.equal(f.counts.input,input+1);
 const budget=new AsterSplitPresentation();for(let i=0;i<300;i++)budget.resolution.sample(.04,true);assert.ok(budget.resolution.scale<1);assert.deepEqual(budget.stats(),{callbacks:0,inputPolls:0,physicsSteps:0,draws:0,views:0,projectionUpdates:0,hudTicks:0,hudWrites:0});return{scale:budget.resolution.scale,physicsUnchanged:true};
});
report.status=report.cases.every(c=>c.status==='PASS')?'PASS':'FAIL';const output=fileURLToPath(new URL(`aster-perf-split-${Date.now()}.json`,import.meta.url));await writeFile(output,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({status:report.status,output,cases:report.cases.length}));if(report.status!=='PASS')process.exitCode=1;
