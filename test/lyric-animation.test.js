'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');

const LyricAnimation = require('../public/js/modules/lyric-animation.js');
const {
  animationParams,
  springStep,
  isSpringSettled,
  distanceStyle,
  wordProgress,
  gradientStops,
  longNoteGlow,
  scrollTargetForLine
} = LyricAnimation;

function simulateSpring(params, from, target, seconds, retarget) {
  let state = { x: from, v: 0 };
  let goal = target;
  const dt = 1 / 60;
  const steps = Math.round(seconds / dt);
  let maxOvershoot = 0;
  for (let i = 0; i < steps; i++) {
    if (retarget && i === retarget.atStep) goal = retarget.to;
    state = springStep(state, goal, dt, params);
    assert.ok(Number.isFinite(state.x) && Number.isFinite(state.v), '彈簧狀態必須是有限數');
    maxOvershoot = Math.max(maxOvershoot, state.x - goal);
  }
  return { state, goal, maxOvershoot };
}

test('彈簧在合理時間內收斂到目標（normal）', () => {
  const params = animationParams('fade', 'normal');
  const { state } = simulateSpring(params, 0, 500, 2);
  assert.ok(isSpringSettled(state, 500), `未收斂：x=${state.x}, v=${state.v}`);
  assert.ok(Math.abs(state.x - 500) < 0.5);
});

test('calm 幾乎不回彈、chaotic 有明顯但受控的過衝', () => {
  const calm = simulateSpring(animationParams('fade', 'calm'), 0, 500, 3);
  assert.ok(calm.maxOvershoot < 2, `calm 過衝 ${calm.maxOvershoot}px 太大`);
  assert.ok(isSpringSettled(calm.state, 500));

  const chaotic = simulateSpring(animationParams('glow', 'chaotic'), 0, 500, 3);
  assert.ok(chaotic.maxOvershoot > 5, 'chaotic 應該帶一點彈跳');
  assert.ok(chaotic.maxOvershoot < 120, `chaotic 過衝 ${chaotic.maxOvershoot}px 失控`);
  assert.ok(isSpringSettled(chaotic.state, 500));
});

test('連續換行只換目標、保留速度，最終仍收斂', () => {
  const params = animationParams('slide', 'normal');
  // 滾到一半（第 20 幀）時下一行又來了，目標往前跳一行的距離
  const { state } = simulateSpring(params, 0, 300, 3, { atStep: 20, to: 420 });
  assert.ok(isSpringSettled(state, 420), `未收斂：x=${state.x}, v=${state.v}`);
});

test('彈簧對大 dt（切分頁回來）與壞輸入不發散', () => {
  const params = animationParams('scale', 'chaotic');
  let state = { x: 0, v: 0 };
  for (let i = 0; i < 200; i++) state = springStep(state, 800, 0.5, params);
  assert.ok(Number.isFinite(state.x));
  assert.ok(Math.abs(state.x - 800) < 50, `大 dt 後 x=${state.x}`);

  assert.deepEqual(springStep(null, 100, 0, params), { x: 0, v: 0 });
  const nan = springStep({ x: NaN, v: NaN }, NaN, NaN, params);
  assert.ok(Number.isFinite(nan.x) && Number.isFinite(nan.v));
});

test('距離樣式：目前句清晰放大，越遠越糊越淡越小且封頂', () => {
  const params = animationParams('scale', 'normal');
  const current = distanceStyle(0, params);
  assert.equal(current.blur, 0);
  assert.equal(current.opacity, 1);
  assert.ok(current.scale > 1);

  let prev = current;
  for (const d of [1, 2, 3, 5, 8, 20, 100]) {
    const style = distanceStyle(d, params);
    assert.ok(style.blur >= prev.blur, `d=${d} blur 應單調不減`);
    assert.ok(style.opacity <= prev.opacity, `d=${d} opacity 應單調不增`);
    assert.ok(style.scale <= prev.scale, `d=${d} scale 應單調不增`);
    assert.ok(style.blur <= params.maxBlur, 'blur 必須封頂');
    assert.ok(style.opacity >= params.minOpacity, 'opacity 必須封頂');
    assert.ok(style.scale >= params.minScale, 'scale 必須封頂');
    prev = style;
  }
  // 負距離（目前句之前的行）與正距離對稱
  assert.deepEqual(distanceStyle(-3, params), distanceStyle(3, params));
});

