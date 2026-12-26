'use strict';
/**
 * Direct lyric providers. Each provider function takes
 *   { artist, title, album, durationSec, wbw, timeoutMs }
 * and resolves a unified result object, or throws an Error with a
 * human-readable message (the caller converts that to success:false).
 *
 * Endpoint shapes were verified against public documentation / live
 * anonymous responses. Parsers and decryption are implemented in
 * ./parsers.js from format specs.
 *
 * Folia port (AGPL-3.0): NetEase payload extraction (ytlrc/yromalrc,
 * pure-music flags), QQ lite-client anonymous search fallback, Kugou
 * title-only search fallback, AMLL DB structured search chain /
 * platform-id dedupe / lyric-end duration fit, and pure-music
 * rejection in makeResult are ported/adapted from Folia
 * (chthollyphile/folia-major, commit 770fe5c)
 * src/utils/lyrics/neteaseProcessing.ts, pureMusic.ts,
 * amllDbCandidates.ts, providers/amllApi.ts, autoMatchBestLyric.ts
 * and sources/qq/core/qqLyricProvider.ts, sources/kugou/core/
 * kugouProvider.ts. Folia's account-backed platform sources, chorus
 * ranges and artist-alias lookups are NOT ported (no accounts here).
 * See docs/lyrics-folia-port.md and NOTICE.
 */
const {
    parseLrc,
    parseYrc,
    parseQrc,
    parseKrc,
    parseRichsync,
    parseTtml,
    plainToLines,
    mergeTracks,
    mergeTracksByReference,
    decryptKrc,
    decryptQrc
} = require('./parsers');
const {
    httpRequest,
    pickBest,
    scoreMatch,
    hasWordTiming,
    hasLineTiming,
    withTimeout,
    normalizeTitleForSearch,
    buildAmllSearchQueries,
    isPureMusicText,
    isPureMusicLines,
    isSameTitleVersion
} = require('./util');

const UA_IDENT = 'spotify-v3-lyrics/1.0 (+https://github.com/CnYeSheng/Spotify-V3)';

function makeResult(provider, lyrics, matched, query) {
    const lines = (lyrics || []).filter(l => l && typeof l.text === 'string' && l.text.trim());
    if (!lines.length) {throw new Error(`${provider}: no lyrics found`);}
    // An instrumental notice is not lyrics (Folia pureMusic): rejecting
    // it lets another source (or a real verdict) win instead of the
    // notice being shown as a synced line.
    if (isPureMusicLines(lines)) {
        throw new Error(`${provider}: pure music (instrumental, no lyrics)`);
    }
    const result = {
        success: true,
        lyrics: lines,
        type: hasLineTiming(lines) ? 'synced' : 'plain',
        provider,
        matchedTitle: (matched && matched.title) || (query && query.title) || '',
        matchedArtist: (matched && matched.artist) || (query && query.artist) || ''
    };
    const album = (matched && matched.album) || '';
    if (album) {result.matchedAlbum = album;}
    const dur = matched && (matched.durationSec || matched.duration);
    if (dur) {result.durationSec = Math.round(Number(dur));}
    return result;
}

/** Provider search keyword: title read against its artist + artist. */
function searchKeyword(query, separator) {
    return [
        normalizeTitleForSearch(query.title, query.artist),
        query.artist
    ].filter(Boolean).join(separator || ' ');
}

function stripHtml(s) {
    return String(s || '')
        .replace(/<[^>]+>/g, '')
        .trim();
}

/** Candidates sorted by match score, plausible ones first (max 5). */
function rankedCandidates(query, candidates) {
    return (candidates || [])
        .map(c => ({ ...c, _matchScore: scoreMatch(query, c) }))
        .filter(c => c._matchScore >= 35)
        .sort((a, b) => {
            const diff = b._matchScore - a._matchScore;
            if (diff) {return diff;}
            // Kugou's own candidate score (LDDC LyricInfo.score) only
            // breaks exact ties; it never outweighs title/artist fit.
            return (Number(b.serverScore) || 0) - (Number(a.serverScore) || 0);
        })
        .slice(0, 5);
}

/** Try each ranked candidate until one yields lyrics. */
async function tryCandidates(query, candidates, fetchOne, label) {
    const ranked = rankedCandidates(query, candidates);
    if (!ranked.length) {throw new Error(`${label}: no matching track`);}
    let lastErr = null;
    for (const cand of ranked) {
        try {
            return await fetchOne(cand, query);
        } catch (err) {
            lastErr = err;
        }
    }
    throw lastErr || new Error(`${label}: no lyrics found`);
}

/* ------------------------------------------------------------------ LRCLIB */
async function lrclibSearch(query, timeoutMs) {
    const q = searchKeyword(query);
    const res = await httpRequest({
        url: 'https://lrclib.net/api/search',
        params: { q },
        headers: { 'User-Agent': UA_IDENT },
        timeoutMs
    });
    if (res.status !== 200 || !Array.isArray(res.data)) {return [];}
    return res.data.map(item => ({
        id: item.id,
        title: item.trackName || item.name || '',
        artist: item.artistName || '',
        album: item.albumName || '',
        durationSec: item.duration || undefined,
        syncedLyrics: item.syncedLyrics,
        plainLyrics: item.plainLyrics,
        instrumental: item.instrumental
    }));
}

function lrclibToResult(item, query) {
    if (item.instrumental) {throw new Error('Lrclib: instrumental track');}
    const lines = item.syncedLyrics
        ? parseLrc(item.syncedLyrics)
        : item.plainLyrics
            ? plainToLines(item.plainLyrics)
            : [];
    return makeResult('Lrclib', lines, item, query);
}

async function fetchLrclib(query) {
    const { timeoutMs } = query;
    // Exact-match endpoint first (needs duration for a reliable hit).
    if (query.title && query.artist && query.durationSec) {
        const res = await httpRequest({
            url: 'https://lrclib.net/api/get',
            params: {
                track_name: query.title,
                artist_name: query.artist,
                album_name: query.album || undefined,
                duration: Math.round(query.durationSec)
            },
            headers: { 'User-Agent': UA_IDENT },
            timeoutMs
        });
        if (res.status === 200 && res.data && (res.data.syncedLyrics || res.data.plainLyrics)) {
            return lrclibToResult(
                {
                    title: res.data.trackName || res.data.name,
                    artist: res.data.artistName,
                    album: res.data.albumName || '',
                    durationSec: res.data.duration,
                    syncedLyrics: res.data.syncedLyrics,
                    plainLyrics: res.data.plainLyrics,
                    instrumental: res.data.instrumental
                },
                query
            );
        }
    }
    const candidates = await lrclibSearch(query, timeoutMs);
    const usable = candidates.filter(c => c.syncedLyrics || c.plainLyrics);
    let best = pickBest(query, usable);
    if (!best && query.artist && query.title) {
        // LDDC auto_fetch: an artist-title keyword that finds nothing
        // plausible is retried with the title alone (candidates are
        // still ranked against the full query).
        const titleOnly = await lrclibSearch({ ...query, artist: '' }, timeoutMs);
        best = pickBest(
            query,
            titleOnly.filter(c => c.syncedLyrics || c.plainLyrics)
        );
    }
    if (!best) {throw new Error('Lrclib: no matching track');}
    return lrclibToResult(best, query);
}

