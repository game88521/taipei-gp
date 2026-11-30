# Orbit 1～4：城市連線與多人回放

作者：Rex <game88521@gmail.com>

## 行為

1. NG3／NG4 改由真 `FreeCar` 以 60 Hz 預測自車，收到權威 ack 後重播尚未確認的操控並漸進校正呈現。對手採 80～220 ms 有界插值，不外推。沿用真城市 Collider、路面高度與雨天抓地；投票、確認續接、失焦及過期快照會停止預測。換層、傳送、motionRevision／任務世代切換會清除舊歷史。
2. 已入房的意外斷線沿用 `CityAutoResume`：原 15 秒期限、最多三次、單次最多四秒，背景頁面不新開嘗試。只續接原席，不重送建房、油門、方向、長按作業或選票；成功後仍需明確按「確認恢復操控」。連線／恢復門檻切換立即更新操作按鈕，不受一般資訊150ms節流延後。取消、離房、無效資料／版本錯誤不開新一輪。NG3 補與 NG4 相同的伺服器原期限；更換 nonce 或連回後再掉線不延長保席，`SEAT_BUSY` 可在原期限內重試。
3. 多人回放保留原軌跡與事件。`OrbitReplaySampler` 建立一次 viewer 專用狀態並原地更新，完整比對 schema 1～6 原取樣語義；Scene 僅初始化一次車模，之後不走一般網路快照的預測／歷史重建。可選 30／60 FPS 目標，播放時計獨立前進；暫停在鏡頭收斂後不繪圖，拖曳位置、換鏡頭、跟拍車手、視窗及照片構圖變更會重新繪圖。照片面板停留時亦不持續重畫。
4. 相同 GP／城市廣播共用一次序列化，保留各 socket 自己的 readyState、緩衝上限與關閉行為。NG4 完整 `storyCode` 只在 welcome 或 template 變更傳送；其餘沿用既有 `state` 合併機制，分支切換仍攜帶 route／definition。舊 Prism 客戶端已由真 WS 驗證相容，無新增協定版本或 storage key。

NG3／NG4 長按作業保活降為每 100 ms 一次，搭配操控 60 Hz 仍留在既有每秒 90 則的上限內。離開／dispose 會釋放恢復監聽；`pagehide` 取消交通連線，也沿用全域主存檔 writer 的釋放保護，返回快取頁會顯示「請重新讀取進度」，必須重新載入。重新載入若仍在伺服器原15秒內，可從設定入口手動續接與確認；沒有保證重新載入一定能趕上原期限，也不會繞過保護延用舊手勢。

## 本機證據

所有測試只用本機，未請求公開站，未 commit、push 或部署。

| 腳本 | 已執行結果 | 範圍 |
|---|---|---|
| `tools/dev-tests/orbit-network-performance-node.mjs` | 6／6 PASS | 真 FreeCar／城市 Collider、原期限、凍結 Prism 真來源前後比較、GP／NG4 廣播、schema 1～6 取樣、pacing |
| `tools/dev-tests/orbit-city-recovery-ws.mjs` | 6／6 PASS | 真新舊客戶端＋整合 WS；兩次續接保留原期限、確認 gate、背景 fixture、fatal 單次、三次逾時截止 |
| `tools/dev-tests/prism-entry-ws.mjs` | 15／15 PASS | 原五種城市入口的喚醒、取消及錯誤 greeting 回歸 |
| `tools/dev-tests/orbit-network-performance-browser.mjs` | 11／11 PASS、0 FAIL | NG3與NG4真UI／KeyW、雙重斷線原期限與確認、Chrome freeze／active、真UI取消與手動續接、pagehide的存檔reload保護，以及多人回放按需繪圖與30／60目標 |

每次 Node／WS 執行產生 timestamp evidence 與 `*-result.json`，記錄來源與腳本 SHA-256、來源執行期間不變、cleanup 與限制。完整 build、chain-stab、瀏覽器及其餘模式回歸由 root 集中執行，應以最後結果為準。

### 瀏覽器分項結果

此次通過使用build `6fc5e60fa798`，執行時間為2026-11-27 07:10:33～07:11:32 UTC；不可變原始報告為`tools/dev-tests/orbit-network-performance-browser-evidence-1795763433320/report.json`，最新副本為`orbit-network-performance-browser-result.json`。來源與測試腳本執行期間不變、清理完成，外部請求0、例外0。

