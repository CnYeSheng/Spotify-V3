# Folium 模組宿主（波1：研究＋宿主 runtime）

決策背景：使用者實測認為既有歌詞樣式仍是原創近似，要求如 Folium
市場那樣把社區模組本體完整搬過來、刪原創。做法改為實作 Folium
模組宿主，直接執行模組自己的 `client.mjs` 渲染。本文件記錄波1
研究結論、宿主 API 對照、相容性限制與全量 vendor 方法。

研究方法：只讀文字、不執行外部程式碼。來源：folium-compound
索引（community.json / index.json / README）、Folia 官方 Folium
規範與 API 參考（folia-site.cielaniska.top，契約 Folium 1.7，
即 folia-major `mods/README.md` 與 `src/mods/folium/contract.ts`
的公開文件）、市場提交 issue。本波 clone 的外部內容觸發執行風險
檢查，依系統指示未複製任何模組檔進專案、未在其目錄執行 git；
vendor 步驟待使用者了解風險後明確同意再進行（見「待辦」）。

## 模組格式結論

- 目錄即模組：`mod.json`（必填）＋ `client.mjs`（渲染端 ESM）
  ＋可選 `main`（Node 入口，本宿主不支援）、`preview` 圖、
  自帶 `vendor/` 第三方庫、`LICENSE`、`folium.sig.json`（市場簽名）。
- `mod.json` 欄位：`folium`（必須 1）、`id`
  （`^[a-z0-9][a-z0-9-]*$`）、`name`、`version`（semver）、
  `author?`、`description?`、`main?`/`client?`（至少一個；
  client 為目錄內 `.mjs/.js` 相對路徑）、`preview?`、`depends?`
  （`id` 或 `id@^x.y.z`）、`permissions?`、`embedOrigins?`、
  `experimental?`、`folia?`（宿主版本範圍）。
- `client.mjs` export 形狀：`export default function
  activate(folium)`，可回傳 disposer 或其 promise（啟動預算 5 秒，
  超時算慢不算錯；拋錯才算錯）。停用/重載時宿主先調 disposer，
  再撤下全部註冊與事件處理器。
- 註冊表：`folium.registries.visualizers.register({ id, label,
  order?, mount(container, ctx) => dispose?, settings?,
  settingsPanel?, hostLayers? {background, subtitles} })`；
  模式 id 為 `mod:<modid>:<id>`。其他註冊表：backgrounds、
  stageLayers（需權限）、tunings、commands、settingsSections、
  playerPanelTabs、homeTabs、progressButtons、progressLayers、
  styles。
- 原生 DOM，非 React。只能相對 import 模組目錄內的 `.mjs/.js`，
  不能 import 裸模組名、拿不到宿主打包的庫；第三方庫自帶
  （如 visualizer52hz 的 `vendor/pixi.min.mjs`）。因此瀏覽器
  動態 `import()` 模組目錄即可，無 import map 需求；相對 import
  由模組 URL 自然解析。
- 容器：宿主建立、放在 ShadowRoot，CSS 變數 `--folium-bg`、
  `--folium-primary`、`--folium-secondary`、`--folium-accent`、
  `--folium-font` 傳主題；外層帶 `data-folium-owner/-kind/-entry`。
  模組不查改容器外 DOM。
- 生命週期：visualizer 只在歌詞資料、歌曲、staticMode 或靜態
  預覽行變化時重掛載，換行不重掛載。`mount` 可 async。
- 更新方式（宿主 tick，模組不需自驅，但可自開 rAF）：
  `ctx.onLyricTime(cb)` 歌詞時鐘秒、`ctx.onFrame(cb)` 宿主共用
  rAF（timestamp 毫秒）、`ctx.onChange(cb)`（行號/暫停/主題/
  字幕主題/封面/顯示/設定/表面/時長變化，暫停時也通知）、
  `ctx.onResize(cb)`、`ctx.every(ms, cb)`、`ctx.onDispose(fn)`；
  皆回傳停止函數，掛載結束宿主自動停。getter 隨時可讀。
