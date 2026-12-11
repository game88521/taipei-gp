// Rex <game88521@gmail.com>. Real baseline/current sources; no browser, GPU or player storage.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {pureUrl} from './pure-module-loader.mjs';
import {createDawnBaseline} from './dawn-baseline-source.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url)),historical=await createDawnBaseline(root),before=historical.revision,cases=[];
const baseline={resolution:await import(await historical.pureUrl('src/expedition-performance.ts')),quality:await import(await historical.pureUrl('src/multiplayer-quality.ts'))};
const current={resolution:await import(await pureUrl(root,'expedition-performance.ts')),quality:await import(await pureUrl(root,'multiplayer-quality.ts'))};
const {DawnPhaseCpu}=await import(await pureUrl(root,'dawn-perf.ts'));
const files=['src/dawn-perf.ts','src/expedition-performance.ts','src/multiplayer-quality.ts','src/multiplayer-game.ts','src/summit-splitscreen.ts'];
const hashes=async()=>Object.fromEntries(await Promise.all(files.map(async f=>[f,createHash('sha256').update(await readFile(resolve(root,f))).digest('hex')])));
const report={author:'Rex <game88521@gmail.com>',before,root,sourceHashes:await hashes(),cases,limits:['Controlled callback intervals and clocks; not actual FPS, battery, GPU or mobile performance.']};
const test=async(name,fn)=>{try{cases.push({name,status:'PASS',details:await fn()});}catch(e){cases.push({name,status:'FAIL',error:String(e.stack)});}console.log(JSON.stringify(cases.at(-1)));};
const feed=(object,seconds,cap,duration=40)=>{for(let i=0;i<Math.ceil(duration/seconds);i++)object.sample(seconds,true,cap);};
await test('3：真修前/後穩定30Hz+30cap，resolution不再誤降；60/120Hz維持原呈現',()=>{
 const rows=[];for(const[which,modules]of Object.entries({before:baseline,after:current})){const object=new modules.resolution.ExpeditionResolution();feed(object,1/30,30);rows.push({which,scale:object.scale});}assert.equal(rows[0].scale,.65);assert.equal(rows[1].scale,1);
 for(const hz of [60,120]){const object=new current.resolution.ExpeditionResolution();feed(object,1/hz,60);assert.equal(object.scale,1);}return rows;
});
await test('3：品質30cap不誤降；確實超出30預算才降，達標可回升；60cap舊門檻保持',()=>{
 const a=new baseline.quality.MultiplayerAutoQuality(),b=new current.quality.MultiplayerAutoQuality();feed(a,1/30,30);feed(b,1/30,30);assert.equal(a.level,'economy');assert.equal(b.level,'standard');feed(b,.055,30,8);assert.equal(b.level,'economy');feed(b,1/30,30,20);assert.equal(b.level,'standard');
 const old60=new baseline.quality.MultiplayerAutoQuality(),new60=new current.quality.MultiplayerAutoQuality();feed(old60,.03,60,8);feed(new60,.03,60,8);assert.equal(new60.level,old60.level);return{before30:a.level,after30:'standard',slow30:'economy',recovered:b.level,sixty:new60.level};
});
await test('3：改cap/進背景清掉連續慢窗，維持scale界線，unlimited保持60Hz調節語意',()=>{
 const a=new current.resolution.ExpeditionResolution();feed(a,.04,60,3.1);a.sample(.04,false,60);feed(a,.04,60,3.1);assert.equal(a.scale,1);feed(a,1/30,30,8);assert.equal(a.scale,1);feed(a,.09,30,60);assert.equal(a.scale,.65);feed(a,1/30,30,120);assert.equal(a.scale,1);
 const zero=new current.resolution.ExpeditionResolution();feed(zero,.04,0,8);assert.ok(zero.scale<1);return{scale:a.scale,unlimitedSlowScale:zero.scale};
});
await test('3：phase採樣只在明確recording且active，例外仍原樣傳遞；callback含phase不可相加',()=>{
 let at=0,reads=0,work=0;const meter=new DawnPhaseCpu(()=>{reads++;return at;});assert.equal(meter.measure('physics',()=>++work),1);assert.equal(reads,0);
 meter.setEnabled(true);meter.startFrame(false);meter.measure('hud',()=>{at+=7;work++;});meter.finishFrame();assert.equal(meter.report().rows.hud.samples,0);
 meter.startFrame(true);const expected=Error('physics failure');assert.throws(()=>meter.measure('physics',()=>{at+=3.2;throw expected;}),e=>e===expected);meter.measure('hud',()=>{at+=1.5;work++;});at+=2;meter.finishFrame();const r=meter.report();assert.equal(r.rows.physics.totalMs,3.1999999999999993);assert.equal(r.rows.physics.p95Ms,4);assert.ok(Math.abs(r.rows.callback.totalMs-6.7)<1e-9);assert.equal(r.rows.hud.samples,1);meter.setEnabled(false);const saved=JSON.stringify(meter.report());meter.startFrame(true);meter.measure('render',()=>at+=50);meter.finishFrame();assert.equal(JSON.stringify(meter.report()),saved);return r;
});
await test('3：有界桶、零樣本、長任務保守上界及既有摘要strict parser相容',()=>{
 let at=0;const cpu=new DawnPhaseCpu(()=>at);assert.equal(cpu.report().rows.render.p95Ms,null);cpu.setEnabled(true);for(let i=0;i<2000;i++){cpu.startFrame(true);cpu.measure('render',()=>{at+=i%99===0?1200:.2;});cpu.finishFrame();}const rows=cpu.report().rows;assert.equal(rows.render.samples,2000);assert.equal(rows.render.p95Ms,1);assert.equal(rows.render.maxMs,1200);
 const m=new current.resolution.ExpeditionPerformance();m.start();m.stop();const report=m.report();assert.equal(current.resolution.parsePerformanceSummary(report.summary)!==null,true);assert.equal(report.phaseCpu.v,1);assert.equal('phaseCpu' in report.summary,false);return{samples:rows.render.samples,p95:rows.render.p95Ms,summaryUnchanged:true,reportSidecar:true};
});
report.baselineEvidence=historical.evidence();report.sourceUnchanged=JSON.stringify(report.sourceHashes)===JSON.stringify(await hashes());report.status=cases.every(c=>c.status==='PASS')&&report.sourceUnchanged?'PASS':'FAIL';const output=new URL(`dawn-perf-${Date.now()}.json`,import.meta.url);await writeFile(output,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({status:report.status,output:fileURLToPath(output)}));if(report.status!=='PASS')process.exitCode=1;
