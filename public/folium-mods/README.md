# folium-mods — vendored Folium 社區模組本體

每個模組一個目錄，原封不動 vendor 自其來源 repo（不改模組檔；
相容 shim 全在宿主層 `public/js/modules/folium-host.js`）：

```
folium-mods/<mod-id>/
  mod.json      模組清單（原檔）
  client.mjs    模組入口（原檔，含其相對 import 的檔案，如 stage.mjs、vendor/）
  LICENSE       模組授權（原檔）
  README.md     模組說明（原檔，若有）
```

波1 已接通宿主、待 vendor 的代表模組（來源與 commit 見
`docs/folium-host.md` 與 folium-host.js 的 MOD_CATALOG）：

- `lizi-imessage-504/`（已發送，MIT，woshi32s）
- `lizi-669-sent-ios26/`（已發送 · iOS 26，AGPL-3.0，furry-maimai-fork）
- `vinyl-disc/`（黑膠唱片，MIT，Zhangyx0824）

模組檔按需動態載入，不進 service worker precache 清單。
模組是可信程式碼、非沙箱（與 Folia 相同）：只 vendor 已授權
確認且審閱過的模組，授權與出處同步登記在 repo 根目錄 NOTICE。
