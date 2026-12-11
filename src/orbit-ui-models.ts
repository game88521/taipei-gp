// Rex <game88521@gmail.com>. Presentation data only; no storage, networking or game simulation.
export interface OrbitModeDescriptor{id:string;name:string;group:string;variant?:string}
export type OrbitModeFamily='race'|'city'|'team'|'flag'|'story'|'explore'|'workshop'|'drift';
export function orbitModeInfo(mode:OrbitModeDescriptor){
 const id=mode.id;
 const family:OrbitModeFamily=/ctf|control|dispatch/.test(id)?'flag':/story|branch/.test(id)?'story':/hunt|passport|orienteer/.test(id)?'explore':/workshop|school/.test(id)?'workshop':/tandem|drift/.test(id)?'drift':/crew|coop|navigator|convoy|shared-drive|ai-escort|cedar-(dual|escort|rides)|dawn-(puzzle|ball)/.test(id)?'team':/^(free|taxi|chase|cruise|crown|party|city-challenges|duty)$/.test(id)?'city':'race';
 const service=mode.id==='cedar-rides'?'hybrid':mode.group==='online'||mode.group==='coop'?'service':'offline';
 const goals:Record<OrbitModeFamily,string>={race:'沿路線挑戰圈速與名次',city:'在城市道路完成目標',team:'與隊友分工完成任務',flag:id==='dispatch'?'接單競爭，為隊伍累積成績':/control/.test(id)?'輪換占領據點，累積隊伍時間':'取旗返基地，攻防互相配合',story:/branch/.test(id)?'完成作業、選擇分支與結局':'沿路完成各階段劇情任務',explore:'觀察線索、規劃探索路線',workshop:'設定路線或練習駕駛技巧',drift:'掌握車距、路線與甩尾節奏'};
 const specific:Record<string,string>={free:'自由探索城市道路與街景',taxi:'接載乘客，沿道路抵達目的地',duty:'完成公車勤務或道路救援',passport:'造訪城市地點，收集探索紀錄',school:'以短關卡練習駕駛技巧',workshop:'自訂道路挑戰與劇本路線',navigator:'司機與領航員分工閱讀路書',endurance:'兩隊輪流交棒，挑戰長時間競速',championship:'跨地圖排位與正賽累積積分',cup:'四人單挑，爭奪決賽勝利',league:'完成循環對戰與三戰兩勝決賽','weekly-cup':'在每週截止前完成三站異步挑戰',split:'使用同一裝置，雙畫面同步競速','ctf-offline':'取旗返基地，與 AI 配合攻防','orienteer-solo':'自由挑選積分站，限時返回起點',orienteer:'自由挑選積分站，限時返回起點',dispatch:'共用貨單先搶先送，累積隊伍收入'};
 const cedar:Record<string,string>={'shared-drive':'方向與油煞分工，共駕一車並在站點交換角色','ai-escort':'保持護送距離與安全值，陪伴獨立 NPC 抵達終點','cedar-dual':'真人與 AI 各管方向或油煞，在真道路練習換手','cedar-escort':'兩隊交換護送與攔截，依固定兩回合規則決勝','cedar-orienteer':'隊友分頭取不同站，每站全隊只計一次，全員返家才入帳','cedar-rides':'單人或合作在途中接多組乘客，安排座位與繞路；成績分開','dawn-hide':'先躲藏，再依有限線索搜尋；兩回合交換角色','dawn-puzzle':'兩車同時操作機關，輪流通過閘門完成三關','dawn-ball':'以車推動獨立球體入門，進球後重新開球'};
 return{family,service,badge:service==='hybrid'?'單人可離線／合作需連線':service==='service'?'需連線服務':'可離線',goal:cedar[id]??specific[id]??goals[family]};
}
export interface OrbitTimelineMark{at:number;type:string;label:string}
export interface OrbitTimelineBucket{index:number;at:number;marks:OrbitTimelineMark[]}
export function orbitTimelineSlots(width:number){return Math.max(1,Math.min(24,Math.floor((Math.max(0,Number.isFinite(width)?width:0)+4)/48)));}
export function orbitTimelineMarks(durationMs:number,events:readonly OrbitTimelineMark[],bookmarks:readonly {at:number;label:string}[]=[]){
 const duration=Number.isFinite(durationMs)&&durationMs>0?durationMs:0;
 return[...events,...bookmarks.map(m=>({...m,type:'bookmark'}))].filter(m=>Number.isFinite(m.at)&&m.at>=0&&m.at<=duration&&typeof m.type==='string'&&typeof m.label==='string').map(m=>({at:m.at,type:m.type.slice(0,60),label:m.label.slice(0,160)})).sort((a,b)=>a.at-b.at);
}
export function orbitTimelineBuckets(durationMs:number,marks:readonly OrbitTimelineMark[],width:number):OrbitTimelineBucket[]{
 const slots=orbitTimelineSlots(width),duration=Math.max(1,Number.isFinite(durationMs)?durationMs:1),buckets=new Map<number,OrbitTimelineBucket>();
 for(const mark of marks){const index=Math.max(0,Math.min(slots-1,Math.floor(mark.at/duration*slots)));let bucket=buckets.get(index);if(!bucket){bucket={index,at:mark.at,marks:[]};buckets.set(index,bucket);}bucket.marks.push({...mark});}
 return[...buckets.values()].sort((a,b)=>a.index-b.index);
}
export function orbitTimelineSymbol(type:string){return type==='bookmark'?'◆':/score|finish/.test(type)?'★':/ctf|flag/.test(type)?'⚑':/collision|wall|contact/.test(type)?'!':/control/.test(type)?'◎':'•';}
export interface OrbitStoryStage{label:string;next:number|null;timeout:number|null;choices:readonly {label:string;next:number|null}[];ending:string}
export interface OrbitStoryEdge{from:number;to:number|null;kind:'next'|'choice'|'timeout';label:string;valid:boolean;terminal:'success'|'failure'|null}
export function orbitStoryGraph(stages:readonly OrbitStoryStage[]){
 if(stages.length>11)throw Error('分支總覽最多11站。');const edges:OrbitStoryEdge[]=[],problems:{stage:number;message:string}[]=[];
 for(const [i,s]of stages.entries()){
  const add=(to:number|null,kind:OrbitStoryEdge['kind'],label:string)=>{const valid=to===null||Number.isInteger(to)&&to>i&&to<stages.length;edges.push({from:i,to,kind,label,valid,terminal:to===null?kind==='timeout'?'failure':'success':null});if(!valid)problems.push({stage:i,message:`第${i+1}站的${label}須前往後續有效站點。`});};
  if(s.choices.length)for(const c of s.choices)add(c.next,'choice',c.label||'未命名選項');else add(s.next,'next','完成');add(s.timeout,'timeout','逾時');
 }
 const reachable=new Set<number>(stages.length?[0]:[]);for(let i=0;i<stages.length;i++)if(reachable.has(i))for(const edge of edges)if(edge.from===i&&edge.valid&&edge.to!==null)reachable.add(edge.to);
 return{nodes:stages.map((s,index)=>({index,label:s.label||`第${index+1}站`,ending:s.ending,reachable:reachable.has(index)})),edges,problems,unreachable:stages.map((_,i)=>i).filter(i=>!reachable.has(i))};
}
export type OrbitGarageView='orbit'|'front'|'side'|'rear';
export function orbitGarageZoom(value:number){return Number.isFinite(value)?Math.max(.8,Math.min(1.3,value)):1;}
export function orbitGarageCamera(radius:number,aspect:number,zoom:number,view:OrbitGarageView){
 const r=Math.max(.1,Number.isFinite(radius)?radius:1),a=Math.max(.1,Number.isFinite(aspect)?aspect:1),half=Math.min(14*Math.PI/180,Math.atan(Math.tan(14*Math.PI/180)*a)),distance=r/Math.sin(half)*1.3/orbitGarageZoom(zoom);
 const direction=view==='front'?[0,.24,1]:view==='side'?[1,.24,0]:view==='rear'?[0,.24,-1]:[.78,.3,.62],length=Math.hypot(...direction);
 return{x:direction[0]/length*distance,y:direction[1]/length*distance,z:direction[2]/length*distance,distance};
}
