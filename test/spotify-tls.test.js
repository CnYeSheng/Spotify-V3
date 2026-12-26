'use strict';
/** Offline tests: TLS classification/opt-in, system-CA decision, refresh guard, YT parser handler. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');

const tls = require('../utils/spotifyTls');
const providers = require('../lyrics/providers');

test('isTlsCertificateError: codes, message, negatives', () => {
    const byCode = new Error('self-signed certificate in certificate chain');
    byCode.code = 'SELF_SIGNED_CERT_IN_CHAIN';
    assert.equal(tls.isTlsCertificateError(byCode), true);
    assert.equal(
        tls.isTlsCertificateError(new Error('self-signed certificate in certificate chain')),
        true
    );
    const expired = new Error('certificate has expired');
    expired.code = 'CERT_HAS_EXPIRED';
    assert.equal(tls.isTlsCertificateError(expired), true);
    assert.equal(tls.isTlsCertificateError(new Error('Request failed with status code 401')), false);
    assert.equal(tls.isTlsCertificateError(null), false);
});

test('describeTlsError: explains MITM/system CA and safe steps', () => {
    const text = tls.describeTlsError(new Error('self-signed certificate in certificate chain'));
    assert.match(text, /防毒/);
    assert.match(text, /--use-system-ca/);
    assert.match(text, /SPOTIFY_ALLOW_INSECURE_TLS/);
    assert.doesNotMatch(text, /NODE_TLS_REJECT_UNAUTHORIZED=0/);
});

test('createSpotifyHttpsAgent: secure by default, opt-in only', () => {
    assert.equal(tls.createSpotifyHttpsAgent({}), undefined);
    assert.equal(tls.createSpotifyHttpsAgent({ SPOTIFY_ALLOW_INSECURE_TLS: 'false' }), undefined);
    const agent = tls.createSpotifyHttpsAgent({ SPOTIFY_ALLOW_INSECURE_TLS: 'true' });
    assert.ok(agent);
    assert.equal(agent.options.rejectUnauthorized, false);
    assert.equal(tls.isInsecureTlsOptedIn({}), false);
});

test('systemCaDecision matrix', () => {
    const base = { execArgv: [], env: {}, flagSupported: true };
    assert.equal(tls.systemCaDecision({ ...base, platform: 'win32' }), 'reexec');
    assert.equal(tls.systemCaDecision({ ...base, platform: 'darwin' }), 'reexec');
    assert.equal(tls.systemCaDecision({ ...base, platform: 'linux' }), 'not-needed');
    assert.equal(
        tls.systemCaDecision({ ...base, platform: 'win32', flagSupported: false }),
        'unsupported'
    );
    assert.equal(
        tls.systemCaDecision({ ...base, platform: 'win32', execArgv: ['--use-system-ca'] }),
        'already'
    );
    assert.equal(
        tls.systemCaDecision({
            ...base,
            platform: 'win32',
            env: { NODE_OPTIONS: '--use-system-ca' }
        }),
        'already'
    );
    assert.equal(
        tls.systemCaDecision({
            ...base,
            platform: 'win32',
            env: { [tls.REEXEC_GUARD_ENV]: '1' }
        }),
        'already'
    );
    assert.equal(
        tls.systemCaDecision({
            ...base,
            platform: 'win32',
            env: { SPOTIFY_USE_SYSTEM_CA: 'false' }
        }),
        'disabled'
    );
});

test('maybeReexecWithSystemCa: spawns with flag on win32, no-op elsewhere', () => {
    let spawned = null;
    const fakeSpawn = (cmd, args, opts) => {
        spawned = { cmd, args, opts };
        return new EventEmitter();
    };
    const did = tls.maybeReexecWithSystemCa({
        platform: 'win32',
        execArgv: [],
        env: {},
        argv: ['--port', '3000'],
        script: 'server.js',
        probe: () => true,
        spawn: fakeSpawn
    });
    assert.equal(did, true);
    assert.ok(spawned.args.includes('--use-system-ca'));
    assert.ok(spawned.args.includes('server.js'));
    assert.equal(spawned.opts.env[tls.REEXEC_GUARD_ENV], '1');

    spawned = null;
    assert.equal(
        tls.maybeReexecWithSystemCa({
            platform: 'linux',
            execArgv: [],
            env: {},
            script: 'server.js',
            probe: () => true,
            spawn: fakeSpawn
        }),
        false
    );
    assert.equal(spawned, null, 'Linux must not re-exec');

    assert.equal(
        tls.maybeReexecWithSystemCa({
            platform: 'win32',
            execArgv: [],
            env: {},
            script: 'server.js',
            probe: () => false,
            spawn: fakeSpawn
        }),
        false,
        'unsupported Node falls back to in-process'
    );
    assert.equal(spawned, null);
});

test('RefreshGuard: backoff, log dedup, recovery, force', async () => {
    let now = 1000000;
    const guard = new tls.RefreshGuard({
        now: () => now,
        baseDelayMs: 5000,
        maxDelayMs: 300000,
        logWindowMs: 60000
    });
    let calls = 0;
    const failing = async () => {
        calls += 1;
        const err = new Error('self-signed certificate in certificate chain');
        err.code = 'SELF_SIGNED_CERT_IN_CHAIN';
        throw err;
    };
    const opts = {
        fingerprint: () => 'tls-certificate',
        minDelayForError: () => 30000
    };

    const first = await guard.run('s1', failing, opts);
    assert.equal(first.status, 'failed');
    assert.equal(first.shouldLog, true);
    assert.equal(first.retryAfterMs, 30000, 'TLS floor applies');

    const skipped = await guard.run('s1', failing, opts);
    assert.equal(skipped.status, 'skipped');
    assert.equal(calls, 1, 'backoff must not call fn');

    now += 30001;
    const second = await guard.run('s1', failing, opts);
    assert.equal(second.status, 'failed');
    assert.equal(second.failures, 2);
    assert.equal(second.shouldLog, false, 'same error inside log window is suppressed');

    now += 60001;
    const third = await guard.run('s1', failing, opts);
    assert.equal(third.shouldLog, true);
    assert.equal(third.suppressedLogs, 1, 'summary reports suppressed count');

    const forced = await guard.run('s1', async () => 'ok', { force: true });
    assert.equal(forced.status, 'ok');
    assert.equal(forced.recoveredFailures, 3);
    assert.equal(guard.retryAfterMs('s1'), 0);
});

test('RefreshGuard: concurrent calls join one in-flight attempt', async () => {
    const guard = new tls.RefreshGuard();
    let calls = 0;
    const fn = async () => {
        calls += 1;
        await new Promise(resolve => setTimeout(resolve, 30));
        return 'token';
    };
    const [a, b, c] = await Promise.all([
        guard.run('s1', fn),
        guard.run('s1', fn),
        guard.run('s1', fn)
    ]);
    assert.equal(calls, 1);
    assert.equal(a.status, 'ok');
    assert.equal(b.value, 'token');
    assert.equal(c.value, 'token');
});

test('createDedupLogger: once per window with suppressed count', () => {
    let now = 0;
    const lines = [];
    const log = tls.createDedupLogger({
        now: () => now,
        windowMs: 1000,
        log: msg => lines.push(msg)
    });
    assert.equal(log('tls', 'first'), true);
    assert.equal(log('tls', 'again'), false);
    assert.equal(log('tls', 'again'), false);
    now = 1001;
    assert.equal(log('tls', 'later'), true);
    assert.equal(lines.length, 2);
    assert.match(lines[1], /抑制 2 行/);
});

test('YT parser error handler: one line, deduped, summary after window', () => {
    let now = 0;
    const lines = [];
    const handler = providers.createYtParserErrorHandler({
        now: () => now,
        windowMs: 1000,
        log: msg => lines.push(msg)
    });
    const context = {
        error_type: 'typecheck',
        classname: 'Message',
        expected: ['SectionList', 'MusicQueue', 'RichGrid']
    };
    handler(context);
    handler(context);
    handler(context);
    assert.equal(lines.length, 1, 'repeats suppressed');
    assert.match(lines[0], /Message/);
    assert.match(lines[0], /SectionList \| MusicQueue \| RichGrid/);
    assert.doesNotMatch(lines[0], /\n\s+at /, 'no stack trace');

    now = 1001;
    handler(context);
    assert.equal(lines.length, 2);
    assert.match(lines[1], /抑制 2 次/);

    handler({ error_type: 'parse', classname: 'Other' });
    assert.equal(lines.length, 3, 'different signature logs separately');
});

test('isYtParsingError classification', () => {
    const parsing = new Error('Type mismatch, got Message expected SectionList');
    parsing.name = 'ParsingError';
    assert.equal(providers.isYtParsingError(parsing), true);
    assert.equal(providers.isYtParsingError(new Error('network timeout')), false);
    assert.equal(providers.isYtParsingError(null), false);
});
