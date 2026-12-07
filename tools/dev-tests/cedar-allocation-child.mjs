// Isolated Node/V8 presentation benchmark. The same fixed poses; no GPU or simulation/phone claim.
import assert from 'node:assert/strict';
import {Session} from 'node:inspector';
import {performance,PerformanceObserver} from 'node:perf_hooks';
import {readFile} from 'node:fs/promises';
import {stripTypeScriptTypes} from 'node:module';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import * as THREE from 'three';
import {createCedarBaseline} from './cedar-baseline-source.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url)),mode=process.argv[2];assert.ok(['before','after'].includes(mode));assert.equal(typeof global.gc,'function');
const baseline=await createCedarBaseline(root),raw=mode==='before'?(await baseline.rawSource('src/traffic.ts')).toString('utf8'):await readFile(path.join(root,'src/traffic.ts'),'utf8'),code=stripTypeScriptTypes(raw,{mode:'transform'});
function block(pattern){const match=pattern.exec(code);assert.ok(match);let at=code.indexOf('{',match.index)+1,depth=1;for(;at<code.length&&depth;at++){if(code[at]==='{')depth++;else if(code[at]==='}')depth--;}assert.equal(depth,0);return code.slice(match.index,at);}
const render=Function('THREE','prismReduceFlashes','KIND_LEN',`${code.includes('function cedarTrafficScratch')?block(/function cedarTrafficScratch\(\)\s*\{/):''};const CEDAR_LIGHT_SIDES=[[-.6,.6],[-.6,.6],[-.9,.9],[0],[-.6,.6]];return ({${block(/(?:^|\n)\s*render\([^\n]*?\)\s*\{/ )}}).render;`)(THREE,()=>false,[4.6,4.6,11,1.9,4.3]);
const geometry=new THREE.BoxGeometry(1,1,1),material=new THREE.MeshBasicMaterial(),mesh=()=>new THREE.InstancedMesh(geometry,material,256),agents=[];
for(let i=0;i<25;i++)agents.push({alive:i%7!==0,kind:i%5,x:i*3,z:-i*2,y:i%3,h:i*.16,vh:i*.1,kh:.03,kx:.1,kz:-.1,fall:i%5===3?.1:0,laneBlink:i%3===0?1:0,laneSide:1,blink:i%4===0?-1:0,color:new THREE.Color(i%2?'#c73d62':'#547fa9'),e:{way:{e:i%2},ya:i%2,yb:2,len:30}});
const state={agents,renderVisible:true,lightsOn:true,t:1,meshes:Array.from({length:5},()=>({paint:mesh(),fixed:mesh()})),blob:mesh(),carLights:mesh()};for(let i=0;i<100;i++)render.call(state,1/60);global.gc();await new Promise(setImmediate);
let gcCount=0,gcMs=0;const observer=new PerformanceObserver(list=>{for(const event of list.getEntries()){gcCount++;gcMs+=event.duration;}});observer.observe({entryTypes:['gc']});
const session=new Session();session.connect();const post=(method,params={})=>new Promise((resolve,reject)=>session.post(method,params,(error,value)=>error?reject(error):resolve(value)));
await post('HeapProfiler.startSampling',{samplingInterval:8192,includeObjectsCollectedByMajorGC:true,includeObjectsCollectedByMinorGC:true});
const callbacks=50000,start=performance.now();for(let frame=0;frame<callbacks;frame++){state.t=frame/60;state.lightsOn=frame%120<60;for(let i=0;i<agents.length;i++){agents[i].h=i*.16+frame*.0001;agents[i].x=i*3+frame*.001;}render.call(state,1/60);}const elapsedMs=performance.now()-start;
const {profile}=await post('HeapProfiler.stopSampling');await new Promise(setImmediate);await new Promise(setImmediate);observer.disconnect();session.disconnect();const sampledAllocationBytes=profile.samples.reduce((n,sample)=>n+sample.size,0);
console.log(JSON.stringify({mode,callbacks,agents:agents.length,elapsedMs,updateCpuMeanMs:elapsedMs/callbacks,sampledAllocationBytes,sampledAllocationBytesPerCallback:sampledAllocationBytes/callbacks,sampledAllocationBytesPerSecond:sampledAllocationBytes/(elapsedMs/1000),gcCount,gcMs,heapSamplingInterval:8192,includesCollectedObjects:true,baselineRevision:baseline.revision,realThreeApi:true,gpuUsed:false,physicsUpdated:false}));
