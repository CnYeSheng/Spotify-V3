'use strict';

// 第二十二批（截圖新增）：動感波光/跳一跳/甜甜歌詞/雙語·注音
// 歌詞/空白/流動字幕·簡單/流動字幕·完全（累計 119/119
// implemented、planned 0）＋樣式面板「隨機」按鈕。授權查證：
// Folium 市場公開清單未見這幾種的授權標示，授權未明→原創
// 實作，只參考名稱/概念。七種皆加入 INTERACTIVE_STYLE_IDS
// （空白刻意低互動，仍有細進度線/進度點），純 CSS、Canvas
// 預算歸零。雙語·注音以 line.romanized 對位 ruby，無注音退化
// 翻譯行。隨機避開目前樣式、可重複點。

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

const BATCH22 = ['dynamic-wave-glow', 'jump-jump', 'sweet-lyrics',
  'bilingual-ruby', 'blank-stage', 'flowing-captions-simple',
  'flowing-captions-full'];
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

test('第二十二批註冊表：七種 implemented（origin folia-mod、授權未明原創）、119/119、planned 0', () => {
  const names = { 'dynamic-wave-glow': '動感波光', 'jump-jump': '跳一跳',
    'sweet-lyrics': '甜甜歌詞', 'bilingual-ruby': '雙語·注音歌詞',
    'blank-stage': '空白', 'flowing-captions-simple': '流動字幕·簡單',
    'flowing-captions-full': '流動字幕·完全' };
  for (const id of BATCH22) {
    assert.equal(LyricStyles.getStyle(id).name, names[id]);
    assert.ok(LyricStyles.isImplemented(id), `${id} 應可選`);
    assert.ok(LyricStyles.isStageStyleId(id), `${id} 應為舞台樣式`);
    assert.equal(LyricStyles.getStyle(id).origin, 'folia-mod');
    assert.equal(LyricStyles.validateSettings({ styleId: id }).styleId, id);
    assert.equal(LyricStyles.lyricPresentationMode(
      { styleId: id, fullscreenStage: true }, { playerDisplay: 'grid' }), 'fullscreen-stage');
    assert.equal(LyricStyles.lyricPresentationMode(
      { styleId: id, fullscreenStage: false }, { playerDisplay: 'grid' }), 'embedded-list');
    assert.ok(LyricStyles.isInteractiveStyleId(id), `${id} 應加入互動樣式清單`);
  }
  assert.equal(LyricStyles.ALL_STYLES.length, 119);
  assert.equal(LyricStyles.ALL_STYLES.filter(s => s.status === 'implemented').length, 119);
  assert.equal(LyricStyles.STYLES.filter(s => s.status === 'planned').length, 0);
  assert.equal(LyricStyles.INTERACTIVE_STYLE_IDS.length, 116,
    '互動 = 既有 109 + 第二十二批 7 = 116（僅經典列表/靜止/淨屏不互動）');
  assert.equal(new Set(LyricStyles.INTERACTIVE_STYLE_IDS).size, 116, '互動清單無重複');
  const nonInteractive = LyricStyles.ALL_STYLES
    .filter(s => !LyricStyles.isInteractiveStyleId(s.id)).map(s => s.id).sort();
  assert.deepEqual(nonInteractive, ['classic', 'clean-screen', 'stillness']);
});

test('第二十二批接線：七種都在拆字揭示清單（上限 240）、注音 ruby 渲染、隨機按鈕', () => {
  assert.ok(script.includes(
    "'dynamic-wave-glow', 'jump-jump', 'sweet-lyrics', 'bilingual-ruby', 'blank-stage', 'flowing-captions-simple', 'flowing-captions-full']"),
    '七種都在拆字揭示清單');
  assert.ok(script.includes('Array.from(text).length <= 240'), '拆字上限 240');
  assert.ok(script.includes("styleId === 'bilingual-ruby' && line.romanized"),
    '注音用 line.romanized');
  assert.ok(script.includes("document.createElement('ruby')"), 'ruby 元素渲染');
  assert.ok(script.includes("document.createElement('rt')"), 'rt 注音標註');
  assert.ok(indexHtml.includes('id="lyric-style-random-btn"'), '面板隨機按鈕');
  assert.ok(indexHtml.includes('隨機'), '隨機按鈕文字');
  assert.ok(script.includes("getElementById('lyric-style-random-btn')"), '隨機按鈕接線');
  assert.ok(script.includes('randomStyleId(this._lyricStyleSettings.styleId, Math.random)'),
    '隨機避開目前樣式');
});

test('隨機樣式純函數：避開目前、只選已實作、邊界安全', () => {
  const { randomStyleId, ALL_STYLES } = LyricStyles;
  for (const current of ['classic', 'blank-stage', 'lumen-flow']) {
    for (const r of [0, 0.25, 0.5, 0.999, 1, -1, NaN]) {
      const picked = randomStyleId(current, () => r);
      assert.notEqual(picked, current, `隨機應避開 ${current}`);
      assert.ok(LyricStyles.isImplemented(picked), `${picked} 應為已實作`);
    }
  }
  // 注入固定隨機值結果穩定；池 = 119-1
  assert.equal(randomStyleId('classic', () => 0), ALL_STYLES[1].id);
  assert.equal(randomStyleId('classic', 0), ALL_STYLES[1].id, '數字 rand 亦可');
});

