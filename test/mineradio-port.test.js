'use strict';
/**
 * Mineradio 移植（波 3，2026-12-27，GPL-3.0 併入 AGPL-3.0，見
 * NOTICE、docs/mineradio-port.md）：13 種視覺預設可疊加視覺層、
 * 中性名稱、第三方預設原創近似、效能封頂/手機降載/reduced-motion/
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

test('保留權利：中性名稱、第三方預設只原創近似、docs 名稱對照', () => {
  const names = VP.PRESETS.map((p) => p.name);
  for (const reserved of ['emily专輯封面', '月蝕聖環', '雨幕霓虹', '折光蝶群',
    '深海綻放', '安魂', '音域回響']) {
    assert.ok(!names.includes(reserved), `${reserved} 不應作預設名稱`);
  }
  const approx = VP.PRESETS.filter((p) => p.origin === 'third-party-approx');
  assert.deepEqual(approx.map((p) => p.id),
    ['skull-particles', 'sonic-terrain', 'sonic-wallpaper']);
  for (const p of VP.PRESETS) {
    assert.ok(docs.includes(p.originalName), `docs 對照原名 ${p.originalName}`);
    assert.ok(docs.includes(p.name), `docs 對照中性名 ${p.name}`);
  }
  assert.ok(docs.includes('Ajin') && docs.includes('CmzYa') &&
    docs.includes('YUI7W'), 'docs 標示第三方作者');
  assert.ok(!layer.includes('skull-decimation'), '不收骷髏模型資產');
  assert.ok(notice.includes('Mineradio'), 'NOTICE 標示 Mineradio');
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
  assert.ok(sw.includes("static-v43"), 'SW 版號遞增');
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
