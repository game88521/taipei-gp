作者：Rex <game88521@gmail.com>。2026-12-04。

啟動量測使用固定三個新 browser context、停用 HTTP cache、略過 service worker，記錄 ready 時間、主 target 的 ScriptDuration／TaskDuration，以及 readiness 前開始的 JavaScript wire／body bytes。它是桌面 Chrome 描述性比較，不代表手機、GPU、獨立 parser／worker CPU 或 FPS；三筆樣本不作顯著性或百分位推論，V8 跨 context 的 codecache 狀態也未獨立驗證。

`tools/dev-tests/cedar-startup-reference.json` 保留原始三筆控制樣本及方法，不重新 capture、不覆寫。其完整 raw SHA256 固定為 `530e44a2a406d55f3d30fe798c6985f74bca6fb80d0ab39da7c883cc928fc426`；同一份 bytes 另存在原 capture evidence 的 `reference-control.json`。JSON 內的 samples 自雜湊只作額外一致性檢查，獨立完整檔案錨點由 wrapper 固定，不能藉更改樣本後重算 JSON 自述值通過。

原量測程式完整 bytes 保存在 `tools/dev-tests/cedar-startup-measurement-v1.mjs`，raw SHA256 為 `9b1c0dc8fe275d796a868204361b5b9684194126501751da2abc7bf56a96f087`，與控制檔的 `capture.scriptSha256` 完全相同。其 METHOD、公式、readiness 邊界和既有 dependency equality 均保留；這避免加入新的 wrapper 邏輯時反而破壞 capture script equality。

正常入口仍為 `node tools/dev-tests/cedar-startup-browser.mjs`。薄 wrapper 依序核對控制檔完整 SHA、原 measurement SHA，再從本機 CDP 9338 比較 `Browser`、`Protocol-Version`、`V8-Version`、`WebKit-Version` 四欄，全部相同才 import 原量測。量測回傳後也再次核對其所記錄的 Chrome 版本。每個 browser process 都會變動的 debugger URL 不作版本條件。

成功與失敗都產生 fresh `cedar-startup-browser-result.json`，在唯一的 wrapper evidence 目錄保留 `report.json`。完整 guard 證據位於 `startupControlVerification`，包括獨立 anchor、measurement 身份、版本 expected／actual、執行階段及來源變動檢查。原量測的結果另以 `measurement-report.json` 原 bytes 保存，原量測 evidence 不覆寫。正常入口不接受 capture 或覆寫參數；未通過 guard 時不啟動量測。

完整驗證 runner 的 before／final test SHA map 同時涵蓋 wrapper、measurement 模組與唯一測試 JSON；交付工具要求控制 JSON raw SHA 與 fresh run 一致並封入 payload。完整產品驗證及真瀏覽器執行結果仍以最新中央 runner 的不可變收據為準，這份說明不代替一次成功執行。
