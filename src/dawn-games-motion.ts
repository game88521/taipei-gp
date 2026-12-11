/** Presentation only: reach each received target within 100ms; never extrapolate. */
export class DawnVisualMotion<T extends {x:number;y:number;z:number}>{
 private value:T|null=null;private from:T|null=null;private target:T|null=null;private elapsed=0;private key='';
 constructor(private readonly jump=12){}
 sample(target:T,key:string,dt:number,immediate=false):T{
  const snap=immediate||!this.value||key!==this.key||!Number.isFinite(dt)||dt>.25||Math.hypot(target.x-this.value.x,target.z-this.value.z)>this.jump||Math.abs(target.y-this.value.y)>3;
  this.key=key;
  if(snap){this.value={...target};this.from={...target};this.target={...target};this.elapsed=.1;return this.value;}
  if(!this.target||Object.keys(target).some(k=>target[k as keyof T]!==this.target![k as keyof T])){this.from={...this.value!};this.target={...target};this.elapsed=0;}
  this.elapsed=Math.min(.1,this.elapsed+Math.max(0,dt));const t=this.elapsed/.1;
  for(const k of Object.keys(target) as (keyof T)[]){const a=this.from![k],b=this.target![k];if(typeof a!=='number'||typeof b!=='number')continue;this.value![k]=(k==='h'?a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t:a+(b-a)*t) as T[keyof T];}
  return this.value!;
 }
 clear(){this.value=this.from=this.target=null;this.key='';this.elapsed=0;}
}
