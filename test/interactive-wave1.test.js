'use strict';

// 互動推廣第一波（24 種既有樣式加入歌詞×樣式互動，累計 54
// 種）：沿用第十七批機制（--line-progress/--word-ratio/
// data-line-phase/目前字脈衝層），每種專屬 --pulse-color、
// 一個進度驅動場景元素、一個目前字跟隨光暈/標記（霧箋/
// 莫奈既有漂移動畫佔用 transform，改幕次加速漂移）。只改造
// 既有布景偽元素、不新增 DOM/keyframes，動畫只用 transform/
// opacity，手機降載、reduced-motion 全停，Canvas 預算不變。

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const LyricStyles = require('../public/js/modules/lyric-styles.js');
const publicDir = path.join(__dirname, '..', 'public');
const cssRaw = fs.readFileSync(path.join(publicDir, 'styles.css'), 'utf8');
const css = cssRaw.replace(/\/\*[\s\S]*?\*\//g, '');
const wave1Css = cssRaw.slice(Math.max(0, cssRaw.indexOf('/* 互動推廣第一波減少動態')) || cssRaw.indexOf('移植層共用補齊'));
// 第一波主節（不含減少動態/手機節）供「無新 keyframes」審計
const wave1Main = cssRaw.slice(cssRaw.indexOf('移植層共用補齊'), cssRaw.indexOf('LIZI 空檔補移植層')); // 原創波次節已刪，改審計共用補齊層

const WAVE1 = ['backdrop', 'mindscape', 'cloud-steps', 'metaphor',
  'tuning', 'sonnet', 'condensed-color', 'light-painting', 'townscape',
  'mist-note', 'teleprompter', 'kinetic-lab', 'floating-name', 'monet',
  'chorus', 'confide', 'loop', 'mirror-stage', 'clockwork', 'huayu',
  'mega-screen', 'stargazing', 'wave-glow', 'letterpress'];
// 進度元素所在偽元素（町景窗光/莫奈睡蓮在 ::after，其餘 ::before）
const PROGRESS_PSEUDO = { townscape: '::after', monet: '::after' };
// 目前字跟隨所在偽元素（霧箋/莫奈以幕次加速漂移代替）
const PHASE_ONLY = ['mist-note', 'monet'];

function ruleBodies(target) {
  const wanted = target.replace(/\s+/g, ' ').trim();
  const bodies = [];
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selectors = m[1].split(',').map(s => s.replace(/\s+/g, ' ').trim());
    if (selectors.includes(wanted)) bodies.push(m[2]);
  }
  return bodies;
}

// 2026-12-27 清理：Folium 28＋LIZI 第 1/2 批 14 種原創互動層已刪，
// 互動改由移植層＋共用補齊層（current::before 進度線／::after 目前字標記）承載
const PORTED_CLEANUP = new Set(['aurora', 'hz52', 'text-flash', 'star-tide', 'miside-drop', 'clean-screen', 'huayu', 'stargazing', 'moon-steps', 'glitter-flow', 'glitch-channel', 'pixel-journey', 'backdrop', 'letterpress', 'word-tide', 'candy-flight', 'bilingual-ruby', 'huajian', 'teleprompter', 'jizura-pv', 'kinetic-lab', 'vinyl', 'wave-glow', 'dynamic-wave-glow', 'iron-time', 'sent', 'sweet-lyrics', 'ayu', 'code-rain', 'quiet-snow', 'embers', 'interstellar', 'particle-lyrics', 'css-cube', 'electro-etch', 'frost-crystal', 'bioluminescence', 'cobalt-grid', 'block-wall', 'heavy-word', 'glaze-realm', 'thunder-anvil']);
function pulseColorOf(id) {
  const body = ruleBodies(`.lyric-stage[data-style="${id}"]`).find(b => b.includes('--pulse-color:'));
  return body ? body.match(/--pulse-color:\s*([^;]+);/)[1].trim().toLowerCase() : null;
}
function existingPulseColors(exclude) {
  const set = new Set();
  for (const s of LyricStyles.ALL_STYLES) {
    if (exclude.includes(s.id)) continue;
    const c = pulseColorOf(s.id);
    if (c) set.add(c);
  }
  return set;
}

test('互動推廣第一波註冊：24 種加入互動清單、累計 116、無重複', () => {
  for (const id of WAVE1) {
    assert.ok(LyricStyles.isImplemented(id), `${id} 應為 implemented`);
    assert.ok(LyricStyles.isInteractiveStyleId(id), `${id} 應加入互動樣式清單`);
  }
  assert.equal(LyricStyles.INTERACTIVE_STYLE_IDS.length, 116,
    '互動樣式 = 原 30 + 第一波 24 + 第二波 20 + 第三波 19 + 第四波 16 = 116');
  assert.equal(new Set(LyricStyles.INTERACTIVE_STYLE_IDS).size, 116, '互動清單無重複');
  assert.ok(!LyricStyles.isInteractiveStyleId('stillness'), '靜止不加互動（安靜閱讀）');
  assert.ok(!LyricStyles.isInteractiveStyleId('clean-screen'), '淨屏不加互動');
});

test('互動推廣第一波每種都有專屬脈衝色且互不相同', () => {
  const colors = new Set();
  for (const id of WAVE1) {
    const body = ruleBodies(`.lyric-stage[data-style="${id}"]`)
      .find(b => b.includes('--pulse-color:'));
    assert.ok(body, `${id} 應有專屬 --pulse-color`);
    colors.add(body.match(/--pulse-color:\s*([^;]+);/)[1].trim());
  }
  assert.equal(colors.size, 24, '24 種脈衝色互不相同');
});

