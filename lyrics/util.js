'use strict';
/**
 * Matching / scoring helpers and a small HTTP layer (lazy axios, fetch fallback).
 *
 * Folia port (AGPL-3.0): the version-marker, bracket-title-alias,
 * artist-name-key / token-share, search-query and pure-music logic in
 * this file is ported/adapted from Folia (chthollyphile/folia-major,
 * commit 770fe5c) src/utils/lyrics/matchScore.ts, matchSimilarity.ts,
 * searchQuery.ts, amllDbCandidates.ts and pureMusic.ts, reworked for
 * this project's {title, artist, album, durationSec} query shape and
 * 0..100 / tiered score scales. Folia's OpenCC (t2cn/jp2cn) and
 * wanakana romaji steps are NOT ported (no such dependency here);
 * the existing T2S table below plus a small shinjitai table stand in.
 * See docs/lyrics-folia-port.md and NOTICE.
 *
 * LDDC port (GPL-3.0-only sections, wave 2): title-tag normalization
 * (mixed/edited, anime/TV-size equivalence, solo/full-size cuts),
 * artist separator and single-character spaced-name handling, and
 * source-subtitle alias / instrumental-flag scoring are
 * ported/adapted from LDDC (chenmozhijin/LDDC, commit 84631e8,
 * Copyright (C) 2024-2025 沉默の金 <cmzj@cmzj.org>,
 * SPDX-License-Identifier: GPL-3.0-only) LDDC/core/algorithm.py
 * (TITLE_TAG_PATTERN / calculate_title_score tag unification,
 * artist_str2list) and LDDC/core/api/lyrics/{qm,kg,ne}.py
 * (subtitle / language fields), reworked for this project's score
 * scales. GPL-3.0 section 13 permits combining GPL-3.0 code with
 * an AGPL-3.0 work; the ported sections remain GPL-3.0-only.
 * See docs/lyrics-lddc-port.md and NOTICE.
 */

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
    顏: '颜',
    // Japanese shinjitai -> simplified (Folia: OpenCC jp->cn, subset here)
    実: '实', 沢: '泽', 桜: '樱', 斉: '齐', 斎: '斋', 壮: '壮', 樹: '树',
    奈: '奈', 亜: '亚', 姫: '姬', 涙: '泪', 帰: '归', 気: '气',
    電: '电', 車: '车', 駅: '驿', 広: '广', 島: '岛', 県: '县', 庁: '厅',
    図: '图', 円: '圆', 万: '万', 与: '与', 両: '两', 並: '并', 乱: '乱',
    亀: '龟', 仏: '佛', 仮: '假', 会: '会', 伝: '传', 価: '价', 児: '儿',
    党: '党', 冊: '册', 写: '写', 処: '处', 剣: '剑', 剤: '剂', 効: '效',
    労: '劳', 医: '医', 単: '单', 厳: '严', 営: '营', 圧: '压', 壊: '坏',
    壌: '壤', 専: '专', 寿: '寿', 応: '应'
};

