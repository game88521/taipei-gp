// Rex <game88521@gmail.com>. Low-motion and low-flash choices affect rendering only.
import {PrismPreferenceStore,parsePrismComfort,prismReduced,type PrismComfortPreference,type PrismMotionMode} from './prism-ui-state';
import {setPrismComfortEffects} from './prism-comfort-effects';
export {prismReduceMotion,prismReduceFlashes} from './prism-comfort-effects';
import './prism-ui.css';
export const PRISM_COMFORT_KEY='taipei-gp-prism-comfort-v1';
export function mountPrismComfort(host:HTMLElement){
 if(host.querySelector('#prism-comfort'))return;
 let storage:Storage|null=null;try{storage=localStorage;}catch{}
 const defaults:PrismComfortPreference={v:1,motion:'system',flashes:'system'},media=matchMedia('(prefers-reduced-motion: reduce)');
 let store=new PrismPreferenceStore(PRISM_COMFORT_KEY,storage,parsePrismComfort,defaults);
 const field=document.createElement('fieldset'),legend=document.createElement('legend'),note=document.createElement('p'),status=document.createElement('p');field.id='prism-comfort';legend.textContent='動態與閃爍舒適度';field.append(legend);
 const selects=new Map<'motion'|'flashes',HTMLSelectElement>();
 for(const[key,title]of [['motion','畫面動態'],['flashes','警示閃爍']]as const){const label=document.createElement('label'),select=document.createElement('select');label.textContent=title+' ';select.id='prism-comfort-'+key;for(const[value,text]of[['system','跟隨系統減少動態設定'],['reduce',key==='motion'?'減少動態':'減少閃爍'],['full','使用原有效果']]){const option=document.createElement('option');option.value=value;option.textContent=text;select.append(option);}selects.set(key,select);label.append(select);field.append(label);}
 note.textContent='減少動態會固定車速視野並停止選單運鏡；減少閃爍讓警燈、DRS與車況警示保持穩定，文字、倒數與操控仍會更新。';status.setAttribute('role','status');field.append(note,status);host.append(field);
 const apply=()=>{const motion=prismReduced(store.value.motion,media.matches),flashes=prismReduced(store.value.flashes,media.matches);setPrismComfortEffects(motion,flashes);document.documentElement.dataset.prismReducedMotion=String(motion);document.documentElement.dataset.prismReducedFlashes=String(flashes);for(const[key,select]of selects)select.value=store.value[key];status.textContent=store.message||'系統目前'+(media.matches?'偏好減少動態。':'未要求減少動態。');};
 field.addEventListener('change',e=>{if(![...selects.values()].includes(e.target as HTMLSelectElement))return;store.save({v:1,motion:selects.get('motion')!.value as PrismMotionMode,flashes:selects.get('flashes')!.value as PrismMotionMode});apply();});
 media.addEventListener('change',apply);addEventListener('storage',e=>{if(e.key!==PRISM_COMFORT_KEY&&e.key!==null)return;store=new PrismPreferenceStore(PRISM_COMFORT_KEY,storage,parsePrismComfort,defaults);apply();});apply();
}
