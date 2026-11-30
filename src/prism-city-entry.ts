import {MultiplayerEntryWait,entryWaitText} from './multiplayer-entry';

/** Only a transport greeting may be retried. An admission request is never sent twice. */
export class CityServiceWait {
  private waiter: MultiplayerEntryWait;
  constructor(changed: (text: string) => void) {
    this.waiter=new MultiplayerEntryWait(()=>{if(this.waiter.active)changed(entryWaitText(this.waiter.state));});
  }
  get active(){return this.waiter.active;}
  cancel(){return this.waiter.cancel();}
  async open(connect:(committed:()=>void)=>Promise<void>,disconnect:()=>void){
    if(this.waiter.active)throw Error('正在等待連線，請稍候或先取消。');
    let committed=false,cleaned=false;
    const cleanup=()=>{if(!cleaned){cleaned=true;disconnect();}};
    try { await this.waiter.open({
      connect:()=>connect(()=>{committed=true;}),disconnect:cleanup,
      retryable:error=>!committed && !(error instanceof Error &&
        (('kind' in error && error.kind==='fatal') || /版本|格式|驗證|尚未設定|不相容/.test(error.message))),
    }); } catch(error) { cleanup(); throw error; }
  }
}
