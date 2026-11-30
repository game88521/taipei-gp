> 最終封版 4d01f5cf8a88：`pulse-network-performance-node` 全部 PASS／0 FAIL；`pulse-snapshot-watch-ws` 全部 PASS／0 FAIL；`pulse-network-performance-browser` 3 PASS／0 FAIL。已包含於完整 54 套 PASS，見 [PULSE_VALIDATION.md](./PULSE_VALIDATION.md)。下方早期建置、pilot 數字與待集中驗證文字保留作為分項歷史；最終結果以此前綴和不可變總收據為準，真機與真人限制仍適用。

# Pulse：連線恢復、回放與計時賽練習

作者：Rex <game88521@gmail.com>

本輪不更動 `car.ts`、`track.ts`、`rivals.ts` 或 `pitlane.ts` 的原始位元組；多人位移仍由原本伺服器物理與 Orbit 預測／校正處理。三項固定 BOT 基準由整合回歸統一驗證。

## NG3／NG4 快照停更

原先只有 WebSocket 的 `close` 事件會啟動續接。若連線仍為 OPEN、但房間狀態停止更新，Orbit 早已有超過 180 ms 停止外推的保護，卻不會主動換掉舊 transport。

`PulseSnapshotWatch` 僅在已入席、前景連續 3.5 秒沒有遞增且通過驗證的 `serverTime` 時，關閉舊 transport，再使用既有 `OrbitCityRecovery` 接回原席。重複快照、舊時間、無效數值及 pong 都不能刷新觀察時間。背景期間不觸發停更恢復；回前景後重新給予 3.5 秒觀察。

- 仍沿用原 15 秒 episode、至多 3 次嘗試與每次 4 秒限制。
- 接回後仍需按「確認恢復操控」；確認前再次停更，不延長原 deadline。
- 不重送 create、join、方向、油門、長按作業或投票。
- 取消、離席、版本／格式錯誤及 dispose 都停止 watchdog；舊 socket 的晚到事件受 epoch 擋下。

同時為兩個合作 client／service 接入隊內快捷訊號。能力由 hello 宣告；訊號與 ack 綁定房間、場次、revision 及操控世代。護送只傳匿名席位，不傳送玩家座標。NG3 只標記已公開路線終點，NG4 標記本段公開目標。斷線與世代變更清空舊訊號；不在續接時補送。共用規則與 UI 見 [PULSE_UI.md](./PULSE_UI.md)。

## 單人與城市回放

`PulseReplayRenderGate` 只管理呈現工作，不推進物理或改寫回放資料。單人 GP 由 main 接線；城市回放的 `frame(dt)` 回傳本次是否需要繪圖，並公開 `invalidate()`、`needsRender` 及工作計數 `diagnostics`。

暫停且鏡頭收斂後，不再重取城市 frame、不重建 actor 集合或重寫車輛姿態。seek、跟隨車手、切鏡頭、resize 及 UI 操作會使下一格更新。播放、相機收斂、導演／錄影及必要天候動畫繼續更新。錄影擷取會強制更新場景，並用重入保護避免 capture 自行排出無限 microtask。

王冠旋轉改從回放時間計算；seek 到同一時間會得到一致角度。城市回放也顯示生存賽補給標記、剩餘時間、站數及中文補給事件。

純工作量對照：相同 600 次靜止呼叫，舊「每次更新」模型為 600 次呈現，新 gate 為 1 次呈現、599 次略過。這是取樣／呈現工作量，**不是硬體 FPS 數字**。

## TT「練這段」

每個有效失時建議可直接啟動既有獨立練習。`buildCoachPractice()` 使用參考圈在區段兩端的同距離插值，帶入真實區段秒數與出段速度；失時不會被當成目標圈速。合法停車造成的同距離不同時間樣本保留可用。參考不足、非有限數值、反向距離、超出賽道或無正失時時，不產生配置。

按鈕先檢查 render generation、賽道與規則，透過原本 `startPractice()` 啟動。`practiceUi.select()` 只保留一個教練自訂區段，避免選單隨圈數膨脹。練習仍不更新正式 PB、影子、排行榜、錢包或成就。

## 測試與目前證據

```powershell
node tools/dev-tests/pulse-network-performance-node.mjs
node tools/dev-tests/pulse-snapshot-watch-ws.mjs
# 本機 build／preview／測試 Chrome 準備完成後，由整合者依序執行：
node tools/dev-tests/pulse-network-performance-browser.mjs
```

- 純 Node：7／7 PASS，含前背景、停更 freshness、取消／清理、回放 gate、實測 TT 目標與壞資料。
- 真 loopback WS：4／4 PASS。凍結的 Orbit client 在 OPEN＋持續 pong＋停止快照時仍停在 connected；新 NG3／NG4 client 接回同席、待確認、不重送作業。第二次停更保留原 deadline／episode。另驗證真訊號及隊友 ack、護送無座標、恢復後舊訊號清空。
- 真 WS suite 的舊版對照預設讀相鄰 `taipei-gp-orbit-work`；不同目錄請設定 `GP_PULSE_BEFORE_ROOT` 指向凍結副本。
- Browser suite 已備妥，涵蓋真檔案匯入、城市暫停／seek／相機、TT 真按鈕及單人 GP 回放。最終結果以整合執行產生的 `pulse-network-performance-browser-result.json` 為準；本文件撰寫時尚未由本子工作執行。

沒有驗證 iPhone 17 Safari 實機、真 bfcache、外網斷網恢復或主機容量；不以桌面 Chrome 或工作計數宣稱這些結果。本子工作沒有 commit、push 或部署。
