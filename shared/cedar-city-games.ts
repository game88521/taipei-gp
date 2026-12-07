/** Rex <game88521@gmail.com>. Shared road geometry and controls; no network or storage. */
import {COOP_STATIONS} from './nexus-coop.ts';
import {ROAD_Y} from './orbit-road-offset.ts';
import type {WorkshopRoads} from '../src/nexus-workshop.ts';

export interface CedarPoint{x:number;y:number;z:number}
export interface CedarPose extends CedarPoint{h:number;vx:number;vz:number;w:number;vy:number;steer:number;pitch:number;roll:number}
export interface CedarControl{steer:number;throttle:boolean;brake:boolean;active:boolean}
export type CedarDualRole='steer'|'pedals';
export interface CedarCourse{map:string;id:string;path:CedarPoint[];gates:CedarPoint[];station:number;length:number}
export const cedarIdle=():CedarControl=>({steer:0,throttle:false,brake:false,active:false});
export const cedarObject=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x);
export const cedarExact=(x:Record<string,unknown>,fields:string)=>Object.keys(x).sort().join(',')===fields.split(',').sort().join(',');
export const cedarNumber=(x:unknown,min:number,max:number):x is number=>typeof x==='number'&&Number.isFinite(x)&&x>=min&&x<=max;
export const cedarInteger=(x:unknown,min:number,max:number):x is number=>cedarNumber(x,min,max)&&Number.isSafeInteger(x);
export function parseCedarControl(x:unknown,role:CedarDualRole|'driver'='driver'):CedarControl|null{
 if(!cedarObject(x)||!cedarExact(x,'steer,throttle,brake,active')||!cedarNumber(x.steer,-1,1)||typeof x.throttle!=='boolean'||typeof x.brake!=='boolean'||typeof x.active!=='boolean'||x.throttle&&x.brake||!x.active&&(x.steer!==0||x.throttle||x.brake)||role==='steer'&&(x.throttle||x.brake)||role==='pedals'&&x.steer!==0)return null;
 return{steer:x.steer,throttle:x.throttle,brake:x.brake,active:x.active};
}
export const cedarNeutral=(x:CedarControl)=>x.steer===0&&!x.throttle&&!x.brake;
export const cedarPose=(c:CedarPose):CedarPose=>({x:c.x,y:c.y,z:c.z,h:Math.atan2(Math.sin(c.h),Math.cos(c.h)),vx:c.vx,vz:c.vz,w:c.w,vy:c.vy,steer:c.steer,pitch:c.pitch,roll:c.roll});
export function validCedarPose(x:unknown):x is CedarPose{return cedarObject(x)&&cedarExact(x,'x,y,z,h,vx,vz,w,vy,steer,pitch,roll')&&cedarNumber(x.x,-12000,12000)&&cedarNumber(x.z,-12000,12000)&&cedarNumber(x.y,-100,700)&&cedarNumber(x.h,-Math.PI-1e-9,Math.PI+1e-9)&&['vx','vz','vy'].every(k=>cedarNumber(x[k],-150,150))&&cedarNumber(x.w,-10,10)&&cedarNumber(x.steer,-2,2)&&cedarNumber(x.pitch,-4,4)&&cedarNumber(x.roll,-4,4);}
export const cedarNear=(a:CedarPoint,b:CedarPoint,r=6)=>Math.hypot(a.x-b.x,a.z-b.z)<=r&&Math.abs(a.y-b.y)<1.5;
/** Includes actual contact separation, so it cannot skip a road layer or a distant gate. */
export function cedarCrossed(a:CedarPoint,b:CedarPoint,g:CedarPoint,r=9){const dx=b.x-a.x,dz=b.z-a.z;if(Math.hypot(dx,dz)>4||Math.abs(a.y-b.y)>1.2)return false;const t=Math.max(0,Math.min(1,((g.x-a.x)*dx+(g.z-a.z)*dz)/(dx*dx+dz*dz||1)));return cedarNear({x:a.x+dx*t,z:a.z+dz*t,y:a.y+(b.y-a.y)*t},g,r);}
/** The existing directed south-road route, sampled at actual arc distance. */
export function createCedarCourse(roads:WorkshopRoads,length=360):CedarCourse{
 if(![120,160,360].includes(length))throw Error('Cedar 路線長度無效');
 const a=COOP_STATIONS[0],b=COOP_STATIONS.find(p=>p.id==='station-6')!,from=roads.nearest(a.x,a.z,'ground',150),to=roads.nearest(b.x,b.z,'ground',150);
 if(!from||!to)throw Error('Cedar 起終點無法連接道路');
 const route=roads.route([from.id,to.id]),arc=[0];for(let i=1;i<route.path.length;i++)arc.push(arc.at(-1)!+Math.hypot(route.path[i][0]-route.path[i-1][0],route.path[i][1]-route.path[i-1][1]));
 if(arc.at(-1)!<length+20)throw Error('Cedar 可達道路長度不足');
 const at=(s:number):CedarPoint=>{let i=1;while(arc[i]<s)i++;const t=(s-arc[i-1])/(arc[i]-arc[i-1]||1);return{x:route.path[i-1][0]+(route.path[i][0]-route.path[i-1][0])*t,z:route.path[i-1][1]+(route.path[i][1]-route.path[i-1][1])*t,y:route.ys[i-1]+(route.ys[i]-route.ys[i-1])*t+ROAD_Y};};
 const gates=Array.from({length:length/20},(_,i)=>at((i+1)*20));return{map:roads.stamp,id:'cedar-south-'+length+'-v1',path:Array.from({length:length/4+1},(_,i)=>at(i*4)),gates,station:gates.length/2-1,length};
}
export function validCedarCourse(x:unknown):x is CedarCourse{
 const point=(p:unknown)=>cedarObject(p)&&cedarExact(p,'x,y,z')&&cedarNumber(p.x,-12000,12000)&&cedarNumber(p.z,-12000,12000)&&cedarNumber(p.y,-100,700);
 return cedarObject(x)&&cedarExact(x,'map,id,path,gates,station,length')&&typeof x.map==='string'&&/^roads-v1:[a-f0-9]{8}$/.test(x.map)&&typeof x.id==='string'&&/^cedar-south-(120|160|360)-v1$/.test(x.id)&&[120,160,360].includes(Number(x.length))&&x.id==='cedar-south-'+x.length+'-v1'&&Array.isArray(x.path)&&x.path.length===Number(x.length)/4+1&&x.path.every(point)&&Array.isArray(x.gates)&&x.gates.length===Number(x.length)/20&&x.gates.every(point)&&x.station===Number(x.length)/40-1;
}
