/** Rex <game88521@gmail.com>. Arena visibility is reversible and does not delete city resources. */
import type {Object3D,Scene} from 'three';
export class DawnSceneIsolation{
 private previous=new Map<Object3D,boolean>();private enabled=false;
 constructor(private scene:Scene,private keep:ReadonlySet<Object3D>,private keepName='dawn-ball-scene'){}
 get active(){return this.enabled;}
 set(active:boolean){if(!active){if(!this.enabled)return;for(const[node,visible]of this.previous)node.visible=visible;this.previous.clear();this.enabled=false;return;}this.enabled=true;this.enforce();}
 enforce(){if(!this.enabled)return;for(const node of this.scene.children){if(this.keep.has(node)||node.name===this.keepName)continue;if(!this.previous.has(node))this.previous.set(node,node.visible);node.visible=false;}}
 dispose(){this.set(false);}
}
