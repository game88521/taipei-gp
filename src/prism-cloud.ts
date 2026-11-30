import {ATLAS_BACKUP_SLOTS,type AtlasBackup} from './atlas-backup';
export const PRISM_CLOUD_LIMIT=3_000_000;
export type CloudDifference='same'|'local'|'cloud'|'different';
export const cloudBytes=(value:unknown)=>new TextEncoder().encode(JSON.stringify(value)).length;
function canonical(value:unknown):unknown {
 if(Array.isArray(value))return value.map(canonical);
 if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).sort(([a],[b])=>a.localeCompare(b)).map(([key,v])=>[key,canonical(v)]));
 return value;
}
function equalRaw(a:string|null,b:string|null){if(a===b)return true;if(a===null||b===null)return false;try{return JSON.stringify(canonical(JSON.parse(a)))===JSON.stringify(canonical(JSON.parse(b)));}catch{return false;}}
export function compareCloud(local:AtlasBackup,remote:AtlasBackup|null){
 return ATLAS_BACKUP_SLOTS.map(([key,label])=>{const a=local.slots.find(s=>s.key===key)?.raw??null,b=remote?.slots.find(s=>s.key===key)?.raw??null;
  const difference:CloudDifference=equalRaw(a,b)?'same':a===null?'cloud':b===null?'local':'different';
  return{key,label,difference,localBytes:a===null?0:new TextEncoder().encode(a).length,cloudBytes:b===null?0:new TextEncoder().encode(b).length};});
}
export function selectCloudBackup(local:AtlasBackup,replays:readonly number[]):AtlasBackup{
 if(new Set(replays).size!==replays.length||replays.some(i=>!Number.isInteger(i)||i<0||i>=local.replays.length))throw Error('回放選擇無效，請重新比較。');
 return{...local,slots:local.slots.map(s=>({...s})),replays:replays.map(i=>local.replays[i])};
}
function sameSourceSlot(a:AtlasBackup['slots'][number],b:AtlasBackup['slots'][number]){
 if(a.raw===b.raw)return true;
 if(a.key!=='taipei-gp-v2-last-good'||a.raw===null||b.raw===null)return false;
 // writeSave refreshes only this timestamp on every flush. Keep checking the
 // complete immutable save text; a changed or malformed snapshot is still stale.
 try{const x=JSON.parse(a.raw),y=JSON.parse(b.raw);const valid=(v:unknown):v is {at:number;raw:string}=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===2&&'at'in v&&typeof v.at==='number'&&Number.isFinite(v.at)&&'raw'in v&&typeof v.raw==='string';return valid(x)&&valid(y)&&x.raw===y.raw;}catch{return false;}
}
/** Ignores capture/build and rescue timestamp; checks all actual progress and replays. */
export function sameCloudSource(a:AtlasBackup,b:AtlasBackup){return a.slots.length===b.slots.length&&a.slots.every(s=>b.slots.some(t=>t.key===s.key&&sameSourceSlot(s,t)))&&JSON.stringify(a.replays)===JSON.stringify(b.replays);}
export const cloudSize=(bytes:number)=>bytes<1000?`${bytes} B`:bytes<1_000_000?`${(bytes/1000).toFixed(2)} KB`:`${(bytes/1_000_000).toFixed(2)} MB`;
export class CloudPreviewError extends Error{}
