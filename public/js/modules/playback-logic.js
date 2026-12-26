/**
 * playback-logic.js — 播放控制的純邏輯核心（UMD：瀏覽器 global + Node require）
 *
 * 只放與 DOM / 網路無關的決策邏輯，可直接用 node --test 驗證；
 * script.js 負責實際的 SDK / API 呼叫與 DOM 更新。
 *
 * 背景（2026-12-27 播放問題審計）：
 * - seek 到曲末（position == duration）會讓 Spotify 直接結束/停播，
 *   點最後一行歌詞或把進度條拖到最右都可能觸發，位置須 clamp 到
 *   duration - 1000。
 * - seek 本身不 pause，但 Web API seek 後裝置可能停在 paused；
 *   seek 前在播的話，完成後要補一次 resume/play 保底，但不能
 *   蓋掉使用者在 seek 途中手動按的暫停。
 * - SDK 裝置 ID 與 currentTrack.device 對不上時舊邏輯改走 Web API，
 *   但只要本機 SDK 還拿得到 state，播放權就在本機，應用 SDK seek。
 */
(function (global, factory) {
  'use strict';
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (global) {
    global.PlaybackLogic = api;
  }
})(typeof window !== 'undefined' ? window : typeof globalThis !== 'undefined' ? globalThis : null, function () {
  'use strict';

  // seek 目標與曲末至少保留的距離，避免 seek 到曲末觸發結束/停播
  var SEEK_END_GUARD_MS = 1000;

  /**
   * 把 seek 目標位置 clamp 到 [0, duration - SEEK_END_GUARD_MS]。
   * duration 不明（<=0 / 非數字）時只擋負數；非數字位置回 0。
   */
  function clampSeekPositionMs(positionMs, durationMs) {
    var pos = Number(positionMs);
    if (!Number.isFinite(pos)) return 0;
    pos = Math.round(pos);
    if (pos < 0) return 0;
    var duration = Number(durationMs);
    if (Number.isFinite(duration) && duration > 0) {
      var max = Math.max(0, Math.round(duration) - SEEK_END_GUARD_MS);
      if (pos > max) return max;
    }
    return pos;
  }

  /**
   * 決定 seek 走哪條路徑：'soloist' | 'sdk' | 'api'。
   * SDK 路徑的決定性條件是「本機 SDK 拿得到 state」——getCurrentState()
   * 在播放權不在本機時回 null；再加上 isWebPlayerActive（或裝置 ID
   * 對得上）任一訊號即可，不再要求兩者同時成立（舊邏輯要求
   * isWebPlayerActive 且 device.id 完全一致，ID 對不上就被迫走
   * Web API，seek 後可能停在 paused）。
   */
  function chooseSeekPath(opts) {
    var o = opts || {};
    if (o.isSoloistActive) return 'soloist';
    var sdkSignal = Boolean(o.isWebPlayerActive || o.deviceMatchesWebPlayer);
    if (sdkSignal && o.hasSdkPlayer && o.sdkState) return 'sdk';
    return 'api';
  }

  /**
   * seek 完成後是否要補 resume/play 保底。
   * - seek 前沒在播：不補（使用者本來就暫停，seek 後維持暫停）。
   * - seek 失敗：不補（位置沒跳成，錯誤另外提示使用者）。
   * - 使用者在 seek 途中手動暫停（manualPauseAtMs > seekStartedAtMs）：
   *   不補，避免跟手動暫停打架、把歌又播起來。
   * 其餘情況（seek 前在播且成功）一律補一次：SDK resume / API play
   * 在已播放時是 no-op 或被 Spotify 以 restriction 擋下（呼叫端只記
   * log），但 seek 後被停在 paused 時能把播放救回來。
   */
  function shouldResumeAfterSeek(opts) {
    var o = opts || {};
    if (!o.wasPlaying) return false;
    if (!o.seekSucceeded) return false;
    var manualPauseAt = Number(o.manualPauseAtMs) || 0;
    var seekStartedAt = Number(o.seekStartedAtMs) || 0;
    if (manualPauseAt > seekStartedAt) return false;
    return true;
  }

  /**
   * seek 失敗時給使用者看的訊息（不要只寫 log）。
   * status 為 HTTP 狀態碼（API 路徑）或 null/undefined（SDK/網路錯誤）。
   */
  function seekFailureMessage(status) {
    var code = Number(status);
    if (code === 401) return '跳轉失敗：登入已過期，請重新登入 Spotify 後再試';
    if (code === 403) return '跳轉失敗：目前裝置不允許跳轉（可能需要 Spotify Premium 或裝置受限）';
    if (code === 404) return '跳轉失敗：找不到活躍播放裝置，請先在 Spotify 開始播放';
    if (code === 429) return '跳轉失敗：操作太頻繁，請稍後再試';
    return '跳轉失敗，請稍後再試';
  }

  /**
   * 進度條拖曳被 pointercancel 中斷時，要還原到的預覽狀態：
   * 以目前實際播放進度（getCurrentProgress()）為準，
   * 回傳進度條百分比與歌詞高亮時間（含歌詞偏移）。
   */
  function previewRestoreState(opts) {
    var o = opts || {};
    var position = Number(o.currentProgressMs);
    if (!Number.isFinite(position) || position < 0) position = 0;
    var duration = Number(o.durationMs);
    var percent = (Number.isFinite(duration) && duration > 0)
      ? Math.max(0, Math.min(100, (position / duration) * 100))
      : 0;
    var offset = Number(o.lyricsOffsetMs) || 0;
    return {
      positionMs: position,
      progressPercent: percent,
      highlightTimeMs: position + offset
    };
  }

  return {
    SEEK_END_GUARD_MS: SEEK_END_GUARD_MS,
    clampSeekPositionMs: clampSeekPositionMs,
    chooseSeekPath: chooseSeekPath,
    shouldResumeAfterSeek: shouldResumeAfterSeek,
    seekFailureMessage: seekFailureMessage,
    previewRestoreState: previewRestoreState
  };
});
