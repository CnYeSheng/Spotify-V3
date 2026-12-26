'use strict';
/**
 * Pure lyric-format parsers (no external dependencies).
 * All parsers return an array of unified lines:
 *   { time?: number(ms), text: string,
 *     words?: [{ time:number(ms), text:string, duration:number(ms) }],
 *     translation?: string, romanized?: string }
 * Implementations are written from the public format descriptions of
 * LRC / Enhanced LRC / YRC / QRC / KRC / Musixmatch richsync / TTML.
 *
 * Folia port (AGPL-3.0): the greedy one-to-one alternate-track pairing
 * (mergeTracks), QRC trailing-text reading, KRC language-track
 * robustness, awlrc container/track parsing, VTT parsing, LRC
 * double-bracket line heads and TTML nested-span / western-syllable
 * handling are ported/adapted from Folia (chthollyphile/folia-major,
 * commit 770fe5c) src/utils/lyrics/parserCore.ts, awlrcContainer.ts,
 * lrcTimestamp.ts and ttmlConversion.ts, reworked to this project's
 * unified line shape ({time, text, words, translation, romanized},
 * milliseconds). Folia's interlude insertion, estimated word timing
 * for line-only lyrics and background-vocal folding are NOT ported
 * (they would change the API shape / invent timings).
 * See docs/lyrics-folia-port.md and NOTICE.
 *
 * LDDC port (GPL-3.0-only sections, wave 2): interleaved multi-track
 * LRC splitting, enhanced-LRC auto-detection, YRC/KRC word content
 * containing bracket characters, QRC XML-wrapper robustness, KRC
 * language-track alignment in file order (romanization empty-line
 * offset) and alternate-track pairing by equal count / reference
 * track are ported/adapted from LDDC (chenmozhijin/LDDC, commit
 * 84631e8, Copyright (C) 2024-2025 沉默の金 <cmzj@cmzj.org>,
 * SPDX-License-Identifier: GPL-3.0-only) LDDC/core/parser/{lrc,qrc,
 * krc,yrc,utils}.py and LDDC/core/algorithm.py (find_closest_match /
 * is_same_line), reworked to this project's unified line shape.
 * GPL-3.0 section 13 permits combining GPL-3.0 code with an
 * AGPL-3.0 work; the ported sections remain GPL-3.0-only and the
 * AGPL network-interaction terms apply to the combination.
 * See docs/lyrics-lddc-port.md and NOTICE.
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
    const seen = new Set();
    return lines
        .filter(l => {
            if (!l || typeof l.text !== 'string') {return false;}
            // Exact duplicates (same time + text, e.g. a repeated tag or
            // a container body echoing its own track) collapse to one.
            const key = `${l.time}|${l.text}`;
            if (seen.has(key)) {return false;}
            seen.add(key);
            return true;
        })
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
        // Timeline unification: a line never starts after its first word.
        if ((line.time === null || line.time === undefined) ||
            line.words[0].time < line.time) {line.time = line.words[0].time;}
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

/**
 * Lyrics type of a parsed track (LDDC parser/utils.py
 * judge_lyrics_type, GPL-3.0-only, adapted): 'verbatim' when some
 * line carries more than one timed word, 'line' when lines are
 * timed, else 'plain'. A track whose lines each hold a single word
 * tag is line-timed, not word-by-word.
 */
function judgeLyricsType(lines) {
    let type = 'plain';
    for (const line of lines || []) {
        if (line && Array.isArray(line.words) && line.words.length > 1) {
            return 'verbatim';
        }
        if (line && typeof line.time === 'number') {type = 'line';}
    }
    return type;
}

