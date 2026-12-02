# Aster 完整本機驗證

作者：Rex <game88521@gmail.com>。2026-12-02。

本機 build **5f6bf383b38b**；**84／84 套 PASS**。使用 node tools/dev-tests/run-aster-validation.mjs 完整模式，由 build 開始，所有 Node／WS／HTTP／瀏覽器／固定基準依序執行。不可變證據：`tools/dev-tests/aster-validation-1796197536596-e6ea76a6`；機器可讀摘要：[ASTER_VALIDATION.json](./ASTER_VALIDATION.json)。所有產品、測試與 runner 雜湊、build ID 在整輪保持，沒有拿 subset PASS 冒充完整驗證。

固定基準：BOT lap2 **54.425 hits=0**，GP 陳冠宇 **162.0／aiHits 8**，進站回歸 **175.7／aiHits 5**；BOT aiHits 0。四核心 raw bytes 相同。原案套回後另做離線建置與逐檔驗證，成功以 delivery/result.json 為準。

原始 FAIL／對照都保留在開發副本：43px 手機操作欄、window capture 誤判子元素 focus 導致不能準備、modal 尚 inert 時無法回焦、context loss 被既有 modal 擋住，均由真瀏覽器抓出並修正。測試本身也修正兩個不合法判定：未完成巡遊不得以 complete fixture 結算；重載後 JSON key 順序與正常 playTime 增加不等於進度污染，現在深度比對所有其他值並另驗 playTime 單調與實際時間上限。

一次完整 run 的站間切場曾轉入連線恢復，隨後讀取 room.runId 失敗；根因尚未證實。未放寬斷言或安全期限，新增安全的 close／client／server 時序診斷後，單套六案重新通過，原失敗收據仍保留。最終完整 run 的結果與不可變證據另見上方；這不代表已證明外網不會短斷線。中央完整回歸另抓出護送碰撞測試的方向假設失配：generic road profile 的 NPC 回道路中線，測試車固定 steer 0 追車，側向錯開 2.015m 而未碰撞。僅修改測試依 live target 產生 steer，保留 slot 0、value > 100、安全下降 > 0.5 與出生後 pose fixture 0 的原斷言；未修改 NPC profile 或碰撞規則。修後是否通過仍以本文件上方最終完整不可變收據為準。

Pulse UI 的被動 close 前後與唯一 scroll 前後診斷單套 4／4 PASS；實際觀測 trusted close bubble 時 HUD 為 rect 0／display none，下一個 rAF 才變 block／rect 1，該輪 scroll 時已可見而成功。這證明存在隱藏時窗，不能確證上輪偶發 FAIL 瞬間的根因。測試只在原唯一 scroll 前明確等待 target 可見，避免對尚未顯示的 HUD 捲動；原 disabled／中心命中斷言、唯一 trusted click 與兩次 rAF 保持，不重試 click。原偶發 FAIL 確切根因未證實，原始 FAIL 保留，未將其宣稱為已確診的產品故障。

另一輪完整回歸的 GP 回放暫停測試出現 rendered 3／2、播放時間相同，失敗在 seek 之前。舊測試只在暫停後等 300 毫秒便取基準；實際 gate 的純排程 fixture 可由尚未消耗的合法 dirty 重現相同計數差。真瀏覽器 pass-through 診斷另觀測到暫停 click 使 requested 為 true，約 305 毫秒後才由實際呈現 sample 消耗；當輪 3／3 通過，但原 FAIL 未保存 requested，不能將其瞬間原因宣稱完全確證。測試改為先等暫停且 !requested，再觀察至少三次實際 sample；seek／換鏡頭也等待必要更新完成。原播放時間與 rendered 完全相等、skipped 增加及 seek／camera rendered 增加的全部斷言保持；沒有手動 sample、點擊重試、延長固定睡眠或產品修改。原失敗與有界診斷保留，最終全套結果以上方不可變收據為準。

雙控輸入的真實修前 step 函式在雙 dt／背景呈現排程下三秒送出 299 包，單秒峰值 102；已改為單一 monotonic 時鐘，修後最高 30 包／秒、無長幀補送 burst，active→inactive 保留立即停止。此問題由實際來源對照證實；另一次離房 native click 未生效的原因仍由事件診斷追查，不能只用舊版本錯誤文字推定 server 拒絕離房。持久發布改票重試、兩層容量 reservation、到期候選回收與派對清票有失敗前／修正後對照。完整回歸亦抓出 CTF 直瞄策略擴及通用控制器的真回歸：生存首站需合法行駛里程 87m，修前只行駛 58.983m 即在補給圈內停住，Node 與瀏覽器均重現。已以明確 road／ctf profile 隔離，通用三難度與固定原案逐步比較，未放寬補給半徑、里程或得分條件。另 Prism／Lantern 舊效能 Node harness 將 three 解析到 CommonJS 入口，造成 Vector3／Matrix4／Color 不可用；修正測試載入條件，不修改套件或產品。修後相關套件及最終完整回歸均重新執行。效能 before 從固定 Git revision 04ddc865d7fcdbc9dc65400d75fe943bc5e49fb6 及已驗證原始 SHA 載入，套回後仍可重跑。補充 Horizon 舊 aggregator 有 53 個子案通過、2 套舊 harness 未通過（抽取缺 expeditionOwned／extensionless import）；不列為本輪 PASS。受影響 Horizon server 25 案及其餘列出門檻由本輪重新執行。

