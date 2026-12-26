'use strict';
/**
 * Direct lyrics providers (replaces forwarding to lyrics.cyss.us.eu.org).
 *
 * Unified result:
 *   { success:true, lyrics:[{ time?, text, words?, translation?, romanized? }],
 *     type:'synced'|'plain', provider, matchedTitle, matchedArtist,
 *     durationSec?, score }
 * Failures resolve { success:false, error, provider? } instead of throwing
 * (only invalid parameters throw TypeError).
 */
const parsers = require('./parsers');
const providers = require('./providers');
const {
    similarity,
    artistSimilarity,
    scoreMatch,
    scoreCandidate,
    hasWordTiming,
    hasLineTiming,
    withTimeout
} = require('./util');

const DEFAULT_TIMEOUT_MS = 12000;

const PROVIDER_DEFS = [
    {
        name: 'QQMusic',
        wordByWord: true,
        fetch: providers.fetchQQMusic,
        note: 'QRC 逐字（QQ 自訂 DES 變體解密）＋翻譯/羅馬音，逐行 LRC 備援'
    },
    {
        name: 'NetEase',
        wordByWord: true,
        fetch: providers.fetchNetEase,
        note: 'YRC 逐字＋翻譯/羅馬音（NeteaseCloudMusicApi，缺套件時直連公開端點）'
    },
    {
        name: 'Kugou',
        wordByWord: true,
        fetch: providers.fetchKugou,
        note: 'KRC 逐字（XOR+zlib 解密）＋language 段翻譯/羅馬音'
    },
    {
        name: 'Musixmatch',
        wordByWord: true,
        fetch: providers.fetchMusixmatch,
        note: '行動閘道匿名 token；richsync 逐字，401/captcha 時退避 5 分鐘'
    },
    {
        name: 'Lrclib',
        wordByWord: false,
        fetch: providers.fetchLrclib,
        note: 'LRCLIB 公開 API，逐行/純文字，無需 key'
    },
    {
        name: 'Kuwo',
        wordByWord: false,
        fetch: providers.fetchKuwo,
        note: '逐行歌詞；LRCX 逐字格式未實作'
    },
    {
        name: 'Deezer',
        wordByWord: false,
        fetch: providers.fetchDeezer,
        note: '公開搜尋＋匿名 JWT GraphQL SynchronizedLyrics，逐行'
    },
    {
        name: 'YouTubeMusic',
        wordByWord: false,
        fetch: providers.fetchYouTubeMusic,
        note: 'youtubei.js 搜尋＋getLyrics，純文字（無時間軸）'
    },
    {
        name: 'AMLL',
        wordByWord: true,
        fetch: providers.fetchAmll,
        envGate: 'AMLL_ENABLED',
        note: 'AMLL TTML DB（CC0 社群資料庫，api.amll.dev）；預設關閉，設 AMLL_ENABLED=true 啟用'
    },
    {
        name: 'Genius',
        wordByWord: false,
        fetch: null,
        note: '未實作：不爬頁面（條款限制），官方 API 需 access token 且不提供完整歌詞'
    },
    {
        name: 'Spotify',
        wordByWord: true,
        fetch: null,
        note: '未實作：color-lyrics 需 Spotify 帳號憑證'
    },
    {
        name: 'AppleMusic',
        wordByWord: true,
        fetch: null,
        note: '未實作：需 Apple Music 帳號憑證（media-user-token）'
    },
    { name: 'PetitLyrics', wordByWord: true, fetch: null, note: '未實作：需 PetitLyrics 帳號憑證' }
];

const ALIASES = {
    qqmusic: 'QQMusic',
    qq: 'QQMusic',
    qm: 'QQMusic',
    tencent: 'QQMusic',
    netease: 'NetEase',
    neteasecloudmusic: 'NetEase',
    ne: 'NetEase',
    ncm: 'NetEase',
    163: 'NetEase',
    kugou: 'Kugou',
    kg: 'Kugou',
    kuwo: 'Kuwo',
    kw: 'Kuwo',
    musixmatch: 'Musixmatch',
    mm: 'Musixmatch',
    mxm: 'Musixmatch',
    lrclib: 'Lrclib',
    lrc: 'Lrclib',
    deezer: 'Deezer',
    dz: 'Deezer',
    youtubemusic: 'YouTubeMusic',
    ytmusic: 'YouTubeMusic',
    youtube: 'YouTubeMusic',
    yt: 'YouTubeMusic',
    amll: 'AMLL',
    amlldb: 'AMLL',
    amll_db: 'AMLL',
    'amll-db': 'AMLL',
    genius: 'Genius',
    spotify: 'Spotify',
    applemusic: 'AppleMusic',
    apple: 'AppleMusic',
    petitlyrics: 'PetitLyrics',
    petit: 'PetitLyrics',
    // Removed forwarders: LLJXK / wmcc intentionally resolve to null.
    lljxk: null,
    wmcc: null,
    'wmcc.jp.eu.org': null
};

