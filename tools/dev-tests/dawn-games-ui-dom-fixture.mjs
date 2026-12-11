// Real mountDawnGame and real cedarPanel lifecycle on a minimal DOM.
// Only unexercised graphics, physical-input guard and launch/brief decoration are stubbed.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {stripTypeScriptTypes} from 'node:module';
import path from 'node:path';
import {pureUrl,moduleUrl} from './pure-module-loader.mjs';
import {dawnDom} from './dawn-dom-fixture.mjs';
async function productUi(root){
 const cedar=stripTypeScriptTypes(await readFile(path.join(root,'src/cedar-city-ui.ts'),'utf8'),{mode:'transform'}),start=cedar.indexOf('export const cedarElement'),end=cedar.indexOf('\nfunction release(',start);assert.ok(start>=0&&end>start);
 const panel=moduleUrl('const setPrismHudBrief=()=>{};const finishBeaconModeLaunch=()=>{};\n'+cedar.slice(start,end));
 let source=stripTypeScriptTypes(await readFile(path.join(root,'src/dawn-games-ui.ts'),'utf8'),{mode:'transform'}).replace(/^import\s*['"][^'"]+\.css['"];?\s*/gm,'');
 const deps=new Map([
  ['./dawn-games-graphics',moduleUrl('export const createDawnGraphics=()=>({sync(){},clear(){},dispose(){}});')],
  ['./aster-games-release',moduleUrl('export const mountAsterReleaseGuard=()=>({ready:()=>true,reset(){},dispose(){}});')],
  ['./aster-games-client',moduleUrl('export const asterGamesEndpoint=()=>null;')],['./cedar-city-ui',panel],
 ]);
 for(const match of source.matchAll(/\bfrom\s*['"]([^'"]+)['"]/g)){const spec=match[1];if(!deps.has(spec))deps.set(spec,await pureUrl(root,spec+'.ts'));}
 source=source.replace(/\bfrom\s*(['"])([^'"]+)\1/g,(_all,q,spec)=>'from '+q+deps.get(spec)+q);
 return import(moduleUrl(source));
}
export async function dawnGamesUiDomFixture(root){
 const previous=new Map(['document','location','MutationObserver','addEventListener','removeEventListener'].map(key=>[key,globalThis[key]])),dom=dawnDom(),page=new EventTarget(),documentEvents=new EventTarget(),calls=[],state={menuHidden:false};
 const create=dom.document.createElement;dom.document.createElement=tag=>{const e=create(tag);e.classList.remove=name=>{e.className=e.className.split(' ').filter(s=>s!==name).join(' ');};return e;};
 Object.assign(dom.document,{hidden:false,hasFocus:()=>true,addEventListener:documentEvents.addEventListener.bind(documentEvents),removeEventListener:documentEvents.removeEventListener.bind(documentEvents)});
 globalThis.document=dom.document;globalThis.location=new URL('http://127.0.0.1/');globalThis.MutationObserver=class{observe(){}disconnect(){}};globalThis.addEventListener=page.addEventListener.bind(page);globalThis.removeEventListener=page.removeEventListener.bind(page);
 let ui;try{const {mountDawnBall}=await productUi(root),host=document.createElement('div');document.body.append(host);ui=mountDawnBall({host,endpoint:'ws://127.0.0.1/dawn-ball',isCity:true,scene:{},car:{},input:()=>({steer:0,throttle:false,brake:false,active:false}),collider:()=>null,canEnter:()=>true,isDriving:()=>!state.menuHidden,vehicle:()=> 'sedan',notify:text=>calls.push(['notify',text]),prepare:async()=>true,enter:async(_pose,current)=>{calls.push(['enter']);state.menuHidden=true;return current();},open:()=>{calls.push(['open']);state.menuHidden=true;},left:()=>calls.push(['left']),close:()=>{calls.push(['close']);state.menuHidden=false;},isolate:active=>calls.push(['isolate',active])});}
 catch(error){for(const[key,value]of previous)if(value===undefined)delete globalThis[key];else globalThis[key]=value;throw error;}
 return{ui,calls,state,dispose(){ui.dispose();for(const[key,value]of previous)if(value===undefined)delete globalThis[key];else globalThis[key]=value;}};
}