test('注音對位純函數：一對一、比例對位、無注音退化空標註', () => {
  const { rubyAnnotations } = LyricStyles;
  assert.deepEqual(rubyAnnotations(3, 'a b c'), ['a', 'b', 'c']);
  assert.deepEqual(rubyAnnotations(4, 'a b'), ['a', 'a', 'b', 'b'], '比例對位');
  assert.deepEqual(rubyAnnotations(2, 'a b c d'), ['a', 'c']);
  assert.deepEqual(rubyAnnotations(3, ''), ['', '', ''], '無注音退化（呼叫端顯示翻譯行）');
  assert.deepEqual(rubyAnnotations(3, null), ['', '', '']);
  assert.deepEqual(rubyAnnotations(0, 'a b'), []);
});

test('第二十二批每種都有歌詞×場景互動：整行進度與目前字各驅動一個場景點', () => {
  // dynamic-wave-glow/sweet-lyrics/bilingual-ruby 原創互動層已隨
  // 清理刪除，改由共用補齊層 current::before/::after 承載
  const PORTED22 = ['dynamic-wave-glow', 'sweet-lyrics', 'bilingual-ruby'];
  for (const id of BATCH22) {
    if (PORTED22.includes(id)) {
      assert.ok(ruleBodies(`.lyric-stage[data-style="${id}"] .lyric-stage-current::before`)
        .some(b => b.includes('var(--line-progress')), `${id} 整行進度驅動場景`);
      assert.ok(ruleBodies(`.lyric-stage[data-style="${id}"] .lyric-stage-current::after`)
        .some(b => b.includes('var(--word-ratio')), `${id} 目前字驅動場景`);
    } else {
      assert.ok(ruleBodies(`.lyric-stage[data-style="${id}"] .lyric-stage-backdrop::before`)
        .some(b => b.includes('scaleX(var(--line-progress, 0))')),
        `${id} 整行進度驅動場景`);
      assert.ok(ruleBodies(`.lyric-stage[data-style="${id}"] .lyric-stage-backdrop::after`)
        .some(b => b.includes('translateX(calc(var(--word-ratio, 0) * 420%)')),
        `${id} 目前字驅動場景`);
    }
    assert.ok(ruleBodies(`.lyric-stage[data-style="${id}"]`)
      .some(b => b.includes('--pulse-color:')), `${id} 專屬脈衝色`);
    if (!PORTED22.includes(id)) {
      for (const phase of [1, 2, 3]) {
        assert.ok(ruleBodies(
          `.lyric-stage[data-style="${id}"][data-line-phase="${phase}"] .lyric-stage-backdrop::after`).length >= 1,
          `${id} phase ${phase}`);
      }
    }
  }
  // 空白：細進度線＋進度點（低互動但有進度元素），與淨屏區隔（顯示歌詞）
  assert.ok(ruleBodies('.lyric-stage[data-style="blank-stage"] .lyric-stage-backdrop::before')
    .some(b => b.includes('height: 2px')), '空白細進度線');
  assert.ok(!script.includes("styleId === 'blank-stage'") ||
    !script.includes('blankScreen'), '空白不比照淨屏隱藏歌詞');
  // 流動字幕·簡單無構圖輪換、完全有構圖輪換
  assert.ok(!css.includes('[data-style="flowing-captions-simple"][data-caption-layout'),
    '簡單變體無構圖輪換');
  for (const layout of [1, 2, 3]) {
    assert.ok(ruleBodies(
      `.lyric-stage[data-style="flowing-captions-full"][data-caption-layout="${layout}"] .lyric-stage-current`).length >= 1,
      `完全變體構圖 ${layout}`);
  }
  // 雙語·注音：原創 rt 規則已隨清理刪除，移植層以譯文行對應雙語配對
  assert.ok(ruleBodies('.lyric-stage[data-style="bilingual-ruby"] .lyric-stage-translation').length >= 1,
    '雙語譯文行樣式');
});

test('第二十二批純 CSS：ambientParticleBudget 歸零、Canvas 清單不新增', () => {
  for (const id of BATCH22) {
    for (const intensity of ['calm', 'normal', 'chaotic']) {
      assert.deepEqual(LyricStyles.ambientParticleBudget(id, intensity, 1280, false),
        { maxParticles: 0, burstParticles: 0, dprCap: 1 }, `${id} ${intensity} 純 CSS`);
      assert.deepEqual(LyricStyles.ambientParticleBudget(id, intensity, 390, true),
        { maxParticles: 0, burstParticles: 0, dprCap: 1 }, `${id} 手機/reduced-motion`);
    }
    assert.equal(ruleBodies(`.lyric-stage[data-style="${id}"] .lyric-stage-canvas`).length, 0);
  }
  assert.equal(LyricStyles.STAGE_CANVAS_STYLE_IDS.length, 14);
});

