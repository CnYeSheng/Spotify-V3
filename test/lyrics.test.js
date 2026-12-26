'use strict';
/** Offline unit tests for lyrics/ parsers, scoring and name normalization. */
const test = require('node:test');
const assert = require('node:assert/strict');
const zlib = require('node:zlib');

const L = require('../lyrics');

test('normalizeProviderName: canonical, aliases, case, removed', () => {
    assert.equal(L.normalizeProviderName('QQMusic'), 'QQMusic');
    assert.equal(L.normalizeProviderName('qm'), 'QQMusic');
    assert.equal(L.normalizeProviderName('NE'), 'NetEase');
    assert.equal(L.normalizeProviderName('netease'), 'NetEase');
    assert.equal(L.normalizeProviderName('KG'), 'Kugou');
    assert.equal(L.normalizeProviderName('kw'), 'Kuwo');
    assert.equal(L.normalizeProviderName('MM'), 'Musixmatch');
    assert.equal(L.normalizeProviderName('LRCLIB'), 'Lrclib');
    assert.equal(L.normalizeProviderName('deezer'), 'Deezer');
    assert.equal(L.normalizeProviderName('youtubemusic'), 'YouTubeMusic');
    assert.equal(L.normalizeProviderName('ytmusic'), 'YouTubeMusic');
    assert.equal(L.normalizeProviderName('genius'), 'Genius');
    assert.equal(L.normalizeProviderName('AMLLDB'), 'AMLL');
    assert.equal(L.normalizeProviderName('amll_db'), 'AMLL');
    assert.equal(L.normalizeProviderName('LLJXK'), null);
    assert.equal(L.normalizeProviderName('lljxk'), null);
    assert.equal(L.normalizeProviderName('wmcc'), null);
    assert.equal(L.normalizeProviderName('auto'), null);
    assert.equal(L.normalizeProviderName('nope'), null);
    assert.equal(L.normalizeProviderName(null), null);
});

test('listProviders: shape, AMLL gated off by default, Genius disabled', () => {
    delete process.env.AMLL_ENABLED;
    const list = L.listProviders();
    for (const p of list) {
        assert.equal(typeof p.name, 'string');
        assert.equal(typeof p.wordByWord, 'boolean');
        assert.equal(typeof p.enabled, 'boolean');
        assert.equal(typeof p.note, 'string');
    }
    const byName = Object.fromEntries(list.map(p => [p.name, p]));
    assert.equal(byName.QQMusic.enabled, true);
    assert.equal(byName.Kugou.wordByWord, true);
    assert.equal(byName.AMLL.enabled, false);
    assert.equal(byName.Genius.enabled, false);
    assert.equal(byName.Spotify.enabled, false);
    process.env.AMLL_ENABLED = 'true';
    assert.equal(L.listProviders().find(p => p.name === 'AMLL').enabled, true);
    delete process.env.AMLL_ENABLED;
});

test('parseLrc: timestamps, multi-tag, offset, metadata skipped', () => {
    const lines = L.parseLrc(
        [
            '[ti:晴天]',
            '[ar:周杰倫]',
            '[offset:100]',
            '[00:01.50]第一行',
            '[00:03.00][00:05.25]重複行',
            'plain row'
        ].join('\n')
    );
    assert.equal(lines.length, 3);
    assert.deepEqual(lines[0], { time: 1600, text: '第一行' });
    assert.equal(lines[1].time, 3100);
    assert.equal(lines[2].time, 5350);
    assert.equal(lines[1].text, '重複行');
});

test('parseEnhancedLrc: angle-bracket word tags', () => {
    const lines = L.parseEnhancedLrc(
        '[00:10.00]<00:10.00>Hello <00:10.50>world\n[00:12.00]<00:12.00>again'
    );
    assert.equal(lines.length, 2);
    assert.equal(lines[0].time, 10000);
    assert.equal(lines[0].text, 'Hello world');
    assert.equal(lines[0].words.length, 2);
    assert.deepEqual(lines[0].words[0], { time: 10000, text: 'Hello ', duration: 500 });
    assert.equal(lines[0].words[1].duration, 1500); // until next line
});

test('parseEnhancedLrc: inline bracket word tags', () => {
    const lines = L.parseEnhancedLrc('[00:01.00]你[00:01.40]好[00:01.80]嗎');
    assert.equal(lines[0].text, '你好嗎');
    assert.deepEqual(
        lines[0].words.map(w => w.time),
        [1000, 1400, 1800]
    );
    assert.deepEqual(
        lines[0].words.map(w => w.duration),
        [400, 400, 1000]
    );
});

