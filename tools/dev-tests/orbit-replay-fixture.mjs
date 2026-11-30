// Rex <game88521@gmail.com>. Reusable valid replay from production RoomService/recorder, real AI physics and explicit local authority clock.
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {RoomService} from '../../server/room-service.mjs';
import {PROTOCOL_VERSION,PHYSICS_VERSION,CATALOG_STAMP} from '../../shared/multiplayer-protocol.ts';
import {parseMultiplayerReplay} from '../../shared/nexus-replay.ts';
export function makeOrbitReplayFixture(seconds=8){
 class Socket extends EventEmitter{readyState=1;bufferedAmount=0;send(){}close(){if(this.readyState===3)return;this.readyState=3;this.emit('close');}terminate(){this.close();}}
 let now=1000000;const service=new RoomService({now:()=>now});
 try{
  const c=service.accept(new Socket());service.receive(c,{type:'create',version:PROTOCOL_VERSION,physics:PHYSICS_VERSION,catalogStamp:CATALOG_STAMP,name:'Orbit replay',laps:3,trackId:'monaco',clientCapabilities:{summit:true,roomRules:true}});assert.ok(c.room);
  service.receive(c,{type:'set-summit',roomCode:c.room.code,expectedLobbyRevision:c.room.lobbyRevision,settings:{ai:1,weekend:false,endurance:0}});const room=c.room;assert.equal(room.players.size,2);
  service.receive(c,{type:'track-loaded',trackId:room.trackId,trackStamp:room.trackStamp,trackRevision:room.trackRevision});service.receive(c,{type:'ready',ready:true,trackStamp:room.trackStamp,trackRevision:room.trackRevision});service.receive(c,{type:'start',trackRevision:room.trackRevision});assert.equal(room.phase,'countdown');now=room.startAt;service.tick(now);
  for(let i=0;i<seconds*60;i++){now+=1000/60;service.tick(now);service.snapshot(room,now);}
  for(const p of room.players.values())service.markDnf(p,'left');assert.equal(service.maybeFinish(room,now),true);service.snapshot(room,now);const replay=parseMultiplayerReplay(room.replayRecording.data);assert.ok(replay,'production recording must validate');
  return{replay,evidence:{source:'production RoomService create/set-summit/load/ready/start/tick/markDnf/maybeFinish/recorder',track:'monaco',humans:1,ai:1,seconds,clock:'explicit local fixture',artificialEvents:0,events:replay.events?.length??0,frames:replay.frames.length,externalRequests:0}};
 }finally{service.close();assert.equal(service.rooms.size,0);assert.equal(service.clients.size,0);}
}
