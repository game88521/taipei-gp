// Rex <game88521@gmail.com>. Only this authority mutates flag ownership or scores.
import {CTF_VERSION,CTF_TARGET,CTF_RETURN_MS,CTF_LOCK_MS,ctfTeam,ctfOther,ctfNear} from '../shared/lantern-ctf.ts';
import {createConvoy} from './frontier-convoy-service.mjs';
export function createCtf(roads){
 const leg=createConvoy(roads,'south-loop').legs[0],red={...leg.start};delete red.name;
 let traveled=0,blue=null;for(let i=1;i<leg.path.length;i++){const a=leg.path[i-1],b=leg.path[i],d=Math.hypot(b[0]-a[0],b[1]-a[1]);if(d>.001&&traveled+d>=360){const t=(360-traveled)/d;blue={x:a[0]+(b[0]-a[0])*t,z:a[1]+(b[1]-a[1])*t,y:leg.ys[i-1]+(leg.ys[i]-leg.ys[i-1])*t,h:Math.atan2(a[0]-b[0],a[1]-b[1])};break;}traveled+=d;}
 if(!blue||Math.hypot(red.x-blue.x,red.z-blue.z)<40)throw Error('搶旗基地無法連接真道路');
 return{v:CTF_VERSION,bases:{red,blue},flags:[],scores:{red:0,blue:0},winner:null,events:0};
}
export {resetCtf,ctfSnapshot,dropCtf,finishCtf,stepCtf} from '../shared/orbit-ctf-authority.mjs';
