'use strict';

// 第十六批歌詞樣式（煙花/末日高架/紙頁快閃/運動路徑/星軌跟拍/
// 鏡潮，累計 112 implemented；planned 0）：煙花共用既有
// Canvas/rAF（ambientParticleBudget 預算封頂），升空彈自底部
// 升至高空綻成大輪菊垂柳，與花火的換句/目前字原地小綻放
// 明確區隔；其餘五種純 CSS 預算歸零。紙頁快閃光敏安全：
// 欄位刷新長週期慢速明暗、峰值亮度封頂、換頁只在換句硬切
// 一次，不做頻閃迴圈，reduced-motion 停用刷新與硬切。
// CSS/JS 審計（舞台/嵌入列表/music-card/面板預覽全套、
// 動畫只用 transform/opacity）。

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const LyricStyles = require('../public/js/modules/lyric-styles.js');
const publicDir = path.join(__dirname, '..', 'public');
const cssRaw = fs.readFileSync(path.join(publicDir, 'styles.css'), 'utf8');
const css = cssRaw.replace(/\/\*[\s\S]*?\*\//g, '');
const script = fs.readFileSync(path.join(publicDir, 'script.js'), 'utf8');

const BATCH16 = ['hanabi-lizi', 'doomsday-viaduct', 'paper-flash', 'motion-path', 'star-trail-tracking', 'mirror-tide'];
const CSS_ONLY = BATCH16.filter(id => id !== 'hanabi-lizi');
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

test('第十六批註冊表：六種 implemented（origin folia-mod）、累計 112 implemented、planned 0 即將推出', () => {
  for (const id of BATCH16) {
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

test('煙花 Canvas 預算：桌面三段上限與單發星數、手機降載 55%、DPR、reduced-motion 歸零', () => {
  const { ambientParticleBudget } = LyricStyles;
  assert.deepEqual(['calm', 'normal', 'chaotic'].map(i =>
    ambientParticleBudget('hanabi-lizi', i, 1280, false).maxParticles),
    [90, 150, 230], '桌面粒子上限 calm/normal/chaotic');
  assert.deepEqual(['calm', 'normal', 'chaotic'].map(i =>
    ambientParticleBudget('hanabi-lizi', i, 1280, false).burstParticles),
    [34, 54, 80], '單發大輪菊星數 calm/normal/chaotic');
  for (const intensity of ['calm', 'normal', 'chaotic']) {
    const desktop = ambientParticleBudget('hanabi-lizi', intensity, 1280, false);
    const mobile = ambientParticleBudget('hanabi-lizi', intensity, 390, false);
    assert.equal(mobile.maxParticles, Math.floor(desktop.maxParticles * 0.55),
      `${intensity} 手機上限降載 55%`);
    assert.equal(mobile.burstParticles, Math.max(6, Math.floor(desktop.burstParticles * 0.55)),
      `${intensity} 手機單發星數降載 55%`);
    assert.deepEqual(ambientParticleBudget('hanabi-lizi', intensity, 1280, true),
      { maxParticles: 0, burstParticles: 0, dprCap: 1 }, `${intensity} reduced-motion 歸零不啟 rAF`);
  }
  assert.equal(ambientParticleBudget('hanabi-lizi', 'calm', 1280, false).dprCap, 1.5);
  assert.equal(ambientParticleBudget('hanabi-lizi', 'normal', 1280, false).dprCap, 2);
  assert.equal(ambientParticleBudget('hanabi-lizi', 'chaotic', 1280, false).dprCap, 2);
  assert.equal(ambientParticleBudget('hanabi-lizi', 'normal', 767, false).maxParticles,
    Math.floor(150 * 0.55), '767px 降載');
  assert.equal(ambientParticleBudget('hanabi-lizi', 'normal', 768, false).maxParticles,
    150, '768px 為降載門檻');
  assert.ok(ruleBodies('.lyric-stage[data-style="hanabi-lizi"] .lyric-stage-canvas')
    .some(b => /opacity:\s*1/.test(b)), '煙花應啟用共用 Canvas');
  assert.ok(css.includes('.lyric-stage.stage-reduced-motion[data-style="hanabi-lizi"] .lyric-stage-canvas { display: none; }'),
    'reduced-motion 煙花畫布隱藏');
});

test('第十六批其餘五種純 CSS：ambientParticleBudget 歸零、Canvas 清單只新增煙花', () => {
  const { ambientParticleBudget } = LyricStyles;
  for (const id of CSS_ONLY) {
    for (const intensity of ['calm', 'normal', 'chaotic']) {
      assert.deepEqual(ambientParticleBudget(id, intensity, 1280, false),
        { maxParticles: 0, burstParticles: 0, dprCap: 1 }, `${id} ${intensity} 純 CSS 歸零不啟 rAF`);
      assert.deepEqual(ambientParticleBudget(id, intensity, 390, true),
        { maxParticles: 0, burstParticles: 0, dprCap: 1 }, `${id} reduced-motion 歸零`);
    }
    assert.equal(ruleBodies(`.lyric-stage[data-style="${id}"] .lyric-stage-canvas`).length, 0,
      `${id} 純 CSS 不應啟用 Canvas`);
  }
  assert.deepEqual([...LyricStyles.STAGE_CANVAS_STYLE_IDS].sort(),
    ['bioluminescence', 'chainsaw-sparks', 'code-rain', 'electro-etch', 'embers', 'fireworks', 'glitter-flow', 'hanabi-lizi', 'iron-time', 'light-painting', 'mirror-stage', 'particle-lyrics', 'quiet-snow', 'underwater-classroom']);
  assert.deepEqual([...LyricStyles.AMBIENT_PARTICLE_STYLE_IDS].sort(),
    ['bioluminescence', 'code-rain', 'embers', 'glitter-flow', 'light-painting', 'mirror-stage', 'quiet-snow', 'underwater-classroom'],
    '煙花是升空彈型非常駐，ambient 清單不新增');
});

test('煙花與花火區隔：升空彈自底部升至高空綻大輪菊垂柳、不綁目前字', () => {
  // 發射：換句一發 + 整行四分點各一發，不在目前字切換/拆字揭示觸發
  assert.ok(script.includes("if (styleId === 'hanabi-lizi' && !isInterlude && text) this._burstStageParticles(null, 1);"),
    '換句發射升空彈');
  assert.ok(script.includes('_updateHanabiShells(now, line, index)'), '四分點發射接線');
  assert.ok(script.includes('Math.floor(bucket / 5) > Math.floor(prev / 5)'),
    '整行 25%/50%/75% 跨格才發射');
  assert.ok(!script.includes("styleId === 'hanabi-lizi') {\n                    this._burstStageParticles(word.el"),
    '煙花不在目前字位置綻放（與花火區隔）');
  // 升空彈物理：底部起飛、高空引信、大輪菊等角均布、垂柳拖尾
  assert.ok(script.includes("kind: 'shell'"), '升空彈粒子種類');
  assert.ok(script.includes('const startY = fx.height * 0.98;'), '自舞台底部發射');
  assert.ok(script.includes('const apexY = fx.height * (0.16 + Math.random() * 0.14);'),
    '升至高空 16%–30% 才綻放');
  assert.ok(script.includes("kind: 'willow'"), '垂柳星粒子種類');
  assert.ok(script.includes('pendingSpawns'), '綻放星併入並封頂（不被 filter 覆蓋）');
  assert.ok(script.includes("if (p.life <= 0 && p.kind !== 'shell') return false;"),
    '升空彈引信燒完進綻放分支、不直接消散');
  assert.ok(script.includes("'bioluminescence', 'chainsaw-sparks', 'underwater-classroom', 'hanabi-lizi']"),
    'Canvas fallback 清單含煙花（共用同一張畫布與 rAF）');
});

test('第十六批全套 CSS：舞台/嵌入列表/music-card/面板預覽六種齊全', () => {
  const embeddedBgs = new Set();
  for (const id of BATCH16) {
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
  assert.equal(embeddedBgs.size, 6, '第十六批嵌入背景互不相同');
  // 固定底色 music-card 固定文字色、淺色標籤上固定深墨字保對比
  assert.ok(ruleBodies('html[data-lyric-style="paper-flash"] .music-card')
    .some(b => /color:#211d16/.test(b)), '紙頁快閃 music-card 固定深墨字');
  assert.ok(ruleBodies('html[data-lyric-style="motion-path"] .music-card')
    .some(b => /color:#173a3a/.test(b)), '運動路徑 music-card 固定深青字');
  assert.ok(ruleBodies('.lyric-stage[data-style="hanabi-lizi"] .stage-word.active')
    .some(b => /color:\s*#33200a/.test(b)), '煙花目前字固定深墨');
  assert.ok(ruleBodies('.lyric-stage[data-style="paper-flash"] .stage-word.active')
    .some(b => /color:\s*#fbf6e9/.test(b)), '紙頁快閃目前字黑底亮字');
  assert.ok(ruleBodies('.lyric-stage[data-style="mirror-tide"] .lyric-stage-current')
    .some(b => /-webkit-box-reflect:\s*below/.test(b)), '鏡潮目前句鏡面倒影');
});

test('光敏安全：紙頁快閃長週期慢刷新、峰值亮度封頂、換頁只硬切一次、reduced-motion 停用', () => {
  const m = css.match(/@keyframes lyricPaperRefresh \{([\s\S]*?)\n\}/);
  assert.ok(m, '應有 @keyframes lyricPaperRefresh');
  assert.ok(m[1].includes('opacity: calc(.52 * var(--stage-glow,.75))'),
    '欄位刷新峰值亮度 0.52 × --stage-glow 封頂');
  const frames = [...m[1].matchAll(/([\w%,\s]+)\{([^}]*)\}/g)];
  assert.equal(frames.length, 2, '欄位刷新只有起訖兩格慢速明暗、無頻閃迴圈');
  const columns = ruleBodies('.lyric-stage[data-style="paper-flash"] .lyric-stage-backdrop::before')
    .join('\n');
  assert.ok(/animation:\s*lyricPaperRefresh calc\(16s \/ var\(--stage-motion,1\)\) ease-in-out infinite alternate/.test(columns),
    '刷新週期 16s 除以強度 motionScale（calm 約 36 秒、chaotic 約 9.4 秒一來回）');
  const period = i => 16 / LyricStyles.intensityParams(i).motionScale;
  assert.ok(period('calm') > 35 && period('chaotic') > 9,
    '刷新週期隨強度但最快仍逾 9 秒，不頻閃');
  const peak = i => 0.52 * LyricStyles.intensityParams(i).glow;
  assert.ok(peak('calm') < peak('normal') && peak('normal') < peak('chaotic') && peak('chaotic') <= 0.52,
    '刷新峰值亮度隨強度且封頂 0.52');
  // 換頁硬切只在換句進場一次（stage-enter 120ms），非迴圈
  assert.ok(ruleBodies('.lyric-stage[data-style="paper-flash"] .lyric-stage-current.stage-enter')
    .some(b => /animation-duration:\s*120ms/.test(b)), '換頁硬切 120ms 單次進場');
  assert.ok(css.includes('.lyric-stage.stage-reduced-motion[data-style="paper-flash"] .lyric-stage-current.stage-enter { animation: none !important; }'),
    'reduced-motion 紙頁快閃停用換頁硬切');
  // 星軌/鏡潮光暈同樣慢呼吸峰值封頂
  for (const [name, cap] of [['lyricStarTrailTurn', '.62'], ['lyricMirrorTide', '.6'], ['lyricHanabiHalo', '.52']]) {
    const km = css.match(new RegExp(`@keyframes ${name} \\{([\\s\\S]*?)\\n\\}`));
    assert.ok(km, `應有 @keyframes ${name}`);
    assert.ok(km[1].includes(`opacity: calc(${cap} * var(--stage-glow,.75))`),
      `${name} 峰值亮度 ${cap} × --stage-glow 封頂`);
  }
});

test('第十六批渲染接線：六種拆字揭示（上限 240 沿用）', () => {
  assert.ok(script.includes("'hanabi-lizi', 'doomsday-viaduct', 'paper-flash', 'motion-path', 'star-trail-tracking', 'mirror-tide',"),
    '六種都在拆字揭示清單');
  assert.ok(script.includes('Array.from(text).length <= 240'), '拆字上限 240 不退步');
});

test('第十六批效能封頂：新 keyframes 只用 transform/opacity、reduced-motion 全停', () => {
  for (const name of ['lyricHanabiHalo', 'lyricHanabiSkyline', 'lyricHanabiSpark',
    'lyricViaductDeck', 'lyricViaductPiers', 'lyricViaductSign',
    'lyricPaperRefresh', 'lyricPaperStamp', 'lyricPaperHeadline',
    'lyricPathSlide', 'lyricPathSlideAlt', 'lyricPathNode',
    'lyricStarTrailTurn', 'lyricStarTrailFrame', 'lyricStarTrailStar',
    'lyricMirrorTide', 'lyricMirrorMoon', 'lyricMirrorBob']) {
    const m = css.match(new RegExp(`@keyframes ${name} \\{([\\s\\S]*?)\\n\\}`));
    assert.ok(m, `應有 @keyframes ${name}`);
    const props = [...m[1].matchAll(/(?:^|[;{])\s*([a-z-]+)\s*:/g)].map(x => x[1]);
    for (const prop of props) {
      assert.ok(['transform', 'opacity'].includes(prop),
        `${name} 只能動 transform/opacity，實際含 ${prop}`);
    }
    for (const sm of m[1].matchAll(/scale\(([\d.]+)\)/g)) {
      assert.ok(Number(sm[1]) <= 1.08, `${name} scale ${sm[1]} 應 <= 1.08`);
    }
  }
  assert.ok(cssRaw.includes('@media (prefers-reduced-motion: reduce)'));
  for (const id of BATCH16) {
    assert.ok(css.includes(`.lyric-stage.stage-reduced-motion[data-style="${id}"] .stage-word`),
      `${id} reduced-motion 應停字詞位移`);
  }
});

test('第十六批全螢幕與手機：布景略透、手機寬度收斂', () => {
  for (const id of BATCH16) {
    const bodies = ruleBodies(
      `html[data-lyric-fullscreen="on"] .lyric-stage[data-style="${id}"] .lyric-stage-backdrop`);
    assert.ok(bodies.some(b => /opacity:\s*\.86/.test(b)), `${id} 全螢幕布景略透`);
  }
  const batch16Css = cssRaw.slice(cssRaw.indexOf('/* 第十六批面板預覽 */'));
  assert.ok(batch16Css.includes('@media (max-width: 767px)'), '第十六批應有手機收斂規則');
  assert.ok(batch16Css.includes('.lyric-stage[data-style="hanabi-lizi"] .lyric-stage-backdrop::after { height: 13%; }'),
    '煙花天際線手機收斂');
  assert.ok(batch16Css.includes('.lyric-stage[data-style="doomsday-viaduct"] .lyric-stage-backdrop::before { top: 10%; height: 19%; }'),
    '斷裂橋面手機收斂');
  assert.ok(batch16Css.includes('.lyric-stage[data-style="star-trail-tracking"] .lyric-stage-backdrop::after { left: 4%; right: 4%; top: 7%; bottom: 7%; }'),
    '取景框手機收斂');
  assert.ok(batch16Css.includes('.lyric-stage[data-style="mirror-tide"] .lyric-stage-current { margin-bottom: clamp(18px, 4.5vh, 40px); }'),
    '鏡潮倒影間距手機收斂');
});
