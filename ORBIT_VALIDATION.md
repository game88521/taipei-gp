# Orbit 完整本機驗證

作者：Rex <game88521@gmail.com>

2026-11-27，本輪 build **`6fc5e60fa798`**，**39 套完整序列驗證全部 PASS**。開始 2026-11-27T07:14:33.977Z，結束 2026-11-27T07:22:29.149Z。此結果包含重新建置，不是拼接分項收據或沿用前輪 PASS。

完整原始 JSON：`DCISI/taipei-gp-orbit-work/tools/dev-tests/orbit-validation-1795763673975-9502ece5/report.json`，SHA256 `257c0c727e08195d37f1ea95e363709637a738c0332a3fcfcaa2a9fef9e40915`。每套 stdout、stderr、fresh 結果副本與來源／測試 hashes 均在同一不可變目錄。大型截圖與歷次 FAIL 保留於工作副本 tools/dev-tests，未包入原案來源交付。

產品（含 Postman 契約）、測試腳本、完整 runner 與 build 在驗證期間均未變。測試只使用本機 dist preview 4317、專用 Chrome CDP9336、loopback WS 與 API 下游替身；沒有正式站試玩、commit、push 或部署。

| 測試套件 | 結果 | 收據列示案例數 |
|---|---|---|
| build | PASS | — |
| orbit-ui-node | PASS | 7 |
| orbit-network-performance-node | PASS | 6 |
| orbit-city-recovery-ws | PASS | 6 |
| orbit-modes-node | PASS | 12 |
| orbit-cloud-node | PASS | 9 |
| orbit-cloud-postman | PASS | 1 |
| prism-entry-cloud-node | PASS | 9 |
| prism-entry-ws | PASS | 15 |
| prism-ui-node | PASS | 11 |
| prism-performance-node | PASS | 10 |
| prism-city-modes-node | PASS | 13 |
| prism-story-node | PASS | 12 |
| prism-story-seat-node | PASS | 4 |
| expedition-diagnostics-node | PASS | 15 |
| lantern-ui | PASS | — |
| lantern-performance-node | PASS | 10 |
| lantern-api-node | PASS | 13 |
| lantern-api-deadline-node | PASS | 7 |
| lantern-ctf-node | PASS | 6 |
| lantern-story-node | PASS | 8 |
| beacon-modes-node | PASS | 11 |
| leaderboard-regression | PASS | 12 |
| orbit-ui-browser | PASS | 10 |
| orbit-network-performance-browser | PASS | 11 |
| orbit-modes-browser | PASS | 4 |
| orbit-cloud-browser | PASS | 5 |
| prism-ui-browser | PASS | 4 |
| prism-performance-browser | PASS | 4 |
| prism-city-modes-browser | PASS | 3 |
| prism-story-browser | PASS | 2 |
| prism-cloud-browser | PASS | 3 |
| lantern-ui-browser | PASS | 4 |
| lantern-performance-browser | PASS | 3 |
| lantern-modes-browser | PASS | 5 |
| lantern-online-browser | PASS | 6 |
| harbor-reading-browser | PASS | 6 |
| harbor-quick-room-browser | PASS | 7 |
| chain-stab | PASS | 3 |

案例數「—」代表該套用建置或 stdout 證據，不另捏造案例數。39 套是套件總數，不是全部斷言數。

## 固定基準與核心

chain-stab 三項為 BOT lap2 **54.425 hits=0**、GP 陳冠宇 **162.0／aiHits 8**、pittest 陳冠宇 **175.7／aiHits 5**；BOT aiHits **0**。沒有調整基準。

四個核心與承接的原案 raw bytes 相同：

| 檔案 | SHA256 |
|---|---|
| src/car.ts | `1364f4bb460c9c920ec9c1fe2e312f3d9c75f18a2fb789ed37e411eb4d1cc6cd` |
| src/track.ts | `01510a93caca3fb9a49a0e221db4b30df92dd45738163e5da5ec96d01f4bdd96` |
| src/rivals.ts | `6ca2489398723fbf500fda0b5cbe8644b0a4e899ed7bb6c48c24e0b2e4c12ee7` |
| src/pitlane.ts | `cf8fd377c809d79a8f41c8295761036abd8bef35b3980b399e708b41e2cfee32` |

## 對照與失敗紀錄

介面有凍結 Prism before 2 案；新介面 after 10 案。行車呈現、廣播與回放使用真前版來源／正式 recorder 對照，工作量與呈現連續度不能換算硬體 FPS。分項證據見 ORBIT_UI.md、ORBIT_NETWORK_PERFORMANCE.md、ORBIT_MODES.md、ORBIT_CLOUD.md。

原始 FAIL／PARTIAL_FAIL 未刪除。測試中修正了續接按鈕受資訊節流延後的產品問題，以及雲端預覽／帳戶切換期間失效的競態。原測試對完整 state 的假設改為實際 welcome/state 序列 hydration 後再深度比對權威快照；原 44 入口與 46 備份類別逐項保留，另精確驗證 4 個入口與 2 類離線摘要，沒有只放寬數量斷言。

Chrome active 後仍可能 hidden，測試明示使用 CDP focus emulation 並操作真正暫停選單。pagehide 會釋放存檔 writer，正確要求重新載入；測試保留該保護並點真正重新載入按鈕，沒有藏掉保護視窗。persisted PageTransitionEvent 是 fixture，不是真 Safari bfcache。

四人配送曾有起跑逾時；增加清理前狀態診斷後分項與完整驗證均通過，但沒有證明先前逾時的根因。未放寬四真人準備門檻、伺服器停頓取消或比賽權威規則。其他測試等待／fixture 修正原因保留於各分項文件及原始收據。

## 實際限制與交付

線上模式的瀏覽器測試為一個真瀏覽器加其他真 loopback WS；姿態／時鐘 fixture 均有標示。離線 AI 完整對抗使用真道路與物理，但真人車為靜止輸入，不能當作人工玩法平衡驗收。

雲端測試使用實際 HTTP handler 與有狀態 Redis REST 命令替身；Postman CLI 本機 3 requests／3 assertions，沒有登入或發布 workspace。真 Redis Lua、公開 Vercel Functions、iPhone 17／Safari／VoiceOver、外網四真人、免費主機容量與長時間溫度耗電未驗證，最後依 ORBIT_PHONE_TEST_PLAN.md 補驗。

承接 main `48660dac6b0ac2f370c5829f55629951c5c668ac` 與其未提交 Prism 修改。本輪原案套用結果只以 `DCISI/taipei-gp-orbit-delivery/result.json` 的 APPLIED_BUILD_VERIFIED／verified:true 為準；套用工具會先備份、逐檔 CAS、保留其他檔案、離線建置並比對封版 build。沒有提交與發布授權。
