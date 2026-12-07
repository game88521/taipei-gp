import {parseMeridianTelemetry,parseMeridianTelemetryContext,MERIDIAN_TELEMETRY_MAX_BYTES,type MeridianTelemetryContext,type MeridianTelemetryLap,type MeridianTelemetryPoint} from '../shared/meridian-telemetry';
import './meridian-racing.css';
export type {MeridianTelemetryContext};
export interface MeridianTelemetrySample extends MeridianTelemetryPoint { valid:boolean }
/** In-memory only; importing a friend's lap never touches personal records or ghost storage. */
export function mountMeridianTelemetry(host:HTMLElement,options:{context:()=>MeridianTelemetryContext|null}){
  const panel=document.createElement('details');panel.className='meridian-telemetry';panel.innerHTML='<summary>好友操作與走線比較</summary><p>記錄真實轉向、煞車及自動加速指令；油門模型為未煞車即自動加速，並非類比踏板。分享檔僅供參考，沒有防作弊認證，不寫入個人紀錄。</p><button type="button" data-action="download">匯出本圈操作</button> <label>匯入好友操作 <input type="file" accept="application/json,.json" data-action="import"></label> <button type="button" data-action="clear">清除參考</button><label>比較賽道距離 <input type="range" min="0" max="1000" value="0" data-action="distance"></label><output data-action="status" aria-live="polite"></output><p data-action="compare"></p><canvas width="560" height="280" aria-label="本圈與好友的實際二維走線"></canvas>';
  host.append(panel);const button=panel.querySelector<HTMLButtonElement>('[data-action=download]')!,input=panel.querySelector<HTMLInputElement>('[data-action=import]')!,slider=panel.querySelector<HTMLInputElement>('[data-action=distance]')!,status=panel.querySelector<HTMLOutputElement>('[data-action=status]')!;
  let context:MeridianTelemetryContext|null=null,points:MeridianTelemetryPoint[]=[],invalid=true,own:MeridianTelemetryLap|null=null,friend:MeridianTelemetryLap|null=null,lastS=0,wrapped=false,lastAt=-Infinity,disposed=false,importGeneration=0;
  const say=(text:string)=>{status.textContent=text;};
  let view:typeof import('./cedar-telemetry-renderer')|null=null,viewLoad:Promise<void>|null=null;
  const retry=document.createElement('button');retry.type='button';retry.textContent='重試載入走線圖';retry.hidden=true;panel.append(retry);retry.onclick=()=>void renderView();
  async function renderView(){
    if(disposed||!panel.open)return;
    if(!view){if(viewLoad)return viewLoad;retry.hidden=true;viewLoad=import('./cedar-telemetry-renderer').then(module=>{view=module;}).catch(()=>{if(!disposed){say('走線圖載入失敗；圈速記錄仍保留，可重試。');retry.hidden=false;}}).finally(()=>{viewLoad=null;if(view&&!disposed&&panel.open)view.renderMeridianTelemetry(panel,{context:context??options.context(),own,friend});});return viewLoad;}
    view.renderMeridianTelemetry(panel,{context:context??options.context(),own,friend});
  }
  panel.addEventListener('toggle',()=>{if(panel.open)void renderView();});
  function render(){
    button.disabled=!own;const lap=own??friend;slider.disabled=!lap;
    if(panel.open)void renderView();
  }
  function reset(){points=[];context=null;invalid=true;lastS=0;wrapped=false;lastAt=-Infinity;}
  button.addEventListener('click',()=>{if(!own)return;const blob=new Blob([JSON.stringify(own)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`taipei-operation-${own.context.circuit}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),0);});
  input.addEventListener('change',async()=>{const file=input.files?.[0],generation=++importGeneration;input.value='';if(!file)return;try{if(file.size>MERIDIAN_TELEMETRY_MAX_BYTES)throw Error('檔案過大，舊參考已保留。');const expected=options.context();if(!expected)throw Error('請先選定計時賽條件，舊參考已保留。');const value:unknown=JSON.parse(await file.text()),parsed=parseMeridianTelemetry(value,expected);if(disposed||generation!==importGeneration)return;if(!parsed)throw Error('檔案格式、連續性或比賽條件不一致，舊參考已保留。');friend=parsed;say(`已匯入好友 ${friend.seconds.toFixed(3)} 秒操作，僅作比較。`);render();}catch(e){if(!disposed&&generation===importGeneration)say(e instanceof Error?e.message:'無法讀取檔案，舊參考已保留。');}});
  panel.querySelector('[data-action=clear]')!.addEventListener('click',()=>{friend=null;importGeneration++;say('已清除好友參考。');render();});slider.addEventListener('input',render);render();
  return {
    get rendererLoaded(){return !!view;},
    begin(value?:MeridianTelemetryContext){reset();context=parseMeridianTelemetryContext(value??options.context());invalid=!context;render();},
    sample(value:MeridianTelemetrySample){if(!value.valid){invalid=true;return;}if(invalid||!context||value.time<lastAt||value.time<0)return;if(value.time-lastAt<.1)return;if(points.length>=8000){invalid=true;return;}let s=value.s;if(points.length&&s<lastS-context.length*.5)wrapped=true;if(wrapped)s+=context.length;if(s<lastS-.5){invalid=true;return;}lastS=s;lastAt=value.time;const {valid:_,...p}=value;points.push({...p,s});},
    finishLap(value:{seconds:number;valid:boolean}){if(!invalid&&value.valid&&context){const parsed=parseMeridianTelemetry({type:'taipei-gp-operation-telemetry',v:1,context,seconds:value.seconds,points});if(parsed){own=parsed;say(`已記錄本圈 ${own.seconds.toFixed(3)} 秒；綠線為本圈，橘線為好友。`);render();}else say('本圈取樣不完整，保留上一份可分享操作。');}reset();},
    invalidate(){invalid=true;},resetLap:reset,dispose(){disposed=true;importGeneration++;reset();panel.remove();}
  };
}
