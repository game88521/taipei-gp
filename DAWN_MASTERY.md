<!-- dawn-final-validation:42c66543e87c -->
> 本機完整回歸：2026-12-11，build `42c66543e87c`，140／140 suites PASS。以下保留各階段原始對照與限制；較早的「完整回歸／套回待驗」描述屬於當時狀態，最新總覽見 [DAWN_PROGRESS.md](./DAWN_PROGRESS.md) 與 [DAWN_VALIDATION.md](./DAWN_VALIDATION.md)。正式Redis、真機、外網及未定位的早期失敗限制仍有效；原案實際套用只認外層交付收據。
<!-- /dawn-final-validation -->

# Dawn：本機角色專精

作者：Rex <game88521@gmail.com>。第九項提供方向手、油煞手、合作派遣各三個課題，只有稱號與徽章，不增加車輛性能、不寫錢包或正式排行榜。

來源：`src/dawn-mastery.ts`、`src/dawn-mastery-ui.ts`、`src/dawn-mastery.css`。固定課題如下：

| 角色 | 第一個課題 | 第二個課題 | 第三個課題 |
| --- | --- | --- | --- |
| 方向手 | 擔任方向手完成120m慢速課程 | 完成160m換手課程與方向路段 | 完成360m完整課程與方向路段 |
| 油煞手 | 擔任油煞手完成120m慢速課程 | 完成160m換手課程與油煞路段 | 完成360m完整課程與油煞路段 |
| 合作派遣 | 本車同場合法送達至少一組 | 本車同場合法送達至少兩組 | 真人合作全四組送達，本人及至少另一車各有送達 |

換手／完整課程會實際交換角色；只有觀察到原課開始、合法第一段、handoff、第二段及真實完成，才為實際執行的兩個角色各判定該課題。完成課程不等於所有課題；取消、模擬失敗、倒退進度或缺少換手觀察都不授予。

資料以 practice／human／mixed-ai 及原 sourceVersion 分類，不能把練習加進真人紀錄。目前方向／油煞的可判定來源是 `cedar-dual-practice-v1`，即本機真人與AI分工；共乘沿用 `cedar-rides-rules-v1`。Cedar 共乘尚無混合AI身份協定，mixed-ai 類別明示「尚未判定」，不猜測或充作真人結果。未支援版本亦不授予。

主入口接線 API：

```ts
const mastery = new DawnMastery({
  storage: localStorage, // 讀取被拒絕時可傳 null，會明示停止保存
  canWrite: () => getSaveWriterState().phase === 'ready',
});
mastery.observeDual(practice.snapshot(), practice);
mastery.observeRides(local.snapshot(), {
  source:'live-local', category:'practice', sessionKey:local, selfSlot:0,
});
mastery.observeRides(client.room, {
  source:'live-server', category:'human', sessionKey:client.room.runId,
  selfSlot:client.self.slot,
});
mountDawnMastery(host, mastery, {
  openDual(lesson, role) { /* 只選擇及顯示原課程面板 */ },
  openRides(category) { /* 只顯示單人／真人共乘入口 */ },
});
// 離開／取消／倒帶入口可明確取消本次觀察；原已授予徽章不重複累加。
mastery.invalidate(practice /* 或 local、server runId */);
```

需由產品真實遊玩流程從 ready／進行中持續觀察，並在結束與還車清掉物件之前送入完成快照。約250ms一次足以觀察原本至少650ms的中立換手；完成時應即刻送入。只送 finished 快照會回「資料不足」，不直接授予。本機快照必須對應實際 authority 物件的版本、course 身份、epoch、角色、進度與當下 phase；server 共乘先通過既有 strict room／state parser，並核對 runId 與本人車位。匿名 replay 的版本與結構不符合 live 入口，不能觸發專精；回放 viewer 無此 observer hook。這是產品通路隔離，不宣稱能防止使用者直接修改本機JavaScript或Storage。

UI 保留三角色可見成長、下一課題、釘選與取消釘選，以及練習／真人／混合AI分類。課題按鈕只呼叫入口 hook，沒有自動開房或自動起跑；不支援的分類停用啟動，真人全隊課題不會在單人場冒算完成。徽章顯示及寫入使用明確角色資料，不改存檔中的車款、金錢或成績。

專用儲存鍵為 `taipei-gp-dawn-mastery-v1`，上限48,000 UTF8 bytes，最多27個分類徽章及64個匿名結果ID。只在有新課題達成或玩家改釘選時保存；相同結果及已得課題不重寫，不累加可刷次數。`parseDawnMastery(raw)` 嚴格驗 schema、已知課題／版本／分類、時間、結果ID、重複資料及容量；舊版、未知格式、損壞或超量原文保持，不以空進度覆蓋。重載可讀回徽章與釘選。此項沒有改 main／save／backup；整包備份 registry 若需納入此鍵，由 root 使用同 parser 接線。

每次寫入必須通過既有 writer 的同步 canWrite 守門，另比對讀取時原文，寫後再讀回確認；storage 事件或 CAS 漂移會永久停止本頁專精寫入，要求重載。quota／不可確認寫入亦停止，避免用舊記憶體重試覆蓋。主程式既有 Web Lock 提供唯一 writer；不支援 Web Locks 時，原文 CAS 仍不能宣稱具有跨程序同時寫入原子性。未知或損壞專精應先保留原文，不提供無提示刪除。

驗證：`node tools/dev-tests/dawn-mastery-node.mjs`，11／11 PASS，最新不可變收據見 `tools/dev-tests/dawn-mastery-*.json`（檔案內列所有來源SHA及 sourceUnchanged）。首份完整收據 `dawn-mastery-1796785968397.json` 保留。

- 六組原 CedarDualPractice 真道路／FreeCar／AI自然課程完成，只有操控輸入：120m行進約119.10m、27.37秒；160m約159.49m、32.3秒；360m約359.53m、64.7秒。沒有寫入車位、比分或 finish。每個 finished 再觀察40次不增加寫入，重載保留。
- 真 CedarRidesLocal 自然共乘四組送達約76.73秒，取得練習的一單／兩單徽章，沒有取得真人全隊徽章。真人三個課題 predicate 由明示 strict 合法結算 fixture 驗證；不宣稱自然外網真人場已完成。
- 取消、rewind、未知版本、假來源、只有 finished、匿名回放、mixed-ai 未知、writer 拒絕、兩context CAS、跨頁事件、舊壞資料、quota、重載及其他主檔／私人席位原文保護均 PASS。三角色UI由真產品函式＋最小DOM驗釘選、焦點、分類與只選入口。

本專責未執行全 build 或瀏覽器。真Safari版面、觸控／手把、VoiceOver、外網真人完整合作與長時間儲存保留未驗證，不能由Node結果推定。全案整合與完整回歸由 root 集中執行；沒有 commit、push、部署、依賴安裝或四核心改動。
