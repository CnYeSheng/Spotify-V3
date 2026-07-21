# Spotify Lyrics Player

一個功能完整的 Spotify 歌詞播放器，支援即時同步歌詞、多供應商歌詞搜尋、跨裝置同步、系統媒體控制，以及獨立歌詞搜尋播放器。

## 功能總覽

### 核心播放功能
- Spotify Web Playback SDK 整合，瀏覽器直接播放音樂
- 完整播放控制：播放/暫停、上一首/下一首、音量、隨機、重複
- 進度條拖曳跳轉
- 播放清單瀏覽與播放
- 設備選擇與切換（Spotify Connect）
- 自動偵測無活躍裝置並激活 Web Player

### 歌詞功能
- **即時同步歌詞**：逐字（word-by-word）、逐行同步
- **多供應商歌詞搜尋**：QQ 音樂、網易雲、酷狗、AMLL DB、LRCLIB、Musixmatch
- **歌詞時間偏移調整**：手動調快/調慢，跨裝置同步
- **歌詞上傳/下載/編輯**：支援 LRC、Enhanced LRC、SRT、ASS 格式
- **歌詞鎖定**：指定供應商優先
- **歌詞緩存**：30 天本地緩存 + 雲端同步
- **Karaoke 模式**：逐字填充效果，像卡拉OK一樣逐字變色
- **雙語顯示**：原文 + 翻譯同時顯示
- **多格式匯出**：LRC、SRT、ASS、純文字
- **歌詞統計**：字數、行數、逐字/同步行數統計
- **自動滾動速度調整**：0.5x ~ 2x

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
- **鍵盤快捷鍵**：空白鍵播放暫停、方向鍵調整偏移/音量、N/P 切歌
- **搜尋歷史**：記錄最近 20 條歌詞搜尋
- **播放歷史時間線**：視覺化顯示最近播放記錄

---

## 鍵盤快捷鍵

| 按鍵 | 功能 |
|------|------|
| `Space` | 播放/暫停 |
| `←` | 歌詞提前 0.5 秒 |
| `→` | 歌詞延後 0.5 秒 |
| `↑` | 音量 +5% |
| `↓` | 音量 -5% |
| `N` | 下一首 |
| `P` | 上一首 |
| `R` | 重置歌詞偏移 |
| `M` | 靜音切換 |
| `F` | 全屏歌詞 |
| `Ctrl+1` | 歌詞提前 1 秒 |
| `Ctrl+2` | 歌詞延後 1 秒 |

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
| `/pre` | 上一首（OBS 用） |
| `/next` | 下一首（OBS 用） |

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

```bash
# 安裝 Vercel CLI
npm i -g vercel

# 部署
vercel
```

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
| `LYRICS_API_URL` | ❌ | 外部歌詞 API URL |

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

## 授權

MIT License
