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


  // 進度校正參數：死區內視為 API 抖動不動；死區外逐步追回；
  // 差異過大（seek / 切歌 / 長時間卡住後恢復）直接對齊 API。
  var PROGRESS_DEADBAND_MS = 300;
  var PROGRESS_SNAP_MS = 2500;
  var PROGRESS_MAX_CORRECTION_MS = 1600;

  /**
   * 把本地推算進度朝 API 進度校正，回傳校正後進度（ms）。
   * 舊邏輯是差異 <3 秒就整段保留本地估算，結果落後多少就一直
   * 落後多少、永遠追不回（2026-12-29 live 經 Cloudflare 路徑
   * 卡住後，畫面時間比 Spotify 慢約 4 秒即此因）。改為：
   * - |diff| <= 300ms：保留本地，避免 API 抖動造成歌詞跳動。
   * - 300ms < |diff| < 2500ms：追回差異的 75%（單次上限
   *   1600ms），兩三個輪詢週期內收斂到死區。
   * - |diff| >= 2500ms 或 isProgressReset：直接採用 API。
   */
  function reconcileProgressMs(apiProgressMs, localEstimateMs, opts) {
    var api = Number(apiProgressMs);
    var local = Number(localEstimateMs);
    if (!Number.isFinite(api)) return Number.isFinite(local) ? local : 0;
    if (!Number.isFinite(local)) return api;
    var diff = api - local;
    var absDiff = Math.abs(diff);
    if ((opts && opts.isProgressReset) || absDiff >= PROGRESS_SNAP_MS) return api;
    if (absDiff <= PROGRESS_DEADBAND_MS) return local;
    var correction = Math.sign(diff) * Math.min(
      absDiff * 0.75,
      PROGRESS_MAX_CORRECTION_MS
    );
    return local + correction;
  }

  /**
   * 統計輪詢失敗後的退避間隔（ms）：5 秒起跳、每次失敗翻倍、
   * 上限 60 秒。路徑卡住時避免每 5 秒再堆一支 Pending 請求。
   */
  function statsBackoffMs(failureCount) {
    var n = Math.max(0, Math.floor(Number(failureCount) || 0));
    return Math.min(5000 * Math.pow(2, n), 60000);
  }


  // seek 後守衛窗口：Spotify / 其他裝置的輪詢可能短暫回傳 seek 前
  // 的舊進度，窗口內與目標差太遠的樣本視為舊數據忽略。
  var SEEK_GUARD_MS = 6000;
  var SEEK_CONFIRM_TOLERANCE_MS = 2500;

  /**
   * 判斷一筆進度樣本是否該被 seek 守衛擋下。
   * 回傳 { ignoreSample, expectedMs, confirmed }：
   * - 無守衛或窗口已過：不擋。
   * - 樣本接近目標推算位置（目標 + seek 後經過時間）：seek 已
   *   生效，confirmed=true，呼叫端可解除守衛並採用樣本。
   * - 樣本離目標太遠：多半是 seek 前的舊進度，ignoreSample=true，
   *   呼叫端應保留 expectedMs，不要讓畫面跳回舊位置。
   */
  function seekGuardDecision(opts) {
    var o = opts || {};
    var now = Number(o.nowMs);
    var startedAt = Number(o.seekStartedAtMs);
    var target = Number(o.targetMs);
    var sample = Number(o.sampleProgressMs);
    if (!Number.isFinite(now) || !Number.isFinite(startedAt) || !Number.isFinite(target)) {
      return { ignoreSample: false, expectedMs: Number.isFinite(sample) ? sample : 0, confirmed: false };
    }
    var elapsed = Math.max(0, now - startedAt);
    var expected = target + (o.wasPlaying ? elapsed : 0);
    if (elapsed > SEEK_GUARD_MS || !Number.isFinite(sample)) {
      return { ignoreSample: false, expectedMs: expected, confirmed: false };
    }
    if (Math.abs(sample - expected) <= SEEK_CONFIRM_TOLERANCE_MS) {
      return { ignoreSample: false, expectedMs: expected, confirmed: true };
    }
    return { ignoreSample: true, expectedMs: expected, confirmed: false };
  }


  /**
   * 判斷伺服器送來的手動歌詞是否比本地已套用的新、需要重新套用。
   * 舊邏輯只比 id：同一個來源改了內容（id 不變）時，另一台瀏覽器
   * 永遠當作沒變、不更新。改為 id 不同、或 updatedAt 較新、或本地
   * 還沒套用過，都算變更；incoming 沒有 updatedAt 時退回比 id。
   */
  function manualLyricsChanged(prev, incoming) {
    if (!incoming || !incoming.id) return false;
    if (!prev || !prev.id) return true;
    if (prev.id !== incoming.id) return true;
    var prevAt = Number(prev.updatedAt) || 0;
    var incomingAt = Number(incoming.updatedAt) || 0;
    if (incomingAt && incomingAt !== prevAt) return incomingAt > prevAt;
    return false;
  }

  /**
   * 由一支請求的四個時間戳估算伺服器時鐘偏移（server - client）。
   * 中點法假設去回程延遲對稱；請求走慢路徑（例如 Cloudflare 退路）
   * 時不對稱延遲會把偏移估歪好幾秒，之後每筆 SSE 同步都多加這段，
   * 畫面就比實際快。RTT 過大或偏移不合理時回傳 null（不採用），
   * 保留上一個可信值。
   */
  function computeServerClockOffsetMs(input) {
    var requestStartedAt = Number(input && input.requestStartedAt);
    var responseReceivedAt = Number(input && input.responseReceivedAt);
    var serverRequestStartedAt = Number(input && input.serverRequestStartedAt);
    var serverResponseTime = Number(input && input.serverResponseTime);
    if (![requestStartedAt, responseReceivedAt, serverRequestStartedAt, serverResponseTime].every(Number.isFinite)) return null;
    var rtt = responseReceivedAt - requestStartedAt;
    if (rtt < 0 || rtt > 2000) return null;
    var clientMidpoint = requestStartedAt + rtt / 2;
    var serverMidpoint = serverRequestStartedAt + (serverResponseTime - serverRequestStartedAt) / 2;
    var offset = serverMidpoint - clientMidpoint;
    if (!Number.isFinite(offset) || Math.abs(offset) > 2000) return null;
    return offset;
  }

  return {
    SEEK_END_GUARD_MS: SEEK_END_GUARD_MS,
    clampSeekPositionMs: clampSeekPositionMs,
    chooseSeekPath: chooseSeekPath,
    shouldResumeAfterSeek: shouldResumeAfterSeek,
    seekFailureMessage: seekFailureMessage,
    previewRestoreState: previewRestoreState,
    reconcileProgressMs: reconcileProgressMs,
    statsBackoffMs: statsBackoffMs,
    seekGuardDecision: seekGuardDecision,
    manualLyricsChanged: manualLyricsChanged,
    computeServerClockOffsetMs: computeServerClockOffsetMs
  };
});
