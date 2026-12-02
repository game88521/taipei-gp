// Actual mounted capture handlers with native Event targets. No server, renderer or browser is launched.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {pureUrl} from './pure-module-loader.mjs';
import {startAudit,finishAudit} from './summit-workshop-audit.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url)),script=new URL(import.meta.url),{mountAsterReleaseGuard}=await import(await pureUrl(root,'aster-games-release.ts'));
const report={status:'FAIL',localOnly:true,externalRequests:0,browserLaunched:false,serverStarted:false,cases:[],...await startAudit(root,script,['src/aster-games-release.ts','src/input.ts'])};
const descriptors=new Map(),setGlobal=(key,value)=>{descriptors.set(key,Object.getOwnPropertyDescriptor(globalThis,key));Object.defineProperty(globalThis,key,{configurable:true,writable:true,value});};
let now=0,focused=true,pads=[],guard;const handlers=new Map(),view=new EventTarget(),nativeAdd=view.addEventListener.bind(view),nativeRemove=view.removeEventListener.bind(view);
view.addEventListener=(type,handler,capture)=>{assert.equal(capture,true);if(!handlers.has(type))handlers.set(type,new Set());handlers.get(type).add(handler);nativeAdd(type,handler,capture);};
view.removeEventListener=(type,handler,capture)=>{handlers.get(type)?.delete(handler);nativeRemove(type,handler,capture);};
class ControlElement extends EventTarget{constructor(control=false){super();this.control=control;}closest(){return this.control?this:null;}}
const event=(type,fields={})=>{const e=new Event(type);for(const[key,value]of Object.entries(fields))Object.defineProperty(e,key,{value});return e;};
function fromWindow(type,fields={}){const e=event(type,fields);view.dispatchEvent(e);assert.equal(e.target,view);}
function capturedFrom(element,type,fields={}){const e=event(type,fields);element.dispatchEvent(e);assert.equal(e.target,element);for(const handler of handlers.get(type)??[])handler.call(view,e);}
const test=(name,run)=>{run();report.cases.push({name,status:'PASS'});console.log('PASS',name);};
report.captureFixture='Node EventTarget has no DOM ancestry. A real native Event is dispatched on its child Element fixture, then forwarded unchanged to the actual window capture handlers registered by mountAsterReleaseGuard. Window events dispatch normally.';
try{
 setGlobal('window',view);setGlobal('document',{hidden:false,hasFocus:()=>focused});setGlobal('Element',ControlElement);setGlobal('performance',{now:()=>now});setGlobal('navigator',{getGamepads:()=>pads});setGlobal('localStorage',{getItem:()=>null});guard=mountAsterReleaseGuard();
 const button=new ControlElement(),other=new ControlElement(),gas=new ControlElement(true);
 test('button focus immediately before a preparation click preserves an already stable neutral interval',()=>{now=700;assert.equal(guard.ready(),true);capturedFrom(button,'focus');assert.equal(guard.ready(),true,'mousedown focus must not reset the ready gate');capturedFrom(button,'blur');capturedFrom(other,'focus');assert.equal(guard.ready(),true,'moving focus between controls must preserve readiness');});
 test('a real window blur blocks readiness and real window focus requires a fresh 650ms neutral interval',()=>{now=800;focused=false;fromWindow('blur');assert.equal(guard.ready(),false);now=1800;assert.equal(guard.ready(),false);focused=true;fromWindow('focus');now=2449;assert.equal(guard.ready(),false);now=2450;assert.equal(guard.ready(),true);});
 test('child blur and focus cannot clear a physically held driving key',()=>{now=2500;fromWindow('keydown',{code:'KeyW'});assert.equal(guard.ready(),false);now=2600;capturedFrom(button,'blur');capturedFrom(other,'focus');now=4000;assert.equal(guard.ready(),false,'held key survives descendant focus transitions');fromWindow('keyup',{code:'KeyW'});now=4649;assert.equal(guard.ready(),false);now=4650;assert.equal(guard.ready(),true);});
 test('button focus cannot release a held touch control; pointerup on a different target releases it safely',()=>{now=5000;capturedFrom(gas,'pointerdown',{pointerId:7});capturedFrom(button,'focus');now=6000;assert.equal(guard.ready(),false);capturedFrom(button,'pointerup',{pointerId:7});now=6649;assert.equal(guard.ready(),false);now=6650;assert.equal(guard.ready(),true);});
 test('raw held gamepad still blocks across child focus and all mounted listeners are removed',()=>{pads=[{index:0,connected:true,mapping:'standard',axes:[0,0],buttons:Array.from({length:17},(_,i)=>({pressed:i===7,value:i===7?1:0}))}];now=7000;capturedFrom(button,'focus');assert.equal(guard.ready(),false);now=8000;assert.equal(guard.ready(),false);pads=[];now=8649;assert.equal(guard.ready(),false);now=8650;assert.equal(guard.ready(),true);guard.dispose();guard=null;assert.ok([...handlers.values()].every(set=>set.size===0));});
 report.status='PASS';
}catch(e){report.error=String(e.stack);console.error(e);process.exitCode=1;}
finally{guard?.dispose();report.cleanupComplete=[...handlers.values()].every(set=>set.size===0);for(const[key,descriptor]of descriptors){if(descriptor)Object.defineProperty(globalThis,key,descriptor);else delete globalThis[key];}await finishAudit(root,script,report);await writeFile(new URL('aster-games-release-node-result.json',import.meta.url),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({status:report.status,cases:report.cases.length,cleanupComplete:report.cleanupComplete}));}
