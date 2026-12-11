# Dawn 本機驗證

作者：Rex <game88521@gmail.com>。2026-12-11。封版 `42c66543e87c`，**140／140 套通過**（同版完整回歸與補驗）；完整保留原119套，加21套Dawn。

精確收據：[DAWN_VALIDATION.json](./DAWN_VALIDATION.json)。不可變每套stdout、stderr、結果及來源雜湊：`tools/dev-tests/dawn-validation-1796960743046-6bdee824`。原始證據保留在外層 `DCISI/taipei-gp-dawn-work/tools/dev-tests/dawn-validation-1796960743046-6bdee824`，不隨原案套用複製；收據及本說明會套回原案。完整回歸有 134 套通過。原本未通過的 6 套由同版補驗完成：lantern-online-browser、pulse-ui-browser、orbit-cloud-postman、prism-entry-cloud-node、prism-ui-browser、prism-city-modes-browser。補驗原始收據在 `tools/dev-tests/dawn-validation-1796967560904-2ee490ce`。兩輪產品來源、runner 與 dist 雜湊一致，修改的測試主檔均已重跑。重新執行：`node tools/dev-tests/run-dawn-validation.mjs`，先確保本機4317 preview及專用Chrome CDP9338已啟動。

包含真本機Redis引擎／Lua／AOF與子程序故障、期限邊界、畫質／同步成本、傳輸背壓、真正混合WS短窗、首頁取消、HUD／離線就緒、報告／專精、三新玩法權威及桌面瀏覽器流程。Postman保存的health請求對真loopback HTTP實際10項assertions全過，CLI輸出包含在不可變結果中；沒有登入、建立雲端工作區或發送report events。

固定三基準54.425／162.0／175.7、aiHits0／8／5保持；四核心car／track／rivals／pitlane原raw bytes未改。Cedar啟動reference與measurement原SHA守門保持，不重錄或迎合基準。

## 實測本機混合負載

每級6秒，真自動排程與loopback WS，僅正常控制輸入；沒有pose、score或強制finish。RSS與event-loop包含同一Node程序內的測試客戶端，沒有換算Render或真機能力。GP／Coop的ack是套用控制後的累積確認；Ball是收到輸入的累積確認，不能當已畫到螢幕。

| 級別 | 房間／連線 | loop p95／max ms | peak RSS MiB | GP／Coop／Ball ack p95 ms |
| --- | --- | --- | --- | --- |
| small | 3／6 | 31.36／81.85 | 344.4 | 106.52／142.12／132.38 |
| medium | 4／8 | 21.95／76.35 | 200.9 | 80.45／109.25／110.69 |
| larger | 7／14 | 23.13／32.64 | 207.9 | 71.85／130.34／124.86 |

### 真道路與AI負載

保留上述三條原曲線與門檻，另用真WS各跑約12秒。機關由兩席實際放開／準備／起跑，再以正式reset命令重置；先等舊epoch receipt ACK，改版次後立即恢復中立輸入，runId與原endsAt保持。搶旗使用capture／casual一真人與三個生產AI，沒有改pose、分數或直接finish。

| 負載 | 實際秒數 | Node CPU／wall ms | 最大積欠 ms | loop p95／max ms | ack／sent；ack p95 ms |
| --- | --- | --- | --- | --- | --- |
| 機關道路兩席＋正常重置 | 12.003 | 532.0／12004.0 | 42.63 | 18.84／28.28 | 386／388；125.39 |
| 搶旗一真人＋三AI | 12.010 | 1218.0／12011.0 | 38.95 | 22.48／33.85 | 196／197；74.88 |

CPU包含同Node程序的伺服器與測試客戶端；Puzzle ACK只代表收到，CTF為dequeued累積確認且可能合併，均不能當作每包已模擬或已畫到螢幕。窗尾仍在傳輸中的pending有單列；沒有把它們算成已確認。兩案例零guard事件、零協定錯誤與清理完成。短窗PASS不能反推先前長場／瀏覽器負載下的終止原因，也不能換算免費Render容量。

完整simDebt、deferred、overrun、GC、CPU及每100ms觀察值在不可變capacity結果。這是短窗描述，不是長期承載保證。

## 修前失敗與限制

第一個完整 140 套回歸為 **128 PASS／12 FAIL**，保留於 `tools/dev-tests/dawn-validation-1796801853369-3b2694d1`，未覆寫或刪除。失敗涵蓋 Windows Postman 子程序清理權限、冷場景進房／工坊就緒等待、訓練 boolean fixture、兩個 native TypeScript import、副本目錄新增後的 golden 範圍、HUD 具名選單、共用 CSS 控制尺寸／hidden 標籤，以及懶載首頁後的串流測試入口。產品修正與測試修正分開記錄，保留原先的人數、焦點、尺寸、保存、碰撞及回歸斷言；清理權限使用正常升權重跑，沒有吞掉 cleanup 失敗。最後完整 fresh PASS 才是本輪交付依據。

