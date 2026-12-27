/**
 * background-layer.js — Folia 內建背景模式的原生渲染層（DOM/Canvas/WebGL）
 *
 * 授權與來源（AGPL-3.0，見 LICENSE/NOTICE）：2026-12-27 經使用者核准，
 * 照 Folia（chthollyphile/folia-major）內建 6 種背景模式的原版邏輯、
 * 配色與動畫參數移植到本專案原生架構，各段註明 Folia 來源檔案：
 * - common：backgrounds/common/{entry.tsx,GeometricBackground.tsx,
 *   GeometricBackground.css,FluidBackground.tsx}
 * - monet：backgrounds/monet/{entry.tsx,MonetBackgroundLayer.tsx,
 *   monetBackgroundDrift.ts}＋visualizer/monet/monetBackgroundPaint.ts
 * - nomand：backgrounds/nomand/{entry.tsx,NomandBackgroundLayer.tsx,
 *   NomandAsciiLayer.tsx,nomandShaderAdjustments.ts}
 * - latent：backgrounds/latent/{entry.tsx,LatentBackground.tsx}
 * - url：backgrounds/url/{entry.tsx,UrlBackgroundLayer.tsx,settings.ts}
 * - sora：backgrounds/sora/{entry.tsx,SoraBackground.tsx}（星點 shader）
 *
 * 差異（詳見 docs/lyric-styles.md）：Folia 以 React＋@paper-design/shaders
 * （漫遊/隱現）＋twgl.js（空）＋worker（莫奈烘焙）實作；本專案不引入
 * 這些套件，shader 效果以原生 WebGL 依相同參數/配色重現，莫奈烘焙在
 * 主執行緒以封頂解析度完成。Spotify Web Playback SDK 不提供 PCM/頻段，
 * 通用圖形縮放與隱現速度脈衝改由歌詞換行 onset 脈衝驅動（公式照原版）。
 * 光敏安全：空的星點閃爍頻率減半、振幅封頂（原版最高約 3.5Hz）。
 * 效能封頂與手機降載見 background-modes.js backgroundBudget；
 * prefers-reduced-motion 時只畫靜態幀、不跑 rAF 迴圈。
 */
