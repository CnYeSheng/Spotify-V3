# 舞台歌詞樣式系統 — 盤點與分批計畫

## 授權與原創聲明

Folia 為 AGPL-3.0 專案。本專案**只盤點名稱、概念與效果方向等事實資訊**
（公開 README、更新記錄、Folium 模組市場公開清單）；
所有視覺設計、動畫、概念描述與程式碼皆為原創，未複製任何 Folia 或
模組作者的程式碼、CSS、美術素材或主題 JSON 原文。

## 盤點口徑（2026-12-26 公開來源查證）

- **Folia 內建樣式 19 種**：v0.7.22 公開清單 15 種（流光、心象、雲階、
  浮名、莫奈、群唱、傾訴、回環、鏡台、時計、商籟、凝彩、繪光、花火、
  靜止）＋ v0.7.24 霧箋、町景 ＋ v0.7.29 隱喻 ＋ v0.8.3 調諧。
  來源：Folia 官方更新記錄頁（整理自 GitHub Releases）與 README
  「部分主題預覽」。內建總數與截圖的 44 不符，原因見下。
- **截圖 44 = 內建 19 + 使用者已安裝的模組樣式**，是個人清單而非
  官方總數：原已知 22 種中，換景、提示詞、動字實驗台即為 Folium
  模組（市場公開清單可查）；模組市場的歌詞動畫總量遠多於 44
  （例如 LIZI 系列單一系列就數十種），無法也不應全數收錄。
- 本註冊表維持 **44 列盤點口徑**（`STYLES` 44 + 經典列表 = `ALL_STYLES` 45）：
  原已知 22 種（內建 19 + 模組 3）＋ 本次自模組市場公開清單補齊
  22 種模組樣式名稱（話語、黑膠唱片、巨幕、摘星、波光、活字、
  字潮、文閃、星潮·銀河、月落星階、流麻閃粉、糖果飛行、失真頻道、
  像素旅途、流動字幕、淨屏、代碼雨、靜雪、餘燼、星際歌詞、
  粒子歌詞、彈簧詩行）。市場其餘樣式（LIZI 其餘形態、年輪/虹光
  官方範例等）未收錄，之後若要擴充再逐批盤點，不預先編造。
- 來源欄：`folia-builtin` = Folia 內建；`folia-mod` = Folium 模組市場；
  `project` = 本專案既有（經典列表）。
- 狀態：`implemented` = 已實作可選；`planned` = 已盤點、面板顯示
  「即將推出」不可選。目前 **34/45 implemented**（經典列表 1 +
  第一至四批各 5 + 第五批 2 + 第六批 6 + 第七批 5），planned 11 種。
- 分組：列表系 / 舞台大字系 / 粒子光效系 / 紙感拼貼系 / 3D透視系 / 場景系。

## 主題系統盤點（Folia 公開文件）與本專案對應

- **AI 配色**：Folia 以歌曲情緒/歌詞經 AI 服務商生成沉浸式背景與
  視覺參數，主題可快取、雲同步、Theme Park 編輯明暗雙主題與
  逐字顏色、JSON 匯入匯出。本專案不接 AI 金鑰（費用考量），
  以「依封面取色自動主題」對應無金鑰路徑（Folia 亦有封面取色
  生成方向）：canvas 取主色/強調色生成配色，見下方實作節。
- **背景模式**：Folia 公開文件列 common / nomand（漫遊）/ latent
  （潛影）/ sora（空）/ url / monet 等背景，另有視頻層、透明背景。
  本專案背景三層（配色/背景/歌詞動畫）既有 solid/gradient/
  cover-blur/image；本次新增 Folia 風格預設 6 組（空・Sora、漫遊、
  潛影 Latent、莫奈池、雨夜町、剪報紙感，配色原創），預設共 16 組。
- **模組市場主題類別**：市場分類含歌詞動畫、背景與壁紙、歌詞樣式、
  播放頁圖層、音源、AI 等；主題相關以背景/壁紙與歌詞動畫模組為主，
  無獨立「主題包」類別可盤點（查無如實記錄）。

## 盤點表（45 列）

