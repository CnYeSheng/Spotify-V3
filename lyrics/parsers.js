'use strict';
/**
 * Pure lyric-format parsers (no external dependencies).
 * All parsers return an array of unified lines:
 *   { time?: number(ms), text: string,
 *     words?: [{ time:number(ms), text:string, duration:number(ms) }],
 *     translation?: string, romanized?: string }
 * Implementations are written from the public format descriptions of
 * LRC / Enhanced LRC / YRC / QRC / KRC / Musixmatch richsync / TTML.
 */
const zlib = require('node:zlib');
const crypto = require('node:crypto');

function decodeEntities(s) {
    return String((s === null || s === undefined) ? '' : s)
        .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
        .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
        .replace(/&quot;/g, '"')
        .replace(/&apos;/g, '\'')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&');
}

/** "mm:ss.xx" / "hh:mm:ss.xxx" / "ss.xx" -> ms, or null. */
function clockToMs(v) {
    if ((v === null || v === undefined)) {return null;}
    const s = String(v).trim();
    let m = s.match(/^(\d+(?:\.\d+)?)s$/);
    if (m) {return Math.round(parseFloat(m[1]) * 1000);}
    m = s.match(/^(?:(\d+):)?(\d{1,2}):(\d{1,2})(?:[.:](\d{1,3}))?$/);
    if (m) {
        const frac = m[4] ? Number(m[4].padEnd(3, '0')) : 0;
        return ((Number(m[1] || 0) * 60 + Number(m[2])) * 60 + Number(m[3])) * 1000 + frac;
    }
    m = s.match(/^(\d+):(\d{1,2})(?:[.:](\d{1,3}))?$/);
    if (m) {
        const frac = m[3] ? Number(m[3].padEnd(3, '0')) : 0;
        return (Number(m[1]) * 60 + Number(m[2])) * 1000 + frac;
    }
    m = s.match(/^(\d+(?:\.\d+)?)$/);
    if (m) {return Math.round(parseFloat(m[1]) * 1000);}
    return null;
}

function sortLines(lines) {
    return lines
        .filter(l => l && typeof l.text === 'string')
        .sort(
            (a, b) => ((a.time === null || a.time === undefined) ? Infinity : a.time) - ((b.time === null || b.time === undefined) ? Infinity : b.time)
        );
}

/** Fill missing word durations from the next word / next line. */
function finalizeWords(lines) {
    const sorted = sortLines(lines);
    sorted.forEach((line, i) => {
        if (!line.words || !line.words.length) {return;}
        line.words.sort((a, b) => a.time - b.time);
        line.words.forEach((w, j) => {
            if ((w.duration === null || w.duration === undefined) || !(w.duration > 0)) {
                const next = line.words[j + 1];
                if (next) {w.duration = Math.max(0, next.time - w.time);}
                else {
                    const nextLine = sorted[i + 1];
                    w.duration =
                        nextLine && (nextLine.time !== null && nextLine.time !== undefined)
                            ? Math.max(0, Math.min(nextLine.time - w.time, 10000))
                            : 1000;
                }
            }
        });
        if (!line.text)
        {line.text = line.words
            .map(w => w.text)
            .join('')
            .trim();}
    });
    return sorted;
}

function plainToLines(text) {
    return String(text || '')
        .split(/\r?\n/)
        .map(t => t.trim())
        .filter(Boolean)
        .map(text => ({ text }));
}

const LRC_TAG = /\[(\d{1,3}:\d{1,2}(?:[.:]\d{1,3})?)\]/g;

