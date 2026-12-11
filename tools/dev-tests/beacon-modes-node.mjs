// Rex <game88521@gmail.com>. Exercise the real catalog, planning and bounded opening-intent logic.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {pureUrl} from './pure-module-loader.mjs';
import {CEDAR_CATALOG_ROWS as cedarEntries,CEDAR_CATALOG_COUNTS as cedarCounts} from './cedar-catalog-fixtures.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url)),hash=b=>crypto.createHash('sha256').update(b).digest('hex'),files=['src/atlas-modes.ts','src/atlas-platform.ts','src/atlas-platform.css','src/beacon-mode-launch.ts','src/orbit-ui-models.ts','src/summit-lazy-city.ts','src/expedition-social-ui.ts','src/frontier-rally-ui.ts','src/nexus-workshop-ui.ts','src/meridian-racing-ui.ts','src/meridian-racing.css','tools/dev-tests/cedar-catalog-fixtures.mjs'];
const hashes=async()=>Object.fromEntries(await Promise.all(files.map(async p=>[p,hash(await fs.readFile(path.join(root,p)))]))),dir=path.join(root,'tools/dev-tests','beacon-modes-node-evidence-'+Date.now());await fs.mkdir(dir);
const report={status:'RUNNING',localOnly:true,externalRequests:0,cases:[],sourceHashes:await hashes(),scriptSha256:hash(await fs.readFile(fileURLToPath(import.meta.url))),evidence:path.relative(root,dir).replaceAll('\\','/'),limitations:['Node測真catalog與入口意圖模型，不代表畫面、真手機或外網多人通過。時間推薦是有明示限制的規劃估計。']};
const M=await import(await pureUrl(root,'atlas-modes.ts')),L=await import(await pureUrl(root,'beacon-mode-launch.ts')),O=await import(await pureUrl(root,'orbit-ui-models.ts')),prefs={v:1,favorites:['gp'],recent:['split','gp']},ids=['tandem-rotation','navigator','endurance','championship','cup','league','party','story','story-coop','hunt-solo','hunt-friends','weekly-cup','ctf','branch-story','ctf-practice','control','branch-coop'];
async function test(name,fn){try{report.cases.push({name,status:'PASS',details:await fn()});}catch(error){report.cases.push({name,status:'FAIL',error:String(error.stack)});}console.log(JSON.stringify(report.cases.at(-1)));}
// Frozen Prism 44-entry catalog: original 27 below plus these 17 independent golden rows.
const beaconAdditionalBaseline=[
  {
    "id": "tandem-rotation",
    "name": "三四人追走輪賽",
    "group": "online",
    "players": "3～4人",
    "devices": "鍵盤／觸控／手把",
    "duration": "3人6段／4人12段，各60秒",
    "target": "btn-expedition-social",
    "variant": "tandem-rotation",
    "keywords": "輪替 領跑 追走 甩尾"
  },
  {
    "id": "navigator",
    "name": "雙人領航拉力",
    "group": "coop",
    "players": "2人",
    "devices": "鍵盤／觸控／手把",
    "duration": "依路線／最多10分鐘",
    "target": "btn-frontier-rally",
    "variant": "navigator",
    "keywords": "司機 領航 路書 報彎"
  },
  {
    "id": "endurance",
    "name": "四人兩隊耐久接力",
    "group": "online",
    "players": "4人",
    "devices": "鍵盤／觸控／手把",
    "duration": "8／10分鐘＋最多2分鐘完賽寬限",
    "target": "btn-multiplayer",
    "variant": "relay-endurance",
    "keywords": "換棒 交棒 輪胎 車損 隊友"
  },
  {
    "id": "championship",
    "name": "跨圖排位錦標賽",
    "group": "online",
    "players": "2～4人",
    "devices": "鍵盤／觸控／手把",
    "duration": "3～5站，每站排位／可選衝刺／正賽",
    "target": "btn-multiplayer",
    "variant": "championship",
    "keywords": "大獎賽 多地圖 積分 跨日 續局"
  },
  {
    "id": "cup",
    "name": "四人好友淘汰盃",
    "group": "online",
    "players": "4人",
    "devices": "鍵盤／觸控／手把",
    "duration": "四場單挑，依圈數",
    "target": "btn-multiplayer",
    "variant": "cup",
    "keywords": "準決賽 冠軍 季軍 觀戰"
  },
  {
    "id": "league",
    "name": "好友循環盃與三戰兩勝決賽",
    "group": "online",
    "players": "2～4人",
    "devices": "鍵盤／觸控／手把",
    "duration": "循環單挑＋決賽，依圈數",
    "target": "btn-multiplayer",
    "variant": "league",
    "keywords": "BO3 排名 單挑 聯賽"
  },
  {
    "id": "party",
    "name": "好友派對連玩",
    "group": "online",
    "players": "2～4人",
    "devices": "鍵盤／觸控／手把",
    "duration": "自行選擇場數，最多20場",
    "target": "btn-expedition-social",
    "variant": "party",
    "keywords": "投票 巡航 巡遊 王冠 警匪 活動分 續局"
  },
  {
    "id": "story",
    "name": "NG3 單人多階段任務",
    "group": "solo",
    "players": "1人",
    "devices": "鍵盤／觸控／手把",
    "duration": "依自訂劇本，可中途續玩",
    "target": "btn-nexus-workshop",
    "variant": "story",
    "keywords": "裝卸 精準停靠 支線 工坊 續玩"
  },
  {
    "id": "story-coop",
    "name": "NG3 好友合作劇本",
    "group": "coop",
    "players": "2～4人",
    "devices": "鍵盤／觸控／手把",
    "duration": "依自訂劇本",
    "target": "btn-nexus-workshop",
    "variant": "story-coop",
    "keywords": "裝卸 領航 警戒 分工 城市任務"
  },
  {
    "id": "hunt-solo",
    "name": "城市照片尋寶・單人",
    "group": "solo",
    "players": "1人",
    "devices": "鍵盤／觸控／手把",
    "duration": "三站線索，依找路速度",
    "target": "btn-nexus-workshop",
    "variant": "hunt-solo",
    "keywords": "拍照 路牌 線索 探索 離線"
  },
  {
    "id": "hunt-friends",
    "name": "城市照片尋寶・好友合作",
    "group": "coop",
    "players": "1～4人",
    "devices": "鍵盤／觸控／手把",
    "duration": "三站線索，依找路速度",
    "target": "btn-nexus-workshop",
    "variant": "hunt-friends",
    "keywords": "拍照 路牌 線索 探索"
  },
  {
    "id": "weekly-cup",
    "name": "每週好友異步盃",
    "group": "online",
    "players": "1～16人（不同時間參賽）",
    "devices": "鍵盤／觸控／手把",
    "duration": "每週三站，截止前可分次挑戰",
    "target": "btn-lantern-weekly",
    "keywords": "異步 排行榜 每週 好友 不同時間 雲端 三站 積分"
  },
  {
    "id": "ctf",
    "name": "2對2城市搶旗",
    "group": "online",
    "players": "4人",
    "devices": "鍵盤／觸控／手把",
    "duration": "3分鐘",
    "target": "btn-expedition-social",
    "variant": "ctf",
    "keywords": "紅藍 搶旗 護送 基地"
  },
  {
    "id": "ctf-practice",
    "name": "城市搶旗 AI 練習",
    "group": "coop",
    "players": "1～2人＋AI補足四台車",
    "devices": "鍵盤／觸控／手把",
    "duration": "短關／最多3分鐘",
    "target": "btn-expedition-social",
    "variant": "ctf-practice",
    "keywords": "搶旗 練習 AI 取旗 護送 防守"
  },
  {
    "id": "control",
    "name": "2對2輪轉據點戰",
    "group": "online",
    "players": "4人",
    "devices": "鍵盤／觸控／手把",
    "duration": "3分鐘",
    "target": "btn-expedition-social",
    "variant": "control",
    "keywords": "占領 佔領 據點 紅藍 搶點 輪轉 防守"
  },
  {
    "id": "branch-story",
    "name": "NG4 分支城市劇情",
    "group": "solo",
    "players": "1人",
    "devices": "鍵盤／觸控／手把",
    "duration": "依劇本，可中途續玩",
    "target": "btn-nexus-workshop",
    "variant": "branch-story",
    "keywords": "二選一 劇情 結局 分支 NG4"
  },
  {
    "id": "branch-coop",
    "name": "NG4 好友合作分支劇情",
    "group": "coop",
    "players": "2～4人",
    "devices": "鍵盤／觸控／手把",
    "duration": "依劇本，投票每次最多30秒",
    "target": "btn-nexus-workshop",
    "variant": "branch-coop",
    "keywords": "二選一 投票 劇情 結局 分支 NG4 裝卸 停靠 分工"
  }
];
// Independent Aster goldens append after the frozen original 49 rows.
const asterEntries=[
 {row:{id:'shared-drive',name:'一車雙控合作競速',group:'coop',players:'2或4人',playerCounts:[2,4],devices:'鍵盤／觸控／手把',duration:'最多6分鐘',target:'btn-aster-games',variant:'dual',cityOnly:true,keywords:'雙控 方向手 油煞手 換手 合作 兩隊'},counts:[2,4],selection:['dual']},
 {row:{id:'ai-escort',name:'AI目標車合作護送',group:'coop',players:'1～4人＋獨立AI目標車',devices:'鍵盤／觸控／手把',duration:'最多6分鐘',target:'btn-aster-games',variant:'escort',cityOnly:true,keywords:'NPC 護送 開路 安全值 合作'},counts:[1,2,3,4],selection:['escort']}
];
const pulseEntry={
 row:{id:'survival-solo',name:'時間補給生存路線',group:'solo',players:'1人',devices:'鍵盤／觸控／手把',duration:'逐段延長，最多12分鐘',target:'btn-expedition-social',variant:'survival-solo',keywords:'單人 真離線 檢查門 加時 補給 生存 固定種子'},
 service:'offline',badge:'可離線',range:[1,1],selection:['survival',undefined,false,false,true]
};
const orbitEntries=[
  {
    "row": {
      "id": "ctf-offline",
      "name": "城市搶旗・離線AI練習",
      "group": "solo",
      "players": "1人＋3台AI",
      "devices": "鍵盤／觸控／手把",
      "duration": "最多3分鐘",
      "target": "btn-expedition-social",
      "variant": "ctf-offline",
      "keywords": "搶旗 真離線 單人 AI 護送 防守 基地"
    },
    "service": "offline",
    "badge": "可離線",
    "range": [
      1,
      1
    ],
    "selection": [
      "ctf",
      undefined,
      false,
      false,
      true
    ]
  },
  {
    "row": {
      "id": "orienteer-solo",
      "name": "城市積分定向賽・單人",
      "group": "solo",
      "players": "1人",
      "devices": "鍵盤／觸控／手把",
      "duration": "5分鐘",
      "target": "btn-expedition-social",
      "variant": "orienteer-solo",
      "keywords": "自由站序 分值 積分 探索 規劃 限時返回 終點 離線"
    },
    "service": "offline",
    "badge": "可離線",
    "range": [
      1,
      1
    ],
    "selection": [
      "orienteer",
      undefined,
      false,
      false,
      true
    ]
  },
  {
    "row": {
      "id": "orienteer",
      "name": "城市積分定向賽・好友",
      "group": "online",
      "players": "2～4人",
      "devices": "鍵盤／觸控／手把",
      "duration": "5分鐘",
      "target": "btn-expedition-social",
      "variant": "orienteer",
      "keywords": "自由站序 分值 積分 探索 規劃 限時返回 終點"
    },
    "service": "service",
    "badge": "需連線服務",
    "range": [
      2,
      4
    ],
    "selection": [
      "orienteer",
      undefined,
      false
    ]
  },
  {
    "row": {
      "id": "dispatch",
      "name": "2對2競爭搶單配送",
      "group": "online",
      "players": "4人",
      "devices": "鍵盤／觸控／手把",
      "duration": "5分鐘",
      "target": "btn-expedition-social",
      "variant": "dispatch",
      "keywords": "四人 共享訂單 搶單 配送 運費 隊伍 收入"
    },
    "service": "service",
    "badge": "需連線服務",
    "range": [
      4,
      4
    ],
    "selection": [
      "dispatch",
      undefined,
      false
    ]
  }
];
await test('原27＋既有17＋四個Orbit入口逐欄保留，追加Pulse單人離線預選契約',async()=>{const originalCatalog=[{"id":"free","name":"自由駕駛","group":"solo","players":"1人","devices":"鍵盤／觸控／手把","duration":"不限時","target":"btn-free"},{"id":"taxi","name":"計程車載客","group":"solo","players":"1人","devices":"鍵盤／觸控／手把","duration":"依行程","target":"btn-taxi"},{"id":"street","name":"街頭對決","group":"solo","players":"1人＋AI","devices":"鍵盤／觸控／手把","duration":"約3～10分鐘","target":"btn-duel"},{"id":"gp","name":"大獎賽","group":"solo","players":"1人＋AI","devices":"鍵盤／觸控／手把","duration":"依圈數","target":"btn-gp"},{"id":"weekend","name":"GP 衝刺週末","group":"solo","players":"1人＋AI","devices":"鍵盤／觸控／手把","duration":"依圈數","target":"btn-horizon-weekend"},{"id":"tt","name":"計時賽","group":"solo","players":"1人","devices":"鍵盤／觸控／手把","duration":"不限時","target":"btn-start"},{"id":"season","name":"賽季模式","group":"solo","players":"1人＋AI","devices":"鍵盤／觸控／手把","duration":"可分次完成","target":"btn-season"},{"id":"drift","name":"甩尾限時挑戰","group":"solo","players":"1人","devices":"鍵盤／觸控／手把","duration":"60／90秒","target":"btn-drift-challenge"},{"id":"city-challenges","name":"路段甩尾／易碎貨物配送","group":"solo","players":"1人","devices":"鍵盤／觸控／手把","duration":"依路線","target":"btn-city-challenges","cityOnly":true},{"id":"passport","name":"城市探索護照","group":"solo","players":"1人","devices":"鍵盤／觸控／手把","duration":"不限時","target":"btn-passport"},{"id":"school","name":"互動駕校","group":"solo","players":"1人","devices":"鍵盤／觸控／手把","duration":"短關挑戰","target":"btn-city-challenges","section":"horizon-school-entry","cityOnly":true},{"id":"workshop","name":"城市挑戰工坊","group":"solo","players":"1人","devices":"鍵盤／觸控／手把","duration":"自訂","target":"btn-nexus-workshop"},{"id":"duty","name":"公車勤務／道路救援","group":"solo","players":"1人","devices":"鍵盤／觸控／手把","duration":"依路線","target":"btn-summit-duty"},{"id":"race","name":"連線賽道競速","group":"online","players":"1～4人（可AI補位）","devices":"鍵盤／觸控／手把","duration":"依房規","target":"btn-multiplayer"},{"id":"city-race","name":"城市路線連線競速","group":"online","players":"2～4人","devices":"鍵盤／觸控／手把","duration":"最多10分鐘","target":"btn-summit-city-race"},{"id":"cruise","name":"城市多人自由巡航","group":"online","players":"1～4人","devices":"鍵盤／觸控／手把","duration":"最多30分鐘","target":"btn-expedition-social","variant":"cruise"},{"id":"chase","name":"多人警匪追逐","group":"online","players":"2～4人","devices":"鍵盤／觸控／手把","duration":"3分鐘","target":"btn-expedition-social","variant":"chase"},{"id":"tandem","name":"雙人追走甩尾","group":"online","players":"2人","devices":"鍵盤／觸控／手把","duration":"兩段各60秒","target":"btn-expedition-social","variant":"tandem"},{"id":"convoy","name":"車隊巡遊任務","group":"online","players":"2～4人","devices":"鍵盤／觸控／手把","duration":"3～5站／最多30分鐘","target":"btn-expedition-social","variant":"convoy"},{"id":"crown","name":"移動王冠爭奪戰","group":"online","players":"2～4人","devices":"鍵盤／觸控／手把","duration":"3分鐘","target":"btn-expedition-social","variant":"crown"},{"id":"crew","name":"多事故合作道路救援","group":"coop","players":"2～4人","devices":"鍵盤／觸控／手把","duration":"1～3件／每件最多30分鐘","target":"btn-expedition-duty","variant":"crew"},{"id":"friend-rally","name":"好友定速拉力","group":"online","players":"2～4人","devices":"鍵盤／觸控／手把","duration":"最多10分鐘","target":"btn-frontier-rally"},{"id":"tandem-practice","name":"追走單人陪練","group":"solo","players":"1人＋領跑鬼車","devices":"鍵盤／觸控／手把","duration":"每段10～120秒","target":"btn-frontier-tandem-practice"},{"id":"rally","name":"城市定速拉力","group":"solo","players":"1人","devices":"鍵盤／觸控／手把","duration":"依路線","target":"btn-expedition-duty","variant":"rally"},{"id":"daily","name":"每日固定條件挑戰","group":"solo","players":"1人","devices":"鍵盤／觸控／手把","duration":"一圈情境挑戰","target":"btn-expedition-daily"},{"id":"coop","name":"城市合作配送","group":"coop","players":"2～4人","devices":"鍵盤／觸控／手把","duration":"最多20分鐘","target":"btn-nexus-coop"},{"id":"split","name":"同機雙人分割畫面","group":"local","players":"2人","devices":"鍵盤＋手把／雙手把","duration":"1／3／5圈","target":"btn-splitscreen"}];assert.equal(originalCatalog.length,27);
 assert.equal(beaconAdditionalBaseline.length,17);
 const legacy=[...originalCatalog,...beaconAdditionalBaseline];
 assert.deepEqual(M.ATLAS_MODES.slice(0,44),legacy,'原27＋既有17筆的所有欄位與順序須完全保留');
 assert.deepEqual(M.ATLAS_MODES.slice(0,48),[...legacy,...orbitEntries.map(e=>e.row)],'原27＋既有17＋四個Orbit入口的欄位與順序須完全保留');
 assert.deepEqual(M.ATLAS_MODES.slice(0,49),[...legacy,...orbitEntries.map(e=>e.row),pulseEntry.row],'原49筆逐欄與順序完整保留；Pulse仍為既有48筆之後的單人生存入口');
 assert.equal(M.ATLAS_MODES.slice(0,51).length,51);assert.equal(M.ATLAS_MODES.length,58);assert.equal(new Set(M.ATLAS_MODES.map(m=>m.id)).size,58);
 for(const id of ids){const m=M.ATLAS_MODES.find(m=>m.id===id);assert.ok(m);assert.ok(M.findAtlasModes(m.name,'all',prefs).some(row=>row.id===id));assert.ok(m.target.startsWith('btn-'));assert.equal(/create|start|join|apply/.test(m.target),false);}
 const contracts=[];
 for(const expected of [...orbitEntries,pulseEntry]){
  const mode=M.ATLAS_MODES.find(m=>m.id===expected.row.id),info=O.orbitModeInfo(mode);
  assert.deepEqual(mode,expected.row);assert.equal(info.service,expected.service);assert.equal(info.badge,expected.badge);assert.deepEqual(M.atlasPlayerRange(mode),expected.range);
  assert.ok(M.findAtlasModes(mode.name,'all',prefs).some(row=>row.id===mode.id));
  for(let players=1;players<=4;players++)assert.equal(M.findAtlasModes('','all',prefs,{players,minutes:null}).some(row=>row.id===mode.id),players>=expected.range[0]&&players<=expected.range[1]);
  const target={id:mode.target,dataset:{socialMode:'crown',socialRotation:'true',socialGuide:'party'},clicks:0,click(){this.clicks++;throw Error('預選入口不得自行開啟或開始');}};
  L.prepareBeaconModeLaunch(mode,target);assert.equal(target.clicks,0);
  if(mode.id==='survival-solo'){assert.deepEqual(target.dataset,{socialMode:'survival',socialGuide:'survival-solo'});assert.deepEqual(L.beaconSocialQuery(new URLSearchParams('social=1&socialMode=survival&socialGuide=survival-solo')),expected.selection);}
  assert.deepEqual(L.takeBeaconModeSelection(target),expected.selection);assert.deepEqual(target.dataset,{});assert.equal(L.takeBeaconModeSelection(target),null);assert.equal(L.beaconModeHref(mode,'https://example.invalid/'),null);
  contracts.push({id:mode.id,service:info.service,players:expected.range,selection:expected.selection,autoClicks:target.clicks});
 }
 const practice=M.ATLAS_MODES.find(m=>m.id==='ctf-practice'),practiceTarget={id:practice.target,dataset:{}};
 assert.equal(O.orbitModeInfo(practice).service,'service');assert.deepEqual(M.atlasPlayerRange(practice),[1,2]);L.prepareBeaconModeLaunch(practice,practiceTarget);assert.deepEqual(L.takeBeaconModeSelection(practiceTarget),['ctf',undefined,false,true]);
 return{original:27,priorAdded:17,orbitAdded:4,pulseAdded:1,legacyPreserved:49,asterAdded:2,total:51,allLegacyFieldsUnchanged:true,contracts,existingPracticeStillRequiresService:true};});