- 設定 schema（FoliumSetting）：`{key, type:
  number/text/boolean/select/color/secret, label, min/max/step,
  options, defaultValue, description, group}`；宿主渲染表單、
  校验（未知鍵丟棄、數值 clamp、select 限選項）、持久化；
  `ctx.getSettings()` 讀到已合併預設的值。`settingsPanel` 只換
  畫法，值仍按 schema 存。
- 權限（功能開關，非安全邊界）：`filesystem.data`（storage）、
  `playback.control`、`playback.queue`、`net.fetch`、
  `net.embed`＋`embedOrigins`、`stageLayers`、
  `equalizer.control`、`platform.<平台>.read/write` 等；
  未宣告呼叫 fail closed（`permission-denied:<權限>`）。
  純歌詞動畫模組通常無權限（如 lizi-669 明載無 main/
  permissions/embedOrigins/experimental）。
- 模組是可信程式碼、非沙箱：client 在主界面渲染進程執行，
  能讀寫界面一切。市場簽名（Ed25519，folium.sig.json）只證明
  來源與完整性。→ 本專案只 vendor 已授權確認且審閱過的模組。
- LIZI 搬運版模組的內部形狀（市場提交說明）：原版 HTML/CSS/JS
  內嵌在 sandbox iframe，橋接層把歌詞時鐘、逐行逐字時間、音訊
  頻段、節拍與刺音送入原版 `init/tick/beat/kick/live` 協議；
  舞台參數轉成 Folia 設定 schema（5 語言標籤），預設透明背景
  透出宿主背景，跟隨宿主字體與 `theme.wordColors`。→ 宿主必須
  提供可信的 ctx.audio 頻段與主題，否則這類模組律動會平掉。

## 宿主實作（public/js/modules/folium-host.js）

- `createHost(env)`：env 注入 importModule/fetchJson/rAF/定時器/
  storage/toast/playbackControl（瀏覽器由 script.js 注入，測試
  注入假件）。UMD，Node 可 require 做單元測試。
- 載入：先 fetch `folium-mods/<id>/mod.json` 驗 `folium===1` 與
  client 入口，再動態 import client；activate 只跑一次並快取
  註冊表，換樣式只 unmount/remount visualizer。模組檔按需載入，
  不進 SW precache（首次載入後 stale-while-revalidate 快取）。
- 掛載：`#folium-mod-stage` 絕對定位吃滿全螢幕舞台；宿主建
  ShadowRoot 容器＋`--folium-*` 變數＋data 屬性；原生大字/
  粒子/時計讓位（CSS `.folium-mod-active`），封面/布景保留在
  模組之下（hostLayers.background）。嵌入列表不掛模組。
- rAF 管理：播放中且頁面可見才跑宿主 rAF；暫停補一幀 settle
  後停，隱藏停，恢復由舞台時鐘（120ms）`host.update()` 重啟。
- 換歌/換歌詞：state key（track id＋lyricsKey＋行數）變化 →
  dispose 舊掛載、以新 lines/song 快照重掛載，發
  `playback.songChanged`/`lyrics.loaded`。
- 錯誤隔離：activate/mount 拋錯、監聽器連續拋錯 5 次 →
  卸載並回報 onError；script.js 對已載入模組崩潰退回經典列表
  並 toast 提示，對未 vendor/載入失敗退回既有原生舞台並提示
  一次（本次工作階段不再重試該模組）。

## 宿主 API 對照表（Folia ↔ 本專案餵入）

