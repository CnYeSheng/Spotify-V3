'use strict';
/** Offline mock-provider tests for auto-mode early return + timeout caps. */
const test = require('node:test');
const assert = require('node:assert/strict');

const L = require('../lyrics');

const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
const QUERY = { title: 'Hello', artist: 'Adele', durationSec: 295, wbw: true, timeoutMs: 12000 };

function makeResult(provider, kind, overrides) {
    const lyrics = Array.from({ length: 10 }, (_, i) => {
        if (kind === 'wbw') {
            return {
                time: i * 1000,
                text: `line ${i}`,
                words: [{ time: i * 1000, text: `line ${i}`, duration: 500 }]
            };
        }
        if (kind === 'synced') {
            return { time: i * 1000, text: `line ${i}` };
        }
        return { text: `line ${i}` };
    });
    return {
        success: true,
        lyrics,
        type: kind === 'plain' ? 'plain' : 'synced',
        provider,
        matchedTitle: 'Hello',
        matchedArtist: 'Adele',
        durationSec: 295,
        ...(overrides || {})
    };
}

function mockDef(name, options) {
    const opts = options || {};
    return {
        name,
        wordByWord: !!opts.wordByWord,
        plainOnly: !!opts.plainOnly,
        timeoutCapMs: opts.timeoutCapMs,
        fetch: async () => {
            await delay(opts.delayMs || 0);
            if (opts.error) {
                throw opts.error;
            }
            return opts.result;
        }
    };
}

async function timed(promise) {
    const started = Date.now();
    const value = await promise;
    return { value, elapsedMs: Date.now() - started };
}

test('early return: excellent word-by-word does not wait for slow sources', async () => {
    const defs = [
        mockDef('FastWbw', {
            wordByWord: true,
            delayMs: 10,
            result: makeResult('FastWbw', 'wbw')
        }),
        mockDef('SlowPlain', {
            plainOnly: true,
            delayMs: 600,
            result: makeResult('SlowPlain', 'plain')
        }),
        mockDef('SlowSynced', { delayMs: 600, result: makeResult('SlowSynced', 'synced') })
    ];
    const { value, elapsedMs } = await timed(
        L._collectResults(QUERY, defs, { earlyReturn: true })
    );
    assert.equal(value[0].provider, 'FastWbw');
    assert.equal(value[0].success, true);
    assert.equal(value[0].type, 'synced');
    assert.ok(Array.isArray(value[0].lyrics));
    assert.ok(elapsedMs < 350, `expected early return, took ${elapsedMs}ms`);
});

test('early return: synced in hand, only plain-text source pending', async () => {
    const defs = [
        mockDef('FastSynced', { delayMs: 10, result: makeResult('FastSynced', 'synced') }),
        mockDef('SlowYouTubeMusic', {
            plainOnly: true,
            delayMs: 600,
            result: makeResult('SlowYouTubeMusic', 'plain')
        })
    ];
    const { value, elapsedMs } = await timed(
        L._collectResults(QUERY, defs, { earlyReturn: true })
    );
    assert.equal(value[0].provider, 'FastSynced');
    assert.ok(elapsedMs < 350, `plain source dragged result: ${elapsedMs}ms`);
});

test('grace window: excellent synced returns after grace if wbw is slow', async () => {
    const defs = [
        mockDef('FastSynced', { delayMs: 10, result: makeResult('FastSynced', 'synced') }),
        mockDef('SlowWbw', {
            wordByWord: true,
            delayMs: 600,
            result: makeResult('SlowWbw', 'wbw')
        })
    ];
    const { value, elapsedMs } = await timed(
        L._collectResults(QUERY, defs, { earlyReturn: true, syncedGraceMs: 60 })
    );
    assert.equal(value[0].provider, 'FastSynced');
    assert.ok(elapsedMs < 400, `grace window not honored: ${elapsedMs}ms`);
});

test('grace window: wbw arriving within grace still wins over synced', async () => {
    const defs = [
        mockDef('FastSynced', { delayMs: 10, result: makeResult('FastSynced', 'synced') }),
        mockDef('SoonWbw', {
            wordByWord: true,
            delayMs: 40,
            result: makeResult('SoonWbw', 'wbw')
        })
    ];
    const { value } = await timed(
        L._collectResults(QUERY, defs, { earlyReturn: true, syncedGraceMs: 500 })
    );
    assert.equal(value[0].provider, 'SoonWbw');
});

