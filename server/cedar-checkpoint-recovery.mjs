// Rex <game88521@gmail.com>. Station-only leases. A lease never extends the signed ticket's TTL.
export const CEDAR_RECOVERY_VERSION='cedar-station-lease-v1';
export const CEDAR_LEASE_MS=30000,CEDAR_RENEW_MS=5000;
const error=(code='CHECKPOINT_LEASE_LOST')=>Object.assign(Error(code==='CHECKPOINT_STORAGE_UNAVAILABLE'?'持久續局儲存未確認；房間已停止操作，請稍後重試。':'站間恢復租約已失效；請重新使用最新摘要恢復，不能繼續操作舊房間。'),{code});
/** Both keys retain the original lineage TTL. Redis TIME, never a caller clock, owns the lease. */
export const CEDAR_CHECKPOINT_ATOMIC=`-- cedar-station-lease-v1
local raw=redis.call('GET',KEYS[1]);if not raw then return {'stale'} end
local source=cjson.decode(raw);local generation=tonumber(ARGV[2]);local id=ARGV[3]
local ttl=redis.call('PTTL',KEYS[1]);if ttl<=0 or source.generation~=generation or source.id~=id then return {'stale'} end
local op=ARGV[1];local owner=ARGV[4];local fence=tonumber(ARGV[5]);local duration=math.min(tonumber(ARGV[6]),ttl)
local clock=redis.call('TIME');local now=tonumber(clock[1])*1000+math.floor(tonumber(clock[2])/1000)
local saved=redis.call('GET',KEYS[2]);local old=nil;if saved then old=cjson.decode(saved) end
local function save(value) redis.call('SET',KEYS[2],cjson.encode(value),'PX',ttl) end
if source.owner and source.owner~='cedar-station-lease-v1' then return {'claimed'} end
if op=='prepare' then
 if old and old.generation==generation and old.id==id then
  if old.state=='started' then return {'started'} end
  if old.leaseUntil>now then
   if old.owner~=owner then return {'claimed'} end
   return {'ok',old.epoch,old.leaseUntil-now,old.state}
  end
 end
 local epoch=(old and old.epoch or 0)+1
 old={generation=generation,id=id,owner=owner,epoch=epoch,state='prepared',leaseUntil=now+duration}
 source.owner='cedar-station-lease-v1';redis.call('SET',KEYS[1],cjson.encode(source),'KEEPTTL')
 save(old);return {'ok',epoch,duration,'prepared'}
end
if not old or old.generation~=generation or old.id~=id or old.owner~=owner or old.epoch~=fence then return {'fenced'} end
-- An ambiguous consume response may be retried by this exact owner/fence, even after its old lease deadline.
if old.state=='started' then if op=='consume' then return {'ok',old.epoch,0,'started'} end return {'started'} end
if old.leaseUntil<=now then return {'fenced'} end
if op=='mount' then old.state='mounted'
elseif op=='renew' then old.leaseUntil=now+duration
elseif op=='consume' then if old.state~='mounted' then return {'unmounted'} end old.state='started'
else return {'operation'} end
save(old);return {'ok',old.epoch,math.max(0,old.leaseUntil-now),old.state}`;

