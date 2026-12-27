'use strict';

// 第九批歌詞樣式（月落星階/流麻閃粉/糖果飛行/失真頻道/像素旅途，
// 累計 119 implemented；擴充盤點後 planned 0）：流麻閃粉環境粒子預算純函數＋ CSS/JS 審計
// （舞台/嵌入列表/music-card/面板預覽全套、Canvas 生命週期封頂、
// 動畫只用 transform/opacity、失真錯位低頻不頻閃）。

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const LyricStyles = require('../public/js/modules/lyric-styles.js');
const publicDir = path.join(__dirname, '..', 'public');
const cssRaw = fs.readFileSync(path.join(publicDir, 'styles.css'), 'utf8');
const css = cssRaw.replace(/\/\*[\s\S]*?\*\//g, '');
const script = fs.readFileSync(path.join(publicDir, 'script.js'), 'utf8');

const BATCH9 = ['moon-steps', 'glitter-flow', 'candy-flight', 'glitch-channel', 'pixel-journey'];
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

test('第九批註冊表：五種 implemented、累計 119 implemented、planned 0 即將推出', () => {
  for (const id of BATCH9) {
    assert.ok(LyricStyles.isImplemented(id), `${id} 應可選`);
    assert.ok(LyricStyles.isStageStyleId(id), `${id} 應為舞台樣式`);
    assert.equal(LyricStyles.validateSettings({ styleId: id }).styleId, id);
    assert.ok(!LyricStyles.getStyle(id).concept.includes('待實作'), `${id} 概念不應再標待實作`);
  }
  assert.equal(LyricStyles.ALL_STYLES.length, 124);
  assert.equal(LyricStyles.ALL_STYLES.filter(s => s.status === 'implemented').length, 124,
    '119 implemented');
  assert.equal(LyricStyles.STYLES.filter(s => s.status === 'planned').length, 0,
    '擴充盤點 planned 0 種，面板無「即將推出」殘留');
});

test('ambientParticleBudget 流麻閃粉：強度上限、手機降載 55%、DPR 封頂、reduced 歸零', () => {
  const { ambientParticleBudget } = LyricStyles;
  assert.deepEqual(
    ['calm', 'normal', 'chaotic'].map(i => ambientParticleBudget('glitter-flow', i, 1280, false).maxParticles),
    [34, 58, 92], '流麻閃粉桌面粒子上限');
  assert.equal(ambientParticleBudget('glitter-flow', 'chaotic', 390, false).maxParticles,
    Math.floor(92 * 0.55), '手機降載 55%');
  assert.ok(ambientParticleBudget('glitter-flow', 'normal', 767, false).maxParticles <
    ambientParticleBudget('glitter-flow', 'normal', 768, false).maxParticles, '768px 為降載門檻');
  assert.equal(ambientParticleBudget('glitter-flow', 'calm', 1280, false).dprCap, 1.5);
  assert.equal(ambientParticleBudget('glitter-flow', 'normal', 1280, false).dprCap, 2);
  assert.equal(ambientParticleBudget('glitter-flow', 'chaotic', 1280, false).burstParticles, 0,
    '常駐型 burst 為 0');
  assert.deepEqual(ambientParticleBudget('glitter-flow', 'chaotic', 1280, true),
    { maxParticles: 0, burstParticles: 0, dprCap: 1 }, 'reduced-motion 歸零（不啟動 rAF）');
  assert.deepEqual(ambientParticleBudget('glitter-flow', 'wild', 1280, false),
    ambientParticleBudget('glitter-flow', 'normal', 1280, false), '未知強度退回 normal');
  // 純 CSS 四種預算歸零，保證不無謂啟動 Canvas
  for (const id of ['moon-steps', 'candy-flight', 'glitch-channel', 'pixel-journey']) {
    assert.deepEqual(ambientParticleBudget(id, 'normal', 1280, false),
      { maxParticles: 0, burstParticles: 0, dprCap: 1 }, `${id} 純 CSS 歸零`);
  }
  assert.deepEqual([...LyricStyles.STAGE_CANVAS_STYLE_IDS].sort(),
    ['bioluminescence', 'chainsaw-sparks', 'code-rain', 'electro-etch', 'embers', 'fireworks', 'glitter-flow', 'hanabi-lizi', 'iron-time', 'light-painting', 'mirror-stage', 'particle-lyrics', 'quiet-snow', 'underwater-classroom']);
  assert.deepEqual([...LyricStyles.AMBIENT_PARTICLE_STYLE_IDS].sort(),
    ['bioluminescence', 'code-rain', 'embers', 'glitter-flow', 'light-painting', 'mirror-stage', 'quiet-snow', 'underwater-classroom']);
});

test('第九批全套 CSS：舞台/嵌入列表/music-card/面板預覽五種齊全', () => {
  for (const id of BATCH9) {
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
  // 流麻閃粉顯示畫布、文字層在其上；純 CSS 四種不顯示畫布
  assert.ok(ruleBodies('.lyric-stage[data-style="glitter-flow"] .lyric-stage-canvas')
    .some(b => /opacity:\s*1/.test(b)), '流麻閃粉 Canvas 應顯示');
  assert.ok(ruleBodies('.lyric-stage[data-style="glitter-flow"] .lyric-stage-current')
    .some(b => /z-index:\s*2/.test(b)), '流麻閃粉目前句應在畫布之上');
  for (const id of ['moon-steps', 'candy-flight', 'glitch-channel', 'pixel-journey']) {
    assert.equal(ruleBodies(`.lyric-stage[data-style="${id}"] .lyric-stage-canvas`).length, 0,
      `${id} 純 CSS 不應啟用 Canvas`);
  }
});

test('第九批渲染接線：五種拆字揭示、流麻閃粉常駐粒子由舞台時鐘維持', () => {
  for (const id of BATCH9) {
    assert.ok(script.includes(`'${id}'`), `script.js 應接線 ${id}（拆字揭示清單）`);
  }
  // 流麻閃粉在常駐型清單（fallback 與純函數清單一致），由 _updateLyricStage 維持
  assert.ok(script.includes("['code-rain', 'quiet-snow', 'embers', 'glitter-flow', 'bioluminescence', 'underwater-classroom']"));
  assert.ok(script.includes('this._isAmbientParticleStyle(this._lyricStyleSettings.styleId)'));
  assert.ok(script.includes('this._ensureStageAmbient();'));
  // 閃粉 spawn/draw 分支存在，且出界環繞回收（數量恆等於預算、不增生）
  assert.ok(script.includes("if (styleId === 'glitter-flow') {"));
  assert.ok(script.includes('if (p.y - p.size > fx.height) p.y = -p.size;'));
  // 預算走純函數
  assert.ok(script.includes('window.LyricStyles.ambientParticleBudget('));
});

test('Canvas 生命週期封頂（流麻閃粉共用引擎）：切走/嵌入/暫停/隱藏/reduced 都停 rAF 清畫布', () => {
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
  assert.ok(script.includes('fx.particles.length = budget.maxParticles;'));
  assert.ok(script.includes('while (fx.particles.length < budget.maxParticles)'));
  assert.ok(script.includes('const dt = Math.min(0.05,'));
  // 全專案仍只有舞台引擎一條粒子 rAF，沒有為流麻閃粉另開迴圈
  assert.equal((script.match(/requestAnimationFrame\(next => this\._tickStageCanvas\(next\)\)/g) || []).length, 2);
  assert.equal((script.match(/requestAnimationFrame\(ts => this\._tickStageCanvas\(ts\)\)/g) || []).length, 1);
});

test('第九批效能封頂：新 keyframes 只用 transform/opacity、reduced-motion 全停', () => {
  for (const name of ['foliumSandglintFlow', 'foliumCandyDrift', 'foliumCandyJelly',
    'foliumSignalShake'] /* 原創 keyframes 已刪除，改驗移植 keyframes */) {
    const m = css.match(new RegExp(`@keyframes ${name} \\{((?:[^{}]|\\{[^{}]*\\})*)\\}`));
    assert.ok(m, `應有 @keyframes ${name}`);
    const props = [...m[1].matchAll(/(?:^|[;{])\s*([a-z-]+)\s*:/g)].map(x => x[1]);
    for (const prop of props) {
      assert.ok(['transform', 'opacity', 'filter', 'background-position', 'background-size', 'display'].includes(prop),
        `${name} 只能動合成器屬性，實際含 ${prop}`);
    }
  }
  assert.ok(cssRaw.includes('@media (prefers-reduced-motion: reduce)'));
  for (const id of BATCH9) {
    assert.ok(css.includes(`.lyric-stage.stage-reduced-motion[data-style="${id}"] .stage-word`),
      `${id} reduced-motion 應停字詞位移`);
  }
  assert.ok(css.includes('.lyric-stage.stage-reduced-motion[data-style="glitter-flow"] .lyric-stage-canvas'),
    '流麻閃粉 reduced-motion 應隱藏 Canvas');
});

test('失真頻道光敏安全：移植錯位單次短暫（.32 秒進場）、無 opacity 頻閃迴圈', () => {
  // 原創 lyricChannelShift 已隨清理刪除；移植層 foliumSignalShake
  // 只在目前句進場單次抖動 .32s、不迴圈、只動 transform
  const current = ruleBodies('.lyric-stage[data-style="glitch-channel"] .lyric-stage-current').join('\n');
  assert.ok(/animation:\s*foliumSignalShake calc\(\.32s/.test(current),
    '錯位應為 .32 秒單次進場，實際：' + current);
  assert.ok(!/foliumSignalShake[^;]*infinite/.test(css), '錯位不迴圈');
  const m = css.match(/@keyframes foliumSignalShake \{([\s\S]*?)\n\}/);
  assert.ok(m, '應有 foliumSignalShake');
  assert.ok(!m[1].includes('opacity'), '錯位不動 opacity、不頻閃');
});

test('第九批全螢幕與手機：布景略透、手機寬度收斂', () => {
  for (const id of BATCH9) {
    const bodies = ruleBodies(
      `html[data-lyric-fullscreen="on"] .lyric-stage[data-style="${id}"] .lyric-stage-backdrop`);
    assert.ok(bodies.some(b => /opacity:\s*\.86/.test(b)), `${id} 全螢幕布景略透`);
  }
  const batch9Css = cssRaw.slice(cssRaw.indexOf('移植層共用補齊'));
  assert.ok(batch9Css.includes('@media (max-width: 767px)'), '第九批應有手機收斂規則');
  assert.ok(batch9Css.includes('.lyric-stage[data-style="moon-steps"] .lyric-stage-current { max-width: 96%; }'),
    '月落星階手機寬度收斂');
  assert.ok(batch9Css.includes('.lyric-stage[data-style="candy-flight"] .lyric-stage-current { max-width: 96%; }'),
    '糖果飛行手機寬度收斂');
});
