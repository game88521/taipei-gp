# Aster 城市合作新玩法（固定項 11、12）

作者：Rex <game88521@gmail.com>。本次僅本機實作與測試，未 commit、push、部署或連線正式服務。四個核心檔未修改。

## 交付與規則

- `shared/aster-games.ts`：`aster-city-games-v1` 房間、角色輸入與 `aster-games-replay-v1` 匿名記錄嚴格解析。所有命令帶 code/runId/revision/epoch，拒絕未知欄位、舊世代、重送 seq、跨角色輸入。
- `server/aster-games-service.mjs`：獨立 `/city-games` authority，沿用 `realCityWorld()`、真實 Router/WorkshopRoads、FreeCar、city collider、streetContact。由南城可達道路截取 360m，18 個有序同層檢查點；不提供 pose、分數、完成或傳送命令。
- `src/aster-games-client.ts`、`src/aster-games-ui.ts`、`src/aster-games-release.ts`、`src/aster-games.css`：建房、入房、全員準備、倒數、角色確認、原席續接、結果、模式選擇、匿名 JSON 下載。入口 `btn-aster-games` 可由 catalog dataset 指定 `dual` 或 `escort`，支援 `finishBeaconModeLaunch` acknowledgement。

雙控：2 真人共用一車合作計時，4 真人為兩隊各一車；1 或 3 人不能起跑。方向手只有 steer，油煞手只有 throttle/brake。360m 分成兩段，180m 換手站須在 6m 內、低於 1.8m/s 停妥 0.6 秒，全隊到站後交換角色、增加 epoch、全員放開並重新確認，再三秒倒數。每隊以兩段有效駕駛時間總和計分；等候另一隊到站的時間不計。每個畫面只對同一輛權威車插值，不以兩個完整駕駛各自預測。

護送：1～4 真人各開一車，加一輛獨立 NPC（最多五個 actor，NPC 不占玩家席）。NPC 由 `CtfRoadDriver('casual')` 沿真實道路純控制駕駛，至少一位同層、有效且在 85m 內的護送者才前進。安全值從 100 開始，有人護送時每秒減 0.035，無人時每秒減 0.4；真實牆壁／車車接觸按實際衝量扣除並記錄歸因。卡住只倒車、轉向與重規劃。NPC 過完 18 門、同層低速停妥一秒且有人在旁才完成。交付合作版；四人攻防版未實作，依分析提案先合作版範圍。

兩模式三秒倒數、六分鐘限時。輸入超過 0.5 秒未更新則煞停，超過 1.2 秒令全房暫停；斷線同樣全房暫停，15 秒內須恢復並由全員放開重新確認，逾時中斷。選單內仍以 frame 傳 neutral 心跳。實體 release guard 以 capture 追蹤鍵盤與觸控、直接檢查標準手把，至少 650ms 中立才接受確認；不依賴選單中固定回零的 `Input.read()`。可由 main hook 補傾斜回中判斷。

`src/aster-games-input-clock.ts` 將所有 UI input 來源統一到 `performance.now()` 的 30Hz 排程；step、frame、背景呈現 callback 重複呼叫不再重複累加 dt，長幀只送一包。active 轉 inactive 立即送一次並重新計時，open／blur／visibility／準備與確認共用同一排程；不調高 server 90 包／秒上限、不改物理或 client protocol。

## 整合合約（main/index 由 root 整合）

Server：

```js
import {AsterGamesService} from './aster-games-service.mjs';
const gamesService = new AsterGamesService({
  maxRooms: Math.min(2, capacity.cityRooms), maxClients: capacity.connections,
  worldFactory: () => cityRaceService.world(), ...options.gamesOptions,
  now: options.now ?? Date.now,
});
// services Map 增加 ['/city-games', gamesService]
// 既有 runtime timer 加 60Hz gamesService.tick()、5 秒 heartbeat()
// close() 加 gamesService.close()，return 與 health 可公開 version/rooms/connections
```

UI 僅在使用者開啟時動態載入 `mountAsterGames`，不要頂層 import UI/Three/車模組。Options 繼承 `ExpeditionSocialOptions`，額外 optional `controlsReleased(): boolean`。`enter/left/open/close/canEnter/isDriving/configure` 使用相同借車及還車邏輯，`configure('sedan','dry')`；root 對 active/busy/opened 加入互斥與正式存檔／單人工作 gate。

車模由新玩法完整擁有：main 的 `expeditionOwned()` 會隱藏原單人車，因此 UI 為所有 authority actors（包含自己的 team/player actor）各畫一個 `aster-actor-<id>` sedan。自己的 mesh 直接跟隨相機所用、已完成權威插值的 `o.car`，不再二次平滑；其他車保持遠車插值。同一 actor ID 跨換手／續接／續局重用一個 model，名單移除或 stop/dispose 時釋放 geometry/material 並移出 scene，避免重複車模。此修正的真實世界可見性由 root 集中 browser scene 斷言驗收。

```ts
controlsReleased: () => !input.tilt || input.getTiltState().status !== 'ready'
  || Math.abs(input.tiltRaw - input.tiltZero) <= input.tiltDead
```

回傳：`active`、`busy`、`opened`、`mode` getters；`getmode()`；`open('dual'|'escort'?)`；`close()`；`stop()`／`leave()`；`step(dt)`；`frame(dt)`；`navInfo()`；`dispose()`；`client`。`open` 不會建房或起跑。`navInfo()` 有真實道路 path/ys/next，可接既有 minimap/導航箭頭。