export class CedarCheckpointRecovery {
 constructor(options={}){
  this.store=options.store;this.now=options.monotonicNow??(()=>performance.now());this.leaseMs=options.leaseMs??CEDAR_LEASE_MS;this.renewMs=options.renewMs??CEDAR_RENEW_MS;this.safetyMs=options.safetyMs??1000;this.autoRenew=options.autoRenew!==false;this.contexts=new Map();this.pending=new Map();
  if(!Number.isSafeInteger(this.leaseMs)||this.leaseMs<100||this.leaseMs>CEDAR_LEASE_MS||!Number.isSafeInteger(this.safetyMs)||this.safetyMs<1||this.safetyMs>=this.leaseMs||!Number.isSafeInteger(this.renewMs)||this.renewMs<1||this.renewMs>=this.leaseMs-this.safetyMs)throw Error('Invalid Cedar lease bounds');
 }
 async command(namespace,payload,owner,op,epoch=0){
  const began=this.now();let result;
  try{result=await this.store.command('EVAL',CEDAR_CHECKPOINT_ATOMIC,2,'taipei-gp:aster:checkpoint:'+namespace+':'+payload.lineage,'taipei-gp:cedar:checkpoint:'+namespace+':'+payload.lineage,op,payload.generation,payload.id,owner,epoch,this.leaseMs);}catch{throw error('CHECKPOINT_STORAGE_UNAVAILABLE');}
  if(!Array.isArray(result)||result[0]!=='ok')throw error('CHECKPOINT_REJECTED');
  const [,fence,remaining,state]=result;if(!Number.isSafeInteger(fence)||fence<1||!Number.isFinite(remaining)||remaining<0||!['prepared','mounted','started'].includes(state))throw error('CHECKPOINT_STORAGE_UNAVAILABLE');
  return{epoch:fence,state,deadline:began+Math.min(this.leaseMs,remaining)-this.safetyMs};
 }
 prepare(namespace,payload,owner){
  for(const [key,lease]of this.contexts)if(!lease.bindings.size&&(lease.lost||lease.started||!lease.valid())){lease.stop();this.contexts.delete(key);}
  const key=namespace+':'+payload.id+':'+owner,old=this.contexts.get(key);
  if(old&&!old.lost){if(old.uncertain||old.publicationPending)return Promise.reject(error('CHECKPOINT_STORAGE_UNAVAILABLE'));if(old.started)return Promise.reject(error('CHECKPOINT_REJECTED'));if(old.valid())return Promise.resolve(old);old.invalidate();}
  if(this.pending.has(key))return this.pending.get(key);
  const work=this.command(namespace,payload,owner,'prepare').then(grant=>{const lease=new CedarLease(this,namespace,payload,owner,grant);lease.assert(false,true);this.contexts.set(key,lease);return lease;}).finally(()=>this.pending.delete(key));this.pending.set(key,work);return work;
 }
 capability(){return{version:CEDAR_RECOVERY_VERSION,leaseMs:this.leaseMs,renewMs:this.renewMs,clock:'redis-time',fencing:true,mountAcknowledgement:true,startedTicketsRecoverable:false,ticketTtlExtended:false};}
}
class CedarLease {
 constructor(recovery,namespace,payload,owner,grant){Object.assign(this,{recovery,namespace,payload,owner,epoch:grant.epoch,deadline:grant.deadline,state:grant.state,lost:false,uncertain:false,bindings:new Map(),listeners:new Map(),timer:null,renewing:null});}
 get started(){return this.state==='started';}
 valid(){return !this.lost&&!this.uncertain&&(this.started||this.recovery.now()<this.deadline);}
 assert(allowConsumeRetry=false,allowPrepared=false){if(this.lost||this.publicationPending||this.uncertain&&!allowConsumeRetry||!this.uncertain&&!this.started&&this.recovery.now()>=this.deadline||!allowPrepared&&!this.started&&this.state!=='mounted')throw error();}
 async mount(){this.assert(false,true);if(this.state==='mounted')return this;try{const grant=await this.recovery.command(this.namespace,this.payload,this.owner,'mount',this.epoch);this.assert(false,true);this.deadline=Math.min(this.deadline,grant.deadline);this.state=grant.state;this.assert();return this;}catch(e){this.invalidate();throw e;}}
 async renew(){
  if(this.started||this.lost||this.uncertain||this.publicationPending)return;if(this.renewing)return this.renewing;
  try{this.assert();}catch(e){this.invalidate();throw e;}
  this.renewing=this.recovery.command(this.namespace,this.payload,this.owner,'renew',this.epoch).then(grant=>{this.assert();this.deadline=grant.deadline;this.state=grant.state;this.assert();},e=>{this.invalidate();throw e;}).catch(e=>{this.invalidate();throw e;}).finally(()=>{this.renewing=null;});return this.renewing;
 }
 async consume(){
  if(this.renewing)await this.renewing;
  if(this.uncertain&&this.recovery.now()>=this.consumeDeadline){this.invalidate();throw error();}
  if(this.started){this.assert();return;}this.assert(true);if(!this.uncertain)this.consumeDeadline=this.recovery.now()+60000;this.uncertain=true;this.stop();
  try{const grant=await this.recovery.command(this.namespace,this.payload,this.owner,'consume',this.epoch);if(this.lost)throw error();this.state=grant.state;this.uncertain=false;this.assert();}
  catch(e){if(e.code!=='CHECKPOINT_STORAGE_UNAVAILABLE')this.invalidate();throw e;}
 }
 bind(service,room){
  if(room.cedarRecovery&&room.cedarRecovery!==this)room.cedarRecovery.unbind(room);
  Object.defineProperty(room,'cedarRecovery',{value:this,writable:true,configurable:true,enumerable:false});this.bindings.set(room,service);
  if(typeof room.phase==='string'){let phase=room.phase;Object.defineProperty(room,'phase',{enumerable:true,configurable:true,get:()=>phase,set:next=>{this.assert(false,true);if(['countdown','racing','running'].includes(next)&&!this.started)throw error();phase=next;}});}
  if(this.recovery.autoRenew&&!this.timer&&!this.started){this.timer=setInterval(()=>{
   if(!this.valid()){if(!this.uncertain)this.invalidate();return;}
   const alive=[...this.bindings].some(([r,s])=>!s||!s.closed&&s.rooms.get(r.code)===r&&[...r.players.values()].some(p=>p.connected||p.client));
   if(alive)void this.renew().catch(()=>{});
  },this.recovery.renewMs);this.timer.unref?.();}return this;
 }
 unbind(room){this.bindings.delete(room);if(!this.bindings.size)this.stop();}
 async pauseForPublication(){this.stop();if(this.publicationPending){if(this.recovery.now()<this.publicationDeadline)return;this.invalidate();throw error();}if(this.renewing)await this.renewing;this.assert();this.publicationPending=true;this.publicationDeadline=this.recovery.now()+60000;}
 watch(owner,key,run){let rows=this.listeners.get(owner);if(!rows){rows=new Map();this.listeners.set(owner,rows);}rows.set(key,run);}
 stop(){if(this.timer)clearInterval(this.timer);this.timer=null;}
 invalidate(){if(this.lost)return;this.lost=true;this.stop();for(const [room,service]of this.bindings){if(!service||service.rooms.get(room.code)!==room)continue;
   service.rooms.delete(room.code);for(const [key,value]of service.seriesRestores??[])if(value===room)service.seriesRestores.delete(key);
   for(const p of room.players.values()){const c=p.client;if(c){service.send(c,{type:'error',code:'CHECKPOINT_LEASE_LOST',message:error().message});c.room=c.player=null;p.client=null;p.connected=false;try{c.ws.close(1013,'Checkpoint lease lost');}catch{}}p.ready=false;p.queue=[];if(p.car){p.car.v=p.car.vx=p.car.vz=p.car.w=0;}}
   for(const c of room.observers??[])try{c.room=null;c.ws.close(1013,'Checkpoint lease lost');}catch{}
   for(const viewer of room.spectators?.values()??[])try{const c=viewer.client;c.room=c.player=null;c.viewer=null;c.ws.close(1013,'Checkpoint lease lost');}catch{}
  }this.bindings.clear();for(const rows of this.listeners.values())for(const run of rows.values())run();this.listeners.clear();}
}
export function bindCedarRoom(service,room,lease){if(lease)lease.bind(service,room);return room;}
export function releaseCedarRoom(room){room?.cedarRecovery?.unbind(room);}
export function cedarRoomAllowed(service,room,allowConsumeRetry=false,allowPublicationRetry=false){const lease=room?.cedarRecovery;if(!lease)return true;if(lease.publicationPending){if(lease.recovery.now()>=lease.publicationDeadline)lease.invalidate();return !lease.lost&&allowPublicationRetry;}if(lease.uncertain&&lease.recovery.now()>=lease.consumeDeadline)lease.invalidate();if(lease.state==='prepared'&&lease.valid())return false;try{lease.assert(allowConsumeRetry);return true;}catch{if(!lease.uncertain)lease.invalidate();return false;}}
/** Call only after normal host, phase, revision, roster and ready checks have passed. */
export function consumeCedarRoom(room,continueStart){const lease=room?.cedarRecovery;if(!lease||lease.started)return null;return lease.consume().then(continueStart);}
