import type {OfflineRegion,OfflineRegionState} from './offline-manager';
export type DawnOfflineState='unknown'|'missing'|'verified';
export interface DawnOfflineBadge{state:DawnOfflineState;version:string;checkedAt:number}
/** This page's SHA result, bounded in time and invalidated by a read-only cache identity check. */
export class DawnOfflineLedger{
 private rows=new Map<string,DawnOfflineBadge>();private validator:(()=>Promise<boolean>)|null=null;private epoch=0;private pending:Promise<void>|null=null;private listeners=new Set<()=>void>();
 constructor(private now=()=>Date.now(),private maxAge=300000){}
 get(id:string):DawnOfflineBadge{const row=this.rows.get(id);return !row||this.now()-row.checkedAt>this.maxAge?{state:'unknown',version:'',checkedAt:0}:{...row};}
 subscribe(listener:()=>void){this.listeners.add(listener);return()=>{this.listeners.delete(listener);};}
 private emit(){for(const listener of this.listeners)listener();}
 publish(version:string,rows:readonly Pick<OfflineRegionState,'id'|'cached'|'total'>[],validator:()=>Promise<boolean>){this.epoch++;this.validator=validator;this.rows=new Map<string,DawnOfflineBadge>(rows.map(r=>[r.id,{state:r.total>0&&r.cached===r.total?'verified':'missing',version,checkedAt:this.now()}]));this.emit();}
 invalidate(){this.epoch++;this.rows.clear();this.validator=null;this.emit();}
 check(){if(this.pending)return this.pending;if(!this.validator)return Promise.resolve();const token=this.epoch,validator=this.validator;this.pending=(async()=>{try{if(!await validator()&&token===this.epoch)this.invalidate();else if(token===this.epoch&&[...this.rows.values()].some(r=>this.now()-r.checkedAt>this.maxAge))this.invalidate();}catch{if(token===this.epoch)this.invalidate();}})().finally(()=>{this.pending=null;});return this.pending;}
}
export const dawnOfflineLedger=new DawnOfflineLedger();
export function publishDawnOffline(version:string,cacheName:string,owner:ServiceWorker,packs:readonly OfflineRegion[],states:readonly OfflineRegionState[]){
 if(navigator.serviceWorker.controller!==owner){dawnOfflineLedger.invalidate();return;}
 const required=new Map(packs.map(p=>[p.id,p.tiles.map(t=>new URL(t.url,location.origin).href)])),complete=states.filter(s=>s.cached===s.total).map(s=>s.id);
 dawnOfflineLedger.publish(version,states,async()=>{if(navigator.serviceWorker.controller!==owner||!(await caches.keys()).includes(cacheName))return false;const cache=await caches.open(cacheName),keys=new Set((await cache.keys()).map(k=>k.url));if(!keys.has(new URL('/data/offline-packs.json',location.origin).href))return false;return complete.every(id=>required.get(id)?.every(url=>keys.has(url)));});
}
export function dawnOfflinePack(id:string){return({free:'free',workshop:'workshop','ctf-offline':'ctf','orienteer-solo':'orienteer','survival-solo':'survival','cedar-dual':'dual-practice','cedar-rides':'rides-solo'} as Record<string,string>)[id]??null;}
let references=0,timer:ReturnType<typeof setInterval>|undefined;
export function watchDawnOffline(listener:()=>void){const off=dawnOfflineLedger.subscribe(listener);if(typeof window==='undefined'||typeof navigator==='undefined')return off;const changed=()=>dawnOfflineLedger.invalidate(),check=()=>{if(!document.hidden)void dawnOfflineLedger.check();};if(++references===1){window.addEventListener('focus',check);window.addEventListener('pageshow',check);navigator.serviceWorker?.addEventListener('controllerchange',changed);timer=setInterval(check,10000);cleanup=()=>{window.removeEventListener('focus',check);window.removeEventListener('pageshow',check);navigator.serviceWorker?.removeEventListener('controllerchange',changed);if(timer)clearInterval(timer);};}return()=>{off();if(--references===0)cleanup();};
}
let cleanup=()=>{};
export function openDawnOfflineTools(pack:string|null=null,check=false){document.querySelector<HTMLButtonElement>('[data-tab="settings"]')?.click();const host=document.getElementById('voyager-offline-packs');if(!host)return;for(let e:HTMLElement|null=host;e;e=e.parentElement)if(e instanceof HTMLDetailsElement)e.open=true;const target=pack?host.querySelector<HTMLButtonElement>(`[data-prepare-pack="${pack}"]`):null,button=target??document.getElementById('voyager-packs-check');button?.scrollIntoView({block:'center'});button?.focus({preventScroll:true});if(check)(document.getElementById('voyager-packs-check') as HTMLButtonElement|null)?.click();}