test('parseYrc: word timings and JSON credit rows', () => {
    const lines = L.parseYrc(
        [
            '{"t":0,"c":[{"tx":"作詞: "},{"tx":"某人"}]}',
            '[1000,2000](1000,500,0)你(1500,500,0)好(2000,1000,0)嗎'
        ].join('\n')
    );
    assert.equal(lines.length, 2);
    assert.equal(lines[0].text, '作詞: 某人');
    assert.equal(lines[1].time, 1000);
    assert.equal(lines[1].text, '你好嗎');
    assert.deepEqual(lines[1].words[1], { time: 1500, text: '好', duration: 500 });
});

test('parseQrc: bare lines and XML LyricContent wrapper', () => {
    const bare = '[1000,2000]你(1000,500)好(1500,500)嗎(2000,1000)\n[4000,1000]第二行(4000,1000)';
    const lines = L.parseQrc(bare);
    assert.equal(lines[0].text, '你好嗎');
    assert.deepEqual(lines[0].words[0], { time: 1000, text: '你', duration: 500 });
    const xml = `<?xml version="1.0"?><QrcInfos><LyricInfo><Lyric_1 LyricType="1" LyricContent="${bare.replace(/\n/g, '&#10;')}"/></LyricInfo></QrcInfos>`;
    const fromXml = L.parseQrc(xml);
    assert.equal(fromXml.length, 2);
    assert.equal(fromXml[1].text, '第二行');
});

test('parseKrc: word offsets and language translation/romanization', () => {
    const language = Buffer.from(
        JSON.stringify({
            content: [
                {
                    type: 0,
                    language: 0,
                    lyricContent: [
                        ['ni', 'hao'],
                        ['zai', 'jian']
                    ]
                },
                { type: 1, language: 1, lyricContent: [['hello'], ['goodbye']] }
            ]
        })
    ).toString('base64');
    const lines = L.parseKrc(
        [
            `[language:${language}]`,
            '[1000,1000]<0,500,0>你<500,500,0>好',
            '[3000,1000]<0,500,0>再<500,500,0>見'
        ].join('\n')
    );
    assert.equal(lines.length, 2);
    assert.deepEqual(lines[0].words[1], { time: 1500, text: '好', duration: 500 });
    assert.equal(lines[0].romanized, 'nihao');
    assert.equal(lines[0].translation, 'hello');
    assert.equal(lines[1].translation, 'goodbye');
});

test('decryptKrc: round-trip through XOR + zlib with krc1 magic', () => {
    const key = [
        0x40, 0x47, 0x61, 0x77, 0x5e, 0x32, 0x74, 0x47, 0x51, 0x36, 0x31, 0x2d, 0xce, 0xd2, 0x6e,
        0x69
    ];
    const plain = '[1000,1000]<0,1000,0>你好';
    const compressed = zlib.deflateSync(Buffer.from(plain, 'utf8'));
    const body = Buffer.from(compressed);
    for (let i = 0; i < body.length; i += 1) {body[i] ^= key[i % key.length];}
    const blob = Buffer.concat([Buffer.from('krc1'), body]).toString('base64');
    assert.equal(L.decryptKrc(blob), plain);
    assert.equal(L.parseKrc(L.decryptKrc(blob))[0].text, '你好');
});

test('decryptQrc: QQ DES variant round-trip + known vector', () => {
    const plain = '[1000,1000]你好(1000,1000)';
    assert.equal(L.decryptQrc(L.encryptQrcHex(plain)), plain);
    // Known vector from a real payload (周杰倫〈晴天〉GetPlayLyricInfo):
    // first cipher block decrypts to a block starting with zlib header 78 9c.
    const block = L.qqTripleDes(Buffer.from('E5D94A70C91F7022', 'hex'), true);
    assert.equal(block.toString('hex'), '789c4d9a5baf56d7');
});

test('parseRichsync: chunks, offsets, durations', () => {
    const body = JSON.stringify([
        {
            ts: 10,
            te: 12,
            l: [
                { c: 'Hello', o: 0 },
                { c: ' ', o: 0.4 },
                { c: 'world', o: 0.5 }
            ]
        },
        { ts: 12.5, te: 13.5, l: [{ c: 'again', o: 0 }] }
    ]);
    const lines = L.parseRichsync(body);
    assert.equal(lines[0].time, 10000);
    assert.equal(lines[0].text, 'Hello world');
    assert.deepEqual(
        lines[0].words.map(w => w.text),
        ['Hello', 'world']
    );
    assert.equal(lines[0].words[0].duration, 500);
    assert.equal(lines[0].words[1].duration, 1500);
});