function normalizeText(s) {
    return String(s || '')
        .normalize('NFKC')
        // Fold Latin accents (Beyoncé == Beyonce; Folia nameKey does this
        // for artist names, here it helps titles too).
        .replace(/\p{Script=Latin}/gu, ch =>
            ch.normalize('NFKD').replace(/\p{M}+/gu, '')
        )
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

const ALPHANUMERIC = /[\p{L}\p{N}]/u;
const SYLLABIC = /[\p{Script=Han}\p{Script=Hangul}\p{Script=Hiragana}\p{Script=Katakana}]/u;

/**
 * Whether `part` occurs in `text` as whole words, i.e. not starting or
 * ending inside an alphabetic word ("love" inside "lovely" does not
 * count). Ported from Folia matchSimilarity.ts containsWhole; CJK
 * characters are syllables, so containment next to them is whole.
 * Note normalizeText drops spaces/punctuation, so boundaries here are
 * judged on the normalized strings: a Latin substring flanked by Latin
 * letters is inside a word, one flanked by CJK / string ends is not.
 */
function containsWhole(text, part) {
    for (let i = text.indexOf(part); i >= 0; i = text.indexOf(part, i + 1)) {
        const before = i > 0 ? text[i - 1] : '';
        const after = text[i + part.length] || '';
        const joinsBefore = before && ALPHANUMERIC.test(before) && !SYLLABIC.test(before) &&
            ALPHANUMERIC.test(part[0]) && !SYLLABIC.test(part[0]);
        const joinsAfter = after && ALPHANUMERIC.test(after) && !SYLLABIC.test(after) &&
            ALPHANUMERIC.test(part[part.length - 1]) && !SYLLABIC.test(part[part.length - 1]);
        if (!joinsBefore && !joinsAfter) {return true;}
    }
    return false;
}

/** 0..1 similarity between two title/artist strings. */
function similarity(a, b) {
    const x = normalizeText(a);
    const y = normalizeText(b);
    if (!x || !y) {return 0;}
    if (x === y) {return 1;}
    if (containsWhole(x, y) || containsWhole(y, x)) {
        return Math.max(0.85, Math.min(x.length, y.length) / Math.max(x.length, y.length));
    }
    const lev = 1 - levenshtein(x, y) / Math.max(x.length, y.length);
    return Math.max(0, Math.min(1, Math.max(lev, diceBigrams(x, y))));
}

/**
 * Artist name key (Folia matchSimilarity.ts nameKey, adapted): accents
 * folded, long vowels written once ("Yuuki"=="Yuki", "Kotarou"=="Kotaro"),
 * spaces dropped. Kana->romaji (Folia uses wanakana) is not ported.
 */
function artistNameKey(name) {
    // Spaces are kept (Folia's key keeps them) so containsWhole can
    // tell "beatles" in "the beatles" from "love" in "lovely".
    // Exception (LDDC artist_str2list): a name written as single
    // characters separated by spaces ("周 杰 伦") is one name.
    const raw = String(name || '').trim();
    const spaced = raw.split(/\s+/).filter(Boolean);
    const joined = spaced.length > 1 && spaced.every(t => [...t].length === 1)
        ? spaced.join('')
        : raw;
    return joined
        .normalize('NFKC')
        .replace(/\p{Script=Latin}/gu, ch =>
            ch.normalize('NFKD').replace(/\p{M}+/gu, ''))
        .replace(/./g, ch => T2S[ch] || ch)
        .toLowerCase()
        .replace(/[\p{P}\p{S}]+/gu, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .replace(/ou/g, 'o')
        .replace(/([aeiou])\1+/g, '$1');
}

// LDDC artist_str2list also splits on '・' and '\\' (character /
// singer lists in anime credits).
const ARTIST_SEPARATOR = /[,、/&＆;；，／・\\]|\b(?:feat|ft)\b\.?|\bfeaturing\b|(?:\s+and\s+)|(?:\s+x\s+)/i;

function splitArtists(text) {
    return String(text || '')
        .split(ARTIST_SEPARATOR)
        .map(p => p.trim())
        .filter(Boolean);
}

function hanSet(text) {
    return new Set(
        [...normalizeText(text)].filter(ch => /\p{Script=Han}/u.test(ch))
    );
}

/** Whether two single artist names are the same name written another way. */
function isSameArtistName(a, b) {
    const ka = artistNameKey(a);
    const kb = artistNameKey(b);
    if (!ka || !kb) {return false;}
    if (ka === kb) {return true;}
    // Word order ("Yonezu Kenshi" == "Kenshi Yonezu"): normalizeText drops
    // spaces, so compare sorted word keys of the raw names.
    const sorted = t => String(t || '').toLowerCase().split(/\s+/).filter(Boolean)
        .map(w => artistNameKey(w)).sort().join('');
    if (sorted(a) && sorted(a) === sorted(b)) {return true;}
    if ((ka.length >= 3 && containsWhole(kb, ka)) ||
        (kb.length >= 3 && containsWhole(ka, kb))) {return true;}
    // Han/kana names sharing most characters (斉藤壮馬 / 斎藤壮馬, 水樹奈々 /
    // 水樹奈奈): Folia isSameHanName, >=0.6 Jaccard and >=3 Han each, so
    // 周杰伦 / 周华健 (2-char share of 3) does not count.
    const ha = hanSet(a);
    const hb = hanSet(b);
    if (ha.size >= 3 && hb.size >= 3) {
        const shared = [...ha].filter(ch => hb.has(ch)).length;
        if (shared / (ha.size + hb.size - shared) >= 0.6) {return true;}
    }
    return false;
}

/**
 * Artist similarity (Folia matchScore.ts calculateArtistSimilarity,
 * adapted): share of credited names that are the same name, at least
 * 0.7 when the first-billed artists match or the whole credit is one
 * name. Names that merely share letters ("Someone Else" / "TENMON")
 * score 0 instead of the old substring/edit-distance credit; a graded
 * fallback keeps near-spellings (typos) from scoring a hard 0.
 */
function artistSimilarity(a, b) {
    if (!a || !b) {return 0;}
    const aNames = splitArtists(a);
    const bNames = splitArtists(b);
    if (aNames.length && bNames.length) {
        const matched = aNames.filter(x => bNames.some(y => isSameArtistName(x, y))).length;
        if (matched > 0) {
            const share = matched / Math.max(aNames.length, bNames.length);
            const firstMatch = isSameArtistName(aNames[0], bNames[0]);
            return firstMatch ? Math.max(share, 0.7) : share;
        }
    }
    // No name is the same name: only a very close spelling earns credit,
    // capped below Folia's 0.5 artist-match threshold.
    const graded = similarity(a, b);
    return graded >= 0.8 ? Math.min(graded, 0.49) : 0;
}


/* ------------------------------------------------------------------ *
 * Folia port: title version markers, bracket title aliases, song-title
 * reading and search-query building.
 * Adapted from Folia src/utils/lyrics/matchScore.ts (TITLE_VERSION_
 * MARKERS / bracketLanguage / candidateTitleAliases / readSongTitle)
 * and searchQuery.ts / amllDbCandidates.ts. Simplified where Folia
 * also serves metadata matching and cover-timing last resorts, which
 * this backend does not have (see docs/lyrics-folia-port.md).
 * ------------------------------------------------------------------ */

const TITLE_VERSION_MARKERS = [
    // LDDC calculate_title_score unifies tv/anime size/edit/ver
    // tags into one 'tv size' tag; same equivalence here.
    ['tv', /\btv\b|テレビサイズ|アニメ(?:サイズ|版)|anime\s*(?:size|ver\.?|version|edit)/u],
    ['short', /\bshort\b|ショート/u],
    ['instrumental', /instrumental|\binst\b|off\s*vocal|karaoke|伴奏|カラオケ|インスト|music\s*box|オルゴール|八音盒|純音樂|纯音乐/u],
    ['acoustic', /acoustic|アコースティック|不插电|不插電/u],
    ['piano', /piano|ピアノ|钢琴|鋼琴/u],
    ['live', /\blive\b|ライブ|现场|現場/u],
    ['remix', /remix|\bmix(?:ed)?\b|リミックス/u],
    ['cover', /\bcover\b|カバー|翻唱/u],
    ['remaster', /remaster/u],
    ['edit', /\bedit(?:ed)?\b/u],
    ['arrange', /arrange|アレンジ/u],
    ['orchestra', /orchestra|symphonic|オーケストラ|管弦/u],
    // Mineradio searchLooksLikeDerivative (07-search.js, GPL-3.0,
    // wave 3): sped/slowed Chinese tags name a different cut too.
    ['tempo', /sped\s*up|speed\s*up|slowed|nightcore|加速|慢速|变速|變速/u],
    // Mineradio derivative tags not covered above: gender-vocal,
    // douyin/DJ/chorus/rearranged/medley/fragment/fan-edit/tribute
    // versions are different takes from the plain song. Niche tags
    // (超燃/硬曲/氛围/浴室/节奏版/进行曲) are NOT ported: they also
    // appear in legitimate titles/genres (false positives).
    ['vocal-gender', /女声|男声|女聲|男聲/u],
    ['derivative', /抖音|dj\s*版|合唱版|改编|改編|串烧|串燒|片段|二创|二創|剪辑|剪輯|tribute|made\s*famous\s*by/u],
    ['demo', /\bdemo\b/u],
    // LDDC TITLE_TAG_PATTERN solo/size tags: a solo or full-size
    // cut is a different take from the plain song (and from TV size).
    ['solo', /\bsolo\b|ソロ/u],
    ['fullsize', /\bfull\s*size\b|フルサイズ/u]
];
const GENERIC_VERSION_WORDS = /\bver\b\.?|\bversion\b|バージョン|版/gu;
const LANGUAGE_NAMES = [
    ['zh', /^(?:中文|华语|華語|国语|國語|汉语|漢語|普通话|普通話|中国語|chinese|mandarin)$/u],
    ['yue', /^(?:粤语|粵語|广东话|廣東話|cantonese)$/u],
    ['en', /^(?:英文|英语|英語|english)$/u],
    ['ja', /^(?:日文|日语|日語|日本語|japanese)$/u],
    ['ko', /^(?:韩文|韓文|韩语|韓語|韓国語|한국어|korean)$/u]
];
const BRACKETED_PART = /[([（【]([^)\]）】]*)[)\]）】]/gu;

