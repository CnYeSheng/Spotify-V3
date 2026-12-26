# lyrics/ — 直連歌詞 provider 模組

取代原本經 `https://lyrics.cyss.us.eu.org` 轉發的作法，各來源直接查詢。
CommonJS、無新增依賴（`axios` / `NeteaseCloudMusicApi` / `youtubei.js`
皆為 lazy require，缺套件時自動退回 Node 全域 `fetch` 或公開端點，
parser 為純函數不依賴外部套件）。

## API

```js
const lyrics = require('./lyrics');

lyrics.listProviders();                 // [{ name, wordByWord, enabled, note }]
lyrics.normalizeProviderName('QM');     // 'QQMusic'（LLJXK / wmcc 已移除 → null）

// 指定來源，或省略 provider / 'auto' 時多來源並行＋品質評分取最佳
await lyrics.fetchLyrics({ artist, title, album, durationSec, provider, wbw, timeoutMs });
// -> { success, lyrics:[{ time?, text, words?, translation?, romanized? }],
//      type:'synced'|'plain', provider, matchedTitle, matchedArtist, durationSec?, score }
// 失敗回 { success:false, error, provider? }，不 throw（參數錯誤除外）

await lyrics.searchAll({ artist, title, durationSec });   // 並行所有啟用來源，依 score 排序
await lyrics.searchCandidates('周杰倫 晴天');              // 跨來源候選 [{title,artist,source,id,preview,durationSec?}]
await lyrics.getBySourceId('Lrclib', '197097');           // 以 id 直查（也支援舊 title-artist 格式）
lyrics.toLrc(lines); lyrics.toPlainText(lines);           // 供 /lrc /text 路由
```

逾時預設每來源 12 秒（`timeoutMs` 可調）；單一來源失敗不影響其他來源。
自動模式評分：逐字 > 逐行 > 純文字，再比標題/歌手相似度、版本標記
（live/karaoke/語言版等錯 cut 扣分，Folia 移植）、專輯相似度
（`matchedAlbum`，上限 +20 僅作同名同歌手不同專輯的 tie-breaker）、
時長誤差、翻譯/羅馬音有無。

自動模式（`fetchLyrics` 不指定來源）不等全部來源完成：拿到高品質逐字
結果（標題相似度 ≥0.85、歌手 ≥0.7、時長差 ≤5 秒）立即回傳；已有結果
不可能被尚在等待的來源超越時（例如已有逐行、只剩純文字的
YouTubeMusic）也立即回傳；高品質逐行/純文字結果則先等一小段寬限
（1.2 / 1.8 秒）讓更好的逐字來源有機會到達。並行模式另有每來源逾時
封頂（逐字來源 6.5 秒、逐行來源 4.5 秒、YouTubeMusic 3.5 秒），慢來源
不會拖住整個請求；指定單一來源時維持呼叫端的 `timeoutMs` 不封頂。
`searchAll` 仍等待全部來源（受封頂約束）以回傳完整清單，候選搜尋
`searchCandidates` 每來源封頂 6 秒。YouTubeMusic 的 youtubei.js parser
警告（YouTube 改回應格式時的 type mismatch）經官方
`Parser.setParserErrorHandler` 抑制為一行摘要＋抑制次數，該來源降級為
不可用，不印 stack、不影響其他來源。

## 來源狀態

| 來源 | 狀態 | 說明 |
|---|---|---|
| QQMusic | 完成 | 搜尋取 songmid，`GetPlayLyricInfo`（qrc/trans/roma/crypt=1）取 hex 密文，QQ 自訂 DES 變體（rev4 重排＋PC-2 差一位＋兩處 S-box 差異）解密＋zlib，QRC 逐字＋翻譯（LRC）/羅馬音（XML）；逐行 LRC 備援。實測〈晴天〉63 行逐字 |
| NetEase | 完成 | `NeteaseCloudMusicApi` cloudsearch + lyric_new（YRC 逐字、tlyric、romalrc）；缺套件時直連 music.163.com 公開端點 |
| Kugou | 完成 | lyrics.kugou.com search/download，KRC 解密（跳 `krc1`、XOR、zlib），language 段翻譯/羅馬音 |
| Musixmatch | 完成 | apic-appmobile 閘道（`mac-ios-v2.0`）匿名 token 快取，matcher.track.get 後 track.richsync.get 逐字、subtitle/純文字備援；桌面閘道（apic-desktop）現回全零 token 故不採用。實測 Adele〈Hello〉48 行逐字；401/captcha 時退避 5 分鐘 |
| Lrclib | 完成 | lrclib.net `/api/get`（帶 duration）或 `/api/search`，識別 User-Agent，逐行 |
| Kuwo | 部分 | search.kuwo.cn 搜尋＋m.kuwo.cn 逐行歌詞；LRCX 逐字未實作 |
| Deezer | 完成 | api.deezer.com 搜尋＋匿名 JWT、pipe.deezer.com GraphQL `SynchronizedLyrics` 逐行 |
| YouTubeMusic | 部分 | youtubei.js 搜尋＋`music.getLyrics`，純文字無時間軸；需 `npm install` 後才可用 |
| AMLL | 完成（預設關） | AMLL TTML DB（CC0 社群資料庫，api.amll.dev 搜尋/取詞＋TTML 解析）；設 `AMLL_ENABLED=true` 啟用 |
| Genius | 未做 | 不爬頁面（條款限制）；官方 API 需 token 且不提供完整歌詞 |
| Spotify / AppleMusic / PetitLyrics | 未做 | 需各自帳號憑證（color-lyrics / media-user-token 等） |
| LLJXK / wmcc | 已移除 | `normalizeProviderName` 回 `null` |

## 授權注意

本專案為 AGPL-3.0。歌詞匹配/解析邏輯已移植 Folia
（chthollyphile/folia-major，AGPL-3.0，commit 770fe5c，波 1）的
部分實作（版本標記、歌手名鍵、貪婪翻譯配對、awlrc/VTT/TTML
處理、NetEase ytlrc、QQ lite 搜尋 fallback、AMLL 結構化搜尋等）
與 LDDC（chenmozhijin/LDDC，GPL-3.0-only，commit 84631e8，
波 2）的部分實作（交錯多軌 LRC 拆分、enhanced LRC 自動偵測、
KRC language 對齊、等行數/參考軌翻譯配對、標題標籤統一、
title-only 重搜、QQ 參數 fallback、酷狗 contenttype 2 等；
GPL-3.0 第 13 條允許與 AGPL-3.0 合併，移植段落維持
GPL-3.0-only），各段落帶來源標頭，對照表見
`docs/lyrics-folia-port.md` 與 `docs/lyrics-lddc-port.md`，
授權清單見根目錄 `NOTICE`。Mineradio（GPL-3.0）僅參考其公開
描述的方法與格式，未複製程式碼。AMLL 資料為 CC0 社群資料庫，
預設關閉、由部署者自行決定是否啟用。

## 測試

```sh
node --test test/lyrics.test.js   # 固定樣本，不依賴即時網路
```
