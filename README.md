# Spotify Lyrics Player

一個功能完整的 Spotify 歌詞播放器，支援即時同步歌詞、多供應商歌詞搜尋、跨裝置同步、系統媒體控制，以及獨立歌詞搜尋播放器。

## 功能總覽

### 核心播放功能
- Spotify Web Playback SDK 整合，瀏覽器直接播放音樂
- Spotify Soloist 本機整合：同步播放狀態並控制播放、切歌、音量、進度、隨機與循環
- 完整播放控制：播放/暫停、上一首/下一首、音量、隨機、重複
- 進度條拖曳跳轉
- 播放清單瀏覽與播放
- 設備選擇與切換（Spotify Connect）
- 自動偵測無活躍裝置並激活 Web Player

### 歌詞功能
- **即時同步歌詞**：逐字（word-by-word）、逐行同步
- **多供應商歌詞搜尋**：QQ 音樂、網易雲、酷狗、AMLL DB、LRCLIB、Musixmatch
- **歌詞時間偏移調整**：手動調快/調慢，跨裝置同步
- **歌詞上傳/下載/編輯**：支援 LRC、SRT、ASS、純文字格式匯出
- **歌詞鎖定**：指定供應商優先
- **歌詞緩存**：30 天本地緩存 + 雲端同步

### 跨裝置同步
- 即時同步播放狀態（SSE + BroadcastChannel）
- 歌詞偏移量跨裝置同步
- 自定義歌詞雲端存儲與同步
- 多裝置同時顯示相同歌詞

### 系統媒體控制
- Media Session API 整合
- 系統通知欄顯示歌曲資訊與專輯封面
- 系統通知欄控制：播放/暫停、上一首/下一首、進度條

### 其他功能
- 獨立歌詞搜尋播放器（`/lyrics-player`）
- OBS 歌詞覆蓋層（`/lyrics-text`）
- 全屏歌詞顯示（`/lyrics`）
- 即時統計與監控
- 繁體中文自動轉換（OpenCC）

---

## 技術架構

```
┌─────────────────────────────────────────────────────┐
│                    前端 (Vanilla JS)                  │
│  script.js ─ lyrics-search.js ─ lyrics-manager.js   │
│  spotify-web-player.js ─ kv-storage-manager.js      │
│  enhanced-lyrics-caching.js ─ user-lyrics-manager.js │
└──────────────────────┬──────────────────────────────┘
                       │ HTTP / SSE
┌──────────────────────┴──────────────────────────────┐
│                 後端 (Node.js + Express)              │
│  server.js (主路由 + API 代理)                        │
│  api/kv-storage.js ─ api/storage-enhanced.js         │
│  utils/logger.js ─ utils/monitor.js                  │
└──────────────────────┬──────────────────────────────┘
                       │
        ┌──────────────┼──────────────┐
        │              │              │
   ┌────┴────┐   ┌────┴────┐   ┌────┴────┐
   │ Spotify │   │  Redis  │   │PostgreSQL│
   │   API   │   │ (快取)  │   │ (持久化) │
   └─────────┘   └─────────┘   └─────────┘
```

---

## 安裝與設置

### 1. 安裝依賴

```bash
npm install
```

### 2. 配置環境變量

複製 `.env.example` 為 `.env`：

```bash
cp .env.example .env
```

必填項目：

```env
SPOTIFY_CLIENT_ID=your_client_id
SPOTIFY_CLIENT_SECRET=your_client_secret
REDIRECT_URI=http://localhost:3000/callback
PORT=3000
```

可選項目（持久化存儲）：

```env
DB_TYPE=postgres
DATABASE_URL=postgres://user:pass@localhost:5432/spotify_lyrics
REDIS_URL=redis://localhost:6379
```

### 3. 啟動服務

```bash
# 開發模式（自動重啟）
npm run dev

# 生產模式
npm start
```

訪問 `http://localhost:3000` 開始使用。

### Windows：`self-signed certificate in certificate chain` 錯誤

若 log 出現此錯誤（常見於 Spotify token refresh），通常是防毒軟體的 HTTPS 掃描、代理或 VPN 以自簽 CA 攔截連線：該 CA 已裝進 Windows 系統憑證存放區（所以瀏覽器正常），但 Node 預設只信任內建 CA。

