import {cedarTrainingSummary,sameCedarTrainingContext,type CedarTraining,type CedarTrainingContext,type CedarTrainingTask} from './cedar-training';
const make=<K extends keyof HTMLElementTagNameMap>(tag:K,text='')=>{const e=document.createElement(tag);e.textContent=text;return e;};
/** Rex <game88521@gmail.com>. Explicit task choices never start a lap as a side effect of viewing history. */
export function mountCedarTraining(host:HTMLElement,training:CedarTraining,hooks:{context():CedarTrainingContext;retry(task:CedarTrainingTask):void;verify(task:CedarTrainingTask):void}){
 const panel=make('details'),summary=make('summary','固定條件訓練紀錄與完整圈驗證'),body=make('div'),notice=make('p');panel.id='cedar-training';panel.className='feature-card';notice.setAttribute('role','status');panel.append(summary,make('p','每課題固定賽道版本、物理、車輛、規則、輔助、天候與目標。保留12個課題、各24次；倒帶另外標示，不列入完成率。練習不寫正式成績。完整圈按鈕會明確套用課題條件並開啟正常 TT，可產生正式有效圈。'),notice,body);host.append(panel);
 function render(){notice.textContent=training.message;body.replaceChildren();const tasks=training.tasks;if(!tasks.length){body.append(make('p','完成教練路段或下方獨立練習後，可在這裡比較多次表現。'));return;}
  for(const task of tasks){const row=make('article'),h=make('h3',task.config.segment.label),c=task.context,s=cedarTrainingSummary(task),same=sameCedarTrainingContext(c,hooks.context());
   row.dataset.trainingTask=task.id;row.append(h,make('p',`${c.circuit} · ${c.rules} · ${c.weather} · 輔助${c.assist?'開':'關'} · ${task.config.flying?'飛行':'靜止'}起跑`),make('p',`目標 ${task.config.targetTime===null?'未設時間':task.config.targetTime.toFixed(3)+'秒'}／${task.config.targetExit===null?'未設出彎速度':task.config.targetExit.toFixed(1)+' km/h'} · ${same?'目前條件相同':'目前條件不同，重練會明確套用課題條件'}`),make('p',`${s.attempts}次嘗試 · 有效完成${s.completed}次（${(s.completionRate*100).toFixed(0)}%）· 達標${s.met}次 · 最快${s.bestTime===null?'—':s.bestTime.toFixed(3)+'秒'} · 最佳出彎${s.bestExit===null?'—':s.bestExit.toFixed(1)+' km/h'}`));
   const list=make('ol');for(const a of task.attempts.slice(-8).reverse())list.append(make('li',`${a.kind==='complete'?'完成':a.kind==='invalid'?'無效':a.kind==='cancelled'?'未完成離開':'條件改變，不比較'}${a.rewound?' · 使用倒帶':''}${a.time===null?'':` · ${a.time.toFixed(3)}秒`}${a.exitSpeed===null?'':` · ${a.exitSpeed.toFixed(1)} km/h`}`));row.append(list);
   const v=task.verification;row.append(make('p',v?(v.valid?`同條件完整有效 TT ${v.time.toFixed(3)}秒${v.baseline===null?'；建立本課題完整圈基準':` · 相對練前${v.time-v.baseline>=0?'+':''}${(v.time-v.baseline).toFixed(3)}秒`}`:'上次完整圈無效，沒有判定改善'):'尚未跑完同條件完整 TT；區段達標不代表整圈已改善。'));
   for(const[id,text,action]of[['retry','套用課題條件重練',()=>hooks.retry(task)],['verify','套用條件跑完整 TT',()=>hooks.verify(task)]]as const){const b=make('button',text);b.type='button';b.className='ghost-btn';b.dataset.trainingAction=id;b.style.minHeight='44px';b.onclick=action;row.append(b);}body.append(row);
  }
 }
 panel.addEventListener('toggle',()=>{if(panel.open)render();});render();return{panel,render};
}
