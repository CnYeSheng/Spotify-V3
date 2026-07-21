// player-enhancements.js
// 新增功能：鍵盤快捷鍵、自動滾動速度、歌詞字數統計、多格式匯出、搜尋歷史、karaoke 模式、歌詞翻譯、播放歷史

document.addEventListener('DOMContentLoaded', function() {
    if (typeof SpotifyLyricsPlayer !== 'undefined') {
        initPlayerEnhancements();
    } else {
        setTimeout(() => {
            if (typeof SpotifyLyricsPlayer !== 'undefined') {
                initPlayerEnhancements();
            }
        }, 1000);
    }
});

function initPlayerEnhancements() {
    console.log('✨ 初始化播放器增強功能');

    // =================
    // 1. 鍵盤快捷鍵
    // =================
    SpotifyLyricsPlayer.prototype.initKeyboardShortcuts = function() {
        document.addEventListener('keydown', (e) => {
            // 不在輸入框中時才處理快捷鍵
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable) return;

            switch(e.key) {
                case ' ':
                    e.preventDefault();
                    this.handlePlayPause();
                    break;
                case 'ArrowLeft':
                    e.preventDefault();
                    this.adjustLyricsOffset(-500);
                    this.showOffsetMessage();
                    break;
                case 'ArrowRight':
                    e.preventDefault();
                    this.adjustLyricsOffset(500);
                    this.showOffsetMessage();
                    break;
                case 'ArrowUp':
                    e.preventDefault();
                    this.adjustVolume(5);
                    break;
                case 'ArrowDown':
                    e.preventDefault();
                    this.adjustVolume(-5);
                    break;
                case 'n':
                    if (!e.ctrlKey && !e.metaKey) {
                        e.preventDefault();
                        this.handleNext();
                    }
                    break;
                case 'p':
                    if (!e.ctrlKey && !e.metaKey) {
                        e.preventDefault();
                        this.handlePrevious();
                    }
                    break;
                case 'r':
                    if (!e.ctrlKey && !e.metaKey) {
                        e.preventDefault();
                        this.resetLyricsOffset();
                    }
                    break;
                case 'm':
                    if (!e.ctrlKey && !e.metaKey) {
                        e.preventDefault();
                        this.toggleMute();
                    }
                    break;
                case 'f':
                    if (!e.ctrlKey && !e.metaKey) {
                        e.preventDefault();
                        this.toggleFullscreenLyrics();
                    }
                    break;
                case '1':
                    if (e.ctrlKey || e.metaKey) {
                        e.preventDefault();
                        this.adjustLyricsOffset(-1000);
                        this.showOffsetMessage();
                    }
                    break;
                case '2':
                    if (e.ctrlKey || e.metaKey) {
                        e.preventDefault();
                        this.adjustLyricsOffset(1000);
                        this.showOffsetMessage();
                    }
                    break;
            }
        });
        this.log('⌨️ 鍵盤快捷鍵已啟用');
    };

    // 音量調整
    SpotifyLyricsPlayer.prototype.adjustVolume = function(delta) {
        if (window.spotifyWebPlayer && window.spotifyWebPlayer.player) {
            window.spotifyWebPlayer.player.getVolume().then(vol => {
                const newVol = Math.max(0, Math.min(100, Math.round(vol * 100) + delta));
                window.spotifyWebPlayer.setVolume(newVol);
                localStorage.setItem('spotify_player_volume', newVol);
                this.showVolumeToast(newVol);
            });
        }
    };

    // 靜音切換
    SpotifyLyricsPlayer.prototype.toggleMute = function() {
        if (window.spotifyWebPlayer && window.spotifyWebPlayer.player) {
            window.spotifyWebPlayer.player.getVolume().then(vol => {
                if (vol > 0) {
                    this._savedVolume = vol;
                    window.spotifyWebPlayer.setVolume(0);
                    this.showVolumeToast(0);
                } else {
                    window.spotifyWebPlayer.setVolume(this._savedVolume || 0.5);
                    this.showVolumeToast(Math.round((this._savedVolume || 0.5) * 100));
                }
            });
        }
    };

    // 音量 Toast
    SpotifyLyricsPlayer.prototype.showVolumeToast = function(vol) {
        let toast = document.getElementById('volume-toast');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'volume-toast';
            toast.style.cssText = `
                position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%);
                background: rgba(0,0,0,0.8); color: white; padding: 20px 30px;
                border-radius: 12px; font-size: 24px; z-index: 10000;
                pointer-events: none; opacity: 0; transition: opacity 0.2s;
            `;
            document.body.appendChild(toast);
        }
        toast.textContent = `🔊 ${vol}%`;
        toast.style.opacity = '1';
        clearTimeout(this._volumeToastTimeout);
        this._volumeToastTimeout = setTimeout(() => { toast.style.opacity = '0'; }, 1500);
    };

    // 全屏歌詞切換
    SpotifyLyricsPlayer.prototype.toggleFullscreenLyrics = function() {
        window.open('/lyrics', '_blank');
    };

    // =================
    // 2. 自動滾動速度調整
    // =================
    SpotifyLyricsPlayer.prototype.scrollSpeed = 1; // 1 = 正常, 0.5 = 慢, 2 = 快

    SpotifyLyricsPlayer.prototype.initScrollSpeedControl = function() {
        const controlsDiv = document.querySelector('.lyrics-header');
        if (!controlsDiv) return;

        const speedBtn = document.createElement('button');
        speedBtn.id = 'scroll-speed-btn';
        speedBtn.className = 'control-btn';
        speedBtn.title = '調整自動滾動速度';
        speedBtn.innerHTML = '⚡';
        speedBtn.style.cssText = 'font-size: 14px; padding: 4px 8px;';

        let speeds = [0.5, 1, 1.5, 2];
        let speedIndex = 1;

        speedBtn.addEventListener('click', () => {
            speedIndex = (speedIndex + 1) % speeds.length;
            this.scrollSpeed = speeds[speedIndex];
            speedBtn.textContent = `⚡${speeds[speedIndex]}x`;
            this.showSuccessMessage(`滾動速度: ${speeds[speedIndex]}x`);
        });

        controlsDiv.appendChild(speedBtn);
    };

    // 修改自動滾動邏輯
    const originalUpdateLyricsHighlight = SpotifyLyricsPlayer.prototype.updateLyricsHighlight;
    SpotifyLyricsPlayer.prototype.updateLyricsHighlight = function(currentTime) {
        originalUpdateLyricsHighlight.call(this, currentTime);

        // 應用滾動速度
        if (this.scrollSpeed !== 1 && this.autoScroll) {
            const lines = this.lyricsContent?.querySelectorAll('.lyrics-line');
            if (lines && lines.length > 0) {
                const activeLine = this.lyricsContent.querySelector('.lyrics-line.active');
                if (activeLine) {
                    const offset = (1 - this.scrollSpeed) * 100;
                    activeLine.style.transform = `translateY(${offset}px)`;
                }
            }
        }
    };

    // =================
    // 3. 歌詞字數統計
    // =================
    SpotifyLyricsPlayer.prototype.getLyricsStats = function() {
        if (!this.lyrics || this.lyrics.length === 0) return null;

        let totalChars = 0;
        let totalWords = 0;
        let chineseChars = 0;
        let englishWords = 0;

        this.lyrics.forEach(line => {
            const text = line.text || '';
            totalChars += text.length;

            // 計算中文字數
            const chinese = text.match(/[\u4e00-\u9fff\u3400-\u4dbf]/g);
            if (chinese) chineseChars += chinese.length;

            // 計算英文單詞
            const english = text.match(/[a-zA-Z]+/g);
            if (english) englishWords += english.length;
        });

        totalWords = chineseChars + englishWords;

        return {
            lines: this.lyrics.length,
            totalChars,
            chineseChars,
            englishWords,
            totalWords,
            withTiming: this.lyrics.filter(l => l.time !== undefined).length,
            withWords: this.lyrics.filter(l => l.words && l.words.length > 0).length
        };
    };

    SpotifyLyricsPlayer.prototype.showLyricsStats = function() {
        const stats = this.getLyricsStats();
        if (!stats) {
            this.showErrorMessage('沒有歌詞可統計');
            return;
        }

        const msg = `📊 歌詞統計\n` +
            `行數: ${stats.lines}\n` +
            `總字數: ${stats.totalChars}\n` +
            `中文字: ${stats.chineseChars}  英文詞: ${stats.englishWords}\n` +
            `帶時間戳: ${stats.withTiming} 行\n` +
            `帶逐字: ${stats.withWords} 行`;

        this.showSuccessMessage(msg);
    };

    // =================
    // 4. 多格式匯出
    // =================
    SpotifyLyricsPlayer.prototype.exportLyricsAs = function(format) {
        if (!this.lyrics || this.lyrics.length === 0) {
            this.showErrorMessage('沒有可匯出的歌詞');
            return;
        }

        let content = '';
        let filename = `${this.currentTrack?.artist || 'unknown'} - ${this.currentTrack?.name || 'unknown'}`;
        let mimeType = 'text/plain';

        switch(format) {
            case 'lrc':
                content = this.toLRC();
                filename += '.lrc';
                break;
            case 'srt':
                content = this.toSRT();
                filename += '.srt';
                break;
            case 'ass':
                content = this.toASS();
                filename += '.ass';
                break;
            case 'text':
            default:
                content = this.toPlainText();
                filename += '.txt';
                break;
        }

        this.downloadFile(content, filename, mimeType);
        this.showSuccessMessage(`已匯出 ${format.toUpperCase()} 格式`);
    };

    SpotifyLyricsPlayer.prototype.toLRC = function() {
        let lrc = '';
        if (this.currentTrack) {
            lrc += `[ti:${this.currentTrack.name}]\n`;
            lrc += `[ar:${this.currentTrack.artist}]\n`;
            lrc += `[al:${this.currentTrack.album || ''}]\n`;
        }
        this.lyrics.forEach(line => {
            if (line.time !== undefined) {
                const min = Math.floor(line.time / 60000);
                const sec = Math.floor((line.time % 60000) / 1000);
                const ms = Math.floor((line.time % 1000) / 10);
                lrc += `[${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}.${String(ms).padStart(2, '0')}]${line.text}\n`;
            } else {
                lrc += `${line.text}\n`;
            }
        });
        return lrc;
    };

    SpotifyLyricsPlayer.prototype.toSRT = function() {
        let srt = '';
        let index = 1;
        this.lyrics.forEach((line, i) => {
            if (line.time !== undefined) {
                const start = this.formatSRTTime(line.time);
                const nextTime = this.lyrics[i + 1]?.time || (line.time + 3000);
                const end = this.formatSRTTime(nextTime);
                srt += `${index}\n${start} --> ${end}\n${line.text}\n\n`;
                index++;
            }
        });
        return srt;
    };

    SpotifyLyricsPlayer.prototype.toASS = function() {
        let ass = '[Script Info]\nTitle: Lyrics\nScriptType: v4.00+\n\n[V4+ Styles]\nFormat: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding\nStyle: Default,Arial,48,&H00FFFFFF,&H000000FF,&H00000000,&H00000000,0,0,0,0,100,100,0,0,1,2,2,2,10,10,10,1\n\n[Events]\nFormat: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text\n';
        this.lyrics.forEach((line, i) => {
            if (line.time !== undefined) {
                const start = this.formatASSTime(line.time);
                const nextTime = this.lyrics[i + 1]?.time || (line.time + 3000);
                const end = this.formatASSTime(nextTime);
                ass += `Dialogue: 0,${start},${end},Default,,0,0,0,,${line.text}\n`;
            }
        });
        return ass;
    };

    SpotifyLyricsPlayer.prototype.toPlainText = function() {
        return this.lyrics.map(l => l.text).join('\n');
    };

    SpotifyLyricsPlayer.prototype.formatSRTTime = function(ms) {
        const h = Math.floor(ms / 3600000);
        const m = Math.floor((ms % 3600000) / 60000);
        const s = Math.floor((ms % 60000) / 1000);
        const ml = Math.floor((ms % 1000) / 10);
        return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')},${String(ml).padStart(2,'0')}`;
    };

    SpotifyLyricsPlayer.prototype.formatASSTime = function(ms) {
        const h = Math.floor(ms / 3600000);
        const m = Math.floor((ms % 3600000) / 60000);
        const s = Math.floor((ms % 60000) / 1000);
        const cs = Math.floor((ms % 1000) / 10);
        return `${h}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}.${String(cs).padStart(2,'0')}`;
    };

    SpotifyLyricsPlayer.prototype.downloadFile = function(content, filename, mimeType) {
        const blob = new Blob([content], { type: mimeType });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    // =================
    // 5. 搜尋歷史
    // =================
    SpotifyLyricsPlayer.prototype.searchHistory = JSON.parse(localStorage.getItem('lyrics_search_history') || '[]');

    SpotifyLyricsPlayer.prototype.addToSearchHistory = function(query, results) {
        const entry = { query, timestamp: Date.now(), resultCount: results?.length || 0 };
        this.searchHistory = [entry, ...this.searchHistory.filter(h => h.query !== query)].slice(0, 20);
        localStorage.setItem('lyrics_search_history', JSON.stringify(this.searchHistory));
    };

    SpotifyLyricsPlayer.prototype.clearSearchHistory = function() {
        this.searchHistory = [];
        localStorage.removeItem('lyrics_search_history');
        this.showSuccessMessage('搜尋歷史已清除');
    };

    // =================
    // 6. Karaoke 模式（逐字填充效果）
    // =================
    SpotifyLyricsPlayer.prototype.karaokeMode = false;

    SpotifyLyricsPlayer.prototype.toggleKaraokeMode = function() {
        this.karaokeMode = !this.karaokeMode;
        this.showSuccessMessage(this.karaokeMode ? '🎤 Karaoke 模式已開啟' : '🎤 Karaoke 模式已關閉');
        this.updateLyricsHighlight(this.getCurrentProgress() + this.lyricsTimeOffset);
    };

    // 修改歌詞高亮以支援 karaoke 模式
    const originalHighlightLine = SpotifyLyricsPlayer.prototype.highlightLyricLine;
    if (originalHighlightLine) {
        SpotifyLyricsPlayer.prototype.highlightLyricLine = function(lineEl, isActive) {
            originalHighlightLine.call(this, lineEl, isActive);
            if (this.karaokeMode && isActive && lineEl.dataset.words) {
                this.animateKaraokeLine(lineEl);
            }
        };
    }

    SpotifyLyricsPlayer.prototype.animateKaraokeLine = function(lineEl) {
        const words = JSON.parse(lineEl.dataset.words || '[]');
        if (words.length === 0) return;

        const wordEls = lineEl.querySelectorAll('.lyric-word');
        wordEls.forEach(w => w.classList.remove('played'));

        words.forEach((word, i) => {
            setTimeout(() => {
                if (wordEls[i]) wordEls[i].classList.add('played');
            }, word.start || i * 200);
        });
    };

    // =================
    // 7. 歌詞翻譯雙語顯示
    // =================
    SpotifyLyricsPlayer.prototype.showTranslation = false;
    SpotifyLyricsPlayer.prototype.lyricsTranslation = [];

    SpotifyLyricsPlayer.prototype.toggleTranslation = function() {
        this.showTranslation = !this.showTranslation;
        this.displayLyrics();
        this.showSuccessMessage(this.showTranslation ? '🌐 雙語顯示已開啟' : '🌐 雙語顯示已關閉');
    };

    // =================
    // 8. 播放歷史時間線
    // =================
    SpotifyLyricsPlayer.prototype.playbackHistory = JSON.parse(localStorage.getItem('playback_history') || '[]');

    SpotifyLyricsPlayer.prototype.recordPlayback = function(track) {
        if (!track || !track.id) return;
        const entry = {
            id: track.id,
            name: track.name,
            artist: track.artist,
            album: track.album,
            image: track.image,
            timestamp: Date.now()
        };
        this.playbackHistory = [entry, ...this.playbackHistory.filter(h => h.id !== track.id)].slice(0, 100);
        localStorage.setItem('playback_history', JSON.stringify(this.playbackHistory));
    };

    SpotifyLyricsPlayer.prototype.showPlaybackTimeline = function() {
        const history = this.playbackHistory.slice(0, 20);
        if (history.length === 0) {
            this.showSuccessMessage('暫無播放歷史');
            return;
        }

        // 按日期分組
        const groups = {};
        history.forEach(h => {
            const date = new Date(h.timestamp).toLocaleDateString('zh-TW');
            if (!groups[date]) groups[date] = [];
            groups[date].push(h);
        });

        let msg = '🎵 最近播放:\n';
        Object.entries(groups).forEach(([date, items]) => {
            msg += `\n📅 ${date}:\n`;
            items.forEach(item => {
                const time = new Date(item.timestamp).toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit' });
                msg += `  ${time} - ${item.artist} - ${item.name}\n`;
            });
        });

        this.showSuccessMessage(msg);
    };

    // =================
    // 初始化所有功能
    // =================
    const player = window.player || document.querySelector('[data-player]')?.__vue__?.$refs?.player;
    if (player) {
        player.initKeyboardShortcuts();
        player.initScrollSpeedControl();
    }

    // 自動記錄播放歷史
    const origProcessTrackData = SpotifyLyricsPlayer.prototype.processTrackData;
    SpotifyLyricsPlayer.prototype.processTrackData = function(data) {
        origProcessTrackData.call(this, data);
        if (data && data.name) {
            this.recordPlayback(data);
        }
    };

    console.log('✅ 所有增強功能已載入');
}