| # | 名稱 | 一句原創概念描述 | 分組 | 來源 | 狀態 |
|---|------|------------------|------|------|------|
| 0 | 經典列表 | 整首歌詞直向列表捲動，目前句放大清晰、遠句漸糊漸淡，逐字軟邊填色。 | 列表系 | project | implemented |
| 1 | 換景 | 復古紙感舞台，段落切換時更換布景（橫線紙、線場、剪報拼貼輪換），大字逐字點亮。 | 紙感拼貼系 | folia-mod | implemented（第一批） |
| 2 | 流光 | 大字置中，逐字以流動光澤填色並帶光暈，整行緩慢呼吸浮動，背景有光帶掃過。 | 粒子光效系 | folia-builtin | implemented（第一批） |
| 3 | 心象 | 單字錯落散布如思緒碎片，目前字放大發光，背景脈動光暈隨唱句起伏。 | 舞台大字系 | folia-builtin | implemented（第一批） |
| 4 | 雲階 | 詞塊沿階梯錯落下行，目前句登上亮階，前後句停在淡色階面上。 | 3D透視系 | folia-builtin | implemented（第一批） |
| 5 | 隱喻 | 雜誌拼貼式大字壓在色塊與半調網點上，硬切轉場，逐字反色標示進度。 | 紙感拼貼系 | folia-builtin | implemented（第一批） |
| 6 | 調諧 | 收音機調頻舞台：頻率刻度與波形線在背景掃描，目前句如鎖定電台般清晰，待唱字帶輕微雜訊。 | 粒子光效系 | folia-builtin | implemented（第三批） |
| 7 | 商籟 | 十四行詩頁排版：襯線大字、段內行號與首字放大，逐字如墨跡在紙面落定。 | 舞台大字系 | folia-builtin | implemented（第二批） |
| 8 | 凝彩 | 字詞由彩色光暈凝聚成形，目前字飽和發光，唱過的字留下主題色痕。 | 粒子光效系 | folia-builtin | implemented（第三批） |
| 9 | 繪光 | 深色光繪舞台：逐字如光筆書寫，字後拖著光軌殘影，唱過處留柔光。 | 粒子光效系 | folia-builtin | implemented（第三批） |
| 10 | 花火 | 夜空大字舞台：換句與目前字觸發煙火粒子綻放，粒子量依強度與裝置封頂。 | 粒子光效系 | folia-builtin | implemented（第三批） |
| 11 | 町景 | 暖色夕景與町屋屋簷剪影的場景舞台，歌詞如招牌字掛在窗光之間逐字亮燈。 | 場景系 | folia-builtin | implemented（第四批） |
| 12 | 霧箋 | 半透明霧面紙箋置中，字如墨在霧中逐漸清晰，待唱字霧化模糊、邊緣霧氣流動。 | 紙感拼貼系 | folia-builtin | implemented（第四批） |
| 13 | 提示詞 | 終端機提詞：等寬字逐字打字出現，提示符前綴與閃爍游標，前後句如指令紀錄。 | 舞台大字系 | folia-mod | implemented（第二批） |
| 14 | 動字實驗台 | 動態字體實驗台：字詞隨進度拉伸、傾斜、彈跳與錯位，強度決定變形幅度。 | 舞台大字系 | folia-mod | implemented（第二批） |
| 15 | 浮名 | 歌詞如浮水印名牌漂浮：字詞緩慢漂移浮沉、半透明疊層，目前字浮出清晰。 | 舞台大字系 | folia-builtin | implemented（第二批） |
| 16 | 莫奈 | 印象派睡蓮池色塊筆觸緩慢漂移，字帶油彩柔焦，目前字清晰如畫面焦點。 | 場景系 | folia-builtin | implemented（第四批） |
| 17 | 群唱 | 多行歌詞如聲部層疊同時在場，目前句主聲部突出，字詞波浪起伏如合唱呼吸。 | 列表系 | folia-builtin | implemented（第四批） |
| 18 | 傾訴 | 近距離私語：大字偏左下，逐字如耳語逐個浮現，輕微呼吸縮放與暗角。 | 舞台大字系 | folia-builtin | implemented（第二批） |
| 19 | 回環 | 歌詞沿環形軌道流動：字詞排成弧線繞環而行，目前字在環上高亮，前後句停在環的上下緣。 | 3D透視系 | folia-builtin | implemented（第五批） |
| 20 | 鏡台 | 鏡面檯面舞台：大字下方鏡像倒影漸隱，鏡面光澤掃過，逐字點亮同步映在鏡中。 | 3D透視系 | folia-builtin | implemented（第五批） |
| 21 | 時計 | 圓形錶盤刻度舞台，指針隨歌曲與本句進度轉動，歌詞置中、逐字如秒針跳格。 | 場景系 | folia-builtin | implemented（第四批） |
| 22 | 靜止 | 極簡靜止舞台：置中大字幾乎不動，僅目前句淡入淡出，給想安靜讀詞的人。 | 列表系 | folia-builtin | implemented（第三批） |
| 23 | 話語 | 整首歌如一段聊天記錄：目前句是發出的訊息氣泡逐字點亮，前後句是上下訊息，底部有輸入框感的節奏。 | 列表系 | folia-mod | implemented（第六批） |
| 24 | 黑膠唱片 | 封面作碟心的黑膠舞台：唱片紋路環繞、唱臂斜落，歌詞沿碟面弧線逐字亮起。 | 場景系 | folia-mod | implemented（第六批） |
| 25 | 巨幕 | LED 大屏舞台：點陣底紋與跑馬燈帶，巨字逐字點亮如戶外廣告屏。 | 舞台大字系 | folia-mod | implemented（第六批） |
| 26 | 摘星 | 銀河星塵舞台：星點沿旋臂緩轉，目前字如星光聚攏發亮，唱過的字留下星軌。 | 粒子光效系 | folia-mod | implemented（第六批） |
| 27 | 波光 | 左右同心圓波紋隨封面主色呼吸擴散，歌詞與超大水印詞置中逐字泛光。 | 粒子光效系 | folia-mod | implemented（第六批） |
| 28 | 活字 | 鉛字字盤舞台：字詞如活字模逐個壓印上紙，帶墨色邊框與印刷錯位感。 | 紙感拼貼系 | folia-mod | implemented（第六批） |
| 29 | 字潮 | 深海潮汐舞台：字詞沿波峰波谷起伏，目前字如浪尖泛起泡沫光，背景雙層潮帶緩慢橫移。 | 舞台大字系 | folia-mod | implemented（第七批） |
| 30 | 文閃 | 海報色塊舞台：實心字與鏤空字鏈式交替，目前字翻成強調色塊，換句硬切進場不頻閃。 | 舞台大字系 | folia-mod | implemented（第七批） |
| 31 | 星潮·銀河 | 星海流星背景中，歌詞字在隨機位置放大浮現再淡出（待實作）。 | 粒子光效系 | folia-mod | planned |
| 32 | 月落星階 | 沿螺旋階梯穿過月相與星海，歌詞沿弧逐字點亮（待實作）。 | 3D透視系 | folia-mod | planned |
| 33 | 流麻閃粉 | 流體顏料與閃粉微片漂浮，逐字入場帶景深（待實作）。 | 粒子光效系 | folia-mod | planned |
| 34 | 糖果飛行 | 糖衣立體字在分層糖果場景中失重漫遊（待實作）。 | 3D透視系 | folia-mod | planned |
| 35 | 失真頻道 | 電視塔與故障切換的頻道舞台，歌詞分屏閃爍（待實作）。 | 場景系 | folia-mod | planned |
| 36 | 像素旅途 | 像素風景間穿行，踩著歌詞字前進的冒險舞台（待實作）。 | 場景系 | folia-mod | planned |
| 37 | 流動字幕 | 動態排版字幕：四種構圖逐句輪換（置中/靠左/靠右/錯落），逐字跟拍點亮並帶字幕底線。 | 舞台大字系 | folia-mod | implemented（第七批） |
| 38 | 淨屏 | 淨屏模式：全螢幕不渲染歌詞與翻譯、只留封面背景與一條細進度線，嵌入列表仍可讀全部歌詞。 | 列表系 | folia-mod | implemented（第七批） |
| 39 | 代碼雨 | 字元如雨落下，歌詞在代碼瀑布中逐字浮現（待實作）。 | 粒子光效系 | folia-mod | planned |
| 40 | 靜雪 | 雪花靜落的透明舞台，歌詞在雪幕後逐字清晰（待實作）。 | 場景系 | folia-mod | planned |
| 41 | 餘燼 | 餘燼火星緩升，歌詞字帶燃燒邊緣逐字亮起（待實作）。 | 粒子光效系 | folia-mod | planned |
| 42 | 星際歌詞 | 星際空間中歌詞字漂浮遠近，逐字如訊號亮起（待實作）。 | 粒子光效系 | folia-mod | planned |
| 43 | 粒子歌詞 | 歌詞由粒子聚散成形，唱到的字粒子綻放（待實作）。 | 粒子光效系 | folia-mod | planned |
| 44 | 彈簧詩行 | 詩行如彈簧：字詞沿螺旋相位錯落，目前字彈跳過衝再回彈落定，兩側有彈簧軌線。 | 舞台大字系 | folia-mod | implemented（第七批） |

