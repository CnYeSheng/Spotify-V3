'use strict';
/**
 * Folia 內建背景模式移植（2026-12-27，AGPL-3.0，見 NOTICE）：
 * 內建 6 種（common/monet/nomand/latent/url/sora）註冊與預設參數、
 * 非內建（粒子/音域回響）只登記不實作、優先序、效能封頂/手機降載/
 * reduced-motion、移植邏輯（漂移/洗色/隱現數學/反色/overscan/網址正規化）。
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const BM = require('../public/js/modules/background-modes.js');

const ROOT = path.join(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const layer = read('public/js/modules/background-layer.js');
const css = read('public/styles.css');
const html = read('public/index.html');
const script = read('public/script.js');
const sw = read('public/sw.js');
const notice = read('NOTICE');
const docs = read('docs/lyric-styles.md');

test('背景盤點：內建 6 種註冊齊全，粒子/音域回響非內建不入註冊表', () => {
  assert.deepEqual(BM.MODE_IDS, ['theme', 'common', 'monet', 'nomand', 'latent', 'url', 'sora']);
  const builtin = BM.MODES.filter((m) => m.origin === 'folia-builtin');
  assert.equal(builtin.length, 6);
  assert.deepEqual(builtin.map((m) => m.order), [10, 20, 30, 35, 40, 50]);
  assert.deepEqual(builtin.map((m) => m.name), ['通用', '莫奈', '漫遊', '隱現', '嵌入', '空']);
  for (const id of ['particles', 'sonic-topography', 'roam', 'embed', 'empty']) {
    assert.ok(!BM.MODE_IDS.includes(id), `${id} 不應是模式 id`);
  }
  // 非內建只在 docs 登記並說明原創建議
  assert.ok(docs.includes('封面粒子舞台背景'), 'docs 登記粒子');
  assert.ok(docs.includes('音域回響三維背景'), 'docs 登記音域回響');
  assert.ok(docs.includes('原創實作建議'), 'docs 有原創建議');
});

test('預設參數照 Folia DEFAULT_*_BACKGROUND_TUNING', () => {
  const s = BM.validateSettings(null);
  assert.equal(s.mode, 'theme'); // 本專案預設跟隨主題（Folia 預設 latent，差異見 docs）
  assert.deepEqual(s.common, {
    useCoverColorBg: false, opacity: 0.75,
    disableGeometricBackground: false, disableVignette: false
  });
  assert.equal(s.monet.backgroundBlurPx, 6);
  assert.equal(s.monet.backgroundOverlayOpacity, 0.74);
  assert.equal(s.monet.backgroundSaturation, 1.05);
  assert.equal(s.monet.backgroundWash, 0.34);
  assert.equal(s.monet.backgroundWashCustomColor, '#8fb7ff');
  assert.equal(s.monet.backgroundDriftStrength, 0.5);
  assert.equal(s.nomand.effect, 'dithering');
  assert.equal(s.nomand.ditheringType, '8x8');
  assert.equal(s.nomand.size, 3);
  assert.equal(s.nomand.colorSteps, 4);
  assert.equal(s.nomand.asciiScale, 2.5);
  assert.equal(s.latent.displayMode, 'both');
  assert.equal(s.latent.ditheringOpacity, 0.55);
  assert.equal(s.latent.meshDistortion, 0.8);
  assert.equal(s.latent.meshAudioSpeed, 2);
  assert.equal(s.sora.blank, false);
});

test('設定驗證：未知模式/效果退回預設，數值夾範圍，網址清單消毒', () => {
  const s = BM.validateSettings({
    mode: 'particles',
    monet: { backgroundBlurPx: 999, backgroundLayout: 'bogus' },
    nomand: { effect: 'sonic-topography', size: -5 },
    latent: { meshSwirl: 9 },
    url: {
      items: [
        { id: 'a', url: 'example.com', note: ' 範例 ' },
        { id: 'a', url: 'https://dup.example' },
        { id: 'b', url: 'javascript:alert(1)' },
        { id: '', url: 'https://x.example' }
      ],
      selectedId: 'missing'
    },
    customImage: 'data:text/html;base64,PHNjcmlwdD4='
  });
  assert.equal(s.mode, 'theme');
  assert.equal(s.monet.backgroundBlurPx, 60);
  assert.equal(s.monet.backgroundLayout, 'full-overlay');
  assert.equal(s.nomand.effect, 'dithering');
  assert.equal(s.nomand.size, 0.5);
  assert.equal(s.latent.meshSwirl, 1);
  assert.deepEqual(s.url.items, [{ id: 'a', url: 'https://example.com/', note: '範例' }]);
  assert.equal(s.url.selectedId, 'a');
  assert.equal(s.customImage, null);
});

test('持久化：save/load round-trip，壞資料退回預設', () => {
  const store = new Map();
  const storage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, v)
  };
  const saved = BM.saveSettings(storage, {
    mode: 'latent', latent: { displayMode: 'mesh' },
    url: { items: [{ id: 'u1', url: 'https://example.com' }], selectedId: 'u1' }
  });
  const loaded = BM.loadSettings(storage);
  assert.deepEqual(loaded, saved);
  assert.equal(loaded.mode, 'latent');
  store.set(BM.STORAGE_KEY, '{broken');
  assert.equal(BM.loadSettings(storage).mode, 'theme');
});

test('優先序：Folia 模式覆蓋主題背景與全螢幕封面，url 無項目退化', () => {
  const themeFs = BM.resolveBackgroundPriority({ mode: 'theme' }, { presentation: 'fullscreen-stage' });
  assert.equal(themeFs.foliaLayerVisible, false);
  assert.equal(themeFs.themeBackgroundVisible, true);
  assert.equal(themeFs.stageCoverVisible, true);

  for (const mode of ['common', 'monet', 'nomand', 'latent', 'sora']) {
    const p = BM.resolveBackgroundPriority({ mode }, { presentation: 'fullscreen-stage' });
    assert.equal(p.foliaLayerVisible, true, mode);
    assert.equal(p.themeBackgroundVisible, false, mode);
    assert.equal(p.stageCoverVisible, false, mode);
    const embedded = BM.resolveBackgroundPriority({ mode }, { presentation: 'embedded-list' });
    assert.equal(embedded.foliaLayerVisible, true, `${mode} 嵌入列表適用`);
  }
  const urlEmpty = BM.resolveBackgroundPriority({ mode: 'url' }, { presentation: 'fullscreen-stage' });
  assert.equal(urlEmpty.foliaLayerVisible, false);
  assert.equal(urlEmpty.degraded, 'url-no-item');
  assert.equal(urlEmpty.stageCoverVisible, true);
  const urlReady = BM.resolveBackgroundPriority({
    mode: 'url', url: { items: [{ id: 'a', url: 'https://example.com' }], selectedId: 'a' }
  }, { presentation: 'classic-list' });
  assert.equal(urlReady.foliaLayerVisible, true);
});

test('效能封頂：粒子/像素預算、手機降載、reduced-motion 停幀', () => {
  const sora = BM.backgroundBudget('sora', { width: 1920 });
  assert.equal(sora.maxParticles, 150);
  assert.ok(BM.backgroundBudget('sora', { width: 390 }).maxParticles < 150);
  const common = BM.backgroundBudget('common', { width: 1920 });
  assert.equal(common.shapeCount, 15);
  assert.equal(common.maxParticles, 20);
  const commonMobile = BM.backgroundBudget('common', { width: 390 });
  assert.ok(commonMobile.shapeCount < 15 && commonMobile.maxParticles < 20);
  assert.equal(BM.backgroundBudget('latent', { width: 1920 }).canvasPixelCap, 1280 * 720);
  assert.ok(BM.backgroundBudget('latent', { width: 390 }).canvasPixelCap < 1280 * 720);
  assert.equal(BM.backgroundBudget('monet', { width: 1920 }).bakeWidth, 1920);
  assert.equal(BM.backgroundBudget('monet', { width: 390 }).bakeWidth, 960);
  for (const mode of BM.MODE_IDS) {
    assert.equal(BM.backgroundBudget(mode, { width: 1920, reducedMotion: true }).fpsCap, 0, mode);
  }
});

test('通用幾何佈局：分布範圍照原版、seed 可重現', () => {
  const a = BM.geometricLayout('track-1', 15, 20);
  const b = BM.geometricLayout('track-1', 15, 20);
  assert.deepEqual(a, b);
  assert.equal(a.shapes.length, 15);
  assert.equal(a.particles.length, 20);
  for (const shape of a.shapes) {
    assert.ok(['circle', 'square', 'triangle', 'cross'].includes(shape.type));
    assert.ok(shape.size >= 40 && shape.size <= 140);
    assert.ok(shape.opacity >= 0.11 && shape.opacity <= 0.19);
    assert.ok(shape.duration >= 20 && shape.duration <= 60);
  }
  assert.ok(a.shapes.filter((s) => s.iconSlot !== null).length <= 6);
  for (const particle of a.particles) {
    assert.ok(particle.size >= 1 && particle.size <= 5);
    assert.ok(particle.opacity <= 0.3);
  }
  assert.equal(BM.shapeScaleKey('circle'), 'bass');
  assert.equal(BM.shapeScaleKey('cross'), 'treble');
});

test('莫奈漂移軌道：240s 迴圈、位移/縮放預算、首尾相接', () => {
  const track = BM.buildMonetDriftTrack(0.5);
  assert.equal(track.durationMs, 240000);
  assert.equal(track.keyframes.length, 157);
  assert.ok(Math.abs(track.maxTravelPercent - 1.7) < 1e-9);
  assert.ok(track.minScale > 1 + 2 * track.maxTravelPercent / 100);
  assert.equal(track.keyframes[0].transform, track.keyframes[156].transform);
  const still = BM.buildMonetDriftTrack(0);
  assert.equal(still.maxTravelPercent, 0);
});

test('莫奈洗色：端點依亮度、0.55 分界', () => {
  const dark = { r: 10, g: 10, b: 12 };
  const light = { r: 245, g: 245, b: 245 };
  const accent = { r: 200, g: 60, b: 60 };
  assert.deepEqual(BM.resolveWashEndpoints(dark, light), { shadow: dark, highlight: light });
  assert.deepEqual(BM.resolveWashEndpoints(light, dark), { shadow: dark, highlight: light });
  assert.deepEqual(BM.resolveWashColor(0.55, dark, accent, light), accent);
  assert.deepEqual(BM.resolveWashColor(0, dark, accent, light), dark);
  const washed = BM.resolveWashColor(1, dark, accent, light);
  assert.ok(Math.abs(washed.r - 245) < 1e-9 && Math.abs(washed.g - 245) < 1e-9);
});

test('隱現音訊數學與配色解析照原版公式', () => {
  assert.ok(Math.abs(BM.resolveLatentBroadbandEnergy(255, 255, 255, 255, 255) - 1) < 1e-9);
  assert.equal(BM.resolveLatentBroadbandEnergy(0, 0, 0, 0, 0), 0);
  assert.ok(Math.abs(BM.resolveLatentOnsetPulse(0.5, 0.4, 0) - 0.7) < 1e-9);
  assert.equal(BM.resolveLatentOnsetPulse(0.4, 0.5, 1), 0.84);
  assert.equal(BM.resolveLatentAudioSpeedTarget(1, 1, true), 1);
  assert.equal(BM.resolveLatentAudioSpeedTarget(0.5, 1, false), 0.5);
  assert.equal(BM.resolveLatentShaderSpeed(0.3, 2, 0, false), 0.3);
  assert.equal(BM.resolveLatentShaderSpeed(0.3, 2, 1, false), 2);
  assert.ok(Math.abs(BM.resolveLatentShaderSpeed(0.3, 2, 1, true) - 0.036) < 1e-9);
  const theme = {
    backgroundColor: '#000000', primaryColor: '#111111',
    secondaryColor: '#222222', accentColor: '#333333'
  };
  const coverTheme = BM.resolveLatentShaderColors(['#aa0000', '#00aa00'], theme, 'cover-theme');
  assert.equal(coverTheme.ditheringBack, '#000000');
  assert.equal(coverTheme.ditheringFront, '#aa0000');
  assert.deepEqual(coverTheme.mesh, ['#aa0000', '#00aa00', '#aa0000', '#00aa00', '#000000', '#333333']);
  const coverOnly = BM.resolveLatentShaderColors([], theme, 'cover-only');
  assert.equal(coverOnly.ditheringFront, '#222222');
  assert.equal(coverOnly.mesh.length, 6);
});

test('封面代表色：人口權重排序、接近色去重、透明像素略過', () => {
  const data = new Uint8ClampedArray(4 * 100);
  for (let i = 0; i < 100; i++) {
    const red = i < 70;
    data.set(red ? [220, 30, 30, 255] : [30, 30, 220, 255], i * 4);
  }
  const colors = BM.representativeColorsFromPixels(data, 6);
  assert.equal(colors[0], '#dc1e1e');
  assert.ok(colors.includes('#1e1edc'));
  assert.deepEqual(BM.representativeColorsFromPixels(new Uint8ClampedArray(0), 6), []);
});

test('漫遊反色與 overscan 照原版', () => {
  assert.equal(BM.resolveDaylightInversion(false, false, true), true);
  assert.equal(BM.resolveDaylightInversion(false, true, true), false);
  assert.equal(BM.resolveDaylightInversion(true, false, false), true);
  assert.equal(BM.resolveHalftoneInversion(false, false, false), true);
  assert.equal(BM.resolveHalftoneInversion(false, false, true), false);
  const paper = BM.getPaperTextureOverscan(0.42, 0.3);
  assert.ok(paper > 1 && paper <= 1.8);
  const lens = BM.getLensDistortionOverscan(0.3, 0.45);
  assert.ok(lens > 1 && lens <= 1.8);
  assert.ok(BM.getLensDistortionOverscan(1, 1) <= 1.8);
});

test('嵌入網址正規化照原版（補 https、只收 http/https）', () => {
  assert.equal(BM.normalizeUrlBackgroundUrl('example.com/page'), 'https://example.com/page');
  assert.equal(BM.normalizeUrlBackgroundUrl('http://example.com'), 'http://example.com/');
  assert.equal(BM.normalizeUrlBackgroundUrl('javascript:alert(1)'), null);
  assert.equal(BM.normalizeUrlBackgroundUrl('  '), null);
  assert.equal(BM.normalizeUrlBackgroundUrl(42), null);
});

test('渲染層/UI/接線齊全且附 AGPL 來源標頭', () => {
  for (const mode of ['common', 'monet', 'nomand', 'latent', 'url', 'sora']) {
    assert.ok(layer.includes(`backgrounds/${mode}/`), `layer 註明 ${mode} 來源`);
  }
  assert.ok(layer.includes('AGPL-3.0'));
  assert.ok(layer.includes("sandbox', 'allow-scripts'"), '嵌入 iframe sandbox');
  assert.ok(layer.includes('prefers-reduced-motion'), 'reduced-motion');
  assert.ok(css.includes('Folia 內建背景模式移植層'));
  assert.ok(css.includes('@keyframes geometric-drift'));
  assert.ok(css.includes('html:not([data-background-mode="theme"]) .lyric-stage-cover'),
    'Folia 模式隱藏全螢幕封面背景');
  assert.ok(html.includes('id="background-mode-open-btn"'));
  assert.ok(html.includes('id="background-mode-panel"'));
  assert.ok(html.includes('id="stage-fab-background"'));
  assert.ok(html.includes('js/modules/background-modes.js'));
  assert.ok(html.includes('js/modules/background-layer.js'));
  assert.ok(script.includes('_initBackgroundModes'));
  assert.ok(script.includes('BackgroundModes.loadSettings'));
  assert.ok(script.includes('_backgroundLayer.onset'));
  assert.ok(sw.includes("const STATIC_CACHE = 'static-v51';"));
  assert.ok(sw.includes('/js/modules/background-modes.js'));
  assert.ok(sw.includes('/js/modules/background-layer.js'));
  assert.ok(notice.includes('background-modes.js'));
  assert.ok(notice.includes('background-layer.js'));
});
