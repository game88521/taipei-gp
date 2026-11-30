import type {FreeCar} from '../src/freecar.ts';
import type {CtfState} from './lantern-ctf.ts';
import type {SocialInput} from './expedition-social.ts';
import type {CtfPractice} from './prism-city-modes.ts';
import type {CtfAuthorityActor} from './orbit-ctf-authority.mjs';
export const PULSE_CTF_AI_VERSION:'pulse-ctf-ai-v1';
export function createPulseAi(raw:unknown,version:unknown):'casual'|'tactical';
export class CtfRoadDriver{constructor(difficulty?:'casual'|'tactical'|'legacy');input(car:FreeCar,goal:{x:number;y:number;z:number},roads:unknown,at:number):SocialInput}
export interface PracticeActor extends CtfAuthorityActor{car:FreeCar;botDriver?:CtfRoadDriver|null}
export interface PracticeRoom{practice:CtfPractice;ctf:CtfState;startAt:number;players:Map<string,PracticeActor>;aiDifficulty?:'casual'|'tactical'}
export function pulsePracticeGoal(r:PracticeRoom,p:PracticeActor):{role:string;goal:{x:number;y:number;z:number}};
export function createPractice(raw:unknown,version:unknown):CtfPractice;
export function practiceInput(r:PracticeRoom,p:PracticeActor,roads:unknown,at:number):SocialInput;
export function practiceEvent(r:PracticeRoom,type:string,keys:string[],detail:string):void;
