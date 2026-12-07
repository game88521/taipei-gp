# Cedar UI 主程式整合點

第 2 項無需 main 修改；第 6／7 項以下由 root 整合，這份文件不是已套用聲明。

## 第 6 項

現有 `asterGames=mountAsterGames({...})` options 加入：

```ts
registerHud: element=>expeditionHud.register({id:'mission',label:'合作角色／任務',element}),
```

`mission`、`practice`、`battle` 各有固定保存位置；新模式可使用後兩個 ID 避免重複註冊。

## 第 7 項

1. 引入 `mountCedarAsterReplay` 自 `./cedar-lazy-aster-replay`；它只建立匯入按鈕及 lazy loader，明確匯入／觀看後才請求 Three 播放器 chunk。
2. 在 `frontierCityReplay` 旁宣告 `let cedarAsterReplay:ReturnType<typeof mountCedarAsterReplay>|undefined`。在 `frontierCityReplay` 掛載後，以相同 scene／host 掛載新播放器。
3. options 介面為 `scene,host,canOpen,prepare,begin,end,notify`。`canOpen/prepare` 沿用舊城市回放互斥與取消保護。`begin(source)` 沿用保存 weather/camera/mode、release input、paused、隱藏 menu/HUD/map、停音效；已驗地圖的回放固定 day。`end()` 還原保存狀態並顯示選單。舊檔 `source.canUseCity=false` 不呼叫 prepare，也不建立城市軌跡，顯示不透明的事件頁；不能把它當已驗地圖。
4. Aster options 新增 `openReplay: value=>cedarAsterReplay?.open(value)??Promise.resolve(false)`。結果按鈕會先取得並驗證記錄，成功後明確離房／關面板，再呼叫；取得失敗不離房。上次記錄留本頁供重試或下載。
5. 在 `expeditionOwned/expeditionBusy/canEnterExpedition`、其他城市／房間互斥、切換玩法取消入口加入新播放器的 `active/busy/opened`。開始其他模式時呼叫 `cedarAsterReplay?.stop()`。
6. frame 中：`const cedarReplayDraw=cedarAsterReplay?.frame(dt)??false`；若已取樣而本輪 `!drawFrame`，呼叫 invalidate 保留下輪繪圖。只有 `cedarAsterReplay?.active` 時才將其非空 camera 複製給主 camera，並同步 sky/mountains。`active` 表示地圖已驗證的3D回放，`opened` 還包含 legacy 事件頁。
7. 參照舊城市回放的 render gate，在 `active && !cedarReplayDraw` 且沒有天候 transient 時略過實際 render；day 回放不跑 tickCycle。閱讀／resize 等會改畫面時呼叫 invalidate。效能 mode 可標 `aster-replay`。

新後端 hello 以 `cedarReplayVersion:'cedar-aster-replay-v1'` 公告；新 `replay-envelope`／`cedar-replay-part` 與舊 `replay`／`replay-part` 分開，舊 parser 不變。server 本地 cityStamp、course 與 raw record 組 envelope；總長最多2,400,000字元、每塊最多16,000字元。UI不把舊檔補上目前 stamp。

root 需集中執行 tsc／build／本機 browser／三基準。角色視覺、真尺寸幾何、五車跟車、事件定位及停止後按需繪圖均需實際畫面驗收；Node模型通過不替代這些項目。
