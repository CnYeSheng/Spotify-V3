# Folium 模組樣式授權盤點（99 種 folia-mod）

盤點日期：2026-12-27。對象：`public/js/modules/lyric-styles.js` 中 origin 為
`folia-mod` 的 99 種樣式（119 總數扣 Folia 內建 19 與經典列表 1）。
方法：只讀文字、不執行任何外部程式碼。

## 市場機制（查證結果）

- Folium 模組市場網站 https://folium-compound.cielaniska.top 與 Folia 內建市場共用同一份目錄；
  Folia 主程序讀市場站的 `catalog.json`（`electron/modSystem/market.cjs`，origin 寫在
  `electron/modSystem/foliumShared.json` 的 `market.origin`），下載包只接受市場站 `/downloads/`
  下的位址並驗 SHA-256 與 Folium 簽名（正式/先行測試兩渠道）。
- 索引 repo 是 https://github.com/chthollyphile/folium-compound ：社群模組經 issue 提交
  （填模組 id、公開原始碼 repo、tag/commit、模組目錄、分類、權限說明、授權），CI 取回該 commit、
  審查後把檔案複製進 repo 並簽名登記。登記表：`community.json`（171 個社群模組：來源 repo、
  目錄、commit、分類、維護者）、`index.json`（179 個已簽名模組：名稱、作者、版本、渠道、路徑）、
  `awesome.json`（外部登記：音源/插件等不收進 repo 的作品，含 license 欄）。
  本次盤點即以這三份索引對照（2026-12-27 快照：歌詞動畫分類 100 個）。
- 模組格式：目錄內 `mod.json`（id/name/version/author/description/client 入口/preview）+
  `client.mjs` 以 `folium.registries.visualizers.register` 註冊歌詞動畫；規範見 folia-major
  `mods/README.md` 與 `docs/folium/contributing.md`。授權不在索引欄位內（awesome 除外），
  須逐一查來源 repo 的 LICENSE/README，本表即逐來源查證結果。
- 名稱對照注意：市場原文多為簡體，本專案以繁體記錄；「波光」與「動感波光」對應同一模組
  wave-light（描述即左右同心圓波紋＋超大水印詞），「淨屏」與「空白」對應同一模組 blank
  （描述明載「不渲染任何歌詞元素……（淨屏）」），「流動字幕」系列對應 lyrics-motion
  簡單配置版/完全自定義兩版，「已發送」對應 LIZI 本人 MIT 的 lizi-imessage-504，
  「已發送 · iOS 26」則是 lizi-mods 搬運版 lizi-669。「阿虞」不在簽名市場，
  是 Awesome-Folia 外部登記（immersive-playback-page）。

## 分類口徑

- **可直接移植**：授權允許且與本專案 AGPL-3.0 相容（AGPL/GPL/MIT 等），附證據。
- **不可移植**：授權明文限制用途（僅限 Folia）或原版授權範圍未涵蓋本專案，維持原創，絕不複製。
- **查不到**：市場索引無對應模組/原始碼，對不上就標查不到，不硬湊。

## 盤點數字

可直接移植 **31** 種／不可移植 **67** 種／查不到 **1** 種（共 99）。

不可移植的 67 種 = LIZI 搬運版 64 種（lizi-mods：橋接層 AGPL，但原版形態授權僅限
做成 Folia 模組公開上架，上游授權本身矛盾未明）＋流動字幕 3 種（Folia-only 自訂授權，
明文禁止其他專案複用）。這兩組若日後取得作者明確同意（woshi32s／Il-Kikkinu+NaLuna），
可再評估移植；在此之前維持現行原創實作。

更新（2026-12-27，LIZI 原版移植第 1 批）：使用者提供原版 repo
woshi32s/liziair，其 README 明確聲明 AGPL-3.0（badge＋「开源协议」
章節），以此為授權依據分 8 批移植 64 種 LIZI 形態（矛盾處：無
LICENSE 檔、package.json 寫 MIT、免責聲明寫非營利學習，見 NOTICE）。
第 1 批 8 種中已移植 **6** 種（代碼雨/靜雪/餘燼/星際歌詞/粒子歌詞/
CSS 立方體），彈簧詩行與已發送·iOS 26 因原版舞台檔為 0 byte 空檔
維持原創。現況數字：可直接移植 31 種（已移植 28 種）＋LIZI 原版
已移植 6 種／不可移植或未移植 **61** 種（LIZI 剩 58 種含 2 種空檔
＋流動字幕 3 種）／查不到 1 種（共 99）。

更新（2026-12-27，LIZI 原版移植第 2 批）：電蝕刻痕 067／霜花結晶
083／生物螢光 099／鈷藍網格 305／積木字牆 510／重字 514／
琉璃幻境 519／雷暴雲砧 542 共 **8** 種全數移植（舞台檔皆非空；
514/519/542 內嵌 Three.js 不搬）。現況數字：可直接移植 31 種
（已移植 28 種）＋LIZI 原版已移植 14 種／不可移植或未移植
**53** 種（LIZI 剩 50 種含 2 種空檔＋流動字幕 3 種）／查不到
1 種（共 99）。

更新（2026-12-27，LIZI 原版移植第 3 批）：來源優先社區模組
furry-maimai-fork/lizi-mods（commit 6d6768c，逐模組 LICENSE
AGPL-3.0）——煙雨江南 552／落日公路 559／波普網點 561／體素
街機 563 有模組本體（lizi-552-rainpavilion／lizi-559-highway／
lizi-561-popart／lizi-563-arcade）；98 磁帶記憶 558／暗房顯影
564／重工電鋸火花 568／血月鴉群 570 社區樹無模組本體，改用
上游 woshi32s/liziair（66f66c0，README AGPL-3.0 聲明、無
LICENSE、package.json MIT 矛盾）。8 種全數移植、無空檔跳過、
內嵌 Three.js 不搬、舊原創主舞台/預覽/keyframes 直接刪除。
現況數字：可直接移植 31 種（已移植 28 種）＋LIZI 原版已移植
22 種／不可移植或未移植 **45** 種（LIZI 剩 42 種含 2 種空檔
＋流動字幕 3 種）／查不到 1 種（共 99）。

更新（2026-12-27，LIZI 原版移植第 4 批）：來源優先社區模組
furry-maimai-fork/lizi-mods（commit 6d6768c，逐模組 LICENSE
AGPL-3.0）——隧道遠光 582／黑色電影 604／非歐傳送門 614／
水底教室 617 有模組本體（lizi-582-tunnel／lizi-604-noir／
lizi-614-portal／lizi-617-underwater；614/617 上游舞台檔為
空檔、以社區模組 stage.mjs 內嵌原版 HTML 為準）；空間玻璃
視窗 581／建築工程藍圖 584 社區樹無模組本體，改用上游
woshi32s/liziair（66f66c0，README AGPL-3.0 聲明、無
LICENSE、package.json MIT 矛盾）。末班地鐵 618／煙花 620
上游舞台檔 0 byte 空檔且社區樹無模組本體，維持原創不編造。
移植 6 種內嵌 Three.js 不搬、舊原創主舞台/預覽/keyframes
直接刪除。現況數字：可直接移植 31 種（已移植 28 種）＋LIZI
原版已移植 28 種／不可移植或未移植 **39** 種（LIZI 剩 36 種
含 4 種空檔＋流動字幕 3 種）／查不到 1 種（共 99）。

更新（2026-12-27，LIZI 原版移植第 5 批）：來源優先社區模組
furry-maimai-fork/lizi-mods（commit 6d6768c，逐模組 LICENSE
AGPL-3.0）——末日高架 621／紙頁快閃 628／運動路徑 629／
星軌跟拍 631 有模組本體（lizi-621-overpass／
lizi-628-paperflash／lizi-629-motionpath／
lizi-631-startrack；本批上游舞台檔皆 0 byte 空檔、以社區
模組 stage.mjs 內嵌原版 HTML 為準；授權矛盾處：README
AGPL-3.0 聲明、無 LICENSE、package.json MIT）。鏡潮 660／
深淵標本 664／彩色刊報 665／拼豆工坊 666 上游空檔且社區
樹無模組本體，維持原創不編造。移植 4 種中 621/629/631
內嵌 Three.js 不搬、628 為 Canvas 2D 優化版，舊原創
主舞台/預覽/keyframes 直接刪除。現況數字：可直接移植
31 種（已移植 28 種）＋LIZI 原版已移植 32 種／不可移植或
未移植 **35** 種（LIZI 剩 32 種含 8 種空檔＋流動字幕
3 種）／查不到 1 種（共 99）。

更新（2026-12-27，LIZI 原版移植第 6 批）：來源優先社區模組
furry-maimai-fork/lizi-mods（commit 6d6768c，逐模組 LICENSE
AGPL-3.0）——極性排版 668／四季林徑 671／啵啵白紙 672／
霓虹雨巷 674／手翻書劇場 675／懸塑平衡術 678／微距終端
影院 679／FL 音軌台 680 社區樹皆無模組本體，上游
woshi32s/liziair（66f66c0）舞台檔皆 0 byte 空檔（僅
public/app.js 目錄描述），維持原創不編造；授權矛盾處：
README AGPL-3.0 聲明、無 LICENSE、package.json MIT。
本批移植 0 種、跳過 8 種，原創不刪。現況數字：可直接移植
31 種（已移植 28 種）＋LIZI 原版已移植 32 種／不可移植或
未移植 **35** 種（LIZI 剩 32 種含 16 種空檔＋流動字幕
3 種）／查不到 1 種（共 99）。

更新（2026-12-27，LIZI 原版移植第 7+8 批，收尾）：來源優先
社區模組 furry-maimai-fork/lizi-mods（commit 6d6768c，逐模組
LICENSE AGPL-3.0，社區樹最高 lizi-631）——動能排版 681／
凸鏡劇場 683／瑞士拼貼 685／光學狹縫 686／達達剪貼 690／
和紙詩鏡 696／流光表情堆 697／斷時巨刃 699（第 7 批）與
失重建築 700／聲軌鎖鏡 701／像素奇旅 702／光柵字境 714／
手寫 715／空間遊走之線 716／暗工業檔案 717／信號撕裂 720
（第 8 批）社區樹皆無模組本體，上游 woshi32s/liziair
（66f66c0）舞台檔皆 0 byte 空檔，維持原創不編造；授權矛盾
處：README AGPL-3.0 聲明、無 LICENSE、package.json MIT。
另查使用者給的 cnb.cool/ai-zoomer/fork-from/folia（公開頁
免登入可讀、README 聲明 AGPL-3.0；blobless no-checkout 列
HEAD 72aba91 檔案樹，只讀未執行）：`mods/` 僅 Folia 官方
範例，無巨幕／跳一跳／多巴胺及 32 種空檔 LIZI 的模組本體，
無源可搬。最終數字：可直接移植 31 種（已移植 28 種，巨幕／
跳一跳無本體、空白保留區隔）＋LIZI 原版已移植 32 種／
不可移植或未移植 **35** 種（LIZI 剩 32 種全為空檔＋流動
字幕 3 種）／查不到 1 種（多巴胺，共 99）。LIZI 64 種至此
全數查證完畢（32 移植＋32 空檔維持原創）。

