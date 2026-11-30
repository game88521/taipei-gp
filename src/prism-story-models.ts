/** Rex <game88521@gmail.com>. Server-authoritative cooperative NG4 rules over reconstructed real roads. */
import {buildBranchPlan,decodeBranch,encodeBranch,type BranchDefinition,type BranchPlan,type BranchPose} from './lantern-story';
import {ROAD_Y} from './surface';
import {PRISM_STORY_VERSION,PRISM_STORY_VOTE_MS,type PrismStoryState,type PrismStoryTask,type PrismStoryDecision} from '../shared/prism-story-coop';
export {buildBranchPlan,decodeBranch,encodeBranch};
interface Actor{id:string;slot:number;connected:boolean;pose:BranchPose;held:boolean}
const wrap=(n:number)=>Math.atan2(Math.sin(n),Math.cos(n));
export class PrismStoryRun {
 revision=1;index=0;from=-1;gate=0;elapsed=0;stageTime=0;dwell=0;hits=0;phase:'driving'|'vote'|'done'='driving';done=false;success=false;reason='';path:number[]=[];timedOut:number[]=[];decisions:PrismStoryDecision[]=[];vote:PrismStoryState['vote']=null;tasks:PrismStoryTask[]=[];private lastHit=-100;
 readonly members:string[];
 constructor(readonly story:BranchDefinition,readonly plan:BranchPlan,actors:Actor[],readonly initialHost:string){if(actors.length<2||actors.length>4)throw Error('NG4合作需要2～4人');this.members=[...actors].sort((a,b)=>a.slot-b.slot).map(a=>a.id);this.setup();}
 get route(){return this.plan.routes.get(`${this.from}:${this.index}`)!;}
 get stage(){return this.story.stages[this.index];}
 get target(){const r=this.route,p=r.path.at(-1)!,b=r.path.at(-2)!;return{x:p[0],z:p[1],y:r.ys.at(-1)!,h:Math.atan2(p[0]-b[0],p[1]-b[1])};}
 get ready(){return this.phase==='driving'&&this.stage.action==='cargo'&&this.tasks.every(t=>t.done);}
 private setup(){this.tasks=this.members.map((id,i)=>({id,role:i===0?'領隊：過門並對準停靠':'同行隊員：停穩後長按核對',seconds:0,required:i===0?Math.max(.5,this.stage.dwell):1.5,done:false}));}
 fail(reason:string){if(this.done)return;this.done=true;this.phase='done';this.success=false;this.reason=reason.slice(0,180);this.vote=null;this.revision++;}
 private finish(success:boolean,reason:string){if(this.done)return;this.done=true;this.phase='done';this.success=success;this.reason=reason;this.vote=null;this.revision++;}
 private advance(next:number|null,success=true){if(!this.path.includes(this.index))this.path.push(this.index);if(next===null){this.finish(success,success?this.stage.ending:'本階段作業逾時，任務未完成');return;}this.from=this.index;this.index=next;this.gate=this.stageTime=this.dwell=0;this.phase='driving';this.vote=null;this.revision++;this.setup();}
 private complete(now:number,hostId:string){if(this.stage.choices.length){this.phase='vote';this.vote={endsAt:now+PRISM_STORY_VOTE_MS,hostId:this.members.includes(hostId)?hostId:this.initialHost,ballots:{}};this.revision++;return;}this.advance(this.stage.next);}
 confirm(id:string,now:number,hostId:string){if(id!==this.members[0]||!this.ready)return false;this.complete(now,hostId);return true;}
 cast(id:string,choice:number,now:number){if(this.phase!=='vote'||!this.vote||!this.members.includes(id)||!Number.isInteger(choice)||choice<0||choice>1||now>=this.vote.endsAt)return false;this.vote.ballots[id]=choice as 0|1;if(this.members.every(id=>Object.hasOwn(this.vote!.ballots,id)))this.resolveVote('all');return true;}
 private resolveVote(reason:'all'|'timeout'){
  const vote=this.vote;if(!vote||this.phase!=='vote')return;const zero=Object.values(vote.ballots).filter(x=>x===0).length,one=Object.values(vote.ballots).filter(x=>x===1).length,tie=zero===one,host=vote.ballots[vote.hostId],choice=(zero>one?0:one>zero?1:host??0)as 0|1;
  this.decisions.push({stage:this.index,choice,reason,hostTie:tie&&host!==undefined});this.advance(this.stage.choices[choice].next);
 }
 step(dt:number,actors:Actor[],now:number,hostId:string,impact=0){
  if(this.done)return;if(!Number.isFinite(dt)||dt<=0||dt>.1||!Number.isFinite(now)||!Number.isFinite(impact)||actors.length!==this.members.length||this.members.some(id=>actors.filter(a=>a.id===id).length!==1)||actors.some(a=>![a.pose.x,a.pose.y,a.pose.z,a.pose.h,a.pose.vx,a.pose.vz].every(Number.isFinite)))return this.fail('隊伍或模擬中斷，本場取消');
  if(this.phase==='vote'){if(now>=this.vote!.endsAt)this.resolveVote('timeout');return;}
  this.elapsed+=dt;if(this.elapsed>this.plan.definition.seconds)return this.fail('劇本超過總時限');if(impact>6&&this.elapsed-this.lastHit>.75){this.hits++;this.lastHit=this.elapsed;}if(this.hits>this.plan.definition.hits)return this.fail('碰撞超過劇本上限');
  const leader=actors.find(a=>a.id===this.members[0])!,c=leader.pose,g=this.route.gates[this.gate];if(g&&leader.connected&&Math.hypot(c.x-g.x,c.z-g.z)<12&&Math.abs(c.y-ROAD_Y-g.y)<1.2)this.gate++;
  const s=this.stage,t=this.target,near=this.gate>=this.route.gates.length&&Math.hypot(c.x-t.x,c.z-t.z)<(s.action==='arrival'?9:3)&&Math.abs(c.y-ROAD_Y-t.y)<1.2;
  if(near||this.stageTime>0)this.stageTime+=dt;if(this.stageTime>=s.limit){this.timedOut.push(this.index);this.advance(s.timeout,false);return;}
  const aligned=near&&leader.connected&&Math.hypot(c.vx,c.vz)<.5&&(s.action==='arrival'||Math.abs(wrap(c.h-t.h))<.3);
  this.dwell=aligned?Math.min(s.dwell,this.dwell+dt):0;
  for(const[i,task]of this.tasks.entries()){const a=actors.find(a=>a.id===task.id)!,allowed=aligned&&a.connected&&Math.hypot(a.pose.x-t.x,a.pose.z-t.z)<(i===0?9:18)&&Math.abs(a.pose.y-ROAD_Y-t.y)<1.2&&Math.hypot(a.pose.vx,a.pose.vz)<.5&&(i===0||a.held||task.done);task.seconds=allowed?Math.min(task.required,task.seconds+dt):0;task.done=task.seconds>=task.required;}
  if(this.tasks.every(t=>t.done)&&s.action!=='cargo')this.complete(now,hostId);
 }
 snapshot():PrismStoryState{return{v:PRISM_STORY_VERSION,revision:this.revision,index:this.index,from:this.from,total:this.story.stages.length,phase:this.phase,elapsed:this.elapsed,stageTime:this.stageTime,dwell:this.dwell,hits:this.hits,gate:this.gate,done:this.done,success:this.success,reason:this.reason,path:[...this.path],timedOut:[...this.timedOut],tasks:structuredClone(this.tasks),vote:this.vote?structuredClone(this.vote):null,decisions:structuredClone(this.decisions)};}
}
