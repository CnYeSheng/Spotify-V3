'use strict';
/** Matching / scoring helpers and a small HTTP layer (lazy axios, fetch fallback). */

const BROWSER_UA =
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 ' +
    '(KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

/** Normalize a title/artist for comparison. */

// Common Traditional -> Simplified characters, so 周杰倫 matches 周杰伦 etc.
const T2S = {
    倫: '伦',
    傑: '杰',
    華: '华',
    國: '国',
    愛: '爱',
    夢: '梦',
    風: '风',
    雲: '云',
    樂: '乐',
    詞: '词',
    聽: '听',
    說: '说',
    這: '这',
    裡: '里',
    裏: '里',
    麼: '么',
    為: '为',
    來: '来',
    時: '时',
    間: '间',
    過: '过',
    還: '还',
    會: '会',
    個: '个',
    們: '们',
    對: '对',
    開: '开',
    關: '关',
    門: '门',
    問: '问',
    題: '题',
    頭: '头',
    臉: '脸',
    淚: '泪',
    傷: '伤',
    離: '离',
    別: '别',
    見: '见',
    長: '长',
    髮: '发',
    發: '发',
    後: '后',
    點: '点',
    線: '线',
    紅: '红',
    藍: '蓝',
    綠: '绿',
    黃: '黄',
    飛: '飞',
    鳥: '鸟',
    魚: '鱼',
    馬: '马',
    龍: '龙',
    鳳: '凤',
    劉: '刘',
    陳: '陈',
    張: '张',
    楊: '杨',
    吳: '吴',
    鄭: '郑',
    謝: '谢',
    韓: '韩',
    馮: '冯',
    於: '于',
    蕭: '萧',
    鄧: '邓',
    許: '许',
    呂: '吕',
    蘇: '苏',
    盧: '卢',
    蔣: '蒋',
    賈: '贾',
    葉: '叶',
    閻: '阎',
    餘: '余',
    鍾: '钟',
    範: '范',
    譚: '谭',
    鄒: '邹',
    陸: '陆',
    顧: '顾',
    萬: '万',
    錢: '钱',
    湯: '汤',
    嚴: '严',
    溫: '温',
    蘆: '芦',
    魯: '鲁',
    韋: '韦',
    畢: '毕',
    聶: '聂',
    叢: '丛',
    齊: '齐',
    莊: '庄',
    塗: '涂',
    費: '费',
    紀: '纪',
    歐: '欧',
    項: '项',
    遊: '游',
    陽: '阳',
    衛: '卫',
    鮑: '鲍',
    單: '单',
    寧: '宁',
    閔: '闵',
    復: '复',
    歸: '归',
    書: '书',
    寫: '写',
    畫: '画',
    詩: '诗',
    賦: '赋',
    韻: '韵',
    節: '节',
    彈: '弹',
    劇: '剧',
    視: '视',
    頻: '频',
    錄: '录',
    製: '制',
    導: '导',
    員: '员',
    藝: '艺',
    術: '术',
    學: '学',
    園: '园',
    業: '业',
    禮: '礼',
    慶: '庆',
    歡: '欢',
    懼: '惧',
    驚: '惊',
    嚇: '吓',
    鬧: '闹',
    靜: '静',
    動: '动',
    態: '态',
    勢: '势',
    氣: '气',
    勁: '劲',
    強: '强',
    勝: '胜',
    敗: '败',
    輸: '输',
    贏: '赢',
    戰: '战',
    鬥: '斗',
    爭: '争',
    奪: '夺',
    搶: '抢',
    騙: '骗',
    謊: '谎',
    誠: '诚',
    實: '实',
    虛: '虚',
    惡: '恶',
    醜: '丑',
    帥: '帅',
    麗: '丽',
    艷: '艳',
    妝: '妆',
    飾: '饰',
    裝: '装',
    褲: '裤',
    襪: '袜',
    鏡: '镜',
    錶: '表',
    鏈: '链',
    環: '环',
    鑽: '钻',
    寶: '宝',
    銀: '银',
    銅: '铜',
    鐵: '铁',
    鋼: '钢',
    鋁: '铝',
    錫: '锡',
    鉛: '铅',
    鋅: '锌',
    乾: '干',
    幹: '干',
    麵: '面',
    鬆: '松',
    臺: '台',
    灣: '湾',
    彎: '弯',
    變: '变',
    戀: '恋',
    憂: '忧',
    優: '优',
    郵: '邮',
    猶: '犹',
    準: '准',
    隻: '只',
    颱: '台',
    檯: '台',
    複: '复',
    孫: '孙',
    趙: '赵',
    羅: '罗',
    賀: '贺',
    賴: '赖',
    龔: '龚',
    龐: '庞',
    蘭: '兰',
    顏: '颜'
};

