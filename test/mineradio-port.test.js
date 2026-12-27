'use strict';
/**
 * Mineradio 移植（波 3，2026-12-27，GPL-3.0 併入 AGPL-3.0，見
 * NOTICE、docs/mineradio-port.md）：13 種視覺預設可疊加視覺層、
 * 原名/原參數還原（儲存 id 不變）、第三方預設原創近似、
 * 效能封頂/手機降載/reduced-motion/
 * 光敏安全、歌詞顯示/動態補強、歌詞衍生標記與跨來源翻譯嫁接。
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const VP = require('../public/js/modules/visual-presets.js');
const lyrics = require('../lyrics/index.js');
const util = require('../lyrics/util.js');

const ROOT = path.join(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const layer = read('public/js/modules/visual-layer.js');
const css = read('public/styles.css');
const html = read('public/index.html');
const script = read('public/script.js');
const sw = read('public/sw.js');
const notice = read('NOTICE');
const docs = read('docs/mineradio-port.md');

test('視覺預設盤點：13 種齊全、索引對照 Mineradio presetMeta', () => {
  assert.equal(VP.PRESETS.length, 13);
  assert.deepEqual(VP.PRESETS.map((p) => p.index),
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  assert.deepEqual(VP.PRESET_IDS, [
    'cover-silk', 'tunnel', 'orbit-planet', 'void', 'vinyl', 'star-river',
    'skull-particles', 'sonic-terrain', 'sonic-wallpaper', 'eclipse-ring',
    'neon-rain', 'prism-wings', 'abyss-bloom'
  ]);
  // 面板順序對照 presetDisplayOrder [0,9,10,11,12,6,7,8,5,4,2,1,3]，off 最前
  assert.deepEqual(VP.DISPLAY_ORDER, ['off', 'cover-silk', 'eclipse-ring',
    'neon-rain', 'prism-wings', 'abyss-bloom', 'skull-particles',
    'sonic-terrain', 'sonic-wallpaper', 'star-river', 'vinyl',
    'orbit-planet', 'tunnel', 'void']);
});

test('原名還原：presetMeta 原名/描述、id 不變、第三方標作者近似', () => {
  // 原碼寫法（簡體＋英文副名）以原碼為準
  assert.deepEqual(VP.PRESETS.map((p) => p.name), [
    'emily专辑封面', '滚筒', '星球', '虚空', '唱片', '星河', '安魂',
    '音域回响 Sonic-Topography', '音域回响 Wallpaper Engine',
    '月蚀圣环 ECLIPSE HALO', '雨幕霓虹 NEON DRIZZLE',
    '折光蝶群 PRISM FLOCK', '深海绽放 ABYSSAL BLOOM'
  ]);
  assert.deepEqual(VP.PRESETS.map((p) => p.desc), [
    '封面粒子 · 快速入场', '隧道 · 沉浸感', '星球 · 雕塑感',
    '无粒子 · 自定义背景', '唱片 · 圆形封面', '壁纸粒子 · 音乐律动',
    '骷髅·YUI7W · 原創近似', '作者 Ajin · 原創近似',
    '作者 CmzYa · 原創近似', '黑曜轨道 · 冷金日冕',
    '城市雨丝 · 色谱残光', '折纸翼阵 · 光谱迁徙', '生物荧光 · 潮汐花冠'
  ]);
  // 儲存 id 不變（localStorage 設定不失效），舊中性名保留對照
  assert.deepEqual(VP.PRESETS.map((p) => p.formerName), [
    '封面絲綢', '滾筒', '星球', '虛空', '唱片', '星河', '骷髏粒子',
    '聲波地形', '聲波壁紙', '蝕影光環', '霓虹雨絲', '折光翼群', '深海花冠'
  ]);
  const approx = VP.PRESETS.filter((p) => p.origin === 'third-party-approx');
  assert.deepEqual(approx.map((p) => p.id),
    ['skull-particles', 'sonic-terrain', 'sonic-wallpaper']);
  assert.deepEqual(approx.map((p) => p.author),
    ['YUI7W（骷髏模型）', 'Ajin', 'CmzYa']);
  for (const p of VP.PRESETS) {
    assert.ok(docs.includes(p.name), `docs 對照原名 ${p.name}`);
    assert.ok(docs.includes(p.formerName), `docs 對照舊名 ${p.formerName}`);
  }
  assert.ok(docs.includes('Ajin') && docs.includes('CmzYa') &&
    docs.includes('YUI7W'), 'docs 標示第三方作者');
  assert.ok(!layer.includes('skull-decimation'), '不收骷髏模型資產');
  assert.ok(layer.includes('原創幾何圖示'), '圖示為原創幾何圖形');
  assert.ok(notice.includes('Mineradio'), 'NOTICE 標示 Mineradio');
});

test('原參數對齊：fxDefaults、原版粒子數、shader 色盤、hash11', () => {
  assert.equal(VP.FX_DEFAULTS.intensity, 0.85);
  assert.equal(VP.FX_DEFAULTS.coverResolution, 1.55);
  assert.equal(VP.FX_DEFAULTS.point, 1);
  assert.equal(VP.FX_DEFAULTS.speed, 1);
  assert.equal(VP.FX_DEFAULTS.color, 1.10);
  assert.equal(VP.FX_DEFAULTS.bloomStrength, 0.62);
  assert.equal(VP.FX_DEFAULTS.lyricMotionSoftness, 0.72);
  // grid=round(118*1.55)=183 → 33489（本專案效能封頂不照收）
  assert.equal(VP.ORIGINAL_GRID, 183);
  assert.equal(VP.ORIGINAL_PARTICLES, 33489);
  for (const p of VP.PRESETS.filter((x) => x.origin === 'mineradio')) {
    assert.equal(p.originalParticles, 33489, p.id);
    assert.ok(p.baseParticles <= 2600, `${p.id} 封頂保留`);
  }
  for (const p of VP.PRESETS.filter((x) => x.origin !== 'mineradio')) {
    assert.equal(p.originalParticles, null, `${p.id} 第三方不照收參數`);
  }
  const byId = Object.fromEntries(VP.PRESETS.map((p) => [p.id, p]));
  // presetMeta premium 強調色
  assert.equal(byId['eclipse-ring'].accent, '#e8c98d');
  assert.equal(byId['neon-rain'].accent2, '#ff6bb5');
  assert.equal(byId['prism-wings'].accent, '#f0d7ff');
  assert.equal(byId['abyss-bloom'].accent2, '#8178ff');
  // shader vec3 色盤換算
  assert.deepEqual(byId['eclipse-ring'].palette,
    ['#7ad1ff', '#edb861', '#faf5e0']);
  assert.deepEqual(byId['neon-rain'].palette,
    ['#33e0ff', '#ff42a1', '#ffb84d']);
  assert.deepEqual(byId['prism-wings'].palette,
    ['#6bf0d1', '#f59eeb', '#ffe8a3']);
  assert.deepEqual(byId['abyss-bloom'].palette,
    ['#1f948f', '#6152f2', '#d1fff0']);
  assert.deepEqual(byId['star-river'].palette,
    ['#85dbff', '#b394ff', '#ebf7ff']);
  assert.deepEqual(byId['cover-silk'].palette,
    ['#5c47b8', '#d98cf2', '#73c7f2']);
  // hash11 原式 fract(sin(p*127.1)*43758.5453123)
  const x = Math.sin(3.7 * 127.1) * 43758.5453123;
  assert.ok(Math.abs(VP.hash11(3.7) - (x - Math.floor(x))) < 1e-12);
  // 逐點 coverMix 照 shader mix 權重：封面類全封面、溝槽近乎無
  const bands = { bass: 0.5, mid: 0.5, treble: 0.5, beat: 0.5 };
  assert.equal(VP.pointFor('cover-silk', 0.5, 0.5, 1, bands, 0.85, 0.3)
    .coverMix, 1);
  assert.equal(VP.pointFor('abyss-bloom', 0.5, 0.5, 1, bands, 0.85, 0.3)
    .coverMix, (1 - 0.68) * 0.72);
  const groove = VP.pointFor('vinyl', 0.9, 0.5, 0, bands, 0.85, 0.3);
  assert.ok(groove.coverMix < 0.06, '唱片溝槽封面權重低');
  assert.ok(layer.includes('paletteColor'), '渲染層多段色盤內插');
});

test('設定：預設關閉、fxDefaults 預設值、驗證與持久化', () => {
  const d = VP.validateSettings(null);
  assert.equal(d.preset, 'off');
  assert.equal(d.intensity, 0.85);
  assert.equal(d.speed, 1);
  assert.equal(d.point, 1);
  assert.equal(d.lyricDisplay, 'cinema');
  assert.equal(d.lyricMotion, 'inherit');
  assert.equal(VP.validateSettings({ preset: 'nope' }).preset, 'off');
  assert.equal(VP.validateSettings({ preset: 'vinyl' }).preset, 'vinyl');
  assert.equal(VP.validateSettings({ intensity: 99 }).intensity, 1.6);
  const store = {
    data: {},
    getItem(k) { return this.data[k] || null; },
    setItem(k, v) { this.data[k] = v; }
  };
  VP.saveSettings(store, { preset: 'neon-rain', opacity: 0.5 });
  const loaded = VP.loadSettings(store);
  assert.equal(loaded.preset, 'neon-rain');
  assert.equal(loaded.opacity, 0.5);
  assert.equal(VP.loadSettings({ getItem: () => '{broken' }).preset, 'off');
});

test('效能預算：粒子封頂、手機降載、DPR 上限、reduced-motion 靜態', () => {
  for (const p of VP.PRESETS) {
    const desk = VP.visualBudget(p.id, { width: 1920 });
    const mob = VP.visualBudget(p.id, { width: 390, mobile: true });
    assert.ok(desk.maxParticles <= 2600, `${p.id} 桌機粒子封頂`);
    assert.ok(mob.maxParticles <= 900, `${p.id} 手機粒子封頂`);
    assert.ok(mob.maxParticles <= desk.maxParticles);
    assert.equal(desk.dprCap, 1.5);
    assert.equal(mob.dprCap, 1);
    assert.ok(mob.canvasPixelCap < desk.canvasPixelCap);
    assert.equal(mob.fpsCap, 30);
    assert.equal(VP.visualBudget(p.id, { reducedMotion: true }).fpsCap, 0);
  }
  assert.equal(VP.visualBudget('void', {}).maxParticles, 0);
  assert.equal(VP.visualBudget('off', {}).maxParticles, 0);
});

test('光敏安全：脈衝間隔/振幅封頂、energy 不超 1', () => {
  let s = null;
  s = VP.pulseStep(s, 1000, true);
  assert.ok(s.energy <= VP.PULSE_MAX_AMPLITUDE + 1e-9);
  const first = s.energy;
  s = VP.pulseStep(s, 1100, true); // 100ms 內第二次 onset 被擋
  assert.ok(s.energy <= first, '強脈衝最小間隔 350ms');
  for (let i = 0; i < 50; i++) s = VP.pulseStep(s, 2000 + i * 400, true);
  assert.ok(s.energy <= 1 && s.beat <= 1);
  const bands = VP.bandsFromEnergy(1, 3);
  for (const k of ['bass', 'mid', 'treble', 'beat']) {
    assert.ok(bands[k] >= 0 && bands[k] <= 1, k);
  }
});

test('幾何：13 種輸出有限、alpha 封頂、虛空無粒子', () => {
  const bands = { bass: 0.7, mid: 0.6, treble: 0.5, beat: 0.8 };
  for (const p of VP.PRESETS) {
    let visible = 0;
    for (let i = 0; i < 40; i++) {
      for (let j = 0; j < 25; j++) {
        const pt = VP.pointFor(p.id, i / 39, j / 24, 2.5, bands, 0.85,
          VP.hash11(i * 31 + j * 17));
        assert.ok(Number.isFinite(pt.x) && Number.isFinite(pt.y), p.id);
        assert.ok(pt.alpha >= 0 && pt.alpha <= 1, `${p.id} alpha`);
        assert.ok(pt.colorMix >= 0 && pt.colorMix <= 1, `${p.id} colorMix`);
        if (pt.alpha > 0.05) visible++;
      }
    }
    if (p.id === 'void') assert.equal(visible, 0);
    else assert.ok(visible > 50, `${p.id} 應有可見粒子 (${visible})`);
  }
});

test('歌詞顯示/動態補強：offsets 與 motion profile 參數', () => {
  assert.deepEqual(VP.lyricDisplayOffsets('single'), [0]);
  assert.deepEqual(VP.lyricDisplayOffsets('dual'), [0, 1]);
  assert.deepEqual(VP.lyricDisplayOffsets('triple'), [-1, 0, 1]);
  assert.deepEqual(VP.lyricDisplayOffsets('cinema'), [-2, -1, 0, 1, 2]);
  assert.deepEqual(VP.lyricDisplayOffsets('bogus'), [-2, -1, 0, 1, 2]);
  const float = VP.lyricMotionProfile('float', 1, true);
  assert.equal(float.enter, 0.86);
  assert.equal(float.floatAmp, 1.45);
  const quick = VP.lyricMotionProfile('quick', 1, false);
  assert.equal(quick.enter, 0.36);
  assert.ok(quick.enter < float.enter);
  const soft = VP.lyricMotionProfile('float', 0.72, true);
  assert.ok(Math.abs(soft.enter - 0.86 * 0.72) < 1e-9);
  assert.equal(VP.lyricMotionProfile('inherit', 1, true).style, 'glass');
});

test('接線：面板/按鈕/FAB/SW/CSS 疊加層與隱藏停 rAF', () => {
  assert.ok(html.includes('id="visual-preset-open-btn"'));
  assert.ok(html.includes('id="visual-preset-panel"'));
  assert.ok(html.includes('id="stage-fab-visual"'));
  assert.ok(html.includes('js/modules/visual-presets.js'));
  assert.ok(html.includes('js/modules/visual-layer.js'));
  assert.ok(script.includes('_initVisualPresets'));
  assert.ok(script.includes('lyricIndex: this.currentLyricIndex'));
  assert.ok(css.includes('#visual-preset-layer'));
  assert.ok(css.includes('data-lyric-display="single"'));
  assert.ok(layer.includes('visibilitychange'), '隱藏停 rAF');
  assert.ok(layer.includes('prefers-reduced-motion'), 'reduced-motion');
  assert.ok(sw.includes("static-v48"), 'SW 版號遞增');
  assert.ok(sw.includes('/js/modules/visual-presets.js'));
  assert.ok(sw.includes('/js/modules/visual-layer.js'));
});

test('歌詞標記：衍生版本（女聲/抖音/DJ/串燒/加速）與專輯欄位扣分', () => {
  const q = { title: '晴天', artist: '周杰倫', durationSec: 269 };
  const plain = util.scoreMatch(q,
    { title: '晴天', artist: '周杰倫', durationSec: 269 });
  for (const title of ['晴天 (女声版)', '晴天 (抖音版)', '晴天 (DJ版)',
    '晴天串烧', '晴天 (加速版)']) {
    const s = util.scoreMatch(q, { title, artist: '周杰倫', durationSec: 269 });
    assert.ok(s < plain, `${title} 應扣分 (${s} < ${plain})`);
  }
  // query 本身就是該版本時不扣
  const q2 = { title: '晴天 (女声版)', artist: '某歌手', durationSec: 269 };
  const same = util.scoreMatch(q2,
    { title: '晴天 (女声版)', artist: '某歌手', durationSec: 269 });
  const plainVs = util.scoreMatch(q2,
    { title: '晴天', artist: '某歌手', durationSec: 269 });
  assert.ok(same > plainVs);
  // 衍生標記只在專輯欄位：小扣分但不硬拒
  const albumOnly = util.scoreMatch(q, {
    title: '晴天', artist: '周杰倫', durationSec: 269, album: '翻唱精选'
  });
  assert.ok(albumOnly < plain && albumOnly > plain - 20,
    `專輯衍生標記小扣分 (${albumOnly})`);
});

test('跨來源翻譯嫁接：勝者缺翻譯時由已收集來源補上', () => {
  const mk = (provider, withTrans, durationSec) => ({
    success: true, provider, matchedTitle: 'Song', matchedArtist: 'Artist',
    durationSec,
    lyrics: Array.from({ length: 10 }, (_, i) => ({
      time: i * 4000, text: `line ${i}`,
      ...(withTrans ? { translation: `譯 ${i}` } : {})
    }))
  });
  const best = mk('QQMusic', false, 200);
  const donor = mk('NetEase', true, 201);
  const out = lyrics.graftAlternateTracks(best, [donor]);
  assert.equal(out.lyrics.filter((l) => l.translation).length, 10);
  // 時長差太多（不同 cut）不嫁接
  const best2 = mk('QQMusic', false, 200);
  lyrics.graftAlternateTracks(best2, [mk('NetEase', true, 260)]);
  assert.equal(best2.lyrics.filter((l) => l.translation).length, 0);
  // 勝者已有翻譯不覆蓋
  const best3 = mk('QQMusic', true, 200);
  best3.lyrics.forEach((l) => { l.translation = '原譯'; });
  lyrics.graftAlternateTracks(best3, [mk('NetEase', true, 200)]);
  assert.ok(best3.lyrics.every((l) => l.translation === '原譯'));
  // 對齊率太低（時間軸完全錯開）不嫁接
  const best4 = mk('QQMusic', false, 200);
  const shifted = mk('NetEase', true, 200);
  shifted.lyrics.forEach((l, i) => { l.time = i * 4000 + 2000; });
  lyrics.graftAlternateTracks(best4, [shifted]);
  assert.equal(best4.lyrics.filter((l) => l.translation).length, 0);
});
