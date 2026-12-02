// Native EventTarget plus a minimal element stub checks entry intent; this is not a browser/layout test.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {pureUrl} from './pure-module-loader.mjs';
import {startAudit,finishAudit} from './summit-workshop-audit.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url)),files=['src/aster-mixed-ui.ts','shared/aster-mixed.ts'],report={...await startAudit(root,new URL(import.meta.url),files),cases:[],networkRequested:false,browserUsed:false,limitations:['最小 DOM stub 只驗事件與設定意圖；真顯示／命中／loopback建房另由aster-party-mixed-browser執行。']};
const {mountAsterMixedEntry}=await import(await pureUrl(root,'aster-mixed-ui.ts'));
class Element extends EventTarget{constructor(tag){super();this.tag=tag;this.children=[];this.value='';this.checked=false;this.disabled=false;this.hidden=false;this.id='';this.attributes={};}setAttribute(key,value){this.attributes[key]=value;}append(...children){this.children.push(...children);if(this.tag==='select'&&!this.value)this.value=children.find(c=>c.tag==='option')?.value??'';}}
const previous=globalThis.document,created=[];globalThis.document={createElement(tag){const e=new Element(tag);created.push(e);return e;}};
const errorText=e=>String(e.stack??e).replace(/data:text\/javascript;base64,[A-Za-z0-9+/=]+/g,'[real product module]');
function test(name,fn){try{report.cases.push({name,status:'PASS',details:fn()});}catch(e){report.cases.push({name,status:'FAIL',error:errorText(e)});}console.log(JSON.stringify(report.cases.at(-1)));}
try{
 const host=new Element('section'),mode=new Element('select'),practice=new Element('input');mode.value='ctf';const ui=mountAsterMixedEntry(host,mode,practice),check=created.find(e=>e.id==='aster-mixed-enabled'),difficulty=created.find(e=>e.id==='aster-mixed-difficulty');
 test('勾選事件立即啟用難度，不依賴外部render',()=>{ui.render(false);assert.equal(difficulty.disabled,true);check.checked=true;check.dispatchEvent(new Event('change'));assert.equal(difficulty.disabled,false);difficulty.value='tactical';assert.deepEqual(ui.options(),{mixed:{difficulty:'tactical'}});});
 test('建房busy先鎖控制後讀設定，仍保留明確mixed/tactical意圖',()=>{ui.render(true);assert.equal(check.disabled,true);assert.equal(difficulty.disabled,true);assert.deepEqual(ui.options(),{mixed:{difficulty:'tactical'}});});
 test('只准三種正式mixed模式，搶旗課題互斥，取消勾選不送mixed',()=>{for(const value of['ctf','control','dispatch']){mode.value=value;practice.checked=false;check.checked=true;ui.render(false);assert.deepEqual(ui.options(),{mixed:{difficulty:'tactical'}});}practice.checked=true;ui.render(false);assert.deepEqual(ui.options(),{});practice.checked=false;mode.value='cruise';ui.render(false);assert.equal(difficulty.hidden,true);assert.deepEqual(ui.options(),{});mode.value='ctf';check.checked=false;ui.render(false);assert.deepEqual(ui.options(),{});});
}catch(error){report.cases.push({name:'DOM stub bootstrap',status:'FAIL',error:errorText(error)});}finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
await finishAudit(root,new URL(import.meta.url),report);report.summary={PASS:report.cases.filter(c=>c.status==='PASS').length,FAIL:report.cases.filter(c=>c.status==='FAIL').length};report.status=!report.summary.FAIL&&report.sourceUnchangedDuringTests&&report.scriptUnchangedDuringTests?'PASS':'FAIL';const bytes=JSON.stringify(report,null,2)+'\n';await writeFile(new URL('aster-mixed-ui-node-'+Date.now()+'.json',import.meta.url),bytes);await writeFile(new URL('aster-mixed-ui-node-result.json',import.meta.url),bytes);console.log(JSON.stringify({status:report.status,...report.summary}));if(report.status!=='PASS')process.exitCode=1;
