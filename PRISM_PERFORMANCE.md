> 最終封版：build `e9637605dbbe`，完整29套通過。prism-performance-node PASS（10／0）；prism-performance-browser PASS（4／0）；lantern-performance-browser PASS（3／0）。修正錄製回放累加與暫停時計平移造成每筆critical。另修每車專屬badge貼圖：明示ownedTextures在局部清理亦釋放，去重且冪等；共享decal／carbon／surface／shadow保持。兩輪同場景核對GPU貼圖不增加、名牌與badge各dispose一次。
> 下方保留實作階段細節與早期收據；最終狀態及原始證據以 PRISM_VALIDATION.md／json 為準，先前待集中驗收文字屬當時紀錄。

# Prism 6–8：多人遠車、城市遠景與資訊更新

作者：Rex <game88521@gmail.com>

本文件是實作交接，尚未代替 root 的統一 build／固定三基準與測試結果。沒有提交、推送、部署或存取正式站。

## 6．多人遠車細節

`multiplayer-scene.ts` 在真正繪圖前、跟拍或回放照片相機最後定位後，呼叫既有 F1 `setLod`。距離超過 120m 才切遠模，回到 90m 內恢復；自車與目前跟拍車始終保留完整細節。只關閉既有 fine 物件及遠車陰影，不刪車、不改位置／碰撞／計圈／權威快照。即時與多人回放沿用同一呈現路徑。

`__mp.scene.prismPerformance` 提供 cars／farCars／lodTransitions 次數，不是 FPS。固定 FOV 同時接上第4項 `prismReduceMotion()`。

## 7．城市遠景分區與局部上傳

`prism-city-lod.ts` 將中／高畫質的遠景建築，改成每 2×2 個鄰接 tile 共用一個 InstancedMesh。模型、矩陣與穩定顏色保持；幾何與材質仍共用。每個 batch 只計算一次包含完整原始建築的包圍球，隱藏後重新顯示也不會因縮小過的 bounds 被裁掉。低畫質仍完全不建立這層遠景。

真建築載入／離開可視距離時，只更新受影響 tile 的矩陣；`addUpdateRange` 合併尚未傳上 GPU 的範圍，不清掉上一輪因 batch 未繪製而仍待上傳的資料；無變動不設 needsUpdate。整組 tile 都隱藏時，batch 同步隱藏。資源仍交由原場景擁有者釋放，保留串流取消／區塊釋放規則。

`__gp.stream.farLod` 提供 groups／instances／tileChanges／uploadBatches／scheduledFloats。scheduledFloats 是排程修改量，不代表驅動實際傳輸量。分組會增加 draw calls；是否改善實際長幀，需在同畫質與路線比較，不能由候選實例變少直接推定 FPS。

## 8．多人快照與面板分流

`MultiplayerClient.onSnapshot` 仍逐筆立即通知場景。既有 subscribe 維持逐筆通知，新增第二參數 state／snapshot，舊的一參數 listener 相容。只有遊戲頁完整 UI 分派採最多 200ms 合併；新名次、圈數、完賽、斷線、載圖、準備、房主、地圖、賽事階段、暫停及重要控制世代改變立即重繪。最後一筆即使不再收到快照也有尾端計時器補送。按鈕、錯誤與一般狀態立即處理；pagehide 清掉待送，pageshow 重新啟用。

有倒數的五組玩法面板共用一個更新點，一般繪圖最多每100ms一次；完整 UI／明確操作可立即更新，避免同一畫面重複在快照及 draw 各跑一輪。車速、主倒數、放行時間、比賽時鐘、導航與聲音仍沿原有繪圖／事件時鐘。

續賽席位、session 與續賽 checkpoint 使用有界1000ms的失效快取，空值／格式錯誤也快取。收到新憑證／本頁寫入即失效，跨頁 storage／pageshow 也失效；明確續接、認領、下載按鈕強讀最新值。到期仍會即時檢查，不延長憑證期限。快取只在記憶體，不新增存檔或匯出憑證。

`__mp.prismUi` 提供實際 renders／panelPasses／快照分派合併與 storage 讀取次數，沒有回傳房碼或憑證。新 HUD 專注模式於實際繪圖更新。

## 驗證入口

`node tools/dev-tests/prism-performance-node.mjs` 包含真 Three 遲滯呈現、真城市全量矩陣／顏色一致與12個相機 Frustum 對照、局部更新及未上傳範圍保留、20Hz 合成事件／尾端補送／立即狀態與真 MultiplayerClient 儲存讀取計數。舊單批 skyline／立即 UI 是明示 legacy 對照 fixture；不是已還原建置的瀏覽器結果。腳本寫入時間戳證據及來源／runner hashes。

root已執行，**7 PASS／0 FAIL**，證據：`tools/dev-tests/prism-performance-node-evidence-1795745366383/report.json`。真城市22,864建築分成44組；指定局部切換排程1,312 floats，舊整包365,824 floats。明示20Hz合成事件將完整UI分派20次降為6次；真MultiplayerClient連續20次讀取席位，storage讀取40次降為2次。這些是測例工作量，沒有換算FPS或保證實際GPU改善。

首次6 PASS／1 FAIL為測試變數TDZ；第二次runner進入既有模型循環import導致top-level await未完成，另存 `prism-performance-node-harness-failure-2.json`。修正後直接執行正式f1model.ts匯出的setLod原文，只strip TypeScript，不替換邏輯；失敗證據保留。

第11項整合後完整build已通過，固定三基準與本子項瀏覽器／GPU前後對照仍待整輪驗證。真Safari、iPhone17、GPU時間、長時間耗電與溫度尚未驗證，沒有保證FPS提升。