## 分批計畫

每批約 5 種舞台樣式，沿用同一套舞台層（目前句/前後句/逐字進度/翻譯/間奏/段落/強度），
只新增該批的 DOM 結構與 CSS；實作後把註冊表狀態改為 `implemented` 並補預覽樣式。

| 批次 | 內容 | 狀態 |
|------|------|------|
| 第一批 | 舞台層基礎（容器/選擇面板/強度/持久化/段落切分）＋ 換景、流光、心象、雲階、隱喻（＋經典列表共 6 種可選） | 已實作 |
| 第二批 | 舞台大字系：浮名、傾訴、商籟、提示詞、動字實驗台（累計 11/45 implemented） | 已實作 |
| 第三批 | 粒子光效系：調諧、凝彩、繪光、花火 ＋ 列表系：靜止（累計 16/45 implemented） | 已實作 |
| 第四批 | 紙感拼貼系：霧箋 ＋ 場景系：町景、莫奈、時計 ＋ 列表系：群唱（累計 21/45 implemented） | 已實作 |
| 第五批 | 3D透視系：回環、鏡台（累計 23/45 implemented） | 已實作 |
| 第六批 | 盤點補齊 22 種模組樣式，實作話語、黑膠唱片、巨幕、摘星、波光、活字（累計 29/45）＋ Folia 風格主題預設 6 組＋封面取色自動主題 | 已實作 |
| 第七批 | 字潮、文閃、流動字幕、彈簧詩行、淨屏（累計 34/45） | 本次實作 |
| 第八批（計畫） | 星潮·銀河、代碼雨、靜雪、餘燼、星際歌詞、粒子歌詞（粒子系，需 Canvas 預算封頂） | 待實作 |
| 第九批（計畫） | 月落星階、糖果飛行、失真頻道、像素旅途、流麻閃粉（3D/場景系，CSS 偽 3D 降級） | 待實作 |
| 後續盤點 | 模組市場其餘樣式（LIZI 其餘形態等）未收錄；擴充前先盤點名稱/來源再排批 | 待確認 |

## 第一批實作要點

- 純邏輯在 `public/js/modules/lyric-styles.js`（UMD，Node 可測）：註冊表、段落切分
  （間奏/空行/時間間隔 > 7 秒斷段）、強度參數（calm/normal/chaotic）、設定讀寫
  （localStorage key `lyric-style-settings-v1`，預設 classic，planned 樣式不可被選入設定）。
- 舞台層在 `public/index.html`（容器＋「樣式」按鈕＋選擇面板）與 `public/script.js`
  （`updateLyricsHighlight` 餵入目前句/前後句/逐字進度/翻譯/間奏/時間）；
  選 classic 時舞台隱藏、列表行為與先前版本完全一致。
- 樣式 CSS 附加於 `public/styles.css` 檔尾，吃主題變數
  （`--primary` / `--accent` / `--text` / `--lyric-active` 等），淺色主題可讀；
  `prefers-reduced-motion` 時無位移動畫。
- 效能：舞台 DOM 只在句/字/段落變化時更新，逐字進度量化到 5% 格。
- 換景另有「透明背景」開關（面板 checkbox，持久化），關閉紙紋布景底色。

## 第二批實作要點（舞台大字系 5 種，累計 11/45 implemented）

- 沿用第一批舞台層：註冊表狀態改 `implemented` 後面板自動可選，強度
  （calm/normal/chaotic）、localStorage、主題變數、reduced-motion、翻譯行、
  間奏、長句縮字皆共用；未動 `lyrics/` 後端與既有 6 種行為。
