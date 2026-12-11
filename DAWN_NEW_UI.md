<!-- dawn-final-validation:42c66543e87c -->
> 本機完整回歸：2026-12-11，build `42c66543e87c`，140／140 suites PASS。以下保留各階段原始對照與限制；較早的「完整回歸／套回待驗」描述屬於當時狀態，最新總覽見 [DAWN_PROGRESS.md](./DAWN_PROGRESS.md) 與 [DAWN_VALIDATION.md](./DAWN_VALIDATION.md)。正式Redis、真機、外網及未定位的早期失敗限制仍有效；原案實際套用只認外層交付收據。
<!-- /dawn-final-validation -->

# Dawn 第 10～12 項：新玩法前端與匿名球賽復盤

本文件記錄前端實作與驗證界線；權威規則、自然操控與伺服器證據以 Dawn 新玩法後端文件及其不可變收據為準。原案、四核心 raw bytes、既有 HANDOFF、依賴與正式站未由本分工改動；沒有 Git mutation 或發布。

## 入口與資料流

三個目錄入口為「車輛躲藏搜尋」、「雙車機關合作」、「車球競賽」，分別由 `mountDawnHide`、`mountDawnPuzzle`、`mountDawnBall` 掛載。`dawn-lazy-games.ts` 冷開設定只下載模組；明確建立／加入／原席續接才建立對應 WS。三個 identity、HUD 群組、規則與原席 storage key 分開。

共用 UI hooks 沿用 `CedarCityUiOptions`，另接受 `isolate(active, arena?)`。回傳 `active`、`busy`、`opened`、`client`、`replaying`、`open`、`openReplay`、`close`、`stop`、`leave`、`step`、`frame`、`navInfo`、`dispose`。`navInfo` 為 null；新遊戲不向舊導航塞入虛構路徑。root 的 main 負責借車、統一車款與天候、模式互斥、HUD 註冊、城市隔離及離房還車。

`DawnGamesClient` 使用 shared 嚴格 parser：核對版本、觀看席位與完整 room 結構；上行只含控制及命令，沒有 pose 或分數。players 出現 pose 或觀看席位不符即關閉連線。lobby 保留連線等候資料，過期快照時 UI 與 client command 都禁止 ready／start。15 秒原席需手動續接，沒有自動新建房間。

現行 Dawn 與 Cedar Escort 共用三狀態契約：正常收訊→疑似停更→確認關線。1200ms 未更新立即非 fresh，client 拒送 active 輸入，既有 UI step 只送 inactive；除 lobby／finished 外，首次偵測再排一個固定 **200ms** 確認窗，建窗嘗試送一次中立輸入。重複 check 或無進展舊包不重排、不續期；pending 期間 fresh 始終為 false，時鐘倒退也不能恢復操控。窗口到時只核對 pending 身分、generation、accepted room serial／物件與 lastRoom，仍無合法進展才關線，不再以可倒退的 wall clock 重查 age。200ms 依兩個預期 100ms 廣播週期設定，是 event loop 的排程延遲，並非長 task 期間的硬性 wall-time 上限。

只有 pending 窗內額外過濾重播：同 run 先獨立拒絕 revision／自身 epoch 退版，再接受新 revision／epoch、同 epoch ACK 增加、新 serverTime 或合法階段進展；不能以較新 serverTime 掩蓋退版，也不把任意 phase 變更當進展。跨 epoch ACK 可歸零；合法新 revision 的 paused 即使 ACK 未升、serverTime 倒退仍可接受。不同 opaque runId 只在原 code／self 且較新 revision 的完整 room 才能視為新 run；Escort 的 state 新 run 維持原 ignore。被忽略的包不寫 room、lastRoom、offset 或席位；welcome 仍沿原嚴格驗證。這不是全域 anti-replay 規則，正常 receive 路徑沒有新增此過濾。

疑似窗內收到合法進展可取消懷疑：原連線仍 running／confirmed 時沿用原起跑同意，沒有重連或自動送 confirm。若 server 已 paused／intermission，fresh 恢復仍不能駕駛，必須真放開並手動確認，再由權威進 countdown／running；不另加永久 consent latch 或新 UI。真正 closed 後仍只允使用者手動 resume。server 原 1200ms 安全暫停、15 秒原席、pauseUntil 及 endsAt 均保持；建窗或拒舊包不延長席位或原期限。

## 三玩法呈現