/** Whether LRC text carries enhanced (word-level) tags. */
function hasEnhancedWordTags(text) {
    for (const raw of String(text || '').split(/\r?\n/)) {
        const head = raw.match(/^\s*\[\d{1,3}:\d{1,2}(?:[.:]\d{1,3})?\](.*)$/);
        if (!head) {continue;}
        const rest = head[1];
        // <mm:ss.xx>word tags, or text followed by an inline [mm:ss.xx]
        // word tag. Adjacent heads ([t1][t2]chorus) are a repeated
        // line, not word tags, and stay on the plain path.
        if (/<\d{1,3}:\d{1,2}(?:[.:]\d{1,3})?>/.test(rest)) {return true;}
        if (/^[^[]*?\S[^[]*?\[\d{1,3}:\d{1,2}(?:[.:]\d{1,3})?\]/.test(rest)) {
            return true;
        }
    }
    return false;
}

/** Plain LRC lines in file order (no sorting / dedupe yet). */
function parseLrcLinesRaw(text) {
    const src = String(text)
        .replace(/^\uFEFF/, '')
        // Double-bracket line heads [[mm:ss.xx]] and fraction-less heads
        // (Folia lrcTimestamp.normalizeLrcLineHeads).
        .replace(/^[ \t]*((?:\[\[\d{1,3}:\d{1,2}(?:[.:]\d{1,3})?\]\]|\[\d{1,3}:\d{1,2}(?:[.:]\d{1,3})?\])(?!\]))+/gm,
            head => head.trim().replace(/\[\[?(\d{1,3}:\d{1,2})([.:]\d{1,3})?\]\]?/g,
                (_, clock, frac) => `[${clock}${frac || '.00'}]`));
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
            if ((ms !== null && ms !== undefined)) {
                lines.push({ time: Math.max(0, ms + offset), text: body });
            }
        }
    }
    return lines;
}

/**
 * Split interleaved multi-track LRC (original / translation /
 * romanization lines alternating at the same timestamps, common in
 * LRCLIB and NetEase exports) into one track with alternate fields.
 * LDDC parser/lrc.py _lrc2list_data + lrc2mdata (GPL-3.0-only,
 * adapted): a line joins the first track that has no line at its
 * timestamp; two tracks are orig+translation, or romanization+orig
 * when both are verbatim; three are romanization+orig+translation.
 * Guard added here: an alternate track must cover at least 60% of
 * the first track (and 3 lines), so occasional duet lines sharing a
 * timestamp are not mistaken for a translation track.
 */
function splitInterleavedTracks(lines) {
    if (!Array.isArray(lines) || lines.length < 6) {return lines;}
    if (lines.some(l => !l || typeof l.time !== 'number')) {return lines;}
    const tracks = [];
    const trackTimes = [];
    for (const line of lines) {
        let idx = trackTimes.findIndex(times => !times.has(line.time));
        if (idx === -1) {
            if (!line.text || !line.text.trim()) {continue;}
            tracks.push([]);
            trackTimes.push(new Set());
            idx = tracks.length - 1;
        }
        tracks[idx].push(line);
        trackTimes[idx].add(line.time);
    }
    if (tracks.length < 2 || tracks.length > 3) {return lines;}
    const first = tracks[0];
    const rest = tracks.slice(1);
    if (rest.some(t => t.length < 3 || t.length < first.length * 0.6)) {
        return lines;
    }
    let orig;
    let translation = null;
    let romanized = null;
    if (tracks.length === 2) {
        if (judgeLyricsType(first) === 'verbatim' &&
            judgeLyricsType(rest[0]) === 'verbatim') {
            romanized = first;
            orig = rest[0];
        } else {
            orig = first;
            translation = rest[0];
        }
    } else {
        romanized = tracks[0];
        orig = tracks[1];
        translation = tracks[2];
    }
    const out = orig.map(l => ({ ...l }));
    mergeTracks(out, translation, romanized);
    return out;
}

/**
 * Standard LRC. Enhanced (word-tagged) LRC is detected and parsed
 * word-by-word instead of stripping the tags (LDDC parser/lrc.py
 * parses both in one pass); interleaved translation/romanization
 * tracks are split and merged (see splitInterleavedTracks).
 */
function parseLrc(text) {
    if (!text) {return [];}
    // LX/KuGou exports append an [awlrc:...] container whose tracks are
    // authoritative; the body is a degraded view (Folia awlrcContainer).
    const container = extractAwlrcContainer(text);
    if (container && (container.awlrc || container.lrc)) {
        const lines = container.awlrc
            ? parseAwlrc(container.awlrc)
            : parseLrc(container.lrc);
        if (lines.length) {
            if (container.tlrc) {mergeTracks(lines, parseLrc(container.tlrc), null);}
            if (container.rlrc) {mergeTracks(lines, null, parseLrc(container.rlrc));}
            return lines;
        }
    }
    const raw = hasEnhancedWordTags(text)
        ? parseEnhancedLrcRaw(text)
        : parseLrcLinesRaw(text);
    return finalizeWords(splitInterleavedTracks(raw));
}

