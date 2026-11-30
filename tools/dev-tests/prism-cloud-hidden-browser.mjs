// Rex <game88521@gmail.com>. Built local cloud entry only; no API account, room or service on port4320.
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {CdpConnection,click} from './multiplayer-ui-cdp.mjs';
import {startAudit,finishAudit} from './summit-workshop-audit.mjs';

const args=process.argv.slice(2);
assert.ok(args.length===0||args.length===1&&args[0]==='--expect-before','Only --expect-before is supported.');
const before=args.length===1,phase=before?'before':'after',origin='http://127.0.0.1:4317',cdpPort=Number(process.env.GP_MULTIPLAYER_CDP_PORT??9336);
assert.equal(cdpPort,9336,'This runner uses the isolated Prism CDP9336 browser.');
const root=fileURLToPath(new URL('../../',import.meta.url)),evidence=path.join(root,'tools/dev-tests',`prism-cloud-hidden-${phase}-evidence-${Date.now()}`);
await mkdir(evidence);
const report={status:'RUNNING',phase,localOnly:true,realPhoneUsed:false,cdpPort,externalRequests:[],apiRequests:[],webSockets:[],exceptions:[],cases:[],screenshots:[],evidence:path.relative(root,evidence).replaceAll('\\','/'),limitations:['One isolated desktop Chrome context opens the actual built cloud entry. No account is created, no cloud API is called, no multiplayer service is started and no phone/Safari result is claimed. The only page instrumentation seeds the normal local profile and blocks nonlocal/API/write fetches and WebSockets.'],...await startAudit(root,new URL(import.meta.url),['src/prism-cloud.css','src/lantern-cloud-ui.ts','src/atlas-platform.ts','src/style.css','dist/index.html','dist/sw.js','tools/dev-tests/multiplayer-ui-cdp.mjs'])};
report.build=(await readFile(path.join(root,'dist/sw.js'),'utf8')).match(/const VERSION = '([a-f0-9]{12})'/)?.[1];
let browser,page,context,error;
async function screenshot(name){const shot=await page.send('Page.captureScreenshot',{format:'png'});await writeFile(path.join(evidence,name),Buffer.from(shot.data,'base64'));report.screenshots.push(name);}
try{
 assert.ok(report.build,'A supported existing dist build is required.');
 const meta=await(await fetch(`http://127.0.0.1:${cdpPort}/json/version`)).json();browser=new CdpConnection(meta.webSocketDebuggerUrl,'prism-cloud-hidden',report);
 context=(await browser.send('Target.createBrowserContext')).browserContextId;
 const targetId=(await browser.send('Target.createTarget',{url:'about:blank',browserContextId:context})).targetId,targets=await(await fetch(`http://127.0.0.1:${cdpPort}/json`)).json(),target=targets.find(t=>t.id===targetId);assert.ok(target);
 page=new CdpConnection(target.webSocketDebuggerUrl,'prism-cloud-hidden-page',report);
 page.on('Runtime.exceptionThrown',e=>report.exceptions.push(e.exceptionDetails));
 page.on('Network.requestWillBeSent',({request})=>{const u=new URL(request.url);if(!['about:','data:','blob:'].includes(u.protocol)&&u.origin!==origin)report.externalRequests.push(request.url);if(u.origin===origin&&u.pathname.startsWith('/api/'))report.apiRequests.push({path:u.pathname,method:request.method});});
 page.on('Network.webSocketCreated',({url})=>report.webSockets.push(url));
 for(const method of['Page.enable','Runtime.enable','Network.enable'])await page.send(method);
 await page.send('Network.setBypassServiceWorker',{bypass:true});await page.send('Network.setCacheDisabled',{cacheDisabled:true});
 await page.send('Emulation.setDeviceMetricsOverride',{width:1280,height:800,deviceScaleFactor:1,mobile:false});
 await page.send('Page.addScriptToEvaluateOnNewDocument',{source:`(()=>{
  if(location.origin!==${JSON.stringify(origin)})return;
  localStorage.setItem('taipei-gp-v2',JSON.stringify({schema:3,best:null,sectors:[null,null,null],ghost:null,opts:{sound:false,quali:false},taxi:{money:12345,trips:2},quality:'low',touch:'off',tutDone:true,car:'sedan'}));
  window.__prismHiddenBlocked=[];const nativeFetch=fetch.bind(window);
  window.fetch=(input,init)=>{const u=new URL(input instanceof Request?input.url:String(input),location.href),method=String(init?.method??(input instanceof Request?input.method:'GET')).toUpperCase();if(u.origin!==location.origin||u.pathname.startsWith('/api/')||!['GET','HEAD'].includes(method)){__prismHiddenBlocked.push({kind:'fetch',path:u.pathname,method});return Promise.reject(new Error('Cloud hidden test blocks APIs, writes and nonlocal fetches.'));}return nativeFetch(input,init);};
  const nativeSocket=WebSocket;window.WebSocket=class extends nativeSocket{constructor(){__prismHiddenBlocked.push({kind:'websocket'});throw new Error('Cloud hidden test does not open WebSockets.');}};
 })()`});
 await page.send('Page.navigate',{url:origin+'/?q=low&notraffic'});await page.until('!!window.__gp&&!document.getElementById("btn-start").disabled&&!!document.getElementById("lantern-cloud-tools")',180000);
 await page.evaluate('document.querySelector(\'[data-tab="records"]\').click();document.getElementById("lantern-cloud-tools").open=true');
 await page.until('document.querySelector(".m-pane.on")?.dataset.pane==="records"');await click(page,'lantern-cloud-open');await page.until('!!document.getElementById("prism-cloud-replays")');
 await page.evaluate('document.getElementById("lantern-cloud-body").scrollIntoView({block:"center"})');
 const state=await page.evaluate(`(()=>{const e=document.getElementById('prism-cloud-replays'),host=document.getElementById('lantern-cloud-body'),code=document.getElementById('lantern-cloud-code'),r=e.getBoundingClientRect();return{hidden:e.hidden,display:getComputedStyle(e).display,rects:e.getClientRects().length,rect:{left:r.left,top:r.top,right:r.right,bottom:r.bottom,width:r.width,height:r.height},cloudOpen:document.getElementById('lantern-cloud-tools').open,hostRects:host.getClientRects().length,codeRects:code.getClientRects().length,codeEmpty:code.value==='',blocked:__prismHiddenBlocked};})()`);
 report.state=state;await screenshot(`cloud-hidden-${phase}-1280x800.png`);
 assert.equal(state.cloudOpen,true);assert.ok(state.hostRects>0&&state.codeRects>0,'Cloud host and normal account input must be visibly mounted.');assert.equal(state.codeEmpty,true);assert.equal(state.hidden,true);assert.deepEqual(state.blocked,[]);
 assert.deepEqual(report.externalRequests,[]);assert.deepEqual(report.apiRequests,[]);assert.deepEqual(report.webSockets,[]);assert.deepEqual(report.exceptions,[]);
 if(before){assert.equal(state.display,'grid');assert.ok(state.rects>0&&state.rect.width>0&&state.rect.height>0,'Before mode must prove the hidden fieldset is still rendered.');}
 else{assert.equal(state.display,'none');assert.equal(state.rects,0);assert.equal(state.rect.width,0);assert.equal(state.rect.height,0);}
 report.cases.push({name:before?'Hidden fieldset is incorrectly rendered by the current built CSS':'Hidden replay fieldset has display none and no layout rectangle',status:'PASS',details:state});
}catch(e){error=e;report.fatal=String(e.stack??e);report.cases.push({name:'Cloud hidden fieldset presentation',status:'FAIL',error:report.fatal});if(page)await screenshot('failure.png').catch(()=>{});}
finally{
 try{if(context){await browser.send('Target.disposeBrowserContext',{browserContextId:context});report.cleanupComplete=true;}else report.cleanupComplete=false;}catch(e){report.cleanupComplete=false;report.cleanupError=String(e);}
 page?.close();browser?.close();await finishAudit(root,new URL(import.meta.url),report);
 report.summary={PASS:report.cases.filter(c=>c.status==='PASS').length,FAIL:report.cases.filter(c=>c.status==='FAIL').length};
 const passed=!error&&!report.exceptions.length&&!report.externalRequests.length&&!report.apiRequests.length&&!report.webSockets.length&&report.cleanupComplete&&report.sourceUnchangedDuringTests&&report.scriptUnchangedDuringTests;
 report.status=passed?(before?'BEFORE_REPRODUCED':'PASS'):'FAIL';const bytes=JSON.stringify(report,null,2)+'\n';await writeFile(path.join(evidence,'report.json'),bytes);await writeFile(new URL(`prism-cloud-hidden-${phase}-result.json`,import.meta.url),bytes);
 console.log(JSON.stringify({status:report.status,build:report.build,...report.summary,state:report.state,evidence:report.evidence}));if(!passed)process.exitCode=1;
}