| FoliumStageContext / folium | 本專案來源 |
|---|---|
| `ctx.lines` FoliumLine[]（秒、凍結） | `this.lyrics`（毫秒）映射：fullText/startTime/endTime/words[{text,startTime,endTime}]/translation/agentId；無逐字行補整行 word；renderHints 宿主依時長推導；繁體轉換 convertToTraditional |
| `ctx.song` {id,title,artist,album,source,ref} | currentTrack；source='spotify'、ref=null |
| `ctx.seed` | track id |
| `ctx.staticMode/staticLineIndex/isPreview` | false/null/false（無預覽/靜態模式） |
| `ctx.lyricTime.get()` 秒 | (getCurrentProgress()+lyricsTimeOffset)/1000，含使用者偏移 |
| `ctx.onLyricTime(cb)` | 宿主 rAF/更新時時間變化即呼叫 |
| 舊版 `ctx.currentTime.get/on('change')` | 對應 `lyricTime`，供 Folium 1.3 sample client 相容 |
| `ctx.getLineIndex()` | 宿主二分搜尋，間隙 -1（renderEndTime 後） |
| `ctx.isPaused()` | !currentTrack.isPlaying 或頁面隱藏 |
| `ctx.getDuration()` 秒 | currentTrack.duration/1000 |
| `ctx.getTheme()` FoliumTheme | CSS 變數 --background-primary/--primary/--accent/--secondary＋強度 animationIntensity＋isDaylight（themeMode） |
| `ctx.getSubtitleTheme()` | = getTheme()（無獨立字幕主題） |
| `ctx.getCoverUrl()` | currentTrack.image / #album-image |
| `ctx.getDisplay()` | 預設值（showText true、lyricsFontScale 1 等；無對應使用者設定） |
| `ctx.getSettings()` | def.settings schema 預設＋localStorage 覆寫（folium-mod-settings:<mod>:visualizer:<entry>），校验後凍結 |
| `ctx.getSurface()` {transparent,hostBackground} | transparentBackdrop 設定 |
| `ctx.getLayout()`（實驗） | null（未選用 player.layout） |
| `ctx.audio.getPower/getBands/getSpectrum` | 合成：逐字/逐行 onset 脈衝衰減＋播放律動；getSpectrum null（Spotify SDK 無 PCM） |
| `ctx.onChange/onFrame/onResize/every/onDispose` | 宿主實作，掛載結束自動停；onResize 用 ResizeObserver（無則 update 輪詢） |
| 舊版 `ctx.subscribe(cb)` | 對應 `ctx.onChange(cb)`，相容 Folium sample client |
| `folium.registries.visualizers` | 完整實作（取第一個註冊的 visualizer 掛載） |
| 其他 registries | 接受 register 回 handle，不渲染（backgrounds/stageLayers/commands/homeTabs 等） |
| `folium.events.on` | songChanged/stateChanged/lyrics.loaded/theme.changed/visualizer.modeChanged 會發；其餘接受訂閱不發 |
| `folium.playback.getState` | currentTrack 映射；control 需權限，seek/seekToLyricTime/play/pause/toggle/next/previous 接既有播放器；queue/like/volume 為 stub |
| `folium.ui.toast/icon/embed/pickFile` | toast 接 showToast；icon 回 null；embed/pickFile 不支援 |
| `folium.net.fetch` | 需權限；瀏覽器 fetch（受 CORS，非主進程代發） |
| `folium.storage` | 需 filesystem.data；localStorage per-mod，1MB 上限 |
| `folium.secrets` | 記憶體 stub（無設定分區 UI） |
| `folium.rpc` | 無 main 入口：call 拒絕、on no-op |
| `folium.lyrics.*` 輔助 | segmentWords（Intl.Segmenter/wordSegments）、buildWordColorRanges、resolveWordColor、getUpcomingLine(s)、getRecentCompletedLine、getLineRenderEndTime、getLines；parse 支援 lrc/enhanced-lrc 子集 |
| `folium.theme.*` | resolveFontStack/resolveTranslationFontStack/resolveFontWeight |
| `folium.account/omni/equalizer` | stub（unknown/拒絕/唯讀空狀態） |
| `folium.experimental[...]` | 未宣告拋 experimental-not-declared；已宣告給 no-op register stub |
| `folium.host/env/log/every/onDispose` | host {folium:{major:1,minor:7},folia:null}、env main、log 接 console |

## 相容性限制（Folia 私有 API 無法或未提供）

1. 無 main 入口（Node）：需要 main 的模組（音源、匯出、檔案
   處理、rpc）不能跑；純 visualizer 模組不受影響。
