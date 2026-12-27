'use strict';

// 第二十一批（最後）歌詞樣式（光柵字境/手寫/空間遊走之線/
// 暗工業檔案/信號撕裂，累計 119/119 implemented、planned 0
// 結案）：沿用第十七批歌詞×樣式互動機制（--line-progress/
// --word-ratio/data-line-phase/data-word-pulse 脈衝層），五種
// 皆加入 INTERACTIVE_STYLE_IDS，每種都有整行進度驅動與目前字
// 驅動各一個場景互動點且互不重複。五種純 CSS、Canvas 預算
// 歸零。光敏安全：光柵掃描帶慢速縱移、信號撕裂只用靜態錯位
// ＋14s 長週期單次緩移＋亮度封頂，不頻閃。CSS/JS 審計（舞台/
// 嵌入列表/music-card/面板預覽全套、動畫只用 transform/
// opacity、reduced-motion 全停、面板無「即將推出」殘留）。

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

const BATCH21 = ['raster-word-realm', 'handwriting', 'spatial-wandering-line',
  'dark-industrial-archive', 'signal-tear'];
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

test('第二十一批註冊表：五種 implemented（origin folia-mod）、119/119、planned 歸零結案', () => {
  for (const id of BATCH21) {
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
    '119/119 implemented');
  assert.equal(LyricStyles.STYLES.filter(s => s.status === 'planned').length, 0,
    'planned 歸零，面板無「即將推出」殘留');
  assert.ok(LyricStyles.ALL_STYLES.every(s => !s.concept.startsWith('推想：')),
    '全註冊表概念皆已實作定案、無推想殘留');
  assert.ok(!indexHtml.includes('即將推出'), 'index.html 面板註解無「即將推出」殘留');
  assert.equal(LyricStyles.INTERACTIVE_STYLE_IDS.length, 116,
    '互動樣式 = 第十七至二十一批 27 + 流光/花火/黑膠唱片 + 互動推廣第一波 24 + 第二波 20 + 第三波 19 + 第四波 16 = 116');
});

test('第二十一批接線：五種都在拆字揭示清單（上限 240）、互動餵入沿用第十七批', () => {
  assert.ok(script.includes(
    "'raster-word-realm', 'handwriting', 'spatial-wandering-line', 'dark-industrial-archive', 'signal-tear',"),
    '五種都在拆字揭示清單');
  assert.ok(script.includes('Array.from(text).length <= 240'), '拆字上限 240 不退步');
  assert.ok(script.includes("stage.dataset.interaction = window.LyricStyles.isInteractiveStyleId(styleId) ? 'on' : 'off';"),
    '互動樣式啟用脈衝層');
});

test('第二十一批每種都有歌詞×場景互動：整行進度與目前字各驅動一個場景點', () => {
  // 光柵字境：光柵列隨進度自底部逐列組裝（scaleY）、掃描帶隨目前字縱移、四等分換色
  assert.ok(ruleBodies('.lyric-stage[data-style="raster-word-realm"] .lyric-stage-backdrop::before')
    .some(b => b.includes('scaleY(var(--line-progress, 0))')), '光柵列隨進度逐列組裝');
  assert.ok(ruleBodies('.lyric-stage[data-style="raster-word-realm"] .lyric-stage-backdrop::after')
    .some(b => b.includes('translateY(calc(var(--word-ratio, 0) * 620%))')), '光柵掃描帶隨目前字縱移');
  assert.ok(ruleBodies('.lyric-stage[data-style="raster-word-realm"] .stage-word.active')
    .some(b => b.includes('hue-rotate(calc(var(--wi, 0) * 11deg))')), '光柵目前字色相隨字序');
  // 手寫：墨水筆跡隨進度延伸、筆尖光隨目前字移動、四等分換墨色
  assert.ok(ruleBodies('.lyric-stage[data-style="handwriting"] .lyric-stage-backdrop::before')
    .some(b => b.includes('scaleX(var(--line-progress, 0))')), '手寫筆跡隨進度延伸');
  assert.ok(ruleBodies('.lyric-stage[data-style="handwriting"] .lyric-stage-backdrop::after')
    .some(b => b.includes('translateX(calc(var(--word-ratio, 0) * 400%))')), '手寫筆尖隨目前字移動');
  // 空間遊走之線：線軌隨進度延伸、節點隨目前字前進且幕次升降
  assert.ok(ruleBodies('.lyric-stage[data-style="spatial-wandering-line"] .lyric-stage-backdrop::before')
    .some(b => b.includes('scaleX(var(--line-progress, 0))')), '遊走線軌隨進度延伸');
  assert.ok(ruleBodies('.lyric-stage[data-style="spatial-wandering-line"] .lyric-stage-backdrop::after')
    .some(b => b.includes('translateX(calc(var(--word-ratio, 0) * 430%))')), '遊走節點隨目前字前進');
  assert.ok(ruleBodies('.lyric-stage[data-style="spatial-wandering-line"][data-line-phase="1"] .lyric-stage-backdrop::after')
    .some(b => b.includes('translateY(-46%)')), '遊走節點幕次 1 上升');
  assert.ok(ruleBodies('.lyric-stage[data-style="spatial-wandering-line"][data-line-phase="2"] .lyric-stage-backdrop::after')
    .some(b => b.includes('translateY(38%)')), '遊走節點幕次 2 下降');
  // 暗工業檔案：抽屜帶隨進度拉開、檢索燈隨目前字橫移
  assert.ok(ruleBodies('.lyric-stage[data-style="dark-industrial-archive"] .lyric-stage-backdrop::before')
    .some(b => b.includes('scaleX(var(--line-progress, 0))')), '檔案抽屜帶隨進度拉開');
  assert.ok(ruleBodies('.lyric-stage[data-style="dark-industrial-archive"] .lyric-stage-backdrop::after')
    .some(b => b.includes('translateX(calc(var(--word-ratio, 0) * 360%))')), '檔案檢索燈隨目前字橫移');
  // 信號撕裂：修復帶隨進度拼回、撕裂縫隨目前字緩移
  assert.ok(ruleBodies('.lyric-stage[data-style="signal-tear"] .lyric-stage-backdrop::before')
    .some(b => b.includes('scaleX(var(--line-progress, 0))')), '信號修復帶隨進度拼回');
  assert.ok(ruleBodies('.lyric-stage[data-style="signal-tear"] .lyric-stage-backdrop::after')
    .some(b => b.includes('translateX(calc(var(--word-ratio, 0) * 400%))')), '信號撕裂縫隨目前字緩移');
  // 光柵/手寫/檔案/信號四等分幕次換色
  for (const id of ['raster-word-realm', 'handwriting', 'dark-industrial-archive', 'signal-tear']) {
    for (const phase of [1, 2, 3]) {
      assert.ok(ruleBodies(
        `.lyric-stage[data-style="${id}"][data-line-phase="${phase}"] .lyric-stage-backdrop::after`).length >= 1,
        `${id} phase ${phase} 換色`);
    }
  }
  // 五種都有專屬脈衝色
  for (const id of BATCH21) {
    assert.ok(ruleBodies(`.lyric-stage[data-style="${id}"]`).some(b => b.includes('--pulse-color:')),
      `${id} 應有專屬脈衝色`);
  }
});

