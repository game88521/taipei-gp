import './atlas-platform.css';
import {ATLAS_MODES,ATLAS_MODE_KEY,parseModePreferences,findAtlasModes,atlasBudgetLabel,type AtlasModePreferences,type AtlasModePlanning} from './atlas-modes';
import {beaconModeHref,launchBeaconMode,cancelBeaconModeLaunch} from './beacon-mode-launch';
import {appendOrbitModeCard} from './orbit-mode-cards';
import {mountAsterHome,mountAsterNextSteps,type AsterHomeHooks} from './aster-home';
import {asterModePath,type AsterPath} from './aster-ui-models';
import {asterIcon} from './aster-icons';
import {cedarModeHref,cedarModePeopleIntent,cedarModePlayersLabel,cedarMixedSelection} from './cedar-mode-entry';
import {dawnOfflineLedger,dawnOfflinePack,watchDawnOffline,openDawnOfflineTools} from './dawn-offline-status';
import {orbitModeInfo} from './orbit-ui-models';
import {dawnKeyed,dawnText,preserveDawnInteraction} from './dawn-keyed-ui';
import './dawn-ui.css';
export interface AtlasPlatformHooks extends AsterHomeHooks {flush():boolean;parseMain(text:string):{ok:boolean;dropped?:string[]};beginRestore():{finish(success:boolean,rollbackComplete:boolean):void}|null}
const make=<K extends keyof HTMLElementTagNameMap>(tag:K,text='',id='')=>{const e=document.createElement(tag);e.textContent=text;if(id)e.id=id;return e;};
export function mountAtlasPlatform(h:AtlasPlatformHooks) {
  const host=document.querySelector('[data-pane="play"] .m-modes');if(!host)return;
  const box=make('details','','atlas-modes');box.className='feature-card atlas-tools';const summary=make('summary','玩法搜尋・收藏・最近遊玩');box.append(summary);
  const query=make('input','','atlas-mode-search');query.type='search';query.maxLength=100;query.placeholder='搜尋玩法或控制裝置';query.setAttribute('aria-label','搜尋所有玩法');
  const group=make('select','','atlas-mode-filter');group.setAttribute('aria-label','玩法分類');for(const[value,label]of[['all','全部玩法'],['solo','單人'],['online','線上對戰'],['coop','合作'],['local','同機'],['favorites','我的收藏'],['recent','最近開啟']]){const o=make('option',label);o.value=value;group.append(o);}
  const people=make('select','','atlas-mode-players');people.setAttribute('aria-label','一起遊玩的人數');for(const[value,label]of[['','不限人數'],['1','1人'],['2','2人'],['3','3人'],['4','4人']]){const o=make('option',label);o.value=value;people.append(o);}
  const minutes=make('select','','atlas-mode-minutes');minutes.setAttribute('aria-label','可用遊玩時間');for(const[value,label]of[['','不限時間'],['5','約5分鐘'],['15','約15分鐘'],['30','約30分鐘'],['60','約60分鐘']]){const o=make('option',label);o.value=value;minutes.append(o);}
  const offline=make('select','','dawn-mode-offline');offline.setAttribute('aria-label','離線支援與本機準備');for(const[value,label]of[['all','不限離線狀態'],['supported','支援離線'],['verified','本版已驗證（本頁）']]){const option=make('option',label);option.value=value;offline.append(option);}const offlineCheck=make('button','檢查本版離線包','dawn-mode-check-offline');offlineCheck.type='button';offlineCheck.onclick=()=>openDawnOfflineTools(null,true);
  const reset=make('button','清除篩選','atlas-mode-reset');reset.type='button';const planning=():AtlasModePlanning=>({players:people.value?Number(people.value):null,minutes:minutes.value?Number(minutes.value):null,includeMixed:true});
  const cancel=make('button','取消開啟','atlas-mode-cancel');cancel.type='button';cancel.hidden=true;
  const bar=make('div');bar.className='atlas-row';bar.append(query,group,people,minutes,offline,reset,offlineCheck);const note=make('p','先選人數與可用時間；符合時間規劃的玩法優先顯示。時間是規劃估計，會受準備、路線及房規影響；未知時長不當作已符合。','atlas-mode-planning-note');note.className='atlas-planning-note';const status=make('p','','atlas-mode-status');status.setAttribute('role','status');const list=make('div','','atlas-mode-list');box.append(bar,note,status,cancel,list);host.before(box);
  let prefs:AtlasModePreferences={v:1,favorites:[],recent:[]},blocked=false,opening=false,forwarding:Element|null=null,expectedRaw:string|null=null,path:AsterPath|null=null;
  const modeRows=new Map<string,HTMLDivElement>();
  try{expectedRaw=localStorage.getItem(ATLAS_MODE_KEY);if(expectedRaw!==null){const p=parseModePreferences(JSON.parse(expectedRaw));if(!p)throw Error();prefs=p;}}catch{blocked=true;}
  const persist=()=>{if(blocked)return;try{if(localStorage.getItem(ATLAS_MODE_KEY)!==expectedRaw){blocked=true;return;}const raw=JSON.stringify(prefs);localStorage.setItem(ATLAS_MODE_KEY,raw);expectedRaw=raw;}catch{blocked=true;}};
  const remember=(id:string)=>{prefs.recent=[id,...prefs.recent.filter(old=>old!==id)].slice(0,8);persist();render();};
  cancel.onclick=()=>{if(forwarding instanceof HTMLElement)cancelBeaconModeLaunch(forwarding);};
  function render(){const plan=planning(),rows=findAtlasModes(query.value,group.value,prefs,plan).filter(m=>(!path||asterModePath(m)===path)&&(offline.value==='all'||orbitModeInfo(m).service!=='service'&&(offline.value==='supported'||dawnOfflineLedger.get(dawnOfflinePack(m.id)??'').state==='verified')));dawnText(status,`${path?({city:'城市',race:'競速',multiplayer:'多人'})[path]+'・':''}${rows.length}種玩法${people.value?'符合'+people.value+'人條件':''}${minutes.value?'；時間規劃約'+minutes.value+'分鐘，實際依設定':''}${group.value==='recent'?'；依最近開啟順序':''}${blocked?'；收藏暫留本頁，原資料未覆寫。':''}`);
    dawnKeyed(list,rows,m=>m.id,modeRows,m=>{const row=make('div');row.className='atlas-mode-row';const launch=make('button','','atlas-launch-'+m.id);launch.type='button';launch.className='atlas-launch';const copy=appendOrbitModeCard(launch,m);
    const modeInfo=make('small');modeInfo.className='atlas-mode-info';copy.append(modeInfo);
    launch.onclick=async()=>{
      if(opening)return;
      const target=document.getElementById(m.target) as HTMLButtonElement|HTMLAnchorElement|null;
      if(!target||target instanceof HTMLButtonElement&&target.disabled){status.textContent='這個模式還在準備，請稍後重試。';return;}
      if(m.cityOnly&&target.hidden){const back=make('a','回台北選擇此玩法','atlas-mode-city-link');back.href=cedarModeHref(m,planning().players);status.replaceChildren(document.createTextNode('此玩法需回台北。'),back);return;}
      if(m.target==='btn-city-challenges'){opening=true;launch.disabled=true;status.textContent='正在準備城市玩法…';try{forwarding=target;let pending:Promise<boolean>;try{pending=h.openCityChallenges(m.section);}finally{forwarding=null;}if(await pending)remember(m.id);else status.textContent='這次沒有開啟玩法，請稍後重試。';}catch{status.textContent='城市玩法載入失敗，請稍後重試。';}finally{opening=false;for(const button of list.querySelectorAll<HTMLButtonElement>('.atlas-launch'))button.disabled=false;}return;}
      const href=beaconModeHref(m,location.href);if(href){remember(m.id);location.assign(href);return;}
      opening=true;for(const button of list.querySelectorAll<HTMLButtonElement>('.atlas-launch'))button.disabled=true;status.textContent='正在開啟玩法設定…';forwarding=target;cancel.hidden=m.target!=='btn-nexus-workshop';
      try{if(await launchBeaconMode(m,target,cedarMixedSelection(m,planning().players)))remember(m.id);else status.textContent='這次沒有開啟玩法，未加入最近開啟。可返回後再試。';}catch{status.textContent='玩法設定未能開啟，未加入最近開啟。';}finally{forwarding=null;opening=false;cancel.hidden=true;for(const button of list.querySelectorAll<HTMLButtonElement>('.atlas-launch'))button.disabled=false;}
    };
    const pack=dawnOfflinePack(m.id);
    if(orbitModeInfo(m).service!=='service'){const badge=make('small');badge.className='dawn-offline-status';copy.append(badge);}
    const budget=make('small');budget.className='atlas-mode-budget';launch.append(budget);
    const favorite=make('button','','atlas-favorite-'+m.id);favorite.append(asterIcon('star'));favorite.type='button';favorite.onclick=()=>{prefs.favorites=prefs.favorites.includes(m.id)?prefs.favorites.filter(id=>id!==m.id):[...prefs.favorites,m.id];persist();render();favorite.focus();};const link=make('a','玩法連結');link.className='aster-mode-link';link.setAttribute('aria-label',`${m.name}的玩法連結（開啟選擇，不會起跑）`);row.append(launch,favorite,link);if(pack){const prepare=make('button','查看此玩法離線準備');prepare.type='button';prepare.className='dawn-offline-action';prepare.onclick=()=>openDawnOfflineTools(pack);row.append(prepare);}return row;
    },(row,m)=>{
      const launch=row.querySelector<HTMLButtonElement>('.atlas-launch')!;
      launch.disabled=opening;
      dawnText(launch.querySelector<HTMLElement>('.atlas-mode-info')!,`${cedarModePlayersLabel(m,plan.players)} · ${m.duration} · ${m.devices}`);
      const budget=launch.querySelector<HTMLElement>('.atlas-mode-budget')!,budgetLabel=atlasBudgetLabel(m,plan);
      budget.hidden=!budgetLabel;dawnText(budget,budgetLabel??'');
      const badge=launch.querySelector<HTMLElement>('.dawn-offline-status');
      if(badge){const pack=dawnOfflinePack(m.id),proof=pack?dawnOfflineLedger.get(pack):null;badge.dataset.ready=String(proof?.state==='verified');dawnText(badge,proof?.state==='verified'?`本機：本版 ${proof.version} 已完整驗證（本頁最近檢查）`:proof?.state==='missing'?'本機：本版離線包尚未完整':'本機：尚未驗證；支援離線不代表資源已準備');}
      const favorite=row.querySelector<HTMLButtonElement>('button[id^="atlas-favorite-"]')!,saved=prefs.favorites.includes(m.id);
      favorite.setAttribute('aria-label',`${saved?'取消收藏':'收藏'}${m.name}`);favorite.setAttribute('aria-pressed',String(saved));
      row.querySelector<HTMLAnchorElement>('.aster-mode-link')!.href=cedarModeHref(m,plan.players);
    });
  }
  const clearPath=()=>{path=null;for(const button of document.querySelectorAll('#aster-home .aster-paths button'))button.setAttribute('aria-pressed','false');};query.oninput=()=>{clearPath();render();};group.onchange=()=>{clearPath();render();};people.onchange=minutes.onchange=render;offline.onchange=()=>{void dawnOfflineLedger.check();render();};reset.onclick=()=>{query.value='';group.value='all';people.value=minutes.value='';offline.value='all';clearPath();render();query.focus();};render();
  const stopOffline=watchDawnOffline(()=>{const restore=preserveDawnInteraction(box);render();restore(offline);});addEventListener('pagehide',stopOffline,{once:true});
  mountAsterHome(host as HTMLElement,box,h,(next,id)=>{path=next;query.value='';group.value='all';people.value=minutes.value='';if(id){const mode=ATLAS_MODES.find(m=>m.id===id),count=mode?cedarModePeopleIntent(location.href,mode):null;if(count!==null)people.value=String(count);}render();if(id)document.getElementById('atlas-launch-'+id)?.setAttribute('data-aster-intent','true');});mountAsterNextSteps(h);
  const legacy=make('details','','aster-legacy');legacy.className='aster-legacy';legacy.append(make('summary','原始快捷入口'));host.before(legacy);legacy.append(host);
  const onClick=(e:Event)=>{const target=e.target instanceof Element?e.target.closest('button,a'):null;if(!target||box.contains(target)||target===forwarding)return;const m=ATLAS_MODES.find(m=>m.target===target.id);if(m)remember(m.id);};document.addEventListener('click',onClick);
  const backup=make('details','','atlas-backup-tools');backup.className='feature-card atlas-tools';backup.append(make('summary','全模式整包備份與還原'));const load=make('button','開啟整包備份工具','atlas-backup-open');load.type='button';const body=make('div','','atlas-backup-body');backup.append(load,body);document.getElementById('bk-save')?.closest('section')?.append(backup);
  load.onclick=async()=>{load.disabled=true;try{const m=await import('./atlas-backup-ui');m.mountAtlasBackup(body,h);load.remove();}catch{load.disabled=false;load.textContent='載入失敗，按此重試';}};
  const cloud=make('details','','lantern-cloud-tools');cloud.className='feature-card atlas-tools';cloud.append(make('summary','跨裝置雲端存檔'));const cloudOpen=make('button','開啟個人同步帳戶','lantern-cloud-open');cloudOpen.type='button';const cloudHost=make('div','','lantern-cloud-body');cloud.append(cloudOpen,cloudHost);backup.after(cloud);
  cloudOpen.onclick=async()=>{cloudOpen.disabled=true;try{const m=await import('./lantern-cloud-ui');m.mountLanternCloud(cloudHost,h,async(value,current=()=>true)=>{if(!current())return;const b=await import('./atlas-backup-ui');if(!current())return;await b.previewAtlasCloudBackup(body,h,value,current);if(!current())return;load.remove();backup.open=true;body.scrollIntoView({block:'start'});});cloudOpen.remove();}catch{cloudOpen.disabled=false;cloudOpen.textContent='載入失敗，按此重試';}};
  const weekly=make('details','','lantern-weekly-tools');weekly.className='feature-card atlas-tools';weekly.append(make('summary','每週好友異步盃'));const weeklyOpen=make('button','開啟本週好友盃','lantern-weekly-open');weeklyOpen.type='button';const weeklyHost=make('div','','lantern-weekly-body');weekly.append(weeklyOpen,weeklyHost);box.after(weekly);
  weeklyOpen.onclick=async()=>{weeklyOpen.disabled=true;try{const m=await import('./lantern-weekly-ui');m.mountLanternWeekly(weeklyHost,()=>{cloud.open=true;cloudOpen.click();cloud.scrollIntoView({block:'start'});});weeklyOpen.remove();}catch{weeklyOpen.disabled=false;weeklyOpen.textContent='載入失敗，按此重試';}};
  const weeklyLaunch=make('button','每週好友異步盃','btn-lantern-weekly');weeklyLaunch.type='button';weeklyLaunch.className='ghost-btn';weeklyLaunch.onclick=()=>{weekly.open=true;if(!weeklyHost.childElementCount)weeklyOpen.click();weekly.scrollIntoView({block:'start'});};host.append(weeklyLaunch);
  addEventListener('pagehide',()=>document.removeEventListener('click',onClick),{once:true});
}
