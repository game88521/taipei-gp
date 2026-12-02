import {mountAsterPartyPlan} from './aster-party-plan-ui';
import {PULSE_PARTY_VERSION,PULSE_PARTY_MODES,pulsePartyAllowed} from '../shared/pulse-party';
import {PARTY_LABELS} from '../shared/aurora-social';
import type {ExpeditionSocialClient} from './expedition-social-client';
/** Rex <game88521@gmail.com>. A stable seat remains attached to its original player through team changes. */
export function mountPulseParty(client:ExpeditionSocialClient){
 const root=document.createElement('section');root.id='pulse-party';root.setAttribute('aria-label','跨模式好友派對');
 const title=document.createElement('h2');title.textContent='跨模式好友派對';
 const note=document.createElement('p');note.textContent='同房連玩八種玩法；搶旗、據點、配送需要四位真人。個人積分跟隨原隊員，輪換時另列每組搭檔積分。最多20場，站間可保存續局。';
 const status=document.createElement('p');status.id='pulse-party-status';status.setAttribute('role','status');
 const policy=document.createElement('select');policy.id='pulse-party-policy';policy.setAttribute('aria-label','派對分隊方式');for(const [value,label] of [['fixed','固定搭檔'],['rotate','每場團隊賽輪換搭檔']]){const o=document.createElement('option');o.value=value;o.textContent=label;policy.append(o);}
 const button=(id:string,label:string,fn:()=>void)=>{const b=document.createElement('button');b.type='button';b.className='ghost-btn';b.id='pulse-party-'+id;b.textContent=label;b.onclick=fn;b.style.minHeight='44px';return b;};
 const enable=button('enable','啟用八模式派對',()=>client.party('party-enable',{pulsePartyVersion:PULSE_PARTY_VERSION,teamPolicy:policy.value,...planEditor.enableFields()}));
 const choice=document.createElement('select');choice.id='pulse-party-mode';choice.setAttribute('aria-label','下一場派對玩法');for(const m of PULSE_PARTY_MODES){const o=document.createElement('option');o.value=m;o.textContent=PARTY_LABELS[m];choice.append(o);}
 const planEditor=mountAsterPartyPlan(client,choice);
 const vote=button('vote','投票／更改選擇',()=>{const p=client.room?.party;if(p)client.party('party-vote',{mode:choice.value,ballot:p.ballot,...planEditor.voteFields()});});
 const next=button('next','依投票切換下一場',()=>client.party('party-next'));
 const finish=button('finish','結束這段自由巡航',()=>client.party('party-finish'));
 const end=button('end','結束派對',()=>{if(confirm('確定結束派對？需要保留積分時請先下載。'))client.party('party-end');});
 const download=button('export','下載活動積分',()=>{const p=client.room?.party;if(!p)return;const u=URL.createObjectURL(new Blob([JSON.stringify({app:'taipei-gp-party-results',v:2,party:p},null,2)],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download='taipei-party-results.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),0);});
 const scores=document.createElement('ol');scores.id='pulse-party-scores';const teams=document.createElement('ul');teams.id='pulse-party-teams';const history=document.createElement('details'),sum=document.createElement('summary'),rounds=document.createElement('ol');sum.textContent='各場結果';history.append(sum,rounds);
 const rules=document.createElement('p');rules.textContent='團隊勝5／和3／敗1分；定向只計成功返回者5／3／1分；巡遊完成各3分；警匪勝3／敗1；王冠5／3／1。退出或伺服器中斷0分。票數相同依選單順序決定，切場後全員重新準備。';
 root.append(title,note,status,policy,enable,choice,planEditor.root,vote,next,finish,download,end,scores,teams,history,rules);let last='';
 function render(){const r=client.room,p=r?.party,active=p?.v===PULSE_PARTY_VERSION,host=r?.hostId===client.selfId,idle=!!r&&['lobby','finished'].includes(r.phase),gated=client.controlGated||client.status!=='connected';root.hidden=!r||p!==undefined&&!active||!client.pulsePartySupported&&!active;if(root.hidden)return;planEditor.render();
  policy.hidden=enable.hidden=!!p||!host;policy.disabled=gated||!idle;enable.disabled=gated||!idle||!client.pulsePartySupported||!pulsePartyAllowed(r?.mode,r?.players.length??0)||!!r?.players.some(q=>!q.connected);
  for(const e of[choice,vote,next,finish,download,end,scores,teams,history,rules])e.hidden=!active;
  if(!active){status.textContent='全員更新並連線後，房主可選固定或輪換搭檔，再啟用。';return;}
  const mySlot=r!.players.find(q=>q.id===client.selfId)?.slot,mySeat=p.teams.seats.find(q=>q.slot===mySlot)?.seat,mine=p.votes.find(q=>q.slot===mySeat),key=p.ballot+':'+(mine?.mode??'');
  for(const o of choice.options)o.disabled=!pulsePartyAllowed(o.value,r!.players.length);if(key!==last){last=key;if(mine)choice.value=mine.mode;if(choice.selectedOptions[0]?.disabled)choice.value='cruise';}
  choice.disabled=vote.disabled=gated||!idle||p.rounds.length>=20;next.hidden=!host;next.disabled=gated||!idle||p.rounds.length>=20||p.votes.length!==r!.players.length||r!.players.some(q=>!q.connected);end.hidden=!host;end.disabled=gated||!idle;finish.hidden=!host||r!.mode!=='cruise'||r!.phase!=='running';finish.disabled=gated||r!.players.some(q=>Math.hypot(q.pose.vx,q.pose.vz)>2);
  status.textContent=(p.teams.policy==='rotate'?'輪換搭檔':'固定搭檔')+' · 完成 '+p.rounds.length+'/20場 · 投票 '+p.votes.length+'/'+r!.players.length+(p.selected?' · '+PARTY_LABELS[p.selected]:'')+(idle?' · 全員投票後可切場':' · 比賽結束後開放投票');
  const name=(seat:number)=>p.teams.seats.find(q=>q.seat===seat)?.name??'原隊員';scores.replaceChildren(...[...p.scores].sort((a,b)=>b.points-a.points||a.slot-b.slot).map(q=>{const li=document.createElement('li');li.textContent=name(q.slot)+' · '+q.points+'分';return li;}));
  teams.replaceChildren(...p.teams.pairings.map(q=>{const li=document.createElement('li');li.textContent=q.seats.map(name).join('＋')+' · '+q.points+'分／'+q.played+'場';return li;}));
  rounds.replaceChildren(...p.rounds.map(q=>{const li=document.createElement('li');li.textContent='第'+q.number+'場 '+PARTY_LABELS[q.mode]+(q.settings?'／'+q.settings.weather+(q.settings.route?'／'+q.settings.route:''):'')+' · '+q.awards.map(a=>name(a.slot)+' +'+a.points).join('／');return li;}));
 }
 return{root,render};
}
