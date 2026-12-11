// Rex <game88521@gmail.com>. Fixed Git sources plus two independently hash-pinned generated bundles; no mutable before sources.
import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {readFile,stat,realpath} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createRequire,isBuiltin,stripTypeScriptTypes} from 'node:module';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const execute=promisify(execFile),projectRoot=fileURLToPath(new URL('../../',import.meta.url));
export const DAWN_BASELINE_REVISION='355af365ca2ebfa952df4cabd1a74ea5d4416997';
// Independently compared as raw git-show bytes with taipei-gp-dawn-baseline.json on 2026-12-09.
export const DAWN_BASELINE_RAW_SHA256=Object.freeze({
 'src/expedition-performance.ts':'3224f4cde0f9e0c208129c3238d588e629eadd1d9c564f34a715e7eac8b55e43',
 'src/multiplayer-quality.ts':'09f934b227983f98f26d07d1e0fdc57cd114cdae299681eed8c1d92c61d5b8ad',
 'server/room-service.mjs':'2ee7a6b40275a5b499b48a1654538ef508d666daf954cd92a400acedd95befc2',
 'server/nexus-coop-service.mjs':'bb2461ac34091f53f98cdba1b64d03fcca0993b362da4500771157c33974a0a9',
 'server/summit-city-race-service.mjs':'c81bf96a65fc5ec8b0e740303fbcf945e5ae357c91cc09fb7f8f15eff3b750e1',
 'server/expedition-social-service.mjs':'378c370ae4e07cab3ef9abc8c035a26a067f3381c663d447dfbf628126038136',
 'server/expedition-duty-service.mjs':'ca58b37974ffee29c3482f178c2e49ae4beffb2ef2981d3584ba79d76a378e95',
 'server/frontier-rally-service.mjs':'25c1eac011600201a74fbe15155fe0a5487d3565c3b6e54ac9e27b6c114da82e',
 'server/meridian-city-service.mjs':'07635449c9615de887ce66dd42171fb3604273218e0d925165daab53197cdda6',
 'server/aster-games-service.mjs':'a767e8e7e8b5d5f3cb0ff3cf5a9d0bc5e4bca9961f3bba37acc85f99d54a967b',
 'server/cedar-escort-service.mjs':'2dea8d3f848691cf10c28652ae8b9553420b2ff07b21b22d38e11f04fa05fba7',
 'server/cedar-team-orienteer-service.mjs':'5248187e8af6c95ae86600fa49c1c9d96c44a823c7c83546dfd0615e64ece730',
 'server/cedar-rides-service.mjs':'d3ae03998e365d164bba908bf2d70698477235845b85c9813469c710c918e944',
});
// These ignored build outputs do not exist as Git blobs. Both original/work raw bytes were
// independently checked equal before pinning; they are identified as built artifacts in evidence.
export const DAWN_BASELINE_BUILT_SHA256=Object.freeze({
 'server/physics.mjs':'83e8719214c953924093ccc989c398320290b9db50f319ac459ccc3bef45ffbc',
 'server/summit-city-physics.mjs':'007c8e6c23989f4326c49e3f25d282df7988e205cabd41b3433944292150187f',
});
const sha=bytes=>createHash('sha256').update(bytes).digest('hex'),asModule=code=>'data:text/javascript;base64,'+Buffer.from(code).toString('base64'),imports=/\b(from\s+|import\s*\(\s*|import\s*)(['"])([^'"]+)\2/g;
function relativeFile(file){const value=path.posix.normalize(file.replaceAll('\\','/'));if(!/^[A-Za-z0-9_./-]+$/.test(value)||value.startsWith('/')||value==='..'||value.startsWith('../'))throw Error('Invalid historical source path: '+file);return value;}
async function gitDirectory(repository){try{const git=path.join(repository,'.git'),s=await stat(git);if(s.isDirectory())return git;if(s.isFile()){const line=(await readFile(git,'utf8')).trim().match(/^gitdir:\s*(.+)$/);if(line)return path.resolve(repository,line[1]);}}catch{}return null;}
async function show(repository,git,file){const{stdout}=await execute('git',['--no-pager','-c','safe.directory='+repository.replaceAll('\\','/'),'--git-dir='+git,'show',DAWN_BASELINE_REVISION+':'+relativeFile(file)],{encoding:null,windowsHide:true,maxBuffer:16*1024*1024});return Buffer.from(stdout);}
export async function createDawnBaseline(project=projectRoot){
 project=path.resolve(project);const candidates=[project,path.resolve(project,'../../Rex/taipei-gp'),path.resolve(project,'../original'),path.resolve(project,'../taipei-gp')];
 try{const b=JSON.parse(await readFile(path.resolve(project,'../taipei-gp-dawn-baseline.json'),'utf8'));if(b.head===DAWN_BASELINE_REVISION&&typeof b.source==='string')candidates.push(path.resolve(b.source));}catch{}
 const anchor='src/expedition-performance.ts';let repository,git,first;const failures=[];
 for(const candidate of new Set(candidates)){const directory=await gitDirectory(candidate);if(!directory)continue;try{const raw=await show(candidate,directory,anchor);assert.equal(sha(raw),DAWN_BASELINE_RAW_SHA256[anchor],'historical Dawn anchor raw SHA256');repository=candidate;git=directory;first=raw;break;}catch(e){failures.push({repository:candidate,error:String(e.message).slice(0,240)});}}
 if(!repository)throw Error('Cannot read fixed Dawn Git baseline '+DAWN_BASELINE_REVISION+': '+JSON.stringify(failures));
 const blobs=new Map([[anchor,Promise.resolve(first)]]),sources=new Map(),urls=new Map(),rawHashes={},rawBytes={},builtBundleProvenance={},externalDependencies={},inlinedHistoricalUtf8Reads=new Set(),require=createRequire(path.join(project,'package.json'));
 async function pinnedBuiltBundle(file){
  assert.ok(Object.hasOwn(DAWN_BASELINE_BUILT_SHA256,file),'generated fallback is a strict two-file whitelist');let selected;const checked=[];
  for(const base of new Set([project,repository])){const full=path.resolve(base,file);let raw;try{raw=await readFile(full);}catch(error){if(error.code==='ENOENT')continue;throw error;}assert.equal(sha(raw),DAWN_BASELINE_BUILT_SHA256[file],file+' pinned generated raw SHA256 at '+base);selected??=raw;checked.push({path:full,sha256:sha(raw),bytes:raw.length});}
  if(!selected)throw Error('Missing hash-pinned generated bundle: '+file);builtBundleProvenance[file]={kind:'hash-pinned-built-artifact',gitBlob:false,expectedSha256:DAWN_BASELINE_BUILT_SHA256[file],checked};return selected;
 }
 async function rawSource(file){file=relativeFile(file);if(!blobs.has(file))blobs.set(file,Object.hasOwn(DAWN_BASELINE_BUILT_SHA256,file)?pinnedBuiltBundle(file):show(repository,git,file));const raw=await blobs.get(file);rawHashes[file]=sha(raw);rawBytes[file]=raw.length;if(DAWN_BASELINE_RAW_SHA256[file])assert.equal(rawHashes[file],DAWN_BASELINE_RAW_SHA256[file],file+' historical raw SHA256');return raw;}
 async function bareUrl(spec){let resolved=require.resolve(spec);if(spec==='three'){let scope=path.dirname(await realpath(resolved));for(;;){try{const manifest=JSON.parse(await readFile(path.join(scope,'package.json'),'utf8'));if(manifest.name==='three'){const entry=manifest.exports?.['.']?.import;if(typeof entry!=='string'||!entry.startsWith('./'))throw Error('Unsupported Three import export');resolved=path.resolve(scope,entry);break;}}catch(error){if(error.code!=='ENOENT')throw error;}const parent=path.dirname(scope);if(parent===scope)throw Error('Cannot find resolved Three package');scope=parent;}}externalDependencies[spec]={resolved,sha256:sha(await readFile(resolved))};return pathToFileURL(resolved).href;}
 async function pureUrl(file,ancestors=[]){file=relativeFile(file);if(ancestors.includes(file))throw Error('Historical pure-module import cycle: '+[...ancestors,file].join(' -> '));if(!urls.has(file))urls.set(file,pureSource(file,ancestors).then(asModule));return urls.get(file);}
 async function pureSource(file,ancestors=[]){file=relativeFile(file);if(!sources.has(file))sources.set(file,(async()=>{
  const raw=(await rawSource(file)).toString('utf8'),code=/\.[cm]?ts$/.test(file)?stripTypeScriptTypes(raw,{mode:'transform'}):raw,mappings=new Map();
  for(const spec of new Set([...code.matchAll(imports)].map(m=>m[3]))){if(isBuiltin(spec))continue;if(spec.startsWith('.')){let dependency=relativeFile(path.posix.join(path.posix.dirname(file),spec));if(!path.posix.extname(dependency))dependency+='.ts';mappings.set(spec,dependency.endsWith('.json')?'data:application/json;base64,'+(await rawSource(dependency)).toString('base64'):await pureUrl(dependency,[...ancestors,file]));}else mappings.set(spec,await bareUrl(spec));}
  // Data-module import.meta has no filesystem parent. Inline only exact literal UTF8 asset reads,
  // using that same revision's verified Git bytes, never current working-tree JSON or a fake asset.
  const literalRead=/\breadFileSync\(\s*new URL\(\s*(['"])([^'"]+)\1\s*,\s*import\.meta\.url\s*\)\s*,\s*(['"])utf8\3\s*\)/g,assets=new Map();
  for(const match of code.matchAll(literalRead)){const dependency=relativeFile(path.posix.join(path.posix.dirname(file),match[2]));assets.set(match[0],JSON.stringify((await rawSource(dependency)).toString('utf8')));inlinedHistoricalUtf8Reads.add(dependency);}
  return code.replace(imports,(whole,prefix,quote,spec)=>mappings.has(spec)?prefix+quote+mappings.get(spec)+quote:whole).replace(literalRead,whole=>assets.get(whole)??whole);
 })());return sources.get(file);}
 await Promise.all(Object.keys(DAWN_BASELINE_RAW_SHA256).map(rawSource));
 return{revision:DAWN_BASELINE_REVISION,repository,rawSource,pureSource,pureUrl,evidence(){const gitOnly=entries=>Object.fromEntries(Object.entries(entries).filter(([file])=>!Object.hasOwn(DAWN_BASELINE_BUILT_SHA256,file)));return{revision:DAWN_BASELINE_REVISION,repository,gitDirectory:git,readOnlyGitShow:true,mutableWorkingTreeBeforeSourceRead:false,verifiedEntryRawSha256:{...DAWN_BASELINE_RAW_SHA256},loadedHistoricalRawSha256:gitOnly(rawHashes),loadedHistoricalBytes:gitOnly(rawBytes),builtBundleProvenance:{...builtBundleProvenance},inlinedHistoricalUtf8Reads:[...inlinedHistoricalUtf8Reads],externalDependencies:{...externalDependencies}};}};
}
