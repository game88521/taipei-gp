/** Rex <game88521@gmail.com>. Detect silent OPEN transports without replaying gameplay intent. */
export interface PulseSnapshotWatchOptions {
 eligible():boolean; stalled():void; visible?():boolean; now?():number;
 timers?:{setTimeout(fn:()=>void,ms:number):unknown;clearTimeout(handle:unknown):void};
}
export class PulseSnapshotWatch {
 private armed=false;private disposed=false;private lastAt=0;private lastStamp=-Infinity;private lastNow=0;private timer:unknown=null;private foreground=true;
 private readonly timers:NonNullable<PulseSnapshotWatchOptions['timers']>;
 private readonly visibility=()=>{const visible=this.visible();if(visible&&!this.foreground)this.lastAt=this.now();this.foreground=visible;};
 constructor(private readonly options:PulseSnapshotWatchOptions,readonly timeoutMs=3500){this.timers=options.timers??{setTimeout:(fn,ms)=>{const timer=setTimeout(fn,ms);(timer as unknown as {unref?():void}).unref?.();return timer;},clearTimeout:timer=>clearTimeout(timer as ReturnType<typeof setTimeout>)};}
 private now(){const value=this.options.now?.()??performance.now();if(Number.isFinite(value))this.lastNow=Math.max(this.lastNow,value);return this.lastNow;}
 private visible(){return this.options.visible?.()??(typeof document==='undefined'||document.visibilityState!=='hidden');}
 start(stamp:number){this.stop();if(this.disposed||!Number.isFinite(stamp))return;this.armed=true;this.lastAt=this.now();this.lastStamp=stamp;this.foreground=this.visible();if(typeof document!=='undefined')document.addEventListener('visibilitychange',this.visibility);this.schedule();}
 observe(stamp:number){if(!this.armed||!Number.isFinite(stamp)||stamp<=this.lastStamp)return false;this.lastStamp=stamp;this.lastAt=this.now();return true;}
 private schedule(){if(!this.armed||this.disposed)return;this.timer=this.timers.setTimeout(()=>{this.timer=null;this.check();},250);}
 /** Public for deterministic clock tests; production uses one bounded timer. */
 check(){if(!this.armed||this.disposed)return;if(this.timer!==null){this.timers.clearTimeout(this.timer);this.timer=null;}this.visibility();if(!this.options.eligible()){this.stop();return;}if(this.foreground&&this.now()-this.lastAt>=this.timeoutMs){this.stop();this.options.stalled();return;}this.schedule();}
 stop(){this.armed=false;if(this.timer!==null){this.timers.clearTimeout(this.timer);this.timer=null;}if(typeof document!=='undefined')document.removeEventListener('visibilitychange',this.visibility);}
 dispose(){this.stop();this.disposed=true;}
 get active(){return this.armed;}
}