- 躲藏：Three 車模型只讀 `actors`，完全不從 players 推導座標。快照中缺席的模型和插值資料同 frame 移除並 dispose；快照過期只留 self actor，清除線索呈現。可見條件、真建築遮蔽、找到判定、區域線索和兩回合得分均來自權威。大廳顯示準備提示，搜尋方於躲藏時間不能駕駛或使用線索。
- 機關：兩個壓板、門和終點使用權威 world point。門的幾何為寬 20、高 3、深 2，對應 server width20／depth2；不把 world point 再轉成場地座標。重置命令仍由 server 檢查房主、全員放開與停穩，不改原整場期限。
- 車球：64×96 對稱獨立平面、統一 Sedan、獨立球體、球門與中線。actor pose 已是 world；球 x／z 為 local，經 arena center／heading 轉換，球 y 加 arena.center.y。root 隱藏城市與小地圖、暫用球場 surface，保留燈光／天空及 `dawn-ball-scene`，離房還原。

面板提供大廳、角色、目前任務、準備／確認、結果、重賽及離房。全員確認後收到 countdown 才關面板。操作守門沿用實體按鍵、觸控、手把和傾斜回中檢查；UI 提示至少 0.7 秒，server 實際門檻 650ms。載入／借車 await 期間有獨立可見的「取消載入並返回」；stop 使 generation 失效，阻止較晚完成的進入動作。

結果原因區分 complete 與 aborted／disconnected／simulation／timeout；中斷不顯示為自然完成、平手或勝出。

## 插值與回放

`dawn-games-motion.ts` 僅用於呈現。遠車與球在沒有較新目標時，於累積 100ms frame 時間內抵達最近收到的位置，不外推。車平面位移大於 12m、球大於 8m、高差大於 3m、frame dt 大於 250ms、runId／round／level／reset／goalSeq 改變時直接 snap。角度走短弧。自車始終直接使用收到的權威 pose，沒有新增自車平滑延遲；這不是端到端延遲改善或真機 FPS 證據。

`dawnBall.openReplay(value: unknown): Promise<boolean>` 再次套用 `parseDawnBallReplay`，只接受 `dawn-ball-replay-v1`、`dawn-ball-flat-v1`／`dawn-ball-symmetric-v1` 的完整固定場地規格。hide／puzzle 首版沒有匯入 schema，明確回 false。回放輸入不是網路 room，不偽造玩家身份，也不經 `client.enter`。

球賽結束後使用者明確要求才下載 16,000 字元分塊，總上限 2,400,000；校驗 offset、total、runId、版本、capacity、reason、scores 及完整 replay parser。記錄只含匿名席位、車／球幀與事件。下載與觀看共用已驗證的本場記錄。

獨立匯入不建立 WS；匯入後暫停，需明確播放。底部回放控制提供時間軸和匿名跟車；viewerSlot 寫回借車位置，main 原追車鏡頭即可跟隨。seek 與所有回放幀 bypass live smoothing，立即定位。失焦、頁面隱藏或不再 driving 立即停止播放，回到畫面後仍需明確再播。從本場結果觀看，關閉回結果；獨立匯入關閉則 stop／還車並解除球場隔離。

root 另在 contextlost 對仍持 live room 的新玩法執行 release＋disconnect(false)，保留原席，並導回各自面板；Escape／返回於球回放先 stop 還車。這些整合依 root 最終 build/browser 收據驗證。

## Cedar 護送續接回歸補記

`CedarEscortClient` 現採上方固定 200ms 確認窗；以下同步關閉、0ms 下一 task 與 build `8c29f0b2aaba` 是歷史對照，不代替目前 200ms 版的 browser 驗證。

修前 browser 收據 `tools/dev-tests/cedar-games-browser-evidence-1796809884499/report.json`（build `90f86f226090`）為 **3 PASS／1 FAIL**：四席均已確認第二回合，第三頁卻在 countdown 顯示快照停更並關閉 socket；其餘三頁最終為 disconnected。第三頁 1125ms long task 後約 11ms 出現停更提示，且 transport 有較新的快照而 client 仍停在舊快照，支持排隊訊息尚未套用前被判過期；缺當下 private lastRoom 樣本，保留此定位界線，不與更早 CDP 無回應的失敗混同。

歷史同步→0ms 對照：`tools/dev-tests/cedar-escort-client-node-1796868210027.json` 整套 FAIL，已有 7 個外層案例通過，6 個受控子案為 **5 PASS／1 FAIL**；失敗為已排隊的合法快照仍被同步關閉。當時改為 0ms 後，`tools/dev-tests/cedar-escort-client-node-1796868237482.json` 為 **8 個外層案例通過、6 個受控子案全過**。這只涵蓋已排在前面的受控 task，不能保證 native WS 回呼一定先於 0ms timer。

