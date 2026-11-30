// Local built UI -> actual API handlers -> existing stateful Redis REST stand-in.
import assert from 'node:assert/strict';
import {FrontierBrowserHarness,ORIGIN,click,protectedSave} from './frontier-browser-harness.mjs';
import {startLanternApi} from './lantern-api-harness.mjs';
const files=['src/lantern-cloud-ui.ts','src/prism-cloud.ts','src/prism-cloud.css','src/lantern-cloud-client.ts','api/cloud.js','server/lantern-persistence.mjs'];let api,error;
const trace=[];const h=new FrontierBrowserHarness('prism-cloud-browser',new URL(import.meta.url),files,{server:{autoTick:false},interceptPatterns:[{urlPattern:ORIGIN+'/api/cloud*'}],interceptRequest:async(page,{requestId,request})=>{
 const u=new URL(request.url);if(u.origin!==ORIGIN||u.pathname!=='/api/cloud')return false;
 const headers={};for(const[k,v]of Object.entries(request.headers))if(['authorization','x-sync-account','content-type'].includes(k.toLowerCase()))headers[k]=v;
 if(request.method==='PUT')await new Promise(r=>setTimeout(r,150));
 const r=await fetch(api.origin+u.pathname,{method:request.method,headers,...request.postData===undefined?{}:{body:request.postData}}),body=await r.text();trace.push({method:request.method,status:r.status});
 await page.send('Fetch.fulfillRequest',{requestId,responseCode:r.status,responseHeaders:[{name:'Content-Type',value:'application/json'},{name:'Cache-Control',value:'no-store'}],body:Buffer.from(body).toString('base64')},{requestId,responseCode:r.status,body:'[local cloud response redacted]'});return true;
}});
const press=(p,id)=>p.evaluate(`(()=>{const e=document.getElementById(${JSON.stringify(id)});if(e.disabled)throw Error('disabled '+e.id);e.click();})()`);
async function assertReplaySelectionHidden(p,phase){
 const view=await p.evaluate('(()=>{const e=document.getElementById("prism-cloud-replays");return{hidden:e.hidden,display:getComputedStyle(e).display,rects:e.getClientRects().length};})()');
 (h.report.replaySelectionVisibility??=[]).push({phase,...view});assert.deepEqual(view,{hidden:true,display:'none',rects:0});
}
try{
 api=await startLanternApi();await h.start(1);const p=h.pages[0];h.report.limitations.push('CDP relays same-origin HTTP into actual handlers. Redis REST is the existing command stand-in; no real Redis Lua, Vercel Functions, public account or real phone is exercised. PUT uses an explicit 150ms latency fixture to inspect busy controls.');
 await h.test('Compare real device progress before confirmed cloud upload',async()=>{
  await p.evaluate('document.querySelector(\'[data-tab="records"]\').click();document.getElementById("lantern-cloud-tools").open=true');if(await p.evaluate('!!document.getElementById("lantern-cloud-open")'))await click(p,'lantern-cloud-open');await p.until('!!document.getElementById("lantern-cloud-code")');
  await assertReplaySelectionHidden(p,'initial');await press(p,'lantern-cloud-create');await p.until('!document.getElementById("lantern-cloud-read").disabled');await press(p,'lantern-cloud-read');await p.until('!document.getElementById("prism-cloud-compare-button").disabled&&!document.getElementById("prism-cloud-comparison").hidden');
  assert.ok(await p.evaluate('document.querySelectorAll("#prism-cloud-comparison tr").length>40'));assert.ok(await p.evaluate('document.querySelectorAll(\'#prism-cloud-comparison tr[data-difference="local"]\').length>0'));assert.equal(await p.evaluate('document.getElementById("lantern-cloud-upload").disabled'),true);assert.match(await p.evaluate('document.getElementById("prism-cloud-capacity").textContent'),/3.00 MB/);
  await p.evaluate('window.__prismCloudBefore='+protectedSave);await press(p,'lantern-cloud-consent');await press(p,'lantern-cloud-upload');assert.equal(await p.evaluate('document.getElementById("lantern-cloud-consent").disabled&&document.getElementById("prism-cloud-replays").disabled'),true);await p.until('document.getElementById("lantern-cloud-status").textContent.includes("寫入完成")');await assertReplaySelectionHidden(p,'after-upload');assert.equal(await p.evaluate(protectedSave),await p.evaluate('__prismCloudBefore'));assert.ok(trace.some(t=>t.method==='PUT'&&t.status===200));
 });
 await h.test('Changed local preferences invalidate reviewed upload without an HTTP write',async()=>{
  await press(p,'lantern-cloud-read');await p.until('!document.getElementById("prism-cloud-compare-button").disabled&&!document.getElementById("prism-cloud-comparison").hidden');const writes=trace.filter(t=>t.method==='PUT').length;
  await p.evaluate('localStorage.setItem("taipei-gp-multiplayer-fps-v1","30")');await press(p,'lantern-cloud-consent');await press(p,'lantern-cloud-upload');await p.until('document.getElementById("lantern-cloud-status").textContent.includes("已變更")');assert.equal(trace.filter(t=>t.method==='PUT').length,writes);assert.equal(await p.evaluate('document.getElementById("lantern-cloud-upload").disabled'),true);
  await press(p,'prism-cloud-compare-button');await p.until('!document.getElementById("prism-cloud-compare-button").disabled');assert.match(await p.evaluate('document.querySelector(\'#prism-cloud-comparison tr[data-difference="local"]\')?.textContent??""'),/./);assert.equal(await p.evaluate('document.getElementById("lantern-cloud-consent").checked'),false);
 });
 await h.test('Comparison and capacity remain readable at phone dimensions',async()=>{
  await p.send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await p.evaluate('document.getElementById("prism-cloud-comparison").scrollIntoView({block:"center"})');const layout=await p.evaluate('({width:innerWidth,documentWidth:document.documentElement.scrollWidth,comparisonWidth:document.getElementById("prism-cloud-comparison").getBoundingClientRect().width})');assert.ok(layout.documentWidth<=layout.width+1);assert.ok(layout.comparisonWidth>0);await h.shot(p,'cloud-difference-390x844.png');return layout;
 });
}catch(e){error=e;try{h.report.failureState=await h.pages[0]?.evaluate(`({status:document.getElementById('lantern-cloud-status')?.textContent,uploadDisabled:document.getElementById('lantern-cloud-upload')?.disabled,consent:document.getElementById('lantern-cloud-consent')?.checked,capacity:document.getElementById('prism-cloud-capacity')?.textContent})`);}catch{}}finally{h.report.requestSummary=trace;await api?.close();await h.finish(error);}
