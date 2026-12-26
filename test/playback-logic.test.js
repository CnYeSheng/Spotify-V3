'use strict';
/**
 * 播放問題修復（2026-12-27 審計）：
 * 1. 套用歌詞延遲：overrideLyrics 高亮要用推算進度+偏移、displayLyrics
 *    結尾重啟時鐘、applySyncEvent 呼叫的 applyLyricsData 要存在。
 * 2. 點歌詞/拖進度條停播：seek clamp 到 duration-1000、wasPlaying
 *    續播保底、SDK 路徑放寬（isWebPlayerActive 且有 state）、
 *    seek 失敗給可見提示。
 * 3. pointercancel 還原預覽。
 * 純邏輯在 public/js/modules/playback-logic.js；接線以原始碼斷言守住。
 */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const PlaybackLogic = require('../public/js/modules/playback-logic.js');
const {
  SEEK_END_GUARD_MS,
  clampSeekPositionMs,
  chooseSeekPath,
  shouldResumeAfterSeek,
  seekFailureMessage,
  previewRestoreState
} = PlaybackLogic;

const publicDir = path.join(__dirname, '..', 'public');
const scriptSource = fs.readFileSync(path.join(publicDir, 'script.js'), 'utf8');
const lyricsSearchSource = fs.readFileSync(path.join(publicDir, 'lyrics-search.js'), 'utf8');
const indexSource = fs.readFileSync(path.join(publicDir, 'index.html'), 'utf8');
const swSource = fs.readFileSync(path.join(publicDir, 'sw.js'), 'utf8');

function section(source, startMarker, endMarker) {
  const start = source.indexOf(startMarker);
  assert.ok(start >= 0, `找不到區段起點: ${startMarker}`);
  const end = source.indexOf(endMarker, start + startMarker.length);
  assert.ok(end > start, `找不到區段終點: ${endMarker}`);
  return source.slice(start, end);
}

// ---------- clampSeekPositionMs ----------

test('clampSeekPositionMs：一般位置原樣通過並四捨五入', () => {
  assert.equal(clampSeekPositionMs(60000, 180000), 60000);
  assert.equal(clampSeekPositionMs(60000.6, 180000), 60001);
  assert.equal(clampSeekPositionMs(0, 180000), 0);
});

test('clampSeekPositionMs：點最後一行/拖到最右不 seek 到曲末（duration-1000）', () => {
  assert.equal(SEEK_END_GUARD_MS, 1000);
  assert.equal(clampSeekPositionMs(180000, 180000), 179000);
  assert.equal(clampSeekPositionMs(179500, 180000), 179000);
  assert.equal(clampSeekPositionMs(999999, 180000), 179000);
  assert.equal(clampSeekPositionMs(179000, 180000), 179000);
});

test('clampSeekPositionMs：負數/非數字/duration 不明與短曲', () => {
  assert.equal(clampSeekPositionMs(-5000, 180000), 0);
  assert.equal(clampSeekPositionMs(NaN, 180000), 0);
  assert.equal(clampSeekPositionMs(undefined, 180000), 0);
  assert.equal(clampSeekPositionMs(60000, 0), 60000, 'duration 不明只擋負數');
  assert.equal(clampSeekPositionMs(60000, undefined), 60000);
  assert.equal(clampSeekPositionMs(800, 800), 0, '短於 guard 的曲子 clamp 到 0');
});

// ---------- chooseSeekPath ----------

test('chooseSeekPath：Soloist 優先', () => {
  assert.equal(chooseSeekPath({
    isSoloistActive: true, isWebPlayerActive: true, hasSdkPlayer: true, sdkState: {}
  }), 'soloist');
});

test('chooseSeekPath：isWebPlayerActive 且 SDK 有 state 就用 SDK（裝置 ID 對不上也算）', () => {
  assert.equal(chooseSeekPath({
    isSoloistActive: false, isWebPlayerActive: true,
    deviceMatchesWebPlayer: false, hasSdkPlayer: true, sdkState: { paused: false }
  }), 'sdk');
  assert.equal(chooseSeekPath({
    isSoloistActive: false, isWebPlayerActive: false,
    deviceMatchesWebPlayer: true, hasSdkPlayer: true, sdkState: { paused: true }
  }), 'sdk', '裝置 ID 對得上且有 state 也用 SDK');
});