/** Normalize a provider name/alias to its canonical name, or null. */
function normalizeProviderName(name) {
    if ((name === null || name === undefined)) {return null;}
    const key = String(name)
        .trim()
        .toLowerCase()
        .replace(/[\s-]+/g, m => (m.includes('-') ? '-' : ''));
    if (key === 'auto' || key === '') {return null;}
    if (Object.prototype.hasOwnProperty.call(ALIASES, key)) {return ALIASES[key];}
    const squashed = key.replace(/[-_]/g, '');
    if (Object.prototype.hasOwnProperty.call(ALIASES, squashed)) {return ALIASES[squashed];}
    const def = PROVIDER_DEFS.find(d => d.name.toLowerCase() === squashed);
    return def ? def.name : null;
}

function isEnabled(def) {
    if (!def.fetch) {return false;}
    if (def.envGate) {return String(process.env[def.envGate] || '').toLowerCase() === 'true';}
    return true;
}

function listProviders() {
    return PROVIDER_DEFS.map(d => ({
        name: d.name,
        wordByWord: d.wordByWord,
        enabled: isEnabled(d),
        note: d.note
    }));
}

function normalizeQuery(opts) {
    if (!opts || typeof opts !== 'object')
    {throw new TypeError('fetchLyrics: options object required');}
    const title = String(opts.title || '').trim();
    const artist = String(opts.artist || '').trim();
    if (!title && !artist) {throw new TypeError('fetchLyrics: title or artist is required');}
    return {
        title,
        artist,
        album: opts.album ? String(opts.album).trim() : undefined,
        durationSec: opts.durationSec ? Number(opts.durationSec) : undefined,
        wbw: opts.wbw !== false,
        timeoutMs:
            opts.timeoutMs && opts.timeoutMs > 0 ? Number(opts.timeoutMs) : DEFAULT_TIMEOUT_MS
    };
}

async function runProvider(def, query) {
    const result = await withTimeout(
        Promise.resolve().then(() => def.fetch(query)),
        query.timeoutMs,
        def.name
    );
    result.score = scoreCandidate(result, query);
    return result;
}

/**
 * Fetch lyrics. With a provider name, queries only that source.
 * Without one (or 'auto'), queries every enabled provider in parallel
 * and returns the best-scoring result.
 */
async function fetchLyrics(opts) {
    const query = normalizeQuery(opts);
    const rawProvider = opts && opts.provider;
    const isAuto =
        (rawProvider === null || rawProvider === undefined) ||
        String(rawProvider).trim() === '' ||
        String(rawProvider).trim().toLowerCase() === 'auto';

    if (!isAuto) {
        const name = normalizeProviderName(rawProvider);
        if (!name) {
            return {
                success: false,
                error: `未知或已移除的歌詞來源: ${rawProvider}`,
                provider: String(rawProvider)
            };
        }
        const def = PROVIDER_DEFS.find(d => d.name === name);
        if (!isEnabled(def)) {
            return { success: false, error: `${name} 未啟用：${def.note}`, provider: name };
        }
        try {
            return await runProvider(def, query);
        } catch (err) {
            return { success: false, error: err.message || String(err), provider: name };
        }
    }

    const results = await searchAllInternal(query);
    if (results.length) {return results[0];}
    return {
        success: false,
        error: '所有歌詞來源都查不到這首歌',
        errors: results.errors || []
    };
}

async function searchAllInternal(query) {
    const defs = PROVIDER_DEFS.filter(isEnabled);
    const settled = await Promise.allSettled(defs.map(def => runProvider(def, query)));
    const ok = [];
    const errors = [];
    settled.forEach((s, i) => {
        if (s.status === 'fulfilled' && s.value && s.value.success) {ok.push(s.value);}
        else
        {errors.push({
            provider: defs[i].name,
            error: (s.reason && s.reason.message) || 'unknown error'
        });}
    });
    ok.sort((a, b) => b.score - a.score);
    ok.errors = errors;
    return ok;
}

/** Query every enabled provider in parallel; returns successes sorted by score. */
async function searchAll(opts) {
    const query = normalizeQuery(opts);
    const results = await searchAllInternal(query);
    return [...results];
}

