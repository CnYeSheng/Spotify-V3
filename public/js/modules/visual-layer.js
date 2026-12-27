/**
 * visual-layer.js — 視覺預設的可疊加渲染層（Canvas 2D）＋選擇面板
 *
 * 授權與來源（見 LICENSE/NOTICE、docs/mineradio-port.md）：Mineradio
 * （XxHuberrr/Mineradio，GPL-3.0，clone HEAD 649c787）13 種視覺預設
 * 經使用者核准移植（2026-12-27）；GPL-3.0 第 13 條併入本專案
 * AGPL-3.0。幾何/配色公式在 visual-presets.js（各段註明 Mineradio
 * 來源檔案）；本檔負責 DOM/Canvas 渲染與面板，圖示為原創幾何圖形，
 * 不收 Mineradio logo/品牌/介面資產；預設名稱/描述/色盤/參數
 * 照原碼還原（2026-12-27 使用者要求，儲存 id 不變）。
 * 音域回响兩版（Ajin/CmzYa）與安魂骷髏模型（YUI7W）為第三方
 * 作品，名稱標示作者、只做原創近似（見 visual-presets.js 檔頭）。
 *
 * 疊加關係：#visual-preset-layer 固定整頁、插在背景模式層
 * （#folia-background-layer）之後（同 z-index 後者覆蓋）→ 疊在
 * 主題/Folia 背景之上、歌詞容器（z-index 1）之下，與歌詞樣式/
 * 背景模式共存互不取代。preset=off（預設）時整層 hidden。
 *
 * 音訊反應：Spotify SDK 無 PCM，改以播放進度＋歌詞換行 onset
 * 脈衝合成 energy（visual-presets.js pulseStep，含光敏封頂）。
 * 效能：粒子預算/手機降載/DPR 上限見 visualBudget；頁面隱藏停
 * rAF；prefers-reduced-motion 只畫靜態幀。
 */
