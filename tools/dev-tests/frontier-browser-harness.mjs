// Local-only Chrome/WS harness. Does not launch or close the user's browser.
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import path from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {fileURLToPath} from 'node:url';
import {createMultiplayerServer} from '../../server/index.mjs';
import {CdpConnection,click,focus} from './multiplayer-ui-cdp.mjs';
import {startAudit,finishAudit} from './summit-workshop-audit.mjs';
import {installPrismLocalNetwork,verifyPrismLocalNetwork} from './prism-local-network.mjs';
export {click,focus};
// Test actual element references, including dynamically created controls without IDs.
export async function layout(page,stage,section,report,evidence){
 for(const[width,height]of[[390,844],[844,390],[844,220]]){
  await page.send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:true});
  const result=await page.evaluate(`(()=>{window.scrollTo(0,0);const visible=e=>{if(!e.getClientRects().length||e.hidden)return false;for(let p=e.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS'&&!p.open&&!p.querySelector(':scope > summary')?.contains(e))return false;return true;};const elements=[...document.querySelectorAll(${JSON.stringify(section+' button, '+section+' input, '+section+' select')})].filter(visible),controls=elements.map((e,index)=>{e.scrollIntoView({block:'center',inline:'nearest'});const r=e.getBoundingClientRect(),hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return{id:e.id||e.tagName.toLowerCase()+'-'+index,label:(e.textContent||e.getAttribute('aria-label')||'').slice(0,60),width:r.width,height:r.height,left:r.left,right:r.right,top:r.top,bottom:r.bottom,reachable:!!hit&&(hit===e||e.contains(hit))};});return{width:innerWidth,height:innerHeight,documentWidth:document.documentElement.scrollWidth,controls};})()`);
  assert.ok(result.documentWidth<=width+1,stage+' overflow '+JSON.stringify(result));assert.ok(result.controls.length>0);
  for(const c of result.controls){assert.ok(c.width>=44&&c.height>=44,stage+' target '+JSON.stringify(c));assert.ok(c.left>=-1&&c.right<=width+1&&c.top>=-1&&c.bottom<=height+1,stage+' inaccessible '+JSON.stringify(c));assert.equal(c.reachable,true,stage+' covered '+JSON.stringify(c));}
  report.layouts.push({stage,...result});const name=stage+'-'+width+'x'+height+'.png',shot=await page.send('Page.captureScreenshot',{format:'png'});await writeFile(path.join(evidence,name),Buffer.from(shot.data,'base64'));report.screenshots.push(name);
 }
 await page.send('Emulation.setDeviceMetricsOverride',{width:1280,height:800,deviceScaleFactor:1,mobile:false});await page.evaluate('window.scrollTo(0,0)');
}
export const ROOT=fileURLToPath(new URL('../../',import.meta.url)),ORIGIN='http://127.0.0.1:4317',WS='ws://127.0.0.1:4320';
export const protectedSave='JSON.stringify({best:__gp.save.best,gpBest:__gp.save.gpBest,records:__gp.save.records,taxi:__gp.save.taxi,stats:__gp.save.stats,freePos:__gp.save.freePos,damage:__gp.save.damage,progress:__gp.save.progress})';
export const set=(p,id,value)=>p.evaluate(`(()=>{const e=document.getElementById(${JSON.stringify(id)});e.value=${JSON.stringify(value)};e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));})()`);
function interceptLocalRequests(page,report,interceptRequest){
 const failures=new Map();
 page.on('Network.loadingFailed',event=>{failures.set(event.requestId,event);if(failures.size>256)failures.delete(failures.keys().next().value);});
 page.on('Fetch.requestPaused',async event=>{
  const{requestId,request,networkId}=event;
  if(interceptRequest&&await interceptRequest(page,event))return;
  const u=new URL(request.url),okay=[ORIGIN,WS.replace('ws:','http:')].includes(u.origin)||['about:','data:','blob:'].includes(u.protocol);
  if(!okay)report.externalRequests.push(request.url);
  try{await page.send(okay?'Fetch.continueRequest':'Fetch.failRequest',{requestId,...okay?{}:{errorReason:'BlockedByClient'}});}
  catch(error){
   const diagnostic={page:page.label,requestId,networkId:networkId??null,resourceType:event.resourceType,path:u.pathname,lastCompletedCase:report.cases.at(-1)?.name??'bootstrap',error:String(error)};
   // Reload can cancel a paused request before continueRequest reaches Chrome.
   // Require Chrome's cancellation for this exact networkId; an unknown/still-live
   // interception, a blocked external request, or any other CDP error still fails.
   if(!okay||!networkId||!String(error).endsWith('{"code":-32602,"message":"Invalid InterceptionId."}')){(report.unresolvedInterceptions??=[]).push(diagnostic);throw error;}
   for(let i=0;i<10&&!failures.has(networkId);i++)await delay(25);
   const failed=failures.get(networkId);
   if(failed?.canceled!==true||failed.errorText!=='net::ERR_ABORTED'){
    (report.unresolvedInterceptions??=[]).push({...diagnostic,failed:failed??null,recentFailures:[...failures.values()].slice(-4)});
    throw error;
   }
   (report.canceledInterceptions??=[]).push({page:page.label,requestId,networkId,errorText:failed.errorText,canceled:true});
  }
 });
}
export class FrontierBrowserHarness{
 constructor(name,script,files,options={}){this.name=name;this.script=script;this.files=[...new Set([...files,'tools/dev-tests/frontier-browser-harness.mjs','tools/dev-tests/prism-local-network.mjs'])];this.options=options;this.pages=[];this.contexts=[];this.report={status:'RUNNING',localOnly:true,realPhoneUsed:false,externalRequests:[],exceptions:[],cases:[],screenshots:[],layouts:[],limitations:['桌面Chrome獨立context與尺寸模擬，不是真機／跨網路或人工全程試駕；fixture由個案另外明示。']};}
 async start(count=2){
  Object.assign(this.report,await startAudit(ROOT,this.script,this.files));this.report.sourceDistBuild=(await readFile(path.join(ROOT,'dist/sw.js'),'utf8')).match(/const VERSION = '([a-f0-9]{12})'/)?.[1];assert.ok(this.report.sourceDistBuild);
  const sw=await fetch(ORIGIN+'/sw.js',{cache:'no-store',redirect:'error'});assert.equal(sw.status,200);this.report.build=(await sw.text()).match(/const VERSION = '([a-f0-9]{12})'/)?.[1];assert.equal(this.report.build,this.options.expectedPreviewBuild??this.report.sourceDistBuild,'Local preview must serve the intended actual build, never a stale dist.');
  this.evidence=path.join(ROOT,'tools/dev-tests',this.name+'-evidence-'+Date.now());await mkdir(this.evidence);this.report.evidence=path.relative(ROOT,this.evidence).replaceAll('\\','/');
  this.app=createMultiplayerServer({allowedOrigins:[ORIGIN],prewarmCityRace:false,...this.options.server});await new Promise((res,rej)=>{this.app.httpServer.once('error',rej);this.app.httpServer.listen(4320,'127.0.0.1',res);});
  const cdp='http://127.0.0.1:'+(process.env.GP_MULTIPLAYER_CDP_PORT??9334),meta=await(await fetch(cdp+'/json/version')).json();this.browser=new CdpConnection(meta.webSocketDebuggerUrl,this.name,this.report);
  for(let i=0;i<count;i++){
   console.log(JSON.stringify({case:'bootstrap',page:i+1,total:count,phase:'started'}));
   const context=(await this.browser.send('Target.createBrowserContext')).browserContextId;this.contexts.push(context);const t=await this.browser.send('Target.createTarget',{url:'about:blank',browserContextId:context}),targets=await(await fetch(cdp+'/json')).json(),target=targets.find(q=>q.id===t.targetId),p=new CdpConnection(target.webSocketDebuggerUrl,this.name+'-'+i,this.report);this.pages.push(p);
   p.on('Runtime.exceptionThrown',e=>this.report.exceptions.push(e.exceptionDetails));p.on('Network.webSocketCreated',({url})=>{const u=new URL(url);if(u.origin!==WS)this.report.externalRequests.push(url);});
   for(const method of['Page.enable','Runtime.enable','Network.enable'])await p.send(method);await p.send('Network.setBypassServiceWorker',{bypass:true});await installPrismLocalNetwork(p,this.report);
   if(this.options.interceptRequest){
    const patterns=this.options.interceptPatterns;assert.ok(Array.isArray(patterns)&&patterns.length&&patterns.every(p=>typeof p.urlPattern==='string'&&/^http:\/\/127\.0\.0\.1:4317\/api\/[a-z]+\*$/.test(p.urlPattern)),'API relay must declare exact local endpoint patterns');
    interceptLocalRequests(p,this.report,this.options.interceptRequest);await p.send('Fetch.enable',{patterns});this.report.fetchRelayPatterns=patterns;
   }
   if(i===0)await verifyPrismLocalNetwork(this.browser,cdp,context,this.report);
   await p.send('Emulation.setDeviceMetricsOverride',{width:1280,height:800,deviceScaleFactor:1,mobile:false});
   await p.send('Page.addScriptToEvaluateOnNewDocument',{source:`(()=>{if(location.origin!==${JSON.stringify(ORIGIN)})return;if(!sessionStorage.getItem('__frontierSeed')){localStorage.setItem('taipei-gp-v2',JSON.stringify({schema:3,best:null,sectors:[null,null,null],ghost:null,opts:{sound:false,quali:false},taxi:{money:12345,trips:2},quality:'low',touch:'off',tutDone:true,car:'sedan'}));sessionStorage.setItem('__frontierSeed','1');}window.__frontierWire=[];window.__frontierSockets=[];const Native=WebSocket;window.WebSocket=class extends Native{constructor(url,protocols){if(new URL(String(url),location.href).origin!==${JSON.stringify(WS)})throw Error('Frontier browser blocked nonlocal WS');super(url,protocols);__frontierSockets.push(this);const send=this.send.bind(this);this.send=value=>{try{__frontierWire.push(JSON.parse(value));if(__frontierWire.length>3000)__frontierWire.shift();}catch{}return send(value);};}};})()`});
   const afterReady=await this.options.beforeNavigate?.(p,i);
   await p.send('Page.navigate',{url:ORIGIN+'/?q=low&notraffic'});await p.until('!!window.__gp&&!document.getElementById("btn-start").disabled&&!!document.getElementById("btn-expedition-social")',180000);if(afterReady)await afterReady();await p.evaluate('__gp.renderer.setPixelRatio(.3);__gp.renderer.setSize(320,180,false);window.__frontierProtected='+protectedSave+';window.__frontierOriginal={x:__gp.fcar.x,z:__gp.fcar.z,y:__gp.fcar.y,h:__gp.fcar.h}');
   console.log(JSON.stringify({case:'bootstrap',page:i+1,total:count,phase:'ready'}));
  }return this;
 }
 async test(name,fn){try{this.report.cases.push({name,status:'PASS',details:await fn()});}catch(e){this.report.cases.push({name,status:'FAIL',error:String(e.stack)});throw e;}finally{console.log(JSON.stringify(this.report.cases.at(-1)));}}
 async shot(p,name){const s=await p.send('Page.captureScreenshot',{format:'png'});await writeFile(path.join(this.evidence,name),Buffer.from(s.data,'base64'));this.report.screenshots.push(name);}
 async social(p,mode='cruise'){await focus(p);await p.evaluate('document.getElementById("atlas-modes").open=true');await click(p,'atlas-launch-'+mode);await p.until('!!document.getElementById("social-mode")&&!document.getElementById("expedition-social-overlay").classList.contains("hidden")',180000);}
 async pair(mode='cruise',count=2){const a=this.pages[0];await this.social(a,mode);await set(a,'social-name','甲號車手');await click(a,'social-create');await a.until('__gp.expeditionSocial.client.room?.phase==="lobby"',180000);const code=await a.evaluate('__gp.expeditionSocial.client.room.code');for(let i=1;i<count;i++){const p=this.pages[i];await this.social(p,mode);await set(p,'social-name','車手'+(i+1));await set(p,'social-code',code);await click(p,'social-join');await p.until(`__gp.expeditionSocial.client.room?.players.length===${i+1}`,180000);}await a.until(`__gp.expeditionSocial.client.room?.players.length===${count}`);return this.app.socialService.rooms.get(code);}
 async startSocial(count=2){for(let i=count-1;i>=0;i--){await focus(this.pages[i]);await click(this.pages[i],'social-ready');}await this.pages[0].until('!document.getElementById("social-start").disabled');await focus(this.pages[0]);await click(this.pages[0],'social-start');for(const p of this.pages.slice(0,count))await p.until('__gp.expeditionSocial.client.room?.phase==="running"',15000);}
 async socialPanel(p){await focus(p);if(await p.evaluate('document.getElementById("expedition-social-overlay").classList.contains("hidden")')){await p.evaluate('document.getElementById("expedition-social-hud").open=true');await click(p,'social-hud-room');}}
 async leaveSocial(p){await this.socialPanel(p);await click(p,'social-leave');await p.until('!__gp.expeditionSocial.active&&!__gp.expeditionSocial.client.room');await click(p,'social-close');}
 async finish(error){
  if(error){this.report.fatal=String(error.stack??error);if(this.pages[0])await this.shot(this.pages[0],'failure.png').catch(()=>{});}
  for(const context of this.contexts)await this.browser?.send('Target.disposeBrowserContext',{browserContextId:context}).catch(e=>this.report.cleanupError=String(e));for(const p of this.pages)p.close();this.browser?.close();await this.app?.close();this.report.cleanupComplete=!!this.app&&!this.app.httpServer.listening;
  await finishAudit(ROOT,this.script,this.report);this.report.summary={PASS:this.report.cases.filter(c=>c.status==='PASS').length,FAIL:this.report.cases.filter(c=>c.status==='FAIL').length};this.report.status=!this.report.fatal&&!this.report.summary.FAIL&&!this.report.cleanupError&&!this.report.externalRequests.length&&!this.report.exceptions.length&&this.report.cleanupComplete&&this.report.sourceUnchangedDuringTests&&this.report.scriptUnchangedDuringTests?'PASS':'FAIL';const bytes=JSON.stringify(this.report,null,2)+'\n';await writeFile(path.join(ROOT,'tools/dev-tests',this.name+'-result.json'),bytes);if(this.evidence)await writeFile(path.join(this.evidence,'report.json'),bytes);console.log(JSON.stringify({status:this.report.status,...this.report.summary,build:this.report.build,fatal:this.report.fatal}));if(this.report.status!=='PASS')process.exitCode=1;return this.report;
 }
}