async function lrclibById(id, timeoutMs) {
    const res = await httpRequest({
        url: `https://lrclib.net/api/get/${encodeURIComponent(id)}`,
        headers: { 'User-Agent': UA_IDENT },
        timeoutMs
    });
    if (res.status !== 200 || !res.data)
    {throw new Error(`Lrclib: id ${id} lookup failed (HTTP ${res.status})`);}
    return lrclibToResult(
        {
            title: res.data.trackName || res.data.name,
            artist: res.data.artistName,
            album: res.data.albumName || '',
            durationSec: res.data.duration,
            syncedLyrics: res.data.syncedLyrics,
            plainLyrics: res.data.plainLyrics,
            instrumental: res.data.instrumental
        },
        {}
    );
}

/* ----------------------------------------------------------------- QQMusic */
const QQ_HEADERS = { Referer: 'https://y.qq.com/' };

async function qqSearch(query, timeoutMs) {
    const keyword = searchKeyword(query);
    const res = await httpRequest({
        url: 'https://c.y.qq.com/soso/fcgi-bin/client_search_cp',
        params: { format: 'json', p: 1, n: 20, w: keyword },
        headers: QQ_HEADERS,
        timeoutMs
    });
    const list = res.data && res.data.data && res.data.data.song && res.data.data.song.list;
    const primary = Array.isArray(list)
        ? list
            .map(s => {
                const song = {
                    id: s.songmid,
                    songId: s.songid,
                    title: stripHtml(s.songname),
                    artist: (s.singer || []).map(x => stripHtml(x.name)).join(', '),
                    album: stripHtml(s.albumname),
                    durationSec: s.interval || undefined
                };
                // LDDC SongInfo.subtitle / language (9 = instrumental).
                const subtitle = stripHtml(s.subtitle || '');
                if (subtitle) {song.aliases = [subtitle];}
                if (s.language === 9) {song.instrumental = true;}
                return song;
            })
            .filter(c => c.id)
        : [];
    if (primary.length) {return primary;}
    // Folia qqLyricProvider searchQQSongs: anonymous lite-client musicu
    // search (search_type 7 = songs; 0 now answers code 2001 with no
    // items). Only a fallback: the classic endpoint above is proven.
    try {
        return await qqLiteSearch(query, timeoutMs);
    } catch (_) {
        return [];
    }
}

/** Normalize one lite-search item_song entry (Folia qqNormalize fields). */
function normalizeQqLiteSong(item) {
    if (!item || typeof item !== 'object') {return null;}
    const album = item.album && typeof item.album === 'object' ? item.album : {};
    const song = {
        id: item.mid || item.songmid || '',
        songId: item.id || item.songid || 0,
        title: stripHtml(item.title || item.songname || item.name || ''),
        artist: (item.singer || item.singers || [])
            .map(x => stripHtml((x && (x.name || x.title)) || ''))
            .filter(Boolean)
            .join(', '),
        album: stripHtml(album.name || album.title || item.albumname || ''),
        durationSec: item.interval || item.duration || undefined
    };
    const subtitle = stripHtml(item.subtitle || '');
    if (subtitle) {song.aliases = [subtitle];}
    if (item.language === 9) {song.instrumental = true;}
    return song.id && song.title ? song : null;
}

async function qqLiteSearch(query, timeoutMs) {
    const keyword = searchKeyword(query).slice(0, 60);
    if (!keyword) {return [];}
    const body = {
        comm: {
            ct: 11,
            cv: '1003006',
            v: '1003006',
            os_ver: '15',
            tmeAppID: 'qqmusiclight',
            nettype: 'NETWORK_WIFI',
            udid: '0',
            uid: '0'
        },
        request: {
            module: 'music.search.SearchCgiService',
            method: 'DoSearchForQQMusicLite',
            param: {
                search_id: String(
                    Math.floor(Math.random() * 100000000000000 + (Date.now() % 86400000))
                ),
                remoteplace: 'search.android.keyboard',
                query: keyword,
                search_type: 7,
                num_per_page: 20,
                page_num: 1,
                highlight: 0,
                nqc_flag: 0,
                page_id: 1,
                grp: 1
            }
        }
    };
    const res = await httpRequest({
        method: 'POST',
        url: 'https://u.y.qq.com/cgi-bin/musicu.fcg',
        data: body,
        headers: { ...QQ_HEADERS, 'Content-Type': 'application/json' },
        timeoutMs
    });
    const data = res.data && res.data.request && res.data.request.data;
    const items = data && data.body && data.body.item_song;
    if (!Array.isArray(items)) {return [];}
    return items.map(normalizeQqLiteSong).filter(Boolean);
}

/**
 * Word-by-word QRC via the musicu gateway; returns unified lines or null.
 * First the proven songMID/songID parameter shape; when that yields
 * no lyric, the LDDC qm.py GetPlayLyricInfo shape (base64
 * song/singer/album names + interval, ct 19 / cv 2111) as fallback.
 * A field whose *_t timestamp is "0" is empty even when the field
 * itself is non-empty (LDDC get_lyrics).
 */