- 五種原創視覺（CSS 在 `public/styles.css` 第二批節，面板預覽同步新增）：
  - 浮名：字詞以 `--wi` 相位錯開緩慢漂移浮沉，待唱半透明＋疊影，目前字
    放大浮出並帶光暈，前後句如浮水印淡字。
  - 傾訴：大字偏左下、暗角背景，未唱字模糊近隱形，逐字如耳語浮現，
    整行輕微呼吸縮放，翻譯行以破折號引出。
  - 商籟：詩頁紙面＋雙線框，襯線大字、段內行號（`data-line-no`）、
    首字放大（`.stage-dropcap`），逐字如墨跡由淡轉濃。
  - 提示詞：終端機面板＋掃描線，等寬字逐字打字出現（待唱隱形保留版面），
    `> ` 提示符、閃爍方塊游標、目前字反色，前後句如指令紀錄、翻譯如註解。
  - 動字實驗台：方格紙實驗台背景，字詞依序號方向拉伸/傾斜/彈跳/錯位，
    目前字變形最強，唱過的字微斜落定；強度直接放大變形幅度，
    chaotic 最誇張但幅度有上限仍可讀。
- 無逐字資料退化：五種皆把整行拆成字元 span（上限 240 字元，超過退回
  整行進度），依整行進度量化到 5% 格逐個揭示（`revealedCount` 純函數，
  只更新變化區間）；有逐字資料時用既有 waiting/active/passed 狀態。
- 效能比照第一批：DOM 只在句/段落/狀態變化時重建，進度量化後才寫入。

## 第三批實作要點（粒子光效系＋靜止，累計 16/45 implemented）

- 沿用舞台層：註冊表狀態改 `implemented` 後面板自動可選，強度
  （calm/normal/chaotic）、localStorage、主題變數、reduced-motion、翻譯行、
  間奏、長句縮字、手機版面皆共用；未動 `lyrics/` 後端與既有 11 種行為。
- 五種原創視覺（CSS 在 `public/styles.css` 第三批節，面板預覽同步新增）：
  - 調諧：頻率刻度尺＋波形弧線背景，待唱字輕微雜訊抖動與模糊，
    目前字鎖定清晰並帶底線，換句掃頻 clip 過渡，間奏點改刻度棒。
  - 凝彩：主題色光暈背景緩慢凝聚（saturate/blur 呼吸），待唱字是
    透明字＋彩色光暈霧影，目前字與唱過字以主色/強調色漸層凝實。
  - 繪光：深色光繪底（淺色主題也維持深底暖白字保對比），目前字
    光筆亮度＋字後光軌殘影（`::after` 漸層拖尾），唱過處留柔光。
  - 花火：夜空星點底＋置中大字，Canvas 粒子在換句（舞台中央）與
    目前字切換（該字位置）綻放；整行退化時每 25% 進度一發。
  - 靜止：置中大字整行呈現（不拆字、不逐字變色），僅換句 620ms
    淡入，間奏點不呼吸；強度幾乎不影響，給安靜閱讀。
- 花火粒子效能與生命週期（`particleBudget` 純函數，Node 可測）：
  粒子上限 calm/normal/chaotic = 70/130/220、單發 18/30/48，
  窄螢幕（<768px）降載至 55%，Canvas DPR 上限 1.5/2/2；
  `prefers-reduced-motion` 預算歸零且不啟動 rAF。切走樣式、切回
  classic、頁面隱藏（visibilitychange）、暫停、粒子自然消散時
  都取消 rAF 並清畫布，不留背景迴圈；ResizeObserver 只重設畫布尺寸。
- 無逐字資料退化：調諧/凝彩/繪光/花火拆字元逐個揭示（同第二批，
  上限 240 字元）；靜止刻意整行呈現。翻譯行、間奏、長句縮字共用。

## 第四批實作要點（霧箋/町景/莫奈/時計/群唱，累計 21/45 implemented）

- 沿用舞台層：註冊表狀態改 `implemented` 後面板自動可選，強度
  （calm/normal/chaotic）、localStorage、主題變數、reduced-motion、翻譯行、
  間奏、長句縮字、手機版面皆共用；未動 `lyrics/` 後端與既有 16 種行為。
  planned 剩 24 列 = 已知 2 種（回環、鏡台）+ 名稱待確認 22 列。
- 五種原創視覺（CSS 在 `public/styles.css` 第四批節，面板預覽同步新增）：
  - 霧箋：半透明霧面紙箋置中（固定淺紙色＋深墨字，深/淺主題皆可讀），
    待唱字霧化模糊、目前字清晰如墨跡落定，邊緣兩層霧團緩慢漂移。
  - 町景：暖色夕景漸層＋原創 clip-path 町屋屋簷剪影＋窗光小矩形呼吸，
    目前句是發光招牌框、逐字亮燈，前後句是左右小招牌。
  - 莫奈：睡蓮池多層 radial-gradient 色塊（吃主題色衍生）＋點描筆觸層
    反向緩漂、底部蓮葉花點，待唱字油彩柔焦、目前字清晰如畫面焦點。
  - 時計：圓形錶盤（conic 漸層 60/12 格刻度環＋遮罩）置中，歌詞在
    盤面中央，逐字如秒針跳格標示（目前字放大＋強調色底線）。
  - 群唱：五個聲部同時在場——外聲部（前後第二句，小字淡色）＋前後句
    （左右錯位、主題色偏色）＋目前句主聲部大字突出，字詞以 `--wi`
    相位波浪起伏、聲部透明度呼吸如合唱換氣。