`client` 有 `room/selfId/self/status/fresh/resumable`、`resume()`、`disconnect(false)`、`command()`、`input()`、`downloadReplay()`、`cancelReplay()`。`disconnect(false)` 保留原席並取 `min(原期限, now+15s)`，不滾動延長；正常 `stop/leave/dispose` 會清除。原席存放 sessionStorage 的 `taipei-gp-aster-games-seat-v1`，包含 endpoint/code/selfId/token/expiry，嚴格解析且綁定 endpoint。在線時最多每秒更新存活上限；drop 後固定期限。重載只顯示手動續接，不自動入房、確認或加進度。原席秘密不進任何房間快照、模式記錄或 JSON 匯出。

## 有界匿名記錄與清理

每 0.2 秒採樣，座標／物理值量化到小數四位；全場最多 2,000 畫格，包含所有車與 NPC。匿名 actor IDs 為 team-N/player-N/target，只有席位編號，不含暱稱、房間碼、私席 ID 或 token。最多 1,000 模式事件，為 finish 預留一筆；達事件上限明示 `truncated:true`，UI 也告知。16KB 分塊、總量 2.2MB 上限，client 逐塊嚴格驗證並以 25ms 節流，避免與輸入共用 90 次/秒限制相撞；結果房不再傳多餘 neutral。取消、離房、換場、斷線與 dispose 均清除下載計時器。

最多兩房（可注入較小容量）、每房四真人；慢連線 256KB 背壓關閉，4KB 入站訊息、90 次/秒上限。所有 graphical geometry/material、DOM、raw release listeners、WS、下載／握手／入房 timers 均有清理。沒有新增常駐獨立 render loop 或第三方依賴。

## 本機證據

- `node tools/dev-tests/aster-games-node.mjs`：12 PASS、0 FAIL，真 loopback WebSocket。涵蓋版本／未知欄位拒絕、1/3 人禁起跑、4 人起跑、角色與 seq/run/epoch/revision 拒絕、實際合成控制驅動 FreeCar、同層與跳躍 guard、失聯煞停與原席／全員確認、15 秒截止、分塊匿名記錄、四真人加獨立 NPC、附近護送 gating、真操控加速撞 NPC 的衝量／安全扣除／玩家歸因、事件達上限仍保留 finish、清理。結果：`aster-games-node-result.json`。
- `node tools/dev-tests/aster-games-client-node.mjs`：10 PASS、0 FAIL，實際前端 client 經真 WS。含錯 hello、取消握手立即完成、續接失敗可重試且不延長期限、sessionStorage 重載原席、實體 release latch、超過 1MB 的下載及 30Hz 競合流量。大檔為明示 transport fixture，不作自然行駛證據。結果：`aster-games-client-node-result.json`。
- `node tools/dev-tests/aster-games-release-node.mjs`：5 PASS、0 FAIL，直接掛載實際 release guard 與其 capture handlers；以 native Event 的真 target 驗證按鈕移焦不重設確認、子元素 blur 不會清掉持鍵、真正 window blur/focus 仍需重新中立、觸控／手把 gating 與 listeners 清理。Node 沒有 DOM 祖先樹，子事件轉交 capture listener 的部分為明示事件傳播 fixture，完整按鈕點擊仍由 root browser 驗收。此回歸修正了 capture window listener 會收到子元素 focus/blur、導致每次按準備都重設 650ms 的實際 browser 問題。
- `node tools/dev-tests/aster-games-input-node.mjs`：4 PASS、0 FAIL，VM 直接執行逐字的修前／目前 UI.step。修前在 duplicate dt 加既有150ms呈現 pump 的三秒排程送299包、單秒峰值102；修後同排程90包、峰值30，另驗600Hz重複callback、正常active／neutral30Hz、長幀無burst、立即inactive release、fresh煞停。修前來源與函式 SHA、逐字交付 fixture 在 `aster-games-input-before.mjs`，原JSON及初次修產品前重現收據 `aster-games-input-clock-before-result.json` 僅為本機證據；此為訊息速率證據，不代表 FPS 或本次 browser 離房失敗的已知根因。最終收據 `aster-games-input-node-result.json` 含來源不變與清理。
- `node tools/dev-tests/aster-games-dual-natural.mjs`：2 真人一車與 4 真人兩車均以實際角色輸入自然走完兩段並全員換手確認；沒有 pose、速度、gate 或分數 fixture。2 人實際 356.9m、兩段 29.75／27.75 秒；4 人兩車總 723.6m，各完成兩段。
- `node tools/dev-tests/aster-games-natural.mjs`：1 與 4 真人護送均由 NPC 自然走完 18 門，NPC 實際行駛 357.9m、安全約 98；只餵真控制輸入，沒有直接改位移／速度／進度／結果。
- TypeScript `tsc.cmd --noEmit` 已通過；最終 build、browser、跨頁模式轉換與截圖由 root 集中驗收。此文件不宣稱真外網多人、Safari/PWA、實機 FPS 或人類操控平衡已驗收。


## 中央封版驗收（2026-12-02）

本文件前述專責階段之待 build／browser 狀態是歷史紀錄。中央封版 5f6bf383b38b，84 套完整序列驗證通過，含雙控／護送真 DOM 與場景、站間保存／恢復、真 context loss／重載及兩 viewport 繪製。詳見 [ASTER_VALIDATION.md](./ASTER_VALIDATION.md)。手機／真 Redis／外網限制仍保留；本輪未 commit、push 或部署。
