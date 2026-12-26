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
 *
 * QQ Music does not use standard 3DES: its client cipher is a DES variant
 * (the "wrong DES" lineage) differing from FIPS 46-3 in four ways:
 *   1. input/output blocks are byte-reversed within each 4-byte half
 *      before IP / after FP;
 *   2. each 8-byte key segment is byte-reversed the same way before PC-1;
 *   3. PC-2's second half reads one bit later than standard (the bit
 *      selected by PC-2 value 56 is always 0);
 *   4. two S-box entries differ: S2[23]=15 (std 14), S4[53]=10 (std 1).
 * Everything else (IP/FP/E/P/PC-1/shifts/Feistel) is standard DES.
 * Pipeline: hex -> variant 3DES-ECB decrypt (D_K3, E_K2, D_K1) -> zlib.
 * Implemented here from the format spec; no third-party code copied.
 */
const DES_IP = [58,50,42,34,26,18,10,2,60,52,44,36,28,20,12,4,62,54,46,38,30,22,14,6,64,56,48,40,32,24,16,8,57,49,41,33,25,17,9,1,59,51,43,35,27,19,11,3,61,53,45,37,29,21,13,5,63,55,47,39,31,23,15,7];
const DES_FP = [40,8,48,16,56,24,64,32,39,7,47,15,55,23,63,31,38,6,46,14,54,22,62,30,37,5,45,13,53,21,61,29,36,4,44,12,52,20,60,28,35,3,43,11,51,19,59,27,34,2,42,10,50,18,58,26,33,1,41,9,49,17,57,25];
const DES_E = [32,1,2,3,4,5,4,5,6,7,8,9,8,9,10,11,12,13,12,13,14,15,16,17,16,17,18,19,20,21,20,21,22,23,24,25,24,25,26,27,28,29,28,29,30,31,32,1];
const DES_P = [16,7,20,21,29,12,28,17,1,15,23,26,5,18,31,10,2,8,24,14,32,27,3,9,19,13,30,6,22,11,4,25];
const DES_PC1 = [57,49,41,33,25,17,9,1,58,50,42,34,26,18,10,2,59,51,43,35,27,19,11,3,60,52,44,36,63,55,47,39,31,23,15,7,62,54,46,38,30,22,14,6,61,53,45,37,29,21,13,5,28,20,12,4];
const DES_PC2 = [14,17,11,24,1,5,3,28,15,6,21,10,23,19,12,4,26,8,16,7,27,20,13,2,41,52,31,37,47,55,30,40,51,45,33,48,44,49,39,56,34,53,46,42,50,36,29,32];
const DES_SHIFTS = [1,1,2,2,2,2,2,2,1,2,2,2,2,2,2,1];
const DES_SBOX = [
    [14,4,13,1,2,15,11,8,3,10,6,12,5,9,0,7,0,15,7,4,14,2,13,1,10,6,12,11,9,5,3,8,4,1,14,8,13,6,2,11,15,12,9,7,3,10,5,0,15,12,8,2,4,9,1,7,5,11,3,14,10,0,6,13],
    [15,1,8,14,6,11,3,4,9,7,2,13,12,0,5,10,3,13,4,7,15,2,8,14,12,0,1,10,6,9,11,5,0,14,7,11,10,4,13,1,5,8,12,6,9,3,2,15,13,8,10,1,3,15,4,2,11,6,7,12,0,5,14,9],
    [10,0,9,14,6,3,15,5,1,13,12,7,11,4,2,8,13,7,0,9,3,4,6,10,2,8,5,14,12,11,15,1,13,6,4,9,8,15,3,0,11,1,2,12,5,10,14,7,1,10,13,0,6,9,8,7,4,15,14,3,11,5,2,12],
    [7,13,14,3,0,6,9,10,1,2,8,5,11,12,4,15,13,8,11,5,6,15,0,3,4,7,2,12,1,10,14,9,10,6,9,0,12,11,7,13,15,1,3,14,5,2,8,4,3,15,0,6,10,1,13,8,9,4,5,11,12,7,2,14],
    [2,12,4,1,7,10,11,6,8,5,3,15,13,0,14,9,14,11,2,12,4,7,13,1,5,0,15,10,3,9,8,6,4,2,1,11,10,13,7,8,15,9,12,5,6,3,0,14,11,8,12,7,1,14,2,13,6,15,0,9,10,4,5,3],
    [12,1,10,15,9,2,6,8,0,13,3,4,14,7,5,11,10,15,4,2,7,12,9,5,6,1,13,14,0,11,3,8,9,14,15,5,2,8,12,3,7,0,4,10,1,13,11,6,4,3,2,12,9,5,15,10,11,14,1,7,6,0,8,13],
    [4,11,2,14,15,0,8,13,3,12,9,7,5,10,6,1,13,0,11,7,4,9,1,10,14,3,5,12,2,15,8,6,1,4,11,13,12,3,7,14,10,15,6,8,0,5,9,2,6,11,13,8,1,4,10,7,9,5,0,15,14,2,3,12],
    [13,2,8,4,6,15,11,1,10,9,3,14,5,0,12,7,1,15,13,8,10,3,7,4,12,5,6,11,0,14,9,2,7,11,4,1,9,12,14,2,0,6,10,13,15,3,5,8,2,1,14,7,4,10,8,13,15,12,9,0,3,5,6,11]
];
// QQ variant S-box deviations (difference 4 above).
DES_SBOX[1][23] = 15;
DES_SBOX[3][53] = 10;

