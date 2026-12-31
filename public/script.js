window.coverProxyUrl = function (imageUrl) {
    if (typeof imageUrl !== 'string' || !imageUrl) return '';
    try {
        const url = new URL(imageUrl, window.location.origin);
        const host = url.hostname.toLowerCase();
        const allowed = new Set([
            'i.scdn.co', 'mosaic.scdn.co', 'image-cdn-ak.spotifycdn.com',
            'image-cdn-fa.spotifycdn.com', 'm.media-amazon.com', 'resources.tidal.com',
            'e-cdns-images.dzcdn.net', 'i1.sndcdn.com'
        ]);
        if (url.protocol !== 'https:' || (!allowed.has(host) && !/^is[1-5]-ssl\.mzstatic\.com$/.test(host))) {
            return imageUrl;
        }
        return `/api/img?url=${encodeURIComponent(url.toString())}`;
    } catch {
        return imageUrl;
    }
};

// ==========================================
// 全域高級毛玻璃對話框系統 (GEMINI.md Compliant)
// ==========================================
window.showGlassAlert = function (message, title = '提示', type = 'info') {
    return new Promise((resolve) => {
        const existing = document.getElementById('global-glass-alert-modal');
        if (existing) existing.remove();

        const iconMap = {
            info: '<svg width="24" height="24" viewBox="0 0 24 24" fill="#1db954"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>',
            success: '<svg width="24" height="24" viewBox="0 0 24 24" fill="#1db954"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>',
            warning: '<svg width="24" height="24" viewBox="0 0 24 24" fill="#ffb74d"><path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z"/></svg>',
            error: '<svg width="24" height="24" viewBox="0 0 24 24" fill="#ff5c5c"><path d="M12 2C6.47 2 2 6.47 2 12s4.47 10 10 10 10-4.47 10-10S17.53 2 12 2zm5 13.59L15.59 17 12 13.41 8.41 17 7 15.59 10.59 12 7 8.41 8.41 7 12 10.59 15.59 7 17 8.41 13.41 12 17 15.59z"/></svg>'
        };

        const escapeStr = (s) => {
            const d = document.createElement('div');
            d.innerText = s ?? '';
            return d.innerHTML;
        };

        const overlay = document.createElement('div');
        overlay.id = 'global-glass-alert-modal';
        overlay.className = 'glass-dialog-overlay';
        overlay.innerHTML = `
            <div class="glass-dialog-card ${type}">
                <div class="glass-dialog-glow"></div>
                <div class="glass-dialog-header">
                    <div class="glass-dialog-icon">${iconMap[type] || iconMap.info}</div>
                    <h3 class="glass-dialog-title">${escapeStr(title)}</h3>
                </div>
                <div class="glass-dialog-body">
                    <p class="glass-dialog-message">${escapeStr(message).replace(/\n/g, '<br>')}</p>
                </div>
                <div class="glass-dialog-footer">
                    <button class="glass-dialog-btn glass-dialog-btn-primary" id="glass-dialog-ok">確定</button>
                </div>
            </div>
        `;

        document.body.appendChild(overlay);
        requestAnimationFrame(() => overlay.classList.add('show'));

        const close = () => {
            overlay.classList.remove('show');
            setTimeout(() => {
                overlay.remove();
                resolve();
            }, 320);
        };

        overlay.querySelector('#glass-dialog-ok').onclick = close;
        overlay.onclick = (e) => {
            if (e.target === overlay) close();
        };
    });
};

window.showGlassConfirm = function (message, title = '確認操作') {
    return new Promise((resolve) => {
        const existing = document.getElementById('global-glass-alert-modal');
        if (existing) existing.remove();

        const escapeStr = (s) => {
            const d = document.createElement('div');
            d.innerText = s ?? '';
            return d.innerHTML;
        };

        const overlay = document.createElement('div');
        overlay.id = 'global-glass-alert-modal';
        overlay.className = 'glass-dialog-overlay';
        overlay.innerHTML = `
            <div class="glass-dialog-card warning">
                <div class="glass-dialog-glow"></div>
                <div class="glass-dialog-header">
                    <div class="glass-dialog-icon">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="#ffb74d"><path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z"/></svg>
                    </div>
                    <h3 class="glass-dialog-title">${escapeStr(title)}</h3>
                </div>
                <div class="glass-dialog-body">
                    <p class="glass-dialog-message">${escapeStr(message).replace(/\n/g, '<br>')}</p>
                </div>
                <div class="glass-dialog-footer">
                    <button class="glass-dialog-btn glass-dialog-btn-secondary" id="glass-dialog-cancel">取消</button>
                    <button class="glass-dialog-btn glass-dialog-btn-danger" id="glass-dialog-confirm">確認</button>
                </div>
            </div>
        `;

        document.body.appendChild(overlay);
        requestAnimationFrame(() => overlay.classList.add('show'));

        const close = (result) => {
            overlay.classList.remove('show');
            setTimeout(() => {
                overlay.remove();
                resolve(result);
            }, 320);
        };

        overlay.querySelector('#glass-dialog-cancel').onclick = () => close(false);
        overlay.querySelector('#glass-dialog-confirm').onclick = () => close(true);
        overlay.onclick = (e) => {
            if (e.target === overlay) close(false);
        };
    });
};

// 代理原生 alert 與 confirm
window.alert = function (msg) {
    if (typeof msg !== 'string') msg = String(msg || '');
    const isError = msg.includes('失敗') || msg.includes('錯誤') || msg.includes('Error');
    const isSuccess = msg.includes('成功') || msg.includes('完成');
    const type = isError ? 'error' : (isSuccess ? 'success' : 'info');
    const title = isError ? '操作失敗' : (isSuccess ? '提示' : '系統訊息');
    window.showGlassAlert(msg, title, type);
};


// public/script.js
class SpotifyLyricsPlayer {
    constructor() {
        // 日誌輔助函數 - 必須放在最前面
        // 效能優化：舊版每次呼叫都要 new Date() -> toLocaleString() -> 再 new Date() 解析字串，
        // 這種「格式化再解析」的寫法成本很高，而 log() 在輪詢等高頻路徑下每秒會被呼叫多次。
        // 改用單一個快取的 Intl.DateTimeFormat 實例，直接用 formatToParts 取值，避免重複建構格式化器與重複解析。
        this._taipeiTimeFormatter = new Intl.DateTimeFormat('en-US', {
            timeZone: 'Asia/Taipei',
            year: 'numeric', month: '2-digit', day: '2-digit',
            hour: '2-digit', minute: '2-digit', second: '2-digit',
            hour12: false
        });

        // 除錯開關：高頻的輪詢/狀態檢查日誌預設關閉，避免大量字串組裝與 console I/O 拖慢主執行緒。
        // 需要除錯時可在 console 執行 `window.player.verboseLogging = true` 開啟。
        this.verboseLogging = false;

        this.log = (message, type = 'info') => {
            if (!this.verboseLogging) return;
            const parts = this._taipeiTimeFormatter.formatToParts(new Date());
            const p = {};
            for (const { type: t, value } of parts) p[t] = value;
            const timestamp = `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}:${p.second}`;
            console.debug(`[${timestamp}] ${message}`);
        };

        // 高頻/低價值日誌（例如每次輪詢檢查的狀態）改用這個，預設不輸出，
        // 需要時才由 this.verboseLogging 開啟，避免影響一般使用時的效能。
        this.debugLog = (message) => {
            if (this.verboseLogging) this.log(message);
        };

        this.currentTrack = null;
        this.isSoloistActive = false;
        this.soloistPollTimer = null;
        this.lyrics = [];
        this.lyricsType = 'plain';
        this.currentLyricIndex = 0;
        this._lastScrolledIndex = -1; // 追蹤上次滾動的歌詞索引，防止重複滾動
        this._scrollTimeout = null; // 滾動防抖定時器
        this.autoScroll = true;
        // 歌詞動畫（逐字填色＋彈簧滾動＋遠近模糊）狀態
        this._lyricLineCache = null; // [{el, words:[{el,time,duration,state,bucket}]}]
        this._highlightedIndex = -999; // 上次實際套用樣式的行索引
        this._appliedStyleRange = null; // 已套距離樣式的行範圍 {from,to}
        this._lyricAnimParams = null;
        this._lyricAnimParamsKey = '';
        this._springScroll = null; // {container, x, v, target, rafId, lastTs}
        this._manualScrollUntil = 0; // 手動滾動後暫停自動滾動的截止時間
        this._expectedScrollTop = null; // 程式自己設定的 scrollTop，用來分辨手動滾動
        this._lyricFxInitialized = false;
        // 舞台歌詞樣式狀態（lyric-styles.js 純邏輯 + 本檔 DOM 渲染）
        this._lyricStyleSettings = null; // {styleId, intensity, transparentBackdrop, fullscreenStage, lastStageStyleId}
        this._lyricStyleInitialized = false;
        this._stageSections = [];
        this._stageState = { key: '', index: -999, sectionIndex: -999, words: [], chars: [], charRevealed: -1, lineBucket: -1, hanabiBucket: -1, interlude: null, clockKey: '', interactBucket: -1, interactWord: -999, lastPulseAt: 0, pulseParity: 0 };
        this._stageLastTime = 0;
        this._stageReducedMotion = false;
        this._stageClockTimer = null; // 舞台自驅時鐘（不依賴進度 rAF 迴圈）
        this._stageCoverUrl = null; // 全螢幕封面背景目前 URL（換歌才交叉淡化）
        this._stageCoverLayer = -1; // 目前顯示的封面層索引（雙層交替）
        // 背景類型狀態（background-modes.js 純邏輯 + background-layer.js 渲染；
        // 與主題/歌詞樣式分開切換，localStorage 持久化）
        this._backgroundSettings = null;
        this._backgroundLayer = null;
        this._backgroundPanel = null;
        // 視覺預設狀態（visual-presets.js 純邏輯 + visual-layer.js 渲染；
        // 可疊加視覺層，與主題/歌詞樣式/背景類型分開切換，localStorage 持久化）
        this._visualSettings = null;
        this._visualLayer = null;
        this._visualPanel = null;
        // 舞台 Canvas 粒子引擎狀態（花火＋第八批代碼雨/靜雪/餘燼/粒子歌詞
        // 共用同一張畫布與同一條 rAF，mode 記錄目前是哪種樣式在跑；
        // 其餘樣式完全不跑 rAF）
        this._stageFx = { canvas: null, ctx: null, rafId: 0, particles: [], lastTs: 0, width: 0, height: 0, dpr: 1, mode: '' };
        // Folium 模組宿主（folium-host.js）：已接通模組在全螢幕舞台
        // 由模組本體 client.mjs 渲染；嵌入列表維持既有列表行為。
        this._foliumHost = null;
        this._foliumModActive = false; // 模組已掛載或載入中（原生舞台讓位）
        this._foliumModUnavailable = {}; // modId -> true（尚未 vendor/載入失敗，本次工作階段退回原生舞台）
        this._foliumLyricsKey = '';
        this.fontSize = 'medium';
        this.updateInterval = null;
        this.lyricsUpdateTimeout = null;
        this.animationFrameId = null;
        this.progressClockTimer = null;
        this.sessionId = null;
        this.nextTrackPreviewTimeout = null;
        this.currentLyricsTrackId = null;
        this.isLoadingLyrics = false;
        this.isLyricsOverridden = false;
        this.lastExtractedImageUrl = null;
        this.lastLyricsRequest = null; // 記錄最後一次歌詞請求
        this.lyricsLoadTimeout = null; // 歌詞載入超時控制

        // 添加 API 速率限制控制
        this.isCheckingTrack = false;
        this.lastCheckTime = 0;
        this.baseCheckInterval = 15000; // 每 15 秒向伺服器校正一次播放進度
        this.currentCheckInterval = 15000;
        this.retryCount = 0;
        this.maxRetries = 3;
        this.backoffDelay = 5000; // 增加退避延遲到5秒

        // Spotify timestamp sync for accurate timing
        this.spotifyProgress = 0;
        this.spotifyTimestamp = 0;
        // Calibrated against the midpoint of current-track requests so every
        // client can account for time elapsed since the server sampled playback.
        this._serverClockOffsetMs = null;

        // 速率限制狀態
        this.isRateLimited = false;
        this.retryAfterUntil = 0;
        this.rateLimitCount = 0;

        // 動態輪詢控制
        this.isNearTrackEnd = false;
        this.lastUserAction = 0;

        // Token 刷新控制
        this.tokenRefreshInterval = null;
        this.lastTokenRefresh = 0;
        this.isHandlingAuthError = false; // 防止重複處理認證錯誤
        this.tokenExpiryTime = null; // Token 過期時間
        this.consecutiveAuthErrors = 0; // 連續認證錯誤次數
        this.maxConsecutiveAuthErrors = 3; // 最大連續認證錯誤次數
        this.isRefreshing = false; // 防止重複刷新頁面
        this.lastRefreshTime = 0; // 上次刷新時間

        // 自動登入控制
        this.autoLoginInterval = null;
        this.autoLoginEnabled = true;

        // 增強的 Session 管理器
        this.sessionManager = null;

        // Web Playback SDK
        this.webPlayerDeviceId = null;
        this.isWebPlayerActive = false;
        this._sdkTimeSource = false; // SDK 為時間源時為 true，API 輪詢不覆蓋進度

        // Podcast 檢測相關
        this.currentContentType = 'music'; // 'music' 或 'podcast'

        // 歌詞時間偏移控制
        this.lyricsTimeOffset = 0; // 毫秒，正數代表歌詞提前顯示，負數代表歌詞延後顯示
        this.lastLocalOffsetChangeTime = 0; // 🔧 用於避免輪詢用舊值蓋掉剛調整的偏移量，造成歌詞亂跳
        this.localOffsetOverride = false; // 本地手動調整過偏移，輪詢不覆蓋

        // 歌詞緩存控制
        this.lyricsCache = new Map(); // 內存中的歌詞緩存
        this.authChannel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('spotify_auth') : null;
        if (this.authChannel) {
            this.authChannel.onmessage = (ev) => {
                const d = ev.data || {};
                if (d.type === 'session-update' && d.sessionId && d.sessionId !== this.sessionId) {
                    this.sessionId = d.sessionId;
                    localStorage.setItem('spotify_session_id', this.sessionId);
                    this.log(`🔄 接收分頁會話: ${this.sessionId.substring(0, 8)}...`);
                }
            };
        }
        this.lyricsCacheExpiry = 24 * 60 * 60 * 1000; // 24小時過期時間

        // 歌詞時間調整保存控制
        this.lyricsTimeAdjustments = new Map(); // 保存歌詞時間調整
        this.savedLyrics = new Map(); // 保存的歌詞 (優先載入)
        this.initSavedLyricsAndAdjustments(); // 初始化保存的歌詞和時間調整

        // 手機頁面切換控制
        this.isMobile = window.innerWidth <= 767;
        this.currentMobilePage = 'info'; // 'info' 或 'lyrics'

        // 自動登入延遲控制
        this.autoLoginDelay = 2000; // 2秒延遲後自動登入
        this.autoLoginAttempted = false; // 防止重複自動登入

        // 下一首歌曲預覽控制
        this.nextSongPreviewTimeout = null; // 下一首歌曲預覽定時器
        this.isNextSongPreviewShown = false; // 下一首歌曲預覽是否顯示
        this.nextSongPreviewMode = localStorage.getItem('nextSongPreviewMode') || '10'; // '10', '20', '30', 'always', 'never'
        this.nextSongData = null; // 下一首歌曲數據

        // 下一首歌詞預加載相關
        this.nextSongLyrics = null; // 預加載的下一首歌詞
        this.nextSongLyricsType = null; // 下一首歌詞類型
        this.isPreloadingNextLyrics = false; // 是否正在預加載下一首歌詞
        this.nextLyricsPreloadTimeout = null; // 預加載定時器
        this.lastPreloadedTrackId = null; // 上次預加載的歌曲 ID
        this.lyricsSearchFailedFor = new Set(); // 記錄加載失敗的歌曲



        // 检测运行环境
        this.isVercel = window.location.hostname.includes('vercel.app');
        this.isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' || window.location.hostname.includes('cyss.us.eu.org');
        this.isLiveWmcc = window.location.hostname.includes('live.wmcc.jp.eu.org');


        // 设置 API 基础路径
        if (this.isLocal) {
            this.apiBase = ''; // 本地开发环境
        } else if (this.isVercel) {
            this.apiBase = '/api'; // Vercel 环境
        } else if (this.isLiveWmcc) {
            this.apiBase = ''; // live.wmcc.jp.eu.org 环境，使用相对路径
        } else {
            this.apiBase = ''; // 其他环境，使用相对路径
        }

        // 调试信息
        this.log('🌐 环境检测: ' + JSON.stringify({
            hostname: window.location.hostname,
            isLocal: this.isLocal,
            isVercel: this.isVercel,
            isLiveWmcc: this.isLiveWmcc,
            apiBase: this.apiBase,
            fullApiUrl: window.location.origin + this.apiBase,
            playEndpoint: window.location.origin + this.apiBase + '/api/play'
        }));

        this.initializeElements();
        this.bindEvents();
        this.handleAuthCallback();
        this.checkAuthStatus();
        this.startAutoLoginTimer();

        // 初始化系統媒體傳輸控制
        this.setupMediaSession();

        // 初始化偏移顯示
        this.updateOffsetDisplay();

        // 初始化手機布局
        this.updateMobileLayout();

        // 設置全局播放器引用供手機控制使用
        window.player = this;

        // 设置全局动态背景引用
        // 动态背景系统已移除

        // 頁面載入完成後安排自動登入 - 增加延迟确保DOM就绪
        setTimeout(() => {
            this.scheduleAutoLogin();
        }, 1000);

        // 启动定期的静默session检查（每3分钟，更频繁）
        this.startPeriodicSessionCheck();

        // 初始化歌詞緩存
        this.initLyricsCache();

        // 初始化控制頻道
        this.controlChannel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('spotify_control') : null;
        if (this.controlChannel) {
            this.controlChannel.onmessage = (ev) => {
                const d = ev.data || {};
                this.log(`📩 收到控制指令: ${d.type || 'unknown'}`);
                if (d.type === 'control-sync') {
                    const isReset = d.lyricsOffset !== undefined && d.manualLyrics !== undefined;

                    if (isReset) {
                        this.log(`🔄 接收重置設定（來自其他分頁）`);
                        this.lyricsTimeOffset = d.lyricsOffset || 0;
                        this.localOffsetOverride = false;
                        this.lastLocalOffsetChangeTime = Date.now();
                        this.updateOffsetDisplay();
                        if (this.currentTrack && this.lyrics.length > 0) {
                            this.updateLyricsHighlight(this.getCurrentProgress() + this.lyricsTimeOffset);
                        }
                        this.checkCurrentTrackWithRateLimit();
                        this.showRemoteControlToast('其他分頁已重置所有歌詞設定');
                    } else {
                        if (d.lyricsOffset !== undefined) {
                            this.log(`🔄 接收控制偏移: ${d.lyricsOffset}ms`);
                            this.lyricsTimeOffset = d.lyricsOffset;
                            // 🔧 修正：來自 control 面板的偏移也算本地操作，阻止 loadLyrics() 用舊值覆蓋
                            this.localOffsetOverride = true;
                            this.lastLocalOffsetChangeTime = Date.now();
                            this.updateOffsetDisplay();
                            if (this.currentTrack && this.lyrics.length > 0) {
                                this.updateLyricsHighlight(this.getCurrentProgress() + this.lyricsTimeOffset);
                            }
                            this.showRemoteControlToast(this.formatOffsetToastMessage(d.lyricsOffset));
                        }
                        if (d.manualLyrics !== undefined) {
                            this.log(`🔄 接收手動歌詞更新`);
                            // 🔧 修正：直接套用內含的完整歌詞內容，不要繞去重新輪詢
                            if (typeof this.fetchManualLyricsFromServer === 'function') {
                                this.fetchManualLyricsFromServer(d.manualLyrics);
                            } else {
                                this.checkCurrentTrackWithRateLimit();
                            }
                            this.showRemoteControlToast(this.formatManualLyricsToastMessage(d.manualLyrics));
                        }
                    }
                } else if (d.type === 'seek-sync' && d.position_ms !== undefined) {
                    // 🔧 修正：原本這幾個分支被誤放在 control-sync 判斷式裡面，
                    // d.type 不可能同時是 'control-sync' 又是 'seek-sync'，導致這裡永遠執行不到
                    this.log(`🔄 接收跳轉請求: ${d.position_ms}ms`);
                    if (this.currentTrack) {
                        this.currentTrack.progress = d.position_ms;
                        this.currentTrack.lastUpdated = Date.now();
                        this.lastCheckTime = d.timestamp || Date.now();
                        this.updateLyricsHighlight(d.position_ms + this.lyricsTimeOffset);
                        this.updateProgress();
                    }
                } else if (d.type === 'playback-sync' && d.isPlaying !== undefined) {
                    this.log(`🔄 接收播放狀態更新: ${d.isPlaying ? '播放' : '暫停'}`);
                    if (this.currentTrack) {
                        this.currentTrack.isPlaying = d.isPlaying;
                        if (d.lastProgress !== undefined) this.currentTrack.progress = d.lastProgress;
                        this.currentTrack.lastUpdated = Date.now();
                        this.lastCheckTime = d.timestamp || Date.now();
                        this.updateProgress();
                    }
                } else if (d.type === 'lyrics-sync' && d.lyrics) {
                    this.log(`🔄 接收歌詞數據同步: ${d.lyrics.length} 行`);
                    if (this.currentTrack && d.trackId === this.currentTrack.id) {
                        this.lyrics = d.lyrics;
                        this.lyricsType = d.lyricsType || 'plain';
                        this.currentLyricIndex = 0;
                        this.isLyricsOverridden = true;
                        // 立即更新顯示
                        this.displayLyrics();
                        this.updateLyricsHighlight(this.getCurrentProgress() + this.lyricsTimeOffset);
                    }
                }
            };
        }

        // Web Playback SDK 事件監聽
        window.addEventListener('spotify-web-player-ready', (e) => {
            this.webPlayerDeviceId = e.detail.deviceId;
            // SDK 就緒只代表此瀏覽器可用，不代表 Spotify 已把播放權轉到它。
            this.isWebPlayerActive = false;
            this.log(`🎵 Web Playback SDK 就緒: ${e.detail.deviceId}`);

            // 還原上次的音量到 Web Player
            const savedVol = localStorage.getItem('spotify_player_volume');
            if (savedVol !== null) {
                const vol = parseInt(savedVol);
                if (!isNaN(vol) && vol >= 0 && vol <= 100) {
                    window.spotifyWebPlayer.setVolume(vol);
                }
            }

            // 自動檢查：如果沒有活躍裝置，自動將此瀏覽器設為播放裝置
            this._autoActivateIfNoDevice();
        });

        window.addEventListener('spotify-web-player-state', (e) => {
            const state = e.detail;
            // Spotify 只會把本機 SDK 的 state 送到目前接手播放的裝置。
            this.isWebPlayerActive = true;
            if (this.currentTrack) {
                this.currentTrack.isPlaying = !state.paused;
                this.currentTrack.duration = state.duration;
                // 🔧 修正：不覆蓋 progress/lastUpdated，時間由 API 輪詢提供
                // SDK 的 state.position 有 WebSocket 延遲，不如 API 即時查詢準確
                this._sdkTimeSource = true;
                this.updatePlayButtonState(!state.paused);
                this.updateProgress();
            }
        });

        // 初始化自動同步功能
        this.initAutoSync();

        // 即時統計初始化
        this.initLiveStats();

        // 初始化增強 Session 管理器
        this.initSessionManager();

        // 初始化同步控制按鈕
        this.initSyncControls();

        // 在初始化完成後，立即從雲端同步數據以確保一致性
        setTimeout(() => {
            if (this.sessionId) {
                this.syncWithCloudOnLoad();
                // Connect SSE for real-time cross-device sync
                this.connectSSEForSync();
            }
        }, 2000); // 延遲2秒以確保其他初始化完成
    }

    // Connect SSE for real-time cross-device settings sync
    connectSSEForSync() {
        if (!this.sessionId) return;

        // 🔧 修正：原本這裡完全依賴 window.spotifyManager，但 index.html
        // 根本沒有載入定義它的 spotify-player-manager.js（只有 control.html、
        // lyrics.html 等疊加頁面才有載入），所以 window.spotifyManager 在主頁面
        // 永遠是 undefined，這個函式一開始就 return 了——主頁面從來沒有真正
        // 建立過 SSE 連線！這就是「control 改了、index 沒更新」的根本原因，
        // 之前只能靠輪詢自然抓到變更，速度慢很多。這裡改成主頁面自己直接
        // 建立 EventSource 連線，不再依賴那個不存在的物件。
        if (this._sseSource) {
            try { this._sseSource.close(); } catch (e) { /* 忽略 */ }
        }

        try {
            const url = `/api/events?sessionId=${encodeURIComponent(this.sessionId)}`;
            const source = new EventSource(url);
            this._sseSource = source;

            source.onopen = () => {
                this.log('📡 SSE 連線已建立');
            };

            source.onmessage = (ev) => {
                try {
                    const data = JSON.parse(ev.data);
                    if (data.type === 'settings-changed') {
                        this.log(`📡 SSE: 設定已變更 (v${data.version})，延遲同步...`);
                        // 延遲 1 秒再同步，避免多裝置同時收到事件造成 429
                        if (this._sseSyncTimeout) clearTimeout(this._sseSyncTimeout);
                        this._sseSyncTimeout = setTimeout(() => {
                            if (!this.isRateLimited) {
                                this.checkCurrentTrack();
                            }
                        }, 1000 + Math.random() * 1000); // 1~2 秒隨機延遲
                    } else if (data.type === 'sync-event') {
                        this.log(`📡 SSE: 收到即時同步事件:`, data.event);
                        this.applySyncEvent(data.event);
                    }
                } catch (e) {
                    this.log(`❌ SSE 訊息解析失敗: ${e.message}`);
                }
            };

            source.onerror = () => {
                this.log('⚠️ SSE 連線中斷，嘗試手動重連...');
                // QUIC 協議錯誤時瀏覽器自動重連可能失敗，手動關閉後延遲重建
                try { source.close(); } catch (e) { /* 忽略 */ }
                if (this._sseReconnectTimer) clearTimeout(this._sseReconnectTimer);
                this._sseReconnectTimer = setTimeout(() => {
                    if (this.sessionId) {
                        this.log('🔄 SSE 手動重連中...');
                        this.connectSSEForSync();
                    }
                }, 3000 + Math.random() * 2000); // 3~5 秒隨機延遲避免重連風暴
            };

            this.log('📡 SSE 連接已啟動');
        } catch (e) {
            this.log(`❌ 無法建立 SSE 連線: ${e.message}`);
        }
    }

    getCurrentProgress() {
        if (!this.currentTrack) return 0;
        if (this.currentTrack.isPlaying && this.currentTrack.lastUpdated) {
            const elapsed = (Date.now() - this.currentTrack.lastUpdated) + this.currentTrack.progress;
            return Math.min(this.currentTrack.duration, elapsed);
        }
        return this.currentTrack.progress || 0;
    }

    applySyncEvent(d) {
        if (!d) return;

        if (d.type === 'control-sync') {
            const isFromOtherDevice = d.senderSessionId && this.sessionId && d.senderSessionId !== this.sessionId;
            const isReset = d.lyricsOffset !== undefined && d.manualLyrics !== undefined;

            if (isReset) {
                this.log(`🔄 應用重置設定（來自其他裝置的控制指令）`);
                this.lyricsTimeOffset = d.lyricsOffset || 0;
                this.localOffsetOverride = false;
                this.lastLocalOffsetChangeTime = Date.now();
                this.updateOffsetDisplay();
                if (this.currentTrack && this.lyrics.length > 0) {
                    this.updateLyricsHighlight(this.getCurrentProgress() + this.lyricsTimeOffset);
                }
                this.checkCurrentTrack();
                if (isFromOtherDevice) this.showRemoteControlToast('其他裝置已重置所有歌詞設定');
            } else {
                if (d.lyricsOffset !== undefined) {
                    this.log(`🔄 應用控制偏移: ${d.lyricsOffset}ms`);
                    // 如果是來自其他裝置的偏移更新，強制覆蓋本地偏移
                    this.lyricsTimeOffset = d.lyricsOffset;
                    if (isFromOtherDevice) this.localOffsetOverride = false;
                    this.lastLocalOffsetChangeTime = Date.now();
                    this.updateOffsetDisplay();
                    if (this.currentTrack && this.lyrics.length > 0) {
                        this.updateLyricsHighlight(this.getCurrentProgress() + this.lyricsTimeOffset);
                    }
                    if (isFromOtherDevice) this.showRemoteControlToast(this.formatOffsetToastMessage(d.lyricsOffset));
                }
                if (d.manualLyrics !== undefined) {
                    this.log(`🔄 應用手動歌詞更新`);

                    // 🔧 修復：加入操作狀態保護。如果用戶正在點擊 UI，暫時阻塞來自遠端的同步更新。
                    if (this.isInteracting) {
                        this.log(`⏳ 遠端歌詞更新被暫緩（用戶正在操作）`);
                        return;
                    }

                    const isSameId = this.overriddenLyricsSource && d.manualLyrics && this.overriddenLyricsSource.id === d.manualLyrics.id;
                    const isNewTimestamp = !this.overriddenLyricsSource || !d.manualLyrics.updatedAt || (d.manualLyrics.updatedAt > this.overriddenLyricsSource.updatedAt);
                    const alreadyApplied = isSameId && !isNewTimestamp;

                    if (!alreadyApplied) {
                        // 🔧 修復：優化數據判斷。如果數據已經包含 words（即為 synced 類型），直接套用。
                        const hasFullContent = d.manualLyrics.lyrics && (d.manualLyrics.lyricsType === 'synced' || Array.isArray(d.manualLyrics.lyrics));

                        if (hasFullContent) {
                            // 直接套用，不發起額外請求
                            this.applyLyricsData(d.manualLyrics);
                            this.log(`✅ 直接套用雲端發送的完整歌詞數據`);
                        } else if (typeof this.fetchManualLyricsFromServer === 'function') {
                            // 僅在數據不完整時才發起請求
                            this.fetchManualLyricsFromServer(d.manualLyrics);
                        } else {
                            this.checkCurrentTrack();
                        }
                    }
                    if (isFromOtherDevice && !alreadyApplied) this.showRemoteControlToast(this.formatManualLyricsToastMessage(d.manualLyrics));
                }
            }
        }
        if (d.type === 'seek-sync' && d.position_ms !== undefined) {
            this.log(`🔄 應用跳轉請求: ${d.position_ms}ms`);
            if (this.currentTrack) {
                this.currentTrack.progress = d.position_ms;
                this.currentTrack.lastUpdated = Date.now();
                this.lastCheckTime = d.timestamp || Date.now();
                this.updateLyricsHighlight(d.position_ms + this.lyricsTimeOffset);
                this.updateProgress();
            }
        }
        if ((d.type === 'playback-sync' || d.type === 'playback-time-sync') && (d.isPlaying !== undefined || d.progress !== undefined)) {
            this.log(`🔄 應用播放同步: ${d.isPlaying !== undefined ? (d.isPlaying ? '播放' : '暫停') : ''} 進度: ${d.progress || d.lastProgress || 0}ms`);
            if (d.type === 'playback-time-sync' && d.trackId &&
                this.currentTrack && d.trackId !== this.currentTrack.id) {
                // Time events can arrive before this client has polled the new
                // track metadata. Refresh immediately so every device changes song together.
                this.lastCheckTime = 0;
                this.checkCurrentTrackWithRateLimit();
                return;
            }
            if (this.currentTrack) {
                if (d.isPlaying !== undefined) this.currentTrack.isPlaying = d.isPlaying;
                let syncedProgress = d.progress !== undefined ? Number(d.progress) : Number(d.lastProgress);
                if (d.type === 'playback-time-sync' && this._serverClockOffsetMs !== null &&
                    Number.isFinite(Number(d.timestamp)) && this.currentTrack.isPlaying &&
                    Number.isFinite(syncedProgress)) {
                    syncedProgress += Math.max(0, Math.min(5000,
                        Date.now() + this._serverClockOffsetMs - Number(d.timestamp)));
                }
                // seek 守衛（同 processTrackData）：其他裝置輪詢廣播的
                // 舊進度不能把剛點選的位置拉回去。
                if (Number.isFinite(syncedProgress) && this._pendingSeek &&
                    this._pendingSeek.trackId === this.currentTrack.id &&
                    window.PlaybackLogic && typeof window.PlaybackLogic.seekGuardDecision === 'function') {
                    const guard = window.PlaybackLogic.seekGuardDecision({
                        nowMs: Date.now(),
                        seekStartedAtMs: this._pendingSeek.startedAtMs,
                        targetMs: this._pendingSeek.targetMs,
                        wasPlaying: this._pendingSeek.wasPlaying,
                        sampleProgressMs: syncedProgress
                    });
                    if (guard.confirmed) {
                        this._pendingSeek = null;
                    } else if (guard.ignoreSample) {
                        syncedProgress = guard.expectedMs;
                    } else if (Date.now() - this._pendingSeek.startedAtMs > 6000) {
                        this._pendingSeek = null;
                    }
                }
                if (Number.isFinite(syncedProgress)) this.currentTrack.progress = syncedProgress;
                this.currentTrack.lastUpdated = Date.now();
                this.lastCheckTime = d.timestamp || Date.now();
                this.updateLyricsHighlight(this.getCurrentProgress() + this.lyricsTimeOffset);
                this.updateProgress();
            }
        }
        if (d.type === 'lyrics-sync' && d.lyrics) {
            this.log(`🔄 應用歌詞數據同步: ${d.lyrics.length} 行`);
            if (this.currentTrack && d.trackId === this.currentTrack.id) {
                this.lyrics = d.lyrics;
                this.lyricsType = d.lyricsType || 'plain';
                this.currentLyricIndex = 0;
                this.isLyricsOverridden = true;
                this.displayLyrics();
                this.updateLyricsHighlight(this.getCurrentProgress() + this.lyricsTimeOffset);
            }
        }
        if (d.type === 'raw-lyrics-sync' && d.lyrics) {
            this.log(`🔄 應用原始歌詞數據同步`);
            if (this.currentTrack && d.trackId === this.currentTrack.id) {
                let parsedLyrics = null;
                let parsedType = d.lyricsType || 'plain';

                // 歌詞可能是數組（已解析）或 LRC 文本（需解析）
                if (Array.isArray(d.lyrics) && d.lyrics.length > 0) {
                    parsedLyrics = d.lyrics;
                } else if (typeof d.lyrics === 'string') {
                    const parsed = this.parseLrcFormat(d.lyrics);
                    if (parsed && parsed.lyrics) {
                        parsedLyrics = parsed.lyrics;
                        parsedType = d.lyricsType || (parsed.isLrc ? 'synced' : 'plain');
                    }
                }

                if (parsedLyrics && parsedLyrics.length > 0) {
                    this.lyrics = parsedLyrics;
                    this.lyricsType = parsedType;
                    this.currentLyricIndex = 0;
                    this.isLyricsOverridden = true;
                    this.overriddenLyricsSource = d.source || 'manual';
                    this.currentLyricsTrackId = this.currentTrack.id;
                    this.displayLyrics();
                    this.updateLyricsHighlight(this.getCurrentProgress() + this.lyricsTimeOffset);
                    this.log(`✅ 歌詞同步完成: ${parsedLyrics.length} 行`);
                }
            }
        }
        if (d.type === 'force-refresh-sync') {
            this.log(`🔄 應用強制刷新請求`);
            this.checkCurrentTrack();
        }
    }

    // 在加載時從雲端同步數據以確保跨瀏覽器一致性
    async syncWithCloudOnLoad() {
        try {
            this.log('🔄 應用程序加載時同步雲端數據...');

            // 從雲端獲取最新數據
            const downloadResponse = await fetch('/api/kv/get-all-lyrics', {
                headers: { 'X-Session-Id': this.sessionId }
            });

            if (downloadResponse.ok) {
                const data = await downloadResponse.json();
                if (data.success && Array.isArray(data.lyrics)) {
                    // 從 localStorage 獲取當前本地數據
                    const currentLocalLyrics = JSON.parse(localStorage.getItem('user_custom_lyrics') || '{}');
                    let localLyricsUpdated = false;

                    this.log(`📥 開始從雲端同步 ${data.lyrics.length} 條歌詞...`);

                    for (const lyricData of data.lyrics) {
                        // 驗證數據完整性
                        if (!lyricData.trackInfo || !lyricData.trackInfo.id) {
                            this.log(`⚠️ 跳過無效雲端歌詞數據: 缺少 trackInfo 或 trackInfo.id`);
                            continue;
                        }

                        const cacheKey = this.generateTrackCacheKey(lyricData.trackInfo);

                        // 檢查是否本地已經有這個歌詞（比較時間戳來判斷哪個更新）
                        const localLyric = currentLocalLyrics[cacheKey];
                        const cloudTimestamp = lyricData.lastModified || lyricData.updatedAt || lyricData.lastUsed || Date.now();
                        const localTimestamp = localLyric?.lastUsed || 0;

                        // 如果雲端數據更新，或者本地沒有此歌詞，則下載
                        if (!localLyric || cloudTimestamp > localTimestamp) {
                            // 添加到內存中的 savedLyrics
                            this.savedLyrics.set(cacheKey, lyricData);

                            // 同時添加到 localStorage（更新時間戳）
                            currentLocalLyrics[cacheKey] = {
                                trackInfo: lyricData.trackInfo,
                                lyrics: lyricData.lyricsContent || lyricData.lyrics,
                                lyricsType: lyricData.lyricsType || 'synced',
                                source: lyricData.source || { source: 'cloud' },
                                lastUsed: Date.now()
                            };
                            localLyricsUpdated = true;
                        }
                    }

                    // 如果本地數據有更新，保存到 localStorage
                    if (localLyricsUpdated) {
                        localStorage.setItem('user_custom_lyrics', JSON.stringify(currentLocalLyrics));
                        this.log(`📥 已從雲端同步 ${Object.keys(currentLocalLyrics).length} 條歌詞到本地`);

                        // 更新本地歌詞計數顯示
                        if (typeof this.updateSyncStatus === 'function') {
                            this.updateSyncStatus();
                        }
                    } else {
                        this.log(`✅ 本地歌詞已是最新，無需更新`);
                    }
                } else {
                    this.log(`⚠️ 雲端返回空數據或格式錯誤`);
                }
            } else {
                this.log(`⚠️ 無法從雲端獲取歌詞數據: ${downloadResponse.status}`);
            }

            this.log('✅ 雲端數據同步完成');
        } catch (error) {
            this.log(`❌ 雲端數據同步失敗: ${error.message}`);
        }
    }

    // 初始化歌詞緩存
    initLyricsCache() {
        try {
            const cached = localStorage.getItem('lyrics_cache');
            if (cached) {
                const cacheData = JSON.parse(cached);
                // 清理過期的緩存項目
                const now = Date.now();
                for (const [key, value] of Object.entries(cacheData)) {
                    if (now - value.timestamp < this.lyricsCacheExpiry) {
                        this.lyricsCache.set(key, value);
                    }
                }
                this.log(`📚 已載入 ${this.lyricsCache.size} 個緩存的歌詞`);
            }
        } catch (error) {
            this.log(`❌ 載入歌詞緩存失敗: ${error.message}`);
            localStorage.removeItem('lyrics_cache');
        }
    }

    // 初始化自動同步功能
    initAutoSync() {
        // 從 localStorage 讀取同步間隔設定，預設為 5 分鐘
        this.autoSyncInterval = parseInt(localStorage.getItem('auto_sync_interval')) || 300000; // 5分鐘

        // ✨ 核心修復：正確讀取布爾值，確保狀態持久化
        const storedEnabled = localStorage.getItem('auto_sync_enabled');
        this.autoSyncEnabled = storedEnabled === null ? true : storedEnabled === 'true';
        this.lastSyncTime = parseInt(localStorage.getItem('last_sync_time')) || 0;

        this.log(`🔄 自動同步設定 - 間隔: ${this.autoSyncInterval / 1000}秒, 啟用: ${this.autoSyncEnabled}`);

        // ✨ 核心修復：同步 UI 狀態
        const toggleBtn = document.getElementById('auto-sync-toggle');
        if (toggleBtn) {
            toggleBtn.checked = this.autoSyncEnabled;
        }

        if (this.autoSyncEnabled) {
            this.startAutoSync();
        }
    }

    // 初始化增強 Session 管理器
    initSessionManager() {
        try {
            if (typeof EnhancedSessionManager !== 'undefined') {
                this.sessionManager = new EnhancedSessionManager(this);
                this.log('✅ 增強 Session 管理器已啟動');
            } else {
                this.log('⚠️ EnhancedSessionManager 未載入，使用基礎 session 管理');
            }
        } catch (error) {
            this.log(`❌ 初始化 Session 管理器失敗: ${error.message}`);
        }
    }

    // 開始自動同步
    startAutoSync() {
        if (this.autoSyncTimer) {
            clearInterval(this.autoSyncTimer);
        }

        // 立即執行一次同步
        setTimeout(() => this.performAutoSync(), 3000); // 延遲3秒避免初始化衝突

        // 設定定期同步
        this.autoSyncTimer = setInterval(() => {
            this.performAutoSync();
        }, this.autoSyncInterval);

        this.log(`✅ 自動同步已啟動，間隔: ${this.autoSyncInterval / 1000}秒`);
    }

    // 停止自動同步
    stopAutoSync() {
        if (this.autoSyncTimer) {
            clearInterval(this.autoSyncTimer);
            this.autoSyncTimer = null;
        }
        this.log('⏹️ 自動同步已停止');
    }

    // 執行自動同步
    async performAutoSync() {
        if (!this.sessionId || !this.autoSyncEnabled) {
            this.log('⏭️ 跳過自動同步 - 無session或已停用');
            return;
        }

        this.log('🔄 開始自動背景同步...');

        try {
            // 使用新的一鍵同步功能 (靜默背景執行)
            if (typeof this.syncAndMergeAllData === 'function') {
                await this.syncAndMergeAllData(true);
            } else {
                // 如果函數尚未載入，則跳過
                this.log('⚠️ syncAndMergeAllData 尚未準備就緒');
            }

            // 更新最後同步時間
            this.lastSyncTime = Date.now();
            localStorage.setItem('last_sync_time', this.lastSyncTime.toString());

        } catch (error) {
            this.log(`❌ 自動同步失敗: ${error.message}`);
        }
    }

    // 同步歌詞數據 (已併入 syncAndMergeAllData)
    async syncLyricsData() { return 0; }

    // 同步時間調整數據 (已併入 syncAndMergeAllData)
    async syncTimeAdjustments() {
        try {
            let newOffsetsCount = 0;

            /* =========================
             * 1️⃣ 從雲端下載時間調整
             * ========================= */
            const downloadResponse = await fetch('/api/kv/get-time-offsets', {
                headers: {
                    'X-Session-Id': this.sessionId
                }
            });

            if (!downloadResponse.ok) {
                this.log(`⚠️ 無法從雲端獲取時間調整數據: ${downloadResponse.status}`);
                return;
            }

            const cloudResult = await downloadResponse.json();
            const cloudData = Array.isArray(cloudResult)
                ? cloudResult
                : (cloudResult.data || Object.values(cloudResult.offsets || {}));
            const localOffsets =
                JSON.parse(localStorage.getItem('lyrics_time_adjustments') || '{}');

            for (const lyricData of cloudData || []) {
                const trackId = lyricData?.trackInfo?.id;
                if (!trackId) continue;

                const existingAdjustment = localOffsets[trackId];

                const cloudTimestamp = lyricData.lastUpdated || 0;
                const localTimestamp = existingAdjustment?.lastUpdated || 0;

                // 雲端較新 or 本地沒有
                if (!existingAdjustment || cloudTimestamp > localTimestamp) {
                    const timeOffset =
                        lyricData.timeOffset !== undefined
                            ? lyricData.timeOffset
                            : lyricData.offset;

                    // 更新記憶體
                    this.lyricsTimeAdjustments.set(trackId, {
                        trackInfo: lyricData.trackInfo,
                        timeOffset,
                        lastUpdated: Date.now()
                    });

                    // 更新 localStorage
                    localOffsets[trackId] = {
                        trackInfo: lyricData.trackInfo,
                        timeOffset,
                        lastUpdated: Date.now()
                    };

                    newOffsetsCount++;
                }
            }

            localStorage.setItem(
                'lyrics_time_adjustments',
                JSON.stringify(localOffsets)
            );

            if (newOffsetsCount > 0) {
                this.log(`📥 已下載 ${newOffsetsCount} 個新時間調整從雲端`);
            } else {
                this.log(`✅ 本地時間調整已是最新`);
            }

            /* =========================
             * 2️⃣ 上傳本地時間調整到雲端
             * ========================= */
            let offsetUploadCount = 0;
            const localOffsetsFromStorage =
                JSON.parse(localStorage.getItem('lyrics_time_adjustments') || '{}');

            this.log(
                `📤 開始上傳本地時間調整到雲端: 共 ${Object.keys(localOffsetsFromStorage).length} 條`
            );

            for (const [trackId, offsetData] of Object.entries(localOffsetsFromStorage)) {
                try {
                    if (!offsetData?.trackInfo?.id) {
                        this.log(`⚠️ 跳過無效數據: ${trackId}`);
                        continue;
                    }

                    const uploadResponse = await fetch('/api/kv/save-time-offset', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'X-Session-Id': this.sessionId
                        },
                        body: JSON.stringify({
                            trackInfo: offsetData.trackInfo,
                            timeOffset: offsetData.timeOffset
                        })
                    });

                    if (!uploadResponse.ok) {
                        const text = await uploadResponse.text();
                        this.log(
                            `❌ 上傳失敗: ${uploadResponse.status} - ${text} - ${offsetData.trackInfo.name || trackId}`
                        );
                        continue;
                    }

                    offsetUploadCount++;
                    this.log(`📤 已上傳: ${offsetData.trackInfo.name || trackId}`);
                } catch (err) {
                    this.log(
                        `❌ 上傳單筆失敗: ${err.message} - ${offsetData.trackInfo?.name || trackId}`
                    );
                }
            }

            this.log(`✅ 本地時間調整上傳完成: 成功 ${offsetUploadCount} 條`);
        } catch (error) {
            this.log(`❌ 時間調整同步失敗: ${error.message}`);
        }
    }

    // 設定自動同步間隔
    setAutoSyncInterval(intervalMs) {
        this.autoSyncInterval = intervalMs;
        if (intervalMs) {
            localStorage.setItem('auto_sync_interval', intervalMs.toString());
        }

        if (this.autoSyncEnabled) {
            this.startAutoSync(); // 重啟同步以應用新間隔
        }

        this.log(`⏰ 自動同步間隔已設定為 ${intervalMs / 1000}秒`);
    }

    // 切換自動同步開關
    toggleAutoSync() {
        this.autoSyncEnabled = !this.autoSyncEnabled;
        localStorage.setItem('auto_sync_enabled', String(this.autoSyncEnabled));

        if (this.autoSyncEnabled) {
            this.startAutoSync();
        } else {
            this.stopAutoSync();
        }

        this.log(`🔄 自動同步已${this.autoSyncEnabled ? '啟用' : '停用'}`);
        return this.autoSyncEnabled;
    }

    // 初始化同步控制事件
    initSyncControlEvents() {
        // 同步控制按鈕 - 開啟模態框
        document.getElementById('toggle-sync-controls')?.addEventListener('click', (e) => {
            e.stopPropagation();
            this.showSyncControlsModal();
        });

        // 關閉模態框
        document.getElementById('close-sync-modal')?.addEventListener('click', () => {
            this.hideSyncControlsModal();
        });

        // 點擊背景關閉模態框
        document.getElementById('sync-controls-modal')?.addEventListener('click', (e) => {
            if (e.target.id === 'sync-controls-modal') {
                this.hideSyncControlsModal();
            }
        });

        // 自動同步開關
        document.getElementById('auto-sync-toggle')?.addEventListener('change', (e) => {
            this.toggleAutoSync();
            this.updateSyncStatus();
        });

        // 同步間隔選擇
        document.getElementById('sync-interval-select')?.addEventListener('change', (e) => {
            const interval = parseInt(e.target.value);
            this.setAutoSyncInterval(interval);
            this.updateSyncStatus();
        });

        // 手動同步按鈕
        document.getElementById('manual-sync-btn')?.addEventListener('click', () => {
            this.performManualSync();
        });

        // 清除雲端按鈕
        document.getElementById('clear-kv-btn')?.addEventListener('click', () => {
            this.clearCloudData();
        });

        // 初始化同步狀態顯示
        this.updateSyncStatus();

        // 恢復同步控制設定
        this.restoreSyncControlSettings();
    }

    // 顯示同步控制模態框
    showSyncControlsModal() {
        const modal = document.getElementById('sync-controls-modal');
        if (modal) {
            modal.style.display = 'flex';
            modal.classList.add('show');
            this.updateSyncStatus();
            this.updateConnectionStatus();
        }
    }

    // 隱藏同步控制模態框
    hideSyncControlsModal() {
        const modal = document.getElementById('sync-controls-modal');
        if (modal) {
            modal.style.display = 'none';
            modal.classList.remove('show');
        }
    }

    // 恢復同步控制設定
    restoreSyncControlSettings() {
        // 恢復自動同步開關狀態
        const toggleElement = document.getElementById('auto-sync-toggle');
        if (toggleElement) {
            toggleElement.checked = this.autoSyncEnabled;
        }

        // 恢復同步間隔設定
        const intervalSelect = document.getElementById('sync-interval-select');
        if (intervalSelect && this.autoSyncInterval) {
            intervalSelect.value = this.autoSyncInterval.toString();
        }
    }

    // 更新同步狀態顯示
    updateSyncStatus() {
        const syncIndicator = document.getElementById('sync-indicator');
        const syncStatusText = document.getElementById('sync-status-text');
        const lastSyncTimeElement = document.getElementById('last-sync-time');
        const localLyricsCountElement = document.getElementById('local-lyrics-count');
        const cloudStatusElement = document.getElementById('cloud-status');

        if (syncIndicator && syncStatusText) {
            if (this.autoSyncEnabled) {
                syncIndicator.className = 'sync-dot active';
                syncStatusText.textContent = '已啟用';
            } else {
                syncIndicator.className = 'sync-dot';
                syncStatusText.textContent = '已停用';
            }
        }

        if (lastSyncTimeElement) {
            if (this.lastSyncTime) {
                const lastSyncDate = new Date(this.lastSyncTime);
                lastSyncTimeElement.textContent = lastSyncDate.toLocaleString('zh-TW');
            } else {
                lastSyncTimeElement.textContent = '從未';
            }
        }

        if (localLyricsCountElement) {
            // 從 localStorage 獲取最新的本地歌詞數量
            try {
                const customLyrics = JSON.parse(localStorage.getItem('user_custom_lyrics') || '{}');
                const localLyricsCount = Object.keys(customLyrics).length;
                localLyricsCountElement.textContent = localLyricsCount.toString();
            } catch (error) {
                console.error('獲取本地歌詞數量失敗:', error);
                localLyricsCountElement.textContent = (this.savedLyrics?.size || 0).toString();
            }
        }

        if (cloudStatusElement) {
            cloudStatusElement.textContent = this.sessionId ? '已連接' : '未連接';
        }
    }

    // 執行手動同步
    async performManualSync() {
        const manualSyncBtn = document.getElementById('manual-sync-btn');
        let originalText = '';

        if (manualSyncBtn) {
            originalText = manualSyncBtn.innerHTML;
            manualSyncBtn.innerHTML = '<div class="loading"></div> 同步中...';
            manualSyncBtn.disabled = true;
        }

        try {
            await this.performAutoSync();
            // Refresh the local lyrics count after sync
            await this.refreshLocalLyricsCount();
            this.updateSyncStatus();
            this.showSyncMessage('✅ 手動同步完成', 'success');
        } catch (error) {
            this.showSyncMessage('❌ 同步失敗: ' + error.message, 'error');
        } finally {
            if (manualSyncBtn) {
                manualSyncBtn.innerHTML = originalText;
                manualSyncBtn.disabled = false;
            }
        }
    }

    // 刷新本地歌詞計數
    async refreshLocalLyricsCount() {
        try {
            // 重新從 localStorage 獲取數據
            const customLyrics = JSON.parse(localStorage.getItem('user_custom_lyrics') || '{}');
            const localLyricsCount = Object.keys(customLyrics).length;

            // 更新本地計數
            if (this.savedLyrics) {
                this.savedLyrics.clear();
                Object.entries(customLyrics).forEach(([key, value]) => {
                    this.savedLyrics.set(key, value);
                });
            }

            // 更新 UI 顯示
            const localLyricsCountElement = document.getElementById('local-lyrics-count');
            if (localLyricsCountElement) {
                localLyricsCountElement.textContent = localLyricsCount.toString();
            }
        } catch (error) {
            console.error('刷新本地歌詞計數失敗:', error);
        }
    }

    // 清除雲端數據
    async clearCloudData() {
        if (!confirm('確定要清除所有雲端數據嗎？此操作無法復原。')) {
            return;
        }

        const clearBtn = document.getElementById('clear-kv-btn');
        if (clearBtn) {
            const originalText = clearBtn.innerHTML;
            clearBtn.innerHTML = '<div class="loading"></div> 清除中...';
            clearBtn.disabled = true;
        }

        try {
            const response = await fetch('/api/kv/clear-all', {
                method: 'DELETE',
                headers: { 'X-Session-Id': this.sessionId }
            });

            if (response.ok) {
                this.showSyncMessage('✅ 雲端數據已清除', 'success');
                this.updateSyncStatus();
            } else {
                throw new Error('清除失敗');
            }
        } catch (error) {
            this.showSyncMessage('❌ 清除失敗: ' + error.message, 'error');
        } finally {
            if (clearBtn) {
                clearBtn.innerHTML = originalText;
                clearBtn.disabled = false;
            }
        }
    }

    // 顯示同步訊息
    showSyncMessage(message, type = 'info') {
        const messageDiv = document.createElement('div');
        messageDiv.className = `sync-message ${type}`;
        messageDiv.style.cssText = `
            position: fixed;
            top: 80px;
            right: 20px;
            background: ${type === 'success' ? 'linear-gradient(135deg, #1db954, #1ed760)' :
                type === 'error' ? 'linear-gradient(135deg, #e74c3c, #c0392b)' :
                    'rgba(0, 0, 0, 0.8)'};
            color: white;
            padding: 12px 16px;
            border-radius: 8px;
            z-index: 2000;
            font-size: 14px;
            font-weight: 500;
            box-shadow: 0 4px 16px rgba(0, 0, 0, 0.3);
            animation: slideIn 0.3s ease;
        `;
        messageDiv.textContent = message;
        document.body.appendChild(messageDiv);

        setTimeout(() => {
            if (messageDiv.parentNode) {
                messageDiv.style.animation = 'slideIn 0.3s ease reverse';
                setTimeout(() => {
                    if (messageDiv.parentNode) {
                        messageDiv.parentNode.removeChild(messageDiv);
                    }
                }, 300);
            }
        }, 3000);
    }

    // 更新連線狀態
    async updateConnectionStatus() {
        const connectionStatusElement = document.getElementById('connection-status');
        if (!connectionStatusElement) return;

        try {
            connectionStatusElement.textContent = '檢查中...';

            const response = await fetch('/api/health', {
                headers: this.sessionId ? { 'X-Session-Id': this.sessionId } : {},
                timeout: 5000
            });

            if (response.ok) {
                const data = await response.json();
                connectionStatusElement.textContent = data.spotify ? '已連線' : '未連線';
            } else {
                connectionStatusElement.textContent = '連線異常';
            }
        } catch (error) {
            connectionStatusElement.textContent = '連線失敗';
        }
    }

    // 初始化手機版歌詞控制
    initMobileLyricsControls() {
        // 觸發按鈕事件
        document.getElementById('mobile-lyrics-trigger')?.addEventListener('click', (e) => {
            e.stopPropagation();
            this.toggleMobileLyricsPanel();
        });

        // 點擊外部關閉面板
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.mobile-lyrics-controls')) {
                this.hideMobileLyricsPanel();
            }
        });

        // 歌詞時間控制
        document.getElementById('mobile-lyrics-fast')?.addEventListener('click', () => {
            this.adjustLyricsOffset(-100);
            this.hideMobileLyricsPanel();
        });

        document.getElementById('mobile-lyrics-reset')?.addEventListener('click', () => {
            this.resetLyricsOffset();
            this.hideMobileLyricsPanel();
        });

        document.getElementById('mobile-lyrics-slow')?.addEventListener('click', () => {
            this.adjustLyricsOffset(100);
            this.hideMobileLyricsPanel();
        });

        // 手機歌詞設定重用桌面既有面板，避免面板狀態和保存邏輯分叉。
        [
            ['mobile-theme-open', () => {
                const panel = document.getElementById('theme-system-panel');
                if (!panel) return;
                panel.hidden = !panel.hidden;
                if (!panel.hidden) window.ThemeManager?._renderUI?.();
            }],
            ['mobile-style-open', () => this._toggleLyricStylePanel?.()],
            ['mobile-background-open', () => this._toggleBackgroundPanel?.()],
            ['mobile-visual-open', () => this._toggleVisualPanel?.()]
        ].forEach(([mobileId, openPanel]) => {
            document.getElementById(mobileId)?.addEventListener('click', (event) => {
                event.stopPropagation();
                this.hideMobileLyricsPanel();
                openPanel();
            });
        });

        // 其他歌詞功能
        document.getElementById('mobile-search')?.addEventListener('click', () => {
            this.showLyricsSearchModal();
            this.hideMobileLyricsPanel();
        });

        document.getElementById('mobile-download')?.addEventListener('click', () => {
            this.downloadLyrics();
            this.hideMobileLyricsPanel();
        });

        window.addEventListener('spotify-web-player-unavailable', () => {
            this.isWebPlayerActive = false;
            this.showErrorMessage('網頁播放器不可用：請確認 Spotify Premium，並重新登入以授權 streaming 權限。');
        });

        document.getElementById('mobile-upload')?.addEventListener('click', () => {
            document.getElementById('upload-lyrics-btn')?.click();
            this.hideMobileLyricsPanel();
        });

        // 手動同步
        document.getElementById('mobile-manual-sync')?.addEventListener('click', () => {
            this.performManualSync();
            this.updateMobileSyncStatus();
        });

        // 初始化手機同步狀態
        this.updateMobileSyncStatus();
    }

    // 切換手機版歌詞面板
    toggleMobileLyricsPanel() {
        const panel = document.getElementById('mobile-lyrics-panel');
        if (panel) {
            const isVisible = panel.classList.contains('show');
            if (isVisible) {
                this.hideMobileLyricsPanel();
            } else {
                this.showMobileLyricsPanel();
            }
        }
    }

    // 顯示手機版歌詞面板
    showMobileLyricsPanel() {
        const panel = document.getElementById('mobile-lyrics-panel');
        if (panel) {
            panel.classList.add('show');
            this.updateMobileSyncStatus();
        }
    }

    // 隱藏手機版歌詞面板
    hideMobileLyricsPanel() {
        const panel = document.getElementById('mobile-lyrics-panel');
        if (panel) {
            panel.classList.remove('show');
        }
    }

    // 更新手機版同步狀態
    updateMobileSyncStatus() {
        const indicator = document.getElementById('mobile-sync-indicator');
        const statusText = document.getElementById('mobile-sync-status-text');

        if (indicator && statusText) {
            if (this.autoSyncEnabled) {
                indicator.className = 'sync-dot active';
                statusText.textContent = '已啟用';
            } else {
                indicator.className = 'sync-dot';
                statusText.textContent = '已停用';
            }
        }
    }

    // 初始化保存的歌詞和時間調整
    initSavedLyricsAndAdjustments() {
        try {
            // 載入保存的歌詞 (優先載入)
            const savedLyrics = localStorage.getItem('saved_lyrics');
            if (savedLyrics) {
                const savedData = JSON.parse(savedLyrics);
                for (const [key, value] of Object.entries(savedData)) {
                    // **修改點：確保載入的鍵也經過相同的處理**
                    const normalizedKey = key.toLowerCase().replace(/\s+/g, '_');
                    this.savedLyrics.set(normalizedKey, value);
                }
                this.log(`💎 已載入 ${this.savedLyrics.size} 個保存的歌詞 (已標準化鍵值)`);
            }

            // 載入歌詞時間調整
            const timeAdjustments = localStorage.getItem('lyrics_time_adjustments');
            if (timeAdjustments) {
                const adjustmentData = JSON.parse(timeAdjustments);
                for (const [key, value] of Object.entries(adjustmentData)) {
                    // **修改點：確保載入的時間調整鍵也經過相同的處理**
                    const normalizedKey = key.toLowerCase().replace(/\s+/g, '_');
                    this.lyricsTimeAdjustments.set(normalizedKey, value);
                }
                this.log(`⏰ 已載入 ${this.lyricsTimeAdjustments.size} 個歌詞時間調整 (已標準化鍵值)`);
            }
        } catch (error) {
            this.log(`❌ 載入保存的歌詞和時間調整失敗: ${error.message}`);
            // 如果載入失敗，清空 localStorage 以防止持續錯誤
            localStorage.removeItem('saved_lyrics');
            localStorage.removeItem('lyrics_time_adjustments');
        }
    }

    // 生成歌曲緩存鍵值
    generateTrackCacheKey(track) {
        return `${track.id}-${track.name}-${track.artist}`.toLowerCase().replace(/\s+/g, '_');
    }

    // 從緩存獲取歌詞 (優先順序: 保存的歌詞 > 緩存歌詞)
    getCachedLyrics(track) {
        const cacheKey = this.generateTrackCacheKey(track); // 確保這裡生成的 key 是標準化的
        this.log(`🔍 檢查緩存歌詞，鍵值: ${cacheKey}`); // 加入日誌方便除錯

        // 1. 優先檢查保存的歌詞
        const savedLyrics = this.savedLyrics.get(cacheKey); // 使用標準化的 key 查找
        if (savedLyrics) {
            this.log(`💎 從保存的歌詞載入: ${track.name} - ${track.artist}`);
            // 套用時間調整 (如果有的話)
            // ✨ 修復：同時檢查 trackId 鍵（用於舊數據兼容性）
            let timeAdjustment = this.lyricsTimeAdjustments.get(cacheKey); // 使用標準化的 key 查找
            if (!timeAdjustment && track.id) {
                timeAdjustment = this.lyricsTimeAdjustments.get(track.id); // 備用：使用 trackId
            }
            if (timeAdjustment && savedLyrics.lyrics) {
                // ✨ 修復：確保正確提取時間偏移值
                const timeOffset = typeof timeAdjustment === 'number' ? timeAdjustment : timeAdjustment.timeOffset;
                this.log(`⏰ 為 ${track.name} 應用已保存的時間調整: ${timeOffset}ms`);
                return {
                    ...savedLyrics,
                    lyrics: this.applyTimeAdjustmentToLyrics(savedLyrics.lyrics, timeOffset)
                };
            }
            return savedLyrics;
        }

        // 2. 檢查一般緩存
        const cached = this.lyricsCache.get(cacheKey); // 使用標準化的 key 查找
        if (cached && (Date.now() - cached.timestamp) < this.lyricsCacheExpiry) {
            this.log(`💾 從一般緩存載入: ${track.name} - ${track.artist}`);
            // 套用時間調整 (如果有的話)
            // ✨ 修復：同時檢查 trackId 鍵（用於舊數據兼容性）
            let timeAdjustment = this.lyricsTimeAdjustments.get(cacheKey); // 使用標準化的 key 查找
            if (!timeAdjustment && track.id) {
                timeAdjustment = this.lyricsTimeAdjustments.get(track.id); // 備用：使用 trackId
            }
            if (timeAdjustment && cached.lyrics) {
                // ✨ 修復：確保正確提取時間偏移值
                const timeOffset = typeof timeAdjustment === 'number' ? timeAdjustment : timeAdjustment.timeOffset;
                this.log(`⏰ 為 ${track.name} 應用時間調整 (從緩存): ${timeOffset}ms`);
                return {
                    ...cached,
                    lyrics: this.applyTimeAdjustmentToLyrics(cached.lyrics, timeOffset)
                };
            }
            return cached;
        }

        // 清理過期緩存
        if (cached) {
            this.lyricsCache.delete(cacheKey);
            this.saveLyricsCacheToStorage();
        }

        return null;
    }

    // 保存歌詞到緩存
    cacheLyrics(track, lyrics, lyricsType) {
        const cacheKey = this.generateTrackCacheKey(track);
        const cacheData = {
            lyrics: lyrics,
            lyricsType: lyricsType,
            timestamp: Date.now(),
            trackInfo: {
                id: track.id,
                name: track.name,
                artist: track.artist
            }
        };

        this.lyricsCache.set(cacheKey, cacheData);
        this.saveLyricsCacheToStorage();
        this.log(`💾 已緩存歌詞: ${track.name} - ${track.artist}`);
    }

    // 保存歌詞 (永久保存，播放時優先載入)
    saveLyrics(track, lyrics, lyricsType, source = 'manual') {
        if (!track || !lyrics || !Array.isArray(lyrics) || lyrics.length === 0) {
            this.log('⚠️ 無法保存無效的歌詞數據');
            return;
        }

        const cacheKey = this.generateTrackCacheKey(track); // 確保這裡生成的 key 是標準化的
        const savedData = {
            lyrics: lyrics,
            lyricsType: lyricsType,
            timestamp: Date.now(),
            source: source,
            trackInfo: {
                id: track.id,
                name: track.name,
                artist: track.artist
            }
        };

        this.savedLyrics.set(cacheKey, savedData); // 使用標準化的 key 保存
        this.saveSavedLyricsToStorage(); // 觸發保存到 localStorage

        // 也緩存到一般緩存 (可選，但通常會這樣做)
        this.cacheLyrics(track, lyrics, lyricsType);

        this.log(`💾 歌詞已保存至本地: ${track.name} - ${track.artist} (鍵值: ${cacheKey})`);
    }

    // 保存歌詞時間調整
    saveLyricsTimeAdjustment(track, timeOffset) {
        if (!track) {
            this.log('⚠️ 无法保存时间调整，缺少 track 信息');
            return;
        }

        const cacheKey = this.generateTrackCacheKey(track);

        if (timeOffset === 0 || timeOffset === null || timeOffset === undefined) {
            this.lyricsTimeAdjustments.delete(cacheKey);
            this.log(`🧹 已移除 ${track.name} 的时间调整`);
        } else {
            const adjustmentData = {
                timeOffset: timeOffset,
                timestamp: Date.now(),
                trackInfo: {
                    id: track.id,
                    name: track.name,
                    artist: track.artist
                }
            };
            this.lyricsTimeAdjustments.set(cacheKey, adjustmentData);
            this.log(`⏰ 歌词时间调整已保存 (${timeOffset}ms) for ${track.name}`);
        }

        this.saveTimeAdjustmentsToStorage();

        // ✨ 新增：同时保存到服务器 KV
        this.syncTimeOffsetToServer(track, timeOffset);
    }

    // ✨ 新增：同步时间偏移到服务器
    async syncTimeOffsetToServer(track, timeOffset) {
        try {
            const response = await fetch('/api/kv/save-time-offset', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-Session-Id': this.sessionId
                },
                body: JSON.stringify({
                    trackInfo: {
                        id: track.id,
                        name: track.name,
                        artist: track.artist
                    },
                    timeOffset: timeOffset
                })
            });

            if (response.ok) {
                this.log(`✅ 时间偏移已同步到服务器`);
            }
        } catch (error) {
            this.log(`⚠️ 同步时间偏移失败: ${error.message}`);
        }
    }

    // 核心同步逻辑
    async loadUserSettingsFromKV() {
        try {
            // 1. 检查是否有 KV 中的数据
            const response = await fetch('/api/kv/user-lyrics', {
                headers: { 'X-Session-Id': this.sessionId }
            });

            if (response.ok) {
                const data = await response.json();

                // 2. 将 KV 数据同步到本地
                if (data.data && Array.isArray(data.data)) {
                    data.data.forEach(lyricData => {
                        const cacheKey = this.generateTrackCacheKey(lyricData.trackInfo);
                        this.savedLyrics.set(cacheKey, lyricData);
                    });

                    this.saveSavedLyricsToStorage();
                    this.log(`✅ 已从 KV 加载 ${data.data.length} 条歌词`);
                }
            }
        } catch (error) {
            this.log(`⚠️ 从 KV 加载数据失败: ${error.message}`);
        }
    }

    // 在初始化时调用
    async initializeStorage() {
        // 加载本地数据
        this.initSavedLyricsAndAdjustments();

        // 加载 KV 数据并同步
        await this.loadUserSettingsFromKV();

        this.log('✅ 存储初始化完成');
    }

    // 套用時間調整到歌詞
    // ✨ 修復：確保正確處理時間調整數據（包含逐字歌詞）
    applyTimeAdjustmentToLyrics(lyrics, timeOffset) {
        // 如果時間偏移為 0 或不存在，直接返回原歌詞
        if (!timeOffset || timeOffset === 0) {
            return lyrics;
        }

        // 確保 timeOffset 是數字
        const offset = typeof timeOffset === 'number' ? timeOffset : (timeOffset.timeOffset || 0);
        if (!offset || offset === 0) {
            return lyrics;
        }

        // 如果歌詞是純文字（非同步歌詞），直接返回
        if (!Array.isArray(lyrics) || lyrics.length === 0) {
            return lyrics;
        }

        // 檢查歌詞是否有時間戳
        const firstLyric = lyrics[0];
        if (!firstLyric || typeof firstLyric !== 'object' || !('time' in firstLyric)) {
            // 無時間戳，返回原歌詞
            return lyrics;
        }

        // 對每條歌詞的時間戳進行調整（包含逐字歌詞）
        return lyrics.map(lyric => {
            if (!lyric || typeof lyric !== 'object') {
                return lyric;
            }

            const adjustedLyric = { ...lyric };

            // 調整行時間
            if (adjustedLyric.time !== undefined) {
                adjustedLyric.time = Math.max(0, adjustedLyric.time + offset);
            }

            // ✨ 關鍵修復：調整逐字歌詞中每個字的時間
            if (adjustedLyric.words && Array.isArray(adjustedLyric.words)) {
                adjustedLyric.words = adjustedLyric.words.map(word => {
                    if (!word || typeof word !== 'object') {
                        return word;
                    }

                    const adjustedWord = { ...word };

                    // 調整單字開始時間
                    if (adjustedWord.time !== undefined) {
                        adjustedWord.time = Math.max(0, adjustedWord.time + offset);
                    }

                    // 如果有 start/end 格式，也要調整
                    if (adjustedWord.start !== undefined) {
                        adjustedWord.start = Math.max(0, adjustedWord.start + offset);
                    }
                    if (adjustedWord.end !== undefined) {
                        adjustedWord.end = Math.max(0, adjustedWord.end + offset);
                    }

                    return adjustedWord;
                });
            }

            return adjustedLyric;
        });
    }

    // 保存緩存到 localStorage
    saveLyricsCacheToStorage() {
        try {
            const cacheObject = {};
            for (const [key, value] of this.lyricsCache.entries()) {
                cacheObject[key] = value;
            }
            localStorage.setItem('lyrics_cache', JSON.stringify(cacheObject));
        } catch (error) {
            this.log(`❌ 保存歌詞緩存失敗: ${error.message}`);
            // 如果存儲空間不足，清理部分緩存
            if (error.name === 'QuotaExceededError') {
                this.cleanupLyricsCache();
            }
        }
    }

    // 保存保存的歌詞到 localStorage
    saveSavedLyricsToStorage() {
        try {
            const savedObject = {};
            for (const [key, value] of this.savedLyrics.entries()) {
                savedObject[key] = value;
            }
            localStorage.setItem('saved_lyrics', JSON.stringify(savedObject));
        } catch (error) {
            this.log(`❌ 保存永久歌詞失敗: ${error.message}`);
            if (error.name === 'QuotaExceededError') {
                this.cleanupSavedLyrics();
            }
        }
    }

    // 保存時間調整到 localStorage
    saveTimeAdjustmentsToStorage() {
        try {
            const adjustmentObject = {};
            for (const [key, value] of this.lyricsTimeAdjustments.entries()) {
                adjustmentObject[key] = value;
            }
            localStorage.setItem('lyrics_time_adjustments', JSON.stringify(adjustmentObject));
        } catch (error) {
            this.log(`❌ 保存歌詞時間調整失敗: ${error.message}`);
            if (error.name === 'QuotaExceededError') {
                this.cleanupTimeAdjustments();
            }
        }
    }

    // 清理歌詞緩存
    cleanupLyricsCache() {
        const entries = Array.from(this.lyricsCache.entries());
        // 按時間戳排序，刪除最舊的一半
        entries.sort((a, b) => a[1].timestamp - b[1].timestamp);
        const toDelete = entries.slice(0, Math.floor(entries.length / 2));

        toDelete.forEach(([key]) => {
            this.lyricsCache.delete(key);
        });

        this.saveLyricsCacheToStorage();
        this.log(`🧹 已清理 ${toDelete.length} 個舊的歌詞緩存`);
    }

    // 清理保存的歌詞
    cleanupSavedLyrics() {
        const entries = Array.from(this.savedLyrics.entries());
        // 按時間戳排序，刪除最舊的一半
        entries.sort((a, b) => a[1].timestamp - b[1].timestamp);
        const toDelete = entries.slice(0, Math.floor(entries.length / 2));

        toDelete.forEach(([key]) => {
            this.savedLyrics.delete(key);
        });

        this.saveSavedLyricsToStorage();
        this.log(`🧹 已清理 ${toDelete.length} 個舊的保存歌詞`);
    }

    // 清理時間調整
    cleanupTimeAdjustments() {
        const entries = Array.from(this.lyricsTimeAdjustments.entries());
        // 按時間戳排序，刪除最舊的一半
        entries.sort((a, b) => a[1].timestamp - b[1].timestamp);
        const toDelete = entries.slice(0, Math.floor(entries.length / 2));

        toDelete.forEach(([key]) => {
            this.lyricsTimeAdjustments.delete(key);
        });

        this.saveTimeAdjustmentsToStorage();
        this.log(`🧹 已清理 ${toDelete.length} 個舊的時間調整`);
    }

    handleAuthCallback() {
        const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.get('auth') === 'success') {
            this.sessionId = urlParams.get('session');
            if (this.sessionId) {
                localStorage.setItem('spotify_session_id', this.sessionId);
                try {
                    localStorage.setItem('spotify_session_data', JSON.stringify({ sessionId: this.sessionId, savedAt: Date.now() }));
                } catch (e) { }
                this.protectSession();
                this.log(`✅ 新 sessionId 已保存: ${this.sessionId.substring(0, 8)}...`);
                if (this.authChannel) {
                    this.authChannel.postMessage({ type: 'session-update', sessionId: this.sessionId });
                }
            }
            window.history.replaceState({}, document.title, window.location.pathname);
            this.showSuccessMessage('🎉 Spotify 連接成功！');

            // 通知增強 Session 管理器重置重試計數器
            if (this.sessionManager) {
                this.sessionManager.resetRetryCount();
            }
        } else {
            // 嘗試從 localStorage 恢復 sessionId
            const storedSessionId = localStorage.getItem('spotify_session_id');
            if (storedSessionId) {
                this.sessionId = storedSessionId;
                try {
                    localStorage.setItem('spotify_session_data', JSON.stringify({ sessionId: this.sessionId, savedAt: Date.now() }));
                } catch (e) { }
                this.protectSession();
                this.log(`🔄 從 localStorage 恢復 sessionId: ${this.sessionId.substring(0, 8)}...`);
                if (this.authChannel) {
                    this.authChannel.postMessage({ type: 'session-update', sessionId: this.sessionId });
                }
            } else {
                this.log('ℹ️ 沒有找到保存的 sessionId');
            }
        }
    }

    showSuccessMessage(message) {
        const successDiv = document.createElement('div');
        successDiv.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: linear-gradient(135deg, #1db954, #1ed760);
            color: white;
            padding: 16px 24px;
            border-radius: 12px;
            box-shadow: 0 8px 20px rgba(29, 185, 84, 0.3);
            z-index: 1000;
            font-weight: 600;
            animation: slideIn 0.3s ease;
        `;
        successDiv.textContent = message;

        const style = document.createElement('style');
        style.textContent = `
            @keyframes slideIn {
                from { transform: translateX(100%); opacity: 0; }
                to { transform: translateX(0); opacity: 1; }
            }
        `;
        document.head.appendChild(style);

        document.body.appendChild(successDiv);

        setTimeout(() => {
            successDiv.style.animation = 'slideIn 0.3s ease reverse';
            setTimeout(() => {
                if (successDiv.parentNode) {
                    successDiv.parentNode.removeChild(successDiv);
                }
            }, 300);
        }, 3000);
    }

    // 🔧 新增：當這台裝置被「其他裝置」遙控時顯示提示，讓正在看畫面的人知道發生了什麼事
    // (與本機自己操作時的 showOffsetMessage/showSuccessMessage 區隔開，加上手機圖示前綴)
    showRemoteControlToast(message) {
        this.showSuccessMessage(`📱 ${message}`);
    }

    formatOffsetToastMessage(offset) {
        return offset === 0
            ? '其他裝置已將歌詞時間重置'
            : `其他裝置已將歌詞${offset > 0 ? '延後' : '提前'} ${Math.abs(offset / 1000).toFixed(1)} 秒`;
    }

    formatManualLyricsToastMessage(manualLyrics) {
        if (!manualLyrics) return '其他裝置已切換回自動歌詞';
        const label = manualLyrics.title
            ? `${manualLyrics.title}${manualLyrics.artist ? ' - ' + manualLyrics.artist : ''}`
            : (manualLyrics.source || '手動歌詞');
        return `其他裝置已切換歌詞來源：${label}`;
    }

    initializeElements() {
        // 區域元素
        this.authSection = document.getElementById('auth-section');
        this.playerSection = document.getElementById('player-section');

        // 音樂信息元素
        this.albumImage = document.getElementById('album-image');
        this.trackName = document.getElementById('track-name');
        this.artistName = document.getElementById('artist-name');
        this.albumName = document.getElementById('album-name');
        this.progressFill = document.getElementById('progress-fill');
        this.currentTime = document.getElementById('current-time');
        this.totalTime = document.getElementById('total-time');

        // 歌詞元素
        this.lyricsContent = document.getElementById('lyrics-content');
        this.autoScrollBtn = document.getElementById('auto-scroll-btn');
        this.fontSizeBtn = document.getElementById('font-size-btn');

        // 狀態元素
        this.spotifyStatus = document.getElementById('spotify-status');
        this.lyricsStatus = document.getElementById('lyrics-status');

        // 按鈕元素
        this.loginBtn = document.getElementById('login-btn');
        this.refreshBtn = document.getElementById('refresh-btn');

        // 播放控制元素
        this.playPauseBtn = document.getElementById('play-pause-btn');
        this.playIcon = document.getElementById('play-icon');
        this.pauseIcon = document.getElementById('pause-icon');
        this.prevBtn = document.getElementById('prev-btn');
        this.nextBtn = document.getElementById('next-btn');
        this.shuffleBtn = document.getElementById('shuffle-btn');
        this.repeatBtn = document.getElementById('repeat-btn');
        this.addToPlaylistBtn = document.getElementById('add-to-playlist-btn');
        this.playlistBtn = document.getElementById('playlist-btn');
        this.devicesBtn = document.getElementById('devices-btn');
        this.volumeSlider = document.getElementById('volume-slider');
        this.volumeValue = document.getElementById('volume-value');
        this.deviceInfo = document.getElementById('device-info');
        this.deviceName = document.getElementById('device-name');
        this.nextTrackPreview = document.getElementById('next-track-preview');
        this.nextTrackName = document.getElementById('next-track-name');

        // 增強功能按鈕
        this.shareSongBtn = document.getElementById('share-song-btn');
        this.addToPlaylistsBtn = document.getElementById('add-to-playlists-btn');
        this.exportLyricsBtn = document.getElementById('export-lyrics-btn');

        // 下一首歌曲預覽元素
        this.nextSongPreview = document.getElementById('next-song-preview');
        this.nextSongCover = document.getElementById('next-song-cover');
        this.nextSongTitle = document.getElementById('next-song-title');
        this.nextSongArtist = document.getElementById('next-song-artist');
        this.togglePreviewSettings = document.getElementById('toggle-preview-settings');
        this.previewSettingsDropdown = document.getElementById('preview-settings-dropdown');

        // 模態框元素
        this.fontSizeModal = document.getElementById('font-size-modal');
        this.closeModalBtn = document.getElementById('close-modal');
        this.fontOptions = document.querySelectorAll('.font-option');
        this.playlistModal = document.getElementById('playlist-modal');
        this.closePlaylistModalBtn = document.getElementById('close-playlist-modal');
        this.playlistContent = document.getElementById('playlist-content');
        this.devicesModal = document.getElementById('devices-modal');
        this.closeDevicesModalBtn = document.getElementById('close-devices-modal');
        this.devicesContent = document.getElementById('devices-content');

        // 增強模態框
        this.userPlaylistsModal = document.getElementById('user-playlists-modal');
        this.userPlaylistsContent = document.getElementById('user-playlists-content');
        this.closeUserPlaylistsModalBtn = document.getElementById('close-user-playlists-modal');
        this.exportLyricsOptionsModal = document.getElementById('export-lyrics-options-modal');
        this.closeExportModalBtn = document.getElementById('close-export-modal');
        this.exportWbwBtn = document.getElementById('export-wbw-btn');
        this.exportLrcBtn = document.getElementById('export-lrc-btn');

        // 設置模態框元素
        this.settingsModal = document.getElementById('settings-modal');
        this.saveSettingsBtn = document.getElementById('save-settings-btn');
        this.closeSettingsModalBtn = document.getElementById('close-settings-modal');
        this.languageSelect = document.getElementById('language-select');
        this.themeSelect = document.getElementById('theme-select');

        // 播放狀態
        this.shuffleState = false;
        this.repeatState = 'off';
        this.smartShuffle = false;
        this.isPremium = false;

        // 從 localStorage 恢復 Premium 狀態
        try {
            const savedProfile = JSON.parse(localStorage.getItem('spotify_user_profile') || '{}');
            if (savedProfile.isPremium !== undefined) {
                this.isPremium = savedProfile.isPremium;
                this.log(`🔑 從存儲恢復 Premium 狀態: ${this.isPremium}`);
            }
        } catch (e) { }
    }

    bindEvents() {
        // 登入按鈕
        this.loginBtn?.addEventListener('click', () => {
            const authUrl = (window.__apiRouter && window.__apiRouter.authUrl) ? window.__apiRouter.authUrl() : '/api/auth';
            this.log(`🔗 重定向到登入頁面: ${authUrl}`);
            window.location.href = authUrl;
        });

        // 重新檢查按鈕 - 添加防抖
        this.refreshBtn?.addEventListener('click', () => {
            this.checkCurrentTrackWithRateLimit();
        });

        // 自動滾動切換
        this.autoScrollBtn?.addEventListener('click', () => {
            this.autoScroll = !this.autoScroll;
            this.autoScrollBtn.classList.toggle('active', this.autoScroll);
            if (!this.autoScroll) this._cancelSpringScroll();
        });

        // 歌詞動畫：手動滾動偵測與尺寸變化失效處理
        this._initLyricAnimation();
        // 舞台歌詞樣式：選擇面板、設定持久化、舞台層開關
        this._initLyricStyles();

        // 字體大小按鈕
        this.fontSizeBtn?.addEventListener('click', () => {
            this.fontSizeModal.style.display = 'flex';
        });

        // 關閉模態框
        this.closeModalBtn?.addEventListener('click', () => {
            this.fontSizeModal.style.display = 'none';
        });

        // 字體大小選項
        this.fontOptions.forEach(option => {
            option.addEventListener('click', () => {
                this.fontSize = option.dataset.size;
                this.updateFontSize();
                this.fontSizeModal.style.display = 'none';

                this.fontOptions.forEach(opt => opt.classList.remove('active'));
                option.classList.add('active');
            });
        });

        // 點擊模態框背景關閉
        this.fontSizeModal?.addEventListener('click', (e) => {
            if (e.target === this.fontSizeModal) {
                this.fontSizeModal.style.display = 'none';
            }
        });

        // 設置按鈕事件
        this.settingsBtn?.addEventListener('click', () => {
            this.openSettingsModal();
        });

        // 關閉設置模態框
        this.closeSettingsModalBtn?.addEventListener('click', () => {
            this.closeSettingsModal();
        });

        // 保存設置
        this.saveSettingsBtn?.addEventListener('click', () => {
            this.saveSettings();
        });

        // 點擊設置模態框背景關閉
        this.settingsModal?.addEventListener('click', (e) => {
            if (e.target === this.settingsModal) {
                this.closeSettingsModal();
            }
        });

        // 播放控制事件 - 添加防抖
        this.playPauseBtn?.addEventListener('click', () => {
            this.handlePlayPause();
        });

        this.prevBtn?.addEventListener('click', () => {
            this.handlePrevious();
        });

        this.nextBtn?.addEventListener('click', () => {
            this.handleNext();
        });

        // 音量控制事件
        this.volumeSlider?.addEventListener('input', (e) => {
            const volume = parseInt(e.target.value);
            this.volumeValue.textContent = `${volume}%`;
            this.handleVolumeChange(volume);
        });

        this.volumeSlider?.addEventListener('change', (e) => {
            const volume = parseInt(e.target.value);
            this.setVolume(volume);
            localStorage.setItem('spotify_player_volume', volume);
        });

        // 從 localStorage 還原上次的音量
        const savedVolume = localStorage.getItem('spotify_player_volume');
        if (savedVolume !== null) {
            const vol = parseInt(savedVolume);
            if (!isNaN(vol) && vol >= 0 && vol <= 100) {
                this.volumeSlider.value = vol;
                this.volumeValue.textContent = `${vol}%`;
                // 如果 Web Player 已就緒，也套用音量
                if (this.isWebPlayerActive && window.spotifyWebPlayer?.player) {
                    window.spotifyWebPlayer.setVolume(vol);
                }
            }
        }

        // 進度條拖曳跳轉：拖曳時先預覽，放開後才送出一次 seek 請求。
        const progressBarEl = document.querySelector('.progress-bar');
        if (progressBarEl) {
            const getPositionFromPointer = (event) => {
                if (!this.currentTrack || !this.currentTrack.duration) return;
                const rect = progressBarEl.getBoundingClientRect();
                const percent = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
                return Math.round(percent * this.currentTrack.duration);
            };

            const previewPosition = (positionMs) => {
                if (positionMs === undefined) return;
                this.previewSeekPositionMs = positionMs;
                const progress = (positionMs / this.currentTrack.duration) * 100;
                this.progressFill.style.width = `${progress}%`;
                this.currentTime.textContent = this.formatTime(positionMs);
                this.updateLyricsHighlight(positionMs + this.lyricsTimeOffset);
            };

            progressBarEl.addEventListener('pointerdown', (event) => {
                const positionMs = getPositionFromPointer(event);
                if (positionMs === undefined) return;
                this.isSeeking = true;
                progressBarEl.setPointerCapture?.(event.pointerId);
                previewPosition(positionMs);
                event.preventDefault();
            });

            progressBarEl.addEventListener('pointermove', (event) => {
                if (!this.isSeeking) return;
                previewPosition(getPositionFromPointer(event));
            });

            const finishSeeking = (event) => {
                if (!this.isSeeking) return;
                const positionMs = getPositionFromPointer(event);
                this.isSeeking = false;
                this.previewSeekPositionMs = null;
                if (positionMs !== undefined) this.seekTo(positionMs);
            };

            progressBarEl.addEventListener('pointerup', finishSeeking);
            progressBarEl.addEventListener('pointercancel', () => {
                // 拖曳被系統中斷（來電、手勢接管等）不會有 pointerup，
                // 也就不會送出 seek；預覽位置必須還原到目前實際進度，
                // 否則進度條/時間/歌詞高亮會停在拖曳預覽處不動。
                const wasSeeking = this.isSeeking;
                this.isSeeking = false;
                this.previewSeekPositionMs = null;
                if (!wasSeeking || !this.currentTrack) return;
                const restore = window.PlaybackLogic
                    ? window.PlaybackLogic.previewRestoreState({
                        currentProgressMs: this.getCurrentProgress(),
                        durationMs: this.currentTrack.duration,
                        lyricsOffsetMs: this.lyricsTimeOffset
                    })
                    : null;
                const positionMs = restore ? restore.positionMs : this.getCurrentProgress();
                if (this.progressFill) {
                    const percent = restore
                        ? restore.progressPercent
                        : (this.currentTrack.duration ? (positionMs / this.currentTrack.duration) * 100 : 0);
                    this.progressFill.style.width = `${Math.max(0, Math.min(100, percent))}%`;
                }
                if (this.currentTime) this.currentTime.textContent = this.formatTime(positionMs);
                this.updateLyricsHighlight(restore ? restore.highlightTimeMs : positionMs + this.lyricsTimeOffset);
                // 時鐘若在拖曳期間停了，一併重啟讓進度繼續走
                this.updateProgress();
            });
            progressBarEl.style.cursor = 'grab';
        }

        // 點擊同步歌詞可跳到該行的時間。逐字歌詞會優先使用被點擊字詞的時間。
        this.lyricsContent?.addEventListener('click', (event) => {
            const lyricLine = event.target.closest('.lyrics-line[data-time]');
            if (!lyricLine || !this.currentTrack?.duration) return;

            const lyricWord = event.target.closest('.lyric-word[data-time]');
            const lyricTime = Number(lyricWord?.dataset.time ?? lyricLine.dataset.time);
            if (!Number.isFinite(lyricTime)) return;

            // 高亮會套用歌詞偏移，因此跳轉時反向補償，使點選的歌詞立即對齊。
            const positionMs = Math.max(0, Math.min(
                this.currentTrack.duration,
                lyricTime - this.lyricsTimeOffset
            ));
            this.seekTo(positionMs);
        });

        // 新功能按鈕事件
        this.shuffleBtn?.addEventListener('click', () => {
            this.toggleShuffle();
        });

        this.repeatBtn?.addEventListener('click', () => {
            this.toggleRepeat();
        });

        this.addToPlaylistBtn?.addEventListener('click', () => {
            this.toggleLikedSongs();
        });

        this.playlistBtn?.addEventListener('click', () => {
            // 重置 Tab 到「播放佇列」
            document.querySelectorAll('.playlist-tab').forEach(t => t.classList.remove('active'));
            document.querySelector('.playlist-tab[data-tab="queue"]')?.classList.add('active');
            this.showPlaylistModal();
        });

        this.devicesBtn?.addEventListener('click', () => {
            this.showDevicesModal();
        });
        document.getElementById('soloist-connect-btn')?.addEventListener('click', () => {
            this.toggleSoloistConnection();
        });
        document.getElementById('soloist-launch-open')?.addEventListener('click', () => {
            const form = document.getElementById('soloist-launch-form');
            if (form) form.hidden = !form.hidden;
            if (form && !form.hidden) document.getElementById('soloist-api-key')?.focus();
        });
        document.getElementById('soloist-launch-cancel')?.addEventListener('click', () => {
            const form = document.getElementById('soloist-launch-form');
            if (form) form.hidden = true;
            const keyInput = document.getElementById('soloist-api-key');
            if (keyInput) keyInput.value = '';
        });
        document.getElementById('soloist-launch-submit')?.addEventListener('click', () => {
            this.startSoloistFromPage();
        });

        // 音樂搜尋按鈕
        this.musicSearchBtn = document.getElementById('music-search-btn');
        this.musicSearchBtn?.addEventListener('click', () => {
            this.showMusicSearchModal();
        });

        // 播放清單 Tab 切換
        document.querySelectorAll('.playlist-tab').forEach(tab => {
            tab.addEventListener('click', () => {
                document.querySelectorAll('.playlist-tab').forEach(t => t.classList.remove('active'));
                tab.classList.add('active');
                if (tab.dataset.tab === 'queue') {
                    this.showPlaylistModal();
                } else {
                    this.showBrowsePlaylistsModal();
                }
            });
        });

        // 增強功能按鈕事件
        this.shareSongBtn?.addEventListener('click', () => {
            this.copySongLink();
        });

        this.addToPlaylistsBtn?.addEventListener('click', () => {
            this.showUserPlaylistsModal();
        });

        this.exportLyricsBtn?.addEventListener('click', () => {
            this.showExportLyricsOptionsModal();
        });

        // 模態框關閉事件
        this.closePlaylistModalBtn?.addEventListener('click', () => {
            this.playlistModal.style.display = 'none';
        });

        this.closeDevicesModalBtn?.addEventListener('click', () => {
            this.devicesModal.style.display = 'none';
        });

        // 音樂搜尋模態框關閉
        document.getElementById('close-music-search-modal')?.addEventListener('click', () => {
            document.getElementById('music-search-modal').style.display = 'none';
        });

        // 播放清單選擇模態框關閉
        document.getElementById('close-play-playlist-modal')?.addEventListener('click', () => {
            document.getElementById('play-playlist-modal').style.display = 'none';
        });

        this.closeUserPlaylistsModalBtn?.addEventListener('click', () => {
            this.userPlaylistsModal.style.display = 'none';
        });

        this.closeExportModalBtn?.addEventListener('click', () => {
            this.exportLyricsOptionsModal.style.display = 'none';
        });

        // 匯出選項按鈕
        this.exportWbwBtn?.addEventListener('click', () => {
            this.exportLyrics('syllabic');
            this.exportLyricsOptionsModal.style.display = 'none';
        });

        this.exportLrcBtn?.addEventListener('click', () => {
            this.exportLyrics('lrc');
            this.exportLyricsOptionsModal.style.display = 'none';
        });

        // 點擊模態框背景關閉
        this.playlistModal?.addEventListener('click', (e) => {
            if (e.target === this.playlistModal) {
                this.playlistModal.style.display = 'none';
            }
        });

        this.devicesModal?.addEventListener('click', (e) => {
            if (e.target === this.devicesModal) {
                this.devicesModal.style.display = 'none';
            }
        });

        this.userPlaylistsModal?.addEventListener('click', (e) => {
            if (e.target === this.userPlaylistsModal) {
                this.userPlaylistsModal.style.display = 'none';
            }
        });

        this.exportLyricsOptionsModal?.addEventListener('click', (e) => {
            if (e.target === this.exportLyricsOptionsModal) {
                this.exportLyricsOptionsModal.style.display = 'none';
            }
        });

        // 歌詞時間控制按鈕事件
        document.getElementById('lyrics-fast-btn')?.addEventListener('click', () => {
            this.adjustLyricsOffset(-100); // 快0.1秒
        });

        document.getElementById('lyrics-reset-btn')?.addEventListener('click', () => {
            this.resetLyricsOffset(); // 重置
        });

        document.getElementById('lyrics-slow-btn')?.addEventListener('click', () => {
            this.adjustLyricsOffset(100); // 慢0.1秒
        });

        // 歌詞搜尋按鈕事件
        document.getElementById('search-lyrics-btn')?.addEventListener('click', () => {
            this.showLyricsSearchModal();
        });

        // 歌詞搜尋模態框事件
        document.getElementById('close-lyrics-search-modal')?.addEventListener('click', () => {
            this.hideLyricsSearchModal();
        });

        document.getElementById('do-search-btn')?.addEventListener('click', () => {
            this.performLyricsSearch();
        });

        document.getElementById('search-current-btn')?.addEventListener('click', () => {
            this.searchCurrentTrackLyrics();
        });

        // 搜尋輸入框回車事件
        document.getElementById('lyrics-search-input')?.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.performLyricsSearch();
            }
        });

        // 點擊模態框背景關閉
        document.getElementById('lyrics-search-modal')?.addEventListener('click', (e) => {
            if (e.target.id === 'lyrics-search-modal') {
                this.hideLyricsSearchModal();
            }
        });

        // 響應式檢測
        window.addEventListener('resize', () => {
            const wasMobile = this.isMobile;
            this.isMobile = window.innerWidth <= 767;

            if (wasMobile !== this.isMobile) {
                this.updateMobileLayout();
            }
        });

        // 歌詞控制面板自動顯示/隱藏
        this.initLyricsControlsAutoHide();

        // 手機版歌詞控制觸發按鈕事件
        this.initMobileLyricsControlsTrigger();

        // 初始化手機滑動手勢
        this.initMobileSwipeGestures();

        // 初始化下一首歌曲預覽設定
        this.initNextSongPreviewSettings();

        // 初始化预览检查时间戳
        this.lastPreviewCheck = 0;

        // 初始化播放器元素引用
        this.playerSection = document.querySelector('.player-section');

        // 初始化自动登录防护
        this.lastAutoLoginAttempt = 0;
        this.consecutiveAuthErrors = 0;

        // 初始化同步控制事件
        this.initSyncControlEvents();

        // 初始化手機版歌詞控制
        this.initMobileLyricsControls();
    }

    // 初始化下一首歌曲預覽設定
    initNextSongPreviewSettings() {
        // 設定按鈕事件
        this.togglePreviewSettings?.addEventListener('click', (e) => {
            e.stopPropagation();
            this.togglePreviewSettingsDropdown();
        });

        // 點擊外部關閉下拉菜單
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.preview-settings-section')) {
                this.hidePreviewSettingsDropdown();
            }
        });

        // 監聽設定變更
        document.querySelectorAll('input[name="preview-mode"]').forEach(radio => {
            radio.addEventListener('change', (e) => {
                if (e.target.checked) {
                    this.updateNextSongPreviewMode(e.target.value);
                }
            });
        });

        // 恢復保存的設定
        this.restoreNextSongPreviewSettings();

        // 添加調試功能，按下 Ctrl+Shift+N 來測試下一首歌曲預覽
        document.addEventListener('keydown', (e) => {
            if (e.ctrlKey && e.shiftKey && e.key === 'N') {
                this.testNextSongPreview();
            }
        });
    }

    // 切換預覽設定下拉菜單
    togglePreviewSettingsDropdown() {
        const isVisible = this.previewSettingsDropdown.style.display === 'block';
        if (isVisible) {
            this.hidePreviewSettingsDropdown();
        } else {
            this.showPreviewSettingsDropdown();
        }
    }

    // 顯示預覽設定下拉菜單
    showPreviewSettingsDropdown() {
        this.previewSettingsDropdown.style.display = 'block';
    }

    // 隱藏預覽設定下拉菜單
    hidePreviewSettingsDropdown() {
        this.previewSettingsDropdown.style.display = 'none';
    }

    // 更新下一首歌曲預覽模式
    updateNextSongPreviewMode(mode) {
        this.nextSongPreviewMode = mode;
        localStorage.setItem('nextSongPreviewMode', mode);
        this.log(`🎵 下一首歌曲預覽模式已更新: ${mode}`);

        // 立即應用新設定
        this.applyNextSongPreviewMode();
        this.hidePreviewSettingsDropdown();
    }

    // 恢復下一首歌曲預覽設定
    restoreNextSongPreviewSettings() {
        const savedMode = this.nextSongPreviewMode;
        const radioBtn = document.querySelector(`input[name="preview-mode"][value="${savedMode}"]`);
        if (radioBtn) {
            radioBtn.checked = true;
        }
        this.applyNextSongPreviewMode();
    }

    // 應用下一首歌曲預覽模式
    applyNextSongPreviewMode() {
        if (this.nextSongPreviewMode === 'never') {
            this.hideNextSongPreview();
        } else if (this.nextSongPreviewMode === 'always' && this.nextSongData) {
            this.showNextSongPreview();
        } else {
            // 其他模式會在 processTrackData 中處理
            this.scheduleNextSongPreview();
        }
    }

    // 顯示下一首歌曲預覽
    showNextSongPreview() {
        this.log(`🎵 準備顯示下一首預覽 - 模式: ${this.nextSongPreviewMode}, 有數據: ${!!this.nextSongData}`);

        if (this.nextSongPreviewMode === 'never' || !this.nextSongData) {
            this.log(`⏸️ 跳過顯示 - 模式為never或無數據`);
            return;
        }

        // 更新預覽內容
        this.updateNextSongPreviewContent();

        // 顯示預覽with動畫
        if (this.nextSongPreview) {
            // 移除之前的动画类
            this.nextSongPreview.classList.remove('slide-out');
            // 显示元素
            this.nextSongPreview.style.display = 'block';
            // 添加滑入动画
            this.nextSongPreview.classList.add('slide-in');
            this.isNextSongPreviewShown = true;
            this.log(`✅ 下一首預覽已顯示: ${this.nextSongData.name || 'Unknown'}`);
        } else {
            this.log(`❌ 找不到預覽UI元素`);
        }
    }

    // 更新下一首預覽
    updateNextTrackPreview() {
        // 獲取下一首歌曲信息並更新預覽
        if (this.currentTrack && this.currentTrack.queue && this.currentTrack.queue.length > 0) {
            const nextTrack = this.currentTrack.queue[0];
            this.nextSongData = {
                id: nextTrack.id,
                name: nextTrack.name || '',
                artist: nextTrack.artists?.map(a => a.name).join(', ') || nextTrack.artist || '',
                image: nextTrack.image || nextTrack.album?.images?.[0]?.url || null
            };

            // 更新預覽內容
            this.updateNextTrackPreviewContent();
        }

        // 根據設定處理預覽顯示
        if (this.nextSongPreviewMode === 'always') {
            this.showNextSongPreviewAlways();
        } else {
            // 清除現有的預覽定時器並重新安排
            if (this.nextSongPreviewTimeout) {
                clearTimeout(this.nextSongPreviewTimeout);
                this.nextSongPreviewTimeout = null;
            }
            this.isNextSongPreviewShown = false;

            // 如果音樂正在播放，安排下一首預覽
            if (this.currentTrack?.isPlaying && this.nextSongPreviewMode !== 'never') {
                this.scheduleNextSongPreview();
            }
        }
    }

    // 隱藏下一首歌曲預覽
    hideNextSongPreview() {
        if (this.nextSongPreview && this.isNextSongPreviewShown) {
            // 添加滑出动画
            this.nextSongPreview.classList.remove('slide-in');
            this.nextSongPreview.classList.add('slide-out');

            // 动画完成后隐藏元素
            setTimeout(() => {
                if (this.nextSongPreview) {
                    this.nextSongPreview.style.display = 'none';
                    this.nextSongPreview.classList.remove('slide-out');
                }
            }, 500); // 对应动画时长

            this.isNextSongPreviewShown = false;
        }

        // 清除定時器
        if (this.nextSongPreviewTimeout) {
            clearTimeout(this.nextSongPreviewTimeout);
            this.nextSongPreviewTimeout = null;
        }
    }

    // 更新下一首歌曲預覽內容
    updateNextSongPreviewContent() {
        if (!this.nextSongData) {
            this.log('⚠️ 无下一首数据，跳过内容更新');
            return;
        }

        const { name, artists, album, artist, image, lyricsPreview } = this.nextSongData;
        this.log(`📝 更新下一首预览内容: ${name} - ${artist || (artists ? artists[0]?.name : 'Unknown')}`);

        if (this.nextSongTitle) {
            const songName = name || '';
            this.nextSongTitle.textContent = typeof convertToTraditional === 'function' ?
                convertToTraditional(songName) : songName;
        }

        if (this.nextSongArtist) {
            const artistNames = artist || (artists ? artists.map(a => a.name).join(', ') : '');
            this.nextSongArtist.textContent = typeof convertToTraditional === 'function' ?
                convertToTraditional(artistNames) : artistNames;
        }

        // 添加歌詞預覽顯示
        const lyricsPreviewElement = document.getElementById('next-song-lyrics-preview');
        if (lyricsPreviewElement) {
            if (lyricsPreview && lyricsPreview.trim()) {
                lyricsPreviewElement.textContent = lyricsPreview;
                lyricsPreviewElement.style.display = 'block';
            } else {
                lyricsPreviewElement.style.display = 'none';
            }
        }

        if (this.nextSongCover) {
            const coverUrl = image || (album && album.images && album.images.length > 0 ? album.images[0].url : null);
            if (coverUrl) {
                this.nextSongCover.src = window.coverProxyUrl(coverUrl);
            } else {
                this.nextSongCover.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIGZpbGw9Im5vbmUiIHZpZXdCb3g9IjAgMCA0MCA0MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCBkPSJNMjAgMGMxMSAwIDIwIDkgMjAgMjBzLTkgMjAtMjAgMjBTMCAzMSAwIDIwIDkgMCAyMCAweiIgZmlsbD0iIzMzMzMzMyIvPjx0ZXh0IHg9IjIwIiB5PSIyNSIgZm9udC1mYW1pbHk9IkFyaWFsIiBmb250LXNpemU9IjE0IiBmaWxsPSIjNjY2IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj7wn465PC90ZXh0Pjwvc3ZnPg==';
            }
        }
    }

    // 安排下一首歌曲預覽（使用自定义进度）
    scheduleNextSongPreviewWithProgress(customProgress) {
        this.log(`🎵 安排下一首預覽 (自定義進度) - 模式: ${this.nextSongPreviewMode}`);

        if (!this.currentTrack || this.nextSongPreviewMode === 'never') {
            this.log(`⏸️ 跳過預覽安排 - 無歌曲或模式為never`);
            return;
        }

        const currentTime = customProgress || 0;
        const duration = this.currentTrack.duration || 0;

        this.log(`⏰ 時間信息 (自定義) - 當前: ${Math.floor(currentTime / 1000)}s, 總長: ${Math.floor(duration / 1000)}s`);

        if (duration === 0) {
            this.log(`❌ 歌曲時長為0，跳過預覽`);
            return;
        }

        const remainingTime = duration - currentTime;
        this.log(`⏳ 剩餘時間: ${Math.floor(remainingTime / 1000)}秒`);

        // 根據預覽模式決定顯示時機
        let showAtSeconds = 10; // 預設10秒
        if (this.nextSongPreviewMode === '20') showAtSeconds = 20;
        else if (this.nextSongPreviewMode === '30') showAtSeconds = 30;

        const showAtMs = showAtSeconds * 1000;

        this.log(`🎯 下一首數據狀態: ${this.nextSongData ? '有數據' : '無數據'}`);

        if (this.nextSongPreviewMode === 'always') {
            // 始終顯示模式
            this.log(`🔄 始終顯示模式`);
            if (this.nextSongData && !this.isNextSongPreviewShown) {
                this.showNextSongPreview();
            }
        } else if (remainingTime <= showAtMs && remainingTime > 0 && !this.isNextSongPreviewShown) {
            // 時間到了立即顯示 - 增加remainingTime > 0的检查
            this.log(`⏰ 時間已到，立即顯示預覽 (剩餘${Math.floor(remainingTime / 1000)}s <= ${showAtSeconds}s)`);
            if (this.nextSongData) {
                this.showNextSongPreview();
            } else {
                this.log(`⚠️ 無下一首數據，無法顯示預覽`);
            }
        } else if (remainingTime > showAtMs && this.isNextSongPreviewShown) {
            // 如果剩余时间还很多但预览已显示，隐藏它
            this.log(`⏰ 剩餘時間較多，隐藏預覽 (剩餘${Math.floor(remainingTime / 1000)}s > ${showAtSeconds}s)`);
            this.hideNextSongPreview();
        } else {
            this.log(`ℹ️ 不滿足顯示條件 - 剩餘${Math.floor(remainingTime / 1000)}s, 需要${showAtSeconds}s, 已顯示: ${this.isNextSongPreviewShown}`);
        }
    }

    // 安排下一首歌曲預覽
    scheduleNextSongPreview() {
        this.log(`🎵 安排下一首預覽 - 模式: ${this.nextSongPreviewMode}`);

        if (!this.currentTrack || this.nextSongPreviewMode === 'never') {
            this.log(`⏸️ 跳過預覽安排 - 無歌曲或模式為never`);
            return;
        }

        // 清除之前的定時器
        if (this.nextSongPreviewTimeout) {
            clearTimeout(this.nextSongPreviewTimeout);
            this.nextSongPreviewTimeout = null;
        }

        const currentTime = this.currentTrack.progress || 0;
        const duration = this.currentTrack.duration || 0;

        this.log(`⏰ 時間信息 - 當前: ${Math.floor(currentTime / 1000)}s, 總長: ${Math.floor(duration / 1000)}s`);

        if (duration === 0) {
            this.log(`❌ 歌曲時長為0，跳過預覽`);
            return;
        }

        const remainingTime = duration - currentTime;
        this.log(`⏳ 剩餘時間: ${Math.floor(remainingTime / 1000)}秒`);

        // 根據預覽模式決定顯示時機
        let showAtSeconds = 10; // 預設10秒
        if (this.nextSongPreviewMode === '20') showAtSeconds = 20;
        else if (this.nextSongPreviewMode === '30') showAtSeconds = 30;

        const showAtMs = showAtSeconds * 1000;

        this.log(`🎯 下一首數據狀態: ${this.nextSongData ? '有數據' : '無數據'}`);

        if (this.nextSongPreviewMode === 'always') {
            // 始終顯示模式
            this.log(`🔄 始終顯示模式`);
            if (this.nextSongData) {
                this.showNextSongPreview();
            } else {
                this.log(`⚠️ 無下一首數據，無法顯示預覽`);
            }
        } else if (remainingTime <= showAtMs && !this.isNextSongPreviewShown) {
            // 時間到了立即顯示
            this.log(`⏰ 時間已到，立即顯示預覽 (剩餘${Math.floor(remainingTime / 1000)}s <= ${showAtSeconds}s)`);
            if (this.nextSongData) {
                this.showNextSongPreview();
            } else {
                this.log(`⚠️ 無下一首數據，無法顯示預覽`);
            }
        } else if (remainingTime > showAtMs) {
            // 設定定時器在指定時間顯示
            const timeToShow = remainingTime - showAtMs;
            this.log(`⏰ 設定定時器 - ${Math.floor(timeToShow / 1000)}秒後顯示預覽`);
            this.nextSongPreviewTimeout = setTimeout(() => {
                this.log(`⏰ 定時器觸發，檢查下一首數據`);
                if (this.nextSongData) {
                    this.showNextSongPreview();
                } else {
                    this.log(`⚠️ 定時器觸發時無下一首數據`);
                }
            }, timeToShow);
        } else {
            this.log(`ℹ️ 不滿足顯示條件 - 剩餘${Math.floor(remainingTime / 1000)}s, 需要${showAtSeconds}s, 已顯示: ${this.isNextSongPreviewShown}`);
        }
    }

    // 獲取下一首歌曲信息
    async fetchNextSongData() {
        // 客戶端快取：15 秒內不重複請求
        if (this._lastQueueFetch && (Date.now() - this._lastQueueFetch < 15000)) {
            return !!this.nextSongData;
        }
        try {
            const headers = {};
            if (this.sessionId) {
                headers['X-Session-Id'] = this.sessionId;
            }

            const response = await fetch(`${this.apiBase}/api/player/queue`, {
                headers,
                credentials: 'same-origin'
            });

            if (response.ok) {
                this._lastQueueFetch = Date.now();
                const queueData = await response.json();
                if (queueData.queue && queueData.queue.length > 0) {
                    this.nextSongData = queueData.queue[0];
                    this.log('🎵 獲取下一首歌曲信息成功');
                    return true;
                }
            }
        } catch (error) {
            this.log(`❌ 獲取下一首歌曲信息失敗: ${error.message}`);
        }

        this.nextSongData = null;
        return false;
    }

    // 測試下一首歌曲預覽功能（調試用）
    testNextSongPreview() {
        this.log('🧪 測試下一首歌曲預覽功能');

        // 如果有當前歌曲，使用它作為測試數據
        if (this.currentTrack && this.currentTrack.item) {
            this.nextSongData = {
                name: this.currentTrack.item.name + ' (下一首)',
                artists: this.currentTrack.item.artists,
                album: this.currentTrack.item.album
            };
        } else {
            // 創建默認測試數據
            this.nextSongData = {
                name: '測試歌曲 - 下一首預覽',
                artists: [{ name: '測試藝人' }],
                album: {
                    images: [{ url: 'https://via.placeholder.com/300x300/1db954/ffffff?text=Next+Song' }]
                }
            };
        }

        // 強制顯示預覽
        this.showNextSongPreview();

        // 顯示提示
        const testDiv = document.createElement('div');
        testDiv.style.cssText = `
            position: fixed;
            bottom: 20px;
            right: 20px;
            background: rgba(29, 185, 84, 0.9);
            color: white;
            padding: 12px 20px;
            border-radius: 8px;
            z-index: 2000;
            font-size: 14px;
            font-weight: 500;
        `;
        testDiv.innerHTML = '🧪 測試下一首歌曲預覽<br>按 Ctrl+Shift+N 測試 | 按 Ctrl+Shift+H 隱藏';
        document.body.appendChild(testDiv);

        setTimeout(() => {
            if (testDiv.parentNode) {
                testDiv.parentNode.removeChild(testDiv);
            }
        }, 3000);
    }

    // 隱藏測試預覽（調試用）
    hideTestNextSongPreview() {
        this.hideNextSongPreview();
        this.nextSongData = null;
        this.log('🧪 隱藏測試預覽');
    }

    // 更新播放按鈕狀態（不影響專輯背景）
    updatePlayButtonState(isPlaying) {
        if (this.playPauseBtn && this.playIcon && this.pauseIcon) {
            if (isPlaying) {
                this.playIcon.style.display = 'none';
                this.pauseIcon.style.display = 'block';
                this.playPauseBtn.classList.add('playing');
            } else {
                this.playIcon.style.display = 'block';
                this.pauseIcon.style.display = 'none';
                this.playPauseBtn.classList.remove('playing');
            }
            this.log(`🎮 播放按鈕狀態已更新: ${isPlaying ? '暫停按鈕' : '播放按鈕'}`);
        }
        // 更新系統媒體傳輸控制播放狀態
        this.updateMediaSessionState();
    }

    // 確保專輯背景容器保持可見
    ensureAlbumBackgroundVisible() {
        const bgContainer = document.getElementById('album-bg-container');
        if (bgContainer) {
            // 確保背景容器不會因為播放狀態改變而消失
            bgContainer.style.display = 'block';
            bgContainer.style.visibility = 'visible';
            this.log('🖼️ 確保專輯背景容器保持可見');
        }
    }

    // 確保播放器區域在有歌曲時保持可見（即使暫停播放）
    ensurePlayerSectionVisible() {
        if (this.currentTrack) {
            // 只要有當前歌曲，就顯示播放器區域
            if (this.playerSection.style.display === 'none') {
                this.playerSection.style.display = 'grid';
                this.authSection.style.display = 'none';
                this.log('🎵 強制顯示播放器區域 - 有當前歌曲');
                this._reapplyLyricStyleSettings();
            }
        }
    }

    // 強化版 Session 保護機制
    protectSession() {
        if (!this.sessionId) return;

        // 定期備份 Session ID 到多個位置
        try {
            localStorage.setItem('spotify_session_backup', this.sessionId);
            sessionStorage.setItem('spotify_session_backup', this.sessionId);

            // 在內存中也保持引用
            this._sessionIdBackup = this.sessionId;
        } catch (error) {
            this.log(`⚠️ Session 備份失敗: ${error.message}`);
        }
    }

    // Session 恢復機制
    recoverSession() {
        if (this.sessionId) return true;

        // 嘗試從多個位置恢復
        const sources = [
            () => localStorage.getItem('spotify_session_id'),
            () => localStorage.getItem('spotify_session_backup'),
            () => sessionStorage.getItem('spotify_session_backup'),
            () => this._sessionIdBackup
        ];

        for (const getSession of sources) {
            try {
                const recoveredSession = getSession();
                if (recoveredSession) {
                    this.sessionId = recoveredSession;
                    this.log(`✅ Session 已從備份恢復: ${this.sessionId.substring(0, 8)}...`);
                    this.protectSession();
                    return true;
                }
            } catch (error) {
                this.log(`⚠️ Session 恢復嘗試失敗: ${error.message}`);
            }
        }

        return false;
    }

    async checkAuthStatus() {
        try {
            // 確保有 sessionId 才進行檢查
            if (!this.sessionId) {
                const storedSessionId = localStorage.getItem('spotify_session_id');
                if (storedSessionId) {
                    this.sessionId = storedSessionId;
                    this.log(`🔄 checkAuthStatus 恢復 sessionId: ${this.sessionId.substring(0, 8)}...`);
                } else {
                    this.log('ℹ️ checkAuthStatus 沒有 sessionId，顯示登入頁面');
                    this.showAuthSection();
                    return;
                }
            }

            const headers = {};
            if (this.sessionId) {
                headers['X-Session-Id'] = this.sessionId;
                this.log(`🔍 使用 sessionId 檢查認證狀態: ${this.sessionId.substring(0, 8)}...`);
            }

            const response = await fetch('/api/auth-status', { headers });
            const data = await response.json();

            if (data.authenticated) {
                // 重置錯誤計數器
                this.consecutiveAuthErrors = 0;

                if (data.sessionId && !this.sessionId) {
                    this.sessionId = data.sessionId;
                    localStorage.setItem('spotify_session_id', this.sessionId);
                    try {
                        localStorage.setItem('spotify_session_data', JSON.stringify({ sessionId: this.sessionId, savedAt: Date.now() }));
                    } catch (e) { }
                    this.log(`✅ 從服務端獲得新 sessionId: ${this.sessionId.substring(0, 8)}...`);
                }
                this.log('✅ 認證狀態有效，啟動播放器');
                this.showPlayerSection();

                // 立即進行一次檢查，然後啟動定時器
                this.log('🚀 立即執行首次當前歌曲檢查');
                this.checkCurrentTrackWithRateLimit();

                this.startTracking();
                this.startTokenRefreshTimer();
            } else {
                this.log('❌ 認證狀態無效');
                this.showAuthSection();
                this.showSessionExpiredMessage();
                this.scheduleAutoLogin();
            }
        } catch (error) {
            this.log(`❌ 檢查認證狀態失敗: ${error.message}`);
            this.showAuthSection();
        }
    }

    async handleAuthError() {
        // 防止重複處理認證錯誤
        if (this.isHandlingAuthError) {
            this.log('⏳ 正在處理認證錯誤，跳過重複請求');
            return false;
        }

        this.isHandlingAuthError = true;
        this.log('🔍 處理認證錯誤...');

        try {
            // 檢查是否有 sessionId，如果沒有嘗試從 localStorage 恢復
            if (!this.sessionId) {
                const storedSessionId = localStorage.getItem('spotify_session_id');
                if (storedSessionId) {
                    this.sessionId = storedSessionId;
                    this.log(`🔄 從 localStorage 恢復 sessionId: ${this.sessionId.substring(0, 8)}...`);
                } else {
                    this.log('ℹ️ 沒有 sessionId，需要重新登入');
                    this.showAuthSection();
                    localStorage.removeItem('spotify_session_id');
                    return false;
                }
            }

            // 靜默檢查認證狀態，不改變UI
            const response = await fetch('/api/auth-status', {
                headers: { 'X-Session-Id': this.sessionId }
            });

            if (!response.ok) {
                if (response.status === 401) {
                    this.log('🔑 認證狀態檢查返回 401，嘗試等待服務端刷新...');
                    // 等待服務端可能的 token 刷新
                    await new Promise(resolve => setTimeout(resolve, 3000));

                    // 再次嘗試檢查
                    try {
                        const retryResponse = await fetch('/api/auth-status', {
                            headers: { 'X-Session-Id': this.sessionId }
                        });

                        if (retryResponse.ok) {
                            const retryData = await retryResponse.json();
                            if (retryData.authenticated) {
                                this.log('✅ 服務端 token 刷新成功');
                                return true;
                            }
                        }
                    } catch (retryError) {
                        this.log(`❌ 重試認證檢查失敗: ${retryError.message}`);
                    }
                }

                this.log('❌ 認證狀態檢查失敗，需要重新登入');
                this.showAuthSection();
                this.stopTracking();
                localStorage.removeItem('spotify_session_id');
                this.sessionId = null;
                return false;
            }

            const data = await response.json();

            if (!data.authenticated) {
                this.log('❌ Session 已失效，需要重新登入');
                this.showAuthSection();
                this.scheduleAutoLogin();
                this.stopTracking();
                localStorage.removeItem('spotify_session_id');
                this.sessionId = null;
                return false;
            }

            this.log('✅ Session 有效，等待服務端 token 刷新...');

            // 等待服務端處理 token 刷新，不顯示登入頁面
            await new Promise(resolve => setTimeout(resolve, 2000));

            this.log('✅ 認證錯誤處理完成，繼續正常操作');
            return true;

        } catch (error) {
            this.log(`❌ 認證處理失敗: ${error.message}`);
            // 只有在真正失敗時才顯示登入頁面
            this.showAuthSection();
            this.stopTracking();
            localStorage.removeItem('spotify_session_id');
            this.sessionId = null;
            return false;
        } finally {
            // 重置認證處理狀態，延長時間避免頻繁重試
            setTimeout(() => {
                this.isHandlingAuthError = false;
            }, 5000); // 5秒後允許再次處理認證錯誤
        }
    }

    updateLikeButtonState(isLiked) {
        if (this.addToPlaylistBtn) {
            this.addToPlaylistBtn.classList.toggle('active', isLiked);
            this.addToPlaylistBtn.classList.toggle('liked', isLiked);

            if (isLiked) {
                this.addToPlaylistBtn.title = '點擊從喜歡的歌曲中移除';
                this.addToPlaylistBtn.innerHTML = '❤️';
                // 添加動畫效果
                this.addToPlaylistBtn.style.animation = 'heartbeat 0.6s ease-in-out';
                setTimeout(() => {
                    if (this.addToPlaylistBtn) {
                        this.addToPlaylistBtn.style.animation = '';
                    }
                }, 600);
            } else {
                this.addToPlaylistBtn.title = '點擊加入喜歡的歌曲';
                this.addToPlaylistBtn.innerHTML = '🤍';
            }
        }
    }

    showAuthSection() {
        this.authSection.style.display = 'flex';
        this.playerSection.style.display = 'none';
        this.updateStatus('spotify', false);
        this._reapplyLyricStyleSettings();

        // 自動觸發自動登入（每次顯示登入畫面都會觸發）
        if (this.autoLoginEnabled) {
            this.log('🚀 回到登入畫面，自動觸發自動登入...');
            // 重置自動登入標記，允許重新嘗試
            this.autoLoginAttempted = false;
            this.lastAutoLoginAttempt = 0; // 允許立即重試
            // 立即觸發自動登入
            setTimeout(() => {
                this.scheduleAutoLogin();
            }, 500); // 縮短延遲以提供更快的響應
        }
    }

    showPlayerSection() {
        this.log('🎪 顯示播放器界面');
        this.authSection.style.display = 'none';
        this.playerSection.style.display = 'grid';
        this.log('🎵 播放器區域已顯示');

        // 檢查播放器界面是否正確顯示
        const playerVisible = this.playerSection.style.display === 'grid';
        const authHidden = this.authSection.style.display === 'none';

        this.log(`📊 界面狀態: player=${playerVisible}, auth=${authHidden}`);

        this.updateStatus('spotify', true);
        this._reapplyLyricStyleSettings();
    }

    showNoMusicSection(message = null) {
        this.authSection.style.display = 'none';
        this.log('🚫 顯示無音樂狀態（保留播放器控制項）');
        // 🔧 修正：不要隱藏 playerSection，否則搜尋、播放清單、設備按鈕全部消失
        if (this.playerSection.style.display === 'none') {
            this.playerSection.style.display = 'grid';
        }

        this.updateStatus('spotify', true);
        this._reapplyLyricStyleSettings();
        // 🔧 修正：不清空 currentTrack，避免 API 短暫無數據時誤判為新歌
        // 只更新播放狀態，保留歌曲資訊供下次輪詢比對
    }

    // 統一建立追蹤計時器，startTracking / restartTracking 共用，避免兩處各自維護一份 setInterval 邏輯
    _createTrackingInterval() {
        if (this.updateInterval) {
            clearInterval(this.updateInterval);
        }
        this.updateInterval = setInterval(() => {
            this.debugLog(`⏰ 定時檢查觸發 (間隔: ${this.currentCheckInterval}ms)`);
            this.checkCurrentTrackWithRateLimit();
        }, this.currentCheckInterval);
    }

    startTracking() {
        this.log(`🔄 開始追蹤當前播放狀態，間隔: ${this.currentCheckInterval}ms`);
        this.checkCurrentTrackWithRateLimit();
        this._createTrackingInterval();
        this.log(`✅ 追蹤定時器已設置`);
    }

    // 重新啟動追蹤（用於動態調整間隔）
    restartTracking() {
        this._createTrackingInterval();
    }

    // 動態調整輪詢間隔
    adjustPollingInterval() {
        const newInterval = this.baseCheckInterval;

        if (newInterval !== this.currentCheckInterval) {
            this.currentCheckInterval = newInterval;
            this.log(`🔄 調整輪詢間隔為 ${newInterval / 1000} 秒`);
            this.restartTracking();
        }
    }

    stopTracking() {
        if (this.updateInterval) {
            clearInterval(this.updateInterval);
            this.updateInterval = null;
        }
        if (this.lyricsUpdateTimeout) {
            clearTimeout(this.lyricsUpdateTimeout);
            this.lyricsUpdateTimeout = null;
        }
        if (this.nextTrackPreviewTimeout) {
            clearTimeout(this.nextTrackPreviewTimeout);
            this.nextTrackPreviewTimeout = null;
        }
        if (this.nextSongPreviewTimeout) {
            clearTimeout(this.nextSongPreviewTimeout);
            this.nextSongPreviewTimeout = null;
        }
        if (this.lyricsLoadTimeout) {
            clearTimeout(this.lyricsLoadTimeout);
            this.lyricsLoadTimeout = null;
        }
        if (this.tokenRefreshInterval) {
            clearInterval(this.tokenRefreshInterval);
            this.tokenRefreshInterval = null;
        }
        if (this.autoLoginInterval) {
            clearInterval(this.autoLoginInterval);
            this.autoLoginInterval = null;
        }
    }

    startTokenRefreshTimer() {
        // 每 30 分鐘檢查一次 token 狀態
        this.tokenRefreshInterval = setInterval(() => {
            this.proactiveTokenRefresh();
        }, 30 * 60 * 1000); // 30 分鐘

        this.log('🔄 Token 刷新定時器已啟動 (每 30 分鐘檢查一次)');
    }

    // 自動登入定時器 - 每 30 分鐘更新一次 session (降低頻率)
    startAutoLoginTimer() {
        if (!this.autoLoginEnabled) return;

        this.autoLoginInterval = setInterval(() => {
            this.log('⏰ 30分鐘 Session 靜默檢查');
            this.performQuietSessionCheck();
        }, 30 * 60 * 1000); // 30 分鐘

        this.log('🔄 Session 更新定時器已啟動 (每 30 分鐘檢查一次)');
    }

    // 執行自動登入
    async performAutoLogin() {
        if (!this.autoLoginEnabled) return;

        this.log('🔐 開始自動登入流程...');

        try {
            // 檢查當前認證狀態
            const authResponse = await fetch('/api/auth-status', {
                headers: this.sessionId ? { 'X-Session-Id': this.sessionId } : {}
            });

            const authData = await authResponse.json();

            if (!authData.authenticated) {
                this.log('🔑 認證已失效，觸發自動登入');
                // 如果未認證，自動觸發登入流程
                const authUrl = (window.__apiRouter && window.__apiRouter.authUrl) ? window.__apiRouter.authUrl() : '/api/auth';
                this.log(`🔗 自動重定向到登入頁面: ${authUrl}`);
                window.location.href = authUrl;
            } else {
                this.log('✅ 認證狀態正常，無需重新登入');
                // 可選：刷新當前播放狀態
                this.checkCurrentTrackWithRateLimit();
            }
        } catch (error) {
            this.log(`❌ 自動登入檢查失敗: ${error.message}`);
        }
    }

    // 執行 Session 刷新（每15分鐘）
    async performSessionRefresh() {
        if (!this.sessionId) {
            this.log('⚠️ 沒有 sessionId，跳過 Session 刷新');
            return;
        }

        this.log('🔄 開始 Session 刷新檢查...');

        try {
            // 顯示動態刷新效果
            this.showSessionRefreshAnimation();

            // 檢查當前認證狀態
            const authResponse = await fetch('/api/auth-status', {
                headers: { 'X-Session-Id': this.sessionId }
            });

            const authData = await authResponse.json();

            if (authData.authenticated) {
                this.log('✅ Session 仍然有效，刷新成功');
                // 更新最後刷新時間
                this.lastTokenRefresh = Date.now();

                // 如果有新的 sessionId，更新它
                if (authData.sessionId && authData.sessionId !== this.sessionId) {
                    this.sessionId = authData.sessionId;
                    localStorage.setItem('spotify_session_id', this.sessionId);
                    try {
                        localStorage.setItem('spotify_session_data', JSON.stringify({ sessionId: this.sessionId, savedAt: Date.now() }));
                    } catch (e) { }
                    this.log(`🔄 Session ID 已更新: ${this.sessionId.substring(0, 8)}...`);
                    if (this.authChannel) {
                        this.authChannel.postMessage({ type: 'session-update', sessionId: this.sessionId });
                    }
                }

                // 顯示成功動畫
                this.showSessionRefreshSuccess();

                // 主動觸發 token 刷新（類似自動登入）
                this.log('🔄 主動觸發 Token 刷新...');
                await this.triggerTokenRefresh();
            } else {
                this.log('⚠️ Session 已失效，需要重新認證');
                // 嘗試智能恢復
                const recovered = await this.attemptSmartRecovery();
                if (!recovered) {
                    this.log('❌ Session 刷新失敗，需要重新登入');
                    this.showSessionRefreshFailed();
                }
            }
        } catch (error) {
            this.log(`❌ Session 刷新失敗: ${error.message}`);
            this.showSessionRefreshFailed();
        }
    }

    // 主動觸發 Token 刷新（類似自動登入）
    async triggerTokenRefresh() {
        this.log('🔑 開始主動 Token 刷新流程...');

        try {
            // 嘗試一個輕量級的 API 調用來觸發服務端 token 刷新
            const response = await fetch(`${this.apiBase}/api/current-track`, {
                headers: { 'X-Session-Id': this.sessionId },
                credentials: 'same-origin'
            });

            if (response.status === 401) {
                this.log('⚠️ Token 需要刷新，嘗試自動恢復...');

                // 等待服務端可能的自動刷新
                await new Promise(resolve => setTimeout(resolve, 2000));

                // 再次嘗試
                const retryResponse = await fetch(`${this.apiBase}/api/current-track`, {
                    headers: { 'X-Session-Id': this.sessionId }
                });

                if (retryResponse.ok) {
                    this.log('✅ Token 自動刷新成功');
                    this.showTokenRefreshSuccess();
                } else {
                    this.log('⚠️ Token 自動刷新可能需要重新登入');
                }
            } else if (response.ok) {
                this.log('✅ Token 狀態良好，無需刷新');
            }
        } catch (error) {
            this.log(`❌ Token 刷新觸發失敗: ${error.message}`);
        }
    }

    // 顯示 Token 刷新成功
    showTokenRefreshSuccess() {
        const successDiv = document.createElement('div');
        successDiv.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: linear-gradient(135deg, #1db954, #1ed760);
            color: white;
            padding: 10px 16px;
            border-radius: 20px;
            box-shadow: 0 4px 12px rgba(29, 185, 84, 0.3);
            z-index: 1500;
            font-weight: 500;
            font-size: 12px;
            animation: tokenRefreshSuccess 0.4s ease-out;
        `;
        successDiv.innerHTML = '🔑 Token 已自動刷新';

        document.body.appendChild(successDiv);

        // 2秒後自動移除
        setTimeout(() => {
            if (successDiv.parentNode) {
                successDiv.style.animation = 'tokenRefreshSuccess 0.3s ease-in reverse';
                setTimeout(() => {
                    if (successDiv.parentNode) {
                        successDiv.parentNode.removeChild(successDiv);
                    }
                }, 300);
            }
        }, 2000);
    }

    // 顯示 Session 刷新動畫
    showSessionRefreshAnimation() {
        const refreshDiv = document.createElement('div');
        refreshDiv.id = 'session-refresh-animation';
        refreshDiv.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: linear-gradient(135deg, #1db954, #1ed760);
            color: white;
            padding: 12px 20px;
            border-radius: 25px;
            box-shadow: 0 4px 15px rgba(29, 185, 84, 0.3);
            z-index: 1500;
            font-weight: 500;
            font-size: 14px;
            animation: sessionRefreshPulse 2s ease-in-out infinite;
            display: flex;
            align-items: center;
            gap: 8px;
        `;
        refreshDiv.innerHTML = `
            <div class="refresh-spinner" style="
                width: 16px;
                height: 16px;
                border: 2px solid rgba(255,255,255,0.3);
                border-top: 2px solid white;
                border-radius: 50%;
                animation: spin 1s linear infinite;
            "></div>
            正在更新 Session...
        `;

        // 添加動畫樣式
        const style = document.createElement('style');
        style.textContent = `
            @keyframes sessionRefreshPulse {
                0%, 100% { opacity: 0.8; transform: scale(1); }
                50% { opacity: 1; transform: scale(1.05); }
            }
            @keyframes spin {
                0% { transform: rotate(0deg); }
                100% { transform: rotate(360deg); }
            }
        `;
        document.head.appendChild(style);

        document.body.appendChild(refreshDiv);

        // 2秒後自動移除
        setTimeout(() => {
            if (refreshDiv.parentNode) {
                refreshDiv.parentNode.removeChild(refreshDiv);
            }
        }, 2000);
    }

    // 顯示 Session 刷新成功
    showSessionRefreshSuccess() {
        const successDiv = document.createElement('div');
        successDiv.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: linear-gradient(135deg, #1db954, #1ed760);
            color: white;
            padding: 12px 20px;
            border-radius: 25px;
            box-shadow: 0 4px 15px rgba(29, 185, 84, 0.3);
            z-index: 1500;
            font-weight: 500;
            font-size: 14px;
            animation: sessionRefreshSuccess 0.5s ease-out;
        `;
        successDiv.innerHTML = '✅ Session 更新成功';

        document.body.appendChild(successDiv);

        // 1.5秒後自動移除
        setTimeout(() => {
            if (successDiv.parentNode) {
                successDiv.style.animation = 'sessionRefreshSuccess 0.3s ease-in reverse';
                setTimeout(() => {
                    if (successDiv.parentNode) {
                        successDiv.parentNode.removeChild(successDiv);
                    }
                }, 300);
            }
        }, 1500);
    }

    // 顯示 Session 刷新失敗
    showSessionRefreshFailed() {
        const failedDiv = document.createElement('div');
        failedDiv.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: linear-gradient(135deg, #ff4757, #ff3742);
            color: white;
            padding: 12px 20px;
            border-radius: 25px;
            box-shadow: 0 4px 15px rgba(255, 71, 87, 0.3);
            z-index: 1500;
            font-weight: 500;
            font-size: 14px;
            animation: sessionRefreshFailed 0.5s ease-out;
        `;
        failedDiv.innerHTML = '❌ Session 更新失敗';

        // 顯示自動登入提示
        scheduleAutoLogin();

        document.body.appendChild(failedDiv);

        // 3秒後自動移除
        setTimeout(() => {
            if (failedDiv.parentNode) {
                failedDiv.style.animation = 'sessionRefreshFailed 0.3s ease-in reverse';
                setTimeout(() => {
                    if (failedDiv.parentNode) {
                        failedDiv.parentNode.removeChild(failedDiv);
                    }
                }, 300);
            }
        }, 3000);
    }

    // 頁面載入後自動嘗試登入
    scheduleAutoLogin() {
        const now = Date.now();
        // 降低冷卻時間閾值，如果是強制重試或明顯已登出，則忽略冷卻
        const cooldown = 2000;

        // 檢查是否處於明顯的已登出狀態（無 Session ID 且認證區域可見）
        const isClearlyLoggedOut = !this.sessionId ||
            (this.authSection && getComputedStyle(this.authSection).display !== 'none');

        if (this.lastAutoLoginAttempt && (now - this.lastAutoLoginAttempt < cooldown)) {
            // 如果明顯已登出，則忽略冷卻，強制重試
            if (isClearlyLoggedOut && (now - this.lastAutoLoginAttempt > 1000)) {
                this.log('⚠️ 處於已登出狀態，強制重試自動登入...');
            } else {
                this.log('⏭️ 短時間內已嘗試過自動登入，暫時跳過');
                return;
            }
        }

        this.lastAutoLoginAttempt = now;

        // 立即执行自动登入检查，不延迟
        this.log('🚀 页面载入，立即检查自動登入状态...');

        // 立即检查认证状态，不等待
        this.checkAuthStatusAndAutoLogin();
    }

    async checkAuthStatusAndAutoLogin() {
        try {
            // 首先尝试从localStorage恢复session
            if (!this.sessionId) {
                const storedSessionId = localStorage.getItem('spotify_session_id');
                if (storedSessionId) {
                    this.sessionId = storedSessionId;
                    this.log(`🔄 从localStorage恢复sessionId: ${this.sessionId.substring(0, 8)}...`);
                }
            }

            // 如果有sessionId，验证其有效性
            if (this.sessionId) {
                this.log('🔍 验证现有session状态...');
                const isValid = await this.tryBackgroundRefresh();
                if (isValid) {
                    this.log('✅ Session有效，启动播放器');
                    this.showPlayerSection();
                    this.startTracking();
                    this.startTokenRefreshTimer();
                    return;
                }
            }

            // 检查是否在登录页面并需要自动触发登录
            const authSectionVisible = this.authSection &&
                getComputedStyle(this.authSection).display !== 'none';

            const playerSectionHidden = this.playerSection &&
                getComputedStyle(this.playerSection).display === 'none';

            const loginButton = document.querySelector('#login-btn, .login-btn, [href*="auth"]');
            const hasLoginButton = loginButton && getComputedStyle(loginButton).display !== 'none';

            this.log(`🔍 页面状态 - 认证区域可见: ${authSectionVisible}, 播放器隐藏: ${playerSectionHidden}, 有登录按钮: ${hasLoginButton}`);

            // 如果检测到在登录页面，立即触发登录
            if (authSectionVisible || playerSectionHidden || hasLoginButton) {
                const k = 'auth_redirect_cooldown_until';
                const now = Date.now();
                const until = parseInt(localStorage.getItem(k) || '0', 10);
                const inAuthFlow = window.location.pathname.indexOf('/api/auth') !== -1 || window.location.pathname.indexOf('/callback') !== -1;
                if (!inAuthFlow && (!until || now >= until)) {
                    this.log('🚀 检测到登录页面，立即触发自动登录');
                    // 減少延遲，提供更快的體驗
                    setTimeout(() => {
                        // 縮短冷卻時間至 5 秒，允許更頻繁的重試
                        localStorage.setItem(k, String(Date.now() + 5000));
                        if (loginButton && getComputedStyle(loginButton).display !== 'none') {
                            this.log('🖱️ 自动点击登录按钮');
                            loginButton.click();
                        } else {
                            this.log('🔗 直接跳转到认证页面');
                            window.location.href = (window.__apiRouter && window.__apiRouter.authUrl) ? window.__apiRouter.authUrl() : '/api/auth';
                        }
                    }, 100);
                } else {
                    const remaining = Math.ceil((until - now) / 1000);
                    this.log(`⏳ 跳过自动登录（冷卻中，剩餘 ${remaining} 秒）`);
                }
            } else {
                this.log('ℹ️ 播放器已运行或状态未知，尝试checkAuthStatus');
                this.checkAuthStatus();
            }
        } catch (error) {
            this.log(`❌ 自动登录检查失败: ${error.message}`);
            // 失败时显示登录页面
            this.showAuthSection();
        }
    }

    // 显示session过期提示（不强制跳转）
    showSessionExpiredMessage() {
        const messageDiv = document.createElement('div');
        messageDiv.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: linear-gradient(135deg, #ff9500, #ff6b35);
            color: white;
            padding: 16px 24px;
            border-radius: 12px;
            box-shadow: 0 8px 20px rgba(255, 149, 0, 0.3);
            z-index: 1000;
            font-weight: 600;
            max-width: 350px;
            line-height: 1.4;
            cursor: pointer;
        `;
        messageDiv.innerHTML = `
            <div style="font-size: 14px; margin-bottom: 8px;">🔐 Session已过期</div>
            <div style="font-size: 12px; opacity: 0.9;">点击这里重新登录 Spotify</div>
        `;

        // 点击重新登录
        messageDiv.onclick = () => {
            window.location.href = (window.__apiRouter && window.__apiRouter.authUrl) ? window.__apiRouter.authUrl() : '/api/auth';
        };

        document.body.appendChild(messageDiv);

        // 10秒后自动消失
        setTimeout(() => {
            if (messageDiv.parentNode) {
                messageDiv.style.animation = 'slideIn 0.3s ease reverse';
                setTimeout(() => {
                    if (messageDiv.parentNode) {
                        messageDiv.parentNode.removeChild(messageDiv);
                    }
                }, 300);
            }
        }, 10000);
    }

    // 启动定期的静默session检查
    startPeriodicSessionCheck() {
        // 每5分钟检查一次session状态
        this.sessionCheckInterval = setInterval(async () => {
            if (this.sessionId) {
                this.log('🕐 定期检查session状态...');
                const isValid = await this.tryBackgroundRefresh();
                if (!isValid) {
                    this.log('⚠️ 定期检查发现session过期，但继续静默运行');
                    // 静默处理，不跳转
                    this.consecutiveAuthErrors = 0; // 重置错误计数
                }
            }
        }, 3 * 60 * 1000); // 3分钟，更频繁检查
    }

    // 清理定期检查
    stopPeriodicSessionCheck() {
        if (this.sessionCheckInterval) {
            clearInterval(this.sessionCheckInterval);
            this.sessionCheckInterval = null;
        }
    }

    // 401错误处理：直接触发自动登录
    async handle401Error() {
        if (this.isHandlingAuthError) return;
        this.isHandlingAuthError = true;

        this.log('🔑 檢測到401認證過期，嘗試自動恢復...');

        try {
            const success = await this.tryBackgroundRefresh();
            if (success) {
                this.log('✅ 自動恢復成功，恢復正常輪詢');
                this.isHandlingAuthError = false;
                this.consecutiveAuthErrors = 0;
                // 恢復正常輪詢
                this.checkCurrentTrackWithRateLimit();
                return;
            }

            this.log('⚠️ 自動恢復失敗，準備重定向到登入頁面');
            this.consecutiveAuthErrors++;

            if (this.consecutiveAuthErrors >= 3) {
                this.log('❌ 連續認證失敗次數過多，停止自動重定向');
                this.showAuthSection();
                this.isHandlingAuthError = false;
                return;
            }

            // 延遲重定向，給用戶一點反應時間
            setTimeout(() => {
                this.log('🚀 執行重定向到 /api/auth');
                window.location.href = (window.__apiRouter && window.__apiRouter.authUrl) ? window.__apiRouter.authUrl() : '/api/auth';
            }, 2000);

        } catch (error) {
            this.log(`❌ 處理 401 錯誤時發生異常: ${error.message}`);
            this.showAuthSection();
        } finally {
            // 注意：重定向會導致頁面重新載入，所以這裡的狀態重置可能不重要
            // 但為了安全起見還是重置
            setTimeout(() => { this.isHandlingAuthError = false; }, 5000);
        }
    }

    // 后台静默刷新session
    async tryBackgroundRefresh() {
        try {
            this.log('🔄 尝试后台静默刷新session...');

            // 1. 首先检查认证状态
            try {
                const authResponse = await fetch('/api/auth-status', {
                    method: 'GET',
                    headers: this.sessionId ? { 'X-Session-Id': this.sessionId } : {},
                    credentials: 'same-origin'
                });

                if (authResponse.ok) {
                    const authData = await authResponse.json();
                    if (authData.authenticated) {
                        this.log('✅ session仍然有效');
                        this.consecutiveAuthErrors = 0;
                        return true;
                    } else {
                        this.log('⚠️ session無效，嘗試刷新...');
                    }
                }
            } catch (e) {
                this.log(`⚠️ 檢查認證狀態失敗: ${e.message}`);
            }

            // 2. 尝试静默token刷新
            this.log('🔄 尝试静默token刷新...');
            try {
                const refreshResponse = await fetch('/api/refresh-token', {
                    method: 'POST',
                    headers: this.sessionId ? { 'X-Session-Id': this.sessionId } : {},
                    credentials: 'same-origin' // 包含cookies
                });

                if (refreshResponse.ok) {
                    const refreshData = await refreshResponse.json();
                    if (refreshData.success) {
                        this.log('✅ token刷新成功');
                        if (refreshData.sessionId && refreshData.sessionId !== this.sessionId) {
                            this.sessionId = refreshData.sessionId;
                            localStorage.setItem('spotify_session_id', this.sessionId);
                        }
                        this.consecutiveAuthErrors = 0;
                        return true;
                    }
                } else if (refreshResponse.status === 404) {
                    this.log('⚠️ /api/refresh-token 端点不存在，跳过此方法');
                } else if (refreshResponse.status === 401) {
                    this.log('⚠️ Refresh token也已失效');
                }
            } catch (error) {
                this.log(`⚠️ token刷新请求失败: ${error.message}`);
            }

            // 3. 尝试使用现有cookie进行认证
            this.log('🔄 尝试cookie认证...');
            try {
                const cookieAuthResponse = await fetch('/api/current-track', {
                    method: 'GET',
                    credentials: 'same-origin'
                });

                if (cookieAuthResponse.ok) {
                    // 如果能成功獲取當前歌曲，說明 cookie 有效
                    const newSessionHeader = cookieAuthResponse.headers.get('X-New-Session-Id');
                    // 或者如果響應正常，我們可以假設 session 有效
                    this.log('✅ cookie认证成功');

                    if (newSessionHeader) {
                        this.sessionId = newSessionHeader;
                        localStorage.setItem('spotify_session_id', this.sessionId);
                    }

                    this.consecutiveAuthErrors = 0;
                    if (this.authChannel) {
                        this.authChannel.postMessage({ type: 'session-update', sessionId: this.sessionId });
                    }
                    return true;
                }
            } catch (e) {
                this.log(`⚠️ cookie认证嘗試失敗: ${e.message}`);
            }

            this.log('❌ 所有后台刷新方法都失败');

            // 最后尝试：直接使用现有session强制刷新 (如果 session ID 存在)
            if (this.sessionId) {
                this.log('🔄 最后尝试：强制session刷新...');
                try {
                    const forceRefreshResponse = await fetch('/api/current-track', {
                        method: 'GET',
                        headers: { 'X-Session-Id': this.sessionId },
                        credentials: 'same-origin',
                        cache: 'no-cache'
                    });

                    if (forceRefreshResponse.ok) {
                        this.log('✅ 强制刷新成功，session已恢复');
                        this.consecutiveAuthErrors = 0;
                        return true;
                    }
                } catch (error) {
                    this.log(`❌ 强制刷新也失败: ${error.message}`);
                }
            }

            // 真正失败时，不立即清除，让 enhanced-session-manager 处理
            this.log('❌ 無法恢復 Session');
            return false;
        } catch (error) {
            this.log(`❌ 后台刷新异常: ${error.message}`);
            return false;
        }
    }

    // 顯示自動登入提示
    showAutoLoginMessage(customMessage = null) {
        const messageDiv = document.createElement('div');
        messageDiv.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: linear-gradient(135deg, #1db954, #1ed760);
            color: white;
            padding: 20px 30px;
            border-radius: 15px;
            box-shadow: 0 10px 30px rgba(29, 185, 84, 0.4);
            z-index: 2000;
            font-weight: 600;
            font-size: 16px;
            text-align: center;
            animation: fadeInOut 3s ease-in-out;
        `;
        // 使用自定义消息或默认消息
        const message = customMessage || '正在自動連接 Spotify...<br><small>即將跳轉到登入頁面</small>';
        messageDiv.innerHTML = `🎵 ${message}`;

        // 添加動畫樣式
        const style = document.createElement('style');
        style.textContent = `
            @keyframes fadeInOut {
                0% { opacity: 0; transform: translate(-50%, -50%) scale(0.8); }
                20% { opacity: 1; transform: translate(-50%, -50%) scale(1); }
                80% { opacity: 1; transform: translate(-50%, -50%) scale(1); }
                100% { opacity: 0; transform: translate(-50%, -50%) scale(0.8); }
            }
        `;
        document.head.appendChild(style);

        document.body.appendChild(messageDiv);

        // 3秒後移除提示
        setTimeout(() => {
            if (messageDiv.parentNode) {
                messageDiv.parentNode.removeChild(messageDiv);
            }
        }, 3000);
    }

    async proactiveTokenRefresh() {
        if (!this.sessionId) return;

        const now = Date.now();
        // 避免過於頻繁的刷新請求
        if (now - this.lastTokenRefresh < 10 * 60 * 1000) {
            return;
        }

        this.log('🔄 執行主動 token 檢查...');
        this.lastTokenRefresh = now;

        try {
            // 嘗試一個輕量級的 API 調用來觸發 token 刷新
            const response = await fetch('/api/auth-status', {
                headers: { 'X-Session-Id': this.sessionId }
            });

            if (response.ok) {
                const data = await response.json();
                if (data.authenticated) {
                    this.log('✅ Token 狀態良好');
                } else {
                    this.log('⚠️ 認證狀態異常，可能需要重新登入');
                }
            }
        } catch (error) {
            this.log(`❌ 主動 token 檢查失敗: ${error.message}`);
        }
    }

    // 添加速率限制檢查
    checkCurrentTrackWithRateLimit() {
        const now = Date.now();
        this.debugLog(`🔍 檢查當前播放狀態 (lastCheckTime: ${this.lastCheckTime}, interval: ${this.currentCheckInterval})`);

        // 在每次 API 調用前嘗試恢復 Session
        if (!this.sessionId) {
            this.log('⚠️ Session ID 丟失，嘗試恢復...');
            if (!this.recoverSession()) {
                this.log('❌ Session 恢復失敗，需要重新登入');
                this.showAuthSection();
                return;
            }
        }

        // 檢查是否在速率限制期間
        if (this.isRateLimited && now < this.retryAfterUntil) {
            const waitSec = Math.ceil((this.retryAfterUntil - now) / 1000);
            this.debugLog(`⏸️ 速率限制中，還需等待 ${waitSec} 秒`);
            return;
        }

        // 如果速率限制已過期，重置狀態
        if (this.isRateLimited && now >= this.retryAfterUntil) {
            this.isRateLimited = false;
            this.log('✅ 速率限制已解除');
        }

        // 如果正在檢查中，跳過
        if (this.isCheckingTrack) {
            this.debugLog('⏳ 正在檢查中，跳過此次請求');
            return;
        }

        // 檢查最小間隔
        const timeSinceLastCheck = now - this.lastCheckTime;
        if (timeSinceLastCheck < this.currentCheckInterval) {
            this.debugLog(`⏳ 間隔時間不足，跳過此次請求 (已過 ${timeSinceLastCheck}ms，需要 ${this.currentCheckInterval}ms)`);
            return;
        }

        this.debugLog('✅ 通過所有檢查，開始 API 調用');
        this.lastCheckTime = now;
        this.checkCurrentTrack();
    }

    async checkCurrentTrack() {
        this.log('🔎 開始執行 checkCurrentTrack()');
        if (this.isSoloistActive) {
            await this.refreshSoloistState();
            return;
        }
        // 防止重複請求
        if (this.isCheckingTrack) {
            this.log('⚠️ 重複請求，直接返回');
            return;
        }

        this.isCheckingTrack = true;
        this.log('🔒 設置檢查狀態鎖定');

        try {
            const headers = {};
            if (this.sessionId) {
                headers['X-Session-Id'] = this.sessionId;
            }

            // 添加超時控制
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 10000);

            const requestStartedAt = Date.now();
            const response = await fetch(`${this.apiBase}/api/current-track`, {
                headers,
                signal: controller.signal
            });
            clearTimeout(timeoutId);
            const responseReceivedAt = Date.now();
            const serverResponseHeader = response.headers.get('X-Server-Time');
            const serverRequestHeader = response.headers.get('X-Server-Request-Start');
            const serverResponseTime = serverResponseHeader ? Number(serverResponseHeader) : NaN;
            const serverRequestStartedAt = serverRequestHeader ? Number(serverRequestHeader) : NaN;

            // 處理認證錯誤
            if (response.status === 401) {
                this.log('🔑 當前歌曲API遇到401，嘗試自動恢復');
                await this.handle401Error();
                return;
            }

            // 處理其他 HTTP 錯誤狀態
            if (response.status === 403) {
                const errorData = await response.json().catch(() => ({}));
                this.log(`🚫 訪問被拒絕: ${errorData.message || '可能需要 Spotify Premium 或額外權限'}`);
                this.updateStatus('spotify', false);
                return;
            }

            if (response.status === 502 || response.status >= 500) {
                const errorData = await response.json().catch(() => ({}));
                this.log(`🔥 服務器錯誤 (${response.status}): ${errorData.message || 'Spotify 服務暫時不可用'}`);
                this.updateStatus('spotify', false);
                this.scheduleRetry(10000); // 10秒後重試
                return;
            }

            // 處理速率限制
            if (response.status === 429) {
                const data = await response.json().catch(() => ({}));
                const retryAfter = data.retryAfter || 5000;
                const now = Date.now();

                // 設置速率限制狀態
                this.isRateLimited = true;
                this.retryAfterUntil = now + retryAfter;
                this.rateLimitCount++;

                console.warn(`🚫 API 速率限制，${retryAfter / 1000} 秒後重試 (第${this.rateLimitCount}次)`);

                // 自動解除速率限制
                setTimeout(() => {
                    this.isRateLimited = false;
                    console.log('✅ 速率限制自動解除');
                    // 調整輪詢間隔
                    this.adjustPollingInterval();
                }, retryAfter);

                this.showRateLimitMessage(retryAfter);
                return;
            }

            if (!response.ok) {
                console.error(`API 錯誤: ${response.status} ${response.statusText}`);
                if (response.status >= 500) {
                    console.log('服务器错误，稍后重试...');
                    this.scheduleRetry(5000);
                }
                this.updateStatus('spotify', false);
                return;
            }

            const data = await response.json();
            const dataReceivedAt = Date.now();
            if (Number.isFinite(serverResponseTime) && Number.isFinite(serverRequestStartedAt)) {
                const offset = window.PlaybackLogic && typeof window.PlaybackLogic.computeServerClockOffsetMs === 'function'
                    ? window.PlaybackLogic.computeServerClockOffsetMs({
                        requestStartedAt, responseReceivedAt,
                        serverRequestStartedAt, serverResponseTime
                    })
                    : null;
                if (offset !== null) this._serverClockOffsetMs = offset;
                if (data.isPlaying && this._serverClockOffsetMs !== null &&
                    Number.isFinite(Number(data.timestamp)) && Number.isFinite(Number(data.progress))) {
                    const sampleAge = Math.max(0, Math.min(5000,
                        dataReceivedAt + this._serverClockOffsetMs - Number(data.timestamp)));
                    data.progress = Math.min(Number(data.duration) || Infinity,
                        Number(data.progress) + sampleAge);
                }
            }
            this.log(`📥 API 響應: ${JSON.stringify({
                isPlaying: data.isPlaying,
                hasName: !!data.name,
                hasMessage: !!data.message
            })}`);
            this.processTrackData(data);

        } catch (error) {
            this.log(`❌ 獲取當前播放失敗: ${error.message}`);
            this.updateStatus('spotify', false);
            // 如果是認證錯誤，立即尝试刷新Session
            if (error.message.includes('401') || error.message.includes('Unauthorized')) {
                this.log('🔑 檢測到401錯誤，立即嘗試刷新Session...');
                // 静默处理更多次认证错误，给更多恢复机会  
                if (this.consecutiveAuthErrors >= 20) { // 增加到20次，最大程度避免打断
                    this.log('❌ 连续认证失败次数过多，尝试最终的session恢复');
                    // 最后尝试一次后台刷新，失败则自动登录
                    this.tryBackgroundRefresh().then(success => {
                        if (!success) {
                            this.log('⚠️ 所有恢复方法都失败，自动触发重新登录');
                            this.showAutoLoginMessage('认证已失效，正在自动重新登录...');

                            // 延迟2秒后自动跳转登录
                            setTimeout(() => {
                                const authUrl = (window.__apiRouter && window.__apiRouter.authUrl) ? window.__apiRouter.authUrl() : '/api/auth';
                                this.log(`🔗 自动重定向到登录页面: ${authUrl}`);
                                window.location.href = authUrl;
                            }, 2000);
                        } else {
                            this.consecutiveAuthErrors = 0;
                        }
                    });
                }
            }
        } finally {
            this.isCheckingTrack = false;
            this.log('🔓 檢查狀態鎖定已解除');
        }
    }

    // 增強的智能恢復方法
    async attemptSmartRecovery() {
        this.log('🔧 開始增強智能恢復流程...');

        // 步驟 1: 立即嘗試服務端 token 刷新（無需等待）
        this.log('🔄 立即嘗試服務端 token 刷新...');
        try {
            this.scheduleAutoLogin();
            const refreshResponse = await fetch('/api/auth-status', {
                headers: { 'X-Session-Id': this.sessionId }
            });

            if (refreshResponse.ok) {
                const refreshData = await refreshResponse.json();
                if (refreshData.authenticated) {
                    this.log('✅ 服務端 token 刷新成功');

                    // 如果有新的 sessionId，更新它
                    if (refreshData.sessionId && refreshData.sessionId !== this.sessionId) {
                        this.sessionId = refreshData.sessionId;
                        localStorage.setItem('spotify_session_id', this.sessionId);
                        try {
                            localStorage.setItem('spotify_session_data', JSON.stringify({ sessionId: this.sessionId, savedAt: Date.now() }));
                        } catch (e) { }
                        this.log(`🔄 Session ID 已更新: ${this.sessionId.substring(0, 8)}...`);
                    }

                    // 立即測試新 token
                    const testResponse = await fetch(`${this.apiBase}/api/current-track`, {
                        headers: { 'X-Session-Id': this.sessionId }
                    });

                    if (testResponse.ok) {
                        const data = await testResponse.json();
                        this.processTrackData(data);
                        this.log('✅ 增強智能恢復成功');
                        return true;
                    }
                }
            }
        } catch (error) {
            this.log(`❌ 立即刷新失敗: ${error.message}`);
        }

        // 步驟 2: 漸進式重試策略
        this.log('🔄 執行漸進式重試策略...');
        const retryDelays = [1000, 2000, 3000, 5000]; // 漸進式延遲

        for (let i = 0; i < retryDelays.length; i++) {
            const delay = retryDelays[i];
            this.log(`⏳ 第 ${i + 1} 次重試，等待 ${delay}ms...`);
            this.scheduleAutoLogin();

            await new Promise(resolve => setTimeout(resolve, delay));

            try {
                // 嘗試多個端點來觸發刷新
                const endpoints = [
                    `${this.apiBase}/api/auth-status`,
                    `${this.apiBase}/api/current-track`,
                    `${this.apiBase}/api/health`
                ];

                for (const endpoint of endpoints) {
                    try {
                        const response = await fetch(endpoint, {
                            headers: { 'X-Session-Id': this.sessionId }
                        });

                        if (response.ok) {
                            if (endpoint === `${this.apiBase}/api/current-track`) {
                                const data = await response.json();
                                if (data.name) {
                                    this.processTrackData(data);
                                    this.log(`✅ 通過 ${endpoint} 恢復成功`);
                                    return true;
                                }
                            } else {
                                this.log(`✅ 通過 ${endpoint} 觸發刷新成功`);

                                // 立即測試主要端點
                                const testResponse = await fetch(`${this.apiBase}/api/current-track`, {
                                    headers: { 'X-Session-Id': this.sessionId }
                                });

                                if (testResponse.ok) {
                                    const data = await testResponse.json();
                                    this.processTrackData(data);
                                    this.log('✅ 增強智能恢復最終成功');
                                    return true;
                                }
                            }
                        }
                    } catch (endpointError) {
                        this.log(`⚠️ 端點 ${endpoint} 失敗: ${endpointError.message}`);
                        this.scheduleAutoLogin();
                    }
                }
            } catch (retryError) {
                this.log(`⚠️ 第 ${i + 1} 次重試失敗: ${retryError.message}`);
                this.scheduleAutoLogin();
            }
        }

        // 步驟 3: 最後的恢復嘗試 - 檢查 session 有效性
        this.log('🔍 執行最終 session 有效性檢查...');
        try {
            this.scheduleAutoLogin();
            // 嘗試從 localStorage 恢復 session
            const storedSessionId = localStorage.getItem('spotify_session_id');
            if (storedSessionId && storedSessionId !== this.sessionId) {
                this.sessionId = storedSessionId;
                this.log(`🔄 從 localStorage 恢復不同 session: ${this.sessionId.substring(0, 8)}...`);
                try {
                    localStorage.setItem('spotify_session_data', JSON.stringify({ sessionId: this.sessionId, savedAt: Date.now() }));
                } catch (e) { }

                const finalTestResponse = await fetch(`${this.apiBase}/api/current-track`, {
                    headers: { 'X-Session-Id': this.sessionId }
                });

                if (finalTestResponse.ok) {
                    const data = await finalTestResponse.json();
                    this.processTrackData(data);
                    this.log('✅ 通過 session 恢復成功');
                    return true;
                }
            }
        } catch (finalError) {
            this.log(`❌ 最終恢復失敗: ${finalError.message}`);
            this.scheduleAutoLogin();
        }

        this.log('❌ 增強智能恢復失敗');
        return false;
    }

    resetLyricsPlayback() {
        this.log('🔄 重置歌詞播放狀態');
        this.currentLyricIndex = 0;
        this._lastScrolledIndex = -1;

        // 取消所有行的 'current'、'upcoming' 和 'past' class
        const lines = this.lyricsContent.querySelectorAll('.lyrics-line');
        lines.forEach(line => {
            line.classList.remove('current', 'upcoming', 'past');
        });

        // 回到頂部：停掉彈簧並清手動暫停，避免被誤判為手動滾動而擋住下一句自動滾動
        this._cancelSpringScroll();
        this._manualScrollUntil = 0;
        this._highlightedIndex = -999;
        this.lyricsContent.scrollTop = 0;
        this._expectedScrollTop = 0;

        // updateLyrics 將在下一個動畫幀中處理正確的高亮
    }

    // 檢測內容類型 (音樂 vs Podcast)
    detectContentType(track) {
        if (!track) return 'music';

        // 檢查 track type
        if (track.type === 'episode') {
            return 'podcast';
        }

        // 檢查 album type
        if (track.album && track.album.album_type === 'podcast') {
            return 'podcast';
        }

        // 檢查持續時間 (Podcast 通常較長)
        if (track.duration_ms > 10 * 60 * 1000) { // 超過10分鐘
            // 進一步檢查其他指標
            const artistName = track.artists?.[0]?.name?.toLowerCase() || '';
            const albumName = track.album?.name?.toLowerCase() || '';
            const trackName = track.name?.toLowerCase() || '';

            // 關鍵字檢測
            const podcastKeywords = [
                'podcast', 'episode', 'ep.', 'season', 'interview',
                '访谈', '节目', '播客', '對談', '專訪', 'talk', 'show'
            ];

            const textToCheck = `${artistName} ${albumName} ${trackName}`;
            const hasPodcastKeywords = podcastKeywords.some(keyword =>
                textToCheck.includes(keyword)
            );

            if (hasPodcastKeywords) {
                return 'podcast';
            }
        }

        return 'music';
    }

    // 處理歌曲數據的統一方法
    processTrackData(data) {
        this.log(`🎯 開始處理歌曲數據: ${JSON.stringify({
            hasName: !!data.name,
            isPlaying: data.isPlaying,
            hasId: !!data.id
        })}`);

        // 如果歌曲發生變化，隱藏之前的預覽並重置狀態
        const currentId = this.currentTrack?.id || this.currentTrack?.item?.id;
        const newId = data.id || data.item?.id;

        if (this.currentTrack && currentId !== newId) {
            this.isNextSongPreviewShown = false;
            this.hideNextSongPreview();
            this.log('🎵 歌曲變化，重置下一首歌曲預覽狀態');
        }

        // 先检查是否为新歌曲（在更新 currentTrack 之前）
        const isSameSongNameAndArtist = this.currentTrack &&
            this.currentTrack.name === data.name &&
            this.currentTrack.artist === data.artist;

        const isNewTrack = !this.currentTrack ||
            (this.currentTrack.id !== data.id && !isSameSongNameAndArtist) ||
            this.currentTrack.name !== data.name;

        // 🚨 新增：檢查播放狀態是否從暫停變為播放
        const isResumed = this.currentTrack && !this.currentTrack.isPlaying && data.isPlaying;

        // ✨ 偵測到歌曲重播或跳回開頭 (放寬偵測範圍以應對輪詢延遲)
        const isProgressReset = this.currentTrack &&
            this.currentTrack.id === data.id &&
            data.progress < 10000 && // 新進度在歌曲開頭 (10秒內)
            data.progress < this.currentTrack.progress - 5000; // 且進度大幅回跳 (至少回跳 5 秒)

        this.log(`🔄 歌曲狀態: ${isNewTrack ? '新歌曲' : '相同歌曲'}, 恢復播放: ${isResumed}, 重播: ${isProgressReset}, 同名同歌手: ${isSameSongNameAndArtist}`);

        if (isProgressReset) {
            this.log('🔄 偵測到歌曲循環播放或跳轉到開頭');
            this.resetLyricsPlayback();
        }

        // ✨ 穩定進度處理：防止 API 延遲導致的進度回跳
        let finalProgress = data.progress;

        // The server returns progress advanced to its response timestamp.
        // The browser only interpolates locally until the next 15-second sample.

        // 🔧 歌詞偏移同步（來自伺服器的設定）
        // 🔧 修正：用戶手動調整過偏移後，10秒內不讓伺服器值覆蓋
        const recentlyAdjusted = this.lastLocalOffsetChangeTime && (Date.now() - this.lastLocalOffsetChangeTime < 10000);
        if (data.lyricsOffset !== undefined && !this.localOffsetOverride && !recentlyAdjusted) {
            if (Math.abs(data.lyricsOffset - this.lyricsTimeOffset) > 100) {
                this.lyricsTimeOffset = data.lyricsOffset;
                this.updateOffsetDisplay();
            }
        }

        // 🚀 關鍵：偵測手動歌詞變更（用於跨裝置同步）
        if (data.manualLyrics && (window.PlaybackLogic && typeof window.PlaybackLogic.manualLyricsChanged === 'function'
            ? window.PlaybackLogic.manualLyricsChanged(this.overriddenLyricsSource, data.manualLyrics)
            : (!this.overriddenLyricsSource || this.overriddenLyricsSource.id !== data.manualLyrics.id))) {
            this.log(`🔄 偵測到來自伺服器的手動歌詞變更: ${data.manualLyrics.source}`);
            this.isLyricsOverridden = true;
            this.overriddenLyricsSource = data.manualLyrics;
            // 🔧 修正：直接套用伺服器同步過來的完整歌詞內容（含逐字資料），
            // 不要呼叫 safeLyricsLoad()——那個方法只會做「自動」歌詞搜尋，
            // 完全不知道有手動選擇這回事，會把選好的逐字歌詞蓋掉，
            // 改抓一個不相干、通常也不是逐字格式的自動結果回來。
            if (typeof this.fetchManualLyricsFromServer === 'function') {
                this.fetchManualLyricsFromServer(data.manualLyrics);
            } else {
                this.safeLyricsLoad();
            }
        }

        const previousLyricsVersion = this.currentTrack?.lyricsVersion || 0;
        const incomingLyricsVersion = data.lyricsVersion || 0;
        const customLyricsChanged = !isNewTrack &&
            data.id === this.currentTrack?.id &&
            incomingLyricsVersion &&
            previousLyricsVersion &&
            incomingLyricsVersion !== previousLyricsVersion;

        if (customLyricsChanged) {
            this.log(`🔄 偵測到同帳號自定義歌詞更新: ${previousLyricsVersion} -> ${incomingLyricsVersion}`);
            this.lyrics = [];
            this.currentLyricsTrackId = null;
            this.currentLyricIndex = 0;
            this._lastScrolledIndex = -1;
            this.isLyricsOverridden = false;
            this.isLoadingLyrics = false;
            this.lastLyricsRequest = null;
        }

        // This progress value is already anchored by the server timestamp;
        // local interpolation continues from the browser's receipt time.

        // seek 守衛：剛 seek 完的窗口內，API 可能還回 seek 前的舊
        // 進度；離目標太遠的樣本忽略進度、保留目標推算位置，避免
        // 畫面跳回點選前的地方。樣本接近目標即解除守衛。
        if (!isNewTrack && this._pendingSeek && this._pendingSeek.trackId === data.id &&
            window.PlaybackLogic && typeof window.PlaybackLogic.seekGuardDecision === 'function') {
            const guard = window.PlaybackLogic.seekGuardDecision({
                nowMs: Date.now(),
                seekStartedAtMs: this._pendingSeek.startedAtMs,
                targetMs: this._pendingSeek.targetMs,
                wasPlaying: this._pendingSeek.wasPlaying,
                sampleProgressMs: finalProgress
            });
            if (guard.confirmed) {
                this._pendingSeek = null;
            } else if (guard.ignoreSample) {
                this.log(`🛡️ seek 守衛擋下舊進度樣本 ${Math.round(finalProgress)}ms，保留目標 ${Math.round(guard.expectedMs)}ms`);
                finalProgress = guard.expectedMs;
            } else if (Date.now() - this._pendingSeek.startedAtMs > 6000) {
                this._pendingSeek = null;
            }
        }

        if (!isNewTrack && data.isPlaying && this.currentTrack) {
            const currentEstimatedTime = (Date.now() - this.currentTrack.lastUpdated) + this.currentTrack.progress;
            const diff = finalProgress - currentEstimatedTime;

            // 進度校正：死區（300ms）內保留本地估算防抖，死區外逐步
            // 追回 API 進度、差異過大直接對齊。舊邏輯差異 <3 秒整段
            // 保留本地估算，落後會一直保留、永遠追不回。
            if (window.PlaybackLogic && typeof window.PlaybackLogic.reconcileProgressMs === 'function') {
                finalProgress = window.PlaybackLogic.reconcileProgressMs(
                    finalProgress, currentEstimatedTime, { isProgressReset });
            } else if (Math.abs(diff) <= 300 && !isProgressReset) {
                finalProgress = currentEstimatedTime;
            }
            this.log(`🛡️ 進度校正: API 與本地差 ${Math.round(diff)}ms，校正後偏移 ${Math.round(finalProgress - currentEstimatedTime)}ms`);
        }

        // 更新 currentTrack
        // 🔧 修正：永遠以 API 數據為時間基準。
        // SDK 的 state.position 雖然來自播放引擎，但經過
        // Spotify伺服器 → WebSocket → JS 的延遲，拿到手已過期。
        // API 的 progress_ms 是即時查詢 + 伺服器端補償，更準確。
        // SDK 的價值在於偵測 play/pause/切歌，不在提供時間。
        this.currentTrack = {
            ...data,
            progress: finalProgress,
            lastUpdated: Date.now()
        };
        // API 數據已採用，重置 SDK 時間源標記
        this._sdkTimeSource = false;

        // Spotify's timestamp marks a playback state change, not a progress
        // sample, so it must not be used as a playback clock.

        this.log(`🎵 歌曲數據已更新: ${data.name} (進度: ${Math.round(finalProgress)}ms)`);

        try {
            if (data.user_id !== undefined || data.is_premium !== undefined) {
                this.isPremium = !!data.is_premium;
                const profile = {
                    userId: data.user_id,
                    isPremium: this.isPremium,
                    lastUpdated: Date.now()
                };
                localStorage.setItem('spotify_user_profile', JSON.stringify(profile));
                this.log(`🔑 Premium 狀態已更新: ${this.isPremium}`);
            }
        } catch (e) { }

        // 触发歌曲切换动画
        if (isNewTrack) {
            this.localOffsetOverride = false;
            this.triggerSongChangeAnimation();

            // 廣播歌曲變化給控制台和其他分頁
            if (this.controlChannel) {
                this.controlChannel.postMessage({
                    type: 'track-sync',
                    track: this.currentTrack
                });
            }

            const trackKey = this.currentTrack ? `${this.currentTrack.id}-${this.currentTrack.name}-${this.currentTrack.artist}` : null;
            if (trackKey) {
                this.lyricsSearchFailedFor.delete(trackKey);
            }
        }

        // 並行獲取下一首歌曲的信息
        this.nextSongData = null;

        // Soloist's state snapshot does not include the queue; skip the Spotify
        // REST fallback while it is the active state source.
        if (data._soloist) {
            this.nextSongData = null;
        // ✨ 優化：直接從 data.queue 中獲取下一首歌曲信息，避免額外的 API 請求
        } else if (data.queue && data.queue.length > 0) {
            this.nextSongData = data.queue[0];
            this.log('🎵 已從當前軌道數據中獲取下一首歌曲信息');
            this.scheduleNextSongPreview();
        } else {
            // 如果 data 中沒有 queue，再嘗試手動獲取（通常不應該發生）
            this.fetchNextSongData().then((success) => {
                if (success) {
                    this.log('🎵 下一首歌曲信息手動加載成功');
                    this.scheduleNextSongPreview();
                } else {
                    this.log('⏭️ 無法獲取下一首歌曲信息');
                    this.scheduleNextSongPreview();
                }
            });
        }

        // 如果是始終顯示模式，立即顯示（如果有數據）
        if (this.nextSongPreviewMode === 'always' && this.nextSongData) {
            this.showNextSongPreview();
        }
        // 重置重試計數器和認證錯誤計數
        this.retryCount = 0;
        this.consecutiveAuthErrors = 0;

        // 處理無音樂播放的情況 - 修改邏輯，不要因為暫停就隱藏播放器
        if (!data.name || data.name === null) {
            this.log('🔍 沒有檢測到歌曲資訊');
            let message = '請在 Spotify 中開始播放音樂';
            if (data.message) {
                this.log(`📝 服務端消息: ${data.message}`);
                message = data.message;
            }
            this.showNoMusicSection(message);
            return;
        }

        // 如果歌曲存在但暫停播放，保持顯示播放器而不是隱藏
        if (!data.isPlaying && data.name) {
            this.log('⏸️ 歌曲已暫停，但保持顯示播放器');
            // 繼續處理，不要返回到 no-music 狀態
        }

        this.log('✅ 檢測到正在播放的音樂，繼續處理...');

        // 檢測內容類型並添加到數據中
        if (!data.contentType) {
            data.contentType = this.detectContentType(data);
        }
        this.currentContentType = data.contentType;
        this.currentTrack.lastUpdated = Date.now();

        // 確保UI始終更新（即使是相同歌曲）
        this.log('🎨 更新播放器UI');
        this.updateTrackInfo();
        this.showPlayerSection();

        // 歌词处理逻辑
        if (isNewTrack) {
            this.log('🎵 新歌曲，重置歌詞狀態並立即清理 UI');
            const isRecentlyOverridden = this.isLyricsOverridden &&
                this.overriddenLyricsSource &&
                (Date.now() - (this.overriddenLyricsSource.appliedAt || 0) < 3000);
            this.isLyricsOverridden = false;
            // 立即清理界面，防止看到上一首
            this.lyrics = [];
            this.displayLyrics(); // 這會清空當前列表
            this.showLyricsPlaceholder('🎵 正在載入新歌詞...');

            // 重置播放狀態
            this.currentLyricIndex = 0;
            this._lastScrolledIndex = -1;
            this._lastHighlightTime = 0;

            this.currentLyricsTrackId = null;
            this.isLoadingLyrics = false;
            this.lastLyricsRequest = null; // 重置请求记录            
            // 立即隐藏预览并重置状态
            this.isNextSongPreviewShown = false;
            if (this.nextSongPreview) {
                this.nextSongPreview.style.display = 'none';
                this.nextSongPreview.classList.remove('slide-in', 'slide-out');
            }

            // 清除预览定时器
            if (this.nextSongPreviewTimeout) {
                clearTimeout(this.nextSongPreviewTimeout);
                this.nextSongPreviewTimeout = null;
            }

            // 清除之前的歌詞載入請求
            if (this.lyricsLoadTimeout) {
                clearTimeout(this.lyricsLoadTimeout);
                this.lyricsLoadTimeout = null;
            }

            // 使用安全的歌詞載入方法（只調用一次）
            this.safeLyricsLoad();

            // 🚨 僅在歌曲變更時檢查是否已按讚
            this.checkIfTrackIsLiked();
        } else {
            this.log('🔄 相同歌曲，確保UI正確顯示');
            // 🚨 如果是從暫停恢復，強制重啟進度追蹤
            if (isResumed) {
                this.log('▶️ 偵測到恢復播放，強制重啟進度追蹤循環');
                this.updateProgress();
            }

            // 检查歌词是否需要重新加载
            const hasLyrics = this.lyrics && this.lyrics.length > 0;
            const isIdMatching = this.currentLyricsTrackId === this.currentTrack.id;

            // ✨ 增強：如果只是 ID 變了但名字歌手沒變，且已經有歌詞了，就不需要重新載入
            const needsLyricsReload = customLyricsChanged || (!this.isLyricsOverridden && (!hasLyrics || (!isIdMatching && !isSameSongNameAndArtist)));

            if (needsLyricsReload) {
                this.log('🎵 需要重新載入歌詞');
                this.currentLyricsTrackId = null; // 强制重置
                this.isLoadingLyrics = false;
                this.safeLyricsLoad();
            }
        }

        // 更新下一首預覽（使用一次性獲取的數據）
        this.updateNextTrackPreview();

        // 如果正在播放，確保進度追蹤循環正在運行 (針對循環播放或長時間背景運行的修復)
        const isProgressMissing = data.isPlaying && !this.animationFrameId;
        if (isResumed || isNewTrack || isProgressReset || isProgressMissing) {
            this.log(`▶️ 重啟進度追蹤 (原因: ${isResumed ? '恢復' : isNewTrack ? '新歌' : isProgressReset ? '重播' : '補償偵測'})`);
            this.updateProgress();
        }

        // 每次都需要更新的內容
        this.updatePlayerControls();
        // 移除這裡的重複呼叫，因為上面已經處理了
        // this.updateProgress(); 
        this.updateStatus('spotify', true);

        // 強制確保播放器始終可見（無論播放或暫停）
        this.ensurePlayerSectionVisible();

        // 檢查是否接近歌曲結尾
        const remainingTime = this.currentTrack.duration - this.currentTrack.progress;
        const wasNearEnd = this.isNearTrackEnd;
        this.isNearTrackEnd = remainingTime <= 10000; // 最後10秒

        // 如果狀態改變，調整輪詢間隔
        if (wasNearEnd !== this.isNearTrackEnd) {
            this.adjustPollingInterval();
        }

        // 重置重試計數器（成功請求）
        this.retryCount = 0;
        if (this.rateLimitCount > 0) {
            this.rateLimitCount = Math.max(0, this.rateLimitCount - 1);
        }
    }

    // 記錄用戶操作（用於動態調整輪詢）
    recordUserAction() {
        this.lastUserAction = Date.now();
        this.log('👆 用戶操作，短暫加速輪詢');
        this.adjustPollingInterval();
    }

    // 手動調試方法 - 可在控制台中調用
    debugCurrentTrack() {
        this.log('🛠️ 手動觸發調試檢查...');
        this.log(`📊 當前狀態: sessionId=${this.sessionId?.substring(0, 8)}, isCheckingTrack=${this.isCheckingTrack}, lastCheckTime=${this.lastCheckTime}`);
        this.log(`⏰ 定時器狀態: updateInterval=${!!this.updateInterval}, currentCheckInterval=${this.currentCheckInterval}`);
        this.checkCurrentTrackWithRateLimit();
    }

    // 檢查輪詢狀態
    checkPollingStatus() {
        this.log('🔍 輪詢狀態檢查:');
        this.log(`- updateInterval 存在: ${!!this.updateInterval}`);
        this.log(`- currentCheckInterval: ${this.currentCheckInterval}ms`);
        this.log(`- lastCheckTime: ${this.lastCheckTime}`);
        this.log(`- 距離上次檢查: ${Date.now() - this.lastCheckTime}ms`);
        this.log(`- isCheckingTrack: ${this.isCheckingTrack}`);
        this.log(`- sessionId: ${this.sessionId?.substring(0, 8)}...`);

        if (!this.updateInterval) {
            this.log('❌ 輪詢定時器未啟動，嘗試重新啟動...');
            this.startTracking();
        }
    }

    // 強制更新UI - 調試用
    forceUpdateUI() {
        this.log('🔧 強制更新UI...');
        this.log(`📊 當前數據: ${this.currentTrack ? `${this.currentTrack.name} - ${this.currentTrack.artist}` : 'null'}`);

        if (this.currentTrack) {
            this.showPlayerSection();
            this.updateTrackInfo();
            this.updatePlayerControls();
            this.updateProgress();
            this.log('✅ UI強制更新完成');
        } else {
            this.log('❌ 無當前歌曲數據，無法更新UI');
        }
    }

    // 顯示速率限制消息
    showRateLimitMessage(delay) {
        const message = `⏳ API 請求過於頻繁，${Math.ceil(delay / 1000)} 秒後自動重試`;
        this.showErrorMessage(message);
    }

    // 排程重試
    scheduleRetry(delay) {
        setTimeout(() => {
            if (!this.isCheckingTrack) {
                this.checkCurrentTrack();
                this.scheduleAutoLogin();
            }
        }, delay);
    }

    updateTrackInfo() {
        if (!this.currentTrack) {
            this.log('⚠️ updateTrackInfo: currentTrack 為空');
            return;
        }

        this.log(`🎨 更新歌曲UI: ${this.currentTrack.name} - ${this.currentTrack.artist}`);

        // 檢查必要的DOM元素
        if (!this.albumImage || !this.trackName || !this.artistName || !this.albumName) {
            this.log('❌ 關鍵UI元素缺失');
            return;
        }

        this.albumImage.src = window.coverProxyUrl(this.currentTrack.image || '');
        // 全螢幕舞台封面背景跟著換歌（未初始化時 _syncStageCover 自行略過）
        if (this._lyricStyleInitialized) this._syncStageCover();

        // 效能優化：原本每次更新都對 convertToTraditional 做最多 6 次 typeof 檢查，
        // 這個判斷結果在同一次呼叫裡不會變，改成只判斷一次並快取轉換函式。
        const hasConvert = typeof convertToTraditional === 'function';
        const toTraditional = (text) => hasConvert ? convertToTraditional(text) : text;

        // 根據內容類型調整顯示
        if (this.currentTrack.contentType === 'podcast') {
            this.albumImage.alt = `${this.currentTrack.album} Podcast 封面`;
            // 使用 OpenCC 轉換為繁體中文
            this.trackName.textContent = toTraditional(this.currentTrack.name);
            this.artistName.textContent = `🎙️ ${toTraditional(this.currentTrack.artist)}`;
            this.albumName.textContent = `Podcast: ${toTraditional(this.currentTrack.album)}`;
        } else {
            this.albumImage.alt = `${this.currentTrack.album} 專輯封面`;
            // 使用 OpenCC 轉換為繁體中文
            this.trackName.textContent = toTraditional(this.currentTrack.name);
            this.artistName.textContent = toTraditional(this.currentTrack.artist);
            this.albumName.textContent = toTraditional(this.currentTrack.album);
        }

        this.log(`✅ UI 元素已更新 - 歌名: ${this.trackName.textContent}`);
        this.log(`✅ UI 元素已更新 - 藝術家: ${this.artistName.textContent}`);
        this.totalTime.textContent = this.formatTime(this.currentTrack.duration);

        // 提取專輯封面顏色並更新背景
        if (this.currentTrack.image && this.currentTrack.image !== this.lastExtractedImageUrl) {
            this.lastExtractedImageUrl = this.currentTrack.image;
            this.extractColorsAndUpdateBackground(this.currentTrack.image);

        }

        // 更新設備信息
        const sdkDeviceId = this.webPlayerDeviceId || window.spotifyWebPlayer?.deviceId;
        const isCurrentSdkDevice = Boolean(sdkDeviceId && this.currentTrack?.device?.id === sdkDeviceId);
        this.isWebPlayerActive = isCurrentSdkDevice;
        if (isCurrentSdkDevice) {
            this.deviceName.textContent = '🎵 此瀏覽器 (網頁播放器)';
            this.deviceInfo.style.display = 'block';
        } else if (this.currentTrack.device && this.deviceInfo) {
            this.deviceName.textContent = `${this.currentTrack.device.name} (${this.currentTrack.device.type})`;
            this.deviceInfo.style.display = 'block';

            if (this.currentTrack.device.volume !== null && this.currentTrack.device.volume !== undefined && this.volumeSlider) {
                this.volumeSlider.value = this.currentTrack.device.volume;
                this.volumeValue.textContent = `${this.currentTrack.device.volume}%`;
            }
        } else if (this.deviceInfo) {
            this.deviceInfo.style.display = 'none';
        }

        // 更新播放狀態
        if (this.currentTrack.shuffle_state !== undefined) {
            this.shuffleState = this.currentTrack.shuffle_state;
            this.updateShuffleButton();
        }

        if (this.currentTrack.repeat_state !== undefined) {
            this.repeatState = this.currentTrack.repeat_state;
            this.updateRepeatButton();
        }

        if (this.currentTrack.is_premium !== undefined) {
            this.isPremium = this.currentTrack.is_premium;
            this.updatePremiumButtons();
        }

        // 從API獲取智慧隨機播放狀態
        if (this.currentTrack.smart_shuffle !== undefined) {
            this.smartShuffle = this.currentTrack.smart_shuffle;
            this.log(`🔀 智慧隨機播放狀態: ${this.smartShuffle ? '開啟' : '關閉'}`);
            this.updateShuffleButton();
        }

        // 檢查是否為單曲播放模式（repeat_state為track）
        if (this.currentTrack.repeat_state === 'track') {
            this.log('🔁 檢測到單曲重複播放模式');
        }

        // 更新播放清單按鈕狀態
        this.updatePlaylistButton();

        // 更新系統媒體傳輸控制中繼資料
        this.updateMediaSessionMetadata();
        this.updateMediaSessionState();

        // 移除這裡的 checkIfTrackIsLiked 呼叫，改在 processTrackData 中僅當歌曲變更時呼叫
        // 檢查當前歌曲是否在已按讚的歌曲中
        // this.checkIfTrackIsLiked();

        // 更新动画效果
        this.updatePlayButtonAnimation(this.currentTrack.isPlaying);
        this.updateProgressPulse(this.currentTrack.isPlaying);
        this.addAlbumBreathingEffect(!this.currentTrack.isPlaying);

        // 更新手機版歌詞控制區域
        if (this.isMobile && this.currentMobilePage === 'lyrics') {
            this.showMobileLyricsControls();
        }

        // 移除這裡的 setTimeout 呼叫
        // 立即检查喜欢状态，确保按钮状态同步
        // setTimeout(() => {
        //     this.checkIfTrackIsLiked();
        // }, 200);
    }

    updateProgress() {
        if (!this.currentTrack) return;

        if (this.animationFrameId) {
            cancelAnimationFrame(this.animationFrameId);
            this.animationFrameId = null;
        }
        if (this.progressClockTimer) {
            clearInterval(this.progressClockTimer);
            this.progressClockTimer = null;
        }

        const update = () => {
            if (!this.currentTrack) {
                this.animationFrameId = null;
                return;
            }

            // 节拍效果已移除

            let elapsedTime;
            if (this.currentTrack.isPlaying) {
                // 使用更精確的計算：(現在時間 - 數據更新時間) + Spotify 報告的進度
                const timeDiff = Date.now() - this.currentTrack.lastUpdated;
                elapsedTime = timeDiff + this.currentTrack.progress;

                // 守衛：如果計算出的時間遠大於歌曲長度，鎖定在長度值
                if (elapsedTime > this.currentTrack.duration) {
                    elapsedTime = this.currentTrack.duration;
                }
            } else {
                elapsedTime = this.currentTrack.progress;
            }

            // 拖曳進度條時保持使用者正在預覽的位置，不讓背景更新覆寫它。
            if (this.isSeeking && Number.isFinite(this.previewSeekPositionMs)) {
                elapsedTime = this.previewSeekPositionMs;
            }

            // 每秒同步一次進度，防止累積誤差 (除了 requestAnimationFrame 以外的守衛)
            if (this.currentTrack.isPlaying) {
                const progress = (elapsedTime / this.currentTrack.duration) * 100;
                this.progressFill.style.width = `${Math.min(100, progress)}%`;
                this.currentTime.textContent = this.formatTime(elapsedTime);
                try {
                    this.updateLyricsHighlight(elapsedTime + this.lyricsTimeOffset);
                } catch (error) {
                    // 歌詞更新例外不能殺死播放時鐘：下一幀仍要排程
                    console.warn('[Player] 歌詞更新失敗（已隔離）:', error);
                }
                // 更新系統媒體傳輸控制進度（每秒更新一次）
                const now2 = Date.now();
                if (!this._lastMediaSessionPosUpdate || now2 - this._lastMediaSessionPosUpdate > 1000) {
                    this._lastMediaSessionPosUpdate = now2;
                    this.updateMediaSessionPosition();
                }
            }

            const remainingTime = this.currentTrack.duration - elapsedTime;
            if (remainingTime <= 5000 && remainingTime > 0 && this.currentTrack.isPlaying) {
                this.showNextTrackPreview();
            }

            // 檢查下一首預覽（每隔1秒檢查一次）
            const now = Date.now();
            if (!this.lastPreviewCheck || now - this.lastPreviewCheck > 1000) {
                this.lastPreviewCheck = now;
                // 使用临时进度值检查预览，不修改原始 progress
                this.scheduleNextSongPreviewWithProgress(elapsedTime);
            }

            if (this.currentTrack.isPlaying && elapsedTime < this.currentTrack.duration) {
                this.animationFrameId = requestAnimationFrame(update);
            } else {
                this.animationFrameId = null;
            }
        };

        update();

        // The animation frame above is the single playback clock for both the
        // progress bar and elapsed-time label. A separate interval based on
        // spotifyTimestamp could use a different (or stale) anchor and make
        // the displayed time jump independently of the bar.
    }

    async loadLyrics() {
        if (!this.currentTrack) {
            console.log('ℹ️ 没有当前歌曲，跳过歌词载入');
            return;
        }

        // 🔧 修正「套用歌詞感覺沒效果」：如果目前已經有手動指定的歌詞（不管是
        // 透過搜尋選的、上傳的、還是從其他裝置同步過來的），就不要再跑自動載入
        // 流程——loadLyrics() 常常會因為各種跟歌詞無關的原因被重新呼叫，一旦跑
        // 下去就會去讀另一套獨立的儲存（window.lyricsStorageManager），把剛套用
        // 好的手動歌詞整個蓋掉。統一以「目前是否手動覆蓋」這個狀態為準：
        // 有覆蓋就不動，真的換了新歌或伺服器端明確要求恢復自動時才會重新載入
        // （這兩種情況都會先把 isLyricsOverridden 設回 false）。
        if (this.isLyricsOverridden) {
            console.log('✋ 目前是手動覆蓋的歌詞，跳過自動載入以避免被蓋掉');
            return;
        }

        // 手動歌詞可在這個非同步流程中途從 control 抵達；記住此次載入世代，
        // 後續任何舊的本機快取／API 回應都不得覆寫它。
        const lyricsLoadGeneration = this.lyricsLoadGeneration || 0;

        // 如果是 Podcast，显示特殊讯息而不载入歌词
        if (this.currentTrack.contentType === 'podcast') {
            this.showLyricsPlaceholder('🎙️ 正在播放 Podcast\n\n享受精彩的音频内容吧！');
            this.updateStatus('lyrics', true);
            return;
        }

        const trackKey = `${this.currentTrack.id}-${this.currentTrack.name}-${this.currentTrack.artist}`;
        console.log(`🎤 请求歌词: ${this.currentTrack.artist} - ${this.currentTrack.name}`);

        // 🏆 [Priority 1] 核心優先權：檢查本地儲存與雲端同步 (StorageManager)
        // 包含用戶手動編輯的歌詞，優先權最高
        if (window.lyricsStorageManager) {
            try {
                const savedLyrics = await window.lyricsStorageManager.getUserLyrics(this.currentTrack);
                if (this.isLyricsOverridden || lyricsLoadGeneration !== (this.lyricsLoadGeneration || 0)) return;
                if (savedLyrics) {
                    this.lyrics = savedLyrics.lyrics;
                    this.lyricsType = savedLyrics.lyricsType;
                    this.currentLyricsTrackId = this.currentTrack.id;

                    // 載入時間偏移
                    // 🔧 修正：用戶手動調整過的偏移量不應被任何來源覆蓋
                    const recentlyAdj = this.lastLocalOffsetChangeTime && (Date.now() - this.lastLocalOffsetChangeTime < 10000);
                    if (!this.localOffsetOverride && !recentlyAdj) {
                        const savedOffset = await window.lyricsStorageManager.getLyricsTimeOffset(this.currentTrack);
                        this.lyricsTimeOffset = savedOffset || 0;
                        this.updateOffsetDisplay();
                    }

                    this.displayLyrics();
                    this.updateStatus('lyrics', true);
                    console.log(`✅ [Storage] 已加載本地/雲端保存的歌詞: ${savedLyrics.source} (時間偏移: ${this.lyricsTimeOffset}ms)`);

                    // 如果是預加載命中的，也清理掉預加載緩存
                    const currentTrackId = this.currentTrack.id || `${this.currentTrack.name}-${this.currentTrack.artist}`;
                    if (this.lastPreloadedTrackId === currentTrackId) {
                        this.nextSongLyrics = null;
                        this.nextSongLyricsType = null;
                    }

                    return;
                }
            } catch (e) {
                console.warn('讀取儲存歌詞失敗:', e);
            }
        }

        // ⚡ [Priority 2] 預加載命中的歌詞 (API 快取)
        const currentTrackId = this.currentTrack.id || `${this.currentTrack.name}-${this.currentTrack.artist}`;
        if (this.lastPreloadedTrackId === currentTrackId && this.nextSongLyrics && this.nextSongLyrics.length > 0) {
            this.log(`⚡ 使用預加載的 API 歌詞: ${this.currentTrack.name}`);
            this.lyrics = this.nextSongLyrics;
            this.lyricsType = this.nextSongLyricsType;
            this.currentLyricsTrackId = this.currentTrack.id;

            // 🔧 修正：預加載歌詞也要載入時間偏移
            const recentlyAdj2 = this.lastLocalOffsetChangeTime && (Date.now() - this.lastLocalOffsetChangeTime < 10000);
            if (!this.localOffsetOverride && !recentlyAdj2 && window.lyricsStorageManager) {
                try {
                    const savedOffset = await window.lyricsStorageManager.getLyricsTimeOffset(this.currentTrack);
                    if (savedOffset !== undefined && savedOffset !== null) {
                        this.lyricsTimeOffset = savedOffset;
                        this.updateOffsetDisplay();
                    }
                } catch (e) { }
            }

            this.displayLyrics();
            this.updateStatus('lyrics', true);

            this.nextSongLyrics = null;
            this.nextSongLyricsType = null;

            return;
        }

        // 🧠 [Priority 3] 記憶體快取 (Memory Cache)
        if (this.lyrics && this.lyrics.length > 0 &&
            this.currentLyricsTrackId === this.currentTrack.id &&
            this.currentLyricsTrackId !== null) {
            console.log('✅ [Memory] 歌詞已在記憶體中，跳過載入');
            return;
        }

        // 🌐 [Priority 4] API 加載 (最後手段)
        this.log(`🎤 開始載入歌詞 (API): ${this.currentTrack.name} - ${this.currentTrack.artist}`);

        if (this.isLoadingLyrics) {
            console.log('⏳ 歌词载入中，跳过重复请求');
            return;
        }

        if (this.lastLyricsRequest &&
            this.lastLyricsRequest.trackKey === trackKey &&
            Date.now() - this.lastLyricsRequest.time < 2000) {
            console.log('⏳ 最近 2 秒內剛請求過此歌曲，跳過重複請求');
            return;
        }

        this.isLoadingLyrics = true;
        const currentLoadingId = this.currentTrack.id;
        this.lastLyricsRequest = {
            trackKey: trackKey,
            time: Date.now()
        };

        // 设置载入超时保护
        const loadingTimeout = setTimeout(() => {
            if (this.isLoadingLyrics) {
                this.log('⚠️ 歌词载入超时，重置状态');
                this.isLoadingLyrics = false;
            }
        }, 60000);

        this.updateStatus('lyrics', null);

        try {
            let artist = this.currentTrack.artist;
            let proxyUrl = `/api/lyrics/${encodeURIComponent(artist)}/${encodeURIComponent(this.currentTrack.name)}`;

            // 帶重試的 fetch（處理 429）
            let response = null;
            let retryCount = 0;
            const maxRetries = 2;

            while (retryCount <= maxRetries) {
                response = await fetch(proxyUrl);

                if (response.status === 429) {
                    retryCount++;
                    if (retryCount <= maxRetries) {
                        const waitMs = retryCount * 2000; // 2s, 4s
                        this.log(`⏳ 歌詞 API 速率限制，${waitMs / 1000}秒後重試 (${retryCount}/${maxRetries})`);
                        await new Promise(r => setTimeout(r, waitMs));
                        continue;
                    }
                }
                break;
            }

            // 🚨 增強：如果 404 且包含多個歌手，嘗試只用第一個歌手
            if (response && !response.ok && response.status === 404 && artist.includes(',')) {
                const firstArtist = artist.split(',')[0].trim();
                this.log(`⚠️ 完整歌手名 404，嘗試第一個歌手: ${firstArtist}`);
                proxyUrl = `/api/lyrics/${encodeURIComponent(firstArtist)}/${encodeURIComponent(this.currentTrack.name)}`;
                response = await fetch(proxyUrl);
            }

            if (!response || !response.ok) {
                throw new Error(`API 响应错误: ${response?.status || 'network'}`);
            }

            const data = await response.json();
            if (this.isLyricsOverridden || lyricsLoadGeneration !== (this.lyricsLoadGeneration || 0)) {
                this.log('⏭️ 手動歌詞已在載入途中套用，捨棄舊的自動歌詞回應');
                return;
            }

            // 🚨 關鍵校驗：獲取結果後，確認歌曲是否還是同一首
            if (!this.currentTrack || this.currentTrack.id !== currentLoadingId) {
                this.log('⚠️ 歌詞返回時歌曲已換，捨棄結果');
                this.isLoadingLyrics = false;
                clearTimeout(loadingTimeout);
                return;
            }

            this.log('歌詞 API 回應成功');

            // 🚨 關鍵校驗：獲取結果後，確認歌曲是否還是同一首
            if (!this.currentTrack || this.currentTrack.id !== currentLoadingId) {
                this.log('⚠️ 歌詞返回時歌曲已換，捨棄此結果');
                return;
            }

            // ✨ 優先級保護：如果此時歌詞已經被其他途徑（如預加載或手動搜索）填寫，且 ID 匹配，則不再覆蓋
            if (this.lyrics && this.lyrics.length > 0 && this.currentLyricsTrackId === currentLoadingId) {
                this.log('✅ 歌詞已由其他來源成功載入，保持原樣以確保穩定');
                return;
            }

            this.log('歌詞 API 回應:', data);

            if (data.success && data.lyrics && Array.isArray(data.lyrics) && data.lyrics.length > 0) {
                // ✨ 核心優化：標準化與清理歌詞數據
                const sanitizedLyrics = data.lyrics.map(line => {
                    let processedLine = line && typeof line === 'object' ? { ...line } : { text: line };

                    // 1. 清理主文本中的標籤 (處理轉義和原始符號)
                    if (processedLine.text !== undefined) {
                        processedLine.text = this.normalizeLyricText(processedLine.text);
                    }

                    // 2. 處理逐字數據 (相容 start/end 或 time/duration)
                    if (processedLine.words && Array.isArray(processedLine.words)) {
                        processedLine.words = processedLine.words.map(w => {
                            let word = { ...w };
                            // 統一時間欄位 (有些 API 回傳 start/end 而非 time/duration)
                            if (word.start !== undefined && word.time === undefined) word.time = word.start;
                            if (word.end !== undefined && word.duration === undefined) {
                                word.duration = word.end - (word.start || word.time || 0);
                            }

                            // 🔧 修正：確保 time 和 duration 都是毫秒
                            if (word.timeUnit !== 'ms' && word.time !== undefined && word.time < 10000) {
                                word.time = Math.round(word.time * 1000);
                            }
                            if (word.timeUnit !== 'ms' && word.duration !== undefined && word.duration < 10000) {
                                word.duration = Math.round(word.duration * 1000);
                            }

                            // 清理單個字的標籤
                            if (word.text !== undefined) word.text = this.normalizeLyricText(word.text, { preserveSpaces: true });
                            return word;
                        });

                        // 如果 text 為空或包含未清理標籤，重新從 words 構建純淨文本
                        if (!processedLine.text || processedLine.text.includes('<') || processedLine.text.includes('\u003C')) {
                            processedLine.text = this.normalizeLyricText(processedLine.words.map(w => w.text).join(''));
                        }
                    }

                    return processedLine;
                });

                const validLyrics = sanitizedLyrics.filter(line => {
                    // 安全獲取文本內容
                    let text = line.text || '';
                    return text && text.trim() !== '' && this.isValidText(text);
                });

                if (validLyrics.length > 0) {
                    if (this.currentTrack && this.currentTrack.id) {
                        this.lyrics = validLyrics;
                        this.lyricsType = data.type || 'plain';
                        this.currentLyricsTrackId = this.currentTrack.id;

                        // ✨ 关键：载入保存的歌词（优先级最高）
                        if (window.lyricsStorageManager) {
                            const savedLyrics = await window.lyricsStorageManager
                                .getUserLyrics(this.currentTrack);
                            if (this.isLyricsOverridden || lyricsLoadGeneration !== (this.lyricsLoadGeneration || 0)) return;
                            if (savedLyrics) {
                                this.lyrics = savedLyrics.lyrics;
                                this.lyricsType = savedLyrics.lyricsType;
                                console.log(`✅ 已使用保存的歌词: ${savedLyrics.source}`);
                            }

                            // ✨ 关键：载入保存的时间偏移
                            // 🔧 修正：用戶手動調整過的偏移量不應被任何來源覆蓋
                            const recentlyAdj3 = this.lastLocalOffsetChangeTime && (Date.now() - this.lastLocalOffsetChangeTime < 10000);
                            if (!this.localOffsetOverride && !recentlyAdj3) {
                                const savedOffset = await window.lyricsStorageManager
                                    .getLyricsTimeOffset(this.currentTrack);
                                this.lyricsTimeOffset = savedOffset || 0;
                                this.updateOffsetDisplay();
                                if (this.lyricsTimeOffset !== 0) {
                                    console.log(`✅ 已载入保存的時間偏移: ${this.lyricsTimeOffset}ms`);
                                }
                            }
                        }

                        this.displayLyrics();
                        this.updateStatus('lyrics', true);
                        console.log(`✅ 歌词载入成功: ${validLyrics.length} 行 (${this.lyricsType}) 来源: ${data.source}`);
                    } else {
                        console.log('⚠️ 歌曲已切换，忽略此歌词响应');
                    }
                } else {
                    console.log(`⚠️ 歌词内容无效或为乱码`);
                    this.showLyricsError('歌词内容格式错误');
                }
            } else {
                const errorMsg = data.error || '找不到歌词';
                console.log(`⚠️ 歌词载入失败: ${errorMsg}`);

                // ✨ 增強：如果當前已經有歌詞（且歌曲 ID 匹配），則不要顯示錯誤訊息覆蓋它
                if (this.lyrics && this.lyrics.length > 0 && this.currentLyricsTrackId === currentLoadingId) {
                    this.log('✅ 雖然 API 請求失敗，但已有現成歌詞，保持顯示以確保穩定');
                    return;
                }

                // 記錄失敗，防止重試
                const trackKey = this.currentTrack ? `${this.currentTrack.id}-${this.currentTrack.name}-${this.currentTrack.artist}` : null;
                if (trackKey) {
                    this.lyricsSearchFailedFor.add(trackKey);
                }

                this.showLyricsError(errorMsg);
            }
        } catch (error) {
            console.error('载入歌词失败:', error);

            // ✨ 增強：如果已經有歌詞，不要用錯誤訊息覆蓋它
            if (this.lyrics && this.lyrics.length > 0 && this.currentLyricsTrackId === currentLoadingId) {
                this.log('✅ 雖然發生例外，但已有現成歌詞，保持顯示');
                return;
            }

            // 記錄失敗，防止重試
            const trackKey = this.currentTrack ? `${this.currentTrack.id}-${this.currentTrack.name}-${this.currentTrack.artist}` : null;
            if (trackKey) {
                this.lyricsSearchFailedFor.add(trackKey);
            }

            this.showLyricsError('载入歌词失败: ' + error.message);
        } finally {
            clearTimeout(loadingTimeout);
            this.isLoadingLyrics = false;
            if (this.lyricsLoadTimeout) {
                clearTimeout(this.lyricsLoadTimeout);
                this.lyricsLoadTimeout = null;
            }
        }
    }

    isValidText(text) {
        if (!text || typeof text !== 'string') return false;

        const garbledChars = /[\uFFFD]/g;
        const garbledCount = (text.match(garbledChars) || []).length;

        if (garbledCount > text.length * 0.3) {
            return false;
        }

        const normalChars = /[\u4e00-\u9fff\u3400-\u4dbf\w\s\-,.!?'"()[\]]/g;
        const normalCount = (text.match(normalChars) || []).length;

        return normalCount >= text.length * 0.5;
    }

    // preserveSpaces：逐字 token 用。token 的前後空白是詞間空白
    // （英文 "There "），一般清洗會 trim 掉，渲染拼接就黏成一團；
    // 此模式只清洗核心文字，再把兩端空白收斂成各一個空白補回，
    // 純空白 token 保留為單一空白。
    normalizeLyricText(value, options) {
        const preserveSpaces = Boolean(options && options.preserveSpaces);
        const rawText = typeof value === 'string' ? value : '';
        const leadingSpace = preserveSpaces && /^\s/.test(rawText) ? ' ' : '';
        const trailingSpace = preserveSpaces && /\s$/.test(rawText) ? ' ' : '';
        const flatten = (item) => {
            if (typeof item === 'string' || typeof item === 'number') return String(item);
            if (Array.isArray(item)) return item.map(flatten).join('');
            if (!item || typeof item !== 'object') return '';
            if (typeof item.tx === 'string') return item.tx;
            if (Array.isArray(item.c)) return item.c.map(flatten).join('');
            if (item.text !== undefined) return flatten(item.text);
            return '';
        };

        let text = flatten(value);
        const trimmed = text.trim();
        if (/^(?:\{|\[)/.test(trimmed)) {
            try {
                const parsed = JSON.parse(trimmed);
                if (parsed && typeof parsed === 'object') text = flatten(parsed);
            } catch { /* Keep ordinary lyric text unchanged. */ }
        }

        text = text.replace(/\\u003C/g, '<').replace(/\\u003E/g, '>').replace(/<[^>]*>/g, '').trim();
        if (typeof EnhancedLyricsParser !== 'undefined' && text) {
            text = new EnhancedLyricsParser().normalizeContent(text).trim();
        }
        const instrumentalNotice = text
            .replace(/^\[\s*\d{1,2}:\d{2}(?:[.:]\d{1,3})?\s*\]\s*/, '')
            .replace(/[\s，。,.!！、:：]/g, '');
        if (/^(?:(?:此|本|該)?歌曲)?(?:為|是)?(?:沒有填詞的?|没有填词的?)?(?:純音樂|纯音乐|純伴奏|纯伴奏)(?:請您?欣賞|请您?欣赏)?$/.test(instrumentalNotice)) {
            return '';
        }
        if (preserveSpaces) {
            if (!text) return (leadingSpace || trailingSpace) ? ' ' : '';
            return leadingSpace + text + trailingSpace;
        }
        return text;
    }

    // ✨ 新增：全局歌詞數據標準化工具
    standardizeLyrics(lyrics) {
        if (!Array.isArray(lyrics)) return [];

        return lyrics.map(line => {
            let processedLine = line && typeof line === 'object' ? { ...line } : { text: line };

            // 1. 強力清洗文本中的所有標籤 (含 unicode 轉義)
            if (processedLine.text !== undefined) processedLine.text = this.normalizeLyricText(processedLine.text);

            // 2. 標準化逐字數據
            if (processedLine.words && Array.isArray(processedLine.words)) {
                processedLine.words = processedLine.words.map(w => {
                    let word = { ...w };
                    // 映射 start/end -> time/duration
                    if (word.start !== undefined && word.time === undefined) {
                        word.time = word.start;
                    }
                    if (word.end !== undefined && word.duration === undefined) {
                        word.duration = word.end - (word.start || word.time || 0);
                    }

                    // 🔧 修正：確保 time 和 duration 都是毫秒
                    // 有些 API 回傳秒（< 10000），需要轉換為毫秒
                    if (word.timeUnit !== 'ms' && word.time !== undefined && word.time < 10000) {
                        word.time = Math.round(word.time * 1000);
                    }
                    if (word.timeUnit !== 'ms' && word.duration !== undefined && word.duration < 10000) {
                        word.duration = Math.round(word.duration * 1000);
                    }

                    // 清洗字詞文本
                    if (word.text !== undefined) word.text = this.normalizeLyricText(word.text, { preserveSpaces: true });
                    return word;
                });

                // 如果文字欄位異常，重新構建文字
                if (!processedLine.text || processedLine.text.includes('<')) {
                    processedLine.text = this.normalizeLyricText(processedLine.words.map(w => w.text).join(''));
                }
            }

            return processedLine;
        }).filter(line => line.text || line.words?.some(word => word.text));
    }

    showLyricsPlaceholder(text) {
        this._cancelSpringScroll();
        this._lyricLineCache = null;
        this._highlightedIndex = -999;
        this._appliedStyleRange = null;
        if (this.lyricsContent) delete this.lyricsContent.dataset.lyricFx;
        this.lyricsContent.innerHTML = `
            <div class="lyrics-placeholder">
                <p style="white-space: pre-line;">${text}</p>
            </div>
        `;
        // 全螢幕舞台下列表被隱藏，佔位訊息改顯示在舞台上；
        // 嵌入列表直接顯示列表內的佔位訊息。
        if (this._isFullscreenStageActive()) {
            this._renderStagePlaceholder(String(text).replace(/<[^>]*>/g, ''));
        }
    }

    showLyricsError(errorMsg) {
        this.showLyricsPlaceholder(`${errorMsg}`);
        this.updateStatus('lyrics', false);
    }

    displayLyrics() {
        if (!this.lyrics || this.lyrics.length === 0) return;
        this.lyrics = this.standardizeLyrics(this.lyrics);
        if (!this.lyrics.length) return;

        if (this.lyricsContent?.matches('braccato-lyrics')) {
            const trackDuration = Math.max(0, Number(this.currentTrack?.duration) || 0);
            const lineDuration = trackDuration / Math.max(1, this.lyrics.length);
            const braccatoLyrics = this.lyrics.map((line, index) => {
                const startTimeMs = Number.isFinite(Number(line.time)) ? Number(line.time) : index * lineDuration;
                const nextStart = this.lyrics[index + 1]?.time;
                const inferredEnd = Number.isFinite(Number(nextStart)) ? Number(nextStart) : (startTimeMs + lineDuration);
                const durationMs = Math.max(0, Number(line.endTime) - startTimeMs || inferredEnd - startTimeMs);
                const parts = Array.isArray(line.words) ? line.words.map(word => ({
                    startTimeMs: Number(word.time) || startTimeMs,
                    durationMs: Math.max(0, Number(word.duration) || 0),
                    words: String(word.text || '')
                })) : undefined;
                return {
                    startTimeMs,
                    durationMs,
                    words: String(line.text || line.words?.map(word => word.text).join('') || ''),
                    ...(parts?.length ? { parts } : {}),
                    ...(line.agent ? { agent: String(line.agent) } : {}),
                    key: `${this.currentTrack?.id || 'track'}-${index}`
                };
            });

            this._cancelSpringScroll();
            this._lyricLineCache = null;
            this._highlightedIndex = -999;
            this._appliedStyleRange = null;
            this.lyricsContent.lyricsOptions = { songKey: this.currentTrack?.id || 'current-track' };
            this.lyricsContent.lyrics = braccatoLyrics;
            this.lyricsContent.currentTime = Math.max(0, this.getCurrentProgress() / 1000);
            this.lyricsContent.playing = Boolean(this.currentTrack?.isPlaying);
            this._onLyricsChangedForStage();
            this._restartProgressClockAfterLyricsChange();
            return;
        }

        // 重置滾動索引，避免新歌詞時出現舊的滾動位置
        this._lastScrolledIndex = -1;

        // ? 新的合並邏輯：統一接納列表或字符串
        const hasRichLyrics = this.lyrics.some(line => line.agent || line.groupId);
        this.lyricsContent.dataset.richLyrics = hasRichLyrics ? 'true' : 'false';
        this.lyricsContent.dataset.sync = this.lyrics.some(line => line.words?.length)
            ? 'richsync'
            : (this.lyricsType === 'synced' ? 'synced' : 'none');

        const lyricsHTML = this.lyrics.map((line, index) => {
            let lineContent = '';

            if (line.words && line.words.length > 0) {
                // 渲染逐字歌詞：token 兩端空白先收掉（inline-block 會
                // 吃掉尾端空白），詞間需要的空白改以文字節點補在
                // span 之間，英文長句也能在詞界正常換行；純空白
                // token 不產生 span（其空白由補上的文字節點呈現）。
                const wordCores = line.words.map(w => {
                    let text = String(w.text || '');
                    try {
                        if (typeof convertToTraditional === 'function') {
                            text = convertToTraditional(text);
                        }
                    } catch (e) { }
                    return text.replace(/^\s+|\s+$/g, '');
                });
                lineContent = line.words.map((w, wi) => {
                    const core = wordCores[wi];
                    if (!core) return '';
                    const duration = w.duration || 0;
                    const nextCore = wordCores.slice(wi + 1).find(t => t) || '';
                    const separator = nextCore && this._wordNeedsSpace(core, nextCore) ? ' ' : '';
                    return `<span class="lyric-word" data-time="${w.time}" data-duration="${duration}">${this.escapeHtml(core)}</span>${separator}`;
                }).join('');
            } else {
                // 普通行歌詞
                let text = this.lyricsType === 'synced' ? line.text : (line.text || line);
                try {
                    if (typeof convertToTraditional === 'function') {
                        text = convertToTraditional(text);
                    }
                } catch (err) {
                    console.warn('繁體轉換失敗:', err);
                }
                lineContent = this.escapeHtml(text);
            }

            const timeAttr = this.lyricsType === 'synced' && Number.isFinite(Number(line.time)) ? `data-time="${line.time}"` : '';
            const interludeClass = line.isInterlude ? ' interlude' : '';
            const chorusClass = line.isChorus ? ' chorus' : '';
            const endTimeAttr = line.endTime ? ` data-end-time="${line.endTime}"` : '';
            const agentAttr = line.agent ? ` data-agent="${this.escapeHtml(String(line.agent)).replace(/"/g, '&quot;')}"` : '';
            const groupAttr = line.groupId ? ` data-group-id="${this.escapeHtml(String(line.groupId)).replace(/"/g, '&quot;')}"` : '';
            const safeGroupColor = /^#[\da-f]{6}$/i.test(line.groupColor || '') ? line.groupColor : '';
            const groupStyle = safeGroupColor ? ` style="--lyrics-group-color:${safeGroupColor}"` : '';
            const previousAgent = this.lyrics[index - 1]?.agent;
            const agentLabel = line.agentName && line.agent !== previousAgent ? `<span class="lyrics-agent-label">${this.escapeHtml(line.agentName)}</span>` : '';
            return `<div class="lyrics-line${interludeClass}${chorusClass}" data-index="${index}" ${timeAttr}${endTimeAttr}${agentAttr}${groupAttr}${groupStyle}>${agentLabel}${lineContent}</div>`;
        }).join('');

        this.lyricsContent.innerHTML = lyricsHTML;

        if (this.lyricsType === 'synced') {
            const indicator = document.createElement('div');
            indicator.className = 'sync-indicator';
            indicator.innerHTML = '🎵 同步歌詞';
            this.lyricsContent.insertBefore(indicator, this.lyricsContent.firstChild);
        }

        // 新歌詞：重建行/字快取，停掉舊彈簧，下一幀高亮會重新套距離樣式並滾動
        this._cancelSpringScroll();
        this._buildLyricLineCache();
        this._highlightedIndex = -999;
        this._appliedStyleRange = null;
        this._expectedScrollTop = this.lyricsContent.scrollTop;
        this._syncLyricScrollPad();
        this._onLyricsChangedForStage();
        this._restartProgressClockAfterLyricsChange();
    }

    // 套用新歌詞後統一重啟播放時鐘。displayLyrics/_onLyricsChangedForStage
    // 只做一次性高亮；若 updateProgress 的 rAF 迴圈先前已停（例如套用
    // 歌詞前剛好暫停/切歌/某一幀例外），高亮與進度條會凍結到下次輪詢
    // （最久 15 秒）才動，看起來像「套用歌詞要等很久才生效」。
    // updateProgress 開頭會先 cancel 既有 rAF 與 interval，重啟不會
    // 產生重複迴圈；暫停中呼叫也安全（只跑一幀、不續排 rAF）。
    _restartProgressClockAfterLyricsChange() {
        if (!this.currentTrack) return;
        try {
            this.updateProgress();
        } catch (error) {
            console.warn('[Player] 套用歌詞後重啟播放時鐘失敗（已隔離）:', error);
        }
    }

    updateLyricsHighlight(currentTime) {
        // 舞台模組/DOM 若在 bindEvents 時尚未就緒，這裡補初始化（只成功一次）
        if (!this._lyricStyleInitialized) this._initLyricStyles();
        if (!this.lyrics || this.lyrics.length === 0) return;

        if (this.lyricsContent?.matches('braccato-lyrics')) {
            if (Number.isFinite(Number(currentTime))) {
                this.lyricsContent.currentTime = Math.max(0, Number(currentTime) / 1000);
            }
            this.lyricsContent.playing = Boolean(this.currentTrack?.isPlaying);
            // 全螢幕舞台：braccato 列表被隱藏，改餵舞台層（索引自行以時間掃描）；
            // 嵌入模式（非全螢幕舞台樣式）直接顯示 braccato 全列表，不餵舞台。
            if (this._isFullscreenStageActive() && Number.isFinite(Number(currentTime))) {
                try {
                    this.currentLyricIndex = this._stageIndexForTime(Number(currentTime));
                    if (this._foliumModActive) this._foliumHost?.update();
                    else this._updateLyricStage(Number(currentTime));
                } catch (error) {
                    console.warn('[LyricStage] 舞台更新失敗（已隔離）:', error);
                }
            }
            return;
        }

        // 初始化上一幀時間，用於防抖
        if (this._lastHighlightTime === undefined) {
            this._lastHighlightTime = 0;
        }

        let targetIndex = -1;

        if (currentTime !== undefined) {
            // 檢測是否為 Seek 操作 (時間跳變超過 3秒，放寬閾值以增加穩定性)
            const isSeek = Math.abs(currentTime - this._lastHighlightTime) > 3000;

            this._lastHighlightTime = currentTime;

            if (this.lyricsType === 'synced') {
                // 更加穩定的同步邏輯：尋找最後一行時間小於等於當前時間的歌詞
                targetIndex = this.currentLyricIndex !== undefined ? this.currentLyricIndex : -1;

                // 只有當前時間大於第一句歌詞時間才開始匹配
                if (currentTime >= (this.lyrics[0]?.time || 0)) {
                    // 從當前索引開始向後找，優化性能
                    let searchStartIndex = Math.max(0, targetIndex);
                    // 如果 Seek 了，或者時間倒退了 (例如重播)，從頭開始找
                    if (isSeek || currentTime < (this.lyrics[targetIndex]?.time || 0)) {
                        searchStartIndex = 0;
                        targetIndex = -1;
                    }

                    // 遍歷尋找最佳匹配
                    for (let i = searchStartIndex; i < this.lyrics.length; i++) {
                        const line = this.lyrics[i];
                        const nextLine = this.lyrics[i + 1];

                        // 匹配條件：當前行時間 <= currentTime < 下一行時間 (或沒有下一行)
                        // 給予 200ms 的提前量，讓顯示更自然
                        if (line.time !== undefined && line.time <= currentTime + 200) {
                            // 多行歌詞可能同為 0ms（歌名、作詞等），不能把下一行的 0 當成搜尋終點。
                            targetIndex = i;
                        }
                    }
                } else {
                    // 時間還沒到第一句
                    targetIndex = -1;
                }

            } else {
                // 普通歌詞的時間估算邏輯 - 優化：過濾掉空行以獲得更準確的估算
                if (this.currentTrack && this.currentTrack.duration > 0) {
                    const timeOffset = 500;
                    const adjustedProgress = Math.max(0, (currentTime - timeOffset) / this.currentTrack.duration);

                    // 過濾出有內容的行進行計算
                    const validLines = this.lyrics.map((l, i) => ({ text: (l.text || l), index: i }))
                        .filter(l => typeof l.text === 'string' && l.text.trim().length > 0);

                    if (validLines.length > 0) {
                        const validIndex = Math.floor(adjustedProgress * validLines.length);
                        const clampedValidIndex = Math.max(0, Math.min(validIndex, validLines.length - 1));
                        targetIndex = validLines[clampedValidIndex].index;
                    } else {
                        targetIndex = Math.floor(adjustedProgress * this.lyrics.length);
                        targetIndex = Math.max(0, Math.min(targetIndex, this.lyrics.length - 1));
                    }
                }
            }

            // 只有當索引真正改變時才更新，減少 DOM 操作
            // 注意：不論 autoScroll 是否開啟，都應該更新索引以維持高亮同步
            if (this.currentLyricIndex !== targetIndex) {
                this.currentLyricIndex = targetIndex;
            }
        }

        // 全螢幕舞台：列表隱藏，只餵舞台層（目前句/逐字/翻譯/間奏/時間），
        // 不做列表 DOM 更新。嵌入模式（舞台樣式＋非全螢幕）與 classic
        // 都不進這裡，往下走全列表高亮/自動捲動/逐字填色（只更新目前句），
        // 差別只在 CSS 依樣式換裝（.lyric-embedded-list）。
        if (this._isFullscreenStageActive()) {
            try {
                if (this._foliumModActive) this._foliumHost?.update();
                else this._updateLyricStage(Number.isFinite(Number(currentTime)) ? Number(currentTime) : this._stageLastTime);
            } catch (error) {
                // 例外隔離：舞台渲染出錯不能往上拋，否則 updateProgress 的
                // rAF 迴圈在排下一幀前就中斷，進度與歌詞會一起凍結。
                console.warn('[LyricStage] 舞台更新失敗（已隔離）:', error);
            }
            return;
        }

        // 以下只做有變化的 DOM 更新：行元素與逐字 span 都走快取，
        // 每幀不再 querySelectorAll 全行（舊版每幀掃全部行移除 class）。
        if (!this._ensureLyricLineCache()) return;
        const params = this._getLyricAnimParams();
        const indexChanged = this.currentLyricIndex !== this._highlightedIndex;
        const prevIndex = this._highlightedIndex;

        if (indexChanged) {
            this._highlightedIndex = this.currentLyricIndex;

            // 上一行收尾：移除目前句 class；逐字依方向定格（往前=已唱、往回=未唱）
            // prevIndex 無效（重置/換參數後）時掃一次全行清 class，這是低頻路徑
            if (prevIndex < 0 || prevIndex >= this._lyricLineCache.length) {
                this._lyricLineCache.forEach(line => {
                    line.el.classList.remove('current', 'active', 'interlude');
                });
            }
            const prevLine = this._lyricLineCache[prevIndex];
            if (prevLine) {
                prevLine.el.classList.remove('current', 'active', 'interlude');
                const movingForward = this.currentLyricIndex > prevIndex;
                prevLine.words.forEach(word => {
                    this._setWordState(word, movingForward ? 'passed' : 'waiting', movingForward ? 1 : 0, params, 0);
                });
            }

            const currentLine = this._lyricLineCache[this.currentLyricIndex];
            if (currentLine) {
                const lineData = this.lyrics[this.currentLyricIndex];
                if (lineData && lineData.isInterlude) {
                    currentLine.el.classList.add('interlude', 'active');
                } else {
                    currentLine.el.classList.add('current', 'active');
                }
            }

            // 遠近模糊/透明度/縮放：只在換行（或參數改變）時重算
            this._applyDistanceStyles(this.currentLyricIndex, params);

            // 彈簧滾動到目前句；手動滾動後的暫停期間不搶回，
            // 等下一行且暫停結束才恢復。autoScroll 關閉時完全不滾。
            if (this.autoScroll && currentLine && Date.now() >= this._manualScrollUntil) {
                this._lastScrolledIndex = this.currentLyricIndex;
                this._springScrollToLine(this.currentLyricIndex, params);
            }
        }

        // 逐字填色：每幀只更新目前句的字，且只寫有變化的值
        const currentLine = this._lyricLineCache[this.currentLyricIndex];
        if (currentLine && currentLine.words.length > 0 && Number.isFinite(currentTime)) {
            currentLine.words.forEach(word => {
                const progress = window.LyricAnimation
                    ? window.LyricAnimation.wordProgress(currentTime, word.time, word.duration)
                    : (currentTime >= word.time + word.duration && word.duration > 0 ? 1
                        : currentTime >= word.time ? 0.5 : 0);
                let state;
                if (currentTime >= word.time + word.duration && word.duration > 0) {
                    state = 'passed';
                } else if (currentTime >= word.time) {
                    state = 'active';
                } else {
                    state = 'waiting';
                }
                const glow = state === 'active' && window.LyricAnimation
                    ? window.LyricAnimation.longNoteGlow(word.duration, currentTime - word.time)
                    : 0;
                this._setWordState(word, state, progress, params, glow);
            });
        }
    }

    // ---- 歌詞動畫（逐字填色＋彈簧滾動＋遠近模糊）----
    // 數學在 public/js/modules/lyric-animation.js（純函數、可單元測試），
    // 這裡只負責快取、事件與把數值套到 DOM。

    // ---- 舞台歌詞樣式（第一批換景/流光/心象/雲階/隱喻、第二批浮名/傾訴/商籟/提示詞/動字實驗台、第三批調諧/凝彩/繪光/花火/靜止、第四批霧箋/町景/莫奈/時計/群唱 + 經典列表）----
    // 純邏輯（註冊表/段落切分/強度/設定驗證）在 js/modules/lyric-styles.js，
    // 這裡只負責面板 UI、舞台 DOM 渲染與把播放狀態餵進舞台。
    // 視覺與動畫皆為原創，只參考樣式名稱與「多種舞台樣式」的概念。

    _isLyricStageActive() {
        return Boolean(this._lyricStyleSettings &&
            this._lyricStyleSettings.styleId !== 'classic' &&
            window.LyricStyles && window.LyricStyles.isImplemented(this._lyricStyleSettings.styleId));
    }

    // 登入/登出/無音樂切換後主動重套樣式設定，讓全螢幕版面即時
    // 跟著開/關，不只靠 MutationObserver（觀察器只作備援）。
    // 尚未初始化（模組/DOM 未就緒）時跳過，初始化時會自行套用。
    _reapplyLyricStyleSettings() {
        if (!this._lyricStyleInitialized || !this._lyricStyleSettings) return;
        try {
            this._applyLyricStyleSettings(false);
        } catch (error) {
            this.log('⚠️ 重套歌詞樣式設定失敗: ' + (error && error.message ? error.message : error));
        }
    }

    // 全螢幕舞台版面是否啟用：開關開＋舞台樣式且播放器已顯示
    // （純判斷在 lyric-styles.js isFullscreenStageActive）。
    // 未登入時播放器 inline display:none，絕不能套全螢幕版面把
    // 登入卡藏掉；authSection 殘留 display 不阻擋（登入後
    // showPlayerSection 已設 auth none/player grid）。
    // 可見性看 inline style 而非 computed style，因為全螢幕 CSS
    // 本身會把 player-section 強制 display:block !important，
    // 用 computed 判斷會在登出後誤判仍可見而困在全螢幕。
    _isFullscreenStageActive() {
        if (!this._lyricStyleSettings || !window.LyricStyles ||
            typeof window.LyricStyles.isFullscreenStageActive !== 'function') {
            return false;
        }
        const playerSection = this.playerSection || document.getElementById('player-section');
        // 元素不存在/播放器未顯示先擋下（也防舊版模組忽略 visibility）
        if (!playerSection || playerSection.style.display === 'none') return false;
        const authSection = this.authSection || document.getElementById('auth-section');
        return window.LyricStyles.isFullscreenStageActive(this._lyricStyleSettings, {
            playerDisplay: playerSection.style.display,
            authDisplay: authSection ? authSection.style.display : null
        });
    }

    // 目前呈現模式：classic-list / embedded-list（舞台樣式非全螢幕，
    // 全列表＋樣式換裝）/ fullscreen-stage（只顯示目前句置中）。
    // 純判斷在 lyric-styles.js lyricPresentationMode；舊模組缺函數時
    // 以全螢幕判斷＋舞台樣式判斷退化推導，不讓版面卡死。
    _lyricPresentationMode() {
        if (!this._lyricStyleSettings || !window.LyricStyles) return 'classic-list';
        if (typeof window.LyricStyles.lyricPresentationMode === 'function') {
            const playerSection = this.playerSection || document.getElementById('player-section');
            const authSection = this.authSection || document.getElementById('auth-section');
            return window.LyricStyles.lyricPresentationMode(this._lyricStyleSettings, {
                playerDisplay: playerSection ? playerSection.style.display : null,
                authDisplay: authSection ? authSection.style.display : null
            });
        }
        if (!this._isLyricStageActive()) return 'classic-list';
        return this._isFullscreenStageActive() ? 'fullscreen-stage' : 'embedded-list';
    }

    // 全螢幕浮動按鈕組的偏移顯示與 lyrics-controls 同步
    // （updateOffsetDisplay 也會呼叫這裡，任何來源改偏移都即時反映）。
    _syncStageOffsetDisplay() {
        const el = document.getElementById('stage-fab-offset-display');
        if (!el) return;
        el.textContent = window.LyricStyles &&
            typeof window.LyricStyles.formatLyricsOffset === 'function'
            ? window.LyricStyles.formatLyricsOffset(this.lyricsTimeOffset || 0)
            : `${(this.lyricsTimeOffset || 0) > 0 ? '+' : ''}${((this.lyricsTimeOffset || 0) / 1000).toFixed(1)}s`;
    }

    // 退出全螢幕舞台：關閉開關並持久化，完全恢復原版面。
    // 重新開啟在樣式面板的「全螢幕舞台」開關。
    _exitFullscreenStage() {
        if (!this._lyricStyleSettings) return;
        this._lyricStyleSettings.fullscreenStage = false;
        this._closeLyricStylePanel();
        this._applyLyricStyleSettings(true);
    }

    // ---- Folium 模組宿主整合（模組本體渲染，見 js/modules/folium-host.js）----
    // 已接通模組（已發送/已發送·iOS 26/黑膠）在全螢幕舞台由模組自己
    // 的 client.mjs 渲染；嵌入列表維持列表。模組崩潰退回經典列表並
    // 提示；模組檔尚未 vendor/載入失敗則退回既有原生舞台並提示一次。

    _foliumModForCurrentStyle() {
        if (!window.FoliumHost || !this._lyricStyleSettings) return null;
        return window.FoliumHost.modForStyle(this._lyricStyleSettings.styleId);
    }

    _ensureFoliumHost() {
        if (this._foliumHost) return this._foliumHost;
        if (!window.FoliumHost) return null;
        this._foliumHost = window.FoliumHost.createHost({
            importModule: (url) => import(new URL(url, document.baseURI).href),
            fetchJson: async (url) => {
                const res = await fetch(new URL(url, document.baseURI).href);
                if (!res.ok) throw new Error('HTTP ' + res.status + ' ' + url);
                return res.json();
            },
            fetch: (url, init) => fetch(url, init),
            storage: window.localStorage,
            toast: (message) => this.showToast(message),
            onLog: (level, modId, message) => {
                if (level === 'error') console.warn(`[Folium:${modId}]`, message);
            },
            playbackControl: async (action, arg) => {
                if (action === 'seek') return this.seekTo(arg * 1000);
                if (action === 'seekToLyricTime') {
                    return this.seekTo(arg * 1000 - (this.lyricsTimeOffset || 0));
                }
                if (action === 'toggle' || action === 'play' || action === 'pause') {
                    const playing = Boolean(this.currentTrack?.isPlaying);
                    if (action === 'toggle' || (action === 'play') !== playing) {
                        this.playPauseBtn?.click();
                    }
                    return undefined;
                }
                if (action === 'next') return window.spotifyWebPlayer?.nextTrack?.();
                if (action === 'previous') return window.spotifyWebPlayer?.previousTrack?.();
                return undefined;
            }
        });
        return this._foliumHost;
    }

    // 餵給宿主的播放狀態快照（宿主映射成 FoliumStageContext）
    _foliumState() {
        const bg = this._backgroundContext();
        const settings = this._lyricStyleSettings || {};
        return {
            lyrics: this.lyrics || [],
            lyricsKey: this._foliumLyricsKey,
            durationMs: this.currentTrack ? Number(this.currentTrack.duration) || 0 : 0,
            track: this.currentTrack ? {
                id: this.currentTrack.id,
                name: this.currentTrack.name || '',
                artist: this.currentTrack.artist || '',
                album: this.currentTrack.album || null,
                image: window.coverProxyUrl(this.currentTrack.image || '') || null
            } : null,
            lyricTimeMs: this.getCurrentProgress() + (this.lyricsTimeOffset || 0),
            playbackMs: this.getCurrentProgress(),
            isPlaying: Boolean(this.currentTrack?.isPlaying),
            coverUrl: bg.coverUrl,
            theme: {
                name: document.documentElement.dataset.theme || 'spotify-v3',
                backgroundColor: bg.theme.backgroundColor,
                primaryColor: bg.theme.primaryColor,
                accentColor: bg.theme.accentColor,
                secondaryColor: bg.theme.secondaryColor,
                animationIntensity: settings.intensity || 'normal',
                isDaylight: bg.isDaylight
            },
            transparentBackdrop: settings.transparentBackdrop === true,
            display: { showText: true, lyricsFontScale: 1 },
            convertText: typeof convertToTraditional === 'function'
                ? (s) => convertToTraditional(s) : null
        };
    }

    _onFoliumModError(info) {
        const kind = info && info.kind;
        const modId = info && info.modId;
        this._foliumModActive = false;
        this._stageEl?.classList.remove('folium-mod-active');
        const modStage = document.getElementById('folium-mod-stage');
        if (modStage) {
            modStage.hidden = true;
            modStage.style.visibility = '';
        }
        if (kind === 'not-vendored' || kind === 'load-failed' ||
            kind === 'invalid-manifest' || kind === 'invalid-entry' || kind === 'no-mod') {
            // 模組檔尚未就緒：本次工作階段不再重試，退回既有原生舞台
            if (modId && !this._foliumModUnavailable[modId]) {
                this._foliumModUnavailable[modId] = true;
                this.showToast('模組本體尚未就緒，先以現有樣式顯示');
            }
            if (this._isFullscreenStageActive() && this.lyrics?.length) {
                this._stageState.key = '';
                this._updateLyricStage(this.getCurrentProgress() + (this.lyricsTimeOffset || 0));
            }
            return;
        }
        // 模組已載入但 activate/mount/執行崩潰：退回可用的預設樣式
        this.showToast('模組樣式出錯，已切回預設樣式');
        if (this._lyricStyleSettings &&
            this._lyricStyleSettings.styleId !== window.LyricStyles.DEFAULT_STYLE_ID) {
            this._lyricStyleSettings.styleId = window.LyricStyles.DEFAULT_STYLE_ID;
            this._applyLyricStyleSettings(true);
        }
    }

    // 全螢幕＋已接通模組樣式 → 掛載模組本體；其餘情況卸載。
    // 回傳 true 表示模組接管舞台（原生舞台渲染跳過）。
    _syncFoliumModStage(fullscreenActive) {
        const mod = fullscreenActive ? this._foliumModForCurrentStyle() : null;
        const modStage = document.getElementById('folium-mod-stage');
        if (!mod || this._foliumModUnavailable[mod.modId] || !modStage) {
            this._foliumHost?.unmount();
            this._foliumModActive = false;
            this._foliumPendingStyleId = '';
            this._foliumMountedStyleId = '';
            this._stageEl?.classList.remove('folium-mod-active');
            if (modStage) {
                modStage.hidden = true;
                modStage.style.visibility = '';
            }
            return false;
        }
        const host = this._ensureFoliumHost();
        if (!host) return false;
        if (this._foliumModActive && this._foliumMountedStyleId === mod.styleId) return true;
        if (this._foliumPendingStyleId === mod.styleId) return false;
        this._foliumModActive = false;
        this._foliumMountedStyleId = '';
        this._foliumPendingStyleId = mod.styleId;
        this._stageEl?.classList.remove('folium-mod-active');
        // Keep layout dimensions available while loading so mobile/WebGL mods
        // do not mount against a zero-sized display:none container.
        modStage.hidden = false;
        modStage.style.visibility = 'hidden';
        host.mountStyle({
            styleId: mod.styleId,
            container: modStage,
            getState: () => this._foliumState(),
            onError: (info) => this._onFoliumModError(info)
        }).then((result) => {
            if (result?.stale || this._foliumPendingStyleId !== mod.styleId ||
                !this._isFullscreenStageActive() ||
                this._lyricStyleSettings?.styleId !== mod.styleId) return;
            this._foliumPendingStyleId = '';
            this._foliumMountedStyleId = mod.styleId;
            this._foliumModActive = true;
            modStage.hidden = false;
            modStage.style.visibility = '';
            this._stageEl?.classList.add('folium-mod-active');
        }).catch(() => {
            if (this._foliumPendingStyleId === mod.styleId) {
                this._foliumPendingStyleId = '';
                modStage.hidden = true;
                modStage.style.visibility = '';
            }
        });
        return false;
    }

    // 全螢幕封面背景同步：目前歌曲封面模糊鋪滿＋暗化（CSS），
    // 換歌時雙層交叉淡化；無封面退回主題背景（CSS 漸層）。
    _syncStageCover() {
        if (!this._stageEl || !window.LyricStyles) return;
        const layers = this._stageEl.querySelectorAll('.lyric-stage-cover-layer');
        if (!layers.length) return;
        let src = window.coverProxyUrl((this.currentTrack && this.currentTrack.image) || '');
        if (!src) {
            const img = document.getElementById('album-image');
            src = img ? (img.currentSrc || img.src || '') : '';
        }
        if (src === window.location.href) src = '';
        const css = typeof window.LyricStyles.cssUrlValue === 'function'
            ? window.LyricStyles.cssUrlValue(src) : '';
        const url = css ? src : '';
        this._stageEl.classList.toggle('stage-has-cover', Boolean(url));
        if (url === this._stageCoverUrl) return;
        this._stageCoverUrl = url;
        const nextIndex = (this._stageCoverLayer + 1) % layers.length;
        const next = layers[nextIndex];
        const prev = layers[this._stageCoverLayer];
        next.style.backgroundImage = css;
        // 先讓新層以 opacity 0 就位再啟用，交叉淡化才成立
        void next.offsetWidth;
        next.classList.add('is-active');
        if (prev && prev !== next) prev.classList.remove('is-active');
        this._stageCoverLayer = nextIndex;
        if (this._backgroundLayer && this._backgroundSettings) {
            this._backgroundLayer.apply(this._backgroundSettings);
        }
        if (this._visualLayer && this._visualSettings) {
            this._visualLayer.refresh();
        }
    }

    // ---- 背景類型（Folia 內建 6 種＋跟隨主題） ----
    _backgroundContext() {
        let coverUrl = (this.currentTrack && this.currentTrack.image) || '';
        if (!coverUrl) {
            const img = document.getElementById('album-image');
            coverUrl = img ? (img.currentSrc || img.src || '') : '';
        }
        if (coverUrl === window.location.href) coverUrl = '';
        const styles = window.getComputedStyle(document.documentElement);
        const readVar = (name, fallback) => {
            const value = styles.getPropertyValue(name).trim();
            return value || fallback;
        };
        return {
            coverUrl: coverUrl || null,
            seed: (this.currentTrack && (this.currentTrack.id || this.currentTrack.name)) || coverUrl || 'default',
            theme: {
                backgroundColor: readVar('--background-primary', '#121212'),
                primaryColor: readVar('--primary', '#1db954'),
                secondaryColor: readVar('--secondary', '#535353'),
                accentColor: readVar('--accent', '#1ed760')
            },
            isDaylight: document.documentElement.dataset.themeMode === 'light',
            paused: !(this.currentTrack && this.currentTrack.isPlaying),
            lyricIndex: this.currentLyricIndex,
            presentation: this._lyricPresentationMode()
        };
    }

    _initBackgroundModes() {
        if (this._backgroundLayer || !window.BackgroundModes || !window.BackgroundLayer) return;
        this._backgroundPanel = document.getElementById('background-mode-panel');
        const panelBody = document.getElementById('background-mode-panel-body');
        if (!this._backgroundPanel || !panelBody) return;
        document.body.appendChild(this._backgroundPanel);
        this._backgroundSettings = window.BackgroundModes.loadSettings(window.localStorage);
        this._backgroundLayer = window.BackgroundLayer.create({
            getContext: () => this._backgroundContext()
        });
        let applyTimer = 0;
        const renderPanel = () => window.BackgroundLayer.renderPanel(
            panelBody, this._backgroundSettings, (next) => {
                const modeChanged = !this._backgroundSettings ||
                    this._backgroundSettings.mode !== next.mode;
                this._backgroundSettings = window.BackgroundModes.saveSettings(
                    window.localStorage, next);
                // 滑桿連發去抖 180ms（對照 Folia 莫奈 pipeline debounce），
                // 模式切換立即生效
                window.clearTimeout(applyTimer);
                if (modeChanged) {
                    this._backgroundLayer.apply(this._backgroundSettings);
                } else {
                    applyTimer = window.setTimeout(() => {
                        this._backgroundLayer.apply(this._backgroundSettings);
                    }, 180);
                }
            });
        renderPanel();
        this._backgroundLayer.apply(this._backgroundSettings);

        const togglePanel = () => {
            const opening = this._backgroundPanel.hidden;
            this._backgroundPanel.hidden = !opening;
            document.getElementById('background-mode-open-btn')
                ?.setAttribute('aria-expanded', String(opening));
            document.getElementById('stage-fab-background')
                ?.setAttribute('aria-expanded', String(opening));
            if (opening) {
                this._closeLyricStylePanel();
                if (this._visualPanel) this._visualPanel.hidden = true;
                renderPanel();
            }
        };
        this._toggleBackgroundPanel = togglePanel;
        document.getElementById('background-mode-open-btn')
            ?.addEventListener('click', togglePanel);
        document.getElementById('stage-fab-background')
            ?.addEventListener('click', togglePanel);
        document.getElementById('background-mode-close-btn')
            ?.addEventListener('click', () => {
                this._backgroundPanel.hidden = true;
            });
        document.addEventListener('click', (e) => {
            if (!this._backgroundPanel || this._backgroundPanel.hidden) return;
            if (e.target.closest('#background-mode-panel') ||
                e.target.closest('#background-mode-open-btn') ||
                e.target.closest('#stage-fab-group')) return;
            this._backgroundPanel.hidden = true;
        });
        // 主題顏色/模式變更時背景配色跟著更新（去抖，避免滑桿連發重繪）
        if (typeof MutationObserver !== 'undefined') {
            let timer = 0;
            new MutationObserver(() => {
                if (!this._backgroundSettings || this._backgroundSettings.mode === 'theme') return;
                window.clearTimeout(timer);
                timer = window.setTimeout(() => {
                    if (this._backgroundLayer) {
                        this._backgroundLayer.apply(this._backgroundSettings);
                    }
                }, 250);
            }).observe(document.documentElement, {
                attributes: true,
                attributeFilter: ['style', 'data-theme', 'data-theme-mode', 'data-background-type']
            });
            const albumImage = document.getElementById('album-image');
            if (albumImage) {
                new MutationObserver(() => {
                    if (this._backgroundLayer && this._backgroundSettings) {
                        this._backgroundLayer.apply(this._backgroundSettings);
                    }
                }).observe(albumImage, { attributes: true, attributeFilter: ['src'] });
            }
        }
    }


    _initVisualPresets() {
        if (this._visualLayer || !window.VisualPresets || !window.VisualLayer) return;
        this._visualPanel = document.getElementById('visual-preset-panel');
        const panelBody = document.getElementById('visual-preset-panel-body');
        if (!this._visualPanel || !panelBody) return;
        document.body.appendChild(this._visualPanel);
        this._visualSettings = window.VisualPresets.loadSettings(window.localStorage);
        this._visualLayer = window.VisualLayer.create({
            getContext: () => this._backgroundContext()
        });
        let applyTimer = 0;
        const renderPanel = () => window.VisualLayer.renderPanel(
            panelBody, this._visualSettings, (next) => {
                const presetChanged = !this._visualSettings ||
                    this._visualSettings.preset !== next.preset;
                this._visualSettings = window.VisualPresets.saveSettings(
                    window.localStorage, next);
                window.clearTimeout(applyTimer);
                if (presetChanged) {
                    this._visualLayer.apply(this._visualSettings);
                } else {
                    applyTimer = window.setTimeout(() => {
                        this._visualLayer.apply(this._visualSettings);
                    }, 120);
                }
            });
        renderPanel();
        this._visualLayer.apply(this._visualSettings);

        const togglePanel = () => {
            const opening = this._visualPanel.hidden;
            this._visualPanel.hidden = !opening;
            document.getElementById('visual-preset-open-btn')
                ?.setAttribute('aria-expanded', String(opening));
            document.getElementById('stage-fab-visual')
                ?.setAttribute('aria-expanded', String(opening));
            if (opening) {
                this._closeLyricStylePanel();
                if (this._backgroundPanel) this._backgroundPanel.hidden = true;
                renderPanel();
            }
        };
        this._toggleVisualPanel = togglePanel;
        document.getElementById('visual-preset-open-btn')
            ?.addEventListener('click', togglePanel);
        document.getElementById('stage-fab-visual')
            ?.addEventListener('click', togglePanel);
        document.getElementById('visual-preset-close-btn')
            ?.addEventListener('click', () => {
                this._visualPanel.hidden = true;
            });
        document.addEventListener('click', (e) => {
            if (!this._visualPanel || this._visualPanel.hidden) return;
            if (e.target.closest('#visual-preset-panel') ||
                e.target.closest('#visual-preset-open-btn') ||
                e.target.closest('#stage-fab-group')) return;
            this._visualPanel.hidden = true;
        });
        // 封面換了（換歌）視覺層封面取樣跟著更新
        if (typeof MutationObserver !== 'undefined') {
            const albumImage = document.getElementById('album-image');
            if (albumImage) {
                new MutationObserver(() => {
                    if (this._visualLayer && this._visualSettings &&
                        this._visualSettings.preset !== 'off') {
                        this._visualLayer.refresh();
                    }
                }).observe(albumImage, { attributes: true, attributeFilter: ['src'] });
            }
        }
    }

    _toggleLyricStylePanel() {
        if (!this._stagePanel) return;
        const opening = this._stagePanel.hidden;
        if (opening) this._renderLyricStylePanel();
        this._stagePanel.hidden = !opening;
        this._stageOpenBtn?.setAttribute('aria-expanded', String(opening));
        document.getElementById('stage-fab-style')?.setAttribute('aria-expanded', String(opening));
        if (opening) this._syncLyricStylePanel();
    }

    _initStageFabAutoHide() {
        const group = document.getElementById('stage-fab-group');
        if (!group || this._stageFabAutoHideInitialized) return;
        this._stageFabAutoHideInitialized = true;
        const show = () => {
            if (!this._isFullscreenStageActive()) return;
            clearTimeout(this._stageFabHideTimeout);
            group.classList.add('show');
        };
        const scheduleHide = () => {
            clearTimeout(this._stageFabHideTimeout);
            this._stageFabHideTimeout = setTimeout(() => {
                if (!group.matches(':hover') && !group.querySelector(':focus')) {
                    group.classList.remove('show');
                }
            }, 2000);
        };
        this._showStageFabGroup = show;
        this._scheduleStageFabHide = scheduleHide;
        document.addEventListener('pointermove', (event) => {
            if (this.isMobile || !this._isFullscreenStageActive()) return;
            if (window.innerWidth - event.clientX <= 50 &&
                window.innerHeight - event.clientY <= 220) {
                show();
                scheduleHide();
            }
        }, { passive: true });
        document.addEventListener('pointerdown', () => {
            if (this.isMobile && this._isFullscreenStageActive()) {
                show();
                scheduleHide();
            }
        }, { passive: true });
        group.addEventListener('pointerenter', show);
        group.addEventListener('pointerleave', scheduleHide);
        group.addEventListener('focusin', show);
        group.addEventListener('focusout', scheduleHide);
        group.addEventListener('click', scheduleHide);
    }

    _initLyricStyles() {
        if (this._lyricStyleInitialized || !window.LyricStyles) return;
        this._stageContainer = document.querySelector('.lyrics-container');
        this._stageEl = document.getElementById('lyric-stage');
        this._stagePanel = document.getElementById('lyric-style-panel');
        this._stageOpenBtn = document.getElementById('lyric-style-open-btn');
        // 模組或 DOM 尚未就緒（例如快取混版）時不要標記已初始化，
        // 之後 updateLyricsHighlight 會再嘗試，避免面板永遠沒反應。
        if (!this._stageEl || !this._stagePanel) return;
        // These fixed panels must not remain children of the mobile-hidden
        // lyrics toolbar (opacity: 0 / pointer-events: none).
        document.body.appendChild(this._stagePanel);
        this._lyricStyleInitialized = true;
        this._lyricStyleSettings = window.LyricStyles.loadSettings(window.localStorage);
        this._stageFx.canvas = this._stageEl.querySelector('.lyric-stage-canvas');
        this._stageFx.ctx = this._stageFx.canvas ? this._stageFx.canvas.getContext('2d') : null;
        this._initStageFabAutoHide();
        // 舞台粒子：頁面隱藏立即停 rAF 並清畫布（回到可見後由舞台
        // 自驅時鐘的 _updateLyricStage 重新啟動常駐型粒子）；
        // 舞台尺寸變化只重設畫布不重播粒子
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) this._stopStageCanvas(true);
        });
        const resizeCanvasIfNeeded = () => {
            if (this._lyricStyleSettings &&
                this._isStageCanvasStyle(this._lyricStyleSettings.styleId)) {
                this._resizeStageCanvas();
            }
        };
        if (typeof ResizeObserver !== 'undefined') {
            new ResizeObserver(resizeCanvasIfNeeded).observe(this._stageEl);
        } else {
            window.addEventListener('resize', resizeCanvasIfNeeded, { passive: true });
        }

        // 登入/登出切換播放器可見性時，全螢幕版面要跟著開/關；
        // 封面圖換了（換歌）全螢幕背景要跟著換。
        if (typeof MutationObserver !== 'undefined') {
            const visibilityObserver = new MutationObserver(() => {
                const active = this._isFullscreenStageActive();
                const shown = document.documentElement.dataset.lyricFullscreen === 'on';
                if (active !== shown) this._applyLyricStyleSettings(false);
            });
            const playerSection = document.getElementById('player-section');
            const authSection = document.getElementById('auth-section');
            if (playerSection) visibilityObserver.observe(playerSection, { attributes: true, attributeFilter: ['style'] });
            if (authSection) visibilityObserver.observe(authSection, { attributes: true, attributeFilter: ['style'] });
            const albumImage = document.getElementById('album-image');
            if (albumImage) {
                new MutationObserver(() => this._syncStageCover())
                    .observe(albumImage, { attributes: true, attributeFilter: ['src'] });
            }
        }

        this._renderLyricStylePanel();
        document.addEventListener('folium-user-mods-changed', () => this._renderLyricStylePanel());

        this._stageOpenBtn?.addEventListener('click', () => this._toggleLyricStylePanel());
        document.getElementById('lyric-style-close-btn')?.addEventListener('click', () => this._closeLyricStylePanel());
        // 全螢幕浮動入口：樣式面板 / 主題面板 / 退出全螢幕
        document.getElementById('stage-fab-style')?.addEventListener('click', () => this._toggleLyricStylePanel());
        document.getElementById('stage-fab-theme')?.addEventListener('click', () => {
            this._closeLyricStylePanel();
            const themeOpenBtn = document.getElementById('theme-system-open-btn');
            if (themeOpenBtn) {
                themeOpenBtn.click();
            } else {
                const themePanel = document.getElementById('theme-system-panel');
                if (themePanel) themePanel.hidden = !themePanel.hidden;
            }
        });
        document.getElementById('stage-fab-exit')?.addEventListener('click', () => this._exitFullscreenStage());
        // 全螢幕查歌詞/調快/調慢：重用既有搜尋 modal 與 adjustLyricsOffset
        // （步進 ±100ms 與 lyrics-controls 一致，純函數 lyricsOffsetDelta）。
        // 開 modal 不退出全螢幕；modal z-index 由 CSS 墊高蓋過舞台與藥丸，
        // 關閉後直接回到全螢幕舞台。
        document.getElementById('stage-fab-search')?.addEventListener('click', () => {
            this._closeLyricStylePanel();
            if (typeof this.showLyricsSearchModal === 'function') {
                this.showLyricsSearchModal();
            } else {
                document.getElementById('search-lyrics-btn')?.click();
            }
        });
        const adjustFromFab = (direction) => {
            const delta = window.LyricStyles &&
                typeof window.LyricStyles.lyricsOffsetDelta === 'function'
                ? window.LyricStyles.lyricsOffsetDelta(direction)
                : (direction === 'fast' ? -100 : direction === 'slow' ? 100 : 0);
            if (delta) this.adjustLyricsOffset(delta);
            this._syncStageOffsetDisplay();
        };
        document.getElementById('stage-fab-fast')?.addEventListener('click', () => adjustFromFab('fast'));
        document.getElementById('stage-fab-slow')?.addEventListener('click', () => adjustFromFab('slow'));
        document.getElementById('stage-fab-offset-reset')?.addEventListener('click', () => {
            if (typeof this.resetLyricsOffset === 'function') this.resetLyricsOffset();
            this._syncStageOffsetDisplay();
        });
        this._syncStageOffsetDisplay();
        // Esc：由上而下只處理一層（純決策 escapeKeyAction）——
        // 先關查歌詞 modal、再關樣式面板，主題面板/其他 modal 交給
        // 各自處理不退出，都沒有才退出全螢幕。
        document.addEventListener('keydown', (e) => {
            if (e.key !== 'Escape') return;
            if (this._backgroundPanel && !this._backgroundPanel.hidden) {
                this._backgroundPanel.hidden = true;
                return;
            }
            const searchModal = document.getElementById('lyrics-search-modal');
            const lyricsSearchOpen = Boolean(searchModal &&
                searchModal.style.display && searchModal.style.display !== 'none');
            const themePanel = document.getElementById('theme-system-panel');
            const anyModalOpen = Array.from(document.querySelectorAll('.modal'))
                .some(modal => modal.style.display && modal.style.display !== 'none');
            const state = {
                lyricsSearchOpen,
                stylePanelOpen: !this._stagePanel.hidden,
                themePanelOpen: Boolean(themePanel && !themePanel.hidden),
                anyModalOpen,
                fullscreenActive: this._isFullscreenStageActive()
            };
            const action = window.LyricStyles &&
                typeof window.LyricStyles.escapeKeyAction === 'function'
                ? window.LyricStyles.escapeKeyAction(state)
                : (lyricsSearchOpen ? 'close-lyrics-search'
                    : state.stylePanelOpen ? 'close-style-panel'
                    : (state.themePanelOpen || anyModalOpen) ? 'defer'
                    : state.fullscreenActive ? 'exit-fullscreen' : 'none');
            if (action === 'close-lyrics-search') {
                if (typeof this.hideLyricsSearchModal === 'function') {
                    this.hideLyricsSearchModal();
                } else if (searchModal) {
                    searchModal.style.display = 'none';
                }
            } else if (action === 'close-style-panel') {
                this._closeLyricStylePanel();
            } else if (action === 'exit-fullscreen') {
                this._exitFullscreenStage();
            }
        });
        document.addEventListener('click', (e) => {
            if (this._stagePanel.hidden) return;
            if (e.target.closest('#lyric-style-panel') || e.target.closest('#lyric-style-open-btn') ||
                e.target.closest('#stage-fab-group')) return;
            this._closeLyricStylePanel();
        });
        this._stagePanel.querySelectorAll('[data-intensity]').forEach(btn => {
            btn.addEventListener('click', () => {
                this._lyricStyleSettings.intensity = btn.dataset.intensity;
                this._applyLyricStyleSettings(true);
            });
        });
        // 隨機樣式：隨機選一種已實作樣式（避開目前樣式、可重複點）
        document.getElementById('lyric-style-random-btn')?.addEventListener('click', () => {
            if (typeof window.LyricStyles.randomStyleId === 'function') {
                this._lyricStyleSettings.styleId = window.LyricStyles
                    .randomStyleId(this._lyricStyleSettings.styleId, Math.random);
                this._applyLyricStyleSettings(true);
            }
        });
        document.getElementById('lyric-style-transparent-backdrop')?.addEventListener('change', (e) => {
            this._lyricStyleSettings.transparentBackdrop = e.target.checked;
            this._applyLyricStyleSettings(true);
        });
        document.getElementById('lyric-style-fullscreen-stage')?.addEventListener('change', (e) => {
            // classic 下開全螢幕自動切到上次用的舞台樣式（沒有就流光），
            // 否則勾了完全沒反應、music-card 照舊；面板選中樣式由
            // _applyLyricStyleSettings 內的 _syncLyricStylePanel 同步。
            if (typeof window.LyricStyles.settingsForFullscreenToggle === 'function') {
                this._lyricStyleSettings = window.LyricStyles
                    .settingsForFullscreenToggle(this._lyricStyleSettings, e.target.checked);
            } else {
                this._lyricStyleSettings.fullscreenStage = e.target.checked;
                if (e.target.checked && this._lyricStyleSettings.styleId === 'classic') {
                    this._lyricStyleSettings.styleId = 'lumen-flow';
                }
            }
            this._applyLyricStyleSettings(true);
        });

        this._stageSections = window.LyricStyles.splitSections(this.lyrics || []);
        this._initBackgroundModes();
        this._initVisualPresets();
        this._applyLyricStyleSettings(false);
    }

    _closeLyricStylePanel() {
        if (this._stagePanel) this._stagePanel.hidden = true;
        this._stageOpenBtn?.setAttribute('aria-expanded', 'false');
        document.getElementById('stage-fab-style')?.setAttribute('aria-expanded', 'false');
    }

    _renderLyricStylePanel() {
        const grid = document.getElementById('lyric-style-grid');
        if (!grid || !window.LyricStyles) return;
        const groupSlug = { '列表系': 'list', '舞台大字系': 'bigtext', '粒子光效系': 'glow', '紙感拼貼系': 'paper', '3D透視系': 'perspective', '場景系': 'scene' };
        grid.innerHTML = '';
        window.LyricStyles.ALL_STYLES.forEach(style => {
            const planned = style.status !== 'implemented';
            const card = document.createElement('button');
            card.type = 'button';
            card.className = 'lyric-style-card' + (planned ? ' is-planned' : '');
            card.dataset.styleId = style.id;
            card.disabled = planned;
            card.setAttribute('aria-pressed', 'false');
            card.title = style.concept;
            const preview = document.createElement('span');
            preview.className = `lyric-style-preview preview-${style.id} preview-group-${groupSlug[style.group] || 'unknown'}`;
            preview.setAttribute('aria-hidden', 'true');
            preview.innerHTML = '<i></i><i></i><i></i>';
            const name = document.createElement('span');
            name.className = 'lyric-style-card-name';
            name.textContent = style.name;
            const meta = document.createElement('span');
            meta.className = 'lyric-style-card-meta';
            // 已接通 Folium 宿主的樣式：全螢幕由社區模組本體渲染
            const foliumMod = !planned && window.FoliumHost
                ? window.FoliumHost.modForStyle(style.id) : null;
            if (foliumMod) {
                meta.textContent = (style.group || '') + ' · ';
                const badge = document.createElement('span');
                badge.className = 'folium-mod-badge';
                badge.textContent = '模組本體';
                meta.appendChild(badge);
                card.title = style.concept +
                    `（全螢幕舞台由 Folium 模組 ${foliumMod.modId} 本體渲染，${foliumMod.license}）`;
            } else {
                meta.textContent = planned ? '即將推出' : (style.group || '');
            }
            card.append(preview, name, meta);
            if (!planned) {
                card.addEventListener('click', () => {
                    this._lyricStyleSettings.styleId = style.id;
                    this._applyLyricStyleSettings(true);
                });
            }
            grid.appendChild(card);
        });
    }

    _syncLyricStylePanel() {
        if (!this._stagePanel || !this._lyricStyleSettings) return;
        const { styleId, intensity, transparentBackdrop, fullscreenStage } = this._lyricStyleSettings;
        this._stagePanel.querySelectorAll('.lyric-style-card').forEach(card => {
            const selected = card.dataset.styleId === styleId;
            card.classList.toggle('is-selected', selected);
            card.setAttribute('aria-pressed', String(selected));
        });
        this._stagePanel.querySelectorAll('[data-intensity]').forEach(btn => {
            const selected = btn.dataset.intensity === intensity;
            btn.classList.toggle('is-selected', selected);
            btn.setAttribute('aria-pressed', String(selected));
        });
        const checkbox = document.getElementById('lyric-style-transparent-backdrop');
        if (checkbox) checkbox.checked = Boolean(transparentBackdrop);
        const fullscreenCheckbox = document.getElementById('lyric-style-fullscreen-stage');
        if (fullscreenCheckbox) fullscreenCheckbox.checked = fullscreenStage !== false;
    }

    _applyLyricStyleSettings(save) {
        if (!window.LyricStyles || !this._stageEl) return;
        this._lyricStyleSettings = save
            ? window.LyricStyles.saveSettings(window.localStorage, this._lyricStyleSettings)
            : window.LyricStyles.validateSettings(this._lyricStyleSettings);
        const settings = this._lyricStyleSettings;
        const params = window.LyricStyles.intensityParams(settings.intensity);
        const stageActive = this._isLyricStageActive();
        // 呈現模式：全螢幕才用舞台盒（目前句置中）；舞台樣式非全螢幕
        // 改顯示全列表並套樣式換裝（embedded-list）；classic 原列表。
        const presentation = this._lyricPresentationMode();
        const fullscreenActive = presentation === 'fullscreen-stage';
        const embeddedList = presentation === 'embedded-list';
        const previousPresentation = this._lyricPresentation;
        this._lyricPresentation = presentation;
        const stageFabGroup = document.getElementById('stage-fab-group');
        if (fullscreenActive && previousPresentation !== 'fullscreen-stage') {
            this._showStageFabGroup?.();
            this._scheduleStageFabHide?.();
        } else if (!fullscreenActive && stageFabGroup) {
            clearTimeout(this._stageFabHideTimeout);
            stageFabGroup.classList.remove('show');
        }

        // lyric-stage-active = 舞台盒取代列表（只在全螢幕）；
        // lyric-embedded-list = 全列表＋樣式換裝（CSS 見 styles.css 檔尾）
        this._stageContainer?.classList.toggle('lyric-stage-active', fullscreenActive);
        this._stageContainer?.classList.toggle('lyric-embedded-list', embeddedList);
        this._stageContainer?.classList.toggle('lyric-transparent-backdrop', settings.transparentBackdrop);
        if (this._stageContainer) this._stageContainer.dataset.lyricPresentation = presentation;
        this._stageEl.hidden = !fullscreenActive;
        this._stageEl.dataset.style = settings.styleId;
        // music-card 等全域元件依此同步換裝（CSS 見 styles.css 檔尾分節）
        document.documentElement.dataset.lyricStyle = settings.styleId;
        if (document.body) document.body.dataset.lyricStyle = settings.styleId;
        document.documentElement.dataset.lyricPresentation = presentation;
        if (document.body) document.body.dataset.lyricPresentation = presentation;
        // 全螢幕舞台版面開關（CSS 見 styles.css 檔尾分節）：
        // 開關開＋舞台樣式＋播放器已顯示才啟用，其餘完全原版面。
        document.documentElement.dataset.lyricFullscreen = fullscreenActive ? 'on' : 'off';
        if (document.body) document.body.dataset.lyricFullscreen = fullscreenActive ? 'on' : 'off';
        this._stageEl.classList.toggle('stage-fullscreen', fullscreenActive);
        if (fullscreenActive) {
            this._syncStageCover();
            this._syncStageOffsetDisplay();
        }
        this._stageEl.dataset.intensity = settings.intensity;
        this._stageEl.classList.toggle('stage-transparent-backdrop', settings.transparentBackdrop);
        const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        this._stageReducedMotion = Boolean(reduced);
        this._stageEl.classList.toggle('stage-reduced-motion', Boolean(reduced));
        // 切離 Canvas 樣式／切回 classic／離開全螢幕（嵌入列表）／
        // reduced-motion：粒子 rAF 立即停並清畫布，不留背景迴圈；
        // Canvas 樣式之間互切也先清掉上一種的粒子，避免混跑
        if (!fullscreenActive || reduced || !this._isStageCanvasStyle(settings.styleId) ||
            (this._stageFx.mode && this._stageFx.mode !== settings.styleId)) {
            this._stopStageCanvas(true);
        }
        // 強度變數同時寫舞台盒與歌詞容器，嵌入列表的目前句光暈吃同一組
        const stageVars = {
            '--stage-motion': String(params.motionScale),
            '--stage-transition-ms': `${params.transitionMs}ms`,
            '--stage-scatter': String(params.scatter),
            '--stage-glow': String(params.glow),
            '--stage-float': `${params.floatPx}px`,
            '--stage-enter-scale': String(params.enterScale),
            '--stage-rotate': `${params.rotateDeg}deg`
        };
        Object.entries(stageVars).forEach(([name, value]) => {
            this._stageEl.style.setProperty(name, value);
            this._stageContainer?.style.setProperty(name, value);
        });
        this._syncLyricStylePanel();
        // 背景模式層跟著呈現模式同步（全螢幕/嵌入列表/classic 皆適用）
        if (this._backgroundLayer && this._backgroundSettings) {
            this._backgroundLayer.apply(this._backgroundSettings);
        }

        // 切換即時生效：進全螢幕強制重繪目前句；離開全螢幕（或切回
        // classic）列表高亮在全螢幕期間沒更新，強制重套並捲到目前句；
        // 列表模式之間切換（classic↔嵌入、嵌入換樣式）高亮本來就
        // 是新的，只補一次餵入讓逐字狀態對齊，不重置捲動。
        this._stageState.key = '';
        if (stageActive) this._startStageClock(); else this._stopStageClock();
        // Folium 模組本體接管全螢幕舞台時，原生舞台渲染跳過；
        // 嵌入列表/classic 時卸載模組，維持既有列表行為。
        const foliumActive = this._syncFoliumModStage(fullscreenActive);
        if (fullscreenActive && foliumActive) {
            this._foliumHost?.update();
        } else if (fullscreenActive) {
            if (this.lyrics && this.lyrics.length > 0) {
                this._updateLyricStage(this._stageLastTime || (this.getCurrentProgress() + this.lyricsTimeOffset));
            } else {
                this._renderStagePlaceholder('等待播放音樂...');
            }
        } else if (this.lyrics && this.lyrics.length > 0) {
            const restoreAfterFullscreen = previousPresentation === 'fullscreen-stage';
            if (previousPresentation === 'fullscreen-stage' || previousPresentation === undefined) {
                this._highlightedIndex = -999;
                this._appliedStyleRange = null;
            }
            if (restoreAfterFullscreen) this._deferLyricScroll = true;
            try {
                this.updateLyricsHighlight(this.getCurrentProgress() + this.lyricsTimeOffset);
            } finally {
                if (restoreAfterFullscreen) this._deferLyricScroll = false;
            }
            if (restoreAfterFullscreen) this._restoreLyricsScrollAfterFullscreenExit();
        }
    }

    _restoreLyricsScrollAfterFullscreenExit() {
        requestAnimationFrame(() => {
            if (!this.lyricsContent || this._isFullscreenStageActive() || this.currentLyricIndex < 0) return;
            const params = { ...this._getLyricAnimParams(), stiffness: 48, dampingRatio: 1 };
            params.damping = 2 * params.dampingRatio * Math.sqrt(params.stiffness);
            this._cancelSpringScroll();
            this._springScrollToLine(this.currentLyricIndex, params);
        });
    }

    // 舞台自驅時鐘：舞台樣式啟用期間以 33ms 間隔自行餵入播放進度，
    // 不依賴 updateProgress 的 rAF 迴圈。rAF 迴圈只在 isPlaying 時續跑、
    // 且任一幀例外就會停擺；若只等它餵入，畫面就會凍結在切換當下。
    // 全螢幕餵舞台盒（索引由時間推導）；嵌入模式餵全列表高亮
    // （updateLyricsHighlight 只更新目前句逐字，量化擋無謂 DOM 更新）。
    // 切回 classic 即停。暫停時進度不變，內部以 key/量化擋掉重繪。
    _startStageClock() {
        if (this._stageClockTimer) return;
        this._stageClockTimer = setInterval(() => {
            if (!this._isLyricStageActive()) {
                this._stopStageClock();
                return;
            }
            if (document.hidden) return;
            try {
                const now = this.getCurrentProgress() + (this.lyricsTimeOffset || 0);
                if (this._isFullscreenStageActive() && this._foliumModActive) {
                    // 模組本體：餵播放時鐘（換歌/換歌詞宿主自行重掛載，
                    // 逐字時間由宿主 rAF 以 lyricTime 餵入模組）
                    this._foliumHost?.update();
                } else if (this._isFullscreenStageActive()) {
                    this._updateLyricStage(now);
                } else {
                    this.updateLyricsHighlight(now);
                }
            } catch (error) {
                console.warn('[LyricStage] 舞台更新失敗（已隔離，不影響播放時鐘）:', error);
            }
        }, 33);
    }

    _stopStageClock() {
        if (this._stageClockTimer) {
            clearInterval(this._stageClockTimer);
            this._stageClockTimer = null;
        }
    }

    _onLyricsChangedForStage() {
        if (!window.LyricStyles) return;
        // Folium 宿主以此 key 判斷歌詞/歌曲變化並重掛載模組
        this._foliumLyricsKey = [
            this.currentTrack?.id || '',
            this.lyricsType || '',
            (this.lyrics || []).length,
            this.lyrics?.[0]?.time || 0,
            Date.now()
        ].join('|');
        if (this._foliumModActive) this._foliumHost?.update();
        this._stageSections = window.LyricStyles.splitSections(this.lyrics || []);
        this._stageState = { key: '', index: -999, sectionIndex: -999, words: [], chars: [], charRevealed: -1, lineBucket: -1, hanabiBucket: -1, interlude: null, clockKey: '', interactBucket: -1, interactWord: -999, lastPulseAt: 0, pulseParity: 0 };
        if (this._isFullscreenStageActive() && !this._foliumModActive) {
            this._updateLyricStage(this.getCurrentProgress() + this.lyricsTimeOffset);
        } else if (this._isLyricStageActive() && this.lyrics && this.lyrics.length > 0) {
            // 嵌入列表：新歌詞立即高亮目前句（列表 DOM 已由 displayLyrics 重建）
            try {
                this.updateLyricsHighlight(this.getCurrentProgress() + this.lyricsTimeOffset);
            } catch (error) {
                console.warn('[LyricStage] 嵌入列表更新失敗（已隔離）:', error);
            }
        }
    }

    // 舞台目前句索引：一律由時間推導（純函數在 lyric-styles.js，可測），
    // 不信任外部維護的 currentLyricIndex——它若凍結，舞台不能跟著凍結。
    // 推導不出來（無時間又無歌曲長度）才退回 currentLyricIndex。
    _stageIndexForTime(currentTime) {
        if (!this.lyrics || this.lyrics.length === 0) return -1;
        if (window.LyricStyles && typeof window.LyricStyles.stageIndexForTime === 'function') {
            const index = window.LyricStyles.stageIndexForTime(this.lyrics, currentTime, {
                lyricsType: this.lyricsType,
                durationMs: this.currentTrack ? Number(this.currentTrack.duration) : 0
            });
            if (index >= 0) return index;
            // synced 且還沒到第一句：index=-1 是正確答案，不要退回舊索引
            if (this.lyricsType === 'synced') return -1;
        }
        return this.currentLyricIndex;
    }

    _stageLineText(line) {
        if (!line) return '';
        let text = typeof line === 'string' ? line : (line.text || '');
        try {
            if (typeof convertToTraditional === 'function') text = convertToTraditional(text);
        } catch (e) { /* 轉換失敗用原文 */ }
        return String(text).trim();
    }

    // 詞間空白判斷（純邏輯在 lyric-styles.js）：token 被 trim 後
    // 英文詞會黏在一起，渲染時在需要處補空白文字節點。
    _wordNeedsSpace(left, right) {
        if (window.LyricStyles && typeof window.LyricStyles.needsWordSpace === 'function') {
            return window.LyricStyles.needsWordSpace(left, right);
        }
        const a = String(left || '').replace(/\s+$/, '');
        const b = String(right || '').replace(/^\s+/, '');
        return Boolean(a && b && /[A-Za-z0-9]$/.test(a) && /^[A-Za-z0-9]/.test(b));
    }

    // 逐字文字保留前後空白（英文詞間空格），只做繁體轉換不 trim
    _stageWordText(text) {
        let value = String(text || '');
        try {
            if (typeof convertToTraditional === 'function') value = convertToTraditional(value);
        } catch (e) { /* 轉換失敗用原文 */ }
        return value;
    }

    _renderStagePlaceholder(text) {
        if (!this._stageEl) return;
        const current = this._stageEl.querySelector('.lyric-stage-current');
        const prev = this._stageEl.querySelector('.lyric-stage-prev');
        const next = this._stageEl.querySelector('.lyric-stage-next');
        const prev2 = this._stageEl.querySelector('.lyric-stage-prev2');
        const next2 = this._stageEl.querySelector('.lyric-stage-next2');
        const translation = this._stageEl.querySelector('.lyric-stage-translation');
        const interlude = this._stageEl.querySelector('.lyric-stage-interlude');
        if (current) { current.textContent = text || ''; delete current.dataset.lineNo; }
        if (prev) prev.textContent = '';
        if (next) next.textContent = '';
        if (prev2) prev2.textContent = '';
        if (next2) next2.textContent = '';
        if (translation) translation.textContent = '';
        if (interlude) interlude.hidden = true;
        this._stageEl.classList.remove('stage-line-complete');
        this._resetStageInteraction();
        this._stopStageCanvas(true);
        this._stageState.key = 'placeholder';
        this._stageState.words = [];
        this._stageState.chars = [];
        this._stageState.charRevealed = -1;
        this._stageState.clockKey = '';
    }

    // 舞台每幀入口：只在句/段落/間奏狀態變化時重建 DOM，
    // 逐字進度量化後才寫入，避免每幀無謂重繪。
    _updateLyricStage(currentTime) {
        if (!this._stageEl || !window.LyricStyles) return;
        const now = Number.isFinite(Number(currentTime)) ? Number(currentTime) : 0;
        this._stageLastTime = now;
        if (!this.lyrics || this.lyrics.length === 0) {
            if (this._stageState.key !== 'placeholder') this._renderStagePlaceholder('等待播放音樂...');
            return;
        }

        // 索引由時間推導並回寫 currentLyricIndex，讓切回 classic 時也對齊
        const derivedIndex = this._stageIndexForTime(now);
        if (Number.isFinite(derivedIndex)) this.currentLyricIndex = derivedIndex;
        const index = Math.max(-1, Math.min(this.lyrics.length - 1, derivedIndex ?? -1));
        const line = index >= 0 ? this.lyrics[index] : null;
        const nextLine = this.lyrics[index + 1] || null;
        const isInterlude = !line || line.isInterlude === true ||
            (Number.isFinite(Number(line.endTime)) && now > Number(line.endTime) &&
             nextLine && Number(nextLine.time) - now > 3000);
        let sectionIndex = window.LyricStyles.sectionIndexAt(this._stageSections, index);
        if (sectionIndex < 0) {
            // 間奏時布景先換到下一段（沒有下一段就停在最後一段）
            const upcoming = this._stageSections.findIndex(s => s.startIndex > index);
            sectionIndex = upcoming >= 0 ? upcoming : Math.max(0, this._stageSections.length - 1);
        }

        const key = [this._lyricStyleSettings.styleId, index, isInterlude ? 'i' : 'l',
            sectionIndex, this._lyricStyleSettings.intensity,
            this._lyricStyleSettings.transparentBackdrop ? 't' : ''].join('|');
        if (key !== this._stageState.key) {
            this._stageState.key = key;
            this._stageState.index = index;
            this._stageState.sectionIndex = sectionIndex;
            this._stageState.interlude = isInterlude;
            this._stageState.lineBucket = -1;
            this._stageState.hanabiBucket = -1;
            // 背景模式節奏脈衝：換行 onset（通用圖形縮放/隱現速度，
            // 代替 Folia 的音訊頻段，Spotify SDK 不提供 PCM）
            if (this._backgroundLayer && !isInterlude) this._backgroundLayer.onset(0.7);
            this._renderStageLine(index, line, isInterlude, sectionIndex);
        }
        if (!isInterlude && line) this._updateStageProgress(now, line, index);
        // 時計：間奏時指針也要走（以間奏/下一句起訖推導），其餘樣式不做事
        if (this._lyricStyleSettings.styleId === 'clockwork') {
            this._updateStageClock(now, line, index);
        }
        // 常駐環境粒子（代碼雨/靜雪/餘燼/流麻閃粉）：間奏也持續，
        // 暫停/隱藏/reduced-motion 時 _ensureStageAmbient 內部會擋下，
        // 恢復播放或回到可見後由本時鐘（120ms）自動重新啟動
        if (this._isAmbientParticleStyle(this._lyricStyleSettings.styleId)) {
            this._ensureStageAmbient();
        }
    }

    _renderStageLine(index, line, isInterlude, sectionIndex) {
        const stage = this._stageEl;
        const styleId = this._lyricStyleSettings.styleId;
        const current = stage.querySelector('.lyric-stage-current');
        const prev = stage.querySelector('.lyric-stage-prev');
        const next = stage.querySelector('.lyric-stage-next');
        const prev2 = stage.querySelector('.lyric-stage-prev2');
        const next2 = stage.querySelector('.lyric-stage-next2');
        const translation = stage.querySelector('.lyric-stage-translation');
        const interludeEl = stage.querySelector('.lyric-stage-interlude');
        if (!current) return;

        // 前/後句：跳過間奏行，取最近兩句有文字的
        // （第二句是群唱的外聲部，其餘樣式由 CSS 隱藏，行為不變）
        const neighbourTexts = (from, step) => {
            const found = [];
            for (let i = from; i >= 0 && i < this.lyrics.length && found.length < 2; i += step) {
                const candidate = this.lyrics[i];
                if (candidate && !candidate.isInterlude && this._stageLineText(candidate)) {
                    found.push(this._stageLineText(candidate));
                }
            }
            return found;
        };
        // 淨屏：全螢幕不渲染任何歌詞文字（目前句/上下句/翻譯皆不寫入 DOM，
        // 只留封面背景＋細進度線＋間奏點）；嵌入列表仍顯示全部歌詞。
        const cleanScreen = false; // 淨屏已改模組本體渲染，原生舞台僅作載入失敗退路
        const prevTexts = cleanScreen ? [] : neighbourTexts(index - 1, -1);
        const nextTexts = cleanScreen ? [] : neighbourTexts(index + 1, 1);
        if (prev) prev.textContent = prevTexts[0] || '';
        if (prev2) prev2.textContent = prevTexts[1] || '';
        if (next) next.textContent = nextTexts[0] || '';
        if (next2) next2.textContent = nextTexts[1] || '';

        // 換景布景：依段落輪換三布景與轉場型式
        const backdrop = window.LyricStyles.backdropForSection(sectionIndex);
        stage.dataset.backdrop = String(backdrop.backdrop);
        stage.dataset.transition = backdrop.transition;
        // 商籟行號：段內序號（1 起算、補零兩位），間奏/無段落時退回全曲序號
        const sectionLines = (this._stageSections[sectionIndex] || {}).lineIndexes || [];
        const posInSection = sectionLines.indexOf(index);
        const lineNo = String((posInSection >= 0 ? posInSection : Math.max(0, index)) + 1).padStart(2, '0');
        stage.dataset.lineNo = lineNo;
        current.dataset.lineNo = lineNo;
        // 流動字幕構圖：句序＋段落決定四種構圖輪換（純函數，可測）
        stage.dataset.captionLayout = String(
            typeof window.LyricStyles.captionLayoutForLine === 'function'
                ? window.LyricStyles.captionLayoutForLine(index, sectionIndex) : 0);
        // JIZURA 文字 PV 構圖：句序＋段落決定四種構圖輪換（純函數，可測）
        stage.dataset.pvLayout = String(
            typeof window.LyricStyles.pvLayoutForLine === 'function'
                ? window.LyricStyles.pvLayoutForLine(index, sectionIndex) : 0);
        stage.classList.toggle('stage-is-interlude', Boolean(isInterlude));
        if (interludeEl) interludeEl.hidden = !isInterlude;

        const text = isInterlude ? '' : this._stageLineText(line);
        const translationText = !cleanScreen && !isInterlude && line && line.translation
            ? this._stageLineText({ text: line.translation }) : '';
        if (translation) {
            translation.textContent = translationText;
            translation.hidden = !translationText;
        }

        // 長句自動縮字：字數越多字級越小（平方根曲線，避免縮過頭）
        const length = Math.max(1, Array.from(text).length);
        const fontScale = Math.min(1, Math.max(0.42, Math.sqrt(13 / length)));
        stage.style.setProperty('--stage-font-scale', fontScale.toFixed(3));
        stage.style.setProperty('--stage-line-progress', '0');
        // 歌詞×樣式互動：互動樣式才啟用脈衝層與場景反應（見 lyric-styles.js）
        stage.dataset.interaction = window.LyricStyles.isInteractiveStyleId(styleId) ? 'on' : 'off';
        this._resetStageInteraction();

        current.innerHTML = '';
        this._stageState.words = [];
        this._stageState.chars = [];
        this._stageState.charRevealed = -1;
        // 淨屏不建歌詞 DOM；words/chars 留空，_updateStageProgress
        // 會走整行進度分支更新 --stage-line-progress（細進度線）。
        if (text && !cleanScreen) {
            const words = Array.isArray(line.words)
                ? line.words.filter(w => w && String(w.text || '').trim() !== '' || (w && w.text))
                : [];
            const hasWords = words.length > 0 && words.some(w => Number.isFinite(Number(w.time)));
            // 第二批大字系：無逐字資料時拆字元逐個揭示（見 _renderStageChars）
            // 第三批光效系、第四批場景/群唱同樣拆字元揭示；靜止刻意整行呈現（幾乎無動畫）
            const charStyles = ['lumen-flow', 'mindscape', 'metaphor', 'floating-name', 'confide', 'sonnet', 'tuning', 'condensed-color', 'light-painting', 'fireworks', 'mist-note', 'townscape', 'monet', 'clockwork', 'chorus', 'loop', 'mirror-stage', 'mega-screen', 'flowing-captions', 'dopamine', 'ayu', 'jump-jump', 'blank-stage', 'flowing-captions-simple', 'flowing-captions-full']; // 模組本體樣式不在此列（全螢幕由模組渲染）
            if (styleId === 'stillness') {
                const span = document.createElement('span');
                span.className = 'stage-word stage-whole-line';
                span.textContent = text;
                current.appendChild(span);
            } else if (styleId === 'cloud-steps') {
                this._renderStageSteps(current, text, hasWords ? words : null);
            } else if (hasWords) {
                let dropcapDone = false;
                // 詞間空白：token 兩端空白收掉、需要處補空白文字節點，
                // 否則英文詞黏在一起且目前字放大會壓到鄰字（見
                // lyric-styles.js needsWordSpace）。純空白 token 跳過。
                const wordCores = words.map(w => this._stageWordText(w.text).replace(/^\s+|\s+$/g, ''));
                // 雙語·注音：line.romanized 對位到逐字上方作 ruby 標註；
                // 無注音資料時 annotations 全空、不渲染 ruby，退化顯示翻譯行
                const rubyNotes = []; // 雙語注音已改模組本體渲染
                let rubyIndex = 0;
                words.forEach((word, i) => {
                    const wordText = wordCores[i];
                    if (!wordText) return;
                    const span = document.createElement('span');
                    span.className = 'stage-word waiting';
                    span.style.setProperty('--wi', String(i));
                    span.style.setProperty('--wtotal', String(words.length));
                    // 商籟首字放大：第一個非空白字的首字元獨立成 span
                    if (styleId === 'sonnet' && !dropcapDone && wordText.trim() !== '') {
                        const chars = Array.from(wordText);
                        const cap = document.createElement('span');
                        cap.className = 'stage-dropcap';
                        cap.textContent = chars[0];
                        span.append(cap, document.createTextNode(chars.slice(1).join('')));
                        dropcapDone = true;
                    } else if (rubyNotes.length > 0) {
                        const ruby = document.createElement('ruby');
                        ruby.className = 'stage-ruby';
                        const rt = document.createElement('rt');
                        rt.textContent = rubyNotes[rubyIndex++] || '';
                        ruby.append(document.createTextNode(wordText), rt);
                        span.appendChild(ruby);
                    } else {
                        span.textContent = wordText;
                    }
                    current.appendChild(span);
                    const nextCore = wordCores.slice(i + 1).find(t => t) || '';
                    if (nextCore && this._wordNeedsSpace(wordText, nextCore)) {
                        current.appendChild(document.createTextNode(' '));
                    }
                    this._stageState.words.push(this._stageWordState(span, words, i));
                });
            } else if (charStyles.includes(styleId) && Array.from(text).length <= 240) {
                this._renderStageChars(current, text, styleId, '');
            } else {
                // 無逐字資料：退化整行，以 --stage-line-progress 表現整行進度
                const span = document.createElement('span');
                span.className = 'stage-word stage-whole-line';
                span.textContent = text;
                current.appendChild(span);
            }
        }

        // MiSide 掉落：新句先回到原位（移除上一句唱完的墜落狀態）
        stage.classList.remove('stage-line-complete');
        // 進場轉場只在換句/換段時觸發一次
        current.classList.remove('stage-enter');
        void current.offsetWidth;
        current.classList.add('stage-enter');
        // 花火/粒子歌詞/IronTime/電蝕刻痕/重工電鋸火花：換句時在舞台中央偏上綻放一發（間奏不放，留給呼吸點）
        if (styleId === 'fireworks' && !isInterlude && text) this._burstStageFireworks(null, 1);
        // 煙花：換句發射一發升空彈（升至高空才綻放，不在目前字原地小綻放，
        // 與花火區隔）；整行四分點再各發一發，見 _updateHanabiShells
    }

    _stageWordState(span, words, i) {
        const time = Number(words[i].time) || 0;
        let duration = Number(words[i].duration) || 0;
        if (duration <= 0 && words[i + 1] && Number(words[i + 1].time) > time) {
            duration = Number(words[i + 1].time) - time;
        }
        return { el: span, time, duration, state: 'waiting', bucket: -1 };
    }

    // 雲階：詞塊階梯錯落下行（有逐字依字分塊、無逐字依字數分塊整行高亮）
    _renderStageSteps(current, text, words) {
        const chunks = [];
        if (words) {
            let chunk = [];
            let chars = 0;
            words.forEach((word, i) => {
                chunk.push({ word, index: i });
                chars += Array.from(String(word.text || '')).length;
                if (chars >= 4 || /\s$/.test(String(word.text || ''))) {
                    chunks.push(chunk); chunk = []; chars = 0;
                }
            });
            if (chunk.length) chunks.push(chunk);
        } else {
            const chars = Array.from(text.replace(/\s+/g, ''));
            for (let i = 0; i < chars.length; i += 4) chunks.push(chars.slice(i, i + 4).join(''));
        }
        chunks.forEach((chunk, stepIndex) => {
            const step = document.createElement('span');
            step.className = 'stage-step';
            step.style.setProperty('--step', String(stepIndex));
            if (words) {
                const chunkCores = chunk.map(({ word }) =>
                    this._stageWordText(word.text).replace(/^\s+|\s+$/g, ''));
                chunk.forEach(({ word, index }, ci) => {
                    const core = chunkCores[ci];
                    if (!core) return;
                    const span = document.createElement('span');
                    span.className = 'stage-word waiting';
                    span.textContent = core;
                    step.appendChild(span);
                    const nextCore = chunkCores.slice(ci + 1).find(t => t) || '';
                    if (nextCore && this._wordNeedsSpace(core, nextCore)) {
                        step.appendChild(document.createTextNode(' '));
                    }
                    this._stageState.words.push(this._stageWordState(span, words, index));
                });
            } else {
                step.textContent = chunk;
                step.classList.add('stage-whole-line');
            }
            current.appendChild(step);
        });
    }


    // 第二批大字系的無逐字退化：整行拆成字元 span，
    // 由 _updateStageProgress 依整行進度逐個揭示（量化到 5% 格才動 DOM）。
    _renderStageChars(current, text, styleId, romanized) {
        let dropcapDone = false;
        const chars = Array.from(text);
        // 雙語·注音拆字元路徑：注音對位到每字元上方（無注音不渲染 ruby）
        const rubyNotes = romanized &&
            typeof window.LyricStyles.rubyAnnotations === 'function'
            ? window.LyricStyles.rubyAnnotations(chars.length, romanized) : [];
        chars.forEach((ch, i) => {
            const span = document.createElement('span');
            span.className = 'stage-word stage-char waiting';
            span.style.setProperty('--wi', String(i));
            span.style.setProperty('--wtotal', String(chars.length));
            if (styleId === 'sonnet' && !dropcapDone && ch.trim() !== '') {
                span.classList.add('stage-dropcap');
                dropcapDone = true;
            }
            // 空格用不換行空格，避免 inline-block 字元寬度塌陷
            if (rubyNotes.length > 0 && ch.trim() !== '') {
                const ruby = document.createElement('ruby');
                ruby.className = 'stage-ruby';
                const rt = document.createElement('rt');
                rt.textContent = rubyNotes[i] || '';
                ruby.append(document.createTextNode(ch), rt);
                span.appendChild(ruby);
            } else {
                span.textContent = ch === ' ' ? '\u00A0' : ch;
            }
            current.appendChild(span);
            this._stageState.chars.push(span);
        });
    }

    // 整行進度 bucket（0..20，量化 5%）：本句到下一句的時間推導，
    // 整行退化與 MiSide 掉落（唱完墜落）共用同一口徑。
    _stageLineProgressBucket(now, line, index) {
        const start = Number.isFinite(Number(line.time)) ? Number(line.time) : now;
        const nextLine = this.lyrics[index + 1];
        const end = Number.isFinite(Number(line.endTime)) && Number(line.endTime) > start
            ? Number(line.endTime)
            : (nextLine && Number.isFinite(Number(nextLine.time)) && Number(nextLine.time) > start
                ? Number(nextLine.time) : start + 4000);
        return Math.round(window.LyricStyles.quantizeProgress((now - start) / (end - start), 20) * 20);
    }



    // ---- 歌詞 × 樣式互動餵入（第十七批）----
    // 沿用 120ms 自驅時鐘與既有量化：整行進度 20 格、目前字變化才寫 DOM，
    // 不每幀寫入、不讀 layout（脈衝位置只在觸發當下量一次目前字中心）。
    // 餵入介面（CSS 變數/dataset，樣式自由取用）：
    //   --line-progress / --stage-line-progress（0..1）、data-line-phase（0..3）、
    //   --word-index / --word-total / --word-ratio、data-word-pulse（0/1 交替）、
    //   --pulse-x / --pulse-y（目前字中心 %）、--pulse-opacity-cap / --pulse-ms。
    // 脈衝頻率/亮度封頂與 reduced-motion/手機降載走 interactionParams 純函數。
    _resetStageInteraction() {
        if (!this._stageEl) return;
        this._stageState.interactBucket = -1;
        this._stageState.interactWord = -999;
        this._stageEl.style.setProperty('--line-progress', '0');
        this._stageEl.style.setProperty('--word-index', '-1');
        this._stageEl.style.setProperty('--word-total', '0');
        this._stageEl.style.setProperty('--word-ratio', '0');
        this._stageEl.dataset.linePhase = '0';
    }

    _updateStageInteraction(now, line, index, activeWordIndex, activeWordEl, wordTotal) {
        if (!this._stageEl || !window.LyricStyles) return;
        const bucket = this._stageLineProgressBucket(now, line, index);
        if (bucket !== this._stageState.interactBucket) {
            this._stageState.interactBucket = bucket;
            const progress = bucket / 20;
            this._stageEl.style.setProperty('--line-progress', String(progress));
            this._stageEl.style.setProperty('--stage-line-progress', String(progress));
            this._stageEl.dataset.linePhase = String(
                window.LyricStyles.linePhaseForProgress(progress));
        }
        if (!Number.isFinite(activeWordIndex) || activeWordIndex < 0) return;
        if (activeWordIndex === this._stageState.interactWord) return;
        this._stageState.interactWord = activeWordIndex;
        const total = Math.max(1, Math.floor(Number(wordTotal) || 1));
        this._stageEl.style.setProperty('--word-index', String(activeWordIndex));
        this._stageEl.style.setProperty('--word-total', String(total));
        this._stageEl.style.setProperty('--word-ratio',
            String(Math.min(1, (activeWordIndex + 1) / total)));
        // 目前字脈衝：只給互動樣式、節流封頂、reduced-motion 不觸發
        if (!window.LyricStyles.isInteractiveStyleId(this._lyricStyleSettings.styleId)) return;
        const params = window.LyricStyles.interactionParams(
            this._lyricStyleSettings.intensity,
            window.innerWidth || 0, this._stageReducedMotion);
        const wallNow = Date.now();
        if (!window.LyricStyles.interactionPulseAllowed(
            this._stageState.lastPulseAt, wallNow, params)) return;
        this._stageState.lastPulseAt = wallNow;
        this._stageState.pulseParity = this._stageState.pulseParity ? 0 : 1;
        if (activeWordEl && typeof activeWordEl.getBoundingClientRect === 'function') {
            const stageRect = this._stageEl.getBoundingClientRect();
            const wordRect = activeWordEl.getBoundingClientRect();
            if (stageRect.width > 0 && stageRect.height > 0) {
                const x = ((wordRect.left + wordRect.width / 2 - stageRect.left) / stageRect.width) * 100;
                const y = ((wordRect.top + wordRect.height / 2 - stageRect.top) / stageRect.height) * 100;
                this._stageEl.style.setProperty('--pulse-x',
                    `${Math.min(96, Math.max(4, x)).toFixed(1)}%`);
                this._stageEl.style.setProperty('--pulse-y',
                    `${Math.min(92, Math.max(8, y)).toFixed(1)}%`);
            }
        }
        this._stageEl.style.setProperty('--pulse-opacity-cap', String(params.pulseOpacityCap));
        this._stageEl.style.setProperty('--pulse-ms', `${params.pulseMs}ms`);
        this._stageEl.dataset.wordPulse = String(this._stageState.pulseParity);
    }

    _updateStageProgress(now, line, index) {
        const words = this._stageState.words;
        if (words.length > 0) {
            let activeWordIndex = -1;
            let activeWordEl = null;
            words.forEach((word, wordIndex) => {
                const progress = window.LyricAnimation
                    ? window.LyricAnimation.wordProgress(now, word.time, word.duration)
                    : (now >= word.time ? 1 : 0);
                const state = word.duration > 0 && now >= word.time + word.duration ? 'passed'
                    : now >= word.time ? 'active' : 'waiting';
                const bucket = Math.round(window.LyricStyles.quantizeProgress(progress, 100) * 100);
                if (state === 'active') { activeWordIndex = wordIndex; activeWordEl = word.el; }
                if (word.state === state && word.bucket === bucket) return;
                const becameActive = state === 'active' && word.state !== 'active';
                word.state = state;
                word.bucket = bucket;
                word.el.classList.remove('waiting', 'active', 'passed');
                word.el.classList.add(state);
                word.el.style.setProperty('--word-fill', `${bucket}%`);
                // 花火/粒子歌詞/IronTime/電蝕刻痕/重工電鋸火花：目前字切換時在該字位置小綻放
                if (becameActive && this._lyricStyleSettings.styleId === 'fireworks') {
                    this._burstStageFireworks(word.el, 0.55);
                }
            });
            // 歌詞×樣式互動：整行進度＋目前字事件（量化/節流後才寫 DOM）
            this._updateStageInteraction(now, line, index, activeWordIndex, activeWordEl, words.length);
            // MiSide 掉落有逐字資料時也要追整行進度（唱完墜落）
            return;
        }
        // 整行退化：以本句到下一句的時間算整行進度，量化到 5% 才寫 DOM
        const bucket = this._stageLineProgressBucket(now, line, index);
        if (bucket === this._stageState.lineBucket) return;
        this._stageState.lineBucket = bucket;
        // 花火/粒子歌詞/IronTime/電蝕刻痕/重工電鋸火花整行退化（無逐字也無字元拆分時）：每 25% 進度一發
        if (this._lyricStyleSettings.styleId === 'fireworks' &&
            this._stageState.chars.length === 0 && bucket > 0 && bucket % 5 === 0) {
            this._burstStageFireworks(null, 0.7);
        }
        this._stageEl.style.setProperty('--stage-line-progress', String(bucket / 20));
        // 歌詞×樣式互動（拆字揭示以最後揭示字元為目前字；整行退化只餵進度）
        {
            const charsNow = this._stageState.chars;
            const revealedNow = charsNow.length > 0
                ? window.LyricStyles.revealedCount(bucket / 20, charsNow.length, 20) : 0;
            this._updateStageInteraction(now, line, index,
                revealedNow > 0 ? revealedNow - 1 : -1,
                revealedNow > 0 ? charsNow[revealedNow - 1] : null,
                charsNow.length);
        }
        // 字元揭示（第二批無逐字退化）：只更新變化區間的字元狀態，
        // 最後一個已揭示字元標 active（打字游標/目前字），其餘 passed。
        const chars = this._stageState.chars;
        if (chars.length > 0) {
            const revealed = window.LyricStyles.revealedCount(bucket / 20, chars.length, 20);
            if (revealed !== this._stageState.charRevealed) {
                const from = Math.max(0, Math.min(revealed, this._stageState.charRevealed) - 1);
                const to = Math.max(revealed, this._stageState.charRevealed);
                for (let i = from; i < to && i < chars.length; i++) {
                    chars[i].classList.remove('waiting', 'active', 'passed');
                    chars[i].classList.add(i < revealed - 1 ? 'passed' : i === revealed - 1 ? 'active' : 'waiting');
                }
                this._stageState.charRevealed = revealed;
                // 花火/粒子歌詞/IronTime/電蝕刻痕/重工電鋸火花拆字揭示：新揭示字元位置小綻放
                if (this._lyricStyleSettings.styleId === 'fireworks' && revealed > 0) {
                    this._burstStageFireworks(chars[revealed - 1], 0.45);
                }
            }
        }
    }

    // 時計指針：角度由 lyric-styles.js 的 clockAngles 純函數推導
    // （秒針=本句/間奏進度跳格、分針=全曲進度、時針=全曲走一刻度），
    // 只用舞台已有的 now/句起訖/歌曲長度/句序，不改餵入介面。
    // 秒針格或分針整度變化時才寫 CSS 變數，避免每幀重繪。
    _updateStageClock(now, line, index) {
        if (!this._stageEl || !window.LyricStyles) return;
        const nextLine = this.lyrics[index + 1] || null;
        const start = line && Number.isFinite(Number(line.time)) ? Number(line.time) : 0;
        let end = line && Number.isFinite(Number(line.endTime)) && Number(line.endTime) > start
            ? Number(line.endTime)
            : (nextLine && Number.isFinite(Number(nextLine.time)) && Number(nextLine.time) > start
                ? Number(nextLine.time) : start + 4000);
        if (!(end > start)) end = start + 4000;
        const angles = window.LyricStyles.clockAngles({
            nowMs: now,
            lineStartMs: start,
            lineEndMs: end,
            songDurationMs: this.currentTrack ? Number(this.currentTrack.duration) : 0,
            lineIndex: index,
            totalLines: this.lyrics ? this.lyrics.length : 0
        });
        const key = `${Math.round(angles.secondDeg)}|${Math.round(angles.minuteDeg)}`;
        if (key === this._stageState.clockKey) return;
        this._stageState.clockKey = key;
        this._stageEl.style.setProperty('--clock-second-deg', `${angles.secondDeg.toFixed(1)}deg`);
        this._stageEl.style.setProperty('--clock-minute-deg', `${angles.minuteDeg.toFixed(1)}deg`);
        this._stageEl.style.setProperty('--clock-hour-deg', `${angles.hourDeg.toFixed(2)}deg`);
    }

    // ---- 舞台 Canvas 粒子引擎（第三批花火＋第八/九/十/十一/十二/十四/十五/十六批粒子）----
    // 花火/粒子歌詞/IronTime/電蝕刻痕/重工電鋸火花是綻放型（換句/目前字
    // 觸發、消散後停迴圈；IronTime 火花偏水平濺射＋衝擊波、電蝕刻痕
    // 電火花＋電弧折線、電鋸火花向下扇形噴濺）；煙花是升空彈型
    // （換句/整行四分點自底部發射、升至高空綻成大輪菊垂柳長拖尾，
    // 不在目前字原地綻放，與花火區隔）；
    // 代碼雨/靜雪/餘燼/流麻閃粉/生物螢光/水底教室是常駐型（整場緩落/
    // 緩升/漂浮、粒子回收重用不增生）。
    // 十二種共用同一張畫布與同一條 rAF，同一時間只有一種樣式在跑；
    // 只在全螢幕、頁面可見、非 reduced-motion、非暫停時跑，
    // 切走樣式/切回 classic/離開全螢幕/暫停/頁面隱藏都停 rAF 並清畫布。
    // 粒子上限/DPR/手機降載走 lyric-styles.js 的預算純函數
    // （particleBudget / ambientParticleBudget，Node 可測）。
    _isStageCanvasStyle(styleId) {
        const ids = (window.LyricStyles && window.LyricStyles.STAGE_CANVAS_STYLE_IDS) ||
            ['fireworks', 'mirror-stage', 'light-painting'];
        return ids.includes(styleId);
    }

    _isAmbientParticleStyle(styleId) {
        const ids = (window.LyricStyles && window.LyricStyles.AMBIENT_PARTICLE_STYLE_IDS) ||
            ['mirror-stage', 'light-painting'];
        return ids.includes(styleId);
    }

    _stageCanvasAllowed(styleId) {
        if (!this._stageFx.canvas || !this._stageFx.ctx) return false;
        if (!this._lyricStyleSettings || this._lyricStyleSettings.styleId !== styleId) return false;
        if (!this._isFullscreenStageActive() || document.hidden) return false;
        if (this._stageReducedMotion) return false;
        if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
        if (this.currentTrack && this.currentTrack.isPlaying === false) return false;
        return true;
    }

    _stageFireworksAllowed() {
        return this._stageCanvasAllowed('fireworks');
    }

    // 目前樣式的粒子預算：花火走 particleBudget，第八/九/十/十一/十二/十四/十五/十六批走
    // ambientParticleBudget（同一形狀：maxParticles/burstParticles/dprCap）
    _stageParticleBudget() {
        const settings = this._lyricStyleSettings || {};
        if (settings.styleId === 'fireworks') {
            return window.LyricStyles.particleBudget(
                settings.intensity, window.innerWidth, this._stageReducedMotion);
        }
        return window.LyricStyles.ambientParticleBudget(
            settings.styleId, settings.intensity, window.innerWidth, this._stageReducedMotion);
    }

    _resizeStageCanvas() {
        const fx = this._stageFx;
        if (!fx.canvas || !this._stageEl) return false;
        const budget = this._stageParticleBudget();
        const width = this._stageEl.clientWidth;
        const height = this._stageEl.clientHeight;
        if (!width || !height) return false;
        const dpr = Math.min(window.devicePixelRatio || 1, budget.dprCap);
        if (fx.width !== width || fx.height !== height || fx.dpr !== dpr) {
            fx.width = width;
            fx.height = height;
            fx.dpr = dpr;
            fx.canvas.width = Math.round(width * dpr);
            fx.canvas.height = Math.round(height * dpr);
        }
        return true;
    }

    _startStageCanvasLoop() {
        const fx = this._stageFx;
        if (!fx.rafId) {
            fx.lastTs = 0;
            fx.rafId = requestAnimationFrame(ts => this._tickStageCanvas(ts));
        }
    }

    // 綻放型（花火/粒子歌詞）：anchorEl 為目前字元素，null 則舞台中央偏上
    _burstStageParticles(anchorEl, scale) {
        const styleId = this._lyricStyleSettings ? this._lyricStyleSettings.styleId : '';
        if (!this._stageCanvasAllowed(styleId) || !this._resizeStageCanvas()) return;
        const fx = this._stageFx;
        if (fx.mode && fx.mode !== styleId) this._stopStageCanvas(true);
        fx.mode = styleId;
        const budget = this._stageParticleBudget();
        if (budget.maxParticles <= 0 || budget.burstParticles <= 0) return;
        if (styleId === 'hanabi-lizi') {
            // 煙花升空彈：自舞台底部拖著金色軌跡升至高空（apex 約
            // 高度 16%–30%），引信燒完才在 tick 內綻成大輪菊垂柳；
            // 發射點在中央帶隨機偏移，不綁目前字位置（與花火區隔）。
            const palettes = [
                ['#ffd166', '#ff8fb8'], ['#7ef0d4', '#ffd166'],
                ['#ff8fb8', '#b79cff'], ['#8ecae6', '#ffffff'],
                ['#ffb35c', '#ff6b8a']
            ];
            const palette = palettes[Math.floor(Math.random() * palettes.length)];
            const startY = fx.height * 0.98;
            const apexY = fx.height * (0.16 + Math.random() * 0.14);
            const fuse = 0.85 + Math.random() * 0.35;
            fx.particles.push({
                kind: 'shell',
                x: fx.width * (0.3 + Math.random() * 0.4), y: startY,
                vx: (Math.random() - 0.5) * 36, vy: (apexY - startY) / fuse,
                life: fuse, maxLife: fuse, size: 2.2,
                starCount: Math.max(12, Math.round(budget.burstParticles * (scale || 1))),
                color: palette[0], color2: palette[1]
            });
            if (fx.particles.length > budget.maxParticles) {
                fx.particles.splice(0, fx.particles.length - budget.maxParticles);
            }
            this._startStageCanvasLoop();
            return;
        }
        let cx = fx.width * 0.5;
        let cy = fx.height * 0.4;
        if (anchorEl && this._stageEl) {
            const stageRect = this._stageEl.getBoundingClientRect();
            const rect = anchorEl.getBoundingClientRect();
            if (rect.width || rect.height) {
                cx = rect.left + rect.width / 2 - stageRect.left;
                cy = rect.top + rect.height / 2 - stageRect.top;
            }
        }
        const styles = getComputedStyle(this._stageEl);
        const colors = ['--primary', '--accent', '--lyric-active']
            .map(name => styles.getPropertyValue(name).trim()).filter(Boolean);
        if (!colors.length) colors.push('#ffd166', '#ff7b9c', '#8ecae6');
        // 粒子歌詞綻放比花火收斂（速度/壽命/尺寸較小，像字周圍聚散的星塵）；
        // IronTime 是鍛打火花：固定熔橙色盤、偏水平濺射、壽命短，並帶衝擊波環；
        // 電蝕刻痕是電火花：固定電青色盤、高速短壽命，並帶電弧折線（見下）；
        // 重工電鋸火花：固定熔白色盤、自切口向下扇形噴濺（角度限下半平面，
        // 不往上飛擋字）、重力最強快速墜落，光敏安全不頻閃
        const gentle = styleId === 'particle-lyrics';
        const forge = styleId === 'iron-time';
        const etch = styleId === 'electro-etch';
        const saw = styleId === 'chainsaw-sparks';
        // 重工電鋸火花 LIZI 568 移植：火花 255,228,180／橙 255,132,40／熔融 255,80,10／藍白 159,216,255
        const palette = saw ? ['#ffe4b4', '#ff8428', '#ff500a', '#9fd8ff']
            : forge ? ['#ffd166', '#ff9e3d', '#ff6b1a', '#fff3d6']
            // 電蝕刻痕 LIZI 067 移植：火花 255,244,214／橙 255,142,48／暗紅 198,56,22／衝擊 196,240,255
            : etch ? ['#fff4d6', '#ff8e30', '#c63816', '#c4f0ff']
            // 花火 Folia hanabi 移植：night 角色火花色（hanabi/color.ts ROLES.night.sparks）
            : styleId === 'fireworks' ? ['#ffd166', '#ff6fa5', '#7bdff2', '#ffffff', '#b79cff']
            // 粒子歌詞 LIZI 001 移植：亮檔近白、中檔 rgb(220,228,255)、accent [140,150,255]
            : gentle ? ['#ffffff', '#dce4ff', '#8c96ff'] : colors;
        const count = Math.max(6, Math.round(budget.burstParticles * (scale || 1)));
        for (let i = 0; i < count; i++) {
            const angle = saw ? Math.PI * (0.12 + Math.random() * 0.76)
                : Math.random() * Math.PI * 2;
            const speed = saw ? 140 + Math.random() * 320
                : etch ? 130 + Math.random() * 300
                : forge ? 90 + Math.random() * 260
                : gentle ? 28 + Math.random() * 105 : 55 + Math.random() * 215;
            const life = saw ? 0.3 + Math.random() * 0.45
                : etch ? 0.22 + Math.random() * 0.38
                : forge ? 0.35 + Math.random() * 0.5
                : gentle ? 0.5 + Math.random() * 0.65 : 0.7 + Math.random() * 0.85;
            fx.particles.push({
                x: cx, y: cy, px: cx, py: cy,
                vx: Math.cos(angle) * speed * (forge ? 1.25 : 1),
                vy: saw ? Math.sin(angle) * speed * 0.85 + 40
                    : Math.sin(angle) * speed * (forge ? 0.55 : 1) - (gentle ? 18 : forge ? 30 : etch ? 8 : 42),
                life, maxLife: life,
                size: saw ? 0.7 + Math.random() * 1.4
                    : etch ? 0.7 + Math.random() * 1.1
                    : forge ? 0.8 + Math.random() * 1.5
                    : gentle ? 0.9 + Math.random() * 1.7 : 1.1 + Math.random() * 2.1,
                color: palette[Math.floor(Math.random() * palette.length)]
            });
        }
        if (etch) {
            // 電弧：數條鋸齒折線自目前字竄出（計入同一粒子預算封頂，見下方 splice）
            const arcCount = Math.max(2, Math.round(count / 6));
            for (let i = 0; i < arcCount; i++) {
                const angle = Math.random() * Math.PI * 2;
                const reach = (46 + Math.random() * 74) * (scale || 1);
                fx.particles.push({
                    kind: 'arc', x: cx, y: cy,
                    x2: cx + Math.cos(angle) * reach, y2: cy + Math.sin(angle) * reach * 0.72,
                    seed: Math.random() * 100,
                    life: 0.16 + Math.random() * 0.14, maxLife: 0.3, size: 1.4,
                    color: palette[Math.floor(Math.random() * palette.length)]
                });
            }
        }
        if (forge) {
            // 衝擊波：一圈擴散環（計入同一粒子預算封頂，見下方 splice）
            fx.particles.push({
                kind: 'ring', x: cx, y: cy, r: 8, vr: 240 * (scale || 1),
                life: 0.45, maxLife: 0.45, size: 2, color: '#ffb35c'
            });
        }
        // 封頂：超過預算丟最舊的，混亂＋連續逐字也不爆量
        if (fx.particles.length > budget.maxParticles) {
            fx.particles.splice(0, fx.particles.length - budget.maxParticles);
        }
        this._startStageCanvasLoop();
    }

    _burstStageFireworks(anchorEl, scale) {
        if (this._lyricStyleSettings && this._lyricStyleSettings.styleId === 'fireworks') {
            this._burstStageParticles(anchorEl, scale);
        }
    }

    // 常駐型粒子工廠：initial=true 時散布在畫面內（進場即有雨/雪/火星），
    // 之後回收時從邊緣重新進入。粒子物件回收重用，數量恆等於預算上限。
    _spawnAmbientParticle(styleId, initial) {
        const fx = this._stageFx;
        const width = Math.max(1, fx.width);
        const height = Math.max(1, fx.height);
        const speedScale = { calm: 0.7, normal: 1, chaotic: 1.35 }[
            this._lyricStyleSettings ? this._lyricStyleSettings.intensity : 'normal'] || 1;
        if (styleId === 'code-rain') {
            // LIZI 027 代码雨移植：格寬 CW=20、亂碼字集照原碼 CHURN
            const columnWidth = 20;
            const columns = Math.max(1, Math.floor(width / columnWidth));
            const glyphs = 'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎ0123456789ABCDEF#$%&*+=<>';
            return {
                x: Math.floor(Math.random() * columns) * columnWidth + columnWidth / 2,
                y: initial ? Math.random() * height : -20 - Math.random() * 120,
                vy: (95 + Math.random() * 165) * speedScale,
                size: 12 + Math.random() * 5,
                glyph: glyphs[Math.floor(Math.random() * glyphs.length)],
                glyphs,
                alpha: 0.5 + Math.random() * 0.5
            };
        }
        if (styleId === 'quiet-snow') {
            // LIZI 008 静雪移植：三層飄雪視差（遠/中/近 r、速、tint、α 照原碼
            // LAYERS，數量仍受本專案預算封頂、手機降載 55%）
            const snowLayers = [
                { r: 1.3, sp: 16, a: 0.16, tint: 'rgb(150,190,245)' },
                { r: 2.0, sp: 30, a: 0.24, tint: 'rgb(205,225,255)' },
                { r: 3.2, sp: 54, a: 0.38, tint: 'rgb(244,250,255)' }
            ];
            const layer = snowLayers[Math.random() < 0.55 ? 1 : (Math.random() < 0.6 ? 0 : 2)];
            return {
                x: Math.random() * width,
                y: initial ? Math.random() * height : -8 - Math.random() * 40,
                vy: layer.sp * (0.7 + Math.random() * 0.6) * speedScale,
                size: layer.r * (0.8 + Math.random() * 0.5),
                swayPhase: Math.random() * Math.PI * 2,
                swayAmp: 8 + Math.random() * 18,
                swaySpeed: 0.4 + Math.random() * 0.7,
                alpha: Math.min(0.85, layer.a * 2.1),
                color: layer.tint
            };
        }
        if (styleId === 'glitter-flow') {
            // 流麻閃粉：微片在流體中緩慢漂移旋轉、明滅閃爍（出界由繪製端環繞回收）
            var glitterColors = ['#ffd166', '#ff8fb8', '#7ef0d4', '#b79cff', '#ffffff'];
            return {
                x: Math.random() * width,
                y: Math.random() * height,
                vx: (Math.random() - 0.5) * 16 * speedScale,
                vy: (4 + Math.random() * 12) * speedScale,
                size: 1.6 + Math.random() * 2.2,
                rot: Math.random() * Math.PI,
                rotSpeed: (Math.random() - 0.5) * 1.6,
                flickerPhase: Math.random() * Math.PI * 2,
                flickerSpeed: 1.2 + Math.random() * 2.4,
                color: glitterColors[Math.floor(Math.random() * glitterColors.length)],
                alpha: 0.4 + Math.random() * 0.6
            };
        }
        if (styleId === 'bioluminescence') {
            // 生物螢光：浮游光點緩升漂移、呼吸明滅（出界由繪製端回收到底部）
            // LIZI 099 移植：光暈核 150,255,220／60,220,170／前沿 90,220,190／核心 126,246,245
            var bioColors = ['#96ffdc', '#3cdcaa', '#5adcbe', '#7ef6f5'];
            return {
                x: Math.random() * width,
                y: initial ? Math.random() * height : height + 8 + Math.random() * 40,
                vx: (Math.random() - 0.5) * 10 * speedScale,
                vy: -(5 + Math.random() * 11) * speedScale,
                size: 1 + Math.random() * 2.1,
                flickerPhase: Math.random() * Math.PI * 2,
                flickerSpeed: 0.5 + Math.random() * 1.1,
                color: bioColors[Math.floor(Math.random() * bioColors.length)],
                alpha: 0.35 + Math.random() * 0.55
            };
        }
        if (styleId === 'underwater-classroom') {
            // 水底教室：氣泡自底部緩升、左右搖曳（出界由繪製端回收到底部）
            return {
                x: Math.random() * width,
                y: initial ? Math.random() * height : height + 10 + Math.random() * 50,
                vy: -(14 + Math.random() * 30) * speedScale,
                size: 1.6 + Math.random() * 4.6,
                swayPhase: Math.random() * Math.PI * 2,
                swayAmp: 5 + Math.random() * 13,
                swaySpeed: 0.5 + Math.random() * 0.9,
                alpha: 0.3 + Math.random() * 0.5
            };
        }
        if (styleId === 'mirror-stage') {
            // 鏡台 Folia diorama 移植：點陣走廊的點自遠方霧中向鏡頭流動
            // （dioramaParticleModel.ts 點雲的 Canvas 近似，預算封頂）
            const angle = Math.random() * Math.PI * 2;
            const radius = 0.12 + Math.random() * 0.88;
            return {
                x: width / 2 + Math.cos(angle) * radius * width * 0.52,
                y: height / 2 + Math.sin(angle) * radius * height * 0.52,
                angle, radius: initial ? radius : 0.06 + Math.random() * 0.1,
                vr: (0.028 + Math.random() * 0.05) * speedScale,
                size: 0.8 + Math.random() * 1.9,
                alpha: 0.25 + Math.random() * 0.6,
                color: ['#ffffff', '#ffd9a0', '#9fd8ff'][Math.floor(Math.random() * 3)]
            };
        }
        if (styleId === 'light-painting') {
            // 繪光 Folia lumiere 移植：體積光中的浮塵緩漂明滅（moteAmount 近似）
            return {
                x: Math.random() * width,
                y: Math.random() * height,
                vx: (Math.random() - 0.5) * 9 * speedScale,
                vy: -(2 + Math.random() * 6) * speedScale,
                size: 0.7 + Math.random() * 1.8,
                flickerPhase: Math.random() * Math.PI * 2,
                flickerSpeed: 0.4 + Math.random() * 0.9,
                alpha: 0.2 + Math.random() * 0.55
            };
        }
        // embers：LIZI 010 余烬移植——自由火星升速 26–70、尺寸四檔 1.45–2.55
        // 的近似（預算封頂），自底部緩升、左右漂移、明滅
        return {
            x: Math.random() * width,
            y: initial ? height * (0.35 + Math.random() * 0.65) : height + 6 + Math.random() * 50,
            vx: (Math.random() - 0.5) * 22,
            vy: -(26 + Math.random() * 44) * speedScale,
            size: 0.9 + Math.random() * 1.65,
            flickerPhase: Math.random() * Math.PI * 2,
            flickerSpeed: 2 + Math.random() * 4,
            alpha: 0.45 + Math.random() * 0.55
        };
    }

    // 常駐型啟動/維持：由舞台自驅時鐘每 120ms 呼叫（間奏也呼叫）。
    // 不允許跑（暫停/隱藏/reduced-motion/非全螢幕）時直接停並清畫布；
    // 強度或寬度變化使預算改變時，粒子數即時修剪/補齊到新上限。
    _ensureStageAmbient() {
        const styleId = this._lyricStyleSettings ? this._lyricStyleSettings.styleId : '';
        if (!this._isAmbientParticleStyle(styleId)) return;
        if (!this._stageCanvasAllowed(styleId)) {
            // 暫停期間時鐘仍每 120ms 呼叫：已停妥就不重複清畫布
            if (this._stageFx.mode || this._stageFx.rafId || this._stageFx.particles.length) {
                this._stopStageCanvas(true);
            }
            return;
        }
        if (!this._resizeStageCanvas()) return;
        const fx = this._stageFx;
        if (fx.mode !== styleId) {
            this._stopStageCanvas(true);
            fx.mode = styleId;
        }
        const budget = this._stageParticleBudget();
        if (budget.maxParticles <= 0) {
            this._stopStageCanvas(true);
            return;
        }
        if (fx.particles.length > budget.maxParticles) {
            fx.particles.length = budget.maxParticles;
        }
        while (fx.particles.length < budget.maxParticles) {
            fx.particles.push(this._spawnAmbientParticle(styleId, fx.particles.length === 0 || !fx.rafId));
        }
        this._startStageCanvasLoop();
    }

    _tickStageCanvas(ts) {
        const fx = this._stageFx;
        fx.rafId = 0;
        const styleId = fx.mode;
        if (!styleId || !this._stageCanvasAllowed(styleId) || fx.particles.length === 0) {
            this._stopStageCanvas(true);
            return;
        }
        const dt = Math.min(0.05, fx.lastTs ? (ts - fx.lastTs) / 1000 : 0.016);
        fx.lastTs = ts;
        const ctx = fx.ctx;
        ctx.setTransform(fx.dpr, 0, 0, fx.dpr, 0, 0);
        ctx.clearRect(0, 0, fx.width, fx.height);
        if (this._isAmbientParticleStyle(styleId)) {
            this._drawAmbientParticles(ctx, styleId, ts / 1000, dt);
            // 常駐型：只要還允許跑就續跑（暫停/隱藏在下一幀開頭被擋下並清畫布）
            fx.rafId = requestAnimationFrame(next => this._tickStageCanvas(next));
            return;
        }
        // 綻放型（花火/粒子歌詞/IronTime/電蝕刻痕/重工電鋸火花/煙花）：
        // 重力＋阻力、拖尾線段、消散後停迴圈；煙花升空彈引信燒完時
        // 產生的大輪菊星先收進 pendingSpawns，filter 後再併入並封頂
        // （直接 push 會被 filter 結果覆蓋丟棄）。
        const pendingSpawns = [];
        const gentle = styleId === 'particle-lyrics';
        const forge = styleId === 'iron-time';
        const etch = styleId === 'electro-etch';
        const saw = styleId === 'chainsaw-sparks';
        ctx.globalCompositeOperation = 'lighter';
        ctx.lineCap = 'round';
        fx.particles = fx.particles.filter(p => {
            p.life -= dt;
            // 煙花升空彈引信燒完不直接消散，要進 shell 分支綻成大輪菊
            if (p.life <= 0 && p.kind !== 'shell') return false;
            if (p.kind === 'arc') {
                // 電蝕刻痕電弧：三段鋸齒折線，每幀以 seed 抖動中點（不頻閃、壽命短）
                const mx1 = p.x + (p.x2 - p.x) / 3 + Math.sin(p.seed + ts / 28) * 9;
                const my1 = p.y + (p.y2 - p.y) / 3 + Math.cos(p.seed * 1.7 + ts / 24) * 9;
                const mx2 = p.x + (p.x2 - p.x) * 2 / 3 + Math.cos(p.seed + ts / 26) * 9;
                const my2 = p.y + (p.y2 - p.y) * 2 / 3 + Math.sin(p.seed * 2.3 + ts / 30) * 9;
                ctx.globalAlpha = Math.max(0, p.life / p.maxLife) * 0.9;
                ctx.strokeStyle = p.color;
                ctx.lineWidth = p.size;
                ctx.beginPath();
                ctx.moveTo(p.x, p.y);
                ctx.lineTo(mx1, my1);
                ctx.lineTo(mx2, my2);
                ctx.lineTo(p.x2, p.y2);
                ctx.stroke();
                return true;
            }
            if (p.kind === 'shell') {
                // 煙花升空彈：拖著金色上升軌跡，引信燒完綻成大輪菊——
                // 外圈星等角均布（輪菊花瓣感，非隨機散射）、內圈小環
                // 換色，星體之後走 willow 垂柳物理（見下）。
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                ctx.globalAlpha = 0.55;
                ctx.strokeStyle = '#ffd98a';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(p.x - p.vx * 0.06, p.y + 54);
                ctx.lineTo(p.x, p.y);
                ctx.stroke();
                ctx.globalAlpha = 1;
                ctx.fillStyle = '#fff6d8';
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                ctx.fill();
                if (p.life > 0) return true;
                const baseSpeed = Math.max(120, Math.min(260, Math.min(fx.width, fx.height) * 0.34));
                const outer = Math.max(8, Math.round(p.starCount * 0.7));
                const inner = Math.max(0, p.starCount - outer);
                for (let i = 0; i < outer + inner; i++) {
                    const isOuter = i < outer;
                    const ringCount = isOuter ? outer : inner;
                    const angle = (i - (isOuter ? 0 : outer)) / ringCount * Math.PI * 2 +
                        (Math.random() - 0.5) * 0.06 + (isOuter ? 0 : Math.PI / Math.max(1, inner));
                    const speed = baseSpeed * (isOuter ? 0.92 + Math.random() * 0.16 : 0.5 + Math.random() * 0.12);
                    const starLife = 1.7 + Math.random() * 0.8;
                    pendingSpawns.push({
                        kind: 'willow', x: p.x, y: p.y,
                        vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
                        life: starLife, maxLife: starLife,
                        size: 1.4 + Math.random() * 1,
                        color: isOuter ? p.color : p.color2
                    });
                }
                return false;
            }
            if (p.kind === 'willow') {
                // 垂柳星：輕重力＋強阻力，星體懸停後緩緩垂落；拖尾沿
                // 速度反方向拉長成垂柳光絲，末段平滑淡出（不頻閃）。
                p.vy += 95 * dt;
                p.vx *= (1 - 0.9 * dt);
                p.vy *= (1 - 0.55 * dt);
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.maxLife * 1.6));
                ctx.strokeStyle = p.color;
                ctx.lineWidth = p.size;
                ctx.beginPath();
                ctx.moveTo(p.x - p.vx * 0.14, p.y - p.vy * 0.14);
                ctx.lineTo(p.x, p.y);
                ctx.stroke();
                return true;
            }
            if (p.kind === 'ring') {
                // IronTime 衝擊波環：擴散＋淡出，不受重力
                p.r += p.vr * dt;
                ctx.globalAlpha = Math.max(0, p.life / p.maxLife) * 0.8;
                ctx.strokeStyle = p.color;
                ctx.lineWidth = p.size;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                ctx.stroke();
                return true;
            }
            p.px = p.x;
            p.py = p.y;
            p.vy += (gentle ? 120 : saw ? 520 : forge ? 420 : etch ? 70 : 255) * dt; // 重力（粒子歌詞較輕、電鋸火花墜最快、鍛打火花次之、電火花近乎失重）
            p.vx *= (1 - 0.55 * dt); // 空氣阻力
            p.vy *= (1 - 0.22 * dt);
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
            ctx.globalAlpha = alpha;
            ctx.strokeStyle = p.color;
            ctx.lineWidth = p.size;
            ctx.beginPath();
            ctx.moveTo(p.px, p.py);
            ctx.lineTo(p.x, p.y);
            ctx.stroke();
            return true;
        });
        if (pendingSpawns.length > 0) {
            fx.particles = fx.particles.concat(pendingSpawns);
            const cap = this._stageParticleBudget().maxParticles;
            if (cap > 0 && fx.particles.length > cap) {
                fx.particles.splice(0, fx.particles.length - cap);
            }
        }
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
        if (fx.particles.length > 0) {
            fx.rafId = requestAnimationFrame(next => this._tickStageCanvas(next));
        } else {
            ctx.clearRect(0, 0, fx.width, fx.height);
            fx.lastTs = 0;
            fx.mode = '';
        }
    }

    _drawAmbientParticles(ctx, styleId, timeSec, dt) {
        const fx = this._stageFx;
        if (styleId === 'code-rain') {
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            for (const p of fx.particles) {
                p.y += p.vy * dt;
                if (Math.random() < dt * 2.2) {
                    p.glyph = p.glyphs[Math.floor(Math.random() * p.glyphs.length)];
                }
                if (p.y - p.size * 3 > fx.height) {
                    Object.assign(p, this._spawnAmbientParticle(styleId, false));
                    continue;
                }
                ctx.font = `${p.size}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
                // 頭字最亮、兩格拖尾漸暗（每顆最多 3 次 fillText，數量已封頂）
                // LIZI 027：雨頭 HEAD_COL #eafff2、雨體 rgb(58,243,180)
                ctx.globalAlpha = p.alpha;
                ctx.fillStyle = '#eafff2';
                ctx.fillText(p.glyph, p.x, p.y);
                ctx.globalAlpha = p.alpha * 0.5;
                ctx.fillStyle = 'rgb(58,243,180)';
                ctx.fillText(p.glyph, p.x, p.y - p.size * 1.15);
                ctx.globalAlpha = p.alpha * 0.22;
                ctx.fillText(p.glyph, p.x, p.y - p.size * 2.3);
            }
            ctx.globalAlpha = 1;
            return;
        }
        if (styleId === 'quiet-snow') {
            // LIZI 008：逐層 tint（遠 150,190,245／中 205,225,255／近 244,250,255）
            ctx.fillStyle = '#f4faff';
            for (const p of fx.particles) {
                p.y += p.vy * dt;
                if (p.y - p.size > fx.height) {
                    Object.assign(p, this._spawnAmbientParticle(styleId, false));
                    continue;
                }
                const swayX = Math.sin(timeSec * p.swaySpeed + p.swayPhase) * p.swayAmp;
                ctx.globalAlpha = p.alpha;
                if (p.color) ctx.fillStyle = p.color;
                ctx.beginPath();
                ctx.arc(p.x + swayX, p.y, p.size, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.globalAlpha = 1;
            return;
        }
        if (styleId === 'glitter-flow') {
            // 流麻閃粉：菱形微片緩漂旋轉、明滅閃爍，出界環繞回另一側（數量恆等於預算）
            ctx.globalCompositeOperation = 'lighter';
            for (const p of fx.particles) {
                p.x += p.vx * dt + Math.sin(timeSec * 0.6 + p.flickerPhase) * 7 * dt;
                p.y += p.vy * dt;
                p.rot += p.rotSpeed * dt;
                if (p.y - p.size > fx.height) p.y = -p.size;
                if (p.x < -p.size) p.x = fx.width + p.size;
                if (p.x > fx.width + p.size) p.x = -p.size;
                const twinkle = 0.45 + 0.55 * Math.abs(Math.sin(timeSec * p.flickerSpeed + p.flickerPhase));
                ctx.globalAlpha = Math.max(0.05, p.alpha * twinkle);
                ctx.fillStyle = p.color;
                ctx.save();
                ctx.translate(p.x, p.y);
                ctx.rotate(p.rot);
                ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
                ctx.restore();
            }
            ctx.globalAlpha = 1;
            ctx.globalCompositeOperation = 'source-over';
            return;
        }
        if (styleId === 'bioluminescence') {
            // 生物螢光：加色混合的浮游光點，緩升＋橫漂＋慢呼吸明滅，出界回收到底部
            ctx.globalCompositeOperation = 'lighter';
            for (const p of fx.particles) {
                p.x += p.vx * dt + Math.sin(timeSec * 0.5 + p.flickerPhase) * 6 * dt;
                p.y += p.vy * dt;
                if (p.y + p.size < 0 || p.x < -12 || p.x > fx.width + 12) {
                    Object.assign(p, this._spawnAmbientParticle(styleId, false));
                    continue;
                }
                const pulse = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(timeSec * p.flickerSpeed + p.flickerPhase));
                ctx.globalAlpha = Math.max(0.05, p.alpha * pulse);
                ctx.fillStyle = p.color;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                ctx.fill();
                ctx.globalAlpha = Math.max(0.02, p.alpha * pulse * 0.28);
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size * 2.6, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.globalAlpha = 1;
            ctx.globalCompositeOperation = 'source-over';
            return;
        }
        if (styleId === 'underwater-classroom') {
            // 水底教室：空心氣泡環＋左上高光點，緩升搖曳，出界回收到底部
            for (const p of fx.particles) {
                p.y += p.vy * dt;
                if (p.y + p.size < 0) {
                    Object.assign(p, this._spawnAmbientParticle(styleId, false));
                    continue;
                }
                const swayX = Math.sin(timeSec * p.swaySpeed + p.swayPhase) * p.swayAmp;
                ctx.globalAlpha = p.alpha;
                // 水底教室 LIZI 617 移植：氣泡 sprite 原色 0xdcfaff
                ctx.strokeStyle = '#dcfaff';
                ctx.lineWidth = 1.1;
                ctx.beginPath();
                ctx.arc(p.x + swayX, p.y, p.size, 0, Math.PI * 2);
                ctx.stroke();
                ctx.globalAlpha = Math.min(1, p.alpha * 1.5);
                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.arc(p.x + swayX - p.size * 0.35, p.y - p.size * 0.35,
                    Math.max(0.7, p.size * 0.22), 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.globalAlpha = 1;
            return;
        }
        if (styleId === 'mirror-stage') {
            // 鏡台點陣走廊：點沿徑向向外流動、近大遠小，出界回收到遠方
            ctx.globalCompositeOperation = 'lighter';
            for (const p of fx.particles) {
                p.radius += p.vr * dt;
                if (p.radius > 1.12) Object.assign(p, this._spawnAmbientParticle(styleId, false));
                p.x = fx.width / 2 + Math.cos(p.angle) * p.radius * fx.width * 0.52;
                p.y = fx.height / 2 + Math.sin(p.angle) * p.radius * fx.height * 0.52;
                ctx.globalAlpha = Math.min(0.85, p.alpha * p.radius);
                ctx.fillStyle = p.color;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size * (0.4 + p.radius), 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.globalAlpha = 1;
            ctx.globalCompositeOperation = 'source-over';
            return;
        }
        if (styleId === 'light-painting') {
            // 繪光浮塵：暖色光點緩漂、慢呼吸明滅，出界環繞回收
            ctx.globalCompositeOperation = 'lighter';
            for (const p of fx.particles) {
                p.x += p.vx * dt + Math.sin(timeSec * 0.4 + p.flickerPhase) * 5 * dt;
                p.y += p.vy * dt;
                if (p.y + p.size < 0) { p.y = fx.height + p.size; p.x = Math.random() * fx.width; }
                if (p.x < -p.size) p.x = fx.width + p.size;
                if (p.x > fx.width + p.size) p.x = -p.size;
                const pulse = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(timeSec * p.flickerSpeed + p.flickerPhase));
                ctx.globalAlpha = Math.max(0.04, p.alpha * pulse);
                ctx.fillStyle = '#ffe2b0';
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                ctx.fill();
                ctx.globalAlpha = Math.max(0.02, p.alpha * pulse * 0.3);
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size * 2.8, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.globalAlpha = 1;
            ctx.globalCompositeOperation = 'source-over';
            return;
        }
        // embers：加色混合的火星，上升＋漂移＋明滅，出界回收到底部
        ctx.globalCompositeOperation = 'lighter';
        for (const p of fx.particles) {
            p.x += p.vx * dt + Math.sin(timeSec * 1.7 + p.flickerPhase) * 9 * dt;
            p.y += p.vy * dt;
            if (p.y + p.size < 0 || p.x < -12 || p.x > fx.width + 12) {
                Object.assign(p, this._spawnAmbientParticle(styleId, false));
                continue;
            }
            // LIZI 010：閃爍相位表 .86–1 封頂（光敏安全）；四檔色
            // 255,112,48／255,150,72／255,188,116／255,232,186 依尺寸分檔
            const flicker = 0.9 + 0.1 * Math.sin(timeSec * p.flickerSpeed + p.flickerPhase);
            ctx.globalAlpha = Math.max(0.06, p.alpha * flicker);
            ctx.fillStyle = p.size > 2.2 ? 'rgb(255,232,186)' : p.size > 1.8 ? 'rgb(255,188,116)'
                : p.size > 1.35 ? 'rgb(255,150,72)' : 'rgb(255,112,48)';
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
    }

    _stopStageCanvas(clear) {
        const fx = this._stageFx;
        if (!fx) return;
        if (fx.rafId) cancelAnimationFrame(fx.rafId);
        fx.rafId = 0;
        fx.lastTs = 0;
        fx.particles = [];
        fx.mode = '';
        if (clear && fx.ctx && fx.canvas) {
            fx.ctx.setTransform(1, 0, 0, 1, 0, 0);
            fx.ctx.clearRect(0, 0, fx.canvas.width, fx.canvas.height);
        }
    }

    // 相容舊呼叫點命名（花火時代）：一律轉到共用引擎的停止
    _stopStageFireworks(clear) {
        this._stopStageCanvas(clear);
    }

    _initLyricAnimation() {
        if (this._lyricFxInitialized || !this.lyricsContent) return;
        this._lyricFxInitialized = true;

        const noteManual = () => this._noteManualLyricScroll();
        // 滾輪/觸控滑動是明確的手動滾動；passive 不擋原生滾動
        this.lyricsContent.addEventListener('wheel', noteManual, { passive: true });
        this.lyricsContent.addEventListener('touchmove', noteManual, { passive: true });
        // 拖捲軸等沒有 wheel/touch 的情況：scrollTop 與程式設定值明顯不符即視為手動
        this.lyricsContent.addEventListener('scroll', () => {
            if (this._expectedScrollTop === null) return;
            if (Math.abs(this.lyricsContent.scrollTop - this._expectedScrollTop) > 3) {
                this._noteManualLyricScroll();
            }
        }, { passive: true });

        let resizeQueued = false;
        const onResize = () => {
            if (resizeQueued) return;
            resizeQueued = true;
            requestAnimationFrame(() => {
                resizeQueued = false;
                this._syncLyricScrollPad();
                // 尺寸變了：距離樣式參數不變，但目前句錨點要重新對齊
                if (this.autoScroll && this._lyricLineCache &&
                    this.currentLyricIndex >= 0 && Date.now() >= this._manualScrollUntil) {
                    this._springScrollToLine(this.currentLyricIndex, this._getLyricAnimParams());
                }
            });
        };
        window.addEventListener('resize', onResize);
        if (typeof ResizeObserver !== 'undefined') {
            // 容器尺寸因版面切換（非視窗 resize）改變時也要失效
            new ResizeObserver(onResize).observe(this.lyricsContent);
        }
    }

    _noteManualLyricScroll() {
        const params = this._getLyricAnimParams();
        this._manualScrollUntil = Date.now() + params.manualPauseMs;
        this._cancelSpringScroll();
        // 以使用者目前位置為基準，之後的 scroll 事件才分得出是不是又手動滾了
        this._expectedScrollTop = this.lyricsContent ? this.lyricsContent.scrollTop : null;
    }

    _getLyricAnimParams() {
        const root = document.documentElement;
        const mode = root.dataset.lyricAnimation || 'fade';
        const intensity = root.dataset.animationIntensity || 'normal';
        const key = `${mode}/${intensity}`;
        if (key !== this._lyricAnimParamsKey || !this._lyricAnimParams) {
            this._lyricAnimParamsKey = key;
            this._lyricAnimParams = window.LyricAnimation
                ? window.LyricAnimation.animationParams(mode, intensity)
                : { stiffness: 95, damping: 17.5, maxBlur: 0, minOpacity: 1, minScale: 1,
                    activeScale: 1, shiftX: 0, wordLift: 0, wordScale: 1, softEdge: 0,
                    anchorRatio: 0.42, transitionMs: 0, manualPauseMs: 4000, visibleRadius: 10 };
            // 參數改變（換主題）後，距離樣式要在下一幀重套
            this._appliedStyleRange = null;
            if (this.lyricsContent) {
                this.lyricsContent.style.setProperty('--lyric-transition-ms', `${this._lyricAnimParams.transitionMs}ms`);
                this.lyricsContent.style.setProperty('--word-lift', `${this._lyricAnimParams.wordLift}px`);
                this.lyricsContent.style.setProperty('--word-scale', String(this._lyricAnimParams.wordScale));
            }
            if (this._highlightedIndex >= 0) this._highlightedIndex = -999;
        }
        return this._lyricAnimParams;
    }

    _buildLyricLineCache() {
        if (!this.lyricsContent) { this._lyricLineCache = null; return; }
        const lineEls = this.lyricsContent.querySelectorAll('.lyrics-line');
        this._lyricLineCache = Array.from(lineEls).map(el => {
            const wordEls = Array.from(el.querySelectorAll('.lyric-word'));
            const words = wordEls.map((wordEl, i) => {
                const time = parseInt(wordEl.dataset.time, 10) || 0;
                let duration = parseInt(wordEl.dataset.duration, 10) || 0;
                // 部分來源不給逐字 duration：用下一字的開始時間推估，
                // 否則整行字會同時停在 active 填滿狀態。
                if (duration <= 0 && wordEls[i + 1]) {
                    const nextTime = parseInt(wordEls[i + 1].dataset.time, 10);
                    if (Number.isFinite(nextTime) && nextTime > time) duration = nextTime - time;
                }
                if (duration >= 800) wordEl.classList.add('long-note');
                return { el: wordEl, time, duration, state: '', bucket: -1, glowBucket: -1 };
            });
            return { el, words };
        });
        this.lyricsContent.dataset.lyricFx = 'on';
    }

    _ensureLyricLineCache() {
        const cache = this._lyricLineCache;
        if (cache && cache.length > 0 && cache[0].el.isConnected) {
            return true;
        }
        // DOM 被其他流程換掉（或尚未建快取）時重建一次
        if (!this.lyricsContent || this.lyricsContent.matches('braccato-lyrics')) return false;
        if (!this.lyricsContent.querySelector('.lyrics-line')) return false;
        this._buildLyricLineCache();
        this._highlightedIndex = -999;
        this._appliedStyleRange = null;
        return this._lyricLineCache.length > 0;
    }

    // 單一逐字的三態與填色；progress 量化到 0.5% 才寫 DOM，避免每幀無謂重繪
    _setWordState(word, state, progress, params, glow) {
        const bucket = Math.round(progress * 200);
        const glowBucket = Math.round((glow || 0) * 50);
        if (word.state === state && word.bucket === bucket && word.glowBucket === glowBucket) return;
        const stateChanged = word.state !== state;
        word.state = state;
        word.bucket = bucket;
        word.glowBucket = glowBucket;

        if (stateChanged) {
            word.el.classList.remove('waiting', 'active', 'passed', 'finished');
            word.el.classList.add(state);
            if (state === 'passed') word.el.classList.add('finished');
        }

        const stops = window.LyricAnimation
            ? window.LyricAnimation.gradientStops(progress, params.softEdge)
            : { fill: progress * 100, fade: progress * 100 };
        word.el.style.setProperty('--word-progress', `${(progress * 100).toFixed(1)}%`);
        word.el.style.setProperty('--word-fill', `${stops.fill.toFixed(1)}%`);
        word.el.style.setProperty('--word-fade', `${stops.fade.toFixed(1)}%`);
        word.el.style.setProperty('--word-glow', (glowBucket / 50).toFixed(2));
    }

    // 遠近樣式：只對目前句 ±visibleRadius 行套 filter/transform（避免全行建圖層），
    // 範圍外的行只留封頂透明度；離開範圍的行清掉 filter/transform。
    _applyDistanceStyles(currentIndex, params) {
        const cache = this._lyricLineCache;
        if (!cache || !window.LyricAnimation) return;
        const radius = params.visibleRadius;
        const from = Math.max(0, currentIndex - radius);
        const to = Math.min(cache.length - 1, currentIndex + radius);
        const prev = this._appliedStyleRange;

        if (prev) {
            for (let i = prev.from; i <= prev.to; i++) {
                if (i >= from && i <= to) continue;
                const el = cache[i].el;
                el.style.removeProperty('--line-filter');
                el.style.removeProperty('--line-scale');
                el.style.removeProperty('--line-shift-x');
                el.style.setProperty('--line-opacity', String(params.minOpacity));
            }
        }
        for (let i = from; i <= to; i++) {
            const style = window.LyricAnimation.distanceStyle(i - currentIndex, params);
            const el = cache[i].el;
            el.style.setProperty('--line-opacity', style.opacity.toFixed(3));
            el.style.setProperty('--line-scale', style.scale.toFixed(4));
            el.style.setProperty('--line-shift-x', `${style.shiftX}px`);
            if (style.blur > 0.05) {
                el.style.setProperty('--line-filter', `blur(${style.blur.toFixed(2)}px)`);
            } else {
                el.style.removeProperty('--line-filter');
            }
        }
        this._appliedStyleRange = { from, to };
    }

    // 找出真正可捲動的容器：桌機是 lyricsContent 本身（overflow hidden 仍可程式捲動），
    // 手機版 lyricsContent 高度自適應時改找可捲動祖先，最後退回文件捲動。
    _findLyricScrollContainer() {
        const el = this.lyricsContent;
        if (!el) return null;
        if (el.scrollHeight > el.clientHeight + 4) return el;
        let node = el.parentElement;
        while (node && node !== document.body) {
            const overflowY = window.getComputedStyle(node).overflowY;
            if ((overflowY === 'auto' || overflowY === 'scroll') &&
                node.scrollHeight > node.clientHeight + 4) {
                return node;
            }
            node = node.parentElement;
        }
        return document.scrollingElement || document.documentElement;
    }

    // 讓第一/最後一行也能停到錨點高度：容器上下加錨點比例的留白。
    // 只有 lyricsContent 本身是捲動容器時才加（手機版整頁捲動不加，避免大片空白）。
    _syncLyricScrollPad() {
        const el = this.lyricsContent;
        if (!el || el.matches('braccato-lyrics')) return;
        const params = this._getLyricAnimParams();
        const isOwnContainer = el.scrollHeight > el.clientHeight + 4;
        if (isOwnContainer && el.clientHeight > 0) {
            el.style.setProperty('--lyrics-anchor-pad', `${Math.round(el.clientHeight * params.anchorRatio)}px`);
        } else {
            el.style.removeProperty('--lyrics-anchor-pad');
        }
    }

    _springScrollToLine(index, params) {
        if (this._deferLyricScroll) return;
        const cache = this._lyricLineCache;
        const line = cache && cache[index];
        if (!line || !this.lyricsContent) return;
        this._syncLyricScrollPad();
        const container = this._findLyricScrollContainer();
        if (!container) return;

        // 位置只在換行時讀一次（不進 rAF 迴圈）；class 已套用，版面是最終狀態
        const lineRect = line.el.getBoundingClientRect();
        const isDocument = container === document.scrollingElement ||
            container === document.documentElement || container === document.body;
        let lineTop;
        let containerHeight;
        let scrollHeight;
        if (isDocument) {
            lineTop = lineRect.top + window.scrollY;
            containerHeight = window.innerHeight;
            scrollHeight = container.scrollHeight;
        } else {
            const containerRect = container.getBoundingClientRect();
            lineTop = lineRect.top - containerRect.top + container.scrollTop;
            containerHeight = container.clientHeight;
            scrollHeight = container.scrollHeight;
        }
        const target = window.LyricAnimation
            ? window.LyricAnimation.scrollTargetForLine({
                lineTop, lineHeight: lineRect.height, containerHeight, scrollHeight,
                anchorRatio: params.anchorRatio
            })
            : Math.max(0, lineTop - containerHeight * params.anchorRatio);

        const reducedMotion = window.matchMedia &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (reducedMotion || !window.LyricAnimation) {
            this._cancelSpringScroll();
            container.scrollTop = target;
            if (container === this.lyricsContent) this._expectedScrollTop = target;
            return;
        }

        const existing = this._springScroll;
        if (existing && existing.container === container) {
            // 連續換行：只換目標、保留速度，滾動不抖動
            existing.target = target;
            existing.params = params;
            return;
        }
        this._cancelSpringScroll();
        const spring = {
            container, target, params,
            x: container.scrollTop, v: 0,
            rafId: null, lastTs: null
        };
        this._springScroll = spring;

        const step = (ts) => {
            if (this._springScroll !== spring) return;
            const dt = spring.lastTs === null ? 1 / 60 : (ts - spring.lastTs) / 1000;
            spring.lastTs = ts;
            const next = window.LyricAnimation.springStep(
                { x: spring.x, v: spring.v }, spring.target, dt, spring.params);
            spring.x = next.x;
            spring.v = next.v;

            if (window.LyricAnimation.isSpringSettled(spring, spring.target)) {
                spring.x = spring.target;
                spring.v = 0;
                container.scrollTop = spring.x;
                if (container === this.lyricsContent) this._expectedScrollTop = spring.x;
                this._springScroll = null;
                return;
            }
            container.scrollTop = spring.x;
            if (container === this.lyricsContent) this._expectedScrollTop = spring.x;
            spring.rafId = requestAnimationFrame(step);
        };
        spring.rafId = requestAnimationFrame(step);
    }

    _cancelSpringScroll() {
        if (this._springScroll && this._springScroll.rafId) {
            cancelAnimationFrame(this._springScroll.rafId);
        }
        this._springScroll = null;
        if (this._scrollTimeout) {
            clearTimeout(this._scrollTimeout);
            this._scrollTimeout = null;
        }
    }

    updateFontSize() {
        // 立即更新字體大小，無延遲
        this.lyricsContent.className = `lyrics-content font-${this.fontSize}`;

        // 強制重新渲染
        this.lyricsContent.style.fontSize = '';
        this.lyricsContent.offsetHeight; // 觸發重排

        // 根據字體大小設置對應的 CSS 類
        const fontSizeMap = {
            'small': '18px',
            'medium': '24px',
            'large': '30px',
            'extra-large': '36px'
        };

        if (fontSizeMap[this.fontSize]) {
            this.lyricsContent.style.fontSize = fontSizeMap[this.fontSize];
        }

        // 字體大小改變行高：錨點留白與目前句位置重新對齊
        this._syncLyricScrollPad();
        if (this.autoScroll && this._lyricLineCache && this.currentLyricIndex >= 0 &&
            Date.now() >= this._manualScrollUntil) {
            this._springScrollToLine(this.currentLyricIndex, this._getLyricAnimParams());
        }
    }

    // 打開設置模態框
    openSettingsModal() {
        if (!this.settingsModal) return;

        // 從 localStorage 載入當前設置
        const currentLanguage = localStorage.getItem('app_language') || 'zh-TW';
        const currentTheme = localStorage.getItem('app_theme') || 'dark';

        if (this.languageSelect) {
            this.languageSelect.value = currentLanguage;
        }
        if (this.themeSelect) {
            this.themeSelect.value = currentTheme;
        }

        this.settingsModal.style.display = 'flex';
        this.log('⚙️ 設置模態框已打開');
    }

    // 關閉設置模態框
    closeSettingsModal() {
        if (!this.settingsModal) return;
        this.settingsModal.style.display = 'none';
        this.log('⚙️ 設置模態框已關閉');
    }

    // 保存設置
    saveSettings() {
        const language = this.languageSelect?.value || 'zh-TW';
        const theme = this.themeSelect?.value || 'dark';

        // 保存到 localStorage
        localStorage.setItem('app_language', language);
        localStorage.setItem('app_theme', theme);

        this.log(`✅ 設置已保存 - 語言：${language}, 主題：${theme}`);

        // 應用主題 - 使用 ThemeManager
        if (typeof ThemeManager !== 'undefined' && ThemeManager.setTheme) {
            ThemeManager.setTheme(theme);
        } else {
            this.applyTheme(theme);
        }

        // 如果語言改變，可以執行額外邏輯
        if (language !== (localStorage.getItem('current_language') || 'zh-TW')) {
            this.loadLanguage(language);
        }

        // 關閉模態框
        this.closeSettingsModal();

        // 顯示提示
        this.showToast('設置已保存');
    }

    // 應用主題
    applyTheme(theme) {
        document.body.setAttribute('data-theme', theme);
        document.documentElement.setAttribute('data-theme', theme);
        this.log(`🎨 主題已應用：${theme}`);
    }

    // 加載語言
    async loadLanguage(lang) {
        try {
            localStorage.setItem('current_language', lang);
            // 這裡可以添加實際的語言包加載邏輯
            this.log(`🌐 語言已切換：${lang}`);
            // 重新翻譯頁面元素
            if (typeof this.translatePage === 'function') {
                this.translatePage();
            }
        } catch (error) {
            this.log(`❌ 加載語言失敗：${error.message}`);
        }
    }

    // 顯示提示消息
    showToast(message, duration = 2000) {
        // 檢查是否已有 toast 元素
        let toast = document.getElementById('toast-message');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'toast-message';
            toast.style.cssText = `
                position: fixed;
                bottom: 80px;
                left: 50%;
                transform: translateX(-50%);
                background: rgba(0, 0, 0, 0.8);
                color: white;
                padding: 12px 24px;
                border-radius: 8px;
                z-index: 10000;
                display: none;
                font-size: 14px;
            `;
            document.body.appendChild(toast);
        }

        toast.textContent = message;
        toast.style.display = 'block';

        setTimeout(() => {
            toast.style.display = 'none';
        }, duration);
    }

    // 调整歌词时间偏移
    adjustLyricsOffset(offset) {
        this.lyricsTimeOffset += offset;
        this.lastLocalOffsetChangeTime = Date.now();
        this.localOffsetOverride = true;
        this.showOffsetMessage();
        console.log(`⏰ 歌词时间偏移: ${this.lyricsTimeOffset}ms`);

        // 立即更新歌詞高亮顯示
        if (this.lyrics && this.lyrics.length > 0) {
            this.updateLyricsHighlight(this.getCurrentProgress() + this.lyricsTimeOffset);
        }

        // ✨ 关键修复：立即保存时间偏移（先存本地，再同步伺服器）
        if (this.currentTrack && window.lyricsStorageManager) {
            window.lyricsStorageManager.saveLyricsTimeOffset(
                this.currentTrack,
                this.lyricsTimeOffset
            );
        }

        // 廣播到其他分頁（放最後，避免觸發自身的 SSE 回應）
        if (this.controlChannel) {
            this.controlChannel.postMessage({
                type: 'control-sync',
                lyricsOffset: this.lyricsTimeOffset
            });
        }
    }

    // 從 broadcast/SSE 數據直接套用手動歌詞（不需要再反查伺服器）
    fetchManualLyricsFromServer(manualLyrics) {
        if (!manualLyrics) return;
        // 歌詞可能是 LRC 文字（編輯器儲存的格式），先解析成陣列；
        // 完全沒有內容時不要靜默放棄——清掉覆蓋狀態重新載入，
        // 讓這台至少抓到伺服器上的最新歌詞。
        if (typeof manualLyrics.lyrics === 'string' && manualLyrics.lyrics.trim()) {
            const parsed = this.parseLrcFormat(manualLyrics.lyrics);
            if (parsed && parsed.lyrics && parsed.lyrics.length > 0) {
                manualLyrics = { ...manualLyrics, lyrics: parsed.lyrics,
                    lyricsType: manualLyrics.lyricsType || (parsed.isLrc ? 'synced' : 'plain') };
            }
        }
        if (!manualLyrics.lyrics || (Array.isArray(manualLyrics.lyrics) && manualLyrics.lyrics.length === 0)) {
            this.log('⚠️ 手動歌詞同步缺少內容，改走重新載入');
            this.overriddenLyricsSource = manualLyrics;
            this.isLyricsOverridden = false;
            this.lyrics = [];
            this.currentLyricsTrackId = null;
            this.isLoadingLyrics = false;
            this.lastLyricsRequest = null;
            if (typeof this.safeLyricsLoad === 'function') this.safeLyricsLoad();
            return;
        }
        this.log(`🔄 直接套用手動歌詞: ${manualLyrics.title || manualLyrics.source}`);
        this.lyricsLoadGeneration = (this.lyricsLoadGeneration || 0) + 1;
        if (this.lyricsLoadTimeout) {
            clearTimeout(this.lyricsLoadTimeout);
            this.lyricsLoadTimeout = null;
        }
        // 若舊的自動載入仍在等待回應，讓它在回來時自行捨棄結果。
        this.isLoadingLyrics = false;
        this.lyrics = manualLyrics.lyrics;
        this.lyricsType = manualLyrics.lyricsType || 'plain';
        this.currentLyricsTrackId = this.currentTrack?.id;
        this.isLyricsOverridden = true;
        this.overriddenLyricsSource = manualLyrics;
        this.currentLyricIndex = 0;
        this._lastScrolledIndex = -1;
        this.displayLyrics();
        this.updateLyricsHighlight(this.getCurrentProgress() + this.lyricsTimeOffset);
    }

    // applySyncEvent 收到含完整內容的 manualLyrics 時呼叫的套用入口。
    // 先前只有呼叫端、沒有實作，同步事件一到就 throw，歌詞套不上去；
    // 統一走 fetchManualLyricsFromServer 這條既有套用路徑（它會遞增
    // lyricsLoadGeneration 擋舊自動載入、displayLyrics 並重啟時鐘）。
    applyLyricsData(manualLyrics) {
        if (!manualLyrics || !manualLyrics.lyrics) {
            this.log('⚠️ applyLyricsData: 缺少歌詞內容，略過套用');
            return;
        }
        this.fetchManualLyricsFromServer(manualLyrics);
    }

    // 重置歌词时间偏移
    resetLyricsOffset() {
        this.lyricsTimeOffset = 0;
        this.lastLocalOffsetChangeTime = Date.now();
        this.localOffsetOverride = true;
        this.showOffsetMessage();
        console.log('⏰ 歌词时间偏移已重置');

        // 立即更新歌詞高亮顯示
        if (this.lyrics && this.lyrics.length > 0) {
            this.updateLyricsHighlight(this.getCurrentProgress());
        }

        // 廣播到其他分頁
        if (this.controlChannel) {
            this.controlChannel.postMessage({
                type: 'control-sync',
                lyricsOffset: 0
            });
        }

        // ✨ 关键修复：保存重置状态
        if (this.currentTrack && window.lyricsStorageManager) {
            window.lyricsStorageManager.saveLyricsTimeOffset(
                this.currentTrack,
                0
            );
        }
    }

    // 更新偏移顯示（lyrics-controls 與全螢幕浮動按鈕組同步）
    updateOffsetDisplay() {
        const offsetDisplay = document.getElementById('lyrics-offset-display');
        if (offsetDisplay) {
            offsetDisplay.textContent = window.LyricStyles &&
                typeof window.LyricStyles.formatLyricsOffset === 'function'
                ? window.LyricStyles.formatLyricsOffset(this.lyricsTimeOffset || 0)
                : `${this.lyricsTimeOffset > 0 ? '+' : ''}${(this.lyricsTimeOffset / 1000).toFixed(1)}s`;
            offsetDisplay.style.color = this.lyricsTimeOffset !== 0 ? 'var(--primary-color)' : '';
        }
        if (typeof this._syncStageOffsetDisplay === 'function') {
            this._syncStageOffsetDisplay();
        }
    }

    // 显示偏移调整提示
    showOffsetMessage() {
        this.updateOffsetDisplay();

        const message = this.lyricsTimeOffset === 0
            ? '⏰ 歌詞時間已重置'
            : `⏰ 歌詞${this.lyricsTimeOffset > 0 ? '延後' : '提前'} ${Math.abs(this.lyricsTimeOffset / 1000).toFixed(1)} 秒`;

        this.showSuccessMessage(message);
    }

    // 手機頁面切換 (支援 3 頁：音樂資訊 / 歌詞 / 歌曲搜尋)
    switchMobilePage(page) {
        if (!this.isMobile) return;
        // 全螢幕舞台版面自己吃滿畫面，手機分頁切換暫停，
        // 避免 inline display 把舞台/藥丸控制條藏掉；退出後恢復。
        if (this._isFullscreenStageActive && this._isFullscreenStageActive()) return;

        this.currentMobilePage = page;
        document.body.classList.toggle('mobile-lyrics-active', page === 'lyrics');
        document.body.classList.toggle('mobile-search-active', page === 'search');
        const musicCard = document.querySelector('.music-card');
        const lyricsContainer = document.querySelector('.lyrics-container');
        const searchPage = document.getElementById('mobile-search-page');
        const pageDots = document.querySelectorAll('.page-dot');

        // 切換內容區塊顯示
        if (musicCard) musicCard.style.display = page === 'info' ? 'block' : 'none';
        if (lyricsContainer) lyricsContainer.style.display = page === 'lyrics' ? 'block' : 'none';
        if (searchPage) searchPage.style.display = page === 'search' ? 'flex' : 'none';

        // 更新分頁圓點指示器
        pageDots.forEach(dot => {
            dot.classList.toggle('active', dot.dataset.page === page);
        });

        if (page === 'lyrics') {
            this.showMobileLyricsControls();
        } else if (page === 'search') {
            this.initMobileSearchPage();
        }
    }

    // 初始化手機搜尋頁面
    initMobileSearchPage() {
        if (this._mobileSearchInitialized) return;
        this._mobileSearchInitialized = true;

        const input = document.getElementById('mobile-search-input');
        const clearBtn = document.getElementById('mobile-search-clear-btn');
        const filtersContainer = document.getElementById('mobile-search-filters');
        const resultsContainer = document.getElementById('mobile-search-results');

        let debounceTimer = null;
        let searchSeq = 0;

        const resetEmptyState = () => {
            if (clearBtn) clearBtn.style.display = 'none';
            if (resultsContainer) {
                resultsContainer.innerHTML = `
                    <div class="mobile-search-quick-tags">
                        <span class="quick-tag-label">熱門搜尋：</span>
                        <div class="quick-tags-list">
                            <span class="quick-tag" data-query="Top Hits">🔥 熱門榜單</span>
                            <span class="quick-tag" data-query="華語流行">🎵 華語流行</span>
                            <span class="quick-tag" data-query="J-Pop">🇯🇵 J-Pop</span>
                            <span class="quick-tag" data-query="K-Pop">🇰🇷 K-Pop</span>
                            <span class="quick-tag" data-query="Chill">☕ 放鬆慢調</span>
                            <span class="quick-tag" data-query="ACG">🎮 動漫 ACG</span>
                        </div>
                    </div>
                    <div class="mobile-search-empty-state">
                        <div class="empty-icon">🔍</div>
                        <p>輸入歌名、歌手或點選上方熱門標籤</p>
                        <span class="empty-sub">點擊即可即時播放</span>
                    </div>`;
                bindQuickTags();
            }
        };

        const bindQuickTags = () => {
            resultsContainer?.querySelectorAll('.quick-tag').forEach(tag => {
                tag.addEventListener('click', () => {
                    if (input) {
                        input.value = tag.dataset.query || tag.innerText;
                        executeSearch();
                    }
                });
            });
        };

        const executeSearch = async () => {
            const query = input?.value.trim();
            if (!query) {
                resetEmptyState();
                return;
            }

            if (clearBtn) clearBtn.style.display = 'flex';
            const loading = document.getElementById('mobile-search-loading');
            if (loading) loading.style.display = 'flex';

            const activePill = filtersContainer?.querySelector('.filter-pill.active');
            const searchType = activePill?.dataset.type || 'track';
            const mySeq = ++searchSeq;

            try {
                const res = await fetch(`/api/search?q=${encodeURIComponent(query)}&type=${searchType}&limit=20`, {
                    headers: { 'X-Session-Id': this.sessionId || '' }
                });
                if (mySeq !== searchSeq) return;
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                const data = await res.json();
                if (mySeq !== searchSeq) return;

                if (loading) loading.style.display = 'none';

                let items = [];
                if (searchType === 'track') items = data.tracks?.items || [];
                else if (searchType === 'playlist') items = data.playlists?.items || [];
                else if (searchType === 'album') items = data.albums?.items || [];
                else if (searchType === 'artist') items = data.artists?.items || [];

                if (items.length === 0) {
                    if (resultsContainer) {
                        resultsContainer.innerHTML = `
                            <div class="mobile-search-empty-state">
                                <div class="empty-icon">🎵</div>
                                <p>找不到相關的${activePill?.innerText || '項目'}</p>
                                <span class="empty-sub">試試其他關鍵字</span>
                            </div>`;
                    }
                    return;
                }

                if (resultsContainer) {
                    resultsContainer.innerHTML = items.map(item => {
                        const title = item.name || '';
                        const subtitle = item.artists?.map(a => a.name).join(', ') || item.owner?.display_name || (item.followers ? `${item.followers.total || 0} 粉絲` : '');
                        const img = item.images?.[0]?.url || item.album?.images?.[0]?.url || '';
                        const uri = item.uri || `spotify:${searchType}:${item.id}`;

                        return `
                            <div class="mobile-search-item" data-uri="${uri}" data-type="${searchType}">
                                ${img ? `<img class="mobile-search-item-art" src="${img}" alt="" loading="lazy">` : `<div class="mobile-search-item-art-placeholder">🎵</div>`}
                                <div class="mobile-search-item-info">
                                    <div class="mobile-search-item-title">${this.escapeHtml(title)}</div>
                                    <div class="mobile-search-item-subtitle">${this.escapeHtml(subtitle)}</div>
                                </div>
                                <button class="mobile-search-play-btn" title="播放">
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                                        <path d="M8 5v14l11-7z"/>
                                    </svg>
                                </button>
                            </div>`;
                    }).join('');

                    resultsContainer.querySelectorAll('.mobile-search-item').forEach(el => {
                        el.addEventListener('click', async () => {
                            const uri = el.dataset.uri;
                            const type = el.dataset.type;
                            if (!uri) return;
                            await this._playSearchItem(uri, type);
                        });
                    });
                }
            } catch (e) {
                if (loading) loading.style.display = 'none';
                if (mySeq === searchSeq && resultsContainer) {
                    resultsContainer.innerHTML = `<div class="mobile-search-empty-state"><p>搜尋失敗</p><span class="empty-sub">${e.message}</span></div>`;
                }
            }
        };

        input?.addEventListener('input', () => {
            clearTimeout(debounceTimer);
            debounceTimer = setTimeout(executeSearch, 350);
        });

        clearBtn?.addEventListener('click', () => {
            if (input) input.value = '';
            executeSearch();
        });

        filtersContainer?.querySelectorAll('.filter-pill').forEach(pill => {
            pill.addEventListener('click', () => {
                filtersContainer.querySelectorAll('.filter-pill').forEach(p => p.classList.remove('active'));
                pill.classList.add('active');
                executeSearch();
            });
        });

        bindQuickTags();
    }

    // 顯示手機版歌詞頁面的播放控制
    showMobileLyricsControls() {
    // 檢查是否已經存在手機歌詞控制區域
    let mobileControls = document.getElementById('mobile-lyrics-controls');

    if (!mobileControls) {
        // 創建手機版歌詞頁面的播放控制
        mobileControls = document.createElement('div');
        mobileControls.id = 'mobile-lyrics-controls';
        mobileControls.className = 'mobile-lyrics-controls';
        mobileControls.innerHTML = `
                <div class="mobile-track-info">
                    <h3 id="mobile-track-name">-</h3>
                    <p id="mobile-artist-name">-</p>
                </div>
                <div class="mobile-player-controls">
                    <button class="mobile-control-btn" onclick="player.handlePrevious()">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M6 6h2v12H6zm3.5 6l8.5 6V6z"/>
                        </svg>
                    </button>
                    <button class="mobile-control-btn mobile-play-pause" onclick="player.handlePlayPause()">
                        <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M8 5v14l11-7z"/>
                        </svg>
                    </button>
                    <button class="mobile-control-btn" onclick="player.handleNext()">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z"/>
                        </svg>
                    </button>
                </div>
            `;

        // 插入到歌詞容器的頂部
        const lyricsContainer = document.querySelector('.lyrics-container');
        lyricsContainer.insertBefore(mobileControls, lyricsContainer.firstChild);
    }

    // 更新歌曲信息
    if (this.currentTrack) {
        const mobileTrackName = document.getElementById('mobile-track-name');
        const mobileArtistName = document.getElementById('mobile-artist-name');

        if (mobileTrackName) mobileTrackName.textContent = this.currentTrack.name || '-';
        if (mobileArtistName) mobileArtistName.textContent = this.currentTrack.artist || '-';
    }

    mobileControls.style.display = this.isMobile && this.currentMobilePage === 'lyrics' ? 'block' : 'none';
}

// 更新手機布局
updateMobileLayout() {
    const musicCard = document.querySelector('.music-card');
    const lyricsContainer = document.querySelector('.lyrics-container');
    const mobilePageIndicator = document.getElementById('mobile-page-indicator');
    const previewSettings = document.querySelector('.preview-settings-section');
    const desktopPreviewSlot = document.getElementById('preview-settings-desktop-slot');
    const mobilePreviewSlot = document.getElementById('mobile-preview-settings-slot');

    // 保留同一個設定元件與其事件；只依版面將它放到正確位置。
    if (previewSettings && desktopPreviewSlot && mobilePreviewSlot) {
        (this.isMobile ? mobilePreviewSlot : desktopPreviewSlot).appendChild(previewSettings);
    }

    if (this.isMobile) {
        if (mobilePageIndicator) mobilePageIndicator.style.display = 'flex';
        this.switchMobilePage(this.currentMobilePage || 'info');
        this.bindMobilePageDots();
    } else {
        document.body.classList.remove('mobile-lyrics-active');
        document.body.classList.remove('mobile-search-active');
        if (mobilePageIndicator) mobilePageIndicator.style.display = 'none';
        if (musicCard) musicCard.style.display = 'block';
        if (lyricsContainer) lyricsContainer.style.display = 'block';
        const searchPage = document.getElementById('mobile-search-page');
        if (searchPage) searchPage.style.display = 'none';

        const mobileControls = document.getElementById('mobile-lyrics-controls');
        if (mobileControls) {
            mobileControls.style.display = 'none';
        }
    }
}

// 綁定頁面指示器點擊事件
bindMobilePageDots() {
    const pageDots = document.querySelectorAll('.page-dot');

    pageDots.forEach(dot => {
        dot.addEventListener('click', () => {
            if (!this.isMobile) return;

            const targetPage = dot.dataset.page;
            if (targetPage !== this.currentMobilePage) {
                this.switchMobilePage(targetPage);
                this.showSwipeIndicator(targetPage === 'info' ? '音樂資訊' : '歌詞頁面');
            }
        });
    });
}

// 初始化歌詞控制面板自動隱藏功能
initLyricsControlsAutoHide() {
    const lyricsControls = document.querySelector('.lyrics-controls');
    if (!lyricsControls) return;

    let hideTimeout;
    let isHovered = false;

    // 鼠標移動到右側邊緣時顯示
    document.addEventListener('mousemove', (e) => {
        const rightEdgeDistance = window.innerWidth - e.clientX;

        if (rightEdgeDistance <= 50 && !this.isMobile) {
            this.showLyricsControls();
            this.scheduleHideLyricsControls();
        }
    });

    // 鼠標進入控制面板時保持顯示
    lyricsControls.addEventListener('mouseenter', () => {
        isHovered = true;
        this.showLyricsControls();
        clearTimeout(hideTimeout);
    });

    // 鼠標離開控制面板時延遲隱藏
    lyricsControls.addEventListener('mouseleave', () => {
        isHovered = false;
        this.scheduleHideLyricsControls();
    });

    // 點擊控制按鈕後自動隱藏
    lyricsControls.addEventListener('click', (e) => {
        if (e.target.classList.contains('lyrics-control-btn')) {
            setTimeout(() => {
                if (!isHovered) {
                    this.hideLyricsControls();
                }
            }, 1000);
        }
    });
}

// 顯示歌詞控制面板
showLyricsControls() {
    const lyricsControls = document.querySelector('.lyrics-controls');
    if (lyricsControls) {
        lyricsControls.classList.add('show');
    }
}

// 隱藏歌詞控制面板
hideLyricsControls() {
    const lyricsControls = document.querySelector('.lyrics-controls');
    if (lyricsControls) {
        lyricsControls.classList.remove('show');
    }
}

// 延遲隱藏歌詞控制面板
scheduleHideLyricsControls() {
    clearTimeout(this.lyricsControlsHideTimeout);
    this.lyricsControlsHideTimeout = setTimeout(() => {
        this.hideLyricsControls();
    }, 2000); // 2秒後自動隱藏
}

// 手機版歌詞控制觸發方法
initMobileLyricsControlsTrigger() {
    // 新版 FAB 觸發邏輯
    const mobileToggle = document.getElementById('mobile-lyrics-toggle-btn');
    if (mobileToggle) {
        mobileToggle.addEventListener('click', (e) => {
            e.stopPropagation(); // 防止冒泡
            this.hideMobileLyricsPanel && this.hideMobileLyricsPanel();
            const controls = document.querySelector('.lyrics-controls');
            if (controls) {
                controls.classList.toggle('mobile-visible');

                // 切換按鈕圖標
                const isVisible = controls.classList.contains('mobile-visible');
                mobileToggle.innerHTML = isVisible ? '✕' : '⚙️';

                // 如果顯示了，點擊其他地方可以關閉
                if (isVisible) {
                    const closeHandler = (ev) => {
                        if (!controls.contains(ev.target) && ev.target !== mobileToggle) {
                            controls.classList.remove('mobile-visible');
                            mobileToggle.innerHTML = '⚙️';
                            document.removeEventListener('click', closeHandler);
                        }
                    };
                    // 延遲添加監聽器，避免立即觸發
                    setTimeout(() => {
                        document.addEventListener('click', closeHandler);
                    }, 100);
                }
            }
        });

        // 點擊控制按鈕後（如果不是 toggle 類型的），可以在操作後自動關閉（可選）
        // 這裡暫不自動關閉，因為用戶可能想連續操作（如調整時間）
    }
}

// 初始化手機滑動手勢
initMobileSwipeGestures() {
    let startX = 0;
    let startY = 0;
    let startTime = 0;

    const playerSection = document.querySelector('.player-section');
    if (!playerSection) return;

    // 觸摸開始
    playerSection.addEventListener('touchstart', (e) => {
        if (!this.isMobile) return;

        const touch = e.touches[0];
        startX = touch.clientX;
        startY = touch.clientY;
        startTime = Date.now();
    }, { passive: true });

    // 觸摸結束
    playerSection.addEventListener('touchend', (e) => {
        if (!this.isMobile) return;

        const touch = e.changedTouches[0];
        const endX = touch.clientX;
        const endY = touch.clientY;
        const endTime = Date.now();

        const deltaX = endX - startX;
        const deltaY = endY - startY;
        const deltaTime = endTime - startTime;

        // 檢查是否為有效的滑動手勢
        const minSwipeDistance = 80; // 最小滑動距離
        const maxSwipeTime = 500; // 最大滑動時間
        const maxVerticalDistance = 100; // 最大垂直偏移

        if (Math.abs(deltaX) > minSwipeDistance &&
            Math.abs(deltaY) < maxVerticalDistance &&
            deltaTime < maxSwipeTime) {

            // 3 頁滑動邏輯 (info <-> lyrics <-> search)
            if (deltaX < 0) { // 向左滑動 (下一頁)
                if (this.currentMobilePage === 'info') {
                    this.switchMobilePage('lyrics');
                    this.showSwipeIndicator('歌詞頁面');
                } else if (this.currentMobilePage === 'lyrics') {
                    this.switchMobilePage('search');
                    this.showSwipeIndicator('搜尋歌曲');
                }
            } else if (deltaX > 0) { // 向右滑動 (上一頁)
                if (this.currentMobilePage === 'search') {
                    this.switchMobilePage('lyrics');
                    this.showSwipeIndicator('歌詞頁面');
                } else if (this.currentMobilePage === 'lyrics') {
                    this.switchMobilePage('info');
                    this.showSwipeIndicator('音樂資訊');
                }
            }
        }
    }, { passive: true });

    // 添加點擊封面切換功能
    const albumImage = document.getElementById('album-image');
    if (albumImage) {
        albumImage.addEventListener('click', () => {
            if (!this.isMobile) return;

            if (this.currentMobilePage === 'info') {
                this.switchMobilePage('lyrics');
                this.showSwipeIndicator('歌詞頁面');
            } else {
                this.switchMobilePage('info');
                this.showSwipeIndicator('音樂資訊');
            }
        });
    }
}

// 顯示滑動指示器
showSwipeIndicator(message) {
    const indicator = document.createElement('div');
    indicator.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: rgba(0, 0, 0, 0.8);
            color: white;
            padding: 12px 24px;
            border-radius: 25px;
            font-size: 14px;
            font-weight: 500;
            z-index: 2000;
            pointer-events: none;
            backdrop-filter: blur(10px);
            animation: swipeIndicatorAnim 0.6s ease-out;
        `;
    indicator.textContent = message;

    // 添加動畫樣式
    if (!document.getElementById('swipe-indicator-style')) {
        const style = document.createElement('style');
        style.id = 'swipe-indicator-style';
        style.textContent = `
                @keyframes swipeIndicatorAnim {
                    0% { opacity: 0; transform: translate(-50%, -50%) scale(0.8); }
                    50% { opacity: 1; transform: translate(-50%, -50%) scale(1.1); }
                    100% { opacity: 0; transform: translate(-50%, -50%) scale(1); }
                }
            `;
        document.head.appendChild(style);
    }

    document.body.appendChild(indicator);

    setTimeout(() => {
        if (indicator.parentNode) {
            indicator.parentNode.removeChild(indicator);
        }
    }, 600);
}

updateStatus(type, status) {
    const statusDot = type === 'spotify' ? this.spotifyStatus : this.lyricsStatus;
    if (!statusDot) return;

    statusDot.classList.remove('connected', 'error');

    if (status === true) {
        statusDot.classList.add('connected');
    } else if (status === false) {
        statusDot.classList.add('error');
    }
}

// 分享歌曲連結
copySongLink() {
    if (!this.currentTrack || !this.currentTrack.id) {
        this.showErrorMessage('沒有正在播放的歌曲');
        return;
    }

    const songLink = `https://open.spotify.com/track/${this.currentTrack.id}`;

    // 優先使用 navigator.clipboard
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(songLink)
            .then(() => {
                this.showSuccessMessage('✅ 歌曲連結已複製到剪貼簿');
            })
            .catch(err => {
                this.fallbackCopyTextToClipboard(songLink);
            });
    } else {
        this.fallbackCopyTextToClipboard(songLink);
    }
}

fallbackCopyTextToClipboard(text) {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.left = '-9999px';
    textArea.style.top = '0';
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();

    try {
        const successful = document.execCommand('copy');
        if (successful) {
            this.showSuccessMessage('✅ 歌曲連結已複製到剪貼簿');
        } else {
            this.showErrorMessage('無法複製連結，請手動複製');
        }
    } catch (err) {
        this.showErrorMessage('無法複製連結，請手動複製');
    }

    document.body.removeChild(textArea);
}

    // 顯示用戶播放清單模態框
    async showUserPlaylistsModal() {
    if (!this.currentTrack) {
        this.showErrorMessage('沒有正在播放的歌曲');
        return;
    }

    this.userPlaylistsModal.style.display = 'flex';
    this.userPlaylistsContent.innerHTML = '<div class="loading">載入播放清單中...</div>';

    try {
        const response = await fetch('/api/playlists', {
            headers: { 'X-Session-Id': this.sessionId }
        });

        if (response.ok) {
            const data = await response.json();
            // 只顯示有權限編輯的播放清單
            const editablePlaylists = data.playlists.filter(p => p.canEdit);

            if (editablePlaylists.length === 0) {
                if (data.playlists.length > 0) {
                    this.userPlaylistsContent.innerHTML = '<div class="loading">您目前沒有可編輯的播放清單<br><small>(僅顯示您擁有的或協作歌單)</small></div>';
                } else {
                    this.userPlaylistsContent.innerHTML = '<div class="loading">您目前沒有任何播放清單</div>';
                }
                return;
            }

            // 檢查目前歌曲是否在這些歌單中（並行檢查前 30 個以保證效能）
            const playlistsWithStatus = await Promise.all(editablePlaylists.slice(0, 30).map(async p => {
                try {
                    const checkRes = await fetch(`/api/playlists/${p.id}/tracks/${this.currentTrack.id}`, {
                        headers: { 'X-Session-Id': this.sessionId }
                    });
                    const checkData = await checkRes.json();
                    return { ...p, isInPlaylist: checkData.isInPlaylist };
                } catch (e) {
                    return { ...p, isInPlaylist: false };
                }
            }));

            this.displayUserPlaylists(playlistsWithStatus);
        } else {
            this.userPlaylistsContent.innerHTML = '<div class="error">無法載入播放清單</div>';
        }
    } catch (error) {
        this.userPlaylistsContent.innerHTML = '<div class="error">載入失敗，請重試</div>';
    }
}

// 顯示用戶播放清單
displayUserPlaylists(playlists) {
    const html = playlists.map(playlist => `
            <div class="playlist-item ${playlist.isInPlaylist ? 'current' : ''}" data-playlist-id="${playlist.id}">
                <img src="${window.coverProxyUrl(playlist.image || 'https://via.placeholder.com/50')}" class="playlist-item-img">
                <div class="playlist-item-info">
                    <div class="playlist-item-title">${this.escapeHtml(playlist.name)}</div>
                    <div class="playlist-item-tracks">${playlist.tracks} 首歌曲</div>
                </div>
                <div class="playlist-item-actions">
                    <button class="playlist-action-btn toggle-btn ${playlist.isInPlaylist ? 'liked' : ''}" 
                            title="${playlist.isInPlaylist ? '從此歌單移除' : '加入此歌單'}">
                        ${playlist.isInPlaylist ? '➖' : '➕'}
                    </button>
                </div>
            </div>
        `).join('');

    this.userPlaylistsContent.innerHTML = html;

    // 綁定按鈕事件
    this.userPlaylistsContent.querySelectorAll('.playlist-item').forEach(item => {
        const playlistId = item.dataset.playlistId;
        const playlistName = item.querySelector('.playlist-item-title').textContent;
        const toggleBtn = item.querySelector('.toggle-btn');
        const isInPlaylist = toggleBtn.classList.contains('liked');

        toggleBtn.onclick = (e) => {
            e.stopPropagation();
            const action = isInPlaylist ? 'remove' : 'add';
            this.modifyPlaylist(playlistId, playlistName, action);
        };

        // 點擊整個項目也可以觸發
        item.onclick = () => {
            const action = isInPlaylist ? 'remove' : 'add';
            this.modifyPlaylist(playlistId, playlistName, action);
        };
    });
}

    // 修改播放清單（新增/移除歌曲）
    async modifyPlaylist(playlistId, playlistName, action) {
    const trackId = this.currentTrack.id;
    const method = action === 'add' ? 'POST' : 'DELETE';
    const actionText = action === 'add' ? '加入' : '移除';

    try {
        const response = await fetch(`/api/playlists/${playlistId}/tracks`, {
            method: method,
            headers: {
                'Content-Type': 'application/json',
                'X-Session-Id': this.sessionId
            },
            body: JSON.stringify({ trackId })
        });

        if (response.ok) {
            this.showSuccessMessage(`✅ 已將歌曲從「${playlistName}」中${actionText}`);
            // 更新播放清單內容（延遲一下讓 Spotify API 同步）
            setTimeout(() => this.showUserPlaylistsModal(), 500);
        } else {
            const data = await response.json();
            this.showErrorMessage(`❌ ${actionText}失敗: ${data.error || '未知錯誤'}`);
        }
    } catch (error) {
        this.showErrorMessage(`❌ ${actionText}失敗，請檢查網路連線`);
    }
}

// 顯示歌詞匯出選項模態框
showExportLyricsOptionsModal() {
    if (!this.lyrics || this.lyrics.length === 0) {
        this.showErrorMessage('目前沒有可匯出的歌詞');
        return;
    }

    // 檢查是否有逐字歌詞數據
    const hasSyllabic = this.lyrics.some(line => line.words && line.words.length > 0);

    if (hasSyllabic) {
        this.exportLyricsOptionsModal.style.display = 'flex';
    } else {
        // 如果沒有逐字數據，直接匯出標準 LRC
        this.exportLyrics('lrc');
    }
}

// 匯出歌詞
exportLyrics(type) {
    if (!this.lyrics || this.lyrics.length === 0) return;

    const trackInfo = this.currentTrack;
    const baseName = trackInfo ? `${trackInfo.artist} - ${trackInfo.name}` : 'lyrics';
    let filename, content;

    if (type === 'syllabic') {
        filename = `${baseName}_syllabic.lrc`;
        content = this.generateSyllabicLrc();
    } else {
        filename = `${baseName}.lrc`;
        content = this.generateStandardLrc();
    }

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    this.showSuccessMessage(`✅ 歌詞已匯出: ${filename}`);
}

// 生成逐字歌詞 LRC 格式
generateSyllabicLrc() {
    let lrc = '';
    this.lyrics.forEach(line => {
        if (line.time !== undefined) {
            const timeStr = this.formatLrcTime(line.time);
            let lineText = '';

            if (line.words && line.words.length > 0) {
                lineText = line.words.map(w => {
                    const wordTime = this.formatLrcTime(w.time);
                    return `<${wordTime}>${w.text}`;
                }).join(' ');
            } else {
                lineText = line.text;
            }

            lrc += `[${timeStr}]${lineText}\n`;
        } else {
            lrc += `${line.text || line}\n`;
        }
    });
    return lrc;
}

// 生成標準 LRC 格式
generateStandardLrc() {
    let lrc = '';
    this.lyrics.forEach(line => {
        if (line.time !== undefined) {
            const timeStr = this.formatLrcTime(line.time);
            lrc += `[${timeStr}]${line.text}\n`;
        } else {
            lrc += `${line.text || line}\n`;
        }
    });
    return lrc;
}

// 格式化 LRC 時間 [mm:ss.xx]
formatLrcTime(ms) {
    const minutes = Math.floor(ms / 60000);
    const seconds = Math.floor((ms % 60000) / 1000);
    const centiseconds = Math.floor((ms % 1000) / 10);
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}.${centiseconds.toString().padStart(2, '0')}`;
}

formatTime(ms) {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
}

escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// 增強的 LRC 格式解析函數，更好的錯誤處理
parseLrcFormat(lrcText) {
    if (!lrcText || typeof lrcText !== 'string') {
        this.log('⚠️ LRC 解析：無效的輸入文本');
        return { isLrc: false, lyrics: [], error: '無效的輸入文本' };
    }

    if (typeof EnhancedLyricsParser !== 'undefined') {
        lrcText = new EnhancedLyricsParser().normalizeContent(lrcText);
    }

    const lines = lrcText.split('\n');
    const lyrics = [];
    let hasTimeStamps = false;
    let parseErrors = 0;
    let successfulParses = 0;

    this.log(`📝 開始解析 LRC 格式，共 ${lines.length} 行`);

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const trimmedLine = line.trim();

        if (!trimmedLine) {
            continue; // 跳過空行
        }

        try {
            // 1. 提取所有 [mm:ss.xx] 標籤及其後的文本
            const wordLevelRegex = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]([^\[]*)/g;
            const tagWordRegex = /<(\d+),(\d+),\d+>([^<]*)/g;
            let matches = [];
            let match;

            while ((match = wordLevelRegex.exec(trimmedLine)) !== null) {
                const mins = parseInt(match[1]);
                const secs = parseInt(match[2]);
                const ms = match[3] ? parseInt(match[3].padEnd(3, '0')) : 0;
                const time = (mins * 60 + secs) * 1000 + ms;
                const text = match[4];
                matches.push({ time, text });
            }

            // 2. 處理解析結果
            if (matches.length === 0 && tagWordRegex.test(trimmedLine)) {
                // 特殊情況：行首無 [time] 但包含 <off,dur,0> 標籤
                let allWords = [];
                tagWordRegex.lastIndex = 0;
                while ((match = tagWordRegex.exec(trimmedLine)) !== null) {
                    allWords.push({
                        time: parseInt(match[1]),
                        duration: parseInt(match[2]),
                        text: match[3]
                    });
                }
                if (allWords.length > 0) {
                    hasTimeStamps = true;
                    lyrics.push({
                        time: allWords[0].time,
                        text: allWords.map(w => w.text).join('').trim(),
                        words: allWords,
                        originalLine: line,
                        lineNumber: i + 1
                    });
                    successfulParses++;
                    continue;
                }
            }

            if (matches.length > 0) {
                hasTimeStamps = true;

                // 檢查是否包含逐字標籤 <off,dur,0>
                if (tagWordRegex.test(trimmedLine)) {
                    const lineStartTime = matches[0].time;
                    let allWords = [];

                    matches.forEach(m => {
                        let subMatch;
                        let foundSubInBlock = false;
                        tagWordRegex.lastIndex = 0;
                        while ((subMatch = tagWordRegex.exec(m.text)) !== null) {
                            allWords.push({
                                time: m.time + parseInt(subMatch[1]),
                                duration: parseInt(subMatch[2]),
                                text: subMatch[3]
                            });
                            foundSubInBlock = true;
                        }
                        // 如果該區塊沒有 <...> 標籤但有文字，當作普通片段
                        if (!foundSubInBlock && m.text.trim()) {
                            allWords.push({
                                time: m.time,
                                text: m.text,
                                duration: 500
                            });
                        }
                    });

                    if (allWords.length > 0) {
                        lyrics.push({
                            time: lineStartTime,
                            text: allWords.map(w => w.text).join('').trim(),
                            words: allWords,
                            originalLine: line,
                            lineNumber: i + 1
                        });
                        successfulParses++;
                        continue;
                    }
                }

                // 處理標準逐字格式 [time]A[time]B
                if (matches.length > 1) {
                    const lineStartTime = matches[0].time;
                    const words = matches.map((m, idx) => {
                        const nextTime = matches[idx + 1] ? matches[idx + 1].time : m.time + 500;
                        return {
                            time: m.time,
                            text: m.text,
                            duration: Math.max(0, nextTime - m.time)
                        };
                    });

                    lyrics.push({
                        time: lineStartTime,
                        text: matches.map(m => m.text).join('').trim(),
                        words: words,
                        originalLine: line,
                        lineNumber: i + 1
                    });
                } else {
                    // 普通單時間戳行 (清理可能殘留的標籤)
                    const entry = matches[0];
                    const cleanText = entry.text.replace(/<[^>]*>/g, '').trim();
                    if (cleanText.length > 0) {
                        lyrics.push({
                            time: entry.time,
                            text: cleanText,
                            originalLine: line,
                            lineNumber: i + 1
                        });
                    }
                }
                successfulParses++;
            } else {
                // 非時間戳行，可能是純文本歌詞或元數據
                if (!trimmedLine.startsWith('[') || !trimmedLine.includes(']')) {
                    // 檢查是否為有效的歌詞文本
                    if (this.isValidLyricsText(trimmedLine)) {
                        lyrics.push({
                            text: trimmedLine,
                            originalLine: line,
                            lineNumber: i + 1
                        });
                        successfulParses++;
                    } else {
                        this.log(`ℹ️ LRC 解析：第 ${i + 1} 行跳過元數據或無效文本: ${trimmedLine.substring(0, 50)}...`);
                    }
                } else {
                    // 可能是其他格式的元數據
                    this.log(`ℹ️ LRC 解析：第 ${i + 1} 行跳過元數據標籤: ${trimmedLine.substring(0, 50)}...`);
                }
            }
        } catch (parseError) {
            this.log(`❌ LRC 解析：第 ${i + 1} 行解析錯誤: ${parseError.message}`);
            parseErrors++;

            // 嘗試作為普通文本恢復
            if (trimmedLine.length > 0 && !trimmedLine.startsWith('[')) {
                lyrics.push({
                    text: trimmedLine,
                    originalLine: line,
                    lineNumber: i + 1,
                    hasError: true
                });
                successfulParses++;
            }
        }
    }

    // 如果有時間戳，按時間排序
    if (hasTimeStamps && lyrics.length > 0) {
        try {
            lyrics.sort((a, b) => {
                const timeA = a.time || 0;
                const timeB = b.time || 0;
                return timeA - timeB;
            });
            this.log(`✅ LRC 解析完成：${successfulParses} 行成功，${parseErrors} 行錯誤，${hasTimeStamps ? '同步' : '普通'}歌詞`);
        } catch (sortError) {
            this.log(`⚠️ LRC 解析：排序失敗，使用原始順序: ${sortError.message}`);
        }
    }

    // 如果沒有成功解析任何行，返回錯誤信息
    if (successfulParses === 0) {
        this.log('❌ LRC 解析：沒有成功解析任何歌詞行');
        return {
            isLrc: false,
            lyrics: [],
            error: '無法解析任何有效的歌詞行',
            parseErrors: parseErrors,
            totalLines: lines.length
        };
    }

    // 如果時間戳解析失敗但普通文本成功，降級為普通歌詞
    if (hasTimeStamps && lyrics.filter(line => line.time !== undefined).length === 0) {
        this.log('⚠️ LRC 解析：時間戳解析失敗，降級為普通歌詞');
        hasTimeStamps = false;
        lyrics.forEach(line => delete line.time);
    }

    return {
        isLrc: hasTimeStamps,
        lyrics: lyrics,
        parseErrors: parseErrors,
        successfulParses: successfulParses,
        totalLines: lines.length
    };
}

// 驗證時間數據的有效性
isValidTimeData(minutes, seconds, milliseconds) {
    // 檢查是否為有效數字
    if (!Number.isInteger(minutes) || !Number.isInteger(seconds) ||
        (milliseconds !== undefined && !Number.isInteger(milliseconds))) {
        return false;
    }

    // 檢查時間範圍是否合理
    if (minutes < 0 || minutes > 99) return false;
    if (seconds < 0 || seconds > 59) return false;
    if (milliseconds !== undefined && (milliseconds < 0 || milliseconds > 999)) return false;

    return true;
}

// 驗證歌詞文本的有效性
isValidLyricsText(text) {
    if (!text || typeof text !== 'string') return false;
    if (text.length < 1) return false;

    // 排除明顯的元數據標籤
    const metadataPatterns = [
        /^\[.*\]$/g,  // 方括號標籤
        /^[A-Z]+:/g,  // 大寫字母開頭的標籤
        /^\d+$/g,     // 純數字
        /^[\/\[\]\(\)\{\}]+$/g  // 只有符號
    ];

    return !metadataPatterns.some(pattern => pattern.test(text));
}

// 播放控制方法（添加防抖機制）
updatePlayerControls() {
    if (!this.currentTrack) return;

    if (this.currentTrack.isPlaying) {
        this.playIcon.style.display = 'none';
        this.pauseIcon.style.display = 'block';
    } else {
        this.playIcon.style.display = 'block';
        this.pauseIcon.style.display = 'none';
    }
}

// ==========================================
// 系統媒體傳輸控制 (Media Session API)
// ==========================================
setupMediaSession() {
    if (!('mediaSession' in navigator)) {
        this.log('⚠️ 此瀏覽器不支援 Media Session API');
        return;
    }

    this.log('🎛️ 設置系統媒體傳輸控制');

    navigator.mediaSession.setActionHandler('play', async () => {
        this.log('🎛️ 系統控制: 播放');
        if (this.currentTrack && !this.currentTrack.isPlaying) {
            await this.handlePlayPause();
        }
    });

    navigator.mediaSession.setActionHandler('pause', async () => {
        this.log('🎛️ 系統控制: 暫停');
        if (this.currentTrack && this.currentTrack.isPlaying) {
            await this.handlePlayPause();
        }
    });

    navigator.mediaSession.setActionHandler('previoustrack', async () => {
        this.log('🎛️ 系統控制: 上一首');
        await this.handlePrevious();
    });

    navigator.mediaSession.setActionHandler('nexttrack', async () => {
        this.log('🎛️ 系統控制: 下一首');
        await this.handleNext();
    });

    navigator.mediaSession.setActionHandler('seekbackward', async (details) => {
        const offset = details.seekOffset || 10;
        this.log(`🎛️ 系統控制: 後退 ${offset} 秒`);
        if (this.currentTrack) {
            const pos = Math.max(0, (this._getCurrentPosition() || 0) - offset * 1000);
            this.seekTo(pos);
            this.updateMediaSessionPosition();
        }
    });

    navigator.mediaSession.setActionHandler('seekforward', async (details) => {
        const offset = details.seekOffset || 10;
        this.log(`🎛️ 系統控制: 前進 ${offset} 秒`);
        if (this.currentTrack) {
            const pos = Math.min(this.currentTrack.duration, (this._getCurrentPosition() || 0) + offset * 1000);
            this.seekTo(pos);
            this.updateMediaSessionPosition();
        }
    });

    navigator.mediaSession.setActionHandler('seekto', async (details) => {
        if (this.currentTrack && details.seekTime != null) {
            const pos = details.seekTime * 1000;
            this.log(`🎛️ 系統控制: 跳轉到 ${details.seekTime} 秒`);
            this.seekTo(pos);
            this.updateMediaSessionPosition();
        }
    });

    navigator.mediaSession.setActionHandler('stop', async () => {
        this.log('🎛️ 系統控制: 停止');
        if (this.currentTrack && this.currentTrack.isPlaying) {
            await this.handlePlayPause();
        }
    });

    this._mediaSessionInitialized = true;
    this.log('✅ 系統媒體傳輸控制已設置');
}

_getCurrentPosition() {
    if (!this.currentTrack) return 0;
    if (this.currentTrack.isPlaying) {
        const elapsed = (Date.now() - this.currentTrack.lastUpdated) + this.currentTrack.progress;
        return Math.min(elapsed, this.currentTrack.duration);
    }
    return this.currentTrack.progress;
}

updateMediaSessionMetadata() {
    if (!('mediaSession' in navigator) || !this.currentTrack) return;

    const track = this.currentTrack;
    const artwork = track.image ? [
        { src: window.coverProxyUrl(track.image), sizes: '512x512', type: 'image/jpeg' },
        { src: window.coverProxyUrl(track.image), sizes: '256x256', type: 'image/jpeg' }
    ] : [];

    navigator.mediaSession.metadata = new MediaMetadata({
        title: track.name || '未知歌曲',
        artist: track.artist || '未知藝術家',
        album: track.album || '未知專輯',
        artwork: artwork
    });

    this.updateMediaSessionState();
    this.updateMediaSessionPosition();
}

updateMediaSessionState() {
    if (!('mediaSession' in navigator) || !this.currentTrack) return;
    navigator.mediaSession.playbackState = this.currentTrack.isPlaying ? 'playing' : 'paused';
}

updateMediaSessionPosition() {
    if (!('mediaSession' in navigator) || !this.currentTrack) return;
    if (!this.currentTrack.duration) return;

    const position = Math.max(0, this._getCurrentPosition());
    const duration = this.currentTrack.duration / 1000;

    try {
        navigator.mediaSession.setPositionState({
            duration: duration,
            playbackRate: 1,
            position: Math.min(position / 1000, duration)
        });
    } catch (e) {
        // setPositionState can throw if position > duration
    }
}

    // 添加防抖處理的控制方法
    async handlePlayPause() {
    this.log('🎮 播放/暫停按鈕被點擊');

    if (!this.currentTrack || !this.sessionId) {
        this.log('⚠️ 沒有當前歌曲或會話，無法執行播放/暫停操作');
        return;
    }

    // 立即更新按鈕狀態和UI，不等API回應
    const currentIsPlaying = this.currentTrack.isPlaying;
    const newPlayingState = !currentIsPlaying;

    // 記錄手動暫停時間：seek 完成後的續播保底靠它分辨「使用者在
    // seek 途中按了暫停」與「seek 後裝置自己停在 paused」，
    // 前者不能被保底 resume 蓋掉。手動恢復播放時清掉。
    this._lastManualPauseAtMs = newPlayingState ? 0 : Date.now();

    if (this.isSoloistActive) {
        this.currentTrack.isPlaying = newPlayingState;
        this.updatePlayButtonState(newPlayingState);
        try { await this.sendSoloistCommand(currentIsPlaying ? 'pause' : 'play'); }
        catch (error) { this.showErrorMessage(error.message); }
        return;
    }

    // 立即更新本地狀態和UI
    this.currentTrack.isPlaying = newPlayingState;
    this.updatePlayButtonState(newPlayingState);
    this.log(`🎮 本地播放狀態已更新: ${newPlayingState ? '播放' : '暫停'}`);

    // 確保專輯背景容器和播放器區域保持可見
    this.ensureAlbumBackgroundVisible();
    this.ensurePlayerSectionVisible();

    // 使用 Web Playback SDK（如果可用且設備是當前活躍設備）
    if (this.isWebPlayerActive && window.spotifyWebPlayer?.player) {
        try {
            let sdkSuccess;
            if (currentIsPlaying) {
                sdkSuccess = await window.spotifyWebPlayer.pause();
            } else {
                // Try resume first (works if track is paused on this device)
                sdkSuccess = await window.spotifyWebPlayer.play();
                if (!sdkSuccess) {
                    // If resume fails (playback fully stopped), transfer via API
                    this.log('⚠️ SDK resume 失敗，嘗試透過 API 在 Web Player 上開始播放');
                    await this._startPlaybackOnWebPlayer();
                    sdkSuccess = true;
                }
            }
            if (sdkSuccess) {
                this.log('✅ Web Playback SDK 播放控制成功');
                return;
            }
            this.log('⚠️ Web Playback SDK 未完成操作，回退到 API');
        } catch (sdkError) {
            this.log(`⚠️ Web Playback SDK 失敗: ${sdkError.message}，回退到 API`);
        }
    }

    // 發送API請求（回退方案）- 統一使用 /api/playback/play-pause 切換
    try {
        const endpoint = '/api/playback/play-pause';
        const response = await fetch(`${this.apiBase}${endpoint}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-Session-Id': this.sessionId
            },
            body: JSON.stringify({ sessionId: this.sessionId })
        });

        if (!response.ok) {
            const errData = await response.json().catch(() => ({}));
            // 如果是「無活躍裝置」，嘗試重新連接 SDK 並轉移播放
            if (errData.reason === 'NO_ACTIVE_DEVICE') {
                this.log('🔄 無活躍裝置，自動將此瀏覽器設為播放裝置');
                // 嘗試重新連接 SDK
                if (window.spotifyWebPlayer?.player) {
                    const reconnected = await window.spotifyWebPlayer.reconnect();
                    if (reconnected) {
                        this.isWebPlayerActive = true;
                        this.webPlayerDeviceId = window.spotifyWebPlayer.deviceId;
                    }
                }
                // 嘗試轉移播放到 Web Player
                const deviceId = this.webPlayerDeviceId || window.spotifyWebPlayer?.deviceId;
                if (deviceId) {
                    await this._startPlaybackOnWebPlayer();
                    return;
                }
                // SDK 完全不可用，顯示提示
                this.currentTrack.isPlaying = currentIsPlaying;
                this.updatePlayButtonState(currentIsPlaying);
                this.showErrorMessage('無活躍播放裝置，請先在 Spotify 開始播放');
                return;
            }
            // 如果API調用失敗，還原本地狀態
            this.currentTrack.isPlaying = currentIsPlaying;
            this.updatePlayButtonState(currentIsPlaying);
            this.log(`❌ 播放/暫停API調用失敗，狀態已還原`);
        } else {
            this.log(`✅ 播放/暫停API調用成功`);
        }
    } catch (error) {
        // 如果發生錯誤，還原本地狀態
        this.currentTrack.isPlaying = currentIsPlaying;
        this.updatePlayButtonState(currentIsPlaying);
        this.log(`❌ 播放/暫停操作失敗: ${error.message}，狀態已還原`);
    }

    // 這個方法已經完成 API 操作；以前在此再送一次 toggle 請求，
    // 會讓播放/暫停立刻被切回原本狀態。
    setTimeout(() => this.checkCurrentTrackWithRateLimit(), 800);
}

    // 自動檢查：如果沒有活躍裝置，自動將此瀏覽器設為播放裝置
    async _autoActivateIfNoDevice() {
    const deviceId = this.webPlayerDeviceId || window.spotifyWebPlayer?.deviceId;
    if (!deviceId || !this.sessionId) return;

    try {
        const headers = {};
        if (this.sessionId) headers['X-Session-Id'] = this.sessionId;
        const response = await fetch('/api/devices', { headers });
        if (!response.ok) return;

        const data = await response.json();
        const devices = data.devices || [];
        const hasActiveDevice = devices.some(d => d.is_active);

        if (!hasActiveDevice) {
            this.log('🔄 沒有活躍裝置，自動將此瀏覽器設為播放裝置');
            await this._startPlaybackOnWebPlayer();
        } else {
            this.log('ℹ️ 已有活躍裝置，不自動轉移');
        }
    } catch (e) {
        this.log(`⚠️ 自動檢查裝置失敗: ${e.message}`);
    }
}

    async _startPlaybackOnWebPlayer() {
    const deviceId = this.webPlayerDeviceId || window.spotifyWebPlayer?.deviceId;
    if (!deviceId || !this.sessionId) {
        this.log('❌ 無法啟動 Web Player：缺少 device ID');
        return;
    }

    try {
        // Transfer playback to web player, then start playing
        const transferRes = await fetch('/api/web-player/transfer', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', 'X-Session-Id': this.sessionId },
            credentials: 'same-origin',
            body: JSON.stringify({ device_id: deviceId, play: true })
        });

        if (!transferRes.ok) {
            // Try the general transfer endpoint
            await fetch('/api/player/transfer', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', 'X-Session-Id': this.sessionId },
                body: JSON.stringify({ device_ids: [deviceId], play: true })
            });
        }
    } catch (e) {
        this.log(`❌ 啟動 Web Player 播放失敗: ${e.message}`);
    }
}

    async sendPlayPauseRequest() {
    this.recordUserAction();
    try {
        const response = await fetch('/api/playback/play-pause', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-Session-Id': this.sessionId
            }
        });

        const data = await response.json();
        if (data.success) {
            console.log('播放/暫停成功');

            // 廣播播放狀態給控制台和其他分頁
            if (this.controlChannel && this.currentTrack) {
                this.controlChannel.postMessage({
                    type: 'playback-sync',
                    isPlaying: this.currentTrack.isPlaying,
                    lastProgress: this.currentTrack.progress,
                    timestamp: Date.now()
                });
            }

            // 延遲更新以避免過多 API 調用
            setTimeout(() => this.checkCurrentTrackWithRateLimit(), 1000);
        } else {
            console.error('播放/暫停失敗:', data.error);
        }
    } catch (error) {
        console.error('播放/暫停請求失敗:', error);
    }
}

handlePrevious() {
    if (!this.currentTrack || !this.sessionId) return;

    if (this.previousDebounce) {
        clearTimeout(this.previousDebounce);
    }

    this.previousDebounce = setTimeout(() => {
        this.sendPreviousRequest();
    }, 200);
}

    async sendPreviousRequest() {
    this.recordUserAction();

    if (this.isSoloistActive) {
        try { await this.sendSoloistCommand('skip_prev'); }
        catch (error) { this.showErrorMessage(error.message); }
        return;
    }

    // 使用 Web Playback SDK（如果可用）
    if (this.isWebPlayerActive && window.spotifyWebPlayer?.player) {
        try {
            const success = await window.spotifyWebPlayer.previousTrack();
            if (success) {
                this.log('✅ Web Playback SDK 上一首成功');
                setTimeout(() => this.checkCurrentTrackWithRateLimit(), 1000);
                return;
            }
            this.log('⚠️ Web Playback SDK 上一首未成功，回退到 API');
        } catch (sdkError) {
            this.log(`⚠️ Web Playback SDK 上一首失敗: ${sdkError.message}，回退到 API`);
        }
    }

    try {
        const response = await fetch('/api/playback/previous', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-Session-Id': this.sessionId
            }
        });

        const data = await response.json();
        if (data.success) {
            console.log('上一首成功');
            setTimeout(() => this.checkCurrentTrackWithRateLimit(), 1000);
        } else {
            console.error('上一首失敗:', data.error);
        }
    } catch (error) {
        console.error('上一首請求失敗:', error);
    }
}

handleNext() {
    if (!this.currentTrack || !this.sessionId) return;

    if (this.nextDebounce) {
        clearTimeout(this.nextDebounce);
    }

    this.nextDebounce = setTimeout(() => {
        this.sendNextRequest();
    }, 200);
}

    async sendNextRequest() {
    this.recordUserAction();

    if (this.isSoloistActive) {
        try { await this.sendSoloistCommand('skip_next'); }
        catch (error) { this.showErrorMessage(error.message); }
        return;
    }

    // 使用 Web Playback SDK（如果可用）
    if (this.isWebPlayerActive && window.spotifyWebPlayer?.player) {
        try {
            const success = await window.spotifyWebPlayer.nextTrack();
            if (success) {
                this.log('✅ Web Playback SDK 下一首成功');
                setTimeout(() => this.checkCurrentTrackWithRateLimit(), 1000);
                return;
            }
            this.log('⚠️ Web Playback SDK 下一首未成功，回退到 API');
        } catch (sdkError) {
            this.log(`⚠️ Web Playback SDK 下一首失敗: ${sdkError.message}，回退到 API`);
        }
    }

    try {
        const response = await fetch('/api/playback/next', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-Session-Id': this.sessionId
            }
        });

        const data = await response.json();
        if (data.success) {
            console.log('下一首成功');
            setTimeout(() => this.checkCurrentTrackWithRateLimit(), 1000);
        } else {
            console.error('下一首失敗:', data.error);
        }
    } catch (error) {
        console.error('下一首請求失敗:', error);
    }
}

handleVolumeChange(volume) {
    if (!this.currentTrack || !this.sessionId) return;

    // 音量變化防抖
    if (this.volumeDebounce) {
        clearTimeout(this.volumeDebounce);
    }

    this.volumeDebounce = setTimeout(() => {
        this.sendVolumeRequest(volume);
    }, 300);
}

    async sendVolumeRequest(volume) {
    if (this.isSoloistActive) {
        try { await this.sendSoloistCommand('set_volume', { volume }); }
        catch (error) { this.showErrorMessage(error.message); }
        return;
    }
    // 使用 Web Playback SDK（如果可用）
    if (this.isWebPlayerActive && window.spotifyWebPlayer?.player) {
        try {
            await window.spotifyWebPlayer.setVolume(volume);
            console.log(`Web Player 音量設置為 ${volume}%`);
            return;
        } catch (sdkError) {
            this.log(`⚠️ Web Playback SDK 音量失敗: ${sdkError.message}，回退到 API`);
        }
    }

    try {
        const response = await fetch('/api/playback/volume', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-Session-Id': this.sessionId
            },
            body: JSON.stringify({ volume })
        });

        const data = await response.json();
        if (data.success) {
            console.log(`音量設置為 ${volume}%`);
        } else {
            console.error('音量設置失敗:', data.error);
        }
    } catch (error) {
        console.error('音量設置請求失敗:', error);
    }
}

setVolume(volume) {
    if (!this.currentTrack || !this.sessionId) return;

    if (this.setVolumeDebounce) {
        clearTimeout(this.setVolumeDebounce);
    }

    this.setVolumeDebounce = setTimeout(() => {
        this.sendSetVolumeRequest(volume);
    }, 500);
}

    async sendSetVolumeRequest(volume) {
    if (this.isSoloistActive) {
        try { await this.sendSoloistCommand('set_volume', { volume }); }
        catch (error) { this.showErrorMessage(error.message); }
        return;
    }
    // 使用 Web Playback SDK（如果可用）
    if (this.isWebPlayerActive && window.spotifyWebPlayer?.player) {
        try {
            await window.spotifyWebPlayer.setVolume(volume);
            console.log(`Web Player 音量設置為 ${volume}%`);
            setTimeout(() => this.checkCurrentTrackWithRateLimit(), 1000);
            return;
        } catch (sdkError) {
            this.log(`⚠️ Web Playback SDK 音量失敗: ${sdkError.message}，回退到 API`);
        }
    }

    try {
        const response = await fetch('/api/playback/volume', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-Session-Id': this.sessionId
            },
            body: JSON.stringify({ volume, set: true })
        });

        const data = await response.json();
        if (data.success) {
            console.log(`音量設置為 ${volume}%`);
            setTimeout(() => this.checkCurrentTrackWithRateLimit(), 1000);
        } else {
            console.error('音量設置失敗:', data.error);
        }
    } catch (error) {
        console.error('音量設置請求失敗:', error);
    }
}

async seekTo(positionMs) {
    if (!this.currentTrack) return;

    const logic = window.PlaybackLogic || null;
    // 位置 clamp 到 duration - 1000：點最後一行歌詞或把進度條拖到
    // 最右時，不要 seek 到曲末，否則 Spotify 會直接結束/停播。
    const targetMs = logic
        ? logic.clampSeekPositionMs(positionMs, this.currentTrack.duration)
        : Math.max(0, Math.min(Math.round(positionMs) || 0,
            Math.max(0, (this.currentTrack.duration || 0) - 1000)));
    // seek 本身不 pause，但完成後裝置可能停在 paused；先記下 seek 前
    // 是否在播，完成後據此補續播保底（見 _resumeAfterSeekIfNeeded）。
    const wasPlaying = Boolean(this.currentTrack.isPlaying);
    const seekStartedAtMs = Date.now();
    const trackId = this.currentTrack.id;
    // seek 前的推算位置，失敗時還原用（樂觀更新後 getCurrentProgress
    // 會回目標位置，不能再拿來還原）。
    const preSeekProgressMs = this.getCurrentProgress();

    const applySeekedPosition = () => {
        if (!this.currentTrack || this.currentTrack.id !== trackId) return;
        // 從點選當下起算：樂觀更新與 seek 成功後都用「目標 + 經過
        // 時間」，時間連續往前走，不會在 API 回來時跳回目標原點。
        const positionMs = targetMs + (wasPlaying ? Date.now() - seekStartedAtMs : 0);
        this.currentTrack.progress = positionMs;
        this.currentTrack.lastUpdated = Date.now();
        this.updateProgress();
        this.updateLyricsHighlight(positionMs + this.lyricsTimeOffset);
    };
    const restorePreview = () => {
        // seek 失敗時還原到 seek 前的實際進度（加上失敗前經過的時間），
        // 不要停在樂觀更新的目標處。
        if (!this.currentTrack) return;
        if (this._pendingSeek && this._pendingSeek.startedAtMs === seekStartedAtMs) {
            this._pendingSeek = null;
        }
        const restoredMs = preSeekProgressMs + (wasPlaying ? Date.now() - seekStartedAtMs : 0);
        this.currentTrack.progress = restoredMs;
        this.currentTrack.lastUpdated = Date.now();
        const restore = logic
            ? logic.previewRestoreState({
                currentProgressMs: restoredMs,
                durationMs: this.currentTrack.duration,
                lyricsOffsetMs: this.lyricsTimeOffset
            })
            : null;
        const pos = restore ? restore.positionMs : restoredMs;
        if (this.progressFill) {
            const percent = restore
                ? restore.progressPercent
                : (this.currentTrack.duration ? (pos / this.currentTrack.duration) * 100 : 0);
            this.progressFill.style.width = `${Math.max(0, Math.min(100, percent))}%`;
        }
        if (this.currentTime) this.currentTime.textContent = this.formatTime(pos);
        this.updateLyricsHighlight(restore ? restore.highlightTimeMs : pos + this.lyricsTimeOffset);
        this.updateProgress();
    };
    // 樂觀更新：點下時間軸/歌詞的當下就把畫面時間、進度條、歌詞
    // 高亮移到目標位置並從那裡繼續走，不要等 API 回來才跳；等待
    // 期間 rAF 時鐘用舊進度會把畫面拉回舊位置。pendingSeek 守衛
    // 擋下隨後回來的 seek 前舊進度樣本（見 processTrackData /
    // applySyncEvent），直到樣本接近目標或守衛窗口結束。
    this._pendingSeek = { targetMs, trackId, startedAtMs: seekStartedAtMs, wasPlaying };
    applySeekedPosition();

    const failSeek = (status, detail) => {
        // seek 失敗要給使用者可見提示，不要只寫 log
        this.log(`❌ Seek failed${status ? ` (${status})` : ''}: ${detail || ''}`);
        this.showErrorMessage(logic ? logic.seekFailureMessage(status) : '跳轉失敗，請稍後再試');
        restorePreview();
    };

    // 放寬 SDK 路徑判斷：isWebPlayerActive（或裝置 ID 對得上）且本機
    // SDK 拿得到 state 就用 SDK seek。舊邏輯要求 device.id 完全一致，
    // ID 對不上就改走 Web API seek，seek 後可能停在 paused。
    const hasSdkPlayer = Boolean(window.spotifyWebPlayer?.player);
    const deviceMatchesWebPlayer = Boolean(
        this.webPlayerDeviceId &&
        this.currentTrack.device &&
        this.currentTrack.device.id === this.webPlayerDeviceId
    );
    let sdkState = null;
    if (!this.isSoloistActive && hasSdkPlayer && (this.isWebPlayerActive || deviceMatchesWebPlayer)) {
        try {
            sdkState = await window.spotifyWebPlayer.getCurrentState();
        } catch (e) {
            sdkState = null;
        }
    }
    const path = logic
        ? logic.chooseSeekPath({
            isSoloistActive: this.isSoloistActive,
            isWebPlayerActive: this.isWebPlayerActive,
            deviceMatchesWebPlayer,
            hasSdkPlayer,
            sdkState
        })
        : (this.isSoloistActive ? 'soloist' : (sdkState ? 'sdk' : 'api'));

    if (path === 'soloist') {
        try {
            await this.sendSoloistCommand('seek', { position_ms: targetMs });
            applySeekedPosition();
            await this._resumeAfterSeekIfNeeded(path, { wasPlaying, seekStartedAtMs, trackId });
        } catch (error) {
            this.log(`❌ Seek failed: ${error.message}`);
            this.showErrorMessage(error.message);
            restorePreview();
        }
        return;
    }

    if (path === 'sdk') {
        const success = await window.spotifyWebPlayer.seek(targetMs);
        if (!success) {
            failSeek(null, 'SDK seek 未成功');
            return;
        }
        applySeekedPosition();
        await this._resumeAfterSeekIfNeeded(path, { wasPlaying, seekStartedAtMs, trackId });
        return;
    }

    // 用 API seek（適用於所有設備）
    let res;
    let data = {};
    try {
        res = await fetch('/api/playback/seek', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-Session-Id': this.sessionId
            },
            body: JSON.stringify({ position_ms: targetMs, sessionId: this.sessionId })
        });
        data = await res.json().catch(() => ({}));
    } catch (e) {
        failSeek(null, e.message);
        return;
    }
    if (!res.ok || !data.success) {
        failSeek(res.status, data.error || data.details);
        return;
    }
    applySeekedPosition();
    await this._resumeAfterSeekIfNeeded(path, { wasPlaying, seekStartedAtMs, trackId });
}

// seek 完成後的續播保底：seek 前在播才補（SDK resume / API play /
// Soloist play），且使用者在 seek 途中手動暫停時不補，避免打架。
// API 路徑用 PUT /api/player/play 空 body（resume 目前播放），
// 不能用 play-pause toggle——seek 後若本來就還在播，toggle 反而
// 會把歌暫停。保底失敗只記 log：常見原因是本來就在播放被
// Spotify 以 restriction 擋下，不該跳錯誤嚇使用者。
async _resumeAfterSeekIfNeeded(path, { wasPlaying, seekStartedAtMs, trackId }) {
    const logic = window.PlaybackLogic || null;
    const shouldResume = logic
        ? logic.shouldResumeAfterSeek({
            wasPlaying,
            seekSucceeded: true,
            manualPauseAtMs: this._lastManualPauseAtMs,
            seekStartedAtMs
        })
        : wasPlaying;
    if (!shouldResume) return;
    // seek 途中已切歌：不要插手新歌的播放狀態
    if (trackId && this.currentTrack?.id !== trackId) return;

    let resumed = false;
    try {
        if (path === 'sdk') {
            resumed = await window.spotifyWebPlayer.play();
        } else if (path === 'soloist') {
            await this.sendSoloistCommand('play');
            resumed = true;
        } else {
            const res = await fetch('/api/player/play', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'X-Session-Id': this.sessionId
                },
                body: JSON.stringify({})
            });
            resumed = res.ok;
            if (!res.ok) {
                this.log(`⚠️ seek 後 API play 保底未成功 (${res.status})，可能本來就在播放`);
            }
        }
    } catch (e) {
        this.log(`⚠️ seek 後續播保底失敗: ${e.message}`);
        return;
    }

    if (resumed && this.currentTrack && this.currentTrack.id === trackId) {
        this.currentTrack.isPlaying = true;
        this.updatePlayButtonState(true);
        this.updateProgress();
    }
}

toggleShuffle() {
    if (!this.currentTrack || !this.sessionId) return;

    if (this.shuffleDebounce) {
        clearTimeout(this.shuffleDebounce);
    }

    this.shuffleDebounce = setTimeout(() => {
        this.sendShuffleRequest();
    }, 200);
}

    async sendShuffleRequest() {
    try {
        // 立即更新按鈕狀態以提供即時反饋
        const newState = !this.shuffleState;
        this.shuffleState = newState;
        this.updateShuffleButton();

        if (this.isSoloistActive) {
            await this.sendSoloistCommand('set_shuffle', { enabled: newState });
            return;
        }

        const response = await fetch('/api/playback/shuffle', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-Session-Id': this.sessionId
            }
        });

        const data = await response.json();
        if (data.success) {
            console.log('隨機播放切換成功');
            // 減少延遲時間，更快更新狀態
            setTimeout(() => this.checkCurrentTrackWithRateLimit(), 500);
        } else {
            console.error('隨機播放切換失敗:', data.error);
            // 如果失敗，恢復原始狀態
            this.shuffleState = !newState;
            this.updateShuffleButton();
        }
    } catch (error) {
        console.error('隨機播放切換請求失敗:', error);
        // 如果失敗，恢復原始狀態
        this.shuffleState = !this.shuffleState;
        this.updateShuffleButton();
    }
}

toggleRepeat() {
    if (!this.currentTrack || !this.sessionId) return;

    if (this.repeatDebounce) {
        clearTimeout(this.repeatDebounce);
    }

    this.repeatDebounce = setTimeout(() => {
        this.sendRepeatRequest();
    }, 200);
}

    async sendRepeatRequest() {
    try {
        // 立即更新按鈕狀態以提供即時反饋
        const repeatModes = ['off', 'context', 'track'];
        const currentIndex = repeatModes.indexOf(this.repeatState);
        const nextIndex = (currentIndex + 1) % repeatModes.length;
        const newState = repeatModes[nextIndex];
        const originalState = this.repeatState;

        this.repeatState = newState;
        this.updateRepeatButton();

        if (this.isSoloistActive) {
            await this.sendSoloistCommand('set_repeat_context', { enabled: newState === 'context' });
            await this.sendSoloistCommand('set_repeat_track', { enabled: newState === 'track' });
            return;
        }

        const response = await fetch('/api/playback/repeat', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-Session-Id': this.sessionId
            }
        });

        const data = await response.json();
        if (data.success) {
            console.log('重複播放切換成功');
            // 減少延遲時間，更快更新狀態
            setTimeout(() => this.checkCurrentTrackWithRateLimit(), 500);
        } else {
            console.error('重複播放切換失敗:', data.error);
            // 如果失敗，恢復原始狀態
            this.repeatState = originalState;
            this.updateRepeatButton();
        }
    } catch (error) {
        console.error('重複播放切換請求失敗:', error);
        // 如果失敗，恢復原始狀態
        const repeatModes = ['off', 'context', 'track'];
        const currentIndex = repeatModes.indexOf(this.repeatState);
        const prevIndex = currentIndex === 0 ? repeatModes.length - 1 : currentIndex - 1;
        this.repeatState = repeatModes[prevIndex];
        this.updateRepeatButton();
    }
}

toggleLikedSongs() {
    if (!this.currentTrack || !this.sessionId) return;

    if (this.likedSongsDebounce) {
        clearTimeout(this.likedSongsDebounce);
    }

    this.likedSongsDebounce = setTimeout(() => {
        this.sendToggleLikedRequest();
    }, 200);
}

    async sendToggleLikedRequest() {
    try {
        // 首先檢查當前狀態
        const checkResponse = await fetch(`/api/library/check/${this.currentTrack.id}`, {
            headers: { 'X-Session-Id': this.sessionId }
        });

        if (!checkResponse.ok) {
            throw new Error('無法檢查歌曲狀態');
        }

        const checkData = await checkResponse.json();
        const isCurrentlyLiked = checkData.isLiked;

        // 根據當前狀態決定操作
        const endpoint = isCurrentlyLiked ? '/api/library/remove' : '/api/library/add';
        const method = 'POST'; // 兩個 API 都使用 POST 方法
        const action = isCurrentlyLiked ? '移除' : '添加';

        // 立即更新 UI 以提供即時反饋
        this.updateLikeButtonState(!isCurrentlyLiked);

        const response = await fetch(endpoint, {
            method: method,
            headers: {
                'Content-Type': 'application/json',
                'X-Session-Id': this.sessionId
            },
            body: JSON.stringify({ trackId: this.currentTrack.id })
        });

        const data = await response.json();
        if (data.success) {
            const message = isCurrentlyLiked ? '💔 已從喜歡的歌曲移除' : '❤️ 已添加到喜歡的歌曲';
            console.log(`${action}喜歡的歌曲成功`);
            this.showSuccessMessage(message);

            // 確認最終狀態
            setTimeout(() => {
                this.checkIfTrackIsLiked();
            }, 500);
        } else {
            console.error(`${action}喜歡的歌曲失敗:`, data.error);
            this.showErrorMessage(`${action}失敗: ` + (data.error || '未知錯誤'));

            // 恢復原始狀態
            this.updateLikeButtonState(isCurrentlyLiked);
        }
    } catch (error) {
        console.error('切換喜歡狀態請求失敗:', error);
        this.showErrorMessage('網絡錯誤，請重試');

        // 重新檢查狀態以確保 UI 正確
        setTimeout(() => {
            this.checkIfTrackIsLiked();
        }, 1000);
    }
}

// 保留舊方法以向後兼容
addToLikedSongs() {
    this.toggleLikedSongs();
}

// 更新下一首預覽（使用已獲取的數據）
updateNextTrackPreview() {
    if (!this.nextTrackName) return;

    if (this.currentTrack?.nextTrack) {
        this.nextTrackName.textContent = `${this.currentTrack.nextTrack.artist} - ${this.currentTrack.nextTrack.name}`;
    } else {
        this.nextTrackName.textContent = '無下一首';
    }
}

    // 保留原方法作為備用（如果需要單獨獲取）
    async loadNextTrackPreview() {
    // 如果已經有數據，直接使用
    if (this.currentTrack?.nextTrack) {
        this.updateNextTrackPreview();
        return;
    }

    try {
        const headers = {};
        if (this.sessionId) {
            headers['X-Session-Id'] = this.sessionId;
        }

        const response = await fetch('/api/player/queue', { headers });
        if (response.ok) {
            const data = await response.json();
            if (data.nextTrack) {
                this.nextTrackName.textContent = `${data.nextTrack.artist} - ${data.nextTrack.name}`;
            } else {
                this.nextTrackName.textContent = '無下一首';
            }
        } else {
            this.nextTrackName.textContent = '無下一首';
        }
    } catch (error) {
        console.error('載入下一首預覽失敗:', error);
        this.nextTrackName.textContent = '無下一首';
    }
}

// 安全的歌詞載入方法 - 防止重複調用
safeLyricsLoad() {
    this.log(`🧬 調用 safeLyricsLoad, isLoadingLyrics: ${this.isLoadingLyrics}, hasTimeout: ${!!this.lyricsLoadTimeout}`);

    // 清除之前的載入請求
    if (this.lyricsLoadTimeout) {
        clearTimeout(this.lyricsLoadTimeout);
        this.log('🔄 清除之前的延遲歌詞載入請求');
    }

    // 如果已經在載入中，直接返回
    if (this.isLoadingLyrics) {
        this.log('⏳ 歌詞載入中，忽略新的載入請求');
        return;
    }

    // 檢查是否最近剛請求過 (縮短到 2 秒，且只在 trackKey 相同時)
    const trackKey = this.currentTrack ? `${this.currentTrack.id}-${this.currentTrack.name}-${this.currentTrack.artist}` : null;

    // 如果之前已確認此歌曲無歌詞，跳過
    if (trackKey && this.lyricsSearchFailedFor.has(trackKey)) {
        this.log(`🚫 之前已確認此歌曲無歌詞，跳過請求: ${trackKey}`);
        return;
    }

    if (this.lastLyricsRequest &&
        this.lastLyricsRequest.trackKey === trackKey &&
        Date.now() - this.lastLyricsRequest.time < 2000) {
        this.log('⏳ 最近 2 秒內剛請求過此歌曲，跳過重複請求');
        return;
    }

    // 如果是新歌曲 (this.currentLyricsTrackId 為空)，我們應該降低延遲
    const isNewForLyrics = this.currentLyricsTrackId !== (this.currentTrack ? this.currentTrack.id : null);
    const delay = isNewForLyrics ? 300 : 800;

    this.log(`⏰ 安排在 ${delay}ms 後載入歌詞 (是否為新歌: ${isNewForLyrics})`);
    this.lyricsLoadTimeout = setTimeout(() => {
        if (this.currentTrack && !this.isLoadingLyrics) {
            this.log('🚀 執行延遲的歌詞載入');
            this.loadLyrics();
        } else {
            this.log('⏸️ 跳過歌詞載入：歌曲可能已切換或正在載入中');
        }
        this.lyricsLoadTimeout = null;
    }, delay);
}

showNextTrackPreview() {
    if (this.nextTrackPreview && this.nextTrackName.textContent !== '無下一首') {
        this.nextTrackPreview.style.display = 'block';

        if (this.nextTrackPreviewTimeout) {
            clearTimeout(this.nextTrackPreviewTimeout);
        }

        this.nextTrackPreviewTimeout = setTimeout(() => {
            this.nextTrackPreview.style.display = 'none';
        }, 5000);
    }
}

extractColorsAndUpdateBackground(imageUrl) {
    this.fetchImageThroughProxy(imageUrl)
        .then(colors => {
            if (colors && colors.length > 0) {
                this.updateDynamicBackground(colors);
                console.log('✅ 成功提取專輯封面顏色:', colors);


            } else {
                this.useDefaultBackground();
            }
        })
        .catch(error => {
            console.error('❌ 顏色提取失敗:', error);
            this.useDefaultBackground();
        });
}

    async fetchImageThroughProxy(imageUrl) {
    try {
        const response = await fetch('/api/extract-colors', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-Session-Id': this.sessionId
            },
            body: JSON.stringify({ imageUrl })
        });

        if (response.ok) {
            const data = await response.json();
            return data.colors;
        } else {
            throw new Error('代理請求失敗');
        }
    } catch (error) {
        console.error('代理顏色提取失敗:', error);
        return this.extractColorsDirectly(imageUrl);
    }
}

extractColorsDirectly(imageUrl) {
    return new Promise((resolve, reject) => {
        const img = new Image();

        img.onload = () => {
            try {
                const canvas = document.createElement('canvas');
                const ctx = canvas.getContext('2d');

                canvas.width = 100;
                canvas.height = 100;
                ctx.drawImage(img, 0, 0, 100, 100);

                const imageData = ctx.getImageData(0, 0, 100, 100);
                const colors = this.extractDominantColors(imageData.data);

                resolve(colors);
            } catch (error) {
                reject(error);
            }
        };

        img.onerror = () => {
            reject(new Error('圖片載入失敗'));
        };

        img.crossOrigin = 'anonymous';
        img.src = imageUrl;
    });
}

extractDominantColors(imageData) {
    const colorMap = new Map();

    for (let i = 0; i < imageData.length; i += 16) {
        const r = imageData[i];
        const g = imageData[i + 1];
        const b = imageData[i + 2];
        const a = imageData[i + 3];

        if (a < 128) continue;

        const quantizedR = Math.floor(r / 32) * 32;
        const quantizedG = Math.floor(g / 32) * 32;
        const quantizedB = Math.floor(b / 32) * 32;

        const colorKey = `${quantizedR},${quantizedG},${quantizedB}`;
        colorMap.set(colorKey, (colorMap.get(colorKey) || 0) + 1);
    }

    const sortedColors = Array.from(colorMap.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([color]) => {
            const [r, g, b] = color.split(',').map(Number);
            return { r, g, b };
        });

    while (sortedColors.length < 3) {
        sortedColors.push({ r: 102, g: 126, b: 234 });
    }

    return sortedColors;
}

updateDynamicBackground(colors) {
    const body = document.body;

    if (this.currentTrack && this.currentTrack.image) {
        let bgContainer = document.getElementById('album-bg-container');
        if (!bgContainer) {
            bgContainer = document.createElement('div');
            bgContainer.id = 'album-bg-container';
            bgContainer.style.cssText = `
                    position: fixed;
                    top: 0;
                    left: 0;
                    width: 100%;
                    height: 100%;
                    z-index: -1;
                    transition: opacity 1s ease;
                `;
            document.body.appendChild(bgContainer);
        }

        bgContainer.style.backgroundImage = `url(${window.coverProxyUrl(this.currentTrack.image)})`;
        // 確保背景容器在設置背景後保持可見
        bgContainer.style.display = 'block';
        bgContainer.style.visibility = 'visible';
        this.log(`🖼️ 已設置專輯背景圖片: ${this.currentTrack.image}`);
        bgContainer.style.backgroundSize = 'cover';
        bgContainer.style.backgroundPosition = 'center';
        bgContainer.style.backgroundRepeat = 'no-repeat';
        bgContainer.style.filter = 'blur(30px) brightness(0.3)';
        bgContainer.style.transform = 'scale(1.1)';
        bgContainer.style.opacity = '1';

        body.style.backgroundImage = 'none';
        body.style.backgroundColor = '#000000';
    } else {
        const bgContainer = document.getElementById('album-bg-container');
        if (bgContainer) {
            bgContainer.style.opacity = '0';
            setTimeout(() => {
                if (bgContainer.parentNode) {
                    bgContainer.parentNode.removeChild(bgContainer);
                }
            }, 1000);
        }

        const color1 = `rgb(${colors[0].r}, ${colors[0].g}, ${colors[0].b})`;
        const color2 = `rgb(${colors[1].r}, ${colors[1].g}, ${colors[1].b})`;
        const color3 = `rgb(${colors[2].r}, ${colors[2].g}, ${colors[2].b})`;

        const backgroundStyle = `
                radial-gradient(circle at 20% 80%, ${color1} 0%, transparent 50%),
                radial-gradient(circle at 80% 20%, ${color2} 0%, transparent 50%),
                radial-gradient(circle at 40% 40%, ${color3} 0%, transparent 50%)
            `;

        body.style.backgroundImage = backgroundStyle;
        body.style.backgroundSize = '120% 120%';
        body.style.backgroundPosition = 'center';
        body.style.backgroundAttachment = 'fixed';
        body.style.backgroundColor = '#000000';
    }

    const color1 = `rgb(${colors[0].r}, ${colors[0].g}, ${colors[0].b})`;
    const color2 = `rgb(${colors[1].r}, ${colors[1].g}, ${colors[1].b})`;
    const color3 = `rgb(${colors[2].r}, ${colors[2].g}, ${colors[2].b})`;

    document.documentElement.style.setProperty('--album-color-1', color1);
    document.documentElement.style.setProperty('--album-color-2', color2);
    document.documentElement.style.setProperty('--album-color-3', color3);

    this.animateBackgroundPosition();
}

useDefaultBackground() {
    const defaultColors = [
        'rgb(102, 126, 234)',
        'rgb(118, 75, 162)',
        'rgb(240, 147, 251)'
    ];

    const backgroundStyle = `
            radial-gradient(circle at 20% 80%, ${defaultColors[0]} 0%, transparent 50%),
            radial-gradient(circle at 80% 20%, ${defaultColors[1]} 0%, transparent 50%),
            radial-gradient(circle at 40% 40%, ${defaultColors[2]} 0%, transparent 50%)
        `;

    document.body.style.backgroundImage = backgroundStyle;
}

animateBackgroundPosition() {
    let angle = 0;

    const animate = () => {
        angle += 0.5;
        const x1 = 20 + Math.sin(angle * 0.01) * 10;
        const y1 = 80 + Math.cos(angle * 0.01) * 10;
        const x2 = 80 + Math.sin(angle * 0.015) * 15;
        const y2 = 20 + Math.cos(angle * 0.015) * 15;
        const x3 = 40 + Math.sin(angle * 0.008) * 8;
        const y3 = 40 + Math.cos(angle * 0.008) * 8;

        document.documentElement.style.setProperty('--bg-x1', `${x1}%`);
        document.documentElement.style.setProperty('--bg-y1', `${y1}%`);
        document.documentElement.style.setProperty('--bg-x2', `${x2}%`);
        document.documentElement.style.setProperty('--bg-y2', `${y2}%`);
        document.documentElement.style.setProperty('--bg-x3', `${x3}%`);
        document.documentElement.style.setProperty('--bg-y3', `${y3}%`);

        if (this.currentTrack && this.currentTrack.isPlaying) {
            requestAnimationFrame(animate);
        }
    };

    if (this.currentTrack && this.currentTrack.isPlaying) {
        animate();
    }
}

    async showPlaylistModal() {
    this.playlistModal.style.display = 'flex';
    this.playlistContent.innerHTML = '<div class="loading">載入中...</div>';

    // 永遠從 API 獲取最新隊列，不使用快取
    try {
        const headers = {};
        if (this.sessionId) {
            headers['X-Session-Id'] = this.sessionId;
        }

        const response = await fetch('/api/player/queue', { headers });

        if (response.status === 401) {
            this.log('🔑 Queue API遇到401，直接觸發自動登入');
            await this.handle401Error();
            return;
        }

        if (response.ok) {
            const data = await response.json();

            // 🚨 立即調試：檢查API回應數據
            console.log('🔥 API回應原始數據:', data);
            console.log('🔥 Queue數據檢查:', {
                hasQueue: !!data.queue,
                queueLength: data.queue?.length,
                queueType: typeof data.queue,
                isArray: Array.isArray(data.queue),
                firstTrack: data.queue?.[0]
            });

            if (data.queue && data.queue.length > 0) {
                this.displayPlaylist(data.queue);
            } else {
                this.playlistContent.innerHTML = '<div class="loading">播放清單為空</div>';
            }
        } else {
            const errorData = await response.json().catch(() => ({}));
            console.error('載入播放清單失敗:', response.status, errorData);
            this.playlistContent.innerHTML = `<div class="loading">無法載入播放清單 (${response.status})</div>`;
        }
    } catch (error) {
        console.error('載入播放清單失敗:', error);
        this.playlistContent.innerHTML = '<div class="loading">網絡錯誤，請重試</div>';
    }
}

// 執行靜默 Session 檢查（降低頻率，不顯示動畫）
// ==================== 音樂搜尋功能 ====================
showMusicSearchModal() {
    const modal = document.getElementById('music-search-modal');
    modal.style.display = 'flex';
    const input = document.getElementById('music-search-input');
    input.value = '';
    input.focus();

    // 綁定搜尋按鈕
    const searchBtn = document.getElementById('do-music-search-btn');
    searchBtn.onclick = () => this._performMusicSearch();

    // 綁定 Enter 鍵
    input.onkeydown = (e) => {
        if (e.key === 'Enter') this._performMusicSearch();
    };

    // 綁定 Tab 切換
    document.querySelectorAll('.search-tab').forEach(tab => {
        tab.onclick = () => {
            document.querySelectorAll('.search-tab').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            if (input.value.trim()) this._performMusicSearch();
        };
    });
}

    async _performMusicSearch() {
    const input = document.getElementById('music-search-input');
    const query = input.value.trim();
    if (!query) return;

    const loading = document.getElementById('music-search-loading');
    const results = document.getElementById('music-search-results');
    const container = document.getElementById('music-results-container');

    loading.style.display = 'flex';
    results.style.display = 'none';

    const activeTab = document.querySelector('.search-tab.active');
    const searchType = activeTab?.dataset.type || 'track';

    try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}&type=${searchType}&limit=20`, {
            headers: { 'X-Session-Id': this.sessionId }
        });

        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();

        loading.style.display = 'none';
        results.style.display = 'block';

        if (searchType === 'track') {
            this._renderSearchTracks(container, data.tracks?.items || []);
        } else if (searchType === 'playlist') {
            this._renderSearchPlaylists(container, data.playlists?.items || []);
        } else if (searchType === 'album') {
            this._renderSearchAlbums(container, data.albums?.items || []);
        } else if (searchType === 'artist') {
            this._renderSearchArtists(container, data.artists?.items || []);
        }
    } catch (e) {
        loading.style.display = 'none';
        container.innerHTML = `<div style="padding: 16px; color: var(--text-secondary);">搜尋失敗: ${e.message}</div>`;
        results.style.display = 'block';
    }
}

_renderSearchTracks(container, tracks) {
    if (!tracks.length) {
        container.innerHTML = '<div style="padding: 16px; color: var(--text-secondary);">沒有找到歌曲</div>';
        return;
    }
    container.innerHTML = tracks.map(t => {
        const artists = t.artists?.map(a => a.name).join(', ') || '';
        const img = t.album?.images?.[2]?.url || t.album?.images?.[0]?.url || '';
        return `
            <div class="search-result-item" data-uri="spotify:track:${t.id}" data-track='${JSON.stringify({ id: t.id, name: t.name, artists: t.artists, album: t.album, duration_ms: t.duration_ms }).replace(/'/g, "&#39;")}'>
                ${img ? `<img src="${img}" alt="">` : '<div style="width:48px;height:48px;background:#333;border-radius:4px;display:flex;align-items:center;justify-content:center;">🎵</div>'}
                <div class="search-result-info">
                    <div class="search-result-title">${this.escapeHtml(t.name)}</div>
                    <div class="search-result-subtitle">${this.escapeHtml(artists)} · ${this.escapeHtml(t.album?.name || '')}</div>
                </div>
                <button class="search-result-play" title="播放">▶</button>
            </div>`;
    }).join('');

    container.querySelectorAll('.search-result-item').forEach(item => {
        item.addEventListener('click', () => {
            const uri = item.dataset.uri;
            this._playSearchItem(uri, 'track');
        });
    });
}

_renderSearchPlaylists(container, playlists) {
    if (!playlists.length) {
        container.innerHTML = '<div style="padding: 16px; color: var(--text-secondary);">沒有找到播放清單</div>';
        return;
    }
    container.innerHTML = playlists.filter(p => p).map(p => {
        const img = p.images?.[0]?.url || '';
        return `
            <div class="search-result-item" data-uri="spotify:playlist:${p.id}" data-name="${this.escapeHtml(p.name)}">
                ${img ? `<img src="${img}" alt="">` : '<div style="width:48px;height:48px;background:#333;border-radius:4px;display:flex;align-items:center;justify-content:center;">📋</div>'}
                <div class="search-result-info">
                    <div class="search-result-title">${this.escapeHtml(p.name)}</div>
                    <div class="search-result-subtitle">${p.tracks?.total || 0} 首 · by ${this.escapeHtml(p.owner?.display_name || '')}</div>
                </div>
                <button class="search-result-play" title="播放">▶</button>
            </div>`;
    }).join('');

    container.querySelectorAll('.search-result-item').forEach(item => {
        item.addEventListener('click', () => {
            const uri = item.dataset.uri;
            this._playSearchItem(uri, 'playlist');
        });
    });
}

_renderSearchAlbums(container, albums) {
    if (!albums.length) {
        container.innerHTML = '<div style="padding: 16px; color: var(--text-secondary);">沒有找到專輯</div>';
        return;
    }
    container.innerHTML = albums.filter(a => a).map(a => {
        const img = a.images?.[0]?.url || '';
        const artists = a.artists?.map(ar => ar.name).join(', ') || '';
        return `
            <div class="search-result-item" data-uri="spotify:album:${a.id}">
                ${img ? `<img src="${img}" alt="">` : '<div style="width:48px;height:48px;background:#333;border-radius:4px;display:flex;align-items:center;justify-content:center;">💿</div>'}
                <div class="search-result-info">
                    <div class="search-result-title">${this.escapeHtml(a.name)}</div>
                    <div class="search-result-subtitle">${this.escapeHtml(artists)} · ${a.total_tracks || 0} 首</div>
                </div>
                <button class="search-result-play" title="播放">▶</button>
            </div>`;
    }).join('');

    container.querySelectorAll('.search-result-item').forEach(item => {
        item.addEventListener('click', () => {
            const uri = item.dataset.uri;
            this._playSearchItem(uri, 'album');
        });
    });
}

_renderSearchArtists(container, artists) {
    if (!artists.length) {
        container.innerHTML = '<div style="padding: 16px; color: var(--text-secondary);">沒有找到藝人</div>';
        return;
    }
    container.innerHTML = artists.filter(a => a).map(a => {
        const img = a.images?.[0]?.url || '';
        return `
            <div class="search-result-item" data-uri="spotify:artist:${a.id}">
                ${img ? `<img src="${img}" alt="" style="border-radius:50%;">` : '<div style="width:48px;height:48px;background:#333;border-radius:50%;display:flex;align-items:center;justify-content:center;">🎤</div>'}
                <div class="search-result-info">
                    <div class="search-result-title">${this.escapeHtml(a.name)}</div>
                    <div class="search-result-subtitle">藝人 · ${a.followers?.total?.toLocaleString() || 0} 位粉絲</div>
                </div>
                <button class="search-result-play" title="播放">▶</button>
            </div>`;
    }).join('');

    container.querySelectorAll('.search-result-item').forEach(item => {
        item.addEventListener('click', () => {
            const uri = item.dataset.uri;
            this._playSearchItem(uri, 'artist');
        });
    });
}

    async _playSearchItem(contextUri, type) {
    if (!this.isPremium) {
        this.showPremiumRequiredMessage('播放功能需要 Spotify Premium');
        return;
    }

    // 構建請求體：若是單曲使用 uris 陣列，避免 Spotify API 報 400 Bad Request
    const isTrack = type === 'track' || (typeof contextUri === 'string' && contextUri.startsWith('spotify:track:'));
    const body = isTrack ? { uris: [contextUri] } : { context_uri: contextUri };

    // 只有當 Web Player 是當前活躍設備時才指定 device_id
    if (this.isWebPlayerActive && this.webPlayerDeviceId &&
        this.currentTrack?.device?.id === this.webPlayerDeviceId) {
        body.device_id = this.webPlayerDeviceId;
    }

    try {
        const res = await fetch('/api/player/play', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', 'X-Session-Id': this.sessionId },
            body: JSON.stringify(body)
        });

        const data = await res.json().catch(() => ({}));

        if (res.ok) {
            const searchModal = document.getElementById('music-search-modal');
            if (searchModal) searchModal.style.display = 'none';
            this.showSuccessMessage('🎵 開始播放');
            setTimeout(() => this.checkCurrentTrackWithRateLimit(), 1500);
        } else if (res.status === 400 && data.details?.includes('Device not found')) {
            // Web Player 設備不在線，嘗試轉移後再播放
            this.log('⚠️ 設備不在線，嘗試轉移播放...');
            if (this.isWebPlayerActive && this.webPlayerDeviceId) {
                await fetch('/api/web-player/transfer', {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json', 'X-Session-Id': this.sessionId },
                    body: JSON.stringify({ device_id: this.webPlayerDeviceId, play: true })
                });
                // 轉移後再嘗試播放
                await fetch('/api/player/play', {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json', 'X-Session-Id': this.sessionId },
                    body: JSON.stringify(body)
                });
                const searchModal = document.getElementById('music-search-modal');
                if (searchModal) searchModal.style.display = 'none';
                this.showSuccessMessage('🎵 已轉移到網頁播放器');
                setTimeout(() => this.checkCurrentTrackWithRateLimit(), 1500);
            } else {
                this.showErrorMessage('沒有可用的播放設備，請先在 Spotify 中開始播放');
            }
        } else {
            this.showErrorMessage(data.error || data.details || `播放失敗 (${res.status})`);
        }
    } catch (e) {
        this.showErrorMessage('播放失敗');
    }
}

    // ==================== 瀏覽播放清單功能 ====================
    async showBrowsePlaylistsModal() {
    const content = document.getElementById('playlist-content');
    content.innerHTML = '<div class="loading">載入播放清單中...</div>';

    try {
        const res = await fetch('/api/playlists', {
            headers: { 'X-Session-Id': this.sessionId }
        });

        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        const playlists = data.playlists || [];

        if (!playlists.length) {
            content.innerHTML = '<div class="loading">沒有找到播放清單</div>';
            return;
        }

        content.innerHTML = playlists.map(p => `
                <div class="playlist-browse-item" data-playlist-id="${p.id}">
                    ${p.image ? `<img src="${p.image}" alt="">` : '<div style="width:48px;height:48px;background:#333;border-radius:4px;display:flex;align-items:center;justify-content:center;">📋</div>'}
                    <div class="playlist-browse-info">
                        <div class="playlist-browse-name">${this.escapeHtml(p.name)}</div>
                        <div class="playlist-browse-meta">${p.tracks} 首歌曲</div>
                    </div>
                    <button class="playlist-browse-play" title="播放此播放清單">▶</button>
                </div>
            `).join('');

        content.querySelectorAll('.playlist-browse-item').forEach(item => {
            item.addEventListener('click', () => {
                const playlistId = item.dataset.playlistId;
                this._playPlaylistContext(playlistId);
            });
        });
    } catch (e) {
        content.innerHTML = `<div class="loading">載入失敗: ${e.message}</div>`;
    }
}

    async _playPlaylistContext(playlistId) {
    if (!this.isPremium) {
        this.showPremiumRequiredMessage('播放功能需要 Spotify Premium');
        return;
    }

    const contextUri = `spotify:playlist:${playlistId}`;
    const body = { context_uri: contextUri };

    if (this.isWebPlayerActive && this.webPlayerDeviceId &&
        this.currentTrack?.device?.id === this.webPlayerDeviceId) {
        body.device_id = this.webPlayerDeviceId;
    }

    try {
        const res = await fetch('/api/player/play', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', 'X-Session-Id': this.sessionId },
            body: JSON.stringify(body)
        });

        if (res.ok) {
            this.playlistModal.style.display = 'none';
            this.showSuccessMessage('🎵 開始播放播放清單');
            setTimeout(() => this.checkCurrentTrackWithRateLimit(), 1500);
        } else {
            const err = await res.json().catch(() => ({}));
            this.showErrorMessage(err.error || err.details || '播放播放清單失敗');
        }
    } catch (e) {
        this.showErrorMessage('播放播放清單失敗');
    }
}

    async performQuietSessionCheck() {
    if (!this.sessionId) {
        this.log('⚠️ 沒有 sessionId，跳過靜默檢查');
        return;
    }

    try {
        // 靜默檢查，不顯示任何UI變化
        const authResponse = await fetch('/api/auth-status', {
            headers: { 'X-Session-Id': this.sessionId }
        });

        const authData = await authResponse.json();

        if (authData.authenticated) {
            this.log('✅ 靜默檢查 - Session 有效');
            // 更新 sessionId（如果有變化）
            if (authData.sessionId && authData.sessionId !== this.sessionId) {
                this.sessionId = authData.sessionId;
                localStorage.setItem('spotify_session_id', this.sessionId);
                this.log(`🔄 Session ID 已靜默更新: ${this.sessionId.substring(0, 8)}...`);
                if (this.authChannel) {
                    this.authChannel.postMessage({ type: 'session-update', sessionId: this.sessionId });
                }
            }
        } else {
            this.log('❌ 靜默檢查 - Session 已失效');
            // 只記錄，不強制重新登入
        }
    } catch (error) {
        this.log(`❌ 靜默檢查失敗: ${error.message}`);
    }
}

displayPlaylist(tracks) {
    if (!tracks || tracks.length === 0) {
        this.playlistContent.innerHTML = '<div class="loading">播放清單為空</div>';
        return;
    }

    // 如果有 context（歌單/專輯），添加「播放整個歌單」按鈕
    let contextHtml = '';
    if (this.currentTrack?.context?.uri) {
        const ctxName = this.currentTrack.context.name || this.currentTrack.context.type;
        contextHtml = `<button class="playlist-play-all-btn" data-context-uri="${this.currentTrack.context.uri}">▶ 播放「${this.escapeHtml(ctxName)}」</button>`;
    }

    const playlistHTML = tracks.map((track, index) => {
        const artistNames = track.artists?.map(a => a.name).join(', ') || '';
        const imageUrl = track.image || track.album?.images?.[0]?.url || null;


        return `
        <div class="playlist-item ${track.id === this.currentTrack?.id ? 'current' : ''}" data-track-id="${track.id}" data-index="${index}">
            ${imageUrl ?
                `<img src="${window.coverProxyUrl(imageUrl)}" alt="${track.name}"
                      style="width: 48px; height: 48px; object-fit: cover; border-radius: 4px; margin-right: 12px;"
                      onerror="this.style.display='none'; this.nextElementSibling.style.marginLeft='0';">`
                :
                `<div style="width: 48px; height: 48px; background: linear-gradient(135deg, #333, #555); 
                           border-radius: 4px; margin-right: 12px; display: flex; align-items: center; 
                           justify-content: center; color: #999; font-size: 20px;">🎵</div>`
            }
            <div class="playlist-item-info">
                <div class="playlist-item-title">${this.escapeHtml(track.name || '')}</div>
                <div class="playlist-item-artist">${this.escapeHtml(artistNames)}</div>
            </div>
        </div>`;
    }).join('');

    this.playlistContent.innerHTML = contextHtml + playlistHTML;

    // 「播放整個歌單」按鈕
    this.playlistContent.querySelector('.playlist-play-all-btn')?.addEventListener('click', (e) => {
        const contextUri = e.currentTarget.dataset.contextUri;
        if (contextUri) {
            this._playPlaylistContextUri(contextUri);
        }
    });

    // 點擊單首歌曲：從 context 中該位置開始播放，保留播放清單
    this.playlistContent.querySelectorAll('.playlist-item').forEach(item => {
        item.addEventListener('click', () => {
            const trackId = item.dataset.trackId;
            if (trackId && trackId !== 'undefined') {
                const contextUri = this.currentTrack?.context?.uri;
                if (contextUri) {
                    // 有 context：從 context 中該歌曲位置開始播放
                    this._playFromContext(contextUri, `spotify:track:${trackId}`);
                } else {
                    // 無 context：退回到播放單曲
                    this.playTrack(trackId);
                }
            } else {
                this.showErrorMessage('無法播放此歌曲：歌曲ID無效');
            }
        });
    });
}

    async _playPlaylistContextUri(contextUri, startIndex) {
    if (!this.isPremium) {
        this.showPremiumRequiredMessage('播放功能需要 Spotify Premium');
        return;
    }

    const body = { context_uri: contextUri };
    if (typeof startIndex === 'number' && startIndex >= 0) {
        body.offset = { position: startIndex };
    }

    // 只有當 Web Player 是當前活躍設備時才指定 device_id
    if (this.isWebPlayerActive && this.webPlayerDeviceId &&
        this.currentTrack?.device?.id === this.webPlayerDeviceId) {
        body.device_id = this.webPlayerDeviceId;
    }

    try {
        const res = await fetch('/api/player/play', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', 'X-Session-Id': this.sessionId },
            body: JSON.stringify(body)
        });
        if (res.ok) {
            this.playlistModal.style.display = 'none';
            this.showSuccessMessage('🎵 開始播放');
            setTimeout(() => this.checkCurrentTrackWithRateLimit(), 1500);
        } else {
            const err = await res.json().catch(() => ({}));
            this.showErrorMessage(err.error || '播放失敗');
        }
    } catch (e) {
        this.showErrorMessage('播放失敗');
    }
}

    async _playFromContext(contextUri, trackUri) {
    if (!this.isPremium) {
        this.showPremiumRequiredMessage('播放功能需要 Spotify Premium');
        return;
    }

    const body = {
        context_uri: contextUri,
        offset: { uri: trackUri }
    };

    if (this.isWebPlayerActive && this.webPlayerDeviceId &&
        this.currentTrack?.device?.id === this.webPlayerDeviceId) {
        body.device_id = this.webPlayerDeviceId;
    }

    try {
        const res = await fetch('/api/player/play', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', 'X-Session-Id': this.sessionId },
            body: JSON.stringify(body)
        });
        if (res.ok) {
            this.playlistModal.style.display = 'none';
            this.showSuccessMessage('🎵 開始播放');
            setTimeout(() => this.checkCurrentTrackWithRateLimit(), 1500);
        } else {
            const err = await res.json().catch(() => ({}));
            // 如果 context 播放失敗，退回到單曲播放
            if (err.error) {
                const trackId = trackUri.replace('spotify:track:', '');
                this.playTrack(trackId);
            }
        }
    } catch (e) {
        const trackId = trackUri.replace('spotify:track:', '');
        this.playTrack(trackId);
    }
}

    async sendSoloistCommand(command, fields = {}) {
        const response = await fetch(`${this.apiBase}/api/soloist/command`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-Session-Id': this.sessionId },
            body: JSON.stringify({ command, ...fields })
        });
        if (!response.ok) {
            const error = await response.json().catch(() => ({}));
            throw new Error(error.error || 'Soloist command failed');
        }
        return response.json();
    }

    async startSoloistFromPage() {
        const nameInput = document.getElementById('soloist-device-name');
        const keyInput = document.getElementById('soloist-api-key');
        const submitButton = document.getElementById('soloist-launch-submit');
        const deviceName = nameInput?.value.trim() || '';
        const apiKey = keyInput?.value.trim() || '';
        if (!deviceName || !apiKey) {
            this.showErrorMessage('請輸入 Soloist 裝置名稱和 API key');
            return;
        }

        if (submitButton) submitButton.disabled = true;
        try {
            const response = await fetch(`${this.apiBase}/api/soloist/start`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'X-Session-Id': this.sessionId },
                body: JSON.stringify({ deviceName, apiKey })
            });
            const result = await response.json().catch(() => ({}));
            if (!response.ok) throw new Error(result.error || '無法啟動 Soloist');
            const form = document.getElementById('soloist-launch-form');
            if (form) form.hidden = true;
            this.showSuccessMessage('Soloist 已啟動。請在 Spotify App 配對裝置，再按「連接本機 Soloist」。');
        } catch (error) {
            this.showErrorMessage(error.message);
        } finally {
            if (keyInput) keyInput.value = '';
            if (submitButton) submitButton.disabled = false;
        }
    }

    async toggleSoloistConnection() {
        const button = document.getElementById('soloist-connect-btn');
        try {
            if (this.isSoloistActive) {
                await this.sendSoloistCommand('deactivate');
                this.isSoloistActive = false;
                clearInterval(this.soloistPollTimer);
                this.soloistPollTimer = null;
                if (button) button.textContent = '連接本機 Soloist';
                this.showSuccessMessage('已停止從 Soloist 同步');
                return;
            }

            const response = await fetch(`${this.apiBase}/api/soloist/state`, {
                headers: { 'X-Session-Id': this.sessionId }
            });
            const data = await response.json();
            if (!response.ok) throw new Error(data.error || '請先登入 Spotify');
            if (!data.connected || !data.auth?.logged_in) {
                throw new Error('找不到已配對的 Soloist。請用 --ws 127.0.0.1:0 啟動，並從 Spotify App 配對。');
            }

            await this.sendSoloistCommand('activate');
            this.soloistDeviceName = data.auth.device_name || 'Spotify Soloist';
            this.isSoloistActive = true;
            if (button) button.textContent = '停止 Soloist 同步';
            await this.refreshSoloistState(data);
            this.soloistPollTimer = setInterval(() => this.refreshSoloistState(), 1200);
            this.devicesModal.style.display = 'none';
            this.showSuccessMessage('已連接 Spotify Soloist');
        } catch (error) {
            this.showErrorMessage(error.message);
        }
    }

    async refreshSoloistState(initial = null) {
        if (!this.isSoloistActive && !initial) return;
        try {
            const data = initial || await fetch(`${this.apiBase}/api/soloist/state`, {
                headers: { 'X-Session-Id': this.sessionId }
            }).then(response => response.json());
            if (!data.connected || !data.state?.item) return;
            const state = data.state;
            const item = state.item;
            const details = item.decorations || {};
            const albumEntity = details.parent?.entity?.decorations || {};
            const uri = item.uri || '';
            const track = {
                id: uri.split(':').pop(),
                uri,
                name: details.identity?.name || '未知歌曲',
                artist: (details.creators || []).map(creator => creator.entity?.decorations?.identity?.name).filter(Boolean).join(', '),
                album: details.parent?.entity?.decorations?.identity?.name || '',
                image: (details.visual_identity?.cover || albumEntity.visual_identity?.cover || []).find(cover => cover?.url)?.url || '',
                images: (details.visual_identity?.cover || albumEntity.visual_identity?.cover || []).map(cover => ({ url: cover.url })),
                duration: details.playback?.duration_ms || 0,
                progress: state.position?.position_ms || 0,
                isPlaying: state.status === 'playing' || state.status === 'buffering',
                device: { name: data.auth?.device_name || 'Spotify Soloist' },
                is_premium: this.isPremium,
                _soloist: true
            };
            if (state.options) {
                this.shuffleState = Boolean(state.options.shuffle);
                this.repeatState = state.options.repeat || 'off';
                this.updateShuffleButton();
                this.updateRepeatButton();
            }
            if (Number.isFinite(state.volume)) {
                if (this.volumeSlider) this.volumeSlider.value = state.volume;
                if (this.volumeValue) this.volumeValue.textContent = `${state.volume}%`;
            }
            if (track.id) this.processTrackData(track);
        } catch (error) {
            this.log(`Soloist 狀態同步失敗: ${error.message}`);
        }
    }

    async showDevicesModal() {
    this.devicesModal.style.display = 'flex';
    const soloistButton = document.getElementById('soloist-connect-btn');
    if (soloistButton) soloistButton.textContent = this.isSoloistActive ? '停止 Soloist 同步' : '連接本機 Soloist';
    this.devicesContent.innerHTML = '<div class="loading">載入中...</div>';

    try {
        const headers = {};
        if (this.sessionId) {
            headers['X-Session-Id'] = this.sessionId;
        }

        const response = await fetch('/api/devices', { headers });

        if (response.status === 401) {
            this.log('🔑 Devices API遇到401，直接觸發自動登入');
            await this.handle401Error();
            return;
        }

        if (response.ok) {
            const data = await response.json();
            // 確保 SDK 設備永遠出現在列表中（即使 API 返回空）
            const devices = data.devices || [];
            this.displayDevices(devices);
        } else {
            // API 失敗時，至少顯示 SDK 設備
            this.displayDevices([]);
        }
    } catch (error) {
        console.error('載入設備失敗:', error);
        // 網路錯誤時，至少顯示 SDK 設備
        this.displayDevices([]);
    }
}

displayDevices(devices) {
    // 去重：以 id 為主，合併 SDK 設備資訊
    let allDevices = (devices || []).map(d => ({ ...d }));

    // 確保 SDK 設備永遠出現在列表中（即使 API 返回空或 SDK 未連接）
    const sdkDeviceId = this.webPlayerDeviceId || window.spotifyWebPlayer?.deviceId;
    if (sdkDeviceId) {
        const existingIdx = allDevices.findIndex(d => d.id === sdkDeviceId);
        if (existingIdx >= 0) {
            allDevices[existingIdx].name = '🎵 此瀏覽器 (網頁播放器)';
            allDevices[existingIdx]._isSdk = true;
            // 標記為活躍（如果是當前設備）
            allDevices[existingIdx].is_active = Boolean(this.isWebPlayerActive);
        } else {
            allDevices.unshift({
                id: sdkDeviceId,
                name: '🎵 此瀏覽器 (網頁播放器)',
                type: 'Computer',
                is_active: this.isWebPlayerActive,
                volume_percent: 50,
                _isSdk: true
            });
        }
    }

    // 進一步去重（以防 API 返回重複 ID）
    const seen = new Set();
    allDevices = allDevices.filter(d => {
        if (seen.has(d.id)) return false;
        seen.add(d.id);
        return true;
    });

    if (allDevices.length === 0) {
        this.devicesContent.innerHTML = '<div class="loading">沒有可用設備</div>';
        return;
    }

    const devicesHTML = allDevices.map(device => {
        // Spotify Soloist registers as a Spotify Connect device. Keep using the
        // standard transfer endpoint, but make the device easy to recognize.
        const isSoloist = /soloist/i.test(`${device.name || ''} ${device.model || ''}`) ||
            Boolean(this.soloistDeviceName && device.name === this.soloistDeviceName);
        const displayName = device.name;
        return `
            <div class="device-item ${device.is_active ? 'active' : ''} ${isSoloist ? 'soloist-device' : ''}" data-device-id="${this.escapeHtml(device.id)}">
                <div class="device-icon">
                    ${isSoloist ? '🎧' : this.getDeviceIcon(device.type)}
                </div>
                <div class="device-info-modal">
                    <div class="device-name">${this.escapeHtml(displayName)}</div>
                    <div class="device-type">${isSoloist ? 'Spotify Soloist · ' : ''}${this.escapeHtml(device.type || 'Unknown')} ${device.volume_percent !== null && device.volume_percent !== undefined ? `• ${device.volume_percent}%` : ''}</div>
                </div>
            </div>
        `;
    }).join('');

    this.devicesContent.innerHTML = devicesHTML;

    this.devicesContent.querySelectorAll('.device-item').forEach(item => {
        item.addEventListener('click', (e) => {
            e.stopPropagation();
            const deviceId = item.dataset.deviceId;
                const device = allDevices.find(candidate => candidate.id === deviceId);
                if (device && (/soloist/i.test(`${device.name || ''} ${device.model || ''}`) ||
                    (this.soloistDeviceName && device.name === this.soloistDeviceName))) {
                    this.toggleSoloistConnection();
                    return;
                }
            this.showSuccessMessage('正在切換設備...');
            this.transferPlayback(deviceId);
        });
    });
}

getDeviceIcon(type) {
    const icons = {
        'Computer': '💻',
        'Smartphone': '📱',
        'Speaker': '🔊',
        'TV': '📺',
        'Tablet': '📱',
        'CastAudio': '📻',
        'CastVideo': '📺',
        'Automobile': '🚗',
        'Unknown': '🎵'
    };
    return icons[type] || icons['Unknown'];
}

    async transferPlayback(deviceId) {
    if (!this.isPremium) {
        this.showPremiumRequiredMessage('設備投放功能需要 Spotify Premium');
        return;
    }

    if (this.isSoloistActive) {
        try { await this.sendSoloistCommand('deactivate'); } catch (error) { this.log(error.message); }
        this.isSoloistActive = false;
        clearInterval(this.soloistPollTimer);
        this.soloistPollTimer = null;
    }

    this.log(`🔄 嘗試切換到設備: ${deviceId}`);

    // 如果目標是 Web Playback SDK 設備
    const isSdkDevice = deviceId === this.webPlayerDeviceId ||
        deviceId === window.spotifyWebPlayer?.deviceId;
    if (isSdkDevice && window.spotifyWebPlayer?.player) {
        this.log('🔄 使用 SDK 轉移');
        try {
            // 先確保 SDK 已連接
            if (!window.spotifyWebPlayer.isReady) {
                this.log('SDK 未就緒，嘗試重新連接...');
                await window.spotifyWebPlayer.reconnect();
            }
            const success = await window.spotifyWebPlayer.transferPlayback(true);
            if (success) {
                this.devicesModal.style.display = 'none';
                this.isWebPlayerActive = true;
                this.webPlayerDeviceId = window.spotifyWebPlayer.deviceId;
                this.showSuccessMessage('✅ 已切換到網頁播放器');
                setTimeout(() => this.checkCurrentTrackWithRateLimit(), 2000);
                return;
            }
            this.log('⚠️ SDK 轉移返回 false，嘗試 API 轉移');
        } catch (e) {
            this.log(`⚠️ Web Player SDK 轉移失敗: ${e.message}，嘗試 API 轉移`);
        }
    }

    // API 轉移（所有設備通用）
    try {
        const response = await fetch('/api/player/transfer', {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'X-Session-Id': this.sessionId
            },
            body: JSON.stringify({ device_ids: [deviceId], play: true })
        });

        if (response.status === 401) {
            this.log('🔑 Transfer API遇到401，直接觸發自動登入');
            await this.handle401Error();
            return;
        }

        if (response.ok) {
            this.devicesModal.style.display = 'none';
            this.isWebPlayerActive = isSdkDevice;
            this.showSuccessMessage('✅ 已切換播放設備');
            setTimeout(() => this.checkCurrentTrackWithRateLimit(), 2000);
        } else {
            const data = await response.json().catch(() => ({}));
            this.log(`❌ API 轉移失敗: ${data.error}`);
            this.showErrorMessage(data.error || '切換設備失敗');
        }
    } catch (error) {
        console.error('切換設備失敗:', error);
        this.showErrorMessage('切換設備失敗');
    }
}

    async playTrack(trackId) {
    if (!this.isPremium) {
        this.showPremiumRequiredMessage('播放指定歌曲需要 Spotify Premium');
        return;
    }

    this.log(`🎵 嘗試播放歌曲: ${trackId}`);

    try {
        const headers = { 'Content-Type': 'application/json' };
        if (this.sessionId) {
            headers['X-Session-Id'] = this.sessionId;
        }

        const playUrl = '/api/player/play';
        this.log(`📡 播放請求 URL: ${playUrl}`);

        const response = await fetch(playUrl, {
            method: 'PUT',
            headers: headers,
            body: JSON.stringify({ uris: [`spotify:track:${trackId}`] })
        });

        this.log(`📡 播放響應狀態: ${response.status}`);

        if (response.status === 404) {
            this.log('❌ 播放端點不存在 (404)');
            this.showErrorMessage('播放功能暫時無法使用，請檢查服務端配置');
            return;
        }

        if (response.status === 401) {
            this.log('🔑 播放API遇到401，直接觸發自動登入');
            await this.handle401Error();
            return;
        }

        if (response.ok) {
            this.log('✅ 播放請求成功');
            this.playlistModal.style.display = 'none';
            this.showSuccessMessage('🎵 開始播放歌曲');
            setTimeout(() => this.checkCurrentTrackWithRateLimit(), 1000);
        } else {
            const errorData = await response.json().catch(() => ({}));
            this.log(`❌ 播放失敗: ${response.status} - ${errorData.error || response.statusText}`);
            this.showErrorMessage(`播放失敗: ${errorData.error || `HTTP ${response.status}`}`);
        }
    } catch (error) {
        this.log(`❌ 播放請求異常: ${error.message}`);
        this.showErrorMessage('播放請求失敗，請檢查網絡連接');
    }
}

updateShuffleButton() {
    if (this.shuffleBtn) {
        const isSmartShuffle = this.smartShuffle || false;
        const isRegularShuffle = this.shuffleState && !isSmartShuffle;

        this.shuffleBtn.classList.remove('active');
        if (this.shuffleState) {
            this.shuffleBtn.classList.add('active');
        }

        // 根據不同狀態顯示不同的SVG圖示
        if (isSmartShuffle) {
            this.shuffleBtn.title = '智慧隨機播放';
            this.shuffleBtn.style.setProperty('background', 'linear-gradient(135deg, #1db954, #1ed760)', 'important');
            this.shuffleBtn.innerHTML = `
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M14.83 13.41l-1.41 1.41 3.13 3.13L14.5 20H20v-5.5l-2.04 2.04L14.83 13.41zM14.5 4l2.04 2.04L13.41 9.17l1.41 1.41 3.13-3.13L20 9.5V4H14.5z"/>
                        <path d="M8.5 12.5l4.5-4.5L8.5 3.5 4 8l4.5 4.5z"/>
                        <circle cx="19" cy="5" r="2" fill="#1db954"/>
                        <circle cx="19" cy="19" r="2" fill="#1db954"/>
                    </svg>`;
        } else if (isRegularShuffle) {
            this.shuffleBtn.title = '隨機播放';
            this.shuffleBtn.style.removeProperty('background');
            this.shuffleBtn.innerHTML = `
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M14.83 13.41l-1.41 1.41 3.13 3.13L14.5 20H20v-5.5l-2.04 2.04L14.83 13.41zM14.5 4l2.04 2.04L13.41 9.17l1.41 1.41 3.13-3.13L20 9.5V4H14.5zM10.59 9.17l-2.08-2.08C7.95 6.53 7.25 6.17 6.54 6.17H4v2h2.54L10.59 9.17zM4 15.83V18h2.54c.71 0 1.41-.35 1.97-.92L10.59 14.83 9.17 13.41 4 15.83z"/>
                    </svg>`;
        } else {
            this.shuffleBtn.title = '開啟隨機播放';
            this.shuffleBtn.style.removeProperty('background');
            this.shuffleBtn.innerHTML = `
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" opacity="0.6">
                        <path d="M14.83 13.41l-1.41 1.41 3.13 3.13L14.5 20H20v-5.5l-2.04 2.04L14.83 13.41zM14.5 4l2.04 2.04L13.41 9.17l1.41 1.41 3.13-3.13L20 9.5V4H14.5zM10.59 9.17l-2.08-2.08C7.95 6.53 7.25 6.17 6.54 6.17H4v2h2.54L10.59 9.17zM4 15.83V18h2.54c.71 0 1.41-.35 1.97-.92L10.59 14.83 9.17 13.41 4 15.83z"/>
                    </svg>`;
        }
    }
}

updateRepeatButton() {
    if (this.repeatBtn) {
        this.repeatBtn.classList.remove('active');
        if (this.repeatState !== 'off') {
            this.repeatBtn.classList.add('active');
        }

        const titles = {
            'off': '開啟重複播放',
            'context': '重複播放清單',
            'track': '單曲重複播放'
        };

        this.repeatBtn.title = titles[this.repeatState] || '重複播放';

        // 根據不同狀態顯示不同的SVG圖示
        if (this.repeatState === 'track') {
            // 單曲重複播放圖示
            this.repeatBtn.innerHTML = `
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M7 7h10v3l4-4-4-4v3H5v6h2V7zM17 17H7v-3l-4 4 4 4v-3h12v-6h-2v4z"/>
                        <text x="12" y="16" text-anchor="middle" font-size="8" font-weight="bold" fill="currentColor">1</text>
                    </svg>`;
        } else if (this.repeatState === 'context') {
            // 重複播放清單圖示
            this.repeatBtn.innerHTML = `
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M7 7h10v3l4-4-4-4v3H5v6h2V7zM17 17H7v-3l-4 4 4 4v-3h12v-6h-2v4z"/>
                    </svg>`;
        } else {
            // 關閉重複播放圖示（灰色）
            this.repeatBtn.innerHTML = `
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" opacity="0.6">
                        <path d="M7 7h10v3l4-4-4-4v3H5v6h2V7zM17 17H7v-3l-4 4 4 4v-3h12v-6h-2v4z"/>
                    </svg>`;
        }
    }
}

updatePremiumButtons() {
    const premiumButtons = [this.shuffleBtn, this.repeatBtn, this.devicesBtn];
    premiumButtons.forEach(btn => {
        if (btn) {
            btn.classList.toggle('disabled', !this.isPremium);
        }
    });
}

updatePlaylistButton() {
    if (!this.playlistBtn || !this.currentTrack) return;

    // 檢查當前歌曲是否在播放清單中
    const isInQueue = this.currentTrack.queue &&
        this.currentTrack.queue.some(track => track.id === this.currentTrack.id);

    this.playlistBtn.classList.toggle('active', isInQueue);

    if (isInQueue) {
        this.playlistBtn.title = '當前歌曲在播放清單中';
    } else {
        this.playlistBtn.title = '查看播放清單';
    }
}

    async checkIfTrackIsLiked() {
    if (!this.addToPlaylistBtn || !this.currentTrack || !this.sessionId) return;

    // 添加延遲，避免與其他 API 調用衝突
    await new Promise(resolve => setTimeout(resolve, 200)); // 减少延迟

    try {
        const response = await fetch(`/api/library/check/${this.currentTrack.id}`, {
            headers: {
                'X-Session-Id': this.sessionId
            }
        });

        if (response.status === 401) {
            this.log('🔑 喜欢状态检查遇到401，直接觸發自動登入');
            await this.handle401Error();
            return;
        }

        if (response.ok) {
            const data = await response.json();
            this.updateLikeButtonState(data.isLiked);
            this.log(`🎵 歌曲喜欢状态: ${data.isLiked ? '已喜欢' : '未喜欢'}`);
        }
    } catch (error) {
        this.log(`❌ 檢查歌曲是否已按讚失敗: ${error.message}`);
        // 如果是網路錯誤，不要顯示錯誤，靜默失敗
        if (error.name !== 'TypeError') {
            this.log('🔇 Library check 靜默失敗，不影響主要功能');
        }
    }
}

showPremiumRequiredMessage(message) {
    this.showErrorMessage(`${message}\n請升級到 Spotify Premium 以使用此功能`);
}

    // 保存當前歌詞為自定義
    async saveCurrentLyricsAsCustom() {
    if (!this.currentTrack) {
        this.showErrorMessage('沒有當前播放的歌曲');
        return;
    }

    if (!this.lyrics || this.lyrics.length === 0) {
        this.showErrorMessage('沒有可保存的歌詞');
        return;
    }

    try {
        const source = {
            source: 'manual_save',
            title: `${this.currentTrack.artist} - ${this.currentTrack.name}`,
            artist: this.currentTrack.artist,
            savedAt: Date.now()
        };
        const saved = typeof this.saveUserCustomLyrics === 'function'
            ? await this.saveUserCustomLyrics(this.currentTrack, this.lyrics, this.lyricsType, source)
            : await window.kvStorageManager?.saveUserCustomLyrics(this.currentTrack, this.lyrics, this.lyricsType, source);

        if (saved) {
            // 同時保存到本地 localStorage
            const customLyrics = JSON.parse(localStorage.getItem('user_custom_lyrics') || '{}');
            const trackKey = this.generateTrackCacheKey(this.currentTrack);

            customLyrics[trackKey] = {
                trackInfo: {
                    id: this.currentTrack.id,
                    name: this.currentTrack.name,
                    artist: this.currentTrack.artist,
                    album: this.currentTrack.album,
                    image: this.currentTrack.image
                },
                lyrics: this.lyrics,
                lyricsType: this.lyricsType,
                source,
                lastUsed: Date.now()
            };

            localStorage.setItem('user_custom_lyrics', JSON.stringify(customLyrics));

            this.showSuccessMessage('✅ 當前歌詞已保存為自定義歌詞');
        } else {
            throw new Error('保存失敗');
        }
    } catch (error) {
        console.error('保存當前歌詞失敗:', error);
        this.showErrorMessage('保存失敗，請稍後重試');
    }
}

showErrorMessage(message) {
    const errorDiv = document.createElement('div');
    errorDiv.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: linear-gradient(135deg, #ff4757, #ff3742);
            color: white;
            padding: 16px 24px;
            border-radius: 12px;
            box-shadow: 0 8px 20px rgba(255, 71, 87, 0.3);
            z-index: 1000;
            font-weight: 600;
            animation: slideIn 0.3s ease;
            max-width: 300px;
            white-space: pre-line;
        `;
    errorDiv.textContent = message;

    document.body.appendChild(errorDiv);

    setTimeout(() => {
        errorDiv.style.animation = 'slideIn 0.3s ease reverse';
        setTimeout(() => {
            if (errorDiv.parentNode) {
                errorDiv.parentNode.removeChild(errorDiv);
            }
        }, 300);
    }, 4000);
}

// 同步進度顯示
showSyncProgress(current, total, taskName = '正在同步...') {
    // 創建或更新同步進度顯示
    let progressContainer = document.getElementById('sync-progress-display');
    if (!progressContainer) {
        progressContainer = document.createElement('div');
        progressContainer.id = 'sync-progress-display';
        progressContainer.style.cssText = `
                position: fixed;
                bottom: 20px;
                right: 20px;
                background: rgba(0, 0, 0, 0.85);
                backdrop-filter: blur(10px);
                color: white;
                padding: 16px;
                border-radius: 12px;
                z-index: 9999;
                min-width: 240px;
                box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5);
                border: 1px solid rgba(255, 255, 255, 0.1);
                transition: all 0.3s ease;
            `;
        document.body.appendChild(progressContainer);
    }

    progressContainer.style.display = 'block';
    const percentage = total > 0 ? (current / total) * 100 : 0;

    progressContainer.innerHTML = `
            <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 10px;">
                <div class="sync-spinner" style="
                    width: 18px;
                    height: 18px;
                    border: 2px solid rgba(255,255,255,0.2);
                    border-top: 2px solid #1db954;
                    border-radius: 50%;
                    animation: spin 1s linear infinite;
                "></div>
                <div style="font-weight: 600; font-size: 14px;">${taskName}</div>
            </div>
            <div style="height: 6px; background: rgba(255,255,255,0.1); border-radius: 3px; overflow: hidden; margin-bottom: 6px;">
                <div style="width: ${percentage}%; height: 100%; background: #1db954; transition: width 0.3s ease;"></div>
            </div>
            <div style="display: flex; justify-content: space-between; font-size: 12px; color: rgba(255,255,255,0.6);">
                <span>${current} / ${total}</span>
                <span>${Math.round(percentage)}%</span>
            </div>
        `;

    // 添加旋轉動畫樣式
    if (!document.getElementById('sync-spinner-style')) {
        const style = document.createElement('style');
        style.id = 'sync-spinner-style';
        style.textContent = `
                @keyframes spin {
                    0% { transform: rotate(0deg); }
                    100% { transform: rotate(360deg); }
                }
            `;
        document.head.appendChild(style);
    }
}

// 隱藏同步進度顯示
hideSyncProgress() {
    const progressContainer = document.getElementById('sync-progress-display');
    if (progressContainer) {
        progressContainer.style.display = 'none';
    }
}

    // 同步所有已保存的歌詞到雲端
    async syncAllLyrics() {
    try {
        // 獲取所有已保存的歌詞
        const allLyrics = Array.from(this.savedLyrics.entries()).map(([key, value]) => ({
            key,
            ...value
        }));

        if (allLyrics.length === 0) {
            this.showSuccessMessage('✅ 沒有需要同步的歌詞');
            return;
        }

        this.log(`🔄 開始同步 ${allLyrics.length} 首歌詞到雲端`);

        // 顯示同步進度
        this.showSyncProgress(0, allLyrics.length);

        let syncedCount = 0;
        let failedCount = 0;

        // 分批同步，避免一次性請求太多
        const batchSize = 10;
        for (let i = 0; i < allLyrics.length; i += batchSize) {
            const batch = allLyrics.slice(i, i + batchSize);

            try {
                const response = await fetch('/api/kv/batch-save-lyrics', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'X-Session-Id': this.sessionId
                    },
                    body: JSON.stringify({ lyrics: batch })
                });

                if (response.ok) {
                    syncedCount += batch.length;
                } else {
                    failedCount += batch.length;
                }

                // 更新進度顯示
                this.showSyncProgress(syncedCount + failedCount, allLyrics.length);

            } catch (error) {
                this.log(`❌ 批次同步失敗: ${error.message}`);
                failedCount += batch.length;
            }
        }

        // 隱藏進度顯示
        this.hideSyncProgress();

        const successMessage = `✅ 同步完成！成功: ${syncedCount}, 失敗: ${failedCount}`;
        this.showSuccessMessage(successMessage);

        this.log(`✅ 歌詞同步完成: 成功 ${syncedCount}, 失敗 ${failedCount}`);
    } catch (error) {
        this.hideSyncProgress();
        this.showErrorMessage(`❌ 同步失敗: ${error.message}`);
        this.log(`❌ 同步過程中發生錯誤: ${error.message}`);
    }
}

    // 匯出所有已保存的歌詞
    async exportAllLyrics() {
    try {
        // 獲取所有已保存的歌詞
        const allLyrics = Array.from(this.savedLyrics.entries()).map(([key, value]) => ({
            key,
            ...value
        }));

        if (allLyrics.length === 0) {
            this.showSuccessMessage('✅ 沒有保存的歌詞可供匯出');
            return;
        }

        // 創建匯出數據
        const exportData = {
            exportedAt: new Date().toISOString(),
            totalLyrics: allLyrics.length,
            lyrics: allLyrics
        };

        // 創建並下載文件
        const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);

        const a = document.createElement('a');
        a.href = url;
        a.download = `spotify-lyrics-export-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();

        // 清理
        setTimeout(() => {
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        }, 100);

        this.showSuccessMessage(`✅ 已匯出 ${allLyrics.length} 首歌詞`);
        this.log(`✅ 匯出 ${allLyrics.length} 首歌詞到文件`);
    } catch (error) {
        this.showErrorMessage(`❌ 匯出失敗: ${error.message}`);
        this.log(`❌ 匯出過程中發生錯誤: ${error.message}`);
    }
}

    // 匯入歌詞
    async importLyrics(file) {
    try {
        const text = await file.text();
        const importData = JSON.parse(text);

        if (!importData.lyrics || !Array.isArray(importData.lyrics)) {
            throw new Error('無效的匯入檔案格式');
        }

        // 顯示匯入進度
        this.showSyncProgress(0, importData.lyrics.length);

        let importedCount = 0;
        let failedCount = 0;

        // 匯入歌詞到本地存儲
        for (const lyricData of importData.lyrics) {
            try {
                const cacheKey = lyricData.key || this.generateTrackCacheKey(lyricData.trackInfo);
                this.savedLyrics.set(cacheKey, lyricData);
                importedCount++;
            } catch (error) {
                failedCount++;
                this.log(`❌ 匯入單首歌詞失敗: ${error.message}`);
            }

            // 更新進度
            this.showSyncProgress(importedCount + failedCount, importData.lyrics.length);
        }

        // 保存到本地存儲
        this.saveSavedLyricsToStorage();

        // 隱藏進度顯示
        this.hideSyncProgress();

        const successMessage = `✅ 匯入完成！成功: ${importedCount}, 失敗: ${failedCount}`;
        this.showSuccessMessage(successMessage);

        this.log(`✅ 匯入完成: 成功 ${importedCount}, 失敗 ${failedCount}`);
    } catch (error) {
        this.hideSyncProgress();
        this.showErrorMessage(`❌ 匯入失敗: ${error.message}`);
        this.log(`❌ 匯入過程中發生錯誤: ${error.message}`);
    }
}

// 初始化同步控制按鈕
initSyncControls() {
    // 添加同步控制按鈕到歌詞控制區域
    const lyricsControls = document.querySelector('.lyrics-controls');
    if (lyricsControls) {
        // 檢查是否已經添加過按鈕
        if (!document.getElementById('sync-all-btn')) {
            const syncControlsHTML = '';

            // 添加到歌詞控制區域的開頭
            lyricsControls.insertAdjacentHTML('afterbegin', syncControlsHTML);

            // 綁定事件
            document.getElementById('save-current-lyrics-btn')?.addEventListener('click', () => {
                if (typeof this.saveCurrentLyricsAsCustom === 'function') {
                    this.saveCurrentLyricsAsCustom();
                } else {
                    // 如果方法不在當前對象中，嘗試從全局獲取
                    if (window.player && typeof window.player.saveCurrentLyricsAsCustom === 'function') {
                        window.player.saveCurrentLyricsAsCustom();
                    } else {
                        this.showErrorMessage('保存功能尚未加載');
                    }
                }
            });

            document.getElementById('sync-all-btn')?.addEventListener('click', () => {
                if (typeof this.syncAndMergeAllData === 'function') {
                    this.syncAndMergeAllData();
                } else if (window.player && typeof window.player.syncAndMergeAllData === 'function') {
                    window.player.syncAndMergeAllData();
                } else {
                    // 回退到舊方法
                    this.syncAllLyrics();
                }
            });

            document.getElementById('export-all-btn')?.addEventListener('click', () => {
                this.exportAllLyrics();
            });

            document.getElementById('import-lyrics-btn')?.addEventListener('click', () => {
                // 創建文件選擇對話框
                const fileInput = document.createElement('input');
                fileInput.type = 'file';
                fileInput.accept = '.json';
                fileInput.onchange = (e) => {
                    const file = e.target.files[0];
                    if (file) {
                        this.importLyrics(file);
                    }
                };
                fileInput.click();
            });
        }
    }
}
}

// 防止重複實例化
let playerInstance = null;

// 初始化應用程式
document.addEventListener('DOMContentLoaded', () => {
    if (!playerInstance) {
        playerInstance = new SpotifyLyricsPlayer();
        window.spotifyPlayer = playerInstance;

        // 暴露調試方法
        window.debugCurrentTrack = () => playerInstance.debugCurrentTrack();
        window.checkPollingStatus = () => playerInstance.checkPollingStatus();
        window.forceUpdateUI = () => playerInstance.forceUpdateUI();

        console.log('✅ Spotify 播放器已初始化');
        console.log('🛠️ 調試方法已暴露: debugCurrentTrack(), checkPollingStatus(), forceUpdateUI()');
    }
});

// 處理頁面可見性變化
// 效能優化：原本這段邏輯分散在檔案兩處各自的 visibilitychange 監聽器裡
// (一個管輪詢頻率、一個管自動登入檢查)，每次切換分頁會各自重複判斷 document.hidden、
// 各自查詢 DOM。合併成單一監聽器，減少重複的事件處理與 DOM 查詢。
let foregroundPlaybackRefreshTimer = null;
const refreshPlaybackOnForeground = () => {
    if (!playerInstance || document.hidden) return;
    clearTimeout(foregroundPlaybackRefreshTimer);
    foregroundPlaybackRefreshTimer = setTimeout(() => {
        if (!playerInstance || document.hidden) return;
        // Returning from another mobile app can leave the 15-second playback
        // poll just short of its next tick. Force one fresh snapshot on return.
        playerInstance.lastCheckTime = 0;
        playerInstance.checkCurrentTrackWithRateLimit();
        if (playerInstance.currentTrack?.isPlaying && !playerInstance.animationFrameId) {
            playerInstance.updateProgress();
        }
    }, 120);
};

document.addEventListener('visibilitychange', () => {
    if (!playerInstance) return;

    if (document.hidden) {
        // 頁面隱藏時降低輪詢頻率，節省資源
        if (playerInstance.updateInterval) {
            clearInterval(playerInstance.updateInterval);
            playerInstance.updateInterval = setInterval(() => {
                playerInstance.checkCurrentTrackWithRateLimit();
            }, playerInstance.currentCheckInterval);
        }
        return;
    }

    // 頁面重新可見：恢復正常輪詢頻率，並立即刷新播放狀態
    console.log('📱 頁面可見，恢復正常輪詢');
    if (playerInstance.updateInterval) {
        clearInterval(playerInstance.updateInterval);
        playerInstance.updateInterval = setInterval(() => {
            playerInstance.checkCurrentTrackWithRateLimit();
        }, playerInstance.currentCheckInterval);
    }
    refreshPlaybackOnForeground();

    // 同時檢查是否需要自動登入（原本第二個獨立監聽器的職責，合併於此）
    const needsLogin = !playerInstance.sessionId ||
        document.querySelector('#login-btn, .login-btn, [href*="auth"]') ||
        (playerInstance.authSection && getComputedStyle(playerInstance.authSection).display !== 'none');

    if (needsLogin) {
        console.log('🔄 頁面變為可見，檢查認證狀態...');
        setTimeout(() => {
            playerInstance.scheduleAutoLogin();
        }, 1000);
    }
});

// iOS Safari / PWA 從背景返回時，pageshow 或 focus 可能先於 visibilitychange，
// 這兩個事件也共用同一個去抖刷新，避免畫面留在上一首歌。
window.addEventListener('pageshow', refreshPlaybackOnForeground);
window.addEventListener('focus', refreshPlaybackOnForeground);

class KVSyncManager {
    constructor() {
        this.syncButton = null;
        this.statusPanel = null;
        this.batchSize = 5; // 每批同步的項目數
        this.init();
    }

    init() {
        // Comment out createSyncUI to prevent errors
        // this.createSyncUI();
        this.bindEvents();
        setTimeout(() => this.checkSyncStatus(), 2000);
    }

    /*createSyncUI() {
        const panel = document.createElement('div');
        panel.id = 'kv-sync-panel';
        panel.style.cssText = `
            position: fixed;
            bottom: 20px;
            left: 20px;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 16px 20px;
            border-radius: 12px;
            box-shadow: 0 8px 20px rgba(102, 126, 234, 0.3);
            z-index: 999;
            font-size: 13px;
            min-width: 220px;
            display: none;
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
        `;

        panel.innerHTML = `
            <div style="margin-bottom: 12px; font-weight: 600;">📤 KV 同步管理</div>
            <div id="kv-status" style="margin-bottom: 12px; font-size: 12px; opacity: 0.9;">
                檢查中...
            </div>
            <div style="display: flex; gap: 8px;">
                <button id="kv-sync-btn" style="
                    flex: 1;
                    padding: 8px 12px;
                    background: rgba(255,255,255,0.2);
                    border: 1px solid rgba(255,255,255,0.3);
                    color: white;
                    border-radius: 6px;
                    cursor: pointer;
                    font-weight: 500;
                    transition: all 0.2s;
                    font-family: inherit;
                ">
                    一鍵同步
                </button>
                <button id="kv-close-btn" style="
                    padding: 8px 12px;
                    background: rgba(255,255,255,0.1);
                    border: 1px solid rgba(255,255,255,0.2);
                    color: white;
                    border-radius: 6px;
                    cursor: pointer;
                    transition: all 0.2s;
                    font-family: inherit;
                ">
                    ✕
                </button>
            </div>
        `;

        document.body.appendChild(panel);
        this.statusPanel = panel;
        this.syncButton = document.getElementById('kv-sync-btn');
        // Create missing elements if they don't exist
        if (!this.syncButton) {
            console.log('⚠️ KV sync button not found in DOM, creating placeholder');
            this.syncButton = null; // Set to null to avoid errors
        }
    }*/

    bindEvents() {
        // Add null checks to prevent errors
        if (this.syncButton) {
            this.syncButton.addEventListener('click', () => this.performSync());
        }

        const kvCloseBtn = document.getElementById('kv-close-btn');
        if (kvCloseBtn) {
            kvCloseBtn.addEventListener('click', () => {
                if (this.statusPanel) {
                    this.statusPanel.style.display = 'none';
                }
            });
        }

        if (this.statusPanel) {
            this.statusPanel.addEventListener('mouseenter', () => {
                this.checkSyncStatus();
            });
        }
    }

    async checkSyncStatus() {
        try {
            if (!window.player || !window.player.sessionId) {
                console.log('⏳ 等待 Player 初始化...');
                return;
            }

            const response = await fetch('/api/kv/status', {
                headers: {
                    'X-Session-Id': window.player.sessionId
                }
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }

            const data = await response.json();
            const statusEl = document.getElementById('kv-status');

            if (data.kvAvailable) {
                statusEl.innerHTML = `
                    <span style="color: #4ade80;">✓ KV 已連接</span><br>
                    <span style="font-size: 11px; opacity: 0.8;">點擊下方按鈕同步本地數據</span>
                `;
                this.statusPanel.style.display = 'block';
                this.syncButton.disabled = false;
                this.syncButton.style.opacity = '1';
            } else {
                statusEl.innerHTML = `
                    <span style="color: #fbbf24;">⚠ KV 未配置</span><br>
                    <span style="font-size: 11px;">環境變數未設置</span>
                `;
                this.statusPanel.style.display = 'none';
            }
        } catch (error) {
            console.error('檢查 KV 狀態失敗:', error);
        }
    }

    // ✨ 改進：分批同步，避免 413 錯誤
    async performSync() {
        if (!window.player) {
            alert('播放器未初始化');
            return;
        }

        if (!window.player.sessionId) {
            alert('Session 未就緒，請稍候');
            return;
        }

        this.syncButton.disabled = true;
        const originalText = this.syncButton.textContent;
        this.syncButton.textContent = '同步中...';

        try {
            // 收集本地數據
            const savedLyrics = this.getSavedLyricsData();
            const timeAdjustments = this.getTimeAdjustmentsData();

            console.log(`📊 需要同步的數據:`);
            console.log(`  - 保存的歌詞: ${Object.keys(savedLyrics).length} 項`);
            console.log(`  - 時間調整: ${Object.keys(timeAdjustments).length} 項`);

            const results = {
                synced: 0,
                failed: 0,
                items: [],
                errors: []
            };

            // ✨ 分批同步歌詞
            const lyricsEntries = Object.entries(savedLyrics);
            if (lyricsEntries.length > 0) {
                this.showStatus('📝 同步歌詞...');
                const lyricsResults = await this.syncDataInBatches(
                    'lyrics',
                    lyricsEntries,
                    this.batchSize,
                    window.player.sessionId
                );
                results.synced += lyricsResults.synced;
                results.failed += lyricsResults.failed;
                results.items.push(...lyricsResults.items);
                results.errors.push(...lyricsResults.errors);
            }

            // ✨ 分批同步時間調整
            const offsetEntries = Object.entries(timeAdjustments);
            if (offsetEntries.length > 0) {
                this.showStatus('⏰ 同步時間調整...');
                const offsetResults = await this.syncDataInBatches(
                    'offset',
                    offsetEntries,
                    this.batchSize,
                    window.player.sessionId
                );
                results.synced += offsetResults.synced;
                results.failed += offsetResults.failed;
                results.items.push(...offsetResults.items);
                results.errors.push(...offsetResults.errors);
            }

            // 顯示最終結果
            const message = `✅ 同步完成！\n${results.synced} 項成功\n${results.failed} 項失敗`;
            this.showSuccessMessage(message);

            this.syncButton.textContent = '✓ 已同步';
            setTimeout(() => {
                this.syncButton.textContent = originalText;
                this.syncButton.disabled = false;
            }, 2000);

        } catch (error) {
            console.error('同步失敗:', error);
            this.showErrorMessage(`❌ 同步失敗\n${error.message}`);
            this.syncButton.disabled = false;
            this.syncButton.textContent = originalText;
        }
    }

    // ✨ 新增：分批同步方法
    async syncDataInBatches(type, entries, batchSize, sessionId) {
        const results = {
            synced: 0,
            failed: 0,
            items: [],
            errors: []
        };

        // 將數據分成多個批次
        for (let i = 0; i < entries.length; i += batchSize) {
            const batch = entries.slice(i, i + batchSize);
            console.log(`📦 同步 ${type} 批次 ${Math.floor(i / batchSize) + 1}/${Math.ceil(entries.length / batchSize)}`);

            try {
                const batchData = {};
                batch.forEach(([key, value]) => {
                    batchData[key] = value;
                });

                // 建構請求体
                let requestBody = {};
                if (type === 'lyrics') {
                    requestBody = { savedLyrics: batchData };
                } else if (type === 'offset') {
                    requestBody = { timeAdjustments: batchData };
                }

                const response = await fetch('/api/kv/sync-all', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json; charset=utf-8',
                        'X-Session-Id': sessionId
                    },
                    body: JSON.stringify(requestBody)
                });

                if (response.ok) {
                    const batchResult = await response.json();
                    results.synced += batchResult.summary?.synced || 0;
                    results.failed += batchResult.summary?.failed || 0;
                    results.items.push(...(batchResult.items || []));
                    if (batchResult.errors) {
                        results.errors.push(...batchResult.errors);
                    }
                    console.log(`✅ ${type} 批次 ${Math.floor(i / batchSize) + 1} 完成`);
                } else if (response.status === 413) {
                    console.warn(`⚠️ ${type} 批次太大，嘗試更小的批次`);
                    // 遞歸調用，使用更小的批次
                    const smallerBatch = await this.syncDataInBatches(
                        type,
                        batch,
                        Math.max(1, Math.floor(batchSize / 2)),
                        sessionId
                    );
                    results.synced += smallerBatch.synced;
                    results.failed += smallerBatch.failed;
                    results.items.push(...smallerBatch.items);
                    results.errors.push(...smallerBatch.errors);
                } else {
                    throw new Error(`HTTP ${response.status}`);
                }

                // 批次之間稍作延遲，避免頻繁請求
                await new Promise(resolve => setTimeout(resolve, 300));

            } catch (error) {
                console.error(`❌ ${type} 批次同步失敗:`, error);
                results.failed += batch.length;
                batch.forEach(([key]) => {
                    results.errors.push({
                        type: type,
                        key: key,
                        error: error.message
                    });
                });
            }
        }

        return results;
    }

    showStatus(message) {
        const statusEl = document.getElementById('kv-status');
        if (statusEl) {
            statusEl.textContent = message;
        }
    }

    getSavedLyricsData() {
        try {
            const saved = localStorage.getItem('saved_lyrics');
            return saved ? JSON.parse(saved) : {};
        } catch (e) {
            console.error('讀取保存的歌詞失敗:', e);
            return {};
        }
    }

    getTimeAdjustmentsData() {
        try {
            const adjustments = localStorage.getItem('lyrics_time_adjustments');
            return adjustments ? JSON.parse(adjustments) : {};
        } catch (e) {
            console.error('讀取時間調整失敗:', e);
            return {};
        }
    }

    showSuccessMessage(message) {
        const msgDiv = document.createElement('div');
        msgDiv.style.cssText = `
            position: fixed;
            bottom: 110px;
            left: 20px;
            background: linear-gradient(135deg, #4ade80 0%, #22c55e 100%);
            color: white;
            padding: 16px 20px;
            border-radius: 12px;
            box-shadow: 0 8px 20px rgba(74, 222, 128, 0.3);
            z-index: 1000;
            white-space: pre-line;
            font-weight: 500;
            animation: slideIn 0.3s ease;
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
        `;
        msgDiv.textContent = message;
        document.body.appendChild(msgDiv);

        setTimeout(() => {
            msgDiv.style.animation = 'slideIn 0.3s ease reverse';
            setTimeout(() => msgDiv.remove(), 300);
        }, 3000);
    }

    showErrorMessage(message) {
        const msgDiv = document.createElement('div');
        msgDiv.style.cssText = `
            position: fixed;
            bottom: 110px;
            left: 20px;
            background: linear-gradient(135deg, #f87171 0%, #ef4444 100%);
            color: white;
            padding: 16px 20px;
            border-radius: 12px;
            box-shadow: 0 8px 20px rgba(248, 113, 113, 0.3);
            z-index: 1000;
            white-space: pre-line;
            font-weight: 500;
            animation: slideIn 0.3s ease;
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
        `;
        msgDiv.textContent = message;
        document.body.appendChild(msgDiv);

        setTimeout(() => {
            msgDiv.style.animation = 'slideIn 0.3s ease reverse';
            setTimeout(() => msgDiv.remove(), 300);
        }, 4000);
    }
}

// 初始化 KV 同步管理器 (延遲初始化，確保 Player 準備好)
// ⚠️ 暂时禁用 KVSyncManager 以防止 DOM 错误
/*
setTimeout(() => {
    try {
        if (typeof KVSyncManager !== 'undefined' && !window.kvSyncManager) {
            window.kvSyncManager = new KVSyncManager();
            console.log('✅ KV 同步管理器已初始化');
        }
    } catch (error) {
        console.log('⚠️ KV 同步管理器初始化失敗:', error.message);
        // KVSyncManager 可能因为缺少 DOM 元素而失败，这是正常的
    }
}, 3000);
*/

async function spotifyRequest(url, options = {}) {
    const player = window.spotifyPlayer;
    if (!player) return Promise.reject(new Error('播放器尚未初始化'));

    const headers = options.headers || {};
    if (player.sessionId) {
        headers['X-Session-Id'] = player.sessionId;
    }

    const response = await fetch(url, { ...options, headers });

    if (response.status === 401) {
        console.warn('🔑 認證失敗，觸發自動登入...');
        player.scheduleAutoLogin();
        this.scheduleAutoLogin();
        return Promise.reject(new Error('認證失敗，已觸發自動登入'));
    }

    return response;
}

// ============================================
// 優化版自動同步 + 設定合併系統
// ============================================

class OptimizedAutoSyncManager {
    constructor(options = {}) {
        this.autoSyncInterval = options.autoSyncInterval || 5 * 60 * 1000; // 5分鐘
        this.batchSize = options.batchSize || 3;
        this.maxRetries = options.maxRetries || 3;

        // 同步狀態
        this.isSyncing = false;
        this.pendingChanges = {
            lyrics: new Map(),
            offsets: new Map()
        };
        this.syncQueue = [];
        this.lastSyncTime = 0;
        this.syncStats = {
            totalSynced: 0,
            totalFailed: 0,
            lastSyncAt: null
        };

        // ✨ 改進：使用 Toast 通知代替 Alert
        this.toastContainer = null;
        this.notificationQueue = [];

        // UI 元素
        this.statusPanel = null;
        this.syncButton = null;
        this.settingsDropdown = null;

        this.init();
    }

    init() {
        // this.createSyncUI();
        this.bindEvents();
        // setTimeout(() => this.checkSyncStatus(), 2000);
    }

    /* createSyncUI() {
        const panel = document.createElement('div');
        panel.id = 'kv-sync-panel';
        panel.style.cssText = `
            position: fixed;
            bottom: 20px;
            left: 20px;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 16px 20px;
            border-radius: 12px;
            box-shadow: 0 8px 20px rgba(102, 126, 234, 0.3);
            z-index: 999;
            font-size: 13px;
            min-width: 220px;
            display: none;
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
        `;

        panel.innerHTML = `
            <div style="margin-bottom: 12px; font-weight: 600;">📤 KV 同步管理</div>
            <div id="kv-status" style="margin-bottom: 12px; font-size: 12px; opacity: 0.9;">
                檢查中...
            </div>
            <button id="force-sync-btn" style="
                background: rgba(255, 255, 255, 0.2);
                border: 1px solid rgba(255, 255, 255, 0.3);
                color: white;
                padding: 8px 16px;
                border-radius: 6px;
                cursor: pointer;
                font-size: 12px;
                transition: all 0.2s ease;
            ">立即同步</button>
        `;
        
        document.body.appendChild(panel);
        
        document.getElementById('force-sync-btn')?.addEventListener('click', () => {
            this.forceSync();
        });
    } */

    bindEvents() {
        const syncCloseBtn = document.getElementById('sync-close-btn');
        if (syncCloseBtn) {
            syncCloseBtn.addEventListener('click', () => {
                if (this.statusPanel) {
                    this.statusPanel.style.display = 'none';
                }
            });
        }

        const manualSyncBtn = document.getElementById('manual-sync-btn');
        if (manualSyncBtn) {
            manualSyncBtn.addEventListener('click', () => {
                this.triggerSync('manual');
            });
        }

        const syncSettingsBtn = document.getElementById('sync-settings-btn');
        if (syncSettingsBtn) {
            syncSettingsBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.toggleSettingsDropdown();
            });
        }

        // Initialize settings dropdown reference
        this.settingsDropdown = document.getElementById('sync-settings-dropdown');

        // ✨ 改進：關閉設定時隱藏下拉菜單
        document.addEventListener('click', (e) => {
            if (!e.target.closest('#sync-settings-btn') &&
                !e.target.closest('#sync-settings-dropdown')) {
                if (this.settingsDropdown) {
                    this.settingsDropdown.style.display = 'none';
                }
            }
        });

        // 設定事件監聽
        document.getElementById('auto-sync-enable')?.addEventListener('change', (e) => {
            if (e.target.checked) {
                this.startAutoSync();
                this.showToast('✅ 自動同步已啟用', 'success');
            } else {
                this.stopAutoSync();
                this.showToast('⏸️ 自動同步已停用', 'info');
            }
        });

        document.getElementById('sync-notifications')?.addEventListener('change', (e) => {
            localStorage.setItem('sync_show_notifications', e.target.checked);
            this.showToast(
                e.target.checked ? '✅ 同步通知已啟用' : '⏸️ 同步通知已禁用',
                e.target.checked ? 'success' : 'info'
            );
        });

        document.getElementById('sync-interval-input')?.addEventListener('change', (e) => {
            const interval = parseInt(e.target.value);
            if (interval > 0 && interval <= 60) {
                this.autoSyncInterval = interval * 60 * 1000;
                localStorage.setItem('auto_sync_interval', interval);
                this.showToast(`✅ 同步間隔已設置為 ${interval} 分鐘`, 'success');
                this.restartAutoSync();
            }
        });
    }

    toggleSettingsDropdown() {
        if (this.settingsDropdown.style.display === 'block') {
            this.settingsDropdown.style.display = 'none';
        } else {
            this.settingsDropdown.style.display = 'block';
        }
    }

    // ✨ 改進：使用 Toast 通知代替 Alert
    showToast(message, type = 'info', duration = 3000) {
        // 檢查是否應該顯示通知
        const showNotifications = localStorage.getItem('sync_show_notifications') !== 'false';
        if (!showNotifications && type !== 'error') {
            return;
        }

        // 創建或獲取 toast 容器
        if (!this.toastContainer) {
            this.toastContainer = document.createElement('div');
            this.toastContainer.id = 'optimized-sync-toast-container';
            this.toastContainer.style.cssText = `
                position: fixed;
                top: 20px;
                right: 20px;
                z-index: 10000;
                display: flex;
                flex-direction: column;
                gap: 8px;
                align-items: flex-end;
            `;
            document.body.appendChild(this.toastContainer);
        }

        const toast = document.createElement('div');
        const colors = {
            success: 'rgba(74, 222, 128, 0.9)',
            error: 'rgba(248, 113, 113, 0.9)',
            info: 'rgba(96, 165, 250, 0.9)',
            warning: 'rgba(251, 191, 36, 0.9)'
        };

        toast.style.cssText = `
            background: ${colors[type] || colors.info};
            color: white;
            padding: 12px 16px;
            border-radius: 8px;
            font-size: 12px;
            font-weight: 500;
            animation: slideInRight 0.3s ease;
            box-shadow: 0 4px 12px rgba(0,0,0,0.2);
            display: flex;
            align-items: center;
            gap: 8px;
            min-width: 200px;
            max-width: 300px;
            word-break: break-word;
            margin-bottom: 8px;
        `;

        toast.textContent = message;
        this.toastContainer.appendChild(toast);

        // 添加動畫樣式
        if (!document.querySelector('style[data-toast-animation]')) {
            const style = document.createElement('style');
            style.setAttribute('data-toast-animation', 'true');
            style.textContent = `
                @keyframes slideInRight {
                    from {
                        transform: translateX(400px);
                        opacity: 0;
                    }
                    to {
                        transform: translateX(0);
                        opacity: 1;
                    }
                }
                @keyframes slideOutRight {
                    from {
                        transform: translateX(0);
                        opacity: 1;
                    }
                    to {
                        transform: translateX(400px);
                        opacity: 0;
                    }
                }
            `;
            document.head.appendChild(style);
        }

        // 自動移除
        setTimeout(() => {
            toast.style.animation = 'slideOutRight 0.3s ease';
            setTimeout(() => {
                if (toast.parentNode) {
                    toast.parentNode.removeChild(toast);

                    // 如果容器中沒有更多 toast，可以移除容器
                    if (this.toastContainer && this.toastContainer.children.length === 0) {
                        if (this.toastContainer.parentNode) {
                            this.toastContainer.parentNode.removeChild(this.toastContainer);
                            this.toastContainer = null;
                        }
                    }
                }
            }, 300);
        }, duration);
    }

    monitorLocalChanges() {
        window.addEventListener('storage', (e) => {
            if (e.key === 'saved_lyrics' || e.key === 'lyrics_time_adjustments') {
                console.log(`📝 檢測到本地改變: ${e.key}`);
                this.detectChanges();
            }
        });

        setInterval(() => {
            this.detectChanges();
        }, 10000);
    }

    detectChanges() {
        try {
            const savedLyrics = JSON.parse(localStorage.getItem('saved_lyrics') || '{}');
            const prevLyricsHash = sessionStorage.getItem('lyrics_hash') || '';
            const currentLyricsHash = JSON.stringify(savedLyrics);

            if (prevLyricsHash !== currentLyricsHash) {
                console.log(`📝 偵測到歌詞改變 (${Object.keys(savedLyrics).length} 項)`);
                this.updatePendingChanges('lyrics', savedLyrics);
                sessionStorage.setItem('lyrics_hash', currentLyricsHash);
            }

            const timeAdjustments = JSON.parse(localStorage.getItem('lyrics_time_adjustments') || '{}');
            const prevOffsetsHash = sessionStorage.getItem('offsets_hash') || '';
            const currentOffsetsHash = JSON.stringify(timeAdjustments);

            if (prevOffsetsHash !== currentOffsetsHash) {
                console.log(`⏰ 偵測到時間調整改變 (${Object.keys(timeAdjustments).length} 項)`);
                this.updatePendingChanges('offsets', timeAdjustments);
                sessionStorage.setItem('offsets_hash', currentOffsetsHash);
            }

            this.updateUI();
        } catch (error) {
            console.error('❌ 偵測改變失敗:', error);
        }
    }

    updatePendingChanges(type, data) {
        const map = this.pendingChanges[type];
        Object.entries(data).forEach(([key, value]) => {
            const existing = map.get(key);
            if (!existing || JSON.stringify(existing) !== JSON.stringify(value)) {
                map.set(key, {
                    data: value,
                    addedAt: Date.now(),
                    retries: 0
                });
            }
        });

        console.log(`📦 ${type} 待同步: ${map.size} 項`);
    }

    startAutoSync() {
        this.autoSyncInterval =
            (parseInt(localStorage.getItem('auto_sync_interval')) || 5) * 60 * 1000;

        setInterval(() => {
            const pendingLyrics = this.pendingChanges.lyrics.size;
            const pendingOffsets = this.pendingChanges.offsets.size;
            const totalPending = pendingLyrics + pendingOffsets;

            if (totalPending > 0 && !this.isSyncing) {
                console.log(`⏰ 自動同步觸發 (待同步: ${totalPending} 項)`);
                this.triggerSync('auto');
            }
        }, this.autoSyncInterval);

        console.log(`⏰ 自動同步定時器已啟動 (${this.autoSyncInterval / 1000 / 60} 分鐘)`);
    }

    stopAutoSync() {
        console.log('⏸️ 自動同步已停止');
    }

    restartAutoSync() {
        console.log('🔄 重新啟動自動同步...');
        // 實現重新啟動邏輯
    }

    async triggerSync(source = 'manual') {
        if (this.isSyncing) {
            console.log('⏳ 已有同步在進行中');
            return;
        }

        if (!window.player || !window.player.sessionId) {
            console.log('⚠️ 播放器未初始化');
            return;
        }

        this.isSyncing = true;
        console.log(`🔄 開始同步 (來源: ${source})`);

        try {
            this.buildSyncQueue();

            while (this.syncQueue.length > 0 && navigator.onLine) {
                const batch = this.syncQueue.splice(0, this.batchSize);
                await this.syncBatch(batch);
                this.updateProgressBar();
                await this.delay(500);
            }

            // ✨ 改進：使用 Toast 通知
            const message = `✅ 同步完成 (${this.syncStats.totalSynced} 項)`;
            this.showToast(message, 'success', 4000);

            console.log(`✅ 同步完成! 已同步: ${this.syncStats.totalSynced}, 失敗: ${this.syncStats.totalFailed}`);

        } catch (error) {
            console.error('❌ 同步過程中出錯:', error);
            this.showToast(`❌ 同步失敗: ${error.message}`, 'error', 5000);
        } finally {
            this.isSyncing = false;
            this.lastSyncTime = Date.now();
            this.syncStats.lastSyncAt = new Date().toLocaleTimeString();
            this.updateUI();
        }
    }

    buildSyncQueue() {
        this.syncQueue = [];

        this.pendingChanges.lyrics.forEach((item, key) => {
            this.syncQueue.push({
                type: 'lyrics',
                key: key,
                item: item
            });
        });

        this.pendingChanges.offsets.forEach((item, key) => {
            this.syncQueue.push({
                type: 'offsets',
                key: key,
                item: item
            });
        });

        console.log(`📋 同步隊列已構建: ${this.syncQueue.length} 項`);
    }

    async syncBatch(batch) {
        const batchData = {
            savedLyrics: {},
            timeAdjustments: {}
        };

        batch.forEach(task => {
            if (task.type === 'lyrics') {
                batchData.savedLyrics[task.key] = task.item.data;
            } else if (task.type === 'offsets') {
                batchData.timeAdjustments[task.key] = task.item.data;
            }
        });

        try {
            console.log(`📦 同步批次 (${batch.length} 項)`);

            let synced = 0;
            let failed = 0;

            for (const task of batch) {
                try {
                    if (task.type === 'lyrics') {
                        const lyricData = task.item.data;

                        // Validate data before sending
                        if (!lyricData || !lyricData.trackInfo || !lyricData.trackInfo.id) {
                            console.warn(`⚠️ 跳過無效歌詞數據: 缺少 trackInfo 或 ID - Key: ${task.key}`);
                            failed++;
                            continue;
                        }

                        const response = await fetch('/api/kv/user-lyrics', {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json; charset=utf-8',
                                'X-Session-Id': window.player.sessionId
                            },
                            body: JSON.stringify({
                                trackInfo: lyricData.trackInfo,
                                lyrics: lyricData.lyrics,
                                lyricsType: lyricData.lyricsType || 'synced',
                                source: lyricData.source || 'custom'
                            })
                        });

                        if (response.ok) {
                            synced++;
                            this.pendingChanges.lyrics.delete(task.key);
                        } else {
                            const responseText = await response.text();
                            console.error(`❌ 歌詞同步失敗: ${response.status} - ${responseText} - Track: ${lyricData.trackInfo?.name}`);
                            failed++;
                        }
                    } else if (task.type === 'offsets') {
                        const offsetData = task.item.data;

                        // Validate data before sending
                        if (!offsetData || !offsetData.trackInfo || !offsetData.trackInfo.id) {
                            console.warn(`⚠️ 跳過無效時間調整數據: 缺少 trackInfo 或 ID - Key: ${task.key}`);
                            failed++;
                            continue;
                        }

                        const response = await fetch('/api/kv/save-time-offset', {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json; charset=utf-8',
                                'X-Session-Id': window.player.sessionId
                            },
                            body: JSON.stringify({
                                trackInfo: offsetData.trackInfo,
                                timeOffset: offsetData.timeOffset
                            })
                        });

                        if (response.ok) {
                            synced++;
                            this.pendingChanges.offsets.delete(task.key);
                        } else {
                            const responseText = await response.text();
                            console.error(`❌ 時間調整同步失敗: ${response.status} - ${responseText} - Track: ${offsetData.trackInfo?.name}`);
                            failed++;
                        }
                    }
                } catch (taskError) {
                    console.error(`❌ 同步任務失敗:`, taskError);
                    failed++;
                }
            }

            this.syncStats.totalSynced += synced;
            this.syncStats.totalFailed += failed;

            console.log(`✅ 批次同步完成 (${synced} 成功, ${failed} 失敗)`);

        } catch (error) {
            console.error(`❌ 批次同步失敗:`, error);

            batch.forEach(task => {
                const pendingItem = task.type === 'lyrics' ?
                    this.pendingChanges.lyrics.get(task.key) :
                    this.pendingChanges.offsets.get(task.key);

                if (pendingItem && pendingItem.retries < this.maxRetries) {
                    pendingItem.retries++;
                    console.log(`🔄 ${task.key} 將在下次同步時重試 (${pendingItem.retries}/${this.maxRetries})`);
                }
            });
        }
    }

    updateUI() {
        const pendingLyrics = this.pendingChanges.lyrics.size;
        const pendingOffsets = this.pendingChanges.offsets.size;
        const totalPending = pendingLyrics + pendingOffsets;

        // 安全地更新元素，檢查元素是否存在
        const pendingCountEl = document.getElementById('pending-count');
        if (pendingCountEl) {
            pendingCountEl.textContent = totalPending;
        }

        const syncedCountEl = document.getElementById('synced-count');
        if (syncedCountEl) {
            syncedCountEl.textContent = this.syncStats.totalSynced;
        }

        const failedCountEl = document.getElementById('failed-count');
        if (failedCountEl) {
            failedCountEl.textContent = this.syncStats.totalFailed;
        }

        const statusIcon = document.getElementById('sync-status-icon');
        if (statusIcon) {
            if (this.isSyncing) {
                statusIcon.textContent = '⏳';
            } else if (totalPending > 0) {
                statusIcon.textContent = '🔔';
            } else {
                statusIcon.textContent = '✅';
            }
        }
    }

    updateProgressBar() {
        const totalItems = this.syncQueue.length + this.syncStats.totalSynced;
        const progress = totalItems > 0 ? (this.syncStats.totalSynced / totalItems * 100) : 0;

        const progressBar = document.getElementById('sync-progress-bar');
        if (progressBar) {
            progressBar.style.width = progress + '%';
        }
    }

    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

// 初始化優化的自動同步管理器
document.addEventListener('DOMContentLoaded', () => {
    if (!window.optimizedAutoSyncManager && window.player) {
        window.optimizedAutoSyncManager = new OptimizedAutoSyncManager({
            autoSyncInterval: 5 * 60 * 1000,
            batchSize: 3
        });
        console.log('✨ 優化的自動同步系統已啟動');
    }
});

// 如果 player 還未初始化，等待後初始化
if (!window.player) {
    const checkInterval = setInterval(() => {
        if (window.player && !window.optimizedAutoSyncManager) {
            window.optimizedAutoSyncManager = new OptimizedAutoSyncManager({
                autoSyncInterval: 5 * 60 * 1000,
                batchSize: 3
            });
            clearInterval(checkInterval);
            console.log('✨ 優化的自動同步系統已啟動');
        }
    }, 1000);
}

// 🎵 动画系统扩展
SpotifyLyricsPlayer.prototype.triggerSongChangeAnimation = function () {
    // 通知动态背景系统歌曲变化
    // 动态背景系统已移除

    this.log('🎭 触发歌曲切换动画');

    // 播放器容器动画
    if (this.playerSection) {
        this.playerSection.classList.remove('song-changing');
        this.playerSection.offsetHeight;
        this.playerSection.classList.add('song-changing');

        setTimeout(() => {
            if (this.playerSection) {
                this.playerSection.classList.remove('song-changing');
            }
        }, 800);
    }

    // 专辑封面切换动画
    this.animateAlbumArtChange();
    this.animateTextChange();
    this.animateLyricsChange();
};

SpotifyLyricsPlayer.prototype.animateAlbumArtChange = function () {
    const albumArt = document.querySelector('.album-art img, .album-art');
    if (albumArt) {
        albumArt.classList.add('transition-out');
        setTimeout(() => {
            albumArt.classList.remove('transition-out');
            albumArt.classList.add('transition-in');
            setTimeout(() => albumArt.classList.remove('transition-in'), 600);
        }, 400);
    }
};

SpotifyLyricsPlayer.prototype.animateTextChange = function () {
    const trackTitle = document.querySelector('.track-title');
    const trackArtist = document.querySelector('.track-artist');

    [trackTitle, trackArtist].forEach((element, index) => {
        if (element) {
            element.classList.remove('text-transition');
            element.offsetHeight;
            element.classList.add('text-transition');
            setTimeout(() => element.classList.remove('text-transition'), 800 + index * 100);
        }
    });
};

SpotifyLyricsPlayer.prototype.animateLyricsChange = function () {
    const lyricsContent = document.querySelector('.lyrics-content');
    if (lyricsContent) {
        lyricsContent.classList.remove('lyrics-changing');
        lyricsContent.offsetHeight;
        lyricsContent.classList.add('lyrics-changing');
        setTimeout(() => lyricsContent.classList.remove('lyrics-changing'), 800);
    }
};

SpotifyLyricsPlayer.prototype.updatePlayButtonAnimation = function (isPlaying) {
    const playBtn = document.querySelector('.play-btn');
    if (playBtn) playBtn.classList.toggle('playing', isPlaying);
};

SpotifyLyricsPlayer.prototype.updateProgressPulse = function (isPlaying) {
    const progressFill = document.querySelector('.progress-fill');
    if (progressFill) progressFill.classList.toggle('progress-pulse', isPlaying);

    // 通知动态背景系统播放状态变化
    if (window.dynamicBG) {
        window.dynamicBG.onPlayStateChange(isPlaying);
    }
};

SpotifyLyricsPlayer.prototype.addAlbumBreathingEffect = function (enabled) {
    const albumArt = document.querySelector('.album-art img, .album-art');
    if (albumArt) albumArt.classList.toggle('breathing', enabled);
};

// 頁面卸載時清理
window.addEventListener('beforeunload', () => {
    if (player) {
        player.stopTracking();
        player.stopPeriodicSessionCheck();
        console.log('🧹 播放器已清理');
    }
});

// 页面完全加载后再次检查是否需要自动登录
window.addEventListener('load', () => {
    setTimeout(() => {
        if (window.player) {
            // 不仅检查sessionId，还要检查页面状态
            const needsLogin = !window.player.sessionId ||
                document.querySelector('#login-btn, .login-btn, [href*="auth"]') ||
                (window.player.authSection && getComputedStyle(window.player.authSection).display !== 'none');

            if (needsLogin) {
                console.log('🔄 页面加载完成，检查是否需要自动登录...');
                window.player.scheduleAutoLogin();
            }
        }
    }, 2000);
});

// 页面变为可见时检查认证状态的邏輯已合併到上方統一的 visibilitychange 監聽器中，見該處註解。

// 即時統計功能
SpotifyLyricsPlayer.prototype.initLiveStats = function () {
    this.log('📊 初始化即時統計功能');

    this.localTotalDurationMs = 0;
    this.lastTickTime = Date.now();

    // 立即更新一次
    if (this.sessionId) {
        this.updateLiveStats();
    }

    // 設定定時更新 (每 5 秒，從伺服器獲取權威數據)
    this.liveStatsInterval = setInterval(() => {
        if (this.sessionId && !document.hidden) {
            this.updateLiveStats();
        }
    }, 5000);

    // 設定秒級跳動 (每 1 秒，本地樂觀更新)
    // 即使 Spotify 還沒回傳「已暫停」，我們也會繼續跳動，直到下次 API 同步時自動校正回來
    this.liveTickInterval = setInterval(() => {
        const now = Date.now();
        const delta = now - this.lastTickTime;
        this.lastTickTime = now;

        if (this.currentTrack?.isPlaying && this.localTotalDurationMs > 0) {
            this.localTotalDurationMs += delta;
            this.renderTotalTime(this.localTotalDurationMs);

            // 同時更新最近歷史中「正在播放」的那一項時長
            this.tickRecentHistoryCurrentItem(delta);
        }
    }, 1000);

    // 綁定面板事件
    document.getElementById('close-history-btn')?.addEventListener('click', () => {
        document.getElementById('recent-history-panel')?.classList.add('hidden');
    });

    document.getElementById('stats-btn')?.addEventListener('click', (e) => {
        e.preventDefault();
        const panel = document.getElementById('recent-history-panel');
        if (panel) {
            panel.classList.toggle('hidden');
            if (!panel.classList.contains('hidden')) {
                this.updateLiveStats(true);
            }
        }
    });
};

SpotifyLyricsPlayer.prototype.renderTotalTime = function (ms) {
    const totalTimeEl = document.getElementById('live-total-time');
    if (totalTimeEl) {
        const hours = Math.floor(ms / (1000 * 60 * 60));
        const minutes = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((ms % (1000 * 60)) / 1000);
        totalTimeEl.textContent = `${hours} 時 ${minutes} 分 ${seconds} 秒`;
    }
};

SpotifyLyricsPlayer.prototype.tickRecentHistoryCurrentItem = function (delta) {
    const firstItemDuration = document.querySelector('.history-item:first-child .history-duration');
    const firstItemName = document.querySelector('.history-item:first-child .history-track-name')?.textContent;

    // 如果最近歷史的第一項就是目前正在播放的歌，就讓它也一起跳動
    if (firstItemDuration && this.currentTrack && firstItemName === this.currentTrack.name) {
        // 解析目前顯示的時間 (M:SS)
        const parts = firstItemDuration.textContent.split(':');
        if (parts.length === 2) {
            let totalSeconds = parseInt(parts[0]) * 60 + parseInt(parts[1]);
            // 這裡我們暫存一個毫秒值在元素上，避免解析誤差
            if (!firstItemDuration.dataset.ms) {
                firstItemDuration.dataset.ms = totalSeconds * 1000;
            }

            let currentMs = parseInt(firstItemDuration.dataset.ms) + delta;
            firstItemDuration.dataset.ms = currentMs;

            const m = Math.floor(currentMs / 60000);
            const s = Math.floor((currentMs % 60000) / 1000);
            firstItemDuration.textContent = `${m}:${s.toString().padStart(2, '0')}`;
        }
    }
};

SpotifyLyricsPlayer.prototype.updateLiveStats = async function (force) {
    if (!this.sessionId) return;
    // 防堆積：上一支還沒回來就不再發。路徑卡住時舊邏輯每 5 秒
    // 堆一支 Pending，越堆越塞（2026-12-29 live 實測）。
    if (this._liveStatsInFlight) return;
    if (!force && this._liveStatsNextAllowedAt && Date.now() < this._liveStatsNextAllowedAt) return;
    this._liveStatsInFlight = true;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);
    try {
        const response = await fetch('/api/stats/listening?days=1', {
            headers: { 'X-Session-Id': this.sessionId },
            signal: controller.signal
        });

        if (!response.ok) throw new Error(`HTTP ${response.status}`);

        const data = await response.json();
        if (data.success) {
            // 平滑校正：計算伺服器與本地的差值，避免突然跳動
            const serverDuration = data.totalDurationMs;

            // 如果是首次載入（本地為 0）或尚未開始計時，直接同步
            if (this.localTotalDurationMs === 0) {
                this.localTotalDurationMs = serverDuration;
            } else {
                // 播放中才進行平滑校正
                const diff = serverDuration - this.localTotalDurationMs;

                // 只有當差值在合理範圍內（±30秒）才進行平滑校正
                // 如果差異太大（可能是重新載入頁面或長時間後台），直接同步
                if (Math.abs(diff) <= 30000) {
                    // 小差異（≤2秒）直接同步，大差異逐步調整
                    if (Math.abs(diff) <= 2000) {
                        this.localTotalDurationMs = serverDuration;
                    } else {
                        // 每次最多調整 3 秒，避免突然跳動
                        const adjustment = Math.sign(diff) * Math.min(Math.abs(diff), 3000);
                        this.localTotalDurationMs += adjustment;
                    }
                } else {
                    // 差異過大，直接同步
                    this.localTotalDurationMs = serverDuration;
                }
            }

            this.renderTotalTime(this.localTotalDurationMs);
            this.lastTickTime = Date.now(); // 同步後重置計時點

            const songCountEl = document.getElementById('live-song-count');
            if (songCountEl) {
                songCountEl.textContent = `${data.songCount}首`;
            }

            // 更新最近歷史面板
            this.updateRecentHistoryUI(data.history);
        }
        this._liveStatsFailures = 0;
        this._liveStatsNextAllowedAt = 0;
    } catch (error) {
        this._liveStatsFailures = (this._liveStatsFailures || 0) + 1;
        const backoff = (window.PlaybackLogic && typeof window.PlaybackLogic.statsBackoffMs === 'function')
            ? window.PlaybackLogic.statsBackoffMs(this._liveStatsFailures)
            : Math.min(5000 * Math.pow(2, this._liveStatsFailures), 60000);
        this._liveStatsNextAllowedAt = Date.now() + backoff;
        this.log(`❌ 更新即時統計失敗: ${error.message}，${Math.round(backoff / 1000)} 秒後再試`);
    } finally {
        clearTimeout(timeoutId);
        this._liveStatsInFlight = false;
    }
};

SpotifyLyricsPlayer.prototype.updateRecentHistoryUI = function (history) {
    const listEl = document.getElementById('recent-history-list');
    if (!listEl) return;

    if (!history || history.length === 0) {
        listEl.innerHTML = '<li class="history-item"><div class="history-item-info">暫無歷史數據</div></li>';
        return;
    }

    listEl.innerHTML = history.slice(0, 15).map(item => {
        const date = new Date(item.playedAt);
        const timeStr = `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;

        const dMs = item.durationMs || 0;
        const dMin = Math.floor(dMs / 60000);
        const dSec = Math.floor((dMs % 60000) / 1000);
        const durationStr = `${dMin}:${dSec.toString().padStart(2, '0')}`;

        return `
            <li class="history-item">
                <div class="history-item-info">
                    <span class="history-track-name">${this.escapeHtml(item.trackName)}</span>
                    <span class="history-artist-name">${this.escapeHtml(item.artistName)} • ${timeStr}</span>
                </div>
                <span class="history-duration">${durationStr}</span>
            </li>
        `;
    }).join('');
};

// URL变化时检查是否需要登录（处理SPA路由）
let lastUrl = location.href;
new MutationObserver(() => {
    const url = location.href;
    if (url !== lastUrl) {
        lastUrl = url;
        setTimeout(() => {
            if (window.player && (!window.player.sessionId || document.querySelector('#login-btn, .login-btn, [href*="auth"]'))) {
                console.log('🔄 URL变化，检查是否需要自动登录...');
                window.player.scheduleAutoLogin();
            }
        }, 1000);
    }
}).observe(document, { subtree: true, childList: true });
