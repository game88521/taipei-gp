# Cedar：站間恢復租約與 fencing

作者：Rex <game88521@gmail.com>。

本輪只保存原有的簽章站間摘要。沒有保存活車況、輸入、session token，也不會在程序重啟後復活已開始的比賽。

## 協定與相容性

- 原有 MC1／Series 票據格式、HMAC、最新 generation CAS、原席私證明、全服務／全 manager 容量預留保持。
- 原 Aster lineage key 繼續作最新票據權威；新 `taipei-gp:cedar:checkpoint:<family>:<lineage>` 保存恢復狀態。Cedar Lua 在同一交易核對兩個 key 的 id／generation。保留原票期限，renew 不重新發七天票。
- 正常 `createMultiplayerServer()` 以同一既有 REST store 預設建立 Cedar recovery。沒有 REST 配置仍明示 volatile。歷史測試明確注入的 v1 ledger 保留原同步／舊協定相容；新驗證另走正常 factory 的真 HTTP／WS Cedar 路徑。
- Cedar prepare 會在原 Aster key 寫入保留 TTL 的 Cedar owner 標記，阻止舊 v1 claim 忽略新租約。已被舊程序 claim 的票仍拒絕；不能將舊程序的永久 claim 推測成可接管。發布必須協調停止舊 server，不能混跑不理解 Cedar 的舊版與新版服務。

## 狀態機

`prepared → mounted → started`。

Redis `TIME` 管租約時鐘；預設 lease 30 秒、在線房每 5 秒續約。所有 mount／renew／consume 都核對 owner、遞增 epoch、最新票據與未到期租約。不同 owner 只有在站間 lease 到期後才能 prepare；takeover 一定遞增 epoch，舊 epoch 不能再掛載、續租或開賽。

本機 deadline 從 HTTP request **送出之前**的單調時間算起，另扣 1 秒安全界線，不從 response 回來才開始。GC／event-loop 停頓後，receive 與 tick 都先檢查期限；未進房的 join／resume 也先檢查其目標房。房間 phase setter 另外拒絕未 consume 的 countdown／racing／running。

1. 來源發票房也取得並持有 mounted lease，防止來源仍活著時另一程序分裂成第二房。
2. restore 先作既有全域與服務容量預留，再 prepare、建立受保護的 RAM 房、mount 確認，最後才 welcome。mount 等待期間 tick 略過該房，不能駕駛或提早 welcome。
3. prepare 後／掛載前、或 mounted 後／welcome 前程序死亡：票仍是站間狀態，其他程序等剩餘 lease 到期後以更高 epoch 重建相同摘要。需要重新取得原席連線與準備。
4. 最後一位真人離席就不再續租；既有短斷線保留期內可在原程序恢復。正常銷毀／關機停止 timer，但不樂觀釋放遠端 lease；接替者等待剩餘 lease。預設 30 秒可涵蓋既有 10／15 秒原席保留期。
5. GP `start`、好友盃 `cup-start`、城市派對 `start` 在原本的 host／phase／revision／ready 檢查全部成功後，先 consume，再重新檢查並改 phase。started 紀錄保留到票原 TTL；即使 lease 到期、程序死亡，也不能再把這張票當站間恢復。

## 不確定 HTTP 結果

- prepare 已提交但回應逾時：不建立／不回傳房間；同 owner 可確認同一 epoch。其他 owner 仍須等待 lease。
- renew 失敗、HTML／503、逾時或回應太遲：舊房立即 fail closed，移除服務房間與 global live handle、清輸入、斷開舊連線，不退回 RAM 假成功。過期或失敗的舊 lease 物件不能復活。
- consume 已提交但回應逾時：房仍停在站間、所有一般操作與 tick 暫停；同 owner／epoch 可在最多 60 秒內明確重試 consume 取得冪等確認，逾限關閉停住的房間。若遠端其實尚未 consume 且 lease 已過期，就拒絕；若已 started，只有同 owner／epoch 能確認，其他程序永遠不能恢復該票。
- consume 成功後連線／ready 又變動：後續重新檢查仍可能拒絕開始，但票維持 consumed。這是保守停止，不以不確定結果回滾成可跨程序復活的站間票。
- 發布下一 generation 前停止舊 timer 並等在途 renew 完成，避免新 CAS 使舊 renew 誤刪來源房。發布不確定期間最多保留 60 秒，只允許原房明確重試 export；一般操作與 tick 停止。確認新 generation 的新 lease 後才換綁房間；無法確認至上限就 fail closed，不延長舊租約或票 TTL。程序若在尚未交付新票的發布期間死亡，仍不保證找回未曾交付的候選票；這與本輪已交付站間票的 claim 崩潰恢復不同。

## 本機驗證與範圍

入口：`node tools/dev-tests/cedar-recovery-node.mjs`。

驗證使用既有 REST client、實際 loopback HTTP、實際 WebSocket 與三個真正 Node 子程序。`cedar-recovery-http-fixture.mjs` 是逐項模型化兩份 committed Lua 合約的 **JavaScript stand-in**，具體故障為 prepare／consume 提交後才延遲 HTTP 回應，以及 renew 503。來源、trace 與未知保存在每次 `cedar-recovery-<timestamp>.json` 及 Postman Cedar context。

已覆蓋有限接管／epoch、來源房防分裂、最後真人離席、實際 timer 續約、舊 owner fail closed、global handle 清除、mount 等待、consume 回應遺失、原 TTL／舊 generation、正常 factory 的城市派對與 Series 路徑。歷史 Aster checkpoint 測試另行執行，沒有放寬其斷言。

**真 Redis Lua 語法／供應商行為目前仍 pending。** 本機沒有 Redis server／Docker／WSL Linux。HTTP 模型的通過不能代替 Redis Lua 或正式配置驗證，沒有正式站試玩、遠端開房、部署或讀印秘密。

## Render 最小私密設定步驟

1. 在既有 Render `taipei-gp` 服務的 Environment，使用同一 Redis REST 供應商的一組既有設定：`KV_REST_API_URL`＋`KV_REST_API_TOKEN`，或 `UPSTASH_REDIS_REST_URL`＋`UPSTASH_REDIS_REST_TOKEN`。選一組完整配對，不混搭，也不把值貼進 issue／終端輸出／文件。
2. 保留既有 `MERIDIAN_CHECKPOINT_SECRET`（64 個小寫 hex）及 `SERIES_RESUME_SECRET`（32～4096 bytes），不重新產生，不更換 `ALLOWED_ORIGINS`。本功能不要求新增付費服務。
3. 發布前先用隔離測試 Redis／唯一測試 key prefix，對匯出的 `CHECKPOINT_ATOMIC` 與 `CEDAR_CHECKPOINT_ATOMIC` 跑真 `EVAL`。兩個 KEYS 都必須是測試 prefix，不能指向正式 `taipei-gp:aster:*` 或 `taipei-gp:cedar:checkpoint:*`。核對 TIME、KEEPTTL、PTTL、epoch、consume 冪等及並行 claim，並讓測試 key 自行短 TTL 到期。
4. 真 Lua 驗證與本機發行驗證完成後，再依另行授權的手動發布流程部署；控制台目前沒有 agent 連線。公開 health 應顯示完整同版 SHA、`checkpointPersistence.mode=redis-rest`、雙 signing／雙 restartContinuation，以及 `cedarRecovery.version=cedar-station-lease-v1`。這些只是公開宣告配置，仍不代表真恢復操作已驗。

原案、Aster frozen、共享 dependencies、四個核心物理來源與 HANDOFF 本子任務均未修改。整輪 build／完整回歸由 root 最後統一執行。