test('quality preserved: non-excellent fast wbw does not preempt better slow wbw', async () => {
    const defs = [
        mockDef('WrongSongWbw', {
            wordByWord: true,
            delayMs: 10,
            result: makeResult('WrongSongWbw', 'wbw', {
                matchedTitle: 'Completely Different',
                matchedArtist: 'Someone Else',
                durationSec: 180
            })
        }),
        mockDef('RightSongWbw', {
            wordByWord: true,
            delayMs: 150,
            result: makeResult('RightSongWbw', 'wbw')
        })
    ];
    const { value, elapsedMs } = await timed(
        L._collectResults(QUERY, defs, { earlyReturn: true, syncedGraceMs: 30 })
    );
    assert.equal(value[0].provider, 'RightSongWbw');
    assert.ok(elapsedMs >= 140, `returned too early: ${elapsedMs}ms`);
});

test('timeout cap: slow provider is cut off, fast plain result returned', async () => {
    const defs = [
        mockDef('SlowWbw', {
            wordByWord: true,
            timeoutCapMs: 80,
            delayMs: 600,
            result: makeResult('SlowWbw', 'wbw')
        }),
        mockDef('FastPlain', {
            plainOnly: true,
            delayMs: 10,
            result: makeResult('FastPlain', 'plain')
        })
    ];
    const { value, elapsedMs } = await timed(
        L._collectResults(QUERY, defs, { earlyReturn: true, plainGraceMs: 5000 })
    );
    assert.equal(value[0].provider, 'FastPlain');
    assert.ok(elapsedMs < 400, `timeout cap not applied: ${elapsedMs}ms`);
});

test('timeout cap: all failing providers resolve with errors, no hang', async () => {
    const defs = [
        mockDef('SlowWbw', {
            wordByWord: true,
            timeoutCapMs: 80,
            delayMs: 600,
            result: makeResult('SlowWbw', 'wbw')
        }),
        mockDef('Broken', { delayMs: 10, error: new Error('boom') })
    ];
    const { value, elapsedMs } = await timed(
        L._collectResults(QUERY, defs, { earlyReturn: true })
    );
    assert.equal(value.length, 0);
    assert.equal(value.errors.length, 2);
    assert.ok(value.errors.some(e => /timed out/.test(e.error)));
    assert.ok(elapsedMs < 400, `took ${elapsedMs}ms`);
});

test('searchAll semantics: without earlyReturn every provider is awaited', async () => {
    const defs = [
        mockDef('FastWbw', {
            wordByWord: true,
            delayMs: 10,
            result: makeResult('FastWbw', 'wbw')
        }),
        mockDef('SlowPlain', {
            plainOnly: true,
            delayMs: 200,
            result: makeResult('SlowPlain', 'plain')
        })
    ];
    const { value, elapsedMs } = await timed(
        L._collectResults(QUERY, defs, { earlyReturn: false })
    );
    assert.equal(value.length, 2);
    assert.equal(value[0].provider, 'FastWbw');
    assert.ok(elapsedMs >= 190, `did not wait for all: ${elapsedMs}ms`);
});

test('isExcellentMatch thresholds', () => {
    assert.equal(L._isExcellentMatch(makeResult('X', 'wbw'), QUERY), true);
    assert.equal(
        L._isExcellentMatch(makeResult('X', 'wbw', { durationSec: 301 }), QUERY),
        false,
        'duration off by >5s'
    );
    assert.equal(
        L._isExcellentMatch(makeResult('X', 'wbw', { matchedTitle: 'Other Song' }), QUERY),
        false
    );
    assert.equal(
        L._isExcellentMatch(
            makeResult('X', 'wbw', { lyrics: [{ time: 0, text: 'only', words: [] }] }),
            QUERY
        ),
        false,
        'too few lines'
    );
    const noDuration = makeResult('X', 'wbw');
    delete noDuration.durationSec;
    assert.equal(L._isExcellentMatch(noDuration, QUERY), true, 'perfect names, no duration');
});

test('providerTimeoutMs: cap applies in parallel mode, uncapped when explicit', () => {
    const def = { name: 'YouTubeMusic', timeoutCapMs: 3500 };
    assert.equal(L._providerTimeoutMs(def, QUERY), 3500);
    assert.equal(L._providerTimeoutMs(def, QUERY, { uncapped: true }), 12000);
    assert.equal(L._providerTimeoutMs({ name: 'X' }, QUERY), 12000);
    assert.equal(L._providerTimeoutMs(def, { timeoutMs: 1000 }), 1000);
});
