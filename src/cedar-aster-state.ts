// Rex <game88521@gmail.com>. Merge only a fully identified immutable course; never guess missing context.
import {parseAsterGameRoom,type AsterGameRoom} from '../shared/aster-games';
export const CEDAR_ASTER_STATE_VERSION='cedar-aster-state-v1';
export function mergeCedarAsterState(packet:unknown,current:AsterGameRoom|null,selfId:string):{room:AsterGameRoom|null;requestSync:boolean}{
 if(!packet||typeof packet!=='object'||Array.isArray(packet)||Object.keys(packet).sort().join(',')!=='room,type,v'||!('type'in packet)||packet.type!=='state'||!('v'in packet)||packet.v!==CEDAR_ASTER_STATE_VERSION||!('room'in packet))return{room:null,requestSync:false};
 const value=packet.room;if(!value||typeof value!=='object'||Array.isArray(value)||'course'in value||'v'in value||!current)return{room:null,requestSync:true};
 const dynamic=value as Record<string,unknown>;
 if(dynamic.code!==current.code||dynamic.runId!==current.runId||dynamic.revision!==current.revision||dynamic.phase!==current.phase||dynamic.mode!==current.mode)return{room:null,requestSync:true};
 if(typeof dynamic.serverTime==='number'&&dynamic.serverTime<current.serverTime)return{room:null,requestSync:false};
 const parsed=parseAsterGameRoom({...dynamic,v:current.v,course:current.course}),previousSelf=current.players.find(player=>player.id===selfId),self=parsed?.players.find(player=>player.id===selfId);
 if(!parsed||!self||!previousSelf||self.epoch!==previousSelf.epoch||self.role!==previousSelf.role)return{room:null,requestSync:true};
 return{room:parsed,requestSync:false};
}
