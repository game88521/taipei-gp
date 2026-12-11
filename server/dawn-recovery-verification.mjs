// Rex <game88521@gmail.com>. Verification only: opt-in test target, bounded keys and no secret output.
import {randomBytes} from 'node:crypto';
import {CHECKPOINT_ATOMIC} from './aster-checkpoint-ledger.mjs';
import {CEDAR_CHECKPOINT_ATOMIC} from './cedar-checkpoint-recovery.mjs';
export const DAWN_RECOVERY_MAX_TTL_MS=15000,DAWN_RECOVERY_MAX_KEYS=64,DAWN_RECOVERY_MAX_COMMANDS=256;
const failure=code=>Object.assign(Error(code),{code});
const configured=v=>typeof v==='string'&&v.length>0;
const productionPairs=env=>[[env.KV_REST_API_URL,env.KV_REST_API_TOKEN],[env.UPSTASH_REDIS_REST_URL,env.UPSTASH_REDIS_REST_TOKEN]];
function targetUrl(raw){let url;try{url=new URL(raw);}catch{throw failure('DAWN_TEST_URL_INVALID');}const local=['127.0.0.1','localhost','[::1]'].includes(url.hostname);if(url.username||url.password||url.search||url.hash||!['http:','https:'].includes(url.protocol)||!local&&url.protocol!=='https:')throw failure('DAWN_TEST_URL_INVALID');return{url,local};}
const origin=raw=>{try{return new URL(raw).origin;}catch{return null;}};
/** This function never opens dotenv files, contacts a host, or returns environment values. */
export function inspectDawnRecoveryConfig(env={}){
 const variables=Object.fromEntries(['DAWN_REDIS_TEST_REST_URL','DAWN_REDIS_TEST_REST_TOKEN','DAWN_REDIS_TEST_ACK','KV_REST_API_URL','KV_REST_API_TOKEN','UPSTASH_REDIS_REST_URL','UPSTASH_REDIS_REST_TOKEN','MERIDIAN_CHECKPOINT_SECRET','SERIES_RESUME_SECRET'].map(key=>[key,configured(env[key])]));
 let urlValid=false,loopback=false;try{const t=targetUrl(env.DAWN_REDIS_TEST_REST_URL);urlValid=true;loopback=t.local;}catch{}
 const matchesProduction=productionPairs(env).some(([url,token])=>configured(url)&&origin(url)!==null&&origin(url)===origin(env.DAWN_REDIS_TEST_REST_URL)||configured(token)&&token===env.DAWN_REDIS_TEST_REST_TOKEN),tokenValid=configured(env.DAWN_REDIS_TEST_REST_TOKEN)&&env.DAWN_REDIS_TEST_REST_TOKEN.length<=4096&&!/[\x00-\x20\x7f]/.test(env.DAWN_REDIS_TEST_REST_TOKEN);
 const signing={meridian:typeof env.MERIDIAN_CHECKPOINT_SECRET==='string'&&/^[a-f0-9]{64}$/.test(env.MERIDIAN_CHECKPOINT_SECRET),series:typeof env.SERIES_RESUME_SECRET==='string'&&Buffer.byteLength(env.SERIES_RESUME_SECRET)>=32&&Buffer.byteLength(env.SERIES_RESUME_SECRET)<=4096};
 const acknowledged=env.DAWN_REDIS_TEST_ACK==='isolated-nonproduction';
 return{variables,testTarget:{configured:variables.DAWN_REDIS_TEST_REST_URL&&variables.DAWN_REDIS_TEST_REST_TOKEN,urlValid,tokenValid,loopback,acknowledged,matchesProduction,eligible:tokenValid&&urlValid&&acknowledged&&!matchesProduction},signing,networkChecked:false,providerVerified:false,renderConfigurationVerified:false};
}
export function dawnRecoveryTestTarget(env={}){const check=inspectDawnRecoveryConfig(env);if(!check.testTarget.eligible)throw failure(check.testTarget.matchesProduction?'DAWN_PRODUCTION_TARGET_REJECTED':!check.testTarget.acknowledged?'DAWN_TEST_ACK_REQUIRED':'DAWN_TEST_CONFIGURATION_REQUIRED');return{url:env.DAWN_REDIS_TEST_REST_URL,token:env.DAWN_REDIS_TEST_REST_TOKEN};}
const families=new Set(['party','cup','championship','series']),hex24=v=>typeof v==='string'&&/^[a-f0-9]{24}$/.test(v);
/** Remap only caller-created test lineages. Neither Lua nor production records are edited. */
export function createDawnRecoveryGuard(store,{runId=randomBytes(12).toString('hex'),maxTtlMs=DAWN_RECOVERY_MAX_TTL_MS,maxCommands=DAWN_RECOVERY_MAX_COMMANDS}={}){
 if(!hex24(runId)||!Number.isSafeInteger(maxTtlMs)||maxTtlMs<1000||maxTtlMs>DAWN_RECOVERY_MAX_TTL_MS||!Number.isSafeInteger(maxCommands)||maxCommands<1||maxCommands>DAWN_RECOVERY_MAX_COMMANDS)throw failure('DAWN_GUARD_BOUNDS');
 const prefix='taipei-gp:dawn:recovery:'+runId+':',keys=new Map(),issued=new Set(),trace=[];let commands=0,closed=false;
 const parse=key=>{const match=/^taipei-gp:(aster|cedar):checkpoint:(party|cup|championship|series):([a-f0-9]{24})$/.exec(key);if(!match)throw failure('DAWN_KEY_REJECTED');return{source:match[1],family:match[2],lineage:match[3]};};
 const translate=(key,allowNew=false)=>{const parts=parse(key),scope=parts.family+':'+parts.lineage;if(!issued.has(scope)&&!allowNew)throw failure('DAWN_UNISSUED_KEY');if(!keys.has(key)){if(keys.size>=DAWN_RECOVERY_MAX_KEYS)throw failure('DAWN_KEY_LIMIT');keys.set(key,prefix+parts.source+':'+scope);}return keys.get(key);};
 return{
  configured:true,runId,
  adopt(family,payload){if(!families.has(family)||!hex24(payload?.lineage)||!hex24(payload?.id)||!Number.isSafeInteger(payload.generation)||payload.generation<1||payload.generation>10||!Number.isSafeInteger(payload.expiresAt)||payload.expiresAt<=Date.now()||payload.expiresAt-Date.now()>maxTtlMs)throw failure('DAWN_PUBLICATION_REJECTED');issued.add(family+':'+payload.lineage);},
  payload(family='party',ttlMs=maxTtlMs){if(!families.has(family)||!Number.isSafeInteger(ttlMs)||ttlMs<1||ttlMs>maxTtlMs)throw failure('DAWN_GUARD_BOUNDS');const payload={lineage:randomBytes(12).toString('hex'),id:randomBytes(12).toString('hex'),generation:1,expiresAt:Date.now()+ttlMs};issued.add(family+':'+payload.lineage);return payload;},
  async command(...input){
   if(closed||++commands>maxCommands)throw failure('DAWN_COMMAND_LIMIT');const command=[...input],op=String(command[0]??'').toUpperCase();let contract,action;
   if(op==='EVAL'){
    if(command[1]!==CHECKPOINT_ATOMIC&&command[1]!==CEDAR_CHECKPOINT_ATOMIC)throw failure('DAWN_SCRIPT_REJECTED');const cedar=command[1]===CEDAR_CHECKPOINT_ATOMIC,count=cedar?2:1;if(command[2]!==count||command.length!==(cedar?11:10))throw failure('DAWN_COMMAND_REJECTED');
    const first=parse(command[3]);if(first.source!=='aster')throw failure('DAWN_KEY_REJECTED');if(cedar){const second=parse(command[4]);if(second.source!=='cedar'||second.family!==first.family||second.lineage!==first.lineage)throw failure('DAWN_KEY_REJECTED');}
    const offset=3+count;action=command[offset];contract=cedar?'cedar':'aster';if(!(cedar?['prepare','mount','renew','consume']:['publish','check','claim']).includes(action)||!Number.isSafeInteger(command[offset+1])||command[offset+1]<1||command[offset+1]>10||!hex24(command[offset+2]))throw failure('DAWN_COMMAND_REJECTED');
    if(!cedar&&action==='publish'){
     let value;try{value=JSON.parse(command[offset+4]);}catch{throw failure('DAWN_PUBLICATION_REJECTED');}const ttl=Number(command[offset+5]);if(!Number.isFinite(ttl)||ttl<1||ttl>maxTtlMs||value.generation!==command[offset+1]||value.id!==command[offset+2]||!Number.isSafeInteger(value.expiresAt)||value.expiresAt-Date.now()>maxTtlMs+50||value.expiresAt<=Date.now())throw failure('DAWN_PUBLICATION_REJECTED');
    }
    if(cedar&&(!Number.isSafeInteger(command[offset+5])||command[offset+5]<100||command[offset+5]>maxTtlMs))throw failure('DAWN_GUARD_BOUNDS');for(let i=3;i<3+count;i++)command[i]=translate(command[i]);
   }else if(['GET','PTTL','DEL'].includes(op)&&command.length===2){command[1]=translate(command[1]);contract='inspection';action=op;}
   else throw failure('DAWN_COMMAND_REJECTED');
   try{const result=await store.command(...command),known=new Set(['ok','stale','claimed','fenced','started','unmounted','operation']),status=Array.isArray(result)?result[0]:result;trace.push({contract,op:action,status:'ok',result:known.has(status)?status:null});return result;}catch{trace.push({contract,op:action,status:'unavailable'});throw failure('DAWN_DEPENDENCY_UNAVAILABLE');}
  },
  async cleanup(){closed=true;let removed=0;for(const key of keys.values()){if(!key.startsWith(prefix))throw failure('DAWN_KEY_REJECTED');try{await store.command('DEL',key);if(await store.command('PTTL',key)!==-2)throw failure('DAWN_CLEANUP_FAILED');removed++;}catch{throw failure('DAWN_CLEANUP_FAILED');}}return{removed,onlyOwnedKeys:true};},
  summary(){return{runId,issuedLineages:issued.size,ownedKeys:keys.size,commands,maxTtlMs,trace:structuredClone(trace)};},
 };
}
