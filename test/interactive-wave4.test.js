'use strict';

// 互動推廣第四波（最後，16 種既有樣式加入歌詞×樣式互動，
// 累計 116 種；112 扣經典列表/靜止/淨屏刻意不互動，其餘
// implemented 全數加入）：沿用第十七批機制（--line-progress/
// --word-ratio/data-line-phase/目前字脈衝層），每種專屬
// --pulse-color（與既有 93 種互不相同）、進度驅動布景
// ::before、目前字跟隨布景 ::after。只改造既有布景偽元素、
// 不新增 DOM/keyframes，動畫只用 transform/opacity（隧道
// 遠光/黑色電影另用合成器 scale/translate，維持慢呼吸長
// 週期與亮度封頂；紙頁快閃換句硬切 120ms 不變），Canvas
// 樣式粒子預算封頂不變、煙花發射邏輯不改，手機降載、
// reduced-motion 全停。

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const LyricStyles = require('../public/js/modules/lyric-styles.js');
const publicDir = path.join(__dirname, '..', 'public');
const cssRaw = fs.readFileSync(path.join(publicDir, 'styles.css'), 'utf8');
const css = cssRaw.replace(/\/\*[\s\S]*?\*\//g, '');
const wave4Start = cssRaw.indexOf('互動推廣第四波（最後）：暗房顯影');
const wave4Css = cssRaw.slice(Math.max(0, cssRaw.indexOf('/* 互動推廣第四波減少動態')) || cssRaw.indexOf('移植層共用補齊'));
// 第四波主節（不含減少動態/手機節）供「無新 keyframes」審計
const wave4Main = cssRaw.slice(cssRaw.indexOf('移植層共用補齊'), cssRaw.indexOf('LIZI 空檔補移植層')); // 原創波次節已刪，改審計共用補齊層
// 第四波之前的 CSS（含既有 93 種脈衝色）供不重複審計
const preWave4Css = cssRaw.slice(0, wave4Start);

const WAVE4 = ['darkroom', 'chainsaw-sparks', 'blood-moon-crows',
  'spatial-glass', 'tunnel-headlight', 'blueprint', 'film-noir',
  'non-euclidean-portal', 'underwater-classroom', 'last-metro',
  'hanabi-lizi', 'doomsday-viaduct', 'paper-flash', 'motion-path',
  'star-trail-tracking', 'mirror-tide'];
// Canvas 樣式與其既有粒子預算封頂（calm/normal/chaotic，桌面寬度）
const CANVAS_BUDGETS = {
  'chainsaw-sparks': [[66, 15], [114, 26], [180, 42]],
  'underwater-classroom': [[30, 0], [52, 0], [84, 0]],
  'hanabi-lizi': [[90, 34], [150, 54], [230, 80]]
};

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

test('互動推廣第四波註冊：16 種加入互動清單、累計 116、無重複、僅剩三種刻意不互動', () => {
  for (const id of WAVE4) {
    assert.ok(LyricStyles.isImplemented(id), `${id} 應為 implemented`);
    assert.ok(LyricStyles.isInteractiveStyleId(id), `${id} 應加入互動樣式清單`);
  }
  assert.equal(LyricStyles.INTERACTIVE_STYLE_IDS.length, 116,
    '互動樣式 = 原 30 + 第一波 24 + 第二波 20 + 第三波 19 + 第四波 16 = 116');
  assert.equal(new Set(LyricStyles.INTERACTIVE_STYLE_IDS).size, 116, '互動清單無重複');
  const nonInteractive = LyricStyles.ALL_STYLES
    .filter(s => LyricStyles.isImplemented(s.id) &&
      !LyricStyles.isInteractiveStyleId(s.id))
    .map(s => s.id).sort();
  assert.deepEqual(nonInteractive, ['classic', 'clean-screen', 'stillness'],
    '112 扣經典列表/靜止/淨屏刻意不互動，其餘全數互動');
});

test('互動推廣第四波每種都有專屬脈衝色、彼此及與既有 93 種互不相同', () => {
  const existing = existingPulseColors(WAVE4);
  assert.ok(existing.size >= 80, '既有脈衝色應可盤點');
  const colors = new Set();
  for (const id of WAVE4) {
    const body = ruleBodies(`.lyric-stage[data-style="${id}"]`)
      .find(b => b.includes('--pulse-color:'));
    assert.ok(body, `${id} 應有專屬 --pulse-color`);
    const color = body.match(/--pulse-color:\s*([^;]+);/)[1].trim().toLowerCase();
    assert.ok(!existing.has(color), `${id} 脈衝色 ${color} 不應與既有 93 種重複`);
    colors.add(color);
  }
  assert.equal(colors.size, 16, '16 種脈衝色互不相同');
});

test('互動推廣第四波每種都有進度驅動場景元素（--line-progress 於 ::before）', () => {
  // 抽查主題化寫法，確保不是全套同一條進度線
  const spot = {
    darkroom: 'rotate(calc(-.8deg + var(--line-progress, 0) * .8deg))', // 相紙顯影轉正
    'chainsaw-sparks': 'rotate(calc(var(--line-progress, 0) * 360deg))', // 鋸片轉滿一圈
    'blood-moon-crows': 'scale(calc(.93 + var(--line-progress, 0) * .12))', // 血月逼近
    'tunnel-headlight': 'scale: calc(.93 + var(--line-progress, 0) * .14)', // 隧道環逼近
    blueprint: 'transition: transform 260ms steps(12, end)', // 圖框逐格描繪
    'non-euclidean-portal': 'rotate(calc(2deg + var(--line-progress, 0) * 13deg))', // 方框門開啟
    'last-metro': 'translateX(calc(-3.2% + var(--line-progress, 0) * 6.4%))', // 列車進站
    'hanabi-lizi': 'scale(calc(.7 + var(--line-progress, 0) * .55))', // 光暈環綻放
    'paper-flash': 'transition: transform 200ms steps(8, end)', // 欄文逐段硬切刷新
    'star-trail-tracking': 'rotate(calc(var(--line-progress, 0) * 18deg))' // 星軌長曝光
  };
  for (const id of WAVE4) {
    const bodies = ruleBodies(
      `.lyric-stage[data-style="${id}"] .lyric-stage-backdrop::before`);
    assert.ok(bodies.some(b => b.includes('var(--line-progress')),
      `${id} 進度元素應吃 --line-progress`);
    if (spot[id] && !PORTED_CLEANUP.has(id)) {
      assert.ok(bodies.some(b => b.includes(spot[id])), `${id} 主題化進度寫法`);
    }
  }
});

test('互動推廣第四波目前字跟隨：16 種皆 --word-ratio 於 ::after', () => {
  for (const id of WAVE4) {
    const bodies = ruleBodies(
      `.lyric-stage[data-style="${id}"] .lyric-stage-backdrop::after`);
    assert.ok(bodies.some(b => b.includes('var(--word-ratio')),
      `${id} 目前字跟隨應吃 --word-ratio`);
  }
  // 主題化跟隨抽查
  assert.ok(ruleBodies('.lyric-stage[data-style="chainsaw-sparks"] .lyric-stage-backdrop::after')
    .some(b => b.includes('scaleX(calc(.08 + var(--word-ratio, 0) * .92))')),
    '切口光線隨目前字切開');
  assert.ok(ruleBodies('.lyric-stage[data-style="blueprint"] .lyric-stage-backdrop::after')
    .some(b => b.includes('rotate(calc(var(--word-ratio, 0) * 90deg))')),
    '羅盤刻度隨目前字轉向');
  assert.ok(ruleBodies('.lyric-stage[data-style="mirror-tide"] .lyric-stage-backdrop::after')
    .some(b => b.includes('translateX(calc(-7% + var(--word-ratio, 0) * 14%))')),
    '月光倒影柱隨目前字橫移');
});

test('互動推廣第四波光敏安全：隧道/黑色電影慢呼吸封頂不變、紙頁硬切不變、無新頻閃', () => {
  assert.ok(!wave4Main.includes('@keyframes'), '第四波不新增 keyframes');
  // 隧道雙遠光既有動畫未被接管：9 秒慢呼吸、峰值 .66×glow 封頂不變
  assert.ok(cssRaw.includes('animation: liziTunnelFlare calc(9s'),
    '隧道雙遠光維持 9 秒慢呼吸');
  assert.ok(cssRaw.includes('opacity: calc(.66 * var(--stage-glow,.75))'),
    '隧道雙遠光亮度封頂不變');
  const beam = ruleBodies(
    '.lyric-stage[data-style="tunnel-headlight"] .lyric-stage-backdrop::after')
    .find(b => b.includes('var(--word-ratio'));
  assert.ok(beam.includes('translate:'), '雙遠光以獨立 translate 跟隨目前字');
  assert.ok(!/animation:|opacity:/.test(beam), '第四波不改雙遠光動畫/亮度');
  const ring = ruleBodies(
    '.lyric-stage[data-style="tunnel-headlight"] .lyric-stage-backdrop::before')
    .find(b => b.includes('var(--line-progress'));
  assert.ok(!/animation:|opacity:/.test(ring), '第四波不改隧道環動畫/亮度');
  // 黑色電影聚光錐既有動畫未被接管：11 秒慢呼吸、峰值 .58×glow 封頂不變
  assert.ok(cssRaw.includes('animation: liziNoirFlash calc(11s'),
    '黑色電影聚光錐維持 11 秒慢呼吸');
  assert.ok(cssRaw.includes('opacity: calc(.58 * var(--stage-glow,.75))'),
    '黑色電影聚光錐亮度封頂不變');
  const spot = ruleBodies(
    '.lyric-stage[data-style="film-noir"] .lyric-stage-backdrop::after')
    .find(b => b.includes('var(--word-ratio'));
  assert.ok(spot.includes('translate:'), '聚光錐以獨立 translate 跟隨目前字');
  assert.ok(!/animation:|opacity:/.test(spot), '第四波不改聚光錐動畫/亮度');
  // 紙頁快閃換句硬切進場維持 120ms 單次，不新增頻閃迴圈
  assert.ok(cssRaw.includes(
    '.lyric-stage[data-style="paper-flash"] .lyric-stage-current.stage-enter { animation-duration: 120ms; }'),
    '紙頁快閃硬切進場維持 120ms');
});

test('互動推廣第四波效能：只動 transform/opacity/scale/translate、Canvas 預算封頂不變', () => {
  for (const m of wave4Main.matchAll(/transition:\s*([^;]+);/g)) {
    // 以括號深度切分，避免 steps(12, end) 的逗號誤切
    const parts = [];
    let depth = 0; let cur = '';
    for (const ch of m[1]) {
      if (ch === '(') depth++;
      if (ch === ')') depth--;
      if (ch === ',' && depth === 0) { parts.push(cur); cur = ''; } else cur += ch;
    }
    parts.push(cur);
    for (const part of parts) {
      const prop = part.trim().split(/\s+/)[0];
      assert.ok(['transform', 'opacity', 'scale', 'translate'].includes(prop),
        `transition 只能動 transform/opacity/scale/translate，實際含 ${prop}`);
    }
  }
  const { ambientParticleBudget } = LyricStyles;
  for (const id of WAVE4) {
    if (CANVAS_BUDGETS[id]) {
      ['calm', 'normal', 'chaotic'].forEach((intensity, i) => {
        const budget = ambientParticleBudget(id, intensity, 1280, false);
        assert.deepEqual([budget.maxParticles, budget.burstParticles],
          CANVAS_BUDGETS[id][i], `${id} ${intensity} 粒子預算封頂不變`);
      });
    } else {
      for (const intensity of ['calm', 'normal', 'chaotic']) {
        assert.deepEqual(ambientParticleBudget(id, intensity, 1280, false),
          { maxParticles: 0, burstParticles: 0, dprCap: 1 },
          `${id} ${intensity} 純 CSS 歸零不啟 rAF`);
      }
      assert.equal(ruleBodies(`.lyric-stage[data-style="${id}"] .lyric-stage-canvas`).length, 0,
        `${id} 不應啟用 Canvas`);
    }
  }
  assert.equal(LyricStyles.STAGE_CANVAS_STYLE_IDS.length, 14, 'Canvas 清單 14 種（Folia 移植加鏡台/繪光常駐）');
});

test('互動推廣第四波 reduced-motion 全停、手機降載', () => {
  for (const id of WAVE4) {
    for (const pseudo of ['::before', '::after']) {
      assert.ok(css.includes(
        `.lyric-stage.stage-reduced-motion[data-style="${id}"] .lyric-stage-backdrop${pseudo}`),
        `${id} ${pseudo} reduced-motion 應停進度/跟隨位移`);
    }
  }
  assert.ok(wave4Css.includes('@media (prefers-reduced-motion: reduce)'),
    '第四波應有 prefers-reduced-motion 規則');
  assert.ok(wave4Css.includes('@media (max-width: 767px)'), '第四波應有手機收斂規則');
  for (const id of WAVE4) {
    assert.ok(wave4Css.includes(
      `.lyric-stage[data-style="${id}"] .lyric-stage-backdrop::before {`),
      `${id} 手機應有場景收斂規則`);
  }
});
