import type {AtlasMode} from './atlas-modes';

export type AsterPath='city'|'race'|'multiplayer';
/** Group first, so newly added online/co-op/local entries are discoverable without a second catalog. */
export function asterModePath(mode:Pick<AtlasMode,'id'|'group'>):AsterPath {
  if(mode.group!=='solo')return 'multiplayer';
  return ['gp','weekend','tt','season','daily'].includes(mode.id)?'race':'city';
}
export function asterModeIntent(raw:string,ids:readonly string[]):string|null {
  try{const values=new URL(raw,'http://127.0.0.1').searchParams.getAll('mode');return values.length===1&&ids.includes(values[0])?values[0]:null;}catch{return null;}
}
export interface AsterRect{left:number;top:number;width:number;height:number}
export function asterIntersects(a:AsterRect,b:AsterRect){return a.width>0&&a.height>0&&b.width>0&&b.height>0&&a.left<b.left+b.width&&a.left+a.width>b.left&&a.top<b.top+b.height&&a.top+a.height>b.top;}
/** A suggested clear central driving view, not an assertion about camera visibility. */
export function asterRoadArea(width:number,height:number):AsterRect{return{left:width*.28,top:height*.26,width:width*.44,height:height*.44};}
