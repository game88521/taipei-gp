// Rex <game88521@gmail.com>. Presentation only; never changes authority, controls or room state.
import type {AsterGameRole,AsterGameRoom,AsterGamePlayer,AsterGameEvent,AsterGameMode} from '../shared/aster-games';
export const CEDAR_ASTER_REASONS=['完成','超過六分鐘','隊友斷線超過15秒','目標安全值歸零','有人離開，本場中斷','伺服器模擬中斷'] as const;
export function cedarRolePresentation(role:AsterGameRole){
 return role==='steer'?{glyph:'↔',title:'方向手',hint:'只負責左右；由搭檔控制油門與煞車'}:role==='pedals'?{glyph:'⇧⇩',title:'油煞手',hint:'只負責油門與煞車；由搭檔控制方向'}:{glyph:'◇',title:'護送車手',hint:'保持目標85m內，依路層與安全值調整車距'};
}
export function cedarAsterEvent(mode:AsterGameMode,event:AsterGameEvent){
 const subject=event.slot===4?'NPC':event.slot<0?'全房':mode==='dual'&&['gate','station'].includes(event.kind)?'第'+(event.slot+1)+'隊':'第'+(event.slot+1)+'席';
 const details=event.kind==='start'?event.value+'位真人開始':event.kind==='gate'?'通過第'+event.value+'個檢查點':event.kind==='station'?'第'+(event.value+1)+'段站內停妥':event.kind==='roles'?'交換方向／油煞角色':event.kind==='pause'?'失聯後安全煞停':event.kind==='resume'?'續接後恢復倒數':event.kind==='collision'?'碰撞衝擊指標 '+(event.value/100).toFixed(2)+'（不判定肇責）':event.kind==='recovery'?'NPC開始倒車脫困':CEDAR_ASTER_REASONS[event.value]??'本場結束';
 return (event.t/1000).toFixed(1)+'秒 · '+subject+' · '+details;
}
export interface CedarPhaseCue{key:string;text:string;focus:'role'|'result'|null}
/** Server time, safety and ordinary snapshots never create extra speech/focus transitions. */
export class CedarAsterPhaseCues{
 private previous='';private sequence=0;
 update(room:AsterGameRoom|null,self:AsterGamePlayer|null):CedarPhaseCue|null{
  if(!room||!self){this.previous='';return null;}
  const identity=[room.runId,room.phase,self.epoch,self.role].join(':');if(identity===this.previous)return null;this.previous=identity;
  const role=cedarRolePresentation(self.role),focus=room.phase==='finished'?'result':['handoff','paused'].includes(room.phase)?'role':null;
  const phase=room.phase==='handoff'?'已到換手站，請放開全部操控並確認新角色':room.phase==='paused'?'失聯後全房已安全煞停；請於15秒內續接並放開確認':room.phase==='finished'?'本場結束，請查看結果摘要':room.phase==='countdown'?'即將起跑，三秒倒數':room.phase==='running'?'駕駛開始': '已進入等候房間，請確認角色並準備';
  return{key:'phase:'+ ++this.sequence,text:phase+'。你是'+role.title+'，'+role.hint+'。',focus};
 }
 clear(){this.previous='';}
}
