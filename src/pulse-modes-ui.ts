import type {ExpeditionSocialClient} from './expedition-social-client';
import type {SocialMode} from '../shared/expedition-social';
import {SURVIVAL_RULES,pulseSeed,survivalReadout,type PulseOfflineOptions} from '../shared/pulse-survival';
/** Rex <game88521@gmail.com>. Mode settings are frozen into each new local authority. */
export function mountPulseModesUi(host:HTMLElement,client:ExpeditionSocialClient){
 const panel=document.createElement('div');panel.className='pulse-modes-settings';panel.innerHTML='<label data-pulse-ai>AI 難度 <select aria-label="搶旗 AI 難度"><option value="casual">入門：較慢道路駕駛</option><option value="tactical">戰術：護送與攔截</option></select></label><label data-pulse-seed>固定路線種子 <input aria-label="時間補給路線種子" value="taipei-01" maxlength="24" pattern="[a-zA-Z0-9-]{1,24}" autocomplete="off" spellcheck="false"></label><p data-pulse-rules></p><p data-pulse-result></p>';
 host.append(panel);const ai=panel.querySelector<HTMLElement>('[data-pulse-ai]')!,seedRow=panel.querySelector<HTMLElement>('[data-pulse-seed]')!,difficulty=panel.querySelector('select')!,seed=panel.querySelector('input')!,rules=panel.querySelector<HTMLElement>('[data-pulse-rules]')!,result=panel.querySelector<HTMLElement>('[data-pulse-result]')!;
 let currentMode:SocialMode='cruise';
 const validate=()=>seed.setCustomValidity(currentMode==='survival'&&!pulseSeed(seed.value)?'限1～24個英數字或連字號':'');seed.addEventListener('input',validate);
 return{
  update(mode:SocialMode,offline:boolean,practiceEnabled=true){currentMode=mode;validate();panel.hidden=mode!=='survival'&&!(mode==='ctf'&&(offline||practiceEnabled));ai.hidden=mode!=='ctf';seedRow.hidden=mode!=='survival';seed.disabled=!!client.room||mode!=='survival';difficulty.disabled=!!client.room;rules.textContent=mode==='ctf'&&!offline&&client.capabilitiesKnown&&!client.pulseAiSupported?'後端尚未宣告AI難度能力，請更新後端後再建立此練習房。':mode==='survival'?SURVIVAL_RULES:'兩級皆沿真道路駕駛，卡住會倒車；戰術級會護送持旗隊友、追截敵方攜旗車。難度不改旗幟規則或比分。';const s=client.room?.survival;result.textContent=s?survivalReadout(s)+' · 種子 '+s.seed:client.room?.aiDifficulty?'本場 AI：'+(client.room.aiDifficulty==='casual'?'入門':'戰術'):'';},
  options():PulseOfflineOptions{validate();const options:PulseOfflineOptions={difficulty:difficulty.value==='tactical'?'tactical':'casual'};if(currentMode==='survival'){if(!pulseSeed(seed.value))throw Error('路線種子限1～24個英數字或連字號');options.seed=seed.value;}return options;},
  dispose(){seed.removeEventListener('input',validate);panel.remove();}
 };
}