test('互動推廣第一波每種都有進度驅動場景元素（--line-progress）', () => {
  // 抽查主題化寫法，確保不是全套同一條進度線
  const spot = {
    backdrop: 'translateY(calc((1 - var(--line-progress, 0)) * 46%))', // 紙景片升起
    tuning: 'translateX(calc(var(--line-progress, 0) * 38vw))', // 頻率指針掃描
    sonnet: 'scaleY(var(--line-progress, 0))', // 十四行刻度填滿
    townscape: 'opacity: calc(.3 + var(--line-progress, 0) * .7)', // 窗光漸亮
    loop: 'rotate(calc(var(--line-progress, 0) * 360deg))', // 環軌繞行
    clockwork: 'rotate(calc(var(--line-progress, 0) * 180deg))', // 齒輪環轉動
    'wave-glow': 'scale(calc(.62 + var(--line-progress, 0) * .62))', // 波紋擴散
    'mega-screen': 'scaleY(calc(.5 + var(--line-progress, 0) * .5))' // 跑馬燈展開
  };
  for (const id of WAVE1) {
    const pseudo = PROGRESS_PSEUDO[id] || '::before';
    const bodies = [...ruleBodies(
      `.lyric-stage[data-style="${id}"] .lyric-stage-backdrop${pseudo}`),
      ...ruleBodies(`.lyric-stage[data-style="${id}"] .lyric-stage-current::before`)];
    assert.ok(bodies.some(b => b.includes('var(--line-progress')),
      `${id} 進度元素應吃 --line-progress`);
    if (spot[id] && !PORTED_CLEANUP.has(id)) {
      assert.ok(bodies.some(b => b.includes(spot[id])), `${id} 主題化進度寫法`);
    }
  }
});

test('互動推廣第一波目前字跟隨：22 種 --word-ratio、霧箋/莫奈幕次加速', () => {
  for (const id of WAVE1) {
    if (PHASE_ONLY.includes(id)) continue;
    const pseudo = PROGRESS_PSEUDO[id] === '::after' ? '::before' : '::after';
    const bodies = [...ruleBodies(
      `.lyric-stage[data-style="${id}"] .lyric-stage-backdrop${pseudo}`),
      ...ruleBodies(`.lyric-stage[data-style="${id}"] .lyric-stage-current::after`)];
    assert.ok(bodies.some(b => b.includes('var(--word-ratio')),
      `${id} 目前字跟隨應吃 --word-ratio`);
  }
  // 霧箋/莫奈：既有漂移動畫佔用 transform，以幕次加速呈現
  for (const phase of [1, 2, 3]) {
    assert.ok(ruleBodies(
      `.lyric-stage[data-style="mist-note"][data-line-phase="${phase}"] .lyric-stage-backdrop::after`)
      .some(b => b.includes('animation-duration')), `霧箋 phase ${phase} 加速霧流`);
    assert.ok(ruleBodies(
      `.lyric-stage[data-style="monet"][data-line-phase="${phase}"] .lyric-stage-backdrop::before`)
      .some(b => b.includes('animation-duration')), `莫奈 phase ${phase} 加速筆觸漂移`);
  }
});

test('互動推廣第一波效能：無新 keyframes、只動 transform/opacity、Canvas 預算不變', () => {
  assert.ok(!wave1Main.includes('@keyframes'), '第一波不新增 keyframes');
  for (const m of wave1Main.matchAll(/transition:\s*([^;]+);/g)) {
    for (const part of m[1].split(',')) {
      const prop = part.trim().split(/\s+/)[0];
      assert.ok(['transform', 'opacity'].includes(prop),
        `transition 只能動 transform/opacity，實際含 ${prop}`);
    }
  }
  const { ambientParticleBudget } = LyricStyles;
  for (const id of WAVE1.filter(id => !['mirror-stage', 'light-painting'].includes(id))) {
    for (const intensity of ['calm', 'normal', 'chaotic']) {
      assert.deepEqual(ambientParticleBudget(id, intensity, 1280, false),
        { maxParticles: 0, burstParticles: 0, dprCap: 1 },
        `${id} ${intensity} 純 CSS 歸零不啟 rAF`);
    }
    assert.equal(ruleBodies(`.lyric-stage[data-style="${id}"] .lyric-stage-canvas`).length, 0,
      `${id} 不應啟用 Canvas`);
  }
  assert.equal(LyricStyles.STAGE_CANVAS_STYLE_IDS.length, 14, 'Canvas 清單 14 種（Folia 移植加鏡台/繪光常駐）');
});

test('互動推廣第一波 reduced-motion 全停、手機降載', () => {
  for (const id of WAVE1) {
    for (const pseudo of ['::before', '::after']) {
      assert.ok(css.includes(
        `.lyric-stage.stage-reduced-motion[data-style="${id}"] .lyric-stage-backdrop${pseudo}`),
        `${id} ${pseudo} reduced-motion 應停進度/跟隨位移`);
    }
  }
  assert.ok(wave1Css.includes('@media (prefers-reduced-motion: reduce)'),
    '第一波應有 prefers-reduced-motion 規則');
  assert.ok(wave1Css.includes('@media (max-width: 767px)'), '第一波應有手機收斂規則');
  for (const id of WAVE1) {
    const pseudo = PROGRESS_PSEUDO[id] || '::before';
    assert.ok(wave1Css.includes(
      `.lyric-stage[data-style="${id}"] .lyric-stage-backdrop${pseudo} {`),
      `${id} 手機應有場景收斂規則`);
  }
});