- 用 `npm start`（或 `node server.js` / `npm run dev`）啟動即可：在 Windows/macOS 上，伺服器會自動以 Node 的 `--use-system-ca` 旗標重新啟動，讓 Node 同時信任系統 CA。**憑證驗證不會關閉**，只是信任根改為系統存放區。Linux 不需要此旗標、也不會重新啟動；Node 版本太舊不支援該旗標時會照常啟動並印警告，請升級 Node（建議 22 LTS 以上）。手動啟動也可以：`node --use-system-ca server.js`。
- 設 `SPOTIFY_USE_SYSTEM_CA=false` 可停用自動重新啟動。
- 請同時確認防毒 HTTPS 掃描 / 代理攔截是預期行為；不確定時先關閉該功能再試。
- Token refresh 連續失敗時會自動退避（5 秒起指數增加、TLS 錯誤至少 30 秒、上限 5 分鐘），相同錯誤 5 分鐘內只記一行（含抑制次數摘要），不會再刷屏。修正代理/防毒設定後重啟伺服器即可立即重試。
- 最後手段（不建議）：在 `.env` 設 `SPOTIFY_ALLOW_INSECURE_TLS=true` 會略過 **Spotify 連線**的憑證驗證（不影響其他連線，也不要改用全域的 `NODE_TLS_REJECT_UNAUTHORIZED=0`）。這會失去防中間人攻擊保護，僅限本機除錯、用完移除；啟用時 log 會印警告。

---

## 頁面路由

| 路由 | 說明 |
|------|------|
| `/` | 主播放器頁面 |
| `/lyrics` | 全屏歌詞顯示 |
| `/lyrics-text` | OBS 歌詞覆蓋層（透明背景） |
| `/lyrics-player` | 獨立歌詞搜尋播放器 |
| `/control` | 遙控器頁面 |
| `/song` | 當前歌曲資訊 |
| `/stats` | 即時統計 |
| `/image` | 當前歌曲封面 |
| `/pre` | 上一句歌詞（OBS 用） |
| `/next` | 下一句歌詞（OBS 用） |
| `/lyrics-lookup` | 歌詞查詢頁面 |

---

## API 端點

### 認證

| 方法 | 路徑 | 說明 |
|------|------|------|
| GET | `/api/auth` | Spotify OAuth 登入 |
| GET | `/callback` | OAuth 回調 |
| GET | `/api/auth-status` | 檢查認證狀態 |
| GET | `/api/force-relogin` | 強制重新登入 |

### 播放控制

#### Spotify Soloist

播放器伺服器需與 Soloist 執行於同一台電腦。先設定 Soloist 執行檔位置，再啟動播放器伺服器：

```powershell
$env:SOLOIST_EXECUTABLE_PATH = (Resolve-Path ".\soloist.exe").Path
npm start
```

在播放器的「投放設備」視窗選擇「啟動 Soloist」，輸入裝置名稱與 API key。啟動後，在 Spotify App 配對此裝置，再回到播放器按「連接本機 Soloist」。API key 不會存入播放器設定；Spotify Soloist 要求以命令列參數接收 key，因此啟動期間可能會出現在本機程序資訊中。若使用自訂資料目錄，請在啟動伺服器前設定 `SOLOIST_DATA_DIR`。橋接會讀取 Soloist 資料目錄中的 `ws.addr` 和 `ws.port`。

| 方法 | 路徑 | 說明 |
|------|------|------|
| GET | `/api/current-track` | 獲取當前播放歌曲 |
| PUT | `/api/player/play` | 播放歌曲/歌單 |
| PUT | `/api/player/transfer` | 切換播放設備 |
| POST | `/api/playback/play-pause` | 播放/暫停切換 |
| POST | `/api/playback/previous` | 上一首 |
| POST | `/api/playback/next` | 下一首 |
| POST | `/api/playback/seek` | 跳轉進度 |
| POST | `/api/playback/volume` | 調整音量 |
| POST | `/api/playback/shuffle` | 隨機播放切換 |
| POST | `/api/playback/repeat` | 重複播放切換 |
| GET | `/api/devices` | 獲取播放設備列表 |
| GET | `/api/player/queue` | 獲取播放隊列 |

