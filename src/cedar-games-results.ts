// Rex <game88521@gmail.com>. Summaries never change rankings, wallet or saved progress.
import type {AsterGameRoom,AsterGamesReplay} from '../shared/aster-games';
export interface CedarAsterSummary{title:string;outcome:string;timing:string;details:string[];next:readonly string[]}
const reasons={complete:'完成',timeout:'超過六分鐘',disconnected:'隊友斷線超過15秒',safety:'目標安全值歸零',aborted:'有人離開，本場中斷',simulation:'伺服器模擬中斷','':'尚未結束'};
export function cedarAsterSummary(room:AsterGameRoom,replay:AsterGamesReplay|null=null):CedarAsterSummary|null{
 if(room.phase!=='finished')return null;
 const complete=room.reason==='complete',dual=room.mode==='dual',cooperative=dual&&room.actors.length===1;
 const outcome=complete?dual?cooperative?'合作完成':room.winner===null?'兩隊同分':'第'+(room.winner+1)+'隊勝出':'合作護送完成':reasons[room.reason];
 const details:string[]=[];
 if(dual)for(const actor of room.actors){const parts=actor.splits.map((time,index)=>'第'+(index+1)+'段 '+(time/1000).toFixed(2)+'秒');details.push('第'+(actor.team+1)+'隊 · '+parts.join('／')+' · '+(actor.splits.length===2?'有效駕駛合計 '+(actor.splits.reduce((sum,time)=>sum+time,0)/1000).toFixed(2)+'秒':'已完成 '+actor.splits.length+'/2 段'));}
 else{const target=room.actors.find(actor=>actor.id==='target');details.push('最終安全值 '+(room.escort?.safety??0).toFixed(1)+'/100','目標進度 '+(target?.next??0)+'/'+room.course.gates.length+' 個檢查點');}
 let finish:typeof room.events[number]|undefined;for(let i=room.events.length-1;i>=0;i--)if(room.events[i].kind==='finish'){finish=room.events[i];break;}const recorded=replay?.duration??finish?.t;
 const timing=recorded===undefined?'本場時間未記錄':recorded<3000?'起跑前中斷':'本場經過 '+((recorded-3000)/1000).toFixed(2)+'秒（含換手與等候；不含首次倒數）';
 if(replay?.truncated)details.push('軌跡完整；事件達上限，事件摘要可能截短。');
 details.push('不影響錢包、正式圈速或成就；接觸事件不判定肇責。');
 return{title:dual?cooperative?'雙人合作結果':'雙控兩隊結果':'合作護送結果',outcome,timing,details,next:dual?['觀看本場','再開一場','練習方向／油煞','選擇下一玩法']:['觀看本場','再開一場','選擇下一玩法']};
}