更新（2026-12-27，LIZI 空檔補移植第 1 批）：folium-compound
索引（chthollyphile/folium-compound community.json）查證
lizi-mods 較新提交含 32 種空檔模組本體（多為 80d2dd5、
680/701 為 5f3db87；本機 lizi-mods main 仍 6d6768c 最高
lizi-631），以索引 repo mods/community/ 副本為準、只讀
未執行，逐模組 LICENSE AGPL-3.0 全文。第 1 批移植 8 種：
彈簧詩行 663／已發送·iOS 26 669／末班地鐵 618／煙花
620／鏡潮 660／深淵標本 664／彩色刊報 665／拼豆工坊
666，舊原創刪除。現況數字：可直接移植 31 種（已移植
28 種）＋LIZI 原版已移植 40 種／不可移植或未移植 **27**
種（LIZI 剩 24 種空檔待補＋流動字幕 3 種）／查不到 1 種
（共 99）。

更新（2026-12-27，LIZI 空檔補移植第 2 批）：極性排版
668／四季林徑 671／啵啵白紙 672／霓虹雨巷 674／手翻書
劇場 675／懸塑平衡術 678／微距終端影院 679（80d2dd5）／
FL 音軌台 680（5f3db87）共 8 種自社區模組本體移植、舊
原創刪除。現況數字：可直接移植 31 種（已移植 28 種）＋
LIZI 原版已移植 48 種／不可移植或未移植 **19** 種（LIZI
剩 16 種空檔待補＋流動字幕 3 種）／查不到 1 種（共 99）。

更新（2026-12-27，LIZI 空檔補移植第 3 批）：動能排版
681／凸鏡劇場 683／瑞士拼貼 685／光學狹縫 686／達達
剪貼 690／和紙詩鏡 696／流光表情堆 697／斷時巨刃 699
共 8 種自社區模組本體移植（80d2dd5）、舊原創刪除。
現況數字：可直接移植 31 種（已移植 28 種）＋LIZI 原版
已移植 56 種／不可移植或未移植 **11** 種（LIZI 剩 8 種
空檔待補＋流動字幕 3 種）／查不到 1 種（共 99）。

更新（2026-12-27，LIZI 空檔補移植第 4 批，收尾）：失重
建築 700／聲軌鎖鏡 701（5f3db87）／像素奇旅 702／光柵
字境 714／手寫 715／空間游走之線 716／暗工業檔案 717／
訊號撕裂 720 共 8 種自社區模組本體移植、舊原創刪除。
**最終數字**：32 種空檔全數有社區本體並完成補移植，
剩 0 種無源。可直接移植 31 種（已移植 28 種；巨幕/跳一跳
無本體、空白保留區別）＋LIZI 原版已移植 **64** 種／不可
移植或未移植 **3** 種（流動字幕變體 3 種）／查不到 1 種
（dopamine）（共 99）。

## 對照表

