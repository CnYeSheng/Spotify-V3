const { exec, spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const os = require('os');
const axios = require('axios');
const { cloudsearch, song_url_v1 } = require('NeteaseCloudMusicApi');

/**
 * 搜尋 YouTube 音樂 (透過 yt-dlp)
 */
async function searchYouTube(query, limit = 6) {
    return new Promise((resolve) => {
        const cleanQuery = query.replace(/["\\]/g, ' ').trim();
        const cmd = `yt-dlp "ytsearch${limit}:${cleanQuery}" --extractor-args "youtube:player_client=android,ios,web" --dump-single-json --flat-playlist --no-warnings`;
        
        exec(cmd, { maxBuffer: 15 * 1024 * 1024, timeout: 20000 }, (error, stdout, stderr) => {
            if (error) {
                console.error('❌ yt-dlp 搜尋失敗:', error.message);
                return resolve([]);
            }
            try {
                const data = JSON.parse(stdout);
                const entries = data.entries || [];
                const results = entries.map(item => ({
                    id: item.id,
                    title: item.title || '未知標題',
                    artist: item.uploader || item.channel || item.artist || '未知歌手',
                    duration: item.duration || 0,
                    durationStr: item.duration 
                        ? `${Math.floor(item.duration / 60)}:${String(Math.floor(item.duration % 60)).padStart(2, '0')}` 
                        : '--:--',
                    thumbnail: item.thumbnails?.[0]?.url || `https://i.ytimg.com/vi/${item.id}/hqdefault.jpg`,
                    source: 'youtube',
                    url: item.url || `https://www.youtube.com/watch?v=${item.id}`
                }));
                resolve(results);
            } catch (e) {
                console.error('❌ 解析 yt-dlp JSON 失敗:', e.message);
                resolve([]);
            }
        });
    });
}

/**
 * 搜尋 網易雲音樂
 */
async function searchNetEase(query, limit = 6) {
    try {
        const res = await cloudsearch({
            keywords: query,
            type: 1,
            limit
        });
        const songs = res.body?.result?.songs || [];
        return songs.map(song => ({
            id: String(song.id),
            title: song.name || '未知標題',
            artist: song.ar?.map(a => a.name).join(' / ') || '未知歌手',
            album: song.al?.name || '',
            duration: Math.round((song.dt || 0) / 1000),
            durationStr: song.dt 
                ? `${Math.floor(song.dt / 60000)}:${String(Math.floor((song.dt % 60000) / 1000)).padStart(2, '0')}` 
                : '--:--',
            thumbnail: song.al?.picUrl || '',
            source: 'netease',
            url: `https://music.163.com/#/song?id=${song.id}`
        }));
    } catch (e) {
        console.error('❌ 網易雲搜尋失敗:', e.message);
        return [];
    }
}

/**
 * 綜合搜尋 (支援 YouTube, 網易雲 或 兩者)
 */
async function searchMusic(query, source = 'all', limit = 6) {
    let results = [];
    if (source === 'youtube' || source === 'all') {
        const ytResults = await searchYouTube(query, limit);
        results = results.concat(ytResults);
    }
    if (source === 'netease' || source === 'all') {
        const neResults = await searchNetEase(query, limit);
        results = results.concat(neResults);
    }
    return results;
}

/**
 * 取得音訊即時串流 / 預覽 (直接轉發串流)
 */
async function getAudioStreamUrl(id, source = 'youtube') {
    if (source === 'netease') {
        try {
            const urlRes = await song_url_v1({ id, level: 'standard' });
            const songData = urlRes.body?.data?.[0];
            if (songData && songData.url) {
                return songData.url;
            }
        } catch (e) {
            console.error('❌ 取得網易雲音訊連結失敗:', e.message);
        }
    }

    // YouTube 取得串流直鏈
    return new Promise((resolve, reject) => {
        const videoUrl = id.startsWith('http') ? id : `https://www.youtube.com/watch?v=${id}`;
        const cmd = `yt-dlp "${videoUrl}" --extractor-args "youtube:player_client=android,ios,web" --get-url --format "ba/b" --no-warnings`;
        exec(cmd, { timeout: 15000 }, (err, stdout) => {
            if (err) return reject(err);
            const url = stdout.trim().split('\n')[0];
            if (url) resolve(url);
            else reject(new Error('未找到可用串流'));
        });
    });
}

/**
 * 下載音訊並轉碼為優質 MP3 (包含 ID3 Metadata)
 */
async function downloadAudioToMp3(options, res) {
    const {
        id,
        source = 'youtube',
        title = 'Unknown Track',
        artist = 'Unknown Artist',
        album = '',
        coverUrl = ''
    } = options;

    const tempDir = path.join(os.tmpdir(), 'spotify_lyrics_downloads');
    if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir, { recursive: true });
    }

    const safeTitle = title.replace(/[\\/:*?"<>|]/g, '_').trim() || 'Track';
    const safeArtist = artist.replace(/[\\/:*?"<>|]/g, '_').trim() || 'Artist';
    const filename = `${safeArtist} - ${safeTitle}.mp3`;
    const encodedFilename = encodeURIComponent(filename);

    const filePrefix = `dl_${Date.now()}_${Math.random().toString(36).substring(7)}`;
    const outputPattern = path.join(tempDir, `${filePrefix}.%(ext)s`);
    const finalMp3Path = path.join(tempDir, `${filePrefix}.mp3`);

    console.log(`🎵 開始下載音訊: [${source.toUpperCase()}] ${safeArtist} - ${safeTitle} (ID: ${id})`);

    let targetInput = '';
    if (source === 'netease') {
        // 先嘗試檢查網易雲直鏈
        let neteaseUrl = null;
        try {
            const urlRes = await song_url_v1({ id, level: 'standard' });
            neteaseUrl = urlRes.body?.data?.[0]?.url;
        } catch (e) {
            console.error('❌ 網易雲 URL 獲取異常:', e.message);
        }

        if (neteaseUrl) {
            targetInput = neteaseUrl;
        } else {
            console.log(`ℹ️ 網易雲歌曲 ID ${id} 無直鏈，自動切換為 YouTube 搜尋比對下載...`);
            targetInput = `ytsearch1:${safeArtist} ${safeTitle} audio`;
        }
    } else {
        targetInput = id.startsWith('http') ? id : `https://www.youtube.com/watch?v=${id}`;
    }

    // 建構 yt-dlp 指令
    const args = [
        targetInput,
        '--extractor-args', 'youtube:player_client=android,ios,web',
        '-x',
        '--audio-format', 'mp3',
        '--audio-quality', '0',
        '-o', outputPattern,
        '--no-playlist',
        '--no-warnings'
    ];

    const ytdlProcess = spawn('yt-dlp', args, { windowsHide: true });

    let stderrData = '';
    ytdlProcess.stderr.on('data', (d) => {
        stderrData += d.toString();
    });

    ytdlProcess.on('close', (code) => {
        if (!fs.existsSync(finalMp3Path)) {
            console.error(`❌ 下載轉碼失敗 (code ${code}):`, stderrData);
            if (!res.headersSent) {
                res.status(500).json({ success: false, error: '下載音訊失敗: ' + stderrData.substring(0, 150) });
            }
            return;
        }

        console.log(`✅ 下載完成，準備傳送檔案: ${filename}`);
        const stat = fs.statSync(finalMp3Path);
        const asciiFilename = filename.replace(/[^\x20-\x7E]/g, '_');

        res.writeHead(200, {
            'Content-Type': 'audio/mpeg',
            'Content-Length': stat.size,
            'Content-Disposition': `attachment; filename="${asciiFilename}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Expose-Headers': 'Content-Disposition, Content-Length',
            'Cache-Control': 'no-cache, no-store, must-revalidate'
        });

        const fileStream = fs.createReadStream(finalMp3Path);
        fileStream.pipe(res);

        fileStream.on('close', () => {
            // 清理暫存檔
            try {
                if (fs.existsSync(finalMp3Path)) {
                    fs.unlinkSync(finalMp3Path);
                }
            } catch (e) { }
        });
    });

    ytdlProcess.on('error', (err) => {
        console.error('❌ yt-dlp 進程啟動錯誤:', err);
        if (!res.headersSent) {
            res.status(500).json({ success: false, error: '執行下載進程失敗: ' + err.message });
        }
    });
}

module.exports = {
    searchYouTube,
    searchNetEase,
    searchMusic,
    getAudioStreamUrl,
    downloadAudioToMp3
};
