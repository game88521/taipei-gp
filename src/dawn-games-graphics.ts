import * as THREE from 'three';
import {makeSedan,type CarModel} from './carModel';
import {DawnVisualMotion} from './dawn-games-motion';
import type {CedarCityUiOptions} from './cedar-city-ui';
import type {DawnArena,DawnPoint,DawnActor,DawnMode,DawnPose} from '../shared/dawn-games';
import type {DawnHideState} from '../shared/dawn-hide';
import type {DawnPuzzleState} from '../shared/dawn-puzzle';
import type {DawnBallState} from '../shared/dawn-ball';
export interface DawnVisualFrame{runId:string;mode:DawnMode;arena:DawnArena;viewerSlot:number;actors:DawnActor[];data:DawnHideState|DawnPuzzleState|DawnBallState}
export function dawnArenaPoint(arena:DawnArena,x:number,z:number,y=0):DawnPoint{const c=Math.cos(arena.h),s=Math.sin(arena.h);return{x:arena.center.x+c*x+s*z,y:arena.center.y+y,z:arena.center.z-s*x+c*z};}
function release(root:THREE.Object3D){const geometry=new Set<THREE.BufferGeometry>(),materials=new Set<THREE.Material>();root.traverse(n=>{const mesh=n as THREE.Mesh;if(mesh.geometry)geometry.add(mesh.geometry);for(const m of Array.isArray(mesh.material)?mesh.material:mesh.material?[mesh.material]:[])materials.add(m);});for(const g of geometry)g.dispose();for(const m of materials)m.dispose();root.removeFromParent();}
export function createDawnGraphics(o:CedarCityUiOptions,mode:string){
 const root=new THREE.Group(),marks=new THREE.Group();root.name='dawn-'+mode+'-scene';root.visible=false;root.add(marks);o.scene.add(root);const models=new Map<number,CarModel>(),motion=new Map<number,DawnVisualMotion<DawnPose>>(),ballMotion=new DawnVisualMotion<DawnPoint>(8);let signature='';
 const sphere=new THREE.Mesh(new THREE.SphereGeometry(1.25,16,12),new THREE.MeshStandardMaterial({color:'#fff4a2',roughness:.7}));sphere.name='dawn-ball-sphere';sphere.visible=false;root.add(sphere);
 const gate=new THREE.Mesh(new THREE.BoxGeometry(20,3,2),new THREE.MeshStandardMaterial({color:'#e6a870',transparent:true,opacity:.8}));gate.name='dawn-puzzle-gate';gate.visible=false;root.add(gate);
 function line(points:DawnPoint[],color:string){const item=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points.map(p=>new THREE.Vector3(p.x,p.y+.15,p.z))),new THREE.LineBasicMaterial({color}));marks.add(item);return item;}
 function ring(p:DawnPoint,r:number,color:string){const item=new THREE.Mesh(new THREE.RingGeometry(r-.15,r+.15,40).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide,transparent:true,opacity:.9,depthWrite:false}));item.position.set(p.x,p.y+.12,p.z);marks.add(item);return item;}
 function build(r:DawnVisualFrame){const key=r.runId+':'+r.mode+(r.mode==='puzzle'?':'+(r.data as DawnPuzzleState).level:'')+(r.mode==='hide'?':'+(r.data as DawnHideState).clues.map(c=>c.id+':'+c.expiresAt).join('|'):'');if(key===signature)return;signature=key;for(const n of [...marks.children])release(n);const a=r.arena;
  line([[-a.width/2,-a.length/2],[a.width/2,-a.length/2],[a.width/2,a.length/2],[-a.width/2,a.length/2],[-a.width/2,-a.length/2]].map(([x,z])=>dawnArenaPoint(a,x,z)), '#8ac6d1');
  if(r.mode==='ball'){const floor=new THREE.Mesh(new THREE.PlaneGeometry(a.width,a.length).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({color:'#23483d',roughness:1}));floor.position.set(a.center.x,a.center.y-.03,a.center.z);floor.rotation.y=a.h;marks.add(floor);line([dawnArenaPoint(a,-a.width/2,0),dawnArenaPoint(a,a.width/2,0)],'#e2f1e8');ring(a.center,8,'#e2f1e8');for(const sign of[-1,1]){line([dawnArenaPoint(a,-10,sign*a.length/2),dawnArenaPoint(a,-10,sign*a.length/2,4),dawnArenaPoint(a,10,sign*a.length/2,4),dawnArenaPoint(a,10,sign*a.length/2)],sign>0?'#83cfff':'#ffa4ad');}}
  if(r.mode==='puzzle'){const data=r.data as DawnPuzzleState;for(const pad of data.pads)ring(pad.point,pad.radius,pad.slot===r.viewerSlot?'#8ce5c2':'#e1b4ff');for(const goal of data.goals)ring(goal,3.5,'#ffe095');}
  if(r.mode==='hide')for(const clue of (r.data as DawnHideState).clues)ring(clue.center,clue.radius,'#ffe095');
 }
 function sync(r:DawnVisualFrame|null,visible:boolean,dt:number,immediate=false){root.visible=visible&&!!r;if(!r){clear();return;}build(r);const boundary=r.runId+':'+(r.mode==='ball'?(r.data as DawnBallState).goalSeq:r.mode==='puzzle'?(r.data as DawnPuzzleState).level+':'+(r.data as DawnPuzzleState).resets:(r.data as DawnHideState).round);
  // Privacy boundary: absence from actors destroys the model immediately. Player metadata never supplies poses.
  const allowed=new Set(r.actors.map(a=>a.slot));for(const[slot,model]of models)if(!allowed.has(slot)){release(model.root);models.delete(slot);motion.delete(slot);}
  for(const a of r.actors){let m=models.get(a.slot);if(!m){m=makeSedan(a.slot%2?'#ffa3ad':'#8bd6ff');m.root.name=`dawn-${mode}-actor-${a.slot}`;models.set(a.slot,m);motion.set(a.slot,new DawnVisualMotion<DawnPose>());root.add(m.root);}const p=motion.get(a.slot)!.sample(a.pose,boundary,dt,immediate||a.slot===r.viewerSlot);m.root.position.set(p.x,p.y,p.z);m.root.rotation.y=p.h;m.body.rotation.set(p.pitch,0,p.roll);for(const w of m.steer)w.rotation.y=p.steer;for(const w of m.spin)w.rotation.x+=Math.hypot(p.vx,p.vz)*Math.max(0,dt)/.32;if(a.slot===r.viewerSlot){const c=o.car;c.place(p.x,p.z,p.h,p.y);for(const k of['vx','vz','w','vy','steer','pitch','roll'] as const)c[k]=p[k];}}
  sphere.visible=r.mode==='ball';if(r.mode==='ball'){const b=(r.data as DawnBallState).ball,p=ballMotion.sample(dawnArenaPoint(r.arena,b.x,b.z,b.y),boundary,dt,immediate);sphere.position.set(p.x,p.y,p.z);}gate.visible=r.mode==='puzzle'&&!(r.data as DawnPuzzleState).gate.open;if(r.mode==='puzzle'){const g=(r.data as DawnPuzzleState).gate;gate.position.set(g.point.x,g.point.y+1.5,g.point.z);gate.rotation.y=g.h;}
 }
 function clear(){for(const model of models.values())release(model.root);models.clear();motion.clear();ballMotion.clear();for(const m of [...marks.children])release(m);signature='';sphere.visible=gate.visible=root.visible=false;}
 return{sync,clear,get actorSlots(){return[...models.keys()];},dispose(){clear();release(root);}};
}