| 本專案樣式 | 市場模組 | 作者 | 分類 | 授權與來源 | 授權證據 |
|---|---|---|---|---|---|
| 換景（`backdrop`） | 换景 Scene Shift（`huanjing`） | furry-maimai-fork | 可直接移植 | AGPL-3.0；https://github.com/furry-maimai-fork/huanjing | repo 根 LICENSE 為 AGPL-3.0 全文；上游 Cloudy（nya-owo）同為 AGPL-3.0（README 來源表） |
| 提示詞（`teleprompter`） | 提示词（`visualizer-prompt`） | baixiao | 可直接移植 | MIT；https://github.com/baixiao0919/folia-visualizer-mods | repo 根 LICENSE：MIT © 2026 baixiao0919；文字PV 內嵌 JIZURA（© hakoniwa，MIT）、提示詞含 PixiJS（MIT），見各 THIRD_PARTY_NOTICES |
| 動字實驗台（`kinetic-lab`） | 动字实验台（`visualizer-motionlab`） | baixiao | 可直接移植 | MIT；https://github.com/baixiao0919/folia-motionlab | README「第三方與許可」：接入代碼與頁面以 MIT 發布（無獨立 LICENSE 檔，僅 LICENSE-yura.txt）；yura.js / three.js 皆 MIT |
| 話語（`huayu`） | 话语 Huayu（`huayu`） | furry-maimai-fork | 可直接移植 | AGPL-3.0-only；https://github.com/furry-maimai-fork/zilux2-folia | repo 根 LICENSE AGPL-3.0 全文，README 明載「整體按 GNU AGPL-3.0-only 發布」；上游 Zilux2（KaFuuChino2006）AGPL；Three.js MIT 部分不搬 |
| 黑膠唱片（`vinyl`） | 黑胶唱片（`vinyl-disc`） | pomepii | 可直接移植 | MIT；https://github.com/Zhangyx0824/folia-mod-vinyl-disc | README 連結 vinyl-disc/LICENSE 標示 MIT（模組子目錄 LICENSE） |
| 巨幕（`mega-screen`） | 巨幕歌词动画（`cinerama`） | tumuyan | 可直接移植 | AGPL-3.0（證據較弱）；https://cnb.cool/ai-zoomer/fork-from/folia | 來源為 Folia fork（cnb.cool），repo 根 LICENSE 為 AGPL-3.0 全文，模組在 mods/ 下未見獨立授權聲明；移植前建議再向作者 tumuyan 確認。2026-12-27 實查 cnb HEAD 72aba91 `mods/` 無此模組本體，跳過維持原創（見移植進度收尾） |
| 摘星（`stargazing`） | 摘星 Stargazing（`zhaixing`） | furry-maimai-fork | 可直接移植 | AGPL-3.0-only；https://github.com/furry-maimai-fork/zilux2-folia | repo 根 LICENSE AGPL-3.0 全文，README 明載「整體按 GNU AGPL-3.0-only 發布」；上游 Zilux2（KaFuuChino2006）AGPL；Three.js MIT 部分不搬 |
| 波光（`wave-glow`） | 动感波光（`wave-light`） | pomepii | 可直接移植 | MIT；https://github.com/Zhangyx0824/folia-mod-wave-light | README 連結 wave-light/LICENSE 標示 MIT（模組子目錄 LICENSE） |
| 活字（`letterpress`） | 活字印刷（`letterpress`） | furry-maimai-fork | 可直接移植 | AGPL-3.0；https://github.com/furry-maimai-fork/letterpress | repo 根 LICENSE AGPL-3.0 全文；上游 Aria（zsjsll114）AGPL-3.0（README 來源表） |
| 字潮（`word-tide`） | 字潮 Word Tide（`zichao`） | furry-maimai-fork | 可直接移植 | AGPL-3.0；https://github.com/furry-maimai-fork/zichao | repo 根 LICENSE AGPL-3.0 全文；上游 Muci（kmgcc）AGPL-3.0（README 來源表） |
| 文閃（`text-flash`） | 文闪（`wenflash`） | furry-maimai-fork | 可直接移植 | AGPL-3.0；https://github.com/furry-maimai-fork/wenflash | repo 根 LICENSE AGPL-3.0 全文；上游 Zilux2 文閃引擎 MIT、PixiJS MIT（README 來源表） |
| 星潮·銀河（`star-tide`） | 星潮·银河 Stardrift（`stardrift`） | w0w1w2 | 可直接移植 | MIT；https://github.com/w0w1w2/stardrift | repo 根 LICENSE：MIT © 2026 w0w1w2 |
| 月落星階（`moon-steps`） | 月落星阶 Moonfall（`moonfall`） | furry-maimai-fork | 可直接移植 | AGPL-3.0-only；https://github.com/furry-maimai-fork/zilux2-folia | repo 根 LICENSE AGPL-3.0 全文，README 明載「整體按 GNU AGPL-3.0-only 發布」；上游 Zilux2（KaFuuChino2006）AGPL；Three.js MIT 部分不搬 |
| 流麻閃粉（`glitter-flow`） | 流麻闪粉 Sandglint（`sandglint`） | furry-maimai-fork | 可直接移植 | AGPL-3.0-only；https://github.com/furry-maimai-fork/zilux2-folia | repo 根 LICENSE AGPL-3.0 全文，README 明載「整體按 GNU AGPL-3.0-only 發布」；上游 Zilux2（KaFuuChino2006）AGPL；Three.js MIT 部分不搬 |
| 糖果飛行（`candy-flight`） | 糖果飞行（`candy-flight`） | furry-maimai-fork | 可直接移植 | AGPL-3.0；https://github.com/furry-maimai-fork/candy-flight | repo 根 LICENSE AGPL-3.0 全文；上游 Zilux2 糖果飛行引擎 AGPL-3.0（README 來源表） |
| 失真頻道（`glitch-channel`） | 失真频道 Signal（`signal-channel`） | furry-maimai-fork | 可直接移植 | AGPL-3.0-only；https://github.com/furry-maimai-fork/zilux2-folia | repo 根 LICENSE AGPL-3.0 全文，README 明載「整體按 GNU AGPL-3.0-only 發布」；上游 Zilux2（KaFuuChino2006）AGPL；Three.js MIT 部分不搬 |
| 像素旅途（`pixel-journey`） | 像素旅途 Pixel Journey（`pixel-journey`） | furry-maimai-fork | 可直接移植 | AGPL-3.0-only；https://github.com/furry-maimai-fork/zilux2-folia | repo 根 LICENSE AGPL-3.0 全文，README 明載「整體按 GNU AGPL-3.0-only 發布」；上游 Zilux2（KaFuuChino2006）AGPL；Three.js MIT 部分不搬 |
| 流動字幕（`flowing-captions`） | 流动字幕 · 简单配置版（`lyrics-motion-picker`） | NaLuna（Folia 适配） | 不可移植 | 自訂 Folia-only 授權；https://github.com/NalunaDev/Folia-Lyrics-Motion | repo LICENSE 明文：僅限 Folia 使用、禁止將代碼用於其他專案/壁紙版/銷售/再上傳（原作 Il-Kikkinu Kinetic Lyrics，NaLuna 適配）。維持原創 |
| 淨屏（`clean-screen`） | 空白 Blank（`blank`） | furry-maimai-fork | 可直接移植 | AGPL-3.0；https://github.com/furry-maimai-fork/blank | repo 根 LICENSE AGPL-3.0 全文，README 明載整體 AGPL-3.0；上游 Folia-CE 社區版 AGPL-3.0 |
| 代碼雨（`code-rain`） | LIZI 027 代码雨（原版 `public/stages/027-code-rain-lyrics.html`；市場搬運版 `lizi-027-code-rain`） | woshi32s | 已移植（LIZI 第 1 批） | AGPL-3.0（README 明確聲明為授權依據）；https://github.com/woshi32s/liziair | 原版 repo README badge＋「开源协议」章節明載 AGPL-3.0（可自由使用/修改/分發，衍生與網路服務須同以 AGPL 公開源碼保留版權聲明）；矛盾處：無 LICENSE 檔、package.json 寫 MIT、免責聲明寫僅供個人學習/非營利。2026-12-27 依 README 聲明自原版舞台碼移植（commit 66f66c0，只讀未執行），見 NOTICE「LIZI original stage forms」 |
| 靜雪（`quiet-snow`） | LIZI 008 静雪（原版 `public/stages/008-snow-lyrics.html`；市場搬運版 `lizi-008-snow`） | woshi32s | 已移植（LIZI 第 1 批） | AGPL-3.0（README 明確聲明為授權依據）；https://github.com/woshi32s/liziair | 原版 repo README badge＋「开源协议」章節明載 AGPL-3.0（可自由使用/修改/分發，衍生與網路服務須同以 AGPL 公開源碼保留版權聲明）；矛盾處：無 LICENSE 檔、package.json 寫 MIT、免責聲明寫僅供個人學習/非營利。2026-12-27 依 README 聲明自原版舞台碼移植（commit 66f66c0，只讀未執行），見 NOTICE「LIZI original stage forms」 |
| 餘燼（`embers`） | LIZI 010 余烬（原版 `public/stages/010-embers-lyrics.html`；市場搬運版 `lizi-010-embers`） | woshi32s | 已移植（LIZI 第 1 批） | AGPL-3.0（README 明確聲明為授權依據）；https://github.com/woshi32s/liziair | 原版 repo README badge＋「开源协议」章節明載 AGPL-3.0（可自由使用/修改/分發，衍生與網路服務須同以 AGPL 公開源碼保留版權聲明）；矛盾處：無 LICENSE 檔、package.json 寫 MIT、免責聲明寫僅供個人學習/非營利。2026-12-27 依 README 聲明自原版舞台碼移植（commit 66f66c0，只讀未執行），見 NOTICE「LIZI original stage forms」；segdict.bin 分詞詞典不搬 |
| 星際歌詞（`interstellar`） | LIZI 002 星际歌词（原版 `public/stages/002-starfield-lyrics.html`；市場搬運版 `lizi-002-starfield`） | woshi32s | 已移植（LIZI 第 1 批） | AGPL-3.0（README 明確聲明為授權依據）；https://github.com/woshi32s/liziair | 原版 repo README badge＋「开源协议」章節明載 AGPL-3.0（可自由使用/修改/分發，衍生與網路服務須同以 AGPL 公開源碼保留版權聲明）；矛盾處：無 LICENSE 檔、package.json 寫 MIT、免責聲明寫僅供個人學習/非營利。2026-12-27 依 README 聲明自原版舞台碼移植（commit 66f66c0，只讀未執行），見 NOTICE「LIZI original stage forms」 |
| 粒子歌詞（`particle-lyrics`） | LIZI 001 粒子歌词（原版 `public/stages/001-particle-lyrics.html`；市場搬運版 `lizi-001-particles`） | woshi32s | 已移植（LIZI 第 1 批） | AGPL-3.0（README 明確聲明為授權依據）；https://github.com/woshi32s/liziair | 原版 repo README badge＋「开源协议」章節明載 AGPL-3.0（可自由使用/修改/分發，衍生與網路服務須同以 AGPL 公開源碼保留版權聲明）；矛盾處：無 LICENSE 檔、package.json 寫 MIT、免責聲明寫僅供個人學習/非營利。2026-12-27 依 README 聲明自原版舞台碼移植（commit 66f66c0，只讀未執行），見 NOTICE「LIZI original stage forms」 |
| 彈簧詩行（`spring-verse`） | LIZI 663 弹簧诗行（`lizi-663-spring-verse`） | furry-maimai-fork | 已移植（LIZI 空檔補移植第 1 批） | AGPL-3.0（逐模組 LICENSE 全文、client.mjs SPDX AGPL-3.0-or-later）；https://github.com/furry-maimai-fork/lizi-mods | folium-compound 索引（chthollyphile/folium-compound community.json，mods/community/lizi-663-spring-verse 副本，只讀未執行）登記來源 commit 80d2dd5；模組 LICENSE AGPL-3.0 全文、README 來源表載 LIZI 形態 woshi32s「作者授權公開使用並标注来源」、模組整體 AGPL-3.0 © 2026 furry-maimai-fork；上游舞台檔 `663-spring-verse.html` 在 66f66c0 為 0 byte、以 stage.mjs 內嵌原版 HTML 為準。2026-12-27 空檔補移植第 1 批移植、舊原創刪除，見 NOTICE「empty-stage backfill batch 1」 |
| 52Hz（`hz52`） | 52Hz（`visualizer52hz`） | Folia Mod Samples | 可直接移植 | AGPL-3.0；https://github.com/chthollyphile/folia-major | Folia 官方範例模組，位於 folia-major repo mods/ 下，隨 repo AGPL-3.0 LICENSE；52Hz 內嵌 PixiJS（vendor/，MIT）不搬，只搬排版/參數 |
| 虹光（`aurora`） | 虹光歌词动画（样例）（`sample-aurora-visualizer`） | Folia Mod Samples | 可直接移植 | AGPL-3.0；https://github.com/chthollyphile/folia-major | Folia 官方範例模組，位於 folia-major repo mods/ 下，隨 repo AGPL-3.0 LICENSE；52Hz 內嵌 PixiJS（vendor/，MIT）不搬，只搬排版/參數 |
| 花箋（`huajian`） | 花笺（`huajian`） | wittyfunn | 可直接移植 | MIT；https://github.com/wittyfunn/folia-huajian | repo 根 LICENSE：MIT © 2026 wittyfunn |
| 多巴胺（`dopamine`） | — | — | 查不到 | — | 市場索引（index.json/community.json/awesome.json）無此模組；僅 all-mode-director 描述列舉「多巴胺」為常見模組模式名，無模組 id/作者/原始碼，對不上實際模組，維持原創 |
| MiSide 掉落（`miside-drop`） | MiSide 立体掉落歌词（`miside-drop`） | baiyangmuzz | 可直接移植 | MIT；https://github.com/baiyangmuzz/miside-drop | repo 根 LICENSE：MIT © 2026 baiyangmuzz（只取掉落排版/物理參數，不用 MiSide 遊戲資產） |
| IronTime（`iron-time`） | IronTime（`iron-time`） | voidkio | 可直接移植 | MIT；https://github.com/voidkio/iron-time | repo 根 LICENSE：MIT © 2026 voidkio |
| JIZURA 文字 PV（`jizura-pv`） | 文字PV（`visualizer-kinetic`） | baixiao | 可直接移植 | MIT；https://github.com/baixiao0919/folia-visualizer-mods | repo 根 LICENSE：MIT © 2026 baixiao0919；文字PV 內嵌 JIZURA（© hakoniwa，MIT）、提示詞含 PixiJS（MIT），見各 THIRD_PARTY_NOTICES |
| 阿虞（`ayu`） | 阿虞（`immersive-playback-page`） | ayu045512 | 可直接移植 | MIT；https://github.com/ayu045512/Folia---immersive-playback-page | Awesome-Folia 登記 license: MIT；repo 根 LICENSE：MIT © 2026 ayu045512（外部登記，非市場簽名模組） |
| 已發送（`sent`） | 已发送 · iMessage 歌词（`lizi-imessage-504`） | LIZI | 可直接移植 | MIT；https://github.com/woshi32s/folia-mod-lizi-imessage-504 | repo 根 LICENSE：MIT © 2026 LIZI（作者本人 repo，與 lizi-mods 搬運版不同） |
| 已發送 · iOS 26（`sent-ios26`） | LIZI 669 已发送 · iOS 26（`lizi-669-sent-ios26`） | furry-maimai-fork | 已移植（LIZI 空檔補移植第 1 批） | AGPL-3.0（逐模組 LICENSE 全文、client.mjs SPDX AGPL-3.0-or-later）；https://github.com/furry-maimai-fork/lizi-mods | folium-compound 索引（chthollyphile/folium-compound community.json，mods/community/lizi-669-sent-ios26 副本，只讀未執行）登記來源 commit 80d2dd5；模組 LICENSE AGPL-3.0 全文、README 來源表載 LIZI 形態 woshi32s「作者授權公開使用並标注来源」、模組整體 AGPL-3.0 © 2026 furry-maimai-fork；上游舞台檔 `669-imessage-glass.html` 在 66f66c0 為 0 byte、以 stage.mjs 內嵌原版 HTML 為準。2026-12-27 空檔補移植第 1 批移植、舊原創刪除，見 NOTICE「empty-stage backfill batch 1」 |
| CSS 立方體（`css-cube`） | LIZI 031 CSS 立方体（原版 `public/stages/031-css-cube-lyrics.html`；市場搬運版 `lizi-031-cube`） | woshi32s | 已移植（LIZI 第 1 批） | AGPL-3.0（README 明確聲明為授權依據）；https://github.com/woshi32s/liziair | 原版 repo README badge＋「开源协议」章節明載 AGPL-3.0（可自由使用/修改/分發，衍生與網路服務須同以 AGPL 公開源碼保留版權聲明）；矛盾處：無 LICENSE 檔、package.json 寫 MIT、免責聲明寫僅供個人學習/非營利。2026-12-27 依 README 聲明自原版舞台碼移植（commit 66f66c0，只讀未執行），見 NOTICE「LIZI original stage forms」 |
| 電蝕刻痕（`electro-etch`） | LIZI 067 电蚀刻痕（原版 `public/stages/067-arc-etch.html`；市場搬運版 `lizi-067-etch`） | woshi32s | 已移植（LIZI 第 2 批） | AGPL-3.0（README 明確聲明為授權依據）；https://github.com/woshi32s/liziair | 原版 repo README badge＋「开源协议」章節明載 AGPL-3.0（可自由使用/修改/分發，衍生與網路服務須同以 AGPL 公開源碼保留版權聲明）；矛盾處：無 LICENSE 檔、package.json 寫 MIT、免責聲明寫僅供個人學習/非營利。2026-12-27 依 README 聲明自原版舞台碼移植（commit 66f66c0，只讀未執行），見 NOTICE「LIZI original stage forms」 |
| 霜花結晶（`frost-crystal`） | LIZI 083 霜花结晶（原版 `public/stages/083-frost.html`；市場搬運版 `lizi-083-frost`） | woshi32s | 已移植（LIZI 第 2 批） | AGPL-3.0（README 明確聲明為授權依據）；https://github.com/woshi32s/liziair | 原版 repo README badge＋「开源协议」章節明載 AGPL-3.0（可自由使用/修改/分發，衍生與網路服務須同以 AGPL 公開源碼保留版權聲明）；矛盾處：無 LICENSE 檔、package.json 寫 MIT、免責聲明寫僅供個人學習/非營利。2026-12-27 依 README 聲明自原版舞台碼移植（commit 66f66c0，只讀未執行），見 NOTICE「LIZI original stage forms」 |
| 生物螢光（`bioluminescence`） | LIZI 099 生物荧光（原版 `public/stages/099-bioluma.html`；市場搬運版 `lizi-099-bioluma`） | woshi32s | 已移植（LIZI 第 2 批） | AGPL-3.0（README 明確聲明為授權依據）；https://github.com/woshi32s/liziair | 原版 repo README badge＋「开源协议」章節明載 AGPL-3.0（可自由使用/修改/分發，衍生與網路服務須同以 AGPL 公開源碼保留版權聲明）；矛盾處：無 LICENSE 檔、package.json 寫 MIT、免責聲明寫僅供個人學習/非營利。2026-12-27 依 README 聲明自原版舞台碼移植（commit 66f66c0，只讀未執行），見 NOTICE「LIZI original stage forms」 |
| 鈷藍網格（`cobalt-grid`） | LIZI 305 钴蓝网格（原版 `public/stages/305-cobalt-grid.html`；市場搬運版 `lizi-305-cobalt-grid`） | woshi32s | 已移植（LIZI 第 2 批） | AGPL-3.0（README 明確聲明為授權依據）；https://github.com/woshi32s/liziair | 原版 repo README badge＋「开源协议」章節明載 AGPL-3.0（可自由使用/修改/分發，衍生與網路服務須同以 AGPL 公開源碼保留版權聲明）；矛盾處：無 LICENSE 檔、package.json 寫 MIT、免責聲明寫僅供個人學習/非營利。2026-12-27 依 README 聲明自原版舞台碼移植（commit 66f66c0，只讀未執行），見 NOTICE「LIZI original stage forms」 |
| 積木字牆（`block-wall`） | LIZI 510 积木字墙（原版 `public/stages/510-block-wall.html`；市場搬運版 `lizi-510-blockwall`） | woshi32s | 已移植（LIZI 第 2 批） | AGPL-3.0（README 明確聲明為授權依據）；https://github.com/woshi32s/liziair | 原版 repo README badge＋「开源协议」章節明載 AGPL-3.0（可自由使用/修改/分發，衍生與網路服務須同以 AGPL 公開源碼保留版權聲明）；矛盾處：無 LICENSE 檔、package.json 寫 MIT、免責聲明寫僅供個人學習/非營利。2026-12-27 依 README 聲明自原版舞台碼移植（commit 66f66c0，只讀未執行），見 NOTICE「LIZI original stage forms」；WebGL 積木牆本體不搬，CSS 近似 |
| 重字（`heavy-word`） | LIZI 514 重字（原版 `public/stages/514-weight-of-words.html`；市場搬運版 `lizi-514-heavy-type`） | woshi32s | 已移植（LIZI 第 2 批） | AGPL-3.0（README 明確聲明為授權依據）；https://github.com/woshi32s/liziair | 原版 repo README badge＋「开源协议」章節明載 AGPL-3.0（可自由使用/修改/分發，衍生與網路服務須同以 AGPL 公開源碼保留版權聲明）；矛盾處：無 LICENSE 檔、package.json 寫 MIT、免責聲明寫僅供個人學習/非營利。2026-12-27 依 README 聲明自原版舞台碼移植（commit 66f66c0，只讀未執行），見 NOTICE「LIZI original stage forms」；內嵌 Three.js r160 不搬 |
| 琉璃幻境（`glaze-realm`） | LIZI 519 琉璃幻境（原版 `public/stages/519-prism-euphoria.html`；市場搬運版 `lizi-519-prism-euphoria`） | woshi32s | 已移植（LIZI 第 2 批） | AGPL-3.0（README 明確聲明為授權依據）；https://github.com/woshi32s/liziair | 原版 repo README badge＋「开源协议」章節明載 AGPL-3.0（可自由使用/修改/分發，衍生與網路服務須同以 AGPL 公開源碼保留版權聲明）；矛盾處：無 LICENSE 檔、package.json 寫 MIT、免責聲明寫僅供個人學習/非營利。2026-12-27 依 README 聲明自原版舞台碼移植（commit 66f66c0，只讀未執行），見 NOTICE「LIZI original stage forms」；內嵌 Three.js 不搬 |
| 雷暴雲砧（`thunder-anvil`） | LIZI 542 雷暴云砧（原版 `public/stages/542-thunderhead-cumulonimbus.html`；市場搬運版 `lizi-542-thunderhead`） | woshi32s | 已移植（LIZI 第 2 批） | AGPL-3.0（README 明確聲明為授權依據）；https://github.com/woshi32s/liziair | 原版 repo README badge＋「开源协议」章節明載 AGPL-3.0（可自由使用/修改/分發，衍生與網路服務須同以 AGPL 公開源碼保留版權聲明）；矛盾處：無 LICENSE 檔、package.json 寫 MIT、免責聲明寫僅供個人學習/非營利。2026-12-27 依 README 聲明自原版舞台碼移植（commit 66f66c0，只讀未執行），見 NOTICE「LIZI original stage forms」；內嵌 Three.js 不搬，閃電亮度封頂 |
| 煙雨江南（`misty-jiangnan`） | LIZI 552 烟雨江南（`lizi-552-rainpavilion`） | furry-maimai-fork | 已移植（LIZI 第 3 批） | AGPL-3.0（社區模組 LICENSE）；https://github.com/furry-maimai-fork/lizi-mods | furry-maimai-fork/lizi-mods（commit 6d6768c）模組 lizi-552-rainpavilion LICENSE AGPL-3.0 全文、client.mjs SPDX AGPL-3.0-or-later © 2026 furry-maimai-fork，stage.mjs 內嵌原版 HTML；2026-12-27 第 3 批自社區模組本體移植，見 NOTICE「port batch 3」 |
| 98 磁帶記憶（`cassette-98`） | LIZI 558 98磁带记忆（`lizi-558-tape-memory`） | woshi32s | 已移植（LIZI 第 3 批） | AGPL-3.0（README 明確聲明為授權依據）；https://github.com/woshi32s/liziair | 社區 lizi-mods 樹（6d6768c）無此模組本體，改用上游 woshi32s/liziair `public/stages/558-vhs-camcorder-1998.html`（66f66c0，只讀未執行）；README AGPL-3.0 聲明為授權依據，矛盾處：無 LICENSE、package.json MIT、非營利免責。2026-12-27 第 3 批移植，內嵌 Three.js 不搬，見 NOTICE「port batch 3」 |
| 落日公路（`sunset-highway`） | LIZI 559 落日公路（`lizi-559-highway`） | furry-maimai-fork | 已移植（LIZI 第 3 批） | AGPL-3.0（社區模組 LICENSE）；https://github.com/furry-maimai-fork/lizi-mods | furry-maimai-fork/lizi-mods（commit 6d6768c）模組 lizi-559-highway LICENSE AGPL-3.0 全文、client.mjs SPDX AGPL-3.0-or-later © 2026 furry-maimai-fork，stage.mjs 內嵌原版 HTML；2026-12-27 第 3 批自社區模組本體移植，見 NOTICE「port batch 3」 |
| 波普網點（`pop-halftone`） | LIZI 561 波普网点（`lizi-561-popart`） | furry-maimai-fork | 已移植（LIZI 第 3 批） | AGPL-3.0（社區模組 LICENSE）；https://github.com/furry-maimai-fork/lizi-mods | furry-maimai-fork/lizi-mods（commit 6d6768c）模組 lizi-561-popart LICENSE AGPL-3.0 全文、client.mjs SPDX AGPL-3.0-or-later © 2026 furry-maimai-fork，stage.mjs 內嵌原版 HTML；2026-12-27 第 3 批自社區模組本體移植，見 NOTICE「port batch 3」 |
| 體素街機（`voxel-arcade`） | LIZI 563 体素街机（`lizi-563-arcade`） | furry-maimai-fork | 已移植（LIZI 第 3 批） | AGPL-3.0（社區模組 LICENSE）；https://github.com/furry-maimai-fork/lizi-mods | furry-maimai-fork/lizi-mods（commit 6d6768c）模組 lizi-563-arcade LICENSE AGPL-3.0 全文、client.mjs SPDX AGPL-3.0-or-later © 2026 furry-maimai-fork，stage.mjs 內嵌原版 HTML；2026-12-27 第 3 批自社區模組本體移植，見 NOTICE「port batch 3」 |
| 暗房顯影（`darkroom`） | LIZI 564 暗房显影（`lizi-564-darkroom`） | woshi32s | 已移植（LIZI 第 3 批） | AGPL-3.0（README 明確聲明為授權依據）；https://github.com/woshi32s/liziair | 社區 lizi-mods 樹（6d6768c）無此模組本體，改用上游 woshi32s/liziair `public/stages/564-polaroid-darkroom-develop.html`（66f66c0，只讀未執行）；README AGPL-3.0 聲明為授權依據，矛盾處：無 LICENSE、package.json MIT、非營利免責。2026-12-27 第 3 批移植，內嵌 Three.js 不搬，見 NOTICE「port batch 3」 |
| 重工電鋸火花（`chainsaw-sparks`） | LIZI 568 重工电锯火花（`lizi-568-chainsaw-sparks`） | woshi32s | 已移植（LIZI 第 3 批） | AGPL-3.0（README 明確聲明為授權依據）；https://github.com/woshi32s/liziair | 社區 lizi-mods 樹（6d6768c）無此模組本體，改用上游 woshi32s/liziair `public/stages/568-chainsaw-industrial-sparks.html`（66f66c0，只讀未執行）；README AGPL-3.0 聲明為授權依據，矛盾處：無 LICENSE、package.json MIT、非營利免責。2026-12-27 第 3 批移植，內嵌 Three.js 不搬，見 NOTICE「port batch 3」 |
| 血月鴉群（`blood-moon-crows`） | LIZI 570 血月鸦群（`lizi-570-bloodmoon-crows`） | woshi32s | 已移植（LIZI 第 3 批） | AGPL-3.0（README 明確聲明為授權依據）；https://github.com/woshi32s/liziair | 社區 lizi-mods 樹（6d6768c）無此模組本體，改用上游 woshi32s/liziair `public/stages/570-blood-moon-crow.html`（66f66c0，只讀未執行）；README AGPL-3.0 聲明為授權依據，矛盾處：無 LICENSE、package.json MIT、非營利免責。2026-12-27 第 3 批移植，內嵌 Three.js 不搬，見 NOTICE「port batch 3」 |
| 空間玻璃視窗（`spatial-glass`） | LIZI 581 空间玻璃视窗（`lizi-581-spatial-glass`） | woshi32s | 已移植（LIZI 第 4 批） | AGPL-3.0（README 明確聲明為授權依據）；https://github.com/woshi32s/liziair | 社區 lizi-mods 樹（6d6768c）無此模組本體，改用上游 woshi32s/liziair `public/stages/581-glassmorphism-os-spatial.html`（66f66c0，只讀未執行）；README AGPL-3.0 聲明為授權依據，矛盾處：無 LICENSE、package.json MIT、非營利免責。2026-12-27 第 4 批移植，內嵌 Three.js 不搬，見 NOTICE「port batch 4」 |
| 隧道遠光（`tunnel-headlight`） | LIZI 582 隧道远光（`lizi-582-tunnel`） | furry-maimai-fork | 已移植（LIZI 第 4 批） | AGPL-3.0（社區模組 LICENSE）；https://github.com/furry-maimai-fork/lizi-mods | furry-maimai-fork/lizi-mods（commit 6d6768c）模組 lizi-582-tunnel LICENSE AGPL-3.0 全文、client.mjs SPDX AGPL-3.0-or-later © 2026 furry-maimai-fork，stage.mjs 內嵌原版 HTML；2026-12-27 第 4 批自社區模組本體移植，見 NOTICE「port batch 4」 |
| 建築工程藍圖（`blueprint`） | LIZI 584 建筑工程蓝图（`lizi-584-architectural-blueprint`） | woshi32s | 已移植（LIZI 第 4 批） | AGPL-3.0（README 明確聲明為授權依據）；https://github.com/woshi32s/liziair | 社區 lizi-mods 樹（6d6768c）無此模組本體，改用上游 woshi32s/liziair `public/stages/584-architectural-blueprint-cad.html`（66f66c0，只讀未執行）；README AGPL-3.0 聲明為授權依據，矛盾處：無 LICENSE、package.json MIT、非營利免責。2026-12-27 第 4 批移植，內嵌 Three.js 不搬，見 NOTICE「port batch 4」 |
| 黑色電影（`film-noir`） | LIZI 604 黑色电影（`lizi-604-noir`） | furry-maimai-fork | 已移植（LIZI 第 4 批） | AGPL-3.0（社區模組 LICENSE）；https://github.com/furry-maimai-fork/lizi-mods | furry-maimai-fork/lizi-mods（commit 6d6768c）模組 lizi-604-noir LICENSE AGPL-3.0 全文、client.mjs SPDX AGPL-3.0-or-later © 2026 furry-maimai-fork，stage.mjs 內嵌原版 HTML；2026-12-27 第 4 批自社區模組本體移植，見 NOTICE「port batch 4」 |
| 非歐傳送門（`non-euclidean-portal`） | LIZI 614 非欧传送门（`lizi-614-portal`） | furry-maimai-fork | 已移植（LIZI 第 4 批） | AGPL-3.0（社區模組 LICENSE）；https://github.com/furry-maimai-fork/lizi-mods | furry-maimai-fork/lizi-mods（commit 6d6768c）模組 lizi-614-portal LICENSE AGPL-3.0 全文、client.mjs SPDX AGPL-3.0-or-later © 2026 furry-maimai-fork，stage.mjs 內嵌原版 HTML；上游舞台檔為 0 byte 空檔、以社區模組 stage.mjs 內嵌原版 HTML 為準；2026-12-27 第 4 批自社區模組本體移植，見 NOTICE「port batch 4」 |
| 水底教室（`underwater-classroom`） | LIZI 617 水底教室（`lizi-617-underwater`） | furry-maimai-fork | 已移植（LIZI 第 4 批） | AGPL-3.0（社區模組 LICENSE）；https://github.com/furry-maimai-fork/lizi-mods | furry-maimai-fork/lizi-mods（commit 6d6768c）模組 lizi-617-underwater LICENSE AGPL-3.0 全文、client.mjs SPDX AGPL-3.0-or-later © 2026 furry-maimai-fork，stage.mjs 內嵌原版 HTML；上游舞台檔為 0 byte 空檔、以社區模組 stage.mjs 內嵌原版 HTML 為準；2026-12-27 第 4 批自社區模組本體移植，見 NOTICE「port batch 4」 |
| 末班地鐵（`last-metro`） | LIZI 618 末班地铁（`lizi-618-last-metro`） | furry-maimai-fork | 已移植（LIZI 空檔補移植第 1 批） | AGPL-3.0（逐模組 LICENSE 全文、client.mjs SPDX AGPL-3.0-or-later）；https://github.com/furry-maimai-fork/lizi-mods | folium-compound 索引（chthollyphile/folium-compound community.json，mods/community/lizi-618-last-metro 副本，只讀未執行）登記來源 commit 80d2dd5；模組 LICENSE AGPL-3.0 全文、README 來源表載 LIZI 形態 woshi32s「作者授權公開使用並标注来源」、模組整體 AGPL-3.0 © 2026 furry-maimai-fork；上游舞台檔 `618-midnight-subway-window-blur.html` 在 66f66c0 為 0 byte、以 stage.mjs 內嵌原版 HTML 為準。2026-12-27 空檔補移植第 1 批移植、舊原創刪除，見 NOTICE「empty-stage backfill batch 1」 |
| 煙花（`hanabi-lizi`） | LIZI 620 烟花（`lizi-620-fireworks`） | furry-maimai-fork | 已移植（LIZI 空檔補移植第 1 批） | AGPL-3.0（逐模組 LICENSE 全文、client.mjs SPDX AGPL-3.0-or-later）；https://github.com/furry-maimai-fork/lizi-mods | folium-compound 索引（chthollyphile/folium-compound community.json，mods/community/lizi-620-fireworks 副本，只讀未執行）登記來源 commit 80d2dd5；模組 LICENSE AGPL-3.0 全文、README 來源表載 LIZI 形態 woshi32s「作者授權公開使用並标注来源」、模組整體 AGPL-3.0 © 2026 furry-maimai-fork；上游舞台檔 `620-ferris-wheel-fireworks-night.html` 在 66f66c0 為 0 byte、以 stage.mjs 內嵌原版 HTML 為準。2026-12-27 空檔補移植第 1 批移植、舊原創刪除，見 NOTICE「empty-stage backfill batch 1」 |
| 末日高架（`doomsday-viaduct`） | LIZI 621 末日高架（`lizi-621-overpass`） | furry-maimai-fork | 已移植（LIZI 第 5 批） | AGPL-3.0（逐模組 LICENSE 全文、client.mjs SPDX AGPL-3.0-or-later）；https://github.com/furry-maimai-fork/lizi-mods | 社區模組本體（6d6768c，只讀未執行），stage.mjs 內嵌原版 HTML；上游 `public/stages/621-apocalyptic-sunset-overpass.html` 在 66f66c0 為 0 byte 空檔。2026-12-27 第 5 批移植，內嵌 Three.js 不搬（628 為 Canvas 2D 優化版），見 NOTICE「port batch 5」 |
| 紙頁快閃（`paper-flash`） | LIZI 628 纸页快闪（`lizi-628-paperflash`） | furry-maimai-fork | 已移植（LIZI 第 5 批） | AGPL-3.0（逐模組 LICENSE 全文、client.mjs SPDX AGPL-3.0-or-later）；https://github.com/furry-maimai-fork/lizi-mods | 社區模組本體（6d6768c，只讀未執行），stage.mjs 內嵌原版 HTML；上游 `public/stages/628-paper-flash.html` 在 66f66c0 為 0 byte 空檔。2026-12-27 第 5 批移植，內嵌 Three.js 不搬（628 為 Canvas 2D 優化版），見 NOTICE「port batch 5」 |
| 運動路徑（`motion-path`） | LIZI 629 运动路径（`lizi-629-motionpath`） | furry-maimai-fork | 已移植（LIZI 第 5 批） | AGPL-3.0（逐模組 LICENSE 全文、client.mjs SPDX AGPL-3.0-or-later）；https://github.com/furry-maimai-fork/lizi-mods | 社區模組本體（6d6768c，只讀未執行），stage.mjs 內嵌原版 HTML；上游 `public/stages/629-motion-path.html` 在 66f66c0 為 0 byte 空檔。2026-12-27 第 5 批移植，內嵌 Three.js 不搬（628 為 Canvas 2D 優化版），見 NOTICE「port batch 5」 |
| 星軌跟拍（`star-trail-tracking`） | LIZI 631 星轨跟拍（`lizi-631-startrack`） | furry-maimai-fork | 已移植（LIZI 第 5 批） | AGPL-3.0（逐模組 LICENSE 全文、client.mjs SPDX AGPL-3.0-or-later）；https://github.com/furry-maimai-fork/lizi-mods | 社區模組本體（6d6768c，只讀未執行），stage.mjs 內嵌原版 HTML；上游 `public/stages/631-stellar-tracking.html` 在 66f66c0 為 0 byte 空檔。2026-12-27 第 5 批移植，內嵌 Three.js 不搬（628 為 Canvas 2D 優化版），見 NOTICE「port batch 5」 |
| 鏡潮（`mirror-tide`） | LIZI 660 镜潮（`lizi-660-mirror-tide`） | furry-maimai-fork | 已移植（LIZI 空檔補移植第 1 批） | AGPL-3.0（逐模組 LICENSE 全文、client.mjs SPDX AGPL-3.0-or-later）；https://github.com/furry-maimai-fork/lizi-mods | folium-compound 索引（chthollyphile/folium-compound community.json，mods/community/lizi-660-mirror-tide 副本，只讀未執行）登記來源 commit 80d2dd5；模組 LICENSE AGPL-3.0 全文、README 來源表載 LIZI 形態 woshi32s「作者授權公開使用並标注来源」、模組整體 AGPL-3.0 © 2026 furry-maimai-fork；上游舞台檔 `660-mirage.html` 在 66f66c0 為 0 byte、以 stage.mjs 內嵌原版 HTML 為準。2026-12-27 空檔補移植第 1 批移植、舊原創刪除，見 NOTICE「empty-stage backfill batch 1」 |
| 深淵標本（`abyss-specimen`） | LIZI 664 深渊标本（`lizi-664-deep-specimen`） | furry-maimai-fork | 已移植（LIZI 空檔補移植第 1 批） | AGPL-3.0（逐模組 LICENSE 全文、client.mjs SPDX AGPL-3.0-or-later）；https://github.com/furry-maimai-fork/lizi-mods | folium-compound 索引（chthollyphile/folium-compound community.json，mods/community/lizi-664-deep-specimen 副本，只讀未執行）登記來源 commit 80d2dd5；模組 LICENSE AGPL-3.0 全文、README 來源表載 LIZI 形態 woshi32s「作者授權公開使用並标注来源」、模組整體 AGPL-3.0 © 2026 furry-maimai-fork；上游舞台檔 `664-deep-specimen.html` 在 66f66c0 為 0 byte、以 stage.mjs 內嵌原版 HTML 為準。2026-12-27 空檔補移植第 1 批移植、舊原創刪除，見 NOTICE「empty-stage backfill batch 1」 |
| 彩色刊報（`color-newspaper`） | LIZI 665 彩色刊报（`lizi-665-color-gazette`） | furry-maimai-fork | 已移植（LIZI 空檔補移植第 1 批） | AGPL-3.0（逐模組 LICENSE 全文、client.mjs SPDX AGPL-3.0-or-later）；https://github.com/furry-maimai-fork/lizi-mods | folium-compound 索引（chthollyphile/folium-compound community.json，mods/community/lizi-665-color-gazette 副本，只讀未執行）登記來源 commit 80d2dd5；模組 LICENSE AGPL-3.0 全文、README 來源表載 LIZI 形態 woshi32s「作者授權公開使用並标注来源」、模組整體 AGPL-3.0 © 2026 furry-maimai-fork；上游舞台檔 `665-color-gazette.html` 在 66f66c0 為 0 byte、以 stage.mjs 內嵌原版 HTML 為準。2026-12-27 空檔補移植第 1 批移植、舊原創刪除，見 NOTICE「empty-stage backfill batch 1」 |
| 拼豆工坊（`perler-workshop`） | LIZI 666 拼豆工坊（`lizi-666-perler-beads`） | furry-maimai-fork | 已移植（LIZI 空檔補移植第 1 批） | AGPL-3.0（逐模組 LICENSE 全文、client.mjs SPDX AGPL-3.0-or-later）；https://github.com/furry-maimai-fork/lizi-mods | folium-compound 索引（chthollyphile/folium-compound community.json，mods/community/lizi-666-perler-beads 副本，只讀未執行）登記來源 commit 80d2dd5；模組 LICENSE AGPL-3.0 全文、README 來源表載 LIZI 形態 woshi32s「作者授權公開使用並标注来源」、模組整體 AGPL-3.0 © 2026 furry-maimai-fork；上游舞台檔 `666-perler-beads.html` 在 66f66c0 為 0 byte、以 stage.mjs 內嵌原版 HTML 為準。2026-12-27 空檔補移植第 1 批移植、舊原創刪除，見 NOTICE「empty-stage backfill batch 1」 |
| 極性排版（`polarity-typesetting`） | LIZI 668 极性排版（`lizi-668-polarity-kinetics`） | furry-maimai-fork | 已移植（LIZI 空檔補移植第 2 批） | AGPL-3.0（逐模組 LICENSE 全文、client.mjs SPDX AGPL-3.0-or-later）；https://github.com/furry-maimai-fork/lizi-mods | folium-compound 索引（chthollyphile/folium-compound community.json，mods/community/lizi-668-polarity-kinetics 副本，只讀未執行）登記來源 commit 80d2dd5；模組 LICENSE AGPL-3.0 全文、README 來源表載 LIZI 形態 woshi32s「作者授權公開使用並标注来源」、模組整體 AGPL-3.0 © 2026 furry-maimai-fork；上游舞台檔 `668-polarity-terminal.html` 在 66f66c0 為 0 byte、以 stage.mjs 內嵌原版 HTML 為準。2026-12-27 空檔補移植第 2 批移植、舊原創刪除，見 NOTICE「empty-stage backfill batch 2」 |
| 四季林徑（`four-seasons-path`） | LIZI 671 四季林径（`lizi-671-four-seasons`） | furry-maimai-fork | 已移植（LIZI 空檔補移植第 2 批） | AGPL-3.0（逐模組 LICENSE 全文、client.mjs SPDX AGPL-3.0-or-later）；https://github.com/furry-maimai-fork/lizi-mods | folium-compound 索引（chthollyphile/folium-compound community.json，mods/community/lizi-671-four-seasons 副本，只讀未執行）登記來源 commit 80d2dd5；模組 LICENSE AGPL-3.0 全文、README 來源表載 LIZI 形態 woshi32s「作者授權公開使用並标注来源」、模組整體 AGPL-3.0 © 2026 furry-maimai-fork；上游舞台檔 `671-four-seasons-woods.html` 在 66f66c0 為 0 byte、以 stage.mjs 內嵌原版 HTML 為準。2026-12-27 空檔補移植第 2 批移植、舊原創刪除，見 NOTICE「empty-stage backfill batch 2」 |
| 啵啵白紙（`bopo-white-paper`） | LIZI 672 啵啵白纸（`lizi-672-bobo-pop`） | furry-maimai-fork | 已移植（LIZI 空檔補移植第 2 批） | AGPL-3.0（逐模組 LICENSE 全文、client.mjs SPDX AGPL-3.0-or-later）；https://github.com/furry-maimai-fork/lizi-mods | folium-compound 索引（chthollyphile/folium-compound community.json，mods/community/lizi-672-bobo-pop 副本，只讀未執行）登記來源 commit 80d2dd5；模組 LICENSE AGPL-3.0 全文、README 來源表載 LIZI 形態 woshi32s「作者授權公開使用並标注来源」、模組整體 AGPL-3.0 © 2026 furry-maimai-fork；上游舞台檔 `672-bobo-pop.html` 在 66f66c0 為 0 byte、以 stage.mjs 內嵌原版 HTML 為準。2026-12-27 空檔補移植第 2 批移植、舊原創刪除，見 NOTICE「empty-stage backfill batch 2」 |
| 霓虹雨巷（`neon-rain-alley`） | LIZI 674 霓虹雨巷（`lizi-674-neon-alley`） | furry-maimai-fork | 已移植（LIZI 空檔補移植第 2 批） | AGPL-3.0（逐模組 LICENSE 全文、client.mjs SPDX AGPL-3.0-or-later）；https://github.com/furry-maimai-fork/lizi-mods | folium-compound 索引（chthollyphile/folium-compound community.json，mods/community/lizi-674-neon-alley 副本，只讀未執行）登記來源 commit 80d2dd5；模組 LICENSE AGPL-3.0 全文、README 來源表載 LIZI 形態 woshi32s「作者授權公開使用並标注来源」、模組整體 AGPL-3.0 © 2026 furry-maimai-fork；上游舞台檔 `674-neon-alley-rain.html` 在 66f66c0 為 0 byte、以 stage.mjs 內嵌原版 HTML 為準。2026-12-27 空檔補移植第 2 批移植、舊原創刪除，見 NOTICE「empty-stage backfill batch 2」 |
| 手翻書劇場（`flipbook-theatre`） | LIZI 675 手翻书剧场（`lizi-675-flipbook-theater`） | furry-maimai-fork | 已移植（LIZI 空檔補移植第 2 批） | AGPL-3.0（逐模組 LICENSE 全文、client.mjs SPDX AGPL-3.0-or-later）；https://github.com/furry-maimai-fork/lizi-mods | folium-compound 索引（chthollyphile/folium-compound community.json，mods/community/lizi-675-flipbook-theater 副本，只讀未執行）登記來源 commit 80d2dd5；模組 LICENSE AGPL-3.0 全文、README 來源表載 LIZI 形態 woshi32s「作者授權公開使用並标注来源」、模組整體 AGPL-3.0 © 2026 furry-maimai-fork；上游舞台檔 `675-flipbook-sketch.html` 在 66f66c0 為 0 byte、以 stage.mjs 內嵌原版 HTML 為準。2026-12-27 空檔補移植第 2 批移植、舊原創刪除，見 NOTICE「empty-stage backfill batch 2」 |
| 懸塑平衡術（`suspended-balance`） | LIZI 678 悬塑平衡术（`lizi-678-kinetic-mobile`） | furry-maimai-fork | 已移植（LIZI 空檔補移植第 2 批） | AGPL-3.0（逐模組 LICENSE 全文、client.mjs SPDX AGPL-3.0-or-later）；https://github.com/furry-maimai-fork/lizi-mods | folium-compound 索引（chthollyphile/folium-compound community.json，mods/community/lizi-678-kinetic-mobile 副本，只讀未執行）登記來源 commit 80d2dd5；模組 LICENSE AGPL-3.0 全文、README 來源表載 LIZI 形態 woshi32s「作者授權公開使用並标注来源」、模組整體 AGPL-3.0 © 2026 furry-maimai-fork；上游舞台檔 `678-calder-kinetic-mobile.html` 在 66f66c0 為 0 byte、以 stage.mjs 內嵌原版 HTML 為準。2026-12-27 空檔補移植第 2 批移植、舊原創刪除，見 NOTICE「empty-stage backfill batch 2」 |
| 微距終端影院（`macro-terminal-cinema`） | LIZI 679 微距终端影院（`lizi-679-macro-cli-cinema`） | furry-maimai-fork | 已移植（LIZI 空檔補移植第 2 批） | AGPL-3.0（逐模組 LICENSE 全文、client.mjs SPDX AGPL-3.0-or-later）；https://github.com/furry-maimai-fork/lizi-mods | folium-compound 索引（chthollyphile/folium-compound community.json，mods/community/lizi-679-macro-cli-cinema 副本，只讀未執行）登記來源 commit 80d2dd5；模組 LICENSE AGPL-3.0 全文、README 來源表載 LIZI 形態 woshi32s「作者授權公開使用並标注来源」、模組整體 AGPL-3.0 © 2026 furry-maimai-fork；上游舞台檔 `679-macro-cli-cinema.html` 在 66f66c0 為 0 byte、以 stage.mjs 內嵌原版 HTML 為準。2026-12-27 空檔補移植第 2 批移植、舊原創刪除，見 NOTICE「empty-stage backfill batch 2」 |
| FL 音軌台（`fl-track-deck`） | LIZI 680 FL 音轨台（`lizi-680-fl-track-deck`） | furry-maimai-fork | 已移植（LIZI 空檔補移植第 2 批） | AGPL-3.0（逐模組 LICENSE 全文、client.mjs SPDX AGPL-3.0-or-later）；https://github.com/furry-maimai-fork/lizi-mods | folium-compound 索引（chthollyphile/folium-compound community.json，mods/community/lizi-680-fl-track-deck 副本，只讀未執行）登記來源 commit 5f3db87；模組 LICENSE AGPL-3.0 全文、README 來源表載 LIZI 形態 woshi32s「作者授權公開使用並标注来源」、模組整體 AGPL-3.0 © 2026 furry-maimai-fork；上游舞台檔 `680-fl-mobile-playlist.html` 在 66f66c0 為 0 byte、以 stage.mjs 內嵌原版 HTML 為準。2026-12-27 空檔補移植第 2 批移植、舊原創刪除，見 NOTICE「empty-stage backfill batch 2」 |
| 動能排版（`kinetic-typesetting`） | LIZI 681 动能排版（`lizi-681-kinetic-type`） | furry-maimai-fork | 已移植（LIZI 空檔補移植第 3 批） | AGPL-3.0（逐模組 LICENSE 全文、client.mjs SPDX AGPL-3.0-or-later）；https://github.com/furry-maimai-fork/lizi-mods | folium-compound 索引（chthollyphile/folium-compound community.json，mods/community/lizi-681-kinetic-type 副本，只讀未執行）登記來源 commit 80d2dd5；模組 LICENSE AGPL-3.0 全文、README 來源表載 LIZI 形態 woshi32s「作者授權公開使用並标注来源」、模組整體 AGPL-3.0 © 2026 furry-maimai-fork；上游舞台檔 `681-star-kinetic.html` 在 66f66c0 為 0 byte、以 stage.mjs 內嵌原版 HTML 為準。2026-12-27 空檔補移植第 3 批移植、舊原創刪除，見 NOTICE「empty-stage backfill batch 3」 |
| 凸鏡劇場（`convex-lens-theatre`） | LIZI 683 凸镜剧场（`lizi-683-convex-mirror`） | furry-maimai-fork | 已移植（LIZI 空檔補移植第 3 批） | AGPL-3.0（逐模組 LICENSE 全文、client.mjs SPDX AGPL-3.0-or-later）；https://github.com/furry-maimai-fork/lizi-mods | folium-compound 索引（chthollyphile/folium-compound community.json，mods/community/lizi-683-convex-mirror 副本，只讀未執行）登記來源 commit 80d2dd5；模組 LICENSE AGPL-3.0 全文、README 來源表載 LIZI 形態 woshi32s「作者授權公開使用並标注来源」、模組整體 AGPL-3.0 © 2026 furry-maimai-fork；上游舞台檔 `683-convex-mirror.html` 在 66f66c0 為 0 byte、以 stage.mjs 內嵌原版 HTML 為準。2026-12-27 空檔補移植第 3 批移植、舊原創刪除，見 NOTICE「empty-stage backfill batch 3」 |
| 瑞士拼貼（`swiss-collage`） | LIZI 685 瑞士拼贴（`lizi-685-swiss-collage`） | furry-maimai-fork | 已移植（LIZI 空檔補移植第 3 批） | AGPL-3.0（逐模組 LICENSE 全文、client.mjs SPDX AGPL-3.0-or-later）；https://github.com/furry-maimai-fork/lizi-mods | folium-compound 索引（chthollyphile/folium-compound community.json，mods/community/lizi-685-swiss-collage 副本，只讀未執行）登記來源 commit 80d2dd5；模組 LICENSE AGPL-3.0 全文、README 來源表載 LIZI 形態 woshi32s「作者授權公開使用並标注来源」、模組整體 AGPL-3.0 © 2026 furry-maimai-fork；上游舞台檔 `685-swiss-collage.html` 在 66f66c0 為 0 byte、以 stage.mjs 內嵌原版 HTML 為準。2026-12-27 空檔補移植第 3 批移植、舊原創刪除，見 NOTICE「empty-stage backfill batch 3」 |
| 光學狹縫（`optical-slit`） | LIZI 686 光学狭缝（`lizi-686-slit-scan`） | furry-maimai-fork | 已移植（LIZI 空檔補移植第 3 批） | AGPL-3.0（逐模組 LICENSE 全文、client.mjs SPDX AGPL-3.0-or-later）；https://github.com/furry-maimai-fork/lizi-mods | folium-compound 索引（chthollyphile/folium-compound community.json，mods/community/lizi-686-slit-scan 副本，只讀未執行）登記來源 commit 80d2dd5；模組 LICENSE AGPL-3.0 全文、README 來源表載 LIZI 形態 woshi32s「作者授權公開使用並标注来源」、模組整體 AGPL-3.0 © 2026 furry-maimai-fork；上游舞台檔 `686-slit-scan.html` 在 66f66c0 為 0 byte、以 stage.mjs 內嵌原版 HTML 為準。2026-12-27 空檔補移植第 3 批移植、舊原創刪除，見 NOTICE「empty-stage backfill batch 3」 |
| 達達剪貼（`dada-collage`） | LIZI 690 达达剪贴（`lizi-690-dada-collage`） | furry-maimai-fork | 已移植（LIZI 空檔補移植第 3 批） | AGPL-3.0（逐模組 LICENSE 全文、client.mjs SPDX AGPL-3.0-or-later）；https://github.com/furry-maimai-fork/lizi-mods | folium-compound 索引（chthollyphile/folium-compound community.json，mods/community/lizi-690-dada-collage 副本，只讀未執行）登記來源 commit 80d2dd5；模組 LICENSE AGPL-3.0 全文、README 來源表載 LIZI 形態 woshi32s「作者授權公開使用並标注来源」、模組整體 AGPL-3.0 © 2026 furry-maimai-fork；上游舞台檔 `690-dada-paper-collage.html` 在 66f66c0 為 0 byte、以 stage.mjs 內嵌原版 HTML 為準。2026-12-27 空檔補移植第 3 批移植、舊原創刪除，見 NOTICE「empty-stage backfill batch 3」 |
| 和紙詩鏡（`washi-poem-mirror`） | LIZI 696 和纸诗镜（`lizi-696-washi-poetry`） | furry-maimai-fork | 已移植（LIZI 空檔補移植第 3 批） | AGPL-3.0（逐模組 LICENSE 全文、client.mjs SPDX AGPL-3.0-or-later）；https://github.com/furry-maimai-fork/lizi-mods | folium-compound 索引（chthollyphile/folium-compound community.json，mods/community/lizi-696-washi-poetry 副本，只讀未執行）登記來源 commit 80d2dd5；模組 LICENSE AGPL-3.0 全文、README 來源表載 LIZI 形態 woshi32s「作者授權公開使用並标注来源」、模組整體 AGPL-3.0 © 2026 furry-maimai-fork；上游舞台檔 `696-washi-poetry-rig.html` 在 66f66c0 為 0 byte、以 stage.mjs 內嵌原版 HTML 為準。2026-12-27 空檔補移植第 3 批移植、舊原創刪除，見 NOTICE「empty-stage backfill batch 3」 |
| 流光表情堆（`glow-emoji-pile`） | LIZI 697 流光表情堆（`lizi-697-glitter-stack`） | furry-maimai-fork | 已移植（LIZI 空檔補移植第 3 批） | AGPL-3.0（逐模組 LICENSE 全文、client.mjs SPDX AGPL-3.0-or-later）；https://github.com/furry-maimai-fork/lizi-mods | folium-compound 索引（chthollyphile/folium-compound community.json，mods/community/lizi-697-glitter-stack 副本，只讀未執行）登記來源 commit 80d2dd5；模組 LICENSE AGPL-3.0 全文、README 來源表載 LIZI 形態 woshi32s「作者授權公開使用並标注来源」、模組整體 AGPL-3.0 © 2026 furry-maimai-fork；上游舞台檔 `697-glitter-meme-stack.html` 在 66f66c0 為 0 byte、以 stage.mjs 內嵌原版 HTML 為準。2026-12-27 空檔補移植第 3 批移植、舊原創刪除，見 NOTICE「empty-stage backfill batch 3」 |
| 斷時巨刃（`timebreak-blade`） | LIZI 699 断时巨刃（`lizi-699-chrono-guillotine`） | furry-maimai-fork | 已移植（LIZI 空檔補移植第 3 批） | AGPL-3.0（逐模組 LICENSE 全文、client.mjs SPDX AGPL-3.0-or-later）；https://github.com/furry-maimai-fork/lizi-mods | folium-compound 索引（chthollyphile/folium-compound community.json，mods/community/lizi-699-chrono-guillotine 副本，只讀未執行）登記來源 commit 80d2dd5；模組 LICENSE AGPL-3.0 全文、README 來源表載 LIZI 形態 woshi32s「作者授權公開使用並标注来源」、模組整體 AGPL-3.0 © 2026 furry-maimai-fork；上游舞台檔 `699-chrono-guillotine.html` 在 66f66c0 為 0 byte、以 stage.mjs 內嵌原版 HTML 為準。2026-12-27 空檔補移植第 3 批移植、舊原創刪除，見 NOTICE「empty-stage backfill batch 3」 |
| 失重建築（`weightless-architecture`） | LIZI 700 失重建筑（`lizi-700-zero-gravity`） | furry-maimai-fork | 已移植（LIZI 空檔補移植第 4 批） | AGPL-3.0（逐模組 LICENSE 全文、client.mjs SPDX AGPL-3.0-or-later）；https://github.com/furry-maimai-fork/lizi-mods | folium-compound 索引（chthollyphile/folium-compound community.json，mods/community/lizi-700-zero-gravity 副本，只讀未執行）登記來源 commit 80d2dd5；模組 LICENSE AGPL-3.0 全文、README 來源表載 LIZI 形態 woshi32s「作者授權公開使用並标注来源」、模組整體 AGPL-3.0 © 2026 furry-maimai-fork；上游舞台檔 `700-zero-gravity-brutalist.html` 在 66f66c0 為 0 byte、以 stage.mjs 內嵌原版 HTML 為準。2026-12-27 空檔補移植第 4 批移植、舊原創刪除，見 NOTICE「empty-stage backfill batch 4」 |
| 聲軌鎖鏡（`soundtrack-lockmirror`） | LIZI 701 声轨锁镜（`lizi-701-daw-lens`） | furry-maimai-fork | 已移植（LIZI 空檔補移植第 4 批） | AGPL-3.0（逐模組 LICENSE 全文、client.mjs SPDX AGPL-3.0-or-later）；https://github.com/furry-maimai-fork/lizi-mods | folium-compound 索引（chthollyphile/folium-compound community.json，mods/community/lizi-701-daw-lens 副本，只讀未執行）登記來源 commit 5f3db87；模組 LICENSE AGPL-3.0 全文、README 來源表載 LIZI 形態 woshi32s「作者授權公開使用並标注来源」、模組整體 AGPL-3.0 © 2026 furry-maimai-fork；上游舞台檔 `701-daw-tracker-lens.html` 在 66f66c0 為 0 byte、以 stage.mjs 內嵌原版 HTML 為準。2026-12-27 空檔補移植第 4 批移植、舊原創刪除，見 NOTICE「empty-stage backfill batch 4」 |
| 像素奇旅（`pixel-odyssey`） | LIZI 702 像素奇旅（`lizi-702-pixel-odyssey`） | furry-maimai-fork | 已移植（LIZI 空檔補移植第 4 批） | AGPL-3.0（逐模組 LICENSE 全文、client.mjs SPDX AGPL-3.0-or-later）；https://github.com/furry-maimai-fork/lizi-mods | folium-compound 索引（chthollyphile/folium-compound community.json，mods/community/lizi-702-pixel-odyssey 副本，只讀未執行）登記來源 commit 80d2dd5；模組 LICENSE AGPL-3.0 全文、README 來源表載 LIZI 形態 woshi32s「作者授權公開使用並标注来源」、模組整體 AGPL-3.0 © 2026 furry-maimai-fork；上游舞台檔 `702-mario-voxel-odyssey.html` 在 66f66c0 為 0 byte、以 stage.mjs 內嵌原版 HTML 為準。2026-12-27 空檔補移植第 4 批移植、舊原創刪除，見 NOTICE「empty-stage backfill batch 4」 |
| 光柵字境（`raster-word-realm`） | LIZI 714 光栅字境（`lizi-714-optical-diffraction`） | furry-maimai-fork | 已移植（LIZI 空檔補移植第 4 批） | AGPL-3.0（逐模組 LICENSE 全文、client.mjs SPDX AGPL-3.0-or-later）；https://github.com/furry-maimai-fork/lizi-mods | folium-compound 索引（chthollyphile/folium-compound community.json，mods/community/lizi-714-optical-diffraction 副本，只讀未執行）登記來源 commit 80d2dd5；模組 LICENSE AGPL-3.0 全文、README 來源表載 LIZI 形態 woshi32s「作者授權公開使用並标注来源」、模組整體 AGPL-3.0 © 2026 furry-maimai-fork；上游舞台檔 `714-optical-diffraction.html` 在 66f66c0 為 0 byte、以 stage.mjs 內嵌原版 HTML 為準。2026-12-27 空檔補移植第 4 批移植、舊原創刪除，見 NOTICE「empty-stage backfill batch 4」 |
| 手寫（`handwriting`） | LIZI 715 手写（`lizi-715-handwriting`） | furry-maimai-fork | 已移植（LIZI 空檔補移植第 4 批） | AGPL-3.0（逐模組 LICENSE 全文、client.mjs SPDX AGPL-3.0-or-later）；https://github.com/furry-maimai-fork/lizi-mods | folium-compound 索引（chthollyphile/folium-compound community.json，mods/community/lizi-715-handwriting 副本，只讀未執行）登記來源 commit 80d2dd5；模組 LICENSE AGPL-3.0 全文、README 來源表載 LIZI 形態 woshi32s「作者授權公開使用並标注来源」、模組整體 AGPL-3.0 © 2026 furry-maimai-fork；上游舞台檔 `715-handwriting.html` 在 66f66c0 為 0 byte、以 stage.mjs 內嵌原版 HTML 為準。2026-12-27 空檔補移植第 4 批移植、舊原創刪除，見 NOTICE「empty-stage backfill batch 4」 |
| 空間遊走之線（`spatial-wandering-line`） | LIZI 716 空间游走之线（`lizi-716-walking-line`） | furry-maimai-fork | 已移植（LIZI 空檔補移植第 4 批） | AGPL-3.0（逐模組 LICENSE 全文、client.mjs SPDX AGPL-3.0-or-later）；https://github.com/furry-maimai-fork/lizi-mods | folium-compound 索引（chthollyphile/folium-compound community.json，mods/community/lizi-716-walking-line 副本，只讀未執行）登記來源 commit 80d2dd5；模組 LICENSE AGPL-3.0 全文、README 來源表載 LIZI 形態 woshi32s「作者授權公開使用並标注来源」、模組整體 AGPL-3.0 © 2026 furry-maimai-fork；上游舞台檔 `716-walking-line-xz.html` 在 66f66c0 為 0 byte、以 stage.mjs 內嵌原版 HTML 為準。2026-12-27 空檔補移植第 4 批移植、舊原創刪除，見 NOTICE「empty-stage backfill batch 4」 |
| 暗工業檔案（`dark-industrial-archive`） | LIZI 717 暗工业档案（`lizi-717-industrial-archive`） | furry-maimai-fork | 已移植（LIZI 空檔補移植第 4 批） | AGPL-3.0（逐模組 LICENSE 全文、client.mjs SPDX AGPL-3.0-or-later）；https://github.com/furry-maimai-fork/lizi-mods | folium-compound 索引（chthollyphile/folium-compound community.json，mods/community/lizi-717-industrial-archive 副本，只讀未執行）登記來源 commit 80d2dd5；模組 LICENSE AGPL-3.0 全文、README 來源表載 LIZI 形態 woshi32s「作者授權公開使用並标注来源」、模組整體 AGPL-3.0 © 2026 furry-maimai-fork；上游舞台檔 `717-klein1024-archive.html` 在 66f66c0 為 0 byte、以 stage.mjs 內嵌原版 HTML 為準。2026-12-27 空檔補移植第 4 批移植、舊原創刪除，見 NOTICE「empty-stage backfill batch 4」 |
| 信號撕裂（`signal-tear`） | LIZI 720 信号撕裂（`lizi-720-signal-tear`） | furry-maimai-fork | 已移植（LIZI 空檔補移植第 4 批） | AGPL-3.0（逐模組 LICENSE 全文、client.mjs SPDX AGPL-3.0-or-later）；https://github.com/furry-maimai-fork/lizi-mods | folium-compound 索引（chthollyphile/folium-compound community.json，mods/community/lizi-720-signal-tear 副本，只讀未執行）登記來源 commit 80d2dd5；模組 LICENSE AGPL-3.0 全文、README 來源表載 LIZI 形態 woshi32s「作者授權公開使用並标注来源」、模組整體 AGPL-3.0 © 2026 furry-maimai-fork；上游舞台檔 `720-cyber-glitch-crt.html` 在 66f66c0 為 0 byte、以 stage.mjs 內嵌原版 HTML 為準。2026-12-27 空檔補移植第 4 批移植、舊原創刪除，見 NOTICE「empty-stage backfill batch 4」 |
| 動感波光（`dynamic-wave-glow`） | 动感波光（`wave-light`） | pomepii | 可直接移植 | MIT；https://github.com/Zhangyx0824/folia-mod-wave-light | README 連結 wave-light/LICENSE 標示 MIT（模組子目錄 LICENSE） |
| 跳一跳（`jump-jump`） | 跳一跳歌词特效（`visualizer-jump`） | tumuyan | 可直接移植 | AGPL-3.0（證據較弱）；https://cnb.cool/ai-zoomer/fork-from/folia | 來源為 Folia fork（cnb.cool），repo 根 LICENSE 為 AGPL-3.0 全文，模組在 mods/ 下未見獨立授權聲明；移植前建議再向作者 tumuyan 確認。2026-12-27 實查 cnb HEAD 72aba91 `mods/` 無此模組本體，跳過維持原創（見移植進度收尾） |
| 甜甜歌詞（`sweet-lyrics`） | 甜甜歌词（`sweet-lyrics`） | WJK | 可直接移植 | MIT；https://github.com/zgp2686/sweet-lyrics | repo 根 LICENSE：MIT © 2026 WJK；內嵌呆萌手寫體為 SIL OFL 1.1，移植不含字體檔 |
| 雙語·注音歌詞（`bilingual-ruby`） | 双语 · 注音歌词（`bilingual-ruby-lyrics`） | Rizum | 可直接移植 | AGPL-3.0-or-later；https://github.com/Rizumu85/folia-bilingual-ruby-lyrics | repo 根 LICENSE AGPL-3.0 全文，README 明載 AGPL-3.0-or-later |
| 空白（`blank-stage`） | 空白 Blank（`blank`） | furry-maimai-fork | 可直接移植 | AGPL-3.0；https://github.com/furry-maimai-fork/blank | repo 根 LICENSE AGPL-3.0 全文，README 明載整體 AGPL-3.0；上游 Folia-CE 社區版 AGPL-3.0 |
| 流動字幕·簡單（`flowing-captions-simple`） | 流动字幕 · 简单配置版（`lyrics-motion-picker`） | NaLuna（Folia 适配） | 不可移植 | 自訂 Folia-only 授權；https://github.com/NalunaDev/Folia-Lyrics-Motion | repo LICENSE 明文：僅限 Folia 使用、禁止將代碼用於其他專案/壁紙版/銷售/再上傳（原作 Il-Kikkinu Kinetic Lyrics，NaLuna 適配）。維持原創 |
| 流動字幕·完全（`flowing-captions-full`） | 流动字幕 · 完全自定义（`lyrics-motion-custom`） | NaLuna（Folia 适配） | 不可移植 | 自訂 Folia-only 授權；https://github.com/NalunaDev/Folia-Lyrics-Motion | repo LICENSE 明文：僅限 Folia 使用、禁止將代碼用於其他專案/壁紙版/銷售/再上傳（原作 Il-Kikkinu Kinetic Lyrics，NaLuna 適配）。維持原創 |

