# LDDC 歌詞搜尋移植（波 2）

LDDC（`chenmozhijin/LDDC`，GPL-3.0-only）歌詞來源／匹配邏輯移植到
本專案 `lyrics/` 的對照紀錄。使用者已核准讀 LDDC 原始碼並移植
（2026-12-27）；本專案為 AGPL-3.0，GPL-3.0 第 13 條允許將 GPL-3.0
程式碼與 AGPL-3.0 作品合併，移植段落維持 GPL-3.0-only、合併作品
適用 AGPL 的網路互動條款（見 `NOTICE`）。每個移植段落帶來源標頭。

- LDDC 版本：clone 時 HEAD `84631e8`（只讀文字，未執行其程式碼／
  套件指令；未複製其資產、未引入其依賴）
- 本專案基準：`ef84669`（294 測試、SW `static-v38`，波 1 Folia
  移植後）→ 本波 SW `static-v39`
- 不退步原則：保留多來源並行評分早退（`collectResults` 早退／寬限／
  每來源逾時封頂）、既有 API 格式
  （`{success, lyrics:[{time?,text,words?,translation?,romanized?}], type, provider, matchedTitle, matchedArtist, durationSec?, score}`）、
  既有來源集合與啟用狀態（AMLL 仍預設關）。

## 對照表

