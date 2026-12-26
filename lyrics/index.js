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
 *
 * Wave 1 ported Folia (AGPL-3.0) matching/parsing; wave 2 ported
 * LDDC (GPL-3.0-only sections) multi-track LRC, alternate-track
 * alignment, title-tag/artist handling and provider fallbacks;
 * wave 3 ported Mineradio (GPL-3.0 sections) derivative-version
 * markers and cross-source translation grafting.
 * See docs/lyrics-folia-port.md, docs/lyrics-lddc-port.md,
 * docs/mineradio-port.md, NOTICE.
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
    withTimeout,
    isSameTitleVersion,
    titleSimilarityForMatch,
    titleVersionMarkers,
    bracketTitleAliases,
    normalizeTitleForSearch,
    buildSearchQuery,
    buildAmllSearchQueries,
    isPureMusicText,
    isPureMusicLines
} = require('./util');

const DEFAULT_TIMEOUT_MS = 12000;

const PROVIDER_DEFS = [
    {
        name: 'QQMusic',
        wordByWord: true,
        timeoutCapMs: 6500,
        fetch: providers.fetchQQMusic,
        note: 'QRC 逐字（QQ 自訂 DES 變體解密）＋翻譯/羅馬音，逐行 LRC 備援'
    },
    {
        name: 'NetEase',
        wordByWord: true,
        timeoutCapMs: 6500,
        fetch: providers.fetchNetEase,
        note: 'YRC 逐字＋翻譯/羅馬音（NeteaseCloudMusicApi，缺套件時直連公開端點）'
    },
    {
        name: 'Kugou',
        wordByWord: true,
        timeoutCapMs: 6500,
        fetch: providers.fetchKugou,
        note: 'KRC 逐字（XOR+zlib 解密）＋language 段翻譯/羅馬音'
    },
    {
        name: 'Musixmatch',
        wordByWord: true,
        timeoutCapMs: 6500,
        fetch: providers.fetchMusixmatch,
        note: '行動閘道匿名 token；richsync 逐字，401/captcha 時退避 5 分鐘'
    },
    {
        name: 'Lrclib',
        wordByWord: false,
        timeoutCapMs: 4500,
        fetch: providers.fetchLrclib,
        note: 'LRCLIB 公開 API，逐行/純文字，無需 key'
    },
    {
        name: 'Kuwo',
        wordByWord: false,
        timeoutCapMs: 4500,
        fetch: providers.fetchKuwo,
        note: '逐行歌詞；LRCX 逐字格式未實作'
    },
    {
        name: 'Deezer',
        wordByWord: false,
        timeoutCapMs: 4500,
        fetch: providers.fetchDeezer,
        note: '公開搜尋＋匿名 JWT GraphQL SynchronizedLyrics，逐行'
    },
    {
        name: 'YouTubeMusic',
        wordByWord: false,
        plainOnly: true,
        timeoutCapMs: 3500,
        fetch: providers.fetchYouTubeMusic,
        note: 'youtubei.js 搜尋＋getLyrics，純文字（無時間軸）'
    },
    {
        name: 'AMLL',
        wordByWord: true,
        timeoutCapMs: 6500,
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

/**
 * Per-provider timeout cap for parallel (auto/searchAll) mode: a slow
 * source must not hold the whole request hostage for the full default
 * 12s. Explicit single-provider queries keep the caller's timeout.
 */
function providerTimeoutMs(def, query, options) {
    const opts = options || {};
    if (opts.uncapped) {return query.timeoutMs;}
    const cap = def.timeoutCapMs && def.timeoutCapMs > 0 ? def.timeoutCapMs : query.timeoutMs;
    return Math.min(query.timeoutMs, cap);
}

async function runProvider(def, query, options) {
    const capMs = providerTimeoutMs(def, query, options);
    const result = await withTimeout(
        Promise.resolve().then(() => def.fetch({ ...query, timeoutMs: capMs })),
        capMs,
        def.name
    );
    result.score = scoreCandidate(result, query);
    return result;
}

/**
 * "Excellent" = safe to return without waiting for slower sources:
 * title/artist similarity high and duration close (when both known).
 * Tier (word-by-word / synced / plain) is judged by the caller.
 */
function isExcellentMatch(result, query) {
    if (!result || !Array.isArray(result.lyrics) || result.lyrics.length < 5) {return false;}
    const titleSim = query.title
        ? titleSimilarityForMatch(query, result.matchedTitle || '', result)
        : 1;
    if (titleSim < 0.85) {return false;}
    // A different cut (live/karaoke/language version) is never safe to
    // return early: a slower source may hold the right one (Folia
    // matchScore version markers; see docs/lyrics-folia-port.md).
    if (query.title && result.matchedTitle &&
        !isSameTitleVersion(query.title, result.matchedTitle)) {return false;}
    const artistSim = query.artist
        ? artistSimilarity(query.artist, result.matchedArtist || '')
        : 1;
    if (artistSim < 0.7) {return false;}
    if (query.durationSec && result.durationSec) {
        if (Math.abs(Number(query.durationSec) - Number(result.durationSec)) > 5) {
            return false;
        }
    } else if (query.durationSec && !result.durationSec) {
        // Duration unverifiable: demand a near-perfect name match.
        if (titleSim < 0.92 || artistSim < 0.85) {return false;}
    }
    return true;
}

/** Highest score a still-pending provider could reach (tier base + bonuses). */
function maxPossibleScore(def) {
    const tierBase = def.wordByWord ? 1000 : def.plainOnly ? 200 : 600;
    // scoreCandidate bonuses: wbw 50 + title 80 + artist 60 + album 20
    // + duration 40 + translation 12 + romanized 5 + line count 10 = 277.
    return tierBase + 277;
}

/**
 * Run providers in parallel and collect successes sorted by score
 * (array also carries .errors). With earlyReturn (auto best-only mode):
 *  - an excellent word-by-word result returns immediately;
 *  - a result no pending provider can outscore returns immediately
 *    (e.g. synced in hand, only plain-text YouTubeMusic still pending);
 *  - an excellent synced/plain result starts a short grace window for
 *    a better tier to arrive, then returns the best so far.
 * Without earlyReturn (searchAll) every provider is awaited, subject
 * to per-provider timeout caps. Abandoned providers keep running in
 * the background; their rejections are handled here, never unhandled.
 */
function collectResults(query, defs, options) {
    const opts = options || {};
    const earlyReturn = !!opts.earlyReturn;
    const syncedGraceMs = opts.syncedGraceMs === undefined ? 1200 : opts.syncedGraceMs;
    const plainGraceMs = opts.plainGraceMs === undefined ? 1800 : opts.plainGraceMs;
    return new Promise(resolve => {
        const ok = [];
        const errors = [];
        const pending = new Set(defs);
        let done = false;
        let graceTimer = null;

        const finish = () => {
            if (done) {return;}
            done = true;
            if (graceTimer) {clearTimeout(graceTimer);}
            ok.sort((a, b) => b.score - a.score);
            ok.errors = errors;
            resolve(ok);
        };

        const maybeFinishEarly = () => {
            if (!earlyReturn || done || !ok.length) {return;}
            const best = ok.reduce((a, b) => (b.score > a.score ? b : a));
            if (isExcellentMatch(best, query) && hasWordTiming(best.lyrics)) {
                finish();
                return;
            }
            const pendingMax = Math.max(0, ...[...pending].map(maxPossibleScore));
            if (best.score > pendingMax) {
                finish();
                return;
            }
            if (!graceTimer && isExcellentMatch(best, query)) {
                const graceMs = hasLineTiming(best.lyrics) ? syncedGraceMs : plainGraceMs;
                graceTimer = setTimeout(finish, graceMs);
            }
        };

        if (!defs.length) {
            finish();
            return;
        }
        defs.forEach(def => {
            runProvider(def, query).then(
                result => {
                    pending.delete(def);
                    if (result && result.success) {ok.push(result);}
                    else {
                        errors.push({
                            provider: def.name,
                            error: (result && result.error) || 'unknown error'
                        });
                    }
                    if (!pending.size) {finish();}
                    else {maybeFinishEarly();}
                },
                err => {
                    pending.delete(def);
                    errors.push({
                        provider: def.name,
                        error: (err && err.message) || String(err)
                    });
                    if (!pending.size) {finish();}
                    else {maybeFinishEarly();}
                }
            );
        });
    });
}


/**
 * Cross-source alternate-track grafting (Mineradio wave 3, GPL-3.0):
 * Mineradio fetches a NetEase translation fallback when the playing
 * source has lyrics but no translation (06-lyrics/00-lyrics-fetch-
 * parse.js fetchNeteaseLyricTranslationFallback /
 * mergeNeteaseFallbackTranslationsIntoCurrent). Our parallel
 * collection already holds other sources' results, so instead of a
 * second waterfall request we graft translation/romanized tracks
 * from an already-collected donor onto the winning result when the
 * winner lacks them. No extra waiting: donors that arrive after an
 * early return are not used (no latency regression).
 *
 * Guards against grafting another cut's translation: donor must name
 * the same title version as the winner, durations must agree within
 * 5s when both known, and the graft must attach to at least 40% of
 * eligible lines (and at least 3) or it is reverted.
 */
function graftAlternateTracks(best, others) {
    if (!best || !Array.isArray(best.lyrics) || !best.lyrics.length) {return best;}
    const donors = (others || []).filter(d => d && d !== best &&
        Array.isArray(d.lyrics) && d.lyrics.length);
    if (!donors.length) {return best;}
    let lines = null;
    for (const field of ['translation', 'romanized']) {
        const source = lines || best.lyrics;
        const eligible = source.filter(l => l && l.text && l.text.trim());
        const covered = eligible.filter(l => l[field]).length;
        if (!eligible.length || covered / eligible.length >= 0.2) {continue;}
        for (const donor of donors) {
            if (best.matchedTitle && donor.matchedTitle &&
                !isSameTitleVersion(best.matchedTitle, donor.matchedTitle)) {
                continue;
            }
            if (best.durationSec && donor.durationSec &&
                Math.abs(Number(best.durationSec) - Number(donor.durationSec)) > 5) {
                continue;
            }
            const track = donor.lyrics
                .filter(l => l && l[field] && String(l[field]).trim())
                .map(l => ({ time: l.time, text: String(l[field]).trim() }));
            if (track.length < 3) {continue;}
            // Timed donor tracks must actually align in time first:
            // mergeTracks' equal-count index pairing would otherwise
            // attach a systematically shifted track line-by-line.
            const timedTrack = track.filter(e => typeof e.time === 'number');
            if (timedTrack.length >= 3) {
                const lineTimes = eligible
                    .map(l => l.time)
                    .filter(t => typeof t === 'number');
                const aligned = timedTrack.filter(e =>
                    lineTimes.some(t => Math.abs(t - e.time) <= 1000)).length;
                if (aligned < Math.max(3, Math.ceil(eligible.length * 0.4))) {
                    continue;
                }
            }
            const trial = source.map(l => ({ ...l }));
            parsers.mergeTracks(
                trial,
                field === 'translation' ? track : null,
                field === 'romanized' ? track : null
            );
            const attached = trial.filter(l => l && l[field]).length - covered;
            if (attached >= Math.max(3, Math.ceil(eligible.length * 0.4))) {
                lines = trial;
                break;
            }
        }
    }
    if (lines) {best.lyrics = lines;}
    return best;
}

/**
 * Fetch lyrics. With a provider name, queries only that source.
 * Without one (or 'auto'), queries every enabled provider in parallel
 * and returns the best-scoring result, returning early once an
 * excellent word-by-word result lands (see collectResults).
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
            return await runProvider(def, query, { uncapped: true });
        } catch (err) {
            return { success: false, error: err.message || String(err), provider: name };
        }
    }

    const results = await collectResults(query, PROVIDER_DEFS.filter(isEnabled), {
        earlyReturn: true
    });
    if (results.length) {return graftAlternateTracks(results[0], results.slice(1));}
    return {
        success: false,
        error: '所有歌詞來源都查不到這首歌',
        errors: results.errors || []
    };
}

async function searchAllInternal(query) {
    return collectResults(query, PROVIDER_DEFS.filter(isEnabled), { earlyReturn: false });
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
    // Candidate search is interactive; cap each source at 6s.
    const timeoutMs = Math.min(
        opts.timeoutMs && opts.timeoutMs > 0 ? Number(opts.timeoutMs) : DEFAULT_TIMEOUT_MS,
        6000
    );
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
    graftAlternateTracks,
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
    parseAwlrc: parsers.parseAwlrc,
    parseVtt: parsers.parseVtt,
    extractAwlrcContainer: parsers.extractAwlrcContainer,
    plainToLines: parsers.plainToLines,
    mergeTracks: parsers.mergeTracks,
    mergeTracksByReference: parsers.mergeTracksByReference,
    isSameLineText: parsers.isSameLineText,
    judgeLyricsType: parsers.judgeLyricsType,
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
    hasLineTiming,
    // Folia-ported matching helpers (docs/lyrics-folia-port.md)
    isSameTitleVersion,
    titleVersionMarkers,
    bracketTitleAliases,
    normalizeTitleForSearch,
    buildSearchQuery,
    buildAmllSearchQueries,
    isPureMusicText,
    isPureMusicLines,
    // internal, exported for offline mock-provider tests
    _collectResults: collectResults,
    _isExcellentMatch: isExcellentMatch,
    _providerTimeoutMs: providerTimeoutMs
};
