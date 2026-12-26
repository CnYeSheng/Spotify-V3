/**
 * lyric-animation.js — 歌詞動畫的純函數核心（UMD：瀏覽器 global + Node require）
 *
 * 逐字填色、彈簧滾動、遠近模糊三種效果的數學都放在這裡，與 DOM 無關，
 * 因此可以直接用 node --test 驗證。script.js 只負責把算出的數值套到元素上。
 * 效果概念參考公開的歌詞播放器體驗（目前句清晰放大、遠句漸糊漸淡、
 * 滾動帶有物理慣性），實作與參數皆為自行撰寫。
 */
(function (global, factory) {
  'use strict';
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (global) {
    global.LyricAnimation = api;
  }
})(typeof window !== 'undefined' ? window : typeof globalThis !== 'undefined' ? globalThis : null, function () {
  'use strict';

  function clamp(value, min, max) {
    var n = Number(value);
    if (!Number.isFinite(n)) return min;
    return Math.min(max, Math.max(min, n));
  }

  function clamp01(value) {
    return clamp(value, 0, 1);
  }

  var MODES = ['fade', 'slide', 'scale', 'glow'];
  var INTENSITIES = ['calm', 'normal', 'chaotic'];

  /**
   * 主題動畫模式（fade/slide/scale/glow）× 強度（calm/normal/chaotic）
   * 對應的動畫參數。未知值一律退回 fade/normal，保證永遠有可用參數。
   *
   * stiffness/damping：彈簧常數（mass = 1）。damping 以阻尼比換算，
   * calm 接近臨界阻尼（不回彈）、chaotic 明顯欠阻尼（帶一點彈跳）。
   * maxBlur/minOpacity/minScale：距離樣式的封頂值。
   * activeScale/shiftX：目前句的放大倍率與 slide 模式的水平位移。
   * wordLift/wordScale/softEdge：逐字填色的上浮、放大與軟邊寬度（百分點）。
   * anchorRatio：目前句中心停在容器高度的比例。
   */
  function animationParams(mode, intensity) {
    var m = MODES.indexOf(mode) >= 0 ? mode : 'fade';
    var level = INTENSITIES.indexOf(intensity) >= 0 ? intensity : 'normal';

    var base = {
      calm: {
        stiffness: 55, dampingRatio: 1.0,
        maxBlur: 2.2, minOpacity: 0.38, minScale: 0.955,
        wordLift: 1, wordScale: 1.02, softEdge: 20,
        anchorRatio: 0.45, transitionMs: 650, shiftX: 6, activeScaleBoost: 0
      },
      normal: {
        stiffness: 95, dampingRatio: 0.9,
        maxBlur: 3.2, minOpacity: 0.3, minScale: 0.94,
        wordLift: 2, wordScale: 1.04, softEdge: 14,
        anchorRatio: 0.42, transitionMs: 480, shiftX: 14, activeScaleBoost: 0.01
      },
      chaotic: {
        stiffness: 150, dampingRatio: 0.76,
        maxBlur: 4.5, minOpacity: 0.22, minScale: 0.92,
        wordLift: 3, wordScale: 1.07, softEdge: 10,
        anchorRatio: 0.4, transitionMs: 340, shiftX: 28, activeScaleBoost: 0.035
      }
    }[level];

    var params = {
      mode: m,
      intensity: level,
      stiffness: base.stiffness,
      damping: 2 * base.dampingRatio * Math.sqrt(base.stiffness),
      dampingRatio: base.dampingRatio,
      maxBlur: base.maxBlur,
      minOpacity: base.minOpacity,
      minScale: base.minScale,
      activeScale: 1.02 + base.activeScaleBoost,
      shiftX: 0,
      wordLift: base.wordLift,
      wordScale: base.wordScale,
      softEdge: base.softEdge,
      anchorRatio: base.anchorRatio,
      transitionMs: base.transitionMs,
      manualPauseMs: 4000,
      visibleRadius: 10
    };

    if (m === 'fade') {
      // 淡入淡出為主：模糊收斂、透明度落差拉大、目前句只微微放大。
      params.maxBlur *= 0.55;
      params.minOpacity = Math.max(0.16, params.minOpacity - 0.08);
      params.activeScale = 1.01 + base.activeScaleBoost;
    } else if (m === 'slide') {
      params.maxBlur *= 0.8;
      params.shiftX = base.shiftX;
    } else if (m === 'scale') {
      params.activeScale = 1.055 + base.activeScaleBoost;
    } else if (m === 'glow') {
      params.maxBlur *= 0.85;
      params.activeScale = 1.025 + base.activeScaleBoost;
    }

    return params;
  }

  /**
   * 彈簧積分一步（semi-implicit Euler + 子步進，確保大 dt 也不發散）。
   * state: {x, v}（位置 px、速度 px/s），回傳新的 {x, v}，不修改輸入。
   * 連續換行時只要換 target 並保留 v，速度就是連續的、不會抖動。
   */
  function springStep(state, target, dtSeconds, params) {
    var stiffness = params && Number.isFinite(params.stiffness) ? params.stiffness : 95;
    var damping = params && Number.isFinite(params.damping)
      ? params.damping
      : 2 * 0.9 * Math.sqrt(stiffness);
    var x = Number(state && state.x) || 0;
    var v = Number(state && state.v) || 0;
    var goal = Number(target) || 0;
    // rAF 暫停（切分頁）後 dt 可能很大；夾住避免一步跳過頭。
    var dt = clamp(dtSeconds, 0, 0.05);
    if (dt === 0) return { x: x, v: v };

    var maxStep = 1 / 240;
    var steps = Math.max(1, Math.ceil(dt / maxStep));
    var h = dt / steps;
    for (var i = 0; i < steps; i++) {
      var accel = -stiffness * (x - goal) - damping * v;
      v += accel * h;
      x += v * h;
    }
    return { x: x, v: v };
  }

  function isSpringSettled(state, target) {
    return Math.abs((Number(state && state.x) || 0) - (Number(target) || 0)) < 0.5 &&
      Math.abs(Number(state && state.v) || 0) < 8;
  }

  /**
   * 依與目前句的行距算遠近樣式：越遠越糊、越淡、越小，全部封頂。
   * distance = 0 是目前句（清晰、放大，slide 模式另有水平位移）。
   * 曲線用 1 - exp(-d/tau)：近處變化明顯、遠處趨於封頂，不會無限糊下去。
   */
  function distanceStyle(distance, params) {
    var p = params || animationParams();
    var d = Math.abs(Number(distance) || 0);
    if (d === 0) {
      return { blur: 0, opacity: 1, scale: p.activeScale, shiftX: p.shiftX };
    }
    var blur = p.maxBlur * (1 - Math.exp(-d / 2.4));
    var opacity = 1 - (1 - p.minOpacity) * (1 - Math.exp(-d / 1.6));
    var scale = p.minScale + (1 - p.minScale) * Math.exp(-d / 2);
    return { blur: blur, opacity: opacity, scale: scale, shiftX: 0 };
  }

  /** 逐字填色進度 0..1。duration <= 0 的字視為瞬間完成。 */
  function wordProgress(currentTimeMs, wordStartMs, wordDurationMs) {
    var now = Number(currentTimeMs);
    var start = Number(wordStartMs) || 0;
    var duration = Number(wordDurationMs) || 0;
    if (!Number.isFinite(now)) return 0;
    if (duration <= 0) return now >= start ? 1 : 0;
    return clamp01((now - start) / duration);
  }

  /**
   * 軟邊漸層的兩個停點（百分比）：fill 之前是已唱顏色、fade 之後是未唱顏色，
   * 中間 softEdge 個百分點平滑過渡。progress 0 時整字未唱、1 時整字已唱，
   * 邊界不會在字首/字尾留下半截色塊。
   */
  function gradientStops(progress, softEdgePct) {
    var soft = clamp(softEdgePct, 0, 60);
    var center = -soft / 2 + clamp01(progress) * (100 + soft);
    return {
      fill: clamp(center - soft / 2, 0, 100),
      fade: clamp(center + soft / 2, 0, 100)
    };
  }

  /**
   * 長音字的呼吸光暈強度 0..1：duration 達 800ms 才開始，
   * 越長越亮（封頂），並隨 elapsed 緩慢呼吸；起唱前 150ms 淡入。
   */
  function longNoteGlow(wordDurationMs, elapsedMs) {
    var duration = Number(wordDurationMs) || 0;
    var elapsed = Number(elapsedMs) || 0;
    if (duration < 800 || elapsed < 0) return 0;
    var strength = clamp01((duration - 800) / 1200);
    var fadeIn = clamp01(elapsed / 150);
    var breathe = 0.65 + 0.35 * Math.sin(elapsed / 280);
    return clamp01(strength * fadeIn * breathe);
  }

  /**
   * 目前句要停的 scrollTop：句中心對齊容器高度的 anchorRatio 處，
   * 並夾在可捲動範圍內。lineTop 是句頂在捲動內容座標中的位置。
   */
  function scrollTargetForLine(input) {
    var opts = input || {};
    var lineTop = Number(opts.lineTop) || 0;
    var lineHeight = Number(opts.lineHeight) || 0;
    var containerHeight = Number(opts.containerHeight) || 0;
    var scrollHeight = Number(opts.scrollHeight) || 0;
    var anchor = clamp(opts.anchorRatio, 0, 1);
    var maxScroll = Math.max(0, scrollHeight - containerHeight);
    return clamp(lineTop + lineHeight / 2 - anchor * containerHeight, 0, maxScroll);
  }

  return {
    MODES: MODES,
    INTENSITIES: INTENSITIES,
    animationParams: animationParams,
    springStep: springStep,
    isSpringSettled: isSpringSettled,
    distanceStyle: distanceStyle,
    wordProgress: wordProgress,
    gradientStops: gradientStops,
    longNoteGlow: longNoteGlow,
    scrollTargetForLine: scrollTargetForLine
  };
});
