// 進度校正與統計退避（2026-12-29 live 時間落後修復）
const test = require('node:test');
const assert = require('node:assert');
const { reconcileProgressMs, statsBackoffMs } = require('../public/js/modules/playback-logic.js');

test('deadband: small diff keeps local estimate (no jitter)', () => {
  assert.strictEqual(reconcileProgressMs(10000, 10200), 10200);
  assert.strictEqual(reconcileProgressMs(10000, 9700), 9700);
});

test('lagging local estimate catches up over successive polls', () => {
  let local = 100000;
  const apiAt = (poll) => 102400 + poll * 15000; // API 領先 2.4s，本地同速推算
  for (let poll = 0; poll < 6; poll++) {
    local = reconcileProgressMs(apiAt(poll), local + (poll ? 15000 : 0));
  }
  const finalApi = apiAt(5);
  assert.ok(Math.abs(finalApi - local) <= 300, `remaining lag ${finalApi - local}ms`);
});

test('large diff or progress reset snaps to API', () => {
  assert.strictEqual(reconcileProgressMs(103700, 100000), 103700);
  assert.strictEqual(reconcileProgressMs(5000, 100000, { isProgressReset: true }), 5000);
});

test('correction per poll is capped', () => {
  const out = reconcileProgressMs(102400, 100000);
  assert.ok(out - 100000 <= 1600);
  assert.ok(out > 100000);
});

test('invalid inputs fall back safely', () => {
  assert.strictEqual(reconcileProgressMs(NaN, 1234), 1234);
  assert.strictEqual(reconcileProgressMs(5678, NaN), 5678);
});

test('stats backoff doubles from 5s and caps at 60s', () => {
  assert.strictEqual(statsBackoffMs(0), 5000);
  assert.strictEqual(statsBackoffMs(1), 10000);
  assert.strictEqual(statsBackoffMs(2), 20000);
  assert.strictEqual(statsBackoffMs(3), 40000);
  assert.strictEqual(statsBackoffMs(9), 60000);
});

const { seekGuardDecision } = require('../public/js/modules/playback-logic.js');

test('seek guard ignores pre-seek sample inside window', () => {
  const d = seekGuardDecision({
    nowMs: 10000, seekStartedAtMs: 8000, targetMs: 60000,
    wasPlaying: true, sampleProgressMs: 32000
  });
  assert.strictEqual(d.ignoreSample, true);
  assert.strictEqual(d.expectedMs, 62000);
});

test('seek guard confirms when sample reaches target', () => {
  const d = seekGuardDecision({
    nowMs: 10000, seekStartedAtMs: 8000, targetMs: 60000,
    wasPlaying: true, sampleProgressMs: 61500
  });
  assert.strictEqual(d.ignoreSample, false);
  assert.strictEqual(d.confirmed, true);
});

test('seek guard expires after window', () => {
  const d = seekGuardDecision({
    nowMs: 20000, seekStartedAtMs: 8000, targetMs: 60000,
    wasPlaying: true, sampleProgressMs: 32000
  });
  assert.strictEqual(d.ignoreSample, false);
});

test('seek guard while paused expects exact target', () => {
  const d = seekGuardDecision({
    nowMs: 10000, seekStartedAtMs: 8000, targetMs: 60000,
    wasPlaying: false, sampleProgressMs: 60100
  });
  assert.strictEqual(d.confirmed, true);
  assert.strictEqual(d.expectedMs, 60000);
});

const { manualLyricsChanged } = require('../public/js/modules/playback-logic.js');

test('manual lyrics: same id with newer updatedAt is a change', () => {
  assert.strictEqual(manualLyricsChanged(
    { id: 'src1', updatedAt: 1000 }, { id: 'src1', updatedAt: 2000 }), true);
});

test('manual lyrics: same id same version is not a change', () => {
  assert.strictEqual(manualLyricsChanged(
    { id: 'src1', updatedAt: 2000 }, { id: 'src1', updatedAt: 2000 }), false);
});

test('manual lyrics: different id or no prev is a change', () => {
  assert.strictEqual(manualLyricsChanged(
    { id: 'src1', updatedAt: 2000 }, { id: 'src2', updatedAt: 1000 }), true);
  assert.strictEqual(manualLyricsChanged(null, { id: 'src1' }), true);
  assert.strictEqual(manualLyricsChanged({ id: 'src1' }, null), false);
});

test('clock offset: fast direct request gives sane offset', () => {
  const offset = PlaybackLogic.computeServerClockOffsetMs({
    requestStartedAt: 10000, responseReceivedAt: 10100,
    serverRequestStartedAt: 10520, serverResponseTime: 10580
  });
  assert.equal(offset, 500);
});

test('clock offset: slow asymmetric path is rejected', () => {
  const offset = PlaybackLogic.computeServerClockOffsetMs({
    requestStartedAt: 10000, responseReceivedAt: 18000,
    serverRequestStartedAt: 10100, serverResponseTime: 10200
  });
  assert.equal(offset, null);
});

test('clock offset: implausible offset is rejected', () => {
  const offset = PlaybackLogic.computeServerClockOffsetMs({
    requestStartedAt: 10000, responseReceivedAt: 10100,
    serverRequestStartedAt: 20000, serverResponseTime: 20050
  });
  assert.equal(offset, null);
});
