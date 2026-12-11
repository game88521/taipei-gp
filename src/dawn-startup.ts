/** Rex <game88521@gmail.com>. A shared scene job with independently cancellable entry intents. */
export type DawnStartupMark='home-interactive'|'mode-data-ready'|'first-drive';
export class DawnStartupMetrics{
 private times:Partial<Record<DawnStartupMark,number>>={};
 constructor(private now:()=>number=()=>performance.now()){}
 mark(name:DawnStartupMark){if(this.times[name]===undefined)this.times[name]=this.now();}
 report(){return{schema:1 as const,milestones:{...this.times},clock:'performance.now' as const,realPhoneUsed:false as const};}
}
export class DawnScenePreparation{
 private job:Promise<boolean>|null=null;
 ready=false;error='';attempts=0;
 constructor(private load:()=>Promise<unknown>,private changed?:(loading:boolean,error:string)=>void){}
 get loading(){return this.job!==null;}
 async request(current:()=>boolean=()=>true):Promise<boolean>{
  if(this.ready)return current();
  if(!this.job){
   this.attempts++;this.error='';this.changed?.(true,'');
   this.job=Promise.resolve().then(this.load).then(()=>{this.ready=true;return true;},error=>{this.error=error instanceof Error?error.message:'場景尚未準備完成';return false;}).finally(()=>{this.job=null;this.changed?.(false,this.error);});
  }
  const ready=await this.job;return ready&&current();
 }
}
