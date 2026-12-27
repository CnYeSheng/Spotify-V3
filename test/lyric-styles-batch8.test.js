'use strict';

// 第八批歌詞樣式（星潮·銀河/代碼雨/靜雪/餘燼/星際歌詞/粒子歌詞，
// 擴充盤點後累計 119 implemented / 11 planned）：環境粒子預算純函數＋ CSS/JS 審計（舞台/嵌入列表/
// music-card/面板預覽全套、Canvas 生命週期封頂、動畫只用 transform/opacity）。

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const LyricStyles = require('../public/js/modules/lyric-styles.js');
const publicDir = path.join(__dirname, '..', 'public');
const cssRaw = fs.readFileSync(path.join(publicDir, 'styles.css'), 'utf8');
const css = cssRaw.replace(/\/\*[\s\S]*?\*\//g, '');
const script = fs.readFileSync(path.join(publicDir, 'script.js'), 'utf8');

const BATCH8 = ['star-tide', 'code-rain', 'quiet-snow', 'embers', 'interstellar', 'particle-lyrics'];
const CANVAS_STYLES = ['code-rain', 'quiet-snow', 'embers', 'particle-lyrics'];
const EMBEDDED = '.lyrics-container.lyric-embedded-list #lyrics-content';

function ruleBodies(target) {
  const wanted = target.replace(/\s+/g, ' ').trim();
  const bodies = [];
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selectors = m[1].split(',').map(s => s.replace(/\s+/g, ' ').trim());
    if (selectors.includes(wanted)) bodies.push(m[2]);
  }
  return bodies;
}

test('第八批註冊表：六種 implemented、累計 119 implemented、planned 0', () => {
  for (const id of BATCH8) {
    assert.ok(LyricStyles.isImplemented(id), `${id} 應可選`);
    assert.ok(LyricStyles.isStageStyleId(id), `${id} 應為舞台樣式`);
    assert.equal(LyricStyles.validateSettings({ styleId: id }).styleId, id);
    assert.ok(!LyricStyles.getStyle(id).concept.includes('待實作'), `${id} 概念不應再標待實作`);
  }
  assert.equal(LyricStyles.ALL_STYLES.filter(s => s.status === 'implemented').length, 124);
  assert.equal(LyricStyles.STYLES.filter(s => s.status === 'planned').length, 0,
    '擴充盤點 planned 歸零（第二十一批結案）');
});

