// Rex <game88521@gmail.com>. One real local browser, authority rooms and AI; explicit presentation fixtures only.
import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import {FrontierBrowserHarness,ORIGIN,focus,click,set} from './frontier-browser-harness.mjs';

const files=['src/prism-performance.ts','src/multiplayer-scene.ts','src/multiplayer-client.ts','src/multiplayer-evolution-ui.ts','src/multiplayer-game.ts','src/multiplayer-scene-resources.ts','src/f1model.ts','src/harbor-quick-room.ts','server/room-service.mjs','shared/multiplayer-protocol.ts'];
let now=Date.now(),room,error;
const h=new FrontierBrowserHarness('prism-performance-browser',new URL(import.meta.url),files,{server:{autoTick:false,now:()=>now}});
const frames=p=>p.evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))');
async function create(p){
 await click(p,'harbor-quick-open');await set(p,'harbor-quick-mode','race');await click(p,'harbor-quick-next');await set(p,'harbor-quick-track','monaco');await click(p,'harbor-quick-next');
 await set(p,'harbor-quick-humans','1');await set(p,'harbor-quick-ai','3');await click(p,'harbor-quick-create');
 await p.until('__mp.client.room?.phase==="lobby"&&__mp.client.room.trackId==="monaco"&&__mp.client.room.players.length===4&&__mp.client.room.players.every(p=>p.loaded)&&__mp.scene.prismPerformance.cars===4',180000);
 room=h.app.service.rooms.get(await p.evaluate('__mp.client.room.code'));assert.ok(room);
}
async function resourceFloor(p){
 await frames(p);return p.evaluate(`(()=>{const s=__mp.scene;s.frame(0,__mp.client.serverNow(),0,true,false,true,0);s.renderer.renderLists.dispose();return{...s.renderer.info.memory,programs:s.renderer.info.programs.length,cars:s.prismPerformance.cars,farCars:s.prismPerformance.farCars,canvases:document.querySelectorAll('#mp-scene canvas').length};})()`);
}
async function watchOwnedResources(p){
 return p.evaluate(`(()=>{window.__prismResources=[...__mp.scene.cars.entries()].map(([id,v])=>{const index=__mp.client.room.players.findIndex(p=>p.id===id),player=__mp.client.room.players[index],row={root:v.model.root,name:v.name,texture:v.name.material.map,textureDisposals:0,livery:{main:player.color,accent:'#e9f3ff',accent2:'#192f43',helmet:player.color,number:index+1}};row.texture.addEventListener('dispose',()=>row.textureDisposals++);return row;});const maps=new Map();for(const v of __mp.scene.cars.values())v.model.root.traverse(o=>{for(const m of o.material?(Array.isArray(o.material)?o.material:[o.material]):[])for(const [key,t]of Object.entries(m))if(t?.isTexture){let row=maps.get(t.uuid);if(!row){row={texture:t,uuid:t.uuid,width:t.image?.width,height:t.image?.height,materialProperties:[],disposals:0};maps.set(t.uuid,row);t.addEventListener('dispose',()=>row.disposals++);}if(!row.materialProperties.includes(key))row.materialProperties.push(key);}});window.__prismModelTextures=[...maps.values()];return __prismResources.length;})()`);
}
async function leave(p,racing=false){
 await click(p,racing?'mp-race-leave':'mp-leave');await p.until('!__mp.client.room&&__mp.ready&&__mp.scene.prismPerformance.cars===0&&!document.getElementById("mp-create").disabled',180000);
 const owned=await p.evaluate('__prismResources.map(r=>({rootDetached:r.root.parent===null,nameDetached:r.name.parent===null,textureDisposals:r.textureDisposals,livery:r.livery}))');
 const modelTextures=await p.evaluate('__prismModelTextures.map(r=>({uuid:r.uuid,width:r.width,height:r.height,materialProperties:r.materialProperties,disposals:r.disposals,stillUploaded:__mp.scene.renderer.properties.has(r.texture)&&!!__mp.scene.renderer.properties.get(r.texture).__webglTexture}))');
 assert.equal(owned.length,4);assert.ok(owned.every(r=>r.rootDetached&&r.nameDetached&&r.textureDisposals===1),JSON.stringify(owned));return{owned,modelTextures,floor:await resourceFloor(p)};
}
try{
 await h.start(1);const p=h.pages[0];await focus(p);await p.send('Page.navigate',{url:ORIGIN+'/multiplayer.html'});
 await p.until('window.__mp?.ready&&__mp.prismUi&&__mp.scene.prismPerformance&&!document.getElementById("mp-create").disabled',180000);
 p.on('Page.javascriptDialogOpening',()=>p.send('Page.handleJavaScriptDialog',{accept:true}));
 h.report.limitations.push('One built localhost multiplayer page with three production AI seats. Server ticks and 20 snapshot broadcasts are controlled locally; this is not a human completed race or host capacity test.','The LOD case explicitly clones a live room for presentation, places its four render cars together and overrides the existing replay photo camera callback. It never sends a position or score to the authority.','Counters establish actual dispatch/storage/LOD work and dedicated resource disposal, not FPS, GPU time, thermal, battery or iPhone/Safari improvements. Monaco avoids a second streamed city; city tile cancellation and far-building groups remain covered by separate city suites.');
 await set(p,'mp-track','monaco');await p.until('__mp.ready&&__mp.scene.activeMapKey?.startsWith("monaco:")&&!document.getElementById("mp-create").disabled',180000);
 await p.evaluate('__mp.scene.renderer.setPixelRatio(.3);__mp.scene.renderer.setSize(320,180,false)');

 await h.test('6–8 真UI建立Monaco＋三AI，四車載圖完成且可正式倒數起跑',async()=>{
  await create(p);const lobby=await p.evaluate('({phase:__mp.client.room.phase,players:__mp.client.room.players.length,ai:__mp.client.room.players.filter(p=>p.summit?.ai).length,allLoaded:__mp.client.room.players.every(p=>p.loaded),performance:__mp.scene.prismPerformance})');
  assert.equal(lobby.ai,3);assert.equal(lobby.allLoaded,true);await click(p,'mp-ready');await p.until('!document.getElementById("mp-start").disabled');await click(p,'mp-start');await p.until('__mp.client.room.phase==="countdown"');
  now=room.startAt;h.app.service.tick(now);await p.until('__mp.client.room.phase==="racing"&&__mp.scene.prismPerformance.cars===4');await h.shot(p,'real-ai-start.png');return{lobby,started:true,authority:'real local create-configured, loaded, ready and start commands'};
 });

 await h.test('6 最終照片鏡頭後套用90／120m遲滯，自車與回放跟拍車維持完整',async()=>{
  const authorityBefore=JSON.stringify(h.app.service.snapshot(room,now));
  const result=await p.evaluate(`(()=>{
   const s=__mp.scene,c=__mp.client,wireBefore=JSON.stringify(c.room),fixture=structuredClone(c.room),self=c.selfId,peer=fixture.players.find(p=>p.id!==self).id,base=fixture.players.find(p=>p.id===self).car;
   fixture.phase='lobby';fixture.roomRules.collisions=false;for(const p of fixture.players){p.car=structuredClone(base);p.car.v=0;}
   const rows=[];let distance=80;
   try{
    s.accept(fixture,self,c.serverNow());
    s.replayPhotoFrame=()=>{const q=s.cars.get(peer).model.root.position;s.camera.position.set(q.x+distance,q.y,q.z);s.camera.lookAt(q);};
    for(const d of[80,121,105,89,105]){distance=d;const q=s.cars.get(peer).model.root.position;s.camera.position.copy(q);s.frame(0,c.serverNow(),0,true,false,true,0);const root=s.cars.get(peer).model.root;rows.push({requested:d,actual:root.position.distanceTo(s.camera.position),peerFar:root.userData.far===true,selfFar:s.cars.get(self).model.root.userData.far===true,performance:s.prismPerformance});}
    distance=1500;s.frame(0,c.serverNow(),0,true,false,true,0);const liveFar={selfFar:s.cars.get(self).model.root.userData.far===true,peerFar:s.cars.get(peer).model.root.userData.far===true,performance:s.prismPerformance};
    s.presentReplay(fixture,peer,0);const following={target:s.spectatorId,expected:peer,targetFar:s.cars.get(peer).model.root.userData.far===true,otherFar:[...s.cars].filter(([id])=>id!==peer).every(([,v])=>v.model.root.userData.far===true),performance:s.prismPerformance};
    return{rows,liveFar,following,clientRoomUnchanged:JSON.stringify(c.room)===wireBefore,fixture:'Cloned presentation poses and existing final replayPhotoFrame camera callback; no authority mutation.'};
   }finally{s.replayPhotoFrame=null;s.accept(c.room,self,c.serverNow());}
  })()`);
  assert.deepEqual(result.rows.map(r=>r.peerFar),[false,true,true,false,false]);assert.ok(result.rows.every(r=>!r.selfFar&&Math.abs(r.actual-r.requested)<.001));assert.equal(result.liveFar.selfFar,false);assert.equal(result.liveFar.peerFar,true);assert.equal(result.following.target,result.following.expected);assert.equal(result.following.targetFar,false);assert.equal(result.following.otherFar,true);assert.ok(result.following.performance.lodTransitions>=5);assert.equal(result.clientRoomUnchanged,true);assert.equal(JSON.stringify(h.app.service.snapshot(room,now)),authorityBefore);return result;
 });

 await h.test('8 真WS逐筆快照立即進場景，完整UI、動態面板與三類storage讀取有界',async()=>{
  await delay(250);await p.evaluate(`(()=>{const s=__mp.scene;window.__prismProbe={snapshots:0,subscriptions:0,sceneAccepts:0,times:[],original:s.accept,before:structuredClone({work:__mp.prismUi.work,dispatch:__mp.prismUi.dispatch,storage:__mp.prismUi.storage}),at:performance.now()};s.accept=function(...args){__prismProbe.sceneAccepts++;return __prismProbe.original.apply(this,args);};__prismProbe.offSnapshot=__mp.client.onSnapshot(r=>{__prismProbe.snapshots++;__prismProbe.times.push(r.serverTime);});__prismProbe.offState=__mp.client.subscribe((_c,reason)=>{if(reason==='snapshot')__prismProbe.subscriptions++;});})()`);
  const count=20;for(let i=1;i<=count;i++){now+=50;h.app.service.broadcast(room,'snapshot',now);await p.until(`__prismProbe.snapshots===${i}`);await delay(50);}
  await delay(250);const result=await p.evaluate(`(()=>{const q=__prismProbe,after={work:__mp.prismUi.work,dispatch:__mp.prismUi.dispatch,storage:__mp.prismUi.storage},delta=(a,b)=>Object.fromEntries(Object.keys(a).map(k=>[k,a[k]-b[k]])),result={snapshots:q.snapshots,subscriptions:q.subscriptions,sceneAccepts:q.sceneAccepts,times:q.times,elapsed:performance.now()-q.at,work:delta(after.work,q.before.work),dispatch:delta(after.dispatch,q.before.dispatch),storage:Object.fromEntries(Object.keys(after.storage).map(k=>[k,delta(after.storage[k],q.before.storage[k])]))};q.offSnapshot();q.offState();__mp.scene.accept=q.original;delete window.__prismProbe;return result;})()`);
  assert.equal(result.snapshots,count);assert.equal(result.subscriptions,count);assert.equal(result.sceneAccepts,count);assert.equal(result.dispatch.snapshots,count);assert.equal(new Set(result.times).size,count);assert.equal(result.times.at(-1),now);assert.ok(result.dispatch.coalesced>=5,JSON.stringify(result));assert.ok(result.dispatch.dispatches<count,JSON.stringify(result));
  assert.ok(result.dispatch.dispatches<=Math.ceil(result.elapsed/200)+4);assert.ok(result.work.renders<=result.dispatch.dispatches+3);assert.ok(result.work.panelPasses<=Math.ceil(result.elapsed/100)+result.work.renders+3);
  for(const key of['seriesSeatStorage','sessionStorage','checkpointStorage']){assert.ok(result.storage[key]);assert.ok(result.storage[key].reads<=Math.ceil(result.elapsed/1000)+2,JSON.stringify(result.storage));}assert.ok(Object.values(result.storage).some(r=>r.hits>0));
  return{...result,policy:'20 actual loopback messages, paced at least 50ms apart with distinct authority timestamps; bounded work counts, not a frame-rate measurement.'};
 });

 await h.test('6–8 三尺寸resize與兩輪進退房，車模／名牌texture釋放且相同預覽記憶體不累積',async()=>{
  const sizes=[];for(const[width,height]of[[390,844],[844,390],[1280,800]]){await p.send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width!==1280});await frames(p);const value=await p.evaluate('({aspect:__mp.scene.camera.aspect,ratio:innerWidth/innerHeight,cars:__mp.scene.prismPerformance.cars,canvases:document.querySelectorAll("#mp-scene canvas").length})');assert.ok(Math.abs(value.aspect-value.ratio)<.0001);assert.equal(value.cars,4);assert.equal(value.canvases,1);sizes.push({width,height,...value});}
  assert.equal(await watchOwnedResources(p),4);const first=await leave(p,true);await create(p);assert.equal(await watchOwnedResources(p),4);const second=await leave(p);
  h.report.resourceCycles={sizes,cycles:[first,second]};
  for(const row of[first,second])assert.deepEqual({cars:row.floor.cars,farCars:row.floor.farCars,canvases:row.floor.canvases},{cars:0,farCars:0,canvases:1});
  for(const row of[first,second]){const badges=row.modelTextures.filter(t=>t.width===256&&t.height===128);assert.equal(badges.length,4);assert.ok(badges.every(t=>t.disposals===1&&!t.stillUploaded),JSON.stringify(badges));const shared=row.modelTextures.filter(t=>t.width!==256||t.height!==128);assert.ok(shared.every(t=>t.disposals===0&&t.stillUploaded),JSON.stringify(shared));}
  assert.deepEqual(second.modelTextures.filter(t=>t.width!==256||t.height!==128).map(t=>t.uuid).sort(),first.modelTextures.filter(t=>t.width!==256||t.height!==128).map(t=>t.uuid).sort());
  assert.equal(second.floor.geometries,first.floor.geometries);assert.equal(second.floor.textures,first.floor.textures);assert.equal(second.floor.programs,first.floor.programs);await h.shot(p,'after-two-room-cycles.png');return{sizes,cycles:[first,second],comparison:'Equivalent warmed Monaco preview states; dedicated label textures disposed exactly once, shared model caches may remain.'};
 });
}catch(e){error=e;}finally{
 if(h.pages[0])await h.pages[0].evaluate(`if(window.__mp?.scene){__mp.scene.replayPhotoFrame=null;if(window.__prismProbe){__prismProbe.offSnapshot?.();__prismProbe.offState?.();__mp.scene.accept=__prismProbe.original;delete window.__prismProbe;}}true`).catch(()=>{});
 await h.finish(error);
}
