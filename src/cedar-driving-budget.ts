// Rex <game88521@gmail.com>. Reused presentation buffers; never advances simulation.
export interface CedarHeard {key:string;voice:string;x:number;z:number;vx:number;vz:number;rpm:number;load:number;d:number}
const distanceOrder=(a:CedarHeard,b:CedarHeard)=>a.d-b.d;
/** The returned list is consumed synchronously by Sound; its records are reused next sample. */
export class CedarHeardPool {
 private pool:CedarHeard[]=[];private list:CedarHeard[]=[];private count=0;
 reset(){this.count=0;this.list.length=0;}
 add(key:string,voice:string,x:number,z:number,vx:number,vz:number,rpm:number,load:number,d:number){
  const index=this.count++,row=this.pool[index]??(this.pool[index]={key:'',voice:'',x:0,z:0,vx:0,vz:0,rpm:0,load:0,d:0});
  row.key=key;row.voice=voice;row.x=x;row.z=z;row.vx=vx;row.vz=vz;row.rpm=rpm;row.load=load;row.d=d;this.list[index]=row;
 }
 audible(limit=180){this.list.sort(distanceOrder);let size=this.list.length;while(size&&this.list[size-1].d>=limit)size--;this.list.length=size;return this.list;}
 get allocatedRows(){return this.pool.length;}
}
interface CedarNavPoint{x:number;y:number;z:number}
/** Routes are immutable within their authoritative run ID; next checkpoint is dynamic. */
export class CedarNavCache {
 private key:string|null=null;
 private view:{path:[number,number][];ys:number[];next:[number,number]}={path:[],ys:[],next:[0,0]};
 read(runId:string,points:readonly CedarNavPoint[],next:CedarNavPoint){
  if(this.key!==runId){this.key=runId;this.view={path:points.map(p=>[p.x,p.z]),ys:points.map(p=>p.y),next:[next.x,next.z]};}
  this.view.next[0]=next.x;this.view.next[1]=next.z;return this.view;
 }
 clear(){this.key=null;this.view={path:[],ys:[],next:[0,0]};}
}