本次精確 Node 對照先在舊 0ms source 執行同一組新測試：`tools/dev-tests/cedar-escort-client-node-1796872282537.json` 為 7 個外層案例通過後 aggregate FAIL，13 個受控子案 **8 PASS／5 FAIL**。套用現行 200ms 後，`tools/dev-tests/cedar-escort-client-node-1796872424407.json` 為 **8 個外層案例通過、13 個受控子案全過**。原真 loopback 案例保留；新增七組只用明示 EventTarget／交付時鐘，不冒稱原生瀏覽器排程證據。

歷史 0ms 版於 build `8c29f0b2aaba` 的 Cedar 完整 browser 為 **5 PASS／0 FAIL**，不可變收據 `tools/dev-tests/cedar-games-browser-evidence-1796868786944/report.json`；來源／腳本前後保持、exceptions0、externalRequests0、cleanup 完成。`escortRunningObservations` 顯示初次起跑與第二回合確認均由 countdown 到 running，各回合原 endsAt 保持，兩段 manualConfirmRecovery 均為 false。第二回合仍由明示 endRound(timeout) fixture 切換，不是自然完整攻防結果；此收據不驗證本次 200ms client。

測試在每次等待 running 的過渡中，只有權威真 paused 且四席仍連線時，才允許一次真 DOM 放開並確認；原 runId／round／endsAt／pauseUntil 均受檢查，closed、finished 或第二次暫停即 FAIL。這次 5／0 未觸發該手動恢復分支，不能宣稱此分支已有本次 browser 覆蓋。原始失敗均保留。最終固定來源完整 140 尚未全通過，原案未套回，沒有正式發布。

## 本分工驗證

目前 200ms 版的 Dawn Node 為 **21 PASS／0 FAIL**，收據 `tools/dev-tests/dawn-games-ui-node-1796872402135.json`；先套同組新測試跑舊 0ms source，得到 **15 PASS／6 FAIL**，收據 `tools/dev-tests/dawn-games-ui-node-1796872274241.json`。七組受控驗證涵蓋 1199／1200ms 邊界與晚到 35ms 的合法進展、每 20ms 重播舊包不續窗／續席、new revision paused 的手動同意、ACK／時間／合法 phase／epoch／新 full run 獨立進展、退版與舊 run 拒絕、生命週期／新世代取消、時鐘倒退仍停控並固定關線。另以真 mountDawnGame／cedarPanel body 驗疑似窗恢復為 paused 後持續 inactive，只有明確 UI confirm 與權威 countdown／running 才恢復；graphics／physical guard 仍為明示 fixture。

四個原檔與候選 SHA、tests-first 舊 source 對照→兩 client 新 source 對照順序，保存於外層 `DCISI/dawn-confirm-candidates/manifest.json`。候選產生器曾因精確匹配失敗而未套 client，後續多跑一次舊 source **15／6**（`1796872373492`），亦保留並標為舊 source，不是 200ms 版失敗。上述 Node 與 EventTarget 案例不代替本次整合 build／browser；最終完整 140 尚未全通過，原案未套回，沒有發布。

歷史同步→0ms 的 Dawn 對照曾新增三案：修前 **11 PASS／2 FAIL**（`1796805424687`），當時修後 **13 PASS／0 FAIL**（`1796805457804`）。真正停更改於下一個 0ms task 複檢，後來 native WS 排程仍出現早關，故已由上方固定 200ms 契約取代。初次新增 DOM 測試誤用 fixture 未提供的 getElementById 所產生的 `1796805374147` 亦保留。

本機 browser 起跑流程若觀察到權威合法進入 paused，先保存 lastInputAt／input age、原 pauseUntil、endsAt 與 runId，再以真 DOM 對兩席放開並確認角色，最多恢復一次；關閉的 client 不會被測試偷偷重連。最後仍要求權威 running、兩頁面板關閉、原 endsAt／runId 保持，第二次暫停即 FAIL。`startObservations` 明記 manualConfirmRecovery 與 uninterruptedStart；使用此恢復的 PASS 只涵蓋明確手動確認續局，不能稱無中斷起跑或 shader 問題已定位。伺服器原 1200ms 暫停守衛、原 15 秒與比賽期限均保持。

上述 browser 修改仍待 root 統一建置重驗；背景回放測試已收窄為真 document.hidden，返回後真按既有繼續按鈕，要求 free／menu hidden／球場 root visible 且不自播，再驗 seek／跟車截圖。既有舊收據不替代這次驗證。

