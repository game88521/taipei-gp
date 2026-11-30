// Real clients and loopback WS relay. First connection closes before hello; no public services.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {writeFile,mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {setTimeout as delay} from 'node:timers/promises';
import {WebSocket as Socket,WebSocketServer} from '../../server/node_modules/ws/wrapper.mjs';
import {createMultiplayerServer} from '../../server/index.mjs';
import {encodeWorkshop} from '../../server/summit-city-physics.mjs';
import {pureUrl} from './pure-module-loader.mjs';
import {startAudit,finishAudit} from './summit-workshop-audit.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url)),name='prism-entry-ws',files=['src/prism-city-entry.ts','src/multiplayer-entry.ts',...['expedition-social','expedition-duty','frontier-rally','summit-city-race','meridian-city'].map(n=>'src/'+n+'-client.ts')];
const report={status:'RUNNING',localOnly:true,externalRequests:0,cases:[],limitations:['First-connection failure and held/wrong greeting are explicit relay fixtures. Actual mode creation uses integrated services and real city data.'],...await startAudit(root,new URL(import.meta.url),files)};
const app=createMultiplayerServer({allowedOrigins:['http://127.0.0.1:4317'],prewarmCityRace:false,autoTick:false});
await new Promise(r=>app.httpServer.listen(0,'127.0.0.1',r));
const relay=createServer(),wss=new WebSocketServer({server:relay}),attempts=new Map(),messages=[],all=new Set();let mode='cold';
const keep=s=>{all.add(s);s.on('close',()=>all.delete(s));s.on('error',()=>{});return s;};
wss.on('connection',(ws,req)=>{keep(ws);const path=req.url,count=(attempts.get(path)??0)+1;attempts.set(path,count);
 if(mode==='hold')return;
 if(mode==='wrong'){ws.send(JSON.stringify({type:'hello',v:'wrong-version',features:{}}));return;}
 if(count===1){ws.close(1013,'local cold-start fixture');return;}
 const backend=keep(new Socket('ws://127.0.0.1:'+app.httpServer.address().port+path,{origin:'http://127.0.0.1:4317'})),queue=[];
 ws.on('message',raw=>{const value=String(raw);try{messages.push({path,type:JSON.parse(value).type});}catch{}if(backend.readyState===1)backend.send(value);else queue.push(value);});
 backend.on('open',()=>{for(const v of queue)backend.send(v);queue.length=0;});backend.on('message',raw=>{if(ws.readyState===1)ws.send(String(raw));});backend.on('close',()=>ws.close());ws.on('close',()=>backend.close());
});
await new Promise(r=>relay.listen(0,'127.0.0.1',r));const endpoint='ws://127.0.0.1:'+relay.address().port;
const Original=globalThis.WebSocket;globalThis.WebSocket=class extends Socket{constructor(url){assert.equal(new URL(url).hostname,'127.0.0.1');super(url,{origin:'http://127.0.0.1:4317'});}};
const specs=[
 ['social','expedition-social-client.ts','ExpeditionSocialClient','/city-social',c=>c.enter('create','測試車手','sedan','cruise','dry'),c=>c.disconnect(false)],
 ['duty','expedition-duty-client.ts','ExpeditionDutyClient','/city-duty',c=>c.join('create','測試車手',''),c=>c.disconnect()],
 ['rally','frontier-rally-client.ts','FrontierRallyClient','/city-rally',c=>c.enter('create','測試車手'),c=>c.disconnect()],
 ['mission','meridian-city-client.ts','MeridianCityClient','/city-mission',c=>c.enter('create','測試車手','','hunt'),c=>c.cancel()],
 ['race','summit-city-race-client.ts','SummitCityRaceClient','/city-race',c=>c.enter('create','測試車手','',challenge),c=>c.cancel()],
];
let challenge='';const clients=[];
const test=async(name,fn)=>{try{report.cases.push({name,status:'PASS',details:await fn()});}catch(e){report.cases.push({name,status:'FAIL',error:String(e.stack)});}console.log(JSON.stringify(report.cases.at(-1)));};
try{
 const world=app.cityRaceService.world();for(const way of world.roads.data.net.ways){if(way.c>2||way.n.length<2)continue;const ids=way.n.filter(n=>world.roads.nodes.has(n));if(ids.length<2)continue;const d={v:1,physics:'city-workshop-v1',map:world.roads.stamp,name:'服務喚醒測試',nodes:[ids[0],ids.at(-1)],car:'sedan',weather:'day',seconds:600,hits:20};try{world.roads.validate(d);challenge=encodeWorkshop(d);break;}catch{}}
 assert.ok(challenge);
 for(const [label,module,Class,path,enter,cancel]of specs){
  const M=await import(await pureUrl(root,module)),C=M[Class];assert.equal(typeof C,'function',Class);const make=()=>{const args=[endpoint+path,()=>{}];if(['race','mission','rally'].includes(label))args.push(()=>{});args.push(null);const c=new C(...args);clients.push({c,cancel});return c;};
  await test(label+' cold-start retries greeting but creates one actual room',async()=>{mode='cold';attempts.delete(path);const before=messages.filter(m=>m.path===path&&m.type==='create').length,c=make();await enter(c);assert.ok(c.room);assert.equal(attempts.get(path),2);assert.equal(messages.filter(m=>m.path===path&&m.type==='create').length,before+1);c.leave();cancel(c);await delay(30);return{handshakes:2,admissions:1};});
  await test(label+' cancel pending greeting sends no admission and preserves idle controls',async()=>{mode='hold';const c=make(),before=messages.length,p=assert.rejects(enter(c),/取消|停止|中斷/);await delay(30);cancel(c);await p;await delay(20);assert.equal(c.room,null);assert.equal(messages.length,before);});
  await test(label+' wrong greeting stops immediately without retries',async()=>{mode='wrong';attempts.delete(path);const c=make();await assert.rejects(enter(c),error=>error.code==='VERSION_MISMATCH'||/版本|不相容/.test(error.message));assert.equal(attempts.get(path),1);assert.equal(c.room,null);cancel(c);});
 }
}catch(e){report.fatal=String(e.stack);}finally{
 for(const {c,cancel}of clients){try{cancel(c);c.dispose?.();}catch{}}globalThis.WebSocket=Original;for(const s of all)s.terminate();await new Promise(r=>wss.close(r));await new Promise(r=>relay.close(r));await app.close();
 await finishAudit(root,new URL(import.meta.url),report);report.summary={PASS:report.cases.filter(c=>c.status==='PASS').length,FAIL:report.cases.filter(c=>c.status==='FAIL').length};report.status=!report.fatal&&!report.summary.FAIL&&report.sourceUnchangedDuringTests&&report.scriptUnchangedDuringTests?'PASS':'FAIL';const dir=new URL(name+'-evidence-'+Date.now()+'/',import.meta.url);await mkdir(dir);const bytes=JSON.stringify(report,null,2)+'\n';await writeFile(new URL('report.json',dir),bytes);await writeFile(new URL(name+'-result.json',import.meta.url),bytes);console.log(JSON.stringify({status:report.status,...report.summary,fatal:report.fatal}));if(report.status!=='PASS')process.exitCode=1;
}
