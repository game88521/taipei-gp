import {randomUUID,randomBytes} from 'node:crypto';
import {parseAtlasBackup} from '../src/atlas-backup.ts';
import {UUID} from '../shared/lap-proof.js';
import {createStore,requestStore,ApiError,apiReply,failReply,bodyOf,authenticate,accountKey,cloudHistoryKey,sha,header,rateLimit,CLOUD_WRITE,CLOUD_DELETE,CLOUD_BACKUP_BYTES,CLOUD_HISTORY_COUNT,CLOUD_HISTORY_BYTES} from '../server/lantern-persistence.mjs';
const publicVersion=a=>({revision:a.revision,updatedAt:a.updatedAt,backup:a.backup});
const metadata=a=>({revision:a.revision,updatedAt:a.updatedAt,bytes:Buffer.byteLength(JSON.stringify(a.backup)),slots:a.backup.slots.filter(s=>s.raw!==null).length,replays:a.backup.replays.length});
export function createCloudHandler(options={}){
 const backend=options.store??createStore(options),now=options.now??Date.now;
 return async(req,res)=>{const store=requestStore(backend,options.requestTimeoutMs);try{
  if(!['GET','POST','PUT','DELETE'].includes(req.method)){res.setHeader('Allow','GET, POST, PUT, DELETE');throw new ApiError(405,'method');}
  if(!store.configured)throw new ApiError(503,'not-configured');
  if(req.method==='POST'){
   const b=bodyOf(req,1024);if(b.action!=='create')throw new ApiError(400,'action');
   const ip=sha(header(req,'x-forwarded-for').split(',')[0].trim()||req.socket?.remoteAddress||'unknown');await rateLimit(store,'create:'+ip,60);
   const id=randomUUID(),key=randomBytes(32).toString('base64url'),at=new Date(now()).toISOString(),account={auth:sha(key),revision:0,updatedAt:at,backup:null,operationId:null,fingerprint:null};
   if(!await store.command('SET',accountKey(id),JSON.stringify(account),'NX'))throw new ApiError(503,'unavailable');
   return apiReply(res,201,{accountId:id,recoveryKey:key,revision:0,updatedAt:at});
  }
  const {id,account}=await authenticate(req,store);
  if(req.method==='GET'){
   const q=req.query??Object.fromEntries(new URL(req.url??'/api/cloud','http://local').searchParams);
   if(Object.keys(q).some(k=>!['history','revision'].includes(k))||q.history!==undefined&&q.history!=='1'||q.history!==undefined&&q.revision!==undefined)throw new ApiError(400,'query');
   if(q.history===undefined&&q.revision===undefined)return apiReply(res,200,publicVersion(account));
   if(q.revision!==undefined&&(!/^[1-9][0-9]{0,15}$/.test(String(q.revision))||!Number.isSafeInteger(Number(q.revision))))throw new ApiError(400,'revision');
   const previous=(await store.command('LRANGE',cloudHistoryKey(id),0,CLOUD_HISTORY_COUNT-1)).map(raw=>JSON.parse(raw)).filter(v=>v.revision<account.revision);
   if(q.history==='1')return apiReply(res,200,{revision:account.revision,updatedAt:account.updatedAt,versions:[...(account.backup?[account]:[]),...previous].map(metadata),retention:{previousVersions:CLOUD_HISTORY_COUNT,previousBytes:CLOUD_HISTORY_BYTES}});
   const selected=[account,...previous].find(v=>v.revision===Number(q.revision)&&v.backup);if(!selected)throw new ApiError(404,'version-not-found');return apiReply(res,200,publicVersion(selected));
  }
  const b=bodyOf(req);if(!Number.isSafeInteger(b.expectedRevision)||b.expectedRevision<0)throw new ApiError(400,'revision');
  if(req.method==='DELETE'){
   const r=await store.command('EVAL',CLOUD_DELETE,2,accountKey(id),cloudHistoryKey(id),account.auth,b.expectedRevision);
   if(r[0]==='conflict')throw new ApiError(409,'revision-conflict',{revision:Number(r[1])});if(r[0]!=='ok')throw new ApiError(401,'unauthorized');return apiReply(res,200,{deleted:true});
  }
  if(typeof b.operationId!=='string'||!UUID.test(b.operationId))throw new ApiError(400,'operation');
  if(b.expectedRevision>=Number.MAX_SAFE_INTEGER)throw new ApiError(400,'revision');
  const restoring=Object.hasOwn(b,'restoreRevision');let backup;
  if(restoring){if(Object.hasOwn(b,'backup')||!Number.isSafeInteger(b.restoreRevision)||b.restoreRevision<1||b.restoreRevision>=b.expectedRevision)throw new ApiError(400,'revision');}
  else{try{backup=parseAtlasBackup(JSON.stringify(b.backup));}catch{throw new ApiError(400,'backup');}if(Buffer.byteLength(JSON.stringify(backup))>CLOUD_BACKUP_BYTES)throw new ApiError(413,'payload-too-large');}
  const fingerprint=sha(JSON.stringify(restoring?{expectedRevision:b.expectedRevision,restoreRevision:b.restoreRevision}:{expectedRevision:b.expectedRevision,backup}));
  // A receipt retry may bypass the write frequency guard, but cannot change its payload.
  const receiptKey=accountKey(id)+':receipt:'+b.operationId;
  if(account.operationId!==b.operationId&&!await store.command('GET',receiptKey))await rateLimit(store,'upload:'+id,3);
  // Lua verifies this immutable raw source is STILL retained before CAS writes. Receipt
  // retries are checked first in Lua, so an already-evicted source remains retryable.
  let sourceRaw='';if(restoring){sourceRaw=(await store.command('LRANGE',cloudHistoryKey(id),0,CLOUD_HISTORY_COUNT-1)).find(raw=>JSON.parse(raw).revision===b.restoreRevision)??'';if(sourceRaw)backup=parseAtlasBackup(JSON.stringify(JSON.parse(sourceRaw).backup));}
  const next={auth:account.auth,revision:b.expectedRevision+1,backup,updatedAt:new Date(now()).toISOString(),operationId:b.operationId,fingerprint};
  const r=await store.command('EVAL',CLOUD_WRITE,3,accountKey(id),receiptKey,cloudHistoryKey(id),account.auth,b.expectedRevision,b.operationId,fingerprint,JSON.stringify(next),restoring?String(b.restoreRevision):'',sourceRaw);
  if(r[0]==='conflict')throw new ApiError(409,'revision-conflict',{revision:Number(r[1])});if(r[0]==='idempotency')throw new ApiError(409,'idempotency-conflict');if(r[0]==='version')throw new ApiError(404,'version-not-found');if(r[0]!=='ok')throw new ApiError(401,'unauthorized');return apiReply(res,200,{revision:Number(r[1]),updatedAt:r[2]});
 }catch(e){return failReply(res,e);}};
}
export default createCloudHandler();
