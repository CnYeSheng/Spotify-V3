/**
 * lyric-styles.js — 舞台歌詞樣式系統的純邏輯核心（UMD：瀏覽器 global + Node require）
 *
 * 授權說明：Folia（chthollyphile/folia-major）為 AGPL-3.0 專案，
 * 本專案同為 AGPL-3.0（見 LICENSE/NOTICE）。2026-12-27 經使用者
 * 明確核准，Folia 內建 19 種樣式（流光/心象/雲階/浮名/莫奈/群唱/
 * 傾訴/回環/鏡台/時計/商籟/凝彩/繪光/花火/靜止/霧箋/町景/隱喻/
 * 調諧）已照原版排版、配色、動畫邏輯與參數移植進本專案原生舞台
 * （public/styles.css 移植層＋public/script.js 粒子/拆字），每段
 * 註明 Folia 來源檔案；其餘模組樣式仍為原創，未複製模組作者
 * 程式碼/CSS/資產。差異與限制見 docs/lyric-styles.md。
 * 2026-12-27 授權盤點（docs/folium-module-licenses.md：可直接
 * 移植 31/不可 67/查不到 1）後第一批移植 6 種模組樣式
 * （虹光/52Hz/文閃/星潮·銀河/MiSide 掉落/淨屏，AGPL/MIT，
 * 見 styles.css Folium 模組移植層與 NOTICE）；LIZI 搬運版 64 種
 * 與流動字幕 3 種授權範圍限 Folia，維持原創不複製。
 * 第二至第五批再移植 22 種（zilux2 六種/換景/活字/字潮/糖果飛行/
 * 雙語注音/花箋/提示詞/JIZURA/動字實驗台/黑膠/波光/動感波光/
 * IronTime/已發送/甜甜/阿虞）；巨幕/跳一跳授權證據弱且來源 repo
 * 無模組本體，跳過維持原創；空白與淨屏同源維持區隔。
 *
 * 盤點口徑（2026-12-26 查公開 README/更新記錄/Folium 模組市場）：
 * Folia 內建樣式 19 種（v0.7.22 的 15 種 + 霧箋/町景/隱喻/調諧），
 * 截圖的 44 是「內建 + 使用者已安裝模組」的個人清單，不是內建總數；
 * 模組市場的歌詞動畫遠多於 44（光 LIZI 系列就數十種）。
 * 原 44 列盤點（內建 19 + 模組 25）已全數 implemented；
 * 2026-12-26 擴充盤點再自 Folium 模組市場公開清單
 * （folium-compound.cielaniska.top 歌詞動畫分類）與官方文件
 * 補入 67 種模組樣式名稱（LIZI 系列 59 + 非 LIZI 8）；
 * 第十至二十一批已實作全部 67 種（52Hz/虹光/花箋/多巴胺/MiSide
 * 掉落/IronTime/JIZURA 文字 PV/阿虞/已發送/已發送 · iOS 26/
 * CSS 立方體/電蝕刻痕/霜花結晶/生物螢光/鈷藍網格/積木字牆/
 * 重字/琉璃幻境/雷暴雲砧/煙雨江南/98 磁帶記憶/落日公路/
 * 波普網點/體素街機/暗房顯影/重工電鋸火花/血月鴉群/
 * 空間玻璃視窗/隧道遠光/建築工程藍圖/黑色電影/非歐傳送門/
 * 水底教室/末班地鐵/煙花/末日高架/紙頁快閃/運動路徑/
 * 星軌跟拍/鏡潮/深淵標本/彩色刊報/拼豆工坊/極性排版/四季林徑/
 * 啵啵白紙/霓虹雨巷/手翻書劇場/懸塑平衡術/微距終端影院/FL 音軌台/動能排版/凸鏡劇場/瑞士拼貼/光學狹縫/達達剪貼/和紙詩鏡/流光表情堆/斷時巨刃/失重建築/聲軌鎖鏡/像素奇旅/光柵字境/手寫/空間遊走之線/暗工業檔案/信號撕裂），planned 歸零、面板無「即將推出」殘留，
 * 概念描述為依名稱推想的原創方向（見 docs 分批計畫）。
 * 「經典列表」是本專案既有樣式。2026-12-27 再依使用者截圖新增
 * Folium 市場模組樣式 7 種（動感波光/跳一跳/甜甜歌詞/雙語·注音
 * 歌詞/空白/流動字幕·簡單/流動字幕·完全，第二十二批）：市場公開
 * 清單未見這幾種的授權標示（動感波光僅見於 AI 導演描述列舉與
 * 波光模組描述提及參考來源、跳一跳僅一句描述、其餘未明載），
 * 授權未明故全數原創實作，只參考名稱/概念。因此 ALL_STYLES 共
 * 119 列 = 經典列表 + 盤點 111 列 + 截圖 7 列
 * （implemented 119 / planned 0）。
 * 2026-12-28 市場快照補入 stellar-stub 後：STYLES 124 列，
 * 原始盤點共 125 列；播放器執行時只公開 Folium 模組本體已接通的
 * 99 列，清單依 folium-host.js 的 MOD_CATALOG 篩選。
 * origin: folia-builtin = Folia 內建名稱；folia-mod = Folium
 * 模組市場公開名稱。概念描述皆為原創，未複製任何程式碼/CSS/資產。
 *
 * 這裡只放與 DOM 無關的邏輯（註冊表、段落切分、強度參數、設定驗證），
 * 可直接用 node --test 驗證；script.js 負責 DOM 渲染與事件。
 */
