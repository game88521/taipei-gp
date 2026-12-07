2026-12-04 最終本機驗證補記：build `f74a41b20e62`，完整119／119 suites PASS；cedar-games-browser 5PASS／0FAIL；cedar-offline-browser 5PASS／0FAIL。原文中由root另驗的本機項目現以 `CEDAR_VALIDATION.md`／`.json` 為準；真機／真Redis／外網真人仍待驗。

# Cedar AI 雙控與護送攻防（固定 9、10）

作者：Rex <game88521@gmail.com>。本機實作；未 commit、push、部署或使用正式服務。舊 Aster 協定及四核心未改。入口、main 所有權、伺服器 runtime 與離線快取由 root 整合。

## 單人 AI 搭檔雙控

`src/cedar-dual-practice.ts` 使用真正前端 FreeCar、CtfRoadDriver、城市 Router/WorkshopRoads 與 collider。`shared/cedar-city-games.ts` 從既有南城可達道路建立 120／160／360m 三課；換手／完整課程在一半距離停妥0.6秒後換角色。只有出生時 place，行駛／脫困不改 pose、速度或檢查點。安全暫停會歸零速度。

`new CedarDualPractice({roads,collider:()=>collider,surfaceAt:FreeCar.surface,spec})`，`start({lesson:'slow'|'handoff'|'route',role:'steer'|'pedals'})`，`advance(dt,roleProjectedControls,playing)`，`confirm()`，`pause()`，`snapshot()`，`dispose()`。玩家輸入若含另一角色的非中立控制直接拒絕，AI 只提供另一側；snapshot 明列 human／ai／merged。確認需收到新鮮中立至少650ms；UI 另用實體 release guard 驗證按鍵、觸控、手把與可注入的傾斜回中。

`mountCedarDualPractice`（`src/cedar-dual-ui.ts`）提供選課／角色、開始、確認、角色狀態與完成摘要。它沒有 WS、fetch、localStorage 或正式成績寫入。完成三課的實際人類操作與真離線冷啟動，仍須在 root 整合後驗收，不能由 Node 控制器推論。

## 四真人 NPC 護送攻防

`shared/cedar-escort.ts` 使用獨立 `cedar-escort-versus-v1`／`cedar-escort-replay-v1`，不接受舊 dual／escort。席位1／3與2／4分隊；四真人各一車加獨立 NPC，兩回合交換攻守與相同出生／車況。只有護方新鮮、確認且同層85m內的操控可啟動 NPC。

出生區採前3個有序檢查點的玩家車互相穿透；其後使用真 streetContact，按衝量歸因。每次碰撞最多扣25安全，任意滾動一秒合計最多35；牆壁碰撞同受上限。友方接觸亦扣安全，不將接觸自動解讀成完整肇責。卡住只倒車、轉向與重規劃。每回合三分鐘、整場七分鐘上限。

固定勝負依序：完成優於未完成；皆完成先比耗時、再比安全；皆未完成先比有序檢查點、再比安全、再比存活時間；全同平手。兩回合結束才比較。任何離席中斷全場、無勝負；斷線全房立即煞停，原15秒期限內手動續接並全員重新中立確認，失敗／重複斷線不延長期限、不重生。finish 冪等，結果與錢包／原模式隔離。

伺服器：`new CedarEscortService({now,worldFactory,maxRooms,maxClients})`，將 `accept` 掛至 `/cedar-escort`，沿用 runtime 呼叫 `tick`／`heartbeat`／`close`。預設最多兩房、每房四人、24連線、4KB入站、90次/秒、256KB背壓。完整 course 僅 welcome／房間控制變化傳送，100ms動態流移除 course，所有接收者共用同次序列化。

客戶端：`new CedarEscortClient(wsURL,changed,{storage?,now?,monotonic?,socket?})`；`enter('create'|'join',name,code?)`、`resume()`、`input()`、`release()`、`command('ready'|'start'|'confirm'|'again',extra?)`、`downloadReplay()`、`cancelReplay()`、`leave()`、`dispose()`。`room/self/fresh/resumable/replayBusy` 可讀。私席僅 sessionStorage，綁 endpoint 與15秒期限；重載不自動入房或確認。輸入共用既有30Hz真時鐘；離房同步清除本機 room，不依賴 WS 往返。

