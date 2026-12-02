/** Rex <game88521@gmail.com>. Explicit mixed teams never enter human-only standings. */
export const ASTER_MIXED_VERSION='aster-mixed-teams-v1';
export const ASTER_MIXED_MODES=['ctf','control','dispatch'] as const;
export interface AsterMixedState{v:typeof ASTER_MIXED_VERSION;difficulty:'casual'|'tactical';humans:number;ranked:false}
export function parseAsterMixed(v:unknown):AsterMixedState|null{
 if(!v||typeof v!=='object'||Array.isArray(v))return null;const x=v as Record<string,unknown>;
 if(Object.keys(x).sort().join(',')!=='difficulty,humans,ranked,v'||x.v!==ASTER_MIXED_VERSION||!['casual','tactical'].includes(String(x.difficulty))||!Number.isInteger(x.humans)||Number(x.humans)<1||Number(x.humans)>4||x.ranked!==false)return null;
 return{v:ASTER_MIXED_VERSION,difficulty:x.difficulty as AsterMixedState['difficulty'],humans:Number(x.humans),ranked:false};
}