test('chooseSeekPath：SDK 無 state / 無 player / 無訊號改走 API', () => {
  assert.equal(chooseSeekPath({
    isWebPlayerActive: true, hasSdkPlayer: true, sdkState: null
  }), 'api', '播放權不在本機（state null）走 API');
  assert.equal(chooseSeekPath({
    isWebPlayerActive: true, hasSdkPlayer: false, sdkState: {}
  }), 'api');
  assert.equal(chooseSeekPath({
    isWebPlayerActive: false, deviceMatchesWebPlayer: false,
    hasSdkPlayer: true, sdkState: {}
  }), 'api');
  assert.equal(chooseSeekPath({}), 'api');
  assert.equal(chooseSeekPath(), 'api');
});

// ---------- shouldResumeAfterSeek ----------

test('shouldResumeAfterSeek：seek 前在播且成功就補續播', () => {
  assert.equal(shouldResumeAfterSeek({
    wasPlaying: true, seekSucceeded: true, manualPauseAtMs: 0, seekStartedAtMs: 1000
  }), true);
  assert.equal(shouldResumeAfterSeek({
    wasPlaying: true, seekSucceeded: true, manualPauseAtMs: 500, seekStartedAtMs: 1000
  }), true, 'seek 之前的手動暫停（之後已恢復播放）不擋保底');
});

test('shouldResumeAfterSeek：seek 前沒在播 / seek 失敗不補', () => {
  assert.equal(shouldResumeAfterSeek({
    wasPlaying: false, seekSucceeded: true, seekStartedAtMs: 1000
  }), false, '本來就暫停，seek 後維持暫停');
  assert.equal(shouldResumeAfterSeek({
    wasPlaying: true, seekSucceeded: false, seekStartedAtMs: 1000
  }), false);
});

test('shouldResumeAfterSeek：使用者在 seek 途中手動暫停不補（不打架）', () => {
  assert.equal(shouldResumeAfterSeek({
    wasPlaying: true, seekSucceeded: true, manualPauseAtMs: 1500, seekStartedAtMs: 1000
  }), false);
});

// ---------- seekFailureMessage ----------

test('seekFailureMessage：401/403/404/429 有專屬可見訊息，其餘給通用訊息', () => {
  assert.match(seekFailureMessage(401), /重新登入/);
  assert.match(seekFailureMessage(403), /不允許跳轉/);
  assert.match(seekFailureMessage(404), /活躍播放裝置/);
  assert.match(seekFailureMessage(429), /太頻繁/);
  assert.match(seekFailureMessage(500), /跳轉失敗/);
  assert.match(seekFailureMessage(null), /跳轉失敗/);
  assert.match(seekFailureMessage(undefined), /跳轉失敗/);
});

// ---------- previewRestoreState ----------

test('previewRestoreState：還原到目前進度，百分比與高亮時間（含偏移）正確', () => {
  assert.deepEqual(previewRestoreState({
    currentProgressMs: 45000, durationMs: 180000, lyricsOffsetMs: 500
  }), { positionMs: 45000, progressPercent: 25, highlightTimeMs: 45500 });
  assert.deepEqual(previewRestoreState({
    currentProgressMs: 180000, durationMs: 180000, lyricsOffsetMs: -1000
  }), { positionMs: 180000, progressPercent: 100, highlightTimeMs: 179000 });
});

test('previewRestoreState：異常輸入不爆（負進度、duration 不明、超界）', () => {
  assert.deepEqual(previewRestoreState({
    currentProgressMs: -100, durationMs: 180000, lyricsOffsetMs: 0
  }), { positionMs: 0, progressPercent: 0, highlightTimeMs: 0 });
  assert.equal(previewRestoreState({
    currentProgressMs: 999999, durationMs: 180000
  }).progressPercent, 100, '百分比 clamp 到 100');
  assert.equal(previewRestoreState({
    currentProgressMs: 1000, durationMs: 0
  }).progressPercent, 0);
  assert.equal(previewRestoreState({}).positionMs, 0);
});

// ---------- 接線：原始碼斷言 ----------

test('接線：overrideLyrics 高亮用 getCurrentProgress()+偏移，不用過期 progress 錨點', () => {
  const body = section(lyricsSearchSource, 'prototype.overrideLyrics', 'prototype.addLyricsOverrideIndicator');
  assert.ok(body.includes('this.updateLyricsHighlight(this.getCurrentProgress() + this.lyricsTimeOffset)'),
    'overrideLyrics 應以推算進度+偏移高亮');
  assert.ok(!body.includes('updateLyricsHighlight(this.currentTrack.progress)'),
    '不應再用輪詢錨點 currentTrack.progress 高亮');
});

