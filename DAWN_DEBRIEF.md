<!-- dawn-final-validation:42c66543e87c -->
> 本機完整回歸：2026-12-11，build `42c66543e87c`，140／140 suites PASS。以下保留各階段原始對照與限制；較早的「完整回歸／套回待驗」描述屬於當時狀態，最新總覽見 [DAWN_PROGRESS.md](./DAWN_PROGRESS.md) 與 [DAWN_VALIDATION.md](./DAWN_VALIDATION.md)。正式Redis、真機、外網及未定位的早期失敗限制仍有效；原案實際套用只認外層交付收據。
<!-- /dawn-final-validation -->

# Dawn 第8項：賽後中心與跨場復盤

作者：Rex <game88521@gmail.com>。

結果頁有「本場報告與跨場比較」及統一JSON匯入入口。中心與重型parser按意圖懶載，可取消後重試。匯入只預覽；GP需另按保存，回放需另按播放。播放前先關閉中心並還焦點，再交既有viewer。

GP使用既有 `RaceAnalysis` 逐圈觀察及 `AuroraStrategySession.report()`；只讀已產生資料，不推進物理或亂數。報告顯示圈速、胎段、濕地／安全車／進出站／部分／無效／採樣缺口、已觀察換胎與獨立策略預估差。未記錄彎角位置、煞車遙測或碰撞肇責。策略的賽道、指紋、規則及圈數必須相同，否則排除。

比較條件與長版本指紋預設收在可展開的「比較條件與版本」。中心grid與卡片允許收縮，表格只在自己的區塊橫捲；browser另檢三種尺寸、條件區展開與收合時覆蓋層scrollWidth及卡片左右界，不能只以documentWidth代替。

`conditionStatus` 必須是 `stable`、`changed` 或 `unknown`。主程式在GP開始記錄條件；變更標記維持至結算，續賽缺少起始證據為未確認。跨場比較要求兩場都穩定，且賽道、指紋、物理係數識別、規則、難度、圈數與輔助全部相同；依同暱稱與指定同胎種，只平均完整有效乾地、非安全車、非進出站且無採樣缺口的圈。結果是觀察值，不作因果解釋。

本機key為 `taipei-gp-dawn-gp-reports-v1`，嚴格schema v1、最多五場，整包上限1,200,000個字元與UTF-8 bytes。`parseDawnGpReport`／`parseDawnGpData` 拒未知欄位、版本、非有限值、重複ID及不一致圈資料，回傳clone。包含車手暱稱，不含房碼、席位憑證或錢包。

`DawnGpArchive` 受既有writer狀態保護，原文CAS並核對寫後readback。五場滿額不自動覆蓋：先下載或選一場，再確認替換；取消保持原文。替換包含選取報告的expected內容，刪除需二次確認。損壞、未知格式、跨分頁漂移保持原文並停止本頁寫回，可下載原始文字；quota或容量錯誤保留舊資料，仍可明確刪除後重試。備份整合由主流程納入52類，舊50／48類相容由整合測試核對。

統一匯入先辨型，再呼叫對應的既有strict parser，不會依序嘗試播放器。全域8MiB，GP／Cedar／車球依類型有較小上限：

| 資料 | 呈現與限制 |
| --- | --- |
| Dawn GP單場／清單 | 本中心逐場預覽與明確保存；不整包取代本機庫 |
| 城市匿名回放 | 原城市parser核城市識別，再交原viewer |
| Cedar Aster envelope | 核目前cityStamp，再交雙控／護送viewer |
| 舊Aster v1 | 既有viewer事件或中性軌跡，不套用目前城市地圖 |
| CedarEscort v1 | course.map不是cityStamp，只提供事件及回合結果，不作3D或肇責推定 |
| CedarRides v1 | 只檢視匿名需求結算，不重建3D，不授予專精 |
| DawnBall v1 | 固定map/id、中心、方向、64×96尺寸與路徑全核對；明確播放才開既有暫停viewer，無建房或WS |
| 多人賽道回放 | 原strict parser後交原多人頁回放庫；same-tab sessionStorage最多五分鐘，一次take先移除，仍不自動入庫或播放 |

產品來源：`src/dawn-debrief.ts`、`dawn-debrief-import.ts`、`dawn-debrief-ui.ts`、`dawn-debrief-lazy.ts`、`dawn-debrief.css`；跨頁轉交為 `src/dawn-replay-transfer.ts`。GP正式成績、錢包、專精及原回放庫均分離。

驗證：`node tools/dev-tests/dawn-debrief-node.mjs` 首次 **8 PASS／0 FAIL**，不可變收據 `tools/dev-tests/dawn-debrief-1796798066280.json`。含嚴格schema與clone、真策略session、六類不可比圈、逐條context隔離、五場CAS／quota恢復、九個格式路由、錯地圖拒絕、五分鐘一次轉交及真UI DOM明確意圖與焦點。City與MP由正式recorder產生；GP、護送、車球為明示合法協定／呈現fixture，不作自然完賽證據。

`tools/dev-tests/dawn-debrief-browser.mjs` 交主流程在凍結後build上序列執行，覆蓋冷載取消、預覽零保存／播放、五場明確替換、同胎比較、錯地圖、護送事件頁、尺寸可達性、鍵盤與焦點，以及明確開啟原車球viewer的零WS／錢包隔離。第4案另明示建立「GP結果遮罩可見」的純DOM fixture，再核對播放後結果遮罩隱藏、真state為free、車球scene與隔離場景可見；未改比賽狀態、pose或完賽。此交付時browser尚未執行；結果以最終runner收據為準。完整build及三固定基準由主代理統一驗證，不能以Node或DOM結果代替。Safari、VoiceOver、實機與外網真人未驗證。
