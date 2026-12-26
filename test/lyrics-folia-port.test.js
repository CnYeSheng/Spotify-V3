'use strict';
/**
 * Offline tests for the Folia lyrics-search port (wave 1).
 * Folia source: chthollyphile/folia-major @ 770fe5c (AGPL-3.0);
 * see docs/lyrics-folia-port.md for the comparison table.
 */
const test = require('node:test');
const assert = require('node:assert/strict');

const L = require('../lyrics');
const providers = require('../lyrics/providers');

test('version markers: live/karaoke/language cuts are told apart', () => {
    assert.equal(L.isSameTitleVersion('Hello', 'Hello'), true);
    assert.equal(L.isSameTitleVersion('Hello (Live)', 'Hello - Live'), true);
    assert.equal(L.isSameTitleVersion('Hello', 'Hello (Live)'), false);
    assert.equal(L.isSameTitleVersion('FANCY', 'FANCY -Japanese ver.-'), false);
    assert.ok(L.titleVersionMarkers('Song (Karaoke Version)').has('instrumental'));
    assert.ok(L.titleVersionMarkers('Song (English ver.)').has('lang:en'));

    const q = { title: 'Hello', artist: 'Adele', durationSec: 295 };
    const studio = L.scoreMatch(q, { title: 'Hello', artist: 'Adele', durationSec: 295 });
    const live = L.scoreMatch(q, { title: 'Hello (Live)', artist: 'Adele', durationSec: 295 });
    const karaoke = L.scoreMatch(q, {
        title: 'Hello (Karaoke Version)',
        artist: 'Adele',
        durationSec: 295
    });
    assert.ok(studio > live, 'studio beats live for a studio query');
    assert.ok(live > karaoke, 'karaoke (no words) is penalized hardest');
    const liveQuery = { ...q, title: 'Hello (Live)' };
    assert.ok(
        L.scoreMatch(liveQuery, { title: 'Hello (Live)', artist: 'Adele', durationSec: 295 }) >
            L.scoreMatch(liveQuery, { title: 'Hello', artist: 'Adele', durationSec: 295 }),
        'a live query prefers the live take'
    );
});

test('scoreCandidate: wrong cut loses within its tier, tier still dominates', () => {
    const q = { title: 'Hello', artist: 'Adele', durationSec: 295 };
    const wbw = title => ({
        lyrics: [{ time: 0, text: 'hi', words: [{ time: 0, text: 'hi', duration: 100 }] }],
        matchedTitle: title,
        matchedArtist: 'Adele',
        durationSec: 295
    });
    const synced = {
        lyrics: [{ time: 0, text: 'hi' }],
        matchedTitle: 'Hello',
        matchedArtist: 'Adele',
        durationSec: 295
    };
    assert.ok(L.scoreCandidate(wbw('Hello'), q) > L.scoreCandidate(wbw('Hello (Live)'), q));
    assert.ok(L.scoreCandidate(wbw('Hello (Live)'), q) > L.scoreCandidate(synced, q));
});

test('artist matching: name key, word order, token share, no letter soup', () => {
    assert.equal(L.artistSimilarity('Kenshi Yonezu', 'Yonezu Kenshi'), 1);
    assert.equal(L.artistSimilarity('Yuuki', 'Yuki'), 1);
    assert.equal(L.artistSimilarity('Kōtarō', 'Kotaro'), 1);
    assert.equal(L.artistSimilarity('周杰倫', '周杰伦, 费玉清'), 0.7);
    assert.equal(L.artistSimilarity('Adele', 'Someone Else'), 0);
    assert.equal(L.artistSimilarity('Someone Else', 'TENMON'), 0);
    assert.ok(L.artistSimilarity('The Beatles', 'Beatles') >= 0.85);
    assert.equal(L.artistSimilarity('周杰伦', '周华健'), 0);
});

test('similarity: substring inside a Latin word is not a whole-word hit', () => {
    assert.ok(L.similarity('Love', 'Lovely') < 0.85);
    assert.equal(L.similarity('Beyoncé', 'Beyonce'), 1);
});

test('bracket title alias: translated title matches whole, duration-gated', () => {
    assert.deepEqual(L.bracketTitleAliases('メインテーマ (Main Theme)'), ['Main Theme']);
    const q = { title: 'Main Theme', artist: 'Composer', durationSec: 100 };
    const cand = { title: 'メインテーマ (Main Theme)', artist: 'Composer', durationSec: 101 };
    assert.ok(L.scoreMatch(q, cand) >= 95);
    const far = { ...cand, durationSec: 200 };
    assert.ok(L.scoreMatch(q, far) < L.scoreMatch(q, cand));
});

