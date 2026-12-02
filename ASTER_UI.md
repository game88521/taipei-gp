# Aster 固定項 6、7

作者：Rex <game88521@gmail.com>

此分工只修改隔離工作副本，沒有修改原案、四核心、Git、線上服務或安裝套件。

## 6 首頁與實作引導

- `mountAtlasPlatform` 直接掛載城市／競速／多人三路徑。每次均由正式 `ATLAS_MODES` 推導，沒有另一份玩法目錄；原 49 項以及後續新增項均可出現。未知的 solo 項預設城市，online／coop／local 自動歸多人。
- 搜尋、收藏、最近、人數與時間仍走原實作。搜尋或切原分類會取消路徑過濾，收藏不會被先前路徑藏住。原快捷按鈕保留原 ID、事件及連結，收在「原始快捷入口」內。
- 每張卡附 `/?mode=<id>` 選擇連結；只定位該卡，不起跑、不建房。既有 `setup`／social／workshop 深連結流程保持。
- 首次引導是可略過、可重開的內嵌區塊。按「練習煞停／轉向」先等原城市載入與原入口的 capture 清理，再真實按既有 `school-open-brake/slalom`，進入原 `DrivingSchool` 與原輸入系統。通過目標讀原駕校紀錄；引導不偽造獎牌或完成。
- 老玩家 `tutDone:true` 預設收起引導；略過只保存在 sessionStorage，可用按鈕重開，不更動主進度／備份格式。
- 首頁及賽後可直接開原 `tt-practice` 設定，仍須玩家按原「開始獨立練習」。賽後也可回競速選項選下一場。原賽季下一站及再比一次按鈕保持原房規。
- 首頁舊連線文案同步為 1～4 人、24 圖、AI 補位。首頁／收藏／結果新按鈕使用同一套靜態 inline SVG；卡片 token CSS 實際套用到首頁、多人房、城市房、任務與結果。

### Root 必要 main hooks

原分工未修改 `main.ts`；root 後續授權後，已僅在最後唯一的 `mountAtlasPlatform({...})` 呼叫整合下方 hooks，其餘 root 的存檔／效能／恢復變更保持。這些 hook 只開設定，沒有呼叫 `startPractice`、`beginCountdown` 或建房。

```ts
mountAtlasPlatform({
  flush: writeSave,
  parseMain: parseSaveFile,
  beginRestore: beginStorageRestore,
  openCityChallenges: requestCityChallenges,
  schoolProgress: () => ({
    brake: !!save.horizonCity?.school.brake,
    slalom: !!save.horizonCity?.school.slalom,
  }),
  openPractice: () => {
    if (!practiceUi) return false;
    if (state === 'replay') endReplay();
    if (state === 'results') $('btn-menu').click();
    if (menu.classList.contains('hidden')) return false;
    menuTab(practiceUi.panel.closest<HTMLElement>('[data-pane]')?.dataset.pane ?? 'records');
    for (let e: HTMLElement | null = practiceUi.panel; e; e = e.parentElement) {
      if (e instanceof HTMLDetailsElement) e.open = true;
    }
    practiceUi.panel.tabIndex = -1;
    practiceUi.panel.scrollIntoView({ block: 'start' });
    practiceUi.panel.focus({ preventScroll: true });
    return true;
  },
});
```

## 7 HUD 真比例預覽

