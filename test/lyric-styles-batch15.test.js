'use strict';

// 第十五批歌詞樣式（建築工程藍圖/黑色電影/非歐傳送門/水底教室/
// 末班地鐵，累計 119 implemented；planned 0）：水底教室共用既有
// Canvas/rAF（ambientParticleBudget 預算封頂、常駐氣泡回收重用），
// 其餘四種純 CSS 預算歸零；黑色電影聚光、水底光柱、末班地鐵
// 車廂燈慢呼吸、峰值亮度封頂不頻閃（光敏安全），CSS/JS 審計
// （舞台/嵌入列表/music-card/面板預覽全套、動畫只用
// transform/opacity）。

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const LyricStyles = require('../public/js/modules/lyric-styles.js');
const publicDir = path.join(__dirname, '..', 'public');
const cssRaw = fs.readFileSync(path.join(publicDir, 'styles.css'), 'utf8');
const css = cssRaw.replace(/\/\*[\s\S]*?\*\//g, '');
const script = fs.readFileSync(path.join(publicDir, 'script.js'), 'utf8');

const BATCH15 = ['blueprint', 'film-noir', 'non-euclidean-portal', 'underwater-classroom', 'last-metro'];
const CSS_ONLY = BATCH15.filter(id => id !== 'underwater-classroom');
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

test('第十五批註冊表：五種 implemented（origin folia-mod）、累計 119 implemented、planned 0 即將推出', () => {
  for (const id of BATCH15) {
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

test('水底教室 Canvas 預算：桌面三段上限、手機降載 55%、DPR、reduced-motion 歸零', () => {
  const { ambientParticleBudget } = LyricStyles;
  assert.deepEqual(['calm', 'normal', 'chaotic'].map(i =>
    ambientParticleBudget('underwater-classroom', i, 1280, false).maxParticles),
    [30, 52, 84], '桌面氣泡上限 calm/normal/chaotic');
  assert.deepEqual(['calm', 'normal', 'chaotic'].map(i =>
    ambientParticleBudget('underwater-classroom', i, 1280, false).burstParticles),
    [0, 0, 0], '常駐型無綻放');
  for (const intensity of ['calm', 'normal', 'chaotic']) {
    const desktop = ambientParticleBudget('underwater-classroom', intensity, 1280, false);
    const mobile = ambientParticleBudget('underwater-classroom', intensity, 390, false);
    assert.equal(mobile.maxParticles, Math.floor(desktop.maxParticles * 0.55),
      `${intensity} 手機降載 55%`);
    assert.equal(mobile.burstParticles, 0, `${intensity} 手機仍無綻放`);
    assert.deepEqual(ambientParticleBudget('underwater-classroom', intensity, 1280, true),
      { maxParticles: 0, burstParticles: 0, dprCap: 1 }, `${intensity} reduced-motion 歸零不啟 rAF`);
  }
  assert.equal(ambientParticleBudget('underwater-classroom', 'calm', 1280, false).dprCap, 1.5);
  assert.equal(ambientParticleBudget('underwater-classroom', 'normal', 1280, false).dprCap, 2);
  assert.equal(ambientParticleBudget('underwater-classroom', 'chaotic', 1280, false).dprCap, 2);
  assert.equal(ambientParticleBudget('underwater-classroom', 'normal', 767, false).maxParticles,
    Math.floor(52 * 0.55), '767px 降載');
  assert.equal(ambientParticleBudget('underwater-classroom', 'normal', 768, false).maxParticles,
    52, '768px 為降載門檻');
  assert.ok(ruleBodies('.lyric-stage[data-style="underwater-classroom"] .lyric-stage-canvas')
    .some(b => /opacity:\s*1/.test(b)), '水底教室應啟用共用 Canvas');
  assert.ok(css.includes('.lyric-stage.stage-reduced-motion[data-style="underwater-classroom"] .lyric-stage-canvas { display: none; }'),
    'reduced-motion 水底教室畫布隱藏');
});

test('第十五批其餘四種純 CSS：ambientParticleBudget 歸零、Canvas 清單只新增水底教室', () => {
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
    '水底教室是常駐型氣泡');
});

test('第十五批全套 CSS：舞台/嵌入列表/music-card/面板預覽五種齊全', () => {
  const embeddedBgs = new Set();
  for (const id of BATCH15) {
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
  assert.equal(embeddedBgs.size, 5, '第十五批嵌入背景互不相同');
  // 固定底色 music-card 固定文字色、淺色標籤上固定深墨字保對比
  assert.ok(ruleBodies('html[data-lyric-style="blueprint"] .music-card')
    .some(b => /color:#eaf4ff/.test(b)), '藍圖 music-card 固定亮字');
  assert.ok(ruleBodies('html[data-lyric-style="film-noir"] .music-card')
    .some(b => /color:#f5f5f2/.test(b)), '黑色電影 music-card 固定亮字');
  // LIZI 第 4 批移植：藍圖唱中 bright #e9f9ff、水底粉筆唱中 #fff1cf
  assert.ok(ruleBodies('.lyric-stage[data-style="blueprint"] .stage-word.active')
    .some(b => /color:\s*#e9f9ff/.test(b)), '藍圖目前字固定亮青白');
  assert.ok(ruleBodies('.lyric-stage[data-style="underwater-classroom"] .stage-word.active')
    .some(b => /color:\s*#fff1cf/.test(b)), '水底教室目前字固定暖粉筆');
  assert.ok(ruleBodies('.lyric-stage[data-style="last-metro"] .stage-word.active')
    .some(b => /color:\s*#2b1d02/.test(b)), '末班地鐵目前字固定深墨');
});

test('光敏安全：黑色電影聚光/水底光柱/末班地鐵燈暈慢呼吸、峰值亮度封頂不頻閃', () => {
  const cases = [
    ['liziNoirFlash', '.58'], // LIZI 604 移植（原 lyricNoirSpot 已刪）
    ['liziTyndall', '.68'], // LIZI 617 移植（原 lyricClassRays 已刪）
    ['lyricMetroLamp', '.66']
  ];
  for (const [name, cap] of cases) {
    const m = css.match(new RegExp(`@keyframes ${name} \\{([\\s\\S]*?)\\n\\}`));
    assert.ok(m, `應有 @keyframes ${name}`);
    assert.ok(m[1].includes(`opacity: calc(${cap} * var(--stage-glow,.75))`),
      `${name} 峰值亮度 ${cap} × --stage-glow 封頂`);
    const frames = [...m[1].matchAll(/([\w%,\s]+)\{([^}]*)\}/g)];
    assert.equal(frames.length, 2, `${name} 只有起訖兩格慢呼吸`);
  }
  const spot = ruleBodies('.lyric-stage[data-style="film-noir"] .lyric-stage-backdrop::after')
    .join('\n');
  assert.ok(/animation:\s*liziNoirFlash calc\(11s \/ var\(--stage-motion, ?1\)\) ease-in-out infinite alternate/.test(spot),
    '聚光週期 11s 除以強度 motionScale（calm 約 24 秒、chaotic 約 6.5 秒一呼一吸）');
  const period = i => 11 / LyricStyles.intensityParams(i).motionScale;
  assert.ok(period('calm') > 23 && period('chaotic') > 6,
    '聚光呼吸週期隨強度但最快仍逾 6 秒，不頻閃');
  const peak = i => 0.58 * LyricStyles.intensityParams(i).glow;
  assert.ok(peak('calm') < peak('normal') && peak('normal') < peak('chaotic') && peak('chaotic') <= 0.58,
    '聚光峰值亮度隨強度且封頂 0.58');
});

test('第十五批渲染接線：五種拆字揭示（上限 240 沿用）、水底教室氣泡常駐接線', () => {
  assert.ok(script.includes("'blueprint', 'film-noir', 'non-euclidean-portal', 'underwater-classroom', 'last-metro',"),
    '五種都在拆字揭示清單');
  assert.ok(script.includes('Array.from(text).length <= 240'), '拆字上限 240 不退步');
  assert.ok(script.includes("if (styleId === 'underwater-classroom') {"),
    '氣泡生成/繪製分支');
  assert.ok(script.includes("'code-rain', 'quiet-snow', 'embers', 'glitter-flow', 'bioluminescence', 'underwater-classroom'"),
    '常駐型 fallback 清單含水底教室');
  assert.ok(script.includes("ctx.strokeStyle = '#dcfaff';"), '氣泡空心環描邊（LIZI 617 原色）');
  assert.ok(script.includes('Object.assign(p, this._spawnAmbientParticle(styleId, false));'),
    '氣泡出界回收重用、數量恆等於預算');
});

test('第十五批效能封頂：新 keyframes 只用 transform/opacity、reduced-motion 全停', () => {
  // LIZI 第 4 批已刪藍圖/黑色電影/傳送門/水底原創 keyframes，改驗移植 keyframes
  for (const name of ['liziBlueprintDial', 'liziBlueprintDraw',
    'liziNoirBlinds', 'liziNoirFlash', 'liziNoirPlaster',
    'liziPortalCold', 'liziPortalWarm', 'liziPortalCross',
    'liziTyndall', 'liziChalkBuoy',
    'lyricMetroTrain', 'lyricMetroLamp', 'lyricMetroSign']) {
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
  for (const id of BATCH15) {
    assert.ok(css.includes(`.lyric-stage.stage-reduced-motion[data-style="${id}"] .stage-word`),
      `${id} reduced-motion 應停字詞位移`);
  }
});

test('第十五批全螢幕與手機：布景略透、手機寬度收斂', () => {
  for (const id of BATCH15) {
    const bodies = ruleBodies(
      `html[data-lyric-fullscreen="on"] .lyric-stage[data-style="${id}"] .lyric-stage-backdrop`);
    assert.ok(bodies.some(b => /opacity:\s*\.86/.test(b)), `${id} 全螢幕布景略透`);
  }
  const batch15Css = cssRaw.slice(cssRaw.indexOf('/* 第十五批面板預覽 */'));
  assert.ok(batch15Css.includes('@media (max-width: 767px)'), '第十五批應有手機收斂規則');
  assert.ok(batch15Css.includes('.lyric-stage[data-style="blueprint"] .lyric-stage-backdrop::before { left: 4%; right: 4%; top: 9%; bottom: 9%; }'),
    '藍圖標註框手機收斂');
  assert.ok(batch15Css.includes('.lyric-stage[data-style="non-euclidean-portal"] .lyric-stage-backdrop::before { width: 72vmin; height: 72vmin; }'),
    '傳送門方框手機收斂');
  assert.ok(batch15Css.includes('.lyric-stage[data-style="underwater-classroom"] .lyric-stage-backdrop::after { height: 24%; }'),
    '課桌剪影手機收斂');
  assert.ok(batch15Css.includes('.lyric-stage[data-style="last-metro"] .lyric-stage-backdrop::before { height: 17%; bottom: 9%; }'),
    '列車剪影手機收斂不擋字');
});
