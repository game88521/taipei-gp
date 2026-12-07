# Cedar 本機驗證

作者：Rex <game88521@gmail.com>。2026-12-04。

build `f74a41b20e62`；完整 fresh **119／119 suites PASS**，非subset，無省略。開始 `2026-12-04T08:46:21.092Z`，結束 `2026-12-04T09:06:25.551Z`。來源／測試／runner／build在整批執行期間均未變動；raw SHA maps與逐suite stdout／stderr／結果保留於 `tools/dev-tests/cedar-validation-1796373981091-fda7b60d`。主報告SHA256 `21fc997c741e40d7c10cd274f2cd3da0398a2d7d93539e32bdcf0e4845d79220`。

入口：`node tools/dev-tests/run-cedar-validation.mjs`。只連本機4317預覽、獨立CDP9338與各套明示的loopback服務；沒有正式站試玩／開房。當輪build、舊套件、Cedar新增項、實際桌面Chrome與最後chain-stab皆在相同fresh run內。

WindowsApps Postman 的清理需要正常核准權限；受限執行曾拒絕停止其子程序。最終run保留精確PID終止結果、child close及本機TCP埠ECONNREFUSED證據。舊故障收據保留；不以忽略清理錯誤或直接寫PASS作解法，也未延長應用程式故障deadline。

固定三基準：`BOT lap2 54.425 hits=0`；GP冠軍陳冠宇`162.0`／aiHits8；pittest陳冠宇`175.7`／aiHits5。沒有修改判準，四核心 `src/car.ts`／`track.ts`／`rivals.ts`／`pitlane.ts` raw bytes與baseline相同。

這裡的119是suite數，不是個別assertion總數。PASS／FAIL欄來自各套原始摘要，未回傳計數者顯示空值，不以程序退出碼捏造斷言數。未把歷史startup控制PASS算成current；控制檔完整SHA、原量測script及Chrome／V8版本經獨立guard核對。

