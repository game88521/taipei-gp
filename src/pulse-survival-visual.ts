import * as THREE from 'three';
import type {SurvivalState} from '../shared/pulse-survival';
/** Rex <game88521@gmail.com>. One static objective marker, shared by play and anonymous replay. */
export function createPulseSurvivalVisual(parent:THREE.Group){
 const group=new THREE.Group(),geometry=new THREE.RingGeometry(8.6,9,40),material=new THREE.MeshBasicMaterial({color:0x58e0c7,side:THREE.DoubleSide,transparent:true,opacity:.85,depthWrite:false}),ring=new THREE.Mesh(geometry,material);group.name='pulse-survival-course';ring.rotation.x=-Math.PI/2;group.add(ring);parent.add(group);group.visible=false;
 const arrowGeometry=new THREE.ConeGeometry(1.2,3.5,4),arrowMaterial=new THREE.MeshBasicMaterial({color:0xffd977}),arrow=new THREE.Mesh(arrowGeometry,arrowMaterial);arrow.rotation.x=Math.PI/2;arrow.position.y=2.5;group.add(arrow);
 return{update(s:SurvivalState|null){const target=s&&!s.finished?s.checkpoints[s.stage]:null;group.visible=!!target;if(target){group.position.set(target.x,target.y+.15,target.z);arrow.rotation.z=-target.h;material.color.setHex(s!.timeLeftMs<15000?0xff9a6a:0x58e0c7);}},dispose(){parent.remove(group);geometry.dispose();material.dispose();arrowGeometry.dispose();arrowMaterial.dispose();}};
}
