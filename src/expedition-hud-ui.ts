import {HudLayoutStore,clampHudPosition,type HudProfile,type HudWidget,type HudPosition} from './expedition-hud';
import './expedition-platform.css';
import {mountPrismHudFocus} from './prism-hud-focus';
type Target={id:HudWidget;label:string;element:HTMLElement};
export function mountExpeditionHud(host:HTMLElement,scope:'main'|'multiplayer',definitions:{id:HudWidget;label:string;selector:string}[]){
 const focusMode=mountPrismHudFocus(host,scope);
 let storage:Storage|null=null;try{storage=localStorage;}catch{}
 const store=new HudLayoutStore(storage),targets:Target[]=definitions.flatMap(d=>{const element=document.querySelector<HTMLElement>(d.selector);return element?[{...d,element}]:[];});
 const movedProperties=['position','left','top','right','bottom','transform','translate','margin','max-width','max-height'] as const;
 const original=new Map(targets.map(t=>[t.id,movedProperties.map(key=>[key,t.element.style.getPropertyValue(key),t.element.style.getPropertyPriority(key)])]));
 const profiles=()=>`${scope}-${matchMedia('(pointer:coarse)').matches||innerWidth<700?'mobile':'desktop'}` as HudProfile;
 const box=document.createElement('details');box.className='expedition-settings';box.id=`expedition-hud-${scope}`;
 const summary=document.createElement('summary');summary.textContent='自訂 HUD 版面';const launch=document.createElement('button');launch.type='button';launch.id=`expedition-hud-edit-${scope}`;launch.textContent='編輯目前裝置版面';
 const hint=document.createElement('p');box.append(summary,launch,hint);host.append(box);
 const editor=document.createElement('section');editor.className='expedition-hud-editor';editor.hidden=true;editor.setAttribute('role','dialog');editor.setAttribute('aria-modal','true');editor.setAttribute('aria-label','HUD版面編輯');editor.tabIndex=-1;
 const card=document.createElement('div'),title=document.createElement('h2');title.textContent='HUD 版面：拖曳或使用方向鍵';
 const note=document.createElement('p');note.textContent='手機與桌機分開保存。此處是位置預覽，儲存後套用至實際 HUD；不更動觸控方向與踏板。';
 const preview=document.createElement('div');preview.className='expedition-hud-preview';preview.id=`expedition-hud-preview-${scope}`;
 const picker=document.createElement('select');picker.setAttribute('aria-label','選擇HUD元件');
 const sliders=document.createElement('div');sliders.className='expedition-hud-sliders';
 const x=document.createElement('input'),y=document.createElement('input');for(const [input,label]of [[x,'水平位置'],[y,'垂直位置']] as const){input.type='range';input.min='0';input.max='100';input.step='1';input.setAttribute('aria-label',label);const l=document.createElement('label');l.append(label,input);sliders.append(l);}
 const save=document.createElement('button'),cancel=document.createElement('button'),reset=document.createElement('button');save.textContent='儲存版面';save.id=`expedition-hud-save-${scope}`;cancel.textContent='取消';reset.textContent='重置本裝置版面';reset.id=`expedition-hud-reset-${scope}`;save.type=cancel.type=reset.type='button';
 const status=document.createElement('p');status.setAttribute('role','status');card.append(title,note,preview,picker,sliders,save,cancel,reset,status);editor.append(card);document.body.append(editor);
 let draft:Partial<Record<HudWidget,HudPosition>>={},profile=profiles(),selected=targets[0]?.id??'speed',focus:HTMLElement|null=null,drag:{id:HudWidget;dx:number;dy:number;pointer:number}|null=null,scheduled=false;
 function restore(t:Target){for(const[key,value,priority]of original.get(t.id)??[]){if(value)t.element.style.setProperty(key,value,priority);else t.element.style.removeProperty(key);}}
 function apply(){const positions=store.value.profiles[profiles()]??{};for(const t of targets){const p=positions[t.id];if(!p){if(t.element.dataset.expeditionLayout){restore(t);delete t.element.dataset.expeditionLayout;}continue;}const e=t.element;e.dataset.expeditionLayout='1';const w=Math.min(innerWidth-16,e.offsetWidth||120),h=Math.min(innerHeight-16,e.offsetHeight||60),at=clampHudPosition(p,innerWidth,innerHeight,w,h);Object.assign(e.style,{position:'fixed',left:`${at.left}px`,top:`${at.top}px`,right:'auto',bottom:'auto',transform:'none',translate:'none',margin:'0',maxWidth:'calc(100vw - 16px)',maxHeight:'calc(100dvh - 16px)'});}hint.textContent=`${profiles().endsWith('mobile')?'手機':'桌機'}獨立版面${store.blocked?'；儲存不可用或原資料格式無效，變更僅留本頁，原文未覆寫。':''}`;}
 function queue(){if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;apply();});}
 const observer=new ResizeObserver(queue);for(const t of targets)observer.observe(t.element);
 function point(id:HudWidget){return draft[id]??{x:.05,y:.05};}
 function tokens(){for(const token of preview.querySelectorAll<HTMLButtonElement>('[data-widget]')){const p=point(token.dataset.widget as HudWidget),pos=clampHudPosition(p,preview.clientWidth,preview.clientHeight,token.offsetWidth,token.offsetHeight);token.style.left=`${pos.left}px`;token.style.top=`${pos.top}px`;token.setAttribute('aria-pressed',String(token.dataset.widget===selected));}const p=point(selected);x.value=String(Math.round(p.x*100));y.value=String(Math.round(p.y*100));picker.value=selected;}
 function choose(id:HudWidget){selected=id;tokens();}
 function edit(){focus=document.activeElement as HTMLElement;profile=profiles();draft=structuredClone(store.value.profiles[profile]??{});preview.replaceChildren();picker.replaceChildren();preview.style.aspectRatio=String(Math.max(.6,Math.min(2.6,innerWidth/innerHeight)));for(const [i,t]of targets.entries()){if(!draft[t.id]){const r=t.element.getBoundingClientRect();draft[t.id]=r.width>0&&r.height>0?{x:Math.max(0,Math.min(1,r.left/innerWidth)),y:Math.max(0,Math.min(1,r.top/innerHeight))}:{x:.03+(i%3)*.3,y:.1+Math.floor(i/3)*.4};}const option=document.createElement('option');option.value=t.id;option.textContent=t.label;picker.append(option);const token=document.createElement('button');token.type='button';token.className='expedition-hud-token';token.dataset.widget=t.id;token.textContent=t.label;token.onclick=()=>choose(t.id);token.addEventListener('keydown',e=>{const delta=e.shiftKey?.05:.01;let p=point(t.id);if(e.key==='ArrowLeft')p={...p,x:p.x-delta};else if(e.key==='ArrowRight')p={...p,x:p.x+delta};else if(e.key==='ArrowUp')p={...p,y:p.y-delta};else if(e.key==='ArrowDown')p={...p,y:p.y+delta};else return;e.preventDefault();e.stopPropagation();draft[t.id]={x:Math.max(0,Math.min(1,p.x)),y:Math.max(0,Math.min(1,p.y))};choose(t.id);});preview.append(token);}editor.hidden=false;status.textContent='';tokens();editor.focus();}
 function close(){editor.hidden=true;drag=null;focus?.focus();}
 launch.onclick=edit;picker.onchange=()=>choose(picker.value as HudWidget);
 x.oninput=y.oninput=()=>{draft[selected]={x:Number(x.value)/100,y:Number(y.value)/100};tokens();};
 preview.addEventListener('pointerdown',e=>{const token=(e.target as HTMLElement).closest<HTMLElement>('[data-widget]');if(!token)return;e.preventDefault();const r=token.getBoundingClientRect();selected=token.dataset.widget as HudWidget;drag={id:selected,dx:e.clientX-r.left,dy:e.clientY-r.top,pointer:e.pointerId};preview.setPointerCapture(e.pointerId);tokens();});
 preview.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.pointer)return;const r=preview.getBoundingClientRect();draft[drag.id]={x:Math.max(0,Math.min(1,(e.clientX-r.left-drag.dx)/r.width)),y:Math.max(0,Math.min(1,(e.clientY-r.top-drag.dy)/r.height))};tokens();});
 const release=()=>{drag=null;};preview.addEventListener('pointerup',release);preview.addEventListener('pointercancel',release);
 save.onclick=()=>{store.save(profile,draft);apply();close();};cancel.onclick=close;reset.onclick=()=>{draft={};preview.querySelectorAll<HTMLElement>('[data-widget]').forEach((t,i)=>{t.style.left=`${8+(i%3)*120}px`;t.style.top=`${8+Math.floor(i/3)*60}px`;});status.textContent='已選擇原版位置，按儲存套用。';};
 editor.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();}else if(e.key==='Tab'){const all=[...editor.querySelectorAll<HTMLElement>('button,input,select')].filter(e=>e.getClientRects().length),first=all[0],last=all.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}}});
 addEventListener('resize',queue);apply();
 return {store,box,editor,apply,focus:focusMode,dispose(){focusMode.dispose();observer.disconnect();removeEventListener('resize',queue);for(const t of targets)if(t.element.dataset.expeditionLayout){restore(t);delete t.element.dataset.expeditionLayout;}box.remove();editor.remove();}};
}
