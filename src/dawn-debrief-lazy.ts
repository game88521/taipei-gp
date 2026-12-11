/** Rex <game88521@gmail.com>. The native chooser opens in the initial user activation; heavy parsers stay lazy. */
import {SummitLazy} from './summit-lazy';
import type {DawnDebriefHooks} from './dawn-debrief-ui';
type Center=ReturnType<typeof import('./dawn-debrief-ui').mountDawnDebriefCenter>;
const MAX_BYTES=8*1024*1024;
export function mountDawnDebrief(host:HTMLElement,hooks:DawnDebriefHooks){
 const openButton=document.createElement('button'),importButton=document.createElement('button'),cancel=document.createElement('button'),file=document.createElement('input'),status=document.createElement('p');openButton.id='dawn-debrief-open';importButton.id='dawn-debrief-import';openButton.textContent='賽後中心與跨場復盤';importButton.textContent='統一匯入報告／回放';cancel.textContent='取消載入賽後工具';for(const b of[openButton,importButton,cancel])b.type='button';cancel.hidden=true;file.type='file';file.accept='.json,application/json';file.hidden=true;status.setAttribute('role','status');host.append(openButton,importButton,cancel,file,status);
 let center:Center|null=null,disposed=false,generation=0;const loader=new SummitLazy(() => import('./dawn-debrief-ui'));
 const refresh=()=>{cancel.hidden=!loader.loading;openButton.disabled=loader.loading;};
 async function use(work:(value:Center)=>boolean){if(disposed)return false;if(center)return work(center);const ticket=++generation;let done=false;const job=loader.open(module=>{if(disposed||ticket!==generation)return;center=module.mountDawnDebriefCenter(hooks);done=work(center);});refresh();const ok=await job;refresh();if(loader.error)status.textContent='賽後工具載入失敗，可明確重試。'+loader.error;return ok&&done;}
 const open=(value?:unknown)=>use(center=>center.open(value));
 const importText=(text:string)=>use(center=>center.importText(text));
 function close(){generation++;loader.cancel();center?.close();refresh();}
 openButton.onclick=()=>void open();importButton.onclick=()=>file.click();cancel.onclick=()=>{close();status.textContent='已取消載入，稍後可重試。';};file.onchange=()=>{const chosen=file.files?.[0],ticket=generation;file.value='';if(!chosen)return;void(async()=>{try{if(chosen.size>MAX_BYTES)throw Error('檔案太大，統一匯入最多8 MB。');const text=await chosen.text();if(!disposed&&ticket===generation)await importText(text);}catch(e){status.textContent=e instanceof Error?e.message:'檔案未能讀取。';}})();};
 return{open,importText,close,get loaded(){return!!center;},get loading(){return loader.loading;},get opened(){return center?.opened??false;},refresh(){center?.refresh();},dispose(){if(disposed)return;close();disposed=true;center?.dispose();for(const n of[openButton,importButton,cancel,file,status])n.remove();}};
}
