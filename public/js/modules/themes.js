/**
 * themes.js — 內建主題定義與驗證（UMD：瀏覽器 global + Node module.exports）
 *
 * 設計概念：配色（colors）／背景（background）／歌詞動畫（animation）
 * 三層分離，可各自覆蓋。此為自行實作，僅參考分層概念。
 */
(function (global, factory) {
  'use strict';
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (global) {
    global.SpotifyThemes = api;
  }
})(typeof window !== 'undefined' ? window : typeof globalThis !== 'undefined' ? globalThis : null, function () {
  'use strict';

  var COLOR_KEYS = [
    'background', 'surface', 'surfaceElevated', 'primary', 'accent',
    'secondary', 'text', 'textDim', 'lyricActive', 'lyricInactive', 'border'
  ];
  var REQUIRED_COLOR_KEYS = [
    'background', 'surface', 'primary', 'accent', 'secondary',
    'text', 'textDim', 'lyricActive', 'lyricInactive'
  ];
  var MODES = ['dark', 'light'];
  var BACKGROUND_TYPES = ['solid', 'gradient', 'cover-blur', 'image'];
  var LYRIC_ANIMATIONS = ['fade', 'slide', 'scale', 'glow'];
  var ANIMATION_INTENSITIES = ['calm', 'normal', 'chaotic'];

  function theme(id, name, description, mode, colors, background, animation) {
    return {
      id: id, name: name, description: description, mode: mode,
      colors: colors, background: background, animation: animation
    };
  }

  var PRESET_THEMES = [
    theme('spotify-classic', 'Spotify 經典深', '經典黑底配 Spotify 綠', 'dark',
      { background: '#121212', surface: '#181818', surfaceElevated: '#282828', primary: '#1db954', accent: '#1ed760', secondary: '#535353', text: '#ffffff', textDim: '#b3b3b3', lyricActive: '#ffffff', lyricInactive: '#727272', border: '#2a2a2a' },
      { type: 'solid' }, { lyric: 'fade', intensity: 'normal' }),
    theme('ink', '墨染', '近黑墨色，封面模糊襯底', 'dark',
      { background: '#0a0a0c', surface: '#141417', surfaceElevated: '#1f1f24', primary: '#e8e3d9', accent: '#c9a86a', secondary: '#6b6b73', text: '#f2efe9', textDim: '#a8a49b', lyricActive: '#f7f3ea', lyricInactive: '#5c5a55', border: '#26262c' },
      { type: 'cover-blur' }, { lyric: 'fade', intensity: 'calm' }),
    theme('plain-white', '素白淺色', '乾淨素白，適合白天閱讀', 'light',
      { background: '#f7f7f5', surface: '#ffffff', surfaceElevated: '#eeeeea', primary: '#1a9e4b', accent: '#148a3f', secondary: '#8a8a85', text: '#171717', textDim: '#5c5c58', lyricActive: '#111111', lyricInactive: '#a3a39d', border: '#dededa' },
      { type: 'solid' }, { lyric: 'fade', intensity: 'calm' }),
    theme('deep-sea', '深海藍', '深邃海藍漸層', 'dark',
      { background: '#04121f', surface: '#0a2236', surfaceElevated: '#12314d', primary: '#2ea6ff', accent: '#57e6c9', secondary: '#3d6b8f', text: '#eaf6ff', textDim: '#9fc3dd', lyricActive: '#ffffff', lyricInactive: '#5f87a3', border: '#1a3f5c' },
      { type: 'gradient', value: 'linear-gradient(160deg, #04121f 0%, #0a2c47 55%, #0d4a5e 100%)' },
      { lyric: 'slide', intensity: 'normal' }),
    theme('sakura', '櫻花粉', '柔和櫻粉淺色', 'light',
      { background: '#fdf3f5', surface: '#ffffff', surfaceElevated: '#fbe7ec', primary: '#e5638c', accent: '#d64570', secondary: '#c49aa6', text: '#3d2430', textDim: '#8a6472', lyricActive: '#8f2a4c', lyricInactive: '#cfa9b6', border: '#f3d5dd' },
      { type: 'gradient', value: 'linear-gradient(165deg, #fdf3f5 0%, #fbe4ea 60%, #f7d9e2 100%)' },
      { lyric: 'scale', intensity: 'calm' }),
    theme('forest', '森林綠', '沉穩林間綠意', 'dark',
      { background: '#0c1710', surface: '#14241a', surfaceElevated: '#1e3527', primary: '#4caf6d', accent: '#8fd694', secondary: '#4d7260', text: '#eef7ef', textDim: '#a9c4ae', lyricActive: '#ffffff', lyricInactive: '#62806b', border: '#24402f' },
      { type: 'gradient', value: 'linear-gradient(160deg, #0c1710 0%, #122a1a 60%, #173622 100%)' },
      { lyric: 'fade', intensity: 'normal' }),
    theme('sunset', '落日橘', '暖橘落日漸層', 'dark',
      { background: '#1c0f0a', surface: '#2b1710', surfaceElevated: '#3d2115', primary: '#ff7a3c', accent: '#ffb347', secondary: '#96604a', text: '#fff3ea', textDim: '#d9b3a0', lyricActive: '#ffffff', lyricInactive: '#8f6a58', border: '#4a2b1b' },
      { type: 'gradient', value: 'linear-gradient(165deg, #1c0f0a 0%, #4a1e10 55%, #7a3418 100%)' },
      { lyric: 'slide', intensity: 'normal' }),
    theme('purple-night', '紫夜', '午夜紫調', 'dark',
      { background: '#120a24', surface: '#1d1236', surfaceElevated: '#2a1a4d', primary: '#9b6dff', accent: '#d06dff', secondary: '#65548f', text: '#f3efff', textDim: '#bdb0e0', lyricActive: '#ffffff', lyricInactive: '#77699e', border: '#35235e' },
      { type: 'gradient', value: 'linear-gradient(160deg, #120a24 0%, #24104a 60%, #35125e 100%)' },
      { lyric: 'glow', intensity: 'normal' }),
    theme('minimal-gray', '極簡灰', '中性灰階淺色', 'light',
      { background: '#ececec', surface: '#f7f7f7', surfaceElevated: '#e0e0e0', primary: '#333333', accent: '#000000', secondary: '#9a9a9a', text: '#1c1c1c', textDim: '#666666', lyricActive: '#000000', lyricInactive: '#a8a8a8', border: '#d4d4d4' },
      { type: 'solid' }, { lyric: 'fade', intensity: 'calm' }),
    theme('neon', '霓虹', '高對比霓虹光暈', 'dark',
      { background: '#050508', surface: '#0d0d16', surfaceElevated: '#171728', primary: '#00f5d4', accent: '#ff2ea6', secondary: '#5a5aff', text: '#f5f5ff', textDim: '#a0a0c8', lyricActive: '#00f5d4', lyricInactive: '#4c4c6e', border: '#23233d' },
      { type: 'gradient', value: 'linear-gradient(150deg, #050508 0%, #0d0a24 55%, #1c0530 100%)' },
      { lyric: 'glow', intensity: 'chaotic' }),
    theme('sora-sky', '空・Sora', '星點夜空，封面模糊襯底（原創配色）', 'dark',
      { background: '#070b1e', surface: '#101735', surfaceElevated: '#1a2350', primary: '#8fb7ff', accent: '#c9d9ff', secondary: '#4a5a94', text: '#eef2ff', textDim: '#a9b6dd', lyricActive: '#ffffff', lyricInactive: '#5f6f9e', border: '#232f5c' },
      { type: 'cover-blur' }, { lyric: 'glow', intensity: 'calm' }),
    theme('nomad-roam', '漫遊', '紙紋半調的漫遊暖調（原創配色）', 'light',
      { background: '#f3ead9', surface: '#fbf5e8', surfaceElevated: '#eadfc6', primary: '#b3542e', accent: '#2e6f6a', secondary: '#9a8465', text: '#2f2a22', textDim: '#6f6350', lyricActive: '#241f18', lyricInactive: '#b3a488', border: '#ddd0b2' },
      { type: 'gradient', value: 'linear-gradient(165deg, #f3ead9 0%, #ecdcc0 58%, #e2d0ac 100%)' },
      { lyric: 'slide', intensity: 'normal' }),
    theme('latent-shadow', '潛影 Latent', '深紫潛影與霓虹邊光（原創配色）', 'dark',
      { background: '#0d0a18', surface: '#171126', surfaceElevated: '#221839', primary: '#7c5cff', accent: '#2ee6c8', secondary: '#574a7d', text: '#f1edff', textDim: '#b3a8d9', lyricActive: '#ffffff', lyricInactive: '#6c5f96', border: '#2c2149' },
      { type: 'gradient', value: 'linear-gradient(155deg, #0d0a18 0%, #1c1038 55%, #0a2a2e 100%)' },
      { lyric: 'glow', intensity: 'normal' }),
    theme('monet-pond', '莫奈池', '睡蓮池的綠藍粉色塊（原創配色）', 'light',
      { background: '#dcebe2', surface: '#f2f7ee', surfaceElevated: '#cfe2d4', primary: '#3f7d6b', accent: '#c97b9a', secondary: '#7fa393', text: '#1e2e33', textDim: '#55706a', lyricActive: '#173b31', lyricInactive: '#93aca2', border: '#bcd4c6' },
      { type: 'gradient', value: 'linear-gradient(160deg, #dcebe2 0%, #c4dccf 52%, #d9d3e6 100%)' },
      { lyric: 'scale', intensity: 'calm' }),
    theme('rainy-town', '雨夜町', '雨夜街燈的暖橘與深藍（原創配色）', 'dark',
      { background: '#131a26', surface: '#1d2738', surfaceElevated: '#29374f', primary: '#ffb35c', accent: '#7fd4ff', secondary: '#5a6d8a', text: '#fdf3e3', textDim: '#b9c4d6', lyricActive: '#ffffff', lyricInactive: '#6d7f9c', border: '#33445e' },
      { type: 'gradient', value: 'linear-gradient(170deg, #131a26 0%, #22304a 58%, #3d2c33 100%)' },
      { lyric: 'fade', intensity: 'calm' }),
    theme('newsprint', '剪報紙感', '剪報拼貼的墨色與朱砂（原創配色）', 'light',
      { background: '#efe6d4', surface: '#f8f1e0', surfaceElevated: '#e2d5ba', primary: '#963c28', accent: '#2a241c', secondary: '#8a7a5c', text: '#2a241c', textDim: '#6f6350', lyricActive: '#1d1811', lyricInactive: '#ab9c7d', border: '#d5c5a2' },
      { type: 'solid' }, { lyric: 'slide', intensity: 'normal' })
  ];

  function isPlainObject(v) {
    return !!v && typeof v === 'object' && !Array.isArray(v);
  }

  function isValidColor(value) {
    if (typeof value !== 'string') return false;
    var v = value.trim();
    if (/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(v)) return true;
    var m = /^(rgba?|hsla?)\(([^)]+)\)$/i.exec(v);
    if (!m) return false;
    var parts = m[2].split(/[,\s/]+/).filter(Boolean);
    if (parts.length < 3 || parts.length > 4) return false;
    return parts.every(function (p) {
      return /^-?\d+(?:\.\d+)?%?$/.test(p) || /^-?\d+(?:\.\d+)?deg$/i.test(p);
    });
  }

  function isSafeBackgroundValue(type, value) {
    if (value === undefined || value === null || value === '') {
      return type === 'solid' || type === 'cover-blur';
    }
    if (typeof value !== 'string' || value.length > 2048) return false;
    if (/[;{}<>\\]/.test(value) || /javascript:|expression\s*\(/i.test(value)) return false;
    if (type === 'gradient') {
      return /^(?:repeating-)?(?:linear|radial|conic)-gradient\(.+\)$/i.test(value.trim())
        && !/url\s*\(/i.test(value);
    }
    if (type === 'image') {
      var v = value.trim();
      return /^https?:\/\/[^\s"'()]+$/i.test(v)
        || /^data:image\/(?:png|jpe?g|gif|webp|svg\+xml);/i.test(v)
        || /^\/(?!\/)[^\s"'()]*$/.test(v);
    }
    if (type === 'solid') return isValidColor(value);
    return true; // cover-blur: value 忽略
  }

  function slugify(name) {
    var slug = String(name || '').trim().toLowerCase()
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    return slug || 'custom-theme';
  }

  /**
   * validateTheme(input) -> { valid, errors: string[], theme: normalized|null }
   * input 可為物件或 JSON 字串。
   */
  function validateTheme(input) {
    var errors = [];
    var data = input;
    if (typeof input === 'string') {
      try { data = JSON.parse(input); }
      catch (e) { return { valid: false, errors: ['JSON 解析失敗：' + e.message], theme: null }; }
    }
    if (!isPlainObject(data)) {
      return { valid: false, errors: ['主題必須是 JSON 物件'], theme: null };
    }

    if (typeof data.name !== 'string' || !data.name.trim()) errors.push('name 為必填（非空字串）');
    else if (data.name.trim().length > 60) errors.push('name 長度不可超過 60 字');
    if (data.id !== undefined && (typeof data.id !== 'string' || !/^[a-z0-9][a-z0-9-_]*$/i.test(data.id))) {
      errors.push('id 只能包含英文字母、數字、- 與 _，且不可為空');
    }
    if (data.description !== undefined && typeof data.description !== 'string') {
      errors.push('description 必須是字串');
    }
    if (MODES.indexOf(data.mode) === -1) errors.push('mode 必須是 "dark" 或 "light"');

    if (!isPlainObject(data.colors)) {
      errors.push('colors 為必填物件');
    } else {
      REQUIRED_COLOR_KEYS.forEach(function (key) {
        if (data.colors[key] === undefined) errors.push('colors.' + key + ' 為必填');
        else if (!isValidColor(data.colors[key])) errors.push('colors.' + key + ' 不是合法顏色：' + data.colors[key]);
      });
      COLOR_KEYS.forEach(function (key) {
        if (REQUIRED_COLOR_KEYS.indexOf(key) !== -1) return;
        if (data.colors[key] !== undefined && !isValidColor(data.colors[key])) {
          errors.push('colors.' + key + ' 不是合法顏色：' + data.colors[key]);
        }
      });
    }

    var bg = data.background === undefined ? { type: 'solid' } : data.background;
    if (!isPlainObject(bg)) errors.push('background 必須是物件');
    else if (BACKGROUND_TYPES.indexOf(bg.type) === -1) {
      errors.push('background.type 必須是 ' + BACKGROUND_TYPES.join(' / '));
    } else if (!isSafeBackgroundValue(bg.type, bg.value)) {
      errors.push(bg.type === 'gradient'
        ? 'background.value 必須是合法的 CSS 漸層（不可含 url()）'
        : bg.type === 'image'
          ? 'background.value 必須是 http(s) 圖片網址、站內路徑或 data:image'
          : 'background.value 不合法');
    }

    var anim = data.animation === undefined ? { lyric: 'fade', intensity: 'normal' } : data.animation;
    if (!isPlainObject(anim)) errors.push('animation 必須是物件');
    else {
      if (LYRIC_ANIMATIONS.indexOf(anim.lyric) === -1) {
        errors.push('animation.lyric 必須是 ' + LYRIC_ANIMATIONS.join(' / '));
      }
      if (anim.intensity !== undefined && ANIMATION_INTENSITIES.indexOf(anim.intensity) === -1) {
        errors.push('animation.intensity 必須是 ' + ANIMATION_INTENSITIES.join(' / '));
      }
    }

    if (errors.length) return { valid: false, errors: errors, theme: null };

    var colors = {};
    COLOR_KEYS.forEach(function (key) {
      if (data.colors[key] !== undefined) colors[key] = String(data.colors[key]).trim();
    });
    if (!colors.surfaceElevated) colors.surfaceElevated = colors.surface;
    if (!colors.border) colors.border = colors.surfaceElevated;

    var normalized = {
      id: data.id ? data.id.toLowerCase() : slugify(data.name),
      name: data.name.trim(),
      mode: data.mode,
      colors: colors,
      background: { type: bg.type },
      animation: { lyric: anim.lyric, intensity: anim.intensity || 'normal' }
    };
    if (typeof data.description === 'string' && data.description.trim()) {
      normalized.description = data.description.trim().slice(0, 200);
    }
    if (bg.value !== undefined && bg.value !== null && bg.value !== '') {
      normalized.background.value = String(bg.value).trim();
    }
    return { valid: true, errors: [], theme: normalized };
  }

  function normalizeTheme(input) {
    var result = validateTheme(input);
    return result.valid ? result.theme : null;
  }

  function cloneTheme(t) {
    return JSON.parse(JSON.stringify(t));
  }

  function getPresetTheme(id) {
    for (var i = 0; i < PRESET_THEMES.length; i++) {
      if (PRESET_THEMES[i].id === id) return cloneTheme(PRESET_THEMES[i]);
    }
    return null;
  }

  /** 匯出為 JSON 字串（先驗證正規化）。 */
  function exportTheme(t) {
    var result = validateTheme(t);
    if (!result.valid) throw new Error('主題不合法：' + result.errors.join('；'));
    return JSON.stringify(result.theme, null, 2);
  }

  /** 從 JSON 字串匯入，回傳正規化主題；不合法時 throw。 */
  function importTheme(json) {
    var result = validateTheme(json);
    if (!result.valid) throw new Error('主題匯入失敗：' + result.errors.join('；'));
    return result.theme;
  }


  // ---- 依封面取色自動主題（原創實作） ----
  // 概念方向：無 AI 金鑰時以封面主色生成配色（Folia 亦有此方向，
  // 本實作為自行設計的色相分桶 + HSL 生成，未複製任何程式碼）。
  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b);
    var l = (max + min) / 2;
    if (max === min) return { h: 0, s: 0, l: l };
    var d = max - min;
    var sat = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    var h;
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
    else if (max === g) h = ((b - r) / d + 2) * 60;
    else h = ((r - g) / d + 4) * 60;
    return { h: h, s: sat, l: l };
  }

  function hslToHex(h, s, l) {
    h = ((h % 360) + 360) % 360;
    s = Math.min(1, Math.max(0, s)); l = Math.min(1, Math.max(0, l));
    var c = (1 - Math.abs(2 * l - 1)) * s;
    var x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    var m = l - c / 2;
    var rgb = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x]
      : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
    return '#' + rgb.map(function (v) {
      return Math.round((v + m) * 255).toString(16).padStart(2, '0');
    }).join('');
  }

  /**
   * 從 RGBA 像素陣列（canvas getImageData().data 或等價陣列）取色：
   * 以 24 個色相桶累計「飽和度加權面積」，主色取權重最大桶，
   * 強調色取與主色相距 >=60 度且權重次高的桶（沒有就用互補色相）。
   * 回傳 { primaryHue, accentHue, saturation, averageLightness, sampled }
   * 或 null（無可用像素）。透明像素（alpha<128）跳過。
   */
  function paletteFromPixels(data) {
    if (!data || typeof data.length !== 'number' || data.length < 4) return null;
    var buckets = new Array(24).fill(0);
    var bucketSat = new Array(24).fill(0);
    var totalLight = 0, sampled = 0;
    var step = Math.max(1, Math.floor(data.length / 4 / 4096)) * 4;
    for (var i = 0; i + 3 < data.length; i += step) {
      if (data[i + 3] < 128) continue;
      var hsl = rgbToHsl(data[i], data[i + 1], data[i + 2]);
      totalLight += hsl.l; sampled++;
      if (hsl.s < 0.12) continue; // 近灰階不參與主色競爭
      var bucket = Math.floor(hsl.h / 15) % 24;
      var weight = 0.25 + hsl.s;
      buckets[bucket] += weight;
      bucketSat[bucket] += hsl.s * weight;
    }
    if (!sampled) return null;
    var primaryBucket = -1, best = 0;
    buckets.forEach(function (w, idx) { if (w > best) { best = w; primaryBucket = idx; } });
    var averageLightness = totalLight / sampled;
    if (primaryBucket < 0) {
      // 全灰階封面：退回中性藍灰，仍可生成可用主題
      return { primaryHue: 220, accentHue: 40, saturation: 0.18,
        averageLightness: averageLightness, sampled: sampled, grayscale: true };
    }
    var accentBucket = -1, accentBest = 0;
    buckets.forEach(function (w, idx) {
      var dist = Math.min(Math.abs(idx - primaryBucket), 24 - Math.abs(idx - primaryBucket));
      if (dist >= 4 && w > accentBest) { accentBest = w; accentBucket = idx; }
    });
    var primaryHue = primaryBucket * 15 + 7.5;
    return {
      primaryHue: primaryHue,
      accentHue: accentBucket >= 0 ? accentBucket * 15 + 7.5 : (primaryHue + 150) % 360,
      saturation: Math.min(0.85, Math.max(0.35, bucketSat[primaryBucket] / best)),
      averageLightness: averageLightness,
      sampled: sampled,
      grayscale: false
    };
  }

  /** 由取色結果生成完整主題（深/淺依封面平均亮度決定），通過 validateTheme。 */
  function coverThemeFromPixels(data, name) {
    var palette = paletteFromPixels(data);
    if (!palette) return null;
    var dark = palette.averageLightness < 0.62;
    var h = palette.primaryHue, a = palette.accentHue, s = palette.saturation;
    var colors = dark ? {
      background: hslToHex(h, Math.min(s, 0.45), 0.07),
      surface: hslToHex(h, Math.min(s, 0.4), 0.12),
      surfaceElevated: hslToHex(h, Math.min(s, 0.38), 0.18),
      primary: hslToHex(h, s, 0.62),
      accent: hslToHex(a, Math.min(0.85, s + 0.08), 0.66),
      secondary: hslToHex(h, Math.min(s, 0.3), 0.45),
      text: hslToHex(h, 0.25, 0.96),
      textDim: hslToHex(h, 0.22, 0.74),
      lyricActive: '#ffffff',
      lyricInactive: hslToHex(h, 0.2, 0.52),
      border: hslToHex(h, Math.min(s, 0.35), 0.24)
    } : {
      background: hslToHex(h, Math.min(s, 0.4), 0.93),
      surface: hslToHex(h, Math.min(s, 0.3), 0.98),
      surfaceElevated: hslToHex(h, Math.min(s, 0.35), 0.88),
      primary: hslToHex(h, s, 0.42),
      accent: hslToHex(a, Math.min(0.85, s + 0.08), 0.4),
      secondary: hslToHex(h, Math.min(s, 0.3), 0.55),
      text: hslToHex(h, 0.3, 0.12),
      textDim: hslToHex(h, 0.22, 0.38),
      lyricActive: hslToHex(h, Math.min(0.8, s + 0.1), 0.3),
      lyricInactive: hslToHex(h, 0.18, 0.66),
      border: hslToHex(h, Math.min(s, 0.3), 0.82)
    };
    var result = validateTheme({
      id: 'cover-auto',
      name: typeof name === 'string' && name.trim() ? name.trim().slice(0, 60) : '封面取色',
      description: '依目前封面主色自動生成（canvas 取色）',
      mode: dark ? 'dark' : 'light',
      colors: colors,
      background: { type: 'cover-blur' },
      animation: { lyric: 'glow', intensity: 'normal' }
    });
    return result.valid ? result.theme : null;
  }

  return {
    PRESET_THEMES: PRESET_THEMES,
    presets: PRESET_THEMES,
    COLOR_KEYS: COLOR_KEYS,
    REQUIRED_COLOR_KEYS: REQUIRED_COLOR_KEYS,
    MODES: MODES,
    BACKGROUND_TYPES: BACKGROUND_TYPES,
    LYRIC_ANIMATIONS: LYRIC_ANIMATIONS,
    ANIMATION_INTENSITIES: ANIMATION_INTENSITIES,
    isValidColor: isValidColor,
    isSafeBackgroundValue: isSafeBackgroundValue,
    validateTheme: validateTheme,
    normalizeTheme: normalizeTheme,
    cloneTheme: cloneTheme,
    getPresetTheme: getPresetTheme,
    exportTheme: exportTheme,
    importTheme: importTheme,
    slugify: slugify,
    rgbToHsl: rgbToHsl,
    hslToHex: hslToHex,
    paletteFromPixels: paletteFromPixels,
    coverThemeFromPixels: coverThemeFromPixels
  };
});
