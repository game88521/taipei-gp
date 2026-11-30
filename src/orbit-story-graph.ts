// Rex <game88521@gmail.com>. Readable branch graph; authoring and driving use the existing NG4 definition.
import {orbitStoryGraph,type OrbitStoryStage} from './orbit-ui-models';
import './orbit-story-graph.css';
const make=<K extends keyof HTMLElementTagNameMap>(tag:K,text='')=>{const e=document.createElement(tag);e.textContent=text;return e;};
export function mountOrbitStoryGraph(o:{host:HTMLElement;focusStage(index:number,invalid?:boolean):void}){
 const root=make('section'),title=make('h3','NG4 劇情流程圖'),help=make('p','由上往下閱讀，每條箭頭列出完成、選擇或逾時去向。點站點可回到編輯欄位；這裡顯示劇情邏輯，路段仍須通過真道路檢查。'),legend=make('p','實線 → 完成　分叉 ⇢ 選擇　虛線 ⋯→ 逾時　✓ 成功結局　× 失敗結局'),issues=make('div'),graph=make('ol');
 root.className='orbit-story-graph';root.setAttribute('aria-label','NG4 劇情分支流程圖');issues.className='orbit-story-issues';issues.setAttribute('aria-live','polite');graph.className='orbit-story-nodes';root.append(title,help,legend,issues,graph);o.host.append(root);let key='',disposed=false;
 function station(index:number,text:string,invalid=false){const b=make('button',text);b.type='button';b.dataset.orbitGraphStage=String(index);b.onclick=()=>o.focusStage(index,invalid);return b;}
 function update(stages:readonly OrbitStoryStage[],extraProblems:readonly{stage:number;message:string}[]=[]){
  if(disposed)return;const next=JSON.stringify([stages,extraProblems]);if(key===next)return;key=next;graph.replaceChildren();issues.replaceChildren();
  const model=orbitStoryGraph(stages),problems=[...model.problems,...extraProblems];
  if(problems.length){issues.append(make('strong',`有 ${problems.length} 項需要修正`));for(const p of problems)issues.append(station(p.stage,p.message,true));}
  if(model.unreachable.length){issues.append(make('p',`無法從第1站抵達：${model.unreachable.map(i=>`第${i+1}站`).join('、')}。這些站點不會出現在任何分支路徑。`));}
  if(!stages.length){graph.append(make('li','先在工坊建立目的站點，這裡會顯示劇情分支。'));return;}
  for(const node of model.nodes){
   const li=make('li'),from=station(node.index,`第${node.index+1}站 · ${node.label}${node.reachable?'':' · 不可達'}`),routes=make('ul');li.className='orbit-story-node';li.dataset.reachable=String(node.reachable);from.className='orbit-story-source';routes.className='orbit-story-routes';
   for(const edge of model.edges.filter(e=>e.from===node.index)){
    const row=make('li'),kind=make('span',`${edge.kind==='next'?'→ 完成':edge.kind==='choice'?'⇢ 選擇':'⋯→ 逾時'}${edge.kind==='choice'?`「${edge.label}」`:''}`);row.dataset.kind=edge.kind;kind.className='orbit-story-route-kind';row.append(kind);
    if(!edge.valid){row.append(station(node.index,'! 無效去向，修正本站',true));row.dataset.invalid='true';}
    else if(edge.to!==null)row.append(station(edge.to,`→ 第${edge.to+1}站 · ${model.nodes[edge.to].label}`));
    else{const end=make('span',edge.terminal==='failure'?'× 失敗結局：作業逾時':`✓ 成功結局：${node.ending||'未命名結局'}`);end.className='orbit-story-terminal';end.dataset.terminal=edge.terminal??'';row.append(end);}
    routes.append(row);
   }
   li.append(from,routes);graph.append(li);
  }
 }
 return{root,update,dispose(){disposed=true;root.remove();}};
}
