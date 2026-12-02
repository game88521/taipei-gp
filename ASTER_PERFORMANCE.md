# Aster 固定 1、2、5：存檔、離線驗證與同機雙人呈現

作者：Rex <game88521@gmail.com>。2026-12-02。工作副本：`DCISI/taipei-gp-aster-work`；原案 `Rex/taipei-gp` 僅讀取做對照，沒有 commit、push、部署、網路請求或安裝。此文件記錄本專責來源與 Node 結果；全案 build、既有回歸、瀏覽器與手機驗收由主代理整合。

## 固定 1：同步保存相容、合併 autosave 與分階段量測

來源：`src/save.ts`。

- `writeSave()` 仍同步完成並回傳 boolean。每次先檢查 writer／原文漂移，再整理及序列化；與已知主檔原文相同時略過 parse、主檔寫入及 lastGood 重寫。內容有變才完整驗證並同步保存，原 writer Web Lock、救援、容量不足騰出快照、匯入後禁止舊記憶體覆寫等守門保持。
- `requestSave()` 將多次週期保存合併成一個 idle 工作（timeout 1500ms；不支援 idle 時用 100ms timer），執行時讀取最新可變資料。明確 `writeSave()` 會取消排程。`flushPendingSave()` 在有排程時同步保存；既有 writer 的 pagehide 先執行 main 提供的 checkpoint hook，再同步 flush，最後才封鎖 writer 與釋鎖。
- `getSavePerformanceStats()` 回傳有界計數及 guard／prepare／stringify／validate／write／snapshot／total 各階段的次數、累計與最大 CPU 毫秒；不包含存檔內容。`rawChars` 是 UTF-16 字元數，不能當作 UTF-8 bytes。
- 沒有採用僅靠 Proxy／dirty 標記的略過策略，因為外部持有物件仍可直接深層修改。未變資料每次仍需一次整理及 stringify；本項減少重複驗證與寫入，並不宣稱完全消除大型存檔序列化成本。

main 整合：只將原每五秒的週期 `writeSave()` 改成 `requestSave()`，既有明確結算、設定、匯入及 checkpoint 保存仍使用同步 `writeSave()`。主代理已完成週期呼叫及 `getSavePerformanceStats` 診斷整合。新 pagehide flush 已包含在 save writer 內，不需另加非同步 listener。切模式若只排程而沒有既有同步保存，可呼叫 `flushPendingSave()`。

實測對照（真實修前／修後來源、隔離記憶體 Storage）：

| 情境 | 修前 | 修後 |
| --- | --- | --- |
| 相同正常存檔連續十次 | 主檔＋快照共 20 次 setItem | 0 次 setItem |
| 相同大型合法檔，330,522 字元，連續十次 | 20 次 setItem | 0 次 setItem |
| 二十次 request 連續變更 | 無此 API | 合併一個 idle，保存執行當下最新值 |
| 大型檔十次同步總 CPU，最新 Node 收據 | 43.889ms | 17.851ms |

時間是單次 Node 測量，受主機狀態影響，不能換算手機掉幀。兩個 context 的原文漂移、已排程後外頁變更、外部 alias 深層修改、原始損壞及無效進度、離頁先 flush 後停寫均 PASS。無 Web Locks 的原文比對仍不具跨程序原子性，保持原有界線。

## 固定 2：每輪去重、有界 Cache 讀取與結果重用

來源：`src/offline-manager.ts`、`src/voyager-offline-packs.ts`。

每次 snapshot 或 download 建立新一輪，以 URL＋bytes＋SHA256 作為完整性鍵。同一輪只讀取／計算一次，預設最多四個讀取工作，包含 arrayBuffer 與 SHA 完成才釋出讀取名額；同 manager 的重疊輪次合計也受限制。`readConcurrency` 可在 1～8 內設定。`getVerificationStats()` 提供最近輪次宣告數、獨立鍵、重用數、cache/body/digest 次數、最高併發及毫秒。

多包下載先依完整性鍵去重。下載本體驗 bytes＋SHA 後只寫入一次，並將該輪鍵更新為已驗證。完成時以同輪資料回傳 `states`，Voyager 的完成呈現與是否完整判斷共用此份陣列，不再由 render 與另一 snapshot 各做一輪。下一次使用者檢查或修復仍重新讀取快取與 SHA；沒有長期「已驗證」信任。舊 SW 的檢查與操作在每個讀取／提交邊界仍拒絕繼續。刪除共用 URL 也只執行一次。

