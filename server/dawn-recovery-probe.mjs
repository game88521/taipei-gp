// Saved verification scenarios. Executes the unchanged application Lua, never a JS EVAL model.
import {randomBytes} from 'node:crypto';
import {AsterCheckpointLedger} from './aster-checkpoint-ledger.mjs';
import {CedarCheckpointRecovery} from './cedar-checkpoint-recovery.mjs';
import {createDawnRecoveryGuard} from './dawn-recovery-verification.mjs';
const wait=ms=>new Promise(r=>setTimeout(r,ms)),check=(condition)=>{if(!condition)throw Object.assign(Error('DAWN_PROBE_ASSERTION'),{code:'DAWN_PROBE_ASSERTION'});};
const denied=async(work,code='CHECKPOINT_REJECTED')=>{let caught;try{await work();}catch(e){caught=e;}check(caught?.code===code);};
export async function runDawnRecoveryProbe(store,{leaseMs=1000,safetyMs=100,runId}={}){
 const guarded=createDawnRecoveryGuard(store,{runId}),ledger=new AsterCheckpointLedger({store:guarded}),options={store:guarded,leaseMs,safetyMs,renewMs:200,autoRenew:false},cases=[];
 const source=(family,p)=>'taipei-gp:aster:checkpoint:'+family+':'+p.lineage,leaseKey=(family,p)=>'taipei-gp:cedar:checkpoint:'+family+':'+p.lineage,owner=()=>randomBytes(12).toString('hex');
 async function test(name,run){try{await run();cases.push({name,status:'PASS'});}catch(e){cases.push({name,status:'FAIL',code:typeof e?.code==='string'&&/^[A-Z_]+$/.test(e.code)?e.code:'DAWN_PROBE_FAILED'});}}
 let cleanup;
 try{
  for(const family of ['party','cup','championship','series'])await test(family+': Lua publish/prepare/mount/renew 原票TTL保持',async()=>{
   const p=guarded.payload(family);await ledger.publish(family,p,0,Date.now());const before=await guarded.command('PTTL',source(family,p)),r=new CedarCheckpointRecovery(options),lease=await r.prepare(family,p,owner());check(lease.state==='prepared'&&lease.epoch===1);await lease.mount();await lease.renew();const after=await guarded.command('PTTL',source(family,p)),ttl=await guarded.command('PTTL',leaseKey(family,p)),stored=JSON.parse(await guarded.command('GET',leaseKey(family,p)));check(after>0&&after<=before&&ttl>0&&ttl<=after+5&&stored.state==='mounted'&&stored.epoch===1);check(Math.abs(stored.leaseUntil-Date.now())<=leaseMs+1000);
  });
  await test('lease到期前唯一owner、同owner冪等；到期後新epoch拒舊mount/renew/consume',async()=>{
   const p=guarded.payload(),a=new CedarCheckpointRecovery(options),b=new CedarCheckpointRecovery(options),firstOwner=owner(),secondOwner=owner();await ledger.publish('party',p,0,Date.now());const first=await a.prepare('party',p,firstOwner);await first.mount();const same=await new CedarCheckpointRecovery(options).prepare('party',p,firstOwner);check(same.epoch===first.epoch);await denied(()=>b.prepare('party',p,secondOwner));await wait(leaseMs+180);const next=await b.prepare('party',p,secondOwner);check(next.epoch===2);await next.mount();for(const op of ['mount','renew','consume'])await denied(()=>a.command('party',p,firstOwner,op,first.epoch));
  });
  await test('started票即使租約過期也拒另一程序恢復；原owner consume可冪等確認',async()=>{
   const p=guarded.payload(),a=new CedarCheckpointRecovery(options),firstOwner=owner();await ledger.publish('party',p,0,Date.now());const first=await a.prepare('party',p,firstOwner);await first.mount();await first.consume();await wait(leaseMs+180);const retry=await a.command('party',p,firstOwner,'consume',first.epoch);check(retry.state==='started');await denied(()=>new CedarCheckpointRecovery(options).prepare('party',p,owner()));
  });
  await test('generation原子CAS拒舊票與舊fence；新generation可以恢復',async()=>{
   const p=guarded.payload('cup');await ledger.publish('cup',p,0,Date.now());const a=new CedarCheckpointRecovery(options),first=await a.prepare('cup',p,owner());await first.mount();const next={...p,id:randomBytes(12).toString('hex'),generation:2};await ledger.publish('cup',next,1,Date.now());await denied(()=>ledger.check('cup',p));await denied(()=>first.renew());const fresh=await new CedarCheckpointRecovery(options).prepare('cup',next,owner());check(fresh.epoch===2);
  });
  await test('Redis原始PTTL到期後source/lease均消失，不能延長票期限',async()=>{
   const p=guarded.payload('series',1400);await ledger.publish('series',p,0,Date.now());const a=new CedarCheckpointRecovery(options),lease=await a.prepare('series',p,owner());await lease.mount();await lease.renew();const ttl=await guarded.command('PTTL',source('series',p));check(ttl>0&&ttl<=1400);await wait(ttl+120);check(await guarded.command('PTTL',source('series',p))===-2&&await guarded.command('PTTL',leaseKey('series',p))===-2);await denied(()=>new CedarCheckpointRecovery(options).prepare('series',p,owner()));
  });
 }finally{try{cleanup=await guarded.cleanup();}catch{cleanup={status:'FAIL',onlyOwnedKeys:true};}}
 const summary={PASS:cases.filter(c=>c.status==='PASS').length,FAIL:cases.filter(c=>c.status==='FAIL').length};return{status:summary.FAIL||cleanup.status==='FAIL'?'FAIL':'PASS',cases,summary,cleanup,verification:guarded.summary(),realLuaRequired:true,providerVerified:false,renderConfigurationVerified:false};
}
