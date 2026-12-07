# Cedar：快照傳輸與多房追趕

作者：Rex <game88521@gmail.com>。

## Aster 靜動資料與相容性

- 原 `welcome`／`room`、Aster v1 parser、`replay`／`replay-part` 都保持。沒有 Cedar 協商的舊客戶端繼續收到完整 room。
- hello 宣告 `cedarStateVersion=cedar-aster-state-v1`。新版在第一次合法完整 room 後，以已有原席連線送一次 `sync` 協商；沒有額外建房或起跑。
- 相同 runId／revision／phase／各原席 epoch／role 下，100ms 動態 `state` 不重傳 `course` 和 `v`。上述 context 改變時廣播完整 room。每個相同資料組只序列化一次：全新版或全舊版各一份；混合時最多兩份。
- 客戶端只在 code／runId／revision／phase／mode／原席 epoch／role 全相符時，重用已知 course／v 再跑原 strict parser。缺 context 或驗證失敗要求完整同步，不猜路線、不放寬舊 parser。
- server `sync` 必須是連線綁定原席、精確欄位與版本、同 code。允許落後 runId／revision／epoch，以便恢復漏掉的完整資料；不接受未來 revision／epoch。每連線 250ms 上限，只回完整 room，不改遊戲狀態。
- 發送背壓在送包前計入 `bufferedAmount + 本包 UTF8 bytes`，超過原 256KiB 上限就關閉慢連線。

## 帶地圖識別的回放

新命令 `replay-envelope` 與 `cedar-replay-part` 獨立於舊 wire。分塊維持 16,000 字元；`v=cedar-aster-replay-v1`、總長最多 2,400,000 字元。

server 用自己的 `shared/nexus-coop-city.json` stamp 和本場 course 呼叫 `createCedarAsterReplay(record,course,cityStamp)`。wrapper 包 schema、規則版本、地圖識別、路線與原 Aster v1 匿名 record，不加入姓名、房碼、原席憑證或錢包。

## GP 多房公平預算

`RoomService.tick()` 分為全房維護／固定步工作／快照三階段。`runCedarFairSlice` 每次輪到一房只走一個原本的 1/60 秒步，跨次保留 cursor。

- 多個活躍競賽房共用每次最多 300 步與預設 6ms 的合作式牆鐘預算；不是每房各跑 300 步。
- 單一活躍房保留歷史最多 300 步的完整追趕語意，牆鐘預算為 Infinity，維持舊單房回歸相容性。
- 只由 `job.step()` 推進 simAt；沒有跳步、改步長或把積欠歸零。用不完的積欠留給下次回呼。
- 單個原生物理步不可切割；若它跨過 6ms，記錄 largestStep／overrun，下一次從別房開始。這不是硬即時保證。
- 未排完物理積欠前不能用牆鐘提前判終場；仍在原固定步越過期限時裁決。原超過五秒的 server-stall 保守中止保持。

## 有界量測

`cedarNetwork` health 及服務的 `cedarMetrics()` 只回數字摘要，不含房碼、玩家名稱、憑證或逐車資料。

- 每活躍房最近 600 次廣播：UTF8 sent bytes、平均／p95 payload bytes、視窗 bytes/s、實際 serializer 次數與序列化 CPU。WS framing、TLS、重傳不在此 bytes 內。
- GP 最近 600 個樣本：simDebtMs、server 收到輸入至實際套用，以及該輸入的 ACK 被寫入 socket 前的時間。
- Aster 的 ACK 指標是 server 接受至廣播，不冒充物理套用或 client 收到 ACK。
- 所有 ACK 指標都排除外網 RTT、客戶端繪圖與 GPU 時間；受控測試時鐘的數字不是實際 CPU／網路延遲。

## 已執行的本機驗證

- `node tools/dev-tests/cedar-transport-node.mjs`：8／8，真 loopback WS／正常 factory。此四真人＋NPC 靜止場景完整快照 8,972 bytes、動態 2,124 bytes（少 76.3%）；不推廣為所有模式或實際頻寬比例。驗協商、舊版、混合組、落後同步、重連、strict parser、匿名回放、背壓與新服務 global cap。
- `node tools/dev-tests/cedar-fair-scheduler-node.mjs`：9／9，受控 scheduler 模型。
- `node tools/dev-tests/cedar-gp-fair-node.mjs`：6／6，真 RoomService／Car，FakeSocket 與受控 CPU 時鐘。100／500／1000ms 停頓後不跳步；排空後 Car.snapshot 逐欄等於單房對照。六房總計 360 步分成 300＋60；另驗慢步讓房、單房相容、ACK 與不得提早結算。
- 原 `multiplayer-server-regression.mjs` 14／14、`aster-games-node.mjs` 12／12 通過；包含真本機 WS、原 Car 完整圈與護送自然控制。未修改原斷言。

回放 envelope 的完成姿態在 transport 測試中是明示 archive fixture，只驗格式、匿名與分塊，不聲稱自然完成。真世界容量、手機 FPS／耗電／溫度與外網多人仍未驗證；整輪 build／固定三基準／完整回歸由 root 統一執行。

## 新服務 runtime

`/cedar-escort`、`/cedar-orienteer`、`/cedar-rides` 使用同一 cityRace world、原全域 connection cap、runtime tick／heartbeat 與 close 流程；每服務預設房數受 `Math.min(2,capacity.cityRooms)` 限制。這些上限是保護設定，不是容量承諾。

不修改四個核心物理來源、正式環境、原案、Aster frozen、共享 dependencies 或 HANDOFF。
