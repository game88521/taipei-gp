// Rex <game88521@gmail.com>. Serial local validation with immutable per-run evidence; no Git or deployment.
import {spawn} from 'node:child_process';
import {readFile,writeFile,readdir,mkdir,stat} from 'node:fs/promises';
import {createHash,randomBytes} from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../../',import.meta.url)),testDirectory=path.join(root,'tools/dev-tests');
const suites=[
 {name:'build',kind:'build'},

 {name:'dawn-recovery-redis-node',stdoutResult:true},
 {name:'dawn-recovery-guards-node',stdoutResult:true},
 {name:'dawn-deadline-node',stdoutResult:true},
 {name:'dawn-perf-node',stdoutResult:true},
 {name:'dawn-network-node',stdoutResult:true},
 {name:'dawn-capacity-node',result:'dawn-capacity-node-result.json'},
 {name:'dawn-startup-node',stdoutResult:true},
 {name:'dawn-startup-browser',kind:'browser',result:'dawn-startup-browser-result.json'},
 {name:'dawn-ui-node',stdoutResult:true},
 {name:'dawn-ui-browser',kind:'browser',result:'dawn-ui-browser-result.json'},
 {name:'dawn-integration-node',stdoutResult:true},
 {name:'dawn-mastery-node',stdoutResult:true},
 {name:'dawn-debrief-node',stdoutResult:true},
 {name:'dawn-debrief-browser',kind:'browser',result:'dawn-debrief-browser-result.json'},
 {name:'dawn-hide-node',stdoutResult:true},
 {name:'dawn-puzzle-node',stdoutResult:true},
 {name:'dawn-ball-node',stdoutResult:true},
 {name:'dawn-games-boundaries-node',stdoutResult:true},
 {name:'dawn-games-ui-node',stdoutResult:true},
 {name:'dawn-games-browser',kind:'browser',result:'dawn-games-browser-result.json'},
 {name:'dawn-health-postman',result:'dawn-health-postman-result.json'},
 {name:'cedar-recovery-node',stdoutResult:true},
 {name:'cedar-recovery-simulation',result:'cedar-recovery-simulation-result.json'},
 {name:'cedar-entry-node',stdoutResult:true},
 {name:'cedar-entry-dom-node',stdoutResult:true},
 {name:'cedar-catalog-node',stdoutResult:true},
 {name:'cedar-driving-perf-node',result:'cedar-driving-perf-node-result.json'},
 {name:'cedar-allocation-node',result:'cedar-allocation-node-result.json'},
 {name:'cedar-fair-scheduler-node',result:'cedar-fair-scheduler-node-result.json'},
 {name:'cedar-gp-fair-node',result:'cedar-gp-fair-node-result.json'},
 {name:'cedar-transport-node',stdoutResult:true},
 {name:'cedar-serializer-comparison-node',result:'cedar-serializer-comparison-node-result.json'},
 {name:'cedar-state-node',stdoutResult:true},
 {name:'cedar-lazy-node',result:'cedar-lazy-node-result.json'},
 {name:'cedar-bundle-node',result:'cedar-bundle-node-result.json'},
 {name:'cedar-startup-browser',kind:'browser',result:'cedar-startup-browser-result.json'},
 {name:'cedar-lazy-browser',kind:'browser',result:'cedar-lazy-browser-result.json'},
 {name:'cedar-hud-node',stdoutResult:true},
 {name:'cedar-hud-browser',kind:'browser',result:'cedar-hud-browser-result.json'},
 {name:'cedar-replay-node',stdoutResult:true},
 {name:'cedar-replay-browser',kind:'browser',result:'cedar-replay-browser-result.json'},
 {name:'cedar-training-node',result:'cedar-training-node-result.json'},
 {name:'cedar-training-browser',kind:'browser',result:'cedar-training-browser-result.json'},
 {name:'cedar-local-pause-node',result:'cedar-local-pause-node-result.json'},
 {name:'cedar-dual-node',result:'cedar-dual-node-result.json'},
 {name:'cedar-escort-node',result:'cedar-escort-node-result.json'},
 {name:'cedar-escort-client-node',result:'cedar-escort-client-node-result.json'},
 {name:'cedar-team-orienteer-node',stdoutResult:true},
 {name:'cedar-team-orienteer-browser',kind:'browser',result:'cedar-team-orienteer-browser-result.json'},
 {name:'cedar-rides-node',result:'cedar-rides-node-result.json'},
 {name:'cedar-rides-client-node',result:'cedar-rides-client-node-result.json'},
 {name:'cedar-rides-natural',result:'cedar-rides-natural-result.json'},
 {name:'cedar-rides-boundaries-node',result:'cedar-rides-boundaries-node-result.json'},
 {name:'cedar-rides-navigation-node',result:'cedar-rides-navigation-node-result.json'},
 {name:'cedar-games-browser',kind:'browser',result:'cedar-games-browser-result.json'},
 {name:'cedar-offline-browser',kind:'browser',result:'cedar-offline-browser-result.json'},
 {name:'aster-games-input-node',result:'aster-games-input-node-result.json'},
 {name:'aster-ui-browser',kind:'browser',result:'aster-ui-browser-result.json'},
 {name:'aster-games-browser',kind:'browser',result:'aster-games-browser-result.json'},
 {name:'aster-checkpoint-client-browser',kind:'browser',result:'aster-checkpoint-client-browser-result.json'},
 {name:'aster-recovery-split-browser',kind:'browser',result:'aster-recovery-split-browser-result.json'},
 {name:'harbor-reading-browser',kind:'browser',result:'harbor-reading-browser-result.json'},
 {"name":"pulse-modes-node","result":"pulse-modes-result.json"},
 {"name":"pulse-modes-browser","kind":"browser","result":"pulse-modes-browser-result.json"},
 {name:'prism-performance-node',result:'prism-performance-node-result.json'},
 {name:'lantern-performance-node',result:'lantern-performance-node-result.json'},
 {name:'lantern-online-browser',kind:'browser',result:'lantern-online-browser-result.json'},
 {name:'aster-perf-save-offline-node',stdoutResult:true},
 {name:'aster-perf-split-node',stdoutResult:true},
 {name:'save-regression',result:'shots-save-regression.json'},
 {name:'aster-recovery-node'},
 {name:'aster-checkpoint-persistence-node',result:'aster-checkpoint-persistence-node-result.json'},
 {name:'aster-checkpoint-publish-retry-node',stdoutResult:true},
 {name:'aster-checkpoint-global-capacity-node',stdoutResult:true},
 {name:'aster-checkpoint-pending-expiry-node',stdoutResult:true},
 {name:'aster-plan-checkpoint-node',stdoutResult:true},
 {name:'aster-checkpoint-restore-safety-node',stdoutResult:true},
 {name:'aster-party-state-retry-node',stdoutResult:true},
 {name:'aster-ui-node',result:'aster-ui-node-result.json'},
 {name:'aster-mixed-ui-node',result:'aster-mixed-ui-node-result.json'},
 {name:'aster-ai-mixed-node',result:'aster-ai-mixed-node-result.json'},
 {name:'aster-party-plan-node',result:'aster-party-plan-node-result.json'},
 {name:'aster-games-node',result:'aster-games-node-result.json'},
 {name:'aster-games-client-node',result:'aster-games-client-node-result.json'},
 {name:'aster-games-release-node',result:'aster-games-release-node-result.json'},
 {name:'aster-games-natural'},
 {name:'aster-games-dual-natural'},
 {name:'horizon-multiplayer-server',result:'horizon-multiplayer-server-result.json'},
 {name:'evolution-multiplayer-server',result:'evolution-multiplayer-server-result.json'},
 {name:'meridian-racing-node',result:'meridian-racing-node-result.json'},
 {name:'meridian-checkpoint-client-node',result:'meridian-checkpoint-client-node-result.json'},
 {name:'aster-party-mixed-browser',kind:'browser',result:'aster-party-mixed-browser-result.json'},
 {"name":"pulse-ui-node","result":"pulse-ui-node-result.json"},
 {"name":"pulse-network-performance-node","result":"pulse-network-performance-node-result.json"},
 {"name":"pulse-snapshot-watch-ws","result":"pulse-snapshot-watch-ws-result.json"},
 {"name":"pulse-modes-ui-node","result":"pulse-modes-ui-node-result.json"},
 {"name":"pulse-party-node","result":"pulse-party-node-result.json"},
 {"name":"pulse-offline-packs-node","result":"pulse-offline-packs-node-result.json"},
 {"name":"aurora-social-node","result":"aurora-social-node-result.json"},
 {"name":"meridian-checkpoints-node","result":"meridian-checkpoints-node-result.json"},
 {"name":"frontier-city-replay-node","result":"frontier-city-replay-node-result.json"},
 {"name":"pulse-ui-browser","kind":"browser","result":"pulse-ui-browser-result.json"},
 {"name":"pulse-network-performance-browser","kind":"browser","result":"pulse-network-performance-browser-result.json"},
 {"name":"pulse-party-browser","kind":"browser","result":"pulse-party-browser-result.json"},
 {"name":"pulse-offline-packs-browser","kind":"browser","result":"pulse-offline-packs-browser-result.json"},
 {name:'orbit-ui-node',result:'orbit-ui-node-result.json'},
 {name:'orbit-network-performance-node',result:'orbit-network-performance-node-result.json'},
 {name:'orbit-city-recovery-ws',result:'orbit-city-recovery-ws-result.json'},
 {name:'orbit-modes-node',result:'orbit-modes-result.json'},
 {name:'orbit-cloud-node',result:'orbit-cloud-node-result.json'},
 {name:'orbit-cloud-postman',result:'orbit-cloud-postman-result.json'},
 {name:'prism-entry-cloud-node',result:'prism-entry-cloud-node-result.json'},
 {name:'prism-entry-ws',result:'prism-entry-ws-result.json'},
 {name:'prism-ui-node',result:'prism-ui-node-result.json'},
 {name:'prism-city-modes-node',result:'prism-city-modes-result.json'},
 {name:'prism-story-node',result:'prism-story-node-result.json'},
 {name:'prism-story-seat-node',result:'prism-story-seat-after-result.json'},
 {name:'expedition-diagnostics-node',result:'expedition-diagnostics-node-result.json'},
 {name:'lantern-ui',stdoutResult:true},
 {name:'lantern-api-node',result:'lantern-api-node-result.json'},
 {name:'lantern-api-deadline-node',result:'lantern-api-deadline-node-result.json'},
 {name:'lantern-ctf-node',result:'lantern-ctf-result.json'},
 {name:'lantern-story-node',result:'lantern-story-result.json'},
 {name:'beacon-modes-node',result:'beacon-modes-node-result.json'},
 {name:'leaderboard-regression',kind:'vm',result:'shots-leaderboard-regression.json'},
 {name:'orbit-ui-browser',kind:'browser',result:'orbit-ui-browser-result.json'},
 {name:'orbit-network-performance-browser',kind:'browser',result:'orbit-network-performance-browser-result.json'},
 {name:'orbit-modes-browser',kind:'browser',result:'orbit-modes-browser-result.json'},
 {name:'orbit-cloud-browser',kind:'browser',result:'orbit-cloud-browser-result.json'},
 {name:'prism-ui-browser',kind:'browser',result:'prism-ui-browser-result.json'},
 {name:'prism-performance-browser',kind:'browser',result:'prism-performance-browser-result.json'},
 {name:'prism-city-modes-browser',kind:'browser',result:'prism-city-modes-browser-result.json'},
 {name:'prism-story-browser',kind:'browser',result:'prism-story-browser-result.json'},
 {name:'prism-cloud-browser',kind:'browser',result:'prism-cloud-browser-result.json'},
 {name:'lantern-ui-browser',kind:'browser',result:'lantern-ui-browser-result.json'},
 {name:'lantern-performance-browser',kind:'browser',result:'lantern-performance-browser-result.json'},
 {name:'lantern-modes-browser',kind:'browser',result:'lantern-modes-browser-result.json'},
 {name:'harbor-quick-room-browser',kind:'browser',result:'harbor-quick-room-browser-result.json'},
 {name:'chain-stab',kind:'bash',result:'chain-stab-out.txt'},
];
const usage='Usage: node tools/dev-tests/run-dawn-validation.mjs [--only suite[,suite...]] [--list]';
const argv=process.argv.slice(2);let only=null,list=false;
for(let i=0;i<argv.length;i++){
 const arg=argv[i];
 if(arg==='--list'){if(list)throw Error(usage);list=true;continue;}
 if(arg==='--only'||arg.startsWith('--only=')){
  if(only!==null)throw Error(usage);const value=arg==='--only'?argv[++i]:arg.slice(7);
  if(typeof value!=='string'||!value||value.split(',').some(n=>!n.trim()))throw Error(usage);
  only=value.split(',').map(n=>n.trim());
  if(new Set(only).size!==only.length||only.some(n=>!suites.some(s=>s.name===n)))throw Error('Unknown or duplicate suite. '+usage);
  continue;
 }
 throw Error(usage);
}
const selected=only===null?suites:suites.filter(s=>only.includes(s.name));
if(list){console.log(JSON.stringify({fullRun:only===null,total:suites.length,selected:selected.map(s=>s.name),cdpPort:9338},null,2));process.exit(0);}

