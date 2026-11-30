// Rex <game88521@gmail.com>. Public objectives only; carried flags follow existing opponent visibility.
import {ctfTeam,ctfOther,type CtfState,type CtfTeam} from '../shared/lantern-ctf.ts';
export interface PrismCtfMarker{x:number;y:number;z:number;team:CtfTeam;kind:'base'|'flag';label:string;primary:boolean}
export const prismTeamBadge=(team:CtfTeam)=>team==='red'?'▲ 紅隊':'◆ 藍隊';
export function prismCtfMarkers(state:CtfState|undefined,slot:number,visibleSlots:readonly number[],ageMs:number):PrismCtfMarker[]{
 if(!state||!Number.isInteger(slot)||slot<0||slot>3||!Number.isFinite(ageMs)||ageMs<0||ageMs>2500)return [];
 const own=ctfTeam(slot),enemy=ctfOther(own),carrying=state.flags.some(f=>f.team===enemy&&f.carrierSlot===slot),visible=new Set(visibleSlots);
 const allowed=state.flags.filter(f=>f.state!=='carried'||f.carrierSlot===slot||f.carrierSlot!==null&&(ctfTeam(f.carrierSlot)===own||visible.has(f.carrierSlot)));
 const ownDropped=allowed.find(f=>f.team===own&&f.state==='dropped'),enemyFlag=allowed.find(f=>f.team===enemy);
 const result:PrismCtfMarker[]=(['red','blue']as CtfTeam[]).map(team=>({...state.bases[team],team,kind:'base',label:prismTeamBadge(team)+'基地',primary:carrying?team===own:!ownDropped&&!enemyFlag&&team===enemy}));
 for(const flag of allowed){if(flag.state==='home')continue;result.push({x:flag.x,y:flag.y,z:flag.z,team:flag.team,kind:'flag',label:prismTeamBadge(flag.team)+'旗'+(flag.state==='dropped'?'（掉落）':'（運送中）'),primary:!carrying&&(ownDropped?flag===ownDropped:flag===enemyFlag)});}
 if(!result.some(m=>m.primary)){const target=result.find(m=>m.kind==='base'&&m.team===enemy);if(target)target.primary=true;}
 return result;
}
export function prismCtfDirection(own:{x:number;y:number;z:number;h:number},target:Pick<PrismCtfMarker,'x'|'y'|'z'>){if(![own.x,own.y,own.z,own.h,target.x,target.y,target.z].every(Number.isFinite))return null;const dx=target.x-own.x,dz=target.z-own.z,angle=Math.atan2(Math.sin(Math.atan2(dx,dz)-own.h),Math.cos(Math.atan2(dx,dz)-own.h)),dy=target.y-own.y;return{distance:Math.hypot(dx,dz),angle,height:Math.abs(dy)<1.8?'同層':dy>0?'上層 ↑':'下層 ↓'};}
