'use strict';
/**
 * TLS support for outbound Spotify requests + token-refresh failure guard.
 *
 * Background (Windows): `self-signed certificate in certificate chain` on
 * token refresh almost always means a local HTTPS-inspecting proxy or
 * antivirus re-signs traffic with its own CA. That CA is installed in the
 * Windows certificate store (so browsers work), but Node by default only
 * trusts its bundled Mozilla CA list and ignores the OS store.
 *
 * Fix strategy, in order of preference:
 *   1. Re-exec with `--use-system-ca` on Windows/macOS when the running
 *      Node supports it, so Node also trusts the OS store. Verification
 *      stays fully on; we just widen the trust roots to the OS ones.
 *   2. Back off + de-duplicate logs when refresh keeps failing, instead
 *      of retrying (and logging) on every poll.
 *   3. Opt-in escape hatch `SPOTIFY_ALLOW_INSECURE_TLS=true` disables
 *      certificate verification for Spotify requests only. Default off;
 *      never set NODE_TLS_REJECT_UNAUTHORIZED=0 globally.
 */
const https = require('https');
const { spawn, spawnSync } = require('child_process');

const REEXEC_GUARD_ENV = '__SPOTIFY_SYSTEM_CA_REEXEC';

const TLS_ERROR_CODES = new Set([
    'SELF_SIGNED_CERT_IN_CHAIN',
    'DEPTH_ZERO_SELF_SIGNED_CERT',
    'UNABLE_TO_VERIFY_LEAF_SIGNATURE',
    'UNABLE_TO_GET_ISSUER_CERT',
    'UNABLE_TO_GET_ISSUER_CERT_LOCALLY',
    'CERT_HAS_EXPIRED',
    'CERT_NOT_YET_VALID',
    'ERR_TLS_CERT_ALTNAME_INVALID',
    'HOSTNAME_MISMATCH',
    'INVALID_CA',
    'CERT_UNTRUSTED',
    'CERT_REJECTED'
]);

function isTlsCertificateError(error) {
    if (!error) {
        return false;
    }
    const code = error.code || (error.cause && error.cause.code);
    if (code && TLS_ERROR_CODES.has(code)) {
        return true;
    }
    const message = String(error.message || error);
    return /self-signed certificate|unable to verify the first certificate|certificate (has expired|is not yet valid)|altname/i.test(
        message
    );
}

/** Human-readable explanation + steps, for a single (de-duplicated) log entry. */
function describeTlsError(error) {
    const detail = (error && (error.code || error.message)) || String(error);
    return [
        `❌ Spotify TLS 憑證驗證失敗（${detail}）。`,
        '   可能原因：防毒軟體的 HTTPS 掃描、公司/學校代理或 VPN 以自簽 CA 攔截連線；',
        '   該 CA 已裝進 Windows 系統憑證存放區（瀏覽器正常），但 Node 預設只信任內建 CA。',
        '   處理方式：',
        '   1) 用 `npm start`（或 `node server.js`）重啟——Windows/macOS 上會自動以',
        '      `--use-system-ca` 重新啟動，讓 Node 信任系統 CA（驗證不關閉）。',
        '      若 Node 版本太舊不支援該旗標，請升級 Node（建議 22 LTS 以上）。',
        '   2) 檢查防毒 HTTPS 掃描 / 代理設定，確認攔截是預期行為；不確定就先關閉該功能再試。',
        '   3) 最後手段（不建議）：在 .env 設 SPOTIFY_ALLOW_INSECURE_TLS=true 可略過 Spotify',
        '      連線的憑證驗證，但會失去防中間人攻擊保護，僅限本機除錯、用完移除。'
    ].join('\n');
}

/**
 * https.Agent for Spotify requests. Returns undefined (Node defaults,
 * full verification) unless the operator explicitly opted in to
 * insecure TLS for Spotify only.
 */
function createSpotifyHttpsAgent(env) {
    const source = env || process.env;
    if (String(source.SPOTIFY_ALLOW_INSECURE_TLS || '').toLowerCase() !== 'true') {
        return undefined;
    }
    return new https.Agent({ rejectUnauthorized: false });
}

function isInsecureTlsOptedIn(env) {
    const source = env || process.env;
    return String(source.SPOTIFY_ALLOW_INSECURE_TLS || '').toLowerCase() === 'true';
}

/**
 * Decide whether to re-exec with --use-system-ca.
 * Pure decision function (probe result injected) for testability.
 * Returns 'reexec' | 'already' | 'disabled' | 'unsupported' | 'not-needed'.
 */
