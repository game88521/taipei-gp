// Rex <game88521@gmail.com>. Real presentation model boundary tests; no browser, network or gameplay mutation.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {pureUrl} from './pure-module-loader.mjs';
import {startAudit,finishAudit} from './summit-workshop-audit.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url)),script=new URL(import.meta.url),files=['src/orbit-ui-models.ts','src/atlas-modes.ts','tools/dev-tests/pure-module-loader.mjs'];
const report={...await startAudit(root,script,files),cases:[],networkRequested:false,browserUsed:false};
const ui=await import(await pureUrl(root,'orbit-ui-models.ts')),{ATLAS_MODES}=await import(await pureUrl(root,'atlas-modes.ts'));
function test(name,fn){try{report.cases.push({name,status:'PASS',details:fn()});}catch(e){report.cases.push({name,status:'FAIL',error:String(e.stack)});}console.log(JSON.stringify(report.cases.at(-1)));}
test('全部正式模式服務標示與圖像族群有效；四個新入口符合離線／連線契約',()=>{
 for(const mode of ATLAS_MODES){const info=ui.orbitModeInfo(mode);assert.ok(['race','city','team','flag','story','explore','workshop','drift'].includes(info.family));assert.equal(info.service,mode.id==='cedar-rides'?'hybrid':['online','coop'].includes(mode.group)?'service':'offline');assert.ok(info.goal.length>3);assert.equal(info.badge,mode.id==='cedar-rides'?'單人可離線／合作需連線':info.service==='service'?'需連線服務':'可離線');}
 for(const[id,service]of[['ctf-offline','offline'],['orienteer-solo','offline'],['orienteer','service'],['dispatch','service'],['ctf-practice','service']]){const mode=ATLAS_MODES.find(m=>m.id===id);assert.ok(mode,id);assert.equal(ui.orbitModeInfo(mode).service,service);}
 assert.equal(ui.orbitModeInfo(ATLAS_MODES.find(m=>m.id==='duty')).goal,'完成公車勤務或道路救援');return{modes:ATLAS_MODES.length,newEntries:4};
});
test('時間軸過濾非法／越界事件、保留端點與同時事件，不改來源',()=>{
 const events=[{at:1000,type:'score',label:'得分'},{at:0,type:'start',label:'起跑'},{at:1000,type:'contact',label:'接觸'},{at:-1,type:'bad',label:'bad'},{at:1001,type:'bad',label:'bad'},{at:NaN,type:'bad',label:'bad'},{at:Infinity,type:'bad',label:'bad'},{at:500,type:5,label:'bad'}],bookmarks=[{at:250,label:'書籤'},{at:1000,label:'結束'}],before=structuredClone(events);
 const marks=ui.orbitTimelineMarks(1000,events,bookmarks);assert.equal(marks.length,5);assert.deepEqual(marks.map(m=>m.at),[0,250,1000,1000,1000]);assert.equal(marks.filter(m=>m.type==='bookmark').length,2);assert.deepEqual(events,before);marks[0].label='changed';assert.equal(events[1].label,'起跑');assert.deepEqual(ui.orbitTimelineMarks(NaN,[{at:0,type:'start',label:'start'},{at:1,type:'end',label:'end'}]).map(m=>m.at),[0]);
});
test('窄／寬時間格保留全部事件、空區與終點；每格至少44px且數量有界',()=>{
 const marks=Array.from({length:1001},(_,at)=>({at,type:at%2?'score':'contact',label:String(at)})),before=structuredClone(marks);
 for(const width of[0,43,44,92,320,390,844,1280,10000,NaN]){const slots=ui.orbitTimelineSlots(width),b=ui.orbitTimelineBuckets(1000,marks,width);assert.ok(slots>=1&&slots<=24);if(width>=44)assert.ok((width-(slots-1)*4)/slots>=44);assert.equal(b.flatMap(b=>b.marks).length,marks.length);assert.equal(b.at(-1).index,slots-1);assert.equal(new Set(b.map(b=>b.index)).size,b.length);}
 const sparse=ui.orbitTimelineBuckets(1000,[marks[0],marks.at(-1)],390);assert.deepEqual(sparse.map(b=>b.index),[0,ui.orbitTimelineSlots(390)-1]);assert.deepEqual(marks,before);return{events:marks.length,widths:10};
});
test('各類回放事件與書籤有文字／形狀符號，不依賴顏色',()=>{for(const[type,symbol]of[['bookmark','◆'],['ctf_score','★'],['ctf_pickup','⚑'],['collision','!'],['wall','!'],['control_captured','◎'],['unknown','•']])assert.equal(ui.orbitTimelineSymbol(type),symbol);});
const stage=(i,n=11)=>({label:`站${i+1}`,next:i<n-1?i+1:null,timeout:null,choices:[],ending:`結局${i+1}`});
test('11站流程包含正常／選擇／逾時與兩類結局；選擇取代正常去向',()=>{
 const stages=Array.from({length:11},(_,i)=>stage(i));stages[0].choices=[{label:'長線',next:1},{label:'短線',next:null}];stages[1].timeout=3;const before=structuredClone(stages),g=ui.orbitStoryGraph(stages);
 assert.equal(g.nodes.length,11);assert.equal(g.problems.length,0);assert.equal(g.unreachable.length,0);assert.equal(g.edges.filter(e=>e.from===0&&e.kind==='next').length,0);assert.equal(g.edges.filter(e=>e.from===0&&e.kind==='choice').length,2);assert.ok(g.edges.some(e=>e.kind==='timeout'&&e.to===3));assert.ok(g.edges.some(e=>e.terminal==='success'));assert.ok(g.edges.some(e=>e.terminal==='failure'));assert.deepEqual(stages,before);assert.throws(()=>ui.orbitStoryGraph([...stages,stage(11,12)]),/最多11站/);return{nodes:g.nodes.length,edges:g.edges.length};
});
test('流程錯誤與不可達站點可定位；非法邊不參與可達性',()=>{
 const stages=Array.from({length:4},(_,i)=>stage(i,4));stages[0].next=2;stages[1].next=0;stages[2].timeout=99;stages[2].next=null;stages[3].next=NaN;const g=ui.orbitStoryGraph(stages);assert.deepEqual(g.unreachable,[1,3]);assert.deepEqual(g.problems.map(p=>p.stage),[1,2,3]);assert.equal(g.edges.filter(e=>!e.valid).length,3);assert.deepEqual(ui.orbitStoryGraph([]).nodes,[]);
});
test('車庫縮放只接受80%～130%；所有視角與窄畫面包圍球都可完整取景',()=>{
 assert.equal(ui.orbitGarageZoom(NaN),1);assert.equal(ui.orbitGarageZoom(0),.8);assert.equal(ui.orbitGarageZoom(9),1.3);let combinations=0;
 for(const radius of[.1,1,4,100])for(const aspect of[.1,.25,390/168,844/168,10])for(const zoom of[.8,1,1.3])for(const view of['orbit','front','side','rear']){const c=ui.orbitGarageCamera(radius,aspect,zoom,view),half=Math.min(14*Math.PI/180,Math.atan(Math.tan(14*Math.PI/180)*aspect));assert.ok(Object.values(c).every(Number.isFinite));assert.ok(Math.abs(Math.hypot(c.x,c.y,c.z)-c.distance)<1e-8);assert.ok(Math.asin(radius/c.distance)<=half+1e-12);assert.ok(c.y>0);if(view==='front')assert.ok(c.z>0&&c.x===0);if(view==='rear')assert.ok(c.z<0&&c.x===0);if(view==='side')assert.ok(c.x>0&&c.z===0);combinations++;}
 for(const invalid of[NaN,Infinity,-5,0])assert.ok(Object.values(ui.orbitGarageCamera(invalid,invalid,invalid,'orbit')).every(Number.isFinite));return{combinations};
});
report.summary={PASS:report.cases.filter(c=>c.status==='PASS').length,FAIL:report.cases.filter(c=>c.status==='FAIL').length};report.status=report.summary.FAIL?'FAIL':'PASS';await finishAudit(root,script,report);await writeFile(new URL('orbit-ui-node-result.json',import.meta.url),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({status:report.status,...report.summary}));if(report.status!=='PASS')process.exitCode=1;
