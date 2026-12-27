'use strict';

// 第十批歌詞樣式（52Hz/虹光/花箋/多巴胺/MiSide 掉落/IronTime，
// 累計 119 implemented；planned 0）：IronTime 鍛打火花預算純函數＋
// CSS/JS 審計（舞台/嵌入列表/music-card/面板預覽全套、Canvas
// 生命週期封頂、動畫只用 transform/opacity、MiSide 唱完墜落接線）。

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const LyricStyles = require('../public/js/modules/lyric-styles.js');
const publicDir = path.join(__dirname, '..', 'public');
const cssRaw = fs.readFileSync(path.join(publicDir, 'styles.css'), 'utf8');
const css = cssRaw.replace(/\/\*[\s\S]*?\*\//g, '');
const script = fs.readFileSync(path.join(publicDir, 'script.js'), 'utf8');

const BATCH10 = ['hz52', 'aurora', 'huajian', 'dopamine', 'miside-drop', 'iron-time'];
const CSS_ONLY = ['hz52', 'aurora', 'huajian', 'dopamine', 'miside-drop'];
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

test('第十批註冊表：六種 implemented（origin folia-mod）、累計 119 implemented、planned 0 即將推出', () => {
  for (const id of BATCH10) {
    assert.ok(LyricStyles.isImplemented(id), `${id} 應可選`);
    assert.ok(LyricStyles.isStageStyleId(id), `${id} 應為舞台樣式`);
    assert.equal(LyricStyles.getStyle(id).origin, 'folia-mod', `${id} origin 維持 folia-mod`);
    assert.equal(LyricStyles.validateSettings({ styleId: id }).styleId, id);
    assert.ok(!LyricStyles.getStyle(id).concept.startsWith('推想：'), `${id} 概念不應再標推想`);
    // 全螢幕/嵌入三態成立（面板不再顯示「即將推出」、可選入）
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

test('ambientParticleBudget IronTime：強度上限、手機降載 55%、DPR 封頂、reduced 歸零', () => {
  const { ambientParticleBudget } = LyricStyles;
  assert.deepEqual(
    ['calm', 'normal', 'chaotic'].map(i => ambientParticleBudget('iron-time', i, 1280, false).maxParticles),
    [70, 120, 190], 'IronTime 桌面粒子上限');
  assert.deepEqual(
    ['calm', 'normal', 'chaotic'].map(i => ambientParticleBudget('iron-time', i, 1280, false).burstParticles),
    [16, 28, 44], 'IronTime 單發火花量');
  assert.equal(ambientParticleBudget('iron-time', 'chaotic', 390, false).maxParticles,
    Math.floor(190 * 0.55), '手機降載 55%');
  assert.equal(ambientParticleBudget('iron-time', 'chaotic', 390, false).burstParticles,
    Math.floor(44 * 0.55), '手機單發降載 55%');
  assert.ok(ambientParticleBudget('iron-time', 'normal', 767, false).maxParticles <
    ambientParticleBudget('iron-time', 'normal', 768, false).maxParticles, '768px 為降載門檻');
  assert.equal(ambientParticleBudget('iron-time', 'calm', 1280, false).dprCap, 1.5);
  assert.equal(ambientParticleBudget('iron-time', 'normal', 1280, false).dprCap, 2);
  assert.equal(ambientParticleBudget('iron-time', 'chaotic', 1280, false).dprCap, 2);
  assert.deepEqual(ambientParticleBudget('iron-time', 'chaotic', 1280, true),
    { maxParticles: 0, burstParticles: 0, dprCap: 1 }, 'reduced-motion 歸零（不啟動 rAF）');
  assert.deepEqual(ambientParticleBudget('iron-time', 'wild', 1280, false),
    ambientParticleBudget('iron-time', 'normal', 1280, false), '未知強度退回 normal');
  // 純 CSS 五種預算歸零，保證不無謂啟動 Canvas
  for (const id of CSS_ONLY) {
    assert.deepEqual(ambientParticleBudget(id, 'normal', 1280, false),
      { maxParticles: 0, burstParticles: 0, dprCap: 1 }, `${id} 純 CSS 歸零`);
  }
  assert.deepEqual([...LyricStyles.STAGE_CANVAS_STYLE_IDS].sort(),
    ['bioluminescence', 'chainsaw-sparks', 'code-rain', 'electro-etch', 'embers', 'fireworks', 'glitter-flow', 'hanabi-lizi', 'iron-time', 'light-painting', 'mirror-stage', 'particle-lyrics', 'quiet-snow', 'underwater-classroom']);
  assert.deepEqual([...LyricStyles.AMBIENT_PARTICLE_STYLE_IDS].sort(),
    ['bioluminescence', 'code-rain', 'embers', 'glitter-flow', 'light-painting', 'mirror-stage', 'quiet-snow', 'underwater-classroom'],
    'IronTime 是綻放型非常駐型');
});

test('第十批全套 CSS：舞台/嵌入列表/music-card/面板預覽六種齊全', () => {
  for (const id of BATCH10) {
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
    // 目前字放大上限約 1.08（英文逐字不重疊）
    const active = ruleBodies(`.lyric-stage[data-style="${id}"] .stage-word.active`).join('\n');
    for (const m of active.matchAll(/scale\(([\d.]+)\)/g)) {
      assert.ok(Number(m[1]) <= 1.08, `${id} 目前字放大 ${m[1]} 應 <= 1.08`);
    }
  }
  // IronTime 顯示畫布、文字層在其上；純 CSS 五種不顯示畫布
  assert.ok(ruleBodies('.lyric-stage[data-style="iron-time"] .lyric-stage-canvas')
    .some(b => /opacity:\s*1/.test(b)), 'IronTime Canvas 應顯示');
  assert.ok(ruleBodies('.lyric-stage[data-style="iron-time"] .lyric-stage-current')
    .some(b => /z-index:\s*2/.test(b)), 'IronTime 目前句應在畫布之上');
  for (const id of CSS_ONLY) {
    assert.equal(ruleBodies(`.lyric-stage[data-style="${id}"] .lyric-stage-canvas`).length, 0,
      `${id} 純 CSS 不應啟用 Canvas`);
  }
  // 固定底色者固定文字色保對比（花箋/多巴胺淺底深墨、MiSide 紙卡深墨）
  assert.ok(ruleBodies('.lyric-stage[data-style="huajian"]').some(b => /--stage-ink:\s*#3a2c26/.test(b)));
  assert.ok(ruleBodies('.lyric-stage[data-style="dopamine"]').some(b => /--stage-ink:\s*#2b2140/.test(b)));
  assert.ok(ruleBodies('.lyric-stage[data-style="miside-drop"] .lyric-stage-current')
    .some(b => /color:\s*#262b3a/.test(b)), 'MiSide 紙卡固定深墨字');
  assert.ok(ruleBodies('html[data-lyric-style="huajian"] .music-card')
    .some(b => /color:#3a2c26/.test(b)), '花箋 music-card 固定深墨字');
  assert.ok(ruleBodies('html[data-lyric-style="dopamine"] .music-card')
    .some(b => /color:#2b2140/.test(b)), '多巴胺 music-card 固定深墨字');
});

test('第十批渲染接線：六種拆字揭示、IronTime 四路綻放、MiSide 唱完墜落', () => {
  for (const id of BATCH10) {
    assert.ok(script.includes(`'${id}'`), `script.js 應接線 ${id}（拆字揭示清單）`);
  }
  assert.ok(script.includes("'hz52', 'aurora', 'huajian', 'dopamine', 'miside-drop', 'iron-time',"),
    '六種都在拆字揭示清單（上限 240 沿用既有判斷）');
  assert.ok(script.includes('Array.from(text).length <= 240'), '拆字上限 240 不退步');
  // IronTime：換句/目前字/拆字揭示/整行 25% 四路綻放（比照粒子歌詞）
  assert.ok(script.includes("styleId === 'iron-time' && !isInterlude && text"));
  assert.ok(script.includes("becameActive && this._lyricStyleSettings.styleId === 'iron-time'"));
  assert.ok(script.includes("this._lyricStyleSettings.styleId === 'iron-time' && revealed > 0"));
  assert.ok(script.includes("this._lyricStyleSettings.styleId === 'iron-time' &&\n            this._stageState.chars.length === 0"));
  // 鍛打火花＋衝擊波環分支，環計入同一預算封頂
  assert.ok(script.includes("const forge = styleId === 'iron-time';"));
  assert.ok(script.includes("kind: 'ring'"));
  assert.ok(script.includes("if (p.kind === 'ring')"));
  assert.ok(script.includes('fx.particles.splice(0, fx.particles.length - budget.maxParticles);'));
  assert.ok(script.includes('window.LyricStyles.ambientParticleBudget('), '預算走純函數');
  // MiSide 掉落：整行進度 >=95% 加墜落 class、換句/佔位移除
  assert.ok(script.includes('_updateMisideDrop(now, line, index)'));
  assert.ok(script.includes("classList.toggle('stage-line-complete', bucket >= 19)"));
  assert.ok(script.includes("stage.classList.remove('stage-line-complete');"));
  assert.ok(css.includes('.lyric-stage[data-style="miside-drop"].stage-line-complete .lyric-stage-current'));
});

test('Canvas 生命週期封頂（IronTime 共用引擎）：切走/嵌入/暫停/隱藏/reduced 都停 rAF 清畫布', () => {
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
  // 全專案仍只有舞台引擎一條粒子 rAF，沒有為 IronTime 另開迴圈
  assert.equal((script.match(/requestAnimationFrame\(next => this\._tickStageCanvas\(next\)\)/g) || []).length, 2);
  assert.equal((script.match(/requestAnimationFrame\(ts => this\._tickStageCanvas\(ts\)\)/g) || []).length, 1);
});

test('第十批效能封頂：新 keyframes 只用 transform/opacity、reduced-motion 全停', () => {
  for (const name of ['lyricHzRings', 'lyricHzRingsCorner', 'lyricHzPulse', 'lyricAuroraDrift',
    'lyricAuroraShine', 'lyricHuajianPetal', 'lyricDopamineBob', 'lyricDopamineBobR',
    'lyricDopamineBounce', 'lyricMisideSway', 'lyricMisideDrop', 'lyricIronHammer',
    'lyricIronStrike']) {
    const m = css.match(new RegExp(`@keyframes ${name} \\{([\\s\\S]*?)\\n\\}`));
    assert.ok(m, `應有 @keyframes ${name}`);
    const props = [...m[1].matchAll(/(?:^|[;{])\s*([a-z-]+)\s*:/g)].map(x => x[1]);
    for (const prop of props) {
      assert.ok(['transform', 'opacity'].includes(prop),
        `${name} 只能動 transform/opacity，實際含 ${prop}`);
    }
  }
  assert.ok(cssRaw.includes('@media (prefers-reduced-motion: reduce)'));
  for (const id of BATCH10) {
    assert.ok(css.includes(`.lyric-stage.stage-reduced-motion[data-style="${id}"] .stage-word`),
      `${id} reduced-motion 應停字詞位移`);
  }
  assert.ok(css.includes('.lyric-stage.stage-reduced-motion[data-style="iron-time"] .lyric-stage-canvas'),
    'IronTime reduced-motion 應隱藏 Canvas');
  assert.ok(css.includes('.lyric-stage.stage-reduced-motion[data-style="miside-drop"].stage-line-complete'),
    'MiSide reduced-motion 應停墜落只淡出');
});

test('第十批全螢幕與手機：布景略透、手機寬度收斂', () => {
  for (const id of BATCH10) {
    const bodies = ruleBodies(
      `html[data-lyric-fullscreen="on"] .lyric-stage[data-style="${id}"] .lyric-stage-backdrop`);
    assert.ok(bodies.some(b => /opacity:\s*\.86/.test(b)), `${id} 全螢幕布景略透`);
  }
  const batch10Css = cssRaw.slice(cssRaw.indexOf('/* 第十批面板預覽 */'));
  assert.ok(batch10Css.includes('@media (max-width: 767px)'), '第十批應有手機收斂規則');
  assert.ok(batch10Css.includes('.lyric-stage[data-style="huajian"] .lyric-stage-backdrop::before { inset: 10px; }'),
    '花箋壓紋框手機收斂');
  assert.ok(batch10Css.includes('.lyric-stage[data-style="dopamine"] .lyric-stage-backdrop::before { left: 1.5%;'),
    '多巴胺色塊手機靠邊不擋字');
  assert.ok(batch10Css.includes('.lyric-stage[data-style="iron-time"] .lyric-stage-backdrop::after { right: 2%;'),
    'IronTime 錘柄手機靠邊');
});
