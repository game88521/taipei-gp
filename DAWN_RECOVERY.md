<!-- dawn-final-validation:42c66543e87c -->
> 本機完整回歸：2026-12-11，build `42c66543e87c`，140／140 suites PASS。以下保留各階段原始對照與限制；較早的「完整回歸／套回待驗」描述屬於當時狀態，最新總覽見 [DAWN_PROGRESS.md](./DAWN_PROGRESS.md) 與 [DAWN_VALIDATION.md](./DAWN_VALIDATION.md)。正式Redis、真機、外網及未定位的早期失敗限制仍有效；原案實際套用只認外層交付收據。
<!-- /dawn-final-validation -->

# Dawn 第 1 項：持久站間續局落地驗收

作者：Rex <game88521@gmail.com>。基準 main `355af365ca2ebfa952df4cabd1a74ea5d4416997`。

**本機真 Redis Lua 已驗證；供應商 REST 與 Render 私密配置仍 pending。** 本項沿用 Cedar 的有限 lease／epoch fencing／原票 TTL，沒有重新實作 ledger，沒有保存活車況，也沒有把未驗證的平台配置標成已啟用。

## 實作與本機結果

新增 `server/dawn-recovery-verification.mjs`、`server/dawn-recovery-probe.mjs` 與 `postman/dawn/verify-private-test-redis.mjs`，提供安全的離線配置檢查及顯式隔離端點驗收。細節與可重跑命令見 `postman/dawn/README.md`。本輪沒有改 `server/index.mjs`、既有 ledger／Cedar lease 原碼、main/shared、HANDOFF 或四核心 raw bytes；兩份既有 ledger／lease 檔及四核心均對原案逐檔 raw 相同。

環境原本無 redis-server／redis-cli／Docker，WSL 僅有入口而未安裝子系統。經正常網路核准，僅在工作區 `DCISI/dawn-local-tools` 下載可攜引擎，沒有安裝全域程式、服務或 WSL。

| 驗收 | 結果 | 證據界線 |
| --- | --- | --- |
| `dawn-recovery-redis-node.mjs` | 6／6 主案例 PASS，內含 8／8 原 Lua 場景，151 次真 loopback HTTP | 真 Redis 8.12.2 + RESP／REST bridge + 正式 application callers |
| 四類票：party／cup／championship／series | PASS | 實際執行 TIME、KEEPTTL、PTTL 與兩 key EVAL |
| prepare 後／mount 後程序死亡 | PASS | 三個真 Node 程序，epoch 1→2→3；同時僅一 owner |
| prepare／consume 已提交但 HTTP 逾時 | PASS | 真 Redis 先提交，bridge 才延遲回應；同 owner／fence 重試冪等 |
| renew HTTP 503 | PASS | 原房 fail closed，期限後新 owner／fence 可恢復 |
| Redis AOF 重啟 | PASS | 兩次真引擎重啟保留 latest／epoch／started 與原期限；started 不復活 |
| `dawn-recovery-guards-node.mjs` | 10／10 PASS | 假設定注入，沒有讀真環境；白名單腳本／key、短 TTL、cleanup、redaction 與配置防護 |
| 原 `cedar-recovery-node.mjs` | **13 PASS／1 FAIL** | 保留原斷言與失敗收據，不能記成全 PASS |

真引擎收據：`tools/dev-tests/dawn-recovery-redis-result.json`，不可變當輪目錄 `tools/dev-tests/dawn-recovery-evidence-1796784644570-cbdc3086/report.json`。此獨立 suite 不 import `server/index.mjs`。執行的 Cedar Lua SHA256 為 `5c4583e111f1a9f77a6378bf77a7272070817780d637bad832d3865800d4d01d`。收據保存引擎版本、來源／binary hash、Lua hash、各案例與限縮後 HTTP trace；沒有 secret、正式票或私席憑證。

原 Cedar suite 收據為 `tools/dev-tests/cedar-recovery-1796784749808.json`。失敗是第 13 案「正常 index 預設 Cedar：真 WS 來源房租約防分裂，全部離席等待 lease 後可由另一 app 還原同站間」：3 秒內只收到 hello，未收到 welcome；第 14 案 Series 真 WS 仍 PASS。執行期間另一工作正在修改 index，且原 suite 沒有執行前後 source audit，**無法判斷是否由來源變動引起，也不能稱為已證明的 baseline 偶發問題**。已通知 root／perf，待 server 凍結後由 root 序列重跑與定位；本輪沒有放寬斷言或改既有測試。

本機真引擎與 guard 首次 PASS 後另做小幅輸出硬化：trace 只接受固定狀態字串；私密 runner 明確區分外部 provider PASS、loopback PASS 及 Render 未驗證。未追加重跑 index suite，最後來源雜湊另存 `postman/dawn/tool-source-sha256.json`，供 root 凍結後核對及重跑。

## 引擎來源與雜湊

來源為社群維護的 Windows Cygwin Redis build，**不是 Redis 官方 Windows 套件或供應商認證**：

- 公開 repository／release：`https://github.com/redis-windows/redis-windows/releases/tag/8.12.2`
- 資產：`Redis-8.12.2-Windows-x64-cygwin.zip`，16,815,287 bytes，無 Service 版。
- GitHub release asset 提供的 SHA256 digest：`964c49e2798e28d72cf5cc52e044f607d3c84f17278365005512307a3130e70d`；下載檔已核對一致，解壓前檢查相對路徑。
- 實際 redis-server.exe SHA256：`ca3fa1e13c666a223654121b842802eb229c666b11b71da1d4807de465438ec1`。
- 實際 `--version`：`Redis server v=8.12.2 sha=f6a76381:0 malloc=libc bits=64 build=cd645266d1407a03`。

上述 archive digest 由同一上游 GitHub release 提供，沒有獨立第三方簽章稽核。下載過程僅存取公開 release metadata／binary；功能測試只連 loopback。引擎綁定 127.0.0.1、有限記憶體、使用本次獨立 AOF，測試結束清自己的 key、關閉 bridge 及所擁有引擎，不碰其他 Redis 或程序。

## 外部仍缺的步驟

1. 帳號持有人選用已存在的免費／隔離非生產 Redis REST，於私密執行環境配對測試 URL／token，不貼回對話；本輪沒有可用 Redis／Render 管理連線，也沒有建立任何資源。
2. 在該私密環境執行 `node postman/dawn/verify-private-test-redis.mjs --check`，確認離線布林檢查，再於確認隔離後執行 `--verify-test`。這才會驗真供應商 REST 的原 Lua／時間／TTL／多 key 契約。工具的 namespace 不加共用 Redis hash tag，避免掩蓋供應商多 key EVAL 的實際跨 slot 限制。
3. 保留兩個既有簽章金鑰，由既有管理流程私密設定 Render Redis aliases，協調停止不理解 Cedar lease 的舊程序後切換；後續部署另依授權。核完整 gitCommit／Cedar 能力與實際 persistent 模式，不能以 signing=true 或本機 PASS 代替平台啟用。

目前沒有操作上述外部步驟，所以**不宣稱正式持久續局已啟用**。本輪沒有讀 dotenv／正式 token、連正式網站／生產 Redis、安裝系統服務、commit、push 或部署。未跑全 build／瀏覽器，交 root 集中驗收。