- 時計指針不改餵入介面：`clockAngles` 純函數（`lyric-styles.js`，Node 可測）
  只用舞台已有的 now/本句起訖/歌曲長度/句序推導——秒針 = 本句（間奏時
  為間奏）進度量化 60 格跳格、分針 = 全曲進度一圈（長度未知退回句序
  估算）、時針 = 全曲走一個鐘點刻度。`script.js` 只在秒針格或分針整度
  變化時寫 `--clock-*-deg` CSS 變數；秒針不加過渡，整圈回繞不倒轉。
- 群唱外聲部與時計錶盤是舞台新增 DOM（`lyric-stage-prev2/next2`、
  `lyric-stage-clock`），預設 `display: none`，只在該樣式顯示；
  前後句蒐集改為各取最近兩句，其餘樣式版面與行為不變。
- 效能：背景動畫只用 transform/opacity（霧團/色塊漂移、窗光/聲部呼吸），
  模糊只在字元狀態切換時過渡，不做大面積 filter 每幀重繪；無 Canvas。
- 無逐字資料退化：五種皆拆字元逐個揭示（同第二/三批，上限 240 字元）。

## 舞台凍結修復與 music-card 同步（2026-12-26 實測回報）

- 問題：切到舞台樣式後歌詞凍結。根因鏈：舞台原本只靠
  `updateProgress` 的 rAF 迴圈餵入，而該迴圈只在 `isPlaying` 時續跑、
  且任一幀例外（在排下一幀之前拋出）就會整圈停擺；舞台目前句又信任
  外部維護的 `currentLyricIndex`，時鐘一停索引就凍結，畫面停在切換當下。
  SW 快取清單含不存在的 `/js/script.js` 使 `cache.addAll` 全批失敗、
  靜態資源又是 cache-first 且從不更新，也會造成新舊檔案混版。
- 修法：
  - 舞台自驅時鐘（120ms interval，舞台啟用期間自行餵入
    `getCurrentProgress() + lyricsTimeOffset`，切回 classic 即停）。
  - 目前句索引改由時間推導（`stageIndexForTime` 純函數，Node 可測，
    連續餵入推進有回歸測試），不依賴 `currentLyricIndex`。
  - 舞台更新與歌詞高亮例外隔離（try/catch），出錯不殺播放 rAF 時鐘。
  - 舞台初始化失敗（模組/DOM 未就緒）不標記完成，之後自動重試。
  - SW：移除不存在的 `/js/script.js`、逐檔容錯快取（不用 addAll）、
    版號 `static-v10`、靜態資源 stale-while-revalidate 背景更新；
    `test/sw-assets.test.js` 驗證清單每個路徑都存在。
- music-card 同步：切樣式時在 `html`/`body` 設 `data-lyric-style`，
  `styles.css` 檔尾依此為每種 implemented 樣式設計 `.music-card`
  變體（背景/邊框/圓角/陰影、封面形狀、曲名字體感、按鈕風格與
  舞台意象一致）；classic 維持原樣。後續新樣式在該節照樣加一組
  `html[data-lyric-style="<id>"] .music-card` 規則即可。

## 第五批實作要點（回環/鏡台，累計 23/45 implemented）

- 已知名稱 22 種至此全數實作；剩 22 列名稱待確認，等使用者提供清單。
- 回環：雙層環形軌道背景緩慢旋轉（transform，強度影響速度），目前句
  字詞依 `--wi`/`--wtotal` 沿弧線排布（離句中心越遠越下沉微旋，
  CSS `pow()` 計算），目前字在環上放大高亮，前後句停在環上下緣；
  無逐字拆字元揭示，整行退化以進度漸層填色。
- 鏡台：深色鏡面檯面（固定底＋暖白字，深/淺主題皆可讀），目前句
  以 `-webkit-box-reflect` 鏡像倒影漸隱（不支援的瀏覽器退化為檯面
  光暈），鏡面光澤斜掃動畫，逐字點亮同步映入倒影；無逐字拆字元。
- 兩種皆有對應 music-card 變體（回環：圓形封面＋環形光圈；
  鏡台：深鏡面卡＋封面倒影），面板預覽同步新增。
- 效能：只用 transform/opacity 動畫，`prefers-reduced-motion`
  停環旋轉/光澤掃描與弧線位移；SW 快取版號 `static-v11`。

## 英文逐字重疊修復（2026-12-26 截圖回報）

- 根因：逐字 token 在標準化時被 `normalizeLyricText` 逐 token trim，
  英文詞間空白（"There " 的尾端空白、純空白 token）遺失；舞台
  `.stage-word` 又無邊距，多數樣式 `inline-block` 還會吃掉尾端
  空白，英文詞黏成一團；目前字放大 1.1–1.38 倍再壓到鄰字。
  classic 靠既有 3–4px 邊距勉強遮掩，同樣受影響。
- 修法：`normalizeLyricText` 新增 `preserveSpaces` 模式（逐字 token
  清洗後補回兩端空白）；渲染層（舞台/雲階/心象/classic）把 token
  兩端空白收掉，詞間需要的空白以文字節點補在 span 之間
  （`needsWordSpace`/`wordTokenTexts` 純函數，Node 可測：
  英文還原含空白整句、中文逐字不補、標點規則）；舞台字詞預留
  `margin-inline: 0.045em`、目前字放大上限收斂至約 1.08
  （心象 1.12＋flex 間距加大、動字實驗台變形收斂、時計依強度
  上限降低），classic 放大上限 1.07 且邊距收斂為 2px；
  英文長句可在詞界換行，長詞 `overflow-wrap: anywhere` 不溢出。