test('search query: artist prefix/slash dropped, album trimmed', () => {
    assert.equal(L.normalizeTitleForSearch('Adele - Hello', 'Adele'), 'Hello');
    assert.equal(
        L.normalizeTitleForSearch('Henceforth / 結城さくな (Cover)', '結城さくな'),
        'Henceforth (Cover)'
    );
    assert.equal(L.normalizeTitleForSearch('AC/DC', 'Someone'), 'AC/DC');
    assert.equal(L.buildSearchQuery('Hello', 'Adele', '25'), 'Hello - Adele - 25');
    const longAlbum = 'あ'.repeat(60);
    assert.ok(L.buildSearchQuery('T', 'A', longAlbum).length <= 'T - A - '.length + 48);
});

test('pure music: notice-only is instrumental, real lyrics are not', () => {
    assert.equal(L.isPureMusicText('[00:01.00]纯音乐，请欣赏'), true);
    assert.equal(L.isPureMusicText('此歌曲为没有填词的纯音乐，请您欣赏\n作词：某人'), true);
    assert.equal(L.isPureMusicText('这首纯音乐真好听\n第二行歌词'), false);
    assert.equal(L.isPureMusicText(''), false);
    assert.throws(
        () => providers.makeResult('X', [{ time: 0, text: '纯音乐，请欣赏' }], {}, {}),
        /pure music/
    );
});

test('mergeTracks: greedy one-to-one, no borrowed neighbour translation', () => {
    const lines = L.parseLrc('[00:01.00]A\n[00:01.40]B\n[00:03.00]C');
    L.mergeTracks(lines, L.parseLrc('[00:01.10]only\n[00:03.05]see'), null);
    assert.equal(lines[0].translation, 'only');
    assert.equal(lines[1].translation, undefined);
    assert.equal(lines[2].translation, 'see');
    // Exact match wins over a nearer-in-list neighbour.
    const duet = L.parseLrc('[00:01.00]A\n[00:01.00]B');
    L.mergeTracks(duet, L.parseLrc('[00:01.00]first\n[00:01.00]second'), null);
    assert.equal(duet[0].translation, 'first');
    assert.equal(duet[1].translation, 'second');
});

test('parseQrc: tag-before-text variant', () => {
    const lines = L.parseQrc('[1000,2000](1000,500)你(1500,500)好\n[4000,1000]第二行(4000,1000)');
    assert.equal(lines[0].text, '你好');
    assert.deepEqual(lines[0].words[1], { time: 1500, text: '好', duration: 500 });
    assert.equal(lines[1].text, '第二行');
});

test('parseLrc: double-bracket and fraction-less heads, exact dupes collapse', () => {
    const lines = L.parseLrc('[[00:01.50]]第一行\n[00:03]第二行\n[00:03.00]第二行');
    assert.equal(lines.length, 2);
    assert.equal(lines[0].time, 1500);
    assert.equal(lines[1].time, 3000);
});

test('parseKrc: unpadded language base64 and string rows', () => {
    const language = Buffer.from(
        JSON.stringify({ content: [{ type: 1, lyricContent: ['hello', '//'] }] })
    ).toString('base64').replace(/=+$/, '');
    const lines = L.parseKrc(
        `[language:${language}]\n[1000,1000]<0,1000>你好\n[3000,1000]<0,1000>再見`
    );
    assert.equal(lines[0].translation, 'hello');
    assert.equal(lines[1].translation, undefined);
});

test('awlrc container + track: verbatim-ms fraction, cursor repair, rlrc drop', () => {
    const b64 = t => Buffer.from(t, 'utf8').toString('base64');
    const awlrc = '[00:01.97]<0,500>你<400,0>好<900,500>嗎';
    const text =
        '[00:01.97]body view\n' +
        `[awlrc:awlrc:${b64(awlrc)},tlrc:${b64('[00:01.97]hello')},` +
        `rlrc:${b64('[00:01.97]丝跑哈几吗')}]`;
    const container = L.extractAwlrcContainer(text);
    assert.equal(container.rlrc, undefined, 'Han transliteration rlrc dropped');
    const lines = L.parseLrc(text);
    assert.equal(lines.length, 1);
    assert.equal(lines[0].time, 1097, '[00:01.97] is 1s97ms, not 1s970ms');
    assert.equal(lines[0].text, '你好嗎');
    assert.equal(lines[0].translation, 'hello');
    assert.ok(lines[0].words[1].time >= lines[0].words[0].time + 500);
    assert.ok(lines[0].words[1].duration >= 1);
});

test('parseVtt: cues, entities, NOTE blocks skipped', () => {
    const lines = L.parseVtt(
        'WEBVTT\n\nNOTE comment\n\n00:01.000 --> 00:02.000\nhello &amp; bye\n\n' +
            '00:03.500 --> 00:04.000\nsecond <b>line</b>'
    );
    assert.deepEqual(lines, [
        { time: 1000, text: 'hello & bye' },
        { time: 3500, text: 'second line' }
    ]);
});

