/** Rex <game88521@gmail.com>. Local built UI -> CDP HTTP relay -> real API handlers -> stateful Redis REST stand-in. */
import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import {FrontierBrowserHarness,ORIGIN,focus,click,set,protectedSave} from './frontier-browser-harness.mjs';
import {startLanternApi} from './lantern-api-harness.mjs';
const PRIVATE_KEY='taipei-gp-lantern-private-sync-v1';
const files=['src/lantern-cloud-ui.ts','src/lantern-cloud-client.ts','src/lantern-weekly-ui.ts','src/lantern-weekly-run.ts','src/leaderboard-ui.ts','src/lantern-online.css','src/atlas-platform.ts','api/cloud.js','api/weekly.js','api/leaderboard.js','server/lantern-persistence.mjs','shared/lantern-weekly.ts'];
let api,error,heldRequest;const requests=[],failuresByPage=new WeakMap();
function observeRelayFailures(page){
 const failures=new Map();failuresByPage.set(page,failures);
 page.on('Network.loadingFailed',event=>{failures.set(event.requestId,event);if(failures.size>256)failures.delete(failures.keys().next().value);});
}
const h=new FrontierBrowserHarness('lantern-online-browser',new URL(import.meta.url),files,{server:{autoTick:false},beforeNavigate:observeRelayFailures,interceptPatterns:['cloud','weekly','leaderboard'].map(path=>({urlPattern:ORIGIN+'/api/'+path+'*'})),interceptRequest:async(page,{requestId,networkId,request})=>{
 const url=new URL(request.url);if(url.origin!==ORIGIN||!['/api/cloud','/api/weekly','/api/leaderboard'].includes(url.pathname))return false;
 const headers={};for(const[key,value]of Object.entries(request.headers))if(['content-type','authorization','x-sync-account','idempotency-key'].includes(key.toLowerCase()))headers[key]=value;
 const reply=await fetch(api.origin+url.pathname+url.search,{method:request.method,headers,...request.postData===undefined?{}:{body:request.postData}}),body=await reply.text();
 let action='';try{action=JSON.parse(request.postData??'{}').action??'';}catch{}
 requests.push({path:url.pathname,method:request.method,status:reply.status,action,track:url.searchParams.get('track'),rules:url.searchParams.get('rules')});
 if(heldRequest&&url.pathname==='/api/leaderboard'&&url.searchParams.get('dawn-test-abort')==='1'){
  heldRequest.arrived={requestId,networkId};await heldRequest.release;
 }
 try{
  await page.send('Fetch.fulfillRequest',{requestId,responseCode:reply.status,responseHeaders:[{name:'Content-Type',value:'application/json; charset=utf-8'},{name:'Cache-Control',value:'no-store'}],body:Buffer.from(body).toString('base64')},{requestId,responseCode:reply.status,body:'[REDACTED local API response]'});
 }catch(error){
  if(!networkId||!String(error).endsWith('{"code":-32602,"message":"Invalid InterceptionId."}'))throw error;
  const failures=failuresByPage.get(page);
  for(let i=0;i<10&&!failures?.has(networkId);i++)await delay(25);
  const failed=failures?.get(networkId);
  if(failed?.canceled!==true||failed.errorText!=='net::ERR_ABORTED')throw error;
  (h.report.canceledRelayResponses??=[]).push({page:page.label,requestId,networkId,path:url.pathname,method:request.method,canceled:true,errorText:failed.errorText});
 }
 return true;
}});
const settled=p=>p.evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))');
async function press(p,id){await p.evaluate(`document.getElementById(${JSON.stringify(id)}).scrollIntoView({block:'center',inline:'nearest'})`);const q=await p.evaluate(`(()=>{const e=document.getElementById(${JSON.stringify(id)}),r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,hit=document.elementFromPoint(x,y);return{x,y,okay:!e.disabled&&(hit===e||e.contains(hit))};})()`);assert.equal(q.okay,true,id+' reachable');await p.send('Input.dispatchMouseEvent',{type:'mousePressed',x:q.x,y:q.y,button:'left',clickCount:1});await p.send('Input.dispatchMouseEvent',{type:'mouseReleased',x:q.x,y:q.y,button:'left',clickCount:1});}
async function tab(p,name){await p.evaluate(`document.querySelector('[data-tab="${name}"]').click()`);}
async function cloud(p){await tab(p,'records');await p.until('document.querySelector(".m-pane.on")?.dataset.pane==="records"');await p.evaluate('document.getElementById("lantern-cloud-tools").open=true');if(await p.evaluate('!!document.getElementById("lantern-cloud-open")'))await click(p,'lantern-cloud-open');await p.until('!!document.getElementById("lantern-cloud-code")');}
async function weekly(p){await tab(p,'play');await p.evaluate('document.getElementById("lantern-weekly-tools").open=true');if(await p.evaluate('!!document.getElementById("lantern-weekly-open")'))await click(p,'lantern-weekly-open');await p.until('!!document.getElementById("lantern-weekly-name")');}
async function layouts(p,name,selector){
 for(const[width,height]of[[390,844],[844,390]]){await p.send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:true});await settled(p);
  const result=await p.evaluate(`(()=>{const visible=e=>{if(!e.getClientRects().length||e.closest('[hidden]'))return false;for(let p=e.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS'&&!p.open&&!p.querySelector(':scope>summary')?.contains(e))return false;return true;};const nodes=[...document.querySelectorAll(${JSON.stringify(selector+' button, '+selector+' input, '+selector+' select, '+selector+' a[href]')})].filter(visible);const controls=nodes.map(e=>{const target=e.matches('input[type=checkbox]')?e.closest('label')??e:e;target.scrollIntoView({block:'center',inline:'nearest'});const r=target.getBoundingClientRect(),hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return{id:e.id||e.tagName,width:r.width,height:r.height,left:r.left,right:r.right,top:r.top,bottom:r.bottom,hit:!!hit&&(hit===target||target.contains(hit)),labelTarget:target!==e};});return{width:innerWidth,height:innerHeight,documentWidth:document.documentElement.scrollWidth,controls};})()`);
  h.report.layouts.push({stage:name,...result});assert.ok(result.controls.length);assert.ok(result.documentWidth<=width+1,name+' horizontal overflow');for(const c of result.controls){assert.ok(c.width>=44&&c.height>=44,name+' touch target '+JSON.stringify(c));assert.ok(c.left>=-1&&c.right<=width+1&&c.top>=-1&&c.bottom<=height+1,name+' clipped '+JSON.stringify(c));assert.equal(c.hit,true,name+' covered '+JSON.stringify(c));}
  await h.shot(p,`${name}-${width}x${height}.png`);
 }
 await p.send('Emulation.setDeviceMetricsOverride',{width:1280,height:800,deviceScaleFactor:1,mobile:false});
}
try{
 api=await startLanternApi();await h.start(1);const p=h.pages[0];
 h.report.limitations.push('HTTP relay is test-only CDP interception; each REST call is forwarded with Node fetch to actual API handlers backed by the local Redis-command stand-in. Redis/Lua engine, Vercel routing, real identity provider, network and iPhone Safari are not tested.');
 h.report.limitations.push('Private sync codes stay in the isolated browser context and are never returned in reports. Clipboard writes use an in-page fixture. No actual restore, cloud deletion, valid racing proof or leaderboard submission is performed.');
 await p.evaluate(`window.__lanternPrivateKey=${JSON.stringify(PRIVATE_KEY)};window.__lanternOriginalSet=Storage.prototype.setItem;window.__lanternOriginalRemove=Storage.prototype.removeItem;Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>{window.__lanternClipboard=text;}}});`);
 await h.test('雲端真API建立、讀取、上傳與逐類還原預覽不套用本機進度',async()=>{
  await cloud(p);assert.equal(await p.evaluate('document.getElementById("lantern-cloud-code").type'),'password');
  // The fresh seed has no records map. A normal writeSave creates its empty active record.
  // Reapply the unchanged nickname through its existing handler before comparing cloud effects.
  await p.evaluate(`(()=>{const e=document.getElementById('lb-name');e.value=__gp.save.name;e.dispatchEvent(new Event('change',{bubbles:true}));})()`);h.report.seedCanonicalization='Unchanged nickname change invokes the existing save writer before the protected-profile baseline; no racing result is seeded.';await p.evaluate('window.__lanternProfileBefore='+protectedSave);
  await press(p,'lantern-cloud-remember');await click(p,'lantern-cloud-create');await p.until('!document.getElementById("lantern-cloud-read").disabled');
  await p.evaluate(`(()=>{window.__lanternCodeA=document.getElementById('lantern-cloud-code').value;window.__lanternCredA=JSON.parse(localStorage.getItem(__lanternPrivateKey));window.__lanternRawA=localStorage.getItem(__lanternPrivateKey);})()`);
  assert.equal(await p.evaluate('!!__lanternCredA&&__lanternCodeA.includes(".")'),true);
  await click(p,'lantern-cloud-read');await p.until('document.getElementById("lantern-cloud-summary").children.length>0&&!document.getElementById("lantern-cloud-read").disabled');assert.equal(await p.evaluate('document.querySelector("#lantern-cloud-summary dd").textContent'),'0');
  await press(p,'lantern-cloud-consent');await click(p,'lantern-cloud-upload');await p.until('document.getElementById("lantern-cloud-status").textContent.includes("寫入完成")');assert.equal(await p.evaluate('document.querySelector("#lantern-cloud-summary dd").textContent'),'1');
  await click(p,'lantern-cloud-preview');await p.until('document.getElementById("atlas-backup-preview")?.children.length>0');assert.equal(await p.evaluate('document.getElementById("atlas-backup-confirm").checked'),false);assert.equal(await p.evaluate('document.getElementById("atlas-backup-restore").disabled'),true);const profileDiff=await p.evaluate(`(()=>{const before=JSON.parse(__lanternProfileBefore),after=JSON.parse(${protectedSave});return [...new Set([...Object.keys(before),...Object.keys(after)])].filter(k=>JSON.stringify(before[k])!==JSON.stringify(after[k])).map(k=>({key:k,before:before[k],after:after[k]}));})()`);h.report.profileDiff=profileDiff;assert.deepEqual(profileDiff,[]);
  await layouts(p,'cloud','#lantern-cloud-body');return{created:true,readRevision:0,confirmedUploadRevision:1,selectivePreview:true,restoreApplied:false,protectedProgressUnchanged:true};
 });
 await h.test('壞碼與503連結不丟原憑證；storage拒絕時回復原帳戶',async()=>{
  api.clock.value+=61000;await p.evaluate(`(async()=>{const r=await fetch('/api/cloud',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'create'})});if(!r.ok)throw Error('fixture create failed');window.__lanternCredB=await r.json();window.__lanternCodeB=__lanternCredB.accountId+'.'+__lanternCredB.recoveryKey;})()`);
  const before=requests.length;await set(p,'lantern-cloud-code','bad-private-code');await click(p,'lantern-cloud-link');await p.until('document.getElementById("lantern-cloud-status").textContent.includes("格式無效")');assert.equal(requests.length,before);assert.equal(await p.evaluate('localStorage.getItem(__lanternPrivateKey)===__lanternRawA'),true);
  await p.evaluate('void(document.getElementById("lantern-cloud-code").value=__lanternCodeB)');api.setMode('error');try{await click(p,'lantern-cloud-link');await p.until('document.getElementById("lantern-cloud-status").textContent.includes("503")');assert.equal(await p.evaluate('localStorage.getItem(__lanternPrivateKey)===__lanternRawA'),true);assert.equal(await p.evaluate('document.body.textContent.includes("LOCAL_SECRET_DO_NOT_EXPOSE")'),false);}finally{api.setMode('normal');}
  await press(p,'lantern-cloud-remember');await p.evaluate(`Storage.prototype.setItem=function(k,v){if(this===sessionStorage&&k===__lanternPrivateKey)throw new DOMException('fixture-storage-denied','QuotaExceededError');return __lanternOriginalSet.call(this,k,v);};`);
  try{await click(p,'lantern-cloud-link');await p.until('!document.getElementById("lantern-cloud-link").disabled');assert.equal(await p.evaluate('localStorage.getItem(__lanternPrivateKey)===__lanternRawA&&sessionStorage.getItem(__lanternPrivateKey)===null'),true);}finally{await p.evaluate('Storage.prototype.setItem=__lanternOriginalSet;');}
  await press(p,'lantern-cloud-remember');return{invalidCodeSent:0,upstream503RetainedAccount:true,storageDeniedRetainedAccount:true,upstreamDetailsLeaked:false};
 });
 await h.test('跨頁帳戶storage事件清掉舊預覽與上傳同意，不向新帳戶寫入舊資料',async()=>{
   await p.evaluate('void(document.getElementById("lantern-cloud-code").value=__lanternCodeA)');await click(p,'lantern-cloud-link');await p.until('!document.getElementById("lantern-cloud-link").disabled&&document.getElementById("lantern-cloud-summary").children.length>0');
   // Linking verifies the account; uploading additionally requires an explicit current comparison.
   await click(p,'prism-cloud-compare-button');await p.until('!document.getElementById("prism-cloud-comparison").hidden&&!document.getElementById("prism-cloud-compare-button").disabled&&!document.getElementById("lantern-cloud-consent").disabled');assert.equal(await p.evaluate('document.getElementById("lantern-cloud-consent").checked'),false);
   await press(p,'lantern-cloud-consent');assert.equal(await p.evaluate('document.getElementById("lantern-cloud-upload").disabled'),false);
  const puts=requests.filter(r=>r.path==='/api/cloud'&&r.method==='PUT').length;
  await p.evaluate(`localStorage.setItem(__lanternPrivateKey,JSON.stringify(__lanternCredB));dispatchEvent(new StorageEvent('storage',{key:__lanternPrivateKey,storageArea:localStorage}));`);
  const hiddenReplays=await p.evaluate(`(()=>{const e=document.getElementById('prism-cloud-replays');return{hidden:e.hidden,display:getComputedStyle(e).display,rects:e.getClientRects().length};})()`);assert.deepEqual(hiddenReplays,{hidden:true,display:'none',rects:0});h.report.accountChangedReplayVisibility=hiddenReplays;
  const cleared=await p.evaluate(`({accountB:JSON.parse(localStorage.getItem(__lanternPrivateKey)).accountId===__lanternCredB.accountId,consent:document.getElementById('lantern-cloud-consent').checked,summary:document.getElementById('lantern-cloud-summary').children.length,uploadDisabled:document.getElementById('lantern-cloud-upload').disabled,previewDisabled:document.getElementById('lantern-cloud-preview').disabled})`);assert.deepEqual(cleared,{accountB:true,consent:false,summary:0,uploadDisabled:true,previewDisabled:true});await p.evaluate('document.getElementById("lantern-cloud-upload").click()');assert.equal(requests.filter(r=>r.path==='/api/cloud'&&r.method==='PUT').length,puts);
  await click(p,'lantern-cloud-read');await p.until('document.getElementById("lantern-cloud-summary").children.length>0&&!document.getElementById("lantern-cloud-read").disabled');assert.equal(await p.evaluate('document.querySelector("#lantern-cloud-summary dd").textContent'),'0');assert.equal(await p.evaluate(protectedSave+'===__lanternProfileBefore'),true);return{accountChanged:true,staleSummaryCleared:true,consentReset:true,crossAccountPuts:0,newAccountRevision:0};
 });
 try{await h.test('全部24圖可切經典與2026榜，舊榜限定台北且唯讀',async()=>{
  await tab(p,'records');await click(p,'btn-lb');await p.until('!!document.getElementById("lb-track")&&!document.getElementById("lb-status").textContent.includes("讀取中")');const tracks=await p.evaluate('[...document.getElementById("lb-track").options].map(o=>({id:o.value,name:o.textContent}))');assert.equal(tracks.length,24);
  for(const rules of['classic','2026']){await set(p,'lb-board',rules);await p.until('!document.getElementById("lb-status").textContent.includes("讀取中")');for(const track of tracks){await set(p,'lb-track',track.id);await p.until(`(()=>{const t=document.getElementById('lb-status').textContent;return t.includes(${JSON.stringify(track.name)})&&t.includes(${JSON.stringify(rules==='classic'?'經典':'2026')})&&!t.includes('讀取中');})()`);assert.ok(requests.some(r=>r.path==='/api/leaderboard'&&r.track===track.id&&r.rules===rules&&r.status===200));}}
  await set(p,'lb-board','legacy');await p.until('document.getElementById("lb-track").disabled');assert.equal(await p.evaluate('document.getElementById("lb-track").value'),'taipei');assert.equal(await p.evaluate('getComputedStyle(document.getElementById("lb-submit")).display'),'none');await set(p,'lb-board','classic');await p.until('!document.getElementById("lb-track").disabled');await layouts(p,'leaderboard','#lb-page');await click(p,'lb-close');return{maps:24,ruleViews:2,combinationsChecked:48,legacyReadOnly:true};
 });}catch(e){error??=e;await h.shot(p,'leaderboard-layout-failure.png');if(await p.evaluate('!document.getElementById("lb-page").classList.contains("hidden")'))await click(p,'lb-close');}
 await h.test('每週三站好友盃真API建立、另一帳戶加入及不含私碼的邀請連結',async()=>{
  await weekly(p);await set(p,'lantern-weekly-name','本機驗證好友盃');await click(p,'lantern-weekly-create');await p.until('document.getElementById("lantern-weekly-result").querySelectorAll("ol a[href]").length===3&&!document.getElementById("lantern-weekly-create").disabled');await p.evaluate('window.__lanternCupCode=document.getElementById("lantern-weekly-code").value');
  // The prior account-switch case ended on B; use A as the distinct joining account.
  await p.evaluate(`localStorage.setItem(__lanternPrivateKey,JSON.stringify(__lanternCredA));dispatchEvent(new StorageEvent('storage',{key:__lanternPrivateKey,storageArea:localStorage}));`);await click(p,'lantern-weekly-join');await p.until('document.getElementById("lantern-weekly-result").textContent.includes("2/16人")');await click(p,'lantern-weekly-share');assert.equal(await p.evaluate(`(()=>{const u=new URL(__lanternClipboard);return u.origin===location.origin&&u.searchParams.get('weekly')===__lanternCupCode&&[...u.searchParams.keys()].join(',')==='weekly'&&!__lanternClipboard.includes(__lanternCredA.recoveryKey)&&!__lanternClipboard.includes(__lanternCredB.recoveryKey);})()`),true);
  await layouts(p,'weekly','#lantern-weekly-body');return{created:true,distinctAccounts:2,stages:3,privateCodeInInvite:false};
 });
 await h.test('從好友盃真連結進入並啟用挑戰，沒有有效圈時無法提交',async()=>{
  const href=await p.evaluate('document.querySelector("#lantern-weekly-result ol a[href]").href'),url=new URL(href);assert.equal(url.origin,ORIGIN);url.searchParams.set('q','low');url.searchParams.set('notraffic','');await focus(p);await p.send('Page.navigate',{url:url.href});await p.until('!!window.__gp&&!document.getElementById("btn-start").disabled&&!!document.getElementById("lantern-weekly-arm")',180000);
  await click(p,'lantern-weekly-arm');await p.until('document.getElementById("lantern-weekly-run-status").textContent.includes("已啟用")');assert.equal(await p.evaluate('document.getElementById("lantern-weekly-submit").disabled'),true);const submissions=requests.filter(r=>r.path==='/api/weekly'&&r.action==='submit').length;await p.evaluate('document.getElementById("lantern-weekly-submit").click()');assert.equal(requests.filter(r=>r.path==='/api/weekly'&&r.action==='submit').length,submissions);assert.ok(requests.some(r=>r.path==='/api/weekly'&&r.action==='start'&&r.status===201));await layouts(p,'weekly-run','#lantern-weekly-session');return{realInviteNavigation:true,serverAttemptArmed:true,validLapCompleted:false,submitDisabled:true,submissionRequestsWithoutLap:0};
 });
 await h.test('本機取消的榜單請求要有同一原生網路識別碼與 ERR_ABORTED',async()=>{
  let release;heldRequest={arrived:null,release:new Promise(resolve=>{release=resolve;})};
  try{
   await p.evaluate(`(()=>{window.__lanternAbort=new AbortController();window.__lanternAbortResult=null;
    fetch('/api/leaderboard?rules=classic&track=taipei&dawn-test-abort=1',{signal:__lanternAbort.signal})
     .then(()=>{__lanternAbortResult='fulfilled';},error=>{__lanternAbortResult=error.name;});return true;})()`);
   for(let i=0;i<200&&!heldRequest.arrived;i++)await delay(25);
   const ids=heldRequest.arrived;assert.ok(ids?.networkId,'local relay received a real network request');
   await p.evaluate('void __lanternAbort.abort()');await p.until('__lanternAbortResult!==null');
   assert.equal(await p.evaluate('__lanternAbortResult'),'AbortError');
   release();
   for(let i=0;i<200&&!h.report.canceledRelayResponses?.some(row=>row.networkId===ids.networkId);i++)await delay(25);
   const receipt=h.report.canceledRelayResponses?.find(row=>row.networkId===ids.networkId);
   assert.equal(receipt?.requestId,ids.requestId);assert.equal(receipt?.errorText,'net::ERR_ABORTED');return receipt;
  }finally{release();heldRequest=null;}
 });
}catch(e){error=e;}finally{h.report.restRequests=requests;if(api){h.report.localApiCommandCount=api.trace.length;h.report.localApiEndpointUsed=true;}await h.finish(error);await api?.close();}
