# Prism：本機封版驗證

作者：Rex <game88521@gmail.com>

Build `e9637605dbbe`；29套全部PASS，明列案例206項通過、0項失敗（不包含build及lantern-ui內部未分拆assert）。所有產品、測試、runner與build前後核對保持；每套stdout/stderr與原始結果保存於不可變時間戳資料夾。

固定chain-stab：BOT lap2 54.425 hits=0／aiHits0；GP 陳冠宇162.0／aiHits8；pittest175.7／aiHits5。src/car.ts、track.ts、rivals.ts、pitlane.ts原始bytes保持。

| 驗證套件 | 結果 | 明列案例通過數 |
|---|---|---|
| build | PASS | 未分拆 |
| prism-entry-cloud-node | PASS | 9 |
| prism-entry-ws | PASS | 15 |
| prism-ui-node | PASS | 11 |
| prism-performance-node | PASS | 10 |
| prism-city-modes-node | PASS | 13 |
| prism-story-node | PASS | 12 |
| prism-story-seat-node | PASS | 4 |
| expedition-diagnostics-node | PASS | 15 |
| lantern-ui | PASS | 未分拆 |
| lantern-performance-node | PASS | 10 |
| lantern-api-node | PASS | 13 |
| lantern-api-deadline-node | PASS | 7 |
| lantern-ctf-node | PASS | 6 |
| lantern-story-node | PASS | 8 |
| beacon-modes-node | PASS | 11 |
| leaderboard-regression | PASS | 12 |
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

原始完整收據：`tools/dev-tests/prism-validation-1795753409806-da0df20c/report.json`，位於 DCISI/taipei-gp-prism-work。舊版凍結副本 taipei-gp-prism-before-48660da 的 build `a16fb2c38497`、兩案畫面對照PASS；不以合成legacy模型冒充舊版瀏覽器。時間戳截圖與FAIL留在本機，不加入交付payload。

## 修正與原始失敗

本輪實際修正：雲端busy期間仍可改確認／回放、救援時間戳誤判進度變更、自己得分誤當護送、未確認續接冒充護送者、NG4反覆重連延長原15秒、確認後舊憑證仍可重放、投票近期限遇600ms延遲誤超時、回放錄製累加使每筆快照誤當重要UI，以及手機戰術卡邊緣裁字。另有真建置修前對照證實雲端回放fieldset的hidden被grid覆蓋，已補明確隱藏並驗初始／上傳完成／切帳三條路徑。另修短高HUD按鈕裁切與摘要細條，以及每車badge專屬貼圖未釋放造成兩輪24→28增加的GPU資源洩漏，修後兩輪保持20→20。NG4修前／修後四條真WS路徑及40ms延後ExpeditionSocialService.drop的明示清理排程fixture對照均保留在時間戳證據。

測試工具修正：原生按鈕CDP Enter需正確字元參數；練習AI起跑才補位；清理等待服務端消費斷線後才推假時鐘；舊27入口及41／42類備份以固定fixture／分類檢查保留，新總數44入口／46類備份；純模型loader的TDZ及循環import另存FAIL。兩次誤用9334的失敗保留，最終全部明確使用9336。名義排行榜請求曾遇150ms替身期限，停止並行後同程式12／0，未放寬期限，最終再以完整序列驗收。NG4第二場先真按暫停重開選單並建立當場完整進度基線；續接等待實際按鈕顯示可用。結果頁與離房click同一事件回合前後完整進度及還車姿態均嚴格相同；離房後正常free frame累積playTime另記錄，不冒充劇情污染。這三種測試生命週期失敗皆保留。舊CTF測試改限定即時城市玩家圖層，避免讀到新增回放內同名且隱藏的旗幟，保留四真人起跑與紅藍旗斷言。城市tile取消曾造成缺networkId的Fetch InvalidID；沒有吞錯，改用原生ordered URLPattern白名單，所有dedicated worker在執行前亦先安裝。每套Frontier啟動自驗page與worker允許4317／4320，三次未白名單fetch／XHR皆有requestId及sessionId稽核且本機canary收到0請求；未繼承worker的早期FAIL亦保留。兩個API relay只攔精確API路徑。固定三組賽車基準沒有修改。

## 重跑

先依既有本機工具啟動獨立CDP9336與 `node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 4317 --strictPort`，再於專案執行 `node tools/dev-tests/run-prism-validation.mjs`。測試Chrome須支援Network.setBlockedURLs有序urlPatterns的block:false例外及flatten worker autoattach；不支援或本機隔離自驗失敗即明確FAIL，沒有放行備案。runner自動build並依序執行29套，不能與其他城市瀏覽器測試並行。`--only`永遠只產生PARTIAL狀態，不能代替完整PASS。

- iPhone 17／Safari／VoiceOver 真機、長時間發熱與耗電未驗證。
- 外網四真人、免費主機容量與長場穩定性未驗證；沒有在正式站試玩。
- API測試使用真handlers及有狀態Redis REST替身；未執行真Redis Lua或Vercel Functions。
- 效能證據是LOD／局部上傳排程／UI／storage工作量及資源釋放；不當作FPS或GPU改善保證。
- 搶旗練習需要對戰服務；沒有實作離線AI。雲端仍按解碼JSON限制3MB，未宣稱gzip擴容。
- 四真人玩法的自動化以真本機WS與明示姿態／時鐘fixture驗規則，並非外網真人整場測試。

真機最後依 PRISM_PHONE_TEST_PLAN.md 補驗。沒有commit、push或部署；原案套回結果另看外層交付收據。
