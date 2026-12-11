/** Rex <game88521@gmail.com>. Shared city adapters for Cedar's separate mode identities. */
import * as THREE from 'three';
import type {ExpeditionSocialOptions} from './expedition-social-ui';
import {WorkshopRoads} from './nexus-workshop';
import type {CityData} from './citydata';
import {FreeCar} from './freecar';
import {makeSedan,type CarModel} from './carModel';
import {setPrismHudBrief} from './prism-hud-focus';
import {finishBeaconModeLaunch} from './beacon-mode-launch';
import type {CedarCourse,CedarPose,CedarPoint} from '../shared/cedar-city-games';
import './cedar-games.css';
import './dawn-ui.css';
export type CedarHudId='practice'|'battle'|'rides'|'team-orienteer'|'dawn-hide'|'dawn-puzzle'|'dawn-ball';
export interface CedarCityUiOptions extends ExpeditionSocialOptions{city?():CityData|null;controlsReleased?():boolean;registerHud?(element:HTMLElement,id:CedarHudId,label:string):()=>void;endpoint?:string}
/** Uses the actual loaded city graph and collision world. Never a preview or flat-road fallback. */
export function createCedarCityAdapter(o:CedarCityUiOptions){let cached:WorkshopRoads|null=null;return async()=>{if(o.prepare&&!await o.prepare())throw Error('城市資源尚未就緒');const roads=o.roads?.()??cached??(o.city?.()?cached=new WorkshopRoads(o.city()!):null);if(!roads||!o.collider())throw Error('請先載入完整城市道路與碰撞資料');return{roads,collider:o.collider,surfaceAt:FreeCar.surface};};}
export const cedarElement=<K extends keyof HTMLElementTagNameMap>(tag:K,text='',id='')=>{const e=document.createElement(tag);e.textContent=text;if(id)e.id=id;return e;};
export const cedarButton=(id:string,text:string,action:()=>void)=>{const b=cedarElement('button',text,id);b.type='button';b.className='ghost-btn';b.dataset.dawnTone=/-leave$/.test(id)?'danger':'secondary';b.onclick=action;return b;};
export function cedarPanel(o:CedarCityUiOptions,id:string,title:string,description:string,hudId:CedarHudId){
 let opened=false,lastFocus:HTMLElement|null=null,lastPhase='',briefActive=false,lastBrief=-Infinity;const launch=cedarButton('btn-'+id,title,()=>{});launch.hidden=!o.isCity;o.host.append(launch);
 const overlay=cedarElement('div','',id+'-overlay');overlay.className='overlay hidden';overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-labelledby',id+'-title');
 const card=cedarElement('div');card.className='card wide cedar-card';const heading=cedarElement('h1',title,id+'-title');heading.tabIndex=-1;const status=cedarElement('p','',id+'-status'),announcer=cedarElement('p','',id+'-announcement');announcer.className='cedar-announcement';announcer.setAttribute('role','status');announcer.setAttribute('aria-live','polite');
 const body=cedarElement('div'),actions=cedarElement('div');actions.className='cedar-actions';const dismiss=cedarButton(id+'-close','關閉面板',()=>close());actions.append(dismiss);card.append(heading,cedarElement('p',description),status,announcer,body,actions);overlay.append(card);document.body.append(overlay);
 const highlight=()=>{const buttons=[...actions.querySelectorAll<HTMLButtonElement>('button')],priority=['-confirm','-start','-ready','-solo','-create','-join','-again'];let primary:HTMLButtonElement|undefined;for(const suffix of priority){primary=buttons.find(b=>b.id.endsWith(suffix)&&!b.hidden&&!b.disabled&&!b.textContent?.startsWith('取消'));if(primary)break;}for(const b of buttons)b.dataset.dawnPrimary=String(b===primary);};
 const actionObserver=new MutationObserver(highlight);actionObserver.observe(actions,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','disabled']});highlight();
 const hud=cedarElement('aside','',id+'-hud');hud.className='cedar-hud';hud.dataset.cedarLayoutDisplay='flex';hud.dataset.dawnHudGroup=hudId;hud.hidden=true;const hudText=cedarElement('span'),hudOpen=cedarButton(id+'-room','任務／角色／結果',()=>{});hud.append(hudText,hudOpen);document.body.append(hud);const unregister=o.registerHud?.(hud,hudId,title);
 function show(){if(!opened)lastFocus=document.activeElement as HTMLElement;opened=true;overlay.classList.remove('hidden');o.open();heading.focus({preventScroll:true});}
 function close(){if(!opened)return false;opened=false;overlay.classList.add('hidden');o.close();lastFocus?.focus({preventScroll:true});return true;}
 launch.addEventListener('click',()=>{const id=launch.dataset.beaconLaunchId;queueMicrotask(()=>finishBeaconModeLaunch(launch,id,opened));});
 function phase(key:string,text:string,focus?:HTMLElement){if(key===lastPhase)return;lastPhase=key;announcer.textContent=text;if(opened)queueMicrotask(()=>{if(opened)(focus??heading).focus({preventScroll:true});});}
 function updateBrief(active:boolean){if(!active){if(briefActive)setPrismHudBrief('main','');briefActive=false;return;}const now=performance.now();if(now-lastBrief<150)return;lastBrief=now;briefActive=true;setPrismHudBrief('main',hudText.textContent??title);}
 overlay.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();dismiss.click();}if(e.key==='Tab'){const controls=[...card.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),select:not(:disabled),summary')].filter(e=>e.getClientRects().length),first=controls[0],last=controls.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}}});
 return{launch,overlay,card,heading,status,body,actions,dismiss,hud,hudText,hudOpen,get opened(){return opened;},show,close,phase,updateBrief,dispose(){actionObserver.disconnect();updateBrief(false);unregister?.();overlay.remove();hud.remove();launch.remove();}};
}
function release(root:THREE.Object3D){const geometries=new Set<THREE.BufferGeometry>(),materials=new Set<THREE.Material>();root.traverse(n=>{const m=n as THREE.Mesh;if(m.geometry)geometries.add(m.geometry);if(m.material)for(const a of Array.isArray(m.material)?m.material:[m.material])materials.add(a);});for(const g of geometries)g.dispose();for(const m of materials)m.dispose();root.removeFromParent();}
export function cedarCityGraphics(o:CedarCityUiOptions,prefix:string){
 const group=new THREE.Group(),position=new THREE.Vector3();group.name=prefix+'-scene';group.visible=false;o.scene.add(group);const models=new Map<string,CarModel>();let line:THREE.Line|null=null,key='',path:[number,number][]=[],ys:number[]=[],target:CedarPoint|null=null,routeOverride:{key:string;path:[number,number][];ys:number[]}|null=null;const next:[number,number]=[0,0];
 const gate=new THREE.Mesh(new THREE.TorusGeometry(6,.18,6,32).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#68eeff'}));group.add(gate);
 function sync(course:CedarCourse,actors:{id:string;pose:CedarPose;color?:string}[],ownId:string,dt:number,checkpoint:number,visible:boolean){group.visible=visible;if(!visible)return;const routeKey=routeOverride?.key??course.map+':'+course.id;if(key!==routeKey){key=routeKey;if(line)release(line);line=null;path=routeOverride?.path??course.path.map(p=>[p.x,p.z]);ys=routeOverride?.ys??course.path.map(p=>p.y);if(path.length>=2){line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(path.map((p,i)=>new THREE.Vector3(p[0],ys[i]+.2,p[1]))),new THREE.LineBasicMaterial({color:'#68dcee'}));group.add(line);}}
  const own=actors.find(a=>a.id===ownId);if(own){const p=own.pose,c=o.car,t=Math.hypot(c.x-p.x,c.z-p.z)>40?1:Math.min(1,Math.max(0,dt)*14);c.x+=(p.x-c.x)*t;c.y+=(p.y-c.y)*t;c.z+=(p.z-c.z)*t;c.h+=Math.atan2(Math.sin(p.h-c.h),Math.cos(p.h-c.h))*t;for(const k of['vx','vz','w','vy','steer','pitch','roll']as const)c[k]=p[k];}
  const live=new Set<string>();for(const a of actors){live.add(a.id);let m=models.get(a.id);if(!m){m=makeSedan(a.color??'#8bd6ff');m.root.name=prefix+'-actor-'+a.id;m.root.position.set(a.pose.x,a.pose.y,a.pose.z);m.root.rotation.y=a.pose.h;models.set(a.id,m);group.add(m.root);}const p=a.id===ownId?o.car:a.pose,t=a.id===ownId||Math.hypot(m.root.position.x-p.x,m.root.position.z-p.z)>40?1:Math.min(1,Math.max(0,dt)*12);m.root.position.lerp(position.set(p.x,p.y,p.z),t);m.root.rotation.y+=Math.atan2(Math.sin(p.h-m.root.rotation.y),Math.cos(p.h-m.root.rotation.y))*t;m.body.rotation.set(p.pitch,0,p.roll);for(const w of m.steer)w.rotation.y=p.steer;for(const w of m.spin)w.rotation.x+=Math.hypot(p.vx,p.vz)*dt/.32;}for(const[id,m]of models)if(!live.has(id)){release(m.root);models.delete(id);}
  const g=target??course.gates[Math.min(checkpoint,course.gates.length-1)];gate.position.set(g.x,g.y+.3,g.z);gate.visible=!!target||checkpoint<course.gates.length;next[0]=g.x;next[1]=g.z;
 }
 function clear(){for(const m of models.values())release(m.root);models.clear();if(line)release(line);line=null;key='';path=[];ys=[];target=null;routeOverride=null;group.visible=false;}
 return{sync,clear,target(point:CedarPoint|null){target=point;},route(routeKey:string,routePath:[number,number][],routeYs:number[]){if(routeOverride?.key!==routeKey)routeOverride={key:routeKey,path:routePath,ys:routeYs};},navInfo:()=>key&&path.length>=2?{path,ys,next}:null,dispose(){clear();release(group);}};
}