const sha=bytes=>createHash('sha256').update(bytes).digest('hex'),slash=p=>p.replaceAll('\\','/');
const evidence=path.join(testDirectory,`dawn-validation-${Date.now()}-${randomBytes(4).toString('hex')}`);await mkdir(evidence);
const writeOnce=(name,bytes)=>writeFile(path.join(evidence,name),bytes,{flag:'wx'});
const report={schema:1,status:'RUNNING',scope:only===null?'full':'partial',fullRun:only===null,complete:false,startedAt:new Date().toISOString(),localOnly:true,realPhoneUsed:false,committed:false,pushed:false,deployed:false,buildValidatedHere:false,cdpPort:9338,suiteCount:suites.length,planned:selected.map(s=>s.name),omitted:suites.filter(s=>!selected.includes(s)).map(s=>s.name),suites:[],evidence:slash(path.relative(root,evidence)),limitations:['Requires an already running local dist preview on 127.0.0.1:4317 and isolated Chrome CDP9338; this runner does not start either.','Suites execute sequentially; individual browser suites own and close their loopback port4320 server.','Node/desktop Chrome, fixtures and local stand-ins do not establish real Safari, phone, public-network, host-capacity provider Redis REST results. Dawn real loopback Redis evidence is explicitly identified by its own suite; it does not verify a hosted provider.']};
let progress=0,cancelled=false,currentChild=null;
const publish=async final=>{const bytes=JSON.stringify(report,null,2)+'\n';await writeOnce(final?'report.json':`progress-${String(progress++).padStart(3,'0')}.json`,bytes);await writeFile(path.join(testDirectory,'dawn-validation-result.json'),bytes);};