## 移植進度

- 第一批（2026-12-27）：虹光（aurora）、52Hz（hz52）、文閃（text-flash）、
  星潮·銀河（star-tide）、MiSide 掉落（miside-drop）、淨屏（clean-screen）
  已照原碼排版/配色/動畫邏輯/參數移植取代原創版（CSS 移植層，見 NOTICE 與
  docs/lyric-styles.md「Folium 模組移植」節）。空白（blank-stage）與淨屏同源，
  為保留兩者區隔維持原創顯示歌詞版，未跟著改成全空。
- 第二批（2026-12-27）：話語/摘星/月落星階/流麻閃粉/失真頻道/
  像素旅途（zilux2-folia 六模組，AGPL-3.0-only）已移植取代原創版。
- 第三批（2026-12-27）：換景/活字/字潮/糖果飛行/雙語·注音/花箋
  已移植取代原創版。
- 第四批（2026-12-27）：提示詞/JIZURA 文字 PV/動字實驗台/黑膠唱片/
  波光/動感波光已移植取代原創版（波光與動感波光同源 wave-light，
  以亮度/速度參數區隔）。
- 第五批（2026-12-27）：IronTime/已發送/甜甜歌詞/阿虞已移植
  取代原創版。
- 收尾（2026-12-27）：可直接移植 31 種中已移植 28 種。空白
  （blank-stage）與淨屏同源，為保留區隔維持原創。巨幕
  （mega-screen）與跳一跳（jump-jump）跳過：2026-12-27 實查
  來源 cnb.cool/ai-zoomer/fork-from/folia HEAD（72aba91），
  根 LICENSE 為 AGPL-3.0 全文，但 `mods/` 下並無 cinerama /
  visualizer-jump 模組本體（僅 Folia 官方範例等），授權證據
  無法加強且無源可搬，維持原創；待作者 tumuyan 明確授權或
  模組來源出現後再評估。不可移植 67 種與查不到 1 種維持原創。
