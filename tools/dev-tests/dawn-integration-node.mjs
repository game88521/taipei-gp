// Rex <game88521@gmail.com>. Incoming backup compatibility and reversible arena lifecycle use real product modules.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {pureUrl} from './pure-module-loader.mjs';
import {startAudit,finishAudit} from './summit-workshop-audit.mjs';
import {DAWN_CATALOG_ROWS} from './dawn-catalog-fixtures.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url));
const files=['src/atlas-backup.ts','src/atlas-modes.ts','src/dawn-scene-isolation.ts','src/dawn-task-probe.ts','src/dawn-perf.ts','tools/dev-tests/dawn-backup-legacy-v1.json','tools/dev-tests/dawn-catalog-fixtures.mjs'];
const report={...await startAudit(root,new URL(import.meta.url),files),cases:[],localOnly:true,externalRequests:0};
async function test(name,work){try{report.cases.push({name,status:'PASS',details:await work()});}catch(e){report.cases.push({name,status:'FAIL',error:String(e.stack).replace(/data:text\/javascript;base64,[A-Za-z0-9+/=]+/g,'[product]')});}console.log(JSON.stringify(report.cases.at(-1)));}
const B=await import(await pureUrl(root,'atlas-backup.ts')),S=await import(await pureUrl(root,'dawn-scene-isolation.ts')),T=await import(await pureUrl(root,'dawn-task-probe.ts')),P=await import(await pureUrl(root,'dawn-perf.ts'));
const legacy=JSON.parse(await readFile(new URL('dawn-backup-legacy-v1.json',import.meta.url),'utf8'));
const modes=await import(await pureUrl(root,'atlas-modes.ts'));
await test('新三入口獨立golden完整欄位、人數、收藏及預選目標，車球拒絕三人',()=>{
 assert.equal(modes.ATLAS_MODES.length,58);assert.deepEqual(modes.ATLAS_MODES.slice(55),DAWN_CATALOG_ROWS);assert.equal(new Set(modes.ATLAS_MODES.map(m=>m.id)).size,58);
 const prefs={v:1,favorites:DAWN_CATALOG_ROWS.map(m=>m.id),recent:DAWN_CATALOG_ROWS.map(m=>m.id)};assert.deepEqual(modes.parseModePreferences(prefs),prefs);
 for(const m of DAWN_CATALOG_ROWS)for(let players=1;players<=4;players++)assert.equal(modes.findAtlasModes('','all',prefs,{players,minutes:null}).some(row=>row.id===m.id),m.playerCounts.includes(players),m.id+':'+players);
 return{incoming:55,added:3,players:{hide:[2],puzzle:[2],ball:[2,4]}};
});
const backup=keys=>({type:'taipei-gp-full-backup',v:1,at:'2026-12-09T00:00:00.000Z',build:'123456abcdef',slots:keys.map(key=>({key,raw:null})),replays:[]});
await test('原main真50類／舊48類備份仍可匯入，原順序不移動',()=>{
 assert.equal(legacy.baseline,'355af365ca2ebfa952df4cabd1a74ea5d4416997');
 for(const keys of[legacy.keys50,legacy.keys48]){assert.equal(B.parseAtlasBackup(JSON.stringify(backup(keys))).slots.length,keys.length);assert.deepEqual(B.ATLAS_BACKUP_SLOTS.slice(0,keys.length).map(s=>s[0]),keys);}
 return{legacySizes:[50,48],sourceSha256:legacy.sourceSha256};
});
await test('新52類完整備份讀寫；缺類別與重複分類仍拒絕',async()=>{
 const store=new Map(),storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},port={read:async()=>[]};
 const value=await B.captureAtlasBackup(storage,port,'123456abcdef');assert.equal(value.slots.length,52);assert.equal(B.parseAtlasBackup(JSON.stringify(value)).slots.length,52);
 const missing=structuredClone(value);missing.slots.pop();assert.throws(()=>B.parseAtlasBackup(JSON.stringify(missing)));
 const duplicate=structuredClone(value);duplicate.slots[51]=duplicate.slots[50];assert.throws(()=>B.parseAtlasBackup(JSON.stringify(duplicate)));return{categories:52};
});
await test('球場隔離保留燈光／球場，隱藏新串流物件，離場精確還原原可見性',()=>{
 const light={visible:true},city={visible:true},hidden={visible:false},arena={name:'dawn-ball-scene',visible:true},scene={children:[light,city,hidden,arena]};
 const isolation=new S.DawnSceneIsolation(scene,new Set([light]));isolation.set(true);assert.equal(city.visible,false);assert.equal(light.visible,true);assert.equal(arena.visible,true);
 const streamed={visible:true};scene.children.push(streamed);isolation.enforce();assert.equal(streamed.visible,false);city.visible=true;isolation.enforce();assert.equal(city.visible,false);
 isolation.set(false);assert.equal(city.visible,true);assert.equal(hidden.visible,false);assert.equal(streamed.visible,true);isolation.dispose();assert.equal(isolation.active,false);return{restored:true};
});
await test('網路與存檔真同步採樣保留返回與例外，停錄不讀clock，舊cleanup不移除新probe',()=>{
 let time=0,clocks=0;const cpu=new P.DawnPhaseCpu(()=>{clocks++;return time;});
 const first=T.setDawnTaskProbe((kind,work)=>cpu.measureTask(kind,true,work));assert.equal(T.dawnTask('save',()=>42),42);assert.equal(clocks,0);
 cpu.setEnabled(true);const last=T.setDawnTaskProbe((kind,work)=>cpu.measureTask(kind,true,work));first();
 assert.equal(T.dawnTask('network',()=>{time+=3;return 7;}),7);const error=Error('intentional');assert.throws(()=>T.dawnTask('save',()=>{time+=2;throw error;}),e=>e===error);
 const rows=cpu.report().rows;assert.equal(rows.network.totalMs,3);assert.equal(rows.save.totalMs,2);assert.equal(rows.network.samples,1);assert.equal(rows.save.samples,1);last();const before=clocks;T.dawnTask('save',()=>++time);assert.equal(clocks,before);return{networkMs:3,saveMs:2};
});
await finishAudit(root,new URL(import.meta.url),report);report.summary={PASS:report.cases.filter(c=>c.status==='PASS').length,FAIL:report.cases.filter(c=>c.status==='FAIL').length};report.status=!report.summary.FAIL&&report.sourceUnchangedDuringTests&&report.scriptUnchangedDuringTests?'PASS':'FAIL';const evidence='dawn-integration-'+Date.now()+'.json';await writeFile(new URL(evidence,import.meta.url),JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({status:report.status,...report.summary,evidence}));if(report.status!=='PASS')process.exitCode=1;
