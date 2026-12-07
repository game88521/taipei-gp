// Rex <game88521@gmail.com>. Gate the immutable measurement without changing its captured raw bytes.
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir,stat} from 'node:fs/promises';
import {createHash,randomBytes} from 'node:crypto';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

export const CEDAR_STARTUP_CONTROL_SHA256='530e44a2a406d55f3d30fe798c6985f74bca6fb80d0ab39da7c883cc928fc426';
export const CEDAR_STARTUP_MEASUREMENT_SHA256='9b1c0dc8fe275d796a868204361b5b9684194126501751da2abc7bf56a96f087';
export const CEDAR_STARTUP_VERSION_FIELDS=Object.freeze(['Browser','Protocol-Version','V8-Version','WebKit-Version']);
const SCRIPT=fileURLToPath(import.meta.url),ROOT=path.resolve(path.dirname(SCRIPT),'../..');
const CONTROL='tools/dev-tests/cedar-startup-reference.json',MEASUREMENT='tools/dev-tests/cedar-startup-measurement-v1.mjs';
const RESULT='tools/dev-tests/cedar-startup-browser-result.json';
const HASH=bytes=>createHash('sha256').update(bytes).digest('hex'),slash=value=>value.replaceAll('\\','/');
const errorText=error=>String(error?.stack??error);

export function verifyCedarStartupControl(bytes){
 const actualSha256=HASH(bytes);assert.equal(actualSha256,CEDAR_STARTUP_CONTROL_SHA256,'Independent captured startup reference raw SHA-256');
 const reference=JSON.parse(Buffer.from(bytes).toString('utf8'));
 assert.equal(reference.kind,'immutable-reference-control');assert.equal(reference.schema,1);assert.equal(reference.capture.status,'PASS');
 assert.equal(reference.baseline,'07f58cc437c163a6c6adc41b4aff78d1d51fdb78');
 return{reference,proof:{status:'PASS',file:CONTROL,expectedSha256:CEDAR_STARTUP_CONTROL_SHA256,actualSha256}};
}
export function verifyCedarStartupMeasurement(reference,bytes){
 const actualSha256=HASH(bytes);assert.equal(actualSha256,CEDAR_STARTUP_MEASUREMENT_SHA256,'Preserved measurement module raw SHA-256');
 assert.equal(actualSha256,reference.capture.scriptSha256,'The measurement must equal the script used for the captured samples');
 return{status:'PASS',file:MEASUREMENT,expectedSha256:CEDAR_STARTUP_MEASUREMENT_SHA256,capturedScriptSha256:reference.capture.scriptSha256,actualSha256};
}
export function verifyCedarStartupChrome(reference,current){
 const describe=value=>Object.fromEntries(CEDAR_STARTUP_VERSION_FIELDS.map(key=>[key,typeof value?.[key]==='string'?value[key]:null]));
 const proof={status:'FAIL',fields:[...CEDAR_STARTUP_VERSION_FIELDS],expected:describe(reference.capture.chrome),actual:describe(current)};
 try{for(const key of CEDAR_STARTUP_VERSION_FIELDS){assert.ok(proof.expected[key]?.length,'Missing reference Chrome version field '+key);assert.ok(proof.actual[key]?.length,'Missing current Chrome version field '+key);}assert.deepEqual(proof.actual,proof.expected,'Current Chrome/Protocol/V8/WebKit must equal the captured reference versions');}
 catch(error){error.cedarStartupChrome=proof;throw error;}
 proof.status='PASS';return proof;
}
async function snapshot(file){try{const metadata=await stat(file),bytes=await readFile(file);return{bytes,sha256:HASH(bytes),mtimeMs:metadata.mtimeMs};}catch(error){if(error.code==='ENOENT')return null;throw error;}}

