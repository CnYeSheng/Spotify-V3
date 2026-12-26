# Folia 歌詞搜尋移植（波 1）

Folia（`chthollyphile/folia-major`，AGPL-3.0）歌詞來源／匹配邏輯移植到
本專案 `lyrics/` 的對照紀錄。使用者已核准讀 Folia 原始碼並移植；本專案
同為 AGPL-3.0（見 `LICENSE` / `NOTICE`），移植段落各帶來源標頭註記。

- Folia 版本：clone 時 HEAD `770fe5c`（只讀文字，未執行其程式碼／套件指令）
- 本專案基準：`1f8a688`（276 測試、SW `static-v37`）→ 本波 SW `static-v38`
- 不退步原則：保留多來源並行評分早退（`collectResults` 早退／寬限／
  每來源逾時封頂）、既有 API 格式
  （`{success, lyrics:[{time?,text,words?,translation?,romanized?}], type, provider, matchedTitle, matchedArtist, durationSec?, score}`）、
  既有來源集合與啟用狀態（AMLL 仍預設關）。

## 對照表

| 面向 | Folia 有 | 我們原已有 | 本波移植 | 沒移植／原因 |
|---|---|---|---|---|
| 來源集合 | 網易雲、AMLLDB、QQ、酷狗（＋Spotify/Apple 等帳號來源、匿名 fallback） | QQ QRC、NetEase YRC、Kugou KRC、Musixmatch richsync、Lrclib、Kuwo、Deezer、YouTubeMusic、AMLL（預設關） | —（來源集合不變） | 帳號來源（Spotify/Apple/Bodian 等）需帳號憑證，維持未實作；Folia 的匿名 fallback 閘門／熔斷（crossSource）是其模組架構專屬，我們的並行早退已覆蓋 |
| 自動匹配流程 | 依來源優先序逐一試、逐字優先、逐行 fallback、cover-timing 最後手段、alias 再搜 | 多來源並行＋品質評分＋早退／寬限 | 早退加「同版本」條件（不同 cut 永不早退） | 逐一試的優先序流程不移植：並行早退更快且已驗證；cover-timing（翻唱借原唱歌詞）會回傳別人的歌詞且 matched 資訊不實，API 無法標示，跳過 |
| 匹配評分 | title 45／artist 25／album 30、時長乘數（1s/3s/5s/10s → 1/.95/.75/.35/.1）、component miss 上限 74、門檻 75 | title 55／artist 30／時長加分、專輯 tie-breaker | 時長改 Folia 分級且錯長扣分；專輯 miss floor（同錄音不同發行，artist＋時長吻合時 album 相似度下限 0.5） | Folia 的 45/25/30 權重與 75 門檻不整套換：我們的分數同時供 `rankedCandidates`（≥35）與跨來源排序，整套換需重調所有門檻，風險大於收益 |
| 版本標記（cut/take） | `TITLE_VERSION_MARKERS`：tv/short/instrumental/acoustic/piano/live/remix/cover/remaster/edit/arrange/orchestra/tempo/demo＋語言版＋generic ver；words markers（instrumental/語言）最重 | `normalizeText` 直接剝掉 live/remix/cover 等後綴，live 版與原版同分 | 全套標記偵測移植（`titleVersionMarkers`/`isSameTitleVersion`/`wordsVersionMarkers`）；`scoreMatch` 錯 cut −18、words 錯 −35；`scoreCandidate` 同 tier 內 −120/−250（tier 差距 400 不變） | — |
| 標題別名 | 括號內譯名（`メインテーマ (Main Theme)`）整串吻合才算、需時長吻合＋有歌手；來源列的 translatedNames/aliases | 無（括號內容被 normalize 剝除或混入） | 括號別名移植（`bracketTitleAliases`，時長差 ≤3s 或未知＋同 cut＋有歌手才給滿分） | 來源列別名：我們的 provider 搜尋結果不帶 translatedNames，僅 AMLL 的 musicNames 已在 fetchAmll 逐別名評分 |
| 歌手別名 | 向來源查 artist aliases（快取 24h、near-candidate 才查） | 無 | 無 | 需來源提供 alias API（QQ singer detail 等）且多一次請求；我們的歌手名鍵已處理寫法差異，跨語言別名（如 米津玄師/Kenshi Yonezu）仍靠標題＋時長。列為後續波次候選 |
| 歌手相似度 | nameKey（去重音、長母音寫一次 ou→o）、詞序不計、Han 名共享 ≥0.6、token share、首位歌手吻合下限 0.7、字母拼湊不算（Someone Else≠TENMON） | substring ≥0.85＋編輯距離，字母拼湊會給分 | 全套移植（`artistNameKey`/`isSameArtistName`/`artistSimilarity`），近拼寫保留 ≤0.49 的 graded fallback（低於 Folia 0.5 歌手門檻） | kana→romaji（wanakana）未移植：無此依賴；日文歌手名 vs 羅馬拼音仍靠標題＋時長 |
| 文字正規化 | OpenCC t2cn＋jp2cn、wanakana romaji、標點剝除保留空格 | 自建 T2S 表（約 200 字）、NFKC、標點/空格剝除 | 拉丁重音摺疊（Beyoncé=Beyonce）、T2S 補日文新字體子集、whole-word 包含判定（Love 不在 Lovely 裡算命中） | OpenCC 全表未移植：需新增依賴或大表；現 T2S 覆蓋常見歌手/歌名用字 |
| 搜尋查詢 | `buildLyricSearchQuery`（標題去歌手名、專輯截 48 字）、酷狗只用標題、AMLL 結構化查詢鏈 | `artist title` 直接拼 | 標題讀法移植（`Singer - Song`、`Song / Singer (Cover)` 去歌手名保留 cover 標記）；各來源搜尋關鍵字改用清理後標題；酷狗無合格候選時標題單獨再搜一次 | 專輯進搜尋查詢未移植：我們的來源搜尋多為關鍵字式，加專輯易過濾掉正確結果；`buildSearchQuery` 已提供但僅供工具函數 |
| QQ 搜尋 | lite client musicu 匿名搜尋（search_type 7；0 已回 2001 無結果）、GetPlayLyricInfo 帶 base64 歌名/歌手/專輯＋interval | `client_search_cp` 搜尋＋GetPlayLyricInfo（songMID/songID/qrc/trans/roma/crypt） | lite 搜尋作 fallback（主搜尋無結果才用，含 item_song 正規化） | GetPlayLyricInfo 額外參數未加：現參數實測可取 QRC，未驗證的參數組合不冒險改 |
| 網易雲取詞 | ytlrc/yromalrc（YRC 對齊翻譯/羅馬音）優先、軌道可巢狀於 lrc、pureMusic 旗標多處 | 只讀 yrc/lrc/tlyric/romalrc 頂層 | `extractNeteasePayload` 全套移植 | 副歌區間（chorus ranges）未移植：API 無欄位承載 |
| 酷狗取詞 | 以 hash 查 `search_lyric`、伺服器解碼 KRC | 以關鍵字搜 lyrics.kugou.com、自行 XOR+zlib 解密 | —（關鍵字搜尋保留） | hash 查詢需先有酷狗曲目 hash（Spotify 情境沒有）；自行解密已驗證 |
| AMLLDB | 官方 API：結構化搜尋（musicName/artistName，不匹配歌詞正文）、查詢鏈、平台 ID 去重、依 ncm/qq ID 取詞、歌詞結尾時長檢查（>時長+10s 或 <60% 視為別的 cut）、429 不重試 | `q` 全文搜尋、依 AMLL id 取詞、別名評分、門檻 45 | 結構化查詢鏈（失敗即停、不打 fallback）、平台 ID 去重、id→ncmMusicId→qqMusicId 取詞 fallback、結尾時長檢查、同 cut 優先、取前 3 名逐一試 | AMLL 快取（200 筆 promise cache）未移植：後端已有上層快取；無平台 ID 的條目 Folia 跳過、我們保留（可依 AMLL id 取詞） |
| 純音樂判定 | 整行提示語（純音樂，請欣賞 等含繁體/前綴）＋僅署名/標題相伴才算；空文本不算 | 無（提示語會被當歌詞行回傳） | `isPureMusicText/Lines` 移植；`makeResult` 拒絕純音樂結果（讓其他來源勝出）；NetEase 旗標＋文本雙判定 | Folia 的 staffCredits 全套署名比對未移植，相伴行以冒號形/標題形/符號形近似 |
| 翻譯/羅馬音配對 | 貪婪一對一：所有候選對依時間差排序、每行每條目用一次、±1s 窗 | 最近鄰重複使用（同一翻譯可貼多行）、±0.6s | 全套移植（`mergeTracks` 改貪婪一對一，預設窗 ±1s，`//` 佔位跳過） | awlrc 容器的 exact-match 優先策略以貪婪配對的 exact-first 性質涵蓋 |
| QRC 解析 | 標籤在文前/文後兩種寫法逐行判定 | 只讀文後標籤 `word(start,dur)` | 文前標籤 `(start,dur)word` 移植 | — |
| KRC 解析 | language 軌 base64 補 padding、字串列、`<off,dur>` 兩欄標籤 | 三欄標籤、陣列列 | 三者皆移植 | — |
| LRC 解析 | 雙括號行首 `[[mm:ss.xx]]`、無小數行首、awlrc 容器權威軌 | 單括號、需小數 | 雙括號/無小數行首移植；`[awlrc:...]` 容器解析移植（逐字軌＋翻譯/羅馬音，漢字音譯 rlrc 丟棄） | — |
| awlrc 逐字軌 | 分數是原始毫秒餘數（`[02:43.97]`=43s97ms）、零/倒退音節 cursor 修復 | 無此格式 | `parseAwlrc` 全套移植 | — |
| VTT | cue 解析、NOTE/STYLE/REGION 跳過 | 無 | `parseVtt` 移植 | — |
| TTML | AMLL parser＋轉換：巢狀 span、ruby/背景人聲、itunes:key 對齊翻譯、西文音節合併回單字、無 key 行補 key | 正則掃 span（巢狀會漏/誤抓）、inline role 翻譯 | 輕量 XML 樹重寫：巢狀 span、x-bg/ruby 跳過、翻譯/羅馬音可為獨立 div/p 軌以 itunes:key 對齊（再以時間貪婪配對）、西文音節合併 | 背景人聲折疊進主行、agent/chorus/blockIndex 等欄位未移植：API 無欄位；估計逐字時軸（line-timed TTML 均分）未移植：不捏造時軸 |
| 時間軸統一 | 行 endTime、間奏插入（......）、估計逐字、render hints | 行 time＋words duration、缺 duration 以次字/次行補 | 行首不晚於首字、完全重複行（同時同文）去重 | 間奏插入/估計逐字/render hints 未移植：會改變 API 內容或捏造時軸，前端已有自己的間奏處理 |
| 逐字處理 | grapheme/word segmentation、ICU 分詞、sentence layout | 來源逐字原樣 | — | 顯示層分詞屬前端舞台（已另有 lyric-styles 移植），後端不加工 |

