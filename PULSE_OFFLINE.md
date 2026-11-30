> 最終封版 4d01f5cf8a88：`pulse-offline-packs-node` 9 PASS／0 FAIL；`pulse-offline-packs-browser` 6 PASS／0 FAIL。已包含於完整 54 套 PASS，見 [PULSE_VALIDATION.md](./PULSE_VALIDATION.md)。下方早期建置、pilot 數字與待集中驗證文字保留作為分項歷史；最終結果以此前綴和不可變總收據為準，真機與真人限制仍適用。

# Pulse：五種玩法離線包

作者：Rex <game88521@gmail.com>

本輪由建置產生 v2 清單，保留 v1「自由駕駛／工坊」解析相容，新增離線 AI 搶旗、積分定向及時間補給生存包。每包包含入口、玩法與動態載入的程式／樣式、道路資料及完整城市區塊。三個城市遊戲共用同一套檔案；逐包準備時，已通過本版 bytes／SHA-256 驗證的共用檔案不再下載。

## 使用

在設定的離線玩法包區按「檢查離線包」，再選需要的玩法按「準備／修復此玩法」。只有目前控制分頁的 Service Worker 回報核心已完成，才能管理該版本。狀態會顯示已驗證檔數與大小；完成後仍請在出發前重新檢查，瀏覽器可能清理 CacheStorage。

離線包不提供線上房間；多人 WebSocket 對戰仍需要網路。玩家存檔、上一版快取與本版玩法包有各自生命週期，不以「有舊快取」視為新版本完整。

## 完整性與取消

- 清單只接受允許的本機資產 URL、內容類型、有限正整數長度與 SHA-256，拒絕路徑穿越、重複檔案及共用 URL 的矛盾雜湊。
- 管理器會逐檔讀取快取內容並驗證 bytes／SHA，檔名存在不代表可用。相同長度但不同內容也會標為不完整。
- 新下載先驗證再 `cache.put`。錯誤／取消不會留下未驗證檔；完成的檔案保留供續傳。
- Service Worker controller 改變時取消下載。每次寫入前另檢查 controller 身分，晚到的舊請求不寫進過期版本。

## Node 證據

```powershell
node tools/dev-tests/pulse-offline-packs-node.mjs
```

目前實際建置 `be264c1f3cdc`：**8／8 PASS**。五包共驗證 1,615 筆檔案宣告、328 個獨立檔案；另檢查真正 ESM 與 `import()` 的依賴閉包，而不是只搜尋模組名稱。

| 玩法包 | 檔案 | 宣告位元組 | 已檢查 JS 模組／動態邊 |
| --- | ---: | ---: | ---: |
| 自由駕駛 | 318 | 11,819,531 | 84／12 |
| 工坊 | 322 | 11,949,417 | 87／13 |
| AI 搶旗 | 325 | 11,963,425 | 89／13 |
| 積分定向 | 325 | 11,963,425 | 89／13 |
| 補給生存 | 325 | 11,963,425 | 89／13 |

表中每包大小含共用檔案，不能相加當作實際儲存占用。建置內容變更後檔數／大小／版本可能改變，以新結果檔為準。

其他 Node 個案涵蓋 v1 相容、14 種壞清單、快取相同長度損壞後只補一檔、共用包零重複下載、錯 SHA 網路回應拒存，以及 controller 取消後晚到回應零寫入。Cache／fetch 是明示平台適配 fixture；actual dist 的 bytes／SHA 與模組圖則讀真實建置。

## 冷啟動 Browser suite

```powershell
# 整合者先完成本機 build／4317 preview／專用測試 Chrome，再依序執行：
node tools/dev-tests/pulse-offline-packs-browser.mjs
```

此 suite 已備妥，尚待整合者集中執行。它會在獨立 Chrome context 透過真按鈕下載 survival 專用包、破壞同長度 JS 後修復；接著關閉原頁、清除及停用 HTTP cache、移除舊版 CacheStorage，只保留已驗證本版。新分頁與它的 Service Worker 同時設為離線，未快取的 probe 必須失敗，防止只斷分頁而 SW 仍可上網造成假陽性。

冷頁再從真入口依序啟動 CTF、定向、生存，確認本機引擎進入 running、沒有建立 WebSocket、還車後正式存檔保持。這驗證冷啟動及本機遊戲入口，不等於完成整場人工試駕。

最終證據位於 `tools/dev-tests/pulse-offline-packs-{node,browser}-result.json`。沒有驗證 iPhone 17 Safari／PWA 真機、實體飛航模式或瀏覽器長期儲存保留，也沒有 commit、push 或部署。
