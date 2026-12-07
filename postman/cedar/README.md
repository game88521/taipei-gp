# Cedar 本機 Redis REST 模擬

這組工具用明示 JS 狀態模型支援 Cedar 驗證；沒有執行真 Redis Lua、讀取金鑰、存取正式服務或部署。既有 v1 CAS／claim 和新 prepare／mount／renew／consume 都透過真 loopback HTTP 傳送 raw command array，回傳 `{result}`。

主要可重用入口：`tools/dev-tests/cedar-recovery-http-fixture.mjs`。

驗證腳本把正常 HTTP 請求期限與故障注入分開：正常 3000ms，僅指定的 prepare／consume 故障窗口用 250ms，並在 fixture 成功提交後延遲 1000ms 回應。每次故障另外斷言 raw client 確為 504/upstream-timeout、fixture 已提交，正常請求不得出現 504。早期把所有請求設成 50ms，曾讓正常首筆 publish 在 59ms 被誤判；同筆 fixture 已回 200/ok 且寫入。修正只調整測試時限隔離，產品程式未改，原斷言保留並加強。

```js
const fixture = createCedarFixture({now: 1_000_000});
const url = await fixture.start();
fixture.advance(31_000);
fixture.mode('timeout-after-consume');
// fixture.rows: Map<key, {value: decodedJson, expiresAt: modelClockMs}>
// fixture.ttl(key): 剩餘毫秒，沒有該 key 時為 -2。
// fixture.trace: 真 HTTP 命令、結果與提交後延遲紀錄。
await fixture.close();
```

`now` 可傳入毫秒值或函式；`advance()` 另外加上位移並清理到期 key。Cedar 的模型時間與呼叫端 `monotonicNow` 應分別控制。模式包含 `normal`、`html`、`fail-renew`、`timeout-after-prepare`、`timeout-after-consume`；後兩項在成功提交後延遲 250ms，單次生效，再自動回到 normal。其他模式持續至明確切換。未知端點／未建模 EVAL 回 501。

直接驗證：

```powershell
node postman/cedar/verify-fixture.mjs
```

2026-12-04 結果為 7／7 PASS、24 次 loopback 請求，涵蓋原到期日、成功 renew、換 owner／epoch、legacy owner 隔離、prepare／consume 已提交但回應逾時、renew／HTML 失敗、started 不再接手及票據到期。這是呼叫端在模型下的證據，不能換算成 Redis 供應商驗證。

可選 Postman 本機模擬（CLI 1.74.0，無雲端歷史）：

```powershell
postman simulation run postman/simulations/cedar-recovery/cedar-recovery.sim.yaml --port auto --output ndjson --no-history
# 依 listening event 的實際 port，另開終端：
node postman/cedar/verify-simulation.mjs http://127.0.0.1:<port>/cedar
```

2026-12-04 實際跑通，讀取過 request events，六個依賴命令確認：publish、prepare、mount、提交後 consume 逾時、同 fence 重試及另一 owner 被拒。`/__fixture-control` 是 mock 的本機控制入口，可 inspect／advance／mode；它不屬於真供應商 API。此 adapter 會載入 repo 內 fixture，僅供本機使用，不能 push／deploy 成雲端 mock。Postman 會攔截 adapter 及其內層 HTTP，因此 log 可能同時看到轉送與依賴請求；以 fixture.trace 計依賴命令。

模擬使用明確的本機 URL，因為原生 fetch 呼叫端不依賴代理設定。未搜尋外部 mock：此 Lua 是應用程式自行定義的合約，且本機 CLI 不支援技能提到的 status 命令。來源、已驗證假設及未知範圍保存在 `postman/simulations/cedar-recovery/cedar-recovery.context.yaml`。不要提交執行時的 NDJSON log，也不要在其中放真金鑰或票據。

2026-12-04 時限修正前的失敗 log 保留在 `tools/dev-tests/cedar-fixture-timeout-before-20261204-134014-attempt-3.log`。修正後 Postman 重跑的 request log 與結果在 `tools/dev-tests/cedar-postman-timeout-fix-20261204.ndjson` 及 `cedar-postman-timeout-fix-20261204-result.json`；它們是本機驗證產物，不屬於要發布的 mock 原始碼。
