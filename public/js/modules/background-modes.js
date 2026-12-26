/**
 * background-modes.js — 背景類型系統的純邏輯核心（UMD：瀏覽器 global + Node require）
 *
 * 授權與來源（AGPL-3.0，見 LICENSE/NOTICE）：
 * Folia（chthollyphile/folia-major）內建背景模式共 6 種——common（通用）、
 * monet（莫奈）、nomand（漫遊）、latent（隱現）、url（嵌入）、sora（空），
 * 權威清單在 Folia src/types/visualizerModes.ts 的
 * BUILTIN_VISUALIZER_BACKGROUND_MODES，實作在
 * src/components/visualizer/backgrounds/<mode>/。2026-12-27 經使用者核准，
 * 本檔照原版預設參數、調校範圍與邏輯移植：預設 tuning 值
 * （Folia src/types.ts DEFAULT_*_BACKGROUND_TUNING）、莫奈漂移軌道
 * （backgrounds/monet/monetBackgroundDrift.ts）、莫奈洗色
 * （visualizer/monet/monetBackgroundPaint.ts）、隱現音訊數學與配色解析
 * （backgrounds/latent/LatentBackground.tsx）、漫遊明暗反色與 overscan
 * （backgrounds/nomand/nomandShaderAdjustments.ts）、嵌入網址正規化
 * （src/utils/urlBackground.ts）、通用幾何佈局分布
 * （backgrounds/common/GeometricBackground.tsx）。
 *
 * 非內建（只登記於 docs/lyric-styles.md，未複製任何程式碼）：
 * 「粒子」（封面粒子舞台背景）與「音域回響」（音域回響三維背景）不在
 * Folia 原始碼內，屬 Folium 模組市場的背景/壁紙類模組（模組背景經
 * folium.registries.backgrounds 註冊、id 帶 mod: 前綴）。
 *
 * 第三方相依差異：Folia 漫遊/隱現的 shader 來自 @paper-design/shaders、
 * 空的 WebGL 包裝用 twgl.js、漫遊 ASCII 來自 MIT 授權的 livingAscii；
 * 本專案不引入這些套件，效果以原生 WebGL/Canvas 依相同參數與配色重現
 * （見 background-layer.js 與 docs 差異表）。
 *
 * 這裡只放與 DOM 無關的邏輯，可直接用 node --test 驗證；
 * background-layer.js 負責 DOM/Canvas/WebGL 渲染，script.js 負責接線。
 */
