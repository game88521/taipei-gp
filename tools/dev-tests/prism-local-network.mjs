// Rex <game88521@gmail.com>. Native CDP allowlist; no blanket interception or ignored errors.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {CdpConnection} from './multiplayer-ui-cdp.mjs';

export const PRISM_LOCAL_HTTP=['http://127.0.0.1:4317','http://127.0.0.1:4320'];
export const PRISM_NATIVE_NETWORK_RULES=[
 ...PRISM_LOCAL_HTTP.map(origin=>({urlPattern:origin+'/*',block:false})),
 {urlPattern:'http://*:*/*',block:true},
 {urlPattern:'https://*:*/*',block:true},
];
export async function installPrismLocalNetwork(page,report){
 // Deliberately no fallback: older Chrome must fail instead of silently allowing
 // requests when ordered block:false URLPattern rules are unavailable.
 await page.send('Network.setBlockedURLs',{urlPatterns:PRISM_NATIVE_NETWORK_RULES});
 page.on('Network.requestWillBeSent',(event,sessionId)=>{
  const u=new URL(event.request.url);
  if(['http:','https:'].includes(u.protocol)&&!PRISM_LOCAL_HTTP.includes(u.origin)){
   report.externalRequests.push(event.request.url);
   (report.nativeBlockedAttempts??=[]).push({url:event.request.url,requestId:event.requestId,sessionId:sessionId??null});
  }
 });
 page.on('Target.attachedToTarget',async({sessionId,targetInfo,waitingForDebugger})=>{
  assert.equal(targetInfo.type,'worker');assert.equal(waitingForDebugger,true,'worker must be paused before its code runs');
  const proof={targetId:targetInfo.targetId,sessionId,url:targetInfo.url,pausedBeforeRun:true,status:'INSTALLING'};(report.nativeWorkerPolicies??=[]).push(proof);
  await page.send('Network.enable',{}, {},sessionId);
  await page.send('Network.setBlockedURLs',{urlPatterns:PRISM_NATIVE_NETWORK_RULES},{urlPatterns:PRISM_NATIVE_NETWORK_RULES},sessionId);
  proof.status='PASS';await page.send('Runtime.runIfWaitingForDebugger',{}, {},sessionId);
 });
 await page.send('Target.setAutoAttach',{autoAttach:true,waitForDebuggerOnStart:true,flatten:true,filter:[{type:'worker'},{exclude:true}]});
 report.nativeNetworkPolicy={mode:'ordered-native-urlPatterns',rules:PRISM_NATIVE_NETWORK_RULES};
}

/** Prove page and dedicated-worker enforcement with a listening local canary.
 * All attempted blocked URLs use an ephemeral loopback port, never the internet.
 * The actual suite target remains separate; the canary cannot change its save.
 */
export async function verifyPrismLocalNetwork(browser,cdp,context,report){
 const received=[],audit={externalRequests:[],exceptions:[]},token=crypto.randomUUID();let page,targetId;
 const canary=createServer((req,res)=>{received.push(req.url);res.writeHead(200,{'Content-Type':'text/plain','Access-Control-Allow-Origin':'*'});res.end('NETWORK_POLICY_FAILED');});
 await new Promise((resolve,reject)=>{canary.once('error',reject);canary.listen(0,'127.0.0.1',resolve);});
 const blockedOrigin='http://127.0.0.1:'+canary.address().port;
 try{
  ({targetId}=await browser.send('Target.createTarget',{url:'about:blank',browserContextId:context}));
  const targets=await(await fetch(cdp+'/json')).json(),target=targets.find(t=>t.id===targetId);assert.ok(target);
  page=new CdpConnection(target.webSocketDebuggerUrl,'prism-native-network-canary',audit);
  for(const method of['Page.enable','Runtime.enable','Network.enable'])await page.send(method);
  await page.send('Network.setBypassServiceWorker',{bypass:true});await installPrismLocalNetwork(page,audit);
  await page.send('Page.navigate',{url:PRISM_LOCAL_HTTP[0]+'/sw.js?prism-native-canary='+token});
  await page.until('location.origin==='+JSON.stringify(PRISM_LOCAL_HTTP[0])+'&&document.readyState==="complete"');
  const urls={frontend:PRISM_LOCAL_HTTP[0]+'/sw.js?prism-native-fetch='+token,backend:PRISM_LOCAL_HTTP[1]+'/health?prism-native-fetch='+token,blocked:blockedOrigin+'/prism-native-canary?token='+token};
  const state=await page.evaluate(`(async()=>{
   const urls=${JSON.stringify(urls)},probe=async url=>{try{await fetch(url,{mode:'no-cors',cache:'no-store'});return true;}catch{return false;}};
   const page={frontend:await probe(urls.frontend+'&from=page'),backend:await probe(urls.backend+'&from=page'),blocked:await probe(urls.blocked+'&from=page')};
   const source='('+((urls)=>{const probe=async url=>{try{await fetch(url,{mode:'no-cors',cache:'no-store'});return true;}catch{return false;}};const xhr=url=>new Promise(resolve=>{const x=new XMLHttpRequest();x.open('GET',url);x.onload=()=>resolve(true);x.onerror=()=>resolve(false);x.send();});Promise.all([probe(urls.frontend+'&from=worker'),probe(urls.backend+'&from=worker'),probe(urls.blocked+'&from=worker'),xhr(urls.blocked+'&from=worker-xhr')]).then(([frontend,backend,blocked,xhrBlocked])=>postMessage({frontend,backend,blocked,xhrBlocked}));}).toString()+')('+JSON.stringify(urls)+')';
   const workerURL=URL.createObjectURL(new Blob([source],{type:'text/javascript'})),worker=new Worker(workerURL);
   try{return{page,worker:await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('native network worker canary timeout')),10000);worker.onmessage=e=>{clearTimeout(timer);resolve(e.data);};worker.onerror=e=>{clearTimeout(timer);reject(Error(e.message));};})};}finally{worker.terminate();URL.revokeObjectURL(workerURL);}
  })()`);
  const proof={status:'FAIL',page:state.page,worker:state.worker,blockedOrigin,blockedRequestsReceived:received.length,auditedBlockedAttempts:audit.nativeBlockedAttempts,workerPolicies:audit.nativeWorkerPolicies,noPublicNetworkUsed:true};(report.nativeNetworkCanaries??=[]).push(proof);
  assert.deepEqual(state.page,{frontend:true,backend:true,blocked:false});
  assert.deepEqual(state.worker,{frontend:true,backend:true,blocked:false,xhrBlocked:false});
  assert.deepEqual(received,[],'blocked loopback canary must receive zero requests');
  assert.ok(audit.externalRequests.some(url=>url===urls.blocked+'&from=page'),'record the exact blocked page attempt');
  assert.ok(audit.externalRequests.some(url=>url===urls.blocked+'&from=worker'),'record the exact blocked worker fetch attempt');
  assert.ok(audit.externalRequests.some(url=>url===urls.blocked+'&from=worker-xhr'),'record the exact blocked worker XHR attempt');
  assert.ok(audit.nativeWorkerPolicies?.length&&audit.nativeWorkerPolicies.every(worker=>worker.status==='PASS'),'dedicated worker policy installed before execution');assert.deepEqual(audit.exceptions,[]);proof.status='PASS';
 }finally{
  if(targetId)await browser.send('Target.closeTarget',{targetId});page?.close();
  await new Promise((resolve,reject)=>canary.close(error=>error?reject(error):resolve()));
 }
}
