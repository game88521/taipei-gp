<!-- dawn-final-validation:42c66543e87c -->
> 本機完整回歸：2026-12-11，build `42c66543e87c`，140／140 suites PASS。以下保留各階段原始對照與限制；較早的「完整回歸／套回待驗」描述屬於當時狀態，最新總覽見 [DAWN_PROGRESS.md](./DAWN_PROGRESS.md) 與 [DAWN_VALIDATION.md](./DAWN_VALIDATION.md)。正式Redis、真機、外網及未定位的早期失敗限制仍有效；原案實際套用只認外層交付收據。
<!-- /dawn-final-validation -->

# Dawn：跨服務合作式預算與發送背壓

作者：Rex <game88521@gmail.com>。基準 `355af365ca2ebfa952df4cabd1a74ea5d4416997`。不修改四核心、依賴、正式環境或私密設定。

`server/index.mjs` 改以單一 60Hz DawnRuntimeScheduler 協調十五個服務（原十二個與本輪躲藏／機關／車球），合作配送與救援仍保持 30Hz 呼叫間隔；heartbeat 仍為五秒。每輪共享預設 6ms／300 個固定步的合作式預算。服務順序在耗盡預算後延續至下一個未服務入口，各服務房間透過 dawnRooms 輪轉。未被執行的服務仍保持到期，不先推動 simAt。`autoTick:false` 不建立 timer，也不因建構 scheduler 就啟用 managed 行為；直接使用原服務的 standalone 回歸保留原語意。

到期排程累積 `nextAt` 小數餘額，只有實際完成該服務tick後加一個原間隔；budget拒絕仍保持到期。長stall後每服務每turn最多執行一次，由服務原固定步繼續處理simAt及原比賽期限，沒有改步長或直接跳動模擬時鐘。沒有房間與client的空服務不累積callback積欠，重新啟用仍保持原頻率。這修正整數Date.now及約16ms callback與16.667／33.333ms間隔組合造成的頻率折半。

來源：新增 `server/dawn-runtime-budget.mjs`；GP 原 `runCedarFairSlice` 保留，其剩餘步數／牆鐘受共用預算限制；其餘原本的 fixed-step callback 以 dawnStep 包住完整 simAt 遞增與 simulate。領航、NG4 等繼承路徑也接入。城市競速及團隊定向由 root 在各自期限修正中接入同 helper。沒有切割單步、改步長、補造分數或將預算不足造成的積欠歸零。

這是合作式預算，不能中斷單個物理步、序列化或服務維護 callback。一次不可分割工作可能越過 6ms，largestStep／elapsed／overrun 會如實記錄，下一輪先讓其他服務。不是硬即時或整個 Node 程序所有活動的 6ms 保證；message handler、GC、IO、TLS 等也不能由它切割。已有安全停頓界線維持；managed 配送／救援超過一秒會明確中止未完成任務，避免默默丟棄積欠繼續結算。

managed 模式的原期限仍不延長：dawnDrained 只允許在原期限之前所有完整到期固定步排空後裁決，超出期限的動作不計入。root 另處理城市競速及團隊定向的同類順序。單獨執行的舊服務保留歷史回歸行為。

發送來源：新增 `server/dawn-send.mjs`。所有原生 WS send 最終都由 dawnSendRaw 檢查 `bufferedAmount + 本包 UTF8 bytes`，超出各原有門檻先關閉，不將包入列；剛好等於門檻可送。保持原各服務 192KiB／256KiB／512KiB／1MiB 門檻，不把 UTF-16 字元數當成 bytes。已有 prepareOrbitMessage 的不可變 wire 可直接重用；Nexus 的相同廣播亦只先序列化一份再發給各席。原 Aster 靜動快照、版本協商、strict parser 與 GP 公平排程不移除。

