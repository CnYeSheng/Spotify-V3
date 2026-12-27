'use strict';

// 第二十批歌詞樣式（和紙詩鏡/流光表情堆/斷時巨刃/失重建築/
// 聲軌鎖鏡/像素奇旅，累計 119 implemented；planned 0）：
// 沿用第十七批歌詞×樣式互動機制（--line-progress/--word-ratio/
// data-line-phase/data-word-pulse 脈衝層），六種皆加入
// INTERACTIVE_STYLE_IDS，每種都有整行進度驅動與目前字驅動
// 各一個場景互動點。六種純 CSS、Canvas 預算歸零。流光表情堆
// 為原創幾何圓臉、不用任何平台表情資產；像素奇旅為夜空關卡，
// 與像素旅途的日間山丘區隔。CSS/JS 審計（舞台/嵌入列表/
// music-card/面板預覽全套、動畫只用 transform/opacity、
// reduced-motion 全停）。

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const LyricStyles = require('../public/js/modules/lyric-styles.js');
const publicDir = path.join(__dirname, '..', 'public');
const cssRaw = fs.readFileSync(path.join(publicDir, 'styles.css'), 'utf8');
const css = cssRaw.replace(/\/\*[\s\S]*?\*\//g, '');
const script = fs.readFileSync(path.join(publicDir, 'script.js'), 'utf8');

const BATCH20 = ['washi-poem-mirror', 'glow-emoji-pile', 'timebreak-blade',
  'weightless-architecture', 'soundtrack-lockmirror', 'pixel-odyssey'];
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

test('第二十批註冊表：六種 implemented（origin folia-mod）、累計 119 implemented、planned 0 即將推出', () => {
  for (const id of BATCH20) {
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
  assert.equal(LyricStyles.INTERACTIVE_STYLE_IDS.length, 116,
    '互動樣式 = 第十七至二十一批 27 + 流光/花火/黑膠唱片 + 互動推廣第一波 24 + 第二波 20 + 第三波 19 + 第四波 16 = 116');
  // 像素奇旅與像素旅途為市場獨立條目、皆可選
  assert.ok(LyricStyles.isImplemented('pixel-odyssey') && LyricStyles.isImplemented('pixel-journey'),
    '像素奇旅≠像素旅途，兩者獨立');
  assert.notEqual(LyricStyles.getStyle('pixel-odyssey').name, LyricStyles.getStyle('pixel-journey').name);
});

test('第二十批接線：六種都在拆字揭示清單（上限 240）、互動餵入沿用第十七批', () => {
  assert.ok(script.includes(
    "'washi-poem-mirror', 'glow-emoji-pile', 'timebreak-blade', 'weightless-architecture', 'soundtrack-lockmirror', 'pixel-odyssey',"),
    '六種都在拆字揭示清單');
  assert.ok(script.includes('Array.from(text).length <= 240'), '拆字上限 240 不退步');
  assert.ok(script.includes("stage.dataset.interaction = window.LyricStyles.isInteractiveStyleId(styleId) ? 'on' : 'off';"),
    '互動樣式啟用脈衝層');
});

test('第二十批每種都有歌詞×場景互動：整行進度與目前字各驅動一個場景點', () => {
  // 和紙詩鏡：墨暈帶隨進度漫開、鏡光隨目前字橫移、四等分幕次換色
  assert.ok(ruleBodies('.lyric-stage[data-style="washi-poem-mirror"] .lyric-stage-backdrop::before')
    .some(b => b.includes('scaleX(var(--line-progress, 0))')), '和紙墨暈帶隨進度漫開');
  assert.ok(ruleBodies('.lyric-stage[data-style="washi-poem-mirror"] .lyric-stage-backdrop::after')
    .some(b => b.includes('translateX(calc(var(--word-ratio, 0) * 340%))')), '和紙鏡光隨目前字橫移');
  for (const phase of [1, 2, 3]) {
    assert.ok(ruleBodies(
      `.lyric-stage[data-style="washi-poem-mirror"][data-line-phase="${phase}"] .lyric-stage-backdrop::after`).length >= 1,
      `和紙 phase ${phase} 鏡光換色`);
  }
  // 流光表情堆：表情堆隨進度漲高、流光隨目前字橫移、目前字色相隨字序
  assert.ok(ruleBodies('.lyric-stage[data-style="glow-emoji-pile"] .lyric-stage-backdrop::before')
    .some(b => b.includes('scaleY(calc(.3 + var(--line-progress, 0) * .7))')), '表情堆隨進度漲高');
  assert.ok(ruleBodies('.lyric-stage[data-style="glow-emoji-pile"] .lyric-stage-backdrop::after')
    .some(b => b.includes('translateX(calc(var(--word-ratio, 0) * 300%))')), '表情流光隨目前字橫移');
  assert.ok(ruleBodies('.lyric-stage[data-style="glow-emoji-pile"] .stage-word.active')
    .some(b => b.includes('hue-rotate(calc(var(--wi, 0) * 19deg))')), '表情目前字色相隨字序');
  // 斷時巨刃：裂帶隨進度延伸、刃光隨目前字斜掃、四等分幕次換色
  assert.ok(ruleBodies('.lyric-stage[data-style="timebreak-blade"] .lyric-stage-backdrop::before')
    .some(b => b.includes('scaleX(var(--line-progress, 0))')), '斷時裂帶隨進度延伸');
  assert.ok(ruleBodies('.lyric-stage[data-style="timebreak-blade"] .lyric-stage-backdrop::after')
    .some(b => b.includes('translateX(calc(var(--word-ratio, 0) * 380%)) skewX(-16deg)')), '斷時刃光隨目前字斜掃');
  for (const phase of [1, 2, 3]) {
    assert.ok(ruleBodies(
      `.lyric-stage[data-style="timebreak-blade"][data-line-phase="${phase}"] .lyric-stage-backdrop::after`).length >= 1,
      `斷時 phase ${phase} 刃光換色`);
  }
  // 失重建築：橫樑隨進度組裝、定位光柱隨目前字橫移
  assert.ok(ruleBodies('.lyric-stage[data-style="weightless-architecture"] .lyric-stage-backdrop::before')
    .some(b => b.includes('scaleX(var(--line-progress, 0))')), '失重橫樑隨進度組裝');
  assert.ok(ruleBodies('.lyric-stage[data-style="weightless-architecture"] .lyric-stage-backdrop::after')
    .some(b => b.includes('translateX(calc(var(--word-ratio, 0) * 340%))')), '失重定位光柱隨目前字橫移');
  // 聲軌鎖鏡：波形軌隨進度填滿、鎖定框隨目前字跟拍、四等分幕次換色
  assert.ok(ruleBodies('.lyric-stage[data-style="soundtrack-lockmirror"] .lyric-stage-backdrop::before')
    .some(b => b.includes('scaleX(var(--line-progress, 0))')), '聲軌波形隨進度填滿');
  assert.ok(ruleBodies('.lyric-stage[data-style="soundtrack-lockmirror"] .lyric-stage-backdrop::after')
    .some(b => b.includes('translateX(calc(var(--word-ratio, 0) * 330%))')), '聲軌鎖定框隨目前字跟拍');
  for (const phase of [1, 2, 3]) {
    assert.ok(ruleBodies(
      `.lyric-stage[data-style="soundtrack-lockmirror"][data-line-phase="${phase}"] .lyric-stage-backdrop::after`).length >= 1,
      `聲軌 phase ${phase} 鎖定框換色`);
  }
  // 像素奇旅：平台帶隨進度逐格點亮、檢查點隨目前字跳格、四等分幕次換色
  assert.ok(ruleBodies('.lyric-stage[data-style="pixel-odyssey"] .lyric-stage-backdrop::before')
    .some(b => b.includes('scaleX(var(--line-progress, 0))')), '像素平台帶隨進度點亮');
  assert.ok(ruleBodies('.lyric-stage[data-style="pixel-odyssey"] .lyric-stage-backdrop::after')
    .some(b => b.includes('translateX(calc(var(--word-ratio, 0) * 380%))')), '像素檢查點隨目前字跳格');
  for (const phase of [1, 2, 3]) {
    assert.ok(ruleBodies(
      `.lyric-stage[data-style="pixel-odyssey"][data-line-phase="${phase}"] .lyric-stage-backdrop::after`).length >= 1,
      `像素 phase ${phase} 檢查點換色`);
  }
  // 六種都有專屬脈衝色
  for (const id of BATCH20) {
    assert.ok(ruleBodies(`.lyric-stage[data-style="${id}"]`).some(b => b.includes('--pulse-color:')),
      `${id} 應有專屬脈衝色`);
  }
});

test('第二十批純 CSS：ambientParticleBudget 歸零、Canvas 清單不新增', () => {
  const { ambientParticleBudget } = LyricStyles;
  for (const id of BATCH20) {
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

test('第二十批全套 CSS：舞台/嵌入列表/music-card/面板預覽六種齊全', () => {
  const embeddedBgs = new Set();
  for (const id of BATCH20) {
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
  assert.equal(embeddedBgs.size, 6, '第二十批嵌入背景互不相同');
  assert.ok(ruleBodies('html[data-lyric-style="washi-poem-mirror"] .music-card')
    .some(b => /color:#2e2a24/.test(b)), '和紙詩鏡 music-card 固定深字');
});

test('第二十批效能封頂：新 keyframes 只用 transform/opacity、reduced-motion 全停', () => {
  for (const name of ['lyricWashiInk', 'lyricEmojiPop', 'lyricBladeRejoin',
    'lyricWeightlessFloat', 'lyricLockMirror', 'lyricPixelQuest']) {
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
  for (const id of BATCH20) {
    assert.ok(css.includes(`.lyric-stage.stage-reduced-motion[data-style="${id}"] .stage-word`),
      `${id} reduced-motion 應停字詞位移`);
    assert.ok(css.includes(
      `.lyric-stage.stage-reduced-motion[data-style="${id}"] .lyric-stage-backdrop::before`),
      `${id} reduced-motion 應停進度驅動場景`);
    assert.ok(css.includes(
      `.lyric-stage.stage-reduced-motion[data-style="${id}"] .lyric-stage-backdrop::after`),
      `${id} reduced-motion 應停目前字驅動場景`);
  }
});

test('第二十批全螢幕與手機：布景略透、手機寬度收斂', () => {
  for (const id of BATCH20) {
    const bodies = ruleBodies(
      `html[data-lyric-fullscreen="on"] .lyric-stage[data-style="${id}"] .lyric-stage-backdrop`);
    assert.ok(bodies.some(b => /opacity:\s*\.86/.test(b)), `${id} 全螢幕布景略透`);
  }
  const batch20Css = cssRaw.slice(cssRaw.indexOf('/* 第二十批面板預覽 */'));
  assert.ok(batch20Css.includes('@media (max-width: 767px)'), '第二十批應有手機收斂規則');
  assert.ok(batch20Css.includes('.lyric-stage[data-style="washi-poem-mirror"] .lyric-stage-backdrop::before { height: 6%; }'),
    '墨暈帶手機收斂');
  assert.ok(batch20Css.includes('.lyric-stage[data-style="glow-emoji-pile"] .lyric-stage-backdrop::before { height: 17%; }'),
    '表情堆手機收斂');
  assert.ok(batch20Css.includes('.lyric-stage[data-style="pixel-odyssey"] .lyric-stage-backdrop::before { height: 7%; }'),
    '平台帶手機收斂');
});
