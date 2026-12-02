import {CONTROL_KEY,bindableCode,connectedStandardPad,padSteering,readControlPreferences} from './input';
/** Tracks physical releases independently of Input.read(), which intentionally returns zero in menus. */
export class AsterReleaseLatch{
 private keys=new Set<string>();private pointers=new Set<number>();private lastBusy:number;
 constructor(now:number){this.lastBusy=now;}
 key(code:string,down:boolean,now:number){if(!bindableCode(code))return;if(down)this.keys.add(code);else this.keys.delete(code);this.lastBusy=now;}
 pointer(id:number,down:boolean,now:number){if(down)this.pointers.add(id);else if(!this.pointers.delete(id))return;this.lastBusy=now;}
 reset(now:number){this.lastBusy=now;}
 blur(now:number){this.keys.clear();this.pointers.clear();this.lastBusy=now;}
 ready(now:number,padNeutral=true,extraNeutral=true){if(this.keys.size||this.pointers.size||!padNeutral||!extraNeutral){this.lastBusy=now;return false;}return now-this.lastBusy>=650;}
}
export function mountAsterReleaseGuard(extraNeutral:()=>boolean=()=>true){
 const latch=new AsterReleaseLatch(performance.now()),removers:(()=>void)[]=[];let config=readControlPreferences().config;const listen=(type:string,handler:EventListener)=>{window.addEventListener(type,handler,true);removers.push(()=>window.removeEventListener(type,handler,true));};
 listen('keydown',e=>latch.key((e as KeyboardEvent).code,true,performance.now()));listen('keyup',e=>latch.key((e as KeyboardEvent).code,false,performance.now()));
 listen('pointerdown',e=>{const p=e as PointerEvent;if(p.target instanceof Element&&p.target.closest('#gas,#brake,#steer-l,#steer-r,#btn-drift,#pad'))latch.pointer(p.pointerId,true,performance.now());});
 for(const type of['pointerup','pointercancel'])listen(type,e=>latch.pointer((e as PointerEvent).pointerId,false,performance.now()));
 // Capturing focus/blur also observes descendant controls. Only a real window transition
 // may reset the physical-release interval; focusing the confirmation button must preserve it.
 listen('blur',e=>{if(e.target===window)latch.blur(performance.now());});listen('focus',e=>{if(e.target===window)latch.reset(performance.now());});
 listen('gp-controls-updated',()=>{config=readControlPreferences().config;});listen('storage',e=>{const key=(e as StorageEvent).key;if(key===CONTROL_KEY||key===null)config=readControlPreferences().config;});
 function ready(){const pad=config.gamepad.enabled?connectedStandardPad():null,padNeutral=!pad||padSteering(pad.axes[0],config.gamepad.deadzone)===0&&![0,1,2,6,7].some(i=>!!pad.buttons[i]?.pressed||(pad.buttons[i]?.value??0)>=.4);return latch.ready(performance.now(),padNeutral,!document.hidden&&document.hasFocus()&&extraNeutral());}
 return{ready,reset(){latch.reset(performance.now());},dispose(){for(const remove of removers)remove();latch.blur(performance.now());}};
}
