/**
 * Music Downloader Module (音樂下載模組)
 * 支援 Spotify SDK 播放監聽、YouTube / YouTube Music 下載、網易雲音樂下載與線上預覽
 */
class MusicDownloader {
    constructor() {
        this.currentTrack = null;
        this.selectedSource = 'youtube'; // 'youtube' | 'netease' | 'all'
        this.searchResults = [];
        this.isSearching = false;
        this.previewAudio = new Audio();
        this.currentPreviewId = null;
        
        // 內錄相關
        this.mediaRecorder = null;
        this.recordedChunks = [];
        this.isRecording = false;
        this.recordTimer = null;
        this.recordSeconds = 0;

        this.init();
    }

    init() {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => this.bindEvents());
        } else {
            this.bindEvents();
        }

        // 監聽 Spotify Web Player SDK 狀態
        window.addEventListener('spotify-web-player-state', (e) => {
            const track = e.detail?.track_window?.current_track;
            if (track) {
                this.updateCurrentTrackFromSDK(track);
            }
        });

        // 預覽音訊結束監聽
        this.previewAudio.addEventListener('ended', () => {
            this.resetPreviewButtons();
        });
        this.previewAudio.addEventListener('pause', () => {
            this.resetPreviewButtons();
        });
        this.previewAudio.addEventListener('error', (err) => {
            console.error('音訊預覽載入失敗:', err);
            this.showToast('音訊預覽載入失敗，建議直接點擊下載', 'warning');
            this.resetPreviewButtons();
        });
    }

    bindEvents() {
        this.modal = document.getElementById('music-download-modal');
        this.triggerBtn = document.getElementById('download-music-btn');
        this.mobileTriggerBtn = document.getElementById('mobile-music-download');
        this.closeBtn = document.getElementById('close-music-download-modal');
        this.sourceTabs = document.querySelectorAll('.download-source-tab');
        this.searchInput = document.getElementById('music-download-search-input');
        this.searchBtn = document.getElementById('music-download-search-btn');
        this.resultsContainer = document.getElementById('music-download-results');
        this.currentTrackCover = document.getElementById('download-current-cover');
        this.currentTrackTitle = document.getElementById('download-current-title');
        this.currentTrackArtist = document.getElementById('download-current-artist');
        this.quickDownloadBtn = document.getElementById('download-current-quick-btn');
        this.selectorPill = document.getElementById('download-tab-pill');

        // 打開/關閉模態框
        if (this.triggerBtn) {
            this.triggerBtn.addEventListener('click', () => this.openModal());
        }

        if (this.mobileTriggerBtn) {
            this.mobileTriggerBtn.addEventListener('click', () => this.openModal());
        }

        if (this.closeBtn) {
            this.closeBtn.addEventListener('click', () => this.closeModal());
        }

        if (this.modal) {
            this.modal.addEventListener('click', (e) => {
                if (e.target === this.modal) this.closeModal();
            });
        }

        // 來源 Tab 切換
        this.sourceTabs.forEach(tab => {
            tab.addEventListener('click', () => {
                const source = tab.getAttribute('data-source');
                this.setSource(source, tab);
            });
        });

        // 搜尋功能
        if (this.searchBtn) {
            this.searchBtn.addEventListener('click', () => {
                const query = this.searchInput?.value?.trim();
                if (query) this.searchMusic(query);
            });
        }

        if (this.searchInput) {
            this.searchInput.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    const query = this.searchInput.value.trim();
                    if (query) this.searchMusic(query);
                }
            });
        }

        // 當前曲目一鍵下載
        if (this.quickDownloadBtn) {
            this.quickDownloadBtn.addEventListener('click', () => {
                this.quickDownloadCurrentTrack();
            });
        }

        // 錄製音訊按鈕 (若存在)
        const recordBtn = document.getElementById('download-record-tab-btn');
        if (recordBtn) {
            recordBtn.addEventListener('click', () => this.toggleTabAudioRecording());
        }
    }

    /**
     * 從 SDK 同步當前曲目
     */
    updateCurrentTrackFromSDK(sdkTrack) {
        if (!sdkTrack) return;
        this.currentTrack = {
            id: sdkTrack.id,
            title: sdkTrack.name,
            artist: sdkTrack.artists?.map(a => a.name).join(', ') || '',
            album: sdkTrack.album?.name || '',
            duration: Math.round((sdkTrack.duration_ms || 0) / 1000),
            coverArt: sdkTrack.album?.images?.[0]?.url || ''
        };
        this.renderCurrentTrackHeader();
    }

    /**
     * 從主播放器實例取得當前曲目
     */
    syncCurrentTrack() {
        if (window.player && window.player.currentTrack) {
            const pt = window.player.currentTrack;
            this.currentTrack = {
                id: pt.id || '',
                title: pt.name || pt.title || '未知曲目',
                artist: pt.artist || '未知歌手',
                album: pt.album || '',
                duration: pt.duration ? Math.round(pt.duration / 1000) : 0,
                coverArt: pt.coverArt || pt.albumCover || ''
            };
        } else if (window.spotifyWebPlayer && window.spotifyWebPlayer.player) {
            window.spotifyWebPlayer.getCurrentState().then(state => {
                if (state?.track_window?.current_track) {
                    this.updateCurrentTrackFromSDK(state.track_window.current_track);
                }
            });
        }
        this.renderCurrentTrackHeader();
    }

    renderCurrentTrackHeader() {
        if (!this.currentTrackTitle) return;

        if (this.currentTrack && this.currentTrack.title) {
            this.currentTrackTitle.textContent = this.currentTrack.title;
            this.currentTrackArtist.textContent = this.currentTrack.artist || '未知歌手';
            if (this.currentTrackCover && this.currentTrack.coverArt) {
                this.currentTrackCover.src = this.currentTrack.coverArt;
                this.currentTrackCover.style.display = 'block';
            }
            if (this.searchInput && !this.searchInput.value) {
                this.searchInput.value = `${this.currentTrack.artist} - ${this.currentTrack.title}`;
            }
        } else {
            this.currentTrackTitle.textContent = '尚未播放音樂';
            this.currentTrackArtist.textContent = '請從 Spotify 播放或於下方直接搜尋';
        }
    }

    openModal() {
        this.syncCurrentTrack();
        if (this.modal) {
            this.modal.style.display = 'flex';
            requestAnimationFrame(() => {
                this.modal.classList.add('show');
                this.updatePillPosition();
            });
        }

        // 如果有當前曲目且尚未搜尋，自動搜尋
        if (this.currentTrack && this.currentTrack.title && (!this.searchResults || this.searchResults.length === 0)) {
            const query = `${this.currentTrack.artist} ${this.currentTrack.title}`.trim();
            if (this.searchInput) this.searchInput.value = query;
            this.searchMusic(query);
        }
    }

    closeModal() {
        if (this.modal) {
            this.modal.classList.remove('show');
            setTimeout(() => {
                this.modal.style.display = 'none';
            }, 300);
        }
        this.stopPreview();
    }

    setSource(source, targetTabEl) {
        this.selectedSource = source;
        this.sourceTabs.forEach(t => t.classList.remove('active'));
        if (targetTabEl) {
            targetTabEl.classList.add('active');
            this.updatePillPosition(targetTabEl);
        }

        const query = this.searchInput?.value?.trim() || 
            (this.currentTrack ? `${this.currentTrack.artist} ${this.currentTrack.title}` : '');
        if (query) {
            this.searchMusic(query);
        }
    }

    updatePillPosition(activeTab) {
        if (!this.selectorPill) return;
        const tab = activeTab || document.querySelector('.download-source-tab.active');
        if (tab && tab.parentElement) {
            const container = tab.parentElement;
            this.selectorPill.style.width = `${tab.offsetWidth}px`;
            this.selectorPill.style.left = `${tab.offsetLeft}px`;
        }
    }

    async searchMusic(query) {
        if (!query || this.isSearching) return;
        this.isSearching = true;
        this.stopPreview();

        if (this.resultsContainer) {
            this.resultsContainer.innerHTML = `
                <div class="download-loading-state">
                    <div class="download-spinner"></div>
                    <p>正在搜尋「${this.escapeHtml(query)}」的最佳音源...</p>
                </div>
            `;
        }

        try {
            const encodedQuery = encodeURIComponent(query);
            const res = await fetch(`/api/music-download/search?query=${encodedQuery}&source=${this.selectedSource}&limit=8`);
            const data = await res.json();

            if (data.success && data.results && data.results.length > 0) {
                this.searchResults = data.results;
                this.renderResults(data.results);
            } else {
                this.resultsContainer.innerHTML = `
                    <div class="download-empty-state">
                        <div class="empty-icon">🔍</div>
                        <p>未找到相關音樂，請嘗試其他關鍵字或切換搜尋來源</p>
                    </div>
                `;
            }
        } catch (e) {
            console.error('搜尋音樂失敗:', e);
            if (this.resultsContainer) {
                this.resultsContainer.innerHTML = `
                    <div class="download-empty-state">
                        <div class="empty-icon">⚠️</div>
                        <p>搜尋失敗: ${this.escapeHtml(e.message)}</p>
                    </div>
                `;
            }
        } finally {
            this.isSearching = false;
        }
    }

    renderResults(items) {
        if (!this.resultsContainer) return;

        let html = '<div class="download-songs-list">';
        items.forEach((item, index) => {
            const isYouTube = item.source === 'youtube';
            const sourceBadge = isYouTube 
                ? '<span class="source-badge youtube">YouTube</span>' 
                : '<span class="source-badge netease">網易雲</span>';

            html += `
                <div class="download-song-item" data-index="${index}">
                    <div class="song-thumb-wrapper">
                        <img src="${this.escapeHtml(item.thumbnail)}" alt="cover" class="song-thumb" onerror="this.src='/icon-192.png'">
                        <button class="preview-play-btn" data-index="${index}" title="試聽預覽">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M8 5v14l11-7z"/>
                            </svg>
                        </button>
                    </div>
                    <div class="song-meta">
                        <div class="song-title-row">
                            <span class="song-title" title="${this.escapeHtml(item.title)}">${this.escapeHtml(item.title)}</span>
                            ${sourceBadge}
                        </div>
                        <div class="song-artist-row">
                            <span class="song-artist">${this.escapeHtml(item.artist)}</span>
                            <span class="song-duration">⏱️ ${item.durationStr || '--:--'}</span>
                        </div>
                    </div>
                    <div class="song-actions">
                        <button class="download-action-btn" data-index="${index}" title="下載高音質 MP3">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/>
                            </svg>
                            <span>下載 MP3</span>
                        </button>
                    </div>
                </div>
            `;
        });
        html += '</div>';

        this.resultsContainer.innerHTML = html;

        // 綁定項目點擊事件
        this.resultsContainer.querySelectorAll('.preview-play-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const idx = parseInt(btn.getAttribute('data-index'));
                const item = this.searchResults[idx];
                if (item) this.togglePreview(item, btn);
            });
        });

        this.resultsContainer.querySelectorAll('.download-action-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const idx = parseInt(btn.getAttribute('data-index'));
                const item = this.searchResults[idx];
                if (item) this.downloadTrack(item, btn);
            });
        });
    }

    /**
     * 播放/停止音訊預覽
     */
    async togglePreview(item, btnEl) {
        if (this.currentPreviewId === item.id && !this.previewAudio.paused) {
            this.stopPreview();
            return;
        }

        this.stopPreview();
        this.currentPreviewId = item.id;
        
        btnEl.classList.add('playing');
        btnEl.innerHTML = `
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/>
            </svg>
        `;

        try {
            const previewUrl = `/api/music-download/preview?id=${encodeURIComponent(item.id)}&source=${item.source}`;
            this.previewAudio.src = previewUrl;
            await this.previewAudio.play();
            this.showToast(`正在試聽: ${item.title}`, 'info');
        } catch (e) {
            console.error('播放預覽失敗:', e);
            this.resetPreviewButtons();
        }
    }

    stopPreview() {
        if (this.previewAudio) {
            this.previewAudio.pause();
            this.previewAudio.src = '';
        }
        this.currentPreviewId = null;
        this.resetPreviewButtons();
    }

    resetPreviewButtons() {
        if (!this.resultsContainer) return;
        this.resultsContainer.querySelectorAll('.preview-play-btn').forEach(btn => {
            btn.classList.remove('playing');
            btn.innerHTML = `
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M8 5v14l11-7z"/>
                </svg>
            `;
        });
    }

    /**
     * 一鍵快速下載當前歌曲
     */
    async quickDownloadCurrentTrack() {
        this.syncCurrentTrack();
        if (!this.currentTrack || !this.currentTrack.title) {
            this.showToast('目前沒有播放中的歌曲', 'warning');
            return;
        }

        const btn = this.quickDownloadBtn;
        const originalText = btn.innerHTML;
        btn.disabled = true;
        btn.innerHTML = `<span class="download-mini-spinner"></span> 處理中...`;

        try {
            this.showToast(`正在轉碼「${this.currentTrack.title}」高音質 MP3...`, 'info');
            
            const filename = `${this.currentTrack.artist} - ${this.currentTrack.title}.mp3`;
            const downloadUrl = `/api/music-download/download?id=${encodeURIComponent(`ytsearch1:${this.currentTrack.artist} ${this.currentTrack.title} audio`)}&source=youtube&title=${encodeURIComponent(this.currentTrack.title)}&artist=${encodeURIComponent(this.currentTrack.artist)}&album=${encodeURIComponent(this.currentTrack.album || '')}`;

            await this.downloadFileAsBlob(downloadUrl, filename, (status) => {
                btn.innerHTML = `<span class="download-mini-spinner"></span> ${status}`;
            });

            this.showToast(`🎉「${this.currentTrack.title}」已成功下載儲存！`, 'success');
        } catch (e) {
            console.error('一鍵下載失敗:', e);
            this.showToast(`下載失敗: ${e.message}`, 'error');
        } finally {
            btn.disabled = false;
            btn.innerHTML = originalText;
        }
    }

    /**
     * 下載特定搜尋項目
     */
    async downloadTrack(item, btnEl) {
        if (!item) return;

        const originalHtml = btnEl.innerHTML;
        btnEl.disabled = true;
        btnEl.innerHTML = `<span class="download-mini-spinner"></span> 轉碼中...`;

        this.showToast(`正在處理「${item.title}」音訊轉碼...`, 'info');

        try {
            const filename = `${item.artist} - ${item.title}.mp3`;
            const downloadUrl = `/api/music-download/download?id=${encodeURIComponent(item.id)}&source=${item.source}&title=${encodeURIComponent(item.title)}&artist=${encodeURIComponent(item.artist)}&album=${encodeURIComponent(item.album || '')}&coverUrl=${encodeURIComponent(item.thumbnail || '')}`;

            await this.downloadFileAsBlob(downloadUrl, filename, (status) => {
                btnEl.innerHTML = `<span class="download-mini-spinner"></span> ${status}`;
            });

            this.showToast(`🎉「${item.title}」已成功下載儲存！`, 'success');
        } catch (e) {
            console.error('下載音訊失敗:', e);
            this.showToast(`下載失敗: ${e.message}`, 'error');
        } finally {
            btnEl.disabled = false;
            btnEl.innerHTML = originalHtml;
        }
    }

    /**
     * 透過 Fetch Blob 下載檔案 (防止瀏覽器安全策略與組織網路中斷下載)
     */
    async downloadFileAsBlob(url, filename, progressCallback) {
        if (progressCallback) progressCallback('正在提取音訊...');
        
        const response = await fetch(url);
        if (!response.ok) {
            let errorMsg = `伺服器回應錯誤 (${response.status})`;
            try {
                const errJson = await response.json();
                if (errJson && errJson.error) errorMsg = errJson.error;
            } catch (e) { }
            throw new Error(errorMsg);
        }

        if (progressCallback) progressCallback('即將完成...');
        const blob = await response.blob();
        
        if (blob.size === 0) {
            throw new Error('下載的音訊檔案為空');
        }

        // 透過本機 Blob URL 觸發儲存 (避開瀏覽器組織安全政策與連線超時)
        const blobUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = blobUrl;
        a.download = filename;
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();
        
        setTimeout(() => {
            document.body.removeChild(a);
            URL.revokeObjectURL(blobUrl);
        }, 3000);
    }

    /**
     * 錄製瀏覽器分頁音訊 (Web Audio / MediaRecorder)
     */
    async toggleTabAudioRecording() {
        if (this.isRecording) {
            this.stopTabAudioRecording();
            return;
        }

        try {
            const stream = await navigator.mediaDevices.getDisplayMedia({
                video: true,
                audio: {
                    echoCancellation: false,
                    noiseSuppression: false,
                    sampleRate: 44100
                }
            });

            const audioTrack = stream.getAudioTracks()[0];
            if (!audioTrack) {
                stream.getTracks().forEach(t => t.stop());
                this.showToast('未選取音訊分頁，請勾選「分享分頁音訊」', 'warning');
                return;
            }

            const audioStream = new MediaStream([audioTrack]);
            this.mediaRecorder = new MediaRecorder(audioStream, {
                mimeType: MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : ''
            });

            this.recordedChunks = [];
            this.mediaRecorder.ondataavailable = (e) => {
                if (e.data && e.data.size > 0) {
                    this.recordedChunks.push(e.data);
                }
            };

            this.mediaRecorder.onstop = () => {
                stream.getTracks().forEach(t => t.stop());
                const blob = new Blob(this.recordedChunks, { type: 'audio/webm' });
                const blobUrl = URL.createObjectURL(blob);
                const title = this.currentTrack ? `${this.currentTrack.artist} - ${this.currentTrack.title}` : 'Spotify_Recording';
                this.triggerBrowserDownload(blobUrl, `${title}_Recorded.webm`);
                this.showToast('錄音完成，已自動下載錄音檔！', 'success');
                this.resetRecordingUI();
            };

            this.mediaRecorder.start(1000);
            this.isRecording = true;
            this.recordSeconds = 0;
            this.updateRecordingUI(true);

            this.recordTimer = setInterval(() => {
                this.recordSeconds++;
                const mins = String(Math.floor(this.recordSeconds / 60)).padStart(2, '0');
                const secs = String(this.recordSeconds % 60).padStart(2, '0');
                const timeEl = document.getElementById('record-duration-timer');
                if (timeEl) timeEl.textContent = `${mins}:${secs}`;
            }, 1000);

            this.showToast('已開始錄製分頁音訊，播放完畢請點擊停止', 'info');

            // 當使用者手動停止分享時
            audioTrack.onended = () => {
                if (this.isRecording) this.stopTabAudioRecording();
            };

        } catch (e) {
            console.error('啟動錄音失敗:', e);
            this.showToast(`無法啟動錄音: ${e.message}`, 'error');
        }
    }

    stopTabAudioRecording() {
        if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
            this.mediaRecorder.stop();
        }
        this.isRecording = false;
        if (this.recordTimer) {
            clearInterval(this.recordTimer);
            this.recordTimer = null;
        }
        this.resetRecordingUI();
    }

    updateRecordingUI(recording) {
        const btn = document.getElementById('download-record-tab-btn');
        const timerWrap = document.getElementById('record-timer-wrapper');
        if (btn) {
            btn.classList.toggle('recording', recording);
            btn.innerHTML = recording 
                ? `<span class="rec-dot active"></span> 停止錄音` 
                : `<span>🎙️ 錄製當前播放 (內錄)</span>`;
        }
        if (timerWrap) {
            timerWrap.style.display = recording ? 'flex' : 'none';
        }
    }

    resetRecordingUI() {
        this.updateRecordingUI(false);
    }

    showToast(message, type = 'info') {
        if (window.player && typeof window.player.showToast === 'function') {
            window.player.showToast(message, type);
            return;
        }

        // 獨立 Toast 提示
        const toast = document.createElement('div');
        toast.className = `music-download-toast ${type}`;
        toast.textContent = message;
        document.body.appendChild(toast);
        requestAnimationFrame(() => toast.classList.add('show'));
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 300);
        }, 3500);
    }

    escapeHtml(str) {
        if (!str) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }
}

// 實例化並全域導出
window.musicDownloader = new MusicDownloader();
