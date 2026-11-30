/** Rex <game88521@gmail.com>. Shared NG3/NG4 transport recovery; gameplay intents are never queued. */
import {CityAutoResume,CityResumeError} from './frontier-city-reconnect';
export class OrbitCityRecovery{
 readonly auto:CityAutoResume;private manual=false;private confirming=false;
 constructor(h:{resume(signal:AbortSignal):Promise<void>;abort():void;eligible():boolean;changed():void}){
  this.auto=new CityAutoResume({resume:signal=>h.resume(signal),abortTransport:h.abort,eligible:h.eligible,changed:h.changed});
 }
 get state(){return this.auto.state;}
 get gated(){return this.manual||this.auto.gated;}
 lost(){this.manual=true;this.confirming=false;this.auto.start();}
 manualStart(){this.auto.cancel('改為手動續接，先前自動嘗試已停止。');this.manual=true;this.confirming=false;}
 restored(){this.manual=true;this.auto.restored();}
 requestedConfirmation(){this.confirming=true;}
 observe(needsConfirm:boolean){if(this.confirming&&!needsConfirm){this.confirming=false;this.manual=false;if(!this.auto.confirm())this.auto.reset();}}
 reset(){this.confirming=false;this.manual=false;this.auto.reset();}
 cancel(){this.auto.cancel('已取消自動續接；原15秒期限內仍可手動續接。');}
 dispose(){this.auto.dispose();}
}
export const orbitResumeError=(message:string,code='')=>new CityResumeError(message,code&&code!=='SEAT_BUSY'?'fatal':'retryable',code);