## 全螢幕舞台模式（2026-12-26）

- 開關：樣式面板新增「全螢幕舞台」checkbox，**預設開**，存入既有
  `lyric-style-settings-v1` 的 `fullscreenStage` 欄位；舊設定缺欄位
  視為開，只有布林 `false` 關閉（`validateSettings` 純函數，Node 可測）。
- 啟用條件：開關開＋目前為舞台樣式（非 classic）＋播放器已顯示
  （未登入不套用，避免藏掉登入卡；登入/登出主動重套設定，
  MutationObserver 作備援）。在 classic 下開啟開關會自動切到
  上次用的舞台樣式（沒有就流光），見下方修復節。啟用時
  `html`/`body` 設 `data-lyric-fullscreen="on"`，
  CSS 全部掛在此屬性下；關開關或切 classic 完全恢復原版面。
  不使用瀏覽器 Fullscreen API，純版面全螢幕（`100dvh`）。
- 版面（原創 CSS，只參考截圖的版面概念）：舞台吃滿 viewport，
  目前句大字置中（字級 `clamp` 隨 viewport 放大、長句沿用
  `--stage-font-scale` 自動縮）、翻譯行小字在目前句下方；
  **全螢幕不顯示上下句**（`prev/next/prev2/next2` 一律
  `display:none !important`，含群唱 chorus 外聲部；非全螢幕
  上下句照舊）；背景為專輯
  封面雙層交叉淡化＋模糊（52px）＋暗化鋪滿，換歌由
  `updateTrackInfo` 與封面 `src` MutationObserver 同步，無封面
  退回主題漸層（`cssUrlValue` 只接受 http(s)/data:image/blob/
  站內路徑並跳脫引號）。各樣式布景疊在封面之上略透（opacity
  0.8–0.88，換景透明背景開關仍優先）；吃主題色的樣式在全螢幕
  改亮字保對比，紙感/錶盤固定淺底樣式維持深墨字，時計盤外
  前後句改亮字，終端機改深底。22 種舞台樣式皆適用，手機直向
  字級/間距另有收斂，橫向矮螢幕字級跟高度走。
- music-card 變底部置中藥丸控制條：小封面（48px，手機 46px）、
  歌名/歌手（單行省略）、播放控制、進度條＋時間；額外控制/
  音量/統計/專輯名收起（白名單選擇器只留封面/曲名/控制/進度
  四個直接子元素，未來新增子元素自動隱藏）。藥丸高度封頂
  `max-height:120px`（桌面與手機相同），且必須重置基礎
  `.music-card` 的 sticky `top:0`（見下方直卡修復節）。保留各樣式 music-card 配色變體（背景/
  按鈕/字體），只覆蓋形狀/尺寸/排版，透明變體墊毛玻璃底。
  窄螢幕（≤560px）藥丸只留上一首/播放/下一首。
- 入口與退出：右下浮動按鈕組（主題/樣式/退出，手機移到藥丸
  上方橫排）；樣式鈕開樣式面板（可關全螢幕開關/切 classic）、
  主題鈕開主題面板、退出鈕關開關並持久化；`Esc` 先關面板，
  無面板/彈窗時退出全螢幕。標題列、搜尋、手機分頁等其他區塊
  在全螢幕下隱藏，手機分頁切換暫停（退出後恢復）。
- SW 快取版號 `static-v12`。未動 `lyrics/` 後端。

## 全螢幕舞台修復（2026-12-26 實測回報：「開全螢幕 music-card 還在」「顯示在正中間」）

- 根因：預設樣式是 classic，而全螢幕啟用條件要求非 classic，
  在 classic 下勾「全螢幕舞台」完全沒反應、music-card 照舊。
  另有 `ensurePlayerSectionVisible` 把 playerSection 設 `grid`
  後立刻又設回 `none` 的 bug，以及 authSection 殘留 inline
  display 會誤擋全螢幕啟用。
- 修法：
  - classic 下開啟全螢幕自動切到上次用的舞台樣式
    （設定新增 `lastStageStyleId`，`validateSettings` 驗證相容：
    目前是舞台樣式時以目前為準、classic 時保留合法記憶、
    缺欄位/不合法退回流光 `lumen-flow`）；切回 classic 恢復
    原版面，面板選中樣式同步顯示。切換邏輯為純函數
    `settingsForFullscreenToggle`（Node 可測）。
  - 啟用判斷抽純函數 `isFullscreenStageActive(settings, visibility)`：
    播放器 inline 非 `none` 為主判準，auth 殘留 display 不阻擋；
    未登入（player `none`）仍不啟用、不藏登入卡。只看 inline
    不看 computed，避免全螢幕 CSS 強制 `display:block !important`
    讓登出誤判可見而困在全螢幕。
  - `showPlayerSection` / `showNoMusicSection` / `showAuthSection`
    （及 `ensurePlayerSectionVisible` 修復後）執行後主動重套
    樣式設定，不只靠 MutationObserver（觀察器保留作備援）。
  - 版面收斂：歌詞水平＋垂直置中於 viewport 正中間
    （`.lyric-stage` 上下 padding 對稱，不再用 148px 底部
    padding 把中心往上推；目前句寬高上限＋長句縮字避免與
    藥丸重疊，前後句小字分列上下、單行省略）；music-card
    藥丸縮小為 `min(560px, calc(100vw - 32px))` 置中浮在
    底部，手機同樣置中、藥丸不溢出。
- SW 快取版號 `static-v13`。未動 `lyrics/` 後端。

## 全螢幕藥丸直卡＋上下句修復（2026-12-26 實測截圖）

