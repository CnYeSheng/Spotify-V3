class SpotifyWebPlayer {
    constructor() {
        this.player = null;
        this.deviceId = null;
        this.isReady = false;
        this.accessToken = null;
        this.tokenRefreshTimer = null;

        this.log = (msg) => console.log(`[WebPlayer] ${msg}`);

        this._init();
    }

    _init() {
        window.onSpotifyWebPlaybackSDKReady = () => {
            this.log('SDK loaded, waiting for token...');
            this._waitForAuth();
        };

        // If SDK already loaded
        if (window.Spotify) {
            this._waitForAuth();
        }
    }

    _waitForAuth() {
        const check = () => {
            const sessionId = this._getSessionId();
            if (sessionId) {
                this._createPlayer();
            } else {
                setTimeout(check, 500);
            }
        };
        check();
    }

    _getSessionId() {
        // Try cookie-based session (same logic as main app)
        const params = new URLSearchParams(window.location.search);
        const fromUrl = params.get('session');
        if (fromUrl) return fromUrl;

        const match = document.cookie.match(/(?:^|;\s*)spotify_session=([^;]*)/);
        if (match) return decodeURIComponent(match[1]);

        return localStorage.getItem('spotify_session_id');
    }

    async _fetchToken() {
        try {
            const sessionId = this._getSessionId();
            const headers = {};
            if (sessionId) headers['X-Session-Id'] = sessionId;

            const res = await fetch('/api/web-player/token', {
                headers,
                credentials: 'same-origin'
            });

            if (!res.ok) {
                this.log(`Token fetch failed: ${res.status}`);
                return null;
            }

            const data = await res.json();
            this.accessToken = data.accessToken;
            return data.accessToken;
        } catch (e) {
            this.log(`Token fetch error: ${e.message}`);
            return null;
        }
    }

    async _createPlayer() {
        if (!window.Spotify) {
            this.log('Spotify SDK not loaded');
            return;
        }

        this.log('Creating Spotify.Player...');

        const savedVol = localStorage.getItem('spotify_player_volume');
        const initialVolume = savedVol !== null ? Math.max(0, Math.min(1, parseInt(savedVol) / 100)) : 0.5;

        this.player = new Spotify.Player({
            name: 'Spotify Lyrics Player (Web)',
            getOAuthToken: async (cb) => {
                const token = await this._fetchToken();
                if (token) {
                    cb(token);
                } else {
                    this.log('Failed to get token for player');
                }
            },
            volume: initialVolume
        });

        this.player.addListener('ready', ({ device_id }) => {
            this.deviceId = device_id;
            this.isReady = true;
            this.log(`Ready! Device ID: ${device_id}`);

            // Dispatch custom event for main app to pick up
            window.dispatchEvent(new CustomEvent('spotify-web-player-ready', {
                detail: { deviceId: device_id }
            }));

            this._startTokenRefresh();
        });

        this.player.addListener('not_ready', ({ device_id }) => {
            this.isReady = false;
            this.log(`Device ${device_id} went offline`);
        });

        this.player.addListener('player_state_changed', (state) => {
            if (!state) return;

            window.dispatchEvent(new CustomEvent('spotify-web-player-state', {
                detail: {
                    paused: state.paused,
                    position: state.position,
                    duration: state.duration,
                    track_window: state.track_window,
                    shuffle: state.shuffle,
                    repeat_mode: state.repeat_mode
                }
            }));
        });

        this.player.addListener('initialization_error', ({ message }) => {
            this.log(`Init error: ${message}`);
        });

        this.player.addListener('authentication_error', ({ message }) => {
            this.log(`Auth error: ${message}`);
        });

        this.player.addListener('account_error', ({ message }) => {
            this.log(`Account error: ${message}`);
            window.dispatchEvent(new CustomEvent('spotify-web-player-unavailable', {
                detail: { message }
            }));
        });

        this.player.addListener('playback_error', ({ message }) => {
            this.log(`Playback error: ${message}`);
        });

        const success = await this.player.connect();
        this.log(`Connect result: ${success}`);

        // 移除自動播放，避免載入時自動 resume
        // this.player.resume();
    }

    _startTokenRefresh() {
        // Refresh token every 30 minutes
        this.tokenRefreshTimer = setInterval(async () => {
            const token = await this._fetchToken();
            if (token) {
                this.log('Token refreshed via getOAuthToken callback');
            }
        }, 30 * 60 * 1000);
    }

    async transferPlayback(play = true) {
        if (!this.deviceId) {
            this.log('No device ID yet, cannot transfer');
            return false;
        }

        try {
            const sessionId = this._getSessionId();
            const headers = { 'Content-Type': 'application/json' };
            if (sessionId) headers['X-Session-Id'] = sessionId;

            const res = await fetch('/api/web-player/transfer', {
                method: 'PUT',
                headers,
                credentials: 'same-origin',
                body: JSON.stringify({ device_id: this.deviceId, play })
            });

            const data = await res.json();
            if (data.success) {
                this.log('Playback transferred to web player');
                return true;
            } else {
                this.log(`Transfer failed: ${data.error}`);
                return false;
            }
        } catch (e) {
            this.log(`Transfer error: ${e.message}`);
            return false;
        }
    }

    async play() {
        if (!this.player) return false;
        try {
            await this.player.resume();
            return true;
        } catch (e) {
            this.log(`Play error: ${e.message}`);
            return false;
        }
    }

    async pause() {
        if (!this.player) return false;
        try {
            await this.player.pause();
            return true;
        } catch (e) {
            this.log(`Pause error: ${e.message}`);
            return false;
        }
    }

    async nextTrack() {
        if (!this.player) return false;
        try {
            await this.player.nextTrack();
            return true;
        } catch (e) {
            this.log(`Next track error: ${e.message}`);
            return false;
        }
    }

    async previousTrack() {
        if (!this.player) return false;
        try {
            await this.player.previousTrack();
            return true;
        } catch (e) {
            this.log(`Previous track error: ${e.message}`);
            return false;
        }
    }

    async setVolume(percent) {
        if (!this.player) return false;
        try {
            await this.player.setVolume(percent / 100);
            return true;
        } catch (e) {
            this.log(`Set volume error: ${e.message}`);
            return false;
        }
    }

    async getVolume() {
        if (!this.player) return 0.5;
        try {
            return await this.player.getVolume();
        } catch (e) {
            return 0.5;
        }
    }

    async seek(positionMs) {
        if (!this.player) return false;
        try {
            await this.player.seek(positionMs);
            return true;
        } catch (e) {
            this.log(`Seek error: ${e.message}`);
            return false;
        }
    }

    async getCurrentState() {
        if (!this.player) return null;
        try {
            return await this.player.getCurrentState();
        } catch (e) {
            return null;
        }
    }

    disconnect() {
        if (this.tokenRefreshTimer) {
            clearInterval(this.tokenRefreshTimer);
        }
        if (this.player) {
            this.player.disconnect();
        }
    }

    async reconnect() {
        if (!this.player) return false;
        try {
            // 已就緒就直接返回
            if (this.isReady && this.deviceId) {
                this.log('SDK 已就緒');
                return true;
            }
            this.log('嘗試重新連接 SDK...');
            const connected = await this.player.connect();
            if (!connected) {
                this.log('SDK 連接失敗');
                return false;
            }
            // 等待最多 3 秒讓 ready 事件觸發
            for (let i = 0; i < 30; i++) {
                if (this.isReady && this.deviceId) {
                    this.log(`SDK 就緒: ${this.deviceId}`);
                    return true;
                }
                await new Promise(r => setTimeout(r, 100));
            }
            this.log('SDK 等待就緒逾時');
            return this.isReady && !!this.deviceId;
        } catch (e) {
            this.log(`重新連接失敗: ${e.message}`);
            return false;
        }
    }
}

window.spotifyWebPlayer = new SpotifyWebPlayer();
