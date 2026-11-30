import type {CtfState} from './lantern-ctf.ts';
export interface CtfAuthorityActor{id:string;slot:number;car:{x:number;y:number;z:number;vx:number;vz:number};points:number;client:unknown;bot?:boolean;outcome:string;resumeGrant?:unknown;ctfConfirm?:boolean}
export interface CtfAuthorityRoom{ctf:CtfState;players:Map<string,CtfAuthorityActor>;phase:string;simAt:number;recorder?:{event(at:number,type:string,keys:string[],detail:string):unknown}}
export function resetCtf(r:CtfAuthorityRoom):void;
export function ctfSnapshot(r:CtfAuthorityRoom):CtfState;
export function dropCtf(r:CtfAuthorityRoom,p:CtfAuthorityActor,at:number):void;
export function finishCtf(r:CtfAuthorityRoom,reason:string):void;
export function stepCtf(r:CtfAuthorityRoom,contacts:string[][],at:number,finish:(reason:string,at:number)=>void,event:(at:number,type:string,keys?:string[],detail?:string)=>void):void;
