# Dawn health：相容新增欄位

作者：Rex <game88521@gmail.com>。

`GET /health` 保持200 JSON、Cache-Control:no-store、nosniff、既有完整gitCommit或null與全部歷史版本／持久能力欄位。Dawn新增診斷與玩法能力，不移除或改義既有欄位；這不是恢復成功或免費主機容量的證明。

- `dawn.runtime`：`version=dawn-process-budget-v1`、單輪設定預算、步數／積欠／延後及最大不可分割步成本。數字有界，不含房間碼、個人輸入或車況。獨立服務手動測試不因單純建立factory就變更語意。
- `dawn.transport`：各服務的UTF8 payload計數與背壓數字；不含TLS、重傳成本或訊息原文。
- `dawn.hideVersion`、`puzzleVersion`、`ballVersion`、`ballReplayVersion`：由committed shared模組常數提供。
- `dawn.games`：三服務僅列房數／連線數；隱藏模式不在HTTP診斷暴露座標、私人席位或搜尋線索。
- 現有upgrade path的Origin、總容量與位址上限保持；新`/dawn-hide`、`/dawn-puzzle`、`/dawn-ball`沿用同一限制。新玩法只有WebSocket控制協定，沒有新增寫入HTTP端點。

保存的Postman v3檢查位於 `postman/collections/dawn-health/health.request.yaml`。只允許loopback目標，無憑證，不在正式站開房或連WebSocket。語法lint與實際HTTP結果分別保存；真Redis、iPhone及外網多人結果另列，不能由health推論。