| # | Suite | 結果 | 原摘要PASS | 原摘要FAIL |
| --- | --- | --- | --- | --- |
| 1 | `build` | PASS | — | — |
| 2 | `cedar-recovery-node` | PASS | 14 | 0 |
| 3 | `cedar-recovery-simulation` | PASS | 2 | 0 |
| 4 | `cedar-entry-node` | PASS | 8 | 0 |
| 5 | `cedar-entry-dom-node` | PASS | 3 | 0 |
| 6 | `cedar-catalog-node` | PASS | 3 | 0 |
| 7 | `cedar-driving-perf-node` | PASS | 5 | 0 |
| 8 | `cedar-allocation-node` | PASS | 1 | 0 |
| 9 | `cedar-fair-scheduler-node` | PASS | 9 | 0 |
| 10 | `cedar-gp-fair-node` | PASS | 6 | 0 |
| 11 | `cedar-transport-node` | PASS | 8 | 0 |
| 12 | `cedar-serializer-comparison-node` | PASS | — | 0 |
| 13 | `cedar-state-node` | PASS | 4 | 0 |
| 14 | `cedar-lazy-node` | PASS | 4 | 0 |
| 15 | `cedar-bundle-node` | PASS | 2 | 0 |
| 16 | `cedar-startup-browser` | PASS | 3 | 0 |
| 17 | `cedar-lazy-browser` | PASS | 4 | 0 |
| 18 | `cedar-hud-node` | PASS | 6 | 0 |
| 19 | `cedar-hud-browser` | PASS | 2 | 0 |
| 20 | `cedar-replay-node` | PASS | 7 | 0 |
| 21 | `cedar-replay-browser` | PASS | 3 | 0 |
| 22 | `cedar-training-node` | PASS | 11 | 0 |
| 23 | `cedar-training-browser` | PASS | 3 | 0 |
| 24 | `cedar-local-pause-node` | PASS | — | 0 |
| 25 | `cedar-dual-node` | PASS | — | 0 |
| 26 | `cedar-escort-node` | PASS | — | 0 |
| 27 | `cedar-escort-client-node` | PASS | — | 0 |
| 28 | `cedar-team-orienteer-node` | PASS | 12 | 0 |
| 29 | `cedar-team-orienteer-browser` | PASS | 4 | 0 |
| 30 | `cedar-rides-node` | PASS | — | 0 |
| 31 | `cedar-rides-client-node` | PASS | — | 0 |
| 32 | `cedar-rides-natural` | PASS | — | 0 |
| 33 | `cedar-rides-boundaries-node` | PASS | — | 0 |
| 34 | `cedar-rides-navigation-node` | PASS | — | 0 |
| 35 | `cedar-games-browser` | PASS | 5 | 0 |
| 36 | `cedar-offline-browser` | PASS | 5 | 0 |
| 37 | `aster-games-input-node` | PASS | — | 0 |
| 38 | `aster-ui-browser` | PASS | 4 | 0 |
| 39 | `aster-games-browser` | PASS | 9 | 0 |
| 40 | `aster-checkpoint-client-browser` | PASS | 6 | 0 |
| 41 | `aster-recovery-split-browser` | PASS | 5 | 0 |
| 42 | `harbor-reading-browser` | PASS | 6 | 0 |
| 43 | `pulse-modes-node` | PASS | 10 | 0 |
| 44 | `pulse-modes-browser` | PASS | 4 | 0 |
| 45 | `prism-performance-node` | PASS | 10 | 0 |
| 46 | `lantern-performance-node` | PASS | 10 | 0 |
| 47 | `lantern-online-browser` | PASS | 6 | 0 |
| 48 | `aster-perf-save-offline-node` | PASS | — | 0 |
| 49 | `aster-perf-split-node` | PASS | — | 0 |
| 50 | `save-regression` | PASS | 9 | 0 |
| 51 | `aster-recovery-node` | PASS | — | — |
| 52 | `aster-checkpoint-persistence-node` | PASS | 10 | 0 |
| 53 | `aster-checkpoint-publish-retry-node` | PASS | 7 | 0 |
| 54 | `aster-checkpoint-global-capacity-node` | PASS | 8 | 0 |
| 55 | `aster-checkpoint-pending-expiry-node` | PASS | 3 | 0 |
| 56 | `aster-plan-checkpoint-node` | PASS | — | 0 |
| 57 | `aster-checkpoint-restore-safety-node` | PASS | 11 | 0 |
| 58 | `aster-party-state-retry-node` | PASS | 3 | 0 |
| 59 | `aster-ui-node` | PASS | 7 | 0 |
| 60 | `aster-mixed-ui-node` | PASS | 3 | 0 |
| 61 | `aster-ai-mixed-node` | PASS | 4 | 0 |
| 62 | `aster-party-plan-node` | PASS | 4 | 0 |
| 63 | `aster-games-node` | PASS | — | 0 |
| 64 | `aster-games-client-node` | PASS | — | 0 |
| 65 | `aster-games-release-node` | PASS | — | 0 |
| 66 | `aster-games-natural` | PASS | — | — |
| 67 | `aster-games-dual-natural` | PASS | — | — |
| 68 | `horizon-multiplayer-server` | PASS | 25 | 0 |
| 69 | `evolution-multiplayer-server` | PASS | 18 | 0 |
| 70 | `meridian-racing-node` | PASS | 11 | 0 |
| 71 | `meridian-checkpoint-client-node` | PASS | 5 | 0 |
| 72 | `aster-party-mixed-browser` | PASS | 5 | 0 |
| 73 | `pulse-ui-node` | PASS | 12 | 0 |
| 74 | `pulse-network-performance-node` | PASS | — | 0 |
| 75 | `pulse-snapshot-watch-ws` | PASS | — | 0 |
| 76 | `pulse-modes-ui-node` | PASS | 3 | 0 |
| 77 | `pulse-party-node` | PASS | 9 | 0 |
| 78 | `pulse-offline-packs-node` | PASS | 9 | 0 |
| 79 | `aurora-social-node` | PASS | 9 | 0 |
| 80 | `meridian-checkpoints-node` | PASS | 7 | 0 |
| 81 | `frontier-city-replay-node` | PASS | 19 | 0 |
| 82 | `pulse-ui-browser` | PASS | 4 | 0 |
| 83 | `pulse-network-performance-browser` | PASS | 3 | 0 |
| 84 | `pulse-party-browser` | PASS | 4 | 0 |
| 85 | `pulse-offline-packs-browser` | PASS | 6 | 0 |
| 86 | `orbit-ui-node` | PASS | 7 | 0 |
| 87 | `orbit-network-performance-node` | PASS | 6 | 0 |
| 88 | `orbit-city-recovery-ws` | PASS | 6 | 0 |
| 89 | `orbit-modes-node` | PASS | 12 | 0 |
| 90 | `orbit-cloud-node` | PASS | 9 | 0 |
| 91 | `orbit-cloud-postman` | PASS | 1 | 0 |
| 92 | `prism-entry-cloud-node` | PASS | 9 | 0 |
| 93 | `prism-entry-ws` | PASS | 15 | 0 |
| 94 | `prism-ui-node` | PASS | 11 | 0 |
| 95 | `prism-city-modes-node` | PASS | 13 | 0 |
| 96 | `prism-story-node` | PASS | 12 | 0 |
| 97 | `prism-story-seat-node` | PASS | 4 | 0 |
| 98 | `expedition-diagnostics-node` | PASS | 15 | 0 |
| 99 | `lantern-ui` | PASS | — | 0 |
| 100 | `lantern-api-node` | PASS | 13 | 0 |
| 101 | `lantern-api-deadline-node` | PASS | 7 | 0 |
| 102 | `lantern-ctf-node` | PASS | 6 | 0 |
| 103 | `lantern-story-node` | PASS | 8 | 0 |
| 104 | `beacon-modes-node` | PASS | 13 | 0 |
| 105 | `leaderboard-regression` | PASS | 12 | 0 |
| 106 | `orbit-ui-browser` | PASS | 10 | 0 |
| 107 | `orbit-network-performance-browser` | PASS | 11 | 0 |
| 108 | `orbit-modes-browser` | PASS | 4 | 0 |
| 109 | `orbit-cloud-browser` | PASS | 5 | 0 |
| 110 | `prism-ui-browser` | PASS | 4 | 0 |
| 111 | `prism-performance-browser` | PASS | 4 | 0 |
| 112 | `prism-city-modes-browser` | PASS | 3 | 0 |
| 113 | `prism-story-browser` | PASS | 2 | 0 |
| 114 | `prism-cloud-browser` | PASS | 3 | 0 |
| 115 | `lantern-ui-browser` | PASS | 4 | 0 |
| 116 | `lantern-performance-browser` | PASS | 3 | 0 |
| 117 | `lantern-modes-browser` | PASS | 5 | 0 |
| 118 | `harbor-quick-room-browser` | PASS | 7 | 0 |
| 119 | `chain-stab` | PASS | 3 | 0 |

