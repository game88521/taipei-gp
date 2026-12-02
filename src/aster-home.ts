import {ATLAS_MODES} from './atlas-modes';
import {asterModeIntent,asterModePath,type AsterPath} from './aster-ui-models';
import {asterIcon} from './aster-icons';
import './aster-ui.css';
const make=<K extends keyof HTMLElementTagNameMap>(tag:K,text='',id='')=>{const e=document.createElement(tag);e.textContent=text;if(id)e.id=id;return e;};
export interface AsterHomeHooks {
  openCityChallenges(section?:string):Promise<boolean>;
  openPractice?():boolean|Promise<boolean>;
  schoolProgress?():{brake:boolean;slalom:boolean};
}
export function mountAsterHome(_host:HTMLElement,catalog:HTMLDetailsElement,h:AsterHomeHooks,select:(path:AsterPath|null,id?:string)=>void){
  const home=make('section','','aster-home');home.className='aster-home';home.setAttribute('aria-label','選擇遊玩方向');
  home.append(make('h3','今天想怎麼開？'),make('p','選一個方向，再選玩法與設定。搜尋、收藏與最近開啟涵蓋全部玩法。'));
  const paths=make('div');paths.className='aster-paths';
  const pathButtons=new Map<AsterPath,HTMLButtonElement>();
  for(const [path,title,description]of [['city','城市','自由探索、短任務、駕校與離線挑戰'],['race','競速','計時、大獎賽、週末與賽季'],['multiplayer','多人','連線、合作、AI 練習與同機雙人']] as const){const b=make('button','','aster-path-'+path),copy=make('span');b.type='button';b.setAttribute('aria-pressed','false');copy.append(make('strong',title),make('small',description),make('small',`${ATLAS_MODES.filter(m=>asterModePath(m)===path).length} 個入口`));b.append(asterIcon(path),copy);b.onclick=()=>choose(path);pathButtons.set(path,b);paths.append(b);}
  const actions=make('div');actions.className='aster-actions';const all=make('button','瀏覽全部玩法','aster-path-all'),reopen=make('button','新手實作引導','aster-guide-reopen');all.type=reopen.type='button';actions.append(all,reopen);home.append(paths,actions);catalog.before(home);
  function choose(path:AsterPath|null,id?:string){for(const [key,b]of pathButtons)b.setAttribute('aria-pressed',String(key===path));select(path,id);catalog.open=true;if(id)document.getElementById('atlas-launch-'+id)?.focus();else document.getElementById('atlas-mode-search')?.focus();catalog.scrollIntoView({block:'nearest'});}
  all.onclick=()=>choose(null);
  const guide=make('section','','aster-guide');guide.className='aster-guide';guide.setAttribute('aria-labelledby','aster-guide-title');guide.append(make('h3','先用兩個實作目標認識操作','aster-guide-title'));
  const progress=make('ol'),brake=make('li'),steer=make('li'),pick=make('li','選城市、競速或多人，查看玩法設定');progress.append(brake,steer,pick);
  const guideActions=make('div');guideActions.className='aster-actions';const brakeStart=make('button','練習煞停','aster-guide-brake'),steerStart=make('button','練習轉向','aster-guide-slalom'),practice=make('button','開啟賽道路段練習','aster-guide-practice'),skip=make('button','略過引導','aster-guide-skip');for(const b of[brakeStart,steerStart,practice,skip])b.type='button';brakeStart.prepend(asterIcon('school'));practice.prepend(asterIcon('practice'));guideActions.append(brakeStart,steerStart,practice,skip);
  const status=make('p','','aster-guide-status');status.setAttribute('role','status');guide.append(progress,make('p','先加速，再在指定區域煞停；接著轉向穿過四道門。按下練習才會進入互動駕校，可隨時離開。'),guideActions,status);home.after(guide);
  let pending=false,sequence=0;try{const saved=JSON.parse(localStorage.getItem('taipei-gp-v2')??'null');guide.hidden=sessionStorage.getItem('taipei-gp-aster-guide-dismissed-v1')==='1'||saved?.tutDone===true;}catch{}
  function refresh(){const p=h.schoolProgress?.()??{brake:false,slalom:false};brake.textContent=`${p.brake?'已完成':'目標 1'}：加速後，在綠色區域煞停`;steer.textContent=`${p.slalom?'已完成':'目標 2'}：轉向通過四道門`;brake.setAttribute('aria-current',!p.brake?'step':'false');steer.setAttribute('aria-current',p.brake&&!p.slalom?'step':'false');pick.setAttribute('aria-current',p.brake&&p.slalom?'step':'false');}
  function dismiss(){sequence++;guide.hidden=true;try{sessionStorage.setItem('taipei-gp-aster-guide-dismissed-v1','1');}catch{}reopen.focus();}
  skip.onclick=dismiss;reopen.onclick=()=>{guide.hidden=false;refresh();guide.scrollIntoView({block:'nearest'});brakeStart.focus();};
  async function school(id:'brake'|'slalom'){if(pending)return;pending=true;const token=++sequence;brakeStart.disabled=steerStart.disabled=skip.disabled=true;status.textContent='正在準備互動駕校…';try{if(!await h.openCityChallenges('horizon-school-entry')){if(token===sequence)status.textContent='目前無法開啟駕校；城市玩法可回台北後再試。';return;}if(token!==sequence||document.hidden)return;const b=document.getElementById('school-open-'+id) as HTMLButtonElement|null;if(!b||!b.getClientRects().length){status.textContent='已開啟駕校選課，請選擇練習目標。';return;}b.click();status.textContent='已進入實作；駕校依真實操作判定通過，返回後會更新目標。';}catch{if(token===sequence)status.textContent='駕校未能開啟，請重試。';}finally{pending=false;brakeStart.disabled=steerStart.disabled=skip.disabled=false;}}
  brakeStart.onclick=()=>void school('brake');steerStart.onclick=()=>void school('slalom');practice.onclick=async()=>{if(!h.openPractice){choose('race','tt');return;}try{if(!await h.openPractice())status.textContent='目前無法開啟路段練習，請先返回選單。';}catch{status.textContent='路段練習未能開啟，請重試。';}};
  const observe=new MutationObserver(refresh),records=document.getElementById('school-records');if(records)observe.observe(records,{childList:true,characterData:true,subtree:true});refresh();
  const intent=asterModeIntent(location.href,ATLAS_MODES.map(m=>m.id));if(intent){const m=ATLAS_MODES.find(m=>m.id===intent)!;choose(asterModePath(m),intent);}
  addEventListener('pagehide',()=>{sequence++;observe.disconnect();},{once:true});
  return{choose,refresh};
}

/** Existing result panels gain settings links. Only the explicit next-race action invokes an existing button. */
export function mountAsterNextSteps(h:Pick<AsterHomeHooks,'openPractice'>){
  for(const id of ['results']){const target=document.querySelector<HTMLElement>(`#${id} > .card`);if(!target||target.querySelector('.aster-next'))continue;const box=make('section');box.className='aster-next';box.append(make('h3','接下來練什麼？'));const row=make('div');row.className='aster-actions';
    if(id==='results'&&h.openPractice){const b=make('button','練習剛才的賽道路段','aster-result-practice');b.type='button';b.prepend(asterIcon('practice'));b.onclick=()=>void h.openPractice?.();row.append(b);}
    const next=make('button','選擇下一場玩法');next.type='button';next.prepend(asterIcon('race'));next.onclick=()=>{document.getElementById('btn-menu')?.click();document.getElementById('aster-path-race')?.click();};row.append(next);box.append(row);target.append(box);
  }
}
