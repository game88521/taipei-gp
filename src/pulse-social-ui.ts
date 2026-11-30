/** Rex <game88521@gmail.com>. Intention choices reference only objectives already public in this room. */
import type {SocialRoom} from '../shared/expedition-social';
import {COOP_STATIONS} from '../shared/nexus-coop';
import type {PulseTeamSignal} from '../shared/pulse-team-signals';
import type {PulseSignalUiState,PulseSignalTarget} from './pulse-ui';
export function pulseSocialLegend(mode:string|undefined){return mode==='orienteer'?'H 起終點 · 編號積分站，請沿道路前往':mode==='survival'?'依序前往編號補給站，請沿道路前往':mode==='dispatch'?'▲ 紅隊　◆ 藍隊 · 共用倉庫／公開貨單目的地':mode==='control'?'▲ 紅隊　◆ 藍隊 · 前往啟用據點，雙方爭奪時停分':mode==='ctf'?'▲ 紅隊　◆ 藍隊 · 箭頭指向目標，請沿道路前往':'箭頭指向公開目標，請沿道路前往';}
export function pulseSocialSignals(room:SocialRoom|null,selfId:string,supported:boolean,gated:boolean,offline:boolean,now:number,signals:PulseTeamSignal[]):PulseSignalUiState{
 const self=room?.players.find(p=>p.id===selfId),targets:PulseSignalTarget[]=[];
 if(room&&self){
  if(room.ctf)for(const team of ['red','blue'] as const)targets.push({id:'base-'+team,label:team==='red'?'▲ 紅隊基地':'◆ 藍隊基地',kinds:team===(self.slot%2===0?'red':'blue')?['defend','goto']:['claim','goto']});
  else if(room.control)targets.push({id:'point-'+('ABC'[room.control.active]),label:'目前據點'+('ABC'[room.control.active]),kinds:['defend','claim','goto']});
  else if(room.dispatch){targets.push({id:'depot',label:'H 共用倉庫',kinds:['defend','goto']});for(const order of room.dispatch.orders)if(!['delivered','expired'].includes(order.state))targets.push({id:order.id,label:room.dispatch.stations.find(s=>s.id===order.destination)?.name??order.id,kinds:order.state==='available'?['claim','goto']:['goto']});}
  else if(room.convoy)targets.push({id:'objective',label:room.convoy.leg.target.name,kinds:['goto']});
  else if(room.mode==='cruise')for(const station of COOP_STATIONS)targets.push({id:station.id,label:station.name,kinds:['goto']});
 }
 return{runKey:room?room.code+':'+room.runId+':'+room.revision:'',supported:supported&&!offline&&!!room&&['cruise','convoy','ctf','control','dispatch'].includes(room.mode),enabled:!!room&&room.phase==='running'&&!!self?.connected&&!self.outcome&&!gated,slot:self?.slot??-1,now,signals,targets};
}
/** No elapsed time, points-per-frame, protection countdown, dwell or deadline participates in an event key. */
export function pulseSocialEvent(room:SocialRoom|null,selfId:string):{key:string;text:string}|null{
 const self=room?.players.find(p=>p.id===selfId);if(!room||!self)return null;const phase=room.phase,text=phase==='lobby'?'房間準備中':phase==='countdown'?'即將起跑':phase==='finished'?'本場已結束':'比賽開始';let detail='',key='';
 if(phase==='lobby'){const waiting=room.players.filter(p=>!p.connected||!p.ready);return{key:'lobby:'+JSON.stringify(room.players.map(p=>[p.slot,p.connected,p.ready])),text:waiting.length?'等待 '+waiting.map(p=>'席位'+(p.slot+1)+(p.connected?'準備':'重新連線')).join('、'):'全員已準備，等待房主開始'};}
 if(room.ctf){const c=room.ctf;key=JSON.stringify([c.events,c.scores,c.flags.map(f=>[f.team,f.state,f.carrierSlot])]);detail='紅隊 '+c.scores.red+'，藍隊 '+c.scores.blue+'；'+c.flags.map(f=>(f.team==='red'?'紅':'藍')+'旗'+(f.state==='home'?'在基地':f.state==='dropped'?'掉落':'由席位'+(f.carrierSlot!+1)+'攜帶')).join('，');}
 else if(room.control){const c=room.control;key=c.active+':'+c.owner;detail='啟用據點'+('ABC'[c.active])+'，'+(c.owner==='contested'?'雙方爭奪，暫停計分':c.owner==='empty'?'等待占領':c.owner==='red'?'紅隊占領':'藍隊占領');}
 else if(room.convoy){const c=room.convoy,p=c.participants.find(p=>p.slot===self.slot);key=c.completed+':'+c.stop+':'+p?.arrived;detail='前往 '+c.leg.target.name+(p?.arrived?'；你已停妥，等候隊友':'');}
 else if(room.crown){const c=room.crown;key=c.holderSlot+':'+c.transfers;detail='持冠車手為席位'+(c.holderSlot===null?'尚未分配':c.holderSlot+1);}
 else if(room.mode==='chase'){key=self.outcome;detail=self.outcome==='captured'?'你已被攔截':self.outcome==='escaped'?'你已逃脫':self.role==='pursuer'?'你是追捕方':'你是逃跑方';}
 return{key:room.mode+':'+phase+':'+key,text:text+(detail?'；'+detail:'')};
}
