'use strict';
/**
 * Offline tests for the LDDC lyrics port (wave 2).
 * LDDC source: chenmozhijin/LDDC @ 84631e8 (GPL-3.0-only);
 * see docs/lyrics-lddc-port.md for the comparison table.
 */
const test = require('node:test');
const assert = require('node:assert/strict');

const L = require('../lyrics');
const parsers = require('../lyrics/parsers');
const providers = require('../lyrics/providers');
const util = require('../lyrics/util');

test('parseLrc: interleaved orig/translation tracks split and merge', () => {
    const lines = L.parseLrc(
        '[00:01.00]你好\n[00:01.00]hello\n' +
            '[00:03.00]再見\n[00:03.00]bye\n' +
            '[00:05.00]謝謝\n[00:05.00]thanks'
    );
    assert.equal(lines.length, 3);
    assert.deepEqual(
        lines.map(l => [l.text, l.translation]),
        [
            ['你好', 'hello'],
            ['再見', 'bye'],
            ['謝謝', 'thanks']
        ]
    );
});

test('parseLrc: occasional duet lines are not a translation track', () => {
    const lines = L.parseLrc(
        '[00:01.00]A\n[00:02.00]B\n[00:02.00]B harmony\n' +
            '[00:03.00]C\n[00:04.00]D\n[00:05.00]E\n[00:06.00]F'
    );
    assert.equal(lines.length, 7);
    assert.ok(lines.every(l => l.translation === undefined));
});

test('parseLrc: three interleaved tracks are roma/orig/translation', () => {
    const word = (t, a, b) => `[00:0${t}.00]<00:0${t}.00>${a}<00:0${t}.50>${b}`;
    const text = [1, 3, 5]
        .map(t =>
            [
                word(t, 'ni', 'hao'),
                word(t, '你', '好'),
                `[00:0${t}.00]hello ${t}`
            ].join('\n')
        )
        .join('\n');
    const lines = L.parseLrc(text);
    assert.equal(lines.length, 3);
    assert.equal(lines[0].text, '你好');
    assert.equal(lines[0].romanized, 'nihao');
    assert.equal(lines[0].translation, 'hello 1');
});

test('parseLrc: enhanced word tags auto-detected, trailing end tag', () => {
    const lines = L.parseLrc('[00:01.00]<00:01.00>你<00:01.50>好<00:02.20>');
    assert.equal(lines.length, 1);
    assert.deepEqual(
        lines[0].words.map(w => [w.time, w.text, w.duration]),
        [
            [1000, '你', 500],
            [1500, '好', 700]
        ]
    );
    // Inline bracket word tags; adjacent heads stay a repeated line.
    const inline = L.parseLrc('[00:01.00]你[00:01.40]好[00:01.80]');
    assert.deepEqual(inline[0].words.map(w => w.text), ['你', '好']);
    assert.equal(inline[0].words[1].duration, 400);
    const repeated = L.parseLrc('[00:01.00][00:31.00]chorus');
    assert.deepEqual(repeated.map(l => l.time), [1000, 31000]);
    assert.ok(repeated.every(l => !l.words));
});

test('judgeLyricsType: single-word lines are line-timed, not verbatim', () => {
    assert.equal(
        L.judgeLyricsType([{ time: 0, text: 'a', words: [{ time: 0, text: 'a' }] }]),
        'line'
    );
    assert.equal(
        L.judgeLyricsType([
            { time: 0, text: 'ab', words: [{ time: 0, text: 'a' }, { time: 1, text: 'b' }] }
        ]),
        'verbatim'
    );
    assert.equal(L.judgeLyricsType([{ text: 'a' }]), 'plain');
});

test('parseYrc/parseKrc: word content may contain bracket characters', () => {
    const yrc = L.parseYrc('[1000,2000](1000,500,0)(Yeah) (1500,500,0)go');
    assert.equal(yrc[0].text, '(Yeah) go');
    assert.equal(yrc[0].words.length, 2);
    const krc = L.parseKrc('[1000,2000]<0,500,0>I <3 you<500,500,0>!');
    assert.equal(krc[0].text, 'I <3 you!');
    assert.equal(krc[0].words.length, 2);
});

test('parseQrc: LyricContent with raw quotes, CR word chunks dropped', () => {
    const xml =
        '<?xml version="1.0"?><QrcInfos><LyricInfo><Lyric_1 LyricType="1" ' +
        'LyricContent="[1000,1000]say "hi"(1000,1000)\n[3000,1000]\r(3000,1000)"/>' +
        '</LyricInfo></QrcInfos>';
    const lines = L.parseQrc(xml);
    assert.equal(lines[0].text, 'say "hi"');
    assert.equal(lines.length, 2);
});

test('parseKrc: language alignment in file order, roma skips empty lines', () => {
    const language = Buffer.from(
        JSON.stringify({
            content: [
                { type: 0, lyricContent: [['ni', 'hao'], ['zai', 'jian']] },
                { type: 1, lyricContent: [['hello'], [''], ['bye']] }
            ]
        })
    ).toString('base64');
    const lines = L.parseKrc(
        `[language:${language}]\n` +
            '[1000,1000]<0,500,0>你<500,500,0>好\n' +
            '[2000,1000]\n' +
            '[3000,1000]<0,500,0>再<500,500,0>見'
    );
    const byText = Object.fromEntries(lines.map(l => [l.text, l]));
    assert.equal(byText['你好'].romanized, 'nihao');
    assert.equal(byText['你好'].translation, 'hello');
    assert.equal(byText['再見'].romanized, 'zaijian');
    assert.equal(byText['再見'].translation, 'bye');
});

