/** Rex <game88521@gmail.com>. Optional presentation loads on intent; recording and safety stay eager. */
import {ExpeditionPerformance} from './expedition-performance';
import {MeridianPerformance} from './meridian-performance';
import './cedar-tools.css';
import type {ExpeditionPerformanceOptions} from './expedition-performance-ui';
import type {FrontierCityReplayOptions} from './frontier-city-replay-ui';
import type {VoyagerPhoto,ResultCardData} from './voyager-photo';
type PerformanceTool=ReturnType<typeof import('./expedition-performance-ui').mountExpeditionPerformance>;
type ReplayTool=ReturnType<typeof import('./frontier-city-replay-ui').mountFrontierCityReplay>;
const make=<K extends keyof HTMLElementTagNameMap>(tag:K,text='')=>{const element=document.createElement(tag);element.textContent=text;return element;};

/** A rejected/cancelled request never becomes a delayed launch. A subsequent explicit intent can retry. */
export class CedarToolLoader<T>{
 private value:T|null=null;private pending:Promise<T|null>|null=null;private epoch=0;private disposed=false;
 constructor(private load:()=>Promise<T>,private release:(value:T)=>void=()=>{}){}
 get current(){return this.value;}get loading(){return !!this.pending;}
 async ensure():Promise<T|null>{
  if(this.disposed)return null;if(this.value)return this.value;if(this.pending)return this.pending;
  const epoch=this.epoch;
  const request=this.load().then(value=>{if(this.disposed||epoch!==this.epoch){this.release(value);return null;}return this.value=value;}).finally(()=>{if(this.pending===request)this.pending=null;});
  this.pending=request;return request;
 }
 cancel(){this.epoch++;this.pending=null;}
 dispose(){if(this.disposed)return;this.disposed=true;this.cancel();if(this.value)this.release(this.value);this.value=null;}
}

export function mountCedarPerformance(host:HTMLElement,scope:'main'|'multiplayer',options:ExpeditionPerformanceOptions){
 const panel=make('details'),title=make('summary','效能採樣與報告'),status=make('p'),retry=make('button','載入效能工具');
 panel.id=`expedition-performance-${scope}`;panel.className='expedition-settings expedition-performance';status.setAttribute('role','status');retry.type='button';panel.append(title,status,retry);host.append(panel);
 const meter=new ExpeditionPerformance(),spatial=new MeridianPerformance(),loader=new CedarToolLoader(()=>import('./expedition-performance-ui'));
 let tool:PerformanceTool|null=null,epoch=0,loading=false,disposed=false;
 async function open(){if(disposed||!panel.open||tool||loading)return;const ticket=++epoch;loading=true;status.textContent='正在載入效能工具…';retry.disabled=true;try{const module=await loader.ensure();if(module&&!disposed&&ticket===epoch&&panel.open)tool=module.mountExpeditionPerformance(host,scope,options,{panel,meter,spatial});}catch{if(ticket===epoch){status.textContent='效能工具載入失敗，請按下重試。';retry.textContent='重試載入';}}finally{if(ticket===epoch){loading=false;retry.disabled=false;}}}
 function cancel(){epoch++;loading=false;retry.disabled=false;status.textContent='已取消載入；再次展開可重試。';}
 panel.addEventListener('toggle',()=>{if(panel.open)void open();else if(!tool)cancel();});retry.onclick=()=>void open();
 return {meter,spatial,panel,get loaded(){return !!tool;},get loading(){return loading;},async ensure(){panel.open=true;await open();return tool;},stop(){tool?.stop();},get scale(){return tool?.scale??null;},sample(...args:Parameters<PerformanceTool['sample']>){tool?.sample(...args);},dispose(){disposed=true;cancel();tool?.dispose();loader.dispose();panel.remove();}};
}

export function mountCedarCityReplay(options:FrontierCityReplayOptions){
 const launch=make('button','匯入城市匿名回放'),file=make('input'),status=make('p'),cancel=make('button','取消載入');
 launch.id='frontier-city-replay-import';launch.type='button';file.id='frontier-city-replay-file';file.type='file';file.accept='.json,application/json';file.hidden=true;status.setAttribute('role','status');cancel.type='button';cancel.hidden=true;options.host.append(launch,file,status,cancel);
 let intent=0,disposed=false,pending=false,tool:ReplayTool|null=null;
 const loader=new CedarToolLoader(()=>import('./frontier-city-replay-ui'));
 async function run(action:(tool:ReplayTool)=>Promise<boolean>){const ticket=++intent;pending=true;status.textContent='正在載入城市回放工具…';cancel.hidden=false;try{const module=await loader.ensure();if(!module||disposed||ticket!==intent)return false;tool??=module.mountFrontierCityReplay({...options,entry:{launch,file}});status.textContent='';return await action(tool);}catch(e){if(!disposed&&ticket===intent)status.textContent='城市回放工具載入失敗，請重新選檔重試。'+(e instanceof Error?' '+e.message:'');return false;}finally{if(ticket===intent){pending=false;cancel.hidden=true;}}}
 // Open the chooser in the original activation, before importing any module (Safari included).
 launch.onclick=()=>{if(!options.canOpen()){options.notify('請先離開目前房間或結束玩法，再播放城市回放。');return;}file.click();};
 file.onchange=()=>{const selected=file.files?.[0];file.value='';if(selected)void run(value=>value.importFile(selected));};
 function stop(){intent++;pending=false;cancel.hidden=true;status.textContent='';tool?.stop();}
 cancel.onclick=stop;
 return {get active(){return tool?.active??false;},get busy(){return pending||tool?.busy||false;},get loaded(){return !!tool;},get weather(){return tool?.weather??'dry';},get at(){return tool?.at??0;},get playing(){return tool?.playing??false;},get archive(){return tool?.archive??null;},get needsRender(){return tool?.needsRender??false;},get diagnostics(){return tool?.diagnostics??{callbacks:0,rendered:0,skipped:0};},get director(){return tool?.director as ReplayTool['director'];},get camera(){return tool?.camera as ReplayTool['camera'];},invalidate(){tool?.invalidate();},open(value:Parameters<ReplayTool['open']>[0]){return run(current=>current.open(value));},frame(dt:number){return tool?.frame(dt)??false;},seek(at:number){tool?.seek(at);},stop,dispose(){if(disposed)return;stop();disposed=true;tool?.dispose();loader.dispose();launch.remove();file.remove();status.remove();cancel.remove();}};
}