await test('原49之後只追加兩個Aster獨立golden，雙控僅2或4人、護送1至4人且只預選',()=>{
 assert.equal(asterEntries.length,2);assert.deepEqual(M.ATLAS_MODES.slice(49,51),asterEntries.map(e=>e.row),'新增兩筆的完整欄位、ID與追加順序須符合獨立golden');assert.equal(M.ATLAS_MODES.length,58);assert.deepEqual(M.ATLAS_MODES.slice(51,55),cedarEntries,'Cedar在原51筆後的4筆完整golden保持');
 const contracts=[];for(const expected of asterEntries){const mode=M.ATLAS_MODES.find(m=>m.id===expected.row.id);assert.deepEqual(mode,expected.row);for(let players=1;players<=4;players++)assert.equal(M.findAtlasModes('','all',prefs,{players,minutes:null}).some(m=>m.id===mode.id),expected.counts.includes(players));const target={id:mode.target,dataset:{},clicks:0,click(){this.clicks++;throw Error('新玩法預選不得自行建房或開始');}};L.prepareBeaconModeLaunch(mode,target);assert.equal(target.clicks,0);assert.deepEqual(L.takeBeaconModeSelection(target),expected.selection);assert.deepEqual(target.dataset,{});assert.equal(L.takeBeaconModeSelection(target),null);contracts.push({id:mode.id,target:mode.target,variant:mode.variant,players:mode.players,counts:expected.counts,autoClicks:target.clicks});}return{legacyPreserved:49,total:51,contracts};
});
await test('Cedar四新入口完整golden、人數filter與混合服務標示正確，保留原51於前',()=>{assert.equal(M.ATLAS_MODES.length,58);assert.deepEqual(M.ATLAS_MODES.slice(51,55),cedarEntries);for(let i=0;i<cedarEntries.length;i++){const mode=M.ATLAS_MODES[51+i];for(let players=1;players<=4;players++)assert.equal(M.findAtlasModes('','all',prefs,{players,minutes:null}).some(row=>row.id===mode.id),cedarCounts[i].includes(players));const target={id:mode.target,dataset:{},click(){throw Error('預選不應點擊');}};L.prepareBeaconModeLaunch(mode,target);assert.equal(Object.keys(target.dataset).length,0);}assert.equal(O.orbitModeInfo(cedarEntries[3]).service,'hybrid');assert.equal(O.orbitModeInfo(cedarEntries[3]).badge,'單人可離線／合作需連線');});
await test('真人人數條件：四人接力、雙人領航、三四人輪賽不混用',()=>{const find=(n)=>M.findAtlasModes('','all',prefs,{players:n,minutes:null}).map(m=>m.id);assert.ok(find(4).includes('endurance'));assert.equal(find(3).includes('endurance'),false);assert.ok(find(2).includes('navigator'));assert.equal(find(4).includes('navigator'),false);assert.ok(find(3).includes('tandem-rotation'));assert.equal(find(2).includes('tandem-rotation'),false);assert.equal(find(1).includes('story-coop'),false);for(const mode of M.ATLAS_MODES){const[min,max]=M.atlasPlayerRange(mode);assert.ok(min>=1&&max<=(mode.id==='weekly-cup'?16:4)&&min<=max);if(mode.id==='weekly-cup')assert.deepEqual([min,max],[1,16]);if(mode.id==='ctf')assert.deepEqual([min,max],[4,4]);if(mode.id==='branch-story')assert.deepEqual([min,max],[1,1]);}return{four:find(4),two:find(2)};});
await test('時間只排序規劃：未知時長不算符合，三／四人輪賽分開估計',()=>{const modes=M.findAtlasModes('','online',prefs,{players:4,minutes:15}),at=id=>modes.findIndex(m=>m.id===id);assert.ok(at('crown')<at('championship'));assert.ok(at('championship')<at('tandem-rotation'));assert.equal(M.atlasPlanningMinutes(M.ATLAS_MODES.find(m=>m.id==='tandem-rotation'),3),10);assert.equal(M.atlasPlanningMinutes(M.ATLAS_MODES.find(m=>m.id==='tandem-rotation'),4),20);assert.match(M.atlasBudgetLabel(M.ATLAS_MODES.find(m=>m.id==='championship'),{players:4,minutes:15}),/核對/);assert.ok(M.findAtlasModes('','recent',prefs,{players:null,minutes:5}).map(m=>m.id).join(',')==='split,gp');return{order:modes.map(m=>m.id)};});
await test('舊收藏與最近可讀、新id可保存、拒絕重複／未知且不改輸入',()=>{assert.deepEqual(M.parseModePreferences(prefs),prefs);const modern={v:1,favorites:ids,recent:ids.slice(0,8)},out=M.parseModePreferences(modern);assert.deepEqual(out,modern);out.favorites.pop();assert.equal(modern.favorites.length,17);const orbitModern={v:1,favorites:orbitEntries.map(e=>e.row.id),recent:orbitEntries.map(e=>e.row.id)};assert.deepEqual(M.parseModePreferences(orbitModern),orbitModern);const pulseModern={v:1,favorites:['survival-solo'],recent:['survival-solo']};assert.deepEqual(M.parseModePreferences(pulseModern),pulseModern);for(const value of[null,{v:2,favorites:[],recent:[]},{v:1,favorites:['gp','gp'],recent:[]},{v:1,favorites:['ghost-mode'],recent:[]}])assert.equal(M.parseModePreferences(value),null);assert.deepEqual(M.findAtlasModes('','favorites',prefs).map(m=>m.id),['gp']);});
await test('多詞、全形與角色別名搜尋',()=>{assert.deepEqual(M.findAtlasModes('ＢＯ３','all',prefs).map(m=>m.id),['league']);assert.ok(M.findAtlasModes('警戒 分工','coop',prefs).some(m=>m.id==='story-coop'));assert.ok(M.findAtlasModes('3人','all',prefs).some(m=>m.id==='tandem-rotation'));assert.equal(M.findAtlasModes('完全不存在的玩法','all',prefs).length,0);});
await test('多人深連結只帶白名單setup，不沿用工具列碼／邀請憑證',()=>{for(const id of['endurance','championship','cup','league']){const mode=M.ATLAS_MODES.find(m=>m.id===id),url=L.beaconModeHref(mode,'https://example.invalid/?__vercel_toolbar_code=private&room=ABCD#secret');assert.equal(new URL(url).pathname,'/multiplayer.html');assert.deepEqual([...new URL(url).searchParams.keys()],['setup']);assert.equal(L.beaconMultiplayerSetup(url),mode.variant);assert.equal(new URL(url).hash,'');}for(const s of['?setup=__proto__','?setup=championship&setup=cup','?setup=%3Cscript%3E','?setup=',''])assert.equal(L.beaconMultiplayerSetup(s),null);assert.equal(L.beaconWorkshopSection('hunt-friends'),'hunt-friends');assert.equal(L.beaconWorkshopSection('meridian-photo-create'),null);});
class FakeTarget extends EventTarget{dataset={};clicks=0;onclick=()=>{};removed=false;constructor(id=''){super();this.id=id;}click(){this.clicks++;this.onclick();}setAttribute(){}after(){}remove(){this.removed=true;}focus(){}}
const page=new EventTarget(),previous={add:globalThis.addEventListener,remove:globalThis.removeEventListener};globalThis.addEventListener=page.addEventListener.bind(page);globalThis.removeEventListener=page.removeEventListener.bind(page);
try{
 await test('入口只預備意圖，確認開面板後才成功；拒絕與取消不成功',async()=>{const mode=M.ATLAS_MODES.find(m=>m.id==='story-coop'),target=new FakeTarget();L.prepareBeaconModeLaunch(mode,target);assert.equal(target.clicks,0);assert.equal(target.dataset.workshopSection,'story-coop');target.onclick=()=>L.finishBeaconModeLaunch(target,target.dataset.beaconLaunchId,true);assert.equal(await L.launchBeaconMode(mode,target),true);assert.equal(target.dataset.beaconLaunchId,undefined);target.onclick=()=>L.finishBeaconModeLaunch(target,target.dataset.beaconLaunchId,false);assert.equal(await L.launchBeaconMode(mode,target),false);target.onclick=()=>{};const pending=L.launchBeaconMode(mode,target),lateId=target.dataset.beaconLaunchId;L.cancelBeaconModeLaunch(target);assert.equal(await pending,false);assert.equal(target.dataset.beaconLaunchId,undefined);L.finishBeaconModeLaunch(target,lateId,true);assert.equal(target.dataset.beaconLaunchId,undefined);return{clicks:target.clicks,cancelledLateResultIgnored:true};});
 await test('輪賽與領航意圖有明確布林、舊入口仍只點一次',async()=>{const target=new FakeTarget();L.prepareBeaconModeLaunch(M.ATLAS_MODES.find(m=>m.id==='tandem-rotation'),target);assert.equal(target.dataset.socialMode,'tandem');assert.equal(target.dataset.socialRotation,'true');L.prepareBeaconModeLaunch(M.ATLAS_MODES.find(m=>m.id==='tandem'),target);assert.equal(target.dataset.socialRotation,'false');L.prepareBeaconModeLaunch(M.ATLAS_MODES.find(m=>m.id==='navigator'),target);assert.equal(target.dataset.navigatorMode,'true');const basic=new FakeTarget();assert.equal(await L.launchBeaconMode(M.ATLAS_MODES.find(m=>m.id==='gp'),basic),true);assert.equal(basic.clicks,1);});
}finally{if(previous.add===undefined)delete globalThis.addEventListener;else globalThis.addEventListener=previous.add;if(previous.remove===undefined)delete globalThis.removeEventListener;else globalThis.removeEventListener=previous.remove;}
const originalDocument=globalThis.document;globalThis.document={createElement:()=>new FakeTarget()};globalThis.addEventListener=page.addEventListener.bind(page);globalThis.removeEventListener=page.removeEventListener.bind(page);
try{
 const Lazy=await import(await pureUrl(root,'summit-lazy-city.ts'));
 const deferred=()=>{let resolve;const promise=new Promise(r=>resolve=r);return{promise,resolve};},turn=()=>new Promise(r=>setTimeout(r,0));
 await test('首次lazy placeholder換實體仍傳遞輪賽／領航／工坊typed意圖與ACK',async()=>{const details=[];for(const[id,expected]of[['tandem-rotation',['tandem',true,false]],['navigator',[true]],['story-coop',['story-coop']],['ctf',['ctf',undefined,false]],['branch-story',['branch-story']],...[...orbitEntries,pulseEntry].map(e=>[e.row.id,e.selection])]){let placeholder,args,mounts=0;const mode=M.ATLAS_MODES.find(m=>m.id===id),load=deferred(),api=Lazy.lazyCity({id:mode.target,text:'lazy',insert:b=>placeholder=b,load:()=>load.promise,hooks:{},notify:()=>{},fallback:{}});const pending=L.launchBeaconMode(mode,placeholder);assert.equal(placeholder.removed,false);load.resolve(()=>{mounts++;const actual=new FakeTarget(mode.target);return{actual,open(...values){args=values;return true;},close(){return true;}};});assert.equal(await pending,true);assert.equal(mounts,1);assert.equal(placeholder.removed,true);assert.deepEqual(args,expected);assert.equal(placeholder.dataset.beaconLaunchId,undefined);assert.equal(api.lazyMetrics.loading,false);assert.equal(await api.open(...expected),true);assert.equal(mounts,1);details.push({id,args,mounts});}return details;});
 await test('lazy下載取消／遲到完成不mount，重試只使用本次新意圖',async()=>{let placeholder,mounts=0,args;const load=deferred(),mode=M.ATLAS_MODES.find(m=>m.id==='tandem-rotation'),api=Lazy.lazyCity({id:mode.target,text:'lazy',insert:b=>placeholder=b,load:()=>load.promise,hooks:{},notify:()=>{},fallback:{}}),pending=L.launchBeaconMode(mode,placeholder);L.cancelBeaconModeLaunch(placeholder);assert.equal(await pending,false);load.resolve(()=>{mounts++;return{open(...v){args=v;return true;},close(){}};});await turn();assert.equal(mounts,0);assert.equal(placeholder.removed,false);assert.equal(api.lazyMetrics.loading,false);const retry=L.launchBeaconMode(M.ATLAS_MODES.find(m=>m.id==='party'),placeholder);assert.equal(await retry,true);assert.deepEqual(args,['cruise',undefined,true]);assert.equal(mounts,1);return{cancelledMounts:0,retryMounts:mounts,args};});
 await test('lazy已mount但內層open等待時取消會呼叫close，遲到ACK不能反轉取消',async()=>{let placeholder,closes=0;const waiting=deferred(),mode=M.ATLAS_MODES.find(m=>m.id==='story-coop'),api=Lazy.lazyCity({id:mode.target,text:'lazy',insert:b=>placeholder=b,load:async()=>()=>({open:()=>waiting.promise,close(){closes++;}}),hooks:{},notify:()=>{},fallback:{}}),pending=L.launchBeaconMode(mode,placeholder);await turn();assert.equal(placeholder.removed,true);L.cancelBeaconModeLaunch(placeholder);assert.equal(await pending,false);assert.equal(closes,1);waiting.resolve(false);await turn();assert.equal(api.lazyMetrics.loading,false);assert.equal(placeholder.dataset.beaconLaunchId,undefined);return{closes,lateResultIgnored:true};});
}finally{if(originalDocument===undefined)delete globalThis.document;else globalThis.document=originalDocument;if(previous.add===undefined)delete globalThis.addEventListener;else globalThis.addEventListener=previous.add;if(previous.remove===undefined)delete globalThis.removeEventListener;else globalThis.removeEventListener=previous.remove;}
report.sourceUnchangedDuringTests=JSON.stringify(await hashes())===JSON.stringify(report.sourceHashes);report.scriptUnchangedDuringTests=hash(await fs.readFile(fileURLToPath(import.meta.url)))===report.scriptSha256;report.summary={PASS:report.cases.filter(c=>c.status==='PASS').length,FAIL:report.cases.filter(c=>c.status==='FAIL').length};report.status=report.summary.FAIL||!report.sourceUnchangedDuringTests||!report.scriptUnchangedDuringTests?'FAIL':'PASS';const bytes=JSON.stringify(report,null,2)+'\n';await fs.writeFile(path.join(dir,'report.json'),bytes);await fs.writeFile(path.join(root,'tools/dev-tests/beacon-modes-node-result.json'),bytes);console.log(JSON.stringify({status:report.status,...report.summary}));if(report.status==='FAIL')process.exitCode=1;