(function (global) {
  'use strict';
  var BM = global.BackgroundModes;
  if (!BM) return;

  function el(tag, className, parent) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (parent) parent.appendChild(node);
    return node;
  }
  function clamp(v, min, max) { return BM.clamp(v, min, max); }
  function channels(color, fallback) {
    var ch = BM.parseColorChannels(color) || fallback || { r: 0, g: 0, b: 0 };
    return [ch.r / 255, ch.g / 255, ch.b / 255];
  }
  function isMobile() {
    return window.innerWidth < 720 ||
      (window.matchMedia && window.matchMedia('(pointer: coarse)').matches && window.innerWidth < 1024);
  }
  function reducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  // 依像素預算決定 canvas 尺寸（寬高比跟隨容器，dpr 封頂）
  function cappedSize(container, budget) {
    var rect = container.getBoundingClientRect();
    var w = Math.max(1, rect.width), h = Math.max(1, rect.height);
    var dpr = Math.min(window.devicePixelRatio || 1, budget.dprCap);
    var pw = Math.round(w * dpr), ph = Math.round(h * dpr);
    var pixels = pw * ph;
    if (pixels > budget.canvasPixelCap) {
      var scale = Math.sqrt(budget.canvasPixelCap / pixels);
      pw = Math.max(1, Math.round(pw * scale));
      ph = Math.max(1, Math.round(ph * scale));
    }
    return { width: pw, height: ph, cssWidth: w, cssHeight: h };
  }

  // ---- WebGL 小工具（取代 twgl.js / Paper shader mount 的最小子集） ----
  function compileProgram(gl, vertexSource, fragmentSource) {
    function shader(type, source) {
      var s = gl.createShader(type);
      gl.shaderSource(s, source);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        gl.deleteShader(s);
        return null;
      }
      return s;
    }
    var vs = shader(gl.VERTEX_SHADER, vertexSource);
    var fs = shader(gl.FRAGMENT_SHADER, fragmentSource);
    if (!vs || !fs) return null;
    var program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
    return program;
  }
  var FULLSCREEN_VS = [
    'attribute vec2 a_pos;',
    'varying vec2 v_uv;',
    'void main() { v_uv = a_pos * 0.5 + 0.5; gl_Position = vec4(a_pos, 0.0, 1.0); }'
  ].join('\n');
  function fullscreenQuad(gl, program) {
    var buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(program, 'a_pos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    return buffer;
  }
  function setUniforms(gl, program, values) {
    Object.keys(values).forEach(function (name) {
      var loc = gl.getUniformLocation(program, name) ||
        gl.getUniformLocation(program, name + '[0]');
      if (!loc) return;
      var v = values[name];
      if (typeof v === 'number') gl.uniform1f(loc, v);
      else if (Array.isArray(v) && v.length === 2) gl.uniform2f(loc, v[0], v[1]);
      else if (Array.isArray(v) && v.length === 3) gl.uniform3f(loc, v[0], v[1], v[2]);
      else if (Array.isArray(v) && v.length === 6) {
        // vec3 陣列（隱現 mesh 六色）
        var flat = [];
        v.forEach(function (c) { flat.push(c[0], c[1], c[2]); });
        gl.uniform3fv(loc, flat);
      }
    });
  }

  // 圖片載入：需要讀像素/上傳 texture 時走 crossOrigin；
  // 失敗回呼 null，呼叫端退化（不假裝成功）。
  function loadImage(url, crossOrigin, onLoad) {
    if (!url) { onLoad(null); return function () {}; }
    var cancelled = false;
    var img = new Image();
    if (crossOrigin) img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = function () { if (!cancelled) onLoad(img); };
    img.onerror = function () { if (!cancelled) onLoad(null); };
    img.src = url;
    return function () { cancelled = true; img.onload = img.onerror = null; };
  }

  /**
   * 建立背景層。options:
   * - getContext(): {coverUrl, seed, theme:{backgroundColor,primaryColor,
   *   secondaryColor,accentColor}, isDaylight, paused, presentation}
   * 回傳 {apply(settings), refresh(), onset(strength), destroy()}
   */
  function createBackgroundLayer(options) {
    var getContext = options.getContext;
    var layer = document.getElementById('folia-background-layer');
    if (!layer) {
      layer = el('div', 'folia-background-layer');
      layer.id = 'folia-background-layer';
      layer.setAttribute('aria-hidden', 'true');
      // 插在主題背景層之後：同 z-index 後者覆蓋前者（優先序見 docs）
      var themeLayer = document.getElementById('theme-background-layer');
      if (themeLayer && themeLayer.parentNode) {
        themeLayer.parentNode.insertBefore(layer, themeLayer.nextSibling);
      } else if (document.body) {
        document.body.insertBefore(layer, document.body.firstChild);
      }
    }

    var settings = BM.validateSettings(null);
    var teardown = null;
    var renderKey = '';
    var destroyed = false;
    // onset 脈衝狀態（歌詞換行觸發；公式照 Folia 隱現）
    var pulse = { energy: 0, previousEnergy: 0, onset: 0, smoothed: 0, power: 0, lastAt: 0 };

    function placeLayer(context) {
      var stage = context && context.presentation === 'fullscreen-stage'
        ? document.querySelector('.lyric-stage') : null;
      if (stage) {
        if (layer.parentNode !== stage) stage.appendChild(layer);
        return;
      }
      var themeLayer = document.getElementById('theme-background-layer');
      if (themeLayer && themeLayer.parentNode &&
          (layer.parentNode !== themeLayer.parentNode || layer.previousElementSibling !== themeLayer)) {
        themeLayer.parentNode.insertBefore(layer, themeLayer.nextSibling);
      }
    }

    function budget() {
      return BM.backgroundBudget(settings.mode, {
        width: window.innerWidth, mobile: isMobile(), reducedMotion: reducedMotion()
      });
    }

    function stopCurrent() {
      if (teardown) { try { teardown(); } catch (e) { /* 忽略拆除錯誤 */ } }
      teardown = null;
      layer.innerHTML = '';
    }

    function apply(nextSettings) {
      settings = BM.validateSettings(nextSettings);
      var ctx = getContext();
      placeLayer(ctx);
      var priority = BM.resolveBackgroundPriority(settings, ctx);
      document.documentElement.dataset.backgroundMode = priority.foliaLayerVisible ? settings.mode : 'theme';
      if (document.body) document.body.dataset.backgroundMode = document.documentElement.dataset.backgroundMode;
      layer.hidden = !priority.foliaLayerVisible;
      if (!priority.foliaLayerVisible) {
        stopCurrent();
        renderKey = '';
        return priority;
      }
      var key = JSON.stringify([
        settings.mode, ctx.coverUrl || '', ctx.seed || '',
        ctx.theme, ctx.isDaylight, settings[settings.mode] || null,
        settings.mode === 'url' ? settings.url : null,
        (settings.mode === 'monet' || settings.mode === 'nomand') ? (settings.customImage ? 'custom' : '') : '',
        reducedMotion()
      ]);
      if (key === renderKey && teardown) return priority;
      renderKey = key;
      stopCurrent();
      var renderer = RENDERERS[settings.mode];
      if (renderer) {
        teardown = renderer(layer, settings, ctx, {
          budget: budget(), pulse: pulse, reducedMotion: reducedMotion(),
          getContext: getContext
        }) || null;
      }
      return priority;
    }

    // 歌詞換行 onset：能量跳升後衰減，隱現/通用迴圈讀取 pulse。
    // 振幅封頂 0.85（光敏安全：脈衝只影響速度/縮放，不閃爍亮度）。
    function onset(strength) {
      var s = clamp(typeof strength === 'number' ? strength : 0.7, 0, 0.85);
      pulse.energy = Math.max(pulse.energy, s);
      pulse.lastAt = performance.now();
    }

    var resizeTimer = 0;
    function onResize() {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(function () {
        if (destroyed) return;
        renderKey = '';
        apply(settings);
      }, 200);
    }
    window.addEventListener('resize', onResize, { passive: true });

    return {
      apply: apply,
      refresh: function () { renderKey = ''; return apply(settings); },
      onset: onset,
      getSettings: function () { return settings; },
      destroy: function () {
        destroyed = true;
        window.removeEventListener('resize', onResize);
        stopCurrent();
      }
    };
  }

  // 共用 rAF 迴圈：fps 封頂、頁面隱藏自動停、reduced-motion 不啟動
  function startLoop(fpsCap, frame) {
    if (!fpsCap || fpsCap <= 0) { frame(performance.now(), 0); return function () {}; }
    var raf = 0, last = 0, stopped = false;
    var minDelta = 1000 / fpsCap;
    function tick(now) {
      if (stopped) return;
      raf = requestAnimationFrame(tick);
      if (document.hidden) { last = now; return; }
      if (now - last < minDelta - 1) return;
      var delta = last ? Math.min(0.1, (now - last) / 1000) : 0;
      last = now;
      frame(now, delta);
    }
    raf = requestAnimationFrame(tick);
    return function () { stopped = true; cancelAnimationFrame(raf); };
  }

  // 脈衝衰減與平滑（隱現原版係數：onset 衰減 0.84/幀、beat 平滑
  // 上升 0.42/下降 0.14、power 平滑 0.12；以 60fps 幀為基準換算 dt）
  function stepPulse(pulse, deltaSeconds, enhancedBeatResponse, paused) {
    var frames = Math.max(0, deltaSeconds * 60);
    if (paused) pulse.energy = 0;
    else pulse.energy *= Math.pow(0.16, deltaSeconds); // 約 0.55s 衰減至 37%
    pulse.onset = BM.resolveLatentOnsetPulse(pulse.energy, pulse.previousEnergy, pulse.onset);
    if (frames > 1) pulse.onset *= Math.pow(0.84, frames - 1);
    pulse.previousEnergy = pulse.energy;
    var target = BM.resolveLatentAudioSpeedTarget(
      Math.pow(pulse.energy, 0.55), pulse.onset, enhancedBeatResponse);
    var amount = target > pulse.smoothed ? 0.42 : 0.14;
    pulse.smoothed = pulse.smoothed + (target - pulse.smoothed) *
      (1 - Math.pow(1 - amount, Math.max(frames, 0.001)));
    pulse.power = pulse.power + ((paused ? 0 : pulse.energy) - pulse.power) *
      (1 - Math.pow(1 - 0.12, Math.max(frames, 0.001)));
    return pulse;
  }

  // ============================================================
  // common（通用）— 移植自 backgrounds/common/entry.tsx +
  // GeometricBackground.tsx/.css + FluidBackground.tsx
  // 層序：封面流體層（可選）→ 主題底色（opacity）→ 幾何圖形/粒子 → 暗角
  // ============================================================
  function blurByScaling(source, blurPx) {
    // FluidBackground.blurByScaling：無 ctx.filter 時以縮放近似高斯模糊
    var w = source.width, h = source.height;
    var smallest = w / Math.max(1, blurPx * 2.5);
    var sizes = [], sw = w, sh = h;
    while (sw / 2 >= smallest && sw > 2 && sh > 2) {
      sw = Math.ceil(sw / 2); sh = Math.ceil(sh / 2);
      sizes.push([sw, sh]);
    }
    var steps = sizes.concat(sizes.slice(0, -1).reverse(), [[w, h]]);
    var current = source;
    steps.forEach(function (step) {
      var next = document.createElement('canvas');
      next.width = step[0]; next.height = step[1];
      var ctx = next.getContext('2d');
      if (!ctx) return;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(current, 0, 0, step[0], step[1]);
      current = next;
    });
    return current;
  }

  function renderCommon(layer, settings, ctx, env) {
    var tuning = settings.common;
    var theme = ctx.theme;
    var stops = [];
    layer.style.backgroundColor = theme.backgroundColor;

    // 封面取色流體層：320px 寬 canvas 烘焙模糊封面＋overlay 漸層
    // （FluidBackground：blur 40px、scale 1.5、gradient opacity 0.4 overlay）
    if (tuning.useCoverColorBg && ctx.coverUrl) {
      var fluid = el('div', 'folia-bg-fluid', layer);
      var canvas = el('canvas', 'folia-bg-fluid-canvas', fluid);
      var rect = layer.getBoundingClientRect();
      var cw = 320;
      var ch = Math.max(1, Math.round(cw * (rect.height || 9) / (rect.width || 16)));
      canvas.width = cw; canvas.height = ch;
      stops.push(loadImage(ctx.coverUrl, false, function (img) {
        var c2d = canvas.getContext('2d');
        if (!c2d) return;
        if (!img) {
          c2d.fillStyle = BM.colorWithAlpha(theme.backgroundColor, 0.8);
          c2d.fillRect(0, 0, cw, ch);
          return;
        }
        var baked = document.createElement('canvas');
        baked.width = cw; baked.height = ch;
        var bctx = baked.getContext('2d');
        var scale = Math.max(cw / img.naturalWidth, ch / img.naturalHeight) * 1.5;
        var dw = img.naturalWidth * scale, dh = img.naturalHeight * scale;
        var blurPx = (40 * 1.5 * cw) / Math.max(1, rect.width);
        var filtered = typeof bctx.filter === 'string';
        if (filtered) bctx.filter = 'blur(' + blurPx + 'px)';
        bctx.imageSmoothingEnabled = true;
        bctx.imageSmoothingQuality = 'high';
        bctx.drawImage(img, (cw - dw) / 2, (ch - dh) / 2, dw, dh);
        var blurred = filtered ? baked : blurByScaling(baked, blurPx);
        c2d.drawImage(blurred, 0, 0, cw, ch);
        var diagonal = Math.hypot(cw, ch);
        var half = (cw * ch) / diagonal;
        var dx = (ch / diagonal) * half, dy = (cw / diagonal) * half;
        var gradient = c2d.createLinearGradient(cw / 2 - dx, ch / 2 - dy, cw / 2 + dx, ch / 2 + dy);
        gradient.addColorStop(0, theme.primaryColor);
        gradient.addColorStop(0.5, BM.colorWithAlpha(theme.primaryColor, 0));
        gradient.addColorStop(0.5, BM.colorWithAlpha(theme.secondaryColor, 0));
        gradient.addColorStop(1, theme.secondaryColor);
        c2d.globalCompositeOperation = 'overlay';
        c2d.globalAlpha = 0.4;
        c2d.fillStyle = gradient;
        c2d.fillRect(0, 0, cw, ch);
      }));
    }

    var base = el('div', 'folia-bg-common-base', layer);
    base.style.backgroundColor = theme.backgroundColor;
    base.style.opacity = tuning.useCoverColorBg ? String(tuning.opacity) : '1';

    var scene = el('div', 'folia-bg-geometric', layer);
    if (ctx.paused) scene.classList.add('geometric-paused');
    var faceEls = [];
    if (!tuning.disableGeometricBackground) {
      var layout = BM.geometricLayout(ctx.seed || ctx.coverUrl || 'default',
        env.budget.shapeCount, env.budget.maxParticles);
      layout.shapes.forEach(function (shape) {
        var drift = el('div', 'geometric-drift', scene);
        drift.style.left = shape.initialX + '%';
        drift.style.top = shape.initialY + '%';
        drift.style.width = shape.size + 'px';
        drift.style.height = shape.size + 'px';
        drift.style.animationDuration = shape.duration + 's';
        drift.style.animationDelay = shape.delay + 's';
        drift.style.setProperty('--geometric-dir', shape.reverse ? '-1' : '1');
        drift.style.setProperty('--geometric-rotate', shape.initialRotation + 'deg');
        var face = el('div', 'geometric-face', drift);
        var stroke = (shape.type === 'circle' || shape.type === 'square') && !shape.filled;
        face.style.border = stroke ? '1px solid ' + theme.secondaryColor : 'none';
        face.style.backgroundColor = stroke ? 'transparent' : theme.secondaryColor;
        face.style.borderRadius = shape.type === 'circle' ? '50%' : '0%';
        face.style.opacity = String(shape.opacity);
        if (shape.type === 'triangle') face.style.clipPath = 'polygon(50% 0%, 0% 100%, 100% 100%)';
        if (shape.type === 'cross') {
          face.style.clipPath = 'polygon(20% 0%, 0% 20%, 30% 50%, 0% 80%, 20% 100%, 50% 70%, 80% 100%, 100% 80%, 70% 50%, 100% 20%, 80% 0%, 50% 30%)';
        }
        faceEls.push(face);
      });
      layout.particles.forEach(function (particle) {
        var dot = el('div', 'geometric-rise', scene);
        dot.style.backgroundColor = theme.accentColor;
        dot.style.width = particle.size + 'px';
        dot.style.height = particle.size + 'px';
        dot.style.left = particle.left + '%';
        dot.style.top = particle.top + '%';
        dot.style.animationDuration = particle.duration + 's';
        dot.style.animationDelay = particle.delay + 's';
        dot.style.setProperty('--geometric-peak', String(particle.opacity));
      });
    }
    if (!tuning.disableVignette) {
      var vignette = el('div', 'folia-bg-vignette', scene);
      vignette.style.background = 'radial-gradient(circle, transparent 40%, rgba(0,0,0,0.6) 100%)';
    }

    // 圖形縮放：原版以頻段 spring 映射 [10,200]->[0.95,1.45]；
    // 本專案以 onset 脈衝代替，封頂 1.25（光敏/暈動安全），平滑跟隨。
    var stopLoop = function () {};
    if (!env.reducedMotion && faceEls.length) {
      var currentScale = 0.95;
      stopLoop = startLoop(30, function (now, delta) {
        stepPulse(env.pulse, delta || 1 / 30, true, env.getContext().paused);
        var target = 0.95 + env.pulse.smoothed * 0.3;
        currentScale += (target - currentScale) * 0.08;
        scene.style.setProperty('--geometric-scale', currentScale.toFixed(4));
      });
    } else {
      scene.style.setProperty('--geometric-scale', '1');
      scene.classList.add('geometric-paused');
    }
    return function () {
      stopLoop();
      stops.forEach(function (stop) { stop(); });
      layer.style.backgroundColor = '';
    };
  }

  // ============================================================
  // monet（莫奈）— 移植自 backgrounds/monet/MonetBackgroundLayer.tsx +
  // visualizer/monet/monetBackgroundPaint.ts（烘焙改主執行緒封頂解析度）
  // ============================================================
  function paintMonet(canvas, img, theme, tuning) {
    var width = canvas.width, height = canvas.height;
    var context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) return false;
    context.fillStyle = theme.backgroundColor;
    context.fillRect(0, 0, width, height);
    context.save();
    if (tuning.backgroundBlurPx > 0 && typeof context.filter === 'string') {
      // 原版烘焙尺寸 1920 寬時 blurPx 直接套用；封頂解析度等比縮放
      context.filter = 'blur(' + (tuning.backgroundBlurPx * width / 1920) + 'px)';
    }
    var scale = Math.max(width / img.naturalWidth, height / img.naturalHeight);
    var dw = img.naturalWidth * scale, dh = img.naturalHeight * scale;
    context.drawImage(img, (width - dw) / 2, (height - dh) / 2, dw, dh);
    context.restore();

    // 色彩處理：灰階→飽和→洗色（monetBackgroundPaint.applyBackgroundPostProcessing）
    var grayscale = clamp(tuning.backgroundGrayscale, 0, 1);
    var saturation = clamp(tuning.backgroundSaturation, 0, 2);
    var wash = clamp(tuning.backgroundWash, 0, 1);
    if (grayscale > 0 || Math.abs(saturation - 1) >= 0.001 || wash > 0) {
      var imageData;
      try { imageData = context.getImageData(0, 0, width, height); }
      catch (e) { return false; } // 跨域污染：呼叫端退化 CSS 處理
      var data = imageData.data;
      var background = BM.parseColorChannels(theme.backgroundColor) || { r: 10, g: 10, b: 12 };
      var accent = BM.parseColorChannels(theme.accentColor) || background;
      var primary = BM.parseColorChannels(theme.primaryColor) || { r: 245, g: 245, b: 245 };
      var customWash = BM.parseColorChannels(tuning.backgroundWashCustomColor) || accent;
      var washAccent = tuning.backgroundWashColorMode === 'custom' ? customWash : accent;
      var mix = function (from, to, amount) { return from + (to - from) * amount; };
      for (var i = 0; i < data.length; i += 4) {
        if (data[i + 3] === 0) continue;
        var r = data[i], g = data[i + 1], b = data[i + 2];
        var luminance = BM.luminanceOf(r, g, b);
        if (grayscale > 0) {
          r = mix(r, luminance, grayscale);
          g = mix(g, luminance, grayscale);
          b = mix(b, luminance, grayscale);
        }
        if (Math.abs(saturation - 1) >= 0.001) {
          var satLum = BM.luminanceOf(r, g, b);
          r = satLum + (r - satLum) * saturation;
          g = satLum + (g - satLum) * saturation;
          b = satLum + (b - satLum) * saturation;
        }
        if (wash > 0) {
          var washColor = BM.resolveWashColor(clamp(luminance / 255, 0, 1), background, washAccent, primary);
          r = mix(r, washColor.r, wash);
          g = mix(g, washColor.g, wash);
          b = mix(b, washColor.b, wash);
        }
        data[i] = Math.round(clamp(r, 0, 255));
        data[i + 1] = Math.round(clamp(g, 0, 255));
        data[i + 2] = Math.round(clamp(b, 0, 255));
      }
      context.putImageData(imageData, 0, 0);
    }

    // 覆蓋漸層＋左光暈＋右帷幕＋豎紋（paintMonetOverlay）
    var overlay = clamp(tuning.backgroundOverlayOpacity, 0, 1);
    var gradient = context.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, BM.colorWithAlpha(theme.accentColor, 0.08 + overlay * 0.62));
    gradient.addColorStop(0.44, BM.colorWithAlpha(theme.backgroundColor, 0.16 + overlay * 0.58));
    gradient.addColorStop(1, BM.colorWithAlpha(theme.primaryColor, 0.06 + overlay * 0.36));
    context.fillStyle = gradient;
    context.fillRect(0, 0, width, height);
    var bloom = context.createRadialGradient(
      width * 0.18, height * 0.34, 0, width * 0.18, height * 0.34, width * 0.55);
    bloom.addColorStop(0, BM.colorWithAlpha(theme.accentColor, overlay * 0.42));
    bloom.addColorStop(1, BM.colorWithAlpha(theme.backgroundColor, 0));
    context.fillStyle = bloom;
    context.fillRect(0, 0, width, height);
    var veil = context.createLinearGradient(width * 0.45, 0, width, 0);
    veil.addColorStop(0, BM.colorWithAlpha(theme.backgroundColor, 0));
    veil.addColorStop(1, BM.colorWithAlpha(theme.backgroundColor, 0.18 + overlay * 0.38));
    context.fillStyle = veil;
    context.fillRect(0, 0, width, height);
    if (tuning.backgroundStreaksEnabled !== false) {
      context.fillStyle = BM.colorWithAlpha(theme.backgroundColor, 0.1 + overlay * 0.08);
      for (var s = 0; s < 18; s++) {
        context.fillRect((s * 127) % width, ((s * 211) % height) - 40, 1, height * 0.28);
      }
    }
    return true;
  }

  function renderMonet(layer, settings, ctx, env) {
    var tuning = settings.monet;
    var theme = ctx.theme;
    var stops = [];
    var sourceUrl = BM.resolveSourceUrl(ctx.coverUrl, settings.customImage, tuning.backgroundSource);
    var fallbackGradient = 'linear-gradient(135deg, ' +
      BM.colorWithAlpha(theme.accentColor, 0.22) + ', ' +
      BM.colorWithAlpha(theme.backgroundColor, 0.96) + ' 50%, ' +
      BM.colorWithAlpha(theme.primaryColor, 0.18) + ')';
    var readabilityGradient = 'linear-gradient(90deg, ' +
      BM.colorWithAlpha(theme.backgroundColor, 0.18) + ' 0%, ' +
      BM.colorWithAlpha(theme.backgroundColor, 0.32) + ' 34%, ' +
      BM.colorWithAlpha(theme.backgroundColor, 0.66) + ' 70%, ' +
      BM.colorWithAlpha(theme.backgroundColor, 0.82) + ' 100%)';

    var driftWrap = el('div', 'folia-bg-monet-drift', layer);
    var pictureHost = driftWrap;
    if (tuning.backgroundLayout === 'half-pane-gradient') {
      layer.style.backgroundColor = theme.backgroundColor;
      layer.style.backgroundImage = fallbackGradient;
      var pane = el('div', 'folia-bg-monet-pane', layer);
      var mask = 'linear-gradient(90deg, rgba(0,0,0,1) 0%, rgba(0,0,0,0.94) 48%, rgba(0,0,0,0.46) 74%, rgba(0,0,0,0) 100%)';
      pane.style.webkitMaskImage = mask;
      pane.style.maskImage = mask;
      pane.appendChild(driftWrap);
      pictureHost = driftWrap;
      var wash = el('div', 'folia-bg-monet-wash', layer);
      wash.style.background = 'linear-gradient(90deg, ' +
        BM.colorWithAlpha(theme.backgroundColor, 0.14) + ' 0%, ' +
        BM.colorWithAlpha(theme.backgroundColor, 0.28) + ' 28%, ' +
        BM.colorWithAlpha(theme.backgroundColor, 0.62) + ' 64%, ' +
        BM.colorWithAlpha(theme.backgroundColor, 0.86) + ' 100%)';
      var glow = el('div', 'folia-bg-monet-wash', layer);
      glow.style.backgroundImage = 'radial-gradient(circle at 18% 34%, ' +
        BM.colorWithAlpha(theme.accentColor, 0.18) + ', transparent 36%)';
    }

    var canvas = el('canvas', 'folia-bg-monet-canvas', pictureHost);
    canvas.width = env.budget.bakeWidth;
    canvas.height = env.budget.bakeHeight;
    if (tuning.backgroundLayout === 'half-pane-gradient') {
      var baseOpacity = ctx.isDaylight ? 0.7 : 0.3;
      canvas.style.opacity = String(baseOpacity + clamp(tuning.backgroundOverlayOpacity, 0, 1) * 0.16);
      canvas.style.objectPosition = clamp(50 + tuning.backgroundHalfPaneOffsetX, 10, 90) + '% center';
    }
    var readability = el('div', 'folia-bg-monet-wash', layer);
    readability.style.background = readabilityGradient;

    if (!sourceUrl) {
      canvas.style.backgroundImage = fallbackGradient;
    } else {
      // 先以原圖＋漸層墊底（原版 pipeline 未完成時的 resolvedBackgroundImage）
      canvas.style.backgroundColor = theme.backgroundColor;
      canvas.style.backgroundImage = 'linear-gradient(135deg, ' +
        BM.colorWithAlpha(theme.accentColor, 0.2) + ', ' +
        BM.colorWithAlpha(theme.backgroundColor, 0.78) + '), url("' +
        String(sourceUrl).replace(/"/g, '%22') + '")';
      canvas.style.backgroundSize = 'cover';
      canvas.style.backgroundPosition = 'center';
      stops.push(loadImage(sourceUrl, true, function (img) {
        if (!img) return; // 墊底圖仍在
        if (paintMonet(canvas, img, theme, tuning)) {
          canvas.style.backgroundImage = '';
        } else {
          // 跨域無法讀像素：退化為 CSS filter 近似（模糊/飽和/灰階）
          canvas.style.filter = 'blur(' + tuning.backgroundBlurPx + 'px) saturate(' +
            tuning.backgroundSaturation + ') grayscale(' + tuning.backgroundGrayscale + ')';
          canvas.style.transform = 'scale(1.1)';
        }
      }));
    }

    // 漂移：WAAPI 播放噪聲軌道（monetBackgroundDrift），reduced-motion 不啟動
    var animation = null;
    if (tuning.backgroundDriftEnabled && !env.reducedMotion &&
        tuning.backgroundDriftStrength > 0 && driftWrap.animate) {
      var track = BM.buildMonetDriftTrack(tuning.backgroundDriftStrength);
      driftWrap.style.willChange = 'transform';
      animation = driftWrap.animate(track.keyframes, {
        duration: track.durationMs, iterations: Infinity, easing: 'linear'
      });
    }
    return function () {
      if (animation) animation.cancel();
      stops.forEach(function (stop) { stop(); });
      layer.style.backgroundColor = '';
      layer.style.backgroundImage = '';
    };
  }

  // ============================================================
  // nomand（漫遊）— 移植自 backgrounds/nomand/NomandBackgroundLayer.tsx
  // 原版五種效果由 @paper-design/shaders 提供、ascii 為 livingAscii；
  // 本專案以原生 WebGL/Canvas 依相同參數、配色與固定形狀參數重現。
  // ============================================================
  var NOMAND_FS_HEAD = [
    'precision highp float;',
    'varying vec2 v_uv;',
    'uniform sampler2D u_image;',
    'uniform vec2 u_resolution;',
    'uniform float u_image_aspect;',
    'uniform float u_scale;',
    'uniform vec3 u_color_back;',
    'uniform vec3 u_color_front;',
    'uniform vec3 u_color_highlight;',
    'uniform vec3 u_color_shadow;',
    'uniform float u_inverted;',
    'uniform float u_original;',
    'vec2 coverUv(vec2 uv) {',
    '  float screenAspect = u_resolution.x / u_resolution.y;',
    '  vec2 scale = vec2(1.0);',
    '  if (screenAspect > u_image_aspect) scale.y = u_image_aspect / screenAspect;',
    '  else scale.x = screenAspect / u_image_aspect;',
    '  return (uv - 0.5) * scale / u_scale + 0.5;',
    '}',
    'vec3 sampleImage(vec2 uv) {',
    '  vec2 p = coverUv(uv);',
    '  if (p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0) return u_color_back;',
    '  return texture2D(u_image, vec2(p.x, 1.0 - p.y)).rgb;',
    '}',
    'float luminance(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }',
    'float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
    'float noise(vec2 p) {',
    '  vec2 i = floor(p), f = fract(p);',
    '  vec2 u = f * f * (3.0 - 2.0 * f);',
    '  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x),',
    '             mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);',
    '}',
    'float fbm(vec2 p) {',
    '  float v = 0.0, a = 0.5;',
    '  for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }',
    '  return v;',
    '}',
    'float bayer2(vec2 p) {',
    '  vec2 i = mod(floor(p), 2.0);',
    '  return (i.x + i.y * 2.0 - mod(i.x + i.y, 2.0) * 2.0) / 4.0;',
    '}',
    'float bayer(vec2 p, float size) {',
    '  if (size < 3.0) return bayer2(p);',
    '  if (size < 6.0) return (bayer2(p) * 4.0 + bayer2(p / 2.0)) / 16.0;',
    '  return (bayer2(p) * 16.0 + bayer2(p / 2.0) * 4.0 + bayer2(p / 4.0)) / 64.0;',
    '}'
  ].join('\n');

  var NOMAND_SHADERS = {
    'dithering': NOMAND_FS_HEAD + [
      'uniform float u_size; uniform float u_steps; uniform float u_bayer_size;',
      'void main() {',
      '  vec2 px = floor(gl_FragCoord.xy / u_size);',
      '  vec2 cellUv = (px + 0.5) * u_size / u_resolution;',
      '  vec3 img = sampleImage(cellUv);',
      '  float d = bayer(px, u_bayer_size) - 0.5;',
      '  vec3 color;',
      '  if (u_original > 0.5) {',
      '    vec3 q = floor(clamp(img + d / u_steps, 0.0, 1.0) * u_steps) / max(u_steps - 1.0, 1.0);',
      '    color = clamp(q, 0.0, 1.0);',
      '  } else {',
      '    float lum = luminance(img);',
      '    if (u_inverted > 0.5) lum = 1.0 - lum;',
      '    float q = floor(clamp(lum + d / u_steps, 0.0, 1.0) * u_steps) / max(u_steps - 1.0, 1.0);',
      '    q = clamp(q, 0.0, 1.0);',
      '    color = q > 0.98 ? u_color_highlight : mix(u_color_back, u_color_front, q);',
      '  }',
      '  gl_FragColor = vec4(color, 1.0);',
      '}'
    ].join('\n'),
    'fluted-glass': NOMAND_FS_HEAD + [
      'uniform float u_flute_size; uniform float u_distortion; uniform float u_blur;',
      'void main() {',
      '  float flutes = mix(120.0, 24.0, u_flute_size);',
      '  float phase = fract(v_uv.x * flutes);',
      '  float bend = (phase - 0.5) * u_distortion * 0.06;',
      '  vec2 uv = v_uv + vec2(bend, 0.0);',
      '  vec3 color = vec3(0.0);',
      '  float blur = u_blur * 0.05;',
      '  for (int i = -2; i <= 2; i++) {',
      '    color += sampleImage(uv + vec2(float(i) * blur, 0.0)) * (i == 0 ? 0.36 : 0.16);',
      '  }',
      '  float edge = smoothstep(0.0, 0.08, phase) * smoothstep(1.0, 0.92, phase);',
      '  color = mix(u_color_shadow, color, 0.75 + 0.25 * edge);', // shadows 0.25
      '  color += u_color_highlight * pow(1.0 - abs(phase - 0.5) * 2.0, 6.0) * 0.1;', // highlights 0.1
      '  color = mix(color, u_color_back, (1.0 - edge) * 0.25);', // edges 0.25
      '  gl_FragColor = vec4(color, 1.0);',
      '}'
    ].join('\n'),
    'paper-texture': NOMAND_FS_HEAD + [
      // 固定形狀參數 NOMAND_PAPER_TEXTURE_SHAPE：fiberSize .2 crumples .35',
      // crumpleSize .35 folds .65 foldCount 5 drops .2 seed 5.8',
      'uniform float u_contrast; uniform float u_roughness; uniform float u_fiber;',
      'void main() {',
      '  vec2 p = v_uv * vec2(u_resolution.x / u_resolution.y, 1.0);',
      '  float crumple = fbm(p * 2.85 + 5.8);',
      '  float fold = abs(sin((p.x * 0.8 + p.y * 0.6) * 15.7 + crumple * 3.0));',
      '  vec2 normal = vec2(fbm(p * 6.0 + 11.0), fbm(p * 6.0 + 23.0)) - 0.5;',
      '  normal *= 0.65 * 2.0 + 0.35 * 1.5 + u_roughness * 0.75;',
      '  vec3 img = sampleImage(v_uv + normal * 0.02);',
      '  float fiber = noise(vec2(p.x * 220.0, p.y * 18.0)) * u_fiber;',
      '  float grain = (fbm(p * 90.0) - 0.5) * (0.25 + u_roughness * 0.5) + fiber * 0.35;',
      '  vec3 paper = mix(u_color_back, u_color_front, clamp(luminance(img) + grain, 0.0, 1.0));',
      '  vec3 color = mix(img, paper, 0.35 + u_contrast * 0.45);',
      '  color *= 0.82 + fold * 0.18 + crumple * 0.12;',
      '  color = mix(color, color * (0.7 + u_contrast * 0.6), 0.5);',
      '  gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);',
      '}'
    ].join('\n'),
    'halftone-dots': NOMAND_FS_HEAD + [
      'uniform float u_dot_size; uniform float u_radius; uniform float u_contrast;',
      'void main() {',
      '  float cells = mix(160.0, 48.0, u_dot_size);',
      '  vec2 grid = vec2(cells * u_resolution.x / u_resolution.y, cells);',
      '  vec2 p = v_uv * grid;',
      '  // hex grid（原版 grid="hex"）',
      '  p.x += mod(floor(p.y), 2.0) * 0.5;',
      '  vec2 cell = floor(p);',
      '  vec2 center = cell + 0.5;',
      '  center.x -= mod(cell.y, 2.0) * 0.5;',
      '  vec2 cellUv = center / grid;',
      '  vec3 img = sampleImage(cellUv);',
      '  float lum = luminance(img);',
      '  if (u_inverted > 0.5) lum = 1.0 - lum;',
      '  lum = clamp((lum - 0.5) * (0.6 + u_contrast * 1.4) + 0.5, 0.0, 1.0);',
      '  float radius = lum * 0.5 * u_radius;',
      '  float dist = length(p - (cell + 0.5));',
      '  float dotMask = 1.0 - smoothstep(max(radius - 0.18, 0.0), radius + 0.001, dist);', // gooey 柔邊
      '  vec3 front = u_original > 0.5 ? img : u_color_front;',
      '  vec3 color = mix(u_color_back, front, dotMask);',
      '  float grain = (hash(floor(gl_FragCoord.xy / 2.0)) - 0.5) * 0.06;', // grainOverlay
      '  gl_FragColor = vec4(clamp(color + grain, 0.0, 1.0), 1.0);',
      '}'
    ].join('\n'),
    'lens-distortion': NOMAND_FS_HEAD + [
      // 固定形狀 NOMAND_LENS_SHAPE：perspective .4 count 20 focusCenter .55',
      // focusEdges .8 swirl .08 lensCircle .1',
      'uniform float u_spread; uniform float u_bulge; uniform float u_dispersion;',
      'vec2 lensWarp(vec2 uv, float bulge) {',
      '  vec2 c = uv - 0.5;',
      '  c.x *= u_resolution.x / u_resolution.y;',
      '  float r = length(c) * 2.0;',
      '  float warped = bulge > 0.001',
      '    ? tan(r * bulge * 1.4) / tan(bulge * 1.4)',
      '    : r * (1.0 + bulge * 0.35 * r * r);',
      '  float angle = atan(c.y, c.x) + 0.08 * (1.0 - min(r, 1.0));', // swirl
      '  vec2 outC = vec2(cos(angle), sin(angle)) * warped * 0.5;',
      '  outC.x /= u_resolution.x / u_resolution.y;',
      '  return outC + 0.5;',
      '}',
      'void main() {',
      '  vec2 uv = lensWarp(v_uv, u_bulge);',
      '  float reach = 0.7 * pow(u_spread, 1.3 + 2.7 * u_spread);',
      '  vec2 dir = normalize(v_uv - 0.5 + vec2(0.0001));',
      '  float edgeFade = mix(1.0, 0.2, smoothstep(0.55, 1.0, length(v_uv - 0.5) * 2.0));',
      '  vec2 shift = dir * reach * u_dispersion * 0.03 * edgeFade;',
      '  vec3 color = vec3(',
      '    sampleImage(uv + shift).r,',
      '    sampleImage(uv).g,',
      '    sampleImage(uv - shift).b);',
      '  float rings = sin(length(v_uv - 0.5) * 20.0 * 6.283) * 0.015;', // count 20
      '  gl_FragColor = vec4(clamp(color + rings, 0.0, 1.0), 1.0);',
      '}'
    ].join('\n')
  };

  function nomandUniforms(tuning, theme, isDaylight, size, imageAspect) {
    var uniforms = {
      u_resolution: [size.width, size.height],
      u_image_aspect: imageAspect || 1,
      u_scale: 1,
      u_color_back: channels(theme.backgroundColor),
      u_color_front: channels(theme.accentColor),
      u_color_highlight: channels(theme.primaryColor),
      u_color_shadow: channels(theme.secondaryColor),
      u_inverted: 0, u_original: 0
    };
    switch (tuning.effect) {
      case 'fluted-glass':
        uniforms.u_flute_size = tuning.flutedGlassSize;
        uniforms.u_distortion = tuning.flutedGlassDistortion;
        uniforms.u_blur = tuning.flutedGlassBlur;
        break;
      case 'paper-texture':
        uniforms.u_contrast = tuning.paperTextureContrast;
        uniforms.u_roughness = tuning.paperTextureRoughness;
        uniforms.u_fiber = tuning.paperTextureFiber;
        uniforms.u_scale = BM.getPaperTextureOverscan(tuning.paperTextureRoughness, tuning.paperTextureFiber);
        break;
      case 'halftone-dots':
        uniforms.u_dot_size = tuning.halftoneDotsSize;
        uniforms.u_radius = tuning.halftoneDotsRadius;
        uniforms.u_contrast = tuning.halftoneDotsContrast;
        uniforms.u_original = tuning.halftoneDotsOriginalColors ? 1 : 0;
        uniforms.u_inverted = BM.resolveHalftoneInversion(
          tuning.halftoneDotsInverted, tuning.halftoneDotsOriginalColors, isDaylight) ? 1 : 0;
        break;
      case 'lens-distortion':
        uniforms.u_spread = tuning.lensDistortionSpread;
        uniforms.u_bulge = tuning.lensDistortionBulge;
        uniforms.u_dispersion = tuning.lensDistortionDispersion;
        uniforms.u_scale = BM.getLensDistortionOverscan(tuning.lensDistortionBulge, tuning.lensDistortionSpread);
        break;
      default:
        uniforms.u_size = Math.max(1, tuning.size * (size.width / Math.max(1, size.cssWidth)));
        uniforms.u_steps = Math.max(2, Math.round(tuning.colorSteps));
        uniforms.u_bayer_size = tuning.ditheringType === '2x2' ? 2 : tuning.ditheringType === '4x4' ? 4 : 8;
        uniforms.u_original = tuning.originalColors ? 1 : 0;
        uniforms.u_inverted = BM.resolveDaylightInversion(
          tuning.inverted, tuning.originalColors, isDaylight) ? 1 : 0;
    }
    return uniforms;
  }

  function renderNomandAscii(layer, settings, ctx, env, sourceUrl) {
    // 字符畫：原版 livingAscii（MIT）以 WebGL glyph atlas 搖曳線條字；
    // 本專案以 Canvas2D 亮度字符重現（glyph 5×7、scale、30fps、12s 迴圈）。
    var tuning = settings.nomand;
    var theme = ctx.theme;
    var canvas = el('canvas', 'folia-bg-nomand-canvas', layer);
    var stops = [];
    var imageData = null, imgAspect = 1;
    var phase = 0;
    var inverted = BM.resolveDaylightInversion(tuning.asciiInverted, tuning.asciiOriginalColors, ctx.isDaylight);
    var ramp = ' .:-=+*#%@';

    function draw() {
      var rect = layer.getBoundingClientRect();
      var cellW = Math.max(4, tuning.asciiScale * 5);
      var cellH = Math.max(6, tuning.asciiScale * 7);
      var cols = Math.min(240, Math.max(8, Math.floor(rect.width / cellW)));
      var rows = Math.min(160, Math.max(8, Math.floor(rect.height / cellH)));
      if (canvas.width !== Math.round(rect.width) || canvas.height !== Math.round(rect.height)) {
        canvas.width = Math.round(rect.width);
        canvas.height = Math.round(rect.height);
      }
      var c2d = canvas.getContext('2d');
      if (!c2d) return;
      c2d.fillStyle = theme.backgroundColor;
      c2d.fillRect(0, 0, canvas.width, canvas.height);
      if (!imageData) return;
      c2d.font = Math.round(cellH) + 'px monospace';
      c2d.textBaseline = 'top';
      var motion = env.reducedMotion ? 0 : tuning.asciiMotion;
      for (var y = 0; y < rows; y++) {
        for (var x = 0; x < cols; x++) {
          // cover-fit 取樣
          var u = (x + 0.5) / cols, v = (y + 0.5) / rows;
          var screenAspect = rect.width / Math.max(1, rect.height);
          var su = u, sv = v;
          if (screenAspect > imgAspect) sv = 0.5 + (v - 0.5) * imgAspect / screenAspect;
          else su = 0.5 + (u - 0.5) * screenAspect / imgAspect;
          var px = clamp(Math.floor(su * imageData.width), 0, imageData.width - 1);
          var py = clamp(Math.floor(sv * imageData.height), 0, imageData.height - 1);
          var idx = (py * imageData.width + px) * 4;
          var r = imageData.data[idx], g = imageData.data[idx + 1], b = imageData.data[idx + 2];
          var lum = BM.luminanceOf(r, g, b) / 255;
          if (inverted) lum = 1 - lum;
          var sway = motion > 0
            ? Math.sin(phase * Math.PI * 2 + (x + y) * 0.35) * motion * 0.18 : 0;
          var level = clamp(lum + sway, 0, 1);
          var ch = ramp[Math.min(ramp.length - 1, Math.floor(level * ramp.length))];
          if (ch === ' ') continue;
          c2d.fillStyle = tuning.asciiOriginalColors
            ? 'rgb(' + r + ',' + g + ',' + b + ')'
            : (level > 0.82 ? theme.primaryColor : theme.accentColor);
          c2d.fillText(ch, x * cellW, y * cellH);
        }
      }
    }

    stops.push(loadImage(sourceUrl, true, function (img) {
      if (!img) { draw(); return; }
      imgAspect = img.naturalWidth / Math.max(1, img.naturalHeight);
      var sample = document.createElement('canvas');
      sample.width = 240; sample.height = 240;
      var sctx = sample.getContext('2d', { willReadFrequently: true });
      sctx.drawImage(img, 0, 0, 240, 240);
      try { imageData = sctx.getImageData(0, 0, 240, 240); }
      catch (e) { imageData = null; }
      draw();
    }));
    draw();
    var stopLoop = function () {};
    if (!env.reducedMotion && tuning.asciiMotion > 0) {
      stopLoop = startLoop(30, function (now, delta) {
        if (env.getContext().paused) return;
        phase = (phase + (delta || 0) / 12) % 1; // LOOP_SECONDS 12
        draw();
      });
    }
    return function () {
      stopLoop();
      stops.forEach(function (stop) { stop(); });
    };
  }

  function renderNomand(layer, settings, ctx, env) {
    var tuning = settings.nomand;
    var theme = ctx.theme;
    layer.style.backgroundColor = theme.backgroundColor;
    var sourceUrl = BM.resolveSourceUrl(ctx.coverUrl, settings.customImage, tuning.imageSource);
    var stops = [];
    var teardownInner = null;
    if (!sourceUrl) {
      return function () { layer.style.backgroundColor = ''; };
    }
    if (tuning.effect === 'ascii') {
      teardownInner = renderNomandAscii(layer, settings, ctx, env, sourceUrl);
    } else {
      var canvas = el('canvas', 'folia-bg-nomand-canvas', layer);
      var gl = canvas.getContext('webgl', { alpha: false, depth: false, antialias: false });
      if (!gl) {
        // 無 WebGL 退化：原圖 cover＋覆蓋層
        canvas.style.backgroundImage = 'url("' + String(sourceUrl).replace(/"/g, '%22') + '")';
        canvas.style.backgroundSize = 'cover';
        canvas.style.backgroundPosition = 'center';
      } else {
        var program = compileProgram(gl, FULLSCREEN_VS, NOMAND_SHADERS[tuning.effect]);
        var texture = gl.createTexture();
        var draw = function (img) {
          if (!program) return;
          var size = cappedSize(layer, env.budget);
          canvas.width = size.width; canvas.height = size.height;
          gl.viewport(0, 0, size.width, size.height);
          gl.useProgram(program);
          fullscreenQuad(gl, program);
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, texture);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          if (img) {
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
          }
          var loc = gl.getUniformLocation(program, 'u_image');
          if (loc) gl.uniform1i(loc, 0);
          setUniforms(gl, program, nomandUniforms(
            tuning, theme, ctx.isDaylight, size,
            img ? img.naturalWidth / Math.max(1, img.naturalHeight) : 1));
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        };
        stops.push(loadImage(sourceUrl, true, function (img) {
          if (img) { draw(img); return; }
          // 跨域載入失敗退化：CSS 原圖（無效果）＋覆蓋層，不留空白
          canvas.style.backgroundImage = 'url("' + String(sourceUrl).replace(/"/g, '%22') + '")';
          canvas.style.backgroundSize = 'cover';
          canvas.style.backgroundPosition = 'center';
        }));
        teardownInner = function () {
          gl.deleteTexture(texture);
          if (program) gl.deleteProgram(program);
          var lose = gl.getExtension('WEBGL_lose_context');
          if (lose) lose.loseContext();
        };
      }
    }
    if (tuning.overlayEnabled && tuning.overlayOpacity > 0) {
      var overlay = el('div', 'folia-bg-overlay', layer);
      overlay.style.backgroundColor = theme.backgroundColor;
      overlay.style.opacity = String(tuning.overlayOpacity);
    }
    return function () {
      if (teardownInner) teardownInner();
      stops.forEach(function (stop) { stop(); });
      layer.style.backgroundColor = '';
    };
  }

  // ============================================================
  // latent（隱現）— 移植自 backgrounds/latent/LatentBackground.tsx
  // 原版 MeshGradient＋Dithering 兩張 Paper shader 疊層（soft-light）；
  // 本專案單一 WebGL pass 重現：流體網格六色＋warp 像素抖動層。
  // 速度/扭曲/飽和公式照原版，音訊輸入改歌詞 onset 脈衝（見檔頭）。
  // ============================================================
  var LATENT_FS = [
    'precision highp float;',
    'varying vec2 v_uv;',
    'uniform vec2 u_resolution;',
    'uniform float u_mesh_time;',
    'uniform float u_dither_time;',
    'uniform vec3 u_mesh_colors[6];',
    'uniform vec3 u_dither_back;',
    'uniform vec3 u_dither_front;',
    'uniform float u_distortion;',
    'uniform float u_swirl;',
    'uniform float u_dither_size;',
    'uniform float u_dither_opacity;',
    'uniform float u_show_mesh;',
    'uniform float u_show_dither;',
    'float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
    'float noise(vec2 p) {',
    '  vec2 i = floor(p), f = fract(p);',
    '  vec2 u = f * f * (3.0 - 2.0 * f);',
    '  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x),',
    '             mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);',
    '}',
    'float fbm(vec2 p) {',
    '  float v = 0.0, a = 0.5;',
    '  for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }',
    '  return v;',
    '}',
    'float bayer2(vec2 p) {',
    '  vec2 i = mod(floor(p), 2.0);',
    '  return (i.x + i.y * 2.0 - mod(i.x + i.y, 2.0) * 2.0) / 4.0;',
    '}',
    'float bayer4(vec2 p) { return (bayer2(p) * 4.0 + bayer2(p / 2.0)) / 16.0; }',
    'vec3 meshGradient(vec2 uv, float time) {',
    '  vec2 p = uv;',
    '  p.x *= u_resolution.x / u_resolution.y;',
    '  float warp = fbm(p * 1.6 + time * 0.12) - 0.5;',
    '  float warp2 = fbm(p * 1.3 - time * 0.09 + 7.0) - 0.5;',
    '  vec2 q = p + vec2(warp, warp2) * u_distortion;',
    '  float angle = u_swirl * 1.6 * (fbm(p * 0.9 + time * 0.05) - 0.5);',
    '  mat2 rot = mat2(cos(angle), -sin(angle), sin(angle), cos(angle));',
    '  q = rot * (q - vec2(0.5 * u_resolution.x / u_resolution.y, 0.5))',
    '    + vec2(0.5 * u_resolution.x / u_resolution.y, 0.5);',
    '  vec3 color = u_mesh_colors[4];',
    '  for (int i = 0; i < 6; i++) {',
    '    float fi = float(i);',
    '    vec2 center = vec2(',
    '      (0.5 + 0.42 * sin(time * 0.21 + fi * 2.39)) * u_resolution.x / u_resolution.y,',
    '      0.5 + 0.42 * cos(time * 0.17 + fi * 1.71));',
    '    float d = length(q - center);',
    '    float weight = 1.0 - smoothstep(0.05, 0.95, d);',
    '    color = mix(color, u_mesh_colors[i], weight * 0.72);',
    '  }',
    '  return color;',
    '}',
    'void main() {',
    '  vec3 color = u_dither_back;',
    '  if (u_show_mesh > 0.5) color = meshGradient(v_uv, u_mesh_time);',
    '  if (u_show_dither > 0.5) {',
    '    vec2 px = floor(gl_FragCoord.xy / max(u_dither_size, 0.5));',
    '    vec2 cellUv = (px + 0.5) * u_dither_size / u_resolution;',
    '    // shape="warp"：同心波紋場隨時間外擴',
    '    vec2 c = cellUv - 0.5;',
    '    c.x *= u_resolution.x / u_resolution.y;',
    '    float field = 0.5 + 0.5 * sin(length(c) * 9.0 - u_dither_time * 1.4',
    '      + fbm(cellUv * 3.0 + u_dither_time * 0.08) * 3.2);',
    '    float threshold = bayer4(px);', // type="4x4"',
    '    float mask = step(threshold, field);',
    '    vec3 ditherColor = mix(u_dither_back, u_dither_front, mask);',
    '    if (u_show_mesh > 0.5) {',
    '      // soft-light 疊合（原版 mixBlendMode soft-light、opacity 抖動層）',
    '      vec3 soft = mix(',
    '        color - (1.0 - 2.0 * ditherColor) * color * (1.0 - color),',
    '        color + (2.0 * ditherColor - 1.0) * (sqrt(color) - color),',
    '        step(0.5, ditherColor));',
    '      color = mix(color, soft, u_dither_opacity);',
    '    } else {',
    '      color = ditherColor;',
    '    }',
    '  }',
    '  float grain = (hash(floor(gl_FragCoord.xy)) - 0.5) * 0.01;', // grainOverlay 0.01
    '  gl_FragColor = vec4(clamp(color + grain, 0.0, 1.0), 1.0);',
    '}'
  ].join('\n');

  function renderLatent(layer, settings, ctx, env) {
    var tuning = settings.latent;
    var theme = ctx.theme;
    layer.style.backgroundColor = theme.backgroundColor;
    var canvas = el('canvas', 'folia-bg-latent-canvas', layer);
    var stops = [];
    var coverColors = [];
    var gl = canvas.getContext('webgl', { alpha: false, depth: false, antialias: false });
    if (tuning.overlayEnabled && tuning.overlayOpacity > 0) {
      var overlay = el('div', 'folia-bg-overlay', layer);
      overlay.style.backgroundColor = theme.backgroundColor;
      overlay.style.opacity = String(tuning.overlayOpacity);
    }
    if (!gl) {
      canvas.style.background = 'linear-gradient(135deg, ' + theme.accentColor +
        ', ' + theme.backgroundColor + ' 55%, ' + theme.primaryColor + ')';
      return function () { layer.style.backgroundColor = ''; };
    }
    var program = compileProgram(gl, FULLSCREEN_VS, LATENT_FS);
    var meshPhase = 0, ditherPhase = 0, playing = ctx.paused ? 0 : 1;

    function draw(delta) {
      if (!program) return;
      var paused = env.getContext().paused;
      // 暫停速度緩降（原版 PAUSE_EASE_MS 300 的指數趨近）
      var pauseStep = delta > 0 ? 1 - Math.exp(-delta * 1000 / 300) : 0;
      playing += ((paused ? 0 : 1) - playing) * pauseStep;
      stepPulse(env.pulse, delta, tuning.enhancedBeatResponse, paused);
      var audioAmount = env.pulse.smoothed;
      var speedOf = function (base, audio) {
        var pausedSpeed = BM.resolveLatentShaderSpeed(base, audio, audioAmount, true);
        var playingSpeed = BM.resolveLatentShaderSpeed(base, audio, audioAmount, false);
        return pausedSpeed + (playingSpeed - pausedSpeed) * playing;
      };
      var meshSpeed = env.reducedMotion ? 0 : speedOf(tuning.meshSpeed, tuning.meshAudioSpeed);
      var ditherSpeed = env.reducedMotion ? 0 : speedOf(tuning.ditheringSpeed, tuning.ditheringAudioSpeed);
      meshPhase += delta * meshSpeed;
      ditherPhase += delta * ditherSpeed;

      var size = cappedSize(layer, env.budget);
      if (canvas.width !== size.width || canvas.height !== size.height) {
        canvas.width = size.width; canvas.height = size.height;
      }
      gl.viewport(0, 0, size.width, size.height);
      gl.useProgram(program);
      fullscreenQuad(gl, program);
      var resolved = BM.resolveLatentShaderColors(coverColors, theme, tuning.colorSource);
      var bass = env.pulse.power, mid = env.pulse.smoothed;
      setUniforms(gl, program, {
        u_resolution: [size.width, size.height],
        u_mesh_time: meshPhase,
        u_dither_time: ditherPhase,
        u_mesh_colors: resolved.mesh.map(function (c) { return channels(c); }),
        u_dither_back: channels(resolved.ditheringBack),
        u_dither_front: channels(resolved.ditheringFront),
        // 原版：distortion + power*0.62、swirl + mid*0.38、
        // dither pxSize max(0.5, size - bass*size*0.34)
        u_distortion: tuning.meshDistortion + env.pulse.power * 0.62,
        u_swirl: tuning.meshSwirl + mid * 0.38,
        u_dither_size: Math.max(0.5, tuning.ditheringSize - bass * tuning.ditheringSize * 0.34) *
          (size.width / Math.max(1, size.cssWidth)),
        u_dither_opacity: Math.min(1, tuning.ditheringOpacity + bass * 0.25),
        u_show_mesh: tuning.displayMode !== 'dithering' ? 1 : 0,
        u_show_dither: tuning.displayMode !== 'mesh' ? 1 : 0
      });
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      // 原版圖層 transform/filter 隨音訊（scale 1.015..、saturate/brightness）
      canvas.style.transform = 'scale(' + (1.025 + env.pulse.power * 0.018).toFixed(4) + ')';
      canvas.style.filter = 'saturate(' + (1.04 + mid * 0.34).toFixed(3) +
        ') brightness(' + (0.94 + env.pulse.power * 0.16).toFixed(3) + ')';
    }

    // 封面代表色：50×50 取像素（colorExtractor.loadImagePixels）
    if (ctx.coverUrl) {
      stops.push(loadImage(ctx.coverUrl, true, function (img) {
        if (!img) return;
        var sample = document.createElement('canvas');
        sample.width = 50; sample.height = 50;
        var sctx = sample.getContext('2d', { willReadFrequently: true });
        sctx.imageSmoothingEnabled = true;
        sctx.imageSmoothingQuality = 'high';
        sctx.drawImage(img, 0, 0, 50, 50);
        try {
          coverColors = BM.representativeColorsFromPixels(
            sctx.getImageData(0, 0, 50, 50).data, 6);
        } catch (e) { coverColors = []; }
        draw(0);
      }));
    }
    draw(0);
    var stopLoop = env.reducedMotion
      ? function () {}
      : startLoop(env.budget.fpsCap, function (now, delta) { draw(delta || 1 / 60); });
    return function () {
      stopLoop();
      stops.forEach(function (stop) { stop(); });
      if (program) gl.deleteProgram(program);
      var lose = gl.getExtension('WEBGL_lose_context');
      if (lose) lose.loseContext();
      layer.style.backgroundColor = '';
    };
  }

  // ============================================================
  // sora（空）— 移植自 backgrounds/sora/SoraBackground.tsx
  // 星點 vertex/fragment shader 照原版；閃爍頻率減半、振幅封頂
  // （光敏安全偏離，見檔頭與 docs）。
  // ============================================================
  var SORA_VS = [
    'attribute float a_index;',
    'uniform vec2 u_resolution;',
    'uniform float u_time;',
    'varying float v_color_type;',
    'varying float v_intensity_base;',
    'float hash2(vec2 p) {',
    '  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);',
    '}',
    'void main() {',
    '  float seed = a_index * 123.456;',
    '  float speed_rand = hash2(vec2(seed, 1.1));',
    '  float size_rand = hash2(vec2(seed, 2.2));',
    '  float y_rand = hash2(vec2(seed, 3.3));',
    '  float x_rand = hash2(vec2(seed, 4.4));',
    '  float blink_rand = hash2(vec2(seed, 5.5));',
    '  float color_type_rand = hash2(vec2(seed, 6.6));',
    '  float aspect = u_resolution.x / u_resolution.y;',
    '  float speed = 0.008 + speed_rand * 0.024;',
    '  float size = 0.0006 + 0.0032 * pow(size_rand, 3.8);',
    '  float y = -0.45 + y_rand * 0.9;',
    '  float margin = 0.05;',
    '  float width = aspect + margin * 2.0;',
    '  float x = fract(x_rand + u_time * speed);',
    '  x = x * width - (aspect * 0.5 + margin);',
    '  float wave = sin(u_time * 0.3 + y_rand * 6.283) * 0.005;',
    '  gl_Position = vec4(x / (aspect * 0.5), (y + wave) / 0.5, 0.0, 1.0);',
    '  gl_PointSize = max(2.0, size * u_resolution.y * 3.5);',
    // 光敏封頂：原版 0.3+0.7*sin(t*(1+blink*2.5))；改 0.55+0.45*sin(t*(0.5+blink*1.25))
    '  v_intensity_base = 0.55 + 0.45 * sin(u_time * (0.5 + blink_rand * 1.25) + x_rand * 6.283);',
    '  v_color_type = color_type_rand;',
    '}'
  ].join('\n');
  var SORA_FS = [
    'precision mediump float;',
    'uniform vec3 u_particle_color;',
    'uniform vec3 u_particle_accent_color;',
    'varying float v_color_type;',
    'varying float v_intensity_base;',
    'void main() {',
    '  vec2 pc = gl_PointCoord - 0.5;',
    '  float alpha = (1.0 - smoothstep(0.1, 0.5, length(pc))) * v_intensity_base;',
    '  if (alpha < 0.01) discard;',
    '  vec3 baseColor = v_color_type > 0.90 ? u_particle_accent_color : u_particle_color;',
    '  gl_FragColor = vec4(baseColor * alpha, alpha);',
    '}'
  ].join('\n');

  function renderSora(layer, settings, ctx, env) {
    var theme = ctx.theme;
    layer.style.backgroundColor = ctx.isDaylight ? '#ffffff' : '#000000';
    if (settings.sora.blank) {
      return function () { layer.style.backgroundColor = ''; };
    }
    var canvas = el('canvas', 'folia-bg-sora-canvas', layer);
    var gl = canvas.getContext('webgl', { alpha: false, depth: false, antialias: false });
    if (!gl) return function () { layer.style.backgroundColor = ''; };
    var program = compileProgram(gl, SORA_VS, SORA_FS);
    var count = env.budget.maxParticles || 150;
    var indices = new Float32Array(count);
    for (var i = 0; i < count; i++) indices[i] = i;
    var buffer = gl.createBuffer();
    var time = 0;
    var primary = channels(theme.primaryColor, ctx.isDaylight ? { r: 0, g: 0, b: 0 } : { r: 255, g: 255, b: 255 });
    var accent = BM.parseColorChannels(theme.accentColor) ? channels(theme.accentColor) : primary;
    function draw(delta) {
      if (!program) return;
      if (!env.getContext().paused && !env.reducedMotion) time += delta;
      var size = cappedSize(layer, env.budget);
      canvas.width = size.width; canvas.height = size.height;
      gl.viewport(0, 0, size.width, size.height);
      gl.clearColor(ctx.isDaylight ? 1 : 0, ctx.isDaylight ? 1 : 0, ctx.isDaylight ? 1 : 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, indices, gl.STATIC_DRAW);
      var loc = gl.getAttribLocation(program, 'a_index');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 1, gl.FLOAT, false, 0, 0);
      setUniforms(gl, program, {
        u_resolution: [size.width, size.height],
        u_time: time,
        u_particle_color: primary,
        u_particle_accent_color: accent
      });
      gl.drawArrays(gl.POINTS, 0, count);
    }
    draw(0);
    var stopLoop = env.reducedMotion
      ? function () {}
      : startLoop(env.budget.fpsCap, function (now, delta) { draw(delta || 0); });
    return function () {
      stopLoop();
      gl.deleteBuffer(buffer);
      if (program) gl.deleteProgram(program);
      var lose = gl.getExtension('WEBGL_lose_context');
      if (lose) lose.loseContext();
      layer.style.backgroundColor = '';
    };
  }

  // ============================================================
  // url（嵌入）— 移植自 backgrounds/url/UrlBackgroundLayer.tsx
  // iframe sandbox="allow-scripts"、pointer-events none、可讀性漸層；
  // 容器有尺寸才建 iframe（避免 0×0 初始化），換網址重建 iframe。
  // ============================================================
  function renderUrl(layer, settings) {
    var item = settings.url.items.filter(function (i) {
      return i.id === settings.url.selectedId;
    })[0];
    if (!item) return null;
    var host = el('div', 'folia-bg-url-host', layer);
    var overlay = el('div', 'folia-bg-url-overlay', layer);
    overlay.style.background = 'linear-gradient(to bottom, rgba(0,0,0,0.15), rgba(0,0,0,0.35))';
    var raf = 0, observer = null, built = false;
    function build() {
      if (built) return;
      var rect = host.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      built = true;
      var iframe = document.createElement('iframe');
      iframe.src = item.url;
      iframe.title = item.note || item.url;
      iframe.className = 'folia-bg-url-frame';
      iframe.style.pointerEvents = 'none';
      iframe.setAttribute('sandbox', 'allow-scripts');
      iframe.setAttribute('allowfullscreen', '');
      iframe.setAttribute('referrerpolicy', 'no-referrer');
      host.appendChild(iframe);
      if (observer) observer.disconnect();
    }
    raf = requestAnimationFrame(build);
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(build);
      observer.observe(host);
    }
    return function () {
      cancelAnimationFrame(raf);
      if (observer) observer.disconnect();
    };
  }

  var RENDERERS = {
    common: renderCommon,
    monet: renderMonet,
    nomand: renderNomand,
    latent: renderLatent,
    url: renderUrl,
    sora: renderSora
  };

  // ============================================================
  // 背景模式選擇面板（與主題/歌詞樣式分開切換）
  // 模式圖示 glyph 移植自 Folia 各 entry.tsx；快速控制對照原版
  // renderQuickControls，滑桿範圍對照各 SettingsCard。
  // ============================================================
  var GLYPHS = {
    theme: '<rect x="3.5" y="4.5" width="17" height="15" rx="2" /><circle cx="9" cy="10" r="2" opacity="0.55" /><path d="M3.5 17l5-4 4 3 3-2 5 3" />',
    common: '<path d="M4 17l5-8 5 8z" /><circle cx="17.5" cy="8.5" r="3" opacity="0.55" />',
    monet: '<rect x="3.5" y="4.5" width="17" height="15" rx="2" /><path d="M20.5 8.5L8 19.5" opacity="0.55" />',
    nomand: '<rect x="4" y="4" width="6.5" height="6.5" rx="0.8" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="0.8" opacity="0.45" /><rect x="4" y="13.5" width="6.5" height="6.5" rx="0.8" opacity="0.45" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="0.8" />',
    latent: '<path d="M4.5 7.5h.01M9 7.5h.01M13.5 7.5h.01M18 7.5h.01" stroke-width="2.2" opacity="0.55" /><path d="M3 15c3-3.5 6-3.5 9 0s6 3.5 9 0" />',
    url: '<rect x="3.5" y="5" width="17" height="14" rx="2" /><path d="M3.5 9.5h17" opacity="0.55" />',
    sora: '<path d="M12 5.5l1.2 2.9 2.9 1.2-2.9 1.2L12 13.7l-1.2-2.9-2.9-1.2 2.9-1.2z" /><path d="M5.5 16.5h.01M18 15.5h.01M7 7h.01" stroke-width="2.2" opacity="0.5" />'
  };

  function renderBackgroundPanel(panel, settings, onChange) {
    var current = BM.validateSettings(settings);
    panel.innerHTML = '';

    function emit(patch) {
      var next = BM.validateSettings(Object.assign({}, current, patch));
      current = next;
      onChange(next);
      return next;
    }
    function emitTuning(mode, patch) {
      var next = BM.validateSettings(current);
      next[mode] = Object.assign({}, next[mode], patch);
      current = BM.validateSettings(next);
      onChange(current);
      return current;
    }

    var grid = el('div', 'background-mode-grid', panel);
    BM.MODES.forEach(function (mode) {
      var card = el('button', 'background-mode-card', grid);
      card.type = 'button';
      card.dataset.mode = mode.id;
      card.title = mode.concept;
      card.setAttribute('aria-pressed', String(current.mode === mode.id));
      if (current.mode === mode.id) card.classList.add('is-selected');
      card.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
        'stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        GLYPHS[mode.id] + '</svg>';
      var name = el('span', 'background-mode-card-name', card);
      name.textContent = mode.name;
      var meta = el('span', 'background-mode-card-meta', card);
      meta.textContent = mode.english;
      card.addEventListener('click', function () {
        emit({ mode: mode.id });
        renderBackgroundPanel(panel, current, onChange);
      });
    });

    var controls = el('div', 'background-mode-controls', panel);
    var mode = current.mode;
    if (mode === 'theme') {
      var hint = el('p', 'background-mode-hint', controls);
      hint.textContent = '使用主題面板的背景模式（純色／漸層／專輯封面模糊／自訂圖片）；' +
        '選其他背景類型會覆蓋主題背景與全螢幕封面背景，主題顏色仍供配色。';
      return;
    }

    function toggle(label, value, onToggle) {
      var row = el('label', 'background-mode-toggle', controls);
      var input = el('input', null, row);
      input.type = 'checkbox';
      input.checked = !!value;
      row.appendChild(document.createTextNode(label));
      input.addEventListener('change', function () { onToggle(input.checked); });
      return row;
    }
    function slider(label, value, min, max, step, onInput) {
      var row = el('div', 'background-mode-slider', controls);
      var caption = el('span', 'background-mode-slider-label', row);
      caption.textContent = label;
      var input = el('input', null, row);
      input.type = 'range';
      input.min = min; input.max = max; input.step = step; input.value = value;
      input.setAttribute('aria-label', label);
      var valueEl = el('span', 'background-mode-slider-value', row);
      valueEl.textContent = Number(value).toFixed(step < 0.1 ? 2 : step < 1 ? 1 : 0);
      input.addEventListener('input', function () {
        valueEl.textContent = Number(input.value).toFixed(step < 0.1 ? 2 : step < 1 ? 1 : 0);
        onInput(Number(input.value));
      });
      return row;
    }
    function cycle(label, options, value, onPick) {
      var row = el('div', 'background-mode-cycle', controls);
      var caption = el('span', 'background-mode-slider-label', row);
      caption.textContent = label;
      options.forEach(function (option) {
        var btn = el('button', 'background-mode-chip', row);
        btn.type = 'button';
        btn.textContent = option.label;
        btn.setAttribute('aria-pressed', String(option.value === value));
        if (option.value === value) btn.classList.add('is-selected');
        btn.addEventListener('click', function () {
          onPick(option.value);
          renderBackgroundPanel(panel, current, onChange);
        });
      });
      return row;
    }
    function customImageControls(sourceKey) {
      cycle('圖片來源', [
        { value: 'cover-derived', label: '封面' },
        { value: 'uploaded-global', label: '上傳圖' }
      ], current[mode][sourceKey], function (value) {
        var patch = {}; patch[sourceKey] = value;
        emitTuning(mode, patch);
      });
      var row = el('div', 'background-mode-cycle', controls);
      var label = el('label', 'background-mode-chip', row);
      label.textContent = current.customImage ? '更換上傳圖' : '上傳背景圖';
      var file = el('input', null, label);
      file.type = 'file';
      file.accept = 'image/*';
      file.hidden = true;
      file.addEventListener('change', function () {
        var picked = file.files && file.files[0];
        if (!picked) return;
        var reader = new FileReader();
        reader.onload = function () {
          // 縮至最長邊 1280 後存 data URL，避免 localStorage 爆額
          var img = new Image();
          img.onload = function () {
            var scale = Math.min(1, 1280 / Math.max(img.naturalWidth, img.naturalHeight));
            var canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
            canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
            canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
            var dataUrl = canvas.toDataURL('image/jpeg', 0.85);
            if (BM.sanitizeCustomImage(dataUrl)) {
              var patch = {}; patch[sourceKey] = 'uploaded-global';
              emitTuning(mode, patch);
              emit({ customImage: dataUrl });
              renderBackgroundPanel(panel, current, onChange);
            }
          };
          img.src = String(reader.result || '');
        };
        reader.readAsDataURL(picked);
      });
      if (current.customImage) {
        var clear = el('button', 'background-mode-chip', row);
        clear.type = 'button';
        clear.textContent = '清除上傳圖';
        clear.addEventListener('click', function () {
          emit({ customImage: null });
          renderBackgroundPanel(panel, current, onChange);
        });
      }
    }
    function resetButton(defaults) {
      var row = el('div', 'background-mode-cycle', controls);
      var btn = el('button', 'background-mode-chip', row);
      btn.type = 'button';
      btn.textContent = '重設此背景參數';
      btn.addEventListener('click', function () {
        emitTuning(mode, defaults);
        renderBackgroundPanel(panel, current, onChange);
      });
    }

    var t = current[mode];
    if (mode === 'common') {
      toggle('封面取色背景', t.useCoverColorBg, function (v) { emitTuning(mode, { useCoverColorBg: v }); });
      slider('底色不透明度', t.opacity, 0, 1, 0.05, function (v) { emitTuning(mode, { opacity: v }); });
      toggle('幾何圖形', !t.disableGeometricBackground, function (v) { emitTuning(mode, { disableGeometricBackground: !v }); });
      toggle('暗角', !t.disableVignette, function (v) { emitTuning(mode, { disableVignette: !v }); });
      resetButton(BM.DEFAULT_COMMON);
    } else if (mode === 'monet') {
      cycle('佈局', [
        { value: 'full-overlay', label: '全屏疊色' },
        { value: 'half-pane-gradient', label: '半屏漸變' }
      ], t.backgroundLayout, function (v) { emitTuning(mode, { backgroundLayout: v }); });
      customImageControls('backgroundSource');
      toggle('豎紋', t.backgroundStreaksEnabled, function (v) { emitTuning(mode, { backgroundStreaksEnabled: v }); });
      toggle('緩慢漂移', t.backgroundDriftEnabled, function (v) { emitTuning(mode, { backgroundDriftEnabled: v }); });
      slider('漂移強度', t.backgroundDriftStrength, 0, 1, 0.05, function (v) { emitTuning(mode, { backgroundDriftStrength: v }); });
      slider('模糊', t.backgroundBlurPx, 0, 60, 2, function (v) { emitTuning(mode, { backgroundBlurPx: v }); });
      slider('覆蓋不透明度', t.backgroundOverlayOpacity, 0, 1, 0.02, function (v) { emitTuning(mode, { backgroundOverlayOpacity: v }); });
      slider('洗色', t.backgroundWash, 0, 1, 0.02, function (v) { emitTuning(mode, { backgroundWash: v }); });
      slider('飽和', t.backgroundSaturation, 0, 2, 0.05, function (v) { emitTuning(mode, { backgroundSaturation: v }); });
      slider('灰階', t.backgroundGrayscale, 0, 1, 0.02, function (v) { emitTuning(mode, { backgroundGrayscale: v }); });
      slider('半屏水平偏移', t.backgroundHalfPaneOffsetX, -40, 40, 2, function (v) { emitTuning(mode, { backgroundHalfPaneOffsetX: v }); });
      resetButton(BM.DEFAULT_MONET);
    } else if (mode === 'nomand') {
      cycle('效果', BM.NOMAND_EFFECTS.map(function (effect) {
        return { value: effect, label: BM.NOMAND_EFFECT_LABELS[effect] };
      }), t.effect, function (v) { emitTuning(mode, { effect: v }); });
      customImageControls('imageSource');
      toggle('可讀性覆蓋', t.overlayEnabled, function (v) { emitTuning(mode, { overlayEnabled: v }); });
      slider('覆蓋不透明度', t.overlayOpacity, 0, 1, 0.05, function (v) { emitTuning(mode, { overlayOpacity: v }); });
      if (t.effect === 'dithering') {
        cycle('抖動矩陣', ['2x2', '4x4', '8x8'].map(function (v) { return { value: v, label: v }; }),
          t.ditheringType, function (v) { emitTuning(mode, { ditheringType: v }); });
        slider('像素大小', t.size, 0.5, 20, 0.5, function (v) { emitTuning(mode, { size: v }); });
        slider('色階', t.colorSteps, 1, 8, 1, function (v) { emitTuning(mode, { colorSteps: v }); });
        toggle('原色', t.originalColors, function (v) { emitTuning(mode, { originalColors: v }); });
        toggle('反色', t.inverted, function (v) { emitTuning(mode, { inverted: v }); });
      } else if (t.effect === 'fluted-glass') {
        slider('紋理大小', t.flutedGlassSize, 0, 1, 0.05, function (v) { emitTuning(mode, { flutedGlassSize: v }); });
        slider('扭曲', t.flutedGlassDistortion, 0, 1, 0.05, function (v) { emitTuning(mode, { flutedGlassDistortion: v }); });
        slider('模糊', t.flutedGlassBlur, 0, 0.5, 0.01, function (v) { emitTuning(mode, { flutedGlassBlur: v }); });
      } else if (t.effect === 'paper-texture') {
        slider('對比', t.paperTextureContrast, 0, 1, 0.02, function (v) { emitTuning(mode, { paperTextureContrast: v }); });
        slider('粗糙', t.paperTextureRoughness, 0, 1, 0.02, function (v) { emitTuning(mode, { paperTextureRoughness: v }); });
        slider('纖維', t.paperTextureFiber, 0, 1, 0.02, function (v) { emitTuning(mode, { paperTextureFiber: v }); });
      } else if (t.effect === 'halftone-dots') {
        slider('網點大小', t.halftoneDotsSize, 0, 1, 0.05, function (v) { emitTuning(mode, { halftoneDotsSize: v }); });
        slider('半徑', t.halftoneDotsRadius, 0.1, 3, 0.05, function (v) { emitTuning(mode, { halftoneDotsRadius: v }); });
        slider('對比', t.halftoneDotsContrast, 0, 1, 0.02, function (v) { emitTuning(mode, { halftoneDotsContrast: v }); });
        toggle('原色', t.halftoneDotsOriginalColors, function (v) { emitTuning(mode, { halftoneDotsOriginalColors: v }); });
        toggle('反色', t.halftoneDotsInverted, function (v) { emitTuning(mode, { halftoneDotsInverted: v }); });
      } else if (t.effect === 'lens-distortion') {
        slider('擴散', t.lensDistortionSpread, 0, 1, 0.05, function (v) { emitTuning(mode, { lensDistortionSpread: v }); });
        slider('膨脹', t.lensDistortionBulge, -1, 1, 0.05, function (v) { emitTuning(mode, { lensDistortionBulge: v }); });
        slider('色散', t.lensDistortionDispersion, 0, 1, 0.05, function (v) { emitTuning(mode, { lensDistortionDispersion: v }); });
      } else if (t.effect === 'ascii') {
        slider('字符大小', t.asciiScale, 1, 6, 0.5, function (v) { emitTuning(mode, { asciiScale: v }); });
        slider('搖曳', t.asciiMotion, 0, 1, 0.05, function (v) { emitTuning(mode, { asciiMotion: v }); });
        toggle('原色', t.asciiOriginalColors, function (v) { emitTuning(mode, { asciiOriginalColors: v }); });
        toggle('反色', t.asciiInverted, function (v) { emitTuning(mode, { asciiInverted: v }); });
      }
      resetButton(BM.DEFAULT_NOMAND);
    } else if (mode === 'latent') {
      cycle('顯示', [
        { value: 'dithering', label: '像素' },
        { value: 'mesh', label: '流體' },
        { value: 'both', label: '混合' }
      ], t.displayMode, function (v) { emitTuning(mode, { displayMode: v }); });
      cycle('取色', [
        { value: 'cover-theme', label: '封面＋主題' },
        { value: 'cover-only', label: '只用封面' }
      ], t.colorSource, function (v) { emitTuning(mode, { colorSource: v }); });
      toggle('可讀性覆蓋', t.overlayEnabled, function (v) { emitTuning(mode, { overlayEnabled: v }); });
      slider('覆蓋不透明度', t.overlayOpacity, 0, 1, 0.05, function (v) { emitTuning(mode, { overlayOpacity: v }); });
      toggle('節奏脈衝增強', t.enhancedBeatResponse, function (v) { emitTuning(mode, { enhancedBeatResponse: v }); });
      slider('像素速度', t.ditheringSpeed, 0, 2, 0.1, function (v) { emitTuning(mode, { ditheringSpeed: v }); });
      slider('像素節奏速度', t.ditheringAudioSpeed, 0, 2, 0.1, function (v) { emitTuning(mode, { ditheringAudioSpeed: v }); });
      slider('像素大小', t.ditheringSize, 0.5, 8, 0.25, function (v) { emitTuning(mode, { ditheringSize: v }); });
      slider('像素不透明度', t.ditheringOpacity, 0, 1, 0.05, function (v) { emitTuning(mode, { ditheringOpacity: v }); });
      slider('流體速度', t.meshSpeed, 0, 2, 0.1, function (v) { emitTuning(mode, { meshSpeed: v }); });
      slider('流體節奏速度', t.meshAudioSpeed, 0, 2, 0.1, function (v) { emitTuning(mode, { meshAudioSpeed: v }); });
      slider('流體扭曲', t.meshDistortion, 0, 2, 0.05, function (v) { emitTuning(mode, { meshDistortion: v }); });
      slider('流體旋渦', t.meshSwirl, 0, 1, 0.05, function (v) { emitTuning(mode, { meshSwirl: v }); });
      resetButton(BM.DEFAULT_LATENT);
    } else if (mode === 'url') {
      var hint2 = el('p', 'background-mode-hint', controls);
      hint2.textContent = '把網頁嵌成背景（sandbox 隔離、不可點擊）。部分網站禁止 iframe 嵌入，可能顯示空白。';
      var list = el('div', 'background-mode-url-list', controls);
      current.url.items.forEach(function (item) {
        var row = el('div', 'background-mode-url-row', list);
        var pick = el('button', 'background-mode-chip', row);
        pick.type = 'button';
        pick.textContent = item.note;
        pick.title = item.url;
        pick.setAttribute('aria-pressed', String(item.id === current.url.selectedId));
        if (item.id === current.url.selectedId) pick.classList.add('is-selected');
        pick.addEventListener('click', function () {
          emit({ url: { items: current.url.items, selectedId: item.id } });
          renderBackgroundPanel(panel, current, onChange);
        });
        var remove = el('button', 'background-mode-chip', row);
        remove.type = 'button';
        remove.textContent = '刪除';
        remove.addEventListener('click', function () {
          var items = current.url.items.filter(function (i) { return i.id !== item.id; });
          emit({ url: { items: items, selectedId: items.length ? items[0].id : null } });
          renderBackgroundPanel(panel, current, onChange);
        });
      });
      var addRow = el('div', 'background-mode-url-add', controls);
      var urlInput = el('input', null, addRow);
      urlInput.type = 'url';
      urlInput.placeholder = 'https://example.com';
      urlInput.setAttribute('aria-label', '嵌入網頁網址');
      var noteInput = el('input', null, addRow);
      noteInput.type = 'text';
      noteInput.placeholder = '備註（可留空）';
      noteInput.setAttribute('aria-label', '嵌入網頁備註');
      var addBtn = el('button', 'background-mode-chip', addRow);
      addBtn.type = 'button';
      addBtn.textContent = '新增';
      addBtn.addEventListener('click', function () {
        var url = BM.normalizeUrlBackgroundUrl(urlInput.value);
        if (!url) { urlInput.focus(); return; }
        var item = BM.sanitizeUrlBackgroundItem({
          id: 'url-' + Date.now().toString(36), url: url, note: noteInput.value
        });
        if (!item) return;
        emit({ url: { items: current.url.items.concat(item), selectedId: item.id } });
        renderBackgroundPanel(panel, current, onChange);
      });
    } else if (mode === 'sora') {
      toggle('純色空白（不顯示星空）', t.blank, function (v) { emitTuning(mode, { blank: v }); });
      resetButton(BM.DEFAULT_SORA);
    }
  }

  global.BackgroundLayer = {
    create: createBackgroundLayer,
    renderPanel: renderBackgroundPanel
  };
})(typeof window !== 'undefined' ? window : globalThis);