function normalizeText(s) {
    return String(s || '')
        .normalize('NFKC')
        .replace(/./g, ch => T2S[ch] || ch)
        .toLowerCase()
        .replace(/<[^>]+>/g, '')
        .replace(/\((?:feat\.?|ft\.?|with)[^)]*\)/g, '')
        .replace(/\[(?:feat\.?|ft\.?)[^\]]*\]/g, '')
        .replace(/\b(?:feat\.?|ft\.?)\b.*$/g, '')
        .replace(
            /[-–—]\s*(?:remaster(?:ed)?|live|acoustic|instrumental|karaoke|cover|version|edit|mix).*$/g,
            ''
        )
        .replace(/[\s\-–—_·・,，.。'’"“”!！?？:：;；/\\|()（）[\]「」『』&＆+＋*＊~～]/g, '')
        .trim();
}

function levenshtein(a, b) {
    if (a === b) {return 0;}
    if (!a.length) {return b.length;}
    if (!b.length) {return a.length;}
    let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i += 1) {
        const cur = [i];
        for (let j = 1; j <= b.length; j += 1) {
            cur[j] = Math.min(
                prev[j] + 1,
                cur[j - 1] + 1,
                prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
            );
        }
        prev = cur;
    }
    return prev[b.length];
}

function diceBigrams(a, b) {
    if (a.length < 2 || b.length < 2) {return a === b ? 1 : 0;}
    const grams = new Map();
    for (let i = 0; i < a.length - 1; i += 1) {
        const g = a.slice(i, i + 2);
        grams.set(g, (grams.get(g) || 0) + 1);
    }
    let hit = 0;
    for (let i = 0; i < b.length - 1; i += 1) {
        const g = b.slice(i, i + 2);
        const n = grams.get(g) || 0;
        if (n > 0) {
            hit += 1;
            grams.set(g, n - 1);
        }
    }
    return (2 * hit) / (a.length - 1 + b.length - 1);
}

/** 0..1 similarity between two title/artist strings. */
function similarity(a, b) {
    const x = normalizeText(a);
    const y = normalizeText(b);
    if (!x || !y) {return 0;}
    if (x === y) {return 1;}
    if (x.includes(y) || y.includes(x)) {
        return Math.max(0.85, Math.min(x.length, y.length) / Math.max(x.length, y.length));
    }
    const lev = 1 - levenshtein(x, y) / Math.max(x.length, y.length);
    return Math.max(0, Math.min(1, Math.max(lev, diceBigrams(x, y))));
}

/** Artist strings may list several names; score against the best part too. */
function artistSimilarity(a, b) {
    const whole = similarity(a, b);
    const parts = String(b || '')
        .split(/[,、/&＆;；]|(?:\s+and\s+)|(?:\s+x\s+)/i)
        .map(p => p.trim())
        .filter(Boolean);
    let best = whole;
    for (const p of parts) {best = Math.max(best, similarity(a, p));}
    const aParts = String(a || '')
        .split(/[,、/&＆;；]/)
        .map(p => p.trim())
        .filter(Boolean);
    for (const p of aParts) {best = Math.max(best, similarity(p, b));}
    return best;
}

/**
 * Score a search candidate {title, artist, durationSec} against the query.
 * Returns roughly 0..100. Used to pick the best match inside a provider.
 */
function scoreMatch(query, candidate) {
    const q = query || {};
    const c = candidate || {};
    let score = similarity(q.title, c.title) * 55;
    if (q.artist) {score += artistSimilarity(q.artist, c.artist) * 30;}
    else {score += 15;}
    if (q.durationSec && c.durationSec) {
        const diff = Math.abs(Number(q.durationSec) - Number(c.durationSec));
        if (diff <= 2) {score += 15;}
        else if (diff <= 5) {score += 11;}
        else if (diff <= 10) {score += 6;}
        else if (diff <= 20) {score += 0;}
        else {score -= Math.min(30, diff);}
    } else {
        score += 5;
    }
    if (q.album && c.album) {score += similarity(q.album, c.album) * 5;}
    return Math.round(score * 10) / 10;
}

function hasWordTiming(lyrics) {
    return (
        Array.isArray(lyrics) && lyrics.some(l => l && Array.isArray(l.words) && l.words.length > 0)
    );
}
function hasLineTiming(lyrics) {
    return Array.isArray(lyrics) && lyrics.some(l => l && typeof l.time === 'number');
}

/**
 * Score a finished unified result against the query for auto-selection.
 * Word-by-word > line-synced > plain dominates; then title/artist
 * similarity, duration error, translation/romanization presence.
 */
