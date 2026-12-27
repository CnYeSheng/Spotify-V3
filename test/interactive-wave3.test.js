'use strict';

// 互動推廣第三波（19 種既有樣式加入歌詞×樣式互動，累計 93
// 種）：沿用第十七批機制（--line-progress/--word-ratio/
// data-line-phase/目前字脈衝層），每種專屬 --pulse-color
// （與既有 74 種互不相同）、一個進度驅動場景元素、一個目前
// 字跟隨元素。只改造既有布景偽元素、不新增 DOM/keyframes，
// 動畫只用 transform/opacity（雷暴雲砧閃電落點另用合成器
// translate，維持既有 14 秒長週期單次亮起、亮度封頂），
// Canvas 樣式粒子預算封頂不變，手機降載、reduced-motion 全停。

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const LyricStyles = require('../public/js/modules/lyric-styles.js');
const publicDir = path.join(__dirname, '..', 'public');
const cssRaw = fs.readFileSync(path.join(publicDir, 'styles.css'), 'utf8');
const css = cssRaw.replace(/\/\*[\s\S]*?\*\//g, '');
const wave3Start = cssRaw.indexOf('互動推廣第三波：IronTime');
const wave3Css = cssRaw.slice(Math.max(0, cssRaw.indexOf('/* 互動推廣第三波減少動態')) || cssRaw.indexOf('移植層共用補齊'));
// 第三波主節（不含減少動態/手機節）供「無新 keyframes」審計
const wave3Main = cssRaw.slice(cssRaw.indexOf('移植層共用補齊'), cssRaw.indexOf('LIZI 空檔補移植層')); // 原創波次節已刪，改審計共用補齊層
// 第三波之前的 CSS（含既有 74 種脈衝色）供不重複審計
const preWave3Css = cssRaw.slice(0, wave3Start);

const WAVE3 = ['iron-time', 'jizura-pv', 'ayu', 'sent', 'sent-ios26',
  'css-cube', 'electro-etch', 'frost-crystal', 'bioluminescence',
  'cobalt-grid', 'block-wall', 'heavy-word', 'glaze-realm',
  'thunder-anvil', 'misty-jiangnan', 'cassette-98', 'sunset-highway',
  'pop-halftone', 'voxel-arcade'];
// 進度元素所在偽元素（錘影/輸入列/蝕刻光帶/海底螢光/積木條/霧帶在 ::after，其餘 ::before）
const PROGRESS_PSEUDO = {
  'iron-time': '::after', sent: '::after', 'electro-etch': '::after',
  bioluminescence: '::after', 'block-wall': '::after',
  'misty-jiangnan': '::after'
};
// Canvas 樣式與其既有粒子預算封頂（calm/normal/chaotic，桌面寬度）
const CANVAS_BUDGETS = {
  'iron-time': [[70, 16], [120, 28], [190, 44]],
  'electro-etch': [[64, 14], [110, 24], [170, 38]],
  bioluminescence: [[32, 0], [56, 0], [88, 0]]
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

test('互動推廣第三波註冊：19 種加入互動清單、累計 116、無重複', () => {
  for (const id of WAVE3) {
    assert.ok(LyricStyles.isImplemented(id), `${id} 應為 implemented`);
    assert.ok(LyricStyles.isInteractiveStyleId(id), `${id} 應加入互動樣式清單`);
  }
  assert.equal(LyricStyles.INTERACTIVE_STYLE_IDS.length, 116,
    '互動樣式 = 原 30 + 第一波 24 + 第二波 20 + 第三波 19 + 第四波 16 = 116');
  assert.equal(new Set(LyricStyles.INTERACTIVE_STYLE_IDS).size, 116, '互動清單無重複');
  assert.ok(!LyricStyles.isInteractiveStyleId('stillness'), '靜止不加互動（安靜閱讀）');
  assert.ok(!LyricStyles.isInteractiveStyleId('clean-screen'), '淨屏不加互動');
});

test('互動推廣第三波每種都有專屬脈衝色、彼此及與既有 74 種互不相同', () => {
  const existing = existingPulseColors(WAVE3);
  assert.ok(existing.size >= 60, '既有脈衝色應可盤點');
  const colors = new Set();
  for (const id of WAVE3) {
    const body = ruleBodies(`.lyric-stage[data-style="${id}"]`)
      .find(b => b.includes('--pulse-color:'));
    assert.ok(body, `${id} 應有專屬 --pulse-color`);
    const color = body.match(/--pulse-color:\s*([^;]+);/)[1].trim().toLowerCase();
    assert.ok(!existing.has(color), `${id} 脈衝色 ${color} 不應與既有 74 種重複`);
    colors.add(color);
  }
  assert.equal(colors.size, 19, '19 種脈衝色互不相同');
});

test('互動推廣第三波每種都有進度驅動場景元素（--line-progress）', () => {
  // 抽查主題化寫法，確保不是全套同一條進度線
  const spot = {
    'iron-time': 'rotate(calc(32deg - var(--line-progress, 0) * 18deg))', // 錘影落下
    'jizura-pv': 'transition: transform 180ms steps(6, end)', // 鏡頭跳切推近
    ayu: 'rotate(calc(-8deg + var(--line-progress, 0) * 16deg))', // 光暈盤轉正
    'css-cube': 'rotate(calc(-11deg + var(--line-progress, 0) * 8deg))', // 前框面轉正
    'frost-crystal': 'scale(calc(.82 + var(--line-progress, 0) * .3))', // 霜花生長
    'cobalt-grid': 'translateY(calc(var(--line-progress, 0) * 72px))', // 地面推進一格
    'block-wall': 'transition: transform 220ms steps(8, end)', // 積木逐格堆滿
    'glaze-realm': 'rotate(calc(var(--line-progress, 0) * 140deg))', // 釉彩漩渦
    'cassette-98': 'rotate(calc(var(--line-progress, 0) * 540deg))', // 供帶輪捲動
    'sunset-highway': 'translate(-50%, calc(var(--line-progress, 0) * 38%))', // 落日下沉
    'voxel-arcade': 'translateX(calc(var(--line-progress, 0) * -3%))' // 地形捲動
  };
  for (const id of WAVE3) {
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

test('互動推廣第三波目前字跟隨：19 種皆 --word-ratio', () => {
  for (const id of WAVE3) {
    const pseudo = PROGRESS_PSEUDO[id] === '::after' ? '::before' : '::after';
    const bodies = [...ruleBodies(
      `.lyric-stage[data-style="${id}"] .lyric-stage-backdrop${pseudo}`),
      ...ruleBodies(`.lyric-stage[data-style="${id}"] .lyric-stage-current::after`)];
    assert.ok(bodies.some(b => b.includes('var(--word-ratio')),
      `${id} 目前字跟隨應吃 --word-ratio`);
  }
  // 磁帶雙輪反向、立方體雙面逆轉等主題化跟隨抽查
  assert.ok(ruleBodies('.lyric-stage[data-style="cassette-98"] .lyric-stage-backdrop::after')
    .some(b => b.includes('rotate(calc(var(--word-ratio, 0) * -540deg))')),
    '收帶輪隨目前字反捲');
  assert.ok(ruleBodies('.lyric-stage[data-style="ayu"] .lyric-stage-current::after')
    .some(b => b.includes('var(--word-ratio')), '阿虞目前字標記隨目前字右移');
});

test('互動推廣第三波光敏安全：雷暴維持長週期單次亮起封頂、無新頻閃動畫', () => {
  assert.ok(!wave3Main.includes('@keyframes'), '第三波不新增 keyframes');
  // 原創 lyricThunderBolt 已隨清理刪除；移植層 liziAnvilFlash
  // 11 秒長週期、峰值 opacity .18 封頂
  assert.ok(cssRaw.includes('animation: liziAnvilFlash calc(11s'),
    '雷暴閃電維持 11 秒長週期');
  assert.ok(cssRaw.includes('92% { opacity: .18; }'),
    '雷暴閃電峰值 opacity .18 封頂');
  // 目前字跟隨由共用補齊層 current::after 標記承載
  assert.ok(ruleBodies('.lyric-stage[data-style="thunder-anvil"] .lyric-stage-current::after')
    .some(b => b.includes('var(--word-ratio')), '雷暴目前字標記跟隨');
  assert.ok(ruleBodies('.lyric-stage[data-style="heavy-word"] .lyric-stage-current::before')
    .some(b => b.includes('var(--line-progress')), '重字進度線驅動');
});

test('互動推廣第三波效能：只動 transform/opacity/translate、Canvas 預算封頂不變', () => {
  for (const m of wave3Main.matchAll(/transition:\s*([^;]+);/g)) {
    // 以括號深度切分，避免 steps(6, end) 的逗號誤切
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
      assert.ok(['transform', 'opacity', 'translate'].includes(prop),
        `transition 只能動 transform/opacity/translate，實際含 ${prop}`);
    }
  }
  const { ambientParticleBudget } = LyricStyles;
  for (const id of WAVE3) {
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

test('互動推廣第三波 reduced-motion 全停、手機降載', () => {
  for (const id of WAVE3) {
    for (const pseudo of ['::before', '::after']) {
      assert.ok(css.includes(
        `.lyric-stage.stage-reduced-motion[data-style="${id}"] .lyric-stage-backdrop${pseudo}`),
        `${id} ${pseudo} reduced-motion 應停進度/跟隨位移`);
    }
  }
  assert.ok(wave3Css.includes('@media (prefers-reduced-motion: reduce)'),
    '第三波應有 prefers-reduced-motion 規則');
  assert.ok(wave3Css.includes('@media (max-width: 767px)'), '第三波應有手機收斂規則');
  for (const id of WAVE3) {
    const pseudo = PROGRESS_PSEUDO[id] || '::before';
    assert.ok(wave3Css.includes(
      `.lyric-stage[data-style="${id}"] .lyric-stage-backdrop${pseudo} {`),
      `${id} 手機應有場景收斂規則`);
  }
});