| 面向 | LDDC 有 | 我們原已有 | 本波移植 | 沒移植／原因 |
|---|---|---|---|---|
| 來源集合 | QQ（QM）、酷狗（KG）、網易雲（NE）、LRCLIB、本地檔案 | QQ QRC、NetEase YRC、Kugou KRC、Musixmatch richsync、Lrclib、Kuwo、Deezer、YouTubeMusic、AMLL（預設關） | —（來源集合不變） | 本地檔案／歌單／專輯瀏覽是桌面 App 功能，API 無對應路由 |
| 自動匹配流程 | 三來源並行搜尋、artist-title 關鍵字、無合格候選改 title-only 重搜、每來源最多試 2 候選、最高分 15 分內依類型優先（逐字+譯+羅 > 逐字+譯 > 譯+羅 > 譯 > 逐字+羅 > 逐字 > 羅）再依來源優先 | 多來源並行＋品質評分＋早退／寬限、每來源試至多 5 候選 | title-only 重搜補到 QQ／NetEase／Lrclib（酷狗波 1 已有）；候選仍以完整 query 評分 | 類型優先序不移植：我們的逐字 tier 差距（400）刻意大於翻譯加分（12），逐行+翻譯不應勝過逐字原文；來源優先序由評分取代 |
| 匹配評分 | title 50%＋artist 50%（有專輯時 max 含專輯 15%）、時長差 >4s 直接忽略、title 分 <30 再 −35、門檻 55 | title 55／artist 30／時長分級加扣分／專輯 tie-breaker、錯 cut 扣分（波 1） | —（權重不換） | 時長硬過濾不移植：來源前奏差異下唯一候選被丟棄比回傳它更差，我們的軟扣分已讓正確時長勝出；整套權重換需重調門檻 |
| 標題標籤 | TITLE_TAG_PATTERN 抽出括號／ver／size／style／mix(ed)／edit(ed)／solo／inst／off vocal 標籤並統一（tv/anime size/edit/ver→tv size、mixed→mix、edited→edit、伴奏/純音樂/off vocal→inst）後比對 | Folia 版本標記（tv/short/instrumental/acoustic/piano/live/remix/cover/remaster/edit/arrange/orchestra/tempo/demo＋語言版＋generic ver） | 標籤統一補齊：anime size/ver/edit 與 TV size 等價、mixed/edited 併入 mix/edit、新增 solo／full-size cut 標記 | style 標籤不加：`Song (Piano Style)` vs `Song (Piano Ver.)` 會被誤判不同 cut；共同前綴＋標籤相似度公式不移植，Folia 標記扣分已覆蓋 |
| 歌手處理 | artist_str2list：組織名／角色・歌手 CV 對應、歌手名（別名）、feat. 角色（歌手）、・／\／,／、／& 分隔、單字元空格名合併、全形符號統一 | Folia 名鍵／token share／Han 共享、分隔符 ,、/&;／feat/and/x、NFKC 全形統一 | 分隔符補 ・ 與 \；單字元空格名（周 杰 伦）合併為一名 | CV／組織名結構解析不整套移植：名鍵 containsWhole 已讓「角色名(CV:歌手名)」對到歌手名、組織名（成員）對到成員；整套解析會改變 share 分母、風險大於收益 |
| 歌手相似度 | 貪婪一對一 list_max_difference（SequenceMatcher ratio）、組織名底分 0.6 | Folia share＋首位歌手下限 0.7＋近拼寫 graded fallback | — | SequenceMatcher 不比 Folia 名鍵準（字母拼湊會給分），不換 |
| 副標題／別名 | SongInfo.subtitle（QQ subtitle、網易 alia[0]、酷狗 Auxiliary）保留但 auto_fetch 不評分 | 括號標題別名（波 1）、AMLL 別名評分 | QQ／網易候選保留 aliases；與 query 標題完全相同（正規化後）才給滿分 | 部分相似不給分：subtitle/alia 常是「電視劇主題曲」類描述而非別名 |
| 純音樂／伴奏旗標 | language 映射（QQ 9、酷狗 伴奏/純音樂、LRCLIB instrumental）＋ is_inst（末行提示語） | 純音樂提示語判定＋拒絕（波 1）、Lrclib instrumental 拒絕 | QQ／酷狗候選 instrumental 旗標捕捉；query 非伴奏 cut 時 scoreMatch −35 | is_inst 的末行判定比波 1 全文判定弱，不換 |
| QQ 搜尋 | lite client musicu、GetSession 初始化 uid/sid、search_type 0、20 筆/頁 | 經典 client_search_cp 主搜尋＋lite search_type 7 fallback（波 1） | — | GetSession／search_type 0 不移植：Folia 實測 0 回 2001 無結果、7 匿名可用；加 session 只多一次請求與狀態 |
| QQ 取詞 | GetPlayLyricInfo 帶 base64 歌名/歌手/專輯＋interval＋ct19/cv2111、lyric/trans/roma 逐欄解密、`*_t` 為 "0" 視為空欄 | GetPlayLyricInfo songMID/songID/qrc/trans/roma/crypt、逐欄解密 | 主參數無歌詞時以 LDDC 參數形狀 fallback 一次；`*_t`="0" 欄位跳過（lyric 欄 qrc_t 為 0 時看 lrc_t） | — |
| QRC 解密 | tripledes（QQ 變體）＋zlib；本地 .qrc 先 qmc1 解密跳 11 byte magic | QQ 自訂 DES 變體 3DES＋zlib（已驗證 round-trip） | —（等價） | qmc1 本地檔解密不移植：無本地檔 API |
| QRC 解析 | XML LyricContent 以 `"/>` 錨定、逐字 word(start,dur)、`\r` 字塊丟棄、無字標籤行整行作一字、qrc→lrc→純文字 fallback | XML 屬性（`[^"]*` 會被內含引號截斷）、文前/文後標籤逐行判定、LRC/純文字 fallback | `"/>` 錨定、`\r` 字塊丟棄、行首正則容忍內含 `\r` | 無字標籤行不捏造單字逐字（會假裝 wbw tier）；我們保留逐行時軸 |
| 酷狗搜尋 | 簽名 complexsearch（dfid 裝置註冊、md5 簽名、hash/album/singers/language）＋舊 mobiles 搜尋 fallback；以 hash+album_audio_id 查歌詞候選清單（server score） | lyrics.kugou.com/search 關鍵字+時長直接查歌詞候選、title-only fallback | 候選 server score 作同分 tie-breaker、language 伴奏旗標 | 簽名搜尋／dfid 不移植：直接歌詞搜尋已取得候選與 accesskey，不需先查曲目 hash；簽名金鑰與裝置註冊是額外脆弱面 |
| 酷狗取詞 | download fmt=krc charset=utf8 client=mobi；contenttype 2 為 base64 純文字 | download fmt=krc/lrc、XOR+zlib 解密、language 段翻譯/羅馬音 | contenttype 2 純文字處理（仍可能是逐行 LRC，否則純文字行）；lrc fallback 同樣處理 | client=mobi 不改：pc 參數已驗證 |
| KRC 解析 | language 段：羅馬音逐字列跳過無字行（offset）、翻譯逐行列、檔案順序 index 對齊、越界會拋錯 | language 段 index 對齊但先排序再對齊、羅馬音不跳空行 | 改檔案順序對齊（排序前）、羅馬音空行 offset、越界列忽略不拋錯；字內容可含 `<`（如 `<3`） | 羅馬音逐字時軸不保留：API 只有逐行 romanized 字串，列內 join |
| 網易雲搜尋 | eapi 匿名登入（裝置 ID 清單、cookies、AES eapi 加密）＋ search/song/list/page、alia 副標題 | NeteaseCloudMusicApi cloudsearch＋公開端點 fallback | alia 別名保留（見副標題列） | eapi 匿名登入不移植：現有套件＋公開端點已可用，裝置 ID 清單與 cookie 狀態是額外維護面 |
| 網易雲取詞 | lyric/v1 lv/tv/rv/yv=-1；yrc 原文＋tlyric/romalrc＋lrc 作 orig_lrc 參考軌對齊翻譯 | lyric_new／公開端點、ytlrc/yromalrc 優先（波 1）、貪婪時間配對 | YRC 原文時以 orig_lrc 參考軌文字對齊翻譯/羅馬音（再退回時間配對） | ytlrc/yromalrc 我們已有且優先於 LDDC 的 tlyric 路徑，不退步 |
| YRC 解析 | 逐字 (start,dur,flag)word、字內容可含括號、JSON 署名列跳過、無字標籤行整行作一字 | 逐字＋JSON 署名列保留為行、字內容遇 `(` 截斷 | 字內容可含 `(`（如 `(Yeah)`）、行首正則容忍 `\r` | 無字標籤行不捏造單字（同 QRC）；署名列保留是我們既有行為 |
| Lrclib | /api/get 結構化（需專輯+時長）、/api/search q 關鍵字分頁 20、instrumental 旗標、synced 優先 plain | /api/get（時長）→/api/search→title-only 重搜、by-id、instrumental 拒絕 | title-only 重搜（見自動匹配列）；syncedLyrics 含逐字標籤時走 enhanced 解析（見 LRC 列） | 分頁不移植：API 回傳全清單本地評分已足夠 |
| LRC 解析 | 單一解析器同時處理普通／enhanced／逐字／網易多時間戳；同時間戳交錯行拆多軌（2 軌 orig+譯或羅+原、3 軌羅+原+譯，依 judge_lyrics_type 判逐字）；offset 標籤只保留不套用 | parseLrc 剝除逐字標籤、交錯雙語行全當原文行、offset 套用、awlrc 容器（波 1） | enhanced 逐字標籤自動偵測（`<mm:ss>`／inline 括號，尾端標籤作末字結束時間）；交錯多軌拆分合併（alternate 軌需覆蓋 ≥60% 且 ≥3 行，防 duet 誤判）；judgeLyricsType 移植 | offset 套用保留我們的做法（比 LDDC 只保留標籤正確）；多時間戳行我們本來就展開 |
| 翻譯/羅馬音配對 | find_closest_match：QM/KG 等行數直接 index 配對（先試全行、再試去空行）；NE 經 orig_lrc 文字對齊；否則無上限最近鄰貪婪一對一；is_same_line 忽略括號與空白 | 貪婪一對一 ±1s 窗（波 1）、`//` 佔位跳過 | 等行數 index 配對（含無時間軸純文字翻譯、系統性偏移軌）；參考軌文字對齊（mergeTracksByReference）；isSameLineText | 無上限最近鄰不移植：遠處條目更可能是別的 cut 的行，±1s 窗外寧可不貼；已有欄位預填時等行數只在時間配對 <50% 才接管（防巧合等數） |
| 時間軸補全 | get_full_timestamps 推算行/字開始結束（缺開始用前行結束、缺結束用次行開始/總時長） | finalizeWords 補字 duration（次字/次行）、行首不晚於首字 | — | 不推算無時間軸行的時間（捏造時軸，波 1 已定原則）；API 無行結束欄位 |
| 格式轉換 | LRC（逐字/逐行/enhanced、尾端時間戳行、翻譯 -1ms 錯開）／ASS／SRT／JSON 匯出、ASS/SRT/CUE/JSON 解析 | toLrc／toPlainText、VTT/TTML/awlrc 解析（波 1） | — | ASS/SRT/CUE/JSON 匯入匯出是桌面轉檔功能，API 無路由；翻譯錯開 1ms 是 LRC 檔案慣例，我們的 API 以欄位承載翻譯 |
| 機器翻譯 | Google／Bing／OpenAI 翻譯歌詞產生譯軌 | 無（只用來源自帶翻譯） | — | 外部 MT 服務／API key 與品質責任超出歌詞搜尋範圍 |
| 桌面顯示 | assign_lyrics_positions 左右軌分配、桌面歌詞、本地匹配寫入音訊標籤 | 前端舞台 lyric-styles（另波移植） | — | 顯示層屬前端，不進後端 lyrics/ |

