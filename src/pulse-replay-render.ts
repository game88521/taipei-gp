/** Rex <game88521@gmail.com>. Presentation work counter; never a hardware FPS claim. */
export class PulseReplayRenderGate {
 private dirty=true;private samples=0;private rendered=0;private skipped=0;
 request(){this.dirty=true;}
 sample(state:{playing?:boolean;cameraMoving?:boolean;transient?:boolean}={}){this.samples++;if(this.dirty||state.playing||state.cameraMoving||state.transient){this.dirty=false;this.rendered++;return true;}this.skipped++;return false;}
 get requested(){return this.dirty;}
 get diagnostics(){return{samples:this.samples,rendered:this.rendered,skipped:this.skipped};}
}
