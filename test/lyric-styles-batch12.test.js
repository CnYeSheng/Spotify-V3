'use strict';

// 第十二批歌詞樣式（霜花結晶/生物螢光/鈷藍網格/積木字牆/重字/
// 琉璃幻境，累計 112 implemented；planned 0）：生物螢光常駐粒子
// 預算純函數＋CSS/JS 審計（舞台/嵌入列表/music-card/面板預覽
// 全套、Canvas 生命週期封頂、動畫只用 transform/opacity）。

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const LyricStyles = require('../public/js/modules/lyric-styles.js');
const publicDir = path.join(__dirname, '..', 'public');
const cssRaw = fs.readFileSync(path.join(publicDir, 'styles.css'), 'utf8');
const css = cssRaw.replace(/\/\*[\s\S]*?\*\//g, '');
const script = fs.readFileSync(path.join(publicDir, 'script.js'), 'utf8');

const BATCH12 = ['frost-crystal', 'bioluminescence', 'cobalt-grid', 'block-wall', 'heavy-word', 'glaze-realm'];
const CSS_ONLY = ['frost-crystal', 'cobalt-grid', 'block-wall', 'heavy-word', 'glaze-realm'];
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

test('第十二批註冊表：六種 implemented（origin folia-mod）、累計 112 implemented、planned 0 即將推出', () => {
  for (const id of BATCH12) {
    assert.ok(LyricStyles.isImplemented(id), `${id} 應可選`);
    assert.ok(LyricStyles.isStageStyleId(id), `${id} 應為舞台樣式`);
    assert.equal(LyricStyles.getStyle(id).origin, 'folia-mod', `${id} origin 維持 folia-mod`);
    assert.equal(LyricStyles.validateSettings({ styleId: id }).styleId, id);
    assert.ok(!LyricStyles.getStyle(id).concept.startsWith('推想：'), `${id} 概念不應再標推想`);
    assert.equal(LyricStyles.lyricPresentationMode(
      { styleId: id, fullscreenStage: true }, { playerDisplay: 'grid' }), 'fullscreen-stage');
    assert.equal(LyricStyles.lyricPresentationMode(
      { styleId: id, fullscreenStage: false }, { playerDisplay: 'grid' }), 'embedded-list');
  }
  assert.equal(LyricStyles.ALL_STYLES.length, 112);
  assert.equal(LyricStyles.ALL_STYLES.filter(s => s.status === 'implemented').length, 112,
    '112 implemented');
  const planned = LyricStyles.STYLES.filter(s => s.status === 'planned');
  assert.equal(planned.length, 0, 'planned 0 種，面板無「即將推出」殘留');
  for (const style of planned) {
    assert.ok(!LyricStyles.isImplemented(style.id), `${style.id} planned 不可選`);
    assert.equal(LyricStyles.validateSettings({ styleId: style.id }).styleId, 'classic',
      `${style.id} planned 不可被選入設定`);
  }
});

test('ambientParticleBudget 生物螢光：強度上限、手機降載 55%、DPR 封頂、reduced 歸零', () => {
  const { ambientParticleBudget } = LyricStyles;
  assert.deepEqual(
    ['calm', 'normal', 'chaotic'].map(i => ambientParticleBudget('bioluminescence', i, 1280, false).maxParticles),
    [32, 56, 88], '生物螢光桌面粒子上限');
  assert.deepEqual(
    ['calm', 'normal', 'chaotic'].map(i => ambientParticleBudget('bioluminescence', i, 1280, false).burstParticles),
    [0, 0, 0], '生物螢光常駐型無綻放');
  assert.equal(ambientParticleBudget('bioluminescence', 'chaotic', 390, false).maxParticles,
    Math.floor(88 * 0.55), '手機降載 55%');
  assert.ok(ambientParticleBudget('bioluminescence', 'normal', 767, false).maxParticles <
    ambientParticleBudget('bioluminescence', 'normal', 768, false).maxParticles, '768px 為降載門檻');
  assert.equal(ambientParticleBudget('bioluminescence', 'calm', 1280, false).dprCap, 1.5);
  assert.equal(ambientParticleBudget('bioluminescence', 'normal', 1280, false).dprCap, 2);
  assert.equal(ambientParticleBudget('bioluminescence', 'chaotic', 1280, false).dprCap, 2);
  assert.deepEqual(ambientParticleBudget('bioluminescence', 'chaotic', 1280, true),
    { maxParticles: 0, burstParticles: 0, dprCap: 1 }, 'reduced-motion 歸零（不啟動 rAF）');
  assert.deepEqual(ambientParticleBudget('bioluminescence', 'wild', 1280, false),
    ambientParticleBudget('bioluminescence', 'normal', 1280, false), '未知強度退回 normal');
  for (const id of CSS_ONLY) {
    assert.deepEqual(ambientParticleBudget(id, 'normal', 1280, false),
      { maxParticles: 0, burstParticles: 0, dprCap: 1 }, `${id} 純 CSS 歸零`);
  }
  assert.deepEqual([...LyricStyles.STAGE_CANVAS_STYLE_IDS].sort(),
    ['bioluminescence', 'chainsaw-sparks', 'code-rain', 'electro-etch', 'embers', 'fireworks', 'glitter-flow', 'hanabi-lizi', 'iron-time', 'light-painting', 'mirror-stage', 'particle-lyrics', 'quiet-snow', 'underwater-classroom']);
  assert.deepEqual([...LyricStyles.AMBIENT_PARTICLE_STYLE_IDS].sort(),
    ['bioluminescence', 'code-rain', 'embers', 'glitter-flow', 'light-painting', 'mirror-stage', 'quiet-snow', 'underwater-classroom'],
    '生物螢光是常駐型');
});

test('第十二批全套 CSS：舞台/嵌入列表/music-card/面板預覽六種齊全', () => {
  for (const id of BATCH12) {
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
    const active = ruleBodies(`.lyric-stage[data-style="${id}"] .stage-word.active`).join('\n');
    for (const m of active.matchAll(/scale\(([\d.]+)\)/g)) {
      assert.ok(Number(m[1]) <= 1.08, `${id} 目前字放大 ${m[1]} 應 <= 1.08`);
    }
  }
  assert.ok(ruleBodies('.lyric-stage[data-style="bioluminescence"] .lyric-stage-canvas')
    .some(b => /opacity:\s*1/.test(b)), '生物螢光 Canvas 應顯示');
  assert.ok(ruleBodies('.lyric-stage[data-style="bioluminescence"] .lyric-stage-current')
    .some(b => /z-index:\s*2/.test(b)), '生物螢光目前句應在畫布之上');
  for (const id of CSS_ONLY) {
    assert.equal(ruleBodies(`.lyric-stage[data-style="${id}"] .lyric-stage-canvas`).length, 0,
      `${id} 純 CSS 不應啟用 Canvas`);
  }
  // 固定淺底樣式固定深墨字保對比
  assert.ok(ruleBodies('.lyric-stage[data-style="frost-crystal"] .stage-word.active')
    .some(b => /color:\s*#0b3d63/.test(b)), '霜花目前字固定深冰藍字');
  assert.ok(ruleBodies('.lyric-stage[data-style="block-wall"] .stage-word.active')
    .some(b => /color:\s*#ffffff/.test(b)), '積木目前磚固定白字');
  assert.ok(ruleBodies('html[data-lyric-style="frost-crystal"] .music-card')
    .some(b => /color:#173a52/.test(b)), '霜花 music-card 固定深墨字');
  assert.ok(ruleBodies('html[data-lyric-style="block-wall"] .music-card')
    .some(b => /color:#2b2118/.test(b)), '積木 music-card 固定深墨字');
});

test('第十二批渲染接線：六種拆字揭示、生物螢光常駐粒子工廠與繪製', () => {
  for (const id of BATCH12) {
    assert.ok(script.includes(`'${id}'`), `script.js 應接線 ${id}（拆字揭示清單）`);
  }
  assert.ok(script.includes("'frost-crystal', 'bioluminescence', 'cobalt-grid', 'block-wall', 'heavy-word', 'glaze-realm',"),
    '六種都在拆字揭示清單（上限 240 沿用既有判斷）');
  assert.ok(script.includes('Array.from(text).length <= 240'), '拆字上限 240 不退步');
  // 生物螢光：常駐工廠＋繪製分支，回收重用不增生
  assert.ok(script.includes("if (styleId === 'bioluminescence') {"));
  assert.ok(script.includes('生物螢光：浮游光點緩升漂移、呼吸明滅'));
  assert.ok(script.includes('生物螢光：加色混合的浮游光點'));
  assert.ok(script.includes("['code-rain', 'quiet-snow', 'embers', 'glitter-flow', 'bioluminescence', 'underwater-classroom']"),
    '常駐清單 fallback 含生物螢光');
  assert.ok(script.includes('window.LyricStyles.ambientParticleBudget('), '預算走純函數');
});

test('Canvas 生命週期封頂（生物螢光共用引擎）：切走/嵌入/暫停/隱藏/reduced 都停 rAF 清畫布', () => {
  assert.ok(script.includes('if (document.hidden) this._stopStageCanvas(true);'));
  assert.ok(script.includes('!fullscreenActive || reduced || !this._isStageCanvasStyle(settings.styleId)'));
  assert.ok(script.includes('this._stageFx.mode !== settings.styleId'));
  for (const guard of [
    'if (!this._isFullscreenStageActive() || document.hidden) return false;',
    'if (this._stageReducedMotion) return false;',
    "window.matchMedia('(prefers-reduced-motion: reduce)').matches",
    'this.currentTrack.isPlaying === false'
  ]) {
    assert.ok(script.includes(guard), `Canvas 允許判斷應含 ${guard}`);
  }
  assert.ok(script.includes('if (fx.rafId) cancelAnimationFrame(fx.rafId);'));
  assert.ok(script.includes('fx.ctx.clearRect(0, 0, fx.canvas.width, fx.canvas.height);'));
  assert.ok(script.includes('const dt = Math.min(0.05,'));
  // 全專案仍只有舞台引擎一條粒子 rAF，沒有為生物螢光另開迴圈
  assert.equal((script.match(/requestAnimationFrame\(next => this\._tickStageCanvas\(next\)\)/g) || []).length, 2);
  assert.equal((script.match(/requestAnimationFrame\(ts => this\._tickStageCanvas\(ts\)\)/g) || []).length, 1);
});

test('第十二批效能封頂：新 keyframes 只用 transform/opacity、reduced-motion 全停', () => {
  for (const name of ['lyricFrostGrow', 'lyricFrostGrowR', 'lyricFrostSettle',
    'lyricBioRays', 'lyricBioPulse', 'lyricCobaltAdvance', 'lyricCobaltStep',
    'lyricBlockWallDrift', 'lyricBlockDrop', 'lyricHeavyShock', 'lyricHeavyLand',
    'lyricGlazeSwirl', 'lyricGlazeSheen', 'lyricGlazeGlow']) {
    const m = css.match(new RegExp(`@keyframes ${name} \\{([\\s\\S]*?)\\n\\}`));
    assert.ok(m, `應有 @keyframes ${name}`);
    const props = [...m[1].matchAll(/(?:^|[;{])\s*([a-z-]+)\s*:/g)].map(x => x[1]);
    for (const prop of props) {
      assert.ok(['transform', 'opacity'].includes(prop),
        `${name} 只能動 transform/opacity，實際含 ${prop}`);
    }
  }
  assert.ok(cssRaw.includes('@media (prefers-reduced-motion: reduce)'));
  for (const id of BATCH12) {
    assert.ok(css.includes(`.lyric-stage.stage-reduced-motion[data-style="${id}"] .stage-word`),
      `${id} reduced-motion 應停字詞位移`);
  }
  assert.ok(css.includes('.lyric-stage.stage-reduced-motion[data-style="bioluminescence"] .lyric-stage-canvas'),
    '生物螢光 reduced-motion 應隱藏 Canvas');
});

test('第十二批全螢幕與手機：布景略透、手機寬度收斂', () => {
  for (const id of BATCH12) {
    const bodies = ruleBodies(
      `html[data-lyric-fullscreen="on"] .lyric-stage[data-style="${id}"] .lyric-stage-backdrop`);
    assert.ok(bodies.some(b => /opacity:\s*\.86/.test(b)), `${id} 全螢幕布景略透`);
  }
  const batch12Css = cssRaw.slice(cssRaw.indexOf('/* 第十二批面板預覽 */'));
  assert.ok(batch12Css.includes('@media (max-width: 767px)'), '第十二批應有手機收斂規則');
  assert.ok(batch12Css.includes('.lyric-stage[data-style="frost-crystal"] .lyric-stage-backdrop::before,\n    .lyric-stage[data-style="frost-crystal"] .lyric-stage-backdrop::after { width: 58vmin;'),
    '霜花羽枝手機收斂不擋字');
  assert.ok(batch12Css.includes('.lyric-stage[data-style="cobalt-grid"] .lyric-stage-backdrop::before { left: -55%; right: -55%; }'),
    '鈷藍網格地面手機加寬不露邊');
  assert.ok(batch12Css.includes('.lyric-stage[data-style="heavy-word"] .lyric-stage-backdrop::after { bottom: 12%; height: 84px; }'),
    '重字震波環手機收斂');
});