## 移植清單（檔案）

- `lyrics/util.js` — 版本標記、括號標題別名、標題讀法、搜尋查詢、
  AMLL 查詢鏈、純音樂判定、歌手名鍵/token share、whole-word 包含、
  重音摺疊＋新字體子集、`scoreMatch`/`scoreCandidate` 調整。
- `lyrics/parsers.js` — 貪婪一對一 `mergeTracks`、QRC 文前標籤、
  KRC 強健化、LRC 雙括號行首＋awlrc 容器、`parseAwlrc`、`parseVtt`、
  TTML 樹解析（巢狀/key 對齊/音節合併）、時間軸統一（行首、去重）。
- `lyrics/providers.js` — `makeResult` 純音樂拒絕、搜尋關鍵字清理、
  QQ lite 搜尋 fallback、酷狗標題單獨 fallback、NetEase payload
  抽取（ytlrc/yromalrc/旗標）、AMLL 結構化搜尋鏈/去重/平台 ID
  取詞/結尾時長檢查。
- `lyrics/index.js` — 早退同 cut 條件、新解析器/工具匯出。
- `test/lyrics-folia-port.test.js` — 本波離線測試。

## 授權處理

- 本專案已於先前波次改為 AGPL-3.0 並在 `NOTICE` 列 Folia 來源；
  本波在 `NOTICE` 新增歌詞移植檔案清單。
- 每個移植段落帶標頭註記：Folia repo、commit `770fe5c`、來源檔案、
  改作方式、未移植部分。
- 未複製 Folia 資產、未引入其依賴（OpenCC/wanakana/AMLL TTML parser
  等皆未加入 `package.json`）。

## 限制

- 未做即時網路驗證：QQ lite 搜尋、AMLL 結構化搜尋、酷狗標題
  fallback 皆為「主路徑無結果才觸發」的 fallback，離線測試覆蓋
  正規化/查詢鏈/判定邏輯，端點形狀依 Folia 原始碼所述。
- kana→romaji、OpenCC 全表、歌手別名查詢未移植（見對照表）：
  日文歌手羅馬拼音 vs 漢字/假名、跨語言歌手別名仍可能匹配不到，
  此時靠標題＋時長＋其他來源。
- 純音樂結果改為拒絕：若所有來源都只有純音樂提示，API 回
  `success:false`（含各來源錯誤）而非提示語歌詞行。