function bracketLanguage(content) {
    const words = String(content || '')
        .replace(GENERIC_VERSION_WORDS, '')
        .replace(/[\p{P}\p{S}\s]+/gu, '');
    const hit = LANGUAGE_NAMES.find(([, re]) => re.test(words));
    return hit ? hit[0] : null;
}

/** The cut/take a title names, as marker keys; empty for the plain song. */
function titleVersionMarkers(title) {
    const text = String(title || '').normalize('NFKC').toLowerCase();
    const markers = new Set();
    for (const [kind, re] of TITLE_VERSION_MARKERS) {
        if (re.test(text)) {markers.add(kind);}
    }
    for (const m of text.matchAll(BRACKETED_PART)) {
        const language = bracketLanguage(m[1]);
        if (language) {
            markers.add(`lang:${language}`);
            continue;
        }
        if (!m[1].match(GENERIC_VERSION_WORDS) ||
            TITLE_VERSION_MARKERS.some(([, re]) => re.test(m[1]))) {continue;}
        markers.add(`ver:${normalizeText(m[1].replace(GENERIC_VERSION_WORDS, ''))}`);
    }
    const dashed =
        text.match(/\s[-~〜–—]\s*([^-~〜–—]+?)\s*[-~〜–—]?\s*$/u) ||
        text.match(/[-~〜–—]([^-~〜–—]+)[-~〜–—]\s*$/u);
    const dashedLanguage = dashed ? bracketLanguage(dashed[1]) : null;
    if (dashedLanguage) {markers.add(`lang:${dashedLanguage}`);}
    return markers;
}

