<!-- dawn-final-validation:42c66543e87c -->
> 本機完整回歸：2026-12-11，build `42c66543e87c`，140／140 suites PASS。以下保留各階段原始對照與限制；較早的「完整回歸／套回待驗」描述屬於當時狀態，最新總覽見 [DAWN_PROGRESS.md](./DAWN_PROGRESS.md) 與 [DAWN_VALIDATION.md](./DAWN_VALIDATION.md)。正式Redis、真機、外網及未定位的早期失敗限制仍有效；原案實際套用只認外層交付收據。
<!-- /dawn-final-validation -->

# Dawn 第6、7項介面

作者：Rex <game88521@gmail.com>。基準355af36；只修改隔離dawn-work，未改原案、四核心、HANDOFF、依賴、正式站。

第6已接通：

- 共乘需求／轉單select／停靠按鈕按order/task key保留真DOM。revision、隊友狀態及導航刷新不重建存活控制；可用轉單選值保持。任務重排後事件讀最新順序，保留焦點與捲動；需求過期／取消只播報一次，倒數不設live region。
- 真道路預覽沿用原Router結果；額外畫同版城市附近道路、最多6個路名、北向、比例尺及接客圓／送達方／起點菱形。不改路徑、碰撞、任務或計分，不用直線冒充道路。
- Cedar任務按鈕依目前可用動作突出一個主要動作，離房另用提示色。護送大廳突出攻守角色／準備進度，未起跑時不堆安全／門數。保留44px控制、讀屏、低動態與0.7秒放開規則。
- `dawn-task-guidance.ts`只產生穩定owner／目標文案；root已接main既有CityGuidance任務分支，沿真path/ys提供路口與路層提示。此分工沒有改main。

第7已接通：

- HUD新增目前玩法／全部／各玩法預覽，common與城市小地圖可共用；race與互斥任務不報彼此外框重疊。保留真CSS尺寸、visualViewport、原v1位置與動態註冊。`register`可選`group`、`active:()=>boolean`；root已為五種任務接active getter，暫停／開設定仍能判斷目前玩法。
- 55+目錄仍從ATLAS_MODES自動產生，原搜尋／收藏／人數與深連結保持。新增支援離線／本頁本版已驗證filter、準備定位及明確本機狀態；未對應驗證包的新入口只顯示未驗證，不以capability冒充ready。
- `dawn-offline-status.ts`只保存本頁真SHA檢查結果，voyager原檢查／準備流程完成後publish，不在每次查詢重做全包SHA。本版完整結果最長5分鐘；SW controller改變立即清除，focus/pageshow及本頁可見時每10秒以cache存在與所需URL指紋檢查。清Cache／缺檔會清除ready；late proof不能復活已失效結果。這是有時間界線的最近驗證狀態，不保證瀏覽器未來不清資料；同URL內容遭外部任意重寫仍須重新SHA才可發現。

## Root整合接口

以下main改動由root持有並已接線，本檔只記錄接口：

```ts
const view = dawnTaskGuidance(route, currentMode, runId);
showCityGuidance(view.path, view.ys, view.owner, view.label);
// 每個lazy registerHud adapter：
expeditionHud.register({ id, label, element, group: id, active: () => instance?.active ?? false });
```

主目錄檢查按鈕會前往現有設定中的離線工具，明確按檢查後才執行既有SHA；查看單一包只定位，不自動下載／建房／起跑。

## 驗證與界線