/** Enhanced LRC lines in file order (no sorting / dedupe yet). */
function parseEnhancedLrcRaw(text) {
    const src = String(text || '');
    let offset = 0;
    const off = src.match(/\[offset:\s*([+-]?\d+)\s*\]/i);
    if (off) {offset = Number(off[1]) || 0;}
    const lines = [];
    for (const raw of src.split(/\r?\n/)) {
        const head = raw.match(/^\s*\[(\d{1,3}:\d{1,2}(?:[.:]\d{1,3})?)\](.*)$/);
        if (!head) {continue;}
        const lineTime = clockToMs(head[1]) + offset;
        const rest = head[2];
        const words = [];
        const wordRe = /<(\d{1,3}:\d{1,2}(?:[.:]\d{1,3})?)>([^<]*)/g;
        let m;
        let sawAngle = false;
        while ((m = wordRe.exec(rest))) {
            sawAngle = true;
            const t = clockToMs(m[1]) + offset;
            if (m[2] !== '') {
                words.push({ time: t, text: m[2] });
            } else if (words.length && wordRe.lastIndex >= rest.length) {
                // Trailing <mm:ss.xx> is the last word's end time
                // (LDDC parser/lrc.py enhanced word pattern).
                const last = words[words.length - 1];
                last.duration = Math.max(0, t - last.time);
            }
        }
        if (!sawAngle) {
            // Inline bracket word tags after the first line tag.
            const parts = rest.split(/\[(\d{1,3}:\d{1,2}(?:[.:]\d{1,3})?)\]/);
            if (parts.length > 1) {
                if (parts[0]) {words.push({ time: lineTime, text: parts[0] });}
                for (let i = 1; i + 1 < parts.length; i += 2) {
                    const t = clockToMs(parts[i]) + offset;
                    if (parts[i + 1] !== '') {
                        words.push({ time: t, text: parts[i + 1] });
                    } else if (words.length && i + 2 >= parts.length) {
                        const last = words[words.length - 1];
                        last.duration = Math.max(0, t - last.time);
                    }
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
            line.words = cleanWords.map(w => {
                const word = { time: w.time, text: w.text };
                if (w.duration !== undefined) {word.duration = w.duration;}
                return word;
            });
        }
        lines.push(line);
    }
    return lines;
}

/**
 * Enhanced LRC: [mm:ss.xx]<mm:ss.xx>word<mm:ss.xx>word
 * and the inline-bracket variant [mm:ss.xx]word[mm:ss.xx]word.
 */
function parseEnhancedLrc(text) {
    if (!text) {return [];}
    return finalizeWords(splitInterleavedTracks(parseEnhancedLrcRaw(text)));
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
        const head = s.match(/^\[(\d+),(\d+)\]([\s\S]*)$/);
        if (!head) {continue;}
        const lineTime = Number(head[1]);
        const words = [];
        // Word content may itself contain '(' (e.g. "(Yeah)"); only
        // a (start,dur,flag) triple ends it (LDDC parser/yrc.py).
        const re = /\((\d+),(\d+),\d+\)((?:(?!\(\d+,\d+,\d+\)).)*)/g;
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
    // LDDC parser/qrc.py anchors on the closing '"/>' so a raw quote
    // inside LyricContent does not truncate the track.
    const attr = src.match(/<Lyric_1[^>]*LyricContent="([\s\S]*?)"\s*\/>/) ||
        src.match(/LyricContent="([^"]*)"/);
    if (attr) {src = decodeEntities(attr[1]);}
    if (!/\[\d+,\d+\]/.test(src)) {
        // Some payloads decrypt to plain LRC instead.
        return /\[(\d{1,3}:\d{1,2})/.test(src) ? parseEnhancedLrc(src) : plainToLines(src);
    }
    const lines = [];
    for (const raw of src.split(/\r?\n/)) {
        const head = raw.trim().match(/^\[(\d+),(\d+)\]([\s\S]*)$/);
        if (!head) {continue;}
        // Folia parseQRC: some payloads put the tag before its text
        // ((start,dur)word) instead of after it (word(start,dur)).
        // Decide per line from which end carries text.
        const tags = [];
        const tagRe = /\((\d+),(\d+)(?:,\d+)?\)/g;
        let tm;
        while ((tm = tagRe.exec(head[3]))) {
            tags.push({
                time: Number(tm[1]),
                duration: Number(tm[2]),
                start: tm.index,
                end: tm.index + tm[0].length
            });
        }
        const chunks = [];
        let cursor = 0;
        for (const tag of tags) {
            chunks.push(head[3].slice(cursor, tag.start));
            cursor = tag.end;
        }
        chunks.push(head[3].slice(cursor));
        const leading = chunks[0].trim().length > 0 &&
            chunks[chunks.length - 1].trim().length === 0;
        const trailing = chunks[0].trim().length === 0 &&
            chunks[chunks.length - 1].trim().length > 0;
        const words = [];
        tags.forEach((tag, i) => {
            const before = chunks[i] || '';
            const after = chunks[i + 1] || '';
            let text;
            if (leading) {text = before;}
            else if (trailing) {text = after;}
            else if (after.trim() && !before.trim()) {text = after;}
            else if (before.trim() && !after.trim()) {text = before;}
            else {text = after.length >= before.length ? after : before;}
            if (text !== '' && text !== '\r') {
                words.push({ time: tag.time, text, duration: tag.duration });
            }
        });
        const line = {
            time: Number(head[1]),
            text:
                words
                    .map(w => w.text)
                    .join('')
                    .trim() || head[3].replace(/\(\d+,\d+(?:,\d+)?\)/g, '').trim()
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
    const lang = src.match(/\[language:([^\]]*)\]/);
    if (lang) {
        try {
            let b64 = lang[1].trim();
            while (b64.length % 4 !== 0) {b64 += '=';}
            const j = JSON.parse(Buffer.from(b64, 'base64').toString('utf8'));
            langTracks = Array.isArray(j.content) ? j.content : [];
        } catch (_) {
            langTracks = [];
        }
    }
    const lines = [];
    for (const raw of src.split(/\r?\n/)) {
        const head = raw.trim().match(/^\[(\d+),(\d+)\]([\s\S]*)$/);
        if (!head) {continue;}
        const lineTime = Number(head[1]);
        const words = [];
        // Word content may itself contain '<' (e.g. "<3"); only a
        // <offset,dur[,flag]> triple ends it (LDDC parser/krc.py).
        const re = /<(\d+),(\d+)(?:,\d+)?>((?:(?!<\d+,\d+(?:,\d+)?>).)*)/g;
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
                    .trim() || head[3].replace(/<\d+,\d+(?:,\d+)?>/g, '').trim()
        };
        if (words.length) {line.words = words;}
        lines.push(line);
    }
    // Language tracks align by index in file order, before sorting
    // (LDDC parser/krc.py krc2mdata): romanization rows skip lines
    // with no word text (they have no row), translation rows do not.
    // Rows past the end of either side are ignored, never thrown.
    for (const track of langTracks) {
        const rows = track && track.lyricContent;
        if (!Array.isArray(rows)) {continue;}
        const field = track.type === 1 ? 'translation' : track.type === 0 ? 'romanized' : null;
        if (!field) {continue;}
        let offset = 0;
        lines.forEach((line, i) => {
            if (field === 'romanized' &&
                !(line.words || []).some(w => w.text && w.text.trim())) {
                offset += 1;
                return;
            }
            const row = rows[i - offset];
            if (row === undefined) {return;}
            const joined = (Array.isArray(row) ? row.join('') : String(row || '')).trim();
            if (joined && joined !== '//') {line[field] = joined;}
        });
    }
    return finalizeWords(lines);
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

/**
 * Apple-style TTML. Folia ttmlConversion.ts / parserCore.ts adapted:
 * nested spans (ruby annotations, background vocals wrapping timed
 * spans), translation/romanization as inline role spans OR separate
 * role <div>/<p> tracks aligned by itunes:key (then by time), and
 * western syllables merged back into words (a span not ending in a
 * space joins the next Latin span, so visualizers do not break
 * "hel"+"lo" apart). Lines without itunes:key are kept (Folia
 * ensureTtmlLineKeys: other tools' TTML has none).
 */
function parseTtml(xml) {
    if (!xml) {return [];}
    const src = String(xml);

    // Lightweight XML tree (tags / attributes / text); enough for TTML.
    const root = { tag: '#root', attrs: {}, children: [] };
    const stack = [root];
    const tokenRe = /<(\/?)([A-Za-z_][\w:.-]*)((?:\s+[\w:.-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|([^<]+)/g;
    let tm;
    while ((tm = tokenRe.exec(src))) {
        if (tm[5] !== undefined) {
            stack[stack.length - 1].children.push({ text: decodeEntities(tm[5]) });
            continue;
        }
        const tag = tm[2].split(':').pop().toLowerCase();
        if (tm[1] === '/') {
            for (let i = stack.length - 1; i > 0; i -= 1) {
                if (stack[i].tag === tag) {stack.length = i; break;}
            }
            continue;
        }
        const attrs = {};
        for (const am of (tm[3] || '').matchAll(/([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) {
            attrs[am[1].split(':').pop().toLowerCase()] =
                decodeEntities(am[2] !== undefined ? am[2] : am[3]);
            attrs[am[1].toLowerCase()] = attrs[am[1].split(':').pop().toLowerCase()];
        }
        const node = { tag, attrs, children: [] };
        stack[stack.length - 1].children.push(node);
        if (tm[4] !== '/') {stack.push(node);}
    }

    const roleOf = node => {
        const role = (node.attrs && node.attrs.role) || '';
        if (/translation/i.test(role)) {return 'translation';}
        if (/roman/i.test(role)) {return 'romanized';}
        if (/background|(^|-)bg($|-)|ruby/i.test(role)) {return 'background';}
        return null;
    };
    const textOf = node => (node.children || [])
        .map(c => (c.text !== undefined ? c.text : textOf(c))).join('');

    // Collect <p> lines with inherited role from ancestor <div>s.
    const paragraphs = [];
    const walk = (node, inheritedRole) => {
        for (const child of node.children || []) {
            if (child.text !== undefined) {continue;}
            const role = roleOf(child) || inheritedRole;
            if (child.tag === 'p') {paragraphs.push({ node: child, role });}
            else {walk(child, role);}
        }
    };
    walk(root, null);

    const readParagraph = ({ node, role }) => {
        const begin = node.attrs.begin ? clockToMs(node.attrs.begin) : null;
        const out = {
            key: node.attrs.key || null,
            role,
            time: begin,
            text: '',
            words: [],
            translation: '',
            romanized: ''
        };
        const visit = (n, currentRole) => {
            for (const child of n.children || []) {
                if (child.text !== undefined) {
                    if (currentRole === 'translation') {out.translation += child.text;}
                    else if (currentRole === 'romanized') {out.romanized += child.text;}
                    else if (currentRole !== 'background') {out.text += child.text;}
                    continue;
                }
                const childRole = roleOf(child) || currentRole;
                if (child.tag === 'br') {
                    if (!currentRole) {out.text += ' ';}
                    continue;
                }
                if (childRole === 'background') {continue;} // bg vocal / ruby: not main text
                if (!childRole && child.attrs.begin) {
                    const start = clockToMs(child.attrs.begin);
                    const end = child.attrs.end ? clockToMs(child.attrs.end) : null;
                    const spanText = textOf(child);
                    out.text += spanText;
                    if (start !== null && spanText !== '') {
                        out.words.push({
                            time: start,
                            text: spanText,
                            duration: end !== null ? Math.max(0, end - start) : undefined
                        });
                    }
                    continue;
                }
                visit(child, childRole);
            }
        };
        visit(node, role === 'background' ? 'background' : null);
        if (role === 'translation') {out.translation = textOf(node);}
        if (role === 'romanized') {out.romanized = textOf(node);}
        out.text = out.text.trim();
        out.translation = out.translation.trim();
        out.romanized = out.romanized.trim();
        return out;
    };

    const main = [];
    const altTracks = { translation: [], romanized: [] };
    for (const para of paragraphs) {
        const read = readParagraph(para);
        if (para.role === 'translation' || para.role === 'romanized') {
            const text = para.role === 'translation' ? read.translation : read.romanized;
            if (text) {
                altTracks[para.role].push({ key: read.key, time: read.time, text });
            }
            continue;
        }
        if (para.role === 'background') {continue;}
        if (!read.text && !read.words.length) {continue;}
        const line = {
            text: read.text || read.words.map(w => w.text).join('').trim()
        };
        if (read.time !== null) {line.time = read.time;}
        else if (read.words.length) {line.time = read.words[0].time;}
        if (read.words.length) {line.words = mergeWesternSyllables(read.words);}
        if (read.translation) {line.translation = read.translation;}
        if (read.romanized) {line.romanized = read.romanized;}
        if (read.key) {line._ttmlKey = read.key;}
        main.push(line);
    }

    const sorted = finalizeWords(main);
    // Separate alternate tracks: itunes:key first, then greedy time pairing.
    for (const field of ['translation', 'romanized']) {
        const track = altTracks[field];
        if (!track.length) {continue;}
        const byKey = new Map(track.filter(t => t.key).map(t => [t.key, t.text]));
        const rest = [];
        for (const line of sorted) {
            if (!line[field] && line._ttmlKey && byKey.has(line._ttmlKey)) {
                line[field] = byKey.get(line._ttmlKey);
            }
        }
        for (const t of track) {
            if (t.time !== null && t.time !== undefined) {
                rest.push({ time: t.time, text: t.text });
            }
        }
        if (rest.length) {
            mergeTracks(sorted, field === 'translation' ? rest : null,
                field === 'romanized' ? rest : null);
        }
    }
    for (const line of sorted) {delete line._ttmlKey;}
    return sorted;
}

/** Merge adjacent Latin syllable spans into words (Folia ttmlConversion). */
function mergeWesternSyllables(words) {
    const joinable = text => {
        const t = String(text || '').trim();
        return t.length > 0 &&
            !/[㐀-鿿぀-ヿ가-힯]/u.test(t) &&
            /[\p{Script=Latin}\p{N}'’`-]/u.test(t);
    };
    const merged = [];
    for (const word of words) {
        const prev = merged[merged.length - 1];
        if (prev && !/\s$/.test(prev.text) && joinable(prev.text) && joinable(word.text)) {
            prev.text += word.text;
            if (prev.duration !== undefined && word.duration !== undefined) {
                prev.duration = word.time + word.duration - prev.time;
            } else {
                prev.duration = undefined;
            }
        } else {
            merged.push({ ...word });
        }
    }
    return merged;
}

/**
 * LX Music [awlrc:lrc:B64,tlrc:B64,rlrc:B64,awlrc:B64] container
 * (Folia awlrcContainer.ts). rlrc that is mostly Han characters is a
 * transliteration, not romanization, and is dropped.
 */
function extractAwlrcContainer(content) {
    const m = String(content || '').match(/\[awlrc:(.+)\]/);
    if (!m) {return null;}
    const tracks = {};
    let decodedAny = false;
    for (const segment of m[1].split(',')) {
        const sep = segment.indexOf(':');
        if (sep <= 0) {continue;}
        const key = segment.slice(0, sep);
        if (!['lrc', 'tlrc', 'rlrc', 'awlrc'].includes(key)) {continue;}
        try {
            let b64 = segment.slice(sep + 1).trim();
            while (b64.length % 4 !== 0) {b64 += '=';}
            const decoded = Buffer.from(b64, 'base64').toString('utf8');
            if (decoded.trim()) {
                tracks[key] = decoded;
                decodedAny = true;
            }
        } catch (_) {
            /* undecodable track: skip it, keep the rest */
        }
    }
    if (tracks.rlrc) {
        const cjk = (tracks.rlrc.match(/[㐀-鿿豈-﫿぀-ヿ가-힯]/g) || []).length;
        const latin = (tracks.rlrc.match(/[A-Za-z]/g) || []).length;
        if (cjk > latin) {delete tracks.rlrc;}
    }
    return decodedAny ? tracks : null;
}

/**
 * awlrc word track: [mm:ss.ms]<offsetMs,durationMs>word...
 * The fraction is a verbatim millisecond remainder, not a decimal
 * fraction: [02:43.97] is 43s 97ms (Folia parseAwlrcTimestamp).
 * Zero/backwards syllable markers are repaired with a cursor.
 */
function parseAwlrc(text) {
    if (!text) {return [];}
    const lines = [];
    for (const raw of String(text).replace(/^\uFEFF/, '').split(/\r?\n/)) {
        const head = raw.trim().match(/^\[(\d{1,3}(?::\d{1,3}){0,2})\.(\d{1,3})\](.*)$/);
        if (!head) {continue;}
        const parts = head[1].split(':').map(Number);
        while (parts.length < 3) {parts.unshift(0);}
        const lineTime =
            ((parts[0] * 60 + parts[1]) * 60 + parts[2]) * 1000 + Number(head[2]);
        const words = [];
        let cursorMs = 0;
        const re = /<(\d+),(\d+)(?:,\d+)?>([^<]*)/g;
        let m;
        while ((m = re.exec(head[3]))) {
            const offset = Math.max(Number(m[1]), cursorMs);
            const duration = Math.max(Number(m[2]), 1);
            if (m[3] !== '') {
                words.push({ time: lineTime + offset, text: m[3], duration });
            }
            cursorMs = offset + duration;
        }
        const lineText = words.map(w => w.text).join('').trim() ||
            head[3].replace(/<\d+,\d+(?:,\d+)?>/g, '').trim();
        if (!lineText) {continue;}
        const line = { time: lineTime, text: lineText };
        if (words.length) {line.words = words;}
        lines.push(line);
    }
    return finalizeWords(lines);
}

/** WebVTT cues -> unified lines (Folia parserCore parseVTT). */
function parseVtt(text) {
    if (!text) {return [];}
    const src = String(text).replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').trim();
    const lines = [];
    for (const block of src.split(/\n{2,}/)) {
        const rows = block.split('\n').map(r => r.trim()).filter(Boolean);
        if (!rows.length || rows[0] === 'WEBVTT' ||
            rows[0].startsWith('NOTE') || rows[0] === 'STYLE' || rows[0] === 'REGION') {
            continue;
        }
        const timingIdx = rows.findIndex(r =>
            /^((?:\d{2}:)?\d{2}:\d{2}\.\d{3})\s*-->\s*((?:\d{2}:)?\d{2}:\d{2}\.\d{3})/.test(r));
        if (timingIdx === -1) {continue;}
        const start = rows[timingIdx].match(/^((?:\d{2}:)?\d{2}:\d{2}\.\d{3})/)[1];
        const body = decodeEntities(
            rows.slice(timingIdx + 1).join(' ').replace(/<[^>]+>/g, '')
        ).replace(/\s+/g, ' ').trim();
        if (!body) {continue;}
        lines.push({ time: clockToMs(start), text: body });
    }
    return sortLines(lines);
}

/**
 * Whether two lyric lines carry the same words, ignoring
 * parenthesized asides and whitespace (LDDC algorithm.py
 * is_same_line, GPL-3.0-only, adapted to unified lines).
 */
function isSameLineText(a, b) {
    const textOf = l => (typeof l === 'string' ? l : (l && l.text) || '');
    const x = textOf(a);
    const y = textOf(b);
    if (x && x === y) {return true;}
    const clean = t => t.replace(/[(（][^）)]*[）)]|\s+/g, '');
    const cx = clean(x);
    return cx !== '' && cx === clean(y);
}

/**
 * Merge translation / romanization tracks into main lines.
 * Folia parserCore findTranslationsForSortedStartTimes, adapted:
 * every line and every entry is used at most once and the closest
 * pairs settle first (greedy by time difference, ties to the earlier
 * line/entry), so one entry no longer serves every line within the
 * window and a duet's two lines do not share one translation.
 * Default window is Folia's +/-1s.
 *
 * LDDC algorithm.py find_closest_match (GPL-3.0-only, adapted)
 * additions: when the alternate track has exactly as many entries
 * as eligible main lines, pairing is by index -- this covers
 * untimed alternate tracks (plain-text translation from QQ) and
 * tracks whose timestamps are systematically shifted (a shifted
 * track can alias onto neighbouring lines inside the window, so
 * time pairing alone cannot be trusted there). When some lines
 * already carry the field (e.g. TTML key-matched lines), an equal
 * count may be coincidence, so index pairing then only takes over
 * when timed greedy pairing matched under half the entries. LDDC's
 * unbounded nearest-neighbour pairing is NOT ported: a far-away
 * entry is more likely another cut's line than this line's
 * translation.
 */
function mergeTracks(lines, translationLines, romanizedLines, toleranceMs) {
    const tol = (toleranceMs === null || toleranceMs === undefined) ? 1000 : toleranceMs;
    const attach = (track, field) => {
        if (!Array.isArray(track) || !track.length) {return;}
        const entries = track
            .filter(t => t && t.text && t.text.trim() && t.text.trim() !== '//')
            .slice()
            .sort((a, b) => {
                const ta = typeof a.time === 'number' ? a.time : Infinity;
                const tb = typeof b.time === 'number' ? b.time : Infinity;
                return ta - tb;
            });
        if (!entries.length) {return;}
        const eligible = [];
        lines.forEach((line, li) => {
            if (line && !line[field] && line.text && line.text.trim()) {
                eligible.push(li);
            }
        });
        const timedEntries = entries.filter(t => typeof t.time === 'number');
        const candidates = [];
        eligible.forEach(li => {
            const line = lines[li];
            if (typeof line.time !== 'number') {return;}
            timedEntries.forEach((entry, ei) => {
                const diff = Math.abs(entry.time - line.time);
                if (diff <= tol && entry.text.trim() !== line.text.trim()) {
                    candidates.push({ li, ei, diff });
                }
            });
        });
        candidates.sort((a, b) => a.diff - b.diff || a.li - b.li || a.ei - b.ei);
        const lineTaken = new Set();
        const entryTaken = new Set();
        const pairs = [];
        for (const c of candidates) {
            if (lineTaken.has(c.li) || entryTaken.has(c.ei)) {continue;}
            lineTaken.add(c.li);
            entryTaken.add(c.ei);
            pairs.push([c.li, timedEntries[c.ei]]);
        }
        const equalCount = entries.length === eligible.length && entries.length > 0;
        const prefilled = lines.some(l => l && l[field]);
        if (equalCount && (!prefilled || pairs.length < entries.length / 2)) {
            // Index pairing (LDDC equal-count rule): entries are in
            // track order, eligible lines in line order.
            eligible.forEach((li, i) => {
                const entry = entries[i];
                if (entry && entry.text.trim() !== lines[li].text.trim()) {
                    lines[li][field] = entry.text.trim();
                }
            });
            return;
        }
        for (const [li, entry] of pairs) {
            lines[li][field] = entry.text.trim();
        }
    };
    attach(translationLines, 'translation');
    attach(romanizedLines, 'romanized');
    return lines;
}

/**
 * Merge alternate tracks through a reference track of the original
 * lyrics (LDDC algorithm.py find_closest_match with data3, the
 * NetEase orig_lrc path, GPL-3.0-only, adapted): the alternate
 * track aligns to the reference by time, the reference aligns to
 * the main (word-timed) lines by identical text, so a translation
 * timed to the line track still lands on the right YRC/QRC line
 * even when word-track line starts drift past the merge window.
 * Lines the reference path cannot place fall back to mergeTracks.
 */
function mergeTracksByReference(lines, translationLines, romanizedLines, referenceLines) {
    if (!Array.isArray(referenceLines) || !referenceLines.length) {
        return mergeTracks(lines, translationLines, romanizedLines);
    }
    const attach = (track, field) => {
        if (!Array.isArray(track) || !track.length) {return;}
        const ref = referenceLines.map(l => ({ ...l }));
        mergeTracks(ref, field === 'translation' ? track : null,
            field === 'romanized' ? track : null);
        const usedMain = new Set();
        for (const refLine of ref) {
            if (!refLine[field]) {continue;}
            const idx = lines.findIndex((line, i) =>
                !usedMain.has(i) && !line[field] &&
                isSameLineText(line, refLine));
            if (idx === -1) {continue;}
            usedMain.add(idx);
            lines[idx][field] = refLine[field];
        }
        // Whatever the reference could not place, try by time.
        mergeTracks(lines, field === 'translation' ? track : null,
            field === 'romanized' ? track : null);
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
    parseAwlrc,
    parseVtt,
    extractAwlrcContainer,
    mergeTracks,
    mergeTracksByReference,
    isSameLineText,
    judgeLyricsType,
    hasEnhancedWordTags,
    decryptKrc,
    decryptQrc,
    encryptQrcHex,
    qqTripleDes,
    toLrc,
    toPlainText
};