const sameMarkerSet = (a, b) => a.size === b.size && [...a].every(m => b.has(m));

/** Whether two titles name the same cut/take (same version markers). */
function isSameTitleVersion(a, b) {
    return sameMarkerSet(titleVersionMarkers(a), titleVersionMarkers(b));
}

/**
 * Markers whose words are not the song's even at the same length: a
 * backing track has none, another language has others (Folia
 * wordsVersionMarkers). A mismatch here is penalized hardest.
 */
function wordsVersionMarkers(title) {
    return new Set(
        [...titleVersionMarkers(title)].filter(
            m => m === 'instrumental' || m.startsWith('lang:')
        )
    );
}

/**
 * Other titles a candidate gives itself in brackets that name no cut,
 * language, cover or featured artist ("メインテーマ (Main Theme)"):
 * a catalog's title in another language (Folia candidateTitleAliases,
 * bracket part only; source-listed aliases are not available here).
 */
function bracketTitleAliases(title) {
    return [...String(title || '').matchAll(BRACKETED_PART)]
        .map(m => m[1].trim())
        .filter(content =>
            content &&
            !/\bcover(?:ed)?\b|カバー|翻唱/iu.test(content) &&
            !TITLE_VERSION_MARKERS.some(([, re]) => re.test(content.toLowerCase())) &&
            !bracketLanguage(content.normalize('NFKC').toLowerCase()) &&
            !/^(?:feat|featuring|ft)\b/iu.test(content)
        );
}