首輪 Cedar HUD 進房逾時的完整根因尚未定位，已補齊冷準備完成契約及診斷；後續 fresh 通過不代表特定 shader 成本已被證明。接著針對性 14 套重測為 **12 PASS／2 FAIL**（`tools/dev-tests/dawn-validation-1796804526518-71c37c5e`），揭露車球倒數停更與護送冷入房的大廳自閉；兩者各自保留原始診斷，完整回歸才裁定最終結果。

停更修正的受控對照：Dawn UI Node 修前11/2（`dawn-games-ui-node-1796805424687.json`）到修後13/0（`1796805457804`）；Escort client 原7案保持，新增大廳／席位複合案例修前失敗（`cedar-escort-client-node-1796805413657.json`）到修後8/0（`1796805622108`）。Dawn freshness仍在1200ms立即失效並送inactive，socket關閉改為下一task核對同世代、房間及最後快照；真正無新快照仍關閉，沒有延長伺服器停更或原15秒期限。Escort大廳維持連線但過期禁止ready/start，僅新權威room可更新在線原席。

同build相關六套完整重測全PASS，保留於 `tools/dev-tests/dawn-validation-1796805835191-4ceeb871`，再跑本次完整140。車球背景返回已真按繼續、確認場景可見且不自播後seek／跟車；跟車截圖確實顯示球場與車輛。若伺服器因輸入停更合法暫停，起跑檢查最多一次透過真DOM放開並確認兩席恢復，保持原endsAt與暫停期限；此分支明列manualConfirmRecovery，不能宣稱無中斷起跑，也沒有把1.47秒訊息間隔推斷成已證明的shader成本。

第二次完整140為 **136 PASS／4 FAIL**，build `4bf0a2214ece`，保留於 `tools/dev-tests/dawn-validation-1796806341728-7362a0b1`，來源與測試全程未改、固定三基準全過。Aster games／checkpoint兩案以B頁WS建立晚於A人數逾時、零房間訊息與持續正常的A快照，確認是測試未等城市冷準備完成；補上B真正就緒後才保留原雙頁人數斷言。護送第二頁普通CDP讀取曾連續逾時、尚未建WS，具體內部task原因未定位；四人配送開始按鈕失敗當時缺清理前資料，未自行歸因特定席位，後續補被動診斷。新增診斷曾誤讀server player.connected，已改讀player.client；不能把早先錯誤connected0欄位當斷線證據。

另以真renderer.info.render.frame和原生RAF確認普通首頁延後建置後，loading期間曾繼續提交場景：舊build修前首頁正控制+3、loading+2，取消與完工守門通過，zero-submit對照失敗（`dawn-startup-browser-evidence-1796808415866`）。城市首載改於共享工作開始暫停提交、完成後解除；這項對照只能證明移除未就緒場景的提交，不能宣稱已定位或消除護送90秒無回應的根因。完整方法及修後結果見 [DAWN_STARTUP.md](./DAWN_STARTUP.md)。

build `90f86f226090` 的六套針對性重測全PASS（`tools/dev-tests/dawn-validation-1796808683134-96a32ab6`）：首載4/0、Cedar games5/0、Aster games9/0、checkpoint6/0、mixed5/0、Orbit modes4/0，來源與測試均未變。首載新正控制為首頁+3／loading0，取消成功且共享工作完工不自動入場。Orbit此輪只加清理前診斷、沒有修改準備／起跑行為；前次開始按鈕失敗的確切原因仍未定位，後續通過不當成已證明根因修復。兩項未定位的瀏覽器失敗與早期recovery收據繼續保留，最終完整PASS不是刪除這些限制的理由。

跨日那輪完整140為 **135 PASS／5 FAIL**（`tools/dev-tests/dawn-validation-1796809250446-2a2b78ba`，build `90f86f226090`，來源／測試未變、固定三基準保持）。Pulse UI及network兩套分別執行10702069／45720609ms，跨過數小時執行中斷，保留timeout與不接受舊收據的錯誤。它們與中斷前的Dawn Puzzle重置後simulation、Escort第二回合停更斷線，以及續接後Prism CTF的server-stall分開記錄。