const rev4 = b => Buffer.from([b[3], b[2], b[1], b[0], b[7], b[6], b[5], b[4]]);
const desPermute = (bits, table) => table.map(i => bits[i - 1]);
function desBytesToBits(buf) {
    const bits = [];
    for (const byte of buf) {for (let i = 7; i >= 0; i -= 1) {bits.push((byte >> i) & 1);}}
    return bits;
}
function desBitsToBytes(bits) {
    const out = Buffer.alloc(bits.length / 8);
    bits.forEach((bit, i) => {if (bit) {out[i >> 3] |= 1 << (7 - (i % 8));}});
    return out;
}
function qqDesSubkeys(key8) {
    const k = desPermute(desBytesToBits(rev4(key8)), DES_PC1);
    let c = k.slice(0, 28);
    let d = k.slice(28);
    const subs = [];
    for (const s of DES_SHIFTS) {
        c = c.slice(s).concat(c.slice(0, s));
        d = d.slice(s).concat(d.slice(0, s));
        const cd = c.concat(d);
        // PC-2 second half reads one bit later than standard (difference 3).
        subs.push(DES_PC2.map((v, j) => (j < 24 ? cd[v - 1] : v === 56 ? 0 : cd[v])));
    }
    return subs;
}
function qqDesF(r, sub) {
    const x = desPermute(r, DES_E).map((b, i) => b ^ sub[i]);
    const out = [];
    for (let i = 0; i < 8; i += 1) {
        const ch = x.slice(i * 6, i * 6 + 6);
        const row = (ch[0] << 1) | ch[5];
        const col = (ch[1] << 3) | (ch[2] << 2) | (ch[3] << 1) | ch[4];
        const v = DES_SBOX[i][row * 16 + col];
        for (let j = 3; j >= 0; j -= 1) {out.push((v >> j) & 1);}
    }
    return desPermute(out, DES_P);
}
function qqDesBlock(block, key8, decrypt) {
    const subs = qqDesSubkeys(key8);
    if (decrypt) {subs.reverse();}
    const bits = desPermute(desBytesToBits(rev4(block)), DES_IP);
    let l = bits.slice(0, 32);
    let r = bits.slice(32);
    for (const sub of subs) {
        const nr = l.map((b, i) => b ^ qqDesF(r, sub)[i]);
        l = r;
        r = nr;
    }
    return rev4(desBitsToBytes(desPermute(r.concat(l), DES_FP)));
}

const QRC_KEY = Buffer.from('!@#)(*$%123ZXC!@!@#)(NHL', 'ascii');
function qqTripleDes(buf, decrypt) {
    const k1 = QRC_KEY.subarray(0, 8);
    const k2 = QRC_KEY.subarray(8, 16);
    const k3 = QRC_KEY.subarray(16, 24);
    const out = Buffer.alloc(buf.length);
    for (let off = 0; off < buf.length; off += 8) {
        let b = buf.subarray(off, off + 8);
        if (decrypt) {
            b = qqDesBlock(b, k3, true);
            b = qqDesBlock(b, k2, false);
            b = qqDesBlock(b, k1, true);
        } else {
            b = qqDesBlock(b, k1, false);
            b = qqDesBlock(b, k2, true);
            b = qqDesBlock(b, k3, false);
        }
        b.copy(out, off);
    }
    return out;
}
function decryptQrc(hex) {
    const buf = Buffer.from(String(hex || '').trim(), 'hex');
    if (!buf.length || buf.length % 8 !== 0) {
        throw new Error('QRC payload is not 8-byte aligned hex');
    }
    return zlib.inflateSync(qqTripleDes(buf, true)).toString('utf8');
}
/** Inverse of decryptQrc (exported for round-trip tests). */
function encryptQrcHex(text) {
    const compressed = zlib.deflateSync(Buffer.from(String(text), 'utf8'));
    const pad = (8 - (compressed.length % 8)) % 8;
    const padded = Buffer.concat([compressed, Buffer.alloc(pad)]);
    return qqTripleDes(padded, false).toString('hex');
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
    encryptQrcHex,
    qqTripleDes,
    toLrc,
    toPlainText
};
