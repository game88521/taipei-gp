// Rex <game88521@gmail.com>. Optional settings over the stable catalog; no room or storage actions.
import type {AtlasMode} from './atlas-modes';
import {ASTER_MIXED_MODES} from '../shared/aster-mixed';

export function cedarMixedSupported(mode:Pick<AtlasMode,'id'>){return (ASTER_MIXED_MODES as readonly string[]).includes(mode.id);}
/** The original catalog/range describes its default human-only game. Mixed setup is opt-in. */
export function cedarSelectableCounts(mode:AtlasMode,defaults:readonly number[]):readonly number[]{return cedarMixedSupported(mode)?[2,3,4]:defaults;}
export function cedarMixedSelection(mode:Pick<AtlasMode,'id'>,players:number|null){return cedarMixedSupported(mode)&&(players===2||players===3);}
export function cedarModePlayersLabel(mode:AtlasMode,players:number|null=null){
 if(!cedarMixedSupported(mode))return mode.players;
 return cedarMixedSelection(mode,players)?`${players}真人＋${4-Number(players)}台AI（混合獨立分類）`:players===4?'4真人（預設真人場）':'4真人；另可2～3真人＋AI（混合獨立分類）';
}
/** Reuse the selection-only home intent, carrying no circuit, invite, token or other query state. */
export function cedarModeHref(mode:Pick<AtlasMode,'id'>,players:number|null=null){
 const query=new URLSearchParams({mode:mode.id});if(cedarMixedSelection(mode,players))query.set('humans',String(players));return '/?'+query;
}
export function cedarModePeopleIntent(raw:string,mode:Pick<AtlasMode,'id'>):number|null{
 try{const query=new URL(raw,'http://127.0.0.1').searchParams,ids=query.getAll('mode'),values=query.getAll('humans');if(ids.length!==1||ids[0]!==mode.id||values.length!==1||!['2','3'].includes(values[0]))return null;const count=Number(values[0]);return cedarMixedSelection(mode,count)?count:null;}catch{return null;}
}