health 新增 `dawn.runtime` 與 `dawn.transport`。runtime 包含每服務 runs／deferred／房數／最大 simDebt，以及當輪步數、耗時、單步最大與 overrun；不包含房碼、玩家或憑證。transport 每服務只有累計 sent／UTF8 bytes／背壓關閉／send error／最高排隊 bytes，以及最近最多六百個 payload 的 p95。bytes 不含 WS framing、TLS、重傳，不冒充實際線路頻寬。原 AtlasRuntime CPU、event loop、RSS、heap、各服務 tick 摘要保留，增加 PerformanceObserver 的 GC 累計與最近最多六百次摘要；close 會關閉 observer。

Node 受控驗證：`node tools/dev-tests/dawn-network-node.mjs`，十二服務階段曾 **8／8 PASS**，收據 `tools/dev-tests/dawn-network-1796785126148.json`：

- 十一個實際 send 入口與真 355af36 before 對照。舊 GP、Nexus、城市競速、social、Cedar 護送／定向／共乘會將跨門檻包送出；新版全部拒絕。原本已檢查本包 bytes 的救援／拉力／任務／Aster 保持拒絕。剛好門檻及另一健康 socket 仍正常。
- 中文 payload 17 個 UTF-16 字元、29 UTF8 bytes；另驗一萬六千字元 Unicode 回放塊、已關閉 socket、send 例外與六百筆統計上限。
- 三服務、各三房共 108 個受控工作步以每輪 6ms 分三十六輪完成，無跳步或遺失；單步 8ms 如實記錄 2ms overrun，下一服務先執行。零 CPU 成本工作仍受三百步上限限制。
- 真 RoomService／Car 兩房及 Nexus／FreeCar 一房同時積欠 500ms，以每步 2ms 的受控 CPU clock 分二十五輪排空，逐車逐欄等同直接排空對照；沒有替換 Car／FreeCar，也沒有傳送車輛。
- 30Hz 間隔、standalone 順序、期限尚未排空守門、GC 摘要、正常 index autoTick:false 的 social create→welcome 與十二服務 close 均 PASS。transport 為明示 FakeSocket，沒有真 WS。

保留兩份初期 FAIL：`dawn-network-1796784902402.json` 當時 root 兩個 send 尚未整合，另有測試誤把 Nexus accept 的 undefined 回傳當 client；`dawn-network-1796784991361.json` 的 GP 對照只跑一個原 Cedar slice，尚未排空。後者修正為排空對照，沒有放寬產品姿態斷言。先前七例 PASS `dawn-network-1796785006138.json` 也保留。

另一代理執行舊 Cedar recovery 時記錄 13 PASS／1 FAIL，收據 `cedar-recovery-1796784749808.json`，city-social 真 WS 只等到 hello、未在三秒收到 welcome。後續本項 FakeSocket 正常 factory PASS 不能取代該案或宣稱根因已解；需 root 在來源凍結後序列重跑定位，保持原斷言。

加入三個新服務後，第一次partial仍用舊計數12，該案如實FAIL；現在改為15並逐一核對完整服務名稱，原autoTick:false、welcome、send及清理斷言保持。修訂後實跑 **8／8 PASS**，新收據 `tools/dev-tests/dawn-network-1796800504778.json`。

最終新增cadence與stall／budget／空服務回歸後，`dawn-network-node.mjs` **10／10 PASS**，收據 `tools/dev-tests/dawn-network-1796800919844.json`。六秒375次callback，固定16ms與整數抖動兩組的60Hz服務均360次、30Hz均180次；原八案全部保留通過。修前同案60Hz僅188次／30Hz125次，FAIL收據 `dawn-network-1796800778154.json`。中間以跳過missed deadline的版本在抖動案仍只有354次，FAIL收據 `dawn-network-1796800848181.json` 也保留，最後採逐次累積且不吞餘額。這是受控時間對照，實際短場容量仍需以修後版本重新量測。