/**
 * A song title read against its own artist (Folia readSongTitle,
 * simplified): drops the singer it names, "Singer - Song" or
 * "Song / Singer", when that is one of the artist's names. Cover
 * marks are kept (they keep the cover ahead in provider results).
 */
function normalizeTitleForSearch(title, artist) {
    const read = String(title || '').trim();
    const artistText = String(artist || '').trim();
    if (!read || !artistText) {return read;}
    const namesOnlyArtist = text => {
        const names = splitArtists(text).map(n => normalizeText(n)).filter(Boolean);
        if (!names.length) {return false;}
        const own = new Set([
            normalizeText(artistText),
            ...splitArtists(artistText).map(n => normalizeText(n))
        ]);
        return names.every(n => own.has(n));
    };
    const prefix = read.match(/^(.+?)\s+-\s+(.+)$/u);
    if (prefix && namesOnlyArtist(prefix[1])) {return prefix[2].trim();}
    for (const slash of read.matchAll(/\s+[/／]\s*|\s*[/／]\s+|／/gu)) {
        const before = read.slice(0, slash.index).trim();
        const after = read.slice(slash.index + slash[0].length);
        const singer = after
            .replace(BRACKETED_PART, part =>
                /\bcover(?:ed)?\b|カバー|翻唱/iu.test(part) ? ' ' : part)
            .trim();
        if (before && namesOnlyArtist(singer)) {
            const marks = after.match(BRACKETED_PART) || [];
            const coverMarks = marks.filter(part =>
                /\bcover(?:ed)?\b|カバー|翻唱/iu.test(part));
            return [before, ...coverMarks].join(' ').trim();
        }
    }
    return read;
}

const MAX_ALBUM_QUERY_LENGTH = 48;

/** Long album names trimmed for provider search (Folia searchQuery.ts). */
function normalizeAlbumForSearch(album) {
    const trimmed = String(album || '').trim();
    if (!trimmed) {return null;}
    if (trimmed.length <= MAX_ALBUM_QUERY_LENGTH) {return trimmed;}
    const compact = trimmed
        .replace(/\s*※.*$/u, '')
        .replace(/\s*(歌|歌唱|アーティスト|Artist)\s*[:：]?\s*.+$/iu, '')
        .trim();
    return compact.length <= MAX_ALBUM_QUERY_LENGTH
        ? compact
        : compact.slice(0, MAX_ALBUM_QUERY_LENGTH).trim();
}

/** "title - artist - album" provider search query (Folia buildLyricSearchQuery). */
function buildSearchQuery(title, artist, album) {
    return [
        normalizeTitleForSearch(title, artist),
        String(artist || '').trim(),
        normalizeAlbumForSearch(album)
    ].filter(Boolean).join(' - ');
}

/** Title without trailing bracketed notes (Folia amllDbCandidates stripTitleSuffix). */
function stripTitleSuffix(title) {
    const t = String(title || '').trim();
    return t.replace(/(?:\s*[([（【][^)\]）】]*[)\]）】])+\s*$/u, '').trim() || t;
}

/**
 * AMLL DB structured search chain (Folia buildAmllDbSearchQueries):
 * title+first artist, then suffix-stripped title+artist, then title
 * alone. Structured params do not match lyric body text, so a short
 * title does not drown in body hits the way `q` does.
 */
function buildAmllSearchQueries(title, artist) {
    const musicName = String(title || '').trim();
    if (!musicName) {return [];}
    const baseName = stripTitleSuffix(musicName);
    const artistName = splitArtists(artist)[0] || '';
    const queries = [];
    if (artistName) {queries.push({ musicName, artistName });}
    if (artistName && baseName !== musicName) {
        queries.push({ musicName: baseName, artistName });
    }
    queries.push({ musicName: baseName });
    return queries;
}