function scoreCandidate(result, query) {
    if (!result || !Array.isArray(result.lyrics) || !result.lyrics.length) {return -Infinity;}
    const q = query || {};
    let score = hasWordTiming(result.lyrics) ? 1000 : hasLineTiming(result.lyrics) ? 600 : 200;
    if (q.wbw && hasWordTiming(result.lyrics)) {score += 50;}
    score += similarity(q.title, result.matchedTitle || q.title) * 80;
    if (q.artist) {score += artistSimilarity(q.artist, result.matchedArtist || '') * 60;}
    // Album as a tie-breaker (concept: match on title/artist/album/duration):
    // same title+artist on different albums (live vs studio) should prefer
    // the requested album, but never outweigh title/artist/duration.
    if (q.album && result.matchedAlbum) {score += similarity(q.album, result.matchedAlbum) * 20;}
    if (q.durationSec && result.durationSec) {
        const diff = Math.abs(Number(q.durationSec) - Number(result.durationSec));
        score +=
            diff <= 2
                ? 40
                : diff <= 5
                    ? 30
                    : diff <= 10
                        ? 15
                        : diff <= 20
                            ? 0
                            : -Math.min(80, diff * 2);
    }
    if (result.lyrics.some(l => l && l.translation)) {score += 12;}
    if (result.lyrics.some(l => l && l.romanized)) {score += 5;}
    score += Math.min(10, result.lyrics.length / 10);
    return Math.round(score * 10) / 10;
}

/** Pick the best candidate; returns null when nothing looks like the song. */
function pickBest(query, candidates, minScore) {
    let best = null;
    for (const c of candidates || []) {
        const s = scoreMatch(query, c);
        if (!best || s > best._matchScore) {best = { ...c, _matchScore: s };}
    }
    if (!best) {return null;}
    const titleSim = similarity(query && query.title, best.title);
    if (titleSim < 0.3 && best._matchScore < ((minScore === null || minScore === undefined) ? 45 : minScore)) {return null;}
    return best;
}

function withTimeout(promise, timeoutMs, label) {
    const ms = timeoutMs && timeoutMs > 0 ? timeoutMs : 12000;
    let timer;
    const timeout = new Promise((_, reject) => {
        timer = setTimeout(
            () => reject(new Error(`${label || 'request'} timed out after ${ms}ms`)),
            ms
        );
        if (timer.unref) {timer.unref();}
    });
    return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

let axiosCache; // undefined = not tried, null = unavailable
function loadAxios() {
    if (axiosCache !== undefined) {return axiosCache;}
    try {
        axiosCache = require('axios');
    } catch (_) {
        axiosCache = null;
    }
    return axiosCache;
}

/**
 * Minimal HTTP helper. Uses axios when installed, otherwise global fetch,
 * so the module (and its tests) work before `npm install`.
 * Resolves { status, data, headers} for any HTTP status; rejects only
 * on network error / timeout. data is parsed JSON when possible.
 */
async function httpRequest(opts) {
    const axios = loadAxios();
    if (axios) {
        try {
            return await httpViaAxios(axios, opts);
        } catch (err) {
            // Some deployments route through a proxy that axios mishandles
            // (e.g. Host header vs proxy authority); fetch usually copes.
            if (typeof fetch !== 'function') {throw err;}
        }
    }
    return httpViaFetch(opts);
}

async function httpViaAxios(
    axios,
    { method = 'GET', url, params, data, headers = {}, timeoutMs = 12000 }
) {
    const res = await axios.request({
        method,
        url,
        params,
        data,
        headers: { 'User-Agent': BROWSER_UA, ...headers },
        timeout: timeoutMs,
        validateStatus: () => true,
        transformResponse: [d => d]
    });
    return { status: res.status, data: maybeJson(res.data), headers: res.headers };
}

async function httpViaFetch({
    method = 'GET',
    url,
    params,
    data,
    headers = {},
    timeoutMs = 12000
}) {
    const u = new URL(url);
    if (params) {
        for (const [k, v] of Object.entries(params)) {
            if (v !== undefined && v !== null && v !== '') {u.searchParams.set(k, String(v));}
        }
    }
    const init = {
        method,
        headers: { 'User-Agent': BROWSER_UA, ...headers },
        signal: AbortSignal.timeout(timeoutMs)
    };
    if (data !== undefined && method !== 'GET') {
        if (typeof data === 'string' || Buffer.isBuffer(data)) {init.body = data;}
        else {
            init.body = JSON.stringify(data);
            init.headers['Content-Type'] = init.headers['Content-Type'] || 'application/json';
        }
    }
    const res = await fetch(u, init);
    const text = await res.text();
    return { status: res.status, data: maybeJson(text), headers: res.headers };
}

function maybeJson(data) {
    if (typeof data !== 'string') {return data;}
    const t = data.trim();
    if ((t.startsWith('{') && t.endsWith('}')) || (t.startsWith('[') && t.endsWith(']'))) {
        try {
            return JSON.parse(t);
        } catch (_) {
            return data;
        }
    }
    return data;
}

module.exports = {
    BROWSER_UA,
    normalizeText,
    similarity,
    artistSimilarity,
    scoreMatch,
    scoreCandidate,
    pickBest,
    hasWordTiming,
    hasLineTiming,
    withTimeout,
    httpRequest
};
