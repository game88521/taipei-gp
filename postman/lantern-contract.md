# Lantern HTTP 契約

Rex <game88521@gmail.com>

共用：同源 JSON API、Cache-Control:no-store；不使用 URL 查詢傳遞私密憑證。不傳回上游錯誤、Redis 位址或權杖。持久 Redis REST 沿用 KV_REST_API_URL/TOKEN 或 UPSTASH_REDIS_REST_URL/TOKEN；未設定 503 not-configured。上游錯誤 503 unavailable，超時 504 upstream-timeout。所有寫入限制大小與操作頻率。

## /api/cloud（第8項）

POST action:create 建立匿名個人同步帳戶，回傳 accountId(UUID)、256位元 recoveryKey。這是個人持有型憑證，非公開車手 UUID；只有伺服器存雜湊。憑證僅顯示給建立者一次，不進備份、日誌或邀請。

後續 GET/PUT/DELETE 需 X-Sync-Account 與 Authorization:Bearer recoveryKey。GET 傳回 {revision,updatedAt,backup}，初始 revision=0、backup=null。PUT {expectedRevision,operationId(UUID),backup}：只在版本吻合時原子寫入；同operationId同內容重送回原收據，不重複遞增；不同內容409 idempotency-conflict，版本不合409 revision-conflict（僅含目前版本，不覆寫）。完整備份上限3MB（大回放應先本機匯出）；不接受憑證欄位。DELETE {expectedRevision}刪除帳戶，版本不合不刪。錯誤認證401，格式400，過大413，過頻429。

瀏覽器在主動點擊後讀寫，不自動覆蓋本機或雲端；先下載／預覽雲端，再以既有逐類還原流程明確確認。手機與電腦可用同步帳戶代碼連結，離開時清除本頁憑證；玩家可自行選擇此裝置記住。遺失復原金鑰無法代為找回。

## /api/leaderboard（第9項）

既有GET/POST契約向後相容；新增track查詢及board.track支援24圖，預設taipei。每圖以實際GP幾何產生manifest；proof.trackStamp必須吻合該圖，完整軌跡、時間／位置／進度合理性檢查。經典與2026、recordVersion分開。台北舊榜仍唯讀。合理性檢查不是權威防作弊。

## /api/weekly（第12項）

GET ?cup=CODE：取得私人好友盃及依固定UTC週、三站、經典規則、賽道manifest鎖定的榜。週一00:00UTC至下週一截止，已結束唯讀。POST action:create,name 建立邀請碼；action:join,cup,name 加入；需個人同步帳戶認證，最多16位。POST action:submit,cup,track,time,proof,operationId：驗證成員與賽期、圖、固定規則，當週提交後原子保留較佳圈；重送冪等。每站依完成人數排名給25/18/15/12/10/8/6/4/2/1分，未跑0分，總分同分依完成站數、總時間、穩定ID排序。GET回傳清楚截止與官方伺服器時間；不宣稱客戶端離線紀錄可證明實際完成日期。邀請碼為私人存取能力，不是公開配對。

## Orbit 雲端歷史還原點

除目前版本外，原子保存最多4個舊版本，舊版本原始UTF8合計最多6,000,000bytes，超限先刪最舊。每份上傳備份UTF8最多3,000,000bytes。初始空版本不保存。歷史key不含遞迴歷史；刪帳戶同時刪所有歷史。

- `GET /api/cloud`：原格式不變，僅目前版本。
- `GET /api/cloud?history=1`：`{revision,updatedAt,versions:[{revision,updatedAt,bytes,slots,replays}],retention:{previousVersions:4,previousBytes:6000000}}`，最多5列，不含備份內容。
- `GET /api/cloud?revision=N`：單一還原點`{revision,updatedAt,backup}`，不存在／容量輪替回404 `version-not-found`。query互斥且需認證，不接受其他query。
- `PUT /api/cloud {expectedRevision,operationId,restoreRevision}`：與backup互斥，來源須大於0且小於expectedRevision。在原子CAS內讀取仍存在的歷史內容，另存為新版本expectedRevision+1；保留原目前版本。不直接改本機。來源已輪替404、CAS過期409；均不改內容。

同operationId與同payload的24h收據重送不重複遞增／加歷史，即使來源已輪替；不同payload409。上傳與還原共用3s頻率限制及單請求7s總期限。UI先讀列表、選版本、比較本機各類差異，再選既有逐類本機還原預覽；另存雲端需獨立明確勾選。跨帳戶、過期比較、尚未比較都不能觸發還原。

本機證據：orbit-cloud-node與orbit-cloud-browser走真HTTP handler＋有狀態Redis REST command替身，不等於真Redis／Lua或公開平台部署。原collection既有assertions保留，新增history讀取與明確還原請求；秘密變數仍由玩家自行保存，不寫入檔案。
