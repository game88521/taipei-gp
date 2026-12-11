export const DAWN_HUD_GROUPS:Record<string,string>={city:'城市駕駛',race:'賽道競速',mission:'雙控／合作護送',practice:'AI搭檔練習',battle:'護送攻防',rides:'共乘派遣','team-orienteer':'團隊定向','dawn-hide':'車輛躲藏搜尋','dawn-puzzle':'雙車機關合作','dawn-ball':'車球競賽'};
export function dawnHudGroup(id:string,explicit?:string){return explicit??({speed:'common',status:'common',timing:'race',board:'race',tyres:'race',map:'city'} as Record<string,string>)[id]??id;}
export function dawnHudTogether(a:string,b:string){return a==='common'||b==='common'||a===b||a==='city'&&b!=='race'||b==='city'&&a!=='race';}
export function dawnHudIncluded(group:string,selected:string){return selected==='all'||group==='common'||group===selected||group==='city'&&selected!=='race';}
