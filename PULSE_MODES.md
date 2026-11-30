> 最終封版 4d01f5cf8a88：`pulse-modes-node` 10 PASS／0 FAIL；`pulse-modes-ui-node` 3 PASS／0 FAIL；`pulse-modes-browser` 4 PASS／0 FAIL。已包含於完整 54 套 PASS，見 [PULSE_VALIDATION.md](./PULSE_VALIDATION.md)。下方早期建置、pilot 數字與待集中驗證文字保留作為分項歷史；最終結果以此前綴和不可變總收據為準，真機與真人限制仍適用。

# Pulse 第 4、10、12 項：搶旗難度、離線完整回放、時間補給

作者：Rex <game88521@gmail.com>

本文件只記錄模式分項與實際證據。總建置、三個原始回歸、瀏覽器、套回原案及交付狀態以主代理的 PULSE_VALIDATION／交付收據為準；本代理未 commit、push 或部署。

## 4：搶旗 AI 兩級難度與戰術

- 離線搶旗、線上 AI 練習均可選入門 `casual` 與戰術 `tactical`。入門以原曲率速度的 0.8 倍行駛；戰術為 1.1 倍，重規劃間隔由 1.6 秒縮至 1.2 秒。兩級均使用真正道路 Router、FreeCar、Collider／Surface；只回傳油門、方向與煞車，卡住仍使用實際倒車。
- 戰術目標包含帶旗返家、取回己方落旗、預判攔截持旗敵車、跟隨持旗隊友護送、基地警戒及進攻。守備車僅在敵人接近防區時離開基地；目標交給道路控制器重新尋路，不以改寫車輛位置、速度、旗幟歸屬或比分達成。
- 既有 `practice:{lesson}` 的嚴格格式不變。新建房另送 `aiDifficulty`，能力為 `pulseAiVersion: pulse-ctf-ai-v1`；新難度房拒絕沒有宣告此版本的加入／續接。舊練習房沒有指定難度時沿用既有 `legacy` 控制器；凍結 Orbit 對照的 600 個真物理控制步輸出一致。
- 難度會顯示在本場設定，重開離線場次保留原選擇。前端不把舊後端默默當成支援難度。
- 模式設定只在時間補給模式驗證並傳送路線種子。若先輸入無效種子再切到搶旗或積分定向，隱藏欄位會停用並清除當下有效性錯誤，不阻擋開場；切回補給仍保留輸入並要求修正。

## 10：真正離線完整回放

- 搶旗、積分定向與新時間補給均在同一個本機 authority 錄製。原伺服器 recorder 抽成瀏覽器可用的 `shared/pulse-city-recorder.mjs`，伺服器原入口只重新匯出同一實作；隨機下載識別碼改用標準 `crypto.getRandomValues`，瀏覽器不載入 Node crypto。
- 保留原匿名 schema、每 200ms 採樣、12 分鐘／8MB／512 事件等上限與嚴格解析。離線 recorder 記錄實際車輛、旗幟／站點／補給狀態及事件，結束後走既有「取得匿名回放 → 播放／下載 JSON」，沒有第二套放寬驗證的匯出格式。
- JSON 不包含真人暱稱、內部玩家 ID、房間碼、runId 或席位憑證。新生存回放必須每格有狀態、只有單車；固定 seed／課程 stamp／檢查點不得中途變換，站序與經過時間不得倒退。
- 暫停選單、背景與失焦會暫停本機模擬時間，錄製時間跟隨模擬。離開／播放會沿既有借車流程還車，不將離線結果寫入線上社交戰績、正式圈速或錢包。
- 原 `frontier-city-replay-node.mjs` 的舊時鐘 counterfactual 已改讀 canonical recorder 的原始碼；其測試依然反轉同一計時修正，不能對 thin re-export 檔做無效替換。

## 12：真正離線時間補給生存路線

- 入口 `survival-solo`、mode `survival`。只在此裝置執行；線上模式目錄仍不含此模式，服務端拒絕建立線上生存房，觀戰也不接受本機 authority。
- 初始 55 秒，依序十二站；首段約 145 公尺，後續路段由約 155 公尺漸增至約 220 公尺。每段檢查點來自連續、有向且可達的真道路路線，固定 seed 為 1～24 位英數字／連字號，課程含版本及地圖 stamp。不同 seed 重新排序可達目的地，不採任意座標傳送完成。
- 距站 9 公尺內、同層差小於 1.5 公尺、低於 7.2m/s（約 26km/h）連續 0.5 秒才補時間。需累積至少本段道路長度 60% 的實際行車距離；單步水平位移超過 8 公尺或垂直超過 4 公尺會以無效車況結束。每站唯一一次，先扣時間再判站，因此零秒到站不能復活。
- 補時由 28 秒逐站降至 17 秒，上限餘時 120 秒。十二站完成提前結束；時間耗盡按已完成站數及距離結算。整場硬上限十二分鐘。場景目標環、方向箭頭及真道路導航均使用同一個目前檢查點。
- 再開一輪保留原 seed／難度設定，建立新的 runId；不繼承上一場進度。摘要另存 `taipei-gp-pulse-survival-results-v1`，只含匿名場次識別碼、日期、seed、課程、站數、耗時、距離與原因，最多 30 筆。嚴格解析、同場去重與讀後再核對保護其他分頁；毀損資料保留原文。瀏覽器摘要優先 localStorage，測試或不可用環境才使用注入儲存。