test('主題模式與強度確實影響參數，未知值退回預設', () => {
  const fade = animationParams('fade', 'normal');
  const slide = animationParams('slide', 'normal');
  const scale = animationParams('scale', 'normal');
  assert.ok(fade.maxBlur < scale.maxBlur, 'fade 模糊應較收斂');
  assert.ok(fade.minOpacity < scale.minOpacity, 'fade 透明度落差應較大');
  assert.ok(slide.shiftX > 0 && fade.shiftX === 0, '只有 slide 有水平位移');
  assert.ok(scale.activeScale > fade.activeScale, 'scale 目前句放大應較明顯');

  const calm = animationParams('fade', 'calm');
  const chaotic = animationParams('fade', 'chaotic');
  assert.ok(calm.stiffness < fade.stiffness && fade.stiffness < chaotic.stiffness);
  assert.ok(calm.maxBlur < chaotic.maxBlur);
  assert.ok(calm.transitionMs > chaotic.transitionMs);
  for (const p of [calm, fade, chaotic]) {
    assert.ok(p.anchorRatio >= 0.4 && p.anchorRatio <= 0.45, '錨點應在容器 40-45%');
  }

  const fallback = animationParams('spin', 'extreme');
  assert.equal(fallback.mode, 'fade');
  assert.equal(fallback.intensity, 'normal');
});

test('逐字進度與軟邊漸層停點', () => {
  assert.equal(wordProgress(900, 1000, 500), 0);
  assert.equal(wordProgress(1250, 1000, 500), 0.5);
  assert.equal(wordProgress(2000, 1000, 500), 1);
  assert.equal(wordProgress(999, 1000, 0), 0);
  assert.equal(wordProgress(1000, 1000, 0), 1);

  // 進度 0 整字未唱、1 整字已唱，軟邊不留半截色塊
  assert.deepEqual(gradientStops(0, 14), { fill: 0, fade: 0 });
  assert.deepEqual(gradientStops(1, 14), { fill: 100, fade: 100 });
  const mid = gradientStops(0.5, 14);
  assert.ok(mid.fill < 50 && mid.fade > 50);
  assert.ok(Math.abs((mid.fade - mid.fill) - 14) < 0.001, '軟邊寬度應等於參數');
  // 進度單調時停點也單調
  let prevFill = -1;
  for (let p = 0; p <= 1.001; p += 0.1) {
    const { fill } = gradientStops(p, 20);
    assert.ok(fill >= prevFill);
    prevFill = fill;
  }
});

test('長音字光暈：短字無光、長字呼吸且封頂', () => {
  assert.equal(longNoteGlow(300, 150), 0);
  assert.equal(longNoteGlow(2000, -10), 0);
  assert.equal(longNoteGlow(2000, 0), 0, '起唱瞬間淡入');
  const samples = [200, 500, 900, 1400].map((t) => longNoteGlow(2400, t));
  for (const s of samples) assert.ok(s > 0 && s <= 1, `光暈 ${s} 應在 0..1`);
  assert.ok(new Set(samples.map((s) => s.toFixed(3))).size > 1, '光暈應隨時間呼吸變化');
  assert.ok(longNoteGlow(4000, 900) >= longNoteGlow(1000, 900), '越長的音光暈不應更弱');
});

test('捲動目標：句中心對齊錨點並夾在可捲範圍', () => {
  const base = { lineHeight: 80, containerHeight: 800, scrollHeight: 5000, anchorRatio: 0.42 };
  // 句頂 1000、句中心 1040，錨點 336 → scrollTop 704
  assert.equal(scrollTargetForLine({ ...base, lineTop: 1000 }), 704);
  // 第一行不能捲到負數
  assert.equal(scrollTargetForLine({ ...base, lineTop: 0 }), 0);
  // 最後一行不能超過最大捲動量
  assert.equal(scrollTargetForLine({ ...base, lineTop: 4900 }), 4200);
  // 內容比容器短時不捲
  assert.equal(scrollTargetForLine({ ...base, lineTop: 100, scrollHeight: 600 }), 0);
});
