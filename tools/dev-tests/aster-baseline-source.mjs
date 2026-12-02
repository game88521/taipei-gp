// Fixed historical blobs only. Never reads a working-tree "before", changes Git config, or runs a checkout.
import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {readFile,stat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createRequire,isBuiltin,stripTypeScriptTypes} from 'node:module';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const execute=promisify(execFile),projectRoot=fileURLToPath(new URL('../../',import.meta.url));
export const ASTER_BASELINE_REVISION='04ddc865d7fcdbc9dc65400d75fe943bc5e49fb6';
// Raw-byte SHA256 from taipei-gp-aster-baseline.json; keep usable after delivery without that outer file.
export const ASTER_BASELINE_RAW_SHA256=Object.freeze({
 'src/save.ts':'d1c577d0c01bcff8d75566f48e2164a4dcf2b58b8bb43ada87500b7f6e5eb5db',
 'src/offline-manager.ts':'57f89321bd7e0ef3a308b0b2980c99ab7ec9c7794aca40f59376f8ba8340a1de',
 'src/summit-splitscreen.ts':'7673ad1721b6da55e6defec480421aaf76766c637dbb5d535215c39501017d5f',
});
const sha=bytes=>createHash('sha256').update(bytes).digest('hex'),asModule=code=>'data:text/javascript;base64,'+Buffer.from(code).toString('base64');
const imports=/\b(from\s+|import\s*\(\s*|import\s*)(['"])([^'"]+)\2/g;
function relativeFile(file){const value=path.posix.normalize(file.replaceAll('\\','/'));if(!/^[A-Za-z0-9_./-]+$/.test(value)||value.startsWith('/')||value==='..'||value.startsWith('../'))throw Error('Invalid historical source path: '+file);return value;}
async function gitDirectory(repository){try{const git=path.join(repository,'.git'),s=await stat(git);if(s.isDirectory())return git;if(s.isFile()){const line=(await readFile(git,'utf8')).trim().match(/^gitdir:\s*(.+)$/);if(line)return path.resolve(repository,line[1]);}}catch{}return null;}
async function show(repository,git,file){
 // The safe.directory override is scoped to this read-only process, never written to any config.
 const{stdout}=await execute('git',['--no-pager','-c','safe.directory='+repository.replaceAll('\\','/'),'--git-dir='+git,'show',ASTER_BASELINE_REVISION+':'+relativeFile(file)],{encoding:null,windowsHide:true,maxBuffer:16*1024*1024});return Buffer.from(stdout);
}
export async function createAsterBaseline(project=projectRoot){
 project=path.resolve(project);const candidates=[project,path.resolve(project,'../../Rex/taipei-gp'),path.resolve(project,'../original'),path.resolve(project,'../taipei-gp')];
 // Optional discovery metadata is used for its repo path only; revision and all three expected hashes above are fixed.
 try{const b=JSON.parse(await readFile(path.resolve(project,'../taipei-gp-aster-baseline.json'),'utf8'));if(b.head===ASTER_BASELINE_REVISION&&typeof b.source==='string')candidates.push(path.resolve(b.source));}catch{}
 let repository,git,first;const failures=[];
 for(const candidate of new Set(candidates)){const directory=await gitDirectory(candidate);if(!directory)continue;try{const raw=await show(candidate,directory,'src/save.ts');assert.equal(sha(raw),ASTER_BASELINE_RAW_SHA256['src/save.ts'],'historical save raw SHA256');repository=candidate;git=directory;first=raw;break;}catch(e){failures.push({repository:candidate,error:String(e.message).slice(0,300)});}}
 if(!repository)throw Error('Cannot read fixed Aster Git baseline '+ASTER_BASELINE_REVISION+': '+JSON.stringify(failures));
 const blobs=new Map([['src/save.ts',Promise.resolve(first)]]),sources=new Map(),urls=new Map(),rawHashes={},rawBytes={},externalDependencies={},require=createRequire(path.join(project,'package.json'));
 async function rawSource(file){file=relativeFile(file);if(!blobs.has(file))blobs.set(file,show(repository,git,file));const raw=await blobs.get(file);rawHashes[file]=sha(raw);rawBytes[file]=raw.length;if(ASTER_BASELINE_RAW_SHA256[file])assert.equal(rawHashes[file],ASTER_BASELINE_RAW_SHA256[file],file+' historical raw SHA256');return raw;}
 async function pureUrl(file,ancestors=[]){file=relativeFile(file);if(ancestors.includes(file))throw Error('Historical pure-module import cycle: '+[...ancestors,file].join(' -> '));if(!urls.has(file))urls.set(file,pureSource(file,ancestors).then(asModule));return urls.get(file);}
 async function pureSource(file,ancestors=[]){
  file=relativeFile(file);if(!sources.has(file))sources.set(file,(async()=>{
   const raw=(await rawSource(file)).toString('utf8'),code=/\.[cm]?ts$/.test(file)?stripTypeScriptTypes(raw,{mode:'transform'}):raw,mappings=new Map();
   for(const spec of new Set([...code.matchAll(imports)].map(m=>m[3]))){
    if(isBuiltin(spec))continue;
    if(spec.startsWith('.')){let dependency=relativeFile(path.posix.join(path.posix.dirname(file),spec));if(!path.posix.extname(dependency))dependency+='.ts';mappings.set(spec,dependency.endsWith('.json')?'data:application/json;base64,'+(await rawSource(dependency)).toString('base64'):await pureUrl(dependency,[...ancestors,file]));}
    else{const resolved=require.resolve(spec);externalDependencies[spec]={resolved,sha256:sha(await readFile(resolved))};mappings.set(spec,pathToFileURL(resolved).href);}
   }
   return code.replace(imports,(whole,prefix,quote,spec)=>mappings.has(spec)?prefix+quote+mappings.get(spec)+quote:whole);
  })());return sources.get(file);
 }
 await Promise.all(Object.keys(ASTER_BASELINE_RAW_SHA256).map(rawSource));
 return{revision:ASTER_BASELINE_REVISION,repository,rawSource,pureSource,pureUrl,evidence(){return{revision:ASTER_BASELINE_REVISION,repository,gitDirectory:git,readOnlyGitShow:true,workingTreeBeforeRead:false,verifiedEntryRawSha256:{...ASTER_BASELINE_RAW_SHA256},loadedHistoricalRawSha256:{...rawHashes},loadedHistoricalBytes:{...rawBytes},externalDependencies:{...externalDependencies}};}};
}
