<!-- dawn-final-validation:42c66543e87c -->
> 本機完整回歸：2026-12-11，build `42c66543e87c`，140／140 suites PASS。以下保留各階段原始對照與限制；較早的「完整回歸／套回待驗」描述屬於當時狀態，最新總覽見 [DAWN_PROGRESS.md](./DAWN_PROGRESS.md) 與 [DAWN_VALIDATION.md](./DAWN_VALIDATION.md)。正式Redis、真機、外網及未定位的早期失敗限制仍有效；原案實際套用只認外層交付收據。
<!-- /dawn-final-validation -->

# Dawn：目標幀率與分階段 CPU 採樣

作者：Rex <game88521@gmail.com>。基準 `355af365ca2ebfa952df4cabd1a74ea5d4416997`。本項不修改物理、輸入頻率、四核心或依賴。

`src/dawn-perf.ts` 的 `dawnFrameBudget()` 為多人自動畫質及 ExpeditionResolution 提供一致的 30／60 目標。60／unlimited 保留原判斷門檻；30 目標以低於 24Hz 的連續慢窗降級、超過 28Hz 的連續快窗恢復。切換目標或離開有效採樣會清除連續視窗，不重設玩家目前的解析度。`src/multiplayer-game.ts`、`src/multiplayer-quality.ts`、`src/summit-splitscreen.ts` 已傳入實際目標，SPLIT_STEP、手把／鍵盤讀取與多人預測仍照原回呼執行。

同模組新增 DawnPhaseCpu，透過 `expeditionPerformance.meter.phaseCpu` 存取。只有明確開始採樣才啟用，停止／重開／達採樣上限會依現有 meter 生命週期停止或重設。固定八種 phase：callback、physics、presentation、stream、hud、network、save、render；每 phase 固定 1,002 桶、最多一百萬筆，不保留逐車、姓名、座標或任意文字標籤。回傳次數、總／平均／最大 CPU 毫秒與 1ms 桶的 p95 上界；超過 1,000ms 的桶以該 phase 最大值保守表示。

整次 callback 包含各 phase；巢狀 phase 亦可能重疊，不能相加當成總耗時。這是同步主執行緒 CPU，不是 GPU、端到端延遲、手機 FPS、溫度或耗電。`PerformanceReport.phaseCpu` 是完整下載的附帶報告；既有 PerformanceSummary、history、備份 parser 與 schema 不變。沒有讀到該 phase 的樣本時，p95／平均為 null，不猜資料。

主入口由 root 接線，必要 API 如下：

```ts
const cpu = expeditionPerformance.meter.phaseCpu;
cpu.startFrame(activeForegroundDriving);
try {
  cpu.measure('physics', () => { /* 原物理迴圈，內容不改 */ });
  cpu.measure('presentation', () => { /* 原 updateVisuals */ });
  cpu.measure('stream', () => { /* 原 cityStream.tick */ });
  cpu.measure('hud', () => { /* 原 tickStats / HUD */ });
  cpu.measure('render', () => { /* 原 renderer / composer */ });
} finally { cpu.finishFrame(); }
// 動畫以外的同步 JSON parse / save task，可在真正執行處明確提供 active：
cpu.measureTask('network', activeForegroundDriving, () => { /* 真 parse */ });
```

`measure()` 在未啟用或未進入有效 frame 時直接執行原工作，不讀取 clock。`measureTask()` 供動畫外同步工作使用；不能把排程 autosave 的 request 成本當作之後真正寫入的成本。既有 save 分階段 stats 仍可單獨對照。多人已採整個 scene.frame 的 presentation CPU；同機雙人已採 physics／render／HUD。原始 renderer.info 的兩 view 合計與 renderCpu 指標保持。

Node 驗證：`node tools/dev-tests/dawn-perf-node.mjs`，5／5 PASS；最新收據 `tools/dev-tests/dawn-perf-1796800522652.json`。修前兩來源經 `dawn-baseline-source.mjs` 固定讀355af365ca2ebfa952df4cabd1a74ea5d4416997的Git blob與raw SHA，交付後不依賴原案workingtree未修改。穩定 30Hz 回呼／30 目標的真修前與修後來源對照：原解析度會到 0.65，新版保持 1；原 quality 會到 economy，新版保持 standard。另驗真正超預算降級、達標回升、60／120Hz、unlimited、目標切換、背景視窗重設、有界計數、例外仍傳遞及舊 strict summary parser 相容。這些是受控間隔，不是實測 FPS。

原 `aster-perf-split-node.mjs` 擷取真 frame 的 renderer fixture 沒有 `expeditionPerformance.meter`，整合時需補實際 DawnPhaseCpu／meter fixture，保留原物理、輸入、view、projection 與 HUD 斷言；不能用忽略例外或放寬數字處理新增相依。

本專責未執行全 build、瀏覽器、固定三基準或真機場次，由主代理集中驗證。iPhone17／Safari／PWA 的 30 分鐘場次、GPU、熱電及外網延遲仍未驗證。不 commit、push 或部署。