test('第二十一批光敏安全：信號撕裂長週期單次緩移、亮度封頂、不頻閃', () => {
  const tear = ruleBodies('.lyric-stage[data-style="signal-tear"] .lyric-stage-backdrop::after').join('\n');
  assert.ok(tear.includes('opacity: calc(.5 * var(--stage-glow, .75))'), '撕裂縫亮度以 --stage-glow 封頂');
  assert.ok(tear.includes('animation: lyricSignalTearDrift calc(14s / var(--stage-motion, 1))'),
    '撕裂緩移為 14s 長週期（calm 更長），非快速閃爍');
  assert.ok(tear.includes('transition: transform 420ms ease'), '撕裂縫隨字緩移非硬閃');
  const m = css.match(/@keyframes lyricSignalTearDrift \{([\s\S]*?)\n\}/);
  assert.ok(m, '應有 lyricSignalTearDrift');
  for (const om of m[1].matchAll(/opacity:\s*([\d.]+)/g)) {
    assert.ok(Number(om[1]) <= 0.5, `撕裂緩移峰值不透明度 ${om[1]} 應 <= 0.5`);
  }
  // 待唱字只用靜態錯位、無閃爍動畫
  const waiting = ruleBodies('.lyric-stage[data-style="signal-tear"] .stage-word.waiting').join('\n');
  assert.ok(!waiting.includes('animation'), '信號待唱字靜態錯位、不閃爍');
  // 光柵掃描帶慢速縱移＋亮度封頂
  const raster = ruleBodies('.lyric-stage[data-style="raster-word-realm"] .lyric-stage-backdrop::after').join('\n');
  assert.ok(raster.includes('opacity: calc(.5 * var(--stage-glow, .75))'), '光柵掃描帶亮度封頂');
  assert.ok(raster.includes('transition: transform 420ms ease'), '光柵掃描帶慢速縱移');
});

test('第二十一批純 CSS：ambientParticleBudget 歸零、Canvas 清單不新增', () => {
  const { ambientParticleBudget } = LyricStyles;
  for (const id of BATCH21) {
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

test('第二十一批全套 CSS：舞台/嵌入列表/music-card/面板預覽五種齊全', () => {
  const embeddedBgs = new Set();
  for (const id of BATCH21) {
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
    for (const sm of active.matchAll(/scale\(([\d.]+)\)/g)) {
      assert.ok(Number(sm[1]) <= 1.08, `${id} 目前字放大 ${sm[1]} 應 <= 1.08`);
    }
  }
  assert.equal(embeddedBgs.size, 5, '第二十一批嵌入背景互不相同');
  assert.ok(ruleBodies('html[data-lyric-style="handwriting"] .music-card')
    .some(b => /color:#2b2620/.test(b)), '手寫 music-card 固定深字');
});

test('第二十一批效能封頂：新 keyframes 只用 transform/opacity、reduced-motion 全停', () => {
  for (const name of ['lyricRasterAssemble', 'lyricHandStroke', 'lyricWanderNode',
    'lyricArchivePull', 'lyricSignalTearDrift', 'lyricSignalRejoin']) {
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
  for (const id of BATCH21) {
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

test('第二十一批全螢幕與手機：布景略透、手機寬度收斂', () => {
  for (const id of BATCH21) {
    const bodies = ruleBodies(
      `html[data-lyric-fullscreen="on"] .lyric-stage[data-style="${id}"] .lyric-stage-backdrop`);
    assert.ok(bodies.some(b => /opacity:\s*\.86/.test(b)), `${id} 全螢幕布景略透`);
  }
  const batch21Css = cssRaw.slice(cssRaw.indexOf('/* 第二十一批面板預覽 */'));
  assert.ok(batch21Css.includes('@media (max-width: 767px)'), '第二十一批應有手機收斂規則');
  assert.ok(batch21Css.includes('.lyric-stage[data-style="raster-word-realm"] .lyric-stage-backdrop::before { height: 12%; }'),
    '光柵列手機收斂');
  assert.ok(batch21Css.includes('.lyric-stage[data-style="signal-tear"] .lyric-stage-backdrop::before { height: 7%; }'),
    '信號修復帶手機收斂');
});