- LIZI 原版第 1 批（共 8 批，2026-12-27）：依 woshi32s/liziair
  README 的 AGPL-3.0 明確聲明（無 LICENSE 檔、package.json MIT
  矛盾一併註明，見 NOTICE）自原版舞台碼（commit 66f66c0）
  移植代碼雨 027／靜雪 008／餘燼 010／星際歌詞 002／
  粒子歌詞 001／CSS 立方體 031 共 6 種取代原創版；
  彈簧詩行 663 與已發送·iOS 26 669 的舞台檔為 0 byte
  空檔，無原碼可對照，維持原創。SW `static-v48`。
- LIZI 原版第 2 批（共 8 批，2026-12-27）：依同一 README
  AGPL-3.0 聲明自原版舞台碼（commit 66f66c0）移植電蝕刻痕
  067／霜花結晶 083／生物螢光 099／鈷藍網格 305／積木字牆
  510／重字 514／琉璃幻境 519／雷暴雲砧 542 共 8 種取代
  原創版（無空檔跳過；514/519/542 內嵌 Three.js 不搬，
  雷暴閃電長週期單次亮起、亮度封頂）。SW `static-v49`。

- LIZI 原版第 7+8 批（共 8 批，2026-12-27，收尾）：681/683/
  685/686/690/696/697/699 與 700/701/702/714/715/716/717/720
  上游舞台檔皆 0 byte 空檔、社區 lizi-mods（6d6768c，最高
  lizi-631）無模組本體，16 種全維持原創不編造。cnb.cool
  fork（HEAD 72aba91）`mods/` 僅官方範例，巨幕/跳一跳/
  多巴胺與 32 種空檔 LIZI 皆無本體。最終：Folium 已移植
  28 種＋LIZI 已移植 32 種；未搬 35 種（LIZI 空檔 32＋流動
  字幕 3）＋查不到 1 種（多巴胺）＋可搬未搬 3 種（巨幕/
  跳一跳無本體、空白保留區隔）。SW `static-v54`。

