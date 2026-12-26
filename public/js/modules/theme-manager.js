/**
 * theme-manager.js — 主題系統（配色／背景／歌詞動畫三層分離）
 *
 * 依賴 themes.js（window.SpotifyThemes，須先載入）。
 * 使用者選擇與自定義主題保存於 localStorage，重新載入自動套用，
 * 不再強制單一 dark 主題。與 Better Lyrics 匯入（theme-importer.js，
 * localStorage key: spotifyLyricsTheme）互不干擾。
 */
(function (global) {
  'use strict';

  var Themes = null;
  if (global && global.SpotifyThemes) Themes = global.SpotifyThemes;
  else if (typeof require === 'function') {
    try { Themes = require('./themes.js'); } catch (e) { Themes = null; }
  }
  if (!Themes) {
    if (typeof console !== 'undefined') console.error('[Theme] themes.js 未載入，主題系統停用');
    return;
  }

  var STORAGE_KEY = 'spotifyV3ThemeState.v1';
  var DEFAULT_THEME_ID = 'spotify-classic';

  var COLOR_LABELS = {
    background: '背景', surface: '面板', surfaceElevated: '浮起面板',
    primary: '主色', accent: '強調色', secondary: '次要色',
    text: '文字', textDim: '次要文字',
    lyricActive: '歌詞（目前句）', lyricInactive: '歌詞（其他句）', border: '邊框'
  };

  function clone(v) { return JSON.parse(JSON.stringify(v)); }

  function storageGet() {
    try { return JSON.parse(global.localStorage.getItem(STORAGE_KEY) || 'null'); }
    catch (e) { return null; }
  }
  function storageSet(value) {
    try { global.localStorage.setItem(STORAGE_KEY, JSON.stringify(value)); } catch (e) { /* 忽略配額/隱私模式錯誤 */ }
  }
  function storageRemove() {
    try { global.localStorage.removeItem(STORAGE_KEY); } catch (e) { /* noop */ }
  }

  /** #rgb/#rrggbb/#rrggbbaa 或 rgb()/rgba() -> [r,g,b]，無法解析回 null */
  function parseRgb(color) {
    if (typeof color !== 'string') return null;
    var v = color.trim();
    var hex = /^#([0-9a-f]{3,8})$/i.exec(v);
    if (hex) {
      var h = hex[1];
      if (h.length === 3 || h.length === 4) h = h.split('').map(function (c) { return c + c; }).join('');
      if (h.length >= 6) {
        return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
      }
      return null;
    }
    var rgb = /^rgba?\(([^)]+)\)$/i.exec(v);
    if (rgb) {
      var parts = rgb[1].split(/[,\s/]+/).filter(Boolean).slice(0, 3).map(function (p) {
        return p.slice(-1) === '%' ? Math.round(parseFloat(p) * 2.55) : Math.round(parseFloat(p));
      });
      if (parts.length === 3 && parts.every(function (n) { return isFinite(n); })) return parts;
    }
    return null;
  }

  function withAlpha(color, alpha, fallback) {
    var rgb = parseRgb(color);
    if (!rgb) return fallback;
    return 'rgba(' + rgb[0] + ', ' + rgb[1] + ', ' + rgb[2] + ', ' + alpha + ')';
  }

  /** 依背景色亮度回傳可讀的前景色（黑或白），供主色按鈕上的文字使用 */
  function readableOn(color) {
    var rgb = parseRgb(color);
    if (!rgb) return '#ffffff';
    var lin = rgb.map(function (n) {
      var v = n / 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    var lum = 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
    return lum > 0.35 ? '#111111' : '#ffffff';
  }

  function toHexInputValue(color) {
    var rgb = parseRgb(color);
    if (!rgb) return '#000000';
    return '#' + rgb.map(function (n) {
      return Math.max(0, Math.min(255, n)).toString(16).padStart(2, '0');
    }).join('');
  }

  var ThemeManager = {
    currentTheme: DEFAULT_THEME_ID,
    themes: {}, // 相容舊 API：id -> 主題物件（init 時填入）
    state: null,
    _coverObserver: null,
    _coverAutoObserver: null,
    _coverAutoTheme: null, // 封面取色生成的暫存主題（不持久化顏色，只存開關）
    _coverAutoSrc: '',
    _bound: false,

    _defaultState: function () {
      return {
        selectedId: DEFAULT_THEME_ID,
        customThemes: [],
        colorOverrides: {},
        backgroundOverride: null, // {type, value?} | null（跟隨主題）
        animationOverride: null,  // {lyric?, intensity?} | null（跟隨主題）
        coverAutoTheme: false     // 依封面取色自動主題開關
      };
    },

    _loadState: function () {
      var state = this._defaultState();
      var saved = storageGet();
      if (saved && typeof saved === 'object') {
        if (typeof saved.selectedId === 'string') state.selectedId = saved.selectedId;
        if (Array.isArray(saved.customThemes)) {
          state.customThemes = saved.customThemes
            .map(function (t) { return Themes.normalizeTheme(t); })
            .filter(Boolean);
        }
        if (saved.colorOverrides && typeof saved.colorOverrides === 'object') {
          var overrides = {};
          Themes.COLOR_KEYS.forEach(function (key) {
            if (Themes.isValidColor(saved.colorOverrides[key])) overrides[key] = saved.colorOverrides[key];
          });
          state.colorOverrides = overrides;
        }
        if (saved.backgroundOverride && Themes.BACKGROUND_TYPES.indexOf(saved.backgroundOverride.type) !== -1
            && Themes.isSafeBackgroundValue(saved.backgroundOverride.type, saved.backgroundOverride.value)) {
          state.backgroundOverride = clone(saved.backgroundOverride);
        }
        if (saved.animationOverride && typeof saved.animationOverride === 'object') {
          var anim = {};
          if (Themes.LYRIC_ANIMATIONS.indexOf(saved.animationOverride.lyric) !== -1) anim.lyric = saved.animationOverride.lyric;
          if (Themes.ANIMATION_INTENSITIES.indexOf(saved.animationOverride.intensity) !== -1) anim.intensity = saved.animationOverride.intensity;
          if (Object.keys(anim).length) state.animationOverride = anim;
        }
      }
      state.coverAutoTheme = saved && saved.coverAutoTheme === true;
      if (!this._findTheme(state.selectedId, state)) {
        state.selectedId = DEFAULT_THEME_ID;
        state.colorOverrides = {};
        state.backgroundOverride = null;
        state.animationOverride = null;
      }
      this.state = state;
      this.currentTheme = state.selectedId;
      this._refreshThemeMap();
      return state;
    },

    _refreshThemeMap: function () {
      var map = {};
      Themes.PRESET_THEMES.forEach(function (t) { map[t.id] = t; });
      (this.state ? this.state.customThemes : []).forEach(function (t) { map[t.id] = t; });
      this.themes = map;
    },

    _findTheme: function (id, state) {
      var preset = Themes.getPresetTheme(id);
      if (preset) return preset;
      var customs = (state || this.state || {}).customThemes || [];
      for (var i = 0; i < customs.length; i++) {
        if (customs[i].id === id) return clone(customs[i]);
      }
      return null;
    },

    _persist: function () {
      storageSet(this.state);
      this.currentTheme = this.state.selectedId;
      this._refreshThemeMap();
    },

    /** 目前生效主題 = 選定主題 + 顏色/背景/動畫覆蓋 */
    getEffectiveTheme: function () {
      if (this.state.coverAutoTheme && this._coverAutoTheme) {
        var auto = clone(this._coverAutoTheme);
        if (this.state.animationOverride) {
          if (this.state.animationOverride.lyric) auto.animation.lyric = this.state.animationOverride.lyric;
          if (this.state.animationOverride.intensity) auto.animation.intensity = this.state.animationOverride.intensity;
        }
        return auto;
      }
      var base = this._findTheme(this.state.selectedId) || Themes.getPresetTheme(DEFAULT_THEME_ID);
      var effective = clone(base);
      Object.keys(this.state.colorOverrides).forEach(function (key) {
        effective.colors[key] = this.state.colorOverrides[key];
      }, this);
      if (this.state.backgroundOverride) effective.background = clone(this.state.backgroundOverride);
      if (this.state.animationOverride) {
        if (this.state.animationOverride.lyric) effective.animation.lyric = this.state.animationOverride.lyric;
        if (this.state.animationOverride.intensity) effective.animation.intensity = this.state.animationOverride.intensity;
      }
      return effective;
    },

    init: function () {
      this._loadState();
      this._observeCoverAuto();
      if (this.state.coverAutoTheme) this._refreshCoverAutoTheme();
      this.applyTheme();
      this._bindUI();
      this._renderUI();
      return this.currentTheme;
    },

    /** 套用目前生效主題到 :root CSS 變數、data 屬性、背景層與動畫 class */
    applyTheme: function () {
      if (typeof document === 'undefined') return false;
      var theme = this.getEffectiveTheme();
      var c = theme.colors;
      var dark = theme.mode === 'dark';
      var root = document.documentElement;

      var vars = {
        // 既有 styles.css 變數
        '--primary-color': c.primary,
        '--secondary-color': c.accent,
        '--background-primary': c.background,
        '--background-secondary': c.surface,
        '--background-tertiary': c.surfaceElevated || c.surface,
        '--text-primary': c.text,
        '--text-secondary': c.textDim,
        '--text-tertiary': c.lyricInactive,
        '--blur-background': withAlpha(c.background, 0.8, c.background),
        '--card-background': withAlpha(c.surface, 0.85, c.surface),
        '--glass-background': withAlpha(c.text, dark ? 0.1 : 0.06, c.surface),
        '--glass-border': withAlpha(c.text, dark ? 0.1 : 0.12, c.border),
        '--shadow-color': dark ? 'rgba(0, 0, 0, 0.5)' : 'rgba(0, 0, 0, 0.18)',
        '--border-color': c.border || withAlpha(c.text, 0.12, c.surface),
        // 別名（舊 theme-manager 與其他模組使用的名稱）
        '--bg': c.background,
        '--bg-primary': c.background,
        '--bg-secondary': c.surface,
        '--bg-tertiary': c.surfaceElevated || c.surface,
        '--surface': c.surface,
        '--surface-elevated': c.surfaceElevated || c.surface,
        '--text': c.text,
        '--text-dim': c.textDim,
        '--primary': c.primary,
        '--accent': c.accent,
        '--accent-color': c.accent,
        '--accent-hover': c.accent,
        '--secondary': c.secondary,
        '--border': c.border || c.surface,
        '--card-bg': c.surface,
        '--player-bg': c.background,
        '--hover-bg': withAlpha(c.text, dark ? 0.08 : 0.06, c.surfaceElevated || c.surface),
        '--background-hover': c.surfaceElevated || c.surface,
        '--glass-bg': withAlpha(c.text, dark ? 0.1 : 0.06, c.surface),
        '--lyrics-text': c.lyricActive,
        '--lyrics-highlight': c.primary,
        '--lyric-active': c.lyricActive,
        '--lyric-inactive': c.lyricInactive,
        '--scrollbar-thumb': c.secondary,
        '--scrollbar-track': c.surface,
        '--on-primary': readableOn(c.primary),
        '--on-accent': readableOn(c.accent)
      };
      Object.keys(vars).forEach(function (key) { root.style.setProperty(key, vars[key]); });

      root.setAttribute('data-theme', theme.id);
      root.setAttribute('data-theme-mode', theme.mode);
      root.setAttribute('data-background-type', theme.background.type);
      root.setAttribute('data-lyric-animation', theme.animation.lyric);
      root.setAttribute('data-animation-intensity', theme.animation.intensity);
      root.style.colorScheme = theme.mode;

      var prefixes = ['theme-mode-', 'theme-bg-', 'lyric-anim-', 'anim-intensity-'];
      Array.prototype.slice.call(root.classList).forEach(function (cls) {
        if (prefixes.some(function (p) { return cls.indexOf(p) === 0; })) root.classList.remove(cls);
      });
      root.classList.add(
        'theme-mode-' + theme.mode,
        'theme-bg-' + theme.background.type,
        'lyric-anim-' + theme.animation.lyric,
        'anim-intensity-' + theme.animation.intensity
      );

      var meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', c.background);

      this._applyBackground(theme);
      return true;
    },

    _ensureBackgroundLayer: function () {
      var layer = document.getElementById('theme-background-layer');
      if (!layer) {
        layer = document.createElement('div');
        layer.id = 'theme-background-layer';
        layer.setAttribute('aria-hidden', 'true');
      }
      if (document.body && layer.parentNode !== document.body) {
        document.body.insertBefore(layer, document.body.firstChild);
      }
      return layer;
    },

    _applyBackground: function (theme) {
      if (!document.body) return;
      var layer = this._ensureBackgroundLayer();
      var bg = theme.background;
      layer.style.backgroundImage = '';
      layer.style.backgroundColor = '';
      layer.classList.toggle('is-cover-blur', bg.type === 'cover-blur');

      if (bg.type === 'gradient') {
        layer.style.backgroundImage = bg.value
          || ('linear-gradient(160deg, ' + theme.colors.background + ', ' + theme.colors.surface + ')');
      } else if (bg.type === 'image' && bg.value) {
        layer.style.backgroundImage = 'url("' + bg.value.replace(/"/g, '%22') + '")';
      } else if (bg.type === 'cover-blur') {
        this._updateCoverBackground(layer);
        this._observeCover();
      }
      if (bg.type !== 'cover-blur' && this._coverObserver) {
        this._coverObserver.disconnect();
        this._coverObserver = null;
      }
    },

    _updateCoverBackground: function (layer) {
      var img = document.getElementById('album-image');
      var src = img && (img.currentSrc || img.src);
      layer = layer || document.getElementById('theme-background-layer');
      if (!layer) return;
      // src 為空或等於頁面 URL 時不套用，避免抓到 HTML
      if (src && src !== global.location.href) {
        layer.style.backgroundImage = 'url("' + src.replace(/"/g, '%22') + '")';
      } else {
        layer.style.backgroundImage = '';
      }
    },

    _observeCover: function () {
      if (this._coverObserver || typeof MutationObserver === 'undefined') return;
      var img = document.getElementById('album-image');
      if (!img) return;
      var self = this;
      this._coverObserver = new MutationObserver(function () { self._updateCoverBackground(); });
      this._coverObserver.observe(img, { attributes: true, attributeFilter: ['src'] });
    },

    // ---- 公開操作 API ----
    setTheme: function (id) {
      if (!this._findTheme(id)) return false;
      this.state.coverAutoTheme = false;
      this.state.selectedId = id;
      this.state.colorOverrides = {};
      this.state.backgroundOverride = null;
      this.state.animationOverride = null;
      this._persist();
      this.applyTheme();
      this._renderUI();
      return true;
    },

    toggleTheme: function () {
      var all = this.getAvailableThemes();
      var idx = all.findIndex(function (t) { return t.id === this.state.selectedId; }, this);
      var next = all[(idx + 1) % all.length];
      this.setTheme(next.id);
      return next.id;
    },

    getCurrentTheme: function () { return this.state ? this.state.selectedId : DEFAULT_THEME_ID; },

    getAvailableThemes: function () {
      var customs = this.state ? this.state.customThemes : [];
      return Themes.PRESET_THEMES.concat(customs).map(function (t) {
        return { id: t.id, key: t.id, name: t.name, mode: t.mode, custom: customs.indexOf(t) !== -1 };
      });
    },

    getThemeInfo: function (id) {
      return this._findTheme(id || this.getCurrentTheme());
    },

    setColorOverride: function (key, value) {
      if (Themes.COLOR_KEYS.indexOf(key) === -1 || !Themes.isValidColor(value)) return false;
      this.state.coverAutoTheme = false;
      this.state.colorOverrides[key] = value;
      this._persist();
      this.applyTheme();
      return true;
    },

    setBackgroundOverride: function (override) {
      if (override !== null
          && (Themes.BACKGROUND_TYPES.indexOf(override.type) === -1
            || !Themes.isSafeBackgroundValue(override.type, override.value))) return false;
      this.state.backgroundOverride = override ? clone(override) : null;
      this._persist();
      this.applyTheme();
      return true;
    },

    setAnimationOverride: function (override) {
      if (override === null) {
        this.state.animationOverride = null;
      } else {
        var anim = {};
        if (override.lyric) {
          if (Themes.LYRIC_ANIMATIONS.indexOf(override.lyric) === -1) return false;
          anim.lyric = override.lyric;
        }
        if (override.intensity) {
          if (Themes.ANIMATION_INTENSITIES.indexOf(override.intensity) === -1) return false;
          anim.intensity = override.intensity;
        }
        this.state.animationOverride = Object.keys(anim).length ? anim : null;
      }
      this._persist();
      this.applyTheme();
      return true;
    },

    /** 把目前生效主題（含覆蓋）存為自定義主題 */
    saveCustomTheme: function (name) {
      var effective = this.getEffectiveTheme();
      var trimmed = (name || '').trim();
      var isCustom = this.state.customThemes.some(function (t) { return t.id === effective.id; });
      if (trimmed) effective.name = trimmed;
      else if (!isCustom) effective.name = effective.name + '（自訂）';

      if (!(isCustom && effective.name === this._findTheme(effective.id).name)) {
        effective.id = this._uniqueCustomId(effective.name);
      }
      var result = Themes.validateTheme(effective);
      if (!result.valid) throw new Error(result.errors.join('；'));
      var saved = result.theme;

      var existingIdx = this.state.customThemes.findIndex(function (t) { return t.id === saved.id; });
      if (existingIdx !== -1) this.state.customThemes[existingIdx] = saved;
      else this.state.customThemes.push(saved);

      this.state.selectedId = saved.id;
      this.state.colorOverrides = {};
      this.state.backgroundOverride = null;
      this.state.animationOverride = null;
      this._persist();
      this.applyTheme();
      this._renderUI();
      return saved;
    },

    _uniqueCustomId: function (name) {
      var base = 'custom-' + Themes.slugify(name).replace(/[^\x00-\x7f]/g, '').replace(/^-+|-+$/g, '');
      if (base === 'custom-' || base === 'custom') base = 'custom-theme';
      var id = base;
      var n = 2;
      while (this._findTheme(id)) { id = base + '-' + n; n += 1; }
      return id;
    },

    deleteCustomTheme: function (id) {
      var idx = this.state.customThemes.findIndex(function (t) { return t.id === id; });
      if (idx === -1) return false;
      this.state.customThemes.splice(idx, 1);
      if (this.state.selectedId === id) {
        this.state.selectedId = DEFAULT_THEME_ID;
        this.state.colorOverrides = {};
        this.state.backgroundOverride = null;
        this.state.animationOverride = null;
      }
      this._persist();
      this.applyTheme();
      this._renderUI();
      return true;
    },

    /** 匯入主題 JSON（字串或物件），存為自定義並套用 */
    importTheme: function (json) {
      var imported = Themes.importTheme(json); // 不合法時 throw
      if (this._findTheme(imported.id)) imported.id = this._uniqueCustomId(imported.name);
      this.state.customThemes.push(imported);
      this.state.selectedId = imported.id;
      this.state.colorOverrides = {};
      this.state.backgroundOverride = null;
      this.state.animationOverride = null;
      this._persist();
      this.applyTheme();
      this._renderUI();
      return imported;
    },

    exportCurrentTheme: function () {
      return Themes.exportTheme(this.getEffectiveTheme());
    },

    /** 重設為預設主題並清除覆蓋（保留已存的自定義主題清單） */
    reset: function () {
      this.state.coverAutoTheme = false;
      this.state.selectedId = DEFAULT_THEME_ID;
      this.state.colorOverrides = {};
      this.state.backgroundOverride = null;
      this.state.animationOverride = null;
      this._persist();
      this.applyTheme();
      this._renderUI();
    },

    /** 完全清除保存狀態（含自定義主題） */
    clearSavedState: function () {
      storageRemove();
      this.state = this._defaultState();
      this._persist();
      this.applyTheme();
      this._renderUI();
    },


    // ---- 依封面取色自動主題 ----
    setCoverAutoTheme: function (enabled) {
      this.state.coverAutoTheme = enabled === true;
      this._persist();
      this._observeCoverAuto();
      if (this.state.coverAutoTheme) this._refreshCoverAutoTheme();
      this.applyTheme();
      this._renderUI();
      return this.state.coverAutoTheme;
    },

    _observeCoverAuto: function () {
      if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') return;
      var img = document.getElementById('album-image');
      if (!img || this._coverAutoObserver) return;
      var self = this;
      this._coverAutoObserver = new MutationObserver(function () {
        if (self.state && self.state.coverAutoTheme) self._refreshCoverAutoTheme();
      });
      this._coverAutoObserver.observe(img, { attributes: true, attributeFilter: ['src'] });
      img.addEventListener('load', function () {
        if (self.state && self.state.coverAutoTheme) self._refreshCoverAutoTheme(true);
      });
    },

    // canvas 取封面像素生成主題。跨域封面若伺服器未給 CORS，
    // getImageData 會丟 SecurityError：改用 crossOrigin 重載一次，
    // 仍失敗就保留目前主題並在面板提示（不假裝成功）。
    _refreshCoverAutoTheme: function (force) {
      if (typeof document === 'undefined') return false;
      var img = document.getElementById('album-image');
      var src = img && (img.currentSrc || img.src);
      if (!src || src === global.location.href) return false;
      if (!force && src === this._coverAutoSrc && this._coverAutoTheme) return true;
      var self = this;
      function extract(source) {
        var canvas = document.createElement('canvas');
        canvas.width = 48; canvas.height = 48;
        var ctx = canvas.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(source, 0, 0, 48, 48);
        var data = ctx.getImageData(0, 0, 48, 48).data;
        return Themes.coverThemeFromPixels(data);
      }
      function apply(theme) {
        if (!theme) return false;
        self._coverAutoTheme = theme;
        self._coverAutoSrc = src;
        self.applyTheme();
        self._renderUI();
        self._say('已依封面取色生成主題');
        return true;
      }
      try {
        if (img.complete && img.naturalWidth > 0) return apply(extract(img));
      } catch (e) { /* 跨域污染畫布，改走 crossOrigin 重載 */ }
      var probe = new Image();
      probe.crossOrigin = 'anonymous';
      probe.onload = function () {
        try { apply(extract(probe)); }
        catch (e) { self._say('封面取色失敗（圖片跨域限制），保留目前主題', true); }
      };
      probe.onerror = function () {
        self._say('封面取色失敗（圖片跨域限制），保留目前主題', true);
      };
      probe.src = src;
      return true;
    },

    // ---- UI ----
    _el: function (id) { return document.getElementById(id); },

    _say: function (message, isError) {
      var status = this._el('theme-system-status');
      if (!status) return;
      status.textContent = message;
      status.classList.toggle('is-error', !!isError);
    },

    _bindUI: function () {
      if (this._bound || typeof document === 'undefined') return;
      var panel = this._el('theme-system-panel');
      var openBtn = this._el('theme-system-open-btn');
      if (!panel || !openBtn) return;
      this._bound = true;
      var self = this;

      // 面板移到 body，避免被 .lyrics-controls 的 transform 影響 fixed 定位
      document.body.appendChild(panel);

      openBtn.addEventListener('click', function () {
        panel.hidden = !panel.hidden;
        if (!panel.hidden) self._renderUI();
      });
      var closeBtn = this._el('theme-system-close-btn');
      if (closeBtn) closeBtn.addEventListener('click', function () { panel.hidden = true; });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && !panel.hidden) panel.hidden = true;
      });

      var coverAutoToggle = this._el('theme-cover-auto-toggle');
      if (coverAutoToggle) coverAutoToggle.addEventListener('change', function () {
        self.setCoverAutoTheme(coverAutoToggle.checked);
        self._say(coverAutoToggle.checked ? '已開啟依封面取色自動主題' : '已關閉依封面取色，回到所選主題');
      });
      var bgSelect = this._el('theme-background-select');
      var bgValue = this._el('theme-background-value');
      function applyBackgroundFromUI() {
        if (!bgSelect.value) { self.setBackgroundOverride(null); self._syncControls(); return; }
        var override = { type: bgSelect.value };
        var value = bgValue.value.trim();
        if ((override.type === 'gradient' || override.type === 'image') && value) override.value = value;
        if (!self.setBackgroundOverride(override)) {
          self._say(override.type === 'image'
            ? '背景圖片需為 http(s) 網址或站內路徑'
            : '背景漸層格式不合法（需為 linear/radial/conic-gradient(...)）', true);
          return;
        }
        self._say('已套用背景模式');
        self._syncControls();
      }
      if (bgSelect) bgSelect.addEventListener('change', applyBackgroundFromUI);
      if (bgValue) bgValue.addEventListener('change', applyBackgroundFromUI);

      var animSelect = this._el('theme-animation-select');
      var intensitySelect = this._el('theme-intensity-select');
      function applyAnimationFromUI() {
        var override = {};
        if (animSelect.value) override.lyric = animSelect.value;
        if (intensitySelect.value) override.intensity = intensitySelect.value;
        self.setAnimationOverride(Object.keys(override).length ? override : null);
        self._say('已套用歌詞動畫模式');
      }
      if (animSelect) animSelect.addEventListener('change', applyAnimationFromUI);
      if (intensitySelect) intensitySelect.addEventListener('change', applyAnimationFromUI);

      var saveBtn = this._el('theme-save-custom-btn');
      if (saveBtn) saveBtn.addEventListener('click', function () {
        try {
          var saved = self.saveCustomTheme(self._el('theme-custom-name').value);
          self._say('已儲存自定義主題：' + saved.name);
        } catch (e) { self._say(e.message, true); }
      });

      var deleteBtn = this._el('theme-delete-custom-btn');
      if (deleteBtn) deleteBtn.addEventListener('click', function () {
        var id = self.state.selectedId;
        if (self.deleteCustomTheme(id)) self._say('已刪除自定義主題');
        else self._say('目前選的是內建主題，無法刪除', true);
      });

      var resetBtn = this._el('theme-system-reset-btn');
      if (resetBtn) resetBtn.addEventListener('click', function () {
        self.reset();
        self._say('已重設為 Spotify 經典深（自定義主題清單保留）');
      });

      var textarea = this._el('theme-json-textarea');
      var exportBtn = this._el('theme-export-btn');
      if (exportBtn) exportBtn.addEventListener('click', function () {
        var json = self.exportCurrentTheme();
        textarea.value = json;
        var blob = new Blob([json], { type: 'application/json' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = self.getEffectiveTheme().id + '.theme.json';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
        self._say('已匯出主題 JSON');
      });

      var copyBtn = this._el('theme-copy-btn');
      if (copyBtn) copyBtn.addEventListener('click', function () {
        var json = self.exportCurrentTheme();
        textarea.value = json;
        function done() { self._say('已複製主題 JSON'); }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(json).then(done, function () {
            textarea.select();
            document.execCommand('copy');
            done();
          });
        } else {
          textarea.select();
          document.execCommand('copy');
          done();
        }
      });

      var importBtn = this._el('theme-import-json-btn');
      if (importBtn) importBtn.addEventListener('click', function () {
        try {
          var imported = self.importTheme(textarea.value);
          self._say('已匯入並套用：' + imported.name);
        } catch (e) { self._say(e.message, true); }
      });

      var fileInput = this._el('theme-import-file');
      if (fileInput) fileInput.addEventListener('change', function () {
        var file = fileInput.files && fileInput.files[0];
        if (!file) return;
        file.text().then(function (text) {
          textarea.value = text;
          var imported = self.importTheme(text);
          self._say('已匯入並套用：' + imported.name);
        }).catch(function (e) { self._say(e.message || '檔案讀取失敗', true); })
          .finally(function () { fileInput.value = ''; });
      });
    },

    _renderUI: function () {
      if (typeof document === 'undefined' || !this._el('theme-preset-grid')) return;
      this._renderCards();
      this._renderColorEditors();
      this._syncControls();
    },

    _renderCards: function () {
      var grid = this._el('theme-preset-grid');
      if (!grid) return;
      var self = this;
      grid.textContent = '';
      var all = Themes.PRESET_THEMES.map(function (t) { return { theme: t, custom: false }; })
        .concat(this.state.customThemes.map(function (t) { return { theme: t, custom: true }; }));

      all.forEach(function (entry) {
        var t = entry.theme;
        var card = document.createElement('div');
        card.className = 'theme-card' + (t.id === self.state.selectedId ? ' is-selected' : '');
        card.setAttribute('role', 'button');
        card.setAttribute('tabindex', '0');
        card.setAttribute('aria-pressed', t.id === self.state.selectedId ? 'true' : 'false');
        card.title = t.description || t.name;
        card.style.background = t.colors.surface;
        card.style.color = t.colors.text;
        card.style.borderColor = t.id === self.state.selectedId ? t.colors.primary : (t.colors.border || t.colors.surface);

        var swatches = document.createElement('div');
        swatches.className = 'theme-card-swatches';
        ['background', 'surface', 'primary', 'accent', 'text'].forEach(function (key) {
          var dot = document.createElement('span');
          dot.className = 'theme-card-swatch';
          dot.style.background = t.colors[key];
          swatches.appendChild(dot);
        });

        var name = document.createElement('div');
        name.className = 'theme-card-name';
        name.textContent = t.name;

        var meta = document.createElement('div');
        meta.className = 'theme-card-meta';
        meta.style.color = t.colors.textDim;
        meta.textContent = (t.mode === 'dark' ? '深色' : '淺色') + (entry.custom ? '・自定義' : '');

        card.appendChild(swatches);
        card.appendChild(name);
        card.appendChild(meta);

        function choose() {
          self.setTheme(t.id);
          self._say('已套用主題：' + t.name);
        }
        card.addEventListener('click', choose);
        card.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(); }
        });
        grid.appendChild(card);
      });
    },

    _renderColorEditors: function () {
      var container = this._el('theme-color-editors');
      if (!container) return;
      var self = this;
      var effective = this.getEffectiveTheme();
      container.textContent = '';
      Themes.COLOR_KEYS.forEach(function (key) {
        var label = document.createElement('label');
        label.className = 'theme-color-editor';
        var text = document.createElement('span');
        text.textContent = COLOR_LABELS[key] || key;
        var input = document.createElement('input');
        input.type = 'color';
        input.value = toHexInputValue(effective.colors[key]);
        input.setAttribute('aria-label', (COLOR_LABELS[key] || key) + '顏色');
        input.dataset.colorKey = key;
        input.addEventListener('input', function () {
          self.setColorOverride(key, input.value);
        });
        label.appendChild(text);
        label.appendChild(input);
        container.appendChild(label);
      });
    },

    _syncControls: function () {
      var effective = this.getEffectiveTheme();
      var coverAutoToggle = this._el('theme-cover-auto-toggle');
      if (coverAutoToggle) coverAutoToggle.checked = this.state.coverAutoTheme === true;
      var bgSelect = this._el('theme-background-select');
      var bgValue = this._el('theme-background-value');
      var bgValueWrap = this._el('theme-background-value-wrap');
      if (bgSelect) bgSelect.value = this.state.backgroundOverride ? this.state.backgroundOverride.type : '';
      var effectiveBgType = effective.background.type;
      if (bgValueWrap) {
        bgValueWrap.hidden = !(effectiveBgType === 'gradient' || effectiveBgType === 'image');
      }
      if (bgValue && document.activeElement !== bgValue) {
        bgValue.value = (this.state.backgroundOverride && this.state.backgroundOverride.value)
          || effective.background.value || '';
        bgValue.placeholder = effectiveBgType === 'image'
          ? '圖片網址（https://…）'
          : 'linear-gradient(160deg, #000, #333)';
      }

      var animSelect = this._el('theme-animation-select');
      var intensitySelect = this._el('theme-intensity-select');
      if (animSelect) animSelect.value = (this.state.animationOverride && this.state.animationOverride.lyric) || '';
      if (intensitySelect) intensitySelect.value = (this.state.animationOverride && this.state.animationOverride.intensity) || '';

      var nameInput = this._el('theme-custom-name');
      if (nameInput && document.activeElement !== nameInput) {
        var isCustom = this.state.customThemes.some(function (t) { return t.id === effective.id; });
        nameInput.value = isCustom ? effective.name : '';
        nameInput.placeholder = effective.name + '（自訂）';
      }

      var deleteBtn = this._el('theme-delete-custom-btn');
      if (deleteBtn) {
        deleteBtn.disabled = !this.state.customThemes.some(function (t) { return t.id === this.state.selectedId; }, this);
      }

      // 同步色票（不重建，避免拖曳 color input 時失去焦點）
      var editors = document.querySelectorAll('#theme-color-editors input[type="color"]');
      Array.prototype.forEach.call(editors, function (input) {
        if (document.activeElement !== input) {
          input.value = toHexInputValue(effective.colors[input.dataset.colorKey]);
        }
      });
      this._renderCardsSelectionOnly();
    },

    _renderCardsSelectionOnly: function () {
      var grid = this._el('theme-preset-grid');
      if (!grid || !grid.children.length) return;
      // 卡片順序與 all 清單一致，僅更新選取狀態 class
      var ids = Themes.PRESET_THEMES.map(function (t) { return t.id; })
        .concat(this.state.customThemes.map(function (t) { return t.id; }));
      Array.prototype.forEach.call(grid.children, function (card, i) {
        var selected = ids[i] === this.state.selectedId;
        card.classList.toggle('is-selected', selected);
        card.setAttribute('aria-pressed', selected ? 'true' : 'false');
      }, this);
    }
  };

  if (global) global.ThemeManager = ThemeManager;
  if (typeof module !== 'undefined' && module.exports) module.exports = ThemeManager;

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { ThemeManager.init(); });
    } else {
      ThemeManager.init();
    }
  }
})(typeof window !== 'undefined' ? window : typeof globalThis !== 'undefined' ? globalThis : null);