瀏覽器為獨立桌面 Chrome contexts，攔外網，只使用 127.0.0.1:4317／4320。包含真 WebGL_lose_context 與重載、真兩 viewport 提交、手機尺寸、trusted DOM、角色權限與原席恢復、匿名檔案實際下載；部分階段用明示權威 fixture，不當作人工全程。Node 自然路線只餵操控，無出生後 pose／gate／分數 fixture。存檔及離線效能對照為平台替身；繪圖工作量下降不能換算真機 FPS。

HTTP 持久測試使用 loopback Redis REST 狀態機與檔案，包含 child process 重啟；沒有執行真 Redis Lua 或驗證正式平台配置。iPhone 17 Safari／VoiceOver／PWA、外網真人、免費主機容量、人工 AI 平衡與長時間耗電溫度尚未驗證。每週好友盃邀請面板亦已移出折疊的原始快捷入口，保留原啟用與有效圈提交門檻；原 lantern-online-browser 六案照原斷言重新驗證。雙控入門重用既有本機單人駕校，不是完整離線雙控模擬；方向與油煞兩入口不建 WS 房，完整權限分工仍須 2／4 人雙控房。沒有正式站試玩、commit、push 或部署。

| 序號 | 測試套件 | 結果 |
| --- | --- | --- |
| 1 | build | PASS |
| 2 | aster-games-input-node | PASS |
| 3 | aster-ui-browser | PASS |
| 4 | aster-games-browser | PASS |
| 5 | aster-checkpoint-client-browser | PASS |
| 6 | aster-recovery-split-browser | PASS |
| 7 | harbor-reading-browser | PASS |
| 8 | pulse-modes-node | PASS |
| 9 | pulse-modes-browser | PASS |
| 10 | prism-performance-node | PASS |
| 11 | lantern-performance-node | PASS |
| 12 | lantern-online-browser | PASS |
| 13 | aster-perf-save-offline-node | PASS |
| 14 | aster-perf-split-node | PASS |
| 15 | save-regression | PASS |
| 16 | aster-recovery-node | PASS |
| 17 | aster-checkpoint-persistence-node | PASS |
| 18 | aster-checkpoint-publish-retry-node | PASS |
| 19 | aster-checkpoint-global-capacity-node | PASS |
| 20 | aster-checkpoint-pending-expiry-node | PASS |
| 21 | aster-plan-checkpoint-node | PASS |
| 22 | aster-checkpoint-restore-safety-node | PASS |
| 23 | aster-party-state-retry-node | PASS |
| 24 | aster-ui-node | PASS |
| 25 | aster-mixed-ui-node | PASS |
| 26 | aster-ai-mixed-node | PASS |
| 27 | aster-party-plan-node | PASS |
| 28 | aster-games-node | PASS |
| 29 | aster-games-client-node | PASS |
| 30 | aster-games-release-node | PASS |
| 31 | aster-games-natural | PASS |
| 32 | aster-games-dual-natural | PASS |
| 33 | horizon-multiplayer-server | PASS |
| 34 | evolution-multiplayer-server | PASS |
| 35 | meridian-racing-node | PASS |
| 36 | meridian-checkpoint-client-node | PASS |
| 37 | aster-party-mixed-browser | PASS |
| 38 | pulse-ui-node | PASS |
| 39 | pulse-network-performance-node | PASS |
| 40 | pulse-snapshot-watch-ws | PASS |
| 41 | pulse-modes-ui-node | PASS |
| 42 | pulse-party-node | PASS |
| 43 | pulse-offline-packs-node | PASS |
| 44 | aurora-social-node | PASS |
| 45 | meridian-checkpoints-node | PASS |
| 46 | frontier-city-replay-node | PASS |
| 47 | pulse-ui-browser | PASS |
| 48 | pulse-network-performance-browser | PASS |
| 49 | pulse-party-browser | PASS |
| 50 | pulse-offline-packs-browser | PASS |
| 51 | orbit-ui-node | PASS |
| 52 | orbit-network-performance-node | PASS |
| 53 | orbit-city-recovery-ws | PASS |
| 54 | orbit-modes-node | PASS |
| 55 | orbit-cloud-node | PASS |
| 56 | orbit-cloud-postman | PASS |
| 57 | prism-entry-cloud-node | PASS |
| 58 | prism-entry-ws | PASS |
| 59 | prism-ui-node | PASS |
| 60 | prism-city-modes-node | PASS |
| 61 | prism-story-node | PASS |
| 62 | prism-story-seat-node | PASS |
| 63 | expedition-diagnostics-node | PASS |
| 64 | lantern-ui | PASS |
| 65 | lantern-api-node | PASS |
| 66 | lantern-api-deadline-node | PASS |
| 67 | lantern-ctf-node | PASS |
| 68 | lantern-story-node | PASS |
| 69 | beacon-modes-node | PASS |
| 70 | leaderboard-regression | PASS |
| 71 | orbit-ui-browser | PASS |
| 72 | orbit-network-performance-browser | PASS |
| 73 | orbit-modes-browser | PASS |
| 74 | orbit-cloud-browser | PASS |
| 75 | prism-ui-browser | PASS |
| 76 | prism-performance-browser | PASS |
| 77 | prism-city-modes-browser | PASS |
| 78 | prism-story-browser | PASS |
| 79 | prism-cloud-browser | PASS |
| 80 | lantern-ui-browser | PASS |
| 81 | lantern-performance-browser | PASS |
| 82 | lantern-modes-browser | PASS |
| 83 | harbor-quick-room-browser | PASS |
| 84 | chain-stab | PASS |