## 移植清單（檔案）

- `lyrics/parsers.js` — 交錯多軌 LRC 拆分、enhanced LRC 自動偵測
  與尾端結束標籤、`judgeLyricsType`、YRC/KRC 字內容括號、QRC XML
  `"/>` 錨定與 `\r` 字塊、KRC language 檔案順序對齊＋羅馬音空行
  offset、等行數 index 配對、參考軌文字對齊
  （`mergeTracksByReference`/`isSameLineText`）。
- `lyrics/util.js` — 標題標籤統一（anime/TV-size、mixed/edited、
  solo/full-size）、歌手分隔符 ・/\ 與單字元空格名、subtitle/alia
  精確別名、instrumental 旗標扣分。
- `lyrics/providers.js` — QQ/NetEase/Lrclib title-only 重搜、QQ
  GetPlayLyricInfo LDDC 參數 fallback＋`*_t` 檢查、QQ/酷狗
  subtitle/instrumental 捕捉、酷狗 contenttype 2 與 server score
  tie-breaker、網易 alia 與參考軌對齊。
- `lyrics/index.js` — 新 helper 匯出。
- `test/lyrics-lddc-port.test.js` — 本波離線測試。

## 授權處理

- LDDC 為 GPL-3.0-only（各檔案 SPDX 標頭：Copyright (C) 2024-2025
  沉默の金 <cmzj@cmzj.org>）。本專案 AGPL-3.0；GPL-3.0 第 13 條
  明文允許將 GPL-3.0 作品與 AGPL-3.0 作品合併為單一作品，GPL
  條款續適用於該部分、AGPL 第 13 條網路互動要求適用於合併作品。
