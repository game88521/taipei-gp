// Local harness: RESP2 transport to an actual redis-server executable. No Lua model.
import net from 'node:net';
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import {writeFile} from 'node:fs/promises';
import {CHECKPOINT_ATOMIC} from '../../server/aster-checkpoint-ledger.mjs';
import {CEDAR_CHECKPOINT_ATOMIC} from '../../server/cedar-checkpoint-recovery.mjs';
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function parse(bytes,offset=0){
 const end=bytes.indexOf('\r\n',offset);if(end<0)return null;const marker=String.fromCharCode(bytes[offset]),line=bytes.toString('utf8',offset+1,end),next=end+2;
 if(marker==='+')return{value:line,next};if(marker==='-')return{error:true,value:line,next};if(marker===':')return{value:Number(line),next};
 if(marker==='$'){const size=Number(line);if(size===-1)return{value:null,next};if(bytes.length<next+size+2)return null;return{value:bytes.toString('utf8',next,next+size),next:next+size+2};}
 if(marker==='*'){const count=Number(line);if(count===-1)return{value:null,next};const value=[];let at=next;for(let i=0;i<count;i++){const part=parse(bytes,at);if(!part)return null;if(part.error)return part;value.push(part.value);at=part.next;}return{value,next:at};}
 throw Error('DAWN_RESP_UNSUPPORTED');
}
export function redisCommand(port,command){return new Promise((resolve,reject)=>{
 const socket=net.createConnection({host:'127.0.0.1',port});let bytes=Buffer.alloc(0),finished=false;const finish=(error,value)=>{if(finished)return;finished=true;clearTimeout(timer);socket.destroy();error?reject(error):resolve(value);},timer=setTimeout(()=>finish(Error('DAWN_REDIS_TIMEOUT')),4000);
 socket.once('connect',()=>{const parts=[Buffer.from('*'+command.length+'\r\n')];for(const value of command){const b=Buffer.from(String(value));parts.push(Buffer.from('$'+b.length+'\r\n'),b,Buffer.from('\r\n'));}socket.write(Buffer.concat(parts));});
 socket.on('data',chunk=>{bytes=Buffer.concat([bytes,chunk]);try{const result=parse(bytes);if(result)finish(result.error?Object.assign(Error('DAWN_REAL_REDIS_ERROR'),{redisError:result.value}):null,result.value);}catch{finish(Error('DAWN_RESP_INVALID'));}});socket.once('error',()=>finish(Error('DAWN_REDIS_CONNECTION')));socket.once('end',()=>{if(!finished)finish(Error('DAWN_REDIS_CLOSED'));});
 });}
export async function localRedisEngine(binary,directory){
 const socket=net.createServer();await new Promise(r=>socket.listen(0,'127.0.0.1',r));const port=socket.address().port;await new Promise(r=>socket.close(r));let child,closed,output='';
 const config=['bind 127.0.0.1','protected-mode yes','port '+port,'save ""','appendonly yes','appendfsync always','dir "."','loglevel warning','databases 1','maxmemory 33554432','maxmemory-policy noeviction','lua-time-limit 3000','daemonize no'].join('\n')+'\n';await writeFile(directory+'/redis.conf',config);
 const engine={port,command:(...c)=>redisCommand(port,c),async start(){output='';child=spawn(binary,['redis.conf'],{cwd:directory,windowsHide:true,stdio:['ignore','pipe','pipe']});closed=new Promise(resolve=>{child.once('exit',(code,signal)=>resolve({code,signal}));child.once('error',()=>resolve({code:'spawn-failed'}));});child.stdout.on('data',b=>{if(output.length<64000)output+=b;});child.stderr.on('data',b=>{if(output.length<64000)output+=b;});const began=performance.now();while(performance.now()-began<7000){try{if(await engine.command('PING')==='PONG')return;}catch{}if(child.exitCode!==null)break;await wait(40);}await writeFile(directory+'/redis-startup.log',output);throw Error('DAWN_REDIS_START_FAILED');},async stop(){if(!child)return;const current=child;try{await engine.command('SHUTDOWN','NOSAVE');}catch{}const result=await Promise.race([closed,wait(2500).then(()=>null)]);if(!result){current.kill();await Promise.race([closed,wait(1500)]);}await writeFile(directory+'/redis-engine.log',output);child=null;},get pid(){return child?.pid;}};await engine.start();return engine;
}
/** Loopback REST wire adapter. All EVAL runs in Redis; faults affect only its HTTP response. */
export async function dawnRedisRestBridge(engine,runId){
 const prefix='taipei-gp:dawn:recovery:'+runId+':',trace=[];let mode='normal',requests=0;const delays=new Map();
 const server=createServer(async(req,res)=>{try{
  if(req.method!=='POST'||req.url!=='/'||req.headers.authorization!=='Bearer dawn-local-fixture'){res.writeHead(403);res.end('{}');return;}let body='';for await(const b of req){body+=b;if(Buffer.byteLength(body)>160000)throw Error();}const c=JSON.parse(body);if(!Array.isArray(c)||++requests>512)throw Error();
  const evalCommand=c[0]==='EVAL',count=evalCommand?c[2]:1,keys=evalCommand?c.slice(3,3+count):c.slice(1);if(!keys.length||keys.some(k=>typeof k!=='string'||!k.startsWith(prefix)||!/^taipei-gp:dawn:recovery:[a-f0-9]{24}:(aster|cedar):(party|cup|championship|series):[a-f0-9]{24}$/.test(k)))throw Error();
  if(evalCommand?![CHECKPOINT_ATOMIC,CEDAR_CHECKPOINT_ATOMIC].includes(c[1])||![1,2].includes(count):!['GET','PTTL','DEL'].includes(c[0])||c.length!==2)throw Error();const cedar=c[1]===CEDAR_CHECKPOINT_ATOMIC,op=evalCommand?c[3+count]:c[0],row={contract:evalCommand?cedar?'cedar':'aster':'inspection',op,committed:false};trace.push(row);
  if(mode==='fail-renew'&&cedar&&op==='renew'){row.failure='503-before-command';res.writeHead(503);res.end('{}');return;}
  const value=await engine.command(...c);row.committed=evalCommand;row.result=Array.isArray(value)?value[0]:value==='ok'?'ok':null;
  if(cedar&&value?.[0]==='ok'&&(mode==='timeout-after-prepare'&&op==='prepare'||mode==='timeout-after-consume'&&op==='consume')){row.failure=mode;row.committedBeforeDelay=true;mode='normal';await new Promise(resolve=>{const timer=setTimeout(()=>{delays.delete(timer);resolve();},900);delays.set(timer,resolve);});}
  if(!res.destroyed){res.setHeader('Content-Type','application/json');res.end(JSON.stringify({result:value}));}
 }catch{if(!res.destroyed){res.writeHead(503);res.end(JSON.stringify({error:'DAWN_LOCAL_REDIS_REQUEST_REJECTED'}));}}});await new Promise(r=>server.listen(0,'127.0.0.1',r));
 return{url:'http://127.0.0.1:'+server.address().port,trace,mode(value){if(!['normal','fail-renew','timeout-after-prepare','timeout-after-consume'].includes(value))throw Error('DAWN_FAULT_REJECTED');mode=value;},async close(){for(const [timer,resolve]of delays){clearTimeout(timer);resolve();}delays.clear();server.closeAllConnections();await new Promise(r=>server.close(r));}};
}
