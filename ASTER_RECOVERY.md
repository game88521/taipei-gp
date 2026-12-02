# Aster 項目 3、4：畫面中斷與持久站間續局

目前為隔離副本內的實作與本機證據，未 commit、push、部署、安裝；沒有讀取或輸出任何真實環境變數值，也沒有測試正式外網。正式 Render 是否配置 Redis 與簽章金鑰**未驗證**，不能據此宣稱線上已啟用持久續局。

## 項目 3

城市 CPU 陣列已釋放，無法安全沿用 contextrestored 後的場景。本次保留重新載入方案；不嘗試會錯用已釋放資料的原地重建。中斷時立即停止輸入、物理與繪圖，取消多人地圖/進房工作，保存原本支援的賽季/週末全場檢查點、自由位置及計程車行程。未支援精確續接的練習、排位、即時比賽明確說明限制。

新增 `src/aster-recovery.ts`。sessionStorage 僅存導回模式、說明與原席期限提示，不包含進度、即時車況或私密原席證明。重載後先顯示恢復提示，玩家按鈕只開啟原模式面板；續賽與原席恢復仍需原有流程確認。主頁初始化期間就中斷亦有可用的重載按鈕。

城市社交 context loss 以 `disconnect(false)` 停止傳輸並保留本瀏覽器原席證明；此時 pagehide 不再呼叫會清證明的 `stop()`。保留後端原有 15 秒席位限制與接回後的操控確認；前端提示不會延長伺服器期限。到期後不會自動建立替身席位或重建未完本場。失去 context 的 bfcache 多人頁不會自動 restore。

`node tools/dev-tests/aster-recovery-node.mjs` PASS：導回提示 roundtrip、路徑隔離、原 15 秒截止、到期、損壞/禁止儲存及私密證明鍵隔離。真 iPhone 17 Safari、PWA 切 App、GPU context loss、VoiceOver、bfcache 操作與實際視覺結果**未驗證**，由 root 集中 build/browser 驗收。

## 項目 4

新增 `server/aster-checkpoint-ledger.mjs`。ledger 本身不讀環境變數；`server/index.mjs` 使用既有 `createStore` 注入 Redis REST（沿用 `KV_REST_API_URL`/`KV_REST_API_TOKEN` 或 `UPSTASH_REDIS_REST_URL`/`UPSTASH_REDIS_REST_TOKEN`）。測試一律注入 loopback 設定。無配置採明確 `volatile` 模式，health 的持久/重啟續局旗標為 false。

Redis Lua 以同一 lineage key 原子完成：

- publish：compare-and-set 前一 generation；相同新 generation/id 重送冪等。
- check：generation 與 checkpoint id 必須同時等於持久 latest。
- claim：驗證 latest 並獨占 owner；同程序重試冪等，其他程序拒絕。

紀錄 TTL 不超過簽章票本身期限，claim 保留原 TTL。Redis 只保存 generation、id、expiresAt 與程序 owner，沒有席位 secret、玩家 session token 或即時車況。儲存錯誤/503/逾時皆拒絕發布或恢復，不改用 RAM 通過。已 commit 但 HTTP 回覆逾時的發布，原程序保留同份待確認候選，重試相同 id。

適用城市派對、好友盃、跨圖錦標賽與舊 Series 續賽。`checkpointFlow` 在無配置時維持原同步 API，配置持久儲存才回 Promise。所有 callers 均接回流程；WebSocket 接收端在 HTTP 工作未完時逐連線序列化，佇列上限 16，捕捉 rejection，並在 await 後檢查房間/連線仍有效。原房及已上線原席不會因恢復要求被取代。

**已使用 claim 的摘要只允許原擁有程序內續接。** 該程序死亡後，另一程序不能再次用相同摘要重建房間，以免復活已繼續的比賽；必須使用更新的站間摘要。首次 restore 前，已發布摘要可跨重啟恢復。這是保守的單次恢復規則，沒有把即時房間狀態假裝成持久資料。

health 新增嚴格 40 hex 的公開 `gitCommit`（RENDER_GIT_COMMIT 等公開 SHA，沒有完整則 null）、Pulse 三能力、Aster recovery/checkpoint/mixed 版本、持久模式與簽章/重啟條件。公開 health 不含儲存 URL、token 或簽章金鑰。

`node tools/dev-tests/aster-checkpoint-persistence-node.mjs`：**10 PASS / 0 FAIL、43 次真 loopback HTTP**。包含多個真 Node child process、CAS 競爭、唯一 claim、fixture 檔案持久與重啟、拒絕舊世代、timeout-after-commit 冪等、HTML 503 隱藏、無配置、Series 真 WS 跨 server 拒票，以及城市真 WS export→兩席 ack→server 重啟原席 restore→另一 server 拒重複 claim。

測試 stand-in 是本機 Redis REST 狀態機與磁碟檔案，確實走正式 HTTP 呼叫與真 WS；**沒有執行真 Redis Lua，Redis provider 相容性/實際配置仍未驗證**。已讀 [postman:api-simulation](C:/Users/RexChiu/.codex/plugins/cache/postman/postman/1.6.0/skills/api-simulation/SKILL.md)，依其原則分開紀錄替身證據與真服務限制；cache 非 simulation member，沒有假裝 Postman 已驗真 Redis。

既有回歸：meridian-checkpoints 7/7、meridian-checkpoint-client 5/5、meridian-racing-node 11/11、pulse-party-node 9/9、evolution-multiplayer-server 18/18、horizon-multiplayer-server 25/25 PASS。Horizon 首次為 24/25，發現既存 create-configured 首快照原房主為空的問題；以唯讀原案 HEAD `04ddc865d7fcdbc9dc65400d75fe943bc5e49fb6` 真 WS 對照重現，將原房主賦值移到 welcome/broadcast 前。`aster-host-before-node.mjs` 證明 before 空、after 正確且原案 bytes 不變。

新增的 Aster 派對 plan 恢復已接 `restoreAsterPlan`，清除票選、保留建議賽程/current，要求 `asterPlanVersion` 配套能力；外層 checkpoint exact keys 已接受實際 client 的 asterMixedVersion；雙瀏覽器 UI 原席恢復已納入中央驗收。`aster-plan-checkpoint-node.mjs` PASS：以直接 service 指令與真城市 geometry，兩個原席恢復北城路線/雨天/current/upcoming、清票選、拒絕舊版本，嚴格 parseSocialRoom 通過；這項為同步 fixture，不當作真 HTTP/人類駕駛證據。


## 中央封版驗收（2026-12-02）

本文件前述專責階段之待 build／browser 狀態是歷史紀錄。中央封版 5f6bf383b38b，84 套完整序列驗證通過，含雙控／護送真 DOM 與場景、站間保存／恢復、真 context loss／重載及兩 viewport 繪製。詳見 [ASTER_VALIDATION.md](./ASTER_VALIDATION.md)。手機／真 Redis／外網限制仍保留；本輪未 commit、push 或部署。
