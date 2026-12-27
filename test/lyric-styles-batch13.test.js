'use strict';

// 第十三批歌詞樣式（雷暴雲砧/煙雨江南/98 磁帶記憶/落日公路/
// 波普網點，累計 119 implemented；planned 0）：五種純 CSS、
// 無新增 Canvas/rAF（預算歸零），雷暴閃電長週期單次短暫亮起
// 不頻閃（光敏安全），CSS/JS 審計（舞台/嵌入列表/music-card/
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

const BATCH13 = ['thunder-anvil', 'misty-jiangnan', 'cassette-98', 'sunset-highway', 'pop-halftone'];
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

test('第十三批註冊表：五種 implemented（origin folia-mod）、累計 119 implemented、planned 0 即將推出', () => {
  for (const id of BATCH13) {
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

test('第十三批純 CSS：ambientParticleBudget 五種歸零、Canvas 清單不新增', () => {
  const { ambientParticleBudget } = LyricStyles;
  for (const id of BATCH13) {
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
    ['bioluminescence', 'code-rain', 'embers', 'glitter-flow', 'light-painting', 'mirror-stage', 'quiet-snow', 'underwater-classroom']);
});

test('第十三批全套 CSS：舞台/嵌入列表/music-card/面板預覽五種齊全', () => {
  const embeddedBgs = new Set();
  for (const id of BATCH13) {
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
  assert.equal(embeddedBgs.size, 5, '第十三批嵌入背景互不相同');
  // 固定淺底樣式固定深墨字保對比
  assert.ok(ruleBodies('html[data-lyric-style="misty-jiangnan"] .music-card')
    .some(b => /color:#22352e/.test(b)), '煙雨 music-card 固定深墨字');
  assert.ok(ruleBodies('html[data-lyric-style="cassette-98"] .music-card')
    .some(b => /color:#33261a/.test(b)), '磁帶 music-card 固定深墨字');
  assert.ok(ruleBodies('html[data-lyric-style="pop-halftone"] .music-card')
    .some(b => /color:#191919/.test(b)), '波普 music-card 固定深墨字');
  assert.ok(ruleBodies('.lyric-stage[data-style="pop-halftone"] .stage-word.active')
    .some(b => /color:\s*#141414/.test(b)), '波普目前字固定黑字');
});

test('雷暴閃電光敏安全：長週期單次短暫亮起、強度控制頻率與亮度、reduced 不亮', () => {
  const bolt = ruleBodies('.lyric-stage[data-style="thunder-anvil"] .lyric-stage-backdrop::after')
    .join('\n');
  assert.ok(/animation:\s*lyricThunderBolt calc\(14s \/ var\(--stage-motion,1\)\) linear infinite/.test(bolt),
    '閃電週期 14s 除以強度 motionScale');
  assert.ok(/opacity:\s*0;/.test(bolt), '閃電預設不亮');
  const m = css.match(/@keyframes lyricThunderBolt \{([\s\S]*?)\n\}/);
  assert.ok(m, '應有 @keyframes lyricThunderBolt');
  // 單一峰值：只有 89% 一處非零 opacity，其餘關鍵格皆 0（不頻閃）
  const frames = [...m[1].matchAll(/([\d%,\s]+)\{([^}]*)\}/g)];
  const lit = frames.filter(f => !/opacity:\s*0;/.test(f[2]));
  assert.equal(lit.length, 1, '每週期只有單次亮起');
  assert.ok(lit[0][1].includes('89%'), '亮起在週期 89% 處短暫出現');
  assert.ok(/opacity:\s*calc\(\.6 \* var\(--stage-glow,\.75\)\)/.test(lit[0][2]),
    '峰值亮度由 --stage-glow 封頂 0.6');
  // 強度：calm 週期最長、chaotic 最短（仍約 8 秒一次），亮度 calm 最低
  const period = i => 14 / LyricStyles.intensityParams(i).motionScale;
  assert.ok(period('calm') > 30, `calm 閃電週期約 31 秒（實際 ${period('calm').toFixed(1)}）`);
  assert.equal(period('normal'), 14);
  assert.ok(period('chaotic') > 8 && period('chaotic') < 9,
    `chaotic 閃電週期約 8 秒（實際 ${period('chaotic').toFixed(1)}）`);
  const peak = i => 0.6 * LyricStyles.intensityParams(i).glow;
  assert.ok(peak('calm') < peak('normal') && peak('normal') < peak('chaotic') && peak('chaotic') <= 0.6,
    '峰值亮度隨強度且封頂 0.6');
  assert.ok(css.includes('.lyric-stage.stage-reduced-motion[data-style="thunder-anvil"] .lyric-stage-backdrop::after { opacity: 0 !important; }'),
    'reduced-motion 閃電完全不亮');
});

test('第十三批渲染接線：五種拆字揭示（上限 240 沿用）', () => {
  assert.ok(script.includes("'thunder-anvil', 'misty-jiangnan', 'cassette-98', 'sunset-highway', 'pop-halftone'"),
    '五種都在拆字揭示清單');
  assert.ok(script.includes('Array.from(text).length <= 240'), '拆字上限 240 不退步');
});

test('第十三批效能封頂：新 keyframes 只用 transform/opacity、reduced-motion 全停', () => {
  for (const name of ['lyricThunderCloud', 'lyricThunderBolt', 'lyricThunderGlow',
    'lyricJiangnanMist', 'lyricJiangnanInk', 'lyricCassetteReel', 'lyricCassetteMark',
    'lyricSunsetSink', 'lyricSunsetRoad', 'lyricSunsetGlow', 'lyricPopBurst', 'lyricPopPop']) {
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
  for (const id of BATCH13) {
    assert.ok(css.includes(`.lyric-stage.stage-reduced-motion[data-style="${id}"] .stage-word`),
      `${id} reduced-motion 應停字詞位移`);
  }
});

test('第十三批全螢幕與手機：布景略透、手機寬度收斂', () => {
  for (const id of BATCH13) {
    const bodies = ruleBodies(
      `html[data-lyric-fullscreen="on"] .lyric-stage[data-style="${id}"] .lyric-stage-backdrop`);
    assert.ok(bodies.some(b => /opacity:\s*\.86/.test(b)), `${id} 全螢幕布景略透`);
  }
  const batch13Css = cssRaw.slice(cssRaw.indexOf('/* 第十三批面板預覽 */'));
  assert.ok(batch13Css.includes('@media (max-width: 767px)'), '第十三批應有手機收斂規則');
  assert.ok(batch13Css.includes('.lyric-stage[data-style="thunder-anvil"] .lyric-stage-backdrop::after { right: 4%; width: 9vmin; height: 36vmin; }'),
    '閃電手機收斂不擋字');
  assert.ok(batch13Css.includes('.lyric-stage[data-style="cassette-98"] .lyric-stage-backdrop::before { left: 6%; }'),
    '磁帶轉輪手機收斂');
  assert.ok(batch13Css.includes('.lyric-stage[data-style="sunset-highway"] .lyric-stage-backdrop::before { width: 46vmin; height: 46vmin; bottom: 15%; }'),
    '落日手機收斂');
});
