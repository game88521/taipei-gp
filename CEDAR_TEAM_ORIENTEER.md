2026-12-04 最終本機驗證補記：build `f74a41b20e62`，完整119／119 suites PASS；cedar-team-orienteer-browser 4PASS／0FAIL。原文中由root另驗的本機項目現以 `CEDAR_VALIDATION.md`／`.json` 為準；真機／真Redis／外網真人仍待驗。團隊定向另補大廳預約者退出、同時離房及pause／舊socket版本邊界；Node12項通過，沒有放寬操控或計分命令。

# Cedar 團隊分工積分定向（第 11 項）

作者：Rex <game88521@gmail.com>

獨立 mode `team-orienteer`、版本 `cedar-team-orienteer-v1`、端點 `/cedar-orienteer`。不改個人定向、派對、歷史成績、錢包或四核心。2～4 真人只在大廳加入，開始後鎖定原名單；各車只有控制輸入，位置、停妥、取站、返家與入帳全由伺服器決定。

隊員可預約一站協助分工，同站預約只有一位擁有人，重試冪等；預約不阻止隊友代取。每站全隊只記一次，同 tick 按固定席次打破同時到站的平手。至少取一站後各車可返家，返家車停妥等候；必須原出發名單全員返家才共同入帳，未返家、逾時或中途離隊不入帳。

保留五分鐘、同層10m、低於7.2km/h停妥1.2秒。斷線全房煞停，原15秒內原席同車續接，所有人重新放開確認；不延長比賽截止。再次開局換 run／epoch，舊包不能改站點或操控；所有人離線且各自15秒已到時釋放容量，避免已結束 crash 房占住免費主機名額。

## Cedar 專用近程路線

第一版沿用個人定向的1141～2536m站點。自然操控最短一站加返家需299.183秒，雖可完成卻只餘0.817秒，不適合多人初次分工。這份舊證據 `cedar-team-orienteer-node-1796364000634.json` 保留，不當作最終平衡通過。

本輪改為獨立團隊近程 course：從同一起終點搜尋真道路 ground 節點，去程200～650m、返程100～750m，至少四站、兩條不同支路、站點間隔至少100m。以實際有向路網往返驗證，不用直線距離當可達依據。按近／中／遠三層候選找出可行節點後，先選低往返成本且分屬不同街道的站點，再補足分散站點；每張道路圖快取課程，建立房間取獨立副本。介面列去程與返程距離，供隊友分工，這些不是保證到站時間。

目前真自然兩車分頭：松仁路去487m／返317m、松智路去264m／返665m，各自取不同站，全員115.650秒返家、共同入帳400分，剩187.350秒；最大單步位移0.1462m。全程透過實際 client 控制、FreeCar 及碰撞，沒有指定 pose、visited、score 或延長截止。這是可完成性證據，不代表外網真人平衡或 iPhone 操作已驗證。

## 驗證與整合

`tools/dev-tests/cedar-team-orienteer-node.mjs`：10 PASS、0 FAIL，最新收據 `cedar-team-orienteer-node-1796365182696.json`。包含2／3／4人、遲入拒絕、同站唯一／錯路層／速度／停妥邊界、預約重試、拒絕客戶端改分、同車續接與原期限、明確離隊0分、again舊包失效、全 crash 容量清理，以及上述自然兩車分頭回路。welcome／resume 立即把客戶端席位效期收斂到房間原暫停截止，不等待保存節流。停妥邊界使用的人工位置 fixture 已和自然回路分開標示。

早期5 PASS／2 FAIL、近程初選6 PASS／1 FAIL及299秒舊課程證據都保留，不覆寫。

factory `mountCedarTeamOrienteer` 從 `src/cedar-lazy-orienteer.ts` 匯出，使用 `CedarCityUiOptions`、固定 HUD id `team-orienteer`、按鈕 `btn-cedar-orienteer`。service 是 `CedarTeamOrienteerService`，提供標準 accept／tick／heartbeat／close；root 負責 main／index 的接線及集中 build。

`cedar-team-orienteer-browser.mjs` 已準備給 root 序列執行，尚未由本子代理執行。它驗真 catalog 只開設定零房間、兩瀏覽器同房／唯一預約、去返距離、手機尺寸操作及離房釋放。尚未宣稱完整 Cedar、真手機、VoiceOver、外網真人或免費主機容量通過。