/* ------------------------------------------------------------------ *
 * Folia port: pure-music (instrumental notice) detection.
 * Adapted from Folia src/utils/lyrics/pureMusic.ts; staff-credit
 * companions are approximated with colon-shaped / header / filler
 * lines (Folia's full staffCredits matcher is not ported).
 * ------------------------------------------------------------------ */

const PURE_MUSIC_NOTICE_LINE = new RegExp(
    '^(?:[此本](?:首)?(?:歌曲|曲目|作品|乐曲|曲)?[为是]?)?' +
    '(?:(?:没有|无)(?:填词|歌词)的)?[纯純]音[乐樂]敬?[请請][您你]?欣[赏賞]$'
);

function isPureMusicNoticeLine(line) {
    return PURE_MUSIC_NOTICE_LINE.test(
        String(line || '').replace(/[\s\p{P}\p{S}]+/gu, '')
    );
}

function isNoticeCompanionLine(line) {
    const t = String(line || '').trim();
    return (
        /^[^:：]{1,24}[:：]/.test(t) || // 作詞：某人 metadata shape
        /\s[-–—]\s/.test(t) || // 歌名 - 歌手 header
        /^[\s\p{P}\p{S}]+$/u.test(t) // filler / placeholder symbols
    );
}

/**
 * Whether lyric text explicitly marks a pure-music track: at least one
 * whole-line instrumental notice and nothing but credits/headers
 * beside it. Empty text and real lyrics mentioning 純音樂 are false.
 */
function isPureMusicText(text) {
    if (!text) {return false;}
    let hasNotice = false;
    const lines = String(text)
        .replace(/^\uFEFF/, '')
        .split(/\r?\n/)
        .map(line =>
            line
                .replace(/\[[^\]]*]/g, '')
                .replace(/<[\d:.,\s]*>|\((\d+),(\d+),(\d+)\)/g, '')
                .trim()
        )
        .filter(line => line && !/^\s*\{.*\}\s*$/.test(line));
    for (const line of lines) {
        if (isPureMusicNoticeLine(line)) {
            hasNotice = true;
            continue;
        }
        if (!isNoticeCompanionLine(line)) {return false;}
    }
    return hasNotice;
}

/** Same rule over parsed unified lines. */
function isPureMusicLines(lines) {
    return (
        Array.isArray(lines) &&
        lines.length > 0 &&
        isPureMusicText(lines.map(l => (l && l.text) || '').join('\n'))
    );
}

/**
 * Title similarity for matching: the title as written, the title read
 * against its artist (normalizeTitleForSearch), and -- only when the
 * lengths agree (or are unknown) and an artist is named -- a bracketed
 * alternate title taken whole (Folia titleAliasUsed).
 */
function titleSimilarityForMatch(query, candidateTitle, candidate) {
    const q = query || {};
    let best = similarity(q.title, candidateTitle);
    const read = normalizeTitleForSearch(q.title, q.artist);
    if (read !== q.title) {best = Math.max(best, similarity(read, candidateTitle));}
    // Source-listed alternate title (NetEase alia / QQ subtitle,
    // LDDC SongInfo.subtitle): an exact whole-title match counts,
    // partial similarity does not (subtitles are often descriptive,
    // e.g. a drama-theme note, not a title).
    if (best < 1 && candidate && Array.isArray(candidate.aliases)) {
        const key = normalizeText(read);
        if (key && candidate.aliases.some(a => a && normalizeText(a) === key)) {
            best = 1;
        }
    }
    if (best < 1 && q.artist) {
        const durKnown = q.durationSec && candidate && candidate.durationSec;
        const durOk = !durKnown ||
            Math.abs(Number(q.durationSec) - Number(candidate.durationSec)) <= 3;
        if (durOk && isSameTitleVersion(q.title, candidateTitle)) {
            const key = normalizeText(read);
            if (key && bracketTitleAliases(candidateTitle)
                .some(alias => normalizeText(alias) === key)) {best = 1;}
        }
    }
    return best;
}

/**
 * Score a search candidate {title, artist, durationSec} against the query.
 * Returns roughly 0..100. Used to pick the best match inside a provider.
 */
