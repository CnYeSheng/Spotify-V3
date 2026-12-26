'use strict';

// 第十八批歌詞樣式（啵啵白紙/霓虹雨巷/手翻書劇場/懸塑平衡術/
// 微距終端影院/FL 音軌台，累計 112 implemented；planned 0）：
// 沿用第十七批歌詞×樣式互動機制（--line-progress/--word-ratio/
// data-line-phase/data-word-pulse 脈衝層），六種皆加入
// INTERACTIVE_STYLE_IDS，每種都有整行進度或目前字驅動場景的
// 互動點。六種純 CSS、Canvas 預算歸零。CSS/JS 審計（舞台/
// 嵌入列表/music-card/面板預覽全套、動畫只用 transform/opacity）。

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const LyricStyles = require('../public/js/modules/lyric-styles.js');
const publicDir = path.join(__dirname, '..', 'public');
const cssRaw = fs.readFileSync(path.join(publicDir, 'styles.css'), 'utf8');
const css = cssRaw.replace(/\/\*[\s\S]*?\*\//g, '');
const script = fs.readFileSync(path.join(publicDir, 'script.js'), 'utf8');

const BATCH18 = ['bopo-white-paper', 'neon-rain-alley', 'flipbook-theatre',
  'suspended-balance', 'macro-terminal-cinema', 'fl-track-deck'];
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

test('第十八批註冊表：六種 implemented（origin folia-mod）、累計 112 implemented、planned 0 即將推出', () => {
  for (const id of BATCH18) {
    assert.ok(LyricStyles.isImplemented(id), `${id} 應可選`);
    assert.ok(LyricStyles.isStageStyleId(id), `${id} 應為舞台樣式`);
    assert.equal(LyricStyles.getStyle(id).origin, 'folia-mod', `${id} origin 維持 folia-mod`);
    assert.equal(LyricStyles.validateSettings({ styleId: id }).styleId, id);
    assert.ok(!LyricStyles.getStyle(id).concept.startsWith('推想：'), `${id} 概念不應再標推想`);
    assert.equal(LyricStyles.lyricPresentationMode(
      { styleId: id, fullscreenStage: true }, { playerDisplay: 'grid' }), 'fullscreen-stage');
    assert.equal(LyricStyles.lyricPresentationMode(
      { styleId: id, fullscreenStage: false }, { playerDisplay: 'grid' }), 'embedded-list');
    assert.ok(LyricStyles.isInteractiveStyleId(id), `${id} 應加入互動樣式清單`);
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
  assert.equal(LyricStyles.INTERACTIVE_STYLE_IDS.length, 109,
    '互動樣式 = 第十七至二十一批 27 + 流光/花火/黑膠唱片 + 互動推廣第一波 24 + 第二波 20 + 第三波 19 + 第四波 16 = 109');
});

test('第十八批接線：六種都在拆字揭示清單（上限 240）、互動餵入沿用第十七批', () => {
  assert.ok(script.includes(
    "'bopo-white-paper', 'neon-rain-alley', 'flipbook-theatre', 'suspended-balance', 'macro-terminal-cinema', 'fl-track-deck',"),
    '六種都在拆字揭示清單');
  assert.ok(script.includes('Array.from(text).length <= 240'), '拆字上限 240 不退步');
  assert.ok(script.includes("stage.dataset.interaction = window.LyricStyles.isInteractiveStyleId(styleId) ? 'on' : 'off';"),
    '互動樣式啟用脈衝層');
});

test('第十八批每種都有歌詞×場景互動：進度/目前字驅動場景元素', () => {
  // 啵啵白紙：泡泡列隨進度上浮、柔光隨目前字橫移、目前字色相隨字序
  assert.ok(ruleBodies('.lyric-stage[data-style="bopo-white-paper"] .lyric-stage-backdrop::before')
    .some(b => b.includes('translateY(calc((1 - var(--line-progress, 0)) * 9%))')), '啵啵白紙泡泡隨進度上浮');
  assert.ok(ruleBodies('.lyric-stage[data-style="bopo-white-paper"] .lyric-stage-backdrop::after')
    .some(b => b.includes('translateX(calc(var(--word-ratio, 0) * 320%))')), '啵啵白紙柔光隨目前字橫移');
  assert.ok(ruleBodies('.lyric-stage[data-style="bopo-white-paper"] .stage-word.active')
    .some(b => b.includes('hue-rotate(calc(var(--wi, 0) * 41deg))')), '啵啵白紙目前字色相隨字序');
  // 霓虹雨巷：倒影光帶隨進度漫開、霓虹光束隨目前字橫掃
  assert.ok(ruleBodies('.lyric-stage[data-style="neon-rain-alley"] .lyric-stage-backdrop::before')
    .some(b => b.includes('scaleX(var(--line-progress, 0))')), '霓虹雨巷倒影隨進度漫開');
  assert.ok(ruleBodies('.lyric-stage[data-style="neon-rain-alley"] .lyric-stage-backdrop::after')
    .some(b => b.includes('translateX(calc(var(--word-ratio, 0) * 300%))')), '霓虹雨巷光束隨目前字橫掃');
  // 手翻書劇場：頁緣帶隨進度填滿、頁籤隨目前字移動、四等分幕次換色
  assert.ok(ruleBodies('.lyric-stage[data-style="flipbook-theatre"] .lyric-stage-backdrop::before')
    .some(b => b.includes('scaleX(var(--line-progress, 0))')), '手翻書頁緣隨進度填滿');
  assert.ok(ruleBodies('.lyric-stage[data-style="flipbook-theatre"] .lyric-stage-backdrop::after')
    .some(b => b.includes('translateX(calc(var(--word-ratio, 0) * 340%))')), '手翻書頁籤隨目前字移動');
  for (const phase of [1, 2, 3]) {
    assert.ok(ruleBodies(
      `.lyric-stage[data-style="flipbook-theatre"][data-line-phase="${phase}"] .lyric-stage-backdrop::after`).length >= 1,
      `手翻書 phase ${phase} 頁籤換色`);
  }
  // 懸塑平衡術：橫樑隨進度傾斜、配重光點隨目前字滑動
  assert.ok(ruleBodies('.lyric-stage[data-style="suspended-balance"] .lyric-stage-backdrop::before')
    .some(b => b.includes('rotate(calc((var(--line-progress, 0) - .5) * 7deg))')), '懸塑橫樑隨進度傾斜');
  assert.ok(ruleBodies('.lyric-stage[data-style="suspended-balance"] .lyric-stage-backdrop::after')
    .some(b => b.includes('translateX(calc(var(--word-ratio, 0) * 300%))')), '懸塑配重隨目前字滑動');
  // 微距終端影院：掃描光帶隨進度下行、對焦框隨目前字鎖定
  assert.ok(ruleBodies('.lyric-stage[data-style="macro-terminal-cinema"] .lyric-stage-backdrop::before')
    .some(b => b.includes('translateY(calc(var(--line-progress, 0) * 420%))')), '微距終端掃描隨進度下行');
  assert.ok(ruleBodies('.lyric-stage[data-style="macro-terminal-cinema"] .lyric-stage-backdrop::after')
    .some(b => b.includes('translateX(calc(var(--word-ratio, 0) * 280%))')), '微距終端對焦隨目前字鎖定');
  // FL 音軌台：播放頭隨進度橫掃軌道、電平表隨進度漲起
  assert.ok(ruleBodies('.lyric-stage[data-style="fl-track-deck"] .lyric-stage-backdrop::before')
    .some(b => b.includes('translateX(calc(var(--line-progress, 0) * 1180%))')), '音軌台播放頭隨進度橫掃');
  assert.ok(ruleBodies('.lyric-stage[data-style="fl-track-deck"] .lyric-stage-backdrop::after')
    .some(b => b.includes('scaleY(calc(.35 + var(--line-progress, 0) * .65))')), '音軌台電平隨進度漲起');
  // 六種都有專屬脈衝色
  for (const id of BATCH18) {
    assert.ok(ruleBodies(`.lyric-stage[data-style="${id}"]`).some(b => b.includes('--pulse-color:')),
      `${id} 應有專屬脈衝色`);
  }
});

test('第十八批純 CSS：ambientParticleBudget 歸零、Canvas 清單不新增', () => {
  const { ambientParticleBudget } = LyricStyles;
  for (const id of BATCH18) {
    for (const intensity of ['calm', 'normal', 'chaotic']) {
      assert.deepEqual(ambientParticleBudget(id, intensity, 1280, false),
        { maxParticles: 0, burstParticles: 0, dprCap: 1 }, `${id} ${intensity} 純 CSS 歸零不啟 rAF`);
      assert.deepEqual(ambientParticleBudget(id, intensity, 390, true),
        { maxParticles: 0, burstParticles: 0, dprCap: 1 }, `${id} ${intensity} 手機/reduced-motion 歸零`);
    }
    assert.equal(ruleBodies(`.lyric-stage[data-style="${id}"] .lyric-stage-canvas`).length, 0,
      `${id} 純 CSS 不應啟用 Canvas`);
  }
  assert.equal(LyricStyles.STAGE_CANVAS_STYLE_IDS.length, 14, 'Canvas 清單 14 種（Folia 移植加鏡台/繪光常駐）');
});

test('第十八批全套 CSS：舞台/嵌入列表/music-card/面板預覽六種齊全', () => {
  const embeddedBgs = new Set();
  for (const id of BATCH18) {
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
  assert.equal(embeddedBgs.size, 6, '第十八批嵌入背景互不相同');
  assert.ok(ruleBodies('html[data-lyric-style="bopo-white-paper"] .music-card')
    .some(b => /color:#43302e/.test(b)), '啵啵白紙 music-card 固定深字');
  assert.ok(ruleBodies('html[data-lyric-style="flipbook-theatre"] .music-card')
    .some(b => /color:#33302a/.test(b)), '手翻書 music-card 固定深字');
});

test('第十八批效能封頂：新 keyframes 只用 transform/opacity、reduced-motion 全停', () => {
  for (const name of ['lyricBopoPop', 'lyricNeonSign', 'lyricFlipPage',
    'lyricBalanceSway', 'lyricMacroPixel', 'lyricTrackClip']) {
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
  for (const id of BATCH18) {
    assert.ok(css.includes(`.lyric-stage.stage-reduced-motion[data-style="${id}"] .stage-word`),
      `${id} reduced-motion 應停字詞位移`);
    assert.ok(css.includes(
      `.lyric-stage.stage-reduced-motion[data-style="${id}"] .lyric-stage-backdrop::before`),
      `${id} reduced-motion 應停進度驅動場景`);
  }
});

test('第十八批全螢幕與手機：布景略透、手機寬度收斂', () => {
  for (const id of BATCH18) {
    const bodies = ruleBodies(
      `html[data-lyric-fullscreen="on"] .lyric-stage[data-style="${id}"] .lyric-stage-backdrop`);
    assert.ok(bodies.some(b => /opacity:\s*\.86/.test(b)), `${id} 全螢幕布景略透`);
  }
  const batch18Css = cssRaw.slice(cssRaw.indexOf('/* 第十八批面板預覽 */'));
  assert.ok(batch18Css.includes('@media (max-width: 767px)'), '第十八批應有手機收斂規則');
  assert.ok(batch18Css.includes('.lyric-stage[data-style="bopo-white-paper"] .lyric-stage-backdrop::before { height: 19%; }'),
    '泡泡列手機收斂');
  assert.ok(batch18Css.includes('.lyric-stage[data-style="suspended-balance"] .lyric-stage-backdrop::before { height: 22%; }'),
    '懸塑橫樑手機收斂');
  assert.ok(batch18Css.includes('.lyric-stage[data-style="fl-track-deck"] .lyric-stage-backdrop::after { height: 10%; }'),
    '電平表手機收斂');
});