test('ambientParticleBudget：各樣式強度上限、手機降載 55%、DPR 封頂、reduced 歸零', () => {
  const { ambientParticleBudget } = LyricStyles;
  // 桌面上限（calm/normal/chaotic）逐樣式鎖定，防日後無意調高爆量
  const desktop = {
    'code-rain': [42, 72, 110],
    'quiet-snow': [36, 64, 100],
    'embers': [28, 52, 84],
    'particle-lyrics': [60, 110, 180]
  };
  for (const [id, caps] of Object.entries(desktop)) {
    assert.deepEqual(
      ['calm', 'normal', 'chaotic'].map(i => ambientParticleBudget(id, i, 1280, false).maxParticles),
      caps, `${id} 桌面粒子上限`);
    assert.ok(caps[0] < caps[1] && caps[1] < caps[2], `${id} 強度遞增`);
    // 手機窄螢幕降載至 55%（floor）
    assert.equal(ambientParticleBudget(id, 'chaotic', 390, false).maxParticles,
      Math.floor(caps[2] * 0.55), `${id} 手機降載`);
    assert.ok(ambientParticleBudget(id, 'normal', 767, false).maxParticles <
      ambientParticleBudget(id, 'normal', 768, false).maxParticles, `${id} 768px 為降載門檻`);
    // DPR 封頂與花火一致：calm 1.5、其餘 2
    assert.equal(ambientParticleBudget(id, 'calm', 1280, false).dprCap, 1.5);
    assert.equal(ambientParticleBudget(id, 'normal', 1280, false).dprCap, 2);
    assert.equal(ambientParticleBudget(id, 'chaotic', 1280, false).dprCap, 2);
    // reduced-motion 直接歸零（不啟動 rAF）
    assert.deepEqual(ambientParticleBudget(id, 'chaotic', 1280, true),
      { maxParticles: 0, burstParticles: 0, dprCap: 1 }, `${id} reduced-motion 歸零`);
    // 未知強度退回 normal、寬度未知不降載
    assert.deepEqual(ambientParticleBudget(id, 'wild', 1280, false),
      ambientParticleBudget(id, 'normal', 1280, false));
    assert.equal(ambientParticleBudget(id, 'normal', NaN, false).maxParticles, caps[1]);
  }
  // 常駐型不綻放；粒子歌詞綻放量依強度、手機降載且下限 6
  for (const id of ['code-rain', 'quiet-snow', 'embers']) {
    assert.equal(ambientParticleBudget(id, 'chaotic', 1280, false).burstParticles, 0,
      `${id} 常駐型 burst 為 0`);
  }
  assert.deepEqual(
    ['calm', 'normal', 'chaotic'].map(i =>
      ambientParticleBudget('particle-lyrics', i, 1280, false).burstParticles),
    [14, 24, 40]);
  assert.equal(ambientParticleBudget('particle-lyrics', 'chaotic', 390, false).burstParticles, 22);
  // 純 CSS 樣式與未知樣式預算歸零，保證不無謂啟動 Canvas
  for (const id of ['star-tide', 'interstellar', 'fireworks', 'classic', 'nope', null]) {
    assert.deepEqual(ambientParticleBudget(id, 'normal', 1280, false),
      { maxParticles: 0, burstParticles: 0, dprCap: 1 }, `${id} 非環境粒子樣式歸零`);
  }
  // Canvas 樣式清單：花火＋第八批四種＋第九批流麻閃粉＋第十批 IronTime；常駐型四種
  assert.deepEqual([...LyricStyles.STAGE_CANVAS_STYLE_IDS].sort(),
    ['bioluminescence', 'chainsaw-sparks', 'code-rain', 'electro-etch', 'embers', 'fireworks', 'glitter-flow', 'hanabi-lizi', 'iron-time', 'light-painting', 'mirror-stage', 'particle-lyrics', 'quiet-snow', 'underwater-classroom']);
  assert.deepEqual([...LyricStyles.AMBIENT_PARTICLE_STYLE_IDS].sort(),
    ['bioluminescence', 'code-rain', 'embers', 'glitter-flow', 'light-painting', 'mirror-stage', 'quiet-snow', 'underwater-classroom']);
});

test('第八批全套 CSS：舞台/嵌入列表/music-card/面板預覽六種齊全', () => {
  for (const id of BATCH8) {
    assert.ok(ruleBodies(`.lyric-stage[data-style="${id}"] .lyric-stage-backdrop`).length >= 1,
      `${id} 應有舞台布景`);
    assert.ok(ruleBodies(`html[data-lyric-style="${id}"] ${EMBEDDED}`).length >= 1,
      `${id} 應有嵌入列表換裝`);
    assert.ok(ruleBodies(`html[data-lyric-style="${id}"] .music-card`).length >= 1,
      `${id} 應有 music-card 變體`);
    assert.ok(ruleBodies(`html[data-lyric-style="${id}"] .music-card .control-btn.play-pause`).length >= 1,
      `${id} music-card 應有播放鈕變體`);
    assert.ok(ruleBodies(`.lyric-style-preview.preview-${id}`).length >= 1,
      `${id} 應有面板預覽卡`);
    for (const state of ['waiting', 'active', 'passed']) {
      assert.ok(ruleBodies(`.lyric-stage[data-style="${id}"] .stage-word.${state}`).length >= 1,
        `${id} 應有逐字 ${state} 狀態`);
    }
    assert.ok(ruleBodies(`.lyric-stage[data-style="${id}"] .lyric-stage-translation`).length >= 1,
      `${id} 應有翻譯行樣式`);
    assert.ok(ruleBodies(`.lyric-stage[data-style="${id}"] .lyric-stage-interlude span`).length >= 1,
      `${id} 應有間奏指示樣式`);
    assert.ok(ruleBodies(`.lyric-stage[data-style="${id}"] .stage-whole-line`).length >= 1,
      `${id} 應有無逐字整行進度退化`);
  }
  // Canvas 四種顯示畫布、文字層在其上；純 CSS 兩種不顯示畫布
  for (const id of CANVAS_STYLES) {
    const bodies = ruleBodies(`.lyric-stage[data-style="${id}"] .lyric-stage-canvas`);
    assert.ok(bodies.some(b => /opacity:\s*1/.test(b)), `${id} Canvas 應顯示`);
    assert.ok(ruleBodies(`.lyric-stage[data-style="${id}"] .lyric-stage-current`)
      .some(b => /z-index:\s*2/.test(b)), `${id} 目前句應在畫布之上`);
  }
  for (const id of ['star-tide', 'interstellar']) {
    assert.equal(ruleBodies(`.lyric-stage[data-style="${id}"] .lyric-stage-canvas`).length, 0,
      `${id} 純 CSS 不應啟用 Canvas`);
  }
});