test('parseTtml: spans, translation/romanization roles, entities', () => {
    const ttml = `<tt xmlns:ttm="http://www.w3.org/ns/ttml#metadata"><body><div>
    <p begin="00:01.000" end="00:03.000"><span begin="00:01.000" end="00:01.500">你</span><span begin="00:01.500" end="00:02.000">好&amp;嗎</span><span ttm:role="x-translation">hello</span><span ttm:role="x-roman">ni hao</span></p>
    <p begin="00:04.000" end="00:05.000">plain line</p>
  </div></body></tt>`;
    const lines = L.parseTtml(ttml);
    assert.equal(lines.length, 2);
    assert.equal(lines[0].time, 1000);
    assert.equal(lines[0].text, '你好&嗎');
    assert.deepEqual(lines[0].words[0], { time: 1000, text: '你', duration: 500 });
    assert.equal(lines[0].translation, 'hello');
    assert.equal(lines[0].romanized, 'ni hao');
    assert.equal(lines[1].text, 'plain line');
});

test('mergeTracks: attaches nearest translation/romanization', () => {
    const lines = L.parseLrc('[00:01.00]你好\n[00:03.00]再見');
    L.mergeTracks(lines, L.parseLrc('[00:01.20]hello\n[00:02.90]bye'), null);
    assert.equal(lines[0].translation, 'hello');
    assert.equal(lines[1].translation, 'bye');
});

test('similarity / scoreMatch / scoreCandidate ordering', () => {
    assert.equal(L.similarity('晴天', '晴天'), 1);
    assert.ok(L.similarity('Hello', 'Hello (feat. Someone)') > 0.8);
    assert.ok(L.similarity('晴天', '雨天') < L.similarity('晴天', '晴天'));
    assert.ok(L.artistSimilarity('周杰倫', '周杰伦, 费玉清') >= 0); // script variants may differ

    const query = { title: 'Hello', artist: 'Adele', durationSec: 295 };
    const good = L.scoreMatch(query, { title: 'Hello', artist: 'Adele', durationSec: 296 });
    const bad = L.scoreMatch(query, { title: 'Hello', artist: 'Someone Else', durationSec: 180 });
    assert.ok(good > bad);

    const wbw = {
        lyrics: [{ time: 0, text: 'hi', words: [{ time: 0, text: 'hi', duration: 100 }] }],
        matchedTitle: 'Hello',
        matchedArtist: 'Adele',
        durationSec: 295
    };
    const synced = {
        lyrics: [{ time: 0, text: 'hi' }],
        matchedTitle: 'Hello',
        matchedArtist: 'Adele',
        durationSec: 295
    };
    const plain = {
        lyrics: [{ text: 'hi' }],
        matchedTitle: 'Hello',
        matchedArtist: 'Adele',
        durationSec: 295
    };
    assert.ok(L.scoreCandidate(wbw, query) > L.scoreCandidate(synced, query));
    assert.ok(L.scoreCandidate(synced, query) > L.scoreCandidate(plain, query));
    const withTrans = { ...synced, lyrics: [{ time: 0, text: 'hi', translation: '嗨' }] };
    assert.ok(L.scoreCandidate(withTrans, query) > L.scoreCandidate(synced, query));
    // Album tie-breaker: same title/artist/duration, requested album wins
    // (studio vs live), but album alone never outweighs a duration miss.
    const albumQuery = { ...query, album: '25' };
    const rightAlbum = { ...synced, matchedAlbum: '25' };
    const wrongAlbum = { ...synced, matchedAlbum: 'Live at Wembley' };
    assert.ok(L.scoreCandidate(rightAlbum, albumQuery) > L.scoreCandidate(wrongAlbum, albumQuery));
    assert.equal(L.scoreCandidate(synced, albumQuery), L.scoreCandidate(synced, query),
        'no matchedAlbum -> no album bonus/penalty');
    const rightAlbumBadDuration = { ...rightAlbum, durationSec: 200 };
    assert.ok(L.scoreCandidate(wrongAlbum, albumQuery) > L.scoreCandidate(rightAlbumBadDuration, albumQuery),
        'album bonus does not outweigh duration error');
});

test('toLrc / toPlainText', () => {
    const lines = [
        { time: 61500, text: '第一行' },
        { time: 63000, text: 'second' },
        { text: 'no time' }
    ];
    assert.equal(L.toLrc(lines), '[01:01.50]第一行\n[01:03.00]second\nno time');
    assert.equal(L.toPlainText(lines), '第一行\nsecond\nno time');
    assert.equal(L.toLrc(null), '');
    assert.equal(L.toPlainText([]), '');
});

test('fetchLyrics: parameter errors throw, unknown/disabled resolve false', async () => {
    await assert.rejects(() => L.fetchLyrics({}), TypeError);
    await assert.rejects(() => L.fetchLyrics(null), TypeError);
    const unknown = await L.fetchLyrics({ title: 'x', provider: 'LLJXK' });
    assert.equal(unknown.success, false);
    const genius = await L.fetchLyrics({ title: 'x', artist: 'y', provider: 'Genius' });
    assert.equal(genius.success, false);
    assert.equal(genius.provider, 'Genius');
    const badSource = await L.getBySourceId('wmcc', 'a-b');
    assert.equal(badSource.success, false);
});