/**
 * Cross-source candidate search.
 * Accepts a query string or { query } / { title, artist }.
 * Returns [{ title, artist, source, id, preview, durationSec? }].
 */
async function searchCandidates(input, opts = {}) {
    const timeoutMs =
        opts.timeoutMs && opts.timeoutMs > 0 ? Number(opts.timeoutMs) : DEFAULT_TIMEOUT_MS;
    let title = '';
    let artist = '';
    let queryText = '';
    if (typeof input === 'string') {queryText = input.trim();}
    else if (input && typeof input === 'object') {
        title = String(input.title || '').trim();
        artist = String(input.artist || '').trim();
        queryText = String(input.query || [artist, title].filter(Boolean).join(' ')).trim();
    }
    if (!queryText && !title) {throw new TypeError('searchCandidates: query is required');}
    const query = { title: title || queryText, artist, timeoutMs };

    const jobs = [
        [
            'Lrclib',
            async () =>
                (await providers.lrclibSearch(query, timeoutMs)).map(c => ({
                    title: c.title,
                    artist: c.artist,
                    source: 'Lrclib',
                    id: String(c.id),
                    preview: previewOf(c.syncedLyrics || c.plainLyrics),
                    durationSec: c.durationSec
                }))
        ],
        [
            'QQMusic',
            async () =>
                (await providers.qqSearch(query, timeoutMs)).map(c => ({
                    title: c.title,
                    artist: c.artist,
                    source: 'QQMusic',
                    id: String(c.id),
                    preview: '',
                    durationSec: c.durationSec
                }))
        ],
        [
            'Kugou',
            async () =>
                (await providers.kugouSearch(query, timeoutMs)).map(c => ({
                    title: c.title,
                    artist: c.artist,
                    source: 'Kugou',
                    id: `${c.id}:${c.accesskey}`,
                    preview: '',
                    durationSec: c.durationSec
                }))
        ],
        [
            'NetEase',
            async () =>
                (await providers.neteaseSearch(query, timeoutMs)).map(c => ({
                    title: c.title,
                    artist: c.artist,
                    source: 'NetEase',
                    id: String(c.id),
                    preview: '',
                    durationSec: c.durationSec
                }))
        ],
        [
            'Kuwo',
            async () =>
                (await providers.kuwoSearch(query, timeoutMs)).map(c => ({
                    title: c.title,
                    artist: c.artist,
                    source: 'Kuwo',
                    id: String(c.id),
                    preview: '',
                    durationSec: c.durationSec
                }))
        ],
        [
            'Deezer',
            async () =>
                (await providers.deezerSearch(query, timeoutMs)).map(c => ({
                    title: c.title,
                    artist: c.artist,
                    source: 'Deezer',
                    id: String(c.id),
                    preview: '',
                    durationSec: c.durationSec
                }))
        ]
    ];
    if (String(process.env.AMLL_ENABLED || '').toLowerCase() === 'true') {
        jobs.push([
            'AMLL',
            async () =>
                (await providers.amllSearch(query, timeoutMs)).map(c => ({
                    title: c.title,
                    artist: c.artist,
                    source: 'AMLL',
                    id: String(c.id),
                    preview: ''
                }))
        ]);
    }

    const settled = await Promise.allSettled(
        jobs.map(([, fn]) => withTimeout(Promise.resolve().then(fn), timeoutMs, 'search'))
    );
    const all = [];
    settled.forEach(s => {
        if (s.status === 'fulfilled') {all.push(...s.value);}
    });
    const seen = new Set();
    return all
        .filter(c => c.title && !seen.has(`${c.source}|${c.id}`) && seen.add(`${c.source}|${c.id}`))
        .map(c => ({ ...c, _s: scoreMatch(query, c) }))
        .sort((a, b) => b._s - a._s)
        .slice(0, 40)
        .map(({ _s, ...rest }) => rest);
}

function previewOf(text) {
    if (!text) {return '';}
    const clean = String(text)
        .replace(/\[\d{1,3}:\d{1,2}(?:[.:]\d{1,3})?\]/g, '')
        .trim();
    return clean ? `${clean.slice(0, 100)}...` : '';
}

/**
 * Fetch lyrics by a source-specific id (as returned by searchCandidates).
 * Also accepts the legacy "title-artist" id shape, resolving it through
 * that provider's normal search.
 */
