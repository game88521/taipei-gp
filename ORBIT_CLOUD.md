# Orbit 雲端歷史還原點

Rex <game88521@gmail.com>

本輪第 9 項沿用個人同步帳戶與既有 Redis REST 設定，不新增帳戶、秘密設定或背景上傳。所有操作由玩家主動點擊，帳戶金鑰不進版本列表、備份、邀請或測試報告。

每份上傳備份以 UTF8 3,000,000 bytes 為限。除目前版本外，最多保存 4 個舊版本，舊版本原始資料合計不超過 6,000,000 bytes；先移除最舊，因此大型備份可能只保留更少版本。初始空版本不保存。刪除帳戶會同時刪除全部歷史。

玩家先讀取目前版本，再讀取還原點列表、選版本、比較每類進度與容量。可開啟既有逐類本機還原預覽；仍需明確確認才套用。另一個獨立勾選與按鈕可把舊內容另存為新的雲端版本：版本號繼續增加，原目前版本依上限保留，本機不變。選取其他歷史版本、切帳戶或重新讀取後，先前預覽失效。

API 契約在 `postman/lantern-contract.md`、OpenAPI 與既有 collection 同步維護。預設 `GET /api/cloud` 向後相容；`?history=1` 只回有限 metadata，`?revision=N` 只回一份內容。PUT 的 `backup` 與 `restoreRevision` 互斥。來源過期 404、版本衝突 409，均不覆寫。上傳與還原共用 CAS、3 秒頻率限制、24 小時冪等收據、每請求總期限。

還原先讀出精確歷史原文，Lua 在同一原子操作驗證它仍被保留，才保存前一版本、輪替與寫入。重送先核對收據，再檢查 CAS／來源，因此回應逾時後，即使來源已輪替，仍能取得原收據。備份不透過 Redis cjson 重新編碼，以保留空陣列及數值；Lua 只編碼小型收據。

本機還原在取得鎖、journal 與回放交換等非同步階段後均重新檢查來源有效性；失效沿既有回復機制處理。已完成的本機提交與事後切帳戶分開呈現，不宣稱已完成的寫入仍可取消。

驗證工具：`orbit-cloud-node.mjs`、`orbit-cloud-postman.mjs`、`orbit-cloud-browser.mjs`。分項覆蓋有限版本／UTF8 容量、精確內容、跨帳隔離、CAS、來源輪替、逾時重送、刪除、journal／回放寫入期間失效與回復。瀏覽器以同源 iframe 真 storage 事件及明示的 sw.js 等待閘驗證帳戶切換競態；還原前後主進度保持，沒有晚到的舊預覽。Postman CLI 用既有三個新請求與 assertions，`--no-report-events`，沒有登入或發布 workspace。

本機 API 使用實際 HTTP 處理程式與有狀態 Redis REST 命令替身，沒有執行真 Redis Lua。桌面 Chrome 尺寸模擬不代表 iPhone 17 Safari／VoiceOver、公開 Vercel Functions、真資料庫或正式部署。最終完整驗證與 build 請以 HANDOFF 的本輪收據為準。