`dawn-network-node.mjs` 與 `dawn-perf-node.mjs` 的修前來源已改用 `dawn-baseline-source.mjs`：固定完整Git SHA `355af365ca2ebfa952df4cabd1a74ea5d4416997`，`git show`唯讀取blob，13個入口raw SHA逐檔核對外層baseline收據。一般來源及JSON依賴均讀該版本；兩個ignored生成檔不在Git，第一次改造因此如實FAIL，保留於 `dawn-validation-1796799934284-4d3954b2`。現在僅白名單允許 `server/physics.mjs` 與 `server/summit-city-physics.mjs` 使用獨立核對原案/work完全相同的raw SHA（分別 `83e8719214c953924093ccc989c398320290b9db50f319ac459ccc3bef45ffbc`、`007c8e6c23989f4326c49e3f25d282df7988e205cabd41b3433944292150187f`），每次執行重驗，收據明記 `builtBundleProvenance.gitBlob:false`，不冒稱Git blob或把其他可變workingtree來源當before。不checkout、不改Git設定。

新增 `node tools/dev-tests/dawn-capacity-node.mjs` 為實際本機容量曲線，使用真loopback WebSocket、正式server factory與預設auto scheduler，只有公開create／join／ready／start與操控輸入，不傳pose、分數或finish，不私改時鐘、phase或步進排程器。每級先完成真倒數及放開準備，再量六秒：

| 級別 | GP房 | Coop房 | Ball房 | 真WS連線 |
| --- | ---: | ---: | ---: | ---: |
| small | 1 | 1 | 1 | 6 |
| medium | 2 | 1 | 1 | 8 |
| larger | 3 | 2 | 2 | 14 |

每席以50ms timer設定名義20Hz真控制，實際送包數與時間另存，不能把timer設定當實測頻率。GP採既有觀察式賽道駕駛，Coop真FreeCar油門／方向，Ball依權威快照導出方向／油煞。每級保存實際量測時長、event-loop p95／max、RSS起迄及峰值、CPU／GC、排程slice／deferred／overrun與每服務simDebt採樣峰值，及各服務input送出到收到累積ack的p50／p95／max和覆蓋率；另核對自然位移、15服務、零協定錯誤與清理。GP／Coop的ack代表已套用控制，Ball目前ack代表server已收，因此不把Ball延遲稱物理套用或畫面延遲。快照可能合併ack，不宣稱每包各自執行；視窗末尚未ack的包單列，不虛填。

首次容量partial為small／larger通過、medium因host仍拿join前revision就送input而FAIL，保留於 `dawn-validation-1796799934284-4d3954b2`；修正測試為每席預設停止controls，兩席都收到完整兩人及相同runId／revision才啟用，沒有吞錯、清錯或放寬server guard。測試修正後、產品cadence修正前串行實跑 **3／3 PASS**，不可變收據 `tools/dev-tests/dawn-capacity-1796800562931.json`，各視窗6006.6／6010.8／6005.8ms，0協定錯誤、來源與腳本未變、完整清理。下表是cadence修前曲線，僅作原始對照，不能當作修後產品的容量驗收；最終140套runner需重測：

| WS連線 | event-loop p95／max ms | RSS峰值 MB | GP／Coop／Ball ack p95 ms | 視窗overrun／deferred |
| ---: | ---: | ---: | --- | ---: |
| 6 | 18.32／46.92 | 356.1 | 66.74／129.26／100.71 | 1／0 |
| 8 | 18.94／21.91 | 207.6 | 68.04／138.91／95.86 | 0／0 |
| 14 | 19.71／20.99 | 215.5 | 68.13／140.80／96.18 | 0／0 |

14連線下GP／Coop／Ball sampled simDebt峰值32.65／62.01／32.32ms，末端13.63／32.69／15.30ms；尚未ack的包各12／12／4筆，保留於報告，不當零延遲。6連線級有一次overrun，並未抹除；該程序最大lifetime overrun4.67ms。記憶體不隨級別單調，首級GC15次／61.68ms，後兩級11次／6.17ms與16次／13.53ms，不能據此推算可承載房數。

負載器與server在同一Node程序，RSS／CPU／event loop包含兩者；三個六秒視窗不是持續過載測試、Render容量、免費主機承諾、外網RTT或手機FPS。原收據如實保存14連線六秒內GP／Ball各197、Coop125次的缺陷，促成上述nextAt修正；最終實際頻率及容量以修後完整runner收據為準。完整build、固定三基準、完整回歸及browser由root序列驗證；外網真人、長場與真機熱電仍另驗，不commit、push或部署。
