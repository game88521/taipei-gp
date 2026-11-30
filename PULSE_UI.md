> 最終封版 4d01f5cf8a88：`pulse-ui-node` 12 PASS／0 FAIL；`pulse-ui-browser` 4 PASS／0 FAIL。已包含於完整 54 套 PASS，見 [PULSE_VALIDATION.md](./PULSE_VALIDATION.md)。下方早期建置、pilot 數字與待集中驗證文字保留作為分項歷史；最終結果以此前綴和不可變總收據為準，真機與真人限制仍適用。

# Pulse：城市任務辨識、事件讀屏與隊內訊號

作者：Rex <game88521@gmail.com>

本文件記錄 Pulse 第 5、7、8、9 項及社交面板接線。只在 `taipei-gp-pulse-work` 開發；沒有在正式站測試、沒有 commit／push／部署。

## 玩家可見變更

- 定向／配送站點有固定 H／1～6 編號。起終點為方形，100 分站為圓形，200 分站為三角形；完成狀態加勾號。標記材質保留深度測試與霧，不穿牆顯示。
- 停妥進度弧只讀權威 snapshot 的 `dwellMs`。沒有本機插值或自行增加計分；定向讀本人的站點狀態，配送讀本人所持貨單。
- 城市 HUD 展開後提供具體任務卡，分列目標、待回場分數／團隊分數、本單或回場期限、權威停妥進度。原有專注模式的摘要同時顯示此任務，不增加另一組專注設定。定向／配送的「導航此目標」由玩家按下後變更原導航選單。定向／配送／生存的導引箭頭放入同一任務卡正常排版，避免投影卡片壓在「房間／成績」按鈕；搶旗／據點保留原相機投影導引。單人定向／生存不再顯示紅藍隊提示。
- HUD 順序為任務、房間操作、其他資訊；有任務卡時隱藏重複的長段狀態與規則提示，沒有可見好友時不顯示空清單。社交規則面板的階段不另外開 live-region，統一由 Pulse 事件通道播報。
- 補時生存模式接入上述任務卡、3D 補給站、戰術方向提示及真道路導航。導航目的地為目前補給站，路徑使用既有有向道路圖，不以直線充當道路路線。
- 連續倒數、護冠秒數、停妥進度和據點持有時間不進 live-region 事件鍵。新增事件讀屏通道，僅在取站、返場、交貨／失效、比賽階段、準備名單、旗幟／據點狀態、補給站完成、連線狀態等離散事件播報。原來頻繁重寫的社交狀態段落不再標成 `role=status`。錯誤／操作回饋另送此事件通道。
- 社交面板開啟時，同一個事件讀屏節點移入 `aria-modal` 對話框；回駕駛或播放回放時移回 `body`，不放在可收合的 `details` 內。一般開關、斷線要求確認與離房提示共用同一個開關方法，只在面板狀態操作時核對父節點，不在連續影格搬動，也不複製第二個通道。這是避免模態範圍排除事件節點的結構修正，實際朗讀仍待真機讀屏驗收。
- 夜間／雨夜可選柔和補光；白天關閉。這是一盞獨立低強度半球光，不改霧、雨量、路面抓地力、碰撞、視野判定或對手可見規則。偏好保存與備份由主程式統一處理。
- 支援模式的真人隊友可送防守、護送、我來處理、前往目標訊號並按「收到」。每人每兩秒一則、每人只保留一則、八秒到期；revision 變更不清除同場發送限流。護送只傳發送者席位，不附車輛位置。

## 隊內訊號邊界

`shared/pulse-team-signals.ts` 提供版本 `pulse-team-signals-v1`、嚴格 packet parser 與型別。`server/pulse-team-service.mjs` 提供共用 `receivePulseTeamSignal(service,r,p,m,now,flavor)`，`flavor` 為 `social`／`mission`／`branch`。

訊號是獨立 packet，只送同隊真人 socket，不放一般 room snapshot，也不送觀眾。搶旗、據點、配送依當前席位奇偶分隊；巡航、車隊、NG3、NG4 為全員合作。定向、王冠、警匪、追走與離線模式不提供此隊內功能。私人續接尚未確認、舊 runId／revision／epoch、無效目標、過期回覆、對手回覆及多餘欄位均拒絕。