function systemCaDecision({ platform, execArgv, env, flagSupported }) {
    const e = env || {};
    if (e[REEXEC_GUARD_ENV] === '1') {
        return 'already';
    }
    const optOut = String(e.SPOTIFY_USE_SYSTEM_CA || '').toLowerCase();
    if (optOut === 'false' || optOut === '0' || optOut === 'no') {
        return 'disabled';
    }
    const argv = execArgv || [];
    if (argv.includes('--use-system-ca') || /--use-system-ca\b/.test(e.NODE_OPTIONS || '')) {
        return 'already';
    }
    // Linux already uses the system/OpenSSL store by default; only
    // Windows/macOS have an OS store Node ignores without the flag.
    if (platform !== 'win32' && platform !== 'darwin') {
        return 'not-needed';
    }
    if (!flagSupported) {
        return 'unsupported';
    }
    return 'reexec';
}

function probeSystemCaFlag(execPath) {
    try {
        const result = spawnSync(execPath || process.execPath, ['--use-system-ca', '-e', ''], {
            stdio: 'ignore',
            timeout: 5000
        });
        return result.status === 0;
    } catch (_) {
        return false;
    }
}

/**
 * If appropriate, re-exec the current script with --use-system-ca and
 * return true (caller must stop; the child is the real server).
 * Returns false to continue running in-process. Never throws: any
 * failure falls back to running without the flag.
 */
function maybeReexecWithSystemCa(options) {
    const opts = options || {};
    const env = opts.env || process.env;
    const platform = opts.platform || process.platform;
    const execArgv = opts.execArgv || process.execArgv;
    // Cheap checks first; only probe (spawn) on Windows/macOS.
    let decision = systemCaDecision({ platform, execArgv, env, flagSupported: true });
    if (decision !== 'reexec') {
        return false;
    }
    const probe = opts.probe || probeSystemCaFlag;
    let supported = false;
    try {
        supported = probe(opts.execPath || process.execPath);
    } catch (_) {
        supported = false;
    }
    decision = systemCaDecision({ platform, execArgv, env, flagSupported: supported });
    if (decision === 'unsupported') {
        console.warn(
            '⚠️ 此 Node 版本不支援 --use-system-ca，無法信任系統 CA；' +
                '若出現 self-signed certificate 錯誤，請升級 Node（建議 22 LTS 以上）。'
        );
        return false;
    }
    if (decision !== 'reexec') {
        return false;
    }

    const script = opts.script || (require.main && require.main.filename);
    if (!script) {
        return false;
    }
    const spawnFn = opts.spawn || spawn;
    const args = [...execArgv, '--use-system-ca', script, ...(opts.argv || process.argv.slice(2))];
    let child;
    try {
        child = spawnFn(opts.execPath || process.execPath, args, {
            stdio: 'inherit',
            env: { ...env, [REEXEC_GUARD_ENV]: '1' }
        });
    } catch (_) {
        return false;
    }
    console.log('ℹ️ 以 --use-system-ca 重新啟動，讓 Node 信任系統 CA 憑證存放區…');
    const forward = signal => {
        try {
            child.kill(signal);
        } catch (_) {
            /* child already gone */
        }
    };
    process.on('SIGINT', () => forward('SIGINT'));
    process.on('SIGTERM', () => forward('SIGTERM'));
    // nodemon / process managers may stop the wrapper without a signal
    // reaching the child; don't leave an orphan holding the port.
    process.on('exit', () => forward('SIGTERM'));
    child.on('error', err => {
        console.error('❌ 以 --use-system-ca 重新啟動失敗:', err.message);
        process.exit(1);
    });
    child.on('exit', (code, signal) => {
        if (signal) {
            process.kill(process.pid, signal);
            return;
        }
        process.exit(code === null || code === undefined ? 1 : code);
    });
    return true;
}

/**
 * Guards a repeatedly-attempted operation (Spotify token refresh):
 *  - concurrent calls for the same key join one in-flight attempt;
 *  - after a failure, further attempts for that key are skipped until
 *    an exponential backoff expires (base, 2x, 4x, ... capped);
 *  - failure logging is de-duplicated by fingerprint: the same error
 *    logs at most once per logWindowMs, with a suppressed count.
 * `force: true` bypasses backoff (explicit user-triggered refresh).
 */
class RefreshGuard {
    constructor(options) {
        const opts = options || {};
        this.now = opts.now || Date.now;
        this.baseDelayMs = opts.baseDelayMs || 5000;
        this.maxDelayMs = opts.maxDelayMs || 5 * 60 * 1000;
        this.logWindowMs = opts.logWindowMs || 5 * 60 * 1000;
        this.state = new Map(); // key -> { failures, nextAttemptAt, inflight }
        this.logState = new Map(); // fingerprint -> { lastLoggedAt, suppressed }
    }

