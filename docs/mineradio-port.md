# Mineradio 移植（波 3）

Mineradio（`XxHuberrr/Mineradio`，GPL-3.0）視覺預設／歌詞顯示／
歌詞搜尋邏輯移植到本專案的對照紀錄。使用者已核准讀 Mineradio
原始碼並移植（2026-12-27）；本專案為 AGPL-3.0，GPL-3.0 第 13 條
允許將 GPL-3.0 程式碼與 AGPL-3.0 作品合併，移植段落維持
GPL-3.0、合併作品適用 AGPL 的網路互動條款（見 `NOTICE`）。
每個移植段落帶來源標頭。

- Mineradio 版本：clone 時 HEAD `649c787`（2.2.0，長期停更；
  只讀文字，未執行其程式碼／套件指令；未複製其資產、未引入其依賴）
- 本專案基準：`a0e8f16`（310 測試、SW `static-v39`，波 2 LDDC
  移植後）→ 本波 SW `static-v40`
- 保留權利：Mineradio README「版權與授權」與 NOTICE「Original
  Design」明定 Mineradio 名稱、MR Logo、介面視覺設計與原創視覺
  表達歸作者所有。本專案不收 logo／名稱／介面／視覺身分資產，
  面板圖示為原創幾何圖形，具辨識度的預設名稱改中性名稱（下表
  對照）；通用詞（滾筒／星球／唱片／星河／虛空）保留。
- 不退步原則：視覺層預設關閉、可疊加（背景之上、歌詞之下），
  與 112 種歌詞樣式＋6 種背景模式共存互不取代；歌詞搜尋保留
  多來源並行評分早退與既有 API 格式，不改來源集合啟用狀態。

## 視覺預設 13 種對照（名稱對照）

來源：`public/js/modules/07-fx/00-preset-archive-data.js`
（presetMeta／presetDisplayOrder）、
`public/js/modules/00-state/04-fx-defaults.js`（fxDefaults）、
`public/js/modules/02-visual/00-pointer-cover-particles.js`
（粒子幾何 shader）。實作：`public/js/modules/visual-presets.js`
（純邏輯／幾何）＋`visual-layer.js`（Canvas 渲染／面板），
`script.js` 接線，面板「視覺」按鈕／全螢幕 FAB 開啟，可關閉、
localStorage 持久化（`visual-preset-settings-v1`）。

| # | Mineradio 原名 | 本專案中性名 | 移植內容 | 差異／限制 |
|---|---|---|---|---|
| 0 | emily专辑封面 | 封面絲綢 | SILK 絲綢涟漪位移、封面取樣混色、intensity K=×1.6 | emily 為共創者人名，改名；滑鼠推擠／手勢遮擋／AI 深度不移植（無對應輸入） |
| 1 | 滚筒 | 滾筒 | TUNNEL 隧道自旋、flow 內流、bass 收縮 | 3D 隧道改 2D 透視投影 |
| 2 | 星球 | 星球 | ORBIT 球面經緯、自轉 yaw、treble 耀斑 | 同上投影近似 |
| 3 | 虚空 | 虛空 | 無粒子（alpha 0），留給自訂背景 | 與「關閉」差別：保留選擇狀態、層仍掛載 |
| 4 | 唱片 | 唱片 | VINYL 中央圓形封面（coverR 1.18／recordR 2.46）、溝槽、白邊、旋轉 | 旋轉速度固定近似（原版隨播放累積 uVinylSpin） |
| 5 | 星河 | 星河 | WALLPAPER PULSE 極光緞帶（lane<0.8）＋星塵閃爍 | 星塵閃爍頻率／振幅封頂（光敏） |
| 6 | 安魂 | 骷髏粒子 | 僅骨白配色意象（skullBaseColors 概念） | **第三方**：骷髏模型署名 YUI7W、資產 `assets/skull-*.bin` 無授權標示 → 不收資產，程序化剪影原創近似；下頜開合／鏡頭不移植 |
| 7 | 音域回响 (Sonic-Topography) | 聲波地形 | 僅地形＋漣漪意象、冷暖預設色概念 | **第三方**：作者 Ajin，源自 yin-yizhen/sonic-topography，檔案頭未標授權 → 不複製演算法，原創近似 |
| 8 | 音域回响 (Wallpaper Engine) | 聲波壁紙 | 僅環形頻譜壁紙意象 | **第三方**：作者 CmzYa 的 Wallpaper Engine 壁紙 → 不收壁紙資產／橋接程式，原創近似 |
| 9 | 月蚀圣环 | 蝕影光環 | ECLIPSE HALO 8 圈軌道、ridge、corona、冷金配色（accent #e8c98d／#8fd8ff） | 名稱屬原創視覺表達，改中性名 |
| 10 | 雨幕霓虹 | 霓虹雨絲 | NEON DRIZZLE 52 欄雨絲、dash／dropHead、霓虹三色 | 同上改名 |
| 11 | 折光蝶群 | 折光翼群 | PRISM FLOCK 12 組折紙翼、flap 拍翅、光譜配色 | 同上改名 |
| 12 | 深海绽放 | 深海花冠 | ABYSSAL BLOOM 九瓣花冠、petalWave、螢光邊、filament | 同上改名 |