- 編輯器量測原 HUD DOM 的實際外框，隱藏的 HUD 只在同步量測期間以 hidden visibility 暫時恢復 display，立即在 finally 還原原 style；不 clone 元件、不呼叫原控制、不複製 ID 或註冊原按鈕事件。
- 原尺寸的 frame scene 以單一 CSS scale 顯示，元件框保持實際寬高。拖曳、方向鍵、Shift＋方向鍵、44px 選單與滑桿共用同一位置；預覽和套用都使用 `clampHudPosition` 與實際元件尺寸。
- 可見 viewport、pinch zoom 的尺寸／offset、橫直轉換及 resize 都會重算；編輯對話框配合 visualViewport 的可見範圍。閱讀字級引起的真元件 ResizeObserver 也會重算。
- 手機／桌機／單人／多人仍讀原 v1 key 和格式。原位重置真正清空該 profile，並預覽原版外框；取消不保存。跨 profile resize 保留本次未存草稿，按儲存一起保存；原壞資料或跨頁衝突不覆寫。
- 中央道路視野是建議保留區，重疊以外框交集判定；文字清楚列出 HUD/HUD 與目前操作區重疊，不只靠顏色。操作區只畫無事件外框，不複製踏板。原 HUD 內容會隨玩法長大，提示沒有宣稱行駛中必遮擋。

## 驗證界線

已執行 `node tools/dev-tests/aster-ui-node.mjs`：7 PASS／0 FAIL（catalog、深連結、原收藏、幾何、原 HUD prefs 與 TypeScript 語法解析）。結果另有帶時間戳的不可變檔案，沒有刪除歷史 FAIL。

`tools/dev-tests/aster-ui-browser.mjs` 已通過 `node --check`，尚未執行。需 root 完成上述 hooks 與完整建置後，在本機 4317 與專用 CDP 上序列執行；腳本用既有 Frontier harness 啟動僅 loopback 的 4320。涵蓋真 catalog／收藏、跳過重開、實際原駕校、原路段練習設定、四尺寸、visualViewport zoom、HUD 真 DOM 外框與儲存後落點。測試的元件重疊是明示的版面 fixture，沒有改玩法、位置、成績或原駕校完成狀態。

完整 tsc／Vite build、三基準、browser、iPhone 17／Safari／VoiceOver、人工 UX 理解與行駛中清晰度仍待 root 集中驗證。此檔的 Node PASS 不代替那些驗證，也不表示真手機已驗。

## 後續：9／10 真 UI 驗證稿與 mixed helper 修正

root 授權後新增 `tools/dev-tests/aster-party-mixed-browser.mjs`，使用兩個獨立 Chrome contexts 的真 DOM 與 loopback WS；建立、加入、準備、開始、重賽、三場路線／天候提案、投票、預覽、切換全部由 trusted CDP 輸入觸發。沒有 WireClient 代投票。三場為北城巡遊雨天、自由巡航夜間、城市五站巡遊晴天，逐場必須重新投票與準備，不自動起跑。

此 browser 稿只執行過 `node --check`，沒有啟動 browser／server。為聚焦站間 UI，混合搶旗與首場巡遊結束明確使用權威 `socialService.finish` fixture；自然 AI 駕駛與得分另由 root 的 `aster-ai-mixed-node` 驗證，不將 fixture 宣稱自然完成。第二場巡航使用原「結束這段自由巡航」UI 結算。

直接修正獨立 `aster-mixed-ui.ts` 兩個 DOM bug：勾選後即時啟用難度，以及 enter 流程先 busy 鎖定控制、後讀 options 時不可遺失已選 mixed 設定。`options()` 依合法模式、勾選與課題互斥判定，disabled 僅控制 UI。未改 client／social-ui／其他 main 區域。新增 `aster-mixed-ui-node.mjs` 驗證事件與 busy 意圖：3 PASS／0 FAIL。首次執行的 DOM stub 漏實作 `setAttribute`，尚未進入產品斷言即 bootstrap 失敗；原失敗保留在 `tools/dev-tests/aster-mixed-ui-node-initial-fail.json`。最小 DOM stub 不代替真瀏覽器驗證。


## 中央封版驗收（2026-12-02）

本文件前述專責階段之待 build／browser 狀態是歷史紀錄。中央封版 5f6bf383b38b，84 套完整序列驗證通過，含雙控／護送真 DOM 與場景、站間保存／恢復、真 context loss／重載及兩 viewport 繪製。詳見 [ASTER_VALIDATION.md](./ASTER_VALIDATION.md)。手機／真 Redis／外網限制仍保留；本輪未 commit、push 或部署。