async function qqQrcLines(song, timeoutMs) {
    const request = async body => {
        const res = await httpRequest({
            method: 'POST',
            url: 'https://u.y.qq.com/cgi-bin/musicu.fcg',
            data: body,
            headers: { ...QQ_HEADERS, 'Content-Type': 'application/json' },
            timeoutMs
        });
        const data = res.data &&
            ((res.data.req_1 && res.data.req_1.data) ||
                (res.data.request && res.data.request.data));
        return data && data.lyric ? data : null;
    };
    let data = await request({
        comm: { ct: 24, cv: 0 },
        req_1: {
            module: 'music.musichallSong.PlayLyricInfo',
            method: 'GetPlayLyricInfo',
            param: {
                songMID: song.id,
                songID: song.songId || 0,
                qrc: 1,
                trans: 1,
                roma: 1,
                crypt: 1
            }
        }
    });
    if (!data && song.title) {
        const b64 = v => Buffer.from(String(v || ''), 'utf8').toString('base64');
        data = await request({
            comm: {
                ct: 11,
                cv: '1003006',
                v: '1003006',
                os_ver: '15',
                tmeAppID: 'qqmusiclight',
                nettype: 'NETWORK_WIFI',
                udid: '0',
                uid: '0'
            },
            request: {
                module: 'music.musichallSong.PlayLyricInfo',
                method: 'GetPlayLyricInfo',
                param: {
                    albumName: b64(song.album),
                    crypt: 1,
                    ct: 19,
                    cv: 2111,
                    interval: Math.round(song.durationSec || 0),
                    lrc_t: 0,
                    qrc: 1,
                    qrc_t: 0,
                    roma: 1,
                    roma_t: 0,
                    singerName: b64(song.artist),
                    songID: Number(song.songId) || 0,
                    songName: b64(song.title),
                    trans: 1,
                    trans_t: 0,
                    type: 0
                }
            }
        });
    }
    if (!data) {return null;}
    const decodeField = (v, t) => {
        if (!v || typeof v !== 'string') {return null;}
        if (t !== undefined && t !== null && String(t) === '0') {return null;}
        if (v.trim().startsWith('[') || v.trim().startsWith('<')) {return v;}
        try {
            return decryptQrc(v);
        } catch (_) {
            return null;
        }
    };
    const lyricT = data.qrc_t !== undefined && String(data.qrc_t) !== '0'
        ? data.qrc_t
        : data.lrc_t;
    const lyricText = decodeField(data.lyric, lyricT);
    if (!lyricText) {return null;}
    const lines = parseQrc(lyricText);
    if (!lines.length) {return null;}
    const transText = decodeField(data.trans, data.trans_t);
    const romaText = decodeField(data.roma, data.roma_t);
    if (transText) {mergeTracks(lines, parseQrc(transText), null);}
    if (romaText) {mergeTracks(lines, null, parseQrc(romaText));}
    return lines;
}

/** Line-synced LRC + translation from the classic lyric endpoint. */
async function qqLrcLines(song, timeoutMs) {
    const res = await httpRequest({
        url: 'https://c.y.qq.com/lyric/fcgi-bin/fcg_query_lyric_new.fcg',
        params: { songmid: song.id, format: 'json', nobase64: 0, g_tk: 5381 },
        headers: { Referer: 'https://y.qq.com/portal/player.html' },
        timeoutMs
    });
    if (!res.data || !res.data.lyric) {return null;}
    const decodeB64 = v => {
        if (!v) {return '';}
        try {
            return Buffer.from(v, 'base64').toString('utf8');
        } catch (_) {
            return '';
        }
    };
    const lines = parseLrc(decodeB64(res.data.lyric));
    if (!lines.length) {return null;}
    const trans = decodeB64(res.data.trans);
    if (trans) {mergeTracks(lines, parseLrc(trans), null);}
    return lines;
}

async function qqLyricsForSong(song, query) {
    let lines = null;
    if (query.wbw !== false) {
        try {
            lines = await qqQrcLines(song, query.timeoutMs);
        } catch (_) {
            lines = null;
        }
    }
    if (!lines || !hasWordTiming(lines)) {
        try {
            const lrc = await qqLrcLines(song, query.timeoutMs);
            if (lrc && lrc.length && (!lines || !lines.length)) {lines = lrc;}
            else if (lrc && lines && !lines.some(l => l.translation)) {
                // LRC translation is timed to the LRC original track;
                // align through it by text (LDDC find_closest_match
                // reference path) before falling back to raw times.
                mergeTracksByReference(
                    lines,
                    lrc.map(l => ({ time: l.time, text: l.translation || '' })),
                    null,
                    lrc
                );
            }
        } catch (_) {
            /* keep QRC result if any */
        }
    }
    if (!lines || !lines.length) {throw new Error('QQMusic: no lyrics for matched song');}
    return makeResult('QQMusic', lines, song, query);
}

async function fetchQQMusic(query) {
    const candidates = await qqSearch(query, query.timeoutMs);
    if (rankedCandidates(query, candidates).length) {
        return tryCandidates(query, candidates, qqLyricsForSong, 'QQMusic');
    }
    // LDDC auto_fetch title-only retry (ranked against full query).
    if (query.artist && query.title) {
        const titleOnly = await qqSearch({ ...query, artist: '' }, query.timeoutMs);
        if (rankedCandidates(query, titleOnly).length) {
            return tryCandidates(query, titleOnly, qqLyricsForSong, 'QQMusic');
        }
    }
    return tryCandidates(query, candidates, qqLyricsForSong, 'QQMusic');
}

/* ------------------------------------------------------------------- Kugou */
async function kugouSearch(query, timeoutMs) {
    const keyword = query.artist
        ? `${query.artist} - ${normalizeTitleForSearch(query.title, query.artist)}`
        : query.title;
    const res = await httpRequest({
        url: 'https://lyrics.kugou.com/search',
        params: {
            ver: 1,
            man: 'yes',
            client: 'pc',
            keyword,
            duration: query.durationSec ? Math.round(query.durationSec * 1000) : undefined
        },
        timeoutMs
    });
    const list = res.data && res.data.candidates;
    if (!Array.isArray(list)) {return [];}
    return list
        .map(c => {
            const cand = {
                id: c.id,
                accesskey: c.accesskey,
                title: c.song || '',
                artist: c.singer || '',
                durationSec: c.duration ? c.duration / 1000 : undefined
            };
            // LDDC LyricInfo.score / LANGUAGE_MAPPING (伴奏/纯音乐).
            if (typeof c.score === 'number') {cand.serverScore = c.score;}
            if (c.language === '伴奏' || c.language === '纯音乐') {
                cand.instrumental = true;
            }
            return cand;
        })
        .filter(c => c.id && c.accesskey);
}

async function kugouLyricsForCandidate(cand, query) {
    const download = async fmt => {
        const res = await httpRequest({
            url: 'https://lyrics.kugou.com/download',
            params: {
                ver: 1,
                client: 'pc',
                id: cand.id,
                accesskey: cand.accesskey,
                fmt,
                charset: 'utf8'
            },
            timeoutMs: query.timeoutMs
        });
        return res.data || {};
    };
    // contenttype 2 is base64 plain text, not encrypted KRC
    // (LDDC kg.py get_lyrics); it may still be timed LRC.
    const plainLines = content => {
        const text = Buffer.from(content, 'base64').toString('utf8');
        const timed = parseLrc(text);
        return timed.length ? timed : plainToLines(text);
    };
    let lines = null;
    if (query.wbw !== false) {
        const data = await download('krc');
        if (data.content) {
            if (data.contenttype === 2) {
                lines = plainLines(data.content);
            } else {
                try {
                    lines = parseKrc(decryptKrc(data.content));
                } catch (_) {
                    lines = null;
                }
            }
        }
    }
    if (!lines || !lines.length) {
        const data = await download('lrc');
        if (data.content) {lines = plainLines(data.content);}
    }
    if (!lines || !lines.length) {throw new Error('Kugou: no lyrics for matched candidate');}
    return makeResult('Kugou', lines, cand, query);
}

