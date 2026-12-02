# Aster 固定十二項完成範圍

作者：Rex <game88521@gmail.com>。2026-12-02。

承接 main `04ddc865d7fcdbc9dc65400d75fe943bc5e49fb6`。本機封版 **5f6bf383b38b**，**84 套完整序列驗證 PASS**；原案套用狀態只以 DCISI/taipei-gp-aster-delivery/result.json 的 APPLIED_BUILD_VERIFIED／verified:true 為準。本輪沒有 commit、push、部署或正式站試玩。

| 編號 | 已實作與驗收範圍 |
| --- | --- |
| 1 | 週期存檔合併為 idle 工作；相同原文省略重複驗證與寫入，明確保存與離頁 flush 保持同步。 |
| 2 | 離線包每輪以 URL／bytes／SHA 去重，讀取及 SHA 合計最多四併發，下輪仍重新查毀損。 |
| 3 | 真 WebGL 中斷後停止操控、保存既有檢查點；重載只導回面板，原席仍受原 15 秒限制。中斷提示會接管既有 modal。 |
| 4 | 站間摘要以 Redis REST 原子 CAS／claim 防舊票；失敗可重試、容量先保留，health 公開完整 Git SHA 與真實持久模式。 |
| 5 | 同機雙人共用 30／60 繪製上限與動態解析度，兩視角統計合併，輸入及固定物理時步保持。 |
| 6 | 城市／競速／多人三主路徑；51 種玩法可搜尋收藏，原 49 種順序保留，新手導向實際駕校與練習設定。 |
| 7 | HUD 用實際 DOM 外框等比例預覽，支援橫直向、visualViewport／縮放、安全區與重疊提示。 |
| 8 | 搶旗 AI 調整路口接近、右側路線及兩級速度；兩級都由真操控自然拿旗返家得分，legacy 操控分支保持。 |
| 9 | 搶旗／據點／配送可顯式開啟 2～3 真人補 AI 至四車，名單與結果標記混合分類，重賽重新補位。 |
| 10 | 全員配套後可提案一至三場模式／天候／巡遊路線，預覽與平票有固定規則，每場仍須重新投票及準備。 |
| 11 | 2 人一車、4 人兩隊的一車雙控；方向／油煞權限分離，有序道路檢查點、180m 換手、放開確認及斷線全房煞停；入房前可直接進單人方向／油煞駕校。 |
| 12 | 1～4 真人合作護送獨立 NPC，NPC 不占玩家席；真道路駕駛、附近護送條件、碰撞安全扣除及匿名軌跡下載。 |

詳見 [效能](./ASTER_PERFORMANCE.md)、[安全恢復與持久站間續局](./ASTER_RECOVERY.md)、[首頁與 HUD](./ASTER_UI.md)、[AI／混合隊戰／派對賽程](./ASTER_MODES.md)、[雙控與護送](./ASTER_GAMES.md)。完整執行結果在 [ASTER_VALIDATION.md](./ASTER_VALIDATION.md)，手機最後依 [ASTER_PHONE_TEST_PLAN.md](./ASTER_PHONE_TEST_PLAN.md) 補驗。

四核心 car／track／rivals／pitlane raw bytes 與 baseline 相同。所有新玩法隔離單人金錢、圈速與進度；新模式只在城市資源就緒且玩家明確確認後建房。原網址與公開多人端點沒有變更。

需要前後端同版；本機完成不代表正式服務已部署。持久續局沿用既有 Redis REST 設定與兩個固定簽章金鑰；無配置時 health 明示 volatile，不會冒充跨重啟持久。已 claim 的摘要僅原程序可重試；claim 至掛載間程序崩潰仍可能消耗該票，請使用更新站間摘要。未保存活車況或跨重載自動復活比賽。

iPhone 17／Safari／VoiceOver、實體飛航／PWA、真 Redis Lua、外網真人與免費主機容量、AI 人工平衡、長時間溫度／耗電尚未驗證。護送本輪為合作版；攻防版尚未實作。匿名 JSON 可下載，未接入原通用回放播放器。