Escort以受控排隊快照對照重現：`cedar-escort-client-node-1796868210027.json` 外層7PASS、複合子案5/1；下一task同timer／generation／room／lastRoom複檢修後 `1796868237482` 為外層8PASS、子案6/0。1200ms freshness仍立即失效、UI送inactive；server停更、原15秒與比賽期限保持。Cedar瀏覽器新build `8c29f0b2aaba` 五案全過（`cedar-games-browser-evidence-1796868786944`），兩回合都未觸發manualConfirmRecovery；四席手動恢復helper此次未被該場覆蓋，不冒稱已實際走到。

專用9338 Chrome正常重啟後，在不改全局6ms預算、物理或1000ms模擬守門的情況下，Dawn／Prism被動診斷兩套全PASS（`tools/dev-tests/dawn-validation-1796868548242-eaadabf4`）：Puzzle當次最大running debt約38ms，solo CTF約125ms。純讀Node sampler保留wall／monotonic／hrtime、CPU、event-loop、真simAt與terminal資訊，不包產品方法；那次未重現終止，不能藉此斷言重啟或特定工作就是原始成因。新增真道路兩項容量負載先單獨5/5通過（`dawn-capacity-1796869177367.json`），再由本次完整回歸重跑。先前Dawn／Prism終止的具體誘因仍未定位，沒有以人工confirm、again或提高timeout掩蓋simulation終局。

後續完整140仍有 **135 PASS／5 FAIL**（`tools/dev-tests/dawn-validation-1796869235700-cfda8adf`，build `8c29f0b2aaba`，來源／測試未改、三基準全過）。Dawn Ball的1318ms長task後，原0ms複檢先關線，較新的native room又晚於drop約21ms抵達；這證明單下一task不足，不以測試自動resume掩蓋。200ms確認窗的同套Node舊新對照為Dawn 15/6→21/0（`dawn-games-ui-node-1796872274241.json`／`1796872402135`），Escort受控13子案8/5→13/0、外層8全過（`cedar-escort-client-node-1796872282537.json`／`1796872424407`）。含立即inactive、晚35ms有效room、重播與退版、paused需確認、clock rollback、固定窗不續期、新世代晚callback和原15秒界線；另有候選生成器匹配失敗後重跑舊source的15/6收據，已在外層manifest標工具錯誤，未當作新source失敗。

Orbit四人配送的未開始已由被動native事件定位：ready原node18未替換，但friends-list出現使按鈕下移58.41px；舊座標x629/y400.31實際點到好友LI，而非ready，連線正常且沒有host ready封包（`orbit-modes-browser-evidence-1796872021289`，3/1）。測試修為逐peer單次ready與同context公開ACK、等待好友列呈現及兩原生RAF同node／rect／hit，再用原shared click只點一次，核唯一host wire與權威／瀏覽器ready ACK；保留原start、原子搶單拒絕第二人、交貨、回放及還車斷言，沒有改產品或重點／重送。

同輪PrismCity／LanternUI／LanternModes首次城市create的20秒等待也失敗；原PrismCity失敗收據缺busy／WS診斷，不能單憑截圖斷言當刻未進房。已增加顯式waitCityEntry，沿既有180秒場景契約等待busy結束、active／connected／權威room，closed早報錯，再保留原20秒lesson／mode／lobby等斷言與precleanup診斷。四個同型入口（包含PrismUI）先獨立全部通過3/0、4/0、4/0、5/0；沒有改Cdp.until或click全域隱含等待。

現行Dawn／Escort資料時效：1200ms即fresh=false並送inactive，進入一次固定200ms存活確認；合法且有進展的權威room可取消疑似停更，server若已paused仍需原本手動放開確認。確認後仍無進展才關線，已關線保持原手動續接。pending拒無進展／退版包不寫room、時間偏移或席位；不重排、不續席、不延pauseUntil／endsAt。200ms是JavaScript排程延遲，長task可使實際執行更晚，並非硬wall上限；窗口內且server仍running／confirmed時沿原同意繼續，沒有新增自動resume。

車球舊版對照（`dawn-games-browser-evidence-1796954477055`，dist `673754e3a319`）的兩個頁面各觀察六次原生畫面回呼，隱藏列車和行人矩陣仍各更新六次。兩頁同步繪圖提交峰值約1477／1950ms，當次有一次權威暫停，手動確認後駕駛測試完成。蒐證途中開始修改工作副本，該次來源完整性判為FAIL，原dist沒有重建，因此只引用定版畫面與計數作對照。更早有兩次權威暫停使車球案例失敗（`dawn-games-browser-evidence-1796872849880`）。提交計時無法識別shader、GPU或單項工作的實際耗時。

