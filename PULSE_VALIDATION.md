# Pulse 完整本機驗證

作者：Rex <game88521@gmail.com>

本機封版 **4d01f5cf8a88**，**54 套完整序列驗證 PASS**。開始 2026-11-30T04:43:36.632Z；結束 2026-11-30T04:55:42.583Z。完整不可變收據：`tools/dev-tests/pulse-validation-1796013816629-d89be792/report.json`，每套 stdout／stderr 與結果均獨立保存並驗雜湊。來源、測試腳本、runner 與建置於整輪期間保持一致。未在正式站試玩，沒有 commit、push 或部署。

## 固定基準與來源

- BOT lap2 **54.425 hits=0**，aiHits **0**。
- GP 陳冠宇 **162.0**，aiHits **8**。
- pittest 陳冠宇 **175.7**，aiHits **5**。
- car／track／rivals／pitlane 四核心 raw bytes 與原案 dirty baseline 完全一致。

## 每套結果

| 套件 | 結果 | PASS 案例 | 毫秒 |
| --- | --- | ---: | ---: |
| build | PASS | 見個別收據 | 14366 |
| pulse-ui-node | PASS | 12 | 288 |
| pulse-network-performance-node | PASS | 見個別收據 | 217 |
| pulse-snapshot-watch-ws | PASS | 見個別收據 | 8714 |
| pulse-modes-node | PASS | 10 | 2531 |
| pulse-modes-ui-node | PASS | 3 | 229 |
| pulse-party-node | PASS | 9 | 3653 |
| pulse-offline-packs-node | PASS | 9 | 786 |
| aurora-social-node | PASS | 9 | 2664 |
| meridian-checkpoints-node | PASS | 7 | 247 |
| frontier-city-replay-node | PASS | 19 | 339 |
| pulse-ui-browser | PASS | 4 | 21419 |
| pulse-network-performance-browser | PASS | 3 | 19858 |
| pulse-modes-browser | PASS | 4 | 8782 |
| pulse-party-browser | PASS | 4 | 22654 |
| pulse-offline-packs-browser | PASS | 6 | 34065 |
| orbit-ui-node | PASS | 7 | 230 |
| orbit-network-performance-node | PASS | 6 | 1726 |
| orbit-city-recovery-ws | PASS | 6 | 17874 |
| orbit-modes-node | PASS | 12 | 2352 |
| orbit-cloud-node | PASS | 9 | 3742 |
| orbit-cloud-postman | PASS | 1 | 13456 |
| prism-entry-cloud-node | PASS | 9 | 1753 |
| prism-entry-ws | PASS | 15 | 9984 |
| prism-ui-node | PASS | 11 | 242 |
| prism-performance-node | PASS | 10 | 1036 |
| prism-city-modes-node | PASS | 13 | 2105 |
| prism-story-node | PASS | 12 | 30174 |
| prism-story-seat-node | PASS | 4 | 1360 |
| expedition-diagnostics-node | PASS | 15 | 1287 |
| lantern-ui | PASS | 見個別收據 | 518 |
| lantern-performance-node | PASS | 10 | 1195 |
| lantern-api-node | PASS | 13 | 4743 |
| lantern-api-deadline-node | PASS | 7 | 8754 |
| lantern-ctf-node | PASS | 6 | 1938 |
| lantern-story-node | PASS | 8 | 364 |
| beacon-modes-node | PASS | 11 | 273 |
| leaderboard-regression | PASS | 12 | 2103 |
| orbit-ui-browser | PASS | 10 | 18534 |
| orbit-network-performance-browser | PASS | 11 | 56340 |
| orbit-modes-browser | PASS | 4 | 38191 |
| orbit-cloud-browser | PASS | 5 | 17452 |
| prism-ui-browser | PASS | 4 | 25977 |
| prism-performance-browser | PASS | 4 | 26588 |
| prism-city-modes-browser | PASS | 3 | 22020 |
| prism-story-browser | PASS | 2 | 44843 |
| prism-cloud-browser | PASS | 3 | 8056 |
| lantern-ui-browser | PASS | 4 | 27458 |
| lantern-performance-browser | PASS | 3 | 12011 |
| lantern-modes-browser | PASS | 5 | 20997 |
| lantern-online-browser | PASS | 6 | 33135 |
| harbor-reading-browser | PASS | 6 | 34027 |
| harbor-quick-room-browser | PASS | 7 | 22399 |
| chain-stab | PASS | 3 | 64234 |