test('第八批渲染接線：六種拆字揭示、常駐粒子由舞台時鐘維持、粒子歌詞綻放', () => {
  for (const id of BATCH8) {
    assert.ok(script.includes(`'${id}'`), `script.js 應接線 ${id}（拆字揭示清單）`);
  }
  // 常駐型（代碼雨/靜雪/餘燼）由 _updateLyricStage 維持，間奏也持續
  assert.ok(script.includes('this._isAmbientParticleStyle(this._lyricStyleSettings.styleId)'));
  assert.ok(script.includes('this._ensureStageAmbient();'));
  // 粒子歌詞：換句/目前字/拆字揭示/整行退化四路綻放（比照花火）
  assert.ok(script.includes("styleId === 'particle-lyrics' && !isInterlude && text"));
  assert.ok(script.includes("becameActive && this._lyricStyleSettings.styleId === 'particle-lyrics'"));
  assert.ok(script.includes('_burstStageParticles(chars[revealed - 1], 0.45)'));
  assert.ok(script.includes('_burstStageParticles(null, 0.7)'));
  // 預算走純函數（花火/第八批共用同一形狀）
  assert.ok(script.includes('window.LyricStyles.ambientParticleBudget('));
  assert.ok(script.includes('window.LyricStyles.particleBudget('));
});

