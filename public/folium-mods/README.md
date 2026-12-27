# folium-mods — vendored Folium 社區模組本體

每個模組一個目錄，原封不動 vendor 自 folium-compound 已審查副本
（與索引登記 source repo/path/commit 一致，不改模組檔；相容 shim
全在宿主層 `public/js/modules/folium-host.js`）：

```
folium-mods/<mod-id>/
  mod.json        模組清單（原檔）
  client.mjs      模組入口（原檔，含其相對 import 檔案與必要資產）
  LICENSE         模組授權（原檔；visualizer-motionlab 以 README 的 MIT 聲明為據）
  folium.sig.json 市場簽名（原檔）
```

波2（2026-12-27）共 95 個模組 / 96 種樣式（波光與動感波光同源
共用 wave-light），約 69.6 MB、619 檔。preview 圖、build 原始碼、
tests/docs 與 main 入口不搬。逐模組作者/來源/commit/授權登記在
repo 根目錄 NOTICE；未搬清單與原因見 docs/folium-host.md。

模組檔按需動態載入，不進 service worker precache 清單。
模組是可信程式碼、非沙箱（與 Folia 相同）：只 vendor 已授權
確認的模組。
