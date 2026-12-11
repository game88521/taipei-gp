import {DawnGamesClient} from './dawn-games-client';
import {createDawnGraphics} from './dawn-games-graphics';
import {DAWN_TITLES,dawnGameView,sampleDawnBallReplay} from './dawn-games-presentation';
import {DAWN_HIDE_RULES,type DawnHideState} from '../shared/dawn-hide';
import {DAWN_PUZZLE_RULES} from '../shared/dawn-puzzle';
import {DAWN_BALL_RULES,parseDawnBallReplay,type DawnBallReplay} from '../shared/dawn-ball';
import type {DawnMode,DawnArena} from '../shared/dawn-games';
import type {DawnAnyRoom} from './dawn-games-client';
import {asterGamesEndpoint} from './aster-games-client';
import {mountAsterReleaseGuard} from './aster-games-release';
import {cedarPanel,cedarElement as el,cedarButton as button,type CedarCityUiOptions} from './cedar-city-ui';
import './dawn-games.css';
export interface DawnGamesUiOptions extends CedarCityUiOptions{isolate?(active:boolean,arena?:DawnArena):void}
export function mountDawnGame(o:DawnGamesUiOptions,mode:DawnMode){
 const prefix='dawn-'+mode,panel=cedarPanel(o,prefix,DAWN_TITLES[mode],mode==='hide'?DAWN_HIDE_RULES:mode==='puzzle'?DAWN_PUZZLE_RULES:DAWN_BALL_RULES,prefix as 'dawn-hide'|'dawn-puzzle'|'dawn-ball'),graphics=createDawnGraphics(o,mode),guard=mountAsterReleaseGuard(()=>o.controlsReleased?.()??true);
 let entered=false,busy=false,disposed=false,generation=0,lastPhase='',lastRender=-Infinity,entryError='',replay:DawnBallReplay|null=null,replayAt=0,replayPlaying=false,replayFollow=0,standaloneReplay=false;
 let preparedLobbyFrame: string | null = null, drawnLobbyFrame: string | null = null;
 const loadingBox=el('section'),loadingText=el('p','正在準備玩法…'),cancelLoading=button(prefix+'-cancel-loading','取消載入並返回',stop);loadingBox.className='dawn-load-controls';loadingBox.setAttribute('role','status');loadingBox.hidden=true;loadingBox.append(loadingText,cancelLoading);document.body.append(loadingBox);
 const base=o.endpoint??asterGamesEndpoint(import.meta.env.VITE_MULTIPLAYER_URL??'',location),url=base?new URL(base):null;if(url&&!o.endpoint)url.pathname='/'+prefix;const client=url?new DawnGamesClient(mode,url.href,render):null;
 const name=el('input','',prefix+'-name'),code=el('input','',prefix+'-code'),seats=el('select','',prefix+'-seats');name.value='新手車手';name.maxLength=20;code.maxLength=6;code.autocapitalize='characters';for(const n of[2,4]){const option=el('option',n===2?'2人 · 1對1':'4人 · 2對2');option.value=String(n);seats.append(option);}for(const[text,input]of[['暱稱',name],['六碼房間碼',code]] as const){const label=el('label',text);label.append(input);panel.body.append(label);}const seatsLabel=el('label','車球人數 ');seatsLabel.append(seats);seatsLabel.hidden=mode!=='ball';panel.body.append(seatsLabel);
 const role=el('section'),roleTitle=el('h2'),goal=el('p'),detail=el('p','',prefix+'-detail'),roster=el('ul','',prefix+'-roster');role.className='dawn-role-card';roleTitle.tabIndex=-1;roster.className='dawn-roster';role.append(roleTitle,goal);panel.body.append(role,detail,roster);
 const create=button(prefix+'-create','建立房間',()=>void enter('create')),join=button(prefix+'-join','加入房間',()=>void enter('join')),resume=button(prefix+'-resume','原15秒內續接',()=>void enter('resume')),ready=button(prefix+'-ready','放開並準備',()=>release(()=>client?.command('ready',{ready:!client.self?.ready}))),start=button(prefix+'-start','房主開始',()=>client?.command('start')),confirm=button(prefix+'-confirm','放開並確認角色',()=>release(()=>client?.command('confirm'))),again=button(prefix+'-again','原隊員再開一場',()=>client?.command('again')),clue=button(prefix+'-clue','使用一次區域線索',()=>client?.command('clue')),reset=button(prefix+'-reset','放開並重置本小關',()=>release(()=>client?.command('reset'))),leave=button(prefix+'-leave','離房並還車',stop);panel.actions.prepend(create,join,resume,ready,start,confirm,again,clue,reset,leave);
 const replayBox=el('section'),replayStatus=el('p'),replayTimeline=el('input','',prefix+'-replay-position'),replayActor=el('select','',prefix+'-replay-actor');replayBox.className='dawn-replay-controls';replayTimeline.type='range';replayTimeline.min='0';replayTimeline.max='0';replayTimeline.step='100';replayTimeline.setAttribute('aria-label','匿名車球回放時間');replayActor.setAttribute('aria-label','匿名回放跟車');const download=button(prefix+'-download','下載匿名本場記錄',()=>void fetchReplay(false)),viewReplay=button(prefix+'-replay','觀看本場匿名復盤',()=>void fetchReplay(true)),replayToggle=button(prefix+'-replay-toggle','播放',()=>{replayPlaying=!replayPlaying;renderReplay();}),replayExit=button(prefix+'-replay-exit','關閉復盤',()=>{if(standaloneReplay){stop();return;}replay=null;replayPlaying=false;render();open();});panel.actions.prepend(viewReplay,download);replayBox.append(replayStatus,replayTimeline,replayActor,replayToggle,replayExit);replayBox.hidden=true;document.body.append(replayBox);replayTimeline.oninput=()=>{replayAt=Number(replayTimeline.value);replayPlaying=false;renderReplay();};replayActor.onchange=()=>{replayFollow=Number(replayActor.value);};
 function open(){if(disposed||!o.isCity||!entered&&!o.canEnter()){o.notify('請先結束目前玩法');return false;}guard.reset();client?.release();panel.show();render();return true;}panel.launch.onclick=open;panel.hudOpen.onclick=open;panel.dismiss.onclick=()=>busy?false:panel.close();
 function release(fn:()=>void){if(!guard.ready()){panel.status.textContent='請放開按鍵、觸控、手把及傾斜操控，回中至少0.7秒。';return;}client?.release();fn();render();}
 function lobbyFrameKey(room: DawnAnyRoom | null | undefined) {
  if (mode !== 'ball' || !entered || busy || room?.phase !== 'lobby') return null;
  return room.runId + ':' + room.actors.map(actor => actor.slot).sort().join(',');
 }
 function needsLobbyFrame(room: DawnAnyRoom | null | undefined) {
  return mode === 'ball' && room?.phase === 'lobby' && (busy || lobbyFrameKey(room) !== drawnLobbyFrame);
 }
 function lobbyFrameDrawn() {
  if (preparedLobbyFrame === null || drawnLobbyFrame === preparedLobbyFrame || document.hidden) return;
  drawnLobbyFrame = preparedLobbyFrame;
  render();
 }
 async function enter(kind:'create'|'join'|'resume'){if(disposed||busy||!client||client.status==='connected'&&client.room||!entered&&!o.canEnter())return;busy=true;entryError='';const ticket=++generation,current=()=>!disposed&&ticket===generation;render();try{if(o.prepare&&!await o.prepare())throw Error('場景尚未就緒');if(!current())return;if(kind==='resume')await client.resume();else await client.enter(kind,name.value.trim(),code.value.trim().toUpperCase(),Number(seats.value)===4?4:2);if(!current())return;const r=client.room,p=r?.actors.find(a=>a.slot===r.viewerSlot)?.pose;if(!r||!p)throw Error('找不到自己的權威車輛');if(!entered){entered=true;if(mode==='ball')o.isolate?.(true,r.arena);if(!await o.enter({x:p.x,y:p.y,z:p.z,h:p.h},current))throw Error('借車未完成');}if(!current())return;o.configure?.('sedan','dry');guard.reset();}catch(error){if(current()){const message=client.message||(error instanceof Error?error.message:String(error));if(kind!=='resume')stop();entryError=message;open();}}finally{if(current()){busy=false;render();}}}
 function render(){if(disposed)return;loadingBox.hidden=!busy;const r=client?.room,p=client?.self,connected=client?.status==='connected',fresh=!!client?.fresh,host=r?.hostId===p?.id,finished=r?.phase==='finished';panel.hud.dataset.dawnHudActive=String(entered&&!!r);for(const input of[name,code,seats])input.disabled=busy||entered;create.hidden=join.hidden=!!r;create.disabled=join.disabled=busy||!client;resume.hidden=!!r&&connected;resume.disabled=busy||!client?.resumable;leave.hidden=!entered&&!busy;panel.dismiss.disabled=busy;ready.hidden=r?.phase!=='lobby'||!!replay;ready.disabled=!connected||!fresh;ready.textContent=p?.ready?'取消準備':'放開並準備';start.hidden=!host||r?.phase!=='lobby'||!!replay;start.disabled=!r||!connected||!fresh||r.players.length!==r.capacity||r.players.some(p=>!p.connected||!p.ready);confirm.hidden=!r||!['paused','intermission'].includes(r.phase);confirm.disabled=!connected||!!p?.confirmed;again.hidden=!finished||!host||!!replay;again.disabled=!connected||!!r?.players.some(p=>!p.connected);clue.hidden=mode!=='hide'||r?.phase!=='running'||p?.role!=='seeker';const hide=r?.mode==='hide'?r.data as DawnHideState:null;clue.disabled=!connected||!hide||hide.stage!=='search'||hide.cluesLeft===0||hide.clueReadyAt>(client?.serverNow()??0);reset.hidden=mode!=='puzzle'||!host||!r||r.phase!=='running';reset.disabled=!connected||!!r?.players.some(p=>!p.connected);viewReplay.hidden=download.hidden=mode!=='ball'||!finished||!!replay;viewReplay.disabled=download.disabled=!connected||!!client?.replayBusy;
  panel.status.textContent=entryError||client?.message||(busy?'正在準備場景與連線…':r?`房間 ${r.code} · 第${(p?.slot??0)+1}席`:client?'只開啟設定；手動建立或加入房間。':'目前尚未設定對戰服務。');if(r?.phase==='lobby'&&connected&&!fresh)panel.status.textContent+=' · 等待房間資料更新，暫時無法準備或開始。';const view=dawnGameView(r??null,client?.selfId??'',client?.serverNow()??Date.now());roleTitle.textContent=view.role;goal.textContent=view.goal;detail.textContent=view.detail;panel.hudText.textContent=view.role+' · '+view.goal+' · '+view.detail;roster.replaceChildren();if(r)for(const q of r.players)roster.append(el('li',`第${q.slot+1}席 ${q.name}${q.id===client?.selfId?'（你）':''} · ${q.role==='hider'?'躲藏':q.role==='seeker'?'搜尋':q.role==='holder'?'壓板':q.role==='traveler'?'過門':q.role==='blue'?'藍隊':'紅隊'} · ${!q.connected?'斷線保席':r.phase==='lobby'?q.ready?'已準備':'未準備':q.confirmed?'角色已確認':'需放開確認'}`));replayBox.hidden=!replay;role.hidden=detail.hidden=roster.hidden=!!replay;
  if (needsLobbyFrame(r)) {
   if (!p?.ready) ready.disabled = true;
   start.disabled = true;
   if (connected && !busy) panel.status.textContent += ' · 正在準備球場畫面。';
  }
  panel.phase(view.key,view.role+'。'+view.goal,confirm.hidden?roleTitle:confirm);if(view.key!==lastPhase){lastPhase=view.key;if(r&&['paused','intermission','finished'].includes(r.phase)&&!panel.opened&&!document.hidden)open();else if(r?.phase==='countdown'&&panel.opened&&!busy)panel.close();}if(replay)renderReplay();if(entered&&r&&!connected&&!panel.opened&&!document.hidden)open();
 }
 async function openReplay(value:unknown):Promise<boolean>{
  if(mode!=='ball'){o.notify('這個玩法目前沒有可匯入的匿名回放格式。');return false;}
  const record=parseDawnBallReplay(value);if(!record||record.arena.map!=='dawn-ball-flat-v1'||record.arena.id!=='dawn-ball-symmetric-v1'){o.notify('車球記錄格式或場地版本不相容。');return false;}
  if(disposed||busy||client?.room&&client.room.phase!=='finished'||!entered&&!o.canEnter()){o.notify('請先結束目前玩法，再觀看匿名復盤。');return false;}
  const ticket=++generation,current=()=>!disposed&&ticket===generation;busy=true;standaloneReplay=!entered;render();
  try{if(!entered){if(o.prepare&&!await o.prepare())throw Error('回放場景尚未就緒');if(!current())return false;const pose=record.frames[0].actors[0].pose;entered=true;o.isolate?.(true,record.arena);if(!await o.enter({x:pose.x,y:pose.y,z:pose.z,h:pose.h},current))throw Error('回放借車未完成');}if(!current())return false;
   replay=record;replayAt=0;replayPlaying=false;replayFollow=record.frames[0].actors[0].slot;replayTimeline.max=String(record.duration);replayActor.replaceChildren();for(let slot=0;slot<record.capacity;slot++){const option=el('option','匿名第'+(slot+1)+'車');option.value=String(slot);replayActor.append(option);}replayActor.value=String(replayFollow);panel.close();render();replayTimeline.focus();return true;
  }catch(error){if(current()){const text=error instanceof Error?error.message:String(error);stop();o.notify(text);}return false;}finally{if(current()){busy=false;render();}}
 }
 async function fetchReplay(watch:boolean){try{const record=await client?.downloadReplay();if(!record||disposed)return;if(watch){await openReplay(record);}else{const url=URL.createObjectURL(new Blob([JSON.stringify(record)],{type:'application/json'})),a=el('a');a.href=url;a.download='taipei-dawn-ball-anonymous.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}}catch(error){panel.status.textContent=error instanceof Error?error.message:String(error);}}
 function renderReplay(){if(!replay)return;replayStatus.textContent=`匿名復盤 ${(replayAt/1000).toFixed(1)} / ${(replay.duration/1000).toFixed(1)}秒 · 本場藍${replay.scores[0]}：紅${replay.scores[1]}${replay.truncated?' · 記錄有截短':''}`;replayTimeline.value=String(replayAt);replayToggle.textContent=replayPlaying?'暫停':'播放';}
 function stop(){const wasEntered=entered,panelWasOpened=panel.opened;generation++;busy=false;entryError='';replay=null;replayPlaying=false;preparedLobbyFrame=drawnLobbyFrame=null;client?.leave();graphics.clear();if(entered){entered=false;if(mode==='ball')o.isolate?.(false);o.left();}panel.hud.hidden=true;panel.close();if(wasEntered&&!panelWasOpened)o.close();lastPhase='';render();}
 function step(_dt:number){if(!entered||!client||disposed||replay)return;client.checkConnection();const r=client.room,p=client.self;if(!r||!p||r.phase==='finished')return;const hide=r.mode==='hide'?r.data as DawnHideState:null,active=client.fresh&&r.phase==='running'&&p.confirmed&&!panel.opened&&o.isDriving()&&!document.hidden&&document.hasFocus()&&!(hide?.stage==='hide'&&p.role==='seeker'),i=o.input();client.input({steer:active?i.steer:0,throttle:active&&i.throttle&&!i.brake,brake:active&&i.brake,active});}
 function frame(dt: number) {
  if (disposed) return;
  guard.ready();
  if (entered && (panel.opened || !o.isDriving())) step(dt);
  const r = client?.room, visible = entered && !!(r || replay) && o.isDriving();
  panel.hud.hidden = !visible || !!replay;
  panel.updateBrief(visible && !replay);
  preparedLobbyFrame = document.hidden ? null : lobbyFrameKey(r);
  if (replay) {
   if (!visible || !document.hasFocus()) replayPlaying = false;
   if (replayPlaying && visible && document.hasFocus()) {
    replayAt = Math.min(replay.duration, replayAt + Math.min(.1, Math.max(0, dt)) * 1000);
    if (replayAt === replay.duration) replayPlaying = false;
   }
   const sample = sampleDawnBallReplay(replay, replayAt);
   graphics.sync({runId:'anonymous-replay',mode:'ball',arena:replay.arena,viewerSlot:replayFollow,actors:sample.actors,data:{ball:sample.ball,scores:replay.scores,goalSeq:sample.goalSeq,kickoffUntil:0,winner:null,lastTouch:null}},visible,dt,true);
   renderReplay();
  } else if (mode !== 'ball' || !busy) {
   const visual = r?.mode === 'hide' && !client?.fresh ? {...r,actors:r.actors.filter(a=>a.slot===r.viewerSlot),data:{...(r.data as DawnHideState),visible:false,clues:[]}} : r;
   // Submit the actual arena behind the lobby while there is no match deadline.
   graphics.sync(visual ?? null, visible || preparedLobbyFrame !== null, dt);
  }
  if (performance.now() - lastRender > 250) { lastRender = performance.now(); render(); }
 }
 const suspend=()=>{client?.release();replayPlaying=false;};addEventListener('blur',suspend);document.addEventListener('visibilitychange',suspend);render();return{get active(){return entered;},get busy(){return busy;},get opened(){return panel.opened;},get mode(){return prefix;},get replaying(){return !!replay;},get lobbyRendered(){return drawnLobbyFrame !== null && lobbyFrameKey(client?.room) === drawnLobbyFrame;},client,open,openReplay,close:()=>busy?false:panel.close(),stop,leave:stop,step,frame,lobbyFrameDrawn,navInfo:()=>null,dispose(){if(disposed)return;stop();disposed=true;client?.dispose();guard.dispose();graphics.dispose();replayBox.remove();loadingBox.remove();panel.dispose();removeEventListener('blur',suspend);document.removeEventListener('visibilitychange',suspend);}};
}
export const mountDawnHide=(o:DawnGamesUiOptions)=>mountDawnGame(o,'hide');
export const mountDawnPuzzle=(o:DawnGamesUiOptions)=>mountDawnGame(o,'puzzle');
export const mountDawnBall=(o:DawnGamesUiOptions)=>mountDawnGame(o,'ball');
