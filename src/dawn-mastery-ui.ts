import {DAWN_MASTERY_DEFINITIONS,type DawnMastery,type MasteryBadge,type MasteryCategory,type MasteryRole} from './dawn-mastery';
import type {CedarDualLesson} from './cedar-dual-practice';
import './dawn-mastery.css';
const make=<K extends keyof HTMLElementTagNameMap>(tag:K,text='')=>{const node=document.createElement(tag);node.textContent=text;return node;};
export interface DawnMasteryHooks{openDual(lesson:CedarDualLesson,role:'steer'|'pedals'):void;openRides(category:'practice'|'human'):void}
/** Rex <game88521@gmail.com>. Explicit entry selection only; this panel never creates a room or starts a lesson. */
export function mountDawnMastery(host:HTMLElement,mastery:DawnMastery,hooks:DawnMasteryHooks){
 const panel=make('section'),heading=make('h3','角色專精'),lead=make('p','三種角色各有三個明確課題。徽章與稱號只存在本機，不改性能、錢包或正式排行榜。'),category=make('select'),categoryLabel=make('label','查看分類 '),status=make('p'),cards=make('div');panel.id='dawn-mastery';panel.className='dawn-mastery';heading.tabIndex=-1;status.setAttribute('role','status');status.setAttribute('aria-live','polite');category.id='dawn-mastery-category';
 for(const[value,label]of [['practice','練習（含AI搭檔）'],['human','真人合作'],['mixed-ai','混合AI（尚未判定）']]){const option=make('option',label);option.value=value;category.append(option);}categoryLabel.append(category);panel.append(heading,lead,categoryLabel,status,cards);host.append(panel);
 const roles:readonly [MasteryRole,string,string][]=[['steer','方向手','方向新手 → 方向交接 → 方向領航'],['pedals','油煞手','油煞新手 → 油煞交接 → 油煞節奏'],['dispatch','合作派遣','派遣起步 → 多單調度 → 全隊交付']];
 const groups=roles.map(([role,title,path])=>{const card=make('article'),titleNode=make('h4',title),progress=make('p'),next=make('p'),list=make('ol'),pin=make('button'),go=make('button');card.dataset.masteryRole=role;pin.type=go.type='button';pin.dataset.masteryPin=role;go.dataset.masteryGo=role;go.textContent='選擇下一課題';card.append(titleNode,make('p',path),progress,list,next,pin,go);cards.append(card);return{role,card,progress,list,next,pin,go};});
 let disposed=false;
 function render(){
  if(disposed)return;const selected=category.value as MasteryCategory,data=mastery.store.snapshot;
  status.textContent=mastery.store.error||mastery.last.message;
  for(const g of groups){const definitions=DAWN_MASTERY_DEFINITIONS.filter(d=>d.role===g.role),awarded=definitions.filter(d=>data.awards.some(a=>a.id===d.id&&a.category===selected&&a.version===d.version)),supported=selected==='practice'||selected==='human'&&g.role==='dispatch';
   g.progress.textContent=`本分類 ${awarded.length}／3 · ${!supported?'資料不足，尚未判定':awarded.length===3?'已完成三個課題':awarded.length?awarded.at(-1)!.title:'尚未取得稱號'}`;
   g.list.replaceChildren();for(const d of definitions){const done=awarded.some(a=>a.id===d.id),item=make('li',`${done?'已完成':'未完成'}：${d.title}。${d.detail}`);item.dataset.masteryBadge=d.id;item.dataset.complete=String(done);g.list.append(item);}
   const pending=definitions.find(d=>!awarded.some(a=>a.id===d.id)),target=definitions.find(d=>d.id===data.pinned)??pending;
   g.next.textContent=selected==='mixed-ai'?'此版本沒有可判定的混合AI來源。':!supported?'方向與油煞目前以本機AI搭檔練習判定。':!pending?'這個分類已完成。':pending.id==='dispatch-team'&&selected==='practice'?'下一課題需要2～4真人合作，請自行切換「真人合作」。':`下一課題：${pending.title}。${pending.detail}`;
   g.pin.disabled=mastery.store.blocked||!target;g.pin.textContent=target&&data.pinned===target.id?'取消釘選課題':'釘選下一課題';g.pin.setAttribute('aria-pressed',String(!!target&&data.pinned===target.id));g.pin.onclick=()=>mastery.store.pin(target&&data.pinned!==target.id?target.id:null);
   g.go.disabled=!supported||!pending||pending.id==='dispatch-team'&&selected==='practice';g.go.onclick=()=>{if(!pending)return;if(g.role==='dispatch')hooks.openRides(selected==='human'?'human':'practice');else hooks.openDual(pending.lesson!,g.role);};
  }
 }
 category.onchange=render;const offStore=mastery.store.subscribe(render),off=mastery.subscribe(render);render();
 return{panel,refresh:render,focus(){heading.focus();},dispose(){if(disposed)return;disposed=true;offStore();off();panel.remove();}};
}