function scoreMatch(query, candidate) {
    const q = query || {};
    const c = candidate || {};
    const titleSim = titleSimilarityForMatch(q, c.title, c);
    const artistSim = q.artist ? artistSimilarity(q.artist, c.artist) : null;
    let score = titleSim * 55;
    if (q.artist) {score += artistSim * 30;}
    else {score += 15;}
    let durationMatched = null;
    if (q.durationSec && c.durationSec) {
        const diff = Math.abs(Number(q.durationSec) - Number(c.durationSec));
        durationMatched = diff <= 3;
        // Folia calculateDurationScore tiers (1s/3s/5s/10s multipliers
        // 1/.95/.75/.35/.1) expressed on this additive scale: a wrong
        // length now costs instead of merely earning less.
        if (diff <= 1) {score += 15;}
        else if (diff <= 3) {score += 13;}
        else if (diff <= 5) {score += 8;}
        else if (diff <= 10) {score -= 5;}
        else if (diff <= 20) {score -= 18;}
        else {score -= Math.min(40, diff);}
    } else {
        score += 5;
    }
    if (q.album && c.album) {
        let albumSim = similarity(q.album, c.album);
        // Same recording on another release (single/album/best-of):
        // Folia ALBUM_MISS_SIMILARITY floor when artist+length match.
        if (q.artist && artistSim >= 0.5 && durationMatched) {
            albumSim = Math.max(albumSim, 0.5);
        }
        score += albumSim * 5;
    }
    // Wrong cut/take: normalizeText strips "(Live)"-style suffixes, so
    // without this a live/karaoke/language version scored as the song.
    if (!sameMarkerSet(wordsVersionMarkers(q.title), wordsVersionMarkers(c.title))) {
        score -= 35;
    } else if (!isSameTitleVersion(q.title, c.title)) {
        score -= 18;
    }
    // Source language flag says instrumental (QQ language 9, Kugou
    // 伴奏/纯音乐, LRCLIB instrumental; LDDC LANGUAGE_MAPPING) but
    // the query names a sung cut: its words are not the song's.
    if (c.instrumental && !wordsVersionMarkers(q.title).has('instrumental')) {
        score -= 35;
    }
    // Mineradio sourceCandidateRejectReason checks title+artist+album
    // for derivative tags (07-search.js, GPL-3.0, wave 3); a hard
    // reject is too strong here (the album may be a compilation), so
    // derivative markers that appear only in the candidate album
    // cost a smaller penalty instead.
    if (c.album) {
        const albumMarkers = titleVersionMarkers(c.album);
        const knownMarkers = new Set([
            ...titleVersionMarkers(q.title),
            ...titleVersionMarkers(q.album || '')
        ]);
        const extra = [...albumMarkers].filter(m =>
            !knownMarkers.has(m) && !m.startsWith('ver:') && !m.startsWith('lang:'));
        if (extra.length) {score -= 12;}
    }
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
    score += titleSimilarityForMatch(q, result.matchedTitle || q.title, result) * 80;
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
    // Wrong cut/take loses within its tier (tier gaps are 400, so a
    // word-by-word live take still beats a line-synced studio take,
    // but never another word-by-word studio take).
    if (result.matchedTitle) {
        if (!sameMarkerSet(wordsVersionMarkers(q.title), wordsVersionMarkers(result.matchedTitle))) {
            score -= 250;
        } else if (!isSameTitleVersion(q.title, result.matchedTitle)) {
            score -= 120;
        }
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
    const titleSim = titleSimilarityForMatch(query || {}, best.title, best);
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
    artistNameKey,
    isSameArtistName,
    splitArtists,
    titleVersionMarkers,
    wordsVersionMarkers,
    isSameTitleVersion,
    bracketTitleAliases,
    normalizeTitleForSearch,
    normalizeAlbumForSearch,
    buildSearchQuery,
    stripTitleSuffix,
    buildAmllSearchQueries,
    isPureMusicText,
    isPureMusicLines,
    titleSimilarityForMatch,
    scoreMatch,
    scoreCandidate,
    pickBest,
    hasWordTiming,
    hasLineTiming,
    withTimeout,
    httpRequest
};
