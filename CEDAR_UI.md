# Cedar 入口、HUD 與復盤

作者：Rex <game88521@gmail.com>

## 第 2 項：人數篩選、卡片與返回路徑

已在 Cedar 工作副本完成產品變更及 Node 驗證。原 51 個目錄 ID／順序／資料列、收藏與最近遊玩格式保留；`atlasPlayerRange` 仍表示原預設真人場。新增 `cedar-mode-entry.ts` 的可選混合人數與畫面文案，實際目錄的 render、搜尋與人數篩選皆以 `includeMixed:true` 開啟。舊呼叫預設保留真人場語義。

2／3 真人能看到搶旗、據點與競爭配送，卡片列真人與 AI 數及獨立分類；從此入口開啟時只預選混合設定。四真人與未指定人數的入口仍使用真人預設；既有房間與 busy 流程不改設定。課題、離線與混合互斥。混合設定透過 typed lazy intent、已掛載入口及跨賽道 `socialMode`／`socialMixed` URL 傳遞，沒有自動建房、加入或開始。

雙控與護送使用合作類圖像及獨立目標說明。城市限定模式的返回路徑沿用 `/?mode=<id>`；混合目錄分享另外帶合法 `humans=2|3`，返回時恢復人數與入口焦點。網址不沿用邀請、憑證、賽道或其他查詢。

本項不需修改 `main.ts`：原有 `beaconSocialQuery` 展開呼叫已能承接新增第六個 optional mixed 參數。

後續第9～12項依授權在原51列後追加 cedar-dual／cedar-escort／cedar-orienteer／cedar-rides，總55個入口。新 `cedar-catalog-node.mjs` 直接從固定Git提交07f58cc取得原51筆全欄／順序比對，再核對4筆獨立完整golden、人數filter及收藏／最近；Cedar rides用hybrid標示「單人可離線／合作需連線」，不把單人場說成需要服務。舊beacon總數契約最小遷移為55，但原49及Aster兩筆的完整值斷言全部保留，並加新4筆全欄／人數斷言。

驗證：

- `cedar-entry-node.mjs`：8 PASS，0 FAIL；實際產品模型、設定控制與 lazy 取消／重試。
- `cedar-entry-dom-node.mjs`：3 PASS，0 FAIL；執行真 `mountAtlasPlatform`，以最小 DOM 與 native EventTarget 驗 render／query／人數／深連結／城市返回事件。這不是瀏覽器或版面測試。
- 未修改既有測試：`beacon-modes-node` 12、`aster-ui-node` 7、`orbit-ui-node` 7、`aster-mixed-ui-node` 3，共 29 項 PASS。
- `cedar-entry-node.mjs --baseline` 唯讀原案：0 PASS、2 FAIL，證明原目錄 2 真人找不到三模式、原護送／雙控圖像落入 race。不可變結果 `cedar-entry-node-before-1796361692230.json` 保留。
- 早期未開相容選項時舊 beacon 測試為 11 PASS／1 FAIL；失敗收據保留，後續以顯式 `includeMixed` 保留舊 API 後重新通過，未放寬斷言。

本項尚未執行 tsc、build、browser、三基準或真手機驗收，不代表完整 Cedar 通過。原案、四核心、共享依賴、正式站與 HANDOFF 未修改。

## 第 6 項：lazy HUD、角色與階段提示

已加入可註冊／解除的真 HUD target，原版面草稿、裝置分組與 v1 保存格式保留；新增 mission／practice／battle／rides／team-orienteer 獨立位置。Aster lazy 掛載後以 registerHud hook 註冊，dispose 解除；編輯器已開啟時也能更新元件與預覽。main hook 由 root 整合，詳見 CEDAR_MAIN_HOOKS.md。

雙控／護送加圖形與文字角色提示、專注摘要及較精簡的行車標題。換手／失聯聚焦角色，結束聚焦結果；離散 phase/epoch/role 才觸發播報，時鐘及安全值更新不重讀。事件用檢查點、分段、結束原因與衝擊指標描述，不推論肇責或捏造物理單位。原放開確認、角色權限與斷線限制不變。

配合第3項在 Aster instance 使用 CedarNavCache，run 不變時重用 path／ys／view 引用，只更新 next；stop 清除。

Node：`cedar-hud-node-1796362121239.json` 6 PASS（包含真 editor 生命週期、100 個快照去重、導航引用）；既有 aster-ui-node 7、aster-games-release-node 5 PASS。新增後續 HUD ID 是同一向後相容白名單擴充；全部版面與真機結果仍須 root 集中驗證。

再核對hidden／專注狀態的初次尺寸量測時，補明確display hint：Aster用grid、共用Cedar用flex，量測期間白名單暫時恢復原排版後還原style／hidden，避免block fallback漏算gap。`cedar-hud-node-1796365048990.json` 6 PASS涵蓋hidden grid與flex暫時顯示及還原。

## 第 7 項：結果與匿名復盤

已加入合作／對戰分開的結果 formatter、有效分段合計、任務經過時間、護送最終安全值／進度與中斷原因。結果可在記錄取得成功後明確離房觀看，或離房練方向／油煞；上一份匿名記錄暫留本頁供下載／重試，重新載入不保留。

新 `cedar-aster-replay-v1` envelope 帶 server 本地 cityStamp、rulesVersion、course 與原 Aster raw record；舊 raw parser 不變。新命令 replay-envelope／cedar-replay-part 與舊 wire 分開；backend 由 review owner 整合。client 嚴格核對版本、地圖、場次、人數、總長與分塊位移，最多2.4百萬字元、每塊16,000字元。舊服務仍可提供原匿名檔。

專用播放器按明確觀看／匯入才載入，支援五車選擇、NPC 跟車、速度、seek、事件時間軸及暫停按需繪圖。舊檔不補目前 stamp：只顯示不透明事件檢視頁、不 prepare 城市、不建立3D車輛。錯 map／規則拒絕；格式未偽裝成原城市回放 schema。

Node：最新 `cedar-replay-node-1796365261747.json` 7 PASS，含明示 fixture 的五車採樣、1,012,635字元／64分塊實際 client 記憶傳輸、錯 offset/map/版本/取消與舊服務下載。這些不代表自然完成遊戲或真網路。

另配合第4項新增嚴格動態state補course與250ms sync；只在 hello 宣告支援、首次 bound full 後協商一次，保留舊 client 全room。`cedar-state-node-1796363142206.json` 4 PASS。

`cedar-replay-browser.mjs` 已準備，須 root 集中建置後序列執行，尚未執行。完整 tsc/build、實際相同城市畫面前後對照、真機／VoiceOver與三基準仍不在本子任務已驗範圍。