export async function runCedarStartupBrowser(){
 const started=Date.now(),startedAt=new Date(started).toISOString();
 const evidence=path.join(ROOT,'tools/dev-tests','cedar-startup-wrapper-evidence-'+started+'-'+randomBytes(4).toString('hex'));await mkdir(evidence);
 const wrapperBefore=await snapshot(SCRIPT),controlBefore=await snapshot(path.join(ROOT,CONTROL)),measurementBefore=await snapshot(path.join(ROOT,MEASUREMENT));
 const prior=await snapshot(path.join(ROOT,RESULT));
 const proof={schema:1,status:'RUNNING',phase:'arguments',anchor:{status:'NOT_RUN',file:CONTROL,expectedSha256:CEDAR_STARTUP_CONTROL_SHA256,actualSha256:controlBefore?.sha256??null},measurement:{status:'NOT_RUN',file:MEASUREMENT,expectedSha256:CEDAR_STARTUP_MEASUREMENT_SHA256,actualSha256:measurementBefore?.sha256??null},chrome:{status:'NOT_RUN',fields:[...CEDAR_STARTUP_VERSION_FIELDS]},measurementStarted:false};
 let measured=null,measurementBytes=null,fatal=null;
 try{
  assert.equal(process.argv.length,2,'The normal startup suite accepts no capture or override arguments');
  assert.ok(!process.env.GP_MULTIPLAYER_CDP_PORT||process.env.GP_MULTIPLAYER_CDP_PORT==='9338','Startup evidence uses CDP 9338 only');
  proof.phase='reference-anchor';assert.ok(controlBefore,'Captured startup reference is missing');
  const control=verifyCedarStartupControl(controlBefore.bytes);proof.anchor=control.proof;
  proof.phase='measurement-identity';assert.ok(measurementBefore,'Preserved measurement module is missing');
  proof.measurement=verifyCedarStartupMeasurement(control.reference,measurementBefore.bytes);
  proof.phase='chrome-versions';
  const response=await fetch('http://127.0.0.1:9338/json/version',{signal:AbortSignal.timeout(10000)});assert.ok(response.ok,'Local Chrome metadata request failed');
  proof.chrome=verifyCedarStartupChrome(control.reference,await response.json());proof.status='PASS';
  proof.phase='measurement';proof.measurementStarted=true;
  await import(pathToFileURL(path.join(ROOT,MEASUREMENT)).href);
  const result=await snapshot(path.join(ROOT,RESULT));
  assert.ok(result&&result.mtimeMs>=started-2&&(!prior||result.mtimeMs>prior.mtimeMs||result.sha256!==prior.sha256),'The measurement must write a fresh result in this invocation');
  measurementBytes=result.bytes;await writeFile(path.join(evidence,'measurement-report.json'),measurementBytes,{flag:'wx'});
  const parsed=JSON.parse(result.bytes.toString('utf8'));assert.ok(parsed&&typeof parsed==='object'&&!Array.isArray(parsed),'Invalid measurement result');measured=parsed;
  proof.phase='measured-chrome-versions';proof.measurementChrome=verifyCedarStartupChrome(control.reference,measured.chrome);
  proof.phase='final-source-audit';
 }catch(error){fatal=errorText(error);proof.error=fatal;if(proof.phase==='reference-anchor')proof.anchor.status='FAIL';if(proof.phase==='measurement-identity')proof.measurement.status='FAIL';if(proof.phase==='chrome-versions')proof.chrome.status='FAIL';if(error.cedarStartupChrome){if(proof.phase==='measured-chrome-versions')proof.measurementChrome=error.cedarStartupChrome;else proof.chrome=error.cedarStartupChrome;}if(!proof.measurementStarted||error.cedarStartupChrome)proof.status='FAIL';}
 const wrapperAfter=await snapshot(SCRIPT),controlAfter=await snapshot(path.join(ROOT,CONTROL)),measurementAfter=await snapshot(path.join(ROOT,MEASUREMENT));
 const wrapperUnchanged=!!wrapperBefore&&wrapperAfter?.sha256===wrapperBefore.sha256;
 const controlUnchanged=!!controlBefore&&controlAfter?.sha256===controlBefore.sha256;
 const measurementUnchanged=!!measurementBefore&&measurementAfter?.sha256===measurementBefore.sha256;
 proof.finalAudit={wrapperUnchanged,controlUnchanged,measurementUnchanged};
 if(!wrapperUnchanged||!controlUnchanged||!measurementUnchanged){fatal??='Startup wrapper/control/measurement changed during this invocation';proof.status='FAIL';proof.error=fatal;}
 const guardCase={name:'independent reference SHA and current Chrome/Protocol/V8/WebKit gate',status:proof.status==='PASS'?'PASS':'FAIL',...proof.status!=='PASS'?{error:proof.error??'Startup identity gate did not complete'}:{}};
 const cases=[guardCase,...measured?.cases??[]];if(fatal&&proof.measurementStarted&&!cases.some(row=>row.status==='FAIL'))cases.push({name:'fresh startup measurement execution',status:'FAIL',error:fatal});
 const summary={PASS:cases.filter(row=>row.status==='PASS').length,FAIL:cases.filter(row=>row.status==='FAIL').length};
 const sourceUnchanged=wrapperUnchanged&&controlUnchanged&&measurementUnchanged&&(measured?.sourceUnchangedDuringTests??true);
 const scriptUnchanged=wrapperUnchanged&&measurementUnchanged&&(measured?.scriptUnchangedDuringTests??true);
 const status=!fatal&&proof.status==='PASS'&&measured?.status==='PASS'&&!summary.FAIL&&sourceUnchanged&&scriptUnchanged?'PASS':'FAIL';
 const report={...measured,status,localOnly:true,realPhoneUsed:false,externalRequests:measured?.externalRequests??[],exceptions:measured?.exceptions??[],cases,summary,startedAt,finishedAt:new Date().toISOString(),
  sourceHashes:{...measured?.sourceHashes,[slash(path.relative(ROOT,SCRIPT))]:wrapperBefore?.sha256??null,[MEASUREMENT]:measurementBefore?.sha256??null},scriptSha256:wrapperBefore?.sha256??null,
  measurementScriptSha256:measured?.scriptSha256??measurementBefore?.sha256??null,sourceUnchangedDuringTests:sourceUnchanged,scriptUnchangedDuringTests:scriptUnchanged,cleanupComplete:measured?.cleanupComplete??!proof.measurementStarted,
  evidence:slash(path.relative(ROOT,evidence)),startupControlVerification:proof,
  measurementReport:measurementBytes?{copiedAs:'measurement-report.json',sha256:HASH(measurementBytes),evidence:measured.evidence,scriptSha256:measured.scriptSha256}:null,
  ...(fatal?{fatal}:{})};
 const bytes=JSON.stringify(report,null,2)+'\n';await writeFile(path.join(evidence,'report.json'),bytes,{flag:'wx'});await writeFile(path.join(ROOT,RESULT),bytes);
 console.log(JSON.stringify({status:report.status,...summary,anchor:proof.anchor.status,chrome:proof.chrome.status,measurementStarted:proof.measurementStarted,evidence:report.evidence,...fatal?{fatal}:{}}));
 if(status!=='PASS')process.exitCode=1;return report;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href)await runCedarStartupBrowser();