## 解讀與待驗

真 Redis Lua／供應商及正式私密配置、iPhone 17／Safari／VoiceOver、實體飛航PWA與長期儲存保留、外網真人及30分鐘熱／電量／真機FPS仍未驗證。桌面尺寸、Node採樣及HTTP替身不得代替這些項目。

Node Traffic allocation與serializer bytes是具體場景數值；CPU未顯示下降的項目照原報告保留，不換算GPU／FPS。startup同Chrome程序reference→current、V8/GPU暖機未隔離、樣本各3筆，只作描述性比較。匿名回放、護送browser回合／結果與其他fixture均由各suite明示，不能稱為真人全程自然完成或肇責判定。細節見 `CEDAR_PERFORMANCE.md`、`CEDAR_STARTUP.md`、`CEDAR_NETWORK.md`、`CEDAR_RECOVERY.md` 與 `CEDAR_PHONE_TEST_PLAN.md`。

原始失敗與診斷收據保留在DCISI工作副本，沒有刪除或以後續PASS覆蓋不可變目錄；latest檔僅作最新指標。這輪沒有commit／push／部署。原案套用、受控離線建置與備份/CAS檢查以外層delivery／Verify收據另記。

較早完整run `cedar-validation-1796371320244-1bb6155a` 為110PASS／9FAIL。當時派對換場曾發生兩席自動續接，舊測試在room暫時為null時中止，且缺少足夠時序資料，無法確定觸發原因。之後保留原斷言、加入有限被動trace，targeted及本次完整驗證通過；不把未重現寫成已修復其根因。該次全run固定三基準亦3／3PASS，所有原始失敗仍可追查。