export class CedarPhoto{
 private loader:CedarToolLoader<VoyagerPhoto>;private intent=0;private pending=false;private prompt:HTMLElement|null=null;
 constructor(private hooks:ConstructorParameters<typeof VoyagerPhoto>[0]){this.loader=new CedarToolLoader(async()=>{const module=await import('./voyager-photo');return new module.VoyagerPhoto(hooks);},value=>value.close());}
 get active(){return this.loader.current?.active??false;}get busy(){return this.pending;}
 async open(){if(this.active||this.pending)return false;if(!this.hooks.canOpen()){this.hooks.notify?.('請先暫停單人遊戲，或開啟已保存的回放。');return false;}const ticket=++this.intent;this.pending=true;
  const prompt=make('section'),status=make('p','正在載入照片工具…'),cancel=make('button','取消載入');prompt.className='cedar-tool-loading';prompt.setAttribute('role','dialog');prompt.setAttribute('aria-modal','true');prompt.setAttribute('aria-label','載入照片工具');cancel.type='button';prompt.append(status,cancel);document.body.append(prompt);this.prompt=prompt;const prior=document.activeElement as HTMLElement|null;cancel.onclick=()=>{this.close();prior?.focus();};prompt.onkeydown=event=>{if(event.key==='Escape'){event.preventDefault();this.close();prior?.focus();}else if(event.key==='Tab'){event.preventDefault();cancel.focus();}};cancel.focus();
  try{const tool=await this.loader.ensure();if(ticket!==this.intent||!tool)return false;prompt.remove();this.prompt=null;prior?.focus();return tool.open();}catch{if(ticket===this.intent)this.hooks.notify?.('照片工具載入失敗，請再次按下照片模式重試。');return false;}finally{if(ticket===this.intent){this.pending=false;this.prompt?.remove();this.prompt=null;}}
 }
 frame(){this.loader.current?.frame();}
 close(){this.intent++;this.pending=false;this.prompt?.remove();this.prompt=null;this.loader.current?.close();}
 dispose(){this.close();this.loader.dispose();}
}

export function mountCedarResultCard(host:HTMLElement,data:()=>ResultCardData|null,id='voyager-result-card'){
 const button=make('button','下載 PNG 成績卡'),status=make('p');button.type='button';button.className='ghost-btn';button.id=id;status.setAttribute('role','status');host.append(button,status);
 button.onclick=async()=>{if(button.disabled)return;const value=data();if(!value){status.textContent='目前沒有可分享的成績。';return;}button.disabled=true;status.textContent='正在產生成績卡…';try{const module=await import('./voyager-photo');await module.downloadPng(module.createResultCard(value),'taipei-gp-result.png');status.textContent='已產生成績卡下載，請確認檔案已保存。';}catch(e){status.textContent=e instanceof Error?e.message:'載入失敗，請重試。';}finally{button.disabled=false;}};return button;
}

export function mountCedarSeasonEditor(host:HTMLElement){
 const panel=make('details'),summary=make('summary','自訂賽季地圖與順序'),status=make('p'),retry=make('button','載入賽曆編輯器');
 panel.id='season-calendar-editor';panel.className='feature-card';status.setAttribute('role','status');retry.type='button';panel.append(summary,status,retry);host.append(panel);let preset=3,epoch=0,loading=false,tool:ReturnType<typeof import('./season-editor').mountSeasonEditor>|null=null;
 const loader=new CedarToolLoader(()=>import('./season-editor'));
 async function open(){if(!panel.open||tool||loading)return;const ticket=++epoch;loading=true;status.textContent='正在載入賽曆編輯器…';retry.disabled=true;try{const module=await loader.ensure();if(module&&ticket===epoch&&panel.open){tool=module.mountSeasonEditor(host,panel);tool.reset(preset);panel.open=true;}}catch{if(ticket===epoch){status.textContent='賽曆編輯器載入失敗，可重試。';retry.textContent='重試載入';}}finally{if(ticket===epoch){loading=false;retry.disabled=false;}}}
 function cancel(){epoch++;loading=false;retry.disabled=false;status.textContent='已取消載入；再次展開可重試。';}
 retry.onclick=()=>void open();panel.addEventListener('toggle',()=>{if(panel.open)void open();else if(!tool)cancel();});
 return {element:panel,get loaded(){return !!tool;},reset(value=23){preset=value;if(tool)tool.reset(value);else{cancel();panel.open=false;}},readCalendar(value:number):import('./season-editor').CalendarRead{return tool?.readCalendar(value)??{ok:true,calendar:value,custom:false};}};
}
