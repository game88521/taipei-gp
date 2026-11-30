// Rex <game88521@gmail.com>. Presentation preferences; no simulation or room writes.
export type PrismFocusMode='auto'|'on'|'off';
export type PrismMotionMode='system'|'reduce'|'full';
export interface PrismFocusPreference{v:1;mode:PrismFocusMode}
export interface PrismComfortPreference{v:1;motion:PrismMotionMode;flashes:PrismMotionMode}
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
export function parsePrismFocus(v:unknown):PrismFocusPreference|null{return record(v)&&Object.keys(v).sort().join(',')==='mode,v'&&v.v===1&&typeof v.mode==='string'&&['auto','on','off'].includes(v.mode)?{v:1,mode:v.mode as PrismFocusMode}:null;}
export function parsePrismComfort(v:unknown):PrismComfortPreference|null{return record(v)&&Object.keys(v).sort().join(',')==='flashes,motion,v'&&v.v===1&&typeof v.motion==='string'&&typeof v.flashes==='string'&&['system','reduce','full'].includes(v.motion)&&['system','reduce','full'].includes(v.flashes)?{v:1,motion:v.motion as PrismMotionMode,flashes:v.flashes as PrismMotionMode}:null;}
export function prismReduced(mode:PrismMotionMode,osReduced:boolean){return mode==='reduce'||mode==='system'&&osReduced;}
export function prismFocusWanted(mode:PrismFocusMode,active:boolean,speed:number,wasMoving:boolean){const moving=Number.isFinite(speed)&&Math.abs(speed)>=(wasMoving?4:8);return{moving,focused:active&&(mode==='on'||mode==='auto'&&moving)};}
export class PrismPreferenceStore<T>{
 value:T;blocked=false;message='';private expected:string|null=null;
 constructor(readonly key:string,private storage:Pick<Storage,'getItem'|'setItem'>|null,readonly parse:(v:unknown)=>T|null,defaults:T){this.value=structuredClone(defaults);try{this.expected=storage?.getItem(key)??null;if(this.expected!==null){const parsed=this.expected.length<4096?parse(JSON.parse(this.expected)):null;if(!parsed)throw Error();this.value=parsed;}}catch{this.blocked=true;this.message='原設定無法讀取，原文保留；本次調整僅留在這一頁。';}}
 save(value:T){if(!this.parse(value))throw Error('畫面設定格式無效');this.value=structuredClone(value);if(this.blocked||!this.storage){this.message||='設定僅套用於這一頁。';return false;}try{if(this.storage.getItem(this.key)!==this.expected){this.blocked=true;this.message='設定已在其他頁面變更，未覆寫；本次調整僅留在這一頁。';return false;}const raw=JSON.stringify(value);this.storage.setItem(this.key,raw);if(this.storage.getItem(this.key)!==raw)throw Error();this.expected=raw;this.message='已保存，立即生效。';return true;}catch{this.blocked=true;this.message='瀏覽器無法保存設定；本次調整僅留在這一頁。';return false;}}
}