// Hash the same product families as the previous release runner, including Docker and source assets.
async function productHashes(){
 const out={};
 async function walk(rel){
  const entries=(await readdir(path.join(root,rel),{withFileTypes:true})).sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0);
  for(const e of entries){if(e.name==='node_modules'||e.name==='.git'||e.name.startsWith('.env'))continue;const name=path.posix.join(rel,e.name);if(e.isDirectory())await walk(name);else if(e.isFile())out[name]=sha(await readFile(path.join(root,name)));}
 }
 for(const d of['src','shared','server','api','public','postman'])await walk(d);
 for(const name of['index.html','multiplayer.html','splitscreen.html','package.json','package-lock.json','tsconfig.json','vite.config.ts'])out[name]=sha(await readFile(path.join(root,name)));
 return out;
}
async function testHashes(){
 const out={};
 for(const e of(await readdir(testDirectory,{withFileTypes:true})).sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0))if(e.isFile()&&(/\.(mjs|sh)$/.test(e.name)||['cedar-startup-reference.json','dawn-backup-legacy-v1.json'].includes(e.name)))out[e.name]=sha(await readFile(path.join(testDirectory,e.name)));
 return out;
}
async function buildVersion(){return(await readFile(path.join(root,'dist/sw.js'),'utf8')).match(/const VERSION = '([a-f0-9]{12})'/)?.[1]??null;}
async function snapshotFile(file){try{const info=await stat(file),bytes=await readFile(file);return{mtimeMs:info.mtimeMs,size:info.size,hash:sha(bytes),bytes};}catch(e){if(e.code==='ENOENT')return null;throw e;}}
const changed=(a,b)=>[...new Set([...Object.keys(a??{}),...Object.keys(b??{})])].filter(key=>a?.[key]!==b?.[key]);
function terminate(child){
 if(!child?.pid)return;
 if(process.platform==='win32'){
  const killer=spawn('taskkill.exe',['/PID',String(child.pid),'/T','/F'],{windowsHide:true,stdio:'ignore'});killer.on('error',()=>child.kill());
 }else child.kill('SIGTERM');
}
const interrupt=()=>{cancelled=true;terminate(currentChild);};process.on('SIGINT',interrupt);process.on('SIGTERM',interrupt);
function command(suite){
 if(suite.kind==='build')return{file:process.platform==='win32'?(process.env.ComSpec??'C:\\Windows\\System32\\cmd.exe'):'npm',args:process.platform==='win32'?['/d','/s','/c','npm.cmd run build']:['run','build']};
 if(suite.kind==='bash')return{file:process.platform==='win32'?'C:\\Program Files\\Git\\bin\\bash.exe':'bash',args:['tools/dev-tests/chain-stab.sh']};
 return{file:process.execPath,args:[...(suite.kind==='vm'?['--experimental-vm-modules']:[]),'tools/dev-tests/'+suite.name+'.mjs']};
}
function resultProblem(data,suite){
 if(!data||typeof data!=='object')return 'Result is not an object.';
 if(suite.name==='save-regression'){if(data.summary?.passed!==9||data.summary?.failed!==0||data.cases?.length!==9||data.cases.some(c=>c.status!=='PASS'))return 'All nine legacy save regression cases must pass.';}else if(suite.name==='leaderboard-regression'){if(!Number.isSafeInteger(data.passed)||data.passed<1)return 'No leaderboard assertions passed.';}
 else if(data.status!=='PASS')return 'Result status is '+String(data.status)+', expected PASS.';
 if(Number(data.FAIL??0)>0||Number(data.summary?.FAIL??0)>0||data.cases?.some?.(c=>c?.status==='FAIL'))return 'Result contains failed assertions.';
 for(const key of['sourceUnchangedDuringTests','sourceUnchanged','scriptUnchangedDuringTests','cleanupComplete'])if(data[key]===false)return key+' is false.';
 if(Array.isArray(data.externalRequests)&&data.externalRequests.length||typeof data.externalRequests==='number'&&data.externalRequests>0)return 'Suite reports external requests.';
 return null;
}
async function runSuite(suite,index){
 const prefix=String(index+1).padStart(2,'0')+'-'+suite.name,started=Date.now(),prior=suite.result?await snapshotFile(path.join(testDirectory,suite.result)):null;
 const invocation=command(suite),stdout=[],stderr=[],errors=[];let timedOut=false,exitCode=null,signal=null;
 console.log(JSON.stringify({suite:suite.name,phase:'started',scope:report.scope}));
 const child=spawn(invocation.file,invocation.args,{cwd:root,windowsHide:true,env:{...process.env,GP_MULTIPLAYER_CDP_PORT:'9338',GP_CDP_PORT:'9338',GP_TEST_ORIGIN:'http://127.0.0.1:4317',VITE_MULTIPLAYER_URL:'',npm_config_offline:'true',npm_config_audit:'false',npm_config_fund:'false'}});currentChild=child;
 child.stdout.on('data',b=>stdout.push(Buffer.from(b)));child.stderr.on('data',b=>stderr.push(Buffer.from(b)));
 child.on('error',e=>errors.push(String(e)));
 const timeout=setTimeout(()=>{timedOut=true;terminate(child);},suite.kind==='bash'?1500000:600000);
 const heartbeat=setInterval(()=>console.log(JSON.stringify({suite:suite.name,phase:'running',elapsedMs:Date.now()-started})),30000);
 await new Promise(resolve=>child.once('close',(code,sig)=>{exitCode=code;signal=sig;resolve();}));clearTimeout(timeout);clearInterval(heartbeat);currentChild=null;
 const out=Buffer.concat(stdout),err=Buffer.concat(stderr);await writeOnce(prefix+'.stdout.txt',out);await writeOnce(prefix+'.stderr.txt',err);
 const row={name:suite.name,status:'FAIL',startedAt:new Date(started).toISOString(),finishedAt:new Date().toISOString(),milliseconds:Date.now()-started,exitCode,signal,timedOut,stdout:prefix+'.stdout.txt',stderr:prefix+'.stderr.txt',stdoutBytes:out.length,stderrBytes:err.length,stdoutSha256:sha(out),stderrSha256:sha(err),command:invocation};
 if(exitCode!==0)errors.push('Nonzero or unavailable exit code: '+String(exitCode));if(timedOut)errors.push('Suite timed out.');if(cancelled)errors.push('Validation cancelled.');
 if(suite.result){
  const next=await snapshotFile(path.join(testDirectory,suite.result));
  if(!next)errors.push('Suite result file is missing.');
  else{
   const fresh=next.mtimeMs>=started-2&&(!prior||next.mtimeMs>prior.mtimeMs||next.hash!==prior.hash);row.result={original:suite.result,copiedAs:prefix+'-'+path.basename(suite.result),sha256:next.hash,fresh};await writeOnce(row.result.copiedAs,next.bytes);
   if(!fresh)errors.push('Suite did not produce a fresh result; stale PASS is not accepted.');
   if(suite.kind==='bash'){
    const text=next.bytes.toString('utf8');if(!text.includes('=== done: 3/3 PASS')||!/^BOT lap2 54[.]425 hits=0$/m.test(text)||!/^GP P[0-9]+ 陳冠宇:162[.]0( |$)/m.test(text)||!/^GP P[0-9]+ 陳冠宇:175[.]7(\(| |$)/m.test(text))errors.push('Fixed baseline output does not match all three required values.');else row.summary={PASS:3,FAIL:0};
   }else try{const data=JSON.parse(next.bytes.toString('utf8')),problem=resultProblem(data,suite);row.summary=data.summary??{PASS:data.PASS??data.passed??null,FAIL:data.FAIL??0};row.build=data.build??null;if(problem)errors.push(problem);if(data.build!==undefined&&data.build!==null&&report.build&&data.build!==report.build)errors.push('Suite build differs from the validated dist build.');}catch(e){errors.push('Invalid result JSON: '+String(e));}
  }
 }else if(suite.stdoutResult){
  const candidates=out.toString('utf8').split(/\r?\n/).flatMap(line=>{try{return[JSON.parse(line)];}catch{return[];}}),last=candidates.at(-1),problem=resultProblem(last,suite);if(problem)errors.push(problem);else row.summary=last.summary??{PASS:last.PASS??last.passed??null,FAIL:last.FAIL??0};
 }
 if(suite.kind==='build'&&errors.length===0){report.build=await buildVersion();if(!report.build)errors.push('Build succeeded without a supported sw.js version.');else report.buildValidatedHere=true;}
 if(errors.length)row.errors=errors;else row.status='PASS';
 console.log(JSON.stringify({suite:row.name,status:row.status,exitCode,summary:row.summary,...errors.length?{errors,tail:(out.toString('utf8')+'\n'+err.toString('utf8')).slice(-2400)}:{}}));
 return row;
}

try{
 report.runnerSha256=sha(await readFile(fileURLToPath(import.meta.url)));report.testHashes=await testHashes();await writeOnce('test-hashes.json',JSON.stringify(report.testHashes,null,2)+'\n');
 for(const suite of selected)if(!['build','bash'].includes(suite.kind))await stat(path.join(testDirectory,suite.name+'.mjs'));
 if(!selected.some(s=>s.kind==='build')){report.build=await buildVersion();report.sourceHashes=await productHashes();await writeOnce('source-hashes.json',JSON.stringify(report.sourceHashes,null,2)+'\n');if(!report.build&&selected.some(s=>s.kind==='browser'||s.kind==='bash'))throw Error('Browser/baseline subset requires an existing supported dist build.');}
 await publish(false);
 for(let i=0;i<selected.length;i++){
  if(cancelled)break;const suite=selected[i],row=await runSuite(suite,i);report.suites.push(row);
  // Build may regenerate server bundles/catalogs. Establish the product baseline only after it finishes.
  if(suite.kind==='build'&&row.status==='PASS'){report.sourceHashes=await productHashes();await writeOnce('source-hashes.json',JSON.stringify(report.sourceHashes,null,2)+'\n');}
  await publish(false);if(row.status!=='PASS'&&suite.kind==='build')break; // Keep collecting independent failures; final PASS still requires every suite.
 }
}catch(e){report.fatal=String(e.stack??e);}
finally{
 process.removeListener('SIGINT',interrupt);process.removeListener('SIGTERM',interrupt);
 try{
  const finalTests=await testHashes();report.changedTestFiles=changed(report.testHashes,finalTests);report.testsUnchangedDuringValidation=report.changedTestFiles.length===0;await writeOnce('final-test-hashes.json',JSON.stringify(finalTests,null,2)+'\n');
  if(report.sourceHashes){const finalSources=await productHashes();report.changedProductFiles=changed(report.sourceHashes,finalSources);report.sourceUnchangedDuringValidation=report.changedProductFiles.length===0;await writeOnce('final-source-hashes.json',JSON.stringify(finalSources,null,2)+'\n');}else report.sourceUnchangedDuringValidation=false;
  report.runnerUnchangedDuringValidation=report.runnerSha256===sha(await readFile(fileURLToPath(import.meta.url)));
  report.finalBuild=await buildVersion();report.buildUnchangedDuringValidation=report.finalBuild===report.build;
 }catch(e){report.finalAuditError=String(e.stack??e);}
 report.cancelled=cancelled;report.finishedAt=new Date().toISOString();report.completedSuites=report.suites.length;report.complete=report.fullRun&&report.suites.length===suites.length;
 const passed=!report.fatal&&!report.finalAuditError&&!cancelled&&report.suites.length===selected.length&&report.suites.every(s=>s.status==='PASS')&&report.sourceUnchangedDuringValidation&&report.testsUnchangedDuringValidation&&report.runnerUnchangedDuringValidation&&report.buildUnchangedDuringValidation;
 report.status=report.fullRun?(passed&&report.complete?'PASS':'FAIL'):(passed?'PARTIAL_PASS':'PARTIAL_FAIL');
 await publish(true);console.log(JSON.stringify({status:report.status,fullRun:report.fullRun,complete:report.complete,build:report.build,completedSuites:report.completedSuites,plannedSuites:selected.length,totalSuites:suites.length,sourceUnchangedDuringValidation:report.sourceUnchangedDuringValidation,testsUnchangedDuringValidation:report.testsUnchangedDuringValidation,evidence:report.evidence}));if(!passed)process.exitCode=1;
}
