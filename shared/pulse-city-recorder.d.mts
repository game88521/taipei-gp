import type {CityReplayArchive,CityReplayDescriptor,CityReplayMode} from './frontier-city-replay.ts';
export class CityReplayRecorder{
 constructor(options:{source:'social'|'duty';mode:CityReplayMode});
 key:string;complete:boolean;data:CityReplayArchive;text:string|null;
 reset():void;descriptor():CityReplayDescriptor;
 sample(now:number,rows:Record<string,unknown>[],extra?:Record<string,unknown>):boolean;
 event(now:number,type:string,keys?:string[],detail?:string):boolean;
 finish(now:number,reason?:string):CityReplayDescriptor;
}