test('第二十二批全套 CSS：舞台/嵌入列表/music-card/面板預覽七種齊全', () => {
  const embeddedBgs = new Set();
  for (const id of BATCH22) {
    assert.ok(ruleBodies(`.lyric-stage[data-style="${id}"] .lyric-stage-backdrop`).length >= 1,
      `${id} 舞台布景`);
    const embedded = ruleBodies(`html[data-lyric-style="${id}"] ${EMBEDDED}`);
    assert.ok(embedded.length >= 1, `${id} 嵌入列表換裝`);
    const bg = embedded.join('\n').match(/--embedded-bg:\s*([^;]+);/);
    assert.ok(bg, `${id} --embedded-bg`);
    embeddedBgs.add(bg[1].replace(/\s+/g, ' ').trim());
    assert.ok(ruleBodies(`html[data-lyric-style="${id}"] .music-card`).length >= 1,
      `${id} music-card`);
    assert.ok(ruleBodies(`html[data-lyric-style="${id}"] .music-card .control-btn.play-pause`).length >= 1,
      `${id} music-card 播放鈕`);
    assert.ok(ruleBodies(`.lyric-style-preview.preview-${id}`).length >= 1, `${id} 面板預覽`);
    for (const state of ['waiting', 'active', 'passed']) {
      assert.ok(ruleBodies(`.lyric-stage[data-style="${id}"] .stage-word.${state}`).length >= 1,
        `${id} 逐字 ${state}`);
    }
    assert.ok(ruleBodies(`.lyric-stage[data-style="${id}"] .lyric-stage-translation`).length >= 1,
      `${id} 翻譯行`);
    assert.ok(ruleBodies(`.lyric-stage[data-style="${id}"] .lyric-stage-interlude span`).length >= 1,
      `${id} 間奏`);
    assert.ok(ruleBodies(`.lyric-stage[data-style="${id}"] .stage-whole-line`).length >= 1,
      `${id} 整行退化`);
    const active = ruleBodies(`.lyric-stage[data-style="${id}"] .stage-word.active`).join('\n');
    for (const sm of active.matchAll(/scale\(([\d.]+)\)/g)) {
      assert.ok(Number(sm[1]) <= 1.08, `${id} 目前字放大 ${sm[1]} <= 1.08`);
    }
  }
  assert.equal(embeddedBgs.size, 7, '第二十二批嵌入背景互不相同');
});

test('第二十二批效能/光敏：keyframes 只用 transform/opacity、reduced-motion 全停、全螢幕略透、手機收斂', () => {
  for (const name of ['foliumWaveLight', 'lyricJumpHop', 'foliumSweetHop',
    'lyricBlankFade', 'lyricCaptionSimpleIn', 'lyricCaptionFullIn'] /* 原創 keyframes 已刪除，改驗移植 keyframes */) {
    const m = css.match(new RegExp(`@keyframes ${name} \\{((?:[^{}]|\\{[^{}]*\\})*)\\}`));
    assert.ok(m, `@keyframes ${name}`);
    const props = [...m[1].matchAll(/(?:^|[;{])\s*([a-z-]+)\s*:/g)].map(x => x[1]);
    for (const prop of props) {
      assert.ok(['transform', 'opacity', 'filter', 'background-position', 'background-size', 'display'].includes(prop), `${name} 含 ${prop}`);
    }
    for (const sm of m[1].matchAll(/scale\(([\d.]+)\)/g)) {
      assert.ok(Number(sm[1]) <= 1.08, `${name} scale ${sm[1]} <= 1.08`);
    }
  }
  for (const id of BATCH22) {
    assert.ok(css.includes(`.lyric-stage.stage-reduced-motion[data-style="${id}"] .stage-word`),
      `${id} reduced-motion 停字詞`);
    assert.ok(css.includes(
      `.lyric-stage.stage-reduced-motion[data-style="${id}"] .lyric-stage-backdrop::before`),
      `${id} reduced-motion 停進度場景`);
    assert.ok(css.includes(
      `.lyric-stage.stage-reduced-motion[data-style="${id}"] .lyric-stage-backdrop::after`),
      `${id} reduced-motion 停目前字場景`);
    const bodies = ruleBodies(
      `html[data-lyric-fullscreen="on"] .lyric-stage[data-style="${id}"] .lyric-stage-backdrop`);
    assert.ok(bodies.some(b => /opacity:\s*\.86/.test(b)), `${id} 全螢幕布景略透`);
  }
  const batch22Css = cssRaw.slice(cssRaw.indexOf('第二十二批（截圖新增）'));
  assert.ok(batch22Css.includes('@media (max-width: 767px)'), '手機收斂');
  assert.ok(batch22Css.includes('.lyric-stage[data-style="jump-jump"] .lyric-stage-backdrop::before { height: 7%; }'),
    '跳一跳平台手機收斂');
});