2. 無真實音訊分析：ctx.audio 為合成訊號，頻段形狀與節拍不
   等於 Folia 的 FFT 分析；吃音訊的模組律動會與 Folia 不同。
3. 只渲染 visualizers：backgrounds/stageLayers/homeTabs/
   progressButtons/styles 等註冊不生效；同時註冊多個
   visualizer 的模組只掛第一個。
4. settingsPanel 不渲染、設定表單 UI 未做：模組設定只能用
   schema 預設（值已持久化結構就緒，UI 待後波）。
5. display 設定為固定預設（字號倍率等無使用者設定對應）；
   wordColors/lyricsIcons 主題未提供（主題系統無此資料）。
6. net.fetch 受瀏覽器 CORS；ui.embed/pickFile/icon 不支援；
   omni/equalizer/account 為 stub。
7. lyrics.parse 只支援 lrc/enhanced-lrc（Folia 另支援
   yrc/qrc/krc/ttml/vtt/awlrc）；歌詞行缺 backgroundVocals/
   alternateTexts/wordSegments/isChorus 等來源欄位時不出現
   （契約允許缺席）。
8. 模組自開的 rAF/定時器宿主管不到（與 Folia 相同），靠模組
   dispose 自行清理；宿主只保證自己的 rAF 暫停/隱藏停。
9. depends 未解析：依賴其他模組的模組需手動一併 vendor 並
   先 activate（波1 三模組皆無依賴）。

## 已接通代表模組（波1）

| styleId | modId | 授權 | 來源 repo / 路徑 / commit |
|---|---|---|---|
| sent 已發送 | lizi-imessage-504 | MIT（LIZI 本人） | woshi32s/folia-mod-lizi-imessage-504，`lizi-imessage-504`，14e03a2d |
| sent-ios26 已發送·iOS 26 | lizi-669-sent-ios26 | AGPL-3.0 | furry-maimai-fork/lizi-mods，`lizi-669-sent-ios26`，80d2dd5b |
| vinyl 黑膠唱片 | vinyl-disc | MIT | Zhangyx0824/folia-mod-vinyl-disc，`vinyl-disc`，8c8a3acc |

面板卡片標「模組本體」；全螢幕由模組渲染，嵌入列表維持列表。
模組檔尚未 vendor（見待辦），目前選到這些樣式會提示「模組本體
尚未就緒」並退回既有原生舞台——宿主管線已通，缺檔案本體。

## 全量 vendor 所需資訊（下一波）

- 模組清單來源：folium-compound 索引三件套——`community.json`
  （171 社群模組：owners/category/source/path/commit/version）、
  `index.json`（179 已簽名：id/name/version/author/description/
  origin/channel/path/digest/source/sourceCommit）、
  `awesome.json`（外部登記，含 license）。歌詞動畫分類
  （category=visualizer）100 個；origin/channel 分布：
  community/release 145、beta 26、official/release 8。
  市場網站與 Folia 內建市場共用 catalog.json，模組包在市場站
  `/downloads/` 下並驗 SHA-256＋簽名。
- 逐模組 repo 定位：community.json 的 `source`（GitHub repo）
  ＋`path`（模組目錄，空字串=repo 根）＋`commit`（登記版本）
  即可精確取回該版本模組目錄；或直接取 folium-compound repo
  內 `mods/community|official|beta/<id>/` 已審查副本（與登記
  commit 內容一致，另含 folium.sig.json 簽名檔，vendor 時可
  一併保留作出處證明）。官方模組（sample-aurora-visualizer、
  visualizer52hz 等）在 folia-major `mods/` 與 compound
  `mods/official/`，授權 AGPL-3.0（folia-major）。
- 授權逐模組查：索引不含 license（awesome 除外），須查來源
  repo/模組目錄 LICENSE；既有盤點 `docs/folium-module-licenses.md`
  已有 99 種樣式的授權結論（可移植 31/LIZI 搬運版 AGPL 逐模組
  LICENSE/流動字幕 Folia-only 不可）。vendor 範圍應限授權允許
  且與 AGPL-3.0 相容者，逐模組在 NOTICE 登記。
