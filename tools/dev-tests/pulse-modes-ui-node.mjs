// Rex <game88521@gmail.com>. Minimal DOM harness, actual mounted production UI.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {pureUrl} from './pure-module-loader.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const {mountPulseModesUi}=await import(await pureUrl(root,'pulse-modes-ui.ts'));
class Node extends EventTarget{hidden=false;disabled=false;value='';validationMessage='';removed=false;setCustomValidity(message){this.validationMessage=message;}remove(){this.removed=true;}}
const input=new Node(),difficulty=new Node(),ai=new Node(),seedRow=new Node(),rules=new Node(),result=new Node(),panel=new Node();
input.value='taipei-01';difficulty.value='casual';panel.querySelector=selector=>new Map([['input',input],['select',difficulty],['[data-pulse-ai]',ai],['[data-pulse-seed]',seedRow],['[data-pulse-rules]',rules],['[data-pulse-result]',result]]).get(selector);
const priorDocument=globalThis.document;globalThis.document={createElement:()=>panel};
const report={status:'FAIL',localOnly:true,externalRequests:0,harness:'Minimal DOM elements; actual production mount/update/options and native EventTarget input listeners.',cases:[]};let ui;
try{
 ui=mountPulseModesUi({append:node=>assert.equal(node,panel)},{room:null});
 ui.update('survival',true);input.value='<bad>';input.dispatchEvent(new Event('input'));
 assert.match(input.validationMessage,/1～24/);assert.throws(()=>ui.options(),/路線種子/);
 for(const mode of ['ctf','orienteer']){
  ui.update(mode,true);assert.equal(seedRow.hidden,true);assert.equal(input.disabled,true);assert.equal(input.validationMessage,'');
  difficulty.value='tactical';assert.deepEqual(ui.options(),{difficulty:'tactical'});assert.equal(input.value,'<bad>','switching modes must preserve the editable survival value');
 }
 report.cases.push({name:'invalid survival seed cannot block CTF or orienteer while hidden',status:'PASS'});
 ui.update('survival',true);assert.equal(seedRow.hidden,false);assert.equal(input.disabled,false);assert.match(input.validationMessage,/1～24/);assert.throws(()=>ui.options(),/路線種子/);
 input.value='TAIPEI-17';input.dispatchEvent(new Event('input'));assert.equal(input.validationMessage,'');assert.deepEqual(ui.options(),{difficulty:'tactical',seed:'TAIPEI-17'});
 report.cases.push({name:'returning to survival retains strict validation and accepts a corrected seed',status:'PASS'});
 ui.dispose();ui=null;assert.equal(panel.removed,true);input.value='<bad>';input.dispatchEvent(new Event('input'));assert.equal(input.validationMessage,'');
 report.cases.push({name:'dispose removes the live input validation listener',status:'PASS'});report.status='PASS';
}catch(error){report.cases.push({name:'regression',status:'FAIL',error:String(error.stack)});process.exitCode=1;}
finally{ui?.dispose();if(priorDocument===undefined)delete globalThis.document;else globalThis.document=priorDocument;report.PASS=report.cases.filter(c=>c.status==='PASS').length;report.FAIL=report.cases.filter(c=>c.status==='FAIL').length;await writeFile(new URL('pulse-modes-ui-node-result.json',import.meta.url),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));}