async function getBySourceId(source, id, opts = {}) {
    const timeoutMs =
        opts.timeoutMs && opts.timeoutMs > 0 ? Number(opts.timeoutMs) : DEFAULT_TIMEOUT_MS;
    const name = normalizeProviderName(source);
    if (!name)
    {return {
        success: false,
        error: `未知或已移除的歌詞來源: ${source}`,
        provider: String(source || '')
    };}
    if ((id === null || id === undefined) || String(id).trim() === '')
    {return { success: false, error: 'id is required', provider: name };}
    const idStr = decodeURIComponent(String(id)).trim();
    const query = { title: '', artist: '', wbw: opts.wbw !== false, timeoutMs };
    const def = PROVIDER_DEFS.find(d => d.name === name);

    const finish = async promise => {
        try {
            const result = await withTimeout(promise, timeoutMs, name);
            result.score = scoreCandidate(result, {
                title: result.matchedTitle,
                artist: result.matchedArtist,
                wbw: query.wbw
            });
            return result;
        } catch (err) {
            return { success: false, error: err.message || String(err), provider: name };
        }
    };

    // Legacy "title-artist" ids (and any non-id shape for search-only sources).
    const looksLikeTitleArtist =
        /-.+/.test(idStr) &&
        !/^\d+$/.test(idStr) &&
        !(name === 'QQMusic' && /^[A-Za-z0-9]{10,}$/.test(idStr)) &&
        !(name === 'Kugou' && /^\d+:/.test(idStr)) &&
        !(name === 'YouTubeMusic' && /^[\w-]{11}$/.test(idStr));
    if (looksLikeTitleArtist && name !== 'Lrclib') {
        if (!isEnabled(def))
        {return { success: false, error: `${name} 未啟用：${def.note}`, provider: name };}
        const parts = idStr.split('-');
        const title = parts.slice(0, -1).join('-').trim();
        const artist = parts[parts.length - 1].trim();
        return fetchLyrics({ title, artist, provider: name, wbw: query.wbw, timeoutMs });
    }

    switch (name) {
    case 'Lrclib':
        return finish(providers.lrclibById(idStr, timeoutMs));
    case 'QQMusic':
        return finish(providers.qqLyricsForSong({ id: idStr, title: '', artist: '' }, query));
    case 'Kugou': {
        const [kid, accesskey] = idStr.split(':');
        if (!accesskey)
        {return {
            success: false,
            error: 'Kugou id 需為 "id:accesskey" 格式',
            provider: name
        };}
        return finish(
            providers.kugouLyricsForCandidate(
                { id: kid, accesskey, title: '', artist: '' },
                query
            )
        );
    }
    case 'NetEase':
        return finish(
            providers.neteaseLyricsForSong({ id: idStr, title: '', artist: '' }, query)
        );
    case 'Kuwo':
        return finish(providers.kuwoLyricsForSong({ id: idStr, title: '', artist: '' }, query));
    case 'Deezer':
        return finish(
            providers.deezerLyricsForTrack({ id: idStr, title: '', artist: '' }, query)
        );
    case 'YouTubeMusic':
        return finish(
            providers.youtubeLyricsForSong({ id: idStr, title: '', artist: '' }, query)
        );
    case 'AMLL':
        if (!isEnabled(def))
        {return { success: false, error: `AMLL 未啟用：${def.note}`, provider: name };}
        return finish(providers.amllLyricsForItem({ id: idStr, title: '', artist: '' }, query));
    default:
        return {
            success: false,
            error: `${name} 不支援以 id 直接查詢：${def ? def.note : ''}`,
            provider: name
        };
    }
}

module.exports = {
    normalizeProviderName,
    listProviders,
    fetchLyrics,
    searchAll,
    searchCandidates,
    getBySourceId,
    // parsers & scoring (exported for tests / reuse)
    parseLrc: parsers.parseLrc,
    parseEnhancedLrc: parsers.parseEnhancedLrc,
    parseYrc: parsers.parseYrc,
    parseQrc: parsers.parseQrc,
    parseKrc: parsers.parseKrc,
    parseRichsync: parsers.parseRichsync,
    parseTtml: parsers.parseTtml,
    plainToLines: parsers.plainToLines,
    mergeTracks: parsers.mergeTracks,
    decryptKrc: parsers.decryptKrc,
    decryptQrc: parsers.decryptQrc,
    encryptQrcHex: parsers.encryptQrcHex,
    qqTripleDes: parsers.qqTripleDes,
    toLrc: parsers.toLrc,
    toPlainText: parsers.toPlainText,
    similarity,
    artistSimilarity,
    scoreMatch,
    scoreCandidate,
    hasWordTiming,
    hasLineTiming
};