共通差異：

- 渲染：Mineradio Three.js WebGL 點精靈＋bloom 後製；本專案不引入
  Three.js，以原生 Canvas 2D 依相同幾何公式重現，無 bloom。
- 音訊反應：Mineradio 用即時 PCM 頻段（bass／mid／treble／beat）；
  Spotify Web Playback SDK 不提供 PCM，改以播放進度＋歌詞換行
  onset 脈衝合成 energy／三頻段近似（`pulseStep`／
  `bandsFromEnergy`）。律動跟歌詞節奏而非真實節拍。
- 效能封頂：粒子預算桌機 ≤2600、手機 ≤900 且 30fps、DPR 上限
  桌機 1.5／手機 1、canvas 像素上限、頁面隱藏停 rAF、
  `prefers-reduced-motion` 只畫靜態幀。
- 光敏安全：強脈衝最小間隔 350ms（<3Hz）、振幅封頂 0.35、
  星塵／corona 閃爍振幅封頂。
- 封面取樣：96×96 網格取樣混色；CORS 失敗退化主題強調色，
  不假裝成功。
- 預設值：intensity 0.85／speed 1／point 1 對照 fxDefaults；
  但預設 preset 為關閉（Mineradio 預設 0），不改變既有外觀。

## 歌詞樣式／背景對照補強（不重複新增同名）

| 面向 | Mineradio 有 | 我們原已有 | 本波補強 | 沒移植／原因 |
|---|---|---|---|---|
| 歌詞顯示行數 | single／dual／triple／cinema(5)／custom(1-10)（08-lyrics-display-modes.js offsets） | 舞台五句 prev2..next2（=cinema） | 面板可選單句／雙句／三句／電影五句（CSS 隱藏上下文句，預設 cinema 不變） | custom 1-10 行：舞台 DOM 只有五句槽位，超過需改渲染管線；dual offsets [0,1] 照原版 |
| 歌詞動態 | glass／smooth／float／quick／shine／glitch 六種 motion profile（enter/exit/slide/floatAmp/glowLift…） | 112 種樣式各自內建動畫 | profile 參數表移植（`lyricMotionProfile`），面板 opt-in 覆蓋進場時長（預設跟隨樣式） | glitch 位移／色偏不套用（光敏）；sweep/shimmer 等只保留參數不接渲染 |
| 翻譯顯示 | translationMode off/current/dual/multi、翻譯間距/縮放/透明度 | 舞台翻譯句固定顯示 | — | 既有翻譯句已覆蓋 current；dual/multi 需多軌翻譯資料，API 只有單一 translation 欄位 |
| 歌詞顏色 | lyricColorPresets 18 色、auto/custom 模式、glow 連動 | 主題系統＋封面取色自動主題、112 樣式配色 | — | 與主題系統重疊，新增會雙頭管理配色 |
| 背景 | 背景星河開關、背景色 cover/custom、背景圖片/影片、Wallpaper Engine 匯入 | Folia 6 背景模式＋主題背景（純色/漸層/封面模糊/圖片）、星河已是視覺預設 | 星河以可疊加視覺層提供（可與任一背景模式共存） | Wallpaper Engine 匯入是桌面版功能；背景影片超出效能預算 |
| 桌面歌詞 | desktopLyrics 浮動視窗 | 無 | — | 瀏覽器無對應視窗能力 |

## 歌詞搜尋對照整合

Mineradio 歌詞流程是「依歌曲來源選單一端點」的瀑布式
（`06-lyrics/00-lyrics-fetch-parse.js` lyricEndpointForSong：
QQ／酷狗／汽水／Spotify／網易雲各走自己端點），弱於我們既有
多來源並行評分＋早退，不取代；只補缺的匹配細節。