- 原創殘留清理（2026-12-27）：Folium 28 種＋LIZI 第 1/2 批
  14 種舊原創主舞台/預覽/專屬 keyframes 已刪除（999 條
  規則、1333 個選擇器、66 個 keyframes），只留移植層＋
  共用規則；sent 對照 woshi32s/folia-mod-lizi-imessage-504
  （MIT，14e03a2）內容完整（藍氣泡/灰歷史/靈動島/語音條/
  黑舞台，八機位等宿主功能 CSS 近似）。最終未搬清單：
  LIZI 空檔 32 種、流動字幕 3 種（Folia-only 授權）、
  多巴胺 1 種（查不到來源）、巨幕/跳一跳（cnb fork 無
  本體）、空白（與淨屏同源保留區隔）。

## 波2 vendor 結果（2026-12-27）

使用者明確同意後，原有 92 種中 91 種已 vendor 模組本體
（阿虞 folium:2＋main＋原生 exe 不相容，未搬維持既有渲染），
另新增市場 visualizer 5 種：Cocteau Dreams（kisu-nitai，MIT）、
Go Code Lyrics（AGPL-3.0）、言叶（2025Bigeye，MIT）、
铁树银花（YNXLDSMJT，MIT）、房间（furry-maimai-fork，AGPL-3.0）。
未搬：流動字幕 3（Folia-only）、多巴胺（查不到）、巨幕/跳一跳
（無本體）、空白（保留區隔）、阿虞（不相容）；新增候選未搬：
antialias-ssaa-msaa（非樣式、無 LICENSE）、bpm-style-director/
lyric-style-switcher/random-pool-plus（切換器非樣式）、
stellar-stub（folium:2 契約）。逐模組登記見 NOTICE 與
docs/folium-host.md 波2節。