## 分項驗證

`node tools/dev-tests/pulse-modes-node.mjs` 最新 **10 PASS／0 FAIL**，收據 `tools/dev-tests/pulse-modes-result.json`；不可變證據 `tools/dev-tests/pulse-modes-evidence-1796003182763/report.json`。凍結對照為獨立 `taipei-gp-orbit-work`，四個原始檔的前後 SHA256 一致。

- 真 loopback WS 驗證難度能力、舊客戶端拒絕及線上生存建房拒絕。
- 真離線生存自然到時使用 3,479 步，WS／fetch 請求 0，回放 277 格，包含到時事件；獨立摘要唯一寫入及 CAS 保護通過。
- 固定 `TAIPEI-17` 用 production 道路控制器與真 FreeCar，出生後未重新放車，在約 **21.133 秒／138.958 公尺**取得第一站補給；最大單步位移約 **0.14394 公尺**，補後餘時約 **61.867 秒**。這只證明首站可由純操控達成，沒有把完整十二站 fixture 當成自然駕駛勝利。
- 兩個 AI 難度各完成 10,980 步的完整三分鐘場次，最大單步約 0.15 公尺，完整回放約 903／904 格。靜止真人輸入兩場均 **0：0**；這是引擎、規則、實際移動及錄製證據，**自然帶旗返家得分與 AI 人工平衡尚未驗證**。
- 十二站完整去重結算、跨層／高速／零秒／傳送拒絕、定向返場與搶旗事件使用明示規則姿態或連續里程 fixture，收據逐項標示；不宣稱是人工開車完成。

`node tools/dev-tests/pulse-modes-ui-node.mjs` 輕量實際 UI 模組測試 **3 PASS／0 FAIL**，收據 `tools/dev-tests/pulse-modes-ui-node-result.json`。使用明示最小 DOM harness 和原生事件，驗證無效種子跨搶旗／定向不阻擋、切回補給仍嚴格驗證及移除 UI 後解除事件；此項不取代瀏覽器渲染驗證。

`node tools/dev-tests/pulse-modes-browser.mjs` 分項瀏覽器驗收在 build **`8e31eaba85c2`** 完成 **4 PASS／0 FAIL**，收據 `tools/dev-tests/pulse-modes-browser-result.json`，不可變證據 `tools/dev-tests/pulse-modes-browser-evidence-1796006576648/report.json`。涵蓋三個離線入口、種子／難度、自然首站、真道路導航與可見場景目標、完整匿名回放播放、設定重開及正式存檔隔離；測試沒有建立 WS。

- 搶旗自然 AI 模擬已錄到取旗、掉旗與歸還事件，完整回放 904 格；尚無自然返家得分或人工平衡的驗收證據。
- 定向取站與返場採明示姿態 fixture，回放 16 格；不宣稱自然駕駛勝利。
- 補給純操控取得首站，實際導航 36 vertices、單一可見目標環，環與當前檢查點位置誤差為 0；首站後停車到時為 stage 1、耗時 83 秒、完整回放 418 格，摘要已儲存。
- `TAIPEI-18` 產生不同路線；再開保留 seed／課程 stamp，runId 更新。
- 較早一輪 `pulse-modes-browser-evidence-1796005653729` 為 **2 PASS／1 FAIL**：runner 用場景全域名稱抓到先建立的隱藏回放目標，已改為在 `expedition-social-players` 下查找，並驗證 parent 可見性、名稱與當前檢查點位置。沒有修改產品規則或放寬斷言，原失敗證據保留。

上述 browser 是分項建置的驗收；隱藏種子修正後的重建、完整回歸與最終交付狀態仍以 PULSE_VALIDATION／總收據為準。iPhone 17／Safari、離線安裝冷啟動、長時間耗電發熱、四位外網真人、Render 免費主機容量與人工玩法平衡尚未完成最終驗證；未使用正式站測試，也沒有宣稱 FPS 提升。