/** Standard LRC. Word tags, if present, are stripped from the text. */
function parseLrc(text) {
    if (!text) {return [];}
    const src = String(text).replace(/^\uFEFF/, '');
    let offset = 0;
    const off = src.match(/\[offset:\s*([+-]?\d+)\s*\]/i);
    if (off) {offset = Number(off[1]) || 0;}
    const lines = [];
    for (const raw of src.split(/\r?\n/)) {
        const tags = [...raw.matchAll(LRC_TAG)];
        if (!tags.length) {continue;} // metadata / plain rows are skipped
        const body = raw
            .replace(LRC_TAG, '')
            .replace(/<\d{1,3}:\d{1,2}(?:[.:]\d{1,3})?>/g, '')
            .trim();
        for (const t of tags) {
            const ms = clockToMs(t[1]);
            if ((ms !== null && ms !== undefined)) {lines.push({ time: Math.max(0, ms + offset), text: body });}
        }
    }
    return sortLines(lines);
}

/**
 * Enhanced LRC: [mm:ss.xx]<mm:ss.xx>word<mm:ss.xx>word
 * and the inline-bracket variant [mm:ss.xx]word[mm:ss.xx]word.
 */
function parseEnhancedLrc(text) {
    if (!text) {return [];}
    const lines = [];
    for (const raw of String(text).split(/\r?\n/)) {
        const head = raw.match(/^\s*\[(\d{1,3}:\d{1,2}(?:[.:]\d{1,3})?)\](.*)$/);
        if (!head) {continue;}
        const lineTime = clockToMs(head[1]);
        const rest = head[2];
        const words = [];
        const wordRe = /<(\d{1,3}:\d{1,2}(?:[.:]\d{1,3})?)>([^<]*)/g;
        let m;
        let sawAngle = false;
        while ((m = wordRe.exec(rest))) {
            sawAngle = true;
            const t = clockToMs(m[1]);
            if ((t !== null && t !== undefined) && m[2] !== '') {words.push({ time: t, text: m[2] });}
        }
        if (!sawAngle) {
            // Inline bracket word tags after the first line tag.
            const parts = rest.split(/\[(\d{1,3}:\d{1,2}(?:[.:]\d{1,3})?)\]/);
            if (parts.length > 1) {
                if (parts[0]) {words.push({ time: lineTime, text: parts[0] });}
                for (let i = 1; i + 1 < parts.length; i += 2) {
                    const t = clockToMs(parts[i]);
                    if ((t !== null && t !== undefined) && parts[i + 1] !== '')
                    {words.push({ time: t, text: parts[i + 1] });}
                }
            }
        }
        const cleanWords = words.filter(w => w.text.trim() !== '' || w.text === ' ');
        const lineText = (
            cleanWords.length
                ? cleanWords.map(w => w.text).join('')
                : rest.replace(/<\d{1,3}:\d{1,2}(?:[.:]\d{1,3})?>/g, '')
        ).trim();
        const line = { time: lineTime, text: lineText };
        if (cleanWords.length) {
            line.words = cleanWords.map(w => ({ time: w.time, text: w.text }));
        }
        lines.push(line);
    }
    return finalizeWords(lines);
}