## 市場快照更正（2026-12-28）

前文按 2026-12-27 對 cnb fork 的 HEAD 檢查，記錄巨幕與跳一跳
「無本體」。重新檢查 folium-compound HEAD `6002aeb` 時，市場已
收錄完整模組副本：cinerama 1.0.1（source commit
`a75b8f18f6a9f2f17e5538fc3797a7e43bedd3cd`）與
visualizer-jump 1.3.0（`3994f22a9a0a82eccbca09e6d362084d5b4ece46`）。
兩者來源 repo 根目錄 AGPL-3.0，模組目錄沒有獨立 LICENSE；已於
2026-12-28 原樣 vendor 執行檔與 import 圖，並在 `NOTICE` 登記根
授權、作者、版本和來源 commit。

同一快照新增 stellar-stub 0.1.3，套件內有 AGPL-3.0 LICENSE，
已 vendor 其 client 與 `src/` 相依模組並接上 `stellar-stub` 樣式。
此模組宣告 Folium 2；玩家面板分頁在本宿主不提供 UI，歌詞動畫則
走現有兼容介面，需再做瀏覽器實際播放確認。

重新分類後，未搬入的市場項目是四個非動畫工具／調度模組，以及
兩個流動字幕變體。後兩者的 LICENSE 明文限定只能用於 Folia、
禁止將程式碼用在其他專案或重新上傳；這是自訂限制性許可，並非
OSI 開源授權。GitHub 公開託管不會改變 LICENSE 條款。
