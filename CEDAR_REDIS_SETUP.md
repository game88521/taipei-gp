# Cedar Redis 私密配置與真引擎驗收

作者：Rex <game88521@gmail.com>。

程式已支援持久 REST ledger 與有租約／fencing 的站間恢復，實際演算法與限制見 CEDAR_RECOVERY.md。這份設定流程不代表控制台已設定，也不代表本機 JavaScript 替身執行過真 Redis Lua。本輪沒有可代操作 Render／Redis 的管理連線，既有 Redis 狀態仍待確認。

先找既有 Redis REST 配置，不重建或更換有效金鑰。在 Render 的對戰服務 Environment 設定一組伺服器變數：UPSTASH_REDIS_REST_URL／UPSTASH_REDIS_REST_TOKEN，或既有 KV_REST_API_URL／KV_REST_API_TOKEN 別名。URL 是 Redis REST HTTPS 端點；token 僅留在平台私密欄位，不放進 VITE_ 變數、程式庫、截圖、測試收據或對話。MERIDIAN_CHECKPOINT_SECRET 與 SERIES_RESUME_SECRET 兩個既有固定值保持。

若沒有現有 Redis，需由帳號持有人在供應商控制台選擇當時可用的免費／$0 REST Redis 方案；本輪不建立付費資源，也沒有宣稱供應商未來免費額度固定不變。帳號操作完成前，其餘本機功能與測試可獨立完成。之後發布仍需另行授權，不能以設定文件代替部署成功。

真引擎測試使用隔離的測試資料庫／namespace 與隨機 lineage，保留正式票據；驗 Lua 語法、Redis TIME、TTL、不延長原期限、generation、同owner冪等、epoch fence、claim後／mount後程序中斷與started拒接管。讀取環境值但不輸出秘密。測試／回歸完成後清理該輪測試 key，不清空資料庫。

實際公開 health 應如實顯示 persistent，而不是僅有 signing=true；未設定仍是 volatile。只讀公開 health 可核對部署能力，正式站不開房試玩。真 Redis、控制台設定、公開部署與本機替身是各自的驗收項，尚未驗的項目在最終交接維持待驗。
