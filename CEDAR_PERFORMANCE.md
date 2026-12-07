# Cedar 效能驗證範圍

作者：Rex <game88521@gmail.com>。

改動保留原物理與輸入頻率，只減少呈現配置、隱藏畫面工作、可選工具首載及重複網路序列化。before 來源固定為 Git 07f58cc437c163a6c6adc41b4aff78d1d51fdb78；沒有把目前工作檔改名後當作修前版。獨立參考建置重現原功能 build 5f6bf383b38b，未複製環境秘密或安裝依賴。

交通呈現以每個 Traffic instance 重用矩陣、四元數、向量、色彩與計數器；隱藏時只保留原視覺朝向插值，不上傳 instance buffers。自由駕駛音效重用附近車流陣列及聲音物件；Aster 導航依 runId 保留 path／ys／view，只更新下一點。新玩法路線依版本、計畫或目標快取。沒有跳過物理、任務或碰撞更新。

早期對照收據列於 tools/dev-tests/cedar-driving-perf-node-*：120次日夜／方向燈／坡道／摔車呈現的所有矩陣、顏色、數量與 agent 狀態相同；Matrix4 建構360→3、Quaternion240→2、Vector3 720→6、Color360→3。暖機後不再建這些 Three 暫存物件，隱藏100次沒有 instance 上傳。360次音效回呼的所有聲音參數相同，使用到的不同聲音物件4113→46。

另以實際 traffic.render、真 Three API、相同25台車姿態序列，在獨立 Node/V8 程序採樣50,000回呼。這是呈現工作負載，沒有推進物理或使用 GPU。一次早期採樣配置約346.95MB→198.56MB、減少42.8%；GC84→47次，GC時間23.38→17.05ms。每回呼 CPU 約0.0147→0.0150ms，這一筆沒有顯示 CPU 下降；採樣有統計誤差與 profiler 成本，不能據此保證遊戲 FPS。完整 fresh run 會重新採樣，以最終 cedar-allocation-node 收據為準。

六個可選呈現工具從首載與 SW 核心預快取移出：城市播放器、效能面板、照片／成績卡、賽曆編輯、遙測畫圖及速度圖。TT 捕捉、存檔 writer、頁面 lease、還原保護保持必要啟動路徑。Native file chooser 在第一次點擊同步開啟；本機瀏覽器已驗證 chunk 失敗重試、取消與晚回應不自動開啟。

初期完整功能靜態 JS 圖對照1774623→1734604 bytes（減少40019、2.26%），逐檔 gzip 估計604665→586587 bytes。這是當次所有功能的淨變化，後續導航與入口整合會再量；最終以 cedar-bundle-node 收據為準。不是實際網路壓縮、解析時間或選單延遲測量，也不隱藏新增功能帶來的成本。

多人端資料與公平追趕詳見 CEDAR_NETWORK.md。真機有效繪製率、p95、長幀、繪圖提交 CPU、GPU、溫度與電量分開記錄；iPhone 17／Safari 的30分鐘場次尚待最後實測，依 CEDAR_PHONE_TEST_PLAN.md 執行。不在正式站開房驗效能。


## 最終 fresh 本機收據（build f74a41b20e62）

完整119套中的當版startup原樣本／逐資源與版本guard見 `tools/dev-tests/cedar-validation-1796373981091-fda7b60d` 內的 `cedar-startup-browser` 結果。以下只列三筆樣本中位數的描述性比較；wire bytes與body bytes分開，Task含Script，不相加。

| 指標 | 固定歷史reference | 本次current | 差值 |
| --- | --- | --- | --- |
| 首載JS wire bytes | 625998.000 | 611593.000 | -14405.000 |
| 首載JS body bytes | 1774623.000 | 1737654.000 | -36969.000 |
| ready毫秒 | 11288.300 | 2643.900 | -8644.400 |
| 主target Script毫秒 | 2162.965 | 45.082 | -2117.883 |
| 主target Task毫秒 | 9110.126 | 2147.577 | -6962.549 |

此表不把同Chrome程序的暖機影響歸因為產品提速；不能據此宣稱冷啟動或手機FPS改善。最終allocation原始收據同在本次完整run的 `cedar-allocation-node` 複本中，不能以較早單次GC／CPU採樣值代替。其他細節及歷史量測限制保留如上。