    _entry(key) {
        let entry = this.state.get(key);
        if (!entry) {
            entry = { failures: 0, nextAttemptAt: 0, inflight: null };
            this.state.set(key, entry);
        }
        return entry;
    }

    retryAfterMs(key) {
        const entry = this.state.get(key);
        if (!entry) {
            return 0;
        }
        return Math.max(0, entry.nextAttemptAt - this.now());
    }

    /**
     * Run fn under the guard. Resolves one of:
     *   { status:'ok', value, recoveredFailures, suppressedLogs }
     *   { status:'failed', error, failures, retryAfterMs, shouldLog, suppressedLogs }
     *   { status:'skipped', retryAfterMs }  (backoff active, fn not called)
     * options: { force, fingerprint(error)->string, minDelayMs }
     */
    async run(key, fn, options) {
        const opts = options || {};
        const entry = this._entry(key);
        if (entry.inflight) {
            return entry.inflight;
        }
        const waitMs = this.retryAfterMs(key);
        if (!opts.force && waitMs > 0) {
            return { status: 'skipped', retryAfterMs: waitMs };
        }
        const attempt = (async () => {
            try {
                const value = await fn();
                const recoveredFailures = entry.failures;
                entry.failures = 0;
                entry.nextAttemptAt = 0;
                let suppressedLogs = 0;
                for (const log of this.logState.values()) {
                    suppressedLogs += log.suppressed;
                    log.suppressed = 0;
                }
                return { status: 'ok', value, recoveredFailures, suppressedLogs };
            } catch (error) {
                entry.failures += 1;
                const exponential = Math.min(
                    this.maxDelayMs,
                    this.baseDelayMs * 2 ** (entry.failures - 1)
                );
                const errorFloor =
                    typeof opts.minDelayForError === 'function'
                        ? opts.minDelayForError(error) || 0
                        : 0;
                const delay = Math.max(exponential, opts.minDelayMs || 0, errorFloor);
                entry.nextAttemptAt = this.now() + delay;
                const fingerprint =
                    typeof opts.fingerprint === 'function'
                        ? opts.fingerprint(error)
                        : String((error && (error.code || error.message)) || error);
                const log = this.logState.get(fingerprint) || {
                    lastLoggedAt: -Infinity,
                    suppressed: 0
                };
                let shouldLog = false;
                let suppressedLogs = 0;
                if (this.now() - log.lastLoggedAt >= this.logWindowMs) {
                    shouldLog = true;
                    suppressedLogs = log.suppressed;
                    log.lastLoggedAt = this.now();
                    log.suppressed = 0;
                } else {
                    log.suppressed += 1;
                }
                this.logState.set(fingerprint, log);
                return {
                    status: 'failed',
                    error,
                    failures: entry.failures,
                    retryAfterMs: delay,
                    shouldLog,
                    suppressedLogs
                };
            } finally {
                entry.inflight = null;
            }
        })();
        entry.inflight = attempt;
        return attempt;
    }
}

/**
 * Returns log(fingerprint, message): logs at most once per window per
 * fingerprint, appending a suppressed count on the next emitted line.
 */
function createDedupLogger(options) {
    const opts = options || {};
    const now = opts.now || Date.now;
    const windowMs = opts.windowMs || 5 * 60 * 1000;
    const log = opts.log || (msg => console.error(msg));
    const seen = new Map();
    return function dedupLog(fingerprint, message) {
        const entry = seen.get(fingerprint) || { lastLoggedAt: -Infinity, suppressed: 0 };
        if (now() - entry.lastLoggedAt >= windowMs) {
            log(
                entry.suppressed
                    ? `${message}（期間已抑制 ${entry.suppressed} 行相同錯誤）`
                    : message
            );
            entry.lastLoggedAt = now();
            entry.suppressed = 0;
            seen.set(fingerprint, entry);
            return true;
        }
        entry.suppressed += 1;
        seen.set(fingerprint, entry);
        return false;
    };
}

module.exports = {
    REEXEC_GUARD_ENV,
    isTlsCertificateError,
    describeTlsError,
    createSpotifyHttpsAgent,
    isInsecureTlsOptedIn,
    systemCaDecision,
    probeSystemCaFlag,
    maybeReexecWithSystemCa,
    RefreshGuard,
    createDedupLogger
};
