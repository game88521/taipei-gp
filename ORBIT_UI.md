# Orbit 介面與展示

作者：Rex <game88521@gmail.com>

本文件記錄第 5～8 項。只描述本機來源與已取得的驗證，不代表原案已套用、提交或公開部署；總結以 root 最後產出的 Orbit 驗證及交接文件為準。

## 實作

5. **圖文玩法卡**：48 個正式入口沿用原搜尋、分類、人數／時間規劃、收藏與最近開啟。使用 8 類共用的內嵌 SVG 圖形，附一句具體目標與「可離線／需連線服務」文字，沒有額外圖片請求或 WebGL。`ctf-offline`、`orienteer-solo` 標示可離線；`orienteer`、`dispatch`、既有 `ctf-practice` 標示需服務。入口只預選原設定畫面，明確建房／開始操作仍沿用原流程。離線入口的執行與完整資源快取由 Orbit 玩法及 root 的離線驗證說明。

6. **共用回放事件時間軸**：競速與城市回放使用同一個元件。依真實時間區間排列格位，空區保留；視窗變窄時聚合同區事件，展開後每件事件與書籤仍能精確定位。事件符號與文字並用，原播放位置滑桿／事件檢討功能保留。左右鍵、Home、End 移動格位焦點，原生 Enter／Space 展開；點選事件只定位，不自動播放。書籤增刪同步更新，清空時移除舊事件清單；關閉清理 ResizeObserver 與元件。元件只讀已保存事件，不推算未記錄的旗幟／接觸歷史。

7. **NG4 故事邏輯圖**：最多 11 站，依完成、二選一及逾時顯示不同箭頭、邊線與文字；二選一取代一般完成邊，成功／失敗結局明示。圖形為可捲動的語意化站點／去向圖，每個站點按鈕可定位原表單；無效拓樸、不可達站與原生欄位範圍錯誤提供提示。編輯文字即時更新流程圖，不重建正在輸入的表單、不搶焦點。「檢查分支與道路」仍呼叫既有 `buildBranchPlan`，不將拓樸圖等同真道路驗證。原 NG4 分享碼、執行、進度、NG3 合作與道路工坊地圖保持原協定。

8. **車庫展示控制**：車頭／側面／車尾／轉台、80%～130% 縮放、日間／夜間展示照明。相機依模型包圍球及較窄畫角取景，最大縮放仍可涵蓋車身；固定視角停止自轉，拖曳回到轉台，既有減少動態偏好會停止自轉。照明明示「不代表道路天候」，只作用於原車庫 renderer，不更動道路、車輛性能、外觀購買或套用。控制僅存在本頁，不新增偏好、備份類別或雲端資料。WebGL 無法建立時保留文字性能比較／選車／試色並顯示原因。

## 檔案

| 範圍 | 來源 |
| --- | --- |
| 純呈現模型與邊界計算 | `src/orbit-ui-models.ts` |
| 圖文卡與共用展示控制樣式 | `src/orbit-mode-cards.ts`、`src/orbit-ui.css`、`src/atlas-platform.ts` |
| 時間軸 | `src/orbit-replay-timeline.ts`、`src/orbit-replay-timeline.css` |
| NG4 邏輯圖與作者表單 | `src/orbit-story-graph.ts`、`src/orbit-story-graph.css`、`src/lantern-story-ui.ts` |
| 車庫原 renderer 整合 | `src/garage3d.ts` |

競速回放由 performance 子代理整合 `nexus-replay-ui.ts`，城市回放由 root 整合 `frontier-city-replay-ui.ts`，不由本介面子代理覆寫。

## 已驗證與待驗

`node tools/dev-tests/orbit-ui-node.mjs`：**7 PASS／0 FAIL**，沒有瀏覽器或網路。測真 TypeScript 純模組，包含所有 48 入口服務契約、1,001 事件在 10 種寬度的聚合保留、端點／非法事件／來源不變、11 站分支與不可達定位、240 種相機取景組合。收據 `tools/dev-tests/orbit-ui-node-result.json` 含來源及 runner 雜湊。

2026-11-27 本介面完成後執行 `tsc --noEmit` 通過；完整建置與固定三回歸由 root 在所有項目整合後集中執行，結果以最終封版收據為準。

`tools/dev-tests/orbit-ui-browser.mjs` 已由 root **串行執行**。強制 `GP_MULTIPLAYER_CDP_PORT=9336`，沿用本機隔離 harness、獨立 browser context、來源／runner 稽核與清理。After 共 10 個實際 UI 個案，含四入口不建房、11 站真 NG4 分享碼匯入、原表單與錯誤欄位定位、車庫真 WebGL 截圖差異、回放真 recorder fixture、鍵盤／書籤／重開清理，以及 390×844／844×390／390×220 的控制可視交集與命中。

`ORBIT_UI_BEFORE=1` 只可配合 root 的**真凍結 Prism `e9637605dbbe` 建置**；harness 另讀實際 preview 的 `sw.js` 核對版本，不用合成舊 CSS 充當修前。Root 已串行執行 Before：**2 PASS／0 FAIL**，`orbit-ui-before-browser-result.json` 確認實際 served build、來源與 runner 稽核及清理通過，保留真 11 站舊表單／舊車庫截圖。

After runner 對控制與 viewport／全部裁切祖先計算交集，至少須完整容納 44×44；只有高於可視捲區的**超大圖卡**可採其中的 44×44 命中區，其餘節點、按鈕與 range 保留整顆可視要求。五點命中測點避開原生圓角邊緣。Before 完成後只調整 After 的這個 oracle，沒有改 Before 路徑或產品。

After 最新結果：**10 PASS／0 FAIL**，實際 served build `26e4b673e6a2`；收據 `tools/dev-tests/orbit-ui-browser-result.json`，完整證據 `tools/dev-tests/orbit-ui-browser-evidence-1795762479728`，完成時間 `2026-11-27T06:55:44.101Z`。來源／runner 稽核與清理全部通過，`externalRequests:[]`、`exceptions:[]`。此為本介面成功驗證的建置，最終整體封版仍以 root 收據為準。

After 首輪 build `26e4b673e6a2`：**6 PASS／1 FAIL**，原始失敗保留於 `tools/dev-tests/orbit-ui-browser-evidence-1795762204766/report.json`，cards／graph／garage 與三種尺寸已通過。時間軸失敗原因是測試錯把真 recorder 的兩個近距事件當成應有兩格：實際事件為 0ms／183ms，8 秒回放在 24 格每格約 333ms，正確結果應聚合一格。`orbit-ui-fixture-diagnostic.mjs` 以真 factory 及純模型重現，原資料沒有問題，沒有改產品或弱化 `buckets>=2`／空格斷言；改由真書籤 UI 在尾端新增明示的本機書籤測分離格位及鍵盤，測後刪除。中段書籤改依實際符號選取格位，避免假設固定 DOM 序號。診斷 JSON 與原 FAIL 保留；修正後 root 已在相同建置串行重跑，得到上述 10 PASS／0 FAIL。

11 站 browser fixture 交替使用兩個真實可雙向行駛的道路錨點；回放使用真 RoomService／AI／recorder，但時鐘與 DNF 結算是明示測試 fixture。上述資料不代表自然駕駛全程、真四人外網或免費服務容量。

**iPhone 17／Safari／VoiceOver、真手機橫直向／鍵盤、安全區、長時間耗電與溫度尚未驗證。** 沒有在正式站試玩，沒有宣稱 FPS 改善幅度。
