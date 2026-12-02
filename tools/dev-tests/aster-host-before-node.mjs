import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {createMultiplayerServer} from '../../server/index.mjs';
import {AsterCheckpointLedger} from '../../server/aster-checkpoint-ledger.mjs';
import {MULTIPLAYER_TRACKS} from '../../shared/multiplayer-tracks.ts';
import {PROTOCOL_VERSION,PHYSICS_VERSION,CATALOG_STAMP} from '../../shared/multiplayer-protocol.ts';
import {WireClient,ORIGIN} from './multiplayer-test-helpers.mjs';
const before=new URL('../../../../Rex/taipei-gp/',import.meta.url),source=new URL('server/horizon-service.mjs',before),bytes=await readFile(source);
const hook=registerHooks({resolve(specifier,context,next){return specifier==='ws'&&context.parentURL?.startsWith(before.href)?{url:new URL('../../server/node_modules/ws/wrapper.mjs',import.meta.url).href,shortCircuit:true}:next(specifier,context);}});
let original;try{original=await import(new URL('server/index.mjs',before));}finally{hook.deregister();}
async function run(factory){const app=factory({autoTick:false,prewarmCityRace:false,allowedOrigins:[ORIGIN],checkpointLedger:new AsterCheckpointLedger()}),wires=[];try{await new Promise(r=>app.httpServer.listen(0,'127.0.0.1',r));const w=await new WireClient('ws://127.0.0.1:'+app.httpServer.address().port+'/ws').open();wires.push(w);w.send({type:'create-configured',name:'對照車手',version:PROTOCOL_VERSION,physics:PHYSICS_VERSION,catalogStamp:CATALOG_STAMP,clientCapabilities:{roomRules:true,evolution:true,horizon:true},preset:{schema:1,name:'對照',trackId:MULTIPLAYER_TRACKS[0].id,laps:1,roomRules:{collisions:true,finishGraceSeconds:60},mode:'race',durationSeconds:180,trackIds:MULTIPLAYER_TRACKS.slice(0,3).map(t=>t.id),horizon:{antiBlock:false,reverseGrid:false,elimination:false}}});const result=await w.until(m=>m.type==='welcome'||m.type==='error');assert.equal(result.type,'welcome');return{initialHostEmpty:result.room.series.originalHostId==='',initialHostMatchesPlayer:result.room.series.originalHostId===result.playerId};}finally{await Promise.all(wires.map(w=>w.close()));await app.close();}}
const old=await run(original.createMultiplayerServer),current=await run(createMultiplayerServer);assert.equal(old.initialHostEmpty,true);assert.equal(current.initialHostMatchesPlayer,true);assert.equal(createHash('sha256').update(await readFile(source)).digest('hex'),createHash('sha256').update(bytes).digest('hex'));
const report={status:'PASS',originalHead:'04ddc865d7fcdbc9dc65400d75fe943bc5e49fb6',before:old,after:current,originalSourceUnchanged:true,localOnly:true,externalRequests:0,realWebSocket:true};await writeFile(new URL('aster-host-before-node-result.json',import.meta.url),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