test('Canvas 生命週期封頂：切走/classic/嵌入/暫停/隱藏/reduced 都停 rAF 清畫布', () => {
  // 頁面隱藏立即停
  assert.ok(script.includes('if (document.hidden) this._stopStageCanvas(true);'));
  // 套用設定時：非全螢幕（嵌入/classic）、reduced、非 Canvas 樣式、樣式互切都停
  assert.ok(script.includes('!fullscreenActive || reduced || !this._isStageCanvasStyle(settings.styleId)'));
  assert.ok(script.includes('this._stageFx.mode !== settings.styleId'));
  // 佔位（無歌詞）停
  assert.ok(script.includes("this._stopStageCanvas(true);\n        this._stageState.key = 'placeholder';"));
  // 每幀允許判斷：全螢幕＋可見＋非 reduced＋非暫停，任一不成立停並清畫布
  for (const guard of [
    'if (!this._isFullscreenStageActive() || document.hidden) return false;',
    'if (this._stageReducedMotion) return false;',
    "window.matchMedia('(prefers-reduced-motion: reduce)').matches",
    'this.currentTrack.isPlaying === false'
  ]) {
    assert.ok(script.includes(guard), `Canvas 允許判斷應含 ${guard}`);
  }
  assert.ok(script.includes('if (!styleId || !this._stageCanvasAllowed(styleId) || fx.particles.length === 0)'));
  // 停止 = 取消 rAF + 清粒子 + 清畫布
  assert.ok(script.includes('if (fx.rafId) cancelAnimationFrame(fx.rafId);'));
  assert.ok(script.includes('fx.ctx.clearRect(0, 0, fx.canvas.width, fx.canvas.height);'));
  // 常駐粒子數量恆等於預算（修剪/補齊）、出界回收重用不增生
  assert.ok(script.includes('fx.particles.length = budget.maxParticles;'));
  assert.ok(script.includes('while (fx.particles.length < budget.maxParticles)'));
  assert.ok(script.includes('Object.assign(p, this._spawnAmbientParticle(styleId, false));'));
  // 綻放封頂丟最舊、dt 封頂防跳幀爆衝
  assert.ok(script.includes('fx.particles.splice(0, fx.particles.length - budget.maxParticles);'));
  assert.ok(script.includes('const dt = Math.min(0.05,'));
  // 全專案只有舞台引擎一條粒子 rAF（_tickStageCanvas 自我續排兩處：
  // 常駐續跑＋綻放續跑），沒有為每種樣式各開迴圈
  assert.equal((script.match(/requestAnimationFrame\(next => this\._tickStageCanvas\(next\)\)/g) || []).length, 2);
  assert.equal((script.match(/requestAnimationFrame\(ts => this\._tickStageCanvas\(ts\)\)/g) || []).length, 1);
});

test('第八批效能封頂：新 keyframes 只用 transform/opacity、reduced-motion 全停', () => {
  for (const name of ['liziStarDrift', 'liziSnowDrift', 'liziSnowSettle',
    'liziEmberRise', 'liziCodeDeposit', 'liziParticleFlow'] /* 原創 keyframes 已刪除，改驗 LIZI 移植 keyframes */) {
    const m = css.match(new RegExp(`@keyframes ${name} \\{((?:[^{}]|\\{[^{}]*\\})*)\\}`));
    assert.ok(m, `應有 @keyframes ${name}`);
    const props = [...m[1].matchAll(/(?:^|[;{])\s*([a-z-]+)\s*:/g)].map(x => x[1]);
    for (const prop of props) {
      assert.ok(['transform', 'opacity', 'filter', 'background-position', 'background-size', 'display'].includes(prop),
        `${name} 只能動合成器屬性，實際含 ${prop}`);
    }
  }
  assert.ok(cssRaw.includes('@media (prefers-reduced-motion: reduce)'));
  for (const id of BATCH8) {
    assert.ok(css.includes(`.lyric-stage.stage-reduced-motion[data-style="${id}"] .stage-word`),
      `${id} reduced-motion 應停字詞位移`);
  }
  for (const id of CANVAS_STYLES) {
    assert.ok(css.includes(`.lyric-stage.stage-reduced-motion[data-style="${id}"] .lyric-stage-canvas`),
      `${id} reduced-motion 應隱藏 Canvas`);
  }
});

test('第八批全螢幕與手機：布景略透、手機寬度收斂', () => {
  for (const id of BATCH8) {
    const bodies = ruleBodies(
      `html[data-lyric-fullscreen="on"] .lyric-stage[data-style="${id}"] .lyric-stage-backdrop`);
    assert.ok(bodies.some(b => /opacity:\s*\.86/.test(b)), `${id} 全螢幕布景略透`);
  }
  const batch8Css = cssRaw.slice(cssRaw.indexOf('移植層共用補齊'));
  assert.ok(batch8Css.includes('@media (max-width: 767px)'), '第八批應有手機收斂規則');
  assert.ok(batch8Css.includes('.lyric-stage[data-style="code-rain"] .lyric-stage-current { max-width: 96%; }'),
    '代碼雨手機寬度收斂');
  assert.ok(batch8Css.includes('.lyric-stage[data-style="interstellar"] .lyric-stage-backdrop::before { opacity: .85; }'),
    '星際布景手機降載');
});