(function (global, factory) {
  'use strict';
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (global) {
    global.BackgroundModes = api;
  }
})(typeof window !== 'undefined' ? window : typeof globalThis !== 'undefined' ? globalThis : null, function () {
  'use strict';

  var STORAGE_KEY = 'background-mode-settings-v1';
  // Folia 預設背景模式是 latent（DEFAULT_VISUALIZER_BACKGROUND_MODE），
  // 但本專案既有使用者預設是主題背景；為不改變既有外觀，預設 'theme'
  // （跟隨主題），使用者選了 Folia 模式才覆蓋。差異見 docs。
  var DEFAULT_MODE = 'theme';

  // 模式註冊表：order/label 對照 Folia 各 entry.tsx（order 10..50）；
  // 'theme' 是本專案既有背景（純色/漸層/封面模糊/圖片），非 Folia 模式。
  var MODES = [
    { id: 'theme', name: '跟隨主題', english: 'Theme', order: 0, origin: 'project',
      concept: '既有主題背景（純色／漸層／專輯封面模糊／自訂圖片），全螢幕舞台另有封面背景' },
    { id: 'common', name: '通用', english: 'Common', order: 10, origin: 'folia-builtin',
      concept: 'Folia common 移植：主題色幾何圖形氛圍層＋暗角，可選封面取色流體層' },
    { id: 'monet', name: '莫奈', english: 'Monet', order: 20, origin: 'folia-builtin',
      concept: 'Folia monet 移植：封面或上傳圖做海報化處理（模糊／洗色／覆蓋漸層／豎紋）＋緩慢漂移' },
    { id: 'nomand', name: '漫遊', english: 'Nomand', order: 30, origin: 'folia-builtin',
      concept: 'Folia nomand 移植：封面或上傳圖套圖片效果（像素抖動／紋理玻璃／紙張紋理／半調網點／鏡頭畸變／字符畫）' },
    { id: 'latent', name: '隱現', english: 'Latent', order: 35, origin: 'folia-builtin',
      concept: 'Folia latent 移植：封面取色雙層 shader（流體網格＋像素抖動），速度隨節奏脈衝' },
    { id: 'url', name: '嵌入', english: 'Embed', order: 40, origin: 'folia-builtin',
      concept: 'Folia url 移植：把任意網頁以 iframe 嵌成背景（sandbox 隔離）' },
    { id: 'sora', name: '空', english: 'Sora', order: 50, origin: 'folia-builtin',
      concept: 'Folia sora 移植：稀疏星空粒子（WebGL 點精靈），可切純色空白' }
  ];
  var MODE_IDS = MODES.map(function (m) { return m.id; });

  // ---- Folia 預設 tuning（src/types.ts，逐值照搬） ----
  var DEFAULT_COMMON = {
    useCoverColorBg: false, opacity: 0.75,
    disableGeometricBackground: false, disableVignette: false
  };
  var DEFAULT_MONET = {
    backgroundSource: 'cover-derived', backgroundLayout: 'full-overlay',
    backgroundBlurPx: 6, backgroundOverlayOpacity: 0.74,
    backgroundGrayscale: 0, backgroundSaturation: 1.05, backgroundWash: 0.34,
    backgroundHalfPaneOffsetX: 0, backgroundWashColorMode: 'theme',
    backgroundWashCustomColor: '#8fb7ff', backgroundDriftEnabled: true,
    backgroundDriftStrength: 0.5, backgroundStreaksEnabled: true
  };
  var DEFAULT_NOMAND = {
    imageSource: 'cover-derived', effect: 'dithering', ditheringType: '8x8',
    size: 3, colorSteps: 4, originalColors: false, inverted: false,
    flutedGlassSize: 0.5, flutedGlassDistortion: 0.5, flutedGlassBlur: 0.08,
    paperTextureContrast: 0.32, paperTextureRoughness: 0.42, paperTextureFiber: 0.3,
    halftoneDotsSize: 0.5, halftoneDotsRadius: 1.25, halftoneDotsContrast: 0.4,
    halftoneDotsOriginalColors: false, halftoneDotsInverted: false,
    lensDistortionSpread: 0.45, lensDistortionBulge: 0.3, lensDistortionDispersion: 0.65,
    asciiScale: 2.5, asciiMotion: 0.1, asciiOriginalColors: true, asciiInverted: false,
    overlayEnabled: true, overlayOpacity: 0.35
  };
  var DEFAULT_LATENT = {
    displayMode: 'both', colorSource: 'cover-theme',
    dynamicOnlyInPlayer: true, enhancedBeatResponse: true,
    ditheringSpeed: 0.1, ditheringAudioSpeed: 1.2, ditheringSize: 2.5,
    ditheringOpacity: 0.55, meshSpeed: 0.3, meshAudioSpeed: 2,
    meshDistortion: 0.8, meshSwirl: 0.1,
    overlayEnabled: true, overlayOpacity: 0.35
  };
  var DEFAULT_SORA = { blank: false };

  var NOMAND_EFFECTS = ['dithering', 'fluted-glass', 'paper-texture', 'halftone-dots', 'lens-distortion', 'ascii'];
  var NOMAND_EFFECT_LABELS = {
    'dithering': '像素畫', 'fluted-glass': '紋理玻璃', 'paper-texture': '紙張紋理',
    'halftone-dots': '半調網點', 'lens-distortion': '鏡頭畸變', 'ascii': '字符畫'
  };

  function clamp(value, min, max) {
    var n = Number(value);
    if (!Number.isFinite(n)) return min;
    return Math.min(max, Math.max(min, n));
  }
  function clamp01(value) { return clamp(value, 0, 1); }
  function bool(value, fallback) { return typeof value === 'boolean' ? value : fallback; }
  function oneOf(value, list, fallback) { return list.indexOf(value) !== -1 ? value : fallback; }
  function clone(obj) { return JSON.parse(JSON.stringify(obj)); }

  // ---- 嵌入網址正規化（移植自 Folia src/utils/urlBackground.ts） ----
  function normalizeUrlBackgroundUrl(value) {
    if (typeof value !== 'string') return null;
    var trimmed = value.trim();
    if (!trimmed) return null;
    var candidate = trimmed.indexOf('://') !== -1 ? trimmed : 'https://' + trimmed;
    try {
      var parsed = new URL(candidate);
      return (parsed.protocol === 'http:' || parsed.protocol === 'https:') ? parsed.href : null;
    } catch (e) { return null; }
  }
  function sanitizeUrlBackgroundItem(value) {
    if (!value || typeof value !== 'object') return null;
    var id = typeof value.id === 'string' ? value.id.trim() : '';
    var url = normalizeUrlBackgroundUrl(value.url);
    if (!id || !url) return null;
    var note = (typeof value.note === 'string' && value.note.trim()) ? value.note.trim().slice(0, 120) : url;
    return { id: id.slice(0, 80), url: url, note: note };
  }
  function sanitizeUrlBackgroundList(items) {
    if (!Array.isArray(items)) return [];
    var next = [], seen = {};
    items.forEach(function (item) {
      var sanitized = sanitizeUrlBackgroundItem(item);
      if (!sanitized || seen[sanitized.id]) return;
      seen[sanitized.id] = true;
      next.push(sanitized);
    });
    return next.slice(0, 50);
  }

  // 自訂背景圖（莫奈/漫遊 uploaded-global）：只收圖片 data URL 並封頂長度，
  // 避免 localStorage 被塞爆；上傳時由渲染層先縮圖再存。
  var CUSTOM_IMAGE_MAX_CHARS = 1800000; // 約 1.35MB 二進位
  function sanitizeCustomImage(value) {
    if (typeof value !== 'string') return null;
    if (value.length > CUSTOM_IMAGE_MAX_CHARS) return null;
    if (!/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(value)) return null;
    return value;
  }

  // ---- 設定驗證：未知值一律退回 Folia 預設，數值夾在設定卡範圍內 ----
  function validateSettings(raw) {
    var input = (raw && typeof raw === 'object') ? raw : {};
    var common = Object.assign({}, DEFAULT_COMMON, input.common || {});
    var monet = Object.assign({}, DEFAULT_MONET, input.monet || {});
    var nomand = Object.assign({}, DEFAULT_NOMAND, input.nomand || {});
    var latent = Object.assign({}, DEFAULT_LATENT, input.latent || {});
    var sora = Object.assign({}, DEFAULT_SORA, input.sora || {});
    var urlItems = sanitizeUrlBackgroundList(input.url && input.url.items);
    var selectedId = input.url && typeof input.url.selectedId === 'string' ? input.url.selectedId : null;
    if (!urlItems.some(function (i) { return i.id === selectedId; })) {
      selectedId = urlItems.length ? urlItems[0].id : null;
    }
    return {
      mode: oneOf(input.mode, MODE_IDS, DEFAULT_MODE),
      common: {
        useCoverColorBg: bool(common.useCoverColorBg, DEFAULT_COMMON.useCoverColorBg),
        opacity: clamp01(common.opacity),
        disableGeometricBackground: bool(common.disableGeometricBackground, false),
        disableVignette: bool(common.disableVignette, false)
      },
      monet: {
        backgroundSource: oneOf(monet.backgroundSource, ['cover-derived', 'uploaded-global'], 'cover-derived'),
        backgroundLayout: oneOf(monet.backgroundLayout, ['full-overlay', 'half-pane-gradient'], 'full-overlay'),
        backgroundBlurPx: clamp(monet.backgroundBlurPx, 0, 60),
        backgroundOverlayOpacity: clamp01(monet.backgroundOverlayOpacity),
        backgroundGrayscale: clamp01(monet.backgroundGrayscale),
        backgroundSaturation: clamp(monet.backgroundSaturation, 0, 2),
        backgroundWash: clamp01(monet.backgroundWash),
        backgroundHalfPaneOffsetX: clamp(monet.backgroundHalfPaneOffsetX, -40, 40),
        backgroundWashColorMode: oneOf(monet.backgroundWashColorMode, ['theme', 'custom'], 'theme'),
        backgroundWashCustomColor: /^#[0-9a-fA-F]{6}$/.test(monet.backgroundWashCustomColor || '')
          ? monet.backgroundWashCustomColor : DEFAULT_MONET.backgroundWashCustomColor,
        backgroundDriftEnabled: bool(monet.backgroundDriftEnabled, true),
        backgroundDriftStrength: clamp01(monet.backgroundDriftStrength),
        backgroundStreaksEnabled: bool(monet.backgroundStreaksEnabled, true)
      },
      nomand: {
        imageSource: oneOf(nomand.imageSource, ['cover-derived', 'uploaded-global'], 'cover-derived'),
        effect: oneOf(nomand.effect, NOMAND_EFFECTS, 'dithering'),
        ditheringType: oneOf(nomand.ditheringType, ['2x2', '4x4', '8x8'], '8x8'),
        size: clamp(nomand.size, 0.5, 20),
        colorSteps: clamp(nomand.colorSteps, 1, 8),
        originalColors: bool(nomand.originalColors, false),
        inverted: bool(nomand.inverted, false),
        flutedGlassSize: clamp01(nomand.flutedGlassSize),
        flutedGlassDistortion: clamp01(nomand.flutedGlassDistortion),
        flutedGlassBlur: clamp(nomand.flutedGlassBlur, 0, 0.5),
        paperTextureContrast: clamp01(nomand.paperTextureContrast),
        paperTextureRoughness: clamp01(nomand.paperTextureRoughness),
        paperTextureFiber: clamp01(nomand.paperTextureFiber),
        halftoneDotsSize: clamp01(nomand.halftoneDotsSize),
        halftoneDotsRadius: clamp(nomand.halftoneDotsRadius, 0.1, 3),
        halftoneDotsContrast: clamp01(nomand.halftoneDotsContrast),
        halftoneDotsOriginalColors: bool(nomand.halftoneDotsOriginalColors, false),
        halftoneDotsInverted: bool(nomand.halftoneDotsInverted, false),
        lensDistortionSpread: clamp01(nomand.lensDistortionSpread),
        lensDistortionBulge: clamp(nomand.lensDistortionBulge, -1, 1),
        lensDistortionDispersion: clamp01(nomand.lensDistortionDispersion),
        asciiScale: clamp(nomand.asciiScale, 1, 6),
        asciiMotion: clamp01(nomand.asciiMotion),
        asciiOriginalColors: bool(nomand.asciiOriginalColors, true),
        asciiInverted: bool(nomand.asciiInverted, false),
        overlayEnabled: bool(nomand.overlayEnabled, true),
        overlayOpacity: clamp01(nomand.overlayOpacity)
      },
      latent: {
        displayMode: oneOf(latent.displayMode, ['dithering', 'mesh', 'both'], 'both'),
        colorSource: oneOf(latent.colorSource, ['cover-theme', 'cover-only'], 'cover-theme'),
        dynamicOnlyInPlayer: bool(latent.dynamicOnlyInPlayer, true),
        enhancedBeatResponse: bool(latent.enhancedBeatResponse, true),
        ditheringSpeed: clamp(latent.ditheringSpeed, 0, 2),
        ditheringAudioSpeed: clamp(latent.ditheringAudioSpeed, 0, 2),
        ditheringSize: clamp(latent.ditheringSize, 0.5, 8),
        ditheringOpacity: clamp01(latent.ditheringOpacity),
        meshSpeed: clamp(latent.meshSpeed, 0, 2),
        meshAudioSpeed: clamp(latent.meshAudioSpeed, 0, 2),
        meshDistortion: clamp(latent.meshDistortion, 0, 2),
        meshSwirl: clamp(latent.meshSwirl, 0, 1),
        overlayEnabled: bool(latent.overlayEnabled, true),
        overlayOpacity: clamp01(latent.overlayOpacity)
      },
      sora: { blank: bool(sora.blank, false) },
      url: { items: urlItems, selectedId: selectedId },
      customImage: sanitizeCustomImage(input.customImage)
    };
  }

  function parseSettings(text) {
    try { return validateSettings(JSON.parse(text)); }
    catch (e) { return validateSettings(null); }
  }
  function loadSettings(storage) {
    try {
      var text = storage && storage.getItem(STORAGE_KEY);
      return text ? parseSettings(text) : validateSettings(null);
    } catch (e) { return validateSettings(null); }
  }
  function saveSettings(storage, settings) {
    var validated = validateSettings(settings);
    try { if (storage) storage.setItem(STORAGE_KEY, JSON.stringify(validated)); }
    catch (e) { /* 配額滿（自訂圖過大）時保留記憶體設定，不假裝已存 */ }
    return validated;
  }

  /**
   * 背景優先序（寫入 docs 的規則，純函數供測試）：
   * - mode='theme'：主題背景層顯示；全螢幕舞台封面背景照舊（fullscreen 時）。
   * - Folia 模式：背景模式層覆蓋主題背景（主題色仍供配色），並覆蓋
   *   全螢幕封面背景（封面改由模式自己使用）；歌詞樣式布景仍在其上。
   * - url 模式但未選網頁：退化為主題背景（不留空白）。
   * - 嵌入列表/classic：背景模式層是整頁固定背景，面板在其上。
   */
  function resolveBackgroundPriority(settings, context) {
    var s = validateSettings(settings);
    var ctx = context || {};
    var foliaActive = s.mode !== 'theme' &&
      !(s.mode === 'url' && !s.url.selectedId);
    return {
      mode: s.mode,
      foliaLayerVisible: foliaActive,
      themeBackgroundVisible: !foliaActive,
      stageCoverVisible: !foliaActive && ctx.presentation === 'fullscreen-stage',
      degraded: s.mode === 'url' && !s.url.selectedId ? 'url-no-item' : null
    };
  }

  /**
   * 效能封頂：Canvas/WebGL 像素預算、粒子數、fps 上限。
   * Folia 原值：隱現 shader 上限 1280×720、漫遊 1920×1080、空 150 粒子、
   * 通用 15 圖形＋20 粒子、莫奈烘焙 1920×1080、通用封面 canvas 寬 320。
   * 手機（寬 <720 或 coarse pointer 由呼叫端標記）再降一級；
   * reduced-motion 時動畫幀率歸零（只畫靜態幀）。
   */
  function backgroundBudget(mode, options) {
    var opts = options || {};
    var width = Number(opts.width) || 1280;
    var mobile = opts.mobile === true || width < 720;
    var reduced = opts.reducedMotion === true;
    var budget = {
      maxParticles: 0, shapeCount: 0, dprCap: mobile ? 1 : 1.5,
      canvasPixelCap: mobile ? 1280 * 720 : 1920 * 1080,
      bakeWidth: mobile ? 960 : 1920, bakeHeight: mobile ? 540 : 1080,
      fpsCap: reduced ? 0 : 60
    };
    if (mode === 'sora') budget.maxParticles = mobile ? 90 : 150;
    if (mode === 'common') {
      budget.shapeCount = mobile ? 9 : 15;
      budget.maxParticles = mobile ? 12 : 20;
    }
    if (mode === 'latent') budget.canvasPixelCap = mobile ? 854 * 480 : 1280 * 720;
    if (mode === 'nomand') budget.fpsCap = reduced ? 0 : 30; // 靜態圖只重畫，ascii 搖曳 30fps（原版）
    return budget;
  }

  // ---- 通用幾何佈局（分布照 GeometricBackground.tsx；原版 Math.random
  // 依 seed 重佈局，本專案改 seeded RNG 使換歌佈局可重現、可測） ----
  function hashSeed(seed) {
    var text = String(seed == null ? 'default' : seed);
    var h = 2166136261;
    for (var i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }
  function mulberry32(seedInt) {
    var a = seedInt >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function geometricLayout(seed, shapeCount, particleCount) {
    var rand = mulberry32(hashSeed(seed));
    var shapeTypes = ['circle', 'square', 'triangle', 'cross'];
    var iconSlots = 0;
    var shapes = [];
    for (var i = 0; i < shapeCount; i++) {
      var iconSlot = (iconSlots < 6 && rand() > 0.7) ? rand() : null;
      if (iconSlot !== null) iconSlots += 1;
      shapes.push({
        id: i,
        type: shapeTypes[Math.floor(rand() * shapeTypes.length)],
        iconSlot: iconSlot,
        initialX: rand() * 100,
        initialY: rand() * 100,
        size: 40 + rand() * 100,
        duration: iconSlot !== null ? 20 + rand() * 20 : 30 + rand() * 30,
        delay: rand() * 5,
        opacity: 0.11 + rand() * 0.08,
        reverse: rand() > 0.5,
        filled: rand() < 0.3,
        initialRotation: rand() * 360
      });
    }
    var particles = [];
    for (var j = 0; j < particleCount; j++) {
      particles.push({
        id: j, size: rand() * 4 + 1, left: rand() * 100, top: rand() * 100,
        opacity: rand() * 0.3, duration: 15 + rand() * 20, delay: rand() * 10
      });
    }
    return { shapes: shapes, particles: particles };
  }
  // 圖形依類型對應頻段（原版 getShapeScaleKey）；本專案無頻段資料，
  // 渲染層以歌詞 onset 脈衝代替 audioPower（見 docs 限制）。
  function shapeScaleKey(type) {
    return { circle: 'bass', square: 'lowMid', triangle: 'mid', cross: 'treble' }[type] || 'default';
  }

  // ---- 莫奈漂移軌道（移植自 monetBackgroundDrift.ts，參數逐值照搬） ----
  var DRIFT_LOOP_SECONDS = 240;
  var DRIFT_LATTICE_POINTS = 76;
  var DRIFT_SAMPLE_COUNT = 156;
  var DRIFT_MAX_TRAVEL_PERCENT = 3.4;
  var DRIFT_BREATH_AMPLITUDE = 0.035;
  var DRIFT_OVERSCAN_MARGIN = 0.01;
  function driftHash(lattice, seed) {
    var value = Math.sin(lattice * 127.1 + seed * 311.7) * 43758.5453;
    return value - Math.floor(value);
  }
  function smoothstep(t) { return t * t * (3 - 2 * t); }
  function periodicNoise(t, points, seed) {
    var cell = Math.floor(t);
    var wrap = function (v, m) { return ((v % m) + m) % m; };
    var from = driftHash(wrap(cell, points), seed);
    var to = driftHash(wrap(cell + 1, points), seed);
    return from + (to - from) * smoothstep(t - cell);
  }
  function periodicFbm(t, seed) {
    var base = periodicNoise(t, DRIFT_LATTICE_POINTS, seed);
    var detail = periodicNoise(t * 2, DRIFT_LATTICE_POINTS * 2, seed + 17.31);
    return (base * 0.68 + detail * 0.32) * 2 - 1;
  }
  function buildMonetDriftTrack(strength) {
    var clamped = clamp01(strength);
    var travelPercent = DRIFT_MAX_TRAVEL_PERCENT * clamped;
    var minScale = 1 + (travelPercent / 100) * 2 + DRIFT_OVERSCAN_MARGIN;
    var breath = DRIFT_BREATH_AMPLITUDE * clamped;
    var rawX = [], rawY = [], rawScale = [], i, t;
    for (i = 0; i <= DRIFT_SAMPLE_COUNT; i++) {
      t = (DRIFT_LATTICE_POINTS * i) / DRIFT_SAMPLE_COUNT;
      rawX.push(periodicFbm(t, 12.9898));
      rawY.push(periodicFbm(t, 78.233));
      rawScale.push(periodicFbm(t, 39.425));
    }
    var normalize = function (samples) {
      var peak = samples.reduce(function (acc, v) { return Math.max(acc, Math.abs(v)); }, 0);
      return peak > 0 ? samples.map(function (v) { return v / peak; }) : samples;
    };
    var x = normalize(rawX), y = normalize(rawY), scale = normalize(rawScale);
    var keyframes = x.map(function (offsetX, index) {
      return {
        transform: 'translate3d(' + (offsetX * travelPercent).toFixed(4) + '%, ' +
          (y[index] * travelPercent).toFixed(4) + '%, 0) scale(' +
          (minScale + breath * ((scale[index] + 1) / 2)).toFixed(5) + ')'
      };
    });
    return {
      keyframes: keyframes, durationMs: DRIFT_LOOP_SECONDS * 1000,
      maxTravelPercent: travelPercent, minScale: minScale
    };
  }

  // ---- 顏色工具與莫奈洗色（移植自 monetBackgroundPaint.ts） ----
  function parseColorChannels(color) {
    if (typeof color !== 'string') return null;
    var text = color.trim();
    var hex = text.match(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/);
    if (hex) {
      var h = hex[1];
      if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join('');
      return {
        r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16),
        b: parseInt(h.slice(4, 6), 16)
      };
    }
    var rgb = text.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/);
    if (rgb) return { r: +rgb[1], g: +rgb[2], b: +rgb[3] };
    var hsl = text.match(/^hsla?\(\s*([\d.]+)(?:deg)?[,\s]+([\d.]+)%[,\s]+([\d.]+)%/);
    if (hsl) {
      var hue = ((+hsl[1]) % 360) / 360, sat = +hsl[2] / 100, lig = +hsl[3] / 100;
      var c = (1 - Math.abs(2 * lig - 1)) * sat;
      var x = c * (1 - Math.abs(((hue * 6) % 2) - 1));
      var m = lig - c / 2, r = 0, g = 0, b = 0, seg = Math.floor(hue * 6) % 6;
      if (seg === 0) { r = c; g = x; } else if (seg === 1) { r = x; g = c; }
      else if (seg === 2) { g = c; b = x; } else if (seg === 3) { g = x; b = c; }
      else if (seg === 4) { r = x; b = c; } else { r = c; b = x; }
      return { r: Math.round((r + m) * 255), g: Math.round((g + m) * 255), b: Math.round((b + m) * 255) };
    }
    return null;
  }
  function colorWithAlpha(color, alpha) {
    var ch = parseColorChannels(color);
    if (!ch) return 'rgba(0, 0, 0, ' + clamp01(alpha) + ')';
    return 'rgba(' + Math.round(ch.r) + ', ' + Math.round(ch.g) + ', ' +
      Math.round(ch.b) + ', ' + clamp01(alpha) + ')';
  }
  function luminanceOf(r, g, b) { return 0.2126 * r + 0.7152 * g + 0.0722 * b; }
  function mix(from, to, amount) { return from + (to - from) * amount; }
  function resolveWashEndpoints(background, primary) {
    return luminanceOf(background.r, background.g, background.b) <=
      luminanceOf(primary.r, primary.g, primary.b)
      ? { shadow: background, highlight: primary }
      : { shadow: primary, highlight: background };
  }
  function resolveWashColor(normalizedLuminance, background, accent, primary) {
    var endpoints = resolveWashEndpoints(background, primary);
    if (normalizedLuminance <= 0.55) {
      var amount = normalizedLuminance / 0.55;
      return {
        r: mix(endpoints.shadow.r, accent.r, amount),
        g: mix(endpoints.shadow.g, accent.g, amount),
        b: mix(endpoints.shadow.b, accent.b, amount)
      };
    }
    var amount2 = (normalizedLuminance - 0.55) / 0.45;
    return {
      r: mix(accent.r, endpoints.highlight.r, amount2),
      g: mix(accent.g, endpoints.highlight.g, amount2),
      b: mix(accent.b, endpoints.highlight.b, amount2)
    };
  }

  // ---- 隱現音訊數學與配色（移植自 LatentBackground.tsx） ----
  function normalizeAudio(value) { return clamp01((Number(value) || 0) / 255); }
  function clampShaderSpeed(value) { return clamp(value, 0, 2); }
  function easeTowards(current, target, amount) { return current + (target - current) * amount; }
  function resolveLatentBroadbandEnergy(bass, lowMid, mid, vocal, treble) {
    var energy = normalizeAudio(bass) * 0.22 + normalizeAudio(lowMid) * 0.18 +
      normalizeAudio(mid) * 0.22 + normalizeAudio(vocal) * 0.28 +
      normalizeAudio(treble) * 0.1;
    return Math.pow(energy, 0.55);
  }
  function resolveLatentOnsetPulse(currentEnergy, previousEnergy, previousPulse) {
    return Math.max(previousPulse * 0.84, clamp01((currentEnergy - previousEnergy) * 7));
  }
  function resolveLatentBeatSpeedTarget(broadbandEnergy, onsetPulse) {
    return clamp01(broadbandEnergy * 0.42 + onsetPulse * 0.85);
  }
  function resolveLatentAudioSpeedTarget(broadbandEnergy, onsetPulse, enhancedBeatResponse) {
    return enhancedBeatResponse
      ? resolveLatentBeatSpeedTarget(broadbandEnergy, onsetPulse)
      : clamp01(broadbandEnergy);
  }
  var LATENT_PAUSED_SPEED_SCALE = 0.12;
  function resolveLatentShaderSpeed(baseSpeed, audioSpeed, audioAmount, paused) {
    return clampShaderSpeed(paused
      ? baseSpeed * LATENT_PAUSED_SPEED_SCALE
      : easeTowards(baseSpeed, audioSpeed, audioAmount));
  }
  // theme: {backgroundColor, primaryColor, secondaryColor, accentColor}
  function resolveLatentShaderColors(coverColors, theme, colorSource) {
    var colors = Array.isArray(coverColors) ? coverColors : [];
    var primary = colors[0] || theme.secondaryColor;
    if (colorSource === 'cover-only') {
      var secondary = colors[1] || primary;
      var tertiary = colors[2] || secondary;
      var quaternary = colors[3] || primary;
      var quinary = colors[4] || secondary;
      var senary = colors[5] || tertiary;
      return {
        ditheringBack: tertiary, ditheringFront: primary,
        mesh: [primary, secondary, tertiary, quaternary, quinary, senary]
      };
    }
    var secondary2 = colors[1] || theme.primaryColor;
    var tertiary2 = colors[2] || primary;
    var quaternary2 = colors[3] || secondary2;
    return {
      ditheringBack: theme.backgroundColor, ditheringFront: primary,
      mesh: [primary, secondary2, tertiary2, quaternary2, theme.backgroundColor, theme.accentColor]
    };
  }

  /**
   * 封面代表色（隱現用）：Folia 以 OKLab 分箱＋加權 k-means 取 6 色
   * （utils/colorExtractor.ts）；本專案以 RGB 量化分箱＋人口權重排序
   * 近似（差異見 docs），輸入為 RGBA 像素陣列，輸出 hex 陣列。
   */
  function representativeColorsFromPixels(data, count) {
    var wanted = count || 6;
    if (!data || !data.length) return [];
    var bins = {};
    for (var i = 0; i + 3 < data.length; i += 4) {
      if (data[i + 3] < 128) continue;
      var key = (data[i] >> 4) + ':' + (data[i + 1] >> 4) + ':' + (data[i + 2] >> 4);
      var bin = bins[key] || (bins[key] = { r: 0, g: 0, b: 0, weight: 0 });
      bin.r += data[i]; bin.g += data[i + 1]; bin.b += data[i + 2]; bin.weight += 1;
    }
    var list = Object.keys(bins).map(function (k) {
      var bin = bins[k];
      return {
        r: bin.r / bin.weight, g: bin.g / bin.weight, b: bin.b / bin.weight,
        weight: bin.weight
      };
    }).sort(function (a, b) { return b.weight - a.weight; });
    var picks = [];
    for (var j = 0; j < list.length && picks.length < wanted; j++) {
      var candidate = list[j];
      var tooClose = picks.some(function (p) {
        var dr = p.r - candidate.r, dg = p.g - candidate.g, db = p.b - candidate.b;
        return Math.sqrt(dr * dr + dg * dg + db * db) < 42;
      });
      if (!tooClose) picks.push(candidate);
    }
    // 不足時以權重序補齊（允許接近色），與原版 fallback 鏈行為一致
    for (var n = 0; picks.length < wanted && n < list.length; n++) {
      if (picks.indexOf(list[n]) === -1) picks.push(list[n]);
    }
    return picks.map(function (p) {
      var hex = function (v) {
        return Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0');
      };
      return '#' + hex(p.r) + hex(p.g) + hex(p.b);
    });
  }

  // ---- 漫遊明暗反色與 overscan（移植自 nomandShaderAdjustments.ts） ----
  function resolveDaylightInversion(inverted, originalColors, isDaylight) {
    return (isDaylight && !originalColors) ? !inverted : inverted;
  }
  function resolveHalftoneInversion(inverted, originalColors, isDaylight) {
    return resolveDaylightInversion(!inverted, originalColors, isDaylight);
  }
  var NOMAND_PAPER_TEXTURE_SHAPE = {
    fiberSize: 0.2, crumples: 0.35, crumpleSize: 0.35, folds: 0.65,
    foldCount: 5, drops: 0.2, seed: 5.8
  };
  var NOMAND_LENS_SHAPE = {
    perspective: 0.4, count: 20, focusCenter: 0.55, focusEdges: 0.8,
    swirl: 0.08, lensCircle: 0.1
  };
  var MAX_OVERSCAN = 1.8, OVERSCAN_MARGIN = 0.01, REFERENCE_ASPECT = 16 / 9;
  function clampOverscan(scale) { return Math.min(MAX_OVERSCAN, Math.max(1, scale)); }
  function applyOverscanMargin(scale) {
    return scale <= 1 ? 1 : clampOverscan(scale + OVERSCAN_MARGIN);
  }
  function overscanForMargin(margin) {
    return applyOverscanMargin(1 / (1 - 2 * Math.min(Math.max(margin, 0), 0.45)));
  }
  function getPaperTextureOverscan(roughness, fiber) {
    var shape = NOMAND_PAPER_TEXTURE_SHAPE;
    var maxNormal = 2 * shape.folds + 1.5 * shape.crumples + 0.2 * shape.drops +
      0.75 * clamp01(roughness) + 0.1 * clamp01(fiber);
    return overscanForMargin(0.02 * maxNormal);
  }
  function getLensDistortionOverscan(bulge, spread) {
    var outRadius = 0.5 * Math.hypot(REFERENCE_ASPECT, 1);
    var clampedSpread = clamp01(spread);
    var reach = 0.7 * Math.pow(clampedSpread, 1.3 + 2.7 * clampedSpread);
    var edgeReach = reach * (1 - NOMAND_LENS_SHAPE.focusEdges);
    var headroom = Math.max(0.35, 1 - edgeReach / outRadius);
    if (bulge <= 0) return applyOverscanMargin(1 / headroom);
    var bulgeAmount = Math.min(bulge, 1) * 1.4;
    var cornerPush = function (scale) {
      var cornerRn = (2 * outRadius) / scale;
      return Math.tan(cornerRn * bulgeAmount) / Math.tan(bulgeAmount) / cornerRn;
    };
    var low = Math.max(1, (2 * outRadius * bulgeAmount) / 1.45);
    if (low >= MAX_OVERSCAN || cornerPush(MAX_OVERSCAN) > MAX_OVERSCAN * headroom) return MAX_OVERSCAN;
    if (low === 1 && cornerPush(1) <= headroom) return applyOverscanMargin(1 / headroom);
    var high = MAX_OVERSCAN;
    for (var step = 0; step < 32; step++) {
      var mid = (low + high) / 2;
      if (cornerPush(mid) > mid * headroom) low = mid; else high = mid;
    }
    return applyOverscanMargin(high);
  }

  // 來源圖解析（莫奈/漫遊共用邏輯：uploaded-global 優先上傳圖，否則封面，
  // 缺者互為 fallback；對照 MonetBackgroundLayer/NomandBackgroundLayer）
  function resolveSourceUrl(coverUrl, customImage, source) {
    if (source === 'uploaded-global') return customImage || coverUrl || null;
    return coverUrl || customImage || null;
  }

  return {
    STORAGE_KEY: STORAGE_KEY,
    DEFAULT_MODE: DEFAULT_MODE,
    MODES: MODES,
    MODE_IDS: MODE_IDS,
    NOMAND_EFFECTS: NOMAND_EFFECTS,
    NOMAND_EFFECT_LABELS: NOMAND_EFFECT_LABELS,
    DEFAULT_COMMON: clone(DEFAULT_COMMON),
    DEFAULT_MONET: clone(DEFAULT_MONET),
    DEFAULT_NOMAND: clone(DEFAULT_NOMAND),
    DEFAULT_LATENT: clone(DEFAULT_LATENT),
    DEFAULT_SORA: clone(DEFAULT_SORA),
    CUSTOM_IMAGE_MAX_CHARS: CUSTOM_IMAGE_MAX_CHARS,
    clamp: clamp, clamp01: clamp01,
    normalizeUrlBackgroundUrl: normalizeUrlBackgroundUrl,
    sanitizeUrlBackgroundItem: sanitizeUrlBackgroundItem,
    sanitizeUrlBackgroundList: sanitizeUrlBackgroundList,
    sanitizeCustomImage: sanitizeCustomImage,
    validateSettings: validateSettings,
    parseSettings: parseSettings,
    loadSettings: loadSettings,
    saveSettings: saveSettings,
    resolveBackgroundPriority: resolveBackgroundPriority,
    backgroundBudget: backgroundBudget,
    geometricLayout: geometricLayout,
    shapeScaleKey: shapeScaleKey,
    buildMonetDriftTrack: buildMonetDriftTrack,
    parseColorChannels: parseColorChannels,
    colorWithAlpha: colorWithAlpha,
    luminanceOf: luminanceOf,
    resolveWashEndpoints: resolveWashEndpoints,
    resolveWashColor: resolveWashColor,
    normalizeAudio: normalizeAudio,
    resolveLatentBroadbandEnergy: resolveLatentBroadbandEnergy,
    resolveLatentOnsetPulse: resolveLatentOnsetPulse,
    resolveLatentBeatSpeedTarget: resolveLatentBeatSpeedTarget,
    resolveLatentAudioSpeedTarget: resolveLatentAudioSpeedTarget,
    resolveLatentShaderSpeed: resolveLatentShaderSpeed,
    resolveLatentShaderColors: resolveLatentShaderColors,
    representativeColorsFromPixels: representativeColorsFromPixels,
    resolveDaylightInversion: resolveDaylightInversion,
    resolveHalftoneInversion: resolveHalftoneInversion,
    NOMAND_PAPER_TEXTURE_SHAPE: NOMAND_PAPER_TEXTURE_SHAPE,
    NOMAND_LENS_SHAPE: NOMAND_LENS_SHAPE,
    getPaperTextureOverscan: getPaperTextureOverscan,
    getLensDistortionOverscan: getLensDistortionOverscan,
    resolveSourceUrl: resolveSourceUrl
  };
});
