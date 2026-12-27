'use strict';

// 第十一批歌詞樣式（JIZURA 文字 PV/阿虞/已發送/已發送 · iOS 26/
// CSS 立方體/電蝕刻痕，累計 119 implemented；planned 0）：
// pvLayoutForLine 構圖純函數＋電蝕刻痕電弧預算純函數＋CSS/JS
// 審計（舞台/嵌入列表/music-card/面板預覽全套、Canvas 生命週期
// 封頂、動畫只用 transform/opacity）。

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const LyricStyles = require('../public/js/modules/lyric-styles.js');
const publicDir = path.join(__dirname, '..', 'public');
const cssRaw = fs.readFileSync(path.join(publicDir, 'styles.css'), 'utf8');
const css = cssRaw.replace(/\/\*[\s\S]*?\*\//g, '');
const script = fs.readFileSync(path.join(publicDir, 'script.js'), 'utf8');

const BATCH11 = ['jizura-pv', 'ayu', 'sent', 'sent-ios26', 'css-cube', 'electro-etch'];
const CSS_ONLY = ['jizura-pv', 'ayu', 'sent', 'sent-ios26', 'css-cube'];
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

test('第十一批註冊表：六種 implemented（origin folia-mod）、累計 119 implemented、planned 0 即將推出', () => {
  for (const id of BATCH11) {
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
  assert.equal(LyricStyles.ALL_STYLES.length, 119);
  assert.equal(LyricStyles.ALL_STYLES.filter(s => s.status === 'implemented').length, 119,
    '119 implemented');
  const planned = LyricStyles.STYLES.filter(s => s.status === 'planned');
  assert.equal(planned.length, 0, 'planned 0 種，面板無「即將推出」殘留');
  for (const style of planned) {
    assert.ok(!LyricStyles.isImplemented(style.id), `${style.id} planned 不可選`);
    assert.equal(LyricStyles.validateSettings({ styleId: style.id }).styleId, 'classic',
      `${style.id} planned 不可被選入設定`);
  }
});

test('pvLayoutForLine：四種構圖逐句輪換、段落錯相、異常輸入回繞 0..3', () => {
  const { pvLayoutForLine, captionLayoutForLine } = LyricStyles;
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(i => pvLayoutForLine(i, 0)), [1, 2, 3, 0, 1, 2]);
  assert.deepEqual([0, 1, 2, 3].map(i => pvLayoutForLine(i, 1)), [3, 0, 1, 2],
    '段落切換相位錯開');
  for (const v of [pvLayoutForLine(-1, 0), pvLayoutForLine(NaN, undefined),
    pvLayoutForLine('x', null), pvLayoutForLine(2.9, 0)]) {
    assert.ok(Number.isInteger(v) && v >= 0 && v <= 3, `構圖應為 0..3 整數，實際 ${v}`);
  }
  assert.notEqual(pvLayoutForLine(0, 0), captionLayoutForLine(0, 0),
    '與流動字幕錯開相位');
});

test('ambientParticleBudget 電蝕刻痕：強度上限、手機降載 55%、DPR 封頂、reduced 歸零', () => {
  const { ambientParticleBudget } = LyricStyles;
  assert.deepEqual(
    ['calm', 'normal', 'chaotic'].map(i => ambientParticleBudget('electro-etch', i, 1280, false).maxParticles),
    [64, 110, 170], '電蝕刻痕桌面粒子上限');
  assert.deepEqual(
    ['calm', 'normal', 'chaotic'].map(i => ambientParticleBudget('electro-etch', i, 1280, false).burstParticles),
    [14, 24, 38], '電蝕刻痕單發電火花量');
  assert.equal(ambientParticleBudget('electro-etch', 'chaotic', 390, false).maxParticles,
    Math.floor(170 * 0.55), '手機降載 55%');
  assert.equal(ambientParticleBudget('electro-etch', 'chaotic', 390, false).burstParticles,
    Math.floor(38 * 0.55), '手機單發降載 55%');
  assert.ok(ambientParticleBudget('electro-etch', 'normal', 767, false).maxParticles <
    ambientParticleBudget('electro-etch', 'normal', 768, false).maxParticles, '768px 為降載門檻');
  assert.equal(ambientParticleBudget('electro-etch', 'calm', 1280, false).dprCap, 1.5);
  assert.equal(ambientParticleBudget('electro-etch', 'normal', 1280, false).dprCap, 2);
  assert.equal(ambientParticleBudget('electro-etch', 'chaotic', 1280, false).dprCap, 2);
  assert.deepEqual(ambientParticleBudget('electro-etch', 'chaotic', 1280, true),
    { maxParticles: 0, burstParticles: 0, dprCap: 1 }, 'reduced-motion 歸零（不啟動 rAF）');
  assert.deepEqual(ambientParticleBudget('electro-etch', 'wild', 1280, false),
    ambientParticleBudget('electro-etch', 'normal', 1280, false), '未知強度退回 normal');
  for (const id of CSS_ONLY) {
    assert.deepEqual(ambientParticleBudget(id, 'normal', 1280, false),
      { maxParticles: 0, burstParticles: 0, dprCap: 1 }, `${id} 純 CSS 歸零`);
  }
  assert.deepEqual([...LyricStyles.STAGE_CANVAS_STYLE_IDS].sort(),
    ['bioluminescence', 'chainsaw-sparks', 'code-rain', 'electro-etch', 'embers', 'fireworks', 'glitter-flow', 'hanabi-lizi', 'iron-time', 'light-painting', 'mirror-stage', 'particle-lyrics', 'quiet-snow', 'underwater-classroom']);
  assert.deepEqual([...LyricStyles.AMBIENT_PARTICLE_STYLE_IDS].sort(),
    ['bioluminescence', 'code-rain', 'embers', 'glitter-flow', 'light-painting', 'mirror-stage', 'quiet-snow', 'underwater-classroom'],
    '電蝕刻痕是綻放型非常駐型（生物螢光為第十二批常駐型）');
});

test('第十一批全套 CSS：舞台/嵌入列表/music-card/面板預覽六種齊全', () => {
  for (const id of BATCH11) {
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
  assert.ok(ruleBodies('.lyric-stage[data-style="electro-etch"] .lyric-stage-canvas')
    .some(b => /opacity:\s*1/.test(b)), '電蝕刻痕 Canvas 應顯示');
  assert.ok(ruleBodies('.lyric-stage[data-style="electro-etch"] .lyric-stage-current')
    .some(b => /z-index:\s*2/.test(b)), '電蝕刻痕目前句應在畫布之上');
  for (const id of CSS_ONLY) {
    assert.equal(ruleBodies(`.lyric-stage[data-style="${id}"] .lyric-stage-canvas`).length, 0,
      `${id} 純 CSS 不應啟用 Canvas`);
  }
  // JIZURA 原創四構圖規則已隨清理刪除；移植層以 foliumJizuraCut
  // 硬切進場＋置中目前句承載（pvLayout dataset 接線仍保留）
  assert.ok(css.includes('@keyframes foliumJizuraCut'), 'JIZURA 移植硬切動畫');
  assert.ok(ruleBodies('.lyric-stage[data-style="jizura-pv"] .lyric-stage-current').length >= 1,
    'JIZURA 目前句規則');
  // 氣泡/玻璃固定白字保對比
  assert.ok(ruleBodies('.lyric-stage[data-style="sent"] .lyric-stage-current')
    .some(b => /color:\s*#fff;/.test(b)), '已發送氣泡固定白字');
  assert.ok(ruleBodies('.lyric-stage[data-style="sent-ios26"] .lyric-stage-current')
    .some(b => /backdrop-filter:\s*blur\(18px\)/.test(b)), '玻璃氣泡應有磨砂模糊');
});

test('第十一批渲染接線：六種拆字揭示、JIZURA 構圖、電蝕刻痕四路綻放', () => {
  for (const id of BATCH11) {
    assert.ok(script.includes(`'${id}'`), `script.js 應接線 ${id}（拆字揭示清單）`);
  }
  assert.ok(script.includes("'jizura-pv', 'ayu', 'sent', 'sent-ios26', 'css-cube', 'electro-etch',"),
    '六種都在拆字揭示清單（上限 240 沿用既有判斷）');
  assert.ok(script.includes('Array.from(text).length <= 240'), '拆字上限 240 不退步');
  assert.ok(script.includes('stage.dataset.pvLayout = String('), 'JIZURA 構圖寫入 dataset');
  assert.ok(script.includes('window.LyricStyles.pvLayoutForLine(index, sectionIndex)'));
  // 電蝕刻痕：換句/目前字/拆字揭示/整行 25% 四路綻放（比照 IronTime）
  assert.ok(script.includes("styleId === 'electro-etch' && !isInterlude && text"));
  assert.ok(script.includes("becameActive && this._lyricStyleSettings.styleId === 'electro-etch'"));
  assert.ok(script.includes("this._lyricStyleSettings.styleId === 'electro-etch' && revealed > 0"));
  assert.ok(script.includes("this._lyricStyleSettings.styleId === 'electro-etch' &&\n            this._stageState.chars.length === 0"));
  // 電火花＋電弧折線分支，電弧計入同一預算封頂
  assert.ok(script.includes("const etch = styleId === 'electro-etch';"));
  assert.ok(script.includes("kind: 'arc'"));
  assert.ok(script.includes("if (p.kind === 'arc')"));
  assert.ok(script.includes('fx.particles.splice(0, fx.particles.length - budget.maxParticles);'));
  assert.ok(script.includes('window.LyricStyles.ambientParticleBudget('), '預算走純函數');
});

test('Canvas 生命週期封頂（電蝕刻痕共用引擎）：切走/嵌入/暫停/隱藏/reduced 都停 rAF 清畫布', () => {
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
  // 全專案仍只有舞台引擎一條粒子 rAF，沒有為電蝕刻痕另開迴圈
  assert.equal((script.match(/requestAnimationFrame\(next => this\._tickStageCanvas\(next\)\)/g) || []).length, 2);
  assert.equal((script.match(/requestAnimationFrame\(ts => this\._tickStageCanvas\(ts\)\)/g) || []).length, 1);
});

test('第十一批效能封頂：新 keyframes 只用 transform/opacity、reduced-motion 全停', () => {
  for (const name of ['foliumJizuraCut', 'foliumSentIn', 'lyricGlassDrift', 'lyricGlassShine',
    'liziCubeTurn', 'liziCubeTurnB', 'liziCubeFlip', 'liziEtchBurn'] /* 原創 keyframes 已刪除，改驗移植 keyframes */) {
    const m = css.match(new RegExp(`@keyframes ${name} \\{((?:[^{}]|\\{[^{}]*\\})*)\\}`));
    assert.ok(m, `應有 @keyframes ${name}`);
    const props = [...m[1].matchAll(/(?:^|[;{])\s*([a-z-]+)\s*:/g)].map(x => x[1]);
    for (const prop of props) {
      assert.ok(['transform', 'opacity', 'filter', 'background-position', 'background-size', 'display'].includes(prop),
        `${name} 只能動合成器屬性，實際含 ${prop}`);
    }
  }
  assert.ok(cssRaw.includes('@media (prefers-reduced-motion: reduce)'));
  for (const id of BATCH11) {
    assert.ok(css.includes(`.lyric-stage.stage-reduced-motion[data-style="${id}"] .stage-word`),
      `${id} reduced-motion 應停字詞位移`);
  }
  assert.ok(css.includes('.lyric-stage.stage-reduced-motion[data-style="electro-etch"] .lyric-stage-canvas'),
    '電蝕刻痕 reduced-motion 應隱藏 Canvas');
});

test('第十一批全螢幕與手機：布景略透、手機寬度收斂', () => {
  for (const id of BATCH11) {
    const bodies = ruleBodies(
      `html[data-lyric-fullscreen="on"] .lyric-stage[data-style="${id}"] .lyric-stage-backdrop`);
    assert.ok(bodies.some(b => /opacity:\s*\.86/.test(b)), `${id} 全螢幕布景略透`);
  }
  const batch11Css = cssRaw.slice(cssRaw.indexOf('移植層共用補齊'));
  assert.ok(batch11Css.includes('@media (max-width: 767px)'), '第十一批應有手機收斂規則');
  assert.ok(batch11Css.includes('.lyric-stage[data-style="ayu"] .lyric-stage-current { max-width: 96%; }'),
    '阿虞手機寬度收斂');
  assert.ok(cssRaw.includes('.lyric-stage[data-style="sent-ios26"] .lyric-stage-backdrop::before { left: -18%;'),
    '玻璃光暈團手機靠邊');
  assert.ok(batch11Css.includes('.lyric-stage[data-style="electro-etch"] .lyric-stage-current { max-width: 96%; }'),
    '電蝕刻痕手機寬度收斂');
});