前一輪 `node tools/dev-tests/dawn-games-ui-node.mjs` **10 PASS／0 FAIL**：`tools/dev-tests/dawn-games-ui-node-1796800984279.json`。使用真 client／shared parser／presentation／motion 程式，transport 為明示原生 EventTarget fixture，沒有 browser 或網路。涵蓋三模式握手與控制格式、hide 可見→不可見完整替換、pose／席位拒絕、原席期限、按需 replay 分塊及錯誤 offset、aborted 文案、匿名插值不改原記錄、100ms／短弧／大跳變／邊界／即時 seek。另驗兩秒 lobby 長 task 不斷線、禁止 stale ready／start、新快照恢復，以及 countdown／running 1,201ms 仍失敗關閉；在線 16 秒後新快照仍保同一席位憑證，真斷線超過原期限仍清除。第十案執行真 mountDawnGame 與 cedarPanel lifecycle，驗面板已開／已關兩路還車和 close 各一次、重複 stop 惰性；未用到的 graphics／physical guard 與 launch／brief 裝飾為明示 fixture，不冒稱 CSS 或真機證據。

原始失敗保留：

| 收據尾碼 | 結果 | 原因與處理 |
| --- | --- | --- |
| 1796786691102 | 4 PASS／2 FAIL | shared 收緊場地身份及 hide 可見階段後，舊測試仍共用球場與 lobby fixture；只修 fixture，未放寬 parser。 |
| 1796797884293 | 6 PASS／1 FAIL | 新文案斷言只匹配「中止」，產品使用「中斷」；擴為合法措辭，保留禁止勝出／完成誤報斷言。 |

更早的 6／0 收據及後續 7／0 中間收據也保留，不覆寫舊檔。

`tools/dev-tests/dawn-games-browser.mjs` 已完成 `node --check`，先由 root 集中執行，再授權本分工以既有本機 preview／專用 Chrome CDP 串行定位；沒有啟動新 Chrome、preview 或全 build。腳本有六項用例：

1. 三目錄冷開設定零 WS，390×844、844×390、844×220 控制可達。
2. 躲藏真雙 context create／join／放開／start，只呈現 viewer actors，持鍵不能準備，結果 fixture 與還車。
3. 機關真雙席 running、門的 world geometry、真放開重置且期限不延長。
4. 車球真駕駛、場地隔離、明示 aborted 結果 fixture、按需匿名下載逐 JSON 比對、暫停／失焦／seek／跟車、重賽新 runId、獨立匯入零 WS。
5. 四席選項確實建立 capacity4，僅兩人不能開始；不宣稱四真人 running 已由此驗證。
6. 實際 renderer canvas 的 cancelable `webglcontextlost` 事件，核原席保留、未送 leave、權威 paused 而非 aborted、原比賽／暫停期限不延長；明示未令 GPU 真正遺失 context，狀態以 cleanup 前為準。

其中 `finish(aborted)` 明確標記為結果 UI fixture；沒有把它稱為自然遊玩完成。背景每 150ms 只呼既有 step／frame，不覆寫 input、不改 pose，不是效能基準。歷史 browser 於 build `c50f9ccbf129` **6 PASS／0 FAIL**，收據 `tools/dev-tests/dawn-games-browser-evidence-1796801488329/report.json`；來源／腳本前後雜湊保持、exceptions0、externalRequests0、cleanupComplete=true。此為當時測試覆蓋，沒有現行 200ms client 的效力；背景返回後的跟車截圖曾受選單遮擋，後續已收窄為真 hidden、真繼續、場景 visible 後才驗 seek／跟車，不能用舊 PASS 取代新驗證。

### 真瀏覽器定位與保留失敗

以下均在舊 build `d11403f1bcd9`，原 report 保留於各 evidence 目錄：

| 目錄尾碼 | 結果 | 判斷 |
| --- | --- | --- |
| 1796798704339 | 1 PASS／1 FAIL | 第二頁 hide 大廳 stale 後 ready 停用；初期未定位，後續不重現不能稱修好。 |
| 1796799285718 | 2 PASS／1 FAIL | 測試從 scene 全域拿到另一玩法的同名 hidden gate；改為 puzzle scene 內查找，保留精確幾何與 world 座標斷言。球體查找同樣限 ball scene。 |
| 1796799391399 | 2 PASS／1 FAIL | reset 依法進 countdown 關面板，測試立即 layout hidden panel；改等 running、用真房間按鈕重開後驗原版面斷言。 |
| 1796799525013 | 3 PASS／1 FAIL | ball 亦出現 lobby stale，WS 診斷顯示 server 持續發送、第二頁批次收到積欠 frame；停止重複完整跑，改單例定位。 |

