/** Rex <game88521@gmail.com>. Entry intents only; never creates a room or starts a run. */
import type {AtlasMode} from './atlas-modes';
import {cedarMixedSupported} from './cedar-mode-entry';
export const BEACON_MULTIPLAYER_SETUPS=['relay-endurance','championship','cup','league'] as const;
export type BeaconMultiplayerSetup=typeof BEACON_MULTIPLAYER_SETUPS[number];
export const BEACON_WORKSHOP_SECTIONS=['story','story-coop','hunt-solo','hunt-friends','branch-story','branch-coop'] as const;
export type BeaconWorkshopSection=typeof BEACON_WORKSHOP_SECTIONS[number];
export function beaconMultiplayerSetup(raw:string):BeaconMultiplayerSetup|null {
  try{const values=new URL(raw,'http://127.0.0.1').searchParams.getAll('setup');return values.length===1&&BEACON_MULTIPLAYER_SETUPS.includes(values[0] as BeaconMultiplayerSetup)?values[0] as BeaconMultiplayerSetup:null;}catch{return null;}
}
export function beaconWorkshopSection(raw:unknown):BeaconWorkshopSection|null{return typeof raw==='string'&&BEACON_WORKSHOP_SECTIONS.includes(raw as BeaconWorkshopSection)?raw as BeaconWorkshopSection:null;}
export function beaconModeHref(mode:AtlasMode,base:string):string|null {
  if(mode.target!=='btn-multiplayer'||!BEACON_MULTIPLAYER_SETUPS.includes(mode.variant as BeaconMultiplayerSetup))return null;
  const url=new URL('/multiplayer.html',base);url.searchParams.set('setup',mode.variant!);return url.href;
}
export function prepareBeaconModeLaunch(mode:AtlasMode,target:HTMLElement,mixed=false) {
  if(mode.target==='btn-expedition-social'){
    delete target.dataset.socialRotation;delete target.dataset.socialGuide;delete target.dataset.socialMixed;
    target.dataset.socialMode=mode.variant==='tandem-rotation'?'tandem':mode.variant==='party'?'cruise':['ctf-practice','ctf-offline'].includes(mode.variant??'')?'ctf':mode.variant==='orienteer-solo'?'orienteer':mode.variant==='survival-solo'?'survival':mode.variant??'cruise';
    if(mode.variant==='tandem-rotation'||mode.variant==='tandem')target.dataset.socialRotation=String(mode.variant==='tandem-rotation');
    if(mode.variant==='party')target.dataset.socialGuide='party';
    if(mode.variant==='ctf-practice')target.dataset.socialGuide='ctf-practice';
    if(mode.variant==='ctf-offline'||mode.variant==='orienteer-solo'||mode.variant==='survival-solo')target.dataset.socialGuide=mode.variant;
    if(mixed&&cedarMixedSupported(mode))target.dataset.socialMixed='true';
  }
  if(mode.target==='btn-aster-games')target.dataset.asterMode=mode.variant==='escort'?'escort':'dual';
  if(mode.target==='btn-frontier-rally')target.dataset.navigatorMode=String(mode.variant==='navigator');
  if(mode.target==='btn-nexus-workshop'&&beaconWorkshopSection(mode.variant))target.dataset.workshopSection=mode.variant;
  if(mode.target==='btn-expedition-duty'&&mode.variant)target.dataset.dutyMode=mode.variant;
}
type BeaconSocialMode='cruise'|'chase'|'tandem'|'convoy'|'crown'|'ctf'|'control'|'orienteer'|'dispatch'|'survival';
export type BeaconSocialSelection=[BeaconSocialMode|undefined,boolean|undefined,boolean,boolean?,boolean?,boolean?];
export type BeaconOpenSelection=['dual'|'escort']|BeaconSocialSelection|[boolean|undefined]|[BeaconWorkshopSection];
/** Preserve the same selection for a cold URL, a circuit redirect and a lazy menu launch. Never starts a room. */
export function beaconSocialQuery(query:URLSearchParams):BeaconSocialSelection{
 const raw=query.get('socialMode'),guide=query.get('socialGuide'),mode=['cruise','chase','tandem','convoy','crown','ctf','control','orienteer','dispatch','survival'].includes(raw??'')?raw as BeaconSocialMode:'cruise';
 const rotation=query.get('socialRotation'),rotate=mode==='tandem'?(rotation==='true'?true:rotation==='false'?false:undefined):undefined;
 const offline=mode==='survival'||mode==='ctf'&&guide==='ctf-offline'||mode==='orienteer'&&guide==='orienteer-solo';
 const practice=!offline&&mode==='ctf'&&guide==='ctf-practice',mixed=query.getAll('socialMode').length===1&&query.getAll('socialMixed').length===1&&query.get('socialMixed')==='true'&&cedarMixedSupported({id:mode})&&!offline&&!practice&&guide!=='party';
 return mixed?[mode,rotate,false,false,false,true]:[mode,rotate,guide==='party',practice,offline];
}
/** Read before a lazy placeholder is removed; pass only validated method arguments to the mounted UI. */
export function takeBeaconModeSelection(target:HTMLElement):BeaconOpenSelection|null {
  if(target.id==='btn-aster-games'&&target.dataset.asterMode){const mode=target.dataset.asterMode;delete target.dataset.asterMode;return[mode==='escort'?'escort':'dual'];}
  if(target.id==='btn-expedition-social'&&['socialMode','socialRotation','socialGuide','socialMixed'].some(key=>target.dataset[key]!==undefined)){
    const mode=target.dataset.socialMode,rotation=target.dataset.socialRotation,party=target.dataset.socialGuide==='party',practice=target.dataset.socialGuide==='ctf-practice',offline=['ctf-offline','orienteer-solo','survival-solo'].includes(target.dataset.socialGuide??''),mixed=target.dataset.socialMixed==='true'&&cedarMixedSupported({id:mode??''})&&!party&&!practice&&!offline;delete target.dataset.socialMode;delete target.dataset.socialRotation;delete target.dataset.socialGuide;delete target.dataset.socialMixed;
    const selected=['cruise','chase','tandem','convoy','crown','ctf','control','orienteer','dispatch','survival'].includes(mode??'')?mode as BeaconSocialMode:undefined,rotate=rotation==='true'?true:rotation==='false'?false:undefined;
    return mixed?[selected,rotate,false,false,false,true]:offline?[selected,rotate,party,false,true]:practice?[selected,rotate,party,true]:[selected,rotate,party];
  }
  if(target.id==='btn-frontier-rally'&&target.dataset.navigatorMode!==undefined){const value=target.dataset.navigatorMode;delete target.dataset.navigatorMode;return[value==='true'?true:value==='false'?false:undefined];}
  if(target.id==='btn-nexus-workshop'){const section=beaconWorkshopSection(target.dataset.workshopSection);delete target.dataset.workshopSection;if(section)return[section];}
  return null;
}
export function focusBeaconSection(element:HTMLElement|null){if(!element)return;element.dispatchEvent(new CustomEvent('lantern-reveal',{bubbles:true}));element.tabIndex=-1;element.scrollIntoView({block:'center',behavior:'instant'});element.focus({preventScroll:true});}
let launchSequence=0;
const acknowledged=new Set(['btn-aster-games','btn-expedition-social','btn-frontier-rally','btn-nexus-workshop','btn-cedar-dual','btn-cedar-escort','btn-cedar-orienteer','btn-cedar-rides']);
export function finishBeaconModeLaunch(target:HTMLElement,id:string|undefined,opened:boolean){if(id)target.dispatchEvent(new CustomEvent('beacon-mode-result',{detail:{id,opened}}));}
export function cancelBeaconModeLaunch(target:HTMLElement){target.dispatchEvent(new Event('beacon-mode-cancel'));}
export function launchBeaconMode(mode:AtlasMode,target:HTMLElement,mixed=false):Promise<boolean>{
  prepareBeaconModeLaunch(mode,target,mixed);
  if(!acknowledged.has(mode.target)){target.click();return Promise.resolve(true);}
  const id=String(++launchSequence);target.dataset.beaconLaunchId=id;
  return new Promise(resolve=>{
    let done=false;const finish=(opened:boolean)=>{if(done)return;done=true;clearTimeout(timer);target.removeEventListener('beacon-mode-result',result);target.removeEventListener('beacon-mode-cancel',cancel);removeEventListener('pagehide',cancel);if(target.dataset.beaconLaunchId===id)delete target.dataset.beaconLaunchId;resolve(opened);};
    const result=(event:Event)=>{const detail=(event as CustomEvent<{id:string;opened:boolean}>).detail;if(detail?.id===id)finish(detail.opened===true);},cancel=()=>finish(false),timer=setTimeout(()=>cancelBeaconModeLaunch(target),45000);
    target.addEventListener('beacon-mode-result',result);target.addEventListener('beacon-mode-cancel',cancel);addEventListener('pagehide',cancel,{once:true});
    try{target.click();}catch{finish(false);}
  });
}