實測五包各宣告十二共用檔的對照：snapshot cache.match／arrayBuffer／SHA 各從 60 次降為 12 次，最高讀取併發 60→4。一次選五包的缺檔下載從 60 次降為 12 次；同大小內容損毀在下一輪仍查出並只修復一檔。同 URL、不同 SHA 不會共用；SW 在驗證中更換會拒絕舊輪；重疊兩輪共讀二十四個獨立鍵仍至多四個並行，第三次檢查重新執行十二次 SHA。

本專責完成時尚無 dist，當版實際五包宣告／獨立檔總數須由主代理集中 build 後統計；未將舊版 1,615／328 視為本版結果。手機準備時間與記憶體峰值未驗證。

## 固定 5：雙 view 共用呈現預算

來源：`src/summit-splitscreen.ts`、新增 `src/aster-perf-split.ts`。

選單新增 30／60 FPS 繪製上限（預設 60），使用既有 RenderPacer；每次 rAF 的手把／鍵盤讀取、accumulator 與 `SPLIT_STEP` 不受繪製節流影響。漏畫的 dt 合併給相機與輪胎呈現。沿用既有 1.25 DPR 上限，加入 ExpeditionResolution 自動 scale 及既有 Performance 的固定解析度採樣對照。此頁報告沿用 `scope: main`，`mode: splitscreen` 明示本機雙人，沒有擴張既有摘要／備份 schema。

同尺寸 layout 物件重用，只有 aspect 改變才更新 projection；HUD 最多每 100ms 組字，文字相同不寫 DOM。兩個 view 外圍只 reset 一次 renderer.info，停用逐 view autoReset 後還原，讓 Performance 收到兩 view 合計 calls／triangles 與整次繪製提交 CPU。背景、選單／暫停與 inactive 仍使用既有採樣排除。

唯讀診斷 `__split.presentation` 提供 callbacks、inputPolls、physicsSteps、draws、views、projectionUpdates、hudTicks、hudWrites；`__split.performance` 提供現有完整 Performance 報告，`__split.renderScale` 顯示當下解析度比例。效能面板只能在選單／暫停時操作，開始採樣後再進入比賽，暫停可停止或下載。

真實修前／修後 frame 與 draw 函式在固定 120 次 120Hz 回呼下：

| 工作量 | 修前 | 修後 60 上限 | 修後 30 上限 |
| --- | --- | --- | --- |
| 輸入讀取 | 120 | 120 | 120 |
| 固定步長物理 | 49 | 49 | 49 |
| 兩 view render 合計 | 240 | 120 | 60 |
| projection 更新 | 240 | 2 | 2 |
| HUD DOM 寫入 | 240 | 20 | 20 |

另驗橫直切換、背景／暫停、draw delta 累計、解析度只動呈現及雙 view 統計。renderer 替身各 view 為 3 calls／100 triangles，修前僅留下最後 view 的 3／100，修後正確回報 6／200；這是統計修正，不能當作繪製工作加倍。

## 測試、證據與未驗項目

- `node tools/dev-tests/aster-perf-save-offline-node.mjs`：最新 8／8 PASS；不可變結果 `tools/dev-tests/aster-perf-save-offline-1796183868348.json`。先前七例收據 `aster-perf-save-offline-1796183711030.json` 保留。
- `node tools/dev-tests/aster-perf-split-node.mjs`：4／4 PASS；不可變結果 `tools/dev-tests/aster-perf-split-1796183832072.json`。
- 主代理回報既有 `save-regression` 9／9 PASS。既有 Pulse offline suite 首次因尚未 build、缺 dist/sw.js 無法開始；主代理保留原輸出並於集中 build 後重跑。本文件不將尚未執行的 suite 記成通過。

Node 使用真實來源與明確 Storage／Cache／renderer 平台替身，沒有操作玩家資料或呼叫網路。本專責沒有執行 build、瀏覽器、固定三基準、iPhone17／Safari／PWA 飛航、自然路線、長時間 CPU／長幀／GPU、實體記憶體／耗電／溫度測量。上述真機結果不能從工作量下降推定。四核心 car.ts、track.ts、rivals.ts、pitlane.ts 沒有修改。


## 中央封版驗收（2026-12-02）

本文件前述專責階段之待 build／browser 狀態是歷史紀錄。中央封版 5f6bf383b38b，84 套完整序列驗證通過，含雙控／護送真 DOM 與場景、站間保存／恢復、真 context loss／重載及兩 viewport 繪製。詳見 [ASTER_VALIDATION.md](./ASTER_VALIDATION.md)。手機／真 Redis／外網限制仍保留；本輪未 commit、push 或部署。

封版實際離線清單：5 包、1635 筆檔案宣告、332 個 URL／bytes／SHA 獨立完整性鍵；同輪共用鍵會重用驗證，預設讀取／SHA 同時最多四個，下輪仍重新驗證。
