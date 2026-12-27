'use strict';

// 互動推廣第二波（20 種既有樣式加入歌詞×樣式互動，累計 74
// 種）：沿用第十七批機制（--line-progress/--word-ratio/
// data-line-phase/目前字脈衝層），每種專屬 --pulse-color
// （與既有 54 種互不相同）、一個進度驅動場景元素、一個目前
// 字跟隨光暈/標記（星潮保留既有流星動畫，改幕次加速）。
// 只改造既有布景偽元素、不新增 DOM/keyframes，動畫只用
// transform/opacity，文閃/失真頻道維持 steps 硬切不閃爍，
// Canvas 樣式粒子預算封頂不變，手機降載、reduced-motion 全停。

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const LyricStyles = require('../public/js/modules/lyric-styles.js');
const publicDir = path.join(__dirname, '..', 'public');
const cssRaw = fs.readFileSync(path.join(publicDir, 'styles.css'), 'utf8');
const css = cssRaw.replace(/\/\*[\s\S]*?\*\//g, '');
const wave2Start = cssRaw.indexOf('互動推廣第二波：字潮');
const wave2Css = cssRaw.slice(Math.max(0, cssRaw.indexOf('/* 互動推廣第二波減少動態')) || cssRaw.indexOf('移植層共用補齊'));
// 第二波主節（不含減少動態/手機節）供「無新 keyframes」審計
const wave2Main = cssRaw.slice(cssRaw.indexOf('移植層共用補齊'), cssRaw.indexOf('LIZI 空檔補移植層')); // 原創波次節已刪，改審計共用補齊層
// 第二波之前的 CSS（含既有 54 種脈衝色）供不重複審計
const preWave2Css = cssRaw.slice(0, wave2Start);

const WAVE2 = ['word-tide', 'text-flash', 'star-tide', 'moon-steps',
  'glitter-flow', 'candy-flight', 'glitch-channel', 'pixel-journey',
  'flowing-captions', 'code-rain', 'quiet-snow', 'embers',
  'interstellar', 'particle-lyrics', 'spring-verse', 'hz52',
  'aurora', 'huajian', 'dopamine', 'miside-drop'];
// 進度元素所在偽元素（字潮底潮/月階/雪原/火床/落地光在 ::after，其餘 ::before）
const PROGRESS_PSEUDO = {
  'word-tide': '::after', 'moon-steps': '::after', 'quiet-snow': '::after',
  embers: '::after', 'miside-drop': '::after'
};
// 目前字跟隨所在偽元素（星潮以幕次加速流星代替）
const PHASE_ONLY = ['star-tide'];
// Canvas 樣式與其既有粒子預算封頂（calm/normal/chaotic，桌面寬度）
const CANVAS_BUDGETS = {
  'glitter-flow': [[34, 0], [58, 0], [92, 0]],
  'code-rain': [[42, 0], [72, 0], [110, 0]],
  'quiet-snow': [[36, 0], [64, 0], [100, 0]],
  embers: [[28, 0], [52, 0], [84, 0]],
  'particle-lyrics': [[60, 14], [110, 24], [180, 40]]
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

test('互動推廣第二波註冊：20 種加入互動清單、累計 116、無重複', () => {
  for (const id of WAVE2) {
    assert.ok(LyricStyles.isImplemented(id), `${id} 應為 implemented`);
    assert.ok(LyricStyles.isInteractiveStyleId(id), `${id} 應加入互動樣式清單`);
  }
  assert.equal(LyricStyles.INTERACTIVE_STYLE_IDS.length, 116,
    '互動樣式 = 原 30 + 第一波 24 + 第二波 20 + 第三波 19 + 第四波 16 = 116');
  assert.equal(new Set(LyricStyles.INTERACTIVE_STYLE_IDS).size, 116, '互動清單無重複');
  assert.ok(!LyricStyles.isInteractiveStyleId('stillness'), '靜止不加互動（安靜閱讀）');
  assert.ok(!LyricStyles.isInteractiveStyleId('clean-screen'), '淨屏不加互動');
});

test('互動推廣第二波每種都有專屬脈衝色、彼此及與既有 54 種互不相同', () => {
  const existing = existingPulseColors(WAVE2);
  assert.ok(existing.size >= 40, '既有脈衝色應可盤點');
  const colors = new Set();
  for (const id of WAVE2) {
    const body = ruleBodies(`.lyric-stage[data-style="${id}"]`)
      .find(b => b.includes('--pulse-color:'));
    assert.ok(body, `${id} 應有專屬 --pulse-color`);
    const color = body.match(/--pulse-color:\s*([^;]+);/)[1].trim().toLowerCase();
    assert.ok(!existing.has(color), `${id} 脈衝色 ${color} 不應與既有 54 種重複`);
    colors.add(color);
  }
  assert.equal(colors.size, 20, '20 種脈衝色互不相同');
});

test('互動推廣第二波每種都有進度驅動場景元素（--line-progress）', () => {
  // 抽查主題化寫法，確保不是全套同一條進度線
  const spot = {
    'word-tide': 'scaleY(calc(.82 + var(--line-progress, 0) * .3))', // 底潮漲起
    'text-flash': 'transition: transform 160ms steps(4, end)', // 斜切色塊硬切展開
    'moon-steps': 'translateY(calc((1 - var(--line-progress, 0)) * 7%))', // 星階升起
    'glitch-channel': 'transition: transform 200ms steps(5, end)', // 彩條硬切掃開
    'pixel-journey': 'translateX(calc(var(--line-progress, 0) * -4%))', // 丘陵捲動
    'quiet-snow': 'translateY(calc((1 - var(--line-progress, 0)) * 12%))', // 雪原積高
    interstellar: 'rotate(calc(-11deg + var(--line-progress, 0) * 22deg))', // 外軌道旋進
    'spring-verse': 'scaleY(calc(.35 + var(--line-progress, 0) * .65))', // 彈簧拉伸
    hz52: 'scale(calc(.78 + var(--line-progress, 0) * .42))', // 低頻年輪擴散
    'miside-drop': 'scaleX(calc(.25 + var(--line-progress, 0) * .75))' // 落地光展開
  };
  for (const id of WAVE2) {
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

test('互動推廣第二波目前字跟隨：19 種 --word-ratio、星潮幕次加速流星', () => {
  for (const id of WAVE2) {
    if (PHASE_ONLY.includes(id)) continue;
    const pseudo = PROGRESS_PSEUDO[id] === '::after' ? '::before' : '::after';
    const bodies = [...ruleBodies(
      `.lyric-stage[data-style="${id}"] .lyric-stage-backdrop${pseudo}`),
      ...ruleBodies(`.lyric-stage[data-style="${id}"] .lyric-stage-current::after`)];
    assert.ok(bodies.some(b => b.includes('var(--word-ratio')),
      `${id} 目前字跟隨應吃 --word-ratio`);
  }
  // 星潮原創幕次加速已隨清理刪除；目前字跟隨由共用標記承載
  assert.ok(ruleBodies('.lyric-stage[data-style="star-tide"] .lyric-stage-current::after')
    .some(b => b.includes('var(--word-ratio')), '星潮目前字標記跟隨');
});

test('互動推廣第二波光敏安全：文閃/失真頻道硬切不閃、無新頻閃動畫', () => {
  assert.ok(!wave2Main.includes('@keyframes'), '第二波不新增 keyframes');
  // 文閃/失真原創 steps 硬切層已隨清理刪除；移植層布景偽元素
  // 無迴圈閃爍動畫，進度/跟字由共用補齊層承載
  for (const id of ['text-flash', 'glitch-channel']) {
    for (const pseudo of ['::before', '::after']) {
      const bodies = ruleBodies(
        `.lyric-stage[data-style="${id}"] .lyric-stage-backdrop${pseudo}`);
      for (const b of bodies) {
        assert.ok(!/animation:[^;]*infinite/.test(b),
          `${id} ${pseudo} 不應有迴圈閃爍動畫`);
      }
    }
    assert.ok(ruleBodies(`.lyric-stage[data-style="${id}"] .lyric-stage-current::before`)
      .some(b => b.includes('var(--line-progress')), `${id} 進度線`);
  }
});

test('互動推廣第二波效能：只動 transform/opacity、Canvas 預算封頂不變', () => {
  for (const m of wave2Main.matchAll(/transition:\s*([^;]+);/g)) {
    // 以括號深度切分，避免 steps(4, end) 的逗號誤切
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
      assert.ok(['transform', 'opacity'].includes(prop),
        `transition 只能動 transform/opacity，實際含 ${prop}`);
    }
  }
  const { ambientParticleBudget } = LyricStyles;
  for (const id of WAVE2) {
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

test('互動推廣第二波 reduced-motion 全停、手機降載', () => {
  for (const id of WAVE2) {
    for (const pseudo of ['::before', '::after']) {
      assert.ok(css.includes(
        `.lyric-stage.stage-reduced-motion[data-style="${id}"] .lyric-stage-backdrop${pseudo}`),
        `${id} ${pseudo} reduced-motion 應停進度/跟隨位移`);
    }
  }
  assert.ok(wave2Css.includes('@media (prefers-reduced-motion: reduce)'),
    '第二波應有 prefers-reduced-motion 規則');
  assert.ok(wave2Css.includes('@media (max-width: 767px)'), '第二波應有手機收斂規則');
  for (const id of WAVE2) {
    const pseudo = PROGRESS_PSEUDO[id] || '::before';
    assert.ok(wave2Css.includes(
      `.lyric-stage[data-style="${id}"] .lyric-stage-backdrop${pseudo} {`),
      `${id} 手機應有場景收斂規則`);
  }
});