匿名記錄含實際地圖 stamp、路線、兩回合結果、5Hz量化軌跡、碰撞／換回合事件；最多2200畫格／1000事件、16KB分塊／2.2MB、25ms節流；為finish保留事件並標示truncated。無暱稱、房碼、token或私人ID。它有獨立嚴格格式，不偽裝舊回放 schema。

## main 整合 hook

從 `src/cedar-lazy-games.ts` 匯入 `mountCedarDualPractice`／`mountCedarEscortBattle`。入口分別 `btn-cedar-dual`／`btn-cedar-escort`。兩者共用 `CedarCityUiOptions`：原 ExpeditionSocialOptions 加 `city?():CityData|null`、`controlsReleased?()`、`registerHud?(element,id:'practice'|'battle'|'rides',label):()=>void`、可選 `endpoint`。`createCedarCityAdapter` 只從真 city() 建道路且要求真 collider，無平面替身。

兩者回傳 `active/busy/opened/mode/open/close/stop/leave/step/frame/navInfo/dispose`；雙控另有 practice，攻防另有 client。main 借車／還車、互斥、正式save及單人物理gate須納入新 owner。`step` 由正常駕駛模擬呼叫；`frame` 在面板／非駕駛時補中立更新，與原Aster同合約；不新增rAF／物理loop。graphics為全部actor畫獨立車模，主相機借用o.car，stop/dispose釋放模型，路線與nav陣列按map/id重用。HUD用practice／battle動態註冊。

## 本機證據

- `node tools/dev-tests/cedar-dual-node.mjs`：9 PASS。三課 × 兩種起始角色自然完成；完整課359.525m、64.683／64.717秒、18門與一次換手；零WS、零harness pose寫入。另驗越權、中立、過期操控與同層跳躍拒絕。
- `node tools/dev-tests/cedar-escort-node.mjs`：9 PASS。相同條件兩回合各自然完成18門／62.600秒／安全90.022，總實際路程709.606m（不計回合重設）。真逆向攔截令兩回合在9門安全歸零；有真衝量與席位歸因，並驗滾動傷害上限。出生穿透實際最小車心距1.978m、NPC自然通過3門，未被堵住。
- `node tools/dev-tests/cedar-escort-client-node.mjs`：7 PASS。真正loopback WebSocket與實際client，版本拒絕、取消握手、靜態／動態合併、私席重載與失敗重試期限、匿名下載／取消、同步離房清理；結果停留5秒不套用活賽停更期限，可下載／再開；新大廳恢復有界私席，真正running停更1201ms仍斷線。該測試的abort是明示transport fixture，不作自然結果證據。
- `node node_modules/typescript/bin/tsc --noEmit --pretty false` 已通過。UI真瀏覽器、完整build／三基準、真正離線冷啟動、Safari／真人四人平衡由root另行驗證。

原始失敗收據保留於tools/dev-tests：初次 -0 斷言、未等待NPC自然停穩、真WS close握手等待。一次本機PowerShell預設編碼寫入造成兩個新檔的中文字串損壞，原bytes另存encoding-failure.bin並已以UTF8修復；未觸及舊檔或四核心。

## 動態共乘與合作派遣（固定12）

`shared/cedar-rides.ts` 的 CedarRidesDispatch 同時供本機單人與伺服器使用；固定種子20261204、6分鐘、3座、四組不同起終點乘客，在0／6／25／40秒陸續派出。途中可以預覽並加入新單，非原Taxi觀光多站換名。每組各有接客／送達期限、真Router直接路程及最大繞路，實際車行距離用真FreeCar每步累積。先接後送／容量依整份停靠順序驗證；超限拒絕，過期或超過實際繞路只取消一次。收入是隔離任務積分，不進錢包。

`src/cedar-rides-local.ts` 是本機真FreeCar，沒有WS；`server/cedar-rides-service.mjs` 是2～4真人、獨立 `cedar-rides-dispatch-v1`／`cedar-rides-replay-v1` authority。每車一位真人，友車互相穿透，仍使用真牆壁／道路碰撞。接單須先取得綁席位、revision及5秒期限的quote；確認採用已預覽的完整plan，不重新最佳化。若移動後該順序不再符合限制，就拒絕並要求重新預覽。quote含不可變規劃起點。轉單限未上車需求，原owner保持至收方明確接受才原子移轉；在車乘客不能跨車傳送。