test('mergeTracks: untimed and systematically shifted tracks pair by index', () => {
    const untimed = L.parseLrc('[00:01.00]A\n[00:03.00]B');
    L.mergeTracks(untimed, [{ text: 'ta' }, { text: 'tb' }], null);
    assert.deepEqual(untimed.map(l => l.translation), ['ta', 'tb']);

    const shifted = L.parseLrc('[00:01.00]A\n[00:03.00]B\n[00:05.00]C');
    L.mergeTracks(
        shifted,
        L.parseLrc('[00:04.00]ta\n[00:06.00]tb\n[00:08.00]tc'),
        null
    );
    assert.deepEqual(shifted.map(l => l.translation), ['ta', 'tb', 'tc']);
});

test('mergeTracksByReference: translation timed to line track lands on YRC lines', () => {
    const lines = [
        { time: 5000, text: '你好世界' },
        { time: 9000, text: '再見（朋友）' }
    ];
    const reference = L.parseLrc('[00:01.00]你好世界\n[00:03.00]再見');
    const trans = L.parseLrc('[00:01.10]hello\n[00:03.10]bye');
    L.mergeTracksByReference(lines, trans, null, reference);
    assert.deepEqual(lines.map(l => l.translation), ['hello', 'bye']);
    assert.equal(L.isSameLineText('再見（朋友）', '再 見'), true);
    assert.equal(L.isSameLineText('你好', '再見'), false);
});

test('title tags: mixed/edited, anime/TV-size, solo/full-size cuts', () => {
    assert.equal(L.isSameTitleVersion('Song (TV Size)', 'Song (Anime Ver.)'), true);
    assert.equal(L.isSameTitleVersion('Song (Mixed)', 'Song (Mix)'), true);
    assert.equal(L.isSameTitleVersion('Song (Edited)', 'Song (Edit)'), true);
    assert.equal(L.isSameTitleVersion('Song', 'Song (Full Size)'), false);
    assert.equal(
        L.isSameTitleVersion('Song (TV Size)', 'Song (Full Size)'),
        false
    );
    assert.equal(L.isSameTitleVersion('Song', 'Song (Solo Ver.)'), false);
    assert.equal(L.isSameTitleVersion('Solo', 'Solo'), true);
});

test('artist handling: ・/backslash separators, single-char spaced names', () => {
    assert.deepEqual(util.splitArtists('A・B\\C'), ['A', 'B', 'C']);
    assert.equal(L.artistSimilarity('林 俊', '林俊'), 1);
    assert.equal(L.artistSimilarity('周 杰 伦', '周杰伦'), 1);
    assert.ok(L.artistSimilarity('角色名(CV:歌手名)', '歌手名') >= 0.7);
});

test('scoreMatch: exact subtitle alias counts, instrumental flag penalized', () => {
    const q = { title: 'Hello', artist: 'Adele', durationSec: 100 };
    const alias = L.scoreMatch(q, {
        title: '你好',
        artist: 'Adele',
        durationSec: 100,
        aliases: ['Hello']
    });
    const descriptive = L.scoreMatch(q, {
        title: '你好',
        artist: 'Adele',
        durationSec: 100,
        aliases: ['电视剧主题曲']
    });
    assert.ok(alias > descriptive + 20);
    const sung = L.scoreMatch(q, { title: 'Hello', artist: 'Adele', durationSec: 100 });
    const backing = L.scoreMatch(q, {
        title: 'Hello',
        artist: 'Adele',
        durationSec: 100,
        instrumental: true
    });
    assert.equal(sung - backing, 35);
});

test('QQ lite normalization: subtitle alias and instrumental language', () => {
    const song = providers.normalizeQqLiteSong({
        mid: 'abc123',
        id: 456,
        title: '晴天',
        subtitle: 'Sunny Day',
        language: 9,
        singer: [{ name: '周杰伦' }],
        album: { name: '叶惠美' },
        interval: 269
    });
    assert.deepEqual(song.aliases, ['Sunny Day']);
    assert.equal(song.instrumental, true);
});

test('rankedCandidates: Kugou server score only breaks exact ties', () => {
    const q = { title: 'Hello', artist: 'Adele', durationSec: 100 };
    const ranked = providers.rankedCandidates(q, [
        { title: 'Hello', artist: 'Adele', durationSec: 100, serverScore: 10 },
        { title: 'Hello', artist: 'Adele', durationSec: 100, serverScore: 90 },
        { title: 'Hello Live', artist: 'Adele', durationSec: 100, serverScore: 999 }
    ]);
    assert.equal(ranked[0].serverScore, 90);
    assert.equal(ranked[2].title, 'Hello Live');
});

test('parsers: LDDC helpers exported', () => {
    assert.equal(typeof parsers.mergeTracksByReference, 'function');
    assert.equal(typeof parsers.judgeLyricsType, 'function');
    assert.equal(parsers.hasEnhancedWordTags('[00:01.00]<00:01.00>a'), true);
    assert.equal(parsers.hasEnhancedWordTags('[00:01.00][00:31.00]a'), false);
});
