<!-- dawn-final-validation:42c66543e87c -->
> 本機完整回歸：2026-12-11，build `42c66543e87c`，140／140 suites PASS。以下保留各階段原始對照與限制；較早的「完整回歸／套回待驗」描述屬於當時狀態，最新總覽見 [DAWN_PROGRESS.md](./DAWN_PROGRESS.md) 與 [DAWN_VALIDATION.md](./DAWN_VALIDATION.md)。正式Redis、真機、外網及未定位的早期失敗限制仍有效；原案實際套用只認外層交付收據。
<!-- /dawn-final-validation -->

# Dawn 第4項首次場景準備

作者：Rex <game88521@gmail.com>。2026-12-09。

一般首頁先開放操作，第一次明確選擇城市玩法後才請求城市資料。`DawnScenePreparation` 共用同一份場景準備工作；取消只撤回這次進入意圖，共用工作完成後不能自動開車，稍後明確重選可沿用資料。首頁可操作、模式資料完成、第一個可駕駛畫面分別記錄為 `home-interactive`、`mode-data-ready`、`first-drive`。

首頁允許繪圖後，首次城市載入必須重新暫停主場景提交。共享場景開始準備時設置 `holdRender`，等城市建立、第一次 `compileAsync` 及尾端完成階段全部結束才解除；取消進入不會提前解除。保留原生 RAF、DOM 事件與取消操作，沒有停止動畫迴圈，也沒有改變駕駛物理。既有賽道首載解除點、城市載入失敗備援與第二階段街道系統準備維持原行為。

## 受控繪圖對照

沿用 `tools/dev-tests/dawn-startup-browser.mjs` 原有第1、2案，沒有新增頂層 suite。第1案在首頁跨6次原生 RAF，確認繪圖 counter 會增加；第2案用既有 Fetch gate 暫停真實 `/data/city.json`，前後都核對 `loading=true`、`ready=false`，同樣跨6次 RAF後要求 counter 不增加。之後仍按真 DOM 取消，再放行真城市資料，保留完成後停在選單及沒有 `first-drive` 的原斷言。

主證據是現有 `__gp.renderer.info.render.frame` 差值，沒有包裝 `renderer.render` 或 GL 方法。`render.calls` 只保留作診斷，它會留下上一次繪圖的數值，不能以它是否為0判斷有無新提交。這不是 GPU 耗時或 FPS 量測。

修前 build `4bf0a2214ece` 實測 **1 PASS／1 FAIL**，不可變證據：[report.json](tools/dev-tests/dawn-startup-browser-evidence-1796808415866/report.json)。

| 受控窗口 | 前／後 frame | 差值 | ready／loading |
| --- | --- | --- | --- |
| 首頁，6次原生 RAF | 59 → 62 | 3 | false／false |
| 城市下載暫停，6次原生 RAF | 67 → 69 | 2，應為0 | false／true |

兩窗口的 `render.calls` 都為6。修前真 DOM 取消可操作，共用場景完成後維持選單且沒有自動開車；失敗原因為載入中仍提交2幀。完整資料存於收據的 `renderControls`，原失敗不覆寫。

修後 build `90f86f226090` 實測 **4 PASS／0 FAIL**，不可變證據：[report.json](tools/dev-tests/dawn-startup-browser-evidence-1796808684916/report.json)。同樣6次原生 RAF，首頁 frame 57 → 60（差3），城市下載暫停時 frame 63 → 63（差0）；兩窗口的 `render.calls` 仍為6。真 DOM 取消及共用場景完工檢查均通過，`cancelled=true`、`sharedScenePrepared=true`、`autoDrove=false`；後續街道準備取消與明確重選後進入真自由駕駛也通過。來源與測試在執行期間未變，清理完成；修後完整回歸仍由主代理統一執行。

## Cedar 與驗證界線

這項對照只驗證受控下載暫停窗口沒有提交未就緒的主場景，不能作為 Cedar 長時間入房無回應的定因，也不證明已消除約90秒卡住。完整驗證中的 Cedar 失敗保留於 [report.json](tools/dev-tests/dawn-validation-1796806341728-7362a0b1/56-cedar-games-browser-cedar-games-browser-result.json)：第二頁冷加入後尚未建立 WebSocket，一般 `Runtime.evaluate` 與後續診斷讀取均逾時；房主持續收到大廳快照，沒有本場房主斷線證據。

同 build 的先前 targeted Cedar **5 PASS／0 FAIL** 保留於 [report.json](tools/dev-tests/dawn-validation-1796805835191-4ceeb871/06-cedar-games-browser-cedar-games-browser-result.json)，不能取代完整驗證中的失敗。伺服器在線人數的舊被動診斷誤讀 `connected` 欄位，該欄位不作斷線判據。現有資料尚不能把第二頁逾時歸因於 shader 或特定內部函式；手機、Safari、外網與 GPU 因果均未驗證。

修後 build `90f86f226090` 的 Cedar Games 另有 **5 PASS／0 FAIL**，證據：[report.json](tools/dev-tests/cedar-games-browser-evidence-1796808697886/report.json)。這次通過保留為重跑結果，不能據此宣稱先前約90秒無回應的原因已定位或消除。
