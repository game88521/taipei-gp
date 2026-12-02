/** One wall-clock schedule for step(), frame() and background callbacks; never catches up with a burst. */
export class AsterGameInputClock{
 private lastAt=-Infinity;private wasActive=false;
 allow(now:number,active:boolean){
  if(!Number.isFinite(now)||now<this.lastAt)return false;
  const release=this.wasActive&&!active;
  if(!release&&now-this.lastAt+1e-7<1000/30)return false;
  this.lastAt=now;this.wasActive=active;return true;
 }
 reset(){this.lastAt=-Infinity;this.wasActive=false;}
}
