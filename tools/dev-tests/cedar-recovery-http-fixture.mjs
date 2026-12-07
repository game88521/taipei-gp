// Rex <game88521@gmail.com>. Stateful loopback HTTP model, not a Redis/Lua implementation.
import {createServer} from 'node:http';
import {pathToFileURL} from 'node:url';
import {CHECKPOINT_ATOMIC} from '../../server/aster-checkpoint-ledger.mjs';
import {CEDAR_CHECKPOINT_ATOMIC,CEDAR_RECOVERY_VERSION} from '../../server/cedar-checkpoint-recovery.mjs';

const modes=new Set(['normal','html','timeout-after-prepare','timeout-after-consume','fail-renew']);
const clone=value=>structuredClone(value);
const validNumber=value=>typeof value==='number'&&Number.isFinite(value);

/**
 * Model only the two committed EVAL contracts through real loopback HTTP.
 * rows: Map<key,{value: decoded Redis JSON, expiresAt: model-clock milliseconds}>.
 * advance() also purges expired keys. ttl(key) returns remaining milliseconds, or -2.
 * A response timeout is injected after a successful state change, once; renewal
 * failures and HTML remain active until mode('normal'). No credentials are read.
 */
export function createCedarFixture({now=Date.now(),responseDelayMs=250}={}){
 let offset=0,currentMode='normal',server=null,endpoint=null,sequence=0;
 const rows=new Map(),trace=[],delays=new Map();
 const clock=()=>{
  const value=(typeof now==='function'?now():now)+offset;
  if(!validNumber(value)||value<0)throw Error('Invalid fixture model clock');
  return Math.floor(value);
 };
 clock();
 if(!Number.isSafeInteger(responseDelayMs)||responseDelayMs<1)throw Error('Invalid fixture response delay');
 const purge=()=>{const at=clock();for(const[key,row]of rows)if(row.expiresAt<=at)rows.delete(key);};
 const get=key=>{purge();return rows.get(key);};
 const put=(key,value,ttl,expiresAt=clock()+ttl)=>{
  if(!validNumber(ttl)||ttl<=0)throw Error('Invalid PX expiry in fixture model');
  rows.set(key,{value:clone(value),expiresAt});
 };
 const integer=value=>{const number=Number(value);if(!Number.isSafeInteger(number))throw Error('Invalid integer argument');return number;};

 function legacy(keys,args){
  const [key]=keys,[op,generationValue,id,expected,raw,ttlValue]=args;
  const generation=integer(generationValue),row=get(key),old=row?.value;
  if(op==='publish'){
   if(old&&old.generation===generation&&old.id===id)return 'ok';
   if((old?.generation??0)!==integer(expected))return 'stale';
   put(key,JSON.parse(raw),integer(ttlValue));return 'ok';
  }
  if(!old||old.generation!==generation||old.id!==id)return 'stale';
  if(op==='claim'){
   if(old.owner&&old.owner!==expected)return 'claimed';
   if(!old.owner){const ttl=row.expiresAt-clock();if(ttl<=0)return 'stale';put(key,{...old,owner:expected},ttl,row.expiresAt);}
  }
  // The v1 Lua returns ok for an otherwise matching unknown operation too.
  return 'ok';
 }

 function cedar(keys,args){
  const [sourceKey,leaseKey]=keys,[op,generationValue,id,owner,fenceValue,durationValue]=args;
  const generation=integer(generationValue),fence=integer(fenceValue),sourceRow=get(sourceKey);
  if(!sourceRow)return ['stale'];
  const source=sourceRow.value,ttl=sourceRow.expiresAt-clock();
  if(ttl<=0||source.generation!==generation||source.id!==id)return ['stale'];
  const duration=Math.min(integer(durationValue),ttl),at=clock(),old=get(leaseKey)?.value;
  if(duration<=0)throw Error('Invalid Cedar duration');
  const save=value=>put(leaseKey,value,ttl,sourceRow.expiresAt);
  if(source.owner&&source.owner!==CEDAR_RECOVERY_VERSION)return ['claimed'];
  if(op==='prepare'){
   if(old&&old.generation===generation&&old.id===id){
    if(old.state==='started')return ['started'];
    if(old.leaseUntil>at){
     if(old.owner!==owner)return ['claimed'];
     return ['ok',old.epoch,old.leaseUntil-at,old.state];
    }
   }
   const epoch=(old?.epoch??0)+1;
   const next={generation,id,owner,epoch,state:'prepared',leaseUntil:at+duration};
   put(sourceKey,{...source,owner:CEDAR_RECOVERY_VERSION},ttl,sourceRow.expiresAt);
   save(next);return ['ok',epoch,duration,'prepared'];
  }
  if(!old||old.generation!==generation||old.id!==id||old.owner!==owner||old.epoch!==fence)return ['fenced'];
  if(old.state==='started')return op==='consume'?['ok',old.epoch,0,'started']:['started'];
  if(old.leaseUntil<=at)return ['fenced'];
  const next={...old};
  if(op==='mount')next.state='mounted';
  else if(op==='renew')next.leaseUntil=at+duration;
  else if(op==='consume'){
   if(old.state!=='mounted')return ['unmounted'];
   next.state='started';
  }else return ['operation'];
  save(next);return ['ok',next.epoch,Math.max(0,next.leaseUntil-at),next.state];
 }

 function evaluate(command){
  if(!Array.isArray(command)||command[0]!=='EVAL')throw Error('Only modeled EVAL commands are supported');
  const count=integer(command[2]),keys=command.slice(3,3+count),args=command.slice(3+count);
  if(keys.some(key=>typeof key!=='string'))throw Error('Invalid Redis key');
  if(command[1]===CHECKPOINT_ATOMIC&&count===1&&args.length===6)return {contract:'aster-v1',keys,op:args[0],result:legacy(keys,args)};
  if(command[1]===CEDAR_CHECKPOINT_ATOMIC&&count===2&&args.length===6)return {contract:'cedar-v1',keys,op:args[0],result:cedar(keys,args)};
  throw Error('Unmodeled EVAL script or argument count');
 }

 const wait=()=>new Promise(resolve=>{
  const timer=setTimeout(()=>{delays.delete(timer);resolve();},responseDelayMs);
  delays.set(timer,resolve);
 });
 async function handle(req,res){
  const entry={sequence:++sequence,at:clock(),method:req.method,path:req.url,mode:currentMode};trace.push(entry);
  res.setHeader('Cache-Control','no-store');
  try{
   if(req.method!=='POST'||req.url!=='/'){entry.status=501;res.writeHead(501,{'Content-Type':'application/json'});res.end(JSON.stringify({error:'Unmodeled fixture endpoint'}));return;}
   let command;
   // Postman interceptRequests may have already parsed this local HTTP request.
   if(req.body!==undefined)command=typeof req.body==='string'?JSON.parse(req.body):req.body;
   else{let bytes=0,body='';for await(const chunk of req){bytes+=chunk.length;if(bytes>256*1024)throw Error('Fixture request too large');body+=chunk;}command=JSON.parse(body);}
   entry.command=clone(command);
   if(currentMode==='html'){entry.status=503;entry.failure='html';res.writeHead(503,{'Content-Type':'text/html'});res.end('<p>Local Cedar fixture unavailable</p>');return;}
   const keyCount=Array.isArray(command)?Number(command[2]):0;
   const op=Array.isArray(command)?command[3+keyCount]:undefined;
   if(currentMode==='fail-renew'&&command?.[1]===CEDAR_CHECKPOINT_ATOMIC&&op==='renew'){
    entry.op=op;entry.status=503;entry.failure='fail-renew';res.writeHead(503,{'Content-Type':'application/json'});res.end(JSON.stringify({error:'Controlled renewal failure'}));return;
   }
   const result=evaluate(command);Object.assign(entry,result,{result:clone(result.result),status:200});
   const delay=(currentMode==='timeout-after-prepare'&&result.contract==='cedar-v1'&&result.op==='prepare'||currentMode==='timeout-after-consume'&&result.contract==='cedar-v1'&&result.op==='consume')&&result.result[0]==='ok';
   if(delay){entry.failure=currentMode;entry.committedBeforeDelay=true;entry.delayMs=responseDelayMs;currentMode='normal';await wait();}
   if(!res.destroyed){res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify({result:result.result}));entry.responseWritten=true;}
   else entry.responseWritten=false;
  }catch(error){
   entry.error=String(error.message);entry.status=501;
   if(!res.destroyed){res.writeHead(501,{'Content-Type':'application/json'});res.end(JSON.stringify({error:entry.error}));}
  }
 }

 return{
  rows,trace,
  get url(){return endpoint;},
  get now(){return clock();},
  ttl(key){const row=get(key);return row?row.expiresAt-clock():-2;},
  advance(ms){if(!Number.isSafeInteger(ms)||ms<0)throw Error('Advance requires nonnegative integer milliseconds');offset+=ms;purge();return clock();},
  mode(name){if(name===undefined)return currentMode;if(!modes.has(name))throw Error('Unknown fixture mode');currentMode=name;return currentMode;},
  async start(){
   if(endpoint)return endpoint;
   server=createServer(handle);await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
   endpoint='http://127.0.0.1:'+server.address().port;return endpoint;
  },
  async close(){
   for(const[timer,resolve]of delays){clearTimeout(timer);resolve();}delays.clear();
   if(!server)return;const active=server;server=null;endpoint=null;active.closeAllConnections();await new Promise((resolve,reject)=>active.close(error=>error?reject(error):resolve()));
  }
 };
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const fixture=createCedarFixture();void fixture.start().then(()=>console.log(JSON.stringify({fixture:'cedar-recovery',url:fixture.url,model:'JS explicit state machine; real Redis Lua/provider not verified'})),error=>{console.error(String(error.message));process.exitCode=1;});
 for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>{void fixture.close().finally(()=>process.exit(0));});
}