- 根因：基礎 `.music-card`（styles.css 約 386 行）是
  `position:sticky; top:0`；全螢幕規則改 `position:fixed` 並設
  `bottom`，卻沒重置 `top`，`top:0`＋`bottom:16px` 同時生效把
  藥丸拉伸到近全 viewport 高，grid 預設 stretch 再把多餘高度
  分給 auto rows——封面/控制在上、進度條在下、中間大片空白的
  巨大直卡。
- 修法（全部掛 `html[data-lyric-fullscreen="on"]`，非全螢幕
  零退步）：
  - 藥丸明確 `top:auto; right:auto; height:auto;
    max-height:120px`（手機 media query 同樣封頂），
    `align-content:center; grid-template-rows:auto auto`；
    子元素一併封頂並以 `!important` 壓制特異性較高的非 classic
    護欄/變體漏入（封面 `width:min(100%,52vw,210px)`＋
    margin、按鈕 min-height 40/48px、變體播放鈕高 48–58px、
    tuning/cloud-steps 的 player-controls padding/border）。
  - 藥丸改白名單隱藏：
    `.music-card > :not(.album-art):not(.track-info):not(.player-controls):not(.progress-container)`
    一律 `display:none !important`，涵蓋 extra-controls/volume/
    live-stats/next-track 及未來新增子元素；track-info 內的
    專輯名/裝置資訊維持逐項隱藏。
  - 全螢幕不顯示上下句：`lyric-stage-prev/next/prev2/next2`
    `display:none !important`（含 chorus 群唱外聲部）；目前句
    正中間、翻譯行保留在其下方小字，非全螢幕維持原樣。
  - CSS 審計測試 `test/fullscreen-stage-css.test.js` 讀
    styles.css 斷言 top:auto/max-height/白名單/上下句隱藏。
- SW 快取版號 `static-v14`。未動 `lyrics/` 後端。

## 嵌入列表＋全螢幕查歌詞/調速（2026-12-26 實測回報）

- 問題：非全螢幕的舞台樣式（截圖為鏡台）右邊歌詞區只有一小盒
  舞台（目前句＋上下句），結束全螢幕後看不到全部歌詞；
  全螢幕時 lyrics-controls 被隱藏，無法查歌詞、調快/調慢。
- 呈現模式三態（純函數 `lyricPresentationMode`，Node 可測）：
  `classic-list`（經典列表，原行為）／`embedded-list`（舞台樣式
  非全螢幕）／`fullscreen-stage`（全螢幕舞台，目前句正中間、
  不顯示上下句，維持不變）。
- 嵌入列表：沿用 classic 的 `#lyrics-content` 全列表 DOM 與
  `updateLyricsHighlight`（逐行顯示、`overflow-y:auto` 可捲動、
  目前句高亮＋彈簧自動捲動、手動捲動暫停自動捲動），逐字只
  更新目前句（量化擋無謂 DOM 更新），不每行重渲染。舞台盒
  （`#lyric-stage`）只在全螢幕顯示，`lyric-stage-active`
  （隱藏列表）也只在全螢幕加；切換全螢幕/嵌入即時生效，
  離開全螢幕強制重套列表高亮並捲到目前句，切回 classic
  恢復原列表與原 music-card。
- 22 種樣式嵌入換裝（`styles.css` 檔尾嵌入列表節）：每種定義
  `--embedded-bg/ink/dim/accent/font/current-*` 變數（背景、
  配色、字體感、對齊、目前句底色/圓角/陰影/位移互不相同，
  CSS 審計測試驗證 22 種背景相異）；逐字填色改吃嵌入配色，
  強度 `--stage-glow` 影響目前句光暈，換景透明背景開關在
  嵌入列表同樣生效。music-card 隨樣式換裝維持不變。
- 自驅時鐘不退步：舞台樣式啟用期間 120ms 自驅餵入，全螢幕
  餵舞台盒（索引由時間推導）、嵌入餵列表高亮，例外隔離照舊，
  切回 classic 停鐘；花火粒子只在全螢幕跑。
- 全螢幕浮動按鈕組新增：查歌詞（開既有搜尋歌詞 modal，
  `#lyrics-search-modal` 在全螢幕 z-index 10003 蓋過舞台/
  藥丸/浮動鈕/面板，關閉後回全螢幕不退出）、調快/調慢
  （重用 `adjustLyricsOffset`，步進沿用既有按鈕 ±100ms，
  純函數 `lyricsOffsetDelta`）、偏移顯示（`+0.5s` 格式，
  純函數 `formatLyricsOffset`，與 lyrics-controls 同步更新，
  點擊重置）。藥丸形帶文字標籤，觸控高度桌面 46px/手機
  44px，手機橫排可換行且在藥丸上方。
- Esc 由上而下只處理一層（純函數 `escapeKeyAction`）：先關
  查歌詞 modal，再關樣式面板，主題面板/其他 modal 交給各自
  處理，都沒有才退出全螢幕。
- SW 快取版號 `static-v15`。未動 `lyrics/` 後端。限制：
  嵌入列表不顯示翻譯行（與 classic 列表一致，翻譯只在
  全螢幕舞台目前句下方）；braccato 列表（目前 index 未載入
  `braccato-setup.js`）嵌入時顯示其全列表，但其 shadow DOM
  內部配色不吃嵌入換裝變數。

## 第六批實作要點（話語/黑膠唱片/巨幕/摘星/波光/活字，累計 29/45 implemented）

- 盤點：內建 19 種與截圖 44 的差異已查明（44 含已安裝模組）；
  註冊表補齊市場 22 種名稱/概念/分組/來源，planned 剩 16 種，
  後續三批計畫見分批表。未複製任何對方程式碼/CSS/資產。