async function fetchKugou(query) {
    const candidates = await kugouSearch(query, query.timeoutMs);
    if (rankedCandidates(query, candidates).length) {
        return tryCandidates(query, candidates, kugouLyricsForCandidate, 'Kugou');
    }
    // Folia buildKugouLyricSearchQuery: KuGou's lyric search answers
    // better to the title alone than to a structured artist - title
    // query for some catalog entries; retry title-only once.
    if (query.artist && query.title) {
        const titleOnly = await kugouSearch(
            { ...query, artist: '' },
            query.timeoutMs
        );
        if (titleOnly.length) {
            return tryCandidates(query, titleOnly, kugouLyricsForCandidate, 'Kugou');
        }
    }
    return tryCandidates(query, candidates, kugouLyricsForCandidate, 'Kugou');
}

/* ----------------------------------------------------------------- NetEase */
let neteaseApiCache;
function loadNeteaseApi() {
    if (neteaseApiCache !== undefined) {return neteaseApiCache;}
    try {
        neteaseApiCache = require('NeteaseCloudMusicApi');
    } catch (_) {
        neteaseApiCache = null;
    }
    return neteaseApiCache;
}

async function neteaseSearch(query, timeoutMs) {
    const keywords = searchKeyword(query);
    const api = loadNeteaseApi();
    if (api && typeof api.cloudsearch === 'function') {
        let res = null;
        try {
            res = await withTimeout(
                api.cloudsearch({ keywords, type: 1, limit: 20 }),
                Math.min(timeoutMs, 8000),
                'NetEase search'
            );
        } catch (_) {
            res = null;
        }
        const songs = res && res.body && res.body.result && res.body.result.songs;
        if (Array.isArray(songs)) {
            return songs.map(s => {
                const song = {
                    id: s.id,
                    title: s.name || '',
                    artist: (s.ar || []).map(a => a.name).join(', '),
                    album: (s.al && s.al.name) || '',
                    durationSec: s.dt ? s.dt / 1000 : undefined
                };
                // LDDC SongInfo.subtitle from alia[0]; all aliases
                // are kept for exact-title matching.
                const aliases = (s.alia || []).filter(Boolean);
                if (aliases.length) {song.aliases = aliases;}
                return song;
            });
        }
    }
    // Direct fallback (public web endpoints) when the package is absent.
    const res = await httpRequest({
        url: 'https://music.163.com/api/search/get',
        params: { s: keywords, type: 1, limit: 20, offset: 0 },
        headers: { Referer: 'https://music.163.com/' },
        timeoutMs
    });
    const songs = res.data && res.data.result && res.data.result.songs;
    if (!Array.isArray(songs)) {return [];}
    return songs.map(s => {
        const song = {
            id: s.id,
            title: s.name || '',
            artist: (s.artists || []).map(a => a.name).join(', '),
            album: (s.album && s.album.name) || '',
            durationSec: s.duration ? s.duration / 1000 : undefined
        };
        const aliases = (s.alias || s.alia || []).filter(Boolean);
        if (aliases.length) {song.aliases = aliases;}
        return song;
    });
}

async function neteaseLyricBody(id, timeoutMs) {
    const api = loadNeteaseApi();
    if (api && typeof api.lyric_new === 'function') {
        let res = null;
        try {
            res = await withTimeout(
                api.lyric_new({ id }),
                Math.min(timeoutMs, 8000),
                'NetEase lyric'
            );
        } catch (_) {
            res = null;
        }
        if (res && res.body) {return res.body;}
    }
    const res = await httpRequest({
        url: 'https://music.163.com/api/song/lyric/v1',
        params: { id, lv: -1, yv: -1, tv: -1, rv: -1 },
        headers: { Referer: 'https://music.163.com/' },
        timeoutMs
    });
    return res.data || {};
}

/**
 * NetEase lyric payload extraction (Folia neteaseProcessing
 * extractNeteaseLyricPayload): YRC-aligned translation/romanization
 * (ytlrc/yromalrc) win over the line tracks when YRC is present,
 * tracks may nest under lrc, and pureMusic flags may sit on any track.
 */
function extractNeteasePayload(body) {
    const src = body || {};
    const mainLrc = (src.lrc && src.lrc.lyric) || null;
    const yrcLrc = (src.yrc && src.yrc.lyric) ||
        (src.lrc && src.lrc.yrc && src.lrc.yrc.lyric) || null;
    const ytlrc = (src.ytlrc && src.ytlrc.lyric) ||
        (src.lrc && src.lrc.ytlrc && src.lrc.ytlrc.lyric) || null;
    const yromalrc = (src.yromalrc && src.yromalrc.lyric) ||
        (src.lrc && src.lrc.yromalrc && src.lrc.yromalrc.lyric) || null;
    const tlyric = (src.tlyric && src.tlyric.lyric) || null;
    const romalrc = (src.romalrc && src.romalrc.lyric) ||
        (src.lrc && src.lrc.romalrc && src.lrc.romalrc.lyric) || null;
    const pureFlag = Boolean(
        src.pureMusic ||
        (src.lrc && src.lrc.pureMusic) ||
        (src.yrc && src.yrc.pureMusic) ||
        (src.ytlrc && src.ytlrc.pureMusic) ||
        (src.tlyric && src.tlyric.pureMusic)
    );
    return {
        mainLrc,
        yrcLrc,
        transLrc: yrcLrc && ytlrc ? ytlrc : tlyric,
        romanizationLrc: yrcLrc && yromalrc ? yromalrc : romalrc,
        isPureMusic: pureFlag || isPureMusicText(mainLrc)
    };
}

async function neteaseLyricsForSong(song, query) {
    const body = await neteaseLyricBody(song.id, query.timeoutMs);
    if (body.nolyric || body.uncollected) {throw new Error('NetEase: no lyrics for matched song');}
    const payload = extractNeteasePayload(body);
    if (payload.isPureMusic) {
        throw new Error('NetEase: pure music (instrumental, no lyrics)');
    }
    let lines = [];
    let usedYrc = false;
    if (query.wbw !== false && payload.yrcLrc) {
        lines = parseYrc(payload.yrcLrc);
        usedYrc = lines.length > 0;
    }
    if (!lines.length && payload.mainLrc) {lines = parseLrc(payload.mainLrc);}
    if (!lines.length) {throw new Error('NetEase: no lyrics for matched song');}
    const trans = payload.transLrc ? parseLrc(payload.transLrc) : null;
    const roma = payload.romanizationLrc ? parseLrc(payload.romanizationLrc) : null;
    if (usedYrc && payload.mainLrc) {
        // Translation/romanization are timed to the line track
        // (orig_lrc); align through it by text first (LDDC
        // find_closest_match data3 path), then by raw time.
        mergeTracksByReference(lines, trans, roma, parseLrc(payload.mainLrc));
    } else {
        mergeTracks(lines, trans, roma);
    }
    return makeResult('NetEase', lines, song, query);
}

