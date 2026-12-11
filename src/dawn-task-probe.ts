/** Rex <game88521@gmail.com>. Optional synchronous cost attribution; no capture or user payload retention. */
export type DawnTaskKind='network'|'save';
export type DawnTaskProbe=<T>(kind:DawnTaskKind,work:()=>T)=>T;
let active:DawnTaskProbe|null=null;
export function setDawnTaskProbe(probe:DawnTaskProbe){active=probe;return()=>{if(active===probe)active=null;};}
export function dawnTask<T>(kind:DawnTaskKind,work:()=>T):T{return active?active(kind,work):work();}
