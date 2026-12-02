// Rex <game88521@gmail.com>。真實修前／修後來源；隔離記憶體儲存及 Cache，無網路／玩家資料。
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {pureSource, moduleUrl} from './pure-module-loader.mjs';
import {createAsterBaseline} from './aster-baseline-source.mjs';
const project=fileURLToPath(new URL('../../',import.meta.url));
const baseline=await createAsterBaseline(project);
const sources={before:{save:await baseline.pureSource('src/save.ts'),offline:await baseline.pureSource('src/offline-manager.ts')},after:{save:await pureSource(project,'save.ts'),offline:await pureSource(project,'offline-manager.ts')}};
const report={author:'Rex <game88521@gmail.com>',project,before:baseline.evidence(),at:new Date().toISOString(),cases:[],networkRequests:0,limitations:['Node隔離平台替身，CPU時間不代表手機長幀或FPS。','無Web Locks的原文比對仍無跨程序原子性；既有Web Locks另由原套件驗證。']};
const KEY='taipei-gp-v2',sha=body=>createHash('sha256').update(Buffer.from(body)).digest('hex');let serial=0;
const test=async(name,fn)=>{try{report.cases.push({name,status:'PASS',details:await fn()});}catch(e){report.cases.push({name,status:'FAIL',error:String(e.stack)});}console.log(JSON.stringify(report.cases.at(-1)));};
class Storage {
  data=new Map();writes=[];
  constructor(raw){if(raw)this.data.set(KEY,raw);}
  getItem(k){return this.data.get(k)??null;}
  setItem(k,v){this.data.set(k,String(v));this.writes.push(k);}
  removeItem(k){this.data.delete(k);}
}
class Page {
  events=new Map();idles=new Map();serial=0;
  addEventListener(type,fn){this.events.set(type,[...(this.events.get(type)??[]),fn]);}
  requestIdleCallback(fn,options){assert.equal(options.timeout,1500);this.idles.set(++this.serial,fn);return this.serial;}
  cancelIdleCallback(id){this.idles.delete(id);}
  event(type,value={}){for(const fn of this.events.get(type)??[])fn(value);}
  idle(){for(const [id,fn]of [...this.idles]){this.idles.delete(id);fn({didTimeout:false,timeRemaining:()=>10});}}
}
async function load(which,storage=new Storage()){
  const page=new Page();globalThis.localStorage=storage;globalThis.location={search:''};globalThis.window=page;
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{}});
  const m=await import(moduleUrl(sources[which].save+`\n// instance ${++serial}`));await m.initializeSaveWriter();return{m,page,storage};
}
const rawGood=()=>JSON.stringify({best:null,sectors:[null,null,null],ghost:null,opts:{},taxi:{money:1000,trips:0}});
await test('1：正常／大型合法存檔，相同內容10次同步保存修前重驗重寫、修後略過；分階段統計仍量guard及stringify',async()=>{
  const rows=[];
  for(const size of [0,10000])for(const which of ['before','after']){
    const{m,storage}=await load(which,new Storage(rawGood()));
    if(size){const t=Array.from({length:size},(_,i)=>i/100);m.save.ghost={t,s:t.map(x=>x*10),x:t.map(x=>x/10),z:t.map(x=>-x),h:t.map(()=>0)};}
    assert.equal(m.writeSave(),true);assert.equal(m.parseSaveFile(storage.getItem(KEY)).ok,true);storage.writes=[];
    const t=performance.now();for(let i=0;i<10;i++)assert.equal(m.writeSave(),true);const elapsedMs=performance.now()-t;
    const writes=storage.writes.length;assert.equal(writes,which==='before'?20:0);
    const stats=m.getSavePerformanceStats?.();if(stats){assert.equal(stats.unchanged,10);assert.equal(stats.stages.validate.count,1);assert.equal(stats.stages.stringify.count,11);assert.equal(stats.stages.guard.count,11);}
    rows.push({which,size,chars:storage.getItem(KEY).length,writes,elapsedMs,stats});
  }return rows;
});
await test('1：20次request合併為一次，idle取最新深層資料；同步write取消排程；離頁在釋鎖前flush',async()=>{
  const{m,page,storage}=await load('after',new Storage(rawGood()));m.writeSave();storage.writes=[];
  for(let i=0;i<20;i++){m.save.taxi.money=1100+i;assert.equal(m.requestSave(),true);}assert.equal(page.idles.size,1);assert.equal(storage.writes.length,0);
  m.save.taxi.money=1300;page.idle();assert.equal(JSON.parse(storage.getItem(KEY)).taxi.money,1300);assert.equal(storage.writes.length,2);assert.equal(m.getSavePerformanceStats().coalesced,19);
  m.save.taxi.money=1400;m.requestSave();assert.equal(m.writeSave(),true);assert.equal(page.idles.size,0);assert.equal(m.getSavePerformanceStats().pending,false);
  m.save.taxi.money=1500;m.requestSave();m.setBeforeSaveWriterRelease(()=>{assert.equal(m.getSaveWriterState().phase,'ready');m.save.taxi.money=1600;});
  page.event('pagehide');assert.equal(JSON.parse(storage.getItem(KEY)).taxi.money,1600);assert.equal(m.getSaveWriterState().reason,'released');assert.equal(page.idles.size,0);assert.equal(m.writeSave(),false);
  return m.getSavePerformanceStats();
});
await test('1：兩個context，即使舊頁內容未變或idle已排程，偵測漂移且不覆蓋主檔／救援快照',async()=>{
  const storage=new Storage(rawGood()),a=await load('after',storage),b=await load('after',storage);
  b.m.save.taxi.money=2000;assert.equal(b.m.writeSave(),true);const image=[...storage.data];assert.equal(a.m.writeSave(),false);assert.equal(a.m.getSaveWriterState().reason,'changed');assert.deepEqual([...storage.data],image);
  const c=await load('after',storage);c.m.save.taxi.money=2500;assert.equal(c.m.requestSave(),true);storage.data.set(KEY,rawGood());const drift=[...storage.data];c.page.idle();assert.equal(c.m.getSaveWriterState().reason,'changed');assert.deepEqual([...storage.data],drift);
  return{unchangedContextBlocked:true,pendingContextBlocked:true};
});
await test('1：無效深層進度與原始損壞仍拒絕寫入；外部持有物件深層修改不會被dirty捷徑漏掉',async()=>{
  const{m,storage}=await load('after',new Storage(rawGood()));const taxi={money:1200,trips:1};m.save.taxi=taxi;assert.equal(m.writeSave(),true);taxi.money=1300;assert.equal(m.writeSave(),true);assert.equal(JSON.parse(storage.getItem(KEY)).taxi.money,1300);
  const image=[...storage.data];taxi.money=-1;assert.equal(m.writeSave(),false);assert.deepEqual([...storage.data],image);
  const damaged=await load('after',new Storage('{broken'));assert.equal(damaged.m.writeSave(),false);assert.equal(damaged.m.requestSave(),false);assert.equal(damaged.storage.getItem(KEY),'{broken');return{aliasDetected:true,invalidBlocked:true,recoveryProtected:true};
});
const bodies=new Map(Array.from({length:12},(_,i)=>[`/f${i}.json`,Buffer.from(JSON.stringify({i,payload:'a'.repeat(500)}))]));
const tiles=[...bodies].map(([url,b])=>({url,bytes:b.length,sha256:sha(b)}));
const regions=Array.from({length:5},(_,i)=>({id:`p${i}`,name:`包${i}`,tiles:structuredClone(tiles)}));
class MemoryCache {
  data=new Map();matches=0;reads=0;digests=0;active=0;max=0;puts=0;
  async match(url){this.matches++;const body=this.data.get(url);return body?{ok:true,arrayBuffer:async()=>{this.reads++;this.active++;this.max=Math.max(this.max,this.active);await new Promise(setImmediate);this.active--;return Uint8Array.from(body).buffer;}}:undefined;}
  async put(url,response){this.puts++;this.data.set(url,Buffer.from(await response.arrayBuffer()));}
  async delete(url){return this.data.delete(url);}
}
async function manager(which,filled=true,extra={}){
  const {OfflineRegionManager}=await import(moduleUrl(sources[which].offline+`\n// instance ${++serial}`)),cache=new MemoryCache();if(filled)cache.data=new Map([...bodies].map(([url,b])=>[url,Buffer.from(b)]));let fetches=0;
  const m=new OfflineRegionManager(regions,cache,{fetch:async url=>{fetches++;return new Response(bodies.get(url));},digest:async b=>{cache.digests++;return sha(b);},readConcurrency:4,...extra});return{m,cache,get fetches(){return fetches;}};
}
await test('2：真來源五包60筆、12共用檔每輪cache/body/SHA修前60次→修後12次，最大併發60→4',async()=>{
  const rows=[];for(const which of ['before','after']){const{m,cache}=await manager(which);assert.equal((await m.snapshot()).every(r=>r.cached===12),true);assert.equal(cache.matches,which==='before'?60:12);assert.equal(cache.digests,which==='before'?60:12);assert.equal(cache.max,which==='before'?60:4);rows.push({which,cacheMatches:cache.matches,bodyReads:cache.reads,digests:cache.digests,maxConcurrentReads:cache.max,stats:m.getVerificationStats?.()});}return rows;
});
await test('2：同輪下載5包修前60次→修後12次，共用完成states不再重驗；下輪損毀可發現及修復',async()=>{
  const rows=[];for(const which of ['before','after']){const item=await manager(which,false),result=await item.m.download(regions.map(r=>r.id));assert.equal(item.fetches,which==='before'?60:12);if(which==='after'){assert.equal(result.states.every(r=>r.cached===12),true);assert.equal(item.cache.matches,12);const corrupt=Buffer.from(item.cache.data.get('/f0.json'));corrupt[0]^=1;item.cache.data.set('/f0.json',corrupt);assert.equal((await item.m.snapshot()).every(r=>r.cached===11),true);const fixed=await item.m.download(['p0']);assert.equal(fixed.downloaded,1);assert.equal(fixed.states.every(r=>r.cached===12),true);}rows.push({which,initialDownloaded:result.downloaded,fetches:item.fetches,puts:item.cache.puts});}return rows;
});
await test('2：驗證期間更換SW拒絕舊輪；同URL但不同bytes/SHA不誤共用',async()=>{
  let current=true;const{m}=await manager('after',true,{isCurrent:()=>current,digest:async b=>{current=false;return sha(b);}});await assert.rejects(m.snapshot(),/版本已更新/);
  const{OfflineRegionManager}=await import(moduleUrl(sources.after.offline)),cache=new MemoryCache();cache.data=new Map(bodies);let digests=0;
  const n=new OfflineRegionManager([{id:'one',name:'一',tiles:[tiles[0],{...tiles[0],sha256:'0'.repeat(64)}]}],cache,{fetch:async()=>{throw Error('不應下載');},digest:async b=>{digests++;return sha(b);}});
  assert.equal((await n.snapshot())[0].cached,1);assert.equal(digests,2);return{oldWorkerRejected:true,distinctIntegrityChecks:digests};
});
await test('2：同manager重疊兩輪合計讀取仍最多4，下一輪不長期信任上一輪驗證',async()=>{
  const{m,cache}=await manager('after');const rows=await Promise.all([m.snapshot(),m.snapshot()]);assert.equal(rows.every(r=>r.every(s=>s.cached===12)),true);assert.equal(cache.max,4);assert.equal(cache.digests,24);
  await m.snapshot();assert.equal(cache.digests,36);return{maxConcurrentReads:cache.max,threeFreshRoundsDigests:cache.digests};
});
report.status=report.cases.every(c=>c.status==='PASS')?'PASS':'FAIL';const output=fileURLToPath(new URL(`aster-perf-save-offline-${Date.now()}.json`,import.meta.url));await writeFile(output,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({status:report.status,output,cases:report.cases.length}));if(report.status!=='PASS')process.exitCode=1;
