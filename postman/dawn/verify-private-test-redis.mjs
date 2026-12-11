// Run in a private terminal. Do not pass credentials in arguments, reports, chats or screenshots.
import {pathToFileURL} from 'node:url';
import {inspectDawnRecoveryConfig,dawnRecoveryTestTarget} from '../../server/dawn-recovery-verification.mjs';
import {runDawnRecoveryProbe} from '../../server/dawn-recovery-probe.mjs';
import {createStore} from '../../server/lantern-persistence.mjs';
export async function dawnPrivateVerification(args,env,{storeFactory=createStore}={}){
 if(args.length===0||args.length===1&&args[0]==='--check')return{status:'CHECKED_OFFLINE',...inspectDawnRecoveryConfig(env)};
 if(args.length!==1||args[0]!=='--verify-test')throw Object.assign(Error('DAWN_ARGUMENTS_REJECTED'),{code:'DAWN_ARGUMENTS_REJECTED'});
 const target=dawnRecoveryTestTarget(env),local=inspectDawnRecoveryConfig(env).testTarget.loopback,store=storeFactory({...target,timeoutMs:4000}),report=await runDawnRecoveryProbe(store);return{...report,networkChecked:true,target:local?'loopback-redis-rest':'private-provider-test',providerVerified:!local&&report.status==='PASS',renderConfigurationVerified:false};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 dawnPrivateVerification(process.argv.slice(2),process.env).then(report=>{console.log(JSON.stringify(report));if(report.status==='FAIL')process.exitCode=1;},e=>{const code=typeof e?.code==='string'&&/^DAWN_[A-Z_]+$/.test(e.code)?e.code:'DAWN_VERIFICATION_FAILED';console.log(JSON.stringify({status:'FAIL',code,secretsPrinted:false}));process.exitCode=1;});
}
