/** Rex <game88521@gmail.com>. A short-lived same-tab handoff, never a library write or auto-play. */
import {parseMultiplayerReplay,REPLAY_MAX_CHARS,type MultiplayerReplay} from '../shared/nexus-replay';
export const DAWN_REPLAY_TRANSFER='taipei-gp-dawn-replay-transfer-v1';
const TTL=300000;
export function stageDawnRacingReplay(value:unknown,storage:Pick<Storage,'setItem'>|null,now=Date.now()):boolean{
 const record=parseMultiplayerReplay(value);if(!record||!storage||!Number.isFinite(now)||now<0)return false;
 const text=JSON.stringify({v:1,at:now,record});if(text.length>REPLAY_MAX_CHARS||new TextEncoder().encode(text).byteLength>REPLAY_MAX_CHARS)return false;
 try{storage.setItem(DAWN_REPLAY_TRANSFER,text);return true;}catch{return false;}
}
export function takeDawnRacingReplay(storage:Pick<Storage,'getItem'|'removeItem'>|null,now=Date.now()):MultiplayerReplay|null{
 if(!storage)return null;
 try{const text=storage.getItem(DAWN_REPLAY_TRANSFER);if(text===null)return null;storage.removeItem(DAWN_REPLAY_TRANSFER);if(text.length>REPLAY_MAX_CHARS)return null;
  const value=JSON.parse(text);if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).sort().join(',')!=='at,record,v'||value.v!==1||!Number.isFinite(value.at)||!Number.isFinite(now)||value.at>now||now-value.at>TTL)return null;
  return parseMultiplayerReplay(value.record);
 }catch{return null;}
}