- 六種原創視覺（CSS 在 `public/styles.css` 第六批節，全套沿用舞台層：
  全螢幕目前句置中、嵌入列表換裝、music-card 變體、面板預覽、
  逐字/拆字揭示、翻譯、間奏、強度、reduced-motion、手機）：
  - 話語：聊天氣泡——目前句綠色發出氣泡逐字點亮，前後句白色訊息
    氣泡，點陣聊天底紋。
  - 黑膠唱片：碟紋環繞緩轉、唱臂斜落、中心標籤吃主題色，
    歌詞置中逐字亮起；music-card 封面圓形碟面。
  - 巨幕：LED 點陣底＋上下跑馬燈帶，巨字粗體逐字點亮。
  - 摘星：雙層星點漂移＋銀河光暈，字詞星光聚攏、唱過留星軌光。
  - 波光：左右同心圓波紋呼吸擴散（吃主題主/強調色），目前字泛光。
  - 活字：鉛字格線紙面，字詞帶邊框壓印、目前字反色如蓋印，
    微旋錯位依強度。
- 無逐字資料退化：六種皆拆字元逐個揭示（同第二至五批，上限 240）。
- 效能：只用 transform/opacity/background-position 動畫，
  reduced-motion 全停；無新增 Canvas/rAF。

## 主題：Folia 風格預設＋依封面取色自動主題（2026-12-26）

- 預設新增 6 組（共 16 組，配色原創、名稱對應 Folia 背景/氛圍概念）：
  空・Sora（星點夜空＋封面模糊）、漫遊（紙紋暖調）、潛影 Latent
  （深紫霓虹邊光）、莫奈池（睡蓮色塊）、雨夜町（街燈暖橘深藍）、
  剪報紙感（墨色朱砂）。三層 JSON（配色/背景/歌詞動畫）沿用既有格式。
- 依封面取色自動主題（基本版，已實作）：主題面板新增開關
  （持久化於既有主題 state 的 `coverAutoTheme`，只存開關不存顏色）。
  開啟後以 canvas 48×48 取封面像素，`themes.js` 純函數
  `paletteFromPixels`（24 色相桶、飽和度加權、強調色取相距
  ≥60° 的次高桶、灰階退回中性色）＋ `coverThemeFromPixels`
  （依平均亮度生成深/淺完整配色，背景 cover-blur）生成主題套用；
  換歌（封面 src 變化/load）自動更新。手動選預設/改色/重設會關閉
  自動取色，尊重手動選擇。
- 限制：跨域封面若伺服器未給 CORS，canvas 會被污染；實作會改以
  `crossOrigin=anonymous` 重載一次，仍失敗則保留目前主題並在
  面板提示，不假裝成功。Spotify 封面 CDN 一般允許 CORS，
  但未經真實瀏覽器驗證（本批僅 Node 測試純函數與 CSS/HTML 審計）。
- SW 快取版號 `static-v16`。未動 `lyrics/` 後端。

## 第七批實作要點（字潮/文閃/流動字幕/彈簧詩行/淨屏，累計 34/45 implemented）

- 只參考名稱/概念，視覺與程式碼原創，未複製 Folia 或模組作者的
  程式碼、CSS、資產。五種全套沿用舞台層：全螢幕目前句正中間、
  不顯示上下句、逐字進度（無逐字拆字元揭示、上限 240 字元）、
  翻譯行、間奏指示、強度 calm/normal/chaotic、reduced-motion、
  手機版面、長句縮字；嵌入列表換裝、music-card 變體、面板預覽卡
  皆齊全（淨屏的例外見下）。未動 `lyrics/` 後端。
- 五種原創視覺（CSS 在 `public/styles.css` 第七批節）：
  - 字潮：深海漸層＋雙層潮帶偽元素緩慢橫移，字詞以 `--wi` 正弦
    相位沿波峰波谷起伏微旋，目前字升至浪尖泛泡沫光。
  - 文閃：斜切海報色塊底，實心字與鏤空字（`text-stroke`，不支援
    時退回實心淡字）鏈式交替，目前字翻成強調色塊＋硬陰影；
    只在換句硬切進場一次，不做頻閃迴圈（光敏安全）。
  - 流動字幕：字幕牌＋漸層底線，四種構圖逐句輪換（置中/靠左首字
    放大/靠右末字放大/錯落字距），構圖由 `captionLayoutForLine`
    純函數依句序＋段落推導（Node 可測），目前字帶底線跟拍。
  - 彈簧詩行：暖紙橫紋＋兩側彈簧軌線，襯線字詞沿螺旋相位錯落，
    目前字彈跳過衝（overshoot）再回彈落定，強度決定幅度與速度。
  - 淨屏（例外）：全螢幕不渲染歌詞——`script.js` 不把目前句/
    上下句/翻譯寫入舞台 DOM，布景全透明只留封面背景，另有一條
    吃 `--stage-line-progress` 的細進度線與低透明度間奏點；
    非全螢幕嵌入列表仍顯示全部歌詞（極簡透明換裝、目前句底線），
    music-card 為近透明毛玻璃、預覽卡為空畫面＋進度線。
- 效能封頂：本批新增 keyframes 只用 transform/opacity（測試審計），
  無新增 rAF/Canvas；reduced-motion 停潮帶/字幕條/彈簧軌動畫與
  字詞位移。SW 快取版號 `static-v17`。
- 限制：未經真實瀏覽器驗證（僅 Node 測試純函數與 CSS/JS 審計、
  本機 server 路徑檢查）；鏤空字、潮帶/彈簧軌的實際觀感與手機
  長句排版待實機確認。
