# Dawn：真正 Redis 與私密測試端點驗收

本輪的 Node runner 執行現有 Aster／Cedar 原始 Lua；沒有用 JavaScript 模型代替 EVAL，也沒有執行新的 Postman CLI simulation。既有 Cedar Postman 模型與歷史證據完整保留。完整實際結果與限制見 `DAWN_RECOVERY.md`。

本機重跑：

```powershell
node tools/dev-tests/dawn-recovery-guards-node.mjs
node tools/dev-tests/dawn-recovery-redis-node.mjs
```

後者預設使用工作區 `../dawn-local-tools/redis-8.12.2/engine/Redis-8.12.2-Windows-x64-cygwin/redis-server.exe`；另一已存在的真 Redis executable 可作第一個位置參數。它不會下載引擎、安裝服務、登入、讀 dotenv 或連外網。實際 TCP Redis 及 REST bridge 都只監聽 `127.0.0.1`，測試資料與 AOF 位於當輪 evidence 目錄。

既有帳號持有人準備好**隔離非生產 Redis REST**後，才在私密終端由私密環境注入以下變數名稱；不要把值寫進命令歷史、收據、截圖、Git 或對話：

- `DAWN_REDIS_TEST_REST_URL`
- `DAWN_REDIS_TEST_REST_TOKEN`
- `DAWN_REDIS_TEST_ACK` 必須為 `isolated-nonproduction`

工具不載入 `.env`。既有 `MERIDIAN_CHECKPOINT_SECRET`／`SERIES_RESUME_SECRET` 及正式 Redis aliases 保持；`--check` 僅回傳存在／格式布林，不輸出值或 secret hash。先離線檢查：

```powershell
node postman/dawn/verify-private-test-redis.mjs --check
```

帳號持有人確認目標是隔離測試資料庫後，才執行真正寫入驗收：

```powershell
node postman/dawn/verify-private-test-redis.mjs --verify-test
```

此命令會跑 `server/dawn-recovery-probe.mjs` 保存的八個斷言場景，走正式 `createStore` HTTP caller 與原 Lua，包括四種票、租約唯一 owner／到期接管、epoch fencing、started 拒絕、generation CAS 與原 TTL 到期。只有指向外部私密測試端點且全部成功，輸出才會標 `providerVerified:true`；仍不代表 Render 設定或部署已驗證。

防護由 `server/dawn-recovery-verification.mjs` 執行：只接受兩份已提交 Lua、只轉譯本次產生的 lineage、唯一 `taipei-gp:dawn:recovery:<random-run>:` prefix、最多 64 個 key／256 個命令、每票最長 15 秒。cleanup 僅 DEL 自己精確列出的 key，再逐一 PTTL 確認不存在；不使用 SCAN／KEYS／FLUSH／CONFIG。收到其他腳本、任意 key 或過長 TTL 會在發 HTTP 前拒絕。輸出只保留白名單狀態，不包含 URL／token／Lua arguments／回應本文。

工具會拒絕與本程序可見 `KV_REST_API_*`／`UPSTASH_REDIS_REST_*` 相同 origin 或 token 的目標。若那些正式 aliases 未提供，工具無法自行判斷未知 URL 是否屬於生產環境，因此 `ACK` 必須來自帳號持有人的隔離確認；不能把 `ACK` 當作平台稽核證據。

本輪沒有提供可操作 Redis／Render 的管理 connector，也沒有登入、讀取私密配置或執行上述外部命令；供應商相容性與 Render 持久模式維持 **pending**。不要請使用者把秘密貼回來。平台切換仍沿用 Cedar 的停舊程序／核新版本流程，不能與不理解 Cedar lease 的舊 server 混跑；本工具沒有部署權限或部署副作用。