| 面向 | Mineradio 有 | 我們原已有 | 本波移植 | 沒移植／原因 |
|---|---|---|---|---|
| 來源集合 | 網易雲、QQ、酷狗、汽水音樂、Spotify（皆帳號登入態） | QQ QRC、NetEase YRC、Kugou KRC、Musixmatch、Lrclib、Kuwo、Deezer、YouTubeMusic、AMLL（預設關） | —（來源集合不變） | 汽水／Spotify 歌詞需帳號 cookie／憑證（同波 1 Folia 帳號來源不移植原則）；Spotify 已登記未實作 |
| 翻譯補抓 | 主來源無翻譯時搜網易雲同名同歌手、抓 tlyric 合併（fetchNeteaseLyricTranslationFallback，10 分鐘 miss 快取） | 多來源並行、翻譯 +12 分加權，但勝者缺翻譯時其他來源的翻譯被丟棄 | 跨來源嫁接 `graftAlternateTracks`：勝者翻譯/羅馬音覆蓋 <20% 時，從已收集的同版本、時長差 ≤5s 來源嫁接，對齊率 ≥40% 且 ≥3 行才保留 | 不做第二輪瀑布請求：早退後才到的來源不等待（不退步延遲）；Mineradio 的 miss 快取不需（無額外請求） |
| 衍生版本偵測 | searchLooksLikeDerivative：翻唱/cover/伴奏/remix/片段/demo/女声/男声/karaoke/抖音版/dj版/合唱版/改编版/加速版/慢速版/变速/串烧/tribute… 硬拒 | Folia 版本標記（cover/伴奏/remix/demo/tempo 英文…）扣分 | 補標記：tempo 加速/慢速/变速、vocal-gender 女声/男声、derivative 抖音/dj版/合唱版/改编/串烧/片段/二创/剪辑/tribute/made famous by | 超燃/硬曲/氛围/浴室/节奏版/进行曲不加：合法曲名/曲風也會出現，誤判；硬拒改扣分（唯一候選被丟比回傳差，波 2 已定原則）；專屬藝人黑名單/嚴格別名（asablue、周杰倫）是其產品規則不移植 |
| 候選拒絕 | sourceCandidateRejectReason 查 title+artist+album 衍生標記 | 只查標題標記 | 衍生標記只出現在候選專輯欄位時小扣 12 分 | 硬拒不移植（專輯可能是合輯） |
| 搜尋評分 | scoreSongSearchResult：標題/歌手覆蓋、版本簽名、熱門度＋排名 tie-breaker | title 55/artist 30/時長分級/版本扣分（波 1/2） | —（權重不換） | 熱門度欄位各來源映射不一致，酷狗 server score 已作 tie-breaker（波 2）；整套權重換需重調門檻 |
| 預抓/快取 | 佇列下一首歌詞預抓、持久歌詞快取 | 前端預載下一首歌詞（nextSongLyrics）、enhanced-lyrics-caching | — | 已有等價功能 |
| 解析 | LRC/YRC/QRC/KRC 逐字、翻譯配對 | 波 1/2 已移植 Folia+LDDC 解析與配對 | — | Mineradio 解析未超出波 1/2 覆蓋 |

## 移植清單（檔案）

- `public/js/modules/visual-presets.js`（新）— 13 種註冊表/中性
  名稱/顯示順序、設定驗證持久化、效能預算、onset 脈衝與頻段
  近似、13 種幾何公式、歌詞顯示 offsets、motion profile。
- `public/js/modules/visual-layer.js`（新）— Canvas 疊加渲染、
  封面取樣、rAF/visibility/reduced-motion、選擇面板（原創圖示）。
- `public/index.html`／`public/script.js`／`public/styles.css` —
  「視覺」按鈕/面板/FAB、初始化接線、疊加層與顯示行數 CSS。
- `lyrics/util.js` — 衍生版本標記補強、專輯欄位衍生扣分。
- `lyrics/index.js` — `graftAlternateTracks` 跨來源翻譯/羅馬音嫁接。
- `public/sw.js` — `static-v40`＋新模組入快取清單。
- `test/mineradio-port.test.js`（新）、`NOTICE`、本文件。

## 限制

- 未做真實瀏覽器/手機視覺驗證（Canvas 幾何以純函數測試覆蓋；
  實際觀感、封面 CORS 取樣、手機效能待使用者實測）。
- 律動由歌詞換行驅動，無歌詞/純音樂時只有緩慢呼吸律動。
- 第三方三種（骷髏粒子/聲波地形/聲波壁紙）為意象近似，
  與原作視覺不同，屬刻意為之（授權未涵蓋）。
