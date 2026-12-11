// Rex <game88521@gmail.com>. Real local browser, no scene request before home and no late entry after cancel.
import assert from 'node:assert/strict';
import {FrontierBrowserHarness,click,focus} from './frontier-browser-harness.mjs';
const requests=[];
const h=new FrontierBrowserHarness('dawn-startup-browser',new URL(import.meta.url),['src/main.ts','src/dawn-startup.ts'],{beforeNavigate:async p=>{await p.send('Network.setCacheDisabled',{cacheDisabled:true});p.on('Network.requestWillBeSent',e=>requests.push(e.request.url));}});
let fatal,pending;
async function renderWindow(p){return p.evaluate(`(async()=>{const snapshot=()=>({at:performance.now(),frame:__gp.renderer.info.render.frame,renderCalls:__gp.renderer.info.render.calls,ready:__gp.dawnScene.ready,loading:__gp.dawnScene.loading,state:__gp.state,milestones:__gp.dawnStartup.report().milestones}),before=snapshot();for(let n=0;n<6;n++)await new Promise(resolve=>requestAnimationFrame(resolve));const after=snapshot();return{nativeRafCallbacks:6,before,after,frameDelta:after.frame-before.frame};})()`);}
try{
 await h.start(1);const p=h.pages[0];await p.until('!document.getElementById("boot")',15000);
 await h.test('normal cold home is interactive before any city JSON request',async()=>{assert.equal(await p.evaluate('__gp.dawnScene.ready'),false);assert.equal(await p.evaluate('__gp.dawnScene.attempts'),0);assert.equal(await p.evaluate('__gp.cityData'),null);assert.equal(requests.some(url=>new URL(url).pathname==='/data/city.json'),false);await focus(p);const frames=await renderWindow(p);(h.report.renderControls??={}).home=frames;assert.equal(frames.before.loading,false);assert.equal(frames.after.loading,false);assert.equal(frames.after.ready,false);assert.ok(frames.frameDelta>0,'home renderer remains active across six native RAF callbacks: '+JSON.stringify(frames));return{...await p.evaluate('__gp.dawnStartup.report()'),renderWindow:frames};});
 await h.test('cancelled city entry cannot auto-drive when its shared scene later finishes',async()=>{
  p.on('Fetch.requestPaused',e=>{if(new URL(e.request.url).pathname==='/data/city.json')pending=e.requestId;else void p.send('Fetch.continueRequest',{requestId:e.requestId});});
  await p.send('Fetch.enable',{patterns:[{urlPattern:'http://127.0.0.1:4317/data/city.json'}]});await focus(p);await click(p,'aster-path-all');await click(p,'atlas-launch-free');await p.until('__gp.dawnScene.loading',15000);
  const until=Date.now()+10000;while(!pending&&Date.now()<until)await new Promise(r=>setTimeout(r,40));assert.ok(pending,'city request must be observed');
  const frames=await renderWindow(p);(h.report.renderControls??={}).loading=frames;assert.equal(frames.before.loading,true);assert.equal(frames.after.loading,true);assert.equal(frames.before.ready,false);assert.equal(frames.after.ready,false);
  await click(p,'dawn-entry-cancel');assert.equal(await p.evaluate('document.getElementById("street-loading").classList.contains("hidden")'),true,'real DOM cancel remains responsive while the shared download is held');await p.send('Fetch.continueRequest',{requestId:pending});pending=null;await p.send('Fetch.disable');await p.until('__gp.dawnScene.ready',180000);assert.equal(await p.evaluate('__gp.state'),'menu');assert.equal(await p.evaluate('__gp.dawnStartup.report().milestones["first-drive"]??null'),null);h.report.renderControls.loadingCancellation={cancelled:true,sharedScenePrepared:true,autoDrove:false};
  // The held network window fixes readiness while native RAF continues. This
  // proves submission gating only, not a cause for the separate Cedar hang.
  assert.equal(frames.frameDelta,0,'unready shared city submits no renderer frame while its download is held: '+JSON.stringify(frames));return{cancelled:true,sharedScenePrepared:true,autoDrove:false,renderWindow:frames};
 });
 await h.test('cancel during the shared street-system shader preparation also blocks late driving',async()=>{
  await p.evaluate('window.__dawnOriginalCompile=__gp.renderer.compileAsync;__gp.renderer.compileAsync=async function(...args){window.__dawnStreetCompile=true;await new Promise(resolve=>window.__dawnReleaseStreet=resolve);return __dawnOriginalCompile.apply(this,args);}');
  await focus(p);await click(p,'atlas-launch-free');await p.until('!!window.__dawnStreetCompile',180000);await click(p,'dawn-entry-cancel');
  await p.evaluate('__gp.renderer.compileAsync=__dawnOriginalCompile;__dawnReleaseStreet()');await p.until('__gp.streetSystemsReady',180000);
  // Flush queued continuations rather than timing an arbitrary number of rendered frames.
  await p.evaluate('new Promise(resolve=>setTimeout(resolve,0))');assert.equal(await p.evaluate('__gp.state'),'menu');assert.equal(await p.evaluate('__gp.dawnStartup.report().milestones["first-drive"]??null'),null);return{realStreetJob:true,shaderCompletionGate:true,lateEntry:false};
 });
 await h.test('a later explicit choice reuses data and reaches real free driving',async()=>{await focus(p);await click(p,'atlas-launch-free');await p.until('__gp.state==="free"&&__gp.streetSystemsReady',180000);assert.equal(await p.evaluate('__gp.dawnScene.attempts'),1);await p.until('__gp.dawnStartup.report().milestones["first-drive"]!==undefined',30000);await h.shot(p,'explicit-free-entry.png');return await p.evaluate('__gp.dawnStartup.report()');});
}catch(error){fatal=error;h.report.fatal=String(error.stack);}finally{if(pending)try{await h.pages[0].send('Fetch.failRequest',{requestId:pending,errorReason:'Aborted'});}catch{}await h.finish(fatal);}