車球大廳先以正式繪圖路徑呈現該場球場與目前車輛，當前畫面提交後才開放準備。場內暫停城市區塊規劃、施工提交、列車與行人呈現及小地圖，還車時按原城市視野恢復。全套中的雙席 Chrome 各觀察六次原生畫面回呼，列車／行人矩陣更新為 0／0、0／0 次，繪圖持續。離場兩席皆恢復城市更新。該次起跑未觸發權威暫停，完成鍵盤駕駛、還車和匿名回放流程。

首輪驗證封版 `095485b11215` 的已保存進度為43 PASS／1 FAIL（`dawn-validation-1796955182888-617da785/progress-044.json`）。Cedar的啟動測量固定共用harness雜湊，四個入房測試新增的方法讓該雜湊不符。已還原原始harness並將新等待與診斷移入 `social-room-entry.mjs`，維持原本180秒場景契約。Cedar啟動測量重新獨立驗得3/3（`dawn-validation-1796956180702-74d72fb6`），保留原量測程式、參考樣本、瀏覽器版本與雜湊檢查。

同版 `095485b11215` 下一次完整140套為138 PASS／2 FAIL，固定三基準通過（`dawn-validation-1796956229209-402c4827`）。Aster 一車雙控目錄按鈕有焦點但未記到原生 click，未建立房間。使用合成 controllerchange 事件觸發實際離線狀態監聽，舊版移除了兩個既有按鈕，即使焦點回到同名的新按鈕。改用關聯玩法 ID 的原節點更新後，兩個節點身分及焦點均保留（`dawn-catalog-refresh-before-evidence-1796959275659`／`dawn-catalog-refresh-after-evidence-1796959411178`）。Dawn UI 回歸另驗證實際離線包與快取失效。Cedar 的自行實作 DOM 因缺少標準節點操作，在 `dawn-validation-1796960004810-d9db59d0` 的第26套失敗。已補節點順序及查詢能力，原三個斷言案例全過，相關六套另有不可變結果 `dawn-validation-1796960626726-f6e1da89`。

同次 Cedar 四席合作派遣在起跑後收到 `simulation` 結束（`cedar-games-browser-evidence-1796957143972`）。第一份結束快照時間減起跑時間及最後成功 dispatch 進度，約有1004.33ms積欠，符合原1000ms保護分支。專用 Chrome 重啟後，加入被動 Node 排程觀察的獨立重測通過，29 筆 running 觀察最大積欠266.33ms（`cedar-games-browser-evidence-1796959521527`）。先前超額積欠的誘因仍未定位，保留1000ms守門與6ms／300步預算。

本次完整回歸保留六筆失敗原始資料。Lantern 網頁六個功能斷言通過，CDP 自訂轉送有一筆攔截編號失效，補驗只在相同 networkId 確認 canceled=true 與 ERR_ABORTED 後記錄取消。Pulse 配送的滑鼠按下落在開始、放開落在準備，未送出開始封包，補驗沿用原本的版面等待並核對一次可信點擊與同版次封包。Prism 城市的冷啟動對戰服務首房逾時，補驗依伺服器產品預設在監聽前建立道路世界，瀏覽器仍走原冷入場。Prism AI 搶旗舊收據的超額累積是 1000.664ms，觸發原 server-stall 保護。工具主機中斷期間另有 Postman 子程序未回傳成功的結束碼，Prism Node 界線套件雖輸出 9 項通過也被外層逾時判失敗。兩輪的產品相同，六套各保留新舊收據，沒有改遊戲的期限或負載門檻。

保留初次Dawn20的16PASS/4FAIL（`tools/dev-tests/dawn-validation-1796798573966-d21253be`）、備份舊格式不相容、城市後段取消仍進場，以及後續診斷原文。HUD原整串文字regex曾跨兩個li誤配，已用同build逐列資料證明並修正測試；GP焦點fixture曾指向舊hidden按鈕，改用真可見來源並先驗focus成功，沒有放寬回復斷言。新玩法大廳停更已用單例longtask／lastRoom／server連續broadcast定位，改為大廳等待新快照且禁用操作，駕駛保護保留。

早期Cedar recovery曾13PASS/1FAIL（3秒只有hello），根因尚未定位；後續獨立14/14及本次完整fresh回歸通過，不把早期失敗稱為已定位修正。

瀏覽器結果是桌面Chrome獨立context、真DOM/Three/loopback WS與明示的renderer/result fixtures；不是iPhone、Safari、外網真人自然全程或人工平衡證據。新模式自然操控證據由各authority Node套件分別明示，結果UI的aborted fixture不冒充通關。畫面中斷用真canvas事件驗handler，沒有因此宣稱GPU硬體失效已驗。

真Redis使用可攜社群Windows實作，已有來源digest與真Lua證據；供應商REST／私密正式設定仍未驗。真機30分鐘熱電、GPU、VoiceOver、外網真人及免費主機長期容量未驗。
