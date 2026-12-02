// Rex <game88521@gmail.com>. Fixed-step authoritative zone scoring; no client positions or timestamps.
import {CONTROL_VERSION,CONTROL_RADIUS,CONTROL_ROTATION_MS,CONTROL_DURATION_MS,controlTeam} from '../shared/prism-city-modes.ts';
import {createConvoy} from './frontier-convoy-service.mjs';
import {createCtf} from './lantern-ctf-service.mjs';
export function createControl(roads){
 const leg=createConvoy(roads,'south-loop').legs[0],points=[];
 for(const distance of[100,220,340]){let d=0;for(let i=1;i<leg.path.length;i++){const a=leg.path[i-1],b=leg.path[i],span=Math.hypot(b[0]-a[0],b[1]-a[1]);if(span>.001&&d+span>=distance){const t=(distance-d)/span;points.push({x:a[0]+(b[0]-a[0])*t,z:a[1]+(b[1]-a[1])*t,y:leg.ys[i-1]+(leg.ys[i]-leg.ys[i-1])*t,h:Math.atan2(b[0]-a[0],b[1]-a[1])});break;}d+=span;}}
 if(points.length!==3||points.some((p,i)=>points.some((q,j)=>j>i&&Math.hypot(p.x-q.x,p.z-q.z)<35)))throw Error('據點無法連接三個不同的真道路位置');
 return{v:CONTROL_VERSION,points,bases:createCtf(roads).bases,active:0,nextAt:0,owner:'empty',events:0,scores:{red:0,blue:0},winner:null};
}
export function resetControl(r){const c=r.control;if(!c)return;c.active=0;c.nextAt=(r.startAt??0)+CONTROL_ROTATION_MS;c.owner='empty';c.events=0;c.scores={red:0,blue:0};c.winner=null;}
export function controlSnapshot(r){const c=r.control;if(!c)return undefined;return{v:c.v,points:c.points.map(p=>({...p})),active:c.active,nextAt:c.nextAt,owner:c.owner,events:c.events,scores:{red:Math.round(c.scores.red),blue:Math.round(c.scores.blue)},winner:c.winner};}
export function finishControl(r,reason){const c=r.control;if(!c)return;const scores={red:Math.round(c.scores.red),blue:Math.round(c.scores.blue)};c.winner=reason==='complete'?(scores.red===scores.blue?'draw':scores.red>scores.blue?'red':'blue'):null;}
export function stepControl(r,at,finish,event){
 const c=r.control;if(!c||r.phase!=='running')return;const all=[...r.players.values()];if(all.length!==4||all.some(p=>p.outcome)){finish('left',at);return;}
 // The interval ending exactly on a boundary belongs to the old zone.
 const elapsed=Math.max(0,Math.min(CONTROL_DURATION_MS,at-r.startAt)),active=Math.min(2,Math.floor(Math.max(0,elapsed-.001)/CONTROL_ROTATION_MS));
 if(c.active!==active){c.active=active;c.events++;event(at,'control',[],'control-rotate');}
 c.nextAt=Math.min(r.endsAt,r.startAt+(active+1)*CONTROL_ROTATION_MS);const target=c.points[active],present=all.filter(p=>(p.client||p.bot)&&!p.resumeGrant&&p.ctfConfirm!==false&&!p.outcome&&Math.hypot(p.car.x-target.x,p.car.z-target.z)<=CONTROL_RADIUS&&Math.abs(p.car.y-target.y)<1.5&&Math.hypot(p.car.vx,p.car.vz)<8),teams=new Set(present.map(p=>controlTeam(p.slot)));
 const owner=teams.size>1?'contested':teams.values().next().value??'empty';if(owner!==c.owner){c.owner=owner;c.events++;event(at,'control',present.map(p=>p.id),'control-'+owner);}
 if(owner==='red'||owner==='blue')c.scores[owner]+=Math.max(0,Math.min(1000/60,elapsed));
 for(const p of all)p.points=c.scores[controlTeam(p.slot)]/1000;
}