test('parseTtml: nested bg/ruby skipped, key-aligned translation, syllable merge', () => {
    const ttml =
        '<tt xmlns:ttm="http://www.w3.org/ns/ttml#metadata" ' +
        'xmlns:itunes="http://music.apple.com/lyric-ttml-internal"><body>' +
        '<div><p begin="00:01.000" itunes:key="L1">' +
        '<span begin="00:01.000" end="00:01.300">hel</span>' +
        '<span begin="00:01.300" end="00:01.600">lo </span>' +
        '<span begin="00:01.600" end="00:02.000">world</span>' +
        '<span ttm:role="x-bg"><span begin="00:01.000" end="00:02.000">(ooh)</span></span>' +
        '<span ttm:role="x-ruby"><span>ルビ</span></span></p>' +
        '<p begin="00:04.000" itunes:key="L2">second</p></div>' +
        '<div ttm:role="x-translation">' +
        '<p begin="00:01.000" itunes:key="L1">你好世界</p>' +
        '<p begin="00:04.000" itunes:key="L2">第二行</p></div>' +
        '</body></tt>';
    const lines = L.parseTtml(ttml);
    assert.equal(lines.length, 2);
    assert.equal(lines[0].text, 'hello world');
    assert.deepEqual(lines[0].words.map(w => w.text), ['hello ', 'world']);
    assert.equal(lines[0].translation, '你好世界');
    assert.equal(lines[1].translation, '第二行');
});

test('NetEase payload: ytlrc/yromalrc win with YRC, pureMusic flags', () => {
    const payload = providers.extractNeteasePayload({
        lrc: { lyric: '[00:01.00]main' },
        yrc: { lyric: '[1000,1000](1000,1000,0)main' },
        ytlrc: { lyric: '[00:01.00]yrc-trans' },
        tlyric: { lyric: '[00:01.00]line-trans' },
        yromalrc: { lyric: '[00:01.00]yrc-roma' },
        romalrc: { lyric: '[00:01.00]line-roma' }
    });
    assert.equal(payload.transLrc, '[00:01.00]yrc-trans');
    assert.equal(payload.romanizationLrc, '[00:01.00]yrc-roma');
    assert.equal(payload.isPureMusic, false);
    assert.equal(
        providers.extractNeteasePayload({ lrc: { lyric: 'x', pureMusic: true } }).isPureMusic,
        true
    );
    assert.equal(
        providers.extractNeteasePayload({
            lrc: { lyric: '[00:00.00]纯音乐，请欣赏' }
        }).isPureMusic,
        true
    );
});

test('QQ lite song normalization', () => {
    const song = providers.normalizeQqLiteSong({
        mid: 'abc123',
        id: 456,
        title: '晴天',
        singer: [{ name: '周杰伦' }],
        album: { name: '叶惠美' },
        interval: 269
    });
    assert.deepEqual(song, {
        id: 'abc123',
        songId: 456,
        title: '晴天',
        artist: '周杰伦',
        album: '叶惠美',
        durationSec: 269
    });
    assert.equal(providers.normalizeQqLiteSong({ title: 'no mid' }), null);
});

test('AMLL: structured query chain, platform-id dedupe, duration fit', () => {
    assert.deepEqual(L.buildAmllSearchQueries('Idol (TV Size)', 'YOASOBI, someone'), [
        { musicName: 'Idol (TV Size)', artistName: 'YOASOBI' },
        { musicName: 'Idol', artistName: 'YOASOBI' },
        { musicName: 'Idol' }
    ]);
    const items = [
        { id: 1, _ncmIds: ['10'], _qqIds: [] },
        { id: 2, _ncmIds: ['10'], _qqIds: ['q1'] },
        { id: 3, _ncmIds: [], _qqIds: [] }
    ];
    assert.deepEqual(providers.dedupeAmllItems(items).map(i => i.id), [1, 3]);

    const lines = [{ time: 0, text: 'a' }, { time: 170000, text: 'b' }];
    assert.equal(providers.amllLyricsFitDuration(lines, 180), true);
    assert.equal(providers.amllLyricsFitDuration(lines, 90), false, 'ends way past');
    assert.equal(providers.amllLyricsFitDuration(lines, 400), false, 'ends before 60%');
    assert.equal(providers.amllLyricsFitDuration(lines, undefined), true);
});

test('early return: a different cut is never excellent', () => {
    const result = {
        lyrics: Array.from({ length: 6 }, (_, i) => ({
            time: i * 1000,
            text: `line ${i}`,
            words: [{ time: i * 1000, text: 'w', duration: 100 }]
        })),
        matchedTitle: 'Hello (Live)',
        matchedArtist: 'Adele',
        durationSec: 295
    };
    const query = { title: 'Hello', artist: 'Adele', durationSec: 295 };
    assert.equal(L._isExcellentMatch(result, query), false);
    assert.equal(
        L._isExcellentMatch({ ...result, matchedTitle: 'Hello' }, query),
        true
    );
});