- vendor 內容：模組目錄全部檔案原封不動（mod.json、client.mjs
  與其相對 import、vendor/、LICENSE、README、preview 可選）；
  注意大檔（Three.js 內嵌、字體）會膨脹 repo 與載入量，按需
  載入已就緒，SW 不 precache。
- 樣式對照：既有 styleId ↔ modId 對照表需逐一建立（市場名多
  簡體、本專案繁體；同名多模組如波光/動感波光、淨屏/空白需
  人工確認），接通後刪對應原創/移植 CSS 與 script.js 舞台碼。

## 待辦（需使用者決定）

1. Vendor 三個代表模組檔：本波 clone 的外部內容觸發執行風險
   檢查，系統指示在使用者了解風險（模組為可信程式碼、非沙箱，
   vendor 即把第三方 JS 原封不動放進公開 repo 並在使用者瀏覽器
   執行）並明確同意前，不複製其檔案進專案。同意後照上表
   repo/path/commit 取檔放入 `public/folium-mods/<id>/`，
   驗證 mod.json/client 入口與相對 import 完整，即可實測。

## Folium 市場每日同步

`/.github/workflows/sync-folium-market.yml` 每天 03:37 UTC 讀取
Folium 市場 `catalog.json`，選出 official/community 的 release
歌詞動畫，下載市場 ZIP，核對 ZIP SHA-256、大小、模組 id/version、
入口路徑與解壓限制，再將原始模組檔更新至
`public/folium-mods/<id>/`。同步清單寫入
`public/folium-mods/market-catalog.json`；播放器載入清單後，把
新模組加入歌詞樣式選單。Action 只在檔案有變動時提交並推送，
也可從 Actions 手動執行 `workflow_dispatch`。

Action 需要 repository 的 GitHub Actions workflow permission 設為
Read and write，且目標分支允許 `GITHUB_TOKEN` 推送。Folium 模組是
可執行 JavaScript，市場簽名和 ZIP 雜湊驗證只確認來源／檔案完整性，
不提供執行沙箱；啟用模組仍有宿主 API 權限。
2. 模組設定 UI（settings schema 表單）是否下一波做。
3. 全量 vendor 範圍與刪原創批次順序。

## 波2：全量 vendor＋刪原創（2026-12-27，使用者明確同意）

使用者同意把已授權模組本體放進 repo 並在瀏覽器執行後完成：

- Vendor：原有 92 種中 91 種（Folium 社區/官方 27 種樣式＋
  LIZI 64 種；波光/動感波光同源 wave-light 共用一模組）＋
  市場新增 5 種（Cocteau Dreams、Go Code Lyrics、言叶、
  铁树银花、房间），共 96 種樣式 / 95 個模組，619 檔、
  約 69.6 MB，放在 `public/folium-mods/<modId>/`。取檔來源
  folium-compound 已審查副本（commit 6002aeb），與索引登記
  source repo/path/commit 一致；逐模組作者/來源/commit/授權
  登記在 NOTICE，宿主映射表 `MOD_CATALOG` 96 筆。
- Vendor 範圍：mod.json＋client.mjs＋其相對 import 圖＋必要
  資產＋LICENSE（及 THIRD_PARTY_NOTICES/folium.sig.json），
  原封不動不改模組程式碼；preview 圖、README（motionlab
  除外，其 README 為 MIT 授權聲明）、build 原始碼（.ts/
  .patch）、tests/docs、main 入口（.cjs，宿主不支援）不搬。
  缺 LICENSE 檔的模組（visualizer-prompt/kinetic、iron-time、
  lizi-imessage-504、visualizer52hz、sample-aurora）自來源
  repo 根目錄補入 LICENSE 原檔；visualizer-motionlab 上游
  無 LICENSE 檔，以 README 的 MIT 聲明為據（已登記）。
