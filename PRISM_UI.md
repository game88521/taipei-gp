> 最終封版：build `e9637605dbbe`，完整29套通過。prism-ui-node PASS（11／0）；prism-ui-browser PASS（4／0）。戰術卡限制於安全邊界；短高窄幅HUD保留完整44px按鈕與可讀摘要，原生鍵盤Enter／Space亦驗證。
> 下方保留實作階段細節與早期收據；最終狀態及原始證據以 PRISM_VALIDATION.md／json 為準，先前待集中驗收文字屬當時紀錄。

# Prism 2～4：行車專注、戰術指引與舒適呈現

作者：Rex <game88521@gmail.com>

本文件記錄本機實作範圍。完整建置、固定三基準、本機瀏覽器與實際套回結果，以本輪集中驗證及交付收據為準；本文件本身不代表已提交、推送或部署。

## 2．行車 HUD 專注模式

主畫面與多人賽道頁的「自訂 HUD 版面」附近，各有「行車 HUD 專注模式」。提供行駛時精簡、保持精簡及完整資訊三種選擇。自動模式以8m/s啟動、降至4m/s以下解除，使用遲滯避免臨界車速反覆跳動。

精簡時保留速度、導航、倒數與所有操控／警示；城市社交房的房碼與好友長清單收起，GP／多人排名保留自己的列。上方專注列顯示目前目標、階段與可用的比分／時間；社交摘要不包含房碼。可以原生按鈕透過觸控、Enter或空白鍵展開原資訊，原HUD拖曳版面與位置偏好保持。停車或離開行車狀態後依所選模式恢復。

摘要文字最多每150ms更新，只有內容變更才改文字；沒有把即時速度放入`aria-live`。原生展開按鈕保留44px觸控目標。手機與低高度視窗各有排列，仍需最後在真iPhone 17／Safari補驗。

主要檔案：`src/prism-hud-focus.ts`、`src/prism-ui-state.ts`、`src/prism-ui.css`、`src/expedition-hud-ui.ts`。`main.ts`與`multiplayer-game.ts`提供實際行車狀態與速度；城市房透過`setPrismHudBrief`提供權威狀態產生的目標文字。

## 3．搶旗戰術導引

紅隊使用▲三角、藍隊使用◆菱形，基地地面輪廓與旗面也使用不同形狀。小地圖加入基地／可見旗幟圖示，遠目標限制在地圖邊緣；畫面以當前相機投影呈現目標箭頭、水平距離與上下路層。箭頭是目標方位，不假造可穿建築的道路路線。

持有敵旗時優先回己方基地；未持旗且己旗掉落時優先歸還；否則前往可見敵旗或敵方基地。固定基地是公開目標；敵方車手持旗時，新的旗幟位置提示只使用既有80m、同層對手可辨識政策。隊友持旗仍可協作定位。斷線、控制權尚未確認、超過2500ms的快照、離開房間與非行車狀態都清除導引。

觀眾不取得新的目標／旗手座標；HUD只顯示既有跟車與同一延遲快照的比分摘要。完整旗幟回放由第9項另行記錄，不用即時房間狀態偽造歷史。

主要檔案：`src/prism-ctf-tactics.ts`、`src/prism-ctf-compass.ts`、`src/lantern-ctf-visual.ts`、`src/minimap.ts`與`src/expedition-social-ui.ts`。`tacticalInfo()`只公開經篩選的呈現目標，主畫面小地圖不讀取原始其他車手位置。

本輪同時接入第10／12項的介面：AI練習勾選與課題、明確AI標記、控制權檢查、輪轉據點視覺／比分／目標，以及對應規則卡。`ctf-practice`搜尋入口只預選草稿，不自動建立房間；`control`仍需要四位真人。實際規則與服務驗證見玩法文件。

## 4．完整低動態、低閃爍模式

舒適設定新增獨立的「畫面動態」及「警示閃爍」，各可跟隨系統、減少或沿用原效果。預設跟隨`prefers-reduced-motion`，系統偏好在頁面存活期間改變時立即同步；使用者仍可明確覆寫。

減少動態會停止介面裝飾動畫／過渡、車速視野變焦與選單運鏡。減少閃爍會讓DRS、低電量、胎耗、損傷、計程車時限、通緝、安全車與開場提示保持穩定；警車紅藍燈與交通方向燈保持穩定亮起，方向燈仍依真實轉向狀態開關。警示以穩定文字、描邊與顏色保留，不以隱藏警示取代舒適呈現。這些選項不更動輸入、物理、計分與事件時鐘。

主要檔案：`src/prism-comfort.ts`、`src/prism-comfort-effects.ts`、`src/prism-ui.css`、`src/voyager-comfort.ts`、`src/vehicles.ts`、`src/traffic.ts`及兩頁相機呈現hook。原Voyager高對比、HUD字級、固定視野與靜態選單選項保持既有儲存格式。

## 偏好與備份

新增三個獨立偏好分類：

- `taipei-gp-prism-hud-focus-main-v1`
- `taipei-gp-prism-hud-focus-multiplayer-v1`
- `taipei-gp-prism-comfort-v1`

使用小型嚴格解析、4096字元限制與CAS核對。損壞、quota或跨頁衝突保留原文字，本頁可暫時使用。三類偏好已共同納入Atlas整包備份與雲端白名單；加上第11項獨立合作結局後，目前共46類，舊42類、45類及更早已支援版本仍可讀。舊備份還原只處理其中列出的分類，不刪除備份中不存在的新偏好或合作結局；還原後依既有流程重新載入套用。NG4私人續接席位不屬於備份或雲端分類。

## 驗證指令與邊界

```powershell
node tools/dev-tests/prism-ui-node.mjs
node tools/dev-tests/prism-ui-browser.mjs
```

Node runner已執行，**11 PASS／0 FAIL**，結果為`tools/dev-tests/prism-ui-node-result.json`。涵蓋格式／型別邊界、損壞原文保留、CAS、quota、速度遲滯、系統覆寫、舊備份相容、旗手可見範圍、CTF／據點隊伍過濾、持旗目標優先及方位／高度；這是純呈現契約驗證，不等於瀏覽器或真人遊玩。

瀏覽器runner使用本機dist、loopback服務及獨立context，包含真巡航房HUD、原生鍵盤展開、系統偏好與警示樣式、真單人AI練習起跑、戰術導引及390×844／844×390／390×220可觸及性。目前仍待集中驗收，本文件不填瀏覽器PASS。課題是否完成、AI完整行駛與權威計分由玩法runner另驗；該Node suite最新為13案，詳見`PRISM_MODES.md`。

首輪Node harness直接import帶constructor參數屬性的TS，遭Node strip-only拒絕（`ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX`），尚未執行個案；已改為專案既有`pureUrl` transform載入真模組，未替換產品邏輯。原失敗應與集中驗證log保留。修正後針對本子項重跑11案通過；瀏覽器runner、完整build與固定三基準尚待root集中執行，本文件不推定其結果。

不以原碼推論聲稱FPS提升；沒有在正式網站開房測試。真iPhone 17／Safari／VoiceOver、外網真人四人與長時間溫度耗電尚待驗證。四個模擬核心未編輯；完整build與54.425／162.0／175.7、aiHits 0／8／5由root集中驗證。