- `NOTICE` 新增 LDDC 移植段落（來源、commit、檔案清單、未移植
  部分），並將 LDDC 自「僅概念參考」清單移除。
- 每個移植段落帶標頭註記：LDDC repo、commit `84631e8`、來源檔案、
  改作方式。未複製 LDDC 資產（圖示、裝置 ID 清單等）、未引入其
  依賴（PySide6/httpx 等皆未加入 `package.json`）。

## 限制

- 未做即時網路驗證：QQ LDDC 參數 fallback、title-only 重搜皆為
  「主路徑無結果才觸發」的 fallback，離線測試覆蓋正規化／配對／
  判定邏輯，端點形狀依 LDDC 原始碼所述；酷狗 contenttype 2 與
  server score/language 欄位在現行 lyrics.kugou.com 回應是否存在
  未實測，欄位缺席時行為與波 1 相同。
- 交錯多軌拆分有保守門檻（alternate 軌 ≥3 行且覆蓋 ≥60%）：短歌
  或翻譯只覆蓋少數行的交錯 LRC 仍會把譯行當原文行回傳；軌序
  假設同 LDDC（2 軌原文在前、3 軌羅馬音/原文/翻譯），譯文在前
  的檔案會把譯文當原文。
- 等行數 index 配對假設 alternate 軌與原文同序；來源若亂序且
  行數恰好相等，翻譯會錯位（時間配對在預填欄位情境仍優先）。
- CV／組織名歌手結構、eapi 匿名登入、酷狗簽名搜尋未移植
  （見對照表）：跨語言歌手別名仍靠標題＋時長＋其他來源。