test('接線：displayLyrics 兩條路徑結尾都重啟播放時鐘', () => {
  const body = section(scriptSource, '    displayLyrics() {', '    updateLyricsHighlight(currentTime) {');
  const calls = body.match(/this\._restartProgressClockAfterLyricsChange\(\);/g) || [];
  assert.equal(calls.length, 2, 'braccato 與一般列表路徑各重啟一次');
  const helper = section(scriptSource, '_restartProgressClockAfterLyricsChange() {', '    updateLyricsHighlight(currentTime) {');
  assert.ok(helper.includes('this.updateProgress()'), '重啟 = updateProgress（內含 cancel 舊 rAF，不重複）');
});

test('接線：applyLyricsData 有實作並走既有套用路徑（applySyncEvent 不再 throw）', () => {
  const body = section(scriptSource, '    applyLyricsData(manualLyrics) {', '    // 重置歌词时间偏移');
  assert.ok(body.includes('this.fetchManualLyricsFromServer(manualLyrics)'),
    'applyLyricsData 應委派 fetchManualLyricsFromServer');
  assert.ok(scriptSource.includes('this.applyLyricsData(d.manualLyrics)'),
    'applySyncEvent 呼叫端仍在（且現在有實作可呼叫）');
});

test('接線：seekTo clamp/wasPlaying/SDK state/續播保底/失敗提示齊全', () => {
  const body = section(scriptSource, 'async seekTo(positionMs) {', 'toggleShuffle() {');
  assert.ok(body.includes('clampSeekPositionMs(positionMs, this.currentTrack.duration)'),
    'seek 位置應 clamp 到 duration-1000');
  assert.ok(body.includes('const wasPlaying = Boolean(this.currentTrack.isPlaying)'),
    'seek 前應記錄 wasPlaying');
  assert.ok(body.includes('window.spotifyWebPlayer.getCurrentState()'),
    'SDK 路徑應以 getCurrentState() 是否有 state 判斷');
  assert.ok(body.includes('chooseSeekPath({'), '路徑選擇應走純邏輯');
  assert.ok(body.includes('_resumeAfterSeekIfNeeded(path,'), 'seek 完成後應做續播保底');
  assert.ok(body.includes('seekFailureMessage(status)'), '失敗訊息應走純邏輯對照表');
  assert.ok(body.includes('this.showErrorMessage('), 'seek 失敗應給使用者可見提示');
  assert.ok(!body.includes("fetch('/api/playback/play-pause'"),
    '續播保底不可用 play-pause toggle（會把還在播的歌暫停）');
  assert.ok(body.includes("fetch('/api/player/play'"),
    'API 續播保底應走 PUT /api/player/play（resume）');
  assert.ok(body.includes('window.spotifyWebPlayer.play()'),
    'SDK 續播保底應走 resume（spotifyWebPlayer.play）');
});

test('接線：handlePlayPause 記錄手動暫停時間供續播保底分辨', () => {
  const body = section(scriptSource, 'async handlePlayPause() {', '    // 自動檢查：如果沒有活躍裝置');
  assert.ok(body.includes('this._lastManualPauseAtMs = newPlayingState ? 0 : Date.now();'),
    '手動暫停應記錄時間、手動播放應清掉');
});

test('接線：pointercancel 還原進度條/高亮到目前進度，不只清 isSeeking', () => {
  const body = section(scriptSource, "addEventListener('pointercancel'", 'progressBarEl.style.cursor');
  assert.ok(body.includes('previewRestoreState({'), '應以純邏輯算還原狀態');
  assert.ok(body.includes('this.getCurrentProgress()'), '還原基準是目前實際進度');
  assert.ok(body.includes('this.progressFill.style.width'), '應還原進度條寬度');
  assert.ok(body.includes('this.updateLyricsHighlight('), '應還原歌詞高亮');
});

test('接線：playback-logic 在 script.js 前載入且進 SW 快取清單', () => {
  const logicIdx = indexSource.indexOf('js/modules/playback-logic.js');
  const scriptIdx = indexSource.indexOf('src="script.js"');
  assert.ok(logicIdx >= 0, 'index.html 應載入 playback-logic.js');
  assert.ok(scriptIdx > logicIdx, 'playback-logic.js 須在 script.js 之前載入');
  assert.ok(swSource.includes("'/js/modules/playback-logic.js'"),
    'sw.js STATIC_ASSETS 應含 playback-logic.js');
  assert.ok(swSource.includes("const STATIC_CACHE = 'static-v40';"),
    'sw.js 版號應遞增至 static-v40');
});