/** NetEase YRC: [startMs,durMs](startMs,durMs,flag)word... plus JSON credit rows. */
function parseYrc(text) {
    if (!text) {return [];}
    const lines = [];
    for (const raw of String(text).split(/\r?\n/)) {
        const s = raw.trim();
        if (!s) {continue;}
        if (s.startsWith('{')) {
            try {
                const j = JSON.parse(s);
                const txt = (j.c || [])
                    .map(c => c.tx || '')
                    .join('')
                    .trim();
                if (txt) {lines.push({ time: Number(j.t) || 0, text: txt });}
            } catch (_) {
                /* ignore malformed credit row */
            }
            continue;
        }
        const head = s.match(/^\[(\d+),(\d+)\](.*)$/);
        if (!head) {continue;}
        const lineTime = Number(head[1]);
        const words = [];
        const re = /\((\d+),(\d+),\d+\)([^(]*)/g;
        let m;
        while ((m = re.exec(head[3]))) {
            if (m[3] !== '') {words.push({ time: Number(m[1]), text: m[3], duration: Number(m[2]) });}
        }
        const line = {
            time: lineTime,
            text:
                words
                    .map(w => w.text)
                    .join('')
                    .trim() || head[3].trim()
        };
        if (words.length) {line.words = words;}
        lines.push(line);
    }
    return finalizeWords(lines);
}

/**
 * QQ QRC (already-decrypted text). Either the XML wrapper with a
 * LyricContent attribute, or bare lines: [startMs,durMs]word(startMs,durMs)word...
 */
function parseQrc(text) {
    if (!text) {return [];}
    let src = String(text);
    const attr = src.match(/LyricContent="([^"]*)"/);
    if (attr) {src = decodeEntities(attr[1]);}
    if (!/\[\d+,\d+\]/.test(src)) {
        // Some payloads decrypt to plain LRC instead.
        return /\[(\d{1,3}:\d{1,2})/.test(src) ? parseEnhancedLrc(src) : plainToLines(src);
    }
    const lines = [];
    for (const raw of src.split(/\r?\n/)) {
        const head = raw.trim().match(/^\[(\d+),(\d+)\](.*)$/);
        if (!head) {continue;}
        const words = [];
        const re = /([^(]*)\((\d+),(\d+)\)/g;
        let m;
        while ((m = re.exec(head[3]))) {
            if (m[1] !== '') {words.push({ time: Number(m[2]), text: m[1], duration: Number(m[3]) });}
        }
        const line = {
            time: Number(head[1]),
            text:
                words
                    .map(w => w.text)
                    .join('')
                    .trim() || head[3].replace(/\(\d+,\d+\)/g, '').trim()
        };
        if (words.length) {line.words = words;}
        lines.push(line);
    }
    return finalizeWords(lines);
}

/**
 * Kugou KRC (already-decrypted text):
 * [startMs,durMs]<offsetMs,durMs,flag>word... and an optional
 * [language:<base64 JSON>] header carrying translation / romanization
 * as per-line word arrays (type 1 = translation, type 0 = romanization).
 */
function parseKrc(text) {
    if (!text) {return [];}
    const src = String(text);
    let langTracks = [];
    const lang = src.match(/\[language:([A-Za-z0-9+/=]+)\]/);
    if (lang) {
        try {
            const j = JSON.parse(Buffer.from(lang[1], 'base64').toString('utf8'));
            langTracks = Array.isArray(j.content) ? j.content : [];
        } catch (_) {
            langTracks = [];
        }
    }
    const lines = [];
    for (const raw of src.split(/\r?\n/)) {
        const head = raw.trim().match(/^\[(\d+),(\d+)\](.*)$/);
        if (!head) {continue;}
        const lineTime = Number(head[1]);
        const words = [];
        const re = /<(\d+),(\d+),\d+>([^<]*)/g;
        let m;
        while ((m = re.exec(head[3]))) {
            if (m[3] !== '') {
                words.push({ time: lineTime + Number(m[1]), text: m[3], duration: Number(m[2]) });
            }
        }
        const line = {
            time: lineTime,
            text:
                words
                    .map(w => w.text)
                    .join('')
                    .trim() || head[3].replace(/<\d+,\d+,\d+>/g, '').trim()
        };
        if (words.length) {line.words = words;}
        lines.push(line);
    }
    const sorted = finalizeWords(lines);
    for (const track of langTracks) {
        const rows = track && track.lyricContent;
        if (!Array.isArray(rows)) {continue;}
        const field = track.type === 1 ? 'translation' : track.type === 0 ? 'romanized' : null;
        if (!field) {continue;}
        rows.forEach((row, i) => {
            if (!sorted[i] || !Array.isArray(row)) {return;}
            const joined = row.join('').trim();
            if (joined && joined !== '//') {sorted[i][field] = joined;}
        });
    }
    return sorted;
}

/** Musixmatch richsync body: JSON [{ts, te, l:[{c, o}]}] (seconds). */
function parseRichsync(body) {
    let arr = body;
    if (typeof body === 'string') {
        try {
            arr = JSON.parse(body);
        } catch (_) {
            return [];
        }
    }
    if (!Array.isArray(arr)) {return [];}
    const lines = [];
    for (const entry of arr) {
        if (!entry || typeof entry.ts !== 'number') {continue;}
        const lineTime = Math.round(entry.ts * 1000);
        const chunks = Array.isArray(entry.l) ? entry.l : [];
        const words = [];
        chunks.forEach((ch, i) => {
            const c = ch && (ch.c !== null && ch.c !== undefined) ? String(ch.c) : '';
            if (!c.trim()) {return;}
            const start = lineTime + Math.round((Number(ch.o) || 0) * 1000);
            const next = chunks.slice(i + 1).find(x => x && String(x.c || '').trim());
            let duration;
            if (next)
            {duration = Math.max(0, lineTime + Math.round((Number(next.o) || 0) * 1000) - start);}
            else if (typeof entry.te === 'number')
            {duration = Math.max(0, Math.round(entry.te * 1000) - start);}
            words.push({ time: start, text: c, duration });
        });
        const line = {
            time: lineTime,
            text: chunks
                .map(ch => (ch && ch.c) || '')
                .join('')
                .trim()
        };
        if (words.length) {line.words = words;}
        if (line.text || words.length) {lines.push(line);}
    }
    return finalizeWords(lines);
}

/** Apple-style TTML: <p begin end><span begin end>word</span>...</p>. */
function parseTtml(xml) {
    if (!xml) {return [];}
    const src = String(xml);
    const lines = [];
    const pRe = /<p\b([^>]*)>([\s\S]*?)<\/p>/g;
    let pm;
    while ((pm = pRe.exec(src))) {
        const attrs = pm[1];
        const inner = pm[2];
        const begin = attrs.match(/\bbegin="([^"]+)"/);
        const lineTime = begin ? clockToMs(begin[1]) : null;
        const words = [];
        let translation = '';
        let romanized = '';
        let text = '';
        // Walk spans and bare text in document order.
        const tokenRe = /<span\b([^>]*)>([\s\S]*?)<\/span>|([^<]+)/g;
        let tm;
        while ((tm = tokenRe.exec(inner))) {
            if ((tm[3] !== null && tm[3] !== undefined)) {
                text += decodeEntities(tm[3]);
                continue;
            }
            const sAttrs = tm[1];
            const sText = decodeEntities(tm[2].replace(/<[^>]+>/g, ''));
            const role = (sAttrs.match(/ttm:role="([^"]+)"/) || [])[1] || '';
            if (/translation/i.test(role)) {
                translation += sText;
                continue;
            }
            if (/roman/i.test(role)) {
                romanized += sText;
                continue;
            }
            if (/background|bg-/i.test(role)) {continue;}
            text += sText;
            const sb = sAttrs.match(/\bbegin="([^"]+)"/);
            const se = sAttrs.match(/\bend="([^"]+)"/);
            if (sb && sText !== '') {
                const start = clockToMs(sb[1]);
                const end = se ? clockToMs(se[1]) : null;
                if ((start !== null && start !== undefined)) {
                    words.push({
                        time: start,
                        text: sText,
                        duration: (end !== null && end !== undefined) ? Math.max(0, end - start) : undefined
                    });
                }
            }
        }
        text = text.trim();
        if (!text && !words.length) {continue;}
        const line = {
            text:
                text ||
                words
                    .map(w => w.text)
                    .join('')
                    .trim()
        };
        if ((lineTime !== null && lineTime !== undefined)) {line.time = lineTime;}
        else if (words.length) {line.time = words[0].time;}
        if (words.length) {line.words = words;}
        if (translation.trim()) {line.translation = translation.trim();}
        if (romanized.trim()) {line.romanized = romanized.trim();}
        lines.push(line);
    }
    return finalizeWords(lines);
}

