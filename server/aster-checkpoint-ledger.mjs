import {CedarCheckpointRecovery,bindCedarRoom} from './cedar-checkpoint-recovery.mjs';
export const ASTER_CHECKPOINT_VERSION='aster-checkpoint-v1';
export const checkpointFlow=iterator=>{const step=(method,value)=>{const next=iterator[method](value);if(next.done)return next.value;return next.value&&typeof next.value.then==='function'?next.value.then(v=>step('next',v),e=>step('throw',e)):step('next',next.value);};return step('next');};
export const checkpointThen=(value,next)=>value&&typeof value.then==='function'?value.then(next):next(value);
/** A pending restore reserves capacity before its durable claim; ordinary creates count it too. */
export const checkpointRoomCount=service=>service.rooms.size+[...(service.asterRoomReservations?.values()??[])].filter(row=>!row.room||service.rooms.get(row.room.code)!==row.room).length;
export function reserveCheckpointRoom(service,key,existing,validate=()=>{}){
 const present=room=>room&&service.rooms.get(room.code)===room;
 const checkState=room=>{if(service.closed)throw Error('恢復期間服務已關閉');validate(room);};
 checkState(existing);if(present(existing))return{check:checkState,mounted(){},release(){}};
 const reservations=service.asterRoomReservations??=new Map();let row=reservations.get(key);
 if(!row&&checkpointRoomCount(service)>=service.maxRooms)throw Object.assign(Error('房間數量已滿，請稍後再恢復。'),{code:'CHECKPOINT_CAPACITY'});
 if(!row){row={references:0,room:null};reservations.set(key,row);}row.references++;
 return{
  check(room){checkState(room);if(present(room)){row.room=room;return;}if(checkpointRoomCount(service)>service.maxRooms)throw Object.assign(Error('房間數量已滿，請稍後再恢復。'),{code:'CHECKPOINT_CAPACITY'});},
  mounted(room){row.room=room;bindCedarRoom(service,room,room.cedarRecovery);},
  release(){if(--row.references===0&&reservations.get(key)===row)reservations.delete(key);},
 };
}
/** Preserve synchronous handlers; only a pending HTTP operation queues later frames (maximum 16). */
export function dispatchCheckpointMessage(client,run,onError){
 if(client.asterWork){const queue=client.asterQueue??=[];if(queue.length>=16){client.ws.close(1008,'Checkpoint message queue full');return;}queue.push({run,onError});return;}
 const drain=()=>{const next=client.asterQueue?.shift();if(next)dispatchCheckpointMessage(client,next.run,next.onError);};
 let result;try{result=run();}catch(error){onError(error);drain();return;}
 if(!result||typeof result.then!=='function'){drain();return result;}
 client.asterWork=true;const done=()=>{client.asterWork=false;drain();};
 result.then(()=>done(),error=>{onError(error);done();});
}
export const CHECKPOINT_ATOMIC=`-- aster-checkpoint-atomic-v1
local raw=redis.call('GET',KEYS[1]);local old=nil;if raw then old=cjson.decode(raw) end
local op=ARGV[1];local generation=tonumber(ARGV[2]);local id=ARGV[3]
if op=='publish' then
 if old and old.generation==generation and old.id==id then return 'ok' end
 if (old and old.generation or 0)~=tonumber(ARGV[4]) then return 'stale' end
 redis.call('SET',KEYS[1],ARGV[5],'PX',ARGV[6]);return 'ok'
end
if not old or old.generation~=generation or old.id~=id then return 'stale' end
if op=='claim' then
 if old.owner and old.owner~=ARGV[4] then return 'claimed' end
 if not old.owner then old.owner=ARGV[4];local ttl=redis.call('PTTL',KEYS[1]);if ttl<=0 then return 'stale' end;redis.call('SET',KEYS[1],cjson.encode(old),'PX',ttl) end
end
return 'ok'`;
const rejected=reason=>Object.assign(Error(reason==='claimed'?'此站間摘要已由另一服務程序恢復；請使用最新站間摘要。':'已有較新的站間摘要，或持久紀錄已失效；不能使用舊續局碼。'),{code:'CHECKPOINT_REJECTED'});
/** One Redis Lua transaction is the authority. A missing configuration is explicitly volatile. */
export class AsterCheckpointLedger {
 constructor(options={}){this.store=options.store??{configured:false};this.persistent=this.store.configured===true;this.mode=this.persistent?'redis-rest':'volatile';this.recovery=this.persistent&&options.recovery?new CedarCheckpointRecovery({...typeof options.recovery==='object'?options.recovery:{},store:this.store}):null;}
 async operation(namespace,payload,op,previous=0,owner='',ttl){
  if(!this.persistent)return;
  let result;try{result=await this.store.command('EVAL',CHECKPOINT_ATOMIC,1,'taipei-gp:aster:checkpoint:'+namespace+':'+payload.lineage,op,payload.generation,payload.id,op==='claim'?owner:previous,JSON.stringify({generation:payload.generation,id:payload.id,expiresAt:payload.expiresAt}),Math.max(1,Math.ceil(ttl??1)));}catch{throw Object.assign(Error('持久續局儲存暫時無法確認；未允許恢復或發布，請稍後重試。'),{code:'CHECKPOINT_STORAGE_UNAVAILABLE'});}
  if(result!=='ok')throw rejected(result);
 }
 publish(namespace,payload,previous,now){return this.operation(namespace,payload,'publish',previous,'',payload.expiresAt-now);}
 check(namespace,payload){return this.operation(namespace,payload,'check');}
 claim(namespace,payload,owner){return this.operation(namespace,payload,'claim',0,owner);}
 capability(){return{version:ASTER_CHECKPOINT_VERSION,mode:this.mode,persistent:this.persistent,atomicClaims:this.persistent,restartReplayProtection:this.persistent,claimRecovery:this.recovery?'leased-station-only-with-fencing':'same-process-only-after-first-restore',cedarRecovery:this.recovery?.capability()??null};}
}
