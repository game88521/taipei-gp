// Rex <game88521@gmail.com>. Focus changes presentation only; warning/input controls stay visible.
import {PrismPreferenceStore,parsePrismFocus,prismFocusWanted,type PrismFocusPreference,type PrismFocusMode} from './prism-ui-state';
import './prism-ui.css';
type Scope='main'|'multiplayer';
const brief=new Map<Scope,{text:string;at:number}>();
export function setPrismHudBrief(scope:Scope,text:string){brief.set(scope,{text,at:performance.now()});}
export function mountPrismHudFocus(host:HTMLElement,scope:Scope){
 const key='taipei-gp-prism-hud-focus-'+scope+'-v1';let storage:Storage|null=null;try{storage=localStorage;}catch{}
 let store=new PrismPreferenceStore<PrismFocusPreference>(key,storage,parsePrismFocus,{v:1,mode:'auto'});
 const field=document.createElement('fieldset'),legend=document.createElement('legend'),label=document.createElement('label'),select=document.createElement('select'),note=document.createElement('p');
 field.id='prism-hud-focus-'+scope;legend.textContent='行車 HUD 專注模式';label.textContent='顯示方式 ';select.id='prism-hud-mode-'+scope;
 for(const[value,text]of[['auto','行駛時精簡，停車後展開'],['on','保持精簡，可隨時展開'],['off','顯示完整資訊']]){const option=document.createElement('option');option.value=value;option.textContent=text;select.append(option);}
 label.append(select);note.setAttribute('role','status');field.append(legend,label,note);host.append(field);
 const bar=document.createElement('section'),text=document.createElement('p'),toggle=document.createElement('button');bar.id='prism-hud-brief-'+scope;bar.className='prism-hud-brief';bar.hidden=true;bar.setAttribute('aria-label','目前目標與行車資訊');text.id='prism-hud-brief-text-'+scope;toggle.id='prism-hud-expand-'+scope;toggle.type='button';toggle.textContent='展開資訊';toggle.setAttribute('aria-expanded','false');bar.append(text,toggle);document.body.append(bar);
 let active=false,moving=false,wanted=false,expanded=false,lastText=-Infinity,lastState='';
 const apply=()=>{const focused=wanted&&!expanded;document.documentElement.dataset.prismHudFocus=focused?scope:'';bar.hidden=!active||!wanted;toggle.textContent=expanded?'收合資訊':'展開資訊';toggle.setAttribute('aria-expanded',String(expanded));select.value=store.value.mode;note.textContent=store.message||'車速超過約29km/h時自動精簡，降至約14km/h後還原；警示、導航、踏板和方向控制保持可見。';};
 toggle.onclick=()=>{expanded=!expanded;apply();};select.onchange=()=>{store.save({v:1,mode:select.value as PrismFocusMode});expanded=false;const state=prismFocusWanted(store.value.mode,active,moving?8:0,moving);wanted=state.focused;apply();};
 const onStorage=(e:StorageEvent)=>{if(e.key!==key&&e.key!==null)return;store=new PrismPreferenceStore(key,storage,parsePrismFocus,{v:1,mode:'auto'});expanded=false;lastState='';apply();};addEventListener('storage',onStorage);
 function update(isActive:boolean,speed:number){
  active=isActive;const state=prismFocusWanted(store.value.mode,active,speed,moving);moving=state.moving;wanted=state.focused;if(!active)expanded=false;
  const next=String(active)+':'+String(wanted)+':'+String(expanded);if(next!==lastState){lastState=next;apply();}
  const now=performance.now();if(!active||!wanted||now-lastText<150)return;lastText=now;
  const supplied=brief.get(scope);let value:string;
  if(supplied&&now-supplied.at<500)value=supplied.text;
  else{
   const selectors=scope==='main'?['#expedition-duty-hud-status','#frontier-rally-progress','#nav-hud','#hud > .tl']:['#mp-countdown','#mp-release','#mp-race-track','#mp-lap','#mp-time'];
   value=selectors.map(s=>document.querySelector<HTMLElement>(s)).filter(e=>e&&e.getClientRects().length).map(e=>e!.textContent?.trim()??'').filter(Boolean).join(' · ')||'保持行車視野；可展開查看完整資訊。';
  }
  if(text.textContent!==value)text.textContent=value;
 }
 apply();return{update,dispose(){removeEventListener('storage',onStorage);if(document.documentElement.dataset.prismHudFocus===scope)delete document.documentElement.dataset.prismHudFocus;bar.remove();field.remove();brief.delete(scope);}};
}
