// Rex <game88521@gmail.com>. Run the saved HTTP contract against a real loopback server, without cloud reporting.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdir,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {createMultiplayerServer} from '../../server/index.mjs';
import {startAudit,finishAudit} from './summit-workshop-audit.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url));
const report={...await startAudit(root,new URL(import.meta.url),['server/index.mjs','server/dawn-runtime-budget.mjs','server/dawn-send.mjs','postman/collections/dawn-health/.resources/definition.yaml','postman/collections/dawn-health/health.request.yaml']),localOnly:true,externalRequests:0,cases:[]};
const dir=path.join(root,'tools/dev-tests','dawn-health-postman-'+Date.now());await mkdir(dir);report.evidence=path.relative(root,dir).replaceAll('\\','/');
const app=createMultiplayerServer({autoTick:false,prewarmCityRace:false,capacityEnv:{},allowedOrigins:['http://127.0.0.1:4317'],checkpointPersistence:{url:'',token:''},meridianCheckpointKey:'a'.repeat(64),roomOptions:{seriesResumeSecret:'dawn-local-health-series-key-32-bytes'}});
let child,timer;
try{
 await new Promise((resolve,reject)=>{app.httpServer.once('error',reject);app.httpServer.listen(0,'127.0.0.1',resolve);});
 const base='http://127.0.0.1:'+app.httpServer.address().port;
 const exe=process.platform==='win32'?path.join(process.env.LOCALAPPDATA,'Microsoft/WindowsApps/postman.exe'):'postman';
 const args=['collection','run','postman/collections/dawn-health','--env-var','base_url='+base,'--no-report-events'];report.invocation={exe,args};
 const out=[],err=[];child=spawn(exe,args,{cwd:root,windowsHide:true});child.stdout.on('data',b=>out.push(b));child.stderr.on('data',b=>err.push(b));
 timer=setTimeout(()=>child.kill(),120000);const code=await new Promise((resolve,reject)=>{child.once('error',reject);child.once('close',resolve);});clearTimeout(timer);
 const stdout=Buffer.concat(out).toString('utf8'),stderr=Buffer.concat(err).toString('utf8');await writeFile(path.join(dir,'stdout.txt'),stdout,{flag:'wx'});await writeFile(path.join(dir,'stderr.txt'),stderr,{flag:'wx'});
 report.cli={stdout,stderr};report.exitCode=code;assert.equal(code,0,stdout+'\n'+stderr);
 const assertions=stdout.match(/\|\s*assertions\s*\|\s*(\d+)\s*\|\s*(\d+)\s*\|/);assert.ok(assertions,'CLI must report actual assertions');assert.equal(Number(assertions[1]),10);assert.equal(Number(assertions[2]),0);
 const requests=stdout.match(/\|\s*requests\s*\|\s*(\d+)\s*\|\s*(\d+)\s*\|/);assert.ok(requests);assert.equal(Number(requests[1]),1);assert.equal(Number(requests[2]),0);
 report.assertions={PASS:10,FAIL:0};report.cases.push({name:'Saved Postman health contract against real local HTTP',status:'PASS',assertions:10,requests:1});
}catch(error){report.cases.push({name:'Saved Postman health contract execution',status:'FAIL',error:String(error.stack)});}
finally{clearTimeout(timer);if(child&&child.exitCode===null)child.kill();await app.close();report.cleanupComplete=!app.httpServer.listening;}
await finishAudit(root,new URL(import.meta.url),report);report.summary={PASS:report.cases.filter(c=>c.status==='PASS').length,FAIL:report.cases.filter(c=>c.status==='FAIL').length};report.status=!report.summary.FAIL&&report.cleanupComplete&&report.sourceUnchangedDuringTests&&report.scriptUnchangedDuringTests?'PASS':'FAIL';const bytes=JSON.stringify(report,null,2)+'\n';await writeFile(path.join(dir,'report.json'),bytes,{flag:'wx'});await writeFile(new URL('dawn-health-postman-result.json',import.meta.url),bytes);console.log(JSON.stringify({status:report.status,summary:report.summary,assertions:report.assertions,evidence:report.evidence}));if(report.status!=='PASS')process.exitCode=1;