- 現行 Dawn／Escort 為 1200ms 立即非 fresh／停控，client 拒送 active，inactive 保留；再以固定、不可續期的 **200ms** 確認窗等合法進展。pending 存在時即使時鐘倒退仍非 fresh，timer 以同 pending／世代／accepted serial／room／lastRoom 再確認，沒有 wall-age 重查或自動 resume。200ms 是排程延遲，不是長 task 期間的硬上限；server 原 1200ms 暫停、15 秒原席、pauseUntil 與 endsAt 不改。
- 疑似窗內只額外濾無進展／退版重播，不更新 room、lastRoom、offset、席位，也不能續窗；不是全域 anti-replay。合法進展恢復後若原連線仍 running／confirmed，沿原同意繼續；server 已 paused 仍須真放開並確認，closed 仍須原手動 resume，沒有新增永久同意鎖或 UI。精確 revision／epoch／ACK／phase／新 run 規則見 `DAWN_NEW_UI.md`。
- 目前 200ms Node：Dawn **21 PASS／0 FAIL**（`1796872402135`），同組測試對舊 0ms source 為 **15 PASS／6 FAIL**（`1796872274241`）；Escort **8 個外層案例通過、13 個受控子案全過**（`1796872424407`），舊 0ms source 為 7 外層案例通過後 aggregate FAIL、受控 **8／5**（`1796872282537`）。原案例與七組 guard 保留，含晚到 35ms、重播、退版、時鐘倒退、生命週期及真 Dawn UI paused 後只在明確確認與權威恢復才送 active。這些受控 Node 不代替新 build／browser。
- 歷史 0ms 版 Cedar build `8c29f0b2aaba` browser **5 PASS／0 FAIL**（`tools/dev-tests/cedar-games-browser-evidence-1796868786944/report.json`），兩回合 countdown→running／原 endsAt 保持，兩段 manualConfirmRecovery=false，未觸發一次四席真 DOM 恢復分支；第二回合為權威切場 fixture。更早 browser `1796809884499` **3／1**、同步關閉 Node `1796868210027` FAIL、0ms Node `1796868237482` 8 外層與6子案全過均保留，不能用它們稱現行200ms browser已過。
- 截至本次補記，最終固定來源完整 140 尚未全通過，原案尚未套回；局部回歸通過不代表全部完成或正式發布。以下歷史收據依各自 build 閱讀。
- `dawn-ui-node.mjs`最新 **9 PASS／0 FAIL**，不可變收據`tools/dev-tests/dawn-ui-node-1796785162487.json`。包括20次更新的節點／選值／焦點／scroll保持、停靠key重排、過期播報、真SVG元素、導航owner、HUD互斥及離線失效／late proof。
- 既有`cedar-hud-node` **6 PASS／0 FAIL**，`cedar-entry-dom-node` **3 PASS／0 FAIL**。HUD舊測試僅補新DOM API與明確選「全部元件」來保留原動態生命週期斷言，沒有放寬保存／尺寸／解除註冊斷言。
- 前兩份Dawn Node各 **8 PASS／1 FAIL**，是新最小DOM stub漏classList及data屬性鏡射；原收據`1796785059309`／`1796785134690`保留。修stub後通過，不冒稱曾是產品或真瀏覽器缺陷。
- `dawn-ui-browser.mjs`於build `d11403f1bcd9`新鮮 **4 PASS／0 FAIL**，收據 `tools/dev-tests/dawn-ui-browser-evidence-1796799159829/report.json`。涵蓋真共乘DOM與loopback、原生select焦點／scroll、過期去重、護送大廳三尺寸、HUD互斥與真離線工具準備／清Cache失效。需求指派與期限為明示lobby呈現fixture，不冒稱自然接送。
- browser原 **2 PASS／1 FAIL** 保留於 `1796798619939`；先保留原斷言、只加診斷再跑仍 **2 PASS／1 FAIL**，收據 `1796799029583`。真DOM兩個li分別為「小地圖與城市動態共乘／合作派遣外框重疊。」及「NPC 護送攻防戰與小地圖外框重疊。」；整個ul.textContent讓regex跨兩列誤配，單列均無互斥pair。確認後只將測試改為逐li檢查，保留原重疊目的及完整診斷，未修改產品分組判定。
- root集中首跑後授權本分工使用既有preview／專用Chrome串行定位，沒有另啟Chrome、preview或完整build；三基準仍由root集中執行。iPhone17／Safari／VoiceOver、真飛航、長期儲存與人工清晰度／理解改善仍未驗，桌面尺寸圖不等於真機遮擋驗收。
- 新三玩法的獨立介面驗收另見 `DAWN_NEW_UI.md`：Node10／0；`c50f9ccbf129` games browser6／0（`tools/dev-tests/dawn-games-browser-evidence-1796801488329/report.json`），同版 debrief browser5／0（`tools/dev-tests/dawn-debrief-browser-evidence-1796801112088/report.json`）。本節上方第6／7項4／0仍明確標原 `d11403f1bcd9`，不把不同封版證據冒充同一次全套；最終固定來源完整回歸以root中央validation為準。
