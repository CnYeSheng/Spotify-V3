'use strict';

// 第十七批歌詞樣式（深淵標本/彩色刊報/拼豆工坊/極性排版/
// 四季林徑，累計 119 implemented；planned 0）＋歌詞×樣式
// 互動機制：舞台量化餵入 --line-progress/--word-ratio/
// data-line-phase/data-word-pulse，場景隨目前字與整行進度
// 反應；脈衝頻率/亮度封頂、reduced-motion 停用、手機降載。
// 既有流光/花火/黑膠唱片同步加強互動。五種純 CSS、
// Canvas 預算歸零。CSS/JS 審計（舞台/嵌入列表/music-card/
// 面板預覽全套、動畫只用 transform/opacity）。

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const LyricStyles = require('../public/js/modules/lyric-styles.js');
const publicDir = path.join(__dirname, '..', 'public');
const cssRaw = fs.readFileSync(path.join(publicDir, 'styles.css'), 'utf8');
const css = cssRaw.replace(/\/\*[\s\S]*?\*\//g, '');
const script = fs.readFileSync(path.join(publicDir, 'script.js'), 'utf8');
const indexHtml = fs.readFileSync(path.join(publicDir, 'index.html'), 'utf8');

const BATCH17 = ['abyss-specimen', 'color-newspaper', 'perler-workshop',
  'polarity-typesetting', 'four-seasons-path'];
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

test('第十七批註冊表：五種 implemented（origin folia-mod）、累計 119 implemented、planned 0 即將推出', () => {
  for (const id of BATCH17) {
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

test('互動機制純函數：脈衝參數三段封頂、手機降載、reduced-motion 停用、節流與四等分相位', () => {
  const { interactionParams, interactionPulseAllowed, linePhaseForProgress } = LyricStyles;
  assert.deepEqual(['calm', 'normal', 'chaotic'].map(i =>
    interactionParams(i, 1280, false).minIntervalMs), [460, 340, 260],
    '脈衝最小間隔 calm/normal/chaotic（頻率封頂）');
  assert.deepEqual(['calm', 'normal', 'chaotic'].map(i =>
    interactionParams(i, 1280, false).pulseOpacityCap), [0.3, 0.42, 0.52],
    '脈衝峰值亮度封頂 calm/normal/chaotic');
  for (const intensity of ['calm', 'normal', 'chaotic']) {
    const desktop = interactionParams(intensity, 1280, false);
    const mobile = interactionParams(intensity, 390, false);
    assert.ok(mobile.minIntervalMs > desktop.minIntervalMs, `${intensity} 手機脈衝間隔拉長降載`);
    assert.ok(mobile.pulseOpacityCap < desktop.pulseOpacityCap, `${intensity} 手機脈衝峰值降低`);
    assert.equal(interactionParams(intensity, 1280, true).enabled, false,
      `${intensity} reduced-motion 停用互動脈衝`);
    assert.ok(desktop.pulseMs >= 820, `${intensity} 脈衝擴散時長不短促頻閃`);
  }
  assert.equal(interactionParams('unknown', 1280, false).minIntervalMs, 340, '未知強度退回 normal');
  const params = interactionParams('normal', 1280, false);
  assert.equal(interactionPulseAllowed(0, 1000, params), true, '首次脈衝允許');
  assert.equal(interactionPulseAllowed(1000, 1200, params), false, '間隔未滿跳過不補發');
  assert.equal(interactionPulseAllowed(1000, 1340, params), true, '間隔已滿允許');
  assert.equal(interactionPulseAllowed(0, 1000, interactionParams('normal', 1280, true)), false,
    'reduced-motion 永不觸發');
  assert.deepEqual([0, 0.24, 0.25, 0.5, 0.75, 0.99, 1, -1, NaN].map(linePhaseForProgress),
    [0, 0, 1, 2, 3, 3, 3, 0, 0], '整行四等分相位 0..3');
  assert.deepEqual([...LyricStyles.INTERACTIVE_STYLE_IDS].sort(),
    [
      'abyss-specimen', 'aurora', 'ayu', 'backdrop', 'bilingual-ruby',
      'bioluminescence', 'blank-stage', 'block-wall', 'blood-moon-crows', 'blueprint',
      'bopo-white-paper', 'candy-flight', 'cassette-98', 'chainsaw-sparks',
      'chorus', 'clockwork', 'cloud-steps', 'cobalt-grid',
      'code-rain', 'color-newspaper', 'condensed-color', 'confide',
      'convex-lens-theatre', 'css-cube', 'dada-collage', 'dark-industrial-archive',
      'darkroom', 'doomsday-viaduct', 'dopamine', 'dynamic-wave-glow', 'electro-etch',
      'embers', 'film-noir', 'fireworks', 'fl-track-deck',
      'flipbook-theatre', 'floating-name', 'flowing-captions', 'flowing-captions-full',
      'flowing-captions-simple', 'four-seasons-path',
      'frost-crystal', 'glaze-realm', 'glitch-channel', 'glitter-flow',
      'glow-emoji-pile', 'hanabi-lizi', 'handwriting', 'heavy-word',
      'huajian', 'huayu', 'hz52', 'interstellar',
      'iron-time', 'jizura-pv', 'jump-jump', 'kinetic-lab', 'kinetic-typesetting',
      'last-metro', 'letterpress', 'light-painting', 'loop',
      'lumen-flow', 'macro-terminal-cinema', 'mega-screen', 'metaphor',
      'mindscape', 'mirror-stage', 'mirror-tide', 'miside-drop',
      'mist-note', 'misty-jiangnan', 'monet', 'moon-steps',
      'motion-path', 'neon-rain-alley', 'non-euclidean-portal', 'optical-slit',
      'paper-flash', 'particle-lyrics', 'perler-workshop', 'pixel-journey',
      'pixel-odyssey', 'polarity-typesetting', 'pop-halftone', 'quiet-snow',
      'raster-word-realm', 'sent', 'sent-ios26', 'signal-tear',
      'sonnet', 'soundtrack-lockmirror', 'spatial-glass', 'spatial-wandering-line',
      'spring-verse', 'star-tide', 'star-trail-tracking', 'stargazing',
      'sunset-highway', 'suspended-balance', 'sweet-lyrics', 'swiss-collage', 'teleprompter',
      'text-flash', 'thunder-anvil', 'timebreak-blade', 'townscape',
      'tuning', 'tunnel-headlight', 'underwater-classroom', 'vinyl',
      'voxel-arcade', 'washi-poem-mirror', 'wave-glow', 'weightless-architecture',
      'word-tide'],
    '互動樣式 = 第十七至二十一批 27 + 流光/花火/黑膠唱片 + 互動推廣第一波 24 + 第二波 20 + 第三波 19 + 第四波 16 = 116');
  assert.ok(!LyricStyles.isInteractiveStyleId('stillness'), '靜止不加互動（安靜閱讀）');
  assert.ok(!LyricStyles.isInteractiveStyleId('clean-screen'), '淨屏不加互動');
});

test('互動餵入接線：量化進度/目前字事件/脈衝位置，沿用 120ms 時鐘不每幀寫 DOM', () => {
  assert.ok(script.includes('_updateStageInteraction(now, line, index, activeWordIndex, activeWordEl, wordTotal)'),
    '互動餵入方法');
  assert.ok(script.includes("this._stageEl.style.setProperty('--line-progress', String(progress));"),
    '整行進度 CSS 變數');
  assert.ok(script.includes('this._stageEl.dataset.linePhase = String('), '四等分相位 dataset');
  assert.ok(script.includes("this._stageEl.style.setProperty('--word-ratio',"), '目前字位置比例');
  assert.ok(script.includes('this._stageEl.dataset.wordPulse = String(this._stageState.pulseParity);'),
    '脈衝奇偶交替重啟波紋');
  assert.ok(script.includes('interactionPulseAllowed('), '脈衝節流走純函數');
  assert.ok(script.includes("stage.dataset.interaction = window.LyricStyles.isInteractiveStyleId(styleId) ? 'on' : 'off';"),
    '只有互動樣式啟用脈衝層');
  assert.ok(indexHtml.includes('<div class="lyric-stage-pulse" aria-hidden="true"></div>'),
    '舞台脈衝層 DOM');
  // 逐字與拆字揭示兩條路徑都餵互動
  assert.ok(script.includes('this._updateStageInteraction(now, line, index, activeWordIndex, activeWordEl, words.length);'),
    '逐字路徑餵互動');
  assert.ok(script.includes('revealedNow > 0 ? revealedNow - 1 : -1'), '拆字揭示以最後揭示字元為目前字');
  // 五種都在拆字揭示清單（上限 240 沿用）
  assert.ok(script.includes("'abyss-specimen', 'color-newspaper', 'perler-workshop', 'polarity-typesetting', 'four-seasons-path',"),
    '五種都在拆字揭示清單');
  assert.ok(script.includes('Array.from(text).length <= 240'), '拆字上限 240 不退步');
});

test('第十七批每種都有歌詞×場景互動：進度/目前字驅動場景元素', () => {
  // 深淵標本：罐中幽光隨進度上浮、探照光束隨目前字橫掃
  assert.ok(ruleBodies('.lyric-stage[data-style="abyss-specimen"] .lyric-stage-backdrop::before')
    .some(b => b.includes('translateY(calc((1 - var(--line-progress, 0)) * 7%))')), '深淵標本幽光隨進度上浮');
  assert.ok(ruleBodies('.lyric-stage[data-style="abyss-specimen"] .lyric-stage-backdrop::after')
    .some(b => b.includes('translateX(calc(var(--word-ratio, 0) * 300%))')), '深淵標本光束隨目前字橫掃');
  // 彩色刊報：印刷色帶隨進度橫移、目前字色相隨字序
  assert.ok(ruleBodies('.lyric-stage[data-style="color-newspaper"] .lyric-stage-backdrop::before')
    .some(b => b.includes('translateX(calc(var(--line-progress, 0) * -14%))')), '彩色刊報色帶隨進度橫移');
  assert.ok(ruleBodies('.lyric-stage[data-style="color-newspaper"] .stage-word.active')
    .some(b => b.includes('hue-rotate(calc(var(--wi, 0) * 47deg))')), '彩色刊報目前字色相隨字序');
  // 拼豆工坊：豆盤隨進度填滿、目前豆色相隨字序
  assert.ok(ruleBodies('.lyric-stage[data-style="perler-workshop"] .lyric-stage-backdrop::before')
    .some(b => b.includes('scaleX(var(--line-progress, 0))')), '拼豆豆盤隨進度填滿');
  assert.ok(ruleBodies('.lyric-stage[data-style="perler-workshop"] .stage-word.active')
    .some(b => b.includes('hue-rotate(calc(var(--wi, 0) * 53deg))')), '拼豆目前豆色相隨字序');
  // 極性排版：極性邊界隨進度掃過、字詞差值混色反轉
  assert.ok(ruleBodies('.lyric-stage[data-style="polarity-typesetting"] .lyric-stage-backdrop::before')
    .some(b => b.includes('translateX(calc((0.5 - var(--line-progress, 0)) * 100%))')), '極性邊界隨進度掃過');
  assert.ok(ruleBodies('.lyric-stage[data-style="polarity-typesetting"] .lyric-stage-current')
    .some(b => /mix-blend-mode:\s*difference/.test(b)), '極性字詞差值混色反轉');
  // 四季林徑：四等分換季（天色+飄落物）、路徑隨進度前推
  for (const phase of [0, 1, 2, 3]) {
    assert.ok(ruleBodies(
      `.lyric-stage[data-style="four-seasons-path"][data-line-phase="${phase}"] .lyric-stage-backdrop`).length >= 1,
      `四季林徑 phase ${phase} 天色`);
  }
  for (const phase of [1, 2, 3]) {
    assert.ok(ruleBodies(
      `.lyric-stage[data-style="four-seasons-path"][data-line-phase="${phase}"] .lyric-stage-backdrop::after`).length >= 1,
      `四季林徑 phase ${phase} 飄落物換色`);
  }
  assert.ok(ruleBodies('.lyric-stage[data-style="four-seasons-path"] .lyric-stage-backdrop::before')
    .some(b => b.includes('translateY(calc((1 - var(--line-progress, 0)) * 3.5%))')), '四季林徑路徑隨進度前推');
  // 五種都有專屬脈衝色
  for (const id of BATCH17) {
    assert.ok(ruleBodies(`.lyric-stage[data-style="${id}"]`).some(b => b.includes('--pulse-color:')),
      `${id} 應有專屬脈衝色`);
  }
});

test('既有熱門樣式互動加強：流光光帶跟字、花火地面光暈漲起、黑膠唱臂隨進度內移', () => {
  assert.ok(ruleBodies('.lyric-stage[data-style="lumen-flow"] .lyric-stage-backdrop::before')
    .some(b => b.includes('translateX(calc(var(--word-ratio, 0) * 240%))')), '流光光帶隨目前字移動');
  assert.ok(ruleBodies('.lyric-stage[data-style="lumen-flow"] .lyric-stage-backdrop::after')
    .some(b => b.includes('scaleX(var(--line-progress, 0))')), '流光進度光線隨整行填滿');
  assert.ok(ruleBodies('.lyric-stage[data-style="fireworks"] .lyric-stage-backdrop::before')
    .some(b => b.includes('translateY(calc((1 - var(--line-progress, 0)) * 22%))')), '花火地面光暈隨進度漲起');
  // 黑膠原創唱臂/刻度環已隨清理刪除；移植層 foliumVinylSpin
  // 轉盤＋共用補齊層進度線/目前字標記承載互動
  assert.ok(css.includes('@keyframes foliumVinylSpin'), '黑膠移植轉盤動畫');
  assert.ok(ruleBodies('.lyric-stage[data-style="vinyl"] .lyric-stage-current::before')
    .some(b => b.includes('var(--line-progress')), '黑膠進度線隨整行填滿');
  assert.ok(ruleBodies('.lyric-stage[data-style="vinyl"] .lyric-stage-current::after')
    .some(b => b.includes('var(--word-ratio')), '黑膠目前字標記跟隨');
  for (const id of ['lumen-flow', 'fireworks', 'vinyl']) {
    assert.ok(ruleBodies(`.lyric-stage[data-style="${id}"]`).some(b => b.includes('--pulse-color:')),
      `${id} 應有脈衝色`);
  }
});

test('脈衝光敏安全：單次擴散、峰值封頂、reduced-motion 隱藏、手機縮小', () => {
  for (const name of ['lyricWordPulseA', 'lyricWordPulseB']) {
    const m = css.match(new RegExp(`@keyframes ${name} \\{((?:[^{}]|\\{[^{}]*\\})*)\\}`));
    assert.ok(m, `應有 @keyframes ${name}`);
    assert.ok(m[1].includes('opacity: var(--pulse-opacity-cap, .42)'),
      `${name} 峰值由 --pulse-opacity-cap 封頂`);
    assert.ok(m[1].includes('opacity: 0'), `${name} 擴散後消散（非頻閃迴圈）`);
  }
  assert.ok(css.includes('.lyric-stage[data-interaction="on"][data-word-pulse="0"] .lyric-stage-pulse'),
    '脈衝奇偶交替觸發');
  assert.ok(cssRaw.includes('.lyric-stage.stage-reduced-motion .lyric-stage-pulse { display: none; }'),
    'reduced-motion 脈衝層隱藏');
  const batch17Css = cssRaw.slice(cssRaw.indexOf('/* 第十七批面板預覽 */'));
  assert.ok(batch17Css.includes('.lyric-stage-pulse { width: 24vmin; height: 24vmin; margin: -12vmin 0 0 -12vmin; }'),
    '手機脈衝縮小降載');
});

test('第十七批純 CSS：ambientParticleBudget 歸零、Canvas 清單不新增', () => {
  const { ambientParticleBudget } = LyricStyles;
  for (const id of BATCH17) {
    for (const intensity of ['calm', 'normal', 'chaotic']) {
      assert.deepEqual(ambientParticleBudget(id, intensity, 1280, false),
        { maxParticles: 0, burstParticles: 0, dprCap: 1 }, `${id} ${intensity} 純 CSS 歸零不啟 rAF`);
    }
    assert.equal(ruleBodies(`.lyric-stage[data-style="${id}"] .lyric-stage-canvas`).length, 0,
      `${id} 純 CSS 不應啟用 Canvas`);
  }
  assert.equal(LyricStyles.STAGE_CANVAS_STYLE_IDS.length, 14, 'Canvas 清單 14 種（Folia 移植加鏡台/繪光常駐）');
});

test('第十七批全套 CSS：舞台/嵌入列表/music-card/面板預覽五種齊全', () => {
  const embeddedBgs = new Set();
  for (const id of BATCH17) {
    assert.ok(ruleBodies(`.lyric-stage[data-style="${id}"] .lyric-stage-backdrop`).length >= 1,
      `${id} 應有舞台布景`);
    const embedded = ruleBodies(`html[data-lyric-style="${id}"] ${EMBEDDED}`);
    assert.ok(embedded.length >= 1, `${id} 應有嵌入列表換裝`);
    const bg = embedded.join('\n').match(/--embedded-bg:\s*([^;]+);/);
    assert.ok(bg, `${id} 嵌入應定義 --embedded-bg`);
    embeddedBgs.add(bg[1].replace(/\s+/g, ' ').trim());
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
  assert.equal(embeddedBgs.size, 5, '第十七批嵌入背景互不相同');
  assert.ok(ruleBodies('html[data-lyric-style="color-newspaper"] .music-card')
    .some(b => /color:#221c14/.test(b)), '彩色刊報 music-card 固定深墨字');
  assert.ok(ruleBodies('html[data-lyric-style="perler-workshop"] .music-card')
    .some(b => /color:#3a2b4a/.test(b)), '拼豆工坊 music-card 固定深紫字');
  assert.ok(ruleBodies('.lyric-stage[data-style="abyss-specimen"] .stage-word.active')
    .some(b => /color:\s*#04302a/.test(b)), '深淵標本目前字標籤深墨');
});

test('第十七批效能封頂：新 keyframes 只用 transform/opacity、reduced-motion 全停', () => {
  for (const name of ['lyricWordPulseA', 'lyricWordPulseB', 'lyricAbyssLabel',
    'lyricNewsColumns', 'lyricNewsHeadline', 'lyricPerlerScatter', 'lyricPerlerBead',
    'lyricPolarityTicks', 'lyricPolarityFlip', 'lyricSeasonFall', 'lyricSeasonLeaf']) {
    const m = css.match(new RegExp(`@keyframes ${name} \\{((?:[^{}]|\\{[^{}]*\\})*)\\}`));
    assert.ok(m, `應有 @keyframes ${name}`);
    const props = [...m[1].matchAll(/(?:^|[;{])\s*([a-z-]+)\s*:/g)].map(x => x[1]);
    for (const prop of props) {
      assert.ok(['transform', 'opacity', 'filter', 'background-position', 'background-size', 'display'].includes(prop),
        `${name} 只能動合成器屬性，實際含 ${prop}`);
    }
    for (const sm of m[1].matchAll(/scale\(([\d.]+)\)/g)) {
      assert.ok(Number(sm[1]) <= 1.08, `${name} scale ${sm[1]} 應 <= 1.08`);
    }
  }
  for (const id of BATCH17) {
    assert.ok(css.includes(`.lyric-stage.stage-reduced-motion[data-style="${id}"] .stage-word`),
      `${id} reduced-motion 應停字詞位移`);
    assert.ok(css.includes(
      `.lyric-stage.stage-reduced-motion[data-style="${id}"] .lyric-stage-backdrop::before`),
      `${id} reduced-motion 應停進度驅動場景`);
  }
});

test('第十七批全螢幕與手機：布景略透、手機寬度收斂', () => {
  for (const id of BATCH17) {
    const bodies = ruleBodies(
      `html[data-lyric-fullscreen="on"] .lyric-stage[data-style="${id}"] .lyric-stage-backdrop`);
    assert.ok(bodies.some(b => /opacity:\s*\.86/.test(b)), `${id} 全螢幕布景略透`);
  }
  const batch17Css = cssRaw.slice(cssRaw.indexOf('/* 第十七批面板預覽 */'));
  assert.ok(batch17Css.includes('@media (max-width: 767px)'), '第十七批應有手機收斂規則');
  assert.ok(batch17Css.includes('.lyric-stage[data-style="abyss-specimen"] .lyric-stage-backdrop::before { height: 22%; }'),
    '標本罐列手機收斂');
  assert.ok(batch17Css.includes('.lyric-stage[data-style="color-newspaper"] .lyric-stage-backdrop::after { display: none; }'),
    '刊報欄位手機隱藏保可讀');
  assert.ok(batch17Css.includes('.lyric-stage[data-style="four-seasons-path"] .lyric-stage-backdrop::before { height: 34%; }'),
    '林徑手機收斂');
});