斷線全房煞停，車位、車上乘客、owner及原15秒期限保持；續接不重新出生。逾時／退出唯一中斷、取消未完成單、不額外收款。每房最多4真人，服務最多2房／24連線，沿用4KB／90訊息／256KB背壓界線，仍受index全域容量限制。完整course與stops只在控制訊息送，動態流省略靜態圖；序列化結果共用。匿名結算／軌跡下載不含姓名、私席、房碼或token。

`mountCedarRides` 由 `src/cedar-lazy-games.ts` 匯出，入口 `btn-cedar-rides`，同 CedarCityUiOptions；`open('solo'|'coop'|'solo-rides'|'coop-rides'?)` 只開面板。回傳 `active/busy/opened/mode/local/client/open/close/stop/leave/step/frame/navInfo/dispose`，mode為solo-rides或coop-rides。UI有預覽／確認接單、停靠順序提前／延後、未上車轉單／接受、載客座位與分數、失敗原因及還車。

`src/cedar-rides-navigation.ts` 對已承諾plan與quote.plan逐段呼叫真正城市Router，保留路層並提供完整SVG路線、接／送順序與規劃起點。開車navInfo採真下一站path／ys。UI按run／revision／plan快取，偏離規劃起點25m才至多每秒重算；不逐幀路由。無可達路線、錯路層或不同地圖版本時清除全部線段並說明，不能畫直線替代，也不能確認無法顯示的quote。

新增本機證據：

- `cedar-rides-node.mjs`：3 PASS；自然單人359.975m、76.733秒、峰值3組同車，途中帶客時接3張新單、4組各結算一次共600分；在真正載滿的途中嘗試先接第4組，以及故意超繞路重排，均拒絕且原plan不變。
- `cedar-rides-client-node.mjs`：8 PASS，實際client經真WS；包含並發唯一接單、雙方確認轉單、先送後接拒絕、原期限重試、匿名傳輸／取消，以及finished停留5秒仍能下載／again，新場可續接，running1201ms仍失聯。
- `cedar-rides-natural.mjs`：2 PASS，真正WS控制2／4真人場，兩場皆4組自然送達600分；2人總679.91m、同車峰值2組，4人總1294.24m。只有決策與操控fixture，沒有harness pose／進度／分數寫入。
- `cedar-rides-boundaries-node.mjs`：3 PASS；明示in-memory transport，公開service protocol驗quote綁人／一次性／拒偽造付款欄位、上車後禁轉單、真加速後斷線立即停車、原席不重生／不延長期限、乘客唯一取消與零未賺積分。
- `cedar-rides-navigation-node.mjs`：4 PASS，真Router對照quote距離、完整接送與下一站path；不同版本／錯層／後段不可達全部清空線段。原初版把原生直道路由錯假設為多於兩點的FAIL收據保留。
- `cedar-local-pause-node.mjs`：16 PASS，逐字執行實際9／12 UI.step（只剝TS型別）與真core，DOM shell為明示hook fixture。running／countdown在主暫停、地圖、HUD editor與自有面板均凍結時鐘與訂單；原先16 FAIL收據與逐字修前method fixture保留。實際DOM地圖行為由browser套件再驗。

審查四修：原15秒與每回合截止均不得因新倒數後移；第二回合首次全員確認才設定該回合截止。finished穩定快照不套用活賽timeout，但真WS關閉仍正常處理；再次開場保有新的有界私席。quote確認固定已顯示的plan並重新驗限制，不靜默改序。產品外Review-CedarFinishedFreshness／CountdownDeadline原始FAIL先另存before-result再重跑；quote舊method控制組與新拒絕的限制已明示，不冒稱完整舊檔自然場次。

`tools/dev-tests/cedar-games-browser.mjs` 已備且Node語法檢查通過，由root以fresh build集中執行：真catalog、三課雙角色、借還車、實體中立、真3D actor、實際地圖暫停、四席攻防與派遣、基本layout／截圖。換回合與結果fixture明示，不冒充自然行駛。新HUD共用既有Prism專注摘要，失去駕駛／dispose清除；完整HUD版面另由cedar-hud-browser驗。真正離線包／全斷網冷啟動由root整合驗收；本文件不以零WS模組取代離線快取證據，也不宣稱iPhone／外網真人／人類平衡已完成。