- 宿主補強：接受 folium:2 manifest（baixiao 三件：
  visualizer-prompt/motionlab/kinetic），新增
  `ctx.getColors()`、`folium.runtime.getPlaybackSnapshot()`、
  `folium.visualizer.getMode()/listModes()` shim；其餘限制
  同波1（無 main、合成音訊、settingsPanel 不渲染等）。
- 刪原創：已由模組本體渲染的 91 種舊樣式，刪除舞台 CSS
  （2065 條規則、3397 個選擇器、108 個孤兒 keyframes；
  styles.css 23096→16739 行）與 script.js 對應渲染邏輯
  （拆字清單、粒子綻放觸發、MiSide 墜落、煙花升空彈、
  雙語 ruby、淨屏特例、Canvas/常駐粒子清單改只剩 Folia
  內建 fireworks/mirror-stage/light-painting；畫布函數內
  舊分支因此不可達，未逐行刪除）。保留面板、嵌入列表與
  music-card 換裝；面板預覽改通用名片（模組名稱＋
  「模組本體」徽章）。模組載入失敗時退回通用原生舞台
  （不再有逐樣式原創舞台）。
- 未搬清單與原因：流動字幕 3 種（Folia-only 授權禁止）、
  多巴胺（查不到來源）、巨幕/跳一跳（來源無模組本體）、
  空白（與淨屏同源 blank，保留區隔）、阿虞（folium:2＋
  main 入口＋原生 exe，宿主不相容，維持既有渲染）；
  市場新增候選中 antialias-ssaa-msaa（非歌詞樣式、無
  LICENSE）、bpm-style-director/lyric-style-switcher/
  random-pool-plus（樣式切換器非樣式本體）、stellar-stub
  （folium:2 契約、contexts main/export）不搬。
- 驗證：每模組 LICENSE 存在（motionlab 例外如上）、
  mod.json 可解析且 id 相符、全部 .mjs/.js `node --check`
  語法通過（不執行模組邏輯）、映射表完整、SW static-v60、
  模組按需載入不 precache、npm test 全過（268 測試；
  歷史移植層測試 36 檔改寫為模組本體覆蓋測試）。
- 限制：未經真實瀏覽器逐模組實測；folium:2 模組與吃
  音訊/設定面板的模組行為可能與 Folia 不同（見相容性
  限制）；repo 體積增加約 69.6 MB（signal-channel 引擎
  單檔約 13.9 MB 為最大宗）。

## 市場快照更新（2026-12-28）

重新核對 folium-compound HEAD `6002aeb` 後，補入先前盤點時未能
從上游 fork 目錄取到的巨幕（cinerama 1.0.1）與跳一跳
（visualizer-jump 1.3.0），以及新登記的「下一站，重逢」
（stellar-stub 0.1.3，Folium 2）。模組程式碼來自市場審查副本，
未改寫；cinerama / visualizer-jump 套件本身沒有 LICENSE 檔，
按其來源 repo 根 AGPL-3.0 登記並附授權全文。stellar-stub 套件
自帶 AGPL-3.0 LICENSE。

目前 `MOD_CATALOG` 有 **99 個 styleId 對應、98 個不同模組**
（波光與動感波光共用 wave-light）。Folium 1.0 模組由模組本體
渲染；stellar-stub 使用 Folium 2 client API，現有宿主提供其所需的
播放、歌詞時鐘、主題、視覺註冊與事件介面，播放器面板分頁註冊
保持 no-op。首次使用前仍需在真實瀏覽器確認這個 Folium 2 模組的
場景與單曲時間表顯示。
本專案歌詞樣式註冊表目前有 124 個 `STYLES` 加經典列表，合計
125 個可選項；前述 `MOD_CATALOG` 數字只統計 Folium 模組接線。
Service worker 更新為 `static-v61`；模組本體仍按需載入，不加入
靜態預快取。

目錄中另外有四個工具／調度模組（抗鋸齒、BPM 導演、樣式切換、
隨機池），不算獨立歌詞動畫樣式。流動字幕兩個變體附「僅限 Folia」
許可，禁止在其他專案重用程式碼，仍使用本專案原有實作；其 GitHub
公開託管與 Folium 市場上架許可不等於一般開源授權。
