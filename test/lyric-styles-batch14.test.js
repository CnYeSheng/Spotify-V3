'use strict';

// 第十四批歌詞樣式（體素街機/暗房顯影/重工電鋸火花/血月鴉群/
// 空間玻璃視窗/隧道遠光，累計 119 implemented；planned 0）：
// 重工電鋸火花共用既有 Canvas/rAF（ambientParticleBudget 預算
// 封頂、向下扇形噴濺），其餘五種純 CSS 預算歸零；暗房安全燈與
// 隧道遠光慢呼吸、峰值亮度封頂不頻閃（光敏安全），CSS/JS 審計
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

const BATCH14 = ['voxel-arcade', 'darkroom', 'chainsaw-sparks', 'blood-moon-crows', 'spatial-glass', 'tunnel-headlight'];
const CSS_ONLY = BATCH14.filter(id => id !== 'chainsaw-sparks');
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

test('第十四批註冊表：六種 implemented（origin folia-mod）、累計 119 implemented、planned 0 即將推出', () => {
  for (const id of BATCH14) {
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

test('重工電鋸火花 Canvas 預算：桌面三段上限、手機降載 55%、DPR、reduced-motion 歸零', () => {
  const { ambientParticleBudget } = LyricStyles;
  assert.deepEqual(['calm', 'normal', 'chaotic'].map(i =>
    ambientParticleBudget('chainsaw-sparks', i, 1280, false).maxParticles),
    [66, 114, 180], '桌面粒子上限 calm/normal/chaotic');
  assert.deepEqual(['calm', 'normal', 'chaotic'].map(i =>
    ambientParticleBudget('chainsaw-sparks', i, 1280, false).burstParticles),
    [15, 26, 42], '單發火花量');
  for (const intensity of ['calm', 'normal', 'chaotic']) {
    const desktop = ambientParticleBudget('chainsaw-sparks', intensity, 1280, false);
    const mobile = ambientParticleBudget('chainsaw-sparks', intensity, 390, false);
    assert.equal(mobile.maxParticles, Math.floor(desktop.maxParticles * 0.55),
      `${intensity} 手機降載 55%`);
    assert.equal(mobile.burstParticles, Math.max(6, Math.floor(desktop.burstParticles * 0.55)),
      `${intensity} 手機單發降載 55%`);
    assert.deepEqual(ambientParticleBudget('chainsaw-sparks', intensity, 1280, true),
      { maxParticles: 0, burstParticles: 0, dprCap: 1 }, `${intensity} reduced-motion 歸零不啟 rAF`);
  }
  assert.equal(ambientParticleBudget('chainsaw-sparks', 'calm', 1280, false).dprCap, 1.5);
  assert.equal(ambientParticleBudget('chainsaw-sparks', 'normal', 1280, false).dprCap, 2);
  assert.equal(ambientParticleBudget('chainsaw-sparks', 'chaotic', 1280, false).dprCap, 2);
  assert.equal(ambientParticleBudget('chainsaw-sparks', 'normal', 767, false).maxParticles,
    Math.floor(114 * 0.55), '767px 降載');
  assert.equal(ambientParticleBudget('chainsaw-sparks', 'normal', 768, false).maxParticles,
    114, '768px 為降載門檻');
  assert.ok(ruleBodies('.lyric-stage[data-style="chainsaw-sparks"] .lyric-stage-canvas')
    .some(b => /opacity:\s*1/.test(b)), '電鋸應啟用共用 Canvas');
  assert.ok(css.includes('.lyric-stage.stage-reduced-motion[data-style="chainsaw-sparks"] .lyric-stage-canvas { display: none; }'),
    'reduced-motion 電鋸畫布隱藏');
});

test('第十四批其餘五種純 CSS：ambientParticleBudget 歸零、Canvas 清單只新增電鋸', () => {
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
    '電鋸是綻放型非常駐型、水底教室是常駐型');
});

test('第十四批全套 CSS：舞台/嵌入列表/music-card/面板預覽六種齊全', () => {
  const embeddedBgs = new Set();
  for (const id of BATCH14) {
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
  assert.equal(embeddedBgs.size, 6, '第十四批嵌入背景互不相同');
  // 固定淺底（暗房相紙）固定深墨字保對比；血月紅底目前字暖白
  assert.ok(ruleBodies('html[data-lyric-style="darkroom"] .music-card')
    .some(b => /color:#3a2418/.test(b)), '暗房 music-card 固定深墨字');
  assert.ok(ruleBodies('.lyric-stage[data-style="darkroom"] .stage-word.passed')
    .some(b => /color:\s*#3a2418/.test(b)), '暗房唱過字固定深墨');
  assert.ok(ruleBodies('.lyric-stage[data-style="blood-moon-crows"] .stage-word.active')
    .some(b => /color:\s*#fff1e6/.test(b)), '血月目前字固定暖白');
  assert.ok(ruleBodies('.lyric-stage[data-style="spatial-glass"] .stage-word.active')
    .some(b => /color:\s*#0c3049/.test(b)), '玻璃目前字固定深青墨');
});

test('光敏安全：暗房安全燈/隧道遠光/電鋸切口慢呼吸、峰值亮度封頂不頻閃', () => {
  const cases = [
    ['lyricDarkroomLamp', '.72'],
    ['lyricTunnelBeam', '.66'],
    ['lyricSawCut', '.75']
  ];
  for (const [name, cap] of cases) {
    const m = css.match(new RegExp(`@keyframes ${name} \\{([\\s\\S]*?)\\n\\}`));
    assert.ok(m, `應有 @keyframes ${name}`);
    assert.ok(m[1].includes(`opacity: calc(${cap} * var(--stage-glow,.75))`),
      `${name} 峰值亮度 ${cap} × --stage-glow 封頂`);
    // 慢呼吸只有 from/to 兩格，無快速明滅關鍵格
    const frames = [...m[1].matchAll(/([\w%,\s]+)\{([^}]*)\}/g)];
    assert.equal(frames.length, 2, `${name} 只有起訖兩格慢呼吸`);
  }
  const beam = ruleBodies('.lyric-stage[data-style="tunnel-headlight"] .lyric-stage-backdrop::after')
    .join('\n');
  assert.ok(/animation:\s*lyricTunnelBeam calc\(9s \/ var\(--stage-motion,1\)\) ease-in-out infinite alternate/.test(beam),
    '遠光週期 9s 除以強度 motionScale（calm 約 20 秒、chaotic 約 5.3 秒一呼一吸）');
  const period = i => 9 / LyricStyles.intensityParams(i).motionScale;
  assert.ok(period('calm') > 19 && period('chaotic') > 5,
    '遠光呼吸週期隨強度但最快仍逾 5 秒，不頻閃');
  const peak = i => 0.66 * LyricStyles.intensityParams(i).glow;
  assert.ok(peak('calm') < peak('normal') && peak('normal') < peak('chaotic') && peak('chaotic') <= 0.66,
    '遠光峰值亮度隨強度且封頂 0.66');
});

test('第十四批渲染接線：六種拆字揭示（上限 240 沿用）、電鋸三處綻放觸發', () => {
  assert.ok(script.includes("'voxel-arcade', 'darkroom', 'chainsaw-sparks', 'blood-moon-crows', 'spatial-glass', 'tunnel-headlight'"),
    '六種都在拆字揭示清單');
  assert.ok(script.includes('Array.from(text).length <= 240'), '拆字上限 240 不退步');
  assert.ok(script.includes("if (styleId === 'chainsaw-sparks' && !isInterlude && text) this._burstStageParticles(null, 1);"),
    '換句綻放一發');
  assert.ok(script.includes("becameActive && this._lyricStyleSettings.styleId === 'chainsaw-sparks'"),
    '目前字切換小綻放');
  assert.ok(script.includes("this._lyricStyleSettings.styleId === 'chainsaw-sparks' && revealed > 0"),
    '拆字揭示新字元小綻放');
  assert.ok(script.includes('const angle = saw ? Math.PI * (0.12 + Math.random() * 0.76)'),
    '火花向下扇形噴濺（角度限下半平面）');
  assert.ok(script.includes('saw ? 520'), '電鋸火花重力最強快速墜落');
});

test('第十四批效能封頂：新 keyframes 只用 transform/opacity、reduced-motion 全停', () => {
  for (const name of ['lyricVoxelTerrain', 'lyricVoxelFloat', 'lyricVoxelStack',
    'lyricDarkroomPaper', 'lyricDarkroomLamp', 'lyricDarkroomDevelop',
    'lyricSawSpin', 'lyricSawCut', 'lyricSawGlow',
    'lyricBloodMoon', 'lyricCrowDrift', 'lyricBloodGlow',
    'lyricGlassFloat', 'lyricGlassDrift', 'lyricGlassGlow',
    'lyricTunnelRush', 'lyricTunnelBeam', 'lyricTunnelGlow']) {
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
  for (const id of BATCH14) {
    assert.ok(css.includes(`.lyric-stage.stage-reduced-motion[data-style="${id}"] .stage-word`),
      `${id} reduced-motion 應停字詞位移`);
  }
});

test('第十四批全螢幕與手機：布景略透、手機寬度收斂', () => {
  for (const id of BATCH14) {
    const bodies = ruleBodies(
      `html[data-lyric-fullscreen="on"] .lyric-stage[data-style="${id}"] .lyric-stage-backdrop`);
    assert.ok(bodies.some(b => /opacity:\s*\.86/.test(b)), `${id} 全螢幕布景略透`);
  }
  const batch14Css = cssRaw.slice(cssRaw.indexOf('/* 第十四批面板預覽 */'));
  assert.ok(batch14Css.includes('@media (max-width: 767px)'), '第十四批應有手機收斂規則');
  assert.ok(batch14Css.includes('.lyric-stage[data-style="darkroom"] .lyric-stage-backdrop::before { left: 4%; right: 4%; top: 12%; bottom: 10%; }'),
    '暗房相紙手機收斂');
  assert.ok(batch14Css.includes('.lyric-stage[data-style="chainsaw-sparks"] .lyric-stage-backdrop::before { width: 24vmin; height: 24vmin; right: -9vmin; top: 8%; }'),
    '圓鋸手機收斂不擋字');
  assert.ok(batch14Css.includes('.lyric-stage[data-style="blood-moon-crows"] .lyric-stage-backdrop::before { width: 22vmin; height: 22vmin; right: 5%; top: 5%; }'),
    '血月手機收斂');
  assert.ok(batch14Css.includes('.lyric-stage[data-style="tunnel-headlight"] .lyric-stage-backdrop::after { width: 58vmin; bottom: 10%; }'),
    '遠光手機收斂');
});