(function (global, factory) {
  'use strict';
  var host = global && global.FoliumHost;
  if (!host && typeof module !== 'undefined' && module.exports) {
    host = require('./folium-host.js');
  }
  var api = factory(host);
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (global) {
    global.LyricStyles = api;
  }
})(typeof window !== 'undefined' ? window : typeof globalThis !== 'undefined' ? globalThis : null, function (foliumHost) {
  'use strict';

  var GROUPS = ['列表系', '舞台大字系', '粒子光效系', '紙感拼貼系', '3D透視系', '場景系'];
  var INTENSITIES = ['calm', 'normal', 'chaotic'];
  var STORAGE_KEY = 'lyric-style-settings-v1';
  var DEFAULT_STYLE_ID = 'classic';
  var DEFAULT_INTENSITY = 'normal';
  var DEFAULT_FULLSCREEN_STAGE = true;
  // 預設保留本專案原始列表；進入舞台時另用最近使用的模組樣式。
  var DEFAULT_STAGE_STYLE_ID = 'backdrop';

  // 本專案既有樣式（不在 Folia 44 種盤點內）
  var CLASSIC_STYLE = {
    id: 'classic',
    name: '經典列表',
    concept: '整首歌詞直向列表捲動，目前句放大清晰、遠句漸糊漸淡，逐字軟邊填色。',
    status: 'implemented',
    group: '列表系',
    origin: 'project'
  };

  // 盤點 44 列：原已知 22 種（內建 19 + 模組 3）+ 市場補齊 22 種（見 MARKET_STYLES）。
  // status: implemented = 本批已實作；planned = 已盤點、尚未實作（面板顯示「即將推出」）。
  var STYLES = [
    { id: 'backdrop', name: '換景', concept: '換景移植（furry-maimai-fork/huanjing，AGPL-3.0，上游 Cloudy）：橫線紙/線場/剪報拼貼三套復古紙景段落換景，紙 #e7e3da、墨 #161616、紅筆 #c7362f 波浪線圈畫，剪報撕紙片＋已刊紅章。', status: 'implemented', group: '紙感拼貼系', origin: 'folia-mod' },
    { id: 'lumen-flow', name: '流光', concept: 'Folia classic 移植：單行大字置中，逐字旋轉點亮（待唱隱形模糊、目前字 accent 光暈放大、唱過字緩旋），整行呼吸輕浮。', status: 'implemented', group: '粒子光效系', origin: 'folia-builtin' },
    { id: 'mindscape', name: '心象', concept: 'Folia cadenza 移植：整句拆字散落、hero 字強調放大，目前字脈動發光，唱過字向外漂移。', status: 'implemented', group: '舞台大字系', origin: 'folia-builtin' },
    { id: 'cloud-steps', name: '雲階', concept: 'Folia partita 移植：詞塊沿引導線逐塊左右錯落下行，逐字點亮，整行呼吸浮動。', status: 'implemented', group: '3D透視系', origin: 'folia-builtin' },
    { id: 'metaphor', name: '隱喻', concept: 'Folia metaphor 移植：融球與半調網點壓過大字、差值反色，換句硬切。', status: 'implemented', group: '紙感拼貼系', origin: 'folia-builtin' },
    { id: 'tuning', name: '調諧', concept: 'Folia tune 移植：字符畫場景裡漂過的像素歌詞，等寬字逐字點亮，星月山丘陪聽。', status: 'implemented', group: '粒子光效系', origin: 'folia-builtin' },
    { id: 'sonnet', name: '商籟', concept: 'Folia sonnet 移植：邊框、引導線與鏤空巨字鋪開的詩稿頁面，襯線大字逐字落定。', status: 'implemented', group: '舞台大字系', origin: 'folia-builtin' },
    { id: 'condensed-color', name: '凝彩', concept: 'Folia tempera 移植：成片色塊與細密網點緩緩重組，歌詞壓過顏色時差值反色。', status: 'implemented', group: '粒子光效系', origin: 'folia-builtin' },
    { id: 'light-painting', name: '繪光', concept: 'Folia lumiere 移植：體積光穿過煙霧與浮塵，未唱字暗淡、目前字如被光照亮的刻字。', status: 'implemented', group: '粒子光效系', origin: 'folia-builtin' },
    { id: 'fireworks', name: '花火', concept: 'Folia hanabi 移植：夜空色塊版面與煙花粒子，唱過字翻煙花色，換句與目前字綻放。', status: 'implemented', group: '粒子光效系', origin: 'folia-builtin' },
    { id: 'townscape', name: '町景', concept: 'Folia machi 移植：微縮街景便利店招牌與廣告屏，歌詞在屏上逐字亮燈。', status: 'implemented', group: '場景系', origin: 'folia-builtin' },
    { id: 'mist-note', name: '霧箋', concept: 'Folia nebbia 移植：起霧公車窗上寫歌詞，窗外雨夜霓虹，字如抹開霧面浮現再重新起霧。', status: 'implemented', group: '紙感拼貼系', origin: 'folia-builtin' },
    { id: 'teleprompter', name: '提示詞', concept: '提示詞移植（baixiao0919/folia-visualizer-mods visualizer-prompt，MIT）：一句一小窗、逐詞打字劃下劃線、唱中詞殘影拖尾、鏡頭隨進度推近橫移、透明舞台。', status: 'implemented', group: '舞台大字系', origin: 'folia-mod' },
    { id: 'kinetic-lab', name: '動字實驗台', concept: '動字實驗台移植（baixiao0919/folia-motionlab，MIT）：24 套方案實驗台面（四角框刻度底紋），字詞隨進度拉伸傾斜彈跳，唱中硬陰影色塊（頻閃類特效依光敏安全不移植）。', status: 'implemented', group: '舞台大字系', origin: 'folia-mod' },
    { id: 'floating-name', name: '浮名', concept: 'Folia fume 移植：滿屏歌詞文章層層堆疊，鏡頭追著目前句推移，鄰句虛實浮沉。', status: 'implemented', group: '舞台大字系', origin: 'folia-builtin' },
    { id: 'monet', name: '莫奈', concept: 'Folia monet 移植：海報版面，左側歌詞軌、右側肖像虛線框、底部頻譜線。', status: 'implemented', group: '場景系', origin: 'folia-builtin' },
    { id: 'chorus', name: '群唱', concept: 'Folia cappella 移植：歌詞化成聊天氣泡左右往返，目前句是 accent 氣泡逐字點亮。', status: 'implemented', group: '列表系', origin: 'folia-builtin' },
    { id: 'confide', name: '傾訴', concept: 'Folia tilt 移植：長句斷行、斜體強調段 accent 細字上下交錯，像湊近低聲說話。', status: 'implemented', group: '舞台大字系', origin: 'folia-builtin' },
    { id: 'loop', name: '回環', concept: 'Folia claddagh 移植：歌詞沿 45 度傾斜橢圓環軌道推進，中央軸線隨進度伸展。', status: 'implemented', group: '3D透視系', origin: 'folia-builtin' },
    { id: 'mirror-stage', name: '鏡台', concept: 'Folia diorama 移植：點陣走廊與霧中 3D 舞台，鄰行依距離淡出，鏡頭隨進度推近。', status: 'implemented', group: '3D透視系', origin: 'folia-builtin' },
    { id: 'clockwork', name: '時計', concept: 'Folia pendolo 移植：左側鐘表盤 60 刻度與指針，歌詞沿弧線隨擒縱逐格推過。', status: 'implemented', group: '場景系', origin: 'folia-builtin' },
    { id: 'stillness', name: '靜止', concept: 'Folia still 移植：歌詞靜止在畫面中央三行，不做動畫也不渲染背景，最省資源。', status: 'implemented', group: '列表系', origin: 'folia-builtin' }
  ];

  // 本次盤點補齊的 22 種（Folium 模組市場公開清單名稱，概念原創）：
  // 第六批實作 6 種（話語/黑膠唱片/巨幕/摘星/波光/活字）、
  // 第七批實作 5 種（字潮/文閃/流動字幕/彈簧詩行/淨屏）、
  // 第八批實作 6 種（星潮·銀河/代碼雨/靜雪/餘燼/星際歌詞/粒子歌詞）、
  // 第九批（最後）實作 5 種（月落星階/流麻閃粉/糖果飛行/失真頻道/像素旅途），
  // 44 列全數 implemented，面板無「即將推出」。
  var MARKET_STYLES = [
    { id: 'huayu', name: '話語', concept: '話語移植（furry-maimai-fork/zilux2-folia mods/huayu，AGPL-3.0-only，上游 Zilux2）：聊天記錄氣泡（auto 隨封面色、widthRatio .56），未唱字 opacity .4，唱中辉光，700ms 彈性過衝入場，前後句為上下訊息。', status: 'implemented', group: '列表系', origin: 'folia-mod' },
    { id: 'vinyl', name: '黑膠唱片', concept: '黑膠唱片移植（Zhangyx0824/folia-mod-vinyl-disc，MIT）：封面碟心 72%、唱片 62% 高緩轉 20s/圈、溝槽高光唱臂，逐字已唱取封面主色。', status: 'implemented', group: '場景系', origin: 'folia-mod' },
    { id: 'mega-screen', name: '巨幕', concept: 'LED 大屏舞台：點陣底紋與跑馬燈帶，巨字逐字點亮如戶外廣告屏。', status: 'implemented', group: '舞台大字系', origin: 'folia-mod' },
    { id: 'stargazing', name: '摘星', concept: '摘星移植（furry-maimai-fork/zilux2-folia mods/zhaixing，AGPL-3.0-only，上游 Zilux2）：orion 星河配色 #598fff/#a286ff/#ffc894、銀盤傾角 17°，逐字 gather 1250ms 星塵聚攏，唱中 heart 色辉光放大。', status: 'implemented', group: '粒子光效系', origin: 'folia-mod' },
    { id: 'wave-glow', name: '波光', concept: '波光移植（Zhangyx0824/folia-mod-wave-light，MIT）：封面主色暗色水面、左右同心圓波紋、居中大歌詞逐字模糊收斂、翻譯獨立成塊（靜版亮度/速度約 .7）。', status: 'implemented', group: '粒子光效系', origin: 'folia-mod' },
    { id: 'letterpress', name: '活字', concept: '活字移植（furry-maimai-fork/letterpress，AGPL-3.0，上游 Aria）：深底 #0e0e10 反字字盤＋米白紙頁 #f2ead8，w900 逐字壓印（未唱不顯示、唱中章紅 #c2452d scale 1.1 鋼印墨暈、唱過壓痕）。', status: 'implemented', group: '紙感拼貼系', origin: 'folia-mod' },
    { id: 'word-tide', name: '字潮', concept: '字潮移植（furry-maimai-fork/zichao，AGPL-3.0，上游 Muci）：16 種構圖文字海報、透明底透出封面，字詞波浪涌入，唱中 hero 放大辉光＋衝擊波環，鏡頭隨進度傾斜。', status: 'implemented', group: '舞台大字系', origin: 'folia-mod' },
    { id: 'text-flash', name: '文閃', concept: '文閃移植（furry-maimai-fork/wenflash，AGPL-3.0，上游 Zilux2 MIT）：#09090b 底、#f6f2ea 實心/鏤空鏈式交替、目前字 accent 色塊硬陰影，鏡頭隨進度跟唱（入場閃爍封頂單次淡入）。', status: 'implemented', group: '舞台大字系', origin: 'folia-mod' },
    { id: 'star-tide', name: '星潮·銀河', concept: '星潮·銀河移植（w0w1w2/stardrift，MIT）：星海流星、逐字由 scale .12 放大出現、唱中 accent 柔光罩與 18px 輝光，唱過縮小淡出（整行保留置中可讀）。', status: 'implemented', group: '粒子光效系', origin: 'folia-mod' },
    { id: 'moon-steps', name: '月落星階', concept: '月落星階移植（furry-maimai-fork/zilux2-folia mods/moonfall，AGPL-3.0-only，上游 Zilux2）：月金配色 gold 255,211,108/sky #01041b，螺旋金階＋月相，字詞沿弧錯落，唱中金輝星火。', status: 'implemented', group: '3D透視系', origin: 'folia-mod' },
    { id: 'glitter-flow', name: '流麻閃粉', concept: '流麻閃粉移植（furry-maimai-fork/zilux2-folia mods/sandglint，AGPL-3.0-only，上游 Zilux2）：原彩五色 #ff7511/#1c40ff/#ff2113/#0eff8e/#7513ff 流體色團＋閃粉，逐字 fade 500ms 彈性落定，唱過融化淡出。', status: 'implemented', group: '粒子光效系', origin: 'folia-mod' },
    { id: 'candy-flight', name: '糖果飛行', concept: '糖果飛行移植（furry-maimai-fork/candy-flight，AGPL-3.0，上游 Zilux2）：粉彩糖果分層景、糖衣立體字（粉彩擠出＋亮面），逐字彈性上浮，唱中長音果凍搖晃。', status: 'implemented', group: '3D透視系', origin: 'folia-mod' },
    { id: 'glitch-channel', name: '失真頻道', concept: '失真頻道移植（furry-maimai-fork/zilux2-folia mods/signal-channel，AGPL-3.0-only，上游 Zilux2）：CRT 四分屏＋01 ON AIR 牌、掃描線，逐字紅青色偏鎖定，換句 .32s 彈性小錯位（flicker 頻閃依光敏安全不移植）。', status: 'implemented', group: '場景系', origin: 'folia-mod' },
    { id: 'pixel-journey', name: '像素旅途', concept: '像素旅途移植（furry-maimai-fork/zilux2-folia mods/pixel-journey，AGPL-3.0-only，上游 Zilux2）：落日海港像素風景、等寬像素字硬陰影擠出，目前字金色 #f2c51d 方塊底彈跳踩字（角色/風景資產不搬）。', status: 'implemented', group: '場景系', origin: 'folia-mod' },
    { id: 'flowing-captions', name: '流動字幕', concept: '動態排版字幕：四種構圖逐句輪換（置中/靠左/靠右/錯落），逐字跟拍點亮並帶字幕底線。', status: 'implemented', group: '舞台大字系', origin: 'folia-mod' },
    { id: 'clean-screen', name: '淨屏', concept: '淨屏移植（furry-maimai-fork/blank，AGPL-3.0）：不渲染任何歌詞與字幕、布景全透明透出封面背景，只留一條細進度線，嵌入列表仍可讀全部歌詞。', status: 'implemented', group: '列表系', origin: 'folia-mod' },
    { id: 'code-rain', name: '代碼雨', concept: '代碼雨移植（woshi32s/liziair 027 代码雨，AGPL-3.0 README 聲明、無 LICENSE 檔）：雨柱光柵寫入、沉積格灼白 #eafff2 冷卻成綠、片假名亂碼雨幕。', status: 'implemented', group: '粒子光效系', origin: 'folia-mod' },
    { id: 'quiet-snow', name: '靜雪', concept: '靜雪移植（woshi32s/liziair 008 静雪，AGPL-3.0 README 聲明、無 LICENSE 檔）：三層飄雪視差、雪晶逐字落進筆畫凝句、唱過壓實雪白。', status: 'implemented', group: '場景系', origin: 'folia-mod' },
    { id: 'embers', name: '餘燼', concept: '餘燼移植（woshi32s/liziair 010 余烬，AGPL-3.0 README 聲明、無 LICENSE 檔）：火星駐波逐團點火、四檔火焰色（255,112,48→255,232,186）、未唱暗紅餘燼。', status: 'implemented', group: '粒子光效系', origin: 'folia-mod' },
    { id: 'interstellar', name: '星際歌詞', concept: '星際歌詞移植（woshi32s/liziair 002 星际歌词，AGPL-3.0 README 聲明、無 LICENSE 檔）：星海穿行、目前句由遠逼近落定、星點光跡與 accent [150,170,255] 星光。', status: 'implemented', group: '粒子光效系', origin: 'folia-mod' },
    { id: 'particle-lyrics', name: '粒子歌詞', concept: '粒子歌詞移植（woshi32s/liziair 001 粒子歌词，AGPL-3.0 README 聲明、無 LICENSE 檔）：流場粒子逐字聚攏成形（charLead .35s、formT .5s）、未唱未聚微糊、唱過點陣光痕。', status: 'implemented', group: '粒子光效系', origin: 'folia-mod' },
    { id: 'spring-verse', name: '彈簧詩行', concept: '彈簧詩行移植（furry-maimai-fork/lizi-mods lizi-663-spring-verse，AGPL-3.0；LIZI 663 弹簧诗行）：每字獨立彈簧 stiffness 210／damping 14.5／stagger 42ms，逐字自下方破土回彈、流色壁紙 #06070b、accent [150,170,255]、宋體 hero。', status: 'implemented', group: '舞台大字系', origin: 'folia-mod' }
  ];
  STYLES = STYLES.concat(MARKET_STYLES);

  // 擴充盤點 67 種（2026-12-26，Folium 模組市場公開清單歌詞動畫分類
  // 與 Folia 官方 Folium 文件；LIZI 系列 59 + 非 LIZI 8：52Hz/虹光/
  // 花箋/多巴胺/MiSide 掉落/IronTime/JIZURA 文字 PV/阿虞）。
  // 第十批實作前 6 種（52Hz/虹光/花箋/多巴胺/MiSide 掉落/IronTime）、
  // 第十一批再實作 6 種（JIZURA 文字 PV/阿虞/已發送/已發送 · iOS 26/
  // CSS 立方體/電蝕刻痕）、第十二批再實作 6 種（霜花結晶/生物螢光/
  // 鈷藍網格/積木字牆/重字/琉璃幻境）、第十三批再實作 5 種
  // （雷暴雲砧/煙雨江南/98 磁帶記憶/落日公路/波普網點）、第十四批
  // 再實作 6 種（體素街機/暗房顯影/重工電鋸火花/血月鴉群/
  // 空間玻璃視窗/隧道遠光）、第十五批再實作 5 種（建築工程藍圖/
  // 黑色電影/非歐傳送門/水底教室/末班地鐵）、第十六批再實作 6 種
  // （煙花/末日高架/紙頁快閃/運動路徑/星軌跟拍/鏡潮）、第十七批再實作 5 種
  // （深淵標本/彩色刊報/拼豆工坊/極性排版/四季林徑）、第十八批再實作 6 種
  // （啵啵白紙/霓虹雨巷/手翻書劇場/懸塑平衡術/微距終端影院/FL 音軌台）、
  // 第十九批再實作 5 種（動能排版/凸鏡劇場/瑞士拼貼/光學狹縫/達達剪貼）、
  // 第二十批再實作 6 種（和紙詩鏡/流光表情堆/斷時巨刃/失重建築/聲軌鎖鏡/像素奇旅）、
  // 第二十一批再實作最後 5 種（光柵字境/手寫/空間遊走之線/暗工業檔案/信號撕裂），
  // planned 歸零、面板無「即將推出」殘留（planned 機制本身保留：
  // validateSettings 只接受 implemented）；概念皆為依名稱推想的
  // 原創方向，未複製任何程式碼/CSS/資產/文案。分批計畫見
  // docs/lyric-styles.md（第十至第二十一批，每批 5-6 種）。
  var EXPANSION_STYLES = [
    { id: 'hz52', name: '52Hz', concept: '52Hz 移植（Folia 官方範例 visualizer52hz，AGPL-3.0）：整句以 alpha .3 出現、逐字 accent 光暈點亮膨脹（SWELL .12 封頂 1.08），節拍年輪自字形輪廓擴散約 10s 抵達邊緣淡出。', status: 'implemented', group: '粒子光效系', origin: 'folia-mod' },
    { id: 'aurora', name: '虹光', concept: '虹光移植（Folia 官方範例 sample-aurora-visualizer，AGPL-3.0）：透出宿主背景，未唱字 rgba 白 .28，逐字色相遞進 hsl 90% 掃過、唱中上浮 2px 帶同色光暈。', status: 'implemented', group: '粒子光效系', origin: 'folia-mod' },
    { id: 'huajian', name: '花箋', concept: '花箋移植（wittyfunn/folia-huajian，MIT）：暖宣紙柔霧顯字、演唱三態（未唱柔暗模糊→正唱膠片光暈托底→已唱余韻退溫），襯線字＋花影（AI 導演接口不接）。', status: 'implemented', group: '紙感拼貼系', origin: 'folia-mod' },
    { id: 'dopamine', name: '多巴胺', concept: '高飽和糖果色塊與彈跳大字，逐字蹦出多巴胺式快感。', status: 'implemented', group: '舞台大字系', origin: 'folia-mod' },
    { id: 'miside-drop', name: 'MiSide 掉落', concept: 'MiSide 掉落移植（baiyangmuzz/miside-drop，MIT）：打字機逐字浮現，白字灰階七層立體擠出，整句唱完墜落地面線（82%）彈跳停留後淡出。', status: 'implemented', group: '舞台大字系', origin: 'folia-mod' },
    { id: 'iron-time', name: 'IronTime', concept: 'IronTime 移植（voidkio/iron-time，MIT）：鍛火逐字落錘（白熱 #FFF8E7→橙紅 #E24E14→氧化壓暗）、衝擊波環、余燼上飄，十字閃光/震屏依光敏安全封頂。', status: 'implemented', group: '粒子光效系', origin: 'folia-mod' },
    { id: 'jizura-pv', name: 'JIZURA 文字 PV', concept: 'JIZURA 文字 PV 移植（baixiao0919/folia-visualizer-mods visualizer-kinetic，MIT，內嵌 JIZURA © hakoniwa MIT）：黑底襯線逐字亮起、十二套風格色（#FF2BD6/#22E6FF/#E8C21A），唱中色塊硬陰影。', status: 'implemented', group: '舞台大字系', origin: 'folia-mod' },
    { id: 'ayu', name: '阿虞', concept: '阿虞移植（ayu045512/Folia---immersive-playback-page，MIT）：封面色模糊沉浸場景＋左側封面卡（圓角 clamp(13px,2cqi,24px)）、逐詞填色、鄰行 blur 1.4px 淡化。', status: 'implemented', group: '列表系', origin: 'folia-mod' },
    { id: 'sent', name: '已發送', concept: '已發送移植（woshi32s/folia-mod-lizi-imessage-504，MIT，LIZI 本人）：iMessage 黑底對話、藍氣泡 #0b84ff 逐字點亮、灰氣泡歷史、靈動島膠囊隨進度发光。', status: 'implemented', group: '列表系', origin: 'folia-mod' },
    { id: 'sent-ios26', name: '已發送 · iOS 26', concept: '已發送 · iOS 26 移植（furry-maimai-fork/lizi-mods lizi-669-sent-ios26，AGPL-3.0；LIZI 669）：鈦框手機＋雨滴壁紙漸層、靈動島 184×34、藍氣泡 rgba(34,144,255,.91)→rgba(15,118,246,.91)、灰氣泡 rgba(30,34,40,.74)。', status: 'implemented', group: '列表系', origin: 'folia-mod' },
    { id: 'css-cube', name: 'CSS 立方體', concept: 'CSS 立方體移植（woshi32s/liziair 031 CSS 立方体，AGPL-3.0 README 聲明、無 LICENSE 檔）：字貼自轉立方體面、六面色相偏移、118deg 面板高光、逐字翻面揭示 .55s。', status: 'implemented', group: '3D透視系', origin: 'folia-mod' },
    { id: 'electro-etch', name: '電蝕刻痕', concept: '電蝕刻痕移植（woshi32s/liziair 067 电蚀刻痕，AGPL-3.0 README 聲明、無 LICENSE 檔）：電弧刀路燒灼筆畫、溫度四檔白熱→橙→暗紅→冷槽、鋼板拉絲工件框。', status: 'implemented', group: '粒子光效系', origin: 'folia-mod' },
    { id: 'frost-crystal', name: '霜花結晶', concept: '霜花結晶移植（woshi32s/liziair 083 霜花结晶，AGPL-3.0 README 聲明、無 LICENSE 檔）：六角枝晶自字心生長、三檔霜色舊灰藍→新青白→剛長出白。', status: 'implemented', group: '場景系', origin: 'folia-mod' },
    { id: 'bioluminescence', name: '生物螢光', concept: '生物螢光移植（woshi32s/liziair 099 生物荧光，AGPL-3.0 README 聲明、無 LICENSE 檔）：螢光素前沿擴散 r=26√age 壽命 1.6s、核心脈動、體積光暈。', status: 'implemented', group: '粒子光效系', origin: 'folia-mod' },
    { id: 'cobalt-grid', name: '鈷藍網格', concept: '鈷藍網格移植（woshi32s/liziair 305 钴蓝网格，AGPL-3.0 README 聲明、無 LICENSE 檔）：瑞士 12 欄網格、鈷藍 #3f6bff、右側雙色調版、逐字點亮 accent 底線。', status: 'implemented', group: '3D透視系', origin: 'folia-mod' },
    { id: 'block-wall', name: '積木字牆', concept: '積木字牆移植（woshi32s/liziair 510 积木字墙，AGPL-3.0 README 聲明、無 LICENSE 檔）：字詞成磚砌牆、字面 #fff6e7、亮磚 rgb(48,54,79)、飛入 .52s 落定閃光。', status: 'implemented', group: '舞台大字系', origin: 'folia-mod' },
    { id: 'heavy-word', name: '重字', concept: '重字移植（woshi32s/liziair 514 重字，AGPL-3.0 README 聲明、無 LICENSE 檔）：淺底 #ececea 深字實體、墜落彈跳、碎塊堆與推土機黃 #f0b41c。', status: 'implemented', group: '舞台大字系', origin: 'folia-mod' },
    { id: 'glaze-realm', name: '琉璃幻境', concept: '琉璃幻境移植（woshi32s/liziair 519 琉璃幻境，AGPL-3.0 README 聲明、無 LICENSE 檔）：極光色盤、宋體逐字 blur 消散進場 .95s、棱鏡折射光暈。', status: 'implemented', group: '粒子光效系', origin: 'folia-mod' },
    { id: 'thunder-anvil', name: '雷暴雲砧', concept: '雷暴雲砧移植（woshi32s/liziair 542 雷暴云砧，AGPL-3.0 README 聲明、無 LICENSE 檔）：雲砧壓頂、雨絲斜落、閃電 11s 長週期單次亮起亮度封頂、accent rgb(158,136,255)。', status: 'implemented', group: '場景系', origin: 'folia-mod' },
    { id: 'misty-jiangnan', name: '煙雨江南', concept: '煙雨江南移植（furry-maimai-fork/lizi-mods lizi-552-rainpavilion，AGPL-3.0；LIZI 552 烟雨江南）：像素水鄉粉牆黛瓦/石橋/烏篷船/柳絲雨絲、宋體歌詞懸浮雨空逐字點亮、水面倒影。', status: 'implemented', group: '場景系', origin: 'folia-mod' },
    { id: 'cassette-98', name: '98 磁帶記憶', concept: '98 磁帶記憶移植（woshi32s/liziair 558 98磁带记忆，AGPL-3.0 README 聲明、無 LICENSE 檔）：VHS 尋像器雪花噪點/掃描線、OSD 綠、體素字暖白 RGB 色差、雙帶輪捲動。', status: 'implemented', group: '場景系', origin: 'folia-mod' },
    { id: 'sunset-highway', name: '落日公路', concept: '落日公路移植（furry-maimai-fork/lizi-mods lizi-559-highway，AGPL-3.0；LIZI 559 落日合成器公路）：條紋落日 #ff2f9a、青色透視網格地面、italic 鍍鉻體素字。', status: 'implemented', group: '場景系', origin: 'folia-mod' },
    { id: 'pop-halftone', name: '波普網點', concept: '波普網點移植（furry-maimai-fork/lizi-mods lizi-561-popart，AGPL-3.0；LIZI 561 波普网点分镜）：CMYK 半調網點、爆炸星背板、擬聲詞分鏡、唱中黑字黃底套色錯版。', status: 'implemented', group: '紙感拼貼系', origin: 'folia-mod' },
    { id: 'voxel-arcade', name: '體素街機', concept: '體素街機移植（furry-maimai-fork/lizi-mods lizi-563-arcade，AGPL-3.0；LIZI 563 体素街机厅）：16 色 PAL 發光體素方塊逐字掉落拼合、CRT 掃描線、方塊地形捲動。', status: 'implemented', group: '3D透視系', origin: 'folia-mod' },
    { id: 'darkroom', name: '暗房顯影', concept: '暗房顯影移植（woshi32s/liziair 564 暗房显影，AGPL-3.0 README 聲明、無 LICENSE 檔）：銀鹽結晶沿字形自相紙生長、安全燈紅暈封頂、逐字顯影由模糊轉清晰。', status: 'implemented', group: '紙感拼貼系', origin: 'folia-mod' },
    { id: 'chainsaw-sparks', name: '重工電鋸火花', concept: '重工電鋸火花移植（woshi32s/liziair 568 重工电锯火花，AGPL-3.0 README 聲明、無 LICENSE 檔）：厚鋼板等離子切穿、未唱藍白熾亮、唱中熔融、唱過暗藍氧化、Canvas 火花原色盤。', status: 'implemented', group: '粒子光效系', origin: 'folia-mod' },
    { id: 'blood-moon-crows', name: '血月鴉群', concept: '血月鴉群移植（woshi32s/liziair 570 血月鸦群，AGPL-3.0 README 聲明、無 LICENSE 檔）：巨型血月 #8c1420、鴉群剪影掠過、宋體碑文字餘燼描邊、不做 flash 頻閃。', status: 'implemented', group: '場景系', origin: 'folia-mod' },
    { id: 'spatial-glass', name: '空間玻璃視窗', concept: '空間玻璃視窗移植（woshi32s/liziair 581 空间玻璃视窗，AGPL-3.0 README 聲明、無 LICENSE 檔）：流體玻璃面板堆疊、玻璃字折射色散亮邊、accent [150,168,255] 三色極光暈。', status: 'implemented', group: '3D透視系', origin: 'folia-mod' },
    { id: 'tunnel-headlight', name: '隧道遠光', concept: '隧道遠光移植（furry-maimai-fork/lizi-mods lizi-582-tunnel，AGPL-3.0；LIZI 582 隧道远光）：混凝土拱隧道拱肋迎面循環、鈉燈與遠光眩光封頂、體素字近大遠小、accent [255,153,34]。', status: 'implemented', group: '3D透視系', origin: 'folia-mod' },
    { id: 'blueprint', name: '建築工程藍圖', concept: '建築工程藍圖移植（woshi32s/liziair 584 建筑工程蓝图，AGPL-3.0 README 聲明、無 LICENSE 檔）：字形建築剖面線框、尺寸標註框與刻度環、未唱 #2a7798 唱中 #e9f9ff。', status: 'implemented', group: '紙感拼貼系', origin: 'folia-mod' },
    { id: 'film-noir', name: '黑色電影', concept: '黑色電影移植（furry-maimai-fork/lizi-mods lizi-604-noir，AGPL-3.0；LIZI 604 黑色电影）：95% 黑白灰百葉窗斜紋光切石膏字、冷光慢呼吸不頻閃、accent 紅 #ce2a20 點綴。', status: 'implemented', group: '場景系', origin: 'folia-mod' },
    { id: 'non-euclidean-portal', name: '非歐傳送門', concept: '非歐傳送門移植（furry-maimai-fork/lizi-mods lizi-614-portal，AGPL-3.0；LIZI 614 非欧传送门）：冷藍↔暖金雙世界門框反向緩旋、字塊前冷後暖雙層錯位。', status: 'implemented', group: '3D透視系', origin: 'folia-mod' },
    { id: 'underwater-classroom', name: '水底教室', concept: '水底教室移植（furry-maimai-fork/lizi-mods lizi-617-underwater，AGPL-3.0；LIZI 617 水底教室）：沉水黑板粉筆浮雕字、丁達爾光柱焦散、Canvas 氣泡 #dcfaff 緩升。', status: 'implemented', group: '場景系', origin: 'folia-mod' },
    { id: 'last-metro', name: '末班地鐵', concept: '末班地鐵移植（furry-maimai-fork/lizi-mods lizi-618-last-metro，AGPL-3.0；LIZI 618 末班地铁）：深夜車廂寬車窗、隧道流光、立體金屬字壓玻璃＋30% 幽靈重影、底 #04070b、accent #ffb066。', status: 'implemented', group: '場景系', origin: 'folia-mod' },
    { id: 'hanabi-lizi', name: '煙花', concept: '煙花移植（furry-maimai-fork/lizi-mods lizi-620-fireworks，AGPL-3.0；LIZI 620 烟花）：摩天輪霓虹環、火星凝字緩墜、唱到白金爆閃封頂不頻閃、底 #03050c、accent #ffbe78、ghost 35。', status: 'implemented', group: '粒子光效系', origin: 'folia-mod' },
    { id: 'doomsday-viaduct', name: '末日高架', concept: '末日高架移植（furry-maimai-fork/lizi-mods lizi-621-overpass，AGPL-3.0；LIZI 621 末日高架）：血橙殘陽沉海、斷裂跨海高架、鏽蝕金屬巨字逆光 rim、accent [255,90,40]。', status: 'implemented', group: '場景系', origin: 'folia-mod' },
    { id: 'paper-flash', name: '紙頁快閃', concept: '紙頁快閃移植（furry-maimai-fork/lizi-mods lizi-628-paperflash，AGPL-3.0；LIZI 628 纸页快闪）：中心詞嵌報紙正文、螢光筆已劃好、紙面 #f5eeda、正文墨 #18140f、不頻閃。', status: 'implemented', group: '紙感拼貼系', origin: 'folia-mod' },
    { id: 'motion-path', name: '運動路徑', concept: '運動路徑移植（furry-maimai-fork/lizi-mods lizi-629-motionpath，AGPL-3.0；LIZI 629 运动路径）：無限白空間黃絲帶路徑、藍進度刻度環、墨 #0b0b0b、accent [16,16,224]。', status: 'implemented', group: '舞台大字系', origin: 'folia-mod' },
    { id: 'star-trail-tracking', name: '星軌跟拍', concept: '星軌跟拍移植（furry-maimai-fork/lizi-mods lizi-631-startrack，AGPL-3.0；LIZI 631 星轨跟拍）：分層視差星空銀河帶、鎖定環跟拍、底 #02030a、accent [150,168,255]。', status: 'implemented', group: '粒子光效系', origin: 'folia-mod' },
    { id: 'mirror-tide', name: '鏡潮', concept: '鏡潮移植（furry-maimai-fork/lizi-mods lizi-660-mirror-tide，AGPL-3.0；LIZI 660 镜潮）：鹽原巨環＋倒影水面、宋體骨白字立潮線、ember rgb(230,158,96)、底 #040607。', status: 'implemented', group: '3D透視系', origin: 'folia-mod' },
    { id: 'abyss-specimen', name: '深淵標本', concept: '深淵標本移植（furry-maimai-fork/lizi-mods lizi-664-deep-specimen，AGPL-3.0；LIZI 664 深渊标本）：封面五切片黑白成像（X光/負片/網點/線稿）、證物框套準標記、逐字取反 difference、全片黑白灰。', status: 'implemented', group: '場景系', origin: 'folia-mod' },
    { id: 'color-newspaper', name: '彩色刊報', concept: '彩色刊報移植（furry-maimai-fork/lizi-mods lizi-665-color-gazette，AGPL-3.0；LIZI 665 彩色刊报）：象牙紙跨頁 #F4F0E7、紅 #E6392F／藍 #1D4ED8／黃 #FFE14D 標記、黑膠副刊、四套不對稱版式。', status: 'implemented', group: '紙感拼貼系', origin: 'folia-mod' },
    { id: 'perler-workshop', name: '拼豆工坊', concept: '拼豆工坊移植（furry-maimai-fork/lizi-mods lizi-666-perler-beads，AGPL-3.0；LIZI 666 拼豆工坊）：釘板 104 格、中空豆 144 色庫落位拼封面歌詞、唱詞豆發光彈起、底 #12141a。', status: 'implemented', group: '紙感拼貼系', origin: 'folia-mod' },
    { id: 'polarity-typesetting', name: '極性排版', concept: '極性排版移植（furry-maimai-fork/lizi-mods lizi-668-polarity-kinetics，AGPL-3.0；LIZI 668 极性排版）：AE 動力學排版 25 套分鏡、純黑 #050507 與紙白 #ECEBE6 極性切換（頻率 high 封頂不頻閃）、紅 #D93829 點綴、快門閘門與透視網格。', status: 'implemented', group: '舞台大字系', origin: 'folia-mod' },
    { id: 'four-seasons-path', name: '四季林徑', concept: '四季林徑移植（furry-maimai-fork/lizi-mods lizi-671-four-seasons，AGPL-3.0；LIZI 671 四季林径）：體素林間小徑、春夏秋冬隨進度每 1/4 輪轉（櫻 #ff9ebc／夏綠 #8ad468／秋橙 #f47a22／冬雪 #f4f9ff）、深棕描邊體素字逐字暖焰。', status: 'implemented', group: '場景系', origin: 'folia-mod' },
    { id: 'bopo-white-paper', name: '啵啵白紙', concept: '啵啵白紙移植（furry-maimai-fork/lizi-mods lizi-672-bobo-pop，AGPL-3.0；LIZI 672 啵啵白纸）：奶白紙 #FAF9F6、墨 #232028 圓潤字逐字 Q 彈（bounce 1.8／stagger 55ms／shadow .7）、節拍輕彈、浮空投影（內嵌字體不搬）。', status: 'implemented', group: '紙感拼貼系', origin: 'folia-mod' },
    { id: 'neon-rain-alley', name: '霓虹雨巷', concept: '霓虹雨巷移植（furry-maimai-fork/lizi-mods lizi-674-neon-alley，AGPL-3.0；LIZI 674 霓虹雨巷）：第一人稱雨夜老街漫步、居酒屋/便利店/書店霓虹與紙燈籠、積水鏡面倒影、透明雨傘、素淨襯線歌詞零霓虹邊框、底 #070a14。', status: 'implemented', group: '場景系', origin: 'folia-mod' },
    { id: 'flipbook-theatre', name: '手翻書劇場', concept: '手翻書劇場移植（furry-maimai-fork/lizi-mods lizi-675-flipbook-theater，AGPL-3.0；LIZI 675 手翻书剧场）：厚素描手翻書雙環裝訂、米白紙 #efe6d5、14fps 沸騰線火柴人、橫線手寫歌詞逐字落墨鉛筆/螢光下劃線。', status: 'implemented', group: '紙感拼貼系', origin: 'folia-mod' },
    { id: 'suspended-balance', name: '懸塑平衡術', concept: '懸塑平衡術移植（furry-maimai-fork/lizi-mods lizi-678-kinetic-mobile，AGPL-3.0；LIZI 678 悬塑平衡术）：Calder×包豪斯多級平衡橫臂、朱紅圓盤 #d93829／群青 #1e4fa3／藏紅花黃 #e6a817 幾何雕塑、字牌未唱側轉唱到彈簧翻正點亮朱紅。', status: 'implemented', group: '3D透視系', origin: 'folia-mod' },
    { id: 'macro-terminal-cinema', name: '微距終端影院', concept: '微距終端影院移植（furry-maimai-fork/lizi-mods lizi-679-macro-cli-cinema，AGPL-3.0；LIZI 679 微距终端影院）：純黑實拍屏攝終端、20 機位一鏡到底、逐字淺景深拉焦、RGB 像素矩陣、光學色散、JetBrains Mono、光標 softBlink 1.1s 封頂。', status: 'implemented', group: '場景系', origin: 'folia-mod' },
    { id: 'fl-track-deck', name: 'FL 音軌台', concept: 'FL 音軌台移植（furry-maimai-fork/lizi-mods lizi-680-fl-track-deck，AGPL-3.0；LIZI 680 FL 音轨台）：2 軌編排台、上軌人聲切片波條 #FF9D3B、下軌 26 階鋼琴卷帘 #34D399 橫向寫字、頂欄 Transport、底部監聽字幕條、小節網格。', status: 'implemented', group: '舞台大字系', origin: 'folia-mod' },
    { id: 'kinetic-typesetting', name: '動能排版', concept: '動能排版移植（furry-maimai-fork/lizi-mods lizi-681-kinetic-type，AGPL-3.0；LIZI 681 动能排版）：AE 動力學貼片 28 套分鏡、純黑底主色 #FF1A1A、seg2 分詞、全鏡 YRC 逐字、連續彈簧運鏡退場、殘影 ghost。', status: 'implemented', group: '舞台大字系', origin: 'folia-mod' },
    { id: 'convex-lens-theatre', name: '凸鏡劇場', concept: '凸鏡劇場移植（furry-maimai-fork/lizi-mods lizi-683-convex-mirror，AGPL-3.0；LIZI 683 凸镜剧场）：純黑劇場中央凸面鏡窗 clamp(240px,78vmin,640px) 圓角 16%、機械臂穩鏡一鏡到底、curvature 68／edgeBlur 65／rim 100 玻璃高光。', status: 'implemented', group: '3D透視系', origin: 'folia-mod' },
    { id: 'swiss-collage', name: '瑞士拼貼', concept: '瑞士拼貼移植（furry-maimai-fork/lizi-mods lizi-685-swiss-collage，AGPL-3.0；LIZI 685 瑞士拼贴）：12×8 瑞士格線、底 #0c0c0e 紙 #f4f2ee 紅 #ff4830、Impact 展示字、套準標記、版式隨機每句換版、鼓點反色預設關。', status: 'implemented', group: '紙感拼貼系', origin: 'folia-mod' },
    { id: 'optical-slit', name: '光學狹縫', concept: '光學狹縫移植（furry-maimai-fork/lizi-mods lizi-686-slit-scan，AGPL-3.0；LIZI 686 光学狭缝）：離屏排版經柱面透鏡與時間狹縫折射、短詞全效長音拖尾漸慢、layout mix／camDyn 72／beatImpulse 82、底 #060608 字 #f4f4f6 紅 #ff3355。', status: 'implemented', group: '粒子光效系', origin: 'folia-mod' },
    { id: 'dada-collage', name: '達達剪貼', concept: '達達剪貼移植（furry-maimai-fork/lizi-mods lizi-690-dada-collage，AGPL-3.0；LIZI 690 达达剪贴）：牛皮紙 #cbb79a 程序化噪點格線、撕紙紙片拼貼膠帶、定格 8fps、撕邊 tear 1、紙色 tone paper、殘留撕痕。', status: 'implemented', group: '紙感拼貼系', origin: 'folia-mod' },
    { id: 'washi-poem-mirror', name: '和紙詩鏡', concept: '和紙詩鏡移植（furry-maimai-fork/lizi-mods lizi-696-washi-poetry，AGPL-3.0；LIZI 696 和纸诗镜）：和紙 #f4f2ed 墨 #232629、經典 6 套構圖（全 16 套）、立體伴字毛筆游絲、封面水彩取色、呼吸脈衝 .35、殘影 2 層。', status: 'implemented', group: '紙感拼貼系', origin: 'folia-mod' },
    { id: 'glow-emoji-pile', name: '流光表情堆', concept: '流光表情堆移植（furry-maimai-fork/lizi-mods lizi-697-glitter-stack，AGPL-3.0；LIZI 697 流光表情堆）：透明底流光字表情瀑布、10 套序列幀字效 s01_zishou、純白底、chat 堆疊、底鼓 Q 彈、YRC 逐字掃亮（序列幀資產不搬）。', status: 'implemented', group: '舞台大字系', origin: 'folia-mod' },
    { id: 'timebreak-blade', name: '斷時巨刃', concept: '斷時巨刃移植（furry-maimai-fork/lizi-mods lizi-699-chrono-guillotine，AGPL-3.0；LIZI 699 断时巨刃）：高反差工業機械 3D 排字、7 套導演構圖按句硬切、紅刃 #ff2a4b、色散重影/膠片顆粒/掃描線、頻閃 strobe 封頂不頻閃。', status: 'implemented', group: '舞台大字系', origin: 'folia-mod' },
    { id: 'weightless-architecture', name: '失重建築', concept: '失重建築移植（furry-maimai-fork/lizi-mods lizi-700-zero-gravity，AGPL-3.0；LIZI 700 失重建筑）：瑞士粗野 20 鏡 3D 動力排字、紙 #F4F3EE 墨 #0B0B0C 紅 #FF2A00、一鏡 portal 轉場、active_token 逐詞字塊、頻閃 strobe 封頂。', status: 'implemented', group: '3D透視系', origin: 'folia-mod' },
    { id: 'soundtrack-lockmirror', name: '聲軌鎖鏡', concept: '聲軌鎖鏡移植（furry-maimai-fork/lizi-mods lizi-701-daw-lens，AGPL-3.0；LIZI 701 声轨锁镜）：DAW 多軌時間軸鏡頭飛越、鼓點追蹤框、YRC 切片、透視景深色散 LED 子像素、palette auto 每 4 小節變色、lens notear。', status: 'implemented', group: '3D透視系', origin: 'folia-mod' },
    { id: 'pixel-odyssey', name: '像素奇旅', concept: '像素奇旅移植（furry-maimai-fork/lizi-mods lizi-702-pixel-odyssey，AGPL-3.0；LIZI 702 像素奇旅）：體素像素世界智能導演機位、像素密林遠景、白晝晴空、歌詞頭頂柔現 float、金幣金 #ffd700（Three.js 與角色資產不搬）。', status: 'implemented', group: '場景系', origin: 'folia-mod' },
    { id: 'raster-word-realm', name: '光柵字境', concept: '光柵字境移植（furry-maimai-fork/lizi-mods lizi-714-optical-diffraction，AGPL-3.0；LIZI 714 光栅字境）：YRC 逐字擊穿衍射輪廓、curtain 預設、silhouette 內核、serif 排印、色散 .85 星芒 1.05 光絲 .92、底 #020204。', status: 'implemented', group: '粒子光效系', origin: 'folia-mod' },
    { id: 'handwriting', name: '手寫', concept: '手寫移植（furry-maimai-fork/lizi-mods lizi-715-handwriting，AGPL-3.0；LIZI 715 手写）：夏日晴空斜向鐵絲網柔雲、真實筆順逐筆書寫、8fps 沸騰線、復筆 3 層、傾斜 -13 瘦長 1.22、筆尖光點（書法字庫/筆順資料不搬）。', status: 'implemented', group: '紙感拼貼系', origin: 'folia-mod' },
    { id: 'spatial-wandering-line', name: '空間遊走之線', concept: '空間游走之線移植（furry-maimai-fork/lizi-mods lizi-716-walking-line，AGPL-3.0；LIZI 716 空间游走之线）：白晝美術館 XZ 平面 3D 單線游走排字、發光筆尖一筆繪出、90° 圓角導軌轉彎、地面彩色淡影座標網、zigzag 拓撲。', status: 'implemented', group: '3D透視系', origin: 'folia-mod' },
    { id: 'dark-industrial-archive', name: '暗工業檔案', concept: '暗工業檔案移植（furry-maimai-fork/lizi-mods lizi-717-industrial-archive，AGPL-3.0；LIZI 717 暗工业档案）：純黑粗野檔案圖版 line、歌詞 interlock、左上遙測讀數、抖動 .78 RGB 色散 .85 字節撕裂 .24、紅 #d41c24。', status: 'implemented', group: '場景系', origin: 'folia-mod' },
    { id: 'signal-tear', name: '信號撕裂', concept: '訊號撕裂移植（furry-maimai-fork/lizi-mods lizi-720-signal-tear，AGPL-3.0；LIZI 720 信号撕裂）：賽博故障 CRT、霓虹品紅 #FF00A8 酸青 #00FFC6、水平位移 RGB 錯位 Datamosh、掃描線 58、故障強度 1（頻閃封頂）。', status: 'implemented', group: '場景系', origin: 'folia-mod' }
  ];
  STYLES = STYLES.concat(EXPANSION_STYLES);

  // 截圖新增 7 種（2026-12-27，第二十二批）：使用者截圖中的 Folium
  // 市場模組樣式。查市場公開清單（folium-compound.cielaniska.top
  // 歌詞動畫分類）未見這幾種的授權標示，授權未明→原創實作，
  // 只參考名稱/概念，未複製任何模組程式碼/CSS/資產；origin 維持
  // folia-mod 標示來源。流動字幕·簡單/完全為既有流動字幕的變體，
  // 空白與淨屏區隔（顯示歌詞、場景全空），動感波光與波光區隔
  // （更動感的波紋/光帶律動）。
  var SCREENSHOT_STYLES = [
    { id: 'dynamic-wave-glow', name: '動感波光', concept: '動感波光移植（Zhangyx0824/folia-mod-wave-light，MIT，與波光同源）：左右同心圓行波＋關鍵字水印光暈、居中大歌詞（約頁高 8.5%）、翻譯獨立成塊，亮度/速度預設 1 全版。', status: 'implemented', group: '粒子光效系', origin: 'folia-mod' },
    { id: 'jump-jump', name: '跳一跳', concept: '跳一跳舞台：字詞逐字跳躍前進、落點平台隨整行進度逐格延伸（原創幾何平台，不用任何遊戲資產/角色）。', status: 'implemented', group: '場景系', origin: 'folia-mod' },
    { id: 'sweet-lyrics', name: '甜甜歌詞', concept: '甜甜歌詞移植（zgp2686/sweet-lyrics，MIT）：奶白粉 #ffd9ec 字、跟唱暖金 #ffc15e 星星跳動、五色舞台燈循環（手寫體 OFL 不搬）。', status: 'implemented', group: '舞台大字系', origin: 'folia-mod' },
    { id: 'bilingual-ruby', name: '雙語·注音歌詞', concept: '雙語·注音移植（Rizumu85/folia-bilingual-ruby-lyrics，AGPL-3.0-or-later）：原文/譯文配對、字級 clamp(25px,4.4vw,62px)，未唱 primary 34%、唱中 accent 雙層光暈，上一句 .52 模糊、下一句不虛化提前看。', status: 'implemented', group: '列表系', origin: 'folia-mod' },
    { id: 'blank-stage', name: '空白', concept: '空白舞台：場景全空、只顯示目前句與一條細進度線和進度點（與淨屏不渲染歌詞區隔，刻意低互動）。', status: 'implemented', group: '列表系', origin: 'folia-mod' },
    { id: 'flowing-captions-simple', name: '流動字幕·簡單', concept: '流動字幕簡化變體：單行字幕牌置中、無構圖輪換，逐字跟拍點亮並帶細進度底線。', status: 'implemented', group: '舞台大字系', origin: 'folia-mod' },
    { id: 'flowing-captions-full', name: '流動字幕·完全', concept: '流動字幕完整變體：多行字幕帶＋構圖輪換＋整行進度帶與翻譯行全開，逐字跟拍點亮。', status: 'implemented', group: '舞台大字系', origin: 'folia-mod' }
  ];
  STYLES = STYLES.concat(SCREENSHOT_STYLES);
  // Folium market module added after the original catalog snapshot; its
  // Folium 2 client is hosted through the compatibility surface in folium-host.
  STYLES.push({ id: 'stellar-stub', name: '下一站，重逢', concept: '星際列車歌詞舞台：列車窗景與車票逐字亮起，副歌段落觸發場景躍遷。', status: 'implemented', group: '場景系', origin: 'folia-mod' });

  // 波2 新增市場模組 5 種（2026-12-27）：folium-compound visualizer
  // 分類、註冊表外、授權與 AGPL 相容者，全螢幕由模組本體渲染
  // （public/folium-mods/<id>/，見 docs/folium-host.md）。名稱/作者照模組。
  var VENDOR_STYLES = [
    { id: 'cocteau-dreams', name: 'Cocteau Dreams', concept: 'Cocteau Dreams 模組本體（kisu-nitai，MIT）：迷幻 dream-pop 長曝光光軌、粗體 3D 字、碎片火花與活膜紋理融封面。', status: 'implemented', group: '粒子光效系', origin: 'folia-mod' },
    { id: 'go-code-lyrics', name: 'Go Code Lyrics', concept: 'Go Code Lyrics 模組本體（Go Code Lyrics contributors，AGPL-3.0）：電影感 Go 編輯器隨歌詞時鐘打字。', status: 'implemented', group: '場景系', origin: 'folia-mod' },
    { id: 'kotonoha', name: '言叶', concept: '言叶模組本體（2025Bigeye，MIT）：羅馬音/振り仮名/中文三行聯動、逐詞對齊、動態光束相連。', status: 'implemented', group: '列表系', origin: 'folia-mod' },
    { id: 'molten-iron-fireworks', name: '铁树银花', concept: '铁树银花模組本體（YNXLDSMJT，MIT）：金色火花向四周炸裂，如傳統焰火打鐵花。', status: 'implemented', group: '粒子光效系', origin: 'folia-mod' },
    { id: 'room', name: '房间', concept: '房间模組本體（furry-maimai-fork，AGPL-3.0）：薄荷綠縱深隧道、透視地毯、流星光點、逐詞空間浮現、關鍵詞著色。', status: 'implemented', group: '場景系', origin: 'folia-mod' }
  ];
  STYLES = STYLES.concat(VENDOR_STYLES);

  // 選單與設定驗證只保留已接通模組本體的項目。
  var MODULE_STYLE_IDS = foliumHost && Array.isArray(foliumHost.MOD_CATALOG)
    ? foliumHost.MOD_CATALOG.map(function (entry) { return entry.styleId; }) : [];
  STYLES = STYLES.filter(function (style) { return MODULE_STYLE_IDS.indexOf(style.id) !== -1; });
  var ALL_STYLES = [CLASSIC_STYLE].concat(STYLES);

  function getStyle(id) {
    for (var i = 0; i < ALL_STYLES.length; i++) {
      if (ALL_STYLES[i].id === id) return ALL_STYLES[i];
    }
    return null;
  }

  function registerUserModule(mod) {
    if (!mod || !mod.id || getStyle(mod.id)) return false;
    var style = {
      id: mod.id,
      name: String(mod.name || mod.id).slice(0, 80),
      concept: String(mod.description || '個人上傳的 Folium 歌詞動畫').slice(0, 500),
      status: 'implemented',
      group: '場景系',
      origin: 'folia-mod',
      userUploaded: true
    };
    STYLES.push(style);
    ALL_STYLES.push(style);
    return true;
  }

  function isImplemented(id) {
    var style = getStyle(id);
    return Boolean(style && style.status === 'implemented');
  }

  /**
   * 強度參數：calm / normal / chaotic。
   * motionScale：位移/旋轉幅度倍率；transitionMs：轉場時間；
   * scatter：散布樣式（心象）的錯落幅度；glow：光暈強度 0..1；
   * floatPx：呼吸浮動幅度；enterScale：進場縮放起點。
   * 未知強度一律退回 normal，保證永遠有可用參數。
   */
  function intensityParams(intensity) {
    var level = INTENSITIES.indexOf(intensity) >= 0 ? intensity : DEFAULT_INTENSITY;
    var table = {
      calm:    { motionScale: 0.45, transitionMs: 720, scatter: 0.5,  glow: 0.45, floatPx: 3,  enterScale: 0.985, rotateDeg: 1.2 },
      normal:  { motionScale: 1,    transitionMs: 480, scatter: 1,    glow: 0.75, floatPx: 6,  enterScale: 0.96,  rotateDeg: 2.6 },
      chaotic: { motionScale: 1.7,  transitionMs: 300, scatter: 1.6,  glow: 1,    floatPx: 11, enterScale: 0.92,  rotateDeg: 5 }
    };
    var p = table[level];
    return {
      intensity: level,
      motionScale: p.motionScale,
      transitionMs: p.transitionMs,
      scatter: p.scatter,
      glow: p.glow,
      floatPx: p.floatPx,
      enterScale: p.enterScale,
      rotateDeg: p.rotateDeg
    };
  }

  /**
   * 段落切分：依間奏行與時間間隔把歌詞切成段落（換景布景輪換的依據）。
   * lines: [{ time?, endTime?, isInterlude?, text? }]，時間單位毫秒。
   * 規則：
   *  - isInterlude 行是分隔符：不屬於任何段落，且強制斷段；
   *  - 空白文字行同樣視為分隔符；
   *  - 與上一句的間隔（本句 time − 上一句 endTime，沒有 endTime 用 time）
   *    超過 gapMs（預設 7000）時斷段；
   *  - 沒有時間的歌詞（未同步）不因間隔斷段，只看間奏/空行。
   * 回傳 [{ startIndex, endIndex, lineIndexes }]（索引對應輸入陣列）。
   */
  function splitSections(lines, options) {
    var gapMs = options && Number.isFinite(Number(options.gapMs)) ? Number(options.gapMs) : 7000;
    var sections = [];
    if (!Array.isArray(lines)) return sections;
    var current = null;
    var prevLine = null;

    function closeCurrent() {
      if (current && current.lineIndexes.length > 0) sections.push(current);
      current = null;
    }

    lines.forEach(function (line, index) {
      var text = line && typeof line.text === 'string' ? line.text.trim() : '';
      var isSeparator = !line || line.isInterlude === true || text === '';
      if (isSeparator) {
        closeCurrent();
        prevLine = null;
        return;
      }
      var gap = null;
      if (prevLine && Number.isFinite(Number(line.time)) && Number.isFinite(Number(prevLine.time))) {
        var prevEnd = Number.isFinite(Number(prevLine.endTime)) ? Number(prevLine.endTime) : Number(prevLine.time);
        gap = Number(line.time) - prevEnd;
      }
      if (!current || (gap !== null && gap > gapMs)) {
        closeCurrent();
        current = { startIndex: index, endIndex: index, lineIndexes: [] };
      }
      current.endIndex = index;
      current.lineIndexes.push(index);
      prevLine = line;
    });
    closeCurrent();
    return sections;
  }

  /** 某行屬於第幾段；間奏/空行/超出範圍回傳 -1。 */
  function sectionIndexAt(sections, lineIndex) {
    if (!Array.isArray(sections)) return -1;
    for (var i = 0; i < sections.length; i++) {
      if (sections[i].lineIndexes.indexOf(lineIndex) >= 0) return i;
    }
    return -1;
  }

  /**
   * 舞台目前句索引：只由「現在時間」推導，不依賴外部維護的
   * currentLyricIndex（該值若因播放時鐘停擺而凍結，舞台會跟著凍結）。
   * lines: [{ time? }]（毫秒）；options: { lyricsType, durationMs, leadMs }
   *  - synced：最後一行 time <= now + leadMs（預設 200，與列表一致）；
   *    還沒到第一句回 -1。行時間非有限數的行跳過。
   *  - 非 synced 且有 durationMs：以進度比例估算（扣 500ms 起始偏移，
   *    與列表的普通歌詞估算一致）。
   *  - 無法推導（無時間、無長度）回 -1，呼叫端再退回既有索引。
   */
  function stageIndexForTime(lines, currentTimeMs, options) {
    if (!Array.isArray(lines) || lines.length === 0) return -1;
    var now = Number(currentTimeMs);
    if (!Number.isFinite(now)) return -1;
    var opts = options && typeof options === 'object' ? options : {};
    var leadMs = Number.isFinite(Number(opts.leadMs)) ? Number(opts.leadMs) : 200;
    var hasTimes = lines.some(function (line) {
      return line && Number.isFinite(Number(line.time));
    });
    if (opts.lyricsType === 'synced' || hasTimes) {
      var index = -1;
      for (var i = 0; i < lines.length; i++) {
        var t = lines[i] ? Number(lines[i].time) : NaN;
        if (Number.isFinite(t) && t <= now + leadMs) index = i;
      }
      return index;
    }
    var duration = Number(opts.durationMs);
    if (Number.isFinite(duration) && duration > 0) {
      var ratio = Math.max(0, (now - 500) / duration);
      return Math.min(lines.length - 1, Math.floor(ratio * lines.length));
    }
    return -1;
  }

  /**
   * 換景布景輪換：段落序號 → 布景編號（0 橫線紙 / 1 線場 / 2 剪報拼貼）
   * 與轉場型式（偶數段斜切、奇數段淡入）。段落未知（-1）退回布景 0。
   */
  function backdropForSection(sectionIndex) {
    var idx = Number.isFinite(Number(sectionIndex)) && Number(sectionIndex) > 0
      ? Math.floor(Number(sectionIndex)) : 0;
    return {
      backdrop: idx % 3,
      transition: idx % 2 === 0 ? 'diagonal' : 'fade'
    };
  }

  /**
   * 穩定的偽隨機散布（心象用）：同一個字序永遠得到同一個位置，
   * 不會每幀跳動。回傳 x/y（-1..1）、rotate（度）、scale（0.9..1.15）。
   * seed 可帶入行索引，讓不同句的散布不同但各自穩定。
   */
  function seededScatter(index, seed) {
    var n = (Math.floor(Number(index) || 0) + 1) * 2654435761 +
      (Math.floor(Number(seed) || 0) + 1) * 40503;
    function rand(salt) {
      var x = Math.sin(n * 0.000001 + salt * 127.1) * 43758.5453;
      return x - Math.floor(x); // 0..1
    }
    return {
      x: rand(1) * 2 - 1,
      y: rand(2) * 2 - 1,
      rotate: (rand(3) * 2 - 1) * 6,
      scale: 0.9 + rand(4) * 0.25
    };
  }

  /** 逐字進度量化：把 0..1 夾住並量化到 steps 格，DOM 只在格子變化時更新。 */
  function quantizeProgress(progress, steps) {
    var n = Number(progress);
    if (!Number.isFinite(n)) return 0;
    var clamped = Math.min(1, Math.max(0, n));
    var grid = Number.isFinite(Number(steps)) && Number(steps) > 0 ? Math.floor(Number(steps)) : 20;
    return Math.round(clamped * grid) / grid;
  }

  /**
   * 無逐字資料時的逐字元揭示數：整行進度（0..1）→ 已揭示字元數。
   * 第二批舞台樣式（浮名/傾訴/商籟/提示詞/動字實驗台）把整行拆成
   * 字元 span，依此逐個點亮，退化效果仍接近逐字進度。
   * progress 先量化（預設 20 格）再換算，DOM 只在格子變化時更新。
   */
  function revealedCount(progress, total, steps) {
    var n = Math.floor(Number(total) || 0);
    if (n <= 0) return 0;
    return Math.min(n, Math.max(0, Math.round(quantizeProgress(progress, steps) * n)));
  }

  /**
   * 粒子預算（花火 Canvas 用）：依強度給上限，窄螢幕降載，
   * reduced-motion 直接歸零。dprCap 限制 Canvas 解析度倍率，
   * 避免高 DPR 手機把粒子畫布放大到耗電。
   */
  function particleBudget(intensity, viewportWidth, reducedMotion) {
    if (reducedMotion) return { maxParticles: 0, burstParticles: 0, dprCap: 1 };
    var level = INTENSITIES.indexOf(intensity) >= 0 ? intensity : DEFAULT_INTENSITY;
    var table = {
      calm: { maxParticles: 70, burstParticles: 18, dprCap: 1.5 },
      normal: { maxParticles: 130, burstParticles: 30, dprCap: 2 },
      chaotic: { maxParticles: 220, burstParticles: 48, dprCap: 2 }
    };
    var base = table[level];
    var width = Number(viewportWidth);
    var scale = Number.isFinite(width) && width > 0 && width < 768 ? 0.55 : 1;
    return {
      maxParticles: Math.floor(base.maxParticles * scale),
      burstParticles: Math.max(6, Math.floor(base.burstParticles * scale)),
      dprCap: base.dprCap
    };
  }

  // 第八/九/十/十一/十二/十四/十五/十六批 Canvas 樣式（與花火共用
  // 同一張畫布、同一條 rAF，同一時間只有一種樣式在跑）：代碼雨/靜雪/
  // 餘燼/流麻閃粉/生物螢光/水底教室是常駐環境粒子，粒子歌詞/IronTime/
  // 電蝕刻痕/重工電鋸火花是目前字觸發的綻放（IronTime 另帶衝擊波、
  // 電蝕刻痕另帶電弧折線、電鋸火花向下扇形噴濺），煙花是升空彈
  // （換句與整行四分點發射、升至高空綻成大輪菊垂柳，與花火的
  // 換句/目前字原地小綻放區隔）。其餘樣式純
  // CSS，不在此列、預算歸零，保證不會無謂啟動 Canvas 迴圈。
  var AMBIENT_PARTICLE_STYLE_IDS = ['mirror-stage', 'light-painting']; // 模組本體樣式粒子由模組自繪
  var STAGE_CANVAS_STYLE_IDS = ['fireworks', 'mirror-stage', 'light-painting'];

  /**
   * 環境粒子預算（第八/九/十/十一/十二/十四/十五/十六批 Canvas 用，比照花火 particleBudget 模式）：
   * 常駐型（代碼雨字元柱/靜雪雪花/餘燼火星/流麻閃粉微片/生物螢光浮游光點/水底教室氣泡）整場都在跑，上限比
   * 花火的一次性綻放更低；粒子歌詞/重工電鋸火花是綻放型、煙花 burstParticles 為單發大輪菊星數，另給 burstParticles。
   * 窄螢幕（<768px）降載至 55%，DPR 上限 calm 1.5 / 其餘 2，
   * reduced-motion 或非 Canvas 樣式直接歸零（不啟動 rAF）。
   * 未知強度退回 normal、寬度未知不降載，與 particleBudget 一致。
   */
  function ambientParticleBudget(styleId, intensity, viewportWidth, reducedMotion) {
    var tables = {
      'code-rain': {
        calm: { maxParticles: 42, burstParticles: 0 },
        normal: { maxParticles: 72, burstParticles: 0 },
        chaotic: { maxParticles: 110, burstParticles: 0 }
      },
      'quiet-snow': {
        calm: { maxParticles: 36, burstParticles: 0 },
        normal: { maxParticles: 64, burstParticles: 0 },
        chaotic: { maxParticles: 100, burstParticles: 0 }
      },
      'embers': {
        calm: { maxParticles: 28, burstParticles: 0 },
        normal: { maxParticles: 52, burstParticles: 0 },
        chaotic: { maxParticles: 84, burstParticles: 0 }
      },
      'particle-lyrics': {
        calm: { maxParticles: 60, burstParticles: 14 },
        normal: { maxParticles: 110, burstParticles: 24 },
        chaotic: { maxParticles: 180, burstParticles: 40 }
      },
      'glitter-flow': {
        calm: { maxParticles: 34, burstParticles: 0 },
        normal: { maxParticles: 58, burstParticles: 0 },
        chaotic: { maxParticles: 92, burstParticles: 0 }
      },
      'iron-time': {
        calm: { maxParticles: 70, burstParticles: 16 },
        normal: { maxParticles: 120, burstParticles: 28 },
        chaotic: { maxParticles: 190, burstParticles: 44 }
      },
      'electro-etch': {
        calm: { maxParticles: 64, burstParticles: 14 },
        normal: { maxParticles: 110, burstParticles: 24 },
        chaotic: { maxParticles: 170, burstParticles: 38 }
      },
      'bioluminescence': {
        calm: { maxParticles: 32, burstParticles: 0 },
        normal: { maxParticles: 56, burstParticles: 0 },
        chaotic: { maxParticles: 88, burstParticles: 0 }
      },
      'chainsaw-sparks': {
        calm: { maxParticles: 66, burstParticles: 15 },
        normal: { maxParticles: 114, burstParticles: 26 },
        chaotic: { maxParticles: 180, burstParticles: 42 }
      },
      'underwater-classroom': {
        calm: { maxParticles: 30, burstParticles: 0 },
        normal: { maxParticles: 52, burstParticles: 0 },
        chaotic: { maxParticles: 84, burstParticles: 0 }
      },
      // Folia 移植：鏡台 diorama 點陣走廊常駐點、繪光 lumiere 浮塵
      'mirror-stage': {
        calm: { maxParticles: 40, burstParticles: 0 },
        normal: { maxParticles: 72, burstParticles: 0 },
        chaotic: { maxParticles: 110, burstParticles: 0 }
      },
      'light-painting': {
        calm: { maxParticles: 26, burstParticles: 0 },
        normal: { maxParticles: 46, burstParticles: 0 },
        chaotic: { maxParticles: 72, burstParticles: 0 }
      },
      'hanabi-lizi': {
        calm: { maxParticles: 90, burstParticles: 34 },
        normal: { maxParticles: 150, burstParticles: 54 },
        chaotic: { maxParticles: 230, burstParticles: 80 }
      }
    };
    var table = tables[styleId];
    if (reducedMotion || !table) return { maxParticles: 0, burstParticles: 0, dprCap: 1 };
    var level = INTENSITIES.indexOf(intensity) >= 0 ? intensity : DEFAULT_INTENSITY;
    var base = table[level];
    var width = Number(viewportWidth);
    var scale = Number.isFinite(width) && width > 0 && width < 768 ? 0.55 : 1;
    return {
      maxParticles: Math.floor(base.maxParticles * scale),
      burstParticles: base.burstParticles > 0
        ? Math.max(6, Math.floor(base.burstParticles * scale)) : 0,
      dprCap: level === 'calm' ? 1.5 : 2
    };
  }

  /**
   * 時計指針角度：只用舞台已餵入的資料推導，不改餵入介面。
   * input: { nowMs, lineStartMs, lineEndMs, songDurationMs, lineIndex, totalLines }
   *  - 秒針 = 本句進度量化到 60 格（每格 6 度，跳格感；間奏時傳入間奏起訖同樣適用）；
   *  - 分針 = 全曲進度一圈（now / 歌曲長度）；長度未知時退回
   *    「第幾句 + 本句進度」/ 總句數估算，兩者皆無則停在 0；
   *  - 時針 = 全曲進度走一個鐘點刻度（30 度），緩慢陪跑。
   * 所有輸入夾住範圍、非有限數退回 0，永遠回傳可用角度。
   */
  function clockAngles(input) {
    var raw = input && typeof input === 'object' ? input : {};
    function num(v) { var n = Number(v); return Number.isFinite(n) ? n : null; }
    var now = num(raw.nowMs);
    var start = num(raw.lineStartMs);
    var end = num(raw.lineEndMs);
    var lineProgress = 0;
    if (now !== null && start !== null && end !== null && end > start) {
      lineProgress = Math.min(1, Math.max(0, (now - start) / (end - start)));
    }
    var duration = num(raw.songDurationMs);
    var totalLines = num(raw.totalLines);
    var lineIndex = num(raw.lineIndex);
    var songProgress = 0;
    if (duration !== null && duration > 0 && now !== null) {
      songProgress = now / duration;
    } else if (totalLines !== null && totalLines > 0 && lineIndex !== null) {
      songProgress = (Math.max(0, lineIndex) + lineProgress) / totalLines;
    }
    songProgress = Math.min(1, Math.max(0, songProgress));
    return {
      lineProgress: lineProgress,
      songProgress: songProgress,
      secondDeg: quantizeProgress(lineProgress, 60) * 360,
      minuteDeg: songProgress * 360,
      hourDeg: songProgress * 30
    };
  }

  /**
   * 詞間空白判斷：逐字 token 經標準化後常被 trim 掉前後空白
   * （英文 "There " -> "There"），直接拼接會黏成一團、目前字放大
   * 又壓到鄰字。渲染時依此在 token 之間補回一個空白文字節點：
   *  - 拉丁字母/數字相鄰（There|is、ghost|inside）補空白；
   *  - 拉丁與中日韓字相鄰（我|love、love|你）補空白；
   *  - 句讀後接字（hello,|world）補空白；
   *  - 中文逐字相鄰不補（避免整句被撐開）；
   *  - 標點開頭（word|, / word|!）與開括號/連字號/斜線結尾
   *    （well-|known、and|/or）不補。
   * 輸入先去掉兩端空白再判斷，因此 token 原本帶不帶空白結果一致。
   */
  function needsWordSpace(left, right) {
    var a = String(left == null ? '' : left).replace(/\s+$/, '');
    var b = String(right == null ? '' : right).replace(/^\s+/, '');
    if (!a || !b) return false;
    var aChars = Array.from(a);
    var bChars = Array.from(b);
    var last = aChars[aChars.length - 1];
    var first = bChars[0];
    if (/^[,.;:!?%)\]}、，。；：！？％）】」』…·]/.test(first)) return false;
    if (/[(\[{（【「『“‘/\-–—]$/.test(last)) return false;
    var aLatin = /[A-Za-z0-9]/.test(last);
    var bLatin = /[A-Za-z0-9]/.test(first);
    var aCjk = /[\u3400-\u9fff\u3040-\u30ff\uac00-\ud7a3]/.test(last);
    var bCjk = /[\u3400-\u9fff\u3040-\u30ff\uac00-\ud7a3]/.test(first);
    if (aLatin && bLatin) return true;
    if ((aLatin && bCjk) || (aCjk && bLatin)) return true;
    if (/[.!?;:,]$/.test(last) && (bLatin || bCjk)) return true;
    return false;
  }

  /**
   * 逐字 token 顯示文字：去掉每 token 兩端空白（內部空白保留），
   * 需要詞間空白處在前一 token 尾端補一個空白。回傳陣列與輸入
   * 等長（純空白 token 回傳空字串，其空白由前一 token 補上），
   * join('') 可還原含詞間空白的整句，例如
   * [There,is,a,ghost,inside,me] -> "There is a ghost inside me"，
   * 中文逐字 [我,愛,你] -> "我愛你"（不補空白）。
   */
  function wordTokenTexts(words) {
    var cores = (Array.isArray(words) ? words : []).map(function (word) {
      var text = typeof word === 'string' ? word : String(word && word.text != null ? word.text : '');
      return text.replace(/^\s+|\s+$/g, '');
    });
    return cores.map(function (core, i) {
      if (!core) return '';
      var next = '';
      for (var j = i + 1; j < cores.length; j++) {
        if (cores[j]) { next = cores[j]; break; }
      }
      return core + (next && needsWordSpace(core, next) ? ' ' : '');
    });
  }

  /**
   * 流動字幕構圖輪換（第七批）：依句序＋段落序號決定四種構圖之一
   * （0 置中 / 1 靠左 / 2 靠右 / 3 錯落），同句永遠同構圖、不隨
   * 進度跳動；段落切換時相位錯開，副歌重複句也不會每段同版。
   * 非有限數視為 0、負數取模回繞，永遠回傳 0..3 的整數。
   */
  function captionLayoutForLine(lineIndex, sectionIndex) {
    var line = Number.isFinite(Number(lineIndex)) ? Math.floor(Number(lineIndex)) : 0;
    var section = Number.isFinite(Number(sectionIndex)) ? Math.floor(Number(sectionIndex)) : 0;
    var n = line + section;
    return ((n % 4) + 4) % 4;
  }

  /**
   * JIZURA 文字 PV 構圖輪換（第十一批）：依句序＋段落序號決定
   * 四種原創文字 PV 構圖之一（0 置中海報 / 1 靠左色帶 / 2 靠右
   * 直欄感 / 3 錯落斜排），同句永遠同構圖、不隨進度跳動；段落
   * 切換時相位錯開。非有限數視為 0、負數取模回繞，回傳 0..3。
   * 與流動字幕錯開相位（+1），兩種樣式同句構圖不重疊。
   */
  function pvLayoutForLine(lineIndex, sectionIndex) {
    var line = Number.isFinite(Number(lineIndex)) ? Math.floor(Number(lineIndex)) : 0;
    var section = Number.isFinite(Number(sectionIndex)) ? Math.floor(Number(sectionIndex)) : 0;
    var n = line + section * 2 + 1;
    return ((n % 4) + 4) % 4;
  }

  // ---- 歌詞 × 樣式互動機制（第十七批）----
  // 舞台以 120ms 自驅時鐘量化餵入，不每幀寫 DOM：
  //  - --line-progress / --stage-line-progress：整行進度 0..1（20 格量化，
  //    只在格子變化時寫），場景元素以 transform/opacity 隨之推進；
  //  - --word-index / --word-total / --word-ratio：目前字位置（只在目前字
  //    變化時寫），場景可據此橫移光束/邊界；
  //  - data-line-phase 0..3：整行四等分（四季林徑換季等）；
  //  - data-word-pulse 0/1 交替 + --pulse-x/--pulse-y：目前字切換時在該字
  //    位置觸發一次波紋脈衝（CSS 雙 keyframes 交替重啟），頻率與亮度封頂
  //    （interactionParams），reduced-motion 不觸發、手機降載。
  var INTERACTIVE_STYLE_IDS = ['abyss-specimen', 'color-newspaper',
    'perler-workshop', 'polarity-typesetting', 'four-seasons-path',
    'bopo-white-paper', 'neon-rain-alley', 'flipbook-theatre',
    'suspended-balance', 'macro-terminal-cinema', 'fl-track-deck',
    'kinetic-typesetting', 'convex-lens-theatre', 'swiss-collage',
    'optical-slit', 'dada-collage',
    'washi-poem-mirror', 'glow-emoji-pile', 'timebreak-blade',
    'weightless-architecture', 'soundtrack-lockmirror', 'pixel-odyssey',
    'raster-word-realm', 'handwriting', 'spatial-wandering-line',
    'dark-industrial-archive', 'signal-tear',
    'lumen-flow', 'fireworks', 'vinyl',
    // 互動推廣第一波（24 種，累計 54 種）
    'backdrop', 'mindscape', 'cloud-steps', 'metaphor', 'tuning',
    'sonnet', 'condensed-color', 'light-painting', 'townscape',
    'mist-note', 'teleprompter', 'kinetic-lab', 'floating-name',
    'monet', 'chorus', 'confide', 'loop', 'mirror-stage',
    'clockwork', 'huayu', 'mega-screen', 'stargazing', 'wave-glow',
    'letterpress',
    // 互動推廣第二波（20 種，累計 74 種）
    'word-tide', 'text-flash', 'star-tide', 'moon-steps',
    'glitter-flow', 'candy-flight', 'glitch-channel', 'pixel-journey',
    'flowing-captions', 'code-rain', 'quiet-snow', 'embers',
    'interstellar', 'particle-lyrics', 'spring-verse', 'hz52',
    'aurora', 'huajian', 'dopamine', 'miside-drop',
    // 互動推廣第三波（19 種，累計 93 種）
    'iron-time', 'jizura-pv', 'ayu', 'sent', 'sent-ios26',
    'css-cube', 'electro-etch', 'frost-crystal', 'bioluminescence',
    'cobalt-grid', 'block-wall', 'heavy-word', 'glaze-realm',
    'thunder-anvil', 'misty-jiangnan', 'cassette-98',
    'sunset-highway', 'pop-halftone', 'voxel-arcade',
    // 互動推廣第四波（最後，16 種，累計 109 種；經典列表/
    // 靜止/淨屏刻意不互動，其餘 implemented 全數加入）
    'darkroom', 'chainsaw-sparks', 'blood-moon-crows',
    'spatial-glass', 'tunnel-headlight', 'blueprint', 'film-noir',
    'non-euclidean-portal', 'underwater-classroom', 'last-metro',
    'hanabi-lizi', 'doomsday-viaduct', 'paper-flash', 'motion-path',
    'star-trail-tracking', 'mirror-tide',
    // 第二十二批截圖新增 7 種（累計 116 種；空白刻意低互動，
    // 仍有細進度線/進度點隨整行進度與目前字移動）
    'dynamic-wave-glow', 'jump-jump', 'sweet-lyrics',
    'bilingual-ruby', 'blank-stage', 'flowing-captions-simple',
    'flowing-captions-full'];

  function isInteractiveStyleId(id) {
    return INTERACTIVE_STYLE_IDS.indexOf(id) >= 0;
  }

  /**
   * 互動脈衝參數（光敏安全封頂）：脈衝是單次擴散波紋、非頻閃迴圈；
   * minIntervalMs 限制觸發頻率（快速逐字時跳過多餘脈衝），
   * pulseOpacityCap 限制峰值不透明度，pulseMs 為擴散時長。
   * 窄螢幕（<768px）間隔拉長 1.4 倍、峰值降至 75% 降載；
   * reduced-motion 直接停用（enabled=false）。
   */
  function interactionParams(intensity, viewportWidth, reducedMotion) {
    if (reducedMotion) {
      return { enabled: false, minIntervalMs: 0, pulseMs: 0, pulseOpacityCap: 0 };
    }
    var level = INTENSITIES.indexOf(intensity) >= 0 ? intensity : DEFAULT_INTENSITY;
    var table = {
      calm: { minIntervalMs: 460, pulseMs: 1100, pulseOpacityCap: 0.3 },
      normal: { minIntervalMs: 340, pulseMs: 950, pulseOpacityCap: 0.42 },
      chaotic: { minIntervalMs: 260, pulseMs: 820, pulseOpacityCap: 0.52 }
    };
    var base = table[level];
    var width = Number(viewportWidth);
    var narrow = Number.isFinite(width) && width > 0 && width < 768;
    return {
      enabled: true,
      minIntervalMs: Math.round(base.minIntervalMs * (narrow ? 1.4 : 1)),
      pulseMs: base.pulseMs,
      pulseOpacityCap: Math.round(base.pulseOpacityCap * (narrow ? 0.75 : 1) * 100) / 100
    };
  }

  /** 目前字脈衝節流：距上次觸發未滿 minIntervalMs 就跳過（不排隊補發）。 */
  function interactionPulseAllowed(lastPulseAtMs, nowMs, params) {
    if (!params || !params.enabled) return false;
    var last = Number(lastPulseAtMs);
    var now = Number(nowMs);
    if (!Number.isFinite(now)) return false;
    if (!Number.isFinite(last) || last <= 0) return true;
    return now - last >= params.minIntervalMs;
  }

  /** 整行進度四等分相位 0..3（四季林徑換季、場景分段狀態共用）。 */
  function linePhaseForProgress(progress) {
    var n = Number(progress);
    if (!Number.isFinite(n)) return 0;
    return Math.min(3, Math.max(0, Math.floor(n * 4)));
  }

  /** 是否為已接通模組本體的舞台樣式。 */
  function isStageStyleId(id) {
    return id !== 'classic' && isImplemented(id);
  }

  /**
   * 全螢幕舞台開關切換後的設定（純函數）：
   *  - 開啟時若目前是 classic，自動切到上次用的舞台樣式
   *    （lastStageStyleId，沒有/不合法時用流光 lumen-flow），
   *    否則 classic 下勾「全螢幕舞台」會完全沒反應；
   *  - 開啟時已是舞台樣式則維持該樣式；
   *  - 關閉時只關開關、維持目前樣式（classic 仍可切回原版面）。
   */
  function settingsForFullscreenToggle(settings, enabled) {
    var normalized = validateSettings(settings);
    if (enabled !== true) {
      normalized.fullscreenStage = false;
      return normalized;
    }
    normalized.fullscreenStage = true;
    if (!isStageStyleId(normalized.styleId)) {
      normalized.styleId = normalized.lastStageStyleId;
    }
    return normalized;
  }

  /**
   * 全螢幕舞台是否應啟用（純判斷）：
   * 開關開（預設開）且目前為已實作的舞台樣式（非 classic）。
   * visibility（可選）: { playerDisplay, authDisplay } 為兩區塊的
   * inline display 值。播放器已顯示（inline 非 'none'）為主判準：
   * 未登入時 playerDisplay 為 'none'（或元素不存在傳 null）不啟用，
   * 不藏登入卡；authDisplay 殘留非 'none' 不阻擋（登入後
   * showPlayerSection 已把 auth 設 none、player 設 grid，殘留值
   * 只可能是時序/舊狀態，不應讓全螢幕失效）。
   * 只看 inline 而非 computed：全螢幕 CSS 強制 player-section
   * display:block !important，用 computed 判斷登出會誤判可見、
   * 困在全螢幕。未傳 visibility 時只看設定（向後相容）。
   */
  function isFullscreenStageActive(settings, visibility) {
    var normalized = validateSettings(settings);
    if (!normalized.fullscreenStage || !isStageStyleId(normalized.styleId)) {
      return false;
    }
    if (visibility && typeof visibility === 'object') {
      var playerDisplay = visibility.playerDisplay;
      if (playerDisplay == null) return false;
      if (String(playerDisplay).trim().toLowerCase() === 'none') return false;
      // authDisplay 刻意不參與判斷，見上方說明
    }
    return true;
  }

  /**
   * 歌詞呈現模式（純判斷）：
   *  - 'classic-list'：經典列表（classic/planned/未知樣式），原列表行為；
   *  - 'embedded-list'：舞台樣式但非全螢幕（關開關、或播放器未顯示），
   *    全部歌詞逐行列表顯示並套該樣式換裝，可捲動、目前句高亮；
   *  - 'fullscreen-stage'：全螢幕舞台，只顯示目前句置中（不顯示上下句）。
   * visibility 同 isFullscreenStageActive（playerDisplay inline 值）。
   */
  function lyricPresentationMode(settings, visibility) {
    var normalized = validateSettings(settings);
    if (!isStageStyleId(normalized.styleId)) return 'classic-list';
    return isFullscreenStageActive(normalized, visibility)
      ? 'fullscreen-stage' : 'embedded-list';
  }

  // 歌詞時間偏移步進（毫秒）：與 lyrics-controls 既有按鈕一致，
  // 調快 -100ms、調慢 +100ms（顯示值正 = 延後、負 = 提前）。
  var LYRICS_OFFSET_STEP_MS = 100;

  /** 調快/調慢方向 → 偏移增量（毫秒）；未知方向回 0（不動）。 */
  function lyricsOffsetDelta(direction) {
    if (direction === 'fast') return -LYRICS_OFFSET_STEP_MS;
    if (direction === 'slow') return LYRICS_OFFSET_STEP_MS;
    return 0;
  }

  /** 偏移顯示字串：+0.5s / -0.1s / 0.0s（一位小數，非有限數視為 0）。 */
  function formatLyricsOffset(offsetMs) {
    var n = Number(offsetMs);
    if (!Number.isFinite(n)) n = 0;
    var seconds = Math.round(n / 100) / 10;
    if (seconds === 0) return '0.0s';
    return (seconds > 0 ? '+' : '-') + Math.abs(seconds).toFixed(1) + 's';
  }

  /**
   * Esc 按鍵決策（純判斷）：由上而下只處理一層。
   * state: { lyricsSearchOpen, stylePanelOpen, themePanelOpen,
   *          anyModalOpen, fullscreenActive }
   *  - 查歌詞 modal 開著 → 先關 modal（不退出全螢幕）；
   *  - 樣式面板開著 → 關面板；
   *  - 主題面板/其他 modal 開著 → 'defer'（交給各自的處理，不退出）；
   *  - 全螢幕中 → 退出全螢幕；其餘 → 'none'。
   */
  function escapeKeyAction(state) {
    var s = state && typeof state === 'object' ? state : {};
    if (s.lyricsSearchOpen) return 'close-lyrics-search';
    if (s.stylePanelOpen) return 'close-style-panel';
    if (s.themePanelOpen || s.anyModalOpen) return 'defer';
    if (s.fullscreenActive) return 'exit-fullscreen';
    return 'none';
  }

  /**
   * 封面圖 CSS url() 值：只接受 http(s)/data:image/blob 與站內路徑，
   * 跳脫引號/反斜線/換行，避免把任意字串拼進 CSS。無效回傳 ''，
   * 呼叫端退回主題背景。空字串與頁面本身 URL 由呼叫端先擋。
   */
  function cssUrlValue(url) {
    var value = typeof url === 'string' ? url.trim() : '';
    if (!value) return '';
    var allowed = /^https?:\/\//i.test(value) || /^data:image\//i.test(value) ||
      /^blob:/i.test(value) || /^\/(?!\/)/.test(value) || /^\.\//.test(value);
    if (!allowed) return '';
    return 'url("' + value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')
      .replace(/[\r\n\f]/g, '') + '")';
  }


  /**
   * 隨機選一種已實作樣式（面板「隨機」按鈕）：避開目前樣式，
   * 可重複點。rand 為 0..1 隨機數（預設 Math.random，測試可注入
   * 固定值）；非有限數視為 0。池中只剩目前樣式時回傳目前樣式。
   */
  function randomStyleId(currentId, rand) {
    var pool = ALL_STYLES.filter(function (style) {
      return style.status === 'implemented' && style.id !== currentId;
    });
    if (pool.length === 0) return currentId;
    var r = typeof rand === 'function' ? Number(rand()) : Number(rand);
    if (!Number.isFinite(r)) r = 0;
    var idx = Math.min(pool.length - 1, Math.max(0, Math.floor(r * pool.length)));
    return pool[idx].id;
  }

  /**
   * 雙語·注音對位：把整行注音/羅馬音（line.romanized）切成 token，
   * 對位到原文單位（逐字 word 或拆字元）上方作 ruby 標註。
   *  - token 數與單位數相同：一對一；
   *  - 不同：依比例對位（第 i 個單位取 floor(i * tokens / units)），
   *    保證每個單位都有標註、不越界；
   *  - 無注音/無單位：回傳與單位等長的空字串陣列（呼叫端退化
   *    顯示翻譯行，不渲染 ruby）。
   */
  function rubyAnnotations(unitCount, romanized) {
    var units = Math.max(0, Math.floor(Number(unitCount) || 0));
    var tokens = String(romanized == null ? '' : romanized).trim().split(/\s+/).filter(Boolean);
    var out = [];
    for (var i = 0; i < units; i++) {
      out.push(tokens.length === 0 ? ''
        : tokens[Math.min(tokens.length - 1, Math.floor(i * tokens.length / units))]);
    }
    return out;
  }

  /**
   * 設定驗證：任何輸入都正規化成可用設定。
   * styleId 必須是已實作樣式（planned/未知一律退回 classic，避免選到做不出來的樣式）；
   * intensity 必須是三種強度之一；transparentBackdrop 只接受布林 true；
   * fullscreenStage 預設開（舊設定缺欄位視為開），只有布林 false 關閉；
   * lastStageStyleId 記住上次用的舞台樣式（classic 下開全螢幕自動切回）：
   * 目前就是舞台樣式時以目前為準；目前 classic 時保留已存的合法舞台樣式，
   * 缺欄位/不合法（classic、planned、未知）退回流光 lumen-flow。
   */
  function validateSettings(input) {
    var raw = input && typeof input === 'object' ? input : {};
    var styleId = isImplemented(raw.styleId) ? raw.styleId : DEFAULT_STYLE_ID;
    var lastStageStyleId;
    if (isStageStyleId(styleId)) {
      lastStageStyleId = styleId;
    } else if (isStageStyleId(raw.lastStageStyleId)) {
      lastStageStyleId = raw.lastStageStyleId;
    } else {
      lastStageStyleId = DEFAULT_STAGE_STYLE_ID;
    }
    return {
      styleId: styleId,
      intensity: INTENSITIES.indexOf(raw.intensity) >= 0 ? raw.intensity : DEFAULT_INTENSITY,
      transparentBackdrop: raw.transparentBackdrop === true,
      fullscreenStage: raw.fullscreenStage !== false,
      lastStageStyleId: lastStageStyleId
    };
  }

  function parseSettings(json) {
    if (typeof json !== 'string' || !json) return validateSettings(null);
    try {
      return validateSettings(JSON.parse(json));
    } catch (e) {
      return validateSettings(null);
    }
  }

  /** 從 storage（localStorage 或測試替身）讀設定；讀不到/壞掉都退回預設。 */
  function loadSettings(storage) {
    try {
      if (!storage || typeof storage.getItem !== 'function') return validateSettings(null);
      return parseSettings(storage.getItem(STORAGE_KEY));
    } catch (e) {
      return validateSettings(null);
    }
  }

  /** 寫設定（先驗證再寫）；回傳實際寫入的正規化設定。 */
  function saveSettings(storage, settings) {
    var normalized = validateSettings(settings);
    try {
      if (storage && typeof storage.setItem === 'function') {
        storage.setItem(STORAGE_KEY, JSON.stringify(normalized));
      }
    } catch (e) { /* 儲存失敗不影響當下套用 */ }
    return normalized;
  }

  return {
    GROUPS: GROUPS,
    INTENSITIES: INTENSITIES,
    STORAGE_KEY: STORAGE_KEY,
    DEFAULT_STYLE_ID: DEFAULT_STYLE_ID,
    DEFAULT_INTENSITY: DEFAULT_INTENSITY,
    DEFAULT_FULLSCREEN_STAGE: DEFAULT_FULLSCREEN_STAGE,
    DEFAULT_STAGE_STYLE_ID: DEFAULT_STAGE_STYLE_ID,
    CLASSIC_STYLE: CLASSIC_STYLE,
    STYLES: STYLES,
    ALL_STYLES: ALL_STYLES,
    getStyle: getStyle,
    registerUserModule: registerUserModule,
    isImplemented: isImplemented,
    intensityParams: intensityParams,
    splitSections: splitSections,
    sectionIndexAt: sectionIndexAt,
    stageIndexForTime: stageIndexForTime,
    backdropForSection: backdropForSection,
    seededScatter: seededScatter,
    quantizeProgress: quantizeProgress,
    revealedCount: revealedCount,
    particleBudget: particleBudget,
    AMBIENT_PARTICLE_STYLE_IDS: AMBIENT_PARTICLE_STYLE_IDS,
    STAGE_CANVAS_STYLE_IDS: STAGE_CANVAS_STYLE_IDS,
    ambientParticleBudget: ambientParticleBudget,
    clockAngles: clockAngles,
    needsWordSpace: needsWordSpace,
    wordTokenTexts: wordTokenTexts,
    captionLayoutForLine: captionLayoutForLine,
    pvLayoutForLine: pvLayoutForLine,
    INTERACTIVE_STYLE_IDS: INTERACTIVE_STYLE_IDS,
    isInteractiveStyleId: isInteractiveStyleId,
    interactionParams: interactionParams,
    interactionPulseAllowed: interactionPulseAllowed,
    linePhaseForProgress: linePhaseForProgress,
    isStageStyleId: isStageStyleId,
    settingsForFullscreenToggle: settingsForFullscreenToggle,
    isFullscreenStageActive: isFullscreenStageActive,
    lyricPresentationMode: lyricPresentationMode,
    LYRICS_OFFSET_STEP_MS: LYRICS_OFFSET_STEP_MS,
    lyricsOffsetDelta: lyricsOffsetDelta,
    formatLyricsOffset: formatLyricsOffset,
    escapeKeyAction: escapeKeyAction,
    cssUrlValue: cssUrlValue,
    randomStyleId: randomStyleId,
    rubyAnnotations: rubyAnnotations,
    validateSettings: validateSettings,
    parseSettings: parseSettings,
    loadSettings: loadSettings,
    saveSettings: saveSettings
  };
});
