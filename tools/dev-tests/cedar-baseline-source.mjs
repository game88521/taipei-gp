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
export const CEDAR_BASELINE_REVISION='07f58cc437c163a6c6adc41b4aff78d1d51fdb78';
// Raw-byte SHA256 from taipei-gp-cedar-baseline.json; keep usable after delivery without that outer file.
export const CEDAR_BASELINE_RAW_SHA256=Object.freeze({
 "src/save.ts": "199b86131787a4e119ce432d91a5c90343255590b2baf55e51cb0794a2bae81b",
 "src/traffic.ts": "5ea0229b6270a6c5d5df55db73993d2ab75312d5f748d051a3174e0ad8b38b1c",
 "src/main.ts": "e17ec0c5a62b7f862efe71768f15b59b11aa6f51925fedfa8b2c5daf0163c3b2",
 "src/aster-games-ui.ts": "44c929e321a271a41c1f82d4f5bc4e7018865143c35d4fbb6e136298ed84405d"
});
const sha=bytes=>createHash('sha256').update(bytes).digest('hex'),asModule=code=>'data:text/javascript;base64,'+Buffer.from(code).toString('base64');
const imports=/\b(from\s+|import\s*\(\s*|import\s*)(['"])([^'"]+)\2/g;
function relativeFile(file){const value=path.posix.normalize(file.replaceAll('\\','/'));if(!/^[A-Za-z0-9_./-]+$/.test(value)||value.startsWith('/')||value==='..'||value.startsWith('../'))throw Error('Invalid historical source path: '+file);return value;}
async function gitDirectory(repository){try{const git=path.join(repository,'.git'),s=await stat(git);if(s.isDirectory())return git;if(s.isFile()){const line=(await readFile(git,'utf8')).trim().match(/^gitdir:\s*(.+)$/);if(line)return path.resolve(repository,line[1]);}}catch{}return null;}
async function show(repository,git,file){
 // The safe.directory override is scoped to this read-only process, never written to any config.
 const{stdout}=await execute('git',['--no-pager','-c','safe.directory='+repository.replaceAll('\\','/'),'--git-dir='+git,'show',CEDAR_BASELINE_REVISION+':'+relativeFile(file)],{encoding:null,windowsHide:true,maxBuffer:16*1024*1024});return Buffer.from(stdout);
}
export async function createCedarBaseline(project=projectRoot){
 project=path.resolve(project);const candidates=[project,path.resolve(project,'../../Rex/taipei-gp'),path.resolve(project,'../original'),path.resolve(project,'../taipei-gp')];
 // Optional discovery metadata is used for its repo path only; revision and all three expected hashes above are fixed.
 try{const b=JSON.parse(await readFile(path.resolve(project,'../taipei-gp-cedar-baseline.json'),'utf8'));if(b.head===CEDAR_BASELINE_REVISION&&typeof b.source==='string')candidates.push(path.resolve(b.source));}catch{}
 let repository,git,first;const failures=[];
 for(const candidate of new Set(candidates)){const directory=await gitDirectory(candidate);if(!directory)continue;try{const raw=await show(candidate,directory,'src/save.ts');assert.equal(sha(raw),CEDAR_BASELINE_RAW_SHA256['src/save.ts'],'historical save raw SHA256');repository=candidate;git=directory;first=raw;break;}catch(e){failures.push({repository:candidate,error:String(e.message).slice(0,300)});}}
 if(!repository)throw Error('Cannot read fixed Cedar Git baseline '+CEDAR_BASELINE_REVISION+': '+JSON.stringify(failures));
 const blobs=new Map([['src/save.ts',Promise.resolve(first)]]),sources=new Map(),urls=new Map(),rawHashes={},rawBytes={},externalDependencies={},require=createRequire(path.join(project,'package.json'));
 async function rawSource(file){file=relativeFile(file);if(!blobs.has(file))blobs.set(file,show(repository,git,file));const raw=await blobs.get(file);rawHashes[file]=sha(raw);rawBytes[file]=raw.length;if(CEDAR_BASELINE_RAW_SHA256[file])assert.equal(rawHashes[file],CEDAR_BASELINE_RAW_SHA256[file],file+' historical raw SHA256');return raw;}
 async function pureUrl(file,ancestors=[]){file=relativeFile(file);if(ancestors.includes(file))throw Error('Historical pure-module import cycle: '+[...ancestors,file].join(' -> '));if(!urls.has(file))urls.set(file,pureSource(file,ancestors).then(asModule));return urls.get(file);}
 async function pureSource(file,ancestors=[]){
  file=relativeFile(file);if(!sources.has(file))sources.set(file,(async()=>{
   const raw=(await rawSource(file)).toString('utf8'),code=/\.[cm]?ts$/.test(file)?stripTypeScriptTypes(raw,{mode:'transform'}):raw,mappings=new Map();
   for(const spec of new Set([...code.matchAll(imports)].map(m=>m[3]))){
    if(isBuiltin(spec))continue;
    if(spec.startsWith('.')){let dependency=relativeFile(path.posix.join(path.posix.dirname(file),spec));if(!path.posix.extname(dependency))dependency+='.ts';mappings.set(spec,dependency.endsWith('.json')?'data:application/json;base64,'+(await rawSource(dependency)).toString('base64'):await pureUrl(dependency,[...ancestors,file]));}
    else{const entry=require.resolve(spec),resolved=spec==='three'?path.join(path.dirname(entry),'three.module.js'):entry;externalDependencies[spec]={resolved,sha256:sha(await readFile(resolved))};mappings.set(spec,pathToFileURL(resolved).href);}
   }
   return code.replace(imports,(whole,prefix,quote,spec)=>mappings.has(spec)?prefix+quote+mappings.get(spec)+quote:whole);
  })());return sources.get(file);
 }
 await Promise.all(Object.keys(CEDAR_BASELINE_RAW_SHA256).map(rawSource));
 return{revision:CEDAR_BASELINE_REVISION,repository,rawSource,pureSource,pureUrl,evidence(){return{revision:CEDAR_BASELINE_REVISION,repository,gitDirectory:git,readOnlyGitShow:true,workingTreeBeforeRead:false,verifiedEntryRawSha256:{...CEDAR_BASELINE_RAW_SHA256},loadedHistoricalRawSha256:{...rawHashes},loadedHistoricalBytes:{...rawBytes},externalDependencies:{...externalDependencies}};}};
}