async function fetchNetEase(query) {
    const candidates = await neteaseSearch(query, query.timeoutMs);
    if (rankedCandidates(query, candidates).length) {
        return tryCandidates(query, candidates, neteaseLyricsForSong, 'NetEase');
    }
    // LDDC auto_fetch title-only retry (ranked against full query).
    if (query.artist && query.title) {
        const titleOnly = await neteaseSearch({ ...query, artist: '' }, query.timeoutMs);
        if (rankedCandidates(query, titleOnly).length) {
            return tryCandidates(query, titleOnly, neteaseLyricsForSong, 'NetEase');
        }
    }
    return tryCandidates(query, candidates, neteaseLyricsForSong, 'NetEase');
}

/* -------------------------------------------------------------- Musixmatch */
/*
 * The desktop gateway (apic-desktop, web-desktop-app-v1.0) now hands out
 * all-zero user tokens from many IPs, which makes matcher return wrong
 * tracks. The mobile gateway (apic-appmobile, mac-ios-v2.0) still issues
 * real anonymous tokens; macro.subtitles.get there does not include the
 * richsync call, so richsync is fetched separately by track_id.
 */
const MXM_ROOT = 'https://apic-appmobile.musixmatch.com/ws/1.1/';
const MXM_APP_ID = 'mac-ios-v2.0';
const MXM_HEADERS = {
    'User-Agent': 'Musixmatch/2024010101 CFNetwork/1494.0.7 Darwin/23.4.0'
};
let mxmTokenCache = null; // { token, at }
let mxmBackoffUntil = 0;

async function mxmToken(timeoutMs, force) {
    // Escape hatch: a user-supplied token (e.g. copied from the official
    // app) skips the anonymous token.get entirely.
    if (process.env.MUSIXMATCH_USER_TOKEN) {return process.env.MUSIXMATCH_USER_TOKEN;}
    if (!force && mxmTokenCache && Date.now() - mxmTokenCache.at < 10 * 60 * 1000) {
        return mxmTokenCache.token;
    }
    if (Date.now() < mxmBackoffUntil) {
        throw new Error('Musixmatch: backing off after 401/captcha response');
    }
    let lastErr = null;
    for (let attempt = 0; attempt < 3; attempt += 1) {
        try {
            const res = await httpRequest({
                url: `${MXM_ROOT}token.get`,
                params: { app_id: MXM_APP_ID, user_language: 'en', t: Date.now() },
                headers: MXM_HEADERS,
                timeoutMs
            });
            const header = res.data && res.data.message && res.data.message.header;
            const token =
                res.data &&
                res.data.message &&
                res.data.message.body &&
                res.data.message.body.user_token;
            if (token && !/^0+$/.test(token) && !/^UpgradeOnly/.test(token)) {
                mxmTokenCache = { token, at: Date.now() };
                return token;
            }
            if (header && (header.status_code === 401 || header.hint === 'captcha')) {
                mxmBackoffUntil = Date.now() + 5 * 60 * 1000;
                throw new Error('Musixmatch: anonymous token blocked (401/captcha)');
            }
            lastErr = new Error('Musixmatch: anonymous token unavailable');
        } catch (err) {
            lastErr = err;
            if (/401\/captcha/.test(err.message)) {throw err;}
        }
        if (attempt < 2) {await new Promise(r => setTimeout(r, 1500 * (attempt + 1)));}
    }
    throw lastErr || new Error('Musixmatch: anonymous token unavailable');
}

async function mxmCall(method, params, token, timeoutMs) {
    const res = await httpRequest({
        url: `${MXM_ROOT}${method}`,
        params: { format: 'json', app_id: MXM_APP_ID, usertoken: token, ...params },
        headers: MXM_HEADERS,
        timeoutMs
    });
    const header = res.data && res.data.message && res.data.message.header;
    if (header && (header.status_code === 401 || header.hint === 'captcha')) {
        mxmTokenCache = null;
        mxmBackoffUntil = Date.now() + 5 * 60 * 1000;
        throw new Error('Musixmatch: 401/captcha, backing off');
    }
    return (res.data && res.data.message && res.data.message.body) || {};
}

async function fetchMusixmatch(query) {
    const token = await mxmToken(query.timeoutMs);
    const matchParams = { q_track: query.title || '', q_artist: query.artist || '' };
    if (query.album) {matchParams.q_album = query.album;}
    if (query.durationSec) {matchParams.q_duration = Math.round(query.durationSec);}
    const matchBody = await mxmCall('matcher.track.get', matchParams, token, query.timeoutMs);
    const track = matchBody.track;
    if (!track || !track.track_id) {throw new Error('Musixmatch: no matching track');}
    const matched = {
        title: track.track_name || query.title,
        artist: track.artist_name || query.artist,
        durationSec: track.track_length || query.durationSec
    };
    if (scoreMatch(query, matched) < 35) {
        throw new Error('Musixmatch: matched track too different');
    }
    const idParams = { track_id: track.track_id };

    // 1) richsync (word-by-word)
    if (query.wbw !== false && track.has_richsync) {
        try {
            const body = await mxmCall('track.richsync.get', idParams, token, query.timeoutMs);
            const richBody = body.richsync && body.richsync.richsync_body;
            if (richBody) {
                const lines = parseRichsync(richBody);
                if (lines.length) {return makeResult('Musixmatch', lines, matched, query);}
            }
        } catch (_) {
            /* fall through to subtitle */
        }
    }
    // 2) subtitle (line-synced LRC)
    if (track.has_subtitles) {
        try {
            const body = await mxmCall(
                'track.subtitles.get',
                { ...idParams, subtitle_format: 'lrc' },
                token,
                query.timeoutMs
            );
            const subList = body.subtitle_list;
            const subBody =
                Array.isArray(subList) &&
                subList[0] &&
                subList[0].subtitle &&
                subList[0].subtitle.subtitle_body;
            if (subBody) {
                const lines = parseLrc(subBody);
                if (lines.length) {return makeResult('Musixmatch', lines, matched, query);}
            }
        } catch (_) {
            /* fall through to plain lyrics */
        }
    }
    // 3) plain lyrics
    const body = await mxmCall('track.lyrics.get', idParams, token, query.timeoutMs);
    const lyrBody = body.lyrics && body.lyrics.lyrics_body;
    if (lyrBody) {
        const cleaned = lyrBody.replace(/\*{3}.*$/s, '').trim();
        const lines = plainToLines(cleaned);
        if (lines.length) {return makeResult('Musixmatch', lines, matched, query);}
    }
    throw new Error('Musixmatch: no lyrics for matched track');
}