### 歌詞

| 方法 | 路徑 | 說明 |
|------|------|------|
| GET | `/api/lyrics/:artist/:title` | 查詢歌詞（自動多供應商） |
| GET | `/api/lyrics/search/:query` | 搜尋歌詞 |
| GET | `/api/lyrics/lrc/:artist/:title` | LRC 格式歌詞 |
| GET | `/api/lyrics/text/:artist/:title` | 純文字歌詞 |
| GET | `/api/lyrics-search-multi/:artist/:title` | 多供應商搜尋 |
| GET | `/api/lyrics-search-provider/:provider/:artist/:title` | 指定供應商搜尋 |
| POST | `/api/control/manual-lyrics` | 設定手動歌詞 |
| POST | `/api/control/offset` | 調整歌詞偏移 |

### KV 存儲

| 方法 | 路徑 | 說明 |
|------|------|------|
| POST | `/api/kv/user-lyrics` | 保存自定義歌詞 |
| GET | `/api/kv/user-lyrics/:trackKey` | 獲取自定義歌詞 |
| DELETE | `/api/kv/user-lyrics/:trackKey` | 刪除自定義歌詞 |
| POST | `/api/kv/save-time-offset` | 保存歌詞偏移 |
| GET | `/api/kv/get-time-offset/:trackKey` | 獲取歌詞偏移 |
| GET | `/api/kv/all-lyrics` | 獲取所有歌詞 |
| GET | `/api/kv/user-lyrics` | 獲取用戶歌詞列表 |
| POST | `/api/kv/sync-all` | 全量同步 |
| GET | `/api/export-lyrics` | 匯出所有歌詞 |

### 播放清單

| 方法 | 路徑 | 說明 |
|------|------|------|
| GET | `/api/playlists` | 獲取播放清單列表 |
| GET | `/api/playlists/:id` | 獲取播放清單詳情 |
| GET | `/api/playlists/:playlistId/tracks` | 獲取播放清單歌曲 |
| POST | `/api/playlists/:playlistId/tracks` | 添加歌曲到播放清單 |
| DELETE | `/api/playlists/:playlistId/tracks` | 從播放清單移除歌曲 |
| GET | `/api/liked-songs` | 獲取按讚歌曲 |
| POST | `/api/library/add` | 添加到音樂庫 |
| POST | `/api/library/remove` | 從音樂庫移除 |

### 其他

| 方法 | 路徑 | 說明 |
|------|------|------|
| GET | `/api/health` | 健康檢查 |
| GET | `/api/stats/listening` | 聆聽統計 |
| GET | `/api/events` | SSE 即時事件 |
| GET | `/api/settings-version` | 設定版本檢查 |

---

## 歌詞供應商

| 供應商 | 代號 | 逐字歌詞 | 中文翻譯 |
|--------|------|----------|----------|
| QQ 音樂 | `QM` / `QQMusic` | QRC 格式 | ✅ |
| 網易雲音樂 | `Netease` / `NE` | YRC 格式 | ✅ |
| 酷狗音樂 | `Kugou` / `KG` | KRC 格式 | ✅ |
| AMLL DB | `AMLL` | TTML 格式 | ❌ |
| LRCLIB | `LRCLIB` | LRC 格式 | ❌ |
| Musixmatch | `Musixmatch` / `MM` | LRC 格式 | ❌ |
| syncedlyrics | 自動兜底 | LRC 格式 | ❌ |

---

## 跨裝置同步機制

```
裝置 A 操作 ──→ SSE 推播 ──→ 裝置 B 接收並套用
     │                          │
     └── BroadcastChannel ──→ 同瀏覽器其他分頁
```

同步內容：
- 播放狀態（播放/暫停/切歌）
- 歌詞偏移量
- 自定義歌詞
- 播放清單變更

---

## 部署

### Vercel

