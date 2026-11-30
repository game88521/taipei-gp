// Rex <game88521@gmail.com>. Browser-independent rendering flags; never affect physics.
let reducedMotion=false,reducedFlashes=false;
export const prismReduceMotion=()=>reducedMotion;
export const prismReduceFlashes=()=>reducedFlashes;
export function setPrismComfortEffects(motion:boolean,flashes:boolean){reducedMotion=motion;reducedFlashes=flashes;}