/* ------------------------------------------------------------------- Kuwo */
async function kuwoSearch(query, timeoutMs) {
    const keyword = searchKeyword(query);
    const res = await httpRequest({
        url: 'https://search.kuwo.cn/r.s',
        params: {
            all: keyword,
            ft: 'music',
            itemset: 'web_2013',
            client: 'kt',
            pn: 0,
            rn: 20,
            rformat: 'json',
            encoding: 'utf8'
        },
        timeoutMs
    });
    // Response is single-quoted pseudo-JSON; extract fields per abslist item.
    const text = typeof res.data === 'string' ? res.data : JSON.stringify(res.data || '');
    const items = text.split(/'DC_TARGETID':/).slice(1);
    const field = (chunk, name) => {
        const m = chunk.match(new RegExp(`'${name}':'([^']*)'`));
        return m
            ? m[1]
                .replace(/&nbsp;/g, ' ')
                .replace(/\\+u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
                .trim()
            : '';
    };
    return items
        .map(chunk => {
            const id = (chunk.match(/^'(\d+)'/) || [])[1];
            return {
                id,
                title: field(chunk, 'SONGNAME') || field(chunk, 'NAME'),
                artist: field(chunk, 'ARTIST'),
                album: field(chunk, 'ALBUM'),
                durationSec: Number(field(chunk, 'DURATION')) || undefined
            };
        })
        .filter(c => c.id && c.title);
}

async function kuwoLyricsForSong(song, query) {
    const res = await httpRequest({
        url: 'https://m.kuwo.cn/newh5/singles/songinfoandlrc',
        params: { musicId: song.id, httpsStatus: 1 },
        headers: { Referer: 'https://m.kuwo.cn/' },
        timeoutMs: query.timeoutMs
    });
    const list = res.data && res.data.data && res.data.data.lrclist;
    if (!Array.isArray(list) || !list.length) {throw new Error('Kuwo: no lyrics for matched song');}
    const lines = list
        .map(l => ({
            time: Math.round(parseFloat(l.time) * 1000),
            text: String(l.lineLyric || '').trim()
        }))
        .filter(l => l.text && Number.isFinite(l.time));
    return makeResult('Kuwo', lines, song, query);
}

async function fetchKuwo(query) {
    const candidates = await kuwoSearch(query, query.timeoutMs);
    return tryCandidates(query, candidates, kuwoLyricsForSong, 'Kuwo');
}

/* ------------------------------------------------------------------ Deezer */
let deezerJwtCache = null; // { jwt, expMs }

async function deezerJwt(timeoutMs, force) {
    if (!force && deezerJwtCache && Date.now() < deezerJwtCache.expMs - 60000) {
        return deezerJwtCache.jwt;
    }
    const res = await httpRequest({
        url: 'https://auth.deezer.com/login/anonymous',
        params: { jo: 'p', rto: 'c', i: 'c' },
        timeoutMs
    });
    const jwt = res.data && res.data.jwt;
    if (!jwt) {throw new Error('Deezer: anonymous JWT unavailable');}
    let expMs = Date.now() + 10 * 60 * 1000;
    try {
        const payload = JSON.parse(Buffer.from(jwt.split('.')[1], 'base64url').toString('utf8'));
        if (payload.exp) {expMs = payload.exp * 1000;}
    } catch (_) {
        /* keep default TTL */
    }
    deezerJwtCache = { jwt, expMs };
    return jwt;
}

async function deezerSearch(query, timeoutMs) {
    const q = searchKeyword(query);
    const res = await httpRequest({
        url: 'https://api.deezer.com/search',
        params: { q, limit: 20 },
        timeoutMs
    });
    const list = res.data && res.data.data;
    if (!Array.isArray(list)) {return [];}
    return list.map(t => ({
        id: t.id,
        title: t.title || '',
        artist: (t.artist && t.artist.name) || '',
        album: (t.album && t.album.title) || '',
        durationSec: t.duration || undefined
    }));
}

const DEEZER_LYRICS_QUERY =
    'query SynchronizedLyrics($trackId: String!) {' +
    ' track(trackId: $trackId) { id lyrics { id copyright text writers' +
    ' synchronizedLines { lrcTimestamp line milliseconds duration } } } }';

async function deezerLyricsForTrack(track, query) {
    const attempt = async forceJwt => {
        const jwt = await deezerJwt(query.timeoutMs, forceJwt);
        return httpRequest({
            method: 'POST',
            url: 'https://pipe.deezer.com/api',
            data: { query: DEEZER_LYRICS_QUERY, variables: { trackId: String(track.id) } },
            headers: {
                Authorization: `Bearer ${jwt}`,
                'Content-Type': 'application/json',
                Referer: 'https://www.deezer.com/'
            },
            timeoutMs: query.timeoutMs
        });
    };
    let res = await attempt(false);
    if (res.status === 401) {res = await attempt(true);}
    const lyrics = res.data && res.data.data && res.data.data.track && res.data.data.track.lyrics;
    if (!lyrics) {throw new Error('Deezer: no lyrics for matched track');}
    let lines = [];
    if (Array.isArray(lyrics.synchronizedLines) && lyrics.synchronizedLines.length) {
        lines = lyrics.synchronizedLines
            .map(l => ({
                time: typeof l.milliseconds === 'number' ? l.milliseconds : undefined,
                text: String(l.line || '').trim()
            }))
            .filter(l => l.text);
    }
    if (!lines.length && lyrics.text) {lines = plainToLines(lyrics.text);}
    if (!lines.length) {throw new Error('Deezer: no lyrics for matched track');}
    return makeResult('Deezer', lines, track, query);
}

async function fetchDeezer(query) {
    const candidates = await deezerSearch(query, query.timeoutMs);
    return tryCandidates(query, candidates, deezerLyricsForTrack, 'Deezer');
}

/* ------------------------------------------------------------ YouTubeMusic */
/**
 * youtubei.js logs parser mismatches itself (Log.warn with a full
 * ParsingError stack, e.g. "Type mismatch, got Message expected
 * SectionList | MusicQueue | RichGrid") whenever YouTube changes its
 * response shape. Those are non-fatal for us — the provider simply
 * degrades — so install the library's official parser error handler
 * (Parser.setParserErrorHandler) and collapse repeats into one line
 * plus a suppressed count, instead of a stack per request.
 */
function createYtParserErrorHandler(options) {
    const opts = options || {};
    const now = opts.now || Date.now;
    const log = opts.log || (msg => console.warn(msg));
    const windowMs = opts.windowMs || 5 * 60 * 1000;
    const seen = new Map(); // signature -> { lastLoggedAt, suppressed }
    return function ytParserErrorHandler(context) {
        const ctx = context || {};
        const expected = Array.isArray(ctx.expected)
            ? ctx.expected.join(' | ')
            : ctx.expected || '';
        const signature = `${ctx.error_type || 'parse'}:${ctx.classname || '?'}:${expected}`;
        const entry = seen.get(signature) || { lastLoggedAt: -Infinity, suppressed: 0 };
        if (now() - entry.lastLoggedAt >= windowMs) {
            const extra = entry.suppressed
                ? `（期間已抑制 ${entry.suppressed} 次相同警告）`
                : '';
            log(
                `[YouTubeMusic] youtubei.js parser 警告已抑制為一行：${ctx.error_type || 'parse'}` +
                    ` got ${ctx.classname || '?'}${expected ? ` expected ${expected}` : ''}` +
                    `（YouTube 回應格式可能已變更，此來源將降級，不影響其他歌詞來源）${extra}`
            );
            entry.lastLoggedAt = now();
            entry.suppressed = 0;
        } else {
            entry.suppressed += 1;
        }
        seen.set(signature, entry);
    };
}

const ytParserErrorHandler = createYtParserErrorHandler();

/** True for youtubei.js response-shape errors (provider unavailable, not a bug here). */
function isYtParsingError(error) {
    if (!error) {return false;}
    if (error.name === 'ParsingError' || error.name === 'InnertubeError') {return true;}
    return /ParsingError|Type mismatch, got|Something went wrong at \w+|not found!/.test(
        String(error.message || error)
    );
}

function ytUnavailableError(error) {
    const detail = String((error && error.message) || error || 'unknown error')
        .split('\n')[0]
        .slice(0, 200);
    return new Error(`YouTubeMusic unavailable (youtubei.js parsing error: ${detail})`);
}

let innertubePromise = null;
function loadInnertube() {
    if (!innertubePromise) {
        innertubePromise = (async () => {
            let mod;
            try {
                mod = require('youtubei.js');
            } catch (requireErr) {
                // youtubei.js is ESM-only; older Node cannot require() it.
                try {
                    mod = await import('youtubei.js');
                } catch (_) {
                    const code = requireErr && requireErr.code;
                    throw new Error(
                        code === 'MODULE_NOT_FOUND'
                            ? 'YouTubeMusic: youtubei.js not installed'
                            : `YouTubeMusic: cannot load youtubei.js (${(requireErr && requireErr.message) || requireErr})`
                    );
                }
            }
            const Innertube = mod.Innertube || mod.default;
            if (!Innertube || typeof Innertube.create !== 'function') {
                throw new Error('YouTubeMusic: unexpected youtubei.js API');
            }
            // Suppress the library's own parser stack traces (see above).
            try {
                if (mod.Parser && typeof mod.Parser.setParserErrorHandler === 'function') {
                    mod.Parser.setParserErrorHandler(ytParserErrorHandler);
                }
            } catch (_) {
                /* handler is best-effort; provider still works without it */
            }
            try {
                return await Innertube.create({ generate_session_locally: true });
            } catch (err) {
                throw isYtParsingError(err) ? ytUnavailableError(err) : err;
            }
        })();
        innertubePromise.catch(() => {
            innertubePromise = null;
        });
    }
    return innertubePromise;
}

/** Defensively collect song-like items from a youtubei.js search result. */
function collectYtSongs(node, out, depth) {
    if (!node || depth > 8 || out.length >= 30) {return;}
    if (Array.isArray(node)) {
        node.forEach(n => collectYtSongs(n, out, depth + 1));
        return;
    }
    if (typeof node !== 'object') {return;}
    const id = node.id || node.video_id || node.videoId;
    const title =
        typeof node.title === 'string'
            ? node.title
            : node.title && typeof node.title.toString === 'function' && node.title.runs
                ? node.title.toString()
                : null;
    if (typeof id === 'string' && /^[\w-]{11}$/.test(id) && title) {
        let artist = '';
        if (Array.isArray(node.artists))
        {artist = node.artists
            .map(a => a && a.name)
            .filter(Boolean)
            .join(', ');}
        else if (node.author && node.author.name) {artist = node.author.name;}
        else if (typeof node.artist === 'string') {artist = node.artist;}
        let durationSec;
        if (typeof node.duration === 'number') {durationSec = node.duration;}
        else if (node.duration && typeof node.duration.seconds === 'number')
        {durationSec = node.duration.seconds;}
        else if (typeof node.duration === 'string') {
            const p = node.duration.split(':').map(Number);
            if (p.every(Number.isFinite)) {durationSec = p.reduce((a, b) => a * 60 + b, 0);}
        }
        if (!out.some(s => s.id === id)) {out.push({ id, title, artist, durationSec });}
    }
    for (const v of Object.values(node)) {
        if (v && typeof v === 'object') {collectYtSongs(v, out, depth + 1);}
    }
}

async function youtubeSearch(query) {
    const yt = await loadInnertube();
    const q = [query.artist, query.title].filter(Boolean).join(' ');
    let search;
    try {
        search = await yt.music.search(q, { type: 'song' });
    } catch (err) {
        // A response-shape mismatch will fail the same way untyped;
        // degrade immediately instead of retrying (and re-logging).
        if (isYtParsingError(err)) {throw ytUnavailableError(err);}
        try {
            search = await yt.music.search(q);
        } catch (retryErr) {
            throw isYtParsingError(retryErr) ? ytUnavailableError(retryErr) : retryErr;
        }
    }
    const songs = [];
    collectYtSongs(search && (search.songs || search.contents || search), songs, 0);
    return songs;
}

async function youtubeLyricsForSong(song, query) {
    const yt = await loadInnertube();
    let shelf;
    try {
        shelf = await yt.music.getLyrics(song.id);
    } catch (err) {
        throw isYtParsingError(err) ? ytUnavailableError(err) : err;
    }
    let text = '';
    if (shelf) {
        const desc = shelf.description || shelf.text || shelf.lyrics;
        if (typeof desc === 'string') {text = desc;}
        else if (desc && typeof desc.toString === 'function') {text = desc.toString();}
    }
    text = String(text || '')
        .replace(/\nSource:.*$/is, '')
        .trim();
    if (!text) {throw new Error('YouTubeMusic: no lyrics for matched song');}
    return makeResult('YouTubeMusic', plainToLines(text), song, query);
}

async function fetchYouTubeMusic(query) {
    const candidates = await youtubeSearch(query);
    return tryCandidates(query, candidates, youtubeLyricsForSong, 'YouTubeMusic');
}

/* -------------------------------------------------------------------- AMLL */
/**
 * AMLL TTML DB (community CC0 database) via https://api.amll.dev.
 * Disabled unless AMLL_ENABLED=true (checked by the caller).
 */
/**
 * One AMLL search request. Returns items, [] for no hits, or null when
 * the search did not happen (rate limit / server error), so the chain
 * stops instead of firing fallback requests (Folia amllApi.ts).
 */
async function amllSearchOnce(params, timeoutMs) {
    const res = await httpRequest({
        url: 'https://api.amll.dev/v1/lyrics/search',
        params: { ...params, pageSize: 50 },
        headers: { 'User-Agent': UA_IDENT },
        timeoutMs
    });
    if (res.status !== 200) {return null;}
    const items = res.data && res.data.data && res.data.data.items;
    return Array.isArray(items) ? items : null;
}

function normalizeAmllItem(item) {
    return {
        id: item.id,
        filename: item.filename,
        title: (item.musicNames || [])[0] || '',
        artist: (item.artistNames || []).join(', '),
        album: (item.albumNames || [])[0] || '',
        _titles: item.musicNames || [],
        _artists: item.artistNames || [],
        _ncmIds: item.ncmMusicIds || [],
        _qqIds: item.qqMusicIds || []
    };
}

/**
 * Dedupe AMLL entries sharing a platform id: several historical
 * versions of one song share ids, keep the first (Folia
 * toAmllDbSongResults). Entries with no platform id are kept here
 * (unlike Folia, this backend can fetch them by AMLL id directly).
 */
function dedupeAmllItems(items) {
    const seen = new Set();
    const out = [];
    for (const item of items || []) {
        const keys = [
            ...(item._ncmIds || []).map(id => `ncm:${id}`),
            ...(item._qqIds || []).map(id => `qq:${id}`)
        ];
        if (keys.some(k => seen.has(k))) {continue;}
        keys.forEach(k => seen.add(k));
        out.push(item);
    }
    return out;
}

/**
 * Structured search chain (Folia buildAmllDbSearchQueries +
 * searchAmllDbLyricCandidates): musicName/artistName params first
 * (no lyric-body matches), first non-empty answer wins; a failed
 * search stops the chain. Falls back to the old `q` search only when
 * the structured chain finds nothing.
 */
async function amllSearch(query, timeoutMs) {
    const title = normalizeTitleForSearch(query.title, query.artist);
    for (const params of buildAmllSearchQueries(title, query.artist)) {
        const items = await amllSearchOnce(params, timeoutMs);
        if (items === null) {return [];}
        const candidates = dedupeAmllItems(items.map(normalizeAmllItem));
        if (candidates.length) {return candidates.slice(0, 20);}
    }
    const q = [query.title, query.artist].filter(Boolean).join(' ');
    const items = await amllSearchOnce({ q }, timeoutMs);
    if (!items) {return [];}
    return dedupeAmllItems(items.map(normalizeAmllItem)).slice(0, 20);
}

/**
 * Whether a fetched lyric's end fits the song duration (Folia
 * fitsSongDuration): past it by >10s, or ending before 60% of it,
 * means the lyric is timed to another cut. AMLL search gives no
 * duration, so this is the only length check available there.
 */
function amllLyricsFitDuration(lines, durationSec) {
    if (!durationSec || !(durationSec > 0)) {return true;}
    let endMs = 0;
    for (const line of lines || []) {
        if (typeof line.time === 'number') {endMs = Math.max(endMs, line.time);}
        for (const w of line.words || []) {
            endMs = Math.max(endMs, w.time + (w.duration || 0));
        }
    }
    if (!endMs) {return true;}
    const durationMs = durationSec * 1000;
    return endMs <= durationMs + 10000 && endMs >= durationMs * 0.6;
}

async function amllLyricsForItem(item, query) {
    // By AMLL id first; platform ids (ncmMusicId / qqMusicId, Folia
    // amllApi buildAmllApiLyricsUrl) as fallback, one id per request
    // (the API intersects multiple ids of one platform).
    const attempts = [{ id: item.id }];
    for (const id of item._ncmIds || []) {attempts.push({ ncmMusicId: id });}
    for (const id of item._qqIds || []) {attempts.push({ qqMusicId: id });}
    let data = null;
    for (const params of attempts) {
        const res = await httpRequest({
            url: 'https://api.amll.dev/v1/lyrics/get',
            params,
            headers: { 'User-Agent': UA_IDENT },
            timeoutMs: query.timeoutMs
        });
        if (res.status === 200 && res.data && res.data.data && res.data.data.lyrics) {
            data = res.data.data;
            break;
        }
    }
    const ttml = data && data.lyrics;
    if (!ttml) {throw new Error('AMLL: no TTML for matched item');}
    const lines = parseTtml(ttml);
    if (!amllLyricsFitDuration(lines, query.durationSec)) {
        throw new Error('AMLL: lyric timing does not fit song duration (another cut)');
    }
    const matched = {
        title: (data.musicNames || [])[0] || item.title,
        artist: (data.artistNames || []).join(', ') || item.artist,
        album: (data.albumNames || [])[0] || item.album || '',
        durationSec: query.durationSec
    };
    return makeResult('AMLL', lines, matched, query);
}

async function fetchAmll(query) {
    const candidates = await amllSearch(query, query.timeoutMs);
    // Score against every known title/artist alias of each entry
    // (musicNames/artistNames are one act's names in several
    // languages, Folia amllDbCandidates); same-cut titles only when
    // the entry would otherwise win on a version mismatch.
    const ranked = candidates
        .map(c => {
            let score = scoreMatch(query, c);
            for (const t of c._titles || []) {
                score = Math.max(score, scoreMatch(query, { ...c, title: t }));
            }
            for (const a of c._artists || []) {
                score = Math.max(score, scoreMatch(query, { ...c, artist: a }));
            }
            const sameCut = (c._titles.length ? c._titles : [c.title])
                .some(t => isSameTitleVersion(query.title, t));
            return { ...c, _matchScore: sameCut ? score : score - 20 };
        })
        .filter(c => c._matchScore >= 45)
        .sort((a, b) => b._matchScore - a._matchScore)
        .slice(0, 3);
    if (!ranked.length) {throw new Error('AMLL: no matching entry');}
    let lastErr = null;
    for (const cand of ranked) {
        try {
            return await amllLyricsForItem(cand, query);
        } catch (err) {
            lastErr = err;
        }
    }
    throw lastErr || new Error('AMLL: no matching entry');
}

module.exports = {
    makeResult,
    fetchLrclib,
    lrclibSearch,
    lrclibById,
    fetchQQMusic,
    qqSearch,
    qqLyricsForSong,
    fetchKugou,
    kugouSearch,
    kugouLyricsForCandidate,
    fetchNetEase,
    neteaseSearch,
    neteaseLyricsForSong,
    fetchMusixmatch,
    fetchKuwo,
    kuwoSearch,
    kuwoLyricsForSong,
    fetchDeezer,
    deezerSearch,
    deezerLyricsForTrack,
    fetchYouTubeMusic,
    youtubeSearch,
    youtubeLyricsForSong,
    createYtParserErrorHandler,
    isYtParsingError,
    fetchAmll,
    amllSearch,
    amllLyricsForItem,
    // pure helpers, exported for offline tests
    extractNeteasePayload,
    normalizeQqLiteSong,
    dedupeAmllItems,
    normalizeAmllItem,
    amllLyricsFitDuration,
    searchKeyword,
    rankedCandidates
};
