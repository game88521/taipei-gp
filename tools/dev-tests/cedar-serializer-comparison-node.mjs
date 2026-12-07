// Rex <game88521@gmail.com>. Exact historical wire methods, not a historical whole-service execution.
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {AsterGamesService} from '../../server/aster-games-service.mjs';
import {ASTER_GAMES_VERSION as V,parseAsterGameRoom} from '../../shared/aster-games.ts';
import {createCedarBaseline,CEDAR_BASELINE_REVISION} from './cedar-baseline-source.mjs';

const sha=bytes=>createHash('sha256').update(bytes).digest('hex'),baseline=await createCedarBaseline();
const file='server/aster-games-service.mjs',rawBefore=await baseline.rawSource(file),before=rawBefore.toString('utf8');
const pick=prefix=>{const rows=before.split(/\r?\n/).map(row=>row.trim()).filter(row=>row.startsWith(prefix));assert.equal(rows.length,1,'Exactly one complete historical wire method is required');assert.ok(rows[0].endsWith('}'));return rows[0];};
const historicalSend=pick('send(c,m){'),historicalBroadcast=pick('broadcast(r,now=this.now()){');
assert.match(historicalSend,/JSON\.stringify\(m\)/);assert.match(historicalBroadcast,/this\.send\(p\.client,m\)/);
// The fixed Git methods are executed exactly as read; only their unrelated
// class constructor/world/physics/import graph is excluded from this wire comparison.
const HistoricalWire=Function('return class HistoricalWire {'+historicalSend+'\n'+historicalBroadcast+'}');
const OldWire=HistoricalWire(),paths=[file,'server/orbit-broadcast.mjs','server/cedar-network-metrics.mjs'],hashes=async()=>Object.fromEntries(await Promise.all(paths.map(async name=>[name,sha(await readFile(new URL('../../'+name,import.meta.url)))])));
const sourceHashes=await hashes(),WARMUP=100,ROUNDS=800,at=100000;
class FakeSocket extends EventEmitter{
 readyState=1;bufferedAmount=0;lastRaw='';sends=0;
 send(raw){this.lastRaw=raw;this.sends++;}
 close(){if(this.readyState===3)return;this.readyState=3;this.emit('close');}
 terminate(){this.close();}ping(){}
}
const service=new AsterGamesService({now:()=>at}),clients=[];let report;
try{
 for(let index=0;index<4;index++){
  const client=service.accept(new FakeSocket());assert.ok(client);service.receive(client,{type:index?'join':'create',v:V,name:index?'虛構車手'+index:'甲',...(index?{code:clients[0].room.code}:{mode:'escort'})},at);assert.ok(client.room);clients.push(client);
 }
 const room=clients[0].room,snapshot=service.snapshot(room,at);assert.equal(snapshot.actors.length,5);assert.ok(parseAsterGameRoom(snapshot));assert.equal(snapshot.players.length,4);
 // The same real snapshot is held fixed to isolate serialization and wire work.
 // We do not compare world construction or gameplay CPU in this experiment.
 service.snapshot=()=>snapshot;
 const old=new OldWire();old.now=()=>at;old.snapshot=()=>snapshot;
 service.broadcast(room,at); // Establish unchanged full context outside timing.
 const nativeStringify=JSON.stringify,samples={historicalFull:[],currentSharedFull:[],currentDynamicState:[]};let active=null;
 const stringify=function(...args){if(!active)return Reflect.apply(nativeStringify,this,args);const began=performance.now();try{return Reflect.apply(nativeStringify,this,args);}finally{active.calls++;active.milliseconds+=performance.now()-began;}};
 const modes=[
  {name:'historicalFull',calls:4,run:()=>old.broadcast(room,at)},
  {name:'currentSharedFull',calls:1,run:()=>{for(const client of clients)client.cedarStateEnabled=false;service.broadcast(room,at);}},
  {name:'currentDynamicState',calls:1,run:()=>{for(const client of clients)client.cedarStateEnabled=true;service.broadcast(room,at);}}
 ];
 const messages={};
 try{
  JSON.stringify=stringify;
  for(let round=-WARMUP;round<ROUNDS;round++){
   // Rotate measurement order; keep warmup and shared host load from always
   // favoring one serializer. No timing ratio is an acceptance assertion.
   for(let turn=0;turn<modes.length;turn++){
    const mode=modes[((round+WARMUP)+turn)%modes.length];active={calls:0,milliseconds:0};mode.run();const sample=active;active=null;
    assert.equal(sample.calls,mode.calls,mode.name+' must use the expected native stringify count');
    const raws=clients.map(client=>client.ws.lastRaw);assert.ok(raws.every(raw=>raw===raws[0]));messages[mode.name]=raws[0];
    if(round>=0)samples[mode.name].push(sample);
   }
  }
 }finally{active=null;JSON.stringify=nativeStringify;}
 assert.equal(messages.historicalFull,messages.currentSharedFull,'Shared full packet bytes must exactly preserve the old wire payload');
 const dynamic=JSON.parse(messages.currentDynamicState),legacy=JSON.parse(messages.historicalFull),{course,v,...expectedDynamic}=legacy.room;
 assert.equal(dynamic.type,'state');assert.equal(dynamic.v,'cedar-aster-state-v1');assert.equal(Object.hasOwn(dynamic.room,'course'),false);assert.equal(Object.hasOwn(dynamic.room,'v'),false);assert.deepEqual(dynamic.room,expectedDynamic);
 const quantile=(rows,p)=>rows[Math.floor((rows.length-1)*p)],round=value=>Math.round(value*1e6)/1e6;
 const results=Object.fromEntries(modes.map(mode=>{
  const values=samples[mode.name].map(sample=>sample.milliseconds).sort((a,b)=>a-b),bytes=Buffer.byteLength(messages[mode.name]);
  return[mode.name,{recipients:4,actors:5,packetUtf8Bytes:bytes,totalRecipientUtf8Bytes:bytes*4,stringificationsPerBroadcast:mode.calls,
   nativeStringifyCalls:samples[mode.name].reduce((sum,sample)=>sum+sample.calls,0),measuredBroadcasts:values.length,
   serializationSynchronousMs:{median:round(quantile(values,.5)),p95:round(quantile(values,.95)),max:round(values.at(-1))}}];
 }));
 assert.ok(results.currentDynamicState.packetUtf8Bytes<results.historicalFull.packetUtf8Bytes);
 const unchanged=JSON.stringify(sourceHashes)===JSON.stringify(await hashes());assert.equal(unchanged,true,'Current comparison source changed during the run');
 report={status:'PASS',baselineRevision:CEDAR_BASELINE_REVISION,historicalRawSha256:sha(rawBefore),historicalRawBytes:rawBefore.length,
  historicalMethodSha256:{send:sha(historicalSend),broadcast:sha(historicalBroadcast)},historicalExecutionScope:'Exact extracted send and broadcast methods only; historical whole service/world/physics was not loaded or executed.',
  currentFixture:'Real current AsterGamesService create/join produces four in-process FakeSocket clients and five actors; one unchanged real snapshot is reused for all wire samples.',
  warmupBroadcastsPerMode:WARMUP,roundsPerMode:ROUNDS,results,sharedFullByteIdentical:true,dynamicExcludesCourse:true,
  dynamicByteReductionFraction:1-results.currentDynamicState.packetUtf8Bytes/results.historicalFull.packetUtf8Bytes,
  sourceHashes,sourceUnchangedDuringTests:unchanged,baselineEvidence:baseline.evidence(),externalRequests:0,realNetwork:false,gameplaySimulated:false,
  timingScope:'performance.now around each native JSON.stringify; per-broadcast times sum its calls. Instrumented synchronous elapsed observations can include host scheduling; not a production CPU or capacity guarantee.',
  limitations:['FakeSocket transport only; no WebSocket framing, bandwidth, RTT, browser, natural completion, FPS or server-capacity claim.','CPU timing is observed, not an acceptance ratio. Both modes reuse the same snapshot; snapshot construction and game physics are outside the timed section.']};
}finally{service.close();}
await writeFile(new URL('cedar-serializer-comparison-node-result.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report));