`dawn-games-stale-diagnostic.mjs` 不替換 clock、client 方法或控制，以真正雙頁球大廳、被動 PerformanceObserver、WS 時序及既有 frame pump 前後只讀樣本縮小問題。修前 **0 PASS／1 FAIL**，收據 `tools/dev-tests/dawn-games-stale-diagnostic-evidence-1796799732037/report.json`：第二頁 long task 起於 epoch `1796799775562.7`、持續 1,485ms；client.lastRoom=`1796799775564`，task 結束後 age1,483ms 仍 connected，age1,507ms 因 stale 主動斷線，當時 busy=false、phase=lobby。host 與 server broadcast 持續，故本例可定位為長 task 後訊息回呼追趕前被大廳 stale 檢查踢出，不是整房 server 停送。

該歷史版本的最小修正只讓 lobby 保留連線並停用過期的 ready／start，當時其餘 phase 仍採 1.2 秒同步失敗關閉；這不是現行契約，現行為上方 1200ms 停控＋固定 200ms 確認窗。server 中立／heartbeat／期限均未因此修改。另以 `.cedar-card label[hidden]` 修 hide／puzzle 非球席數選單被既有 label flex 樣式顯示的問題；browser 增實際不可見斷言。

修後單例於 build `347c4f60d65f` **1 PASS／0 FAIL**，證據 `tools/dev-tests/dawn-games-stale-diagnostic-evidence-1796800040363/report.json`。第二頁實際出現 maxAge2,041ms、5 筆 age≥1,200ms 仍保連線，之後新快照恢復至 age48ms；最長 long task15,310ms 含城市準備，並非未觸發而碰巧通過。其後完整 browser `1796800120301` **3 PASS／1 FAIL**：hide、puzzle、非球席數不可見均過；球真移動檢查的測試字串把負數串為 `p.z--14`，Runtime SyntaxError，已只修數字括號並保留原距離斷言。contextloss 的原席讀取與事件 dispatch 亦併成同一 JS task，避免正常每秒原席更新造成跨 CDP 取樣假差異；raw／no-leave／期限斷言不變。

另補在線 16 秒的 Node 對照，修前 **8 PASS／1 FAIL** 收據 `1796800355345`：connected lobby 先按本機期限清 seat，新 room 到達後 fresh 恢復但憑證已永久遺失。最小修正只在非 connected 時清過期 seat，之後正常權威 room 仍沿原 save 更新；真斷線 15 秒期限不變。修後原九案 PASS，後續再加入下列 stop 案成為最新十案，不以 `347c` 的舊來源 PASS 代替。

root 在 `dawn-debrief-browser-evidence-1796800780725` 留下 **3 PASS／1 FAIL**：獨立球回放關閉後 state 已 paused 但 menu 仍 hidden。原因是回放時 panel 本來已關，stop 的 panel.close 不會呼 close hook。新增真 UI／真 panel Node 對照先重現 **9 PASS／1 FAIL**（`1796800956831`），再最小修正：記原 owned／panel 狀態，還車後只有原面板未開才補一次 o.close；原面板已開仍沿原 close，不雙呼。修後 Node10／0；root 保持 debrief 原 menu-visible browser 斷言，在 `c50f9ccbf129` **5 PASS／0 FAIL**，收據 `tools/dev-tests/dawn-debrief-browser-evidence-1796801112088/report.json`。完整 games 的獨立回放與後續模式進入亦已通過。

`c50f9ccbf129` 第一次 games **3 PASS／1 FAIL**（`1796801192007`）保留：測試跨 BrowserContext bringToFront，未確認原頁失焦就量暫停。單例 `dawn-native-focus-1796801439041.json` **1 PASS／0 FAIL** 證明兩個 context 各自 focused=true、hidden=false，且沒有 blur／visibilitychange；同 context 新增 about:blank tab 並 activate 才令原頁 focused=false、hidden=true，收到真事件。當時只修改測試先驗真背景狀態再量時間軸，該歷史六案的背景時間軸為100→100；後續另加場景可見守門，不能據此稱已補齊新的跟車視覺驗證。

手機實機、Safari／VoiceOver、外網真人、四真人 UI 全程、GPU 真 context loss、自然人工通關、長時間熱／電量與端到端延遲仍未驗證。

## 主要來源

`src/dawn-games-client.ts`、`dawn-games-ui.ts`、`dawn-games-presentation.ts`、`dawn-games-graphics.ts`、`dawn-games-motion.ts`、`dawn-lazy-games.ts`、`dawn-games.css`；HUD 最小擴充位於 `expedition-hud.ts`、`cedar-city-ui.ts`、`dawn-hud-groups.ts`。root 獨佔 main／catalog／server 整合；本分工沒有修改其接線。
