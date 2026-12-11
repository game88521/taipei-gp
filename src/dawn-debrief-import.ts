/** Rex <game88521@gmail.com>. Identify once, validate through the existing strict parser, then route on explicit intent. */
import {parseDawnGpReport,parseDawnGpData,DAWN_GP_MAX_BYTES} from './dawn-debrief';
import {parseCityReplay,CITY_REPLAY_VERSION} from '../shared/frontier-city-replay';
import {parseCedarAsterReplay,CEDAR_ASTER_REPLAY_VERSION} from '../shared/cedar-aster-replay';
import {parseAsterGamesReplay,ASTER_GAMES_REPLAY_VERSION} from '../shared/aster-games';
import {parseCedarEscortReplay,CEDAR_ESCORT_REPLAY_VERSION} from '../shared/cedar-escort';
import {parseCedarRidesReplay,CEDAR_RIDES_REPLAY_VERSION} from '../shared/cedar-rides-wire';
import {parseDawnBallReplay,DAWN_BALL_REPLAY_VERSION,type DawnBallReplay} from '../shared/dawn-ball';
import {parseMultiplayerReplay} from '../shared/nexus-replay';
import {COOP_CITY_STAMP} from '../shared/nexus-coop';
export const DAWN_IMPORT_MAX_BYTES=8*1024*1024;
export type DawnImportKind='gp'|'gp-library'|'city'|'aster'|'escort-events'|'rides-events'|'ball'|'racing';
export interface DawnImportedReport{kind:DawnImportKind;value:unknown;title:string;notice:string}
const object=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x);
function bounded(text:string,max=DAWN_IMPORT_MAX_BYTES){if(text.length>max||new TextEncoder().encode(text).length>max)throw Error(`檔案太大；此類資料上限約 ${(max/1000000).toFixed(1)} MB。`);}
export function dawnBallArenaCompatible(replay:DawnBallReplay){const a=replay.arena;return a.map==='dawn-ball-flat-v1'&&a.id==='dawn-ball-symmetric-v1'&&a.center.x===0&&a.center.y===0&&a.center.z===0&&a.h===0&&a.width===64&&a.length===96&&a.path.length===2&&a.path.every((p,i)=>p.x===0&&p.y===0&&p.z===(i?48:-48));}
export function inspectDawnImport(value:unknown,expectedCityStamp=COOP_CITY_STAMP):DawnImportedReport{
 let raw:string;try{raw=JSON.stringify(value);}catch{throw Error('資料無法編成有界JSON。');}if(typeof raw!=='string')throw Error('內容不是報告或回放。');bounded(raw);
 if(!object(value))throw Error('內容不是報告或回放。');
 const ready=(kind:DawnImportKind,parsed:unknown,title:string,notice:string,max=DAWN_IMPORT_MAX_BYTES)=>{bounded(raw,max);if(!parsed)throw Error(title+'的內容、地圖或版本未通過既有驗證，未開啟。');return{kind,value:structuredClone(parsed),title,notice};};
 if(value.type==='taipei-gp-dawn-gp-report')return ready('gp',parseDawnGpReport(value),'GP賽後報告','含車手暱稱；僅供復盤，不寫正式成績。',DAWN_GP_MAX_BYTES);
 if(value.v===1&&'reports'in value)return ready('gp-library',parseDawnGpData(value),'GP報告清單','只載入預覽；每一場需明確保存，不替換本機清單。',DAWN_GP_MAX_BYTES);
 if(value.version===CITY_REPLAY_VERSION)return ready('city',parseCityReplay(value),'城市匿名回放','地圖版本已由城市原parser核對；接觸事件不判定肇責。');
 if(value.version===CEDAR_ASTER_REPLAY_VERSION)return ready('aster',parseCedarAsterReplay(value,expectedCityStamp),'雙控／護送匿名回放','含目前城市識別；播放仍由既有viewer再次核對。',2_400_000);
 if(value.v===ASTER_GAMES_REPLAY_VERSION)return ready('aster',parseAsterGamesReplay(value),'舊雙控／護送匿名記錄','沒有城市識別；既有viewer只提供事件或中性軌跡。',2_400_000);
 if(value.v===CEDAR_ESCORT_REPLAY_VERSION)return ready('escort-events',parseCedarEscortReplay(value),'四人護送攻防復盤','此v1只有course.map，沒有cityStamp；本中心提供事件與回合結果，不推定城市相容或碰撞肇責。',2_200_000);
 if(value.v===CEDAR_RIDES_REPLAY_VERSION)return ready('rides-events',parseCedarRidesReplay(value),'共乘派遣結算','檢視匿名需求結算；此格式沒有城市識別，不提供3D重建或專精獎勵。',2_200_000);
 if(value.v===DAWN_BALL_REPLAY_VERSION){const replay=parseDawnBallReplay(value);return ready('ball',replay&&dawnBallArenaCompatible(replay)?replay:null,'車球匿名回放','只在同版封閉對稱球場呈現；不建房、不寫玩法進度。',2_400_000);}
 if(typeof value.version==='number'&&'trackId'in value&&'drivers'in value&&'frames'in value)return ready('racing',parseMultiplayerReplay(value),'賽道權威回放','已按舊回放parser核對；多人頁的原回放庫保留播放、下載及滿額明確替換。');
 throw Error('尚未支援這種報告或回放版本；未交給其他播放器，也未保存。');
}
export function decodeDawnImport(text:string,expectedCityStamp=COOP_CITY_STAMP):DawnImportedReport{
 if(typeof text!=='string')throw Error('檔案不是文字。');bounded(text);let value:unknown;try{value=JSON.parse(text);}catch{throw Error('檔案不是有效JSON。');}return inspectDawnImport(value,expectedCityStamp);
}