公開目標限制：搶旗僅固定基地；據點僅當前啟用據點；配送為共用倉庫或公開貨單目的地；巡航為既有集合站；車隊為當前固定目標；NG3 為公開路線終點，NG4 為目前分支路段終點。不能提交座標、自由文字或任意車手位置。護送固定 `targetId=self`、`point=null`。收到回覆保持冪等，不能增加重複席位。

## 介面與持有範圍

- `src/pulse-ui-models.ts`：純 snapshot→站點／任務卡模型。
- `src/pulse-ui.ts`：任務卡、事件讀屏、隊內訊號／回覆元件；`src/pulse-ui.css` 為樣式。
- `src/pulse-social-ui.ts`：社交公開訊號目標及離散事件模型。
- `src/pulse-readability-model.ts`：無 DOM／Three 相依的偏好 parser、型別與 key；備份驗證應引用此檔。
- `src/pulse-readability.ts`：易讀設定 mount 與獨立補光 render hook；UI 檔保留 model re-export。
- `src/orbit-city-ui.ts`、`src/orbit-city-visual.ts`、`src/expedition-social-ui.ts`：既有面板、3D 與模式 UI 接線。`createOrbitCityVisual.update` 新增可選第 4 個 `selfSlot`，舊的三參數回放呼叫相容。
- NG3／NG4 client、service、UI 由效能／連線子任務接上述共用 helper 與事件通道。AI／生存／離線回放由模式子任務提供；跨模式派對與偏好保存由主代理提供。本文件不代替它們的測試報告。

## 驗證紀錄

`node tools/dev-tests/pulse-ui-node.mjs`：**12 PASS／0 FAIL**。測試實際純模型與實際 server helper，包含權威進度不自增、倒數不生成新事件、正確模式導引文案、公開固定目標、同隊／敵方／觀眾隔離、限流／TTL、世代拒絕、護送不含座標、回覆冪等及 NG3／NG4。結果在 `tools/dev-tests/pulse-ui-node-result.json`。

`tools/dev-tests/pulse-ui-browser.mjs` 已備妥，交由主代理依序執行；本子任務不自行開 Chrome／preview 或 build。它使用真建置 UI、真 loopback WS 與明示 authority 停車／固定時步 fixture，涵蓋站點／導航、live-region DOM 事件、易讀設定和三種尺寸的完整可點交集，以及真四席配送的同隊訊號／回覆。新增任務卡導引與房間／導航按鈕的矩形交集為零、根與標記均為正常排版、三種尺寸 44px 完整可點、單人模式沒有紅藍文案及單一事件通道斷言。`PULSE_UI_BEFORE=1` 支援對凍結 Orbit build 做缺少新元件的真舊版對照。

同一 suite 另檢查讀屏事件節點在面板開啟時屬於對話框、回駕駛時直接屬於 `body` 且在 `details`／dialog 外，往返保留同一個 DOM 節點與唯一 ID。此次模態範圍修正需要重新建置，不能以修正前的 browser 收據代替。

Pilot 曾暴露三個 runner 問題：predicate 回傳 Three 物件無法序列化、沒有區分社交與回放的同名 course、直接推 authority 後以零 dt client 呼叫導致沒有 UI 通知。均已改為布林結果、限定社交 group、透過實際 client 的固定時步與既有通知節流推進，未放寬斷言。主代理檢視截圖另外確認原相機投影卡會壓住新 HUD；已改為上述任務卡正常排版。最新修正後的完整 browser 結果仍以主代理集中驗證與結果 JSON 為準。

尚未驗證：iPhone 17／Safari 真機、VoiceOver 實際朗讀、外網延遲與多人容量。MutationObserver 零重寫只證明 DOM 事件行為，不能代替真讀屏測試。補光光源／霧／物理欄位檢查也不能代替真人的夜間視覺評估。

四個固定核心 `car.ts`／`track.ts`／`rivals.ts`／`pitlane.ts` 未由本子任務修改。完整 build、chain-stab 和三條固定回歸基準由主代理集中執行；本文件不把尚未取得的集中結果宣稱通過。
