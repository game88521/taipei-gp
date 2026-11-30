/** Rex <game88521@gmail.com>. Coach advice launches isolated practice from measured reference data. */
import {interpolateCoach,type CoachTrace} from './tt-coach';
import type {PracticeConfig} from './tt-practice';
export interface CoachPracticeAdvice {from:number;to:number;loss:number}
export function buildCoachPractice(tip:CoachPracticeAdvice,reference:CoachTrace|null,length:number):PracticeConfig|null {
 if(!reference||!Number.isFinite(length)||length<=0||![tip.from,tip.to,tip.loss].every(Number.isFinite)||tip.loss<=0||tip.from<0||tip.to>length||tip.to-tip.from<1||reference.points.length<2||reference.points.length>4096)return null;
 let priorS=-Infinity,priorT=-Infinity;
 for(const p of reference.points){if(![p.s,p.t,p.v].every(Number.isFinite)||p.s<0||p.s>length+40||p.t<0||p.t<priorT||p.s<priorS||p.v<0)return null;priorS=p.s;priorT=p.t;}
 const from=interpolateCoach(reference,tip.from),to=interpolateCoach(reference,tip.to);
 if(!from||!to)return null;const targetTime=to.t-from.t,targetExit=to.v*3.6;
 if(!(targetTime>0&&targetTime<=3600&&targetExit>0&&targetExit<=400))return null;
 return{segment:{id:'coach-segment',label:`教練建議 ${Math.round(tip.from)}～${Math.round(tip.to)} m`,start:tip.from,length:tip.to-tip.from},flying:true,targetTime,targetExit};
}