/**
 * Merge translation / romanization tracks (arrays of unified lines)
 * into main lines by nearest timestamp (within toleranceMs).
 */
function mergeTracks(lines, translationLines, romanizedLines, toleranceMs) {
    const tol = (toleranceMs === null || toleranceMs === undefined) ? 600 : toleranceMs;
    const attach = (track, field) => {
        if (!Array.isArray(track) || !track.length) {return;}
        for (const line of lines) {
            if ((line.time === null || line.time === undefined) || line[field]) {continue;}
            let best = null;
            let bestDiff = Infinity;
            for (const t of track) {
                if ((t.time === null || t.time === undefined) || !t.text) {continue;}
                const d = Math.abs(t.time - line.time);
                if (d < bestDiff) {
                    bestDiff = d;
                    best = t;
                }
            }
            if (
                best &&
                bestDiff <= tol &&
                best.text.trim() &&
                best.text.trim() !== line.text.trim()
            ) {
                line[field] = best.text.trim();
            }
        }
    };
    attach(translationLines, 'translation');
    attach(romanizedLines, 'romanized');
    return lines;
}

/** KRC blob (Buffer or base64 string) -> decrypted text. */
const KRC_KEY = [
    0x40, 0x47, 0x61, 0x77, 0x5e, 0x32, 0x74, 0x47, 0x51, 0x36, 0x31, 0x2d, 0xce, 0xd2, 0x6e, 0x69
];
function decryptKrc(input) {
    const buf = Buffer.isBuffer(input) ? input : Buffer.from(String(input || ''), 'base64');
    if (buf.length <= 4) {throw new Error('KRC payload too short');}
    const body = Buffer.from(buf.subarray(4)); // skip "krc1" magic
    for (let i = 0; i < body.length; i += 1) {body[i] ^= KRC_KEY[i % KRC_KEY.length];}
    return zlib.inflateSync(body).toString('utf8');
}