> **部署前請先注意：目前專案不能直接照一般 Vercel 步驟部署。** `server.js` 以 `app.listen()` 啟動常駐 Express 伺服器，並使用 SSE、記憶體狀態及本機 JSON 檔案。Vercel 的 Express 部署會在 Function 中執行，無法把本機檔案當持久儲存；不同請求也可能由不同執行個體處理。專案目前也沒有 Vercel Function 入口檔。部署前需先將伺服器改為匯出 Express app，並將登入 Session、歌詞及其他需要跨請求保留的狀態改用外部資料庫／Redis。否則即使部署成功，登入、即時同步或資料保存仍可能異常。

#### 部署流程

1. 先完成上述伺服器與持久化儲存調整，並確認專案在本機可正常啟動。
2. 將專案推送到 GitHub、GitLab 或 Bitbucket，在 [Vercel](https://vercel.com/) 選 **Add New → Project**，匯入該 Git repository。此專案沒有前端建置步驟，Framework Preset 可選 **Other**，Build Command 留空；安裝命令使用 `npm install`。也可以安裝 [Vercel CLI](https://vercel.com/docs/cli) 後在專案根目錄執行 `vercel`，依提示連結／建立專案。
3. 在 Vercel 專案 **Settings → Environment Variables** 設定下列變數，至少套用於 Production；修改變數後需重新部署才會生效。

   | 變數 | 設定方式 |
   |------|----------|
   | `SPOTIFY_CLIENT_ID` | Spotify Developer Dashboard 的應用程式 Client ID |
   | `SPOTIFY_CLIENT_SECRET` | Spotify Developer Dashboard 的 Client Secret，請勿放進前端或提交到 Git |
   | `REDIRECT_URI` | `https://<你的網域>/callback`，必須與 Spotify 應用程式設定完全一致 |
   | `DOMAIN` | `<你的網域>`，不含 `https://`；使用自訂網域時填自訂網域 |
   | `DATABASE_URL` | 外部 PostgreSQL／MySQL／MongoDB 連線字串；若採用專案的資料庫儲存，另設 `DB_TYPE` 為 `postgres`、`mysql` 或 `mongo` |
   | `KV_REST_API_URL`、`KV_REST_API_TOKEN` | 若此專案使用相容的 Upstash Redis KV，填入 Redis 整合提供的 REST URL 與 Token |

   `PORT` 不需在 Vercel 設定。Vercel KV 已停止提供新服務；新專案請從 Vercel Marketplace 安裝 Redis 整合，並確認整合提供的變數名稱與本專案程式讀取的 `KV_REST_API_URL`、`KV_REST_API_TOKEN` 相符。

4. 在 [Spotify Developer Dashboard](https://developer.spotify.com/dashboard) 的應用程式設定中，將 `https://<你的網域>/callback` 加入 **Redirect URIs**。若使用 Vercel 自動產生的網域，部署完成後再回來填入正式網址；自訂網域則先在 Vercel 綁定網域。
5. 部署至正式環境：透過 Git 推送到 Production Branch，或在 CLI 執行 `vercel --prod`。部署後開啟 `https://<你的網域>/api/health`，再測試首頁、Spotify OAuth 回呼、歌詞儲存及跨裝置同步。

#### Vercel 部署限制

- Vercel Function 的本機檔案系統不可作為持久儲存；`sessions.json`、`lyrics-storage.json` 和日誌檔案都不能依賴本機寫入來保存資料。
- Function 執行個體可能被回收或並行啟動。程序內的 Session、播放狀態、計數器與 SSE 用戶端清單不保證跨請求或跨執行個體共享。需要即時跨裝置推播的功能，應改用外部 pub/sub 或專用即時服務。
- Express 在 Vercel 上作為 Function 執行；靜態資產應由專案的 `public/` 目錄提供，不能只依賴 `express.static()`。SSE 長連線也應在實際 Vercel 部署環境確認可用性與執行時間限制。
- 因此，若要保留目前的常駐伺服器、SSE 和程序內狀態，請改用支援常駐 Node.js 服務的主機；Vercel 適合在完成上述 serverless 改造後部署。

參考：[Vercel Express 部署說明](https://vercel.com/docs/frameworks/backend/express)、[Vercel Redis 儲存說明](https://vercel.com/docs/redis)。

### 自架

```bash
# 安裝 PM2
npm i -g pm2

# 啟動
pm2 start server.js --name spotify-lyrics

# 或使用 Docker
docker build -t spotify-lyrics .
docker run -p 3000:3000 --env-file .env spotify-lyrics
```

---

## 環境變量

| 變量 | 必填 | 說明 |
|------|------|------|
| `SPOTIFY_CLIENT_ID` | ✅ | Spotify API Client ID |
| `SPOTIFY_CLIENT_SECRET` | ✅ | Spotify API Client Secret |
| `REDIRECT_URI` | ✅ | OAuth 回調地址 |
| `PORT` | ❌ | 服務端口（預設 3000） |
| `DOMAIN` | ❌ | 部署域名 |
| `DB_TYPE` | ❌ | 資料庫類型（postgres/mysql/mongo） |
| `DATABASE_URL` | ❌ | 資料庫連接字串 |
| `REDIS_URL` | ❌ | Redis 連接字串 |
| `KV_REST_API_URL` | ❌ | Vercel KV URL |
| `KV_REST_API_TOKEN` | ❌ | Vercel KV Token |
| `AMLL_ENABLED` | ❌ | 啟用 AMLL TTML 逐字資料庫來源（預設關閉） |

---

## 專案結構

```
Spotify-V2/
├── api/                        # 後端 API 模組
│   ├── kv-storage.js           # KV 存儲管理
│   ├── storage-enhanced.js     # 增強存儲（PostgreSQL/MySQL/Mongo）
│   ├── storage-facade.js       # 存儲外觀模式
│   └── enhanced-lyrics-endpoints.js
├── config/
│   └── app.js                  # 應用配置
├── middleware/
│   ├── errorHandler.js         # 統一錯誤處理
│   └── validator.js            # 輸入驗證
├── utils/
│   ├── logger.js               # 結構化日誌
│   └── monitor.js              # 性能監控
├── public/                     # 前端資源
│   ├── index.html              # 主播放器頁面
│   ├── script.js               # 核心邏輯
│   ├── spotify-web-player.js   # Spotify SDK 封裝
│   ├── lyrics-search.js        # 歌詞搜尋功能
│   ├── lyrics-manager.js       # 歌詞上傳/下載/編輯
│   ├── user-lyrics-manager.js  # 用戶歌詞管理
│   ├── enhanced-lyrics-caching.js # 歌詞緩存
│   ├── kv-storage-manager.js   # 前端 KV 存儲
│   ├── enhanced-session-manager.js # Session 管理
│   ├── spotify-player-manager.js   # 播放器管理
│   ├── opencc.js               # 繁簡轉換
│   ├── lyrics.html             # 全屏歌詞
│   ├── lyrics-text.html        # OBS 歌詞覆蓋層
│   ├── lyrics-player.html      # 獨立歌詞播放器
│   ├── control.html            # 遙控器
│   ├── stats.html              # 統計頁面
│   ├── js/modules/             # JS 模組
│   │   ├── enhanced-lyrics-parser.js
│   │   ├── theme-manager.js
│   │   └── mobile-optimizer.js
│   └── css/                    # 樣式文件
├── tests/
│   └── run-tests.js            # 測試套件
├── server.js                   # 主服務器（5000+ 行）
├── package.json
├── .env.example
└── README.md
```

---

## 測試

```bash
npm test
```

---

## App 版（Tauri 2，Windows / macOS / Linux / Android / iOS）

App 版以 Tauri 2 + 系統 WebView 包裝既有 `public/` 前端，124 種歌詞樣式
全保留，樣式動畫由 WebView 的 GPU 合成（WebView2 / WKWebView / Android
WebView 皆硬體加速）。`public/` 約 75MB（含 folium-mods）會整包嵌入
App，安裝包與編譯時間都會比一般 Tauri App 大。

### 後端模式（apiMode）

App 沒有同源後端，`/api/*` 由 `public/js/modules/api-router.js` 改寫：

- `live`（預設）：連 `https://api-live.lljxk.org`，與網頁版共用儲存與同步。
- `local`：連 `http://127.0.0.1:3000`。**本地後端打包為第二批**，目前需
  自行先在本機啟動 `node server.js`；切換方式為在 App 內執行
  `__apiRouter.setApiMode('local')` 後重新載入（設定 UI 亦為第二批）。

### 本地編譯

前置需求：Rust stable、Node 20；Linux 另需 webkit2gtk-4.1 等系統套件
（見 `.github/workflows/build-app.yml` 的 apt 清單），Android 需
JDK 17 + Android SDK/NDK，iOS 需 macOS + Xcode。

```bash
npm run app:dev     # 開發模式（devUrl 指向 127.0.0.1:3000，需先跑 server.js）
npm run app:build   # 編譯目前平台的安裝包
npx -y @tauri-apps/cli@^2 android init && npx -y @tauri-apps/cli@^2 android build --apk
npx -y @tauri-apps/cli@^2 ios init     # 僅 macOS
```

CI：`.github/workflows/build-app.yml`（手動觸發或推 `v*` tag）以 matrix
編譯五平台並上傳 artifacts。

### 各平台限制

- **iOS**：安裝到實機/TestFlight 需 Apple 開發者帳號（US$99/年）簽章；
  無帳號時 CI 僅做未簽章編譯驗證，不產出可安裝 IPA（側載工具需每
  7 天重簽）。
- **未簽章警告**：Windows 安裝包未簽章會跳 SmartScreen、macOS 未公證
  會被 Gatekeeper 擋（需右鍵開啟或 `xattr -cr`），Android APK 為
  debug 簽章可直接安裝但非商店版。
- **手機版播放**：Spotify Web Playback SDK 需要 Widevine/PlayReady
  DRM，iOS WKWebView 與 Android WebView 不支援 App 內直接播放；
  手機版定位為「歌詞顯示 + 遙控 Spotify App」，桌面版（WebView2）
  播放支援程度待實機驗證。
- 圖示由 `public/icon-512.png` 產生（`src-tauri/icons/`）；正式發布前
  可用 `npx -y @tauri-apps/cli@^2 icon public/icon-512.png` 重新產生
  全平台圖示（含 Android/iOS）。
- CSP 目前設為 `null`（前端需載入 Spotify SDK 等外部資源），正式發布
  前應評估收緊。

---

## 授權

本專案以 **GNU Affero General Public License v3.0（AGPL-3.0）** 授權，
全文見 [LICENSE](LICENSE)，第三方來源與歸屬見 [NOTICE](NOTICE)。

- 原始碼：https://github.com/CnYeSheng/Spotify-V3
- 本專案包含/移植自 [Folia](https://github.com/chthollyphile/folia-major)
  （AGPL-3.0）的內建歌詞樣式與背景模式，移植檔案清單見 NOTICE。
- 依 AGPL-3.0 第 13 條，透過網路提供本程式服務時，必須向使用者
  提供對應原始碼；網站頁面已附原始碼連結。
- `soloist/` 為改授權前即存在的第三方預建 bundle，不在本專案
  AGPL-3.0 授權範圍內，公開散布前請先確認其原作者條款（見 NOTICE）。

## BYO Client ID（公開使用）

Spotify Personal 方案每個 App 上限 5 位白名單使用者，Business 方案需
已登記公司/商號。公開散布時，每位使用者可自帶 Spotify Developer App
憑證，用自己的額度登入：

1. 到 https://developer.spotify.com/dashboard 建立 App（需 Premium）。
2. Redirect URI 填站方後端的實際值（頁面左下「🔑 自帶 Client ID」
   設定介面會顯示並可複製；即後端 `REDIRECT_URI`，路徑為 `/callback`）。
3. 勾選 Web API；在 User Management 把自己的 Spotify email 加白名單。
4. 在設定介面填 Client ID / Client Secret 儲存，重新登入即可；
   清除後改回站方預設憑證。

安全設計：Secret 存使用者裝置 localStorage，登入時以 POST 送後端
（不進 URL/log），後端以 AES-256-GCM 加密存入 session 供 token
refresh（金鑰由 `BYO_ENCRYPTION_KEY` 或站方 `SPOTIFY_CLIENT_SECRET`
衍生；兩者皆未設時用程序內隨機金鑰，重啟後 BYO 使用者需重新登入）。
未填 BYO 時行為與原本站方憑證完全相同。
