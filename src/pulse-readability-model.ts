/** Rex <game88521@gmail.com>. Pure storage contract shared by preferences and backup validation. */
export const PULSE_READABILITY_KEY='taipei-gp-pulse-readability-v1';
export interface PulseReadability{v:1;mode:'standard'|'readable'}
export function parsePulseReadability(raw:unknown):PulseReadability|null{if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;const r=raw as Record<string,unknown>;return Object.keys(r).sort().join(',')==='mode,v'&&r.v===1&&['standard','readable'].includes(String(r.mode))?{v:1,mode:r.mode as PulseReadability['mode']}:null;}