| 分項 | 通過數 | 驗證內容 |
|---|---|---|
| NG3／NG4實際按鍵與80ms快照 | 2 | 真城市FreeCar與真WS隊友；舊呈現片段對照、快照間自車位移及對手插值 |
| 確認前連續斷線 | 2 | 第二次續接不重設客戶端期限或伺服器保席；等待確認時不送操控或作業，實際點擊確認後才解除門檻 |
| Chrome freeze／active | 2 | 真凍結後以CDP focus emulation恢復原生visible狀態，經真暫停選單與確認按鈕返回，伺服器原15秒不延長 |
| UI取消及手動續接 | 2 | 本機明示延遲greeting；真點擊取消後零自動封包，再真點擊手動續接與確認，沿用原期限 |
| persisted pagehide／pageshow fixture | 2 | 關閉交通連線、零自動續接，顯示主存檔writer已釋放的reload保護；截圖後按真正重新載入按鈕，再測下一玩法 |
| 多人回放 | 1 | Scene只初始化一次、原錄影不變、暫停draws停止；換鏡頭2→3次draw後再次停止；30／60目標各播放約1.11秒、draws為26／43，符合各自上限 |

上述回放數字是一次桌面Chrome執行的節流及進度證據，不表示設備可穩定達到30或60 FPS。pagehide測試使用明示`PageTransitionEvent`；它證明保護流程與真reload操作，不證明Safari真正bfcache恢復，亦沒有證明重新載入必能在15秒內重新入席。

### 可重現的前後比較

- 前版來源取自 `../taipei-gp-prism-work`，報告保存實際檔案 SHA-256；城市呈現直接執行前版 UI 的 `Object.assign(h.car,p.pose)` 原始片段，廣播直接載入前版服務，回放直接載入前版 `replayRoomAt`，沒有用理想化替代函式冒充舊版。
- 明示 20 Hz／80 ms 傳遞 fixture，180 個呈現 frame：NG3／NG4 自車有位移 frame 58→179，對手 58→172。這證明補足快照間的呈現，**不是 FPS／網路效能量測**。
- 四席 GP：`JSON.stringify` 4→1，單份封包同為 3523 bytes，逐席語義相同。四席 NG4 此 fixture：序列化 4→1，總封包 10112→7780 bytes。此為真服務＋in-process transport，不是免費主機容量測試。
- 1000 次真 production recorder schema 2 取樣：RoomSnapshot 建立 1000→1、`structuredClone` 1000→0。另對 schema 1～6 的邊界、回捲、賽道 seam 與 metadata 結果作深度相等比對，並確認原 frames／events 不變。Node 執行時間只列在 evidence，不能當成瀏覽器 FPS。

## 診斷與回歸入口

- 城市：`__gp.nexusWorkshop.mission.motion.diagnostics`／`branchCoop.motion.diagnostics`；初次入場與世代重設另計 initializations，不當作網路校正距離。`client.reconnectState` 顯示原期限與嘗試次數。
- 多人回放：`__mp.replay.diagnostics`，含 draws、samples、Scene initializations／frames。暫停收斂後 draws 應停止；seek 或換鏡頭應增加，而 initializations 保持一。
- `orbit-replay-fixture.mjs` 的 `makeOrbitReplayFixture(8)` 由正式 RoomService／AI／recorder 產生合法 Monaco 回放（41 frames、2 個真實事件），共用給 UI 與 network browser runner。authority clock 與 DNF 結束是明示 fixture，沒有捏造事件。
- 既有 `prism-story-node.mjs`、`prism-story-seat-node.mjs` 的 room-only 等待已改為支援既有 state hydration，再驗完整權威 snapshot 的深度語義相等；分支轉換還要求封包本身完整攜帶新route／definition。原投票、平票、不得瞬移、世代與原席憑證安全斷言保留。`prism-story-node` 最近11 PASS／1 FAIL為舊46類備份數量斷言，現已改嚴格比對前版46類原身份／順序／上限及明確兩類Orbit新增結果，待集中重跑。
- 原始失敗均保留：`orbit-network-performance-browser-evidence-1795762256570`為UI節流競態、`1795762684998`為Chrome active後仍hidden、`1795763039732`為pagehide正確的reload保護。Chrome原生visibility診斷已證實active後hidden=true、phase=waiting；CDP focus emulation後visible且成功確認。runner使用Chrome實際freeze／active及CDP focus emulation，沒有覆寫document.hidden，也沒有直接呼叫client確認。後續每個pagehide測試以真reload按鈕進入新頁再測下一玩法。

## 限制

目前自動恢復由已建立 WebSocket 的 close 事件啟動；快照停更 180 ms 會先停預測。三次／15 秒不是跨網路成功保證。真 iPhone 17／Safari、真正 Safari bfcache、移動網路、熱衰退、耗電與 Render 容量仍需實機／實際環境驗證；桌面 Chrome 的尺寸或 persisted PageTransitionEvent 不算實機或真正 bfcache 通過。

`car.ts`、`track.ts`、`rivals.ts`、`pitlane.ts` 未由本項修改；未加入模擬亂數或變更單人固定基準。
