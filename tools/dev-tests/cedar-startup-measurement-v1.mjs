// Local-only startup comparison. Capture the immutable reference once, then run current only.
import assert from 'node:assert/strict';
import {readFile,writeFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {setTimeout as delay} from 'node:timers/promises';
import {FrontierBrowserHarness,ROOT,ORIGIN} from './frontier-browser-harness.mjs';

const SCRIPT=fileURLToPath(import.meta.url),CAPTURE=process.argv.includes('--capture-before');
assert.ok(process.argv.slice(2).every(v=>v==='--capture-before'),'Only --capture-before is supported');
assert.ok(!process.env.GP_MULTIPLAYER_CDP_PORT||process.env.GP_MULTIPLAYER_CDP_PORT==='9338','Startup evidence uses CDP 9338 only');
process.env.GP_MULTIPLAYER_CDP_PORT='9338';
const CONTROL='tools/dev-tests/cedar-startup-reference.json';
const BASELINE='07f58cc437c163a6c6adc41b4aff78d1d51fdb78',REFERENCE_BUILD='5f6bf383b38b';
const REFERENCE=path.resolve(ROOT,'../taipei-gp-cedar-reference');
const SUBJECT=CAPTURE?REFERENCE:ROOT;
const DEPENDENCIES=['tools/dev-tests/frontier-browser-harness.mjs','tools/dev-tests/prism-local-network.mjs','tools/dev-tests/multiplayer-ui-cdp.mjs','tools/dev-tests/summit-workshop-audit.mjs'];
const HASH=b=>createHash('sha256').update(b).digest('hex');
const METHOD={
 id:'cedar-startup-main-target-v1',samples:3,origin:ORIGIN,cdpPort:9338,
 viewport:{width:1280,height:800,deviceScaleFactor:1,mobile:false},
 navigation:'/?q=low&notraffic',freshBrowserContexts:true,httpCacheDisabled:true,bypassServiceWorker:true,
 readiness:'first 10ms poll or DOMContentLoaded observing window.__gp, enabled #btn-start, and #btn-expedition-social',
 cpu:'Performance enabled before Page.navigate; main-target ScriptDuration and TaskDuration deltas in ms, ending at first readiness binding receipt; sampling lag is recorded',
 javascript:'main-frame JavaScript responses only; worker target/session/worker-root requests excluded; loadingFinished.encodedDataLength is wire bytes; body SHA-256 must equal served dist asset',
 resources:'report completed-by-readiness wire bytes and eventual wire bytes for all requests started by readiness; unfinished-at-readiness requests are explicit',
 limitations:['same Chrome process; V8 cross-context codecache was not independently verified','n=3 descriptive samples only; no significance or percentile claim','ScriptDuration is included in TaskDuration; they are not added','main-target CPU proxies include no separate parser, worker CPU, or GPU measurement','readiness has 10ms polling granularity plus recorded endpoint sampling lag','preview is local static HTTP, not a real phone or production network'],
};
async function identity(root){
 const rows=[];
 async function walk(dir){for(const entry of(await readdir(path.join(root,dir),{withFileTypes:true})).sort((a,b)=>a.name.localeCompare(b.name))){const file=path.posix.join(dir,entry.name);if(entry.isDirectory())await walk(file);else if(file.endsWith('.js')){const b=await readFile(path.join(root,file));rows.push({file,bytes:b.length,sha256:HASH(b)});}}}
 for(const file of['dist/index.html','dist/sw.js']){const b=await readFile(path.join(root,file));rows.push({file,bytes:b.length,sha256:HASH(b)});}
 await walk('dist/assets');
 const build=(await readFile(path.join(root,'dist/sw.js'),'utf8')).match(/const VERSION = '([a-f0-9]{12})'/)?.[1];
 assert.ok(build);return{root:path.resolve(root),build,files:rows,manifestSha256:HASH(JSON.stringify(rows))};
}
const subject=await identity(SUBJECT),scriptSha256=HASH(await readFile(SCRIPT));
const dependencyHashes=Object.fromEntries(await Promise.all(DEPENDENCIES.map(async f=>[f,HASH(await readFile(path.join(ROOT,f)))])));
const provenance=JSON.parse(await readFile(path.resolve(ROOT,'../cedar-reference-source.json'),'utf8'));
assert.equal(provenance.baseline,BASELINE);assert.equal(path.resolve(provenance.reference),REFERENCE);assert.equal(provenance.copied,1461);
for(const key of['environmentCopied','installed','originalMutated'])assert.equal(provenance[key],false,key);
let reference;
if(CAPTURE){
 assert.equal(subject.build,REFERENCE_BUILD);
 try{await readFile(path.join(ROOT,CONTROL));assert.fail('Reference control already exists; capture never overwrites it');}catch(error){if(error.code!=='ENOENT')throw error;}
}else{
 reference=JSON.parse(await readFile(path.join(ROOT,CONTROL),'utf8'));
 assert.equal(reference.schema,1);assert.equal(reference.kind,'immutable-reference-control');assert.equal(reference.baseline,BASELINE);
 assert.equal(reference.capture.status,'PASS');assert.equal(reference.subject.build,REFERENCE_BUILD);assert.equal(reference.subject.root,REFERENCE);
 assert.deepEqual(reference.method,METHOD);assert.equal(reference.capture.scriptSha256,scriptSha256);assert.deepEqual(reference.capture.dependencyHashes,dependencyHashes);
 assert.equal(reference.samples.length,3);assert.equal(reference.capture.nativeNetworkCanary,'PASS');
 assert.equal(reference.subject.manifestSha256,(await identity(REFERENCE)).manifestSha256,'Immutable reference dist must still match captured control');
 assert.equal(reference.samplesSha256,HASH(JSON.stringify(reference.samples)));
}
const metrics=response=>Object.fromEntries(response.metrics.map(m=>[m.name,m.value]));
const samples=[];
let h;
async function beforeNavigate(p,index){
 // Only one measured app is active at a time; the preceding sample cannot compete via rAF.
 if(index){const prior=h.pages[index-1];await prior.send('Page.navigate',{url:'about:blank'});await prior.until('location.href==="about:blank"');}
 await p.send('Page.bringToFront');await p.send('Network.setCacheDisabled',{cacheDisabled:true});
 const requests=new Map(),workerURLs=new Set();let mainFrame,baseline,settle;
 const complete=new Promise(resolve=>settle=resolve);
 p.on('Page.frameNavigated',(e,s)=>{if(!s&&!e.frame.parentId&&e.frame.url.startsWith(ORIGIN+'/'))mainFrame=e.frame.id;});
 p.on('Target.attachedToTarget',e=>{if(e.targetInfo.type==='worker'&&e.targetInfo.url)workerURLs.add(e.targetInfo.url);});
 p.on('Network.requestWillBeSent',(e,s)=>{if(!s)requests.set(e.requestId,{id:e.requestId,url:e.request.url,type:e.type,frameId:e.frameId,start:e.timestamp,initiator:e.initiator?.type});});
 p.on('Network.responseReceived',(e,s)=>{if(!s){const row=requests.get(e.requestId);if(row)Object.assign(row,{type:e.type,status:e.response.status,mimeType:e.response.mimeType,fromDiskCache:!!e.response.fromDiskCache,fromServiceWorker:!!e.response.fromServiceWorker,fromPrefetchCache:!!e.response.fromPrefetchCache});}});
 p.on('Network.requestServedFromCache',(e,s)=>{if(!s){const row=requests.get(e.requestId);if(row)row.servedFromCache=true;}});
 p.on('Network.loadingFinished',(e,s)=>{if(!s){const row=requests.get(e.requestId);if(row)Object.assign(row,{end:e.timestamp,wireBytes:e.encodedDataLength});}});
 p.on('Network.loadingFailed',(e,s)=>{if(!s){const row=requests.get(e.requestId);if(row)row.failure={errorText:e.errorText,canceled:!!e.canceled};}});
 await p.send('Runtime.addBinding',{name:'__cedarStartupReady'});
 p.on('Runtime.bindingCalled',async(e,s)=>{
  if(s||e.name!=='__cedarStartupReady')return;
  try{
   // Send immediately, before body hashing or any other evaluation can affect the CPU endpoint.
   const endMetrics=metrics(await p.send('Performance.getMetrics')),ready=JSON.parse(e.payload);
   const cutoff=endMetrics.NavigationStart+ready.readyMs/1000;
   const isJS=r=>r.frameId===mainFrame&&!workerURLs.has(r.url)&&r.type!=='Worker'&&(r.type==='Script'||/(?:java|ecma)script/i.test(r.mimeType??'')||/\.m?js(?:[?#]|$)/i.test(r.url));
   const started=[...requests.values()].filter(r=>isJS(r)&&r.start<=cutoff);
   assert.ok(started.length>0,'Actual main-frame JS requests must be observed');
   const unfinishedAtReadiness=started.filter(r=>!r.end||r.end>cutoff).map(r=>({url:r.url,requestId:r.id,startedMs:(r.start-endMetrics.NavigationStart)*1000}));
   for(let wait=0;wait<300&&started.some(r=>!r.end&&!r.failure);wait++)await delay(50);
   for(const row of started){
    assert.equal(row.failure,undefined,JSON.stringify(row));assert.ok(Number.isFinite(row.wireBytes)&&row.wireBytes>0,JSON.stringify(row));assert.equal(row.status,200,JSON.stringify(row));
    for(const key of['fromDiskCache','fromServiceWorker','fromPrefetchCache','servedFromCache'])assert.ok(!row[key],'No cache/SW response: '+JSON.stringify(row));
    const url=new URL(row.url);assert.equal(url.origin,ORIGIN);const relative='dist/'+decodeURIComponent(url.pathname).replace(/^\//,'');
    assert.ok(subject.files.some(f=>f.file===relative),'JS response must name a subject dist asset: '+relative);
    const body=await p.send('Network.getResponseBody',{requestId:row.id});const bytes=Buffer.from(body.body,body.base64Encoded?'base64':'utf8');
    row.bodyBytes=bytes.length;row.bodySha256=HASH(bytes);assert.equal(row.bodySha256,subject.files.find(f=>f.file===relative).sha256,'Served body identity '+row.url);
   }
   const cpu={scriptMs:(endMetrics.ScriptDuration-baseline.ScriptDuration)*1000,taskMs:(endMetrics.TaskDuration-baseline.TaskDuration)*1000};
   assert.ok(cpu.scriptMs>=0&&cpu.taskMs>=cpu.scriptMs,'Nonnegative main-target cumulative CPU deltas');
   const endpointLagMs=(endMetrics.Timestamp-cutoff)*1000;assert.ok(endpointLagMs>=-1,'Endpoint cannot precede readiness');
   const row={sample:index+1,browserContextId:h.contexts[index],readyMs:ready.readyMs,...cpu,endpointLagMs,baselineMetrics:baseline,endMetrics,
    completedByReadinessWireBytes:started.filter(r=>r.end<=cutoff).reduce((n,r)=>n+r.wireBytes,0),
    startedByReadinessWireBytes:started.reduce((n,r)=>n+r.wireBytes,0),startedByReadinessBodyBytes:started.reduce((n,r)=>n+r.bodyBytes,0),
    unfinishedAtReadiness,jsRequests:started,excludedWorkerURLs:[...workerURLs],resourceTimingAtReadiness:ready.resources,readiness:ready.state};
   samples.push(row);console.log(JSON.stringify({case:'startup-sample',mode:CAPTURE?'reference':'current',sample:index+1,readyMs:row.readyMs,scriptMs:row.scriptMs,taskMs:row.taskMs,wireBytes:row.startedByReadinessWireBytes,endpointLagMs}));settle({row});
  }catch(error){settle({error});}
 });
 await p.send('Page.addScriptToEvaluateOnNewDocument',{source:`(()=>{if(location.origin!==${JSON.stringify(ORIGIN)})return;performance.setResourceTimingBufferSize(4000);let done=false,timer;const check=()=>{const button=document.getElementById('btn-start'),social=document.getElementById('btn-expedition-social');if(done||!window.__gp||!button||button.disabled||!social)return;done=true;clearInterval(timer);__cedarStartupReady(JSON.stringify({readyMs:performance.now(),state:{gp:true,startPresent:true,startEnabled:!button.disabled,socialPresent:!!social},resources:performance.getEntriesByType('resource').filter(r=>/\\.m?js(?:[?#]|$)/i.test(r.name)).map(r=>({url:r.name,startTime:r.startTime,responseEnd:r.responseEnd,transferSize:r.transferSize,encodedBodySize:r.encodedBodySize,decodedBodySize:r.decodedBodySize,initiatorType:r.initiatorType}))}));};timer=setInterval(check,10);document.addEventListener('DOMContentLoaded',check,{once:true});check();})()`});
 await p.send('Performance.enable',{timeDomain:'timeTicks'});baseline=metrics(await p.send('Performance.getMetrics'));
 for(const key of['ScriptDuration','TaskDuration','Timestamp'])assert.ok(Number.isFinite(baseline[key]),key);
 return async()=>{const result=await complete;if(result.error)throw result.error;};
}
function stats(values){const raw=[...values],sorted=[...values].sort((a,b)=>a-b);return{raw,min:sorted[0],median:sorted[Math.floor(sorted.length/2)],max:sorted.at(-1)};}
function summary(rows){return Object.fromEntries(['readyMs','scriptMs','taskMs','endpointLagMs','completedByReadinessWireBytes','startedByReadinessWireBytes','startedByReadinessBodyBytes'].map(key=>[key,stats(rows.map(r=>r[key]))]));}
h=new FrontierBrowserHarness(CAPTURE?'cedar-startup-before':'cedar-startup-browser',SCRIPT,[...DEPENDENCIES,...(!CAPTURE?[CONTROL]:[])],{expectedPreviewBuild:CAPTURE?REFERENCE_BUILD:subject.build,server:{autoTick:false},beforeNavigate});
Object.assign(h.report,{method:METHOD,subject,controllerWorkRoot:ROOT,baseline:BASELINE,mode:CAPTURE?'capture-reference':'measure-current',historicalControlIsCurrentPass:false});
let error;
try{
 h.report.chrome=await(await fetch('http://127.0.0.1:9338/json/version')).json();
 await h.start(3);
 await h.test('three fresh uncached main-target startup samples',async()=>{
  assert.equal(samples.length,3);assert.equal(new Set(samples.map(s=>s.browserContextId)).size,3);
  assert.equal(h.report.nativeNetworkCanaries?.[0]?.status,'PASS');assert.equal(h.report.nativeNetworkCanaries[0].blockedRequestsReceived,0);
  assert.deepEqual(await identity(SUBJECT),subject,'Subject dist is unchanged during measurements');
  h.report.samples=samples;h.report.startupSummary=summary(samples);return h.report.startupSummary;
 });
 if(!CAPTURE)await h.test('current samples compared with validated historical reference',async()=>{
  const before=summary(reference.samples),after=summary(samples),comparison=Object.fromEntries(Object.keys(after).map(key=>[key,{beforeMedian:before[key].median,currentMedian:after[key].median,delta:after[key].median-before[key].median,changePercent:before[key].median?(after[key].median/before[key].median-1)*100:null}]));
  h.report.referenceControl={file:CONTROL,sha256:HASH(await readFile(path.join(ROOT,CONTROL))),capturedAt:reference.capture.finishedAt,build:reference.subject.build,countedAsCurrentPass:false};
  h.report.comparison=comparison;return{descriptiveOnly:true,comparison};
 });
}catch(e){error=e;}
const report=await h.finish(error);
if(CAPTURE&&report.status==='PASS'){
 const control={schema:1,kind:'immutable-reference-control',baseline:BASELINE,provenance,method:METHOD,subject,
  capture:{status:report.status,startedAt:report.startedAt,finishedAt:report.finishedAt,scriptSha256,dependencyHashes,chrome:report.chrome,evidence:report.evidence,nativeNetworkCanary:report.nativeNetworkCanaries[0].status,sourceUnchangedDuringTests:report.sourceUnchangedDuringTests,scriptUnchangedDuringTests:report.scriptUnchangedDuringTests},
  samples,samplesSha256:HASH(JSON.stringify(samples)),summary:summary(samples)};
 const bytes=JSON.stringify(control,null,2)+'\n';await writeFile(path.join(ROOT,CONTROL),bytes,{flag:'wx'});await writeFile(path.join(h.evidence,'reference-control.json'),bytes,{flag:'wx'});
 console.log(JSON.stringify({referenceControl:CONTROL,sha256:HASH(bytes),build:subject.build,status:'CAPTURED'}));
}