(function (global) {
  'use strict';
  var VP = global.VisualPresets;
  if (!VP) return;

  function el(tag, className, parent) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (parent) parent.appendChild(node);
    return node;
  }
  function isMobile() {
    return window.innerWidth < 720 ||
      (window.matchMedia && window.matchMedia('(pointer: coarse)').matches &&
        window.innerWidth < 1024);
  }
  function reducedMotion() {
    return !!(window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  function hexChannels(hex) {
    var m = /^#?([0-9a-f]{6})$/i.exec(String(hex || ''));
    if (!m) return [160, 180, 200];
    var n = parseInt(m[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function mixChannels(a, b, t) {
    return [
      Math.round(a[0] + (b[0] - a[0]) * t),
      Math.round(a[1] + (b[1] - a[1]) * t),
      Math.round(a[2] + (b[2] - a[2]) * t)
    ];
  }
  // shader 多段色盤內插（palette hex 陣列，t 0..1 均分區段）
  function paletteColor(stops, t) {
    if (!stops || !stops.length) return [160, 180, 200];
    if (stops.length === 1) return stops[0];
    var pos = VP.clamp01(t) * (stops.length - 1);
    var i = Math.min(stops.length - 2, Math.floor(pos));
    return mixChannels(stops[i], stops[i + 1], pos - i);
  }

  function create(options) {
    var getContext = (options && options.getContext) || function () { return {}; };
    var layer = document.getElementById('visual-preset-layer');
    if (!layer) {
      layer = el('div');
      layer.id = 'visual-preset-layer';
      layer.setAttribute('aria-hidden', 'true');
      var bg = document.getElementById('folia-background-layer');
      if (bg && bg.parentNode) {
        bg.parentNode.insertBefore(layer, bg.nextSibling);
      } else if (document.body) {
        document.body.insertBefore(layer, document.body.firstChild);
      }
    }
    var canvas = el('canvas', 'visual-preset-canvas', layer);
    var ctx = canvas.getContext('2d');

    var state = {
      settings: VP.defaultSettings(),
      rafId: 0,
      lastFrameAt: 0,
      startedAt: 0,
      pulse: null,
      lastLyricIndex: -999,
      lastTrackKey: '',
      particles: [],
      coverGrid: null, // {data,width,height,url}
      coverLoadingUrl: '',
      width: 0,
      height: 0
    };

    function buildParticles(preset, budget) {
      var count = budget.maxParticles;
      var particles = [];
      if (!count) return particles;
      var aspect = Math.max(0.4, Math.min(2.4,
        (window.innerWidth || 1280) / Math.max(1, window.innerHeight || 720)));
      var cols = Math.max(8, Math.round(Math.sqrt(count * aspect)));
      var rows = Math.max(8, Math.ceil(count / cols));
      for (var y = 0; y < rows; y++) {
        for (var x = 0; x < cols; x++) {
          if (particles.length >= count) break;
          var u = cols > 1 ? x / (cols - 1) : 0.5;
          var v = rows > 1 ? y / (rows - 1) : 0.5;
          particles.push({ u: u, v: v, rand: VP.hash11(x * 12.9898 + y * 78.233) });
        }
      }
      return particles;
    }

    function resize(budget) {
      var w = Math.max(1, window.innerWidth || 1);
      var h = Math.max(1, window.innerHeight || 1);
      var dpr = Math.min(window.devicePixelRatio || 1, budget.dprCap);
      var pw = Math.round(w * dpr), ph = Math.round(h * dpr);
      var pixels = pw * ph;
      if (pixels > budget.canvasPixelCap) {
        var scale = Math.sqrt(budget.canvasPixelCap / pixels);
        pw = Math.max(1, Math.round(pw * scale));
        ph = Math.max(1, Math.round(ph * scale));
      }
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
      }
      state.width = pw;
      state.height = ph;
    }

    // 封面取樣網格（封面粒子類預設用；crossOrigin 失敗退化為主題色，
    // 不假裝成功）。上限 96x96，換歌才重載。
    function ensureCover(url) {
      if (!url || (state.coverGrid && state.coverGrid.url === url) ||
          state.coverLoadingUrl === url) return;
      state.coverLoadingUrl = url;
      var img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = function () {
        try {
          var size = 96;
          var off = document.createElement('canvas');
          off.width = size; off.height = size;
          var octx = off.getContext('2d', { willReadFrequently: true });
          octx.drawImage(img, 0, 0, size, size);
          var data = octx.getImageData(0, 0, size, size).data;
          state.coverGrid = { data: data, width: size, height: size, url: url };
        } catch (e) {
          state.coverGrid = null; // CORS 污染等：退化主題色
        }
        state.coverLoadingUrl = '';
        drawStaticIfNeeded();
      };
      img.onerror = function () {
        state.coverLoadingUrl = '';
        if (state.coverGrid && state.coverGrid.url !== url) state.coverGrid = null;
      };
      img.src = url;
    }
    function coverColorAt(uv) {
      var grid = state.coverGrid;
      if (!grid || !uv) return null;
      var x = Math.max(0, Math.min(grid.width - 1,
        Math.round(VP.clamp01(uv[0]) * (grid.width - 1))));
      var y = Math.max(0, Math.min(grid.height - 1,
        Math.round(VP.clamp01(uv[1]) * (grid.height - 1))));
      var i = (y * grid.width + x) * 4;
      return [grid.data[i], grid.data[i + 1], grid.data[i + 2]];
    }

    function draw(nowMs) {
      var settings = state.settings;
      var preset = VP.presetById(settings.preset);
      if (!preset || !ctx) return;
      var context = getContext() || {};
      ensureCover(context.coverUrl || '');
      // 歌詞換行 onset / 換歌 → 脈衝（間隔與振幅封頂在 pulseStep）
      var lyricIndex = typeof context.lyricIndex === 'number'
        ? context.lyricIndex : -1;
      var trackKey = context.seed || '';
      var onset = lyricIndex !== state.lastLyricIndex && lyricIndex >= 0;
      if (trackKey !== state.lastTrackKey) {
        onset = true;
        state.lastTrackKey = trackKey;
      }
      state.lastLyricIndex = lyricIndex;
      state.pulse = VP.pulseStep(state.pulse, nowMs, onset && !context.paused);
      var energy = context.paused ? state.pulse.energy * 0.4 : state.pulse.energy;
      var t = ((nowMs - state.startedAt) / 1000) * settings.speed;
      var bands = VP.bandsFromEnergy(energy, t);
      bands.beat = Math.max(bands.beat, state.pulse.beat * 0.8);

      var w = state.width, h = state.height;
      ctx.clearRect(0, 0, w, h);
      var stops = (preset.palette || [preset.accent, preset.accent2])
        .map(hexChannels);
      var themeAccent = context.theme && context.theme.accentColor
        ? hexChannels(context.theme.accentColor) : null;
      var baseSize = Math.max(1.1, Math.min(w, h) / 340) * settings.point;
      var particles = state.particles;
      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        var pt = VP.pointFor(preset.id, p.u, p.v, t, bands,
          settings.intensity, p.rand);
        if (pt.alpha <= 0.01) continue;
        var x = pt.x * w, y = pt.y * h;
        if (x < -8 || x > w + 8 || y < -8 || y > h + 8) continue;
        var color = paletteColor(stops, pt.colorMix);
        var coverMix = pt.coverMix == null ? preset.coverMix : pt.coverMix;
        if (coverMix > 0) {
          var cover = coverColorAt(pt.coverUv);
          if (cover) color = mixChannels(color, cover, coverMix);
          else if (themeAccent) color = mixChannels(color, themeAccent, 0.25);
        }
        var alpha = VP.clamp01(pt.alpha) * settings.opacity;
        ctx.fillStyle = 'rgba(' + color[0] + ',' + color[1] + ',' + color[2] +
          ',' + alpha.toFixed(3) + ')';
        var size = baseSize * pt.size;
        ctx.fillRect(x - size / 2, y - size / 2, size, size);
      }
    }

    function stopLoop() {
      if (state.rafId) {
        window.cancelAnimationFrame(state.rafId);
        state.rafId = 0;
      }
    }
    function loop(nowMs) {
      state.rafId = 0;
      if (document.hidden) return; // 隱藏停 rAF，回可見由 apply/visibility 重啟
      var budget = VP.visualBudget(state.settings.preset, {
        mobile: isMobile(), width: window.innerWidth,
        reducedMotion: reducedMotion()
      });
      if (budget.fpsCap > 0 && state.lastFrameAt &&
          nowMs - state.lastFrameAt < 1000 / budget.fpsCap - 1) {
        state.rafId = window.requestAnimationFrame(loop);
        return;
      }
      state.lastFrameAt = nowMs;
      draw(nowMs);
      state.rafId = window.requestAnimationFrame(loop);
    }
    function drawStaticIfNeeded() {
      // reduced-motion：只畫一幀靜態畫面，不跑 rAF
      if (reducedMotion() && state.settings.preset !== 'off' &&
          !document.hidden) {
        draw(window.performance && performance.now ? performance.now() : Date.now());
      }
    }
    function startLoop() {
      stopLoop();
      if (state.settings.preset === 'off' || document.hidden) return;
      if (reducedMotion()) {
        drawStaticIfNeeded();
        return;
      }
      state.rafId = window.requestAnimationFrame(loop);
    }

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stopLoop();
      else startLoop();
    });
    var resizeTimer = 0;
    window.addEventListener('resize', function () {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(function () {
        apply(state.settings);
      }, 180);
    }, { passive: true });

    function applyLyricPresentation(settings) {
      var root = document.documentElement;
      root.dataset.lyricDisplay = VP.normalizeLyricDisplayMode(settings.lyricDisplay);
      if (settings.lyricMotion && settings.lyricMotion !== 'inherit') {
        var profile = VP.lyricMotionProfile(settings.lyricMotion, 0.72, true);
        root.dataset.lyricMotion = profile.style;
        root.style.setProperty('--vp-lyric-enter-ms',
          Math.round(profile.enter * 1000) + 'ms');
        root.style.setProperty('--vp-lyric-float-amp', String(profile.floatAmp));
        root.style.setProperty('--vp-lyric-glow-lift', String(profile.glowLift));
      } else {
        delete root.dataset.lyricMotion;
        root.style.removeProperty('--vp-lyric-enter-ms');
        root.style.removeProperty('--vp-lyric-float-amp');
        root.style.removeProperty('--vp-lyric-glow-lift');
      }
    }

    function apply(settings) {
      state.settings = VP.validateSettings(settings);
      var preset = VP.presetById(state.settings.preset);
      document.documentElement.dataset.visualPreset = state.settings.preset;
      applyLyricPresentation(state.settings);
      if (!preset) {
        layer.hidden = true;
        stopLoop();
        if (ctx) ctx.clearRect(0, 0, state.width, state.height);
        return state.settings;
      }
      layer.hidden = false;
      var budget = VP.visualBudget(preset.id, {
        mobile: isMobile(), width: window.innerWidth,
        reducedMotion: reducedMotion()
      });
      resize(budget);
      state.particles = buildParticles(preset, budget);
      if (!state.startedAt) {
        state.startedAt = window.performance && performance.now
          ? performance.now() : Date.now();
      }
      var context = getContext() || {};
      ensureCover(context.coverUrl || '');
      startLoop();
      return state.settings;
    }

    return {
      apply: apply,
      refresh: function () { apply(state.settings); },
      getSettings: function () { return state.settings; }
    };
  }

  // ---- 選擇面板（卡片＋滑桿＋歌詞顯示/動態；沿用背景面板樣式類） ----
  var MOTION_LABELS = {
    inherit: '跟隨樣式', glass: '玻璃', smooth: '平滑', float: '漂浮',
    quick: '俐落', shine: '閃耀', glitch: '故障'
  };
  var DISPLAY_LABELS = {
    single: '單句', dual: '雙句', triple: '三句', cinema: '電影五句'
  };
  // 原創幾何圖示（不複製 Mineradio presetIcons）
  function presetGlyph(id) {
    var paths = {
      off: '<circle cx="12" cy="12" r="7"/><path d="M7 7l10 10"/>',
      'cover-silk': '<path d="M3 8c3-2.4 6-2.4 9 0s6 2.4 9 0M3 13c3-2.4 6-2.4 9 0s6 2.4 9 0M3 18c3-2.4 6-2.4 9 0s6 2.4 9 0"/>',
      tunnel: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.5"/><circle cx="12" cy="12" r="2"/>',
      'orbit-planet': '<circle cx="12" cy="12" r="6"/><ellipse cx="12" cy="12" rx="10" ry="3.4"/>',
      void: '<circle cx="12" cy="12" r="2" fill="currentColor" stroke="none"/>',
      vinyl: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.4"/>',
      'star-river': '<path d="M3 16c3-5 6-5 9 0s6 5 9 0"/><circle cx="18" cy="6" r="1.4" fill="currentColor" stroke="none"/><circle cx="7" cy="5" r="1" fill="currentColor" stroke="none"/>',
      'skull-particles': '<circle cx="12" cy="10" r="6.5"/><path d="M9 20v-3.4M12 20v-3.4M15 20v-3.4"/><circle cx="9.4" cy="10.6" r="1.3" fill="currentColor" stroke="none"/><circle cx="14.6" cy="10.6" r="1.3" fill="currentColor" stroke="none"/>',
      'sonic-terrain': '<path d="M3 18l4-6 3.4 3L14 8l3 5 4-3"/><path d="M3 21h18"/>',
      'sonic-wallpaper': '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>',
      'eclipse-ring': '<circle cx="12" cy="12" r="3.6" fill="currentColor" stroke="none"/><ellipse cx="12" cy="12" rx="10" ry="4"/>',
      'neon-rain': '<path d="M6 3v9M11 2v13M16 4v8M20 3v11"/><path d="M4 20c4-2.6 12 2.6 16 0"/>',
      'prism-wings': '<path d="M12 12L3 5l2.6 8L12 10l6.4 3L21 5z"/><path d="M12 10v8"/>',
      'abyss-bloom': '<path d="M12 20c-1-5-7-5-7-10 4 0 6 2 7 5 1-3 3-5 7-5 0 5-6 5-7 10Z"/><circle cx="12" cy="15" r="1.2" fill="currentColor" stroke="none"/>'
    };
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" ' +
      'aria-hidden="true">' + (paths[id] || paths.off) + '</svg>';
  }

  function renderPanel(container, settings, onChange) {
    var current = VP.validateSettings(settings);
    container.innerHTML = '';
    var grid = el('div', 'background-mode-grid visual-preset-grid', container);
    VP.DISPLAY_ORDER.forEach(function (id) {
      var preset = VP.presetById(id);
      var card = el('button', 'background-mode-card visual-preset-card', grid);
      card.type = 'button';
      if (current.preset === id) card.classList.add('is-selected');
      card.setAttribute('aria-pressed', String(current.preset === id));
      var glyph = el('span', 'visual-preset-glyph', card);
      glyph.innerHTML = presetGlyph(id);
      if (preset) glyph.style.color = preset.accent;
      el('span', 'background-mode-card-name', card)
        .textContent = preset ? preset.name : '關閉';
      el('span', 'background-mode-card-meta', card)
        .textContent = preset ? preset.desc : '不疊加視覺層';
      card.addEventListener('click', function () {
        current.preset = id;
        onChange(VP.validateSettings(current));
        renderPanel(container, current, onChange);
      });
    });

    var controls = el('div', 'background-mode-controls', container);
    function slider(label, key, min, max, step) {
      var row = el('label', 'background-mode-slider', controls);
      el('span', 'background-mode-slider-label', row).textContent = label;
      var input = el('input', '', row);
      input.type = 'range';
      input.min = String(min); input.max = String(max); input.step = String(step);
      input.value = String(current[key]);
      var value = el('span', 'background-mode-slider-value', row);
      value.textContent = Number(current[key]).toFixed(2);
      input.addEventListener('input', function () {
        current[key] = Number(input.value);
        value.textContent = Number(input.value).toFixed(2);
        onChange(VP.validateSettings(current));
      });
    }
    slider('律動強度', 'intensity', 0, 1.6, 0.01);
    slider('不透明度', 'opacity', 0.1, 1, 0.01);
    slider('速度', 'speed', 0.2, 2, 0.01);
    slider('粒徑', 'point', 0.5, 2, 0.01);

    function chipRow(label, key, values, labels) {
      var row = el('div', 'background-mode-cycle', controls);
      el('span', 'background-mode-slider-label', row).textContent = label;
      values.forEach(function (value) {
        var chip = el('button', 'background-mode-chip', row);
        chip.type = 'button';
        chip.textContent = labels[value] || value;
        if (current[key] === value) chip.classList.add('is-selected');
        chip.setAttribute('aria-pressed', String(current[key] === value));
        chip.addEventListener('click', function () {
          current[key] = value;
          onChange(VP.validateSettings(current));
          renderPanel(container, current, onChange);
        });
      });
    }
    chipRow('歌詞顯示', 'lyricDisplay', VP.LYRIC_DISPLAY_MODES, DISPLAY_LABELS);
    chipRow('歌詞動態', 'lyricMotion', VP.LYRIC_MOTION_STYLES, MOTION_LABELS);

    var hint = el('p', 'background-mode-hint', controls);
    hint.textContent = '視覺層疊加在背景之上、歌詞之下，可與歌詞樣式與' +
      '背景類型同時使用。律動由播放進度與歌詞換行驅動（無即時音訊頻段）；' +
      '手機自動降載，系統減少動態時只顯示靜態畫面。';
  }

  global.VisualLayer = {
    create: create,
    renderPanel: renderPanel,
    presetGlyph: presetGlyph
  };
})(typeof window !== 'undefined' ? window : globalThis);