各套的案例是不同層次驗證，不把重複的斷言相加冒稱獨立使用者情境。部分單套只輸出總成功狀態，請讀該套原始收據。

## 修前與失敗證據

- UI 修前使用真正凍結 Orbit build **6fc5e60fa798**，收據 `tools/dev-tests/pulse-ui-before-browser-evidence-1796009929947/report.json`，不是套舊 CSS 的合成對照。
- 快照停更 suite 實際載入凍結 Orbit client，確認 OPEN＋pong 但快照停止時舊行為不會續接；Pulse 使用原 episode／deadline 恢復並等待操控確認。
- 離線快取已以實際 SW Request 重現 Vary:Origin 失配；Node 對照舊 SW／新 SW，真冷啟動使用新頁、清除並停用 HTTP cache、只留本版 CacheStorage，分頁與 SW 同時斷網，未快取 probe 必須失敗。
- 先前 full 與 pilot 的 FAIL、完整診斷及截圖仍保留，沒有把 partial PASS 當完整通過。初期 UI runner 的序列化、同名場景選取、通知時步與準備狀態同步問題均記於分項文件；HUD 遮擋、練習不必要寫存檔、隱藏種子、續局模式重設與離線快取失配屬實際修正。

車庫按鈕實際 CSS 最小尺寸為44px，但大捲動座標的矩形相減曾回傳43.9999694824。量測工具僅容許0.0001 CSS px浮點誤差，原始值保留；43.99px仍明確拒絕，完整裁切交集與五點命中要求不變。此為測試精度修正，未修改產品尺寸。

舊多人回放測試的固定900ms等待曾在第一格昂貴繪製後過早取樣，把鏡頭收斂的合法第二格當成暫停多畫。改為等待12個真rAF計數及播放時間安定，再獨立觀察18個真rAF，逐筆要求零取樣、零繪製、播放時間不變；初始化一次、切鏡頭須真重畫與30／60實際時間上界檢查全保留，沒有把預期1改成2。

## 證據範圍

桌面 Chrome 獨立 context、三種尺寸、實際 DOM／畫面／loopback WS 與本機 authority。離線冷啟動確認真遊戲入口與本機 running，未冒稱完成整場真人駕駛。規則姿態、固定時步、四席確認及站間 service.finish 等 fixture 於個別收據明示。

Postman 使用既存本機 collection 的三個歷史讀取／明確還原請求，3個HTTP請求／3個collection斷言、0失敗、CLI exit 0；下游為有狀態 Redis REST stand-in，未驗真 Redis Lua 或公開 Functions，也不發布事件到共享工作區。

尚未驗證：iPhone 17／Safari／VoiceOver、實體飛航模式與 PWA 長期保存、外網四真人、免費服務容量、人工 AI 平衡與完整自然返家得分、長時間耗電溫度。最新站間世代在 RAM，固定 HMAC 跨重啟驗真不等於跨重啟永久防重播。效能工作量不是 FPS 承諾。手機最後依 [PULSE_PHONE_TEST_PLAN.md](./PULSE_PHONE_TEST_PLAN.md) 補驗。

## 套回原案

本文件是封版驗證，套用成功仍以外層 `DCISI/taipei-gp-pulse-delivery/result.json` 的 `APPLIED_BUILD_VERIFIED`／`verified:true` 為準。先備份、逐檔 CAS、保留未選檔、原案離線建置及驗雜湊，不 reset、commit、push 或部署。
