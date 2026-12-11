/** Stable presentation owner for existing CityGuidance; no routing, physics or scoring. */
export interface DawnTaskRoute {path:[number,number][]|null;ys?:number[]|null;next?:[number,number]|null;label?:string}
export function dawnTaskGuidance(route:DawnTaskRoute|null|undefined,mode:string,runId=''){
 const target=route?.next?.map(n=>Number.isFinite(n)?n.toFixed(1):'?').join(':')??'route';
 return{path:route?.path??null,ys:route?.ys??null,owner:`task:${mode}:${runId}:${target}`,label:route?.label??(mode.includes('rides')?'前往下一個接送站':mode.includes('orienteer')?'前往定向目標':mode.includes('escort')?'沿護送路線前進':'前往任務下一站')};
}