/**
 * Encrypted QRC (hex string) -> decrypted text.
 * QQ wraps zlib-compressed text in 3DES-ECB with a fixed client key.
 * Node's OpenSSL provides des-ede3-ecb, so no hand-rolled DES is needed.
 */
const QRC_KEY = Buffer.from('!@#)(*$%123ZXC!@!@#)(NHL', 'ascii');
function decryptQrc(hex) {
    const buf = Buffer.from(String(hex || '').trim(), 'hex');
    if (!buf.length || buf.length % 8 !== 0)
    {throw new Error('QRC payload is not 8-byte aligned hex');}
    const decipher = crypto.createDecipheriv('des-ede3-ecb', QRC_KEY, null);
    decipher.setAutoPadding(false);
    const plain = Buffer.concat([decipher.update(buf), decipher.final()]);
    return zlib.inflateSync(plain).toString('utf8');
}

function msToLrcTag(ms) {
    const total = Math.max(0, Math.round(ms));
    const mm = String(Math.floor(total / 60000)).padStart(2, '0');
    const ss = String(Math.floor((total % 60000) / 1000)).padStart(2, '0');
    const cs = String(Math.floor((total % 1000) / 10)).padStart(2, '0');
    return `${mm}:${ss}.${cs}`;
}

function toLrc(lyricsArray) {
    if (!Array.isArray(lyricsArray)) {return '';}
    return lyricsArray
        .filter(l => l && typeof l.text === 'string')
        .map(l => ((l.time === null || l.time === undefined) ? l.text : `[${msToLrcTag(l.time)}]${l.text}`))
        .join('\n');
}

function toPlainText(lyricsArray) {
    if (!Array.isArray(lyricsArray)) {return '';}
    return lyricsArray
        .filter(l => l && typeof l.text === 'string' && l.text.trim())
        .map(l => l.text.trim())
        .join('\n');
}

module.exports = {
    clockToMs,
    decodeEntities,
    plainToLines,
    parseLrc,
    parseEnhancedLrc,
    parseYrc,
    parseQrc,
    parseKrc,
    parseRichsync,
    parseTtml,
    mergeTracks,
    decryptKrc,
    decryptQrc,
    toLrc,
    toPlainText
};
