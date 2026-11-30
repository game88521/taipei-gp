// Rex <game88521@gmail.com>. Spatially bounded, presentation-only city skyline batches.
import * as THREE from 'three';

export interface PrismCityLodStats {
  groups:number;instances:number;tileChanges:number;uploadBatches:number;scheduledFloats:number;
}
type Batch={mesh:THREE.InstancedMesh;base:Float32Array;visibleTiles:number;dirty:boolean};
type TileRange={batch:Batch;start:number;count:number;shown:boolean};

/** Merge still-pending GPU ranges too: a culled batch may not have uploaded last frame. */
export function prismAddUpdateRange(attribute:THREE.InstancedBufferAttribute,start:number,count:number){
  if(count<=0)return;
  const ranges=[...attribute.updateRanges,{start,count}].sort((a,b)=>a.start-b.start);
  attribute.clearUpdateRanges();
  let a=ranges[0].start,b=a+ranges[0].count;
  for(let i=1;i<ranges.length;i++){
    const next=ranges[i];
    if(next.start<=b)b=Math.max(b,next.start+next.count);
    else{attribute.addUpdateRange(a,b-a);a=next.start;b=a+next.count;}
  }
  attribute.addUpdateRange(a,b-a);
}

/** At most four adjacent tiles share a draw, retaining a useful frustum bound. */
export function buildPrismCityLod(scene:THREE.Scene,list:readonly (readonly number[])[],lod:readonly (readonly number[])[],material:THREE.Material,colors:readonly THREE.Color[]){
  const groups=new Map<string,number[]>(),tiles=new Map<number,TileRange>(),batches:Batch[]=[];
  const stats:PrismCityLodStats={groups:0,instances:0,tileChanges:0,uploadBatches:0,scheduledFloats:0};
  lod.forEach((data,i)=>{
    if(!data.length||!list[i])return;
    const key=`${Math.floor(list[i][0]/2)},${Math.floor(list[i][1]/2)}`;
    const ids=groups.get(key)??[];ids.push(i);groups.set(key,ids);
  });
  const geometry=new THREE.BoxGeometry(1,1,1).translate(0,.5,0),matrix=new THREE.Matrix4(),rotation=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0),position=new THREE.Vector3(),scale=new THREE.Vector3();
  // Keep the same stable per-building wall color as the old single batch.
  const offsets:number[]=[];let globalOffset=0;for(const data of lod){offsets.push(globalOffset);globalOffset+=data.length/6;}
  for(const[key,ids]of groups){
    const count=ids.reduce((sum,i)=>sum+lod[i].length/6,0),mesh=new THREE.InstancedMesh(geometry,material,count);
    mesh.name='prism-city-lod:'+key;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const batch:Batch={mesh,base:new Float32Array(0),visibleTiles:ids.length,dirty:false};let index=0;
    for(const id of ids){
      const data=lod[id],start=index;
      for(let j=0;j<data.length;j+=6,index++){
        rotation.setFromAxisAngle(up,data[j+4]/100);
        mesh.setMatrixAt(index,matrix.compose(position.set(data[j],-.6,data[j+1]),rotation,scale.set(Math.max(4,data[j+3]),data[j+5]+.6,Math.max(4,data[j+2]))));
        if(colors.length)mesh.setColorAt(index,colors[(offsets[id]+j/6)%colors.length]);
      }
      tiles.set(id,{batch,start,count:index-start,shown:true});
    }
    batch.base=new Float32Array(mesh.instanceMatrix.array as Float32Array);
    // Compute once before masking any tiles. Bounds must include tiles restored later.
    mesh.computeBoundingSphere();batches.push(batch);scene.add(mesh);stats.instances+=count;
  }
  if(!groups.size)geometry.dispose();
  stats.groups=batches.length;
  return{
    stats,
    show(id:number,on:boolean){
      const tile=tiles.get(id);if(!tile||tile.shown===on)return;
      const{batch,start,count}=tile,begin=start*16,length=count*16,attribute=batch.mesh.instanceMatrix,array=attribute.array as Float32Array;
      tile.shown=on;batch.visibleTiles+=on?1:-1;batch.mesh.visible=batch.visibleTiles>0;
      if(on)array.set(batch.base.subarray(begin,begin+length),begin);else array.fill(0,begin,begin+length);
      prismAddUpdateRange(attribute,begin,length);batch.dirty=true;stats.tileChanges++;stats.scheduledFloats+=length;
    },
    flush(){for(const batch of batches)if(batch.dirty){batch.mesh.instanceMatrix.needsUpdate=true;batch.dirty=false;stats.uploadBatches++;}},
  };
}
