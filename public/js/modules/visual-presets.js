/**
 * visual-presets.js — 視覺預設層的純邏輯核心（UMD：瀏覽器 global + Node require）
 *
 * 授權與來源（見 LICENSE/NOTICE、docs/mineradio-port.md）：
 * Mineradio（XxHuberrr/Mineradio，GPL-3.0，clone HEAD 649c787）13 種
 * 視覺預設的幾何/配色/調校邏輯，2026-12-27 經使用者核准移植。GPL-3.0
 * 第 13 條允許與 AGPL-3.0 作品合併；移植段落維持 GPL-3.0、合併作品
 * 適用 AGPL 網路互動條款。來源檔案：
 * - 預設清單/順序/強調色：public/js/modules/07-fx/00-preset-archive-data.js
 *   （presetMeta / presetDisplayOrder）
 * - 預設參數：public/js/modules/00-state/04-fx-defaults.js（fxDefaults）
 * - 粒子幾何 shader：public/js/modules/02-visual/00-pointer-cover-particles.js
 *   （preset 0 絲綢 / 1 隧道 / 2 星球 / 3 虛空 / 4 唱片 / 5 星河 /
 *     9 蝕環 / 10 雨幕 / 11 翼群 / 12 深海花冠的位移與配色公式）
 * - 歌詞顯示/動態：public/js/modules/02-visual/08-lyrics-display-modes.js
 *   （顯示行數 offsets、lyricMotionProfile 六種動態曲線參數）
 *
 * 保留權利（Mineradio README/NOTICE「Original Design」）：Mineradio
 * 名稱、MR Logo、介面視覺設計與原創視覺表達歸作者所有。本專案不收
 * logo/名稱/介面/視覺身分資產；具辨識度的預設名稱改中性名稱（對照表
 * 見 docs/mineradio-port.md），圖示為本專案原創幾何圖形。
 *
 * 第三方作者預設（非 Mineradio 本體授權涵蓋，只做原創近似、不複製
 * 程式碼/資產，見 docs）：
 * - 音域回響（Ajin，Sonic-Topography，源自 yin-yizhen/sonic-topography，
 *   檔案頭未標授權）→「聲波地形」原創近似
 * - 音域回響（CmzYa，Wallpaper Engine 壁紙）→「聲波壁紙」原創近似
 * - 安魂（骷髏模型署名 YUI7W，模型資產 assets/skull-*.bin 無授權
 *   標示）→「骷髏粒子」程序化原創近似，不收模型資產
 *
 * 差異：Mineradio 以 Three.js WebGL 點精靈＋即時 PCM 頻段（bass/mid/
 * treble/beat）驅動；本專案 Spotify Web Playback SDK 不提供 PCM，
 * 改以播放進度＋歌詞換行 onset 脈衝合成 energy/beat（見 pulseStep，
 * 含光敏安全封頂），渲染以原生 Canvas 2D 依相同幾何公式重現。
 * 這裡只放與 DOM 無關的邏輯，可直接用 node --test 驗證；
 * visual-layer.js 負責 Canvas 渲染與面板，script.js 負責接線。
 */
(function (global, factory) {
  'use strict';
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (global) {
    global.VisualPresets = api;
  }
})(typeof window !== 'undefined' ? window : typeof globalThis !== 'undefined' ? globalThis : null, function () {
  'use strict';

  var STORAGE_KEY = 'visual-preset-settings-v1';
  // 預設關閉：不改變既有外觀（Mineradio 預設 preset 0；差異見 docs）
  var DEFAULT_PRESET = 'off';

  // 註冊表：index 對照 Mineradio presetMeta 順序 0..12；
  // name 為中性名稱（保留範圍改名），originalName 僅供 docs 對照；
  // accent/accent2 對照 presetMeta premium 強調色與 shader 配色；
  // coverMix = 封面色混入比例（shader 中 coverColor 與預設色 mix 權重）；
  // baseParticles = 桌機粒子預算上限（效能封頂，見 visualBudget）。
  var PRESETS = [
    { id: 'cover-silk', index: 0, name: '封面絲綢', originalName: 'emily专辑封面',
      desc: '封面粒子 · 絲綢涟漪', origin: 'mineradio',
      accent: '#9db8cf', accent2: '#7ec8d8', coverMix: 0.85, baseParticles: 2600 },
    { id: 'tunnel', index: 1, name: '滾筒', originalName: '滚筒',
      desc: '隧道 · 沉浸感', origin: 'mineradio',
      accent: '#8fd8ff', accent2: '#5e78d8', coverMix: 0.8, baseParticles: 2200 },
    { id: 'orbit-planet', index: 2, name: '星球', originalName: '星球',
      desc: '星球 · 雕塑感', origin: 'mineradio',
      accent: '#a9b8c8', accent2: '#66d2b5', coverMix: 0.8, baseParticles: 2200 },
    { id: 'void', index: 3, name: '虛空', originalName: '虚空',
      desc: '無粒子 · 自訂背景', origin: 'mineradio',
      accent: '#666666', accent2: '#333333', coverMix: 0, baseParticles: 0 },
    { id: 'vinyl', index: 4, name: '唱片', originalName: '唱片',
      desc: '唱片 · 圓形封面', origin: 'mineradio',
      accent: '#e8e8e8', accent2: '#888888', coverMix: 0.9, baseParticles: 2600 },
    { id: 'star-river', index: 5, name: '星河', originalName: '星河',
      desc: '壁紙粒子 · 音樂律動', origin: 'mineradio',
      accent: '#85dbff', accent2: '#b394ff', coverMix: 0.35, baseParticles: 2400 },
    { id: 'skull-particles', index: 6, name: '骷髏粒子', originalName: '安魂',
      desc: '骨白粒子 · 程序化近似', origin: 'third-party-approx',
      accent: '#b8ae98', accent2: '#fff4d8', coverMix: 0.15, baseParticles: 2400 },
    { id: 'sonic-terrain', index: 7, name: '聲波地形', originalName: '音域回响 (Sonic-Topography)',
      desc: '地形波紋 · 原創近似', origin: 'third-party-approx',
      accent: '#33e6ff', accent2: '#ff3c19', coverMix: 0.2, baseParticles: 2400 },
    { id: 'sonic-wallpaper', index: 8, name: '聲波壁紙', originalName: '音域回响 (Wallpaper Engine)',
      desc: '環形頻譜 · 原創近似', origin: 'third-party-approx',
      accent: '#ff8a7a', accent2: '#7ac8ff', coverMix: 0.25, baseParticles: 2000 },
    { id: 'eclipse-ring', index: 9, name: '蝕影光環', originalName: '月蚀圣环',
      desc: '黑曜軌道 · 冷金日冕', origin: 'mineradio',
      accent: '#e8c98d', accent2: '#8fd8ff', coverMix: 0.3, baseParticles: 2400 },
    { id: 'neon-rain', index: 10, name: '霓虹雨絲', originalName: '雨幕霓虹',
      desc: '城市雨絲 · 色譜殘光', origin: 'mineradio',
      accent: '#67efff', accent2: '#ff6bb5', coverMix: 0.35, baseParticles: 2200 },
    { id: 'prism-wings', index: 11, name: '折光翼群', originalName: '折光蝶群',
      desc: '折紙翼陣 · 光譜遷徙', origin: 'mineradio',
      accent: '#f0d7ff', accent2: '#75e6d1', coverMix: 0.3, baseParticles: 2000 },
    { id: 'abyss-bloom', index: 12, name: '深海花冠', originalName: '深海绽放',
      desc: '生物螢光 · 潮汐花冠', origin: 'mineradio',
      accent: '#75f0d0', accent2: '#8178ff', coverMix: 0.28, baseParticles: 2400 }
  ];
  // 面板顯示順序（Mineradio presetDisplayOrder，換成 id；'off' 恆最前）
  var DISPLAY_ORDER = ['off', 'cover-silk', 'eclipse-ring', 'neon-rain',
    'prism-wings', 'abyss-bloom', 'skull-particles', 'sonic-terrain',
    'sonic-wallpaper', 'star-river', 'vinyl', 'orbit-planet', 'tunnel', 'void'];
  var PRESET_IDS = PRESETS.map(function (p) { return p.id; });

  function presetById(id) {
    for (var i = 0; i < PRESETS.length; i++) {
      if (PRESETS[i].id === id) return PRESETS[i];
    }
    return null;
  }

  function clamp(value, min, max) {
    var n = Number(value);
    if (!Number.isFinite(n)) return min;
    return Math.min(max, Math.max(min, n));
  }
  function clamp01(value) { return clamp(value, 0, 1); }
  function smoothstep(edge0, edge1, x) {
    var t = clamp01((x - edge0) / (edge1 - edge0));
    return t * t * (3 - 2 * t);
  }
  function mix(a, b, t) { return a + (b - a) * t; }
  // 確定性 hash（對照 shader hash11 的用途；使佈局可重現、可測）
  function hash11(n) {
    var x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  }

  // ---- 設定（預設值對照 Mineradio fxDefaults：intensity 0.85、
  // point 1.0、speed 1.0；lyricDisplayMode 預設 cinema 與本專案
  // 舞台五句一致；lyricMotion 預設 inherit 不改變既有樣式動畫） ----
  var LYRIC_DISPLAY_MODES = ['single', 'dual', 'triple', 'cinema'];
  var LYRIC_MOTION_STYLES = ['inherit', 'glass', 'smooth', 'float', 'quick', 'shine', 'glitch'];

  function defaultSettings() {
    return {
      preset: DEFAULT_PRESET,
      intensity: 0.85,
      opacity: 0.9,
      speed: 1.0,
      point: 1.0,
      lyricDisplay: 'cinema',
      lyricMotion: 'inherit'
    };
  }
  function validateSettings(value) {
    var d = defaultSettings();
    if (!value || typeof value !== 'object') return d;
    return {
      preset: value.preset === 'off' || presetById(value.preset) ? value.preset : d.preset,
      intensity: clamp(value.intensity == null ? d.intensity : value.intensity, 0, 1.6),
      opacity: clamp(value.opacity == null ? d.opacity : value.opacity, 0.1, 1),
      speed: clamp(value.speed == null ? d.speed : value.speed, 0.2, 2),
      point: clamp(value.point == null ? d.point : value.point, 0.5, 2),
      lyricDisplay: LYRIC_DISPLAY_MODES.indexOf(value.lyricDisplay) !== -1
        ? value.lyricDisplay : d.lyricDisplay,
      lyricMotion: LYRIC_MOTION_STYLES.indexOf(value.lyricMotion) !== -1
        ? value.lyricMotion : d.lyricMotion
    };
  }
  function loadSettings(storage) {
    try {
      var raw = storage && storage.getItem(STORAGE_KEY);
      return validateSettings(raw ? JSON.parse(raw) : null);
    } catch (e) {
      return defaultSettings();
    }
  }
  function saveSettings(storage, settings) {
    var clean = validateSettings(settings);
    try {
      if (storage) storage.setItem(STORAGE_KEY, JSON.stringify(clean));
    } catch (e) { /* 隱私模式等寫入失敗不阻擋套用 */ }
    return clean;
  }

  // ---- 效能預算（粒子預算/手機降載/DPR 上限/reduced-motion 靜態幀） ----
  function visualBudget(presetId, options) {
    var opts = options || {};
    var width = Number(opts.width) || 1280;
    var mobile = opts.mobile === true || width < 720;
    var reduced = opts.reducedMotion === true;
    var preset = presetById(presetId);
    var base = preset ? preset.baseParticles : 0;
    return {
      maxParticles: mobile ? Math.min(900, Math.round(base * 0.38)) : base,
      dprCap: mobile ? 1 : 1.5,
      canvasPixelCap: mobile ? 1280 * 720 : 1920 * 1080,
      fpsCap: reduced ? 0 : (mobile ? 30 : 60)
    };
  }

  // ---- 歌詞 onset 脈衝 → 合成 energy/beat（取代 PCM 頻段） ----
  // 光敏安全：強脈衝最小間隔 350ms（< 3Hz）、振幅封頂 0.35、
  // energy 上限 1 且每秒衰減，避免亮度快速閃爍（WCAG 2.3.1 精神）。
  var PULSE_MIN_INTERVAL_MS = 350;
  var PULSE_MAX_AMPLITUDE = 0.35;
  function pulseStep(state, nowMs, onset) {
    var s = state && typeof state === 'object'
      ? state : { energy: 0, beat: 0, lastPulseAt: -Infinity, lastAt: nowMs };
    var dt = Math.max(0, Math.min(0.25, (nowMs - (s.lastAt || nowMs)) / 1000));
    var decay = Math.exp(-dt * 2.2);
    var energy = clamp01((s.energy || 0) * decay);
    var beat = clamp01((s.beat || 0) * Math.exp(-dt * 5));
    var lastPulseAt = s.lastPulseAt == null ? -Infinity : s.lastPulseAt;
    if (onset && nowMs - lastPulseAt >= PULSE_MIN_INTERVAL_MS) {
      energy = clamp01(energy + PULSE_MAX_AMPLITUDE);
      beat = Math.min(1, beat + 0.6);
      lastPulseAt = nowMs;
    }
    return { energy: energy, beat: beat, lastPulseAt: lastPulseAt, lastAt: nowMs };
  }
  // 由 energy 推導三頻段近似（shader uBass/uMid/uTreble 的替代輸入；
  // 相位錯開使各幾何公式的律動不完全同步，振幅皆封頂）
  function bandsFromEnergy(energy, t) {
    var e = clamp01(energy);
    return {
      bass: clamp01(0.18 + e * 0.62 + Math.sin(t * 0.9) * 0.05),
      mid: clamp01(0.16 + e * 0.5 + Math.sin(t * 1.7 + 1.3) * 0.06),
      treble: clamp01(0.12 + e * 0.42 + Math.sin(t * 2.9 + 2.1) * 0.05),
      beat: clamp01(e * 1.4)
    };
  }

  // ---- 粒子幾何（移植 shader 位移公式到 2D 投影座標） ----
  // 輸入 u,v ∈ [0,1]（粒子網格座標，對照 shader aUv）、t 秒、
  // bands {bass,mid,treble,beat}、intensity（K = intensity*1.6，
  // 對照 shader）、rand ∈ [0,1)（對照 aRand）。
  // 輸出 {x,y} 正規化畫面座標（0..1，中心 0.5）、alpha 0..1、
  // colorMix 0..1（accent→accent2）、size 相對粒徑、coverUv 封面取樣點。
  function pointFor(presetId, u, v, t, bands, intensity, rand) {
    var b = bands || { bass: 0.2, mid: 0.2, treble: 0.15, beat: 0 };
    var K = clamp(intensity == null ? 0.85 : intensity, 0, 1.6) * 1.6;
    var r = rand == null ? hash11(u * 91.7 + v * 57.3) : rand;
    var out = { x: u, y: v, alpha: 0.8, colorMix: v, size: 1, coverUv: [u, v] };
    var PI = Math.PI;
    switch (presetId) {
      case 'void': // Preset 3：無粒子
        out.alpha = 0;
        return out;
      case 'cover-silk': { // Preset 0 SILK：xy 平面、z 涟漪 → y 位移近似
        var midN = Math.sin(u * 8.8 + t * 0.55) * 0.6 + Math.sin(v * 17.6 - t * 0.85) * 0.4;
        var ripple = Math.sin((u - 0.5) * 9 + (v - 0.5) * 7 - t * 1.4) *
          (0.02 + b.beat * 0.05);
        out.x = 0.08 + u * 0.84;
        out.y = 0.1 + v * 0.8 + midN * b.mid * 0.035 * K + ripple +
          Math.sin(u * 2.2 + t * 0.4) * b.bass * 0.02 * K;
        out.alpha = 0.55 + b.treble * 0.3;
        out.colorMix = clamp01(v + Math.sin(u * 3 + t * 0.2) * 0.15);
        return out;
      }
      case 'tunnel': { // Preset 1 TUNNEL：隧道自旋、flow 向內流動
        var spin = t * 0.12;
        var angle = u * 2 * PI + spin;
        var flow = v - t * 0.08 * (1 + b.bass * 0.55);
        flow = flow - Math.floor(flow);
        var radius = (0.06 + flow * 0.52) * (1 - b.bass * 0.1 * K) +
          Math.sin(angle * 5 + flow * 9 + t * 2.2) * 0.012 * (b.mid + b.treble) * K;
        out.x = 0.5 + Math.cos(angle) * radius * 1.25;
        out.y = 0.5 + Math.sin(angle) * radius;
        out.alpha = 0.25 + flow * 0.7;
        out.size = 0.5 + flow * 1.1;
        out.coverUv = [u, flow];
        out.colorMix = flow;
        return out;
      }
      case 'orbit-planet': { // Preset 2 ORBIT：球面經緯＋自轉 yaw
        var theta = u * 2 * PI;
        var phi = (v - 0.5) * PI;
        var baseR = 0.34 * (1 + b.bass * 0.12 * K) +
          Math.sin(theta * 1.5 + t * 0.7) * b.treble * 0.03 * K;
        var yaw = t * 0.18;
        var px = baseR * Math.cos(phi) * Math.cos(theta + yaw);
        var pz = baseR * Math.cos(phi) * Math.sin(theta + yaw);
        out.x = 0.5 + px * 1.2;
        out.y = 0.5 - baseR * Math.sin(phi);
        out.alpha = 0.3 + smoothstep(-0.34, 0.34, pz) * 0.65;
        out.size = 0.7 + smoothstep(-0.34, 0.34, pz) * 0.6;
        out.colorMix = clamp01(v + pz);
        return out;
      }
      case 'vinyl': { // Preset 4 VINYL：中央圓形封面＋外圈溝槽＋白邊
        var p = [(u - 0.5) * 5.12, (v - 0.5) * 5.12];
        var d = Math.hypot(p[0], p[1]);
        var recordR = 2.46, coverR = 1.18;
        var spinV = t * 0.45; // 唱片旋轉（原版 uVinylSpin 隨播放累積）
        var cs = Math.cos(spinV), sn = Math.sin(spinV);
        var rp = [cs * p[0] - sn * p[1], sn * p[0] + cs * p[1]];
        var scale = 0.5 / recordR * (1 + b.beat * 0.012);
        out.x = 0.5 + rp[0] * scale * 1.15;
        out.y = 0.5 + rp[1] * scale;
        out.alpha = 1 - smoothstep(recordR - 0.02, recordR + 0.05, d);
        if (d <= coverR) {
          out.coverUv = [p[0] / (coverR * 2) + 0.5, p[1] / (coverR * 2) + 0.5];
          out.colorMix = 0.15;
        } else {
          var groove = 0.5 + 0.5 * Math.sin((d - coverR) * 58);
          out.alpha *= 0.35 + groove * 0.4;
          out.colorMix = 0.85;
          out.size = 0.8;
        }
        var rim = Math.exp(-Math.pow((d - coverR) / 0.064, 2)) +
          Math.exp(-Math.pow((d - (recordR - 0.05)) / 0.055, 2)) * 0.5;
        out.alpha = clamp01(out.alpha + rim * 0.5);
        out.colorMix = clamp01(out.colorMix - rim * 0.4);
        return out;
      }
      case 'star-river': { // Preset 5 WALLPAPER PULSE：極光緞帶＋星塵
        if (v < 0.8) {
          var lane = v / 0.8;
          var bandN = lane;
          var seed = hash11(Math.floor(lane * 5.65) * 19.17 + r * 31);
          var flowX = u + t * (0.0034 + bandN * 0.0038 + seed * 0.0022);
          flowX = flowX - Math.floor(flowX);
          var ribbon = Math.sin(flowX * PI * 2 * (0.55 + bandN * 0.24) +
            t * 0.01 + seed * 5.7) * 0.09;
          out.x = flowX;
          out.y = 0.08 + lane * 0.84 + ribbon +
            Math.sin(flowX * 6.28 + bandN * 2.2) * 0.04;
          var ridge = Math.exp(-Math.pow((lane * 5.65 % 1 - 0.43) / 0.25, 2));
          out.alpha = (0.15 + ridge * 0.6 + b.bass * 0.15) *
            smoothstep(0.01, 0.12, v) * (1 - smoothstep(0.72, 0.81, v) * 0.4);
          out.colorMix = bandN;
        } else {
          var q = (v - 0.8) / 0.2;
          var drift = u + t * (0.0014 + r * 0.0048);
          out.x = drift - Math.floor(drift);
          out.y = hash11(r * 331 + q * 5);
          // 星塵閃爍封頂（原版 twinkle pow5；頻率/振幅封頂防光敏）
          var twinkle = Math.pow(0.5 + 0.5 * Math.sin(t * (0.5 + r * 0.6) + r * 17), 5);
          out.alpha = 0.12 + twinkle * 0.35 + b.treble * 0.1;
          out.size = 0.6 + twinkle * 0.5;
          out.colorMix = 0.8;
        }
        return out;
      }
      case 'eclipse-ring': { // Preset 9 ECLIPSE HALO：8 圈傾斜軌道
        var ringIndex = Math.floor(v * 8);
        var ringLocal = v * 8 - ringIndex;
        var ringN = (ringIndex + 0.5) / 8;
        var ringSeed = hash11(ringIndex * 19.73 + 2.1);
        var theta9 = u * 2 * PI + ringIndex * 0.47 + t * (0.035 + ringN * 0.026);
        var drive = smoothstep(0.06, 0.76, b.bass) * 0.17 + b.beat * 0.08;
        var ridge9 = Math.exp(-Math.pow((ringLocal - 0.5) / (0.17 + ringSeed * 0.045), 2));
        var radius9 = (0.14 + ringN * 0.42) * (1 + drive * (0.1 + ringN * 0.2));
        var eccentric = 0.49 + ringN * 0.2;
        var tilt = -0.34 + ringN * 0.72;
        var xh = Math.cos(theta9) * radius9 * (1.18 + ringN * 0.1);
        var yh = Math.sin(theta9) * radius9 * eccentric;
        out.x = 0.5 + xh * 1.05;
        out.y = 0.5 + yh * Math.cos(tilt) * 1.4;
        var corona = Math.pow(0.5 + 0.5 * Math.sin(theta9 * (13 + ringIndex) - t * 0.52 + ringSeed * 9), 8);
        out.alpha = clamp01(0.16 + ridge9 * 0.65 + corona * (0.06 + b.treble * 0.12));
        out.colorMix = clamp01(smoothstep(0.18, 0.84, ringN + Math.sin(theta9) * 0.08));
        out.size = 0.7 + ridge9 * 0.7;
        return out;
      }
      case 'neon-rain': { // Preset 10 NEON DRIZZLE：52 欄雨絲
        var column = Math.floor(u * 52);
        var columnLocal = u * 52 - column;
        var rainSeed = hash11(column * 41.17 + Math.floor(columnLocal * 5) * 7.9);
        var rainSpeed = 0.026 + rainSeed * 0.052 + smoothstep(0.08, 0.76, b.bass) * 0.014;
        var fall = 1 - v + t * rainSpeed + rainSeed * 0.87;
        fall = fall - Math.floor(fall);
        out.x = (column + 0.5) / 52 + (columnLocal - 0.5) * 0.01 +
          Math.sin(t * 0.17 + column * 0.63 + fall * 3.4) * 0.008;
        out.y = fall;
        var dash = Math.pow(0.5 + 0.5 * Math.sin(fall * (52 + rainSeed * 38) - t * 0.32), 10);
        var dropHead = Math.pow(0.5 + 0.5 * Math.sin(fall * 17 + rainSeed * 12), 18);
        out.alpha = clamp01(0.08 + dash * 0.35 + dropHead * (0.2 + b.treble * 0.25));
        out.colorMix = clamp01(smoothstep(0.18, 0.78, rainSeed));
        out.size = 0.7 + dropHead * 0.9;
        return out;
      }
      case 'prism-wings': { // Preset 11 PRISM FLOCK：12 組折紙翼
        var flockIndex = Math.floor(v * 12);
        var wingY = (v * 12 - flockIndex) * 2 - 1;
        var wingX = u * 2 - 1;
        var flockSeed = hash11(flockIndex * 23.73 + 4);
        var gx = (flockIndex % 4) - 1.5;
        var gy = Math.floor(flockIndex / 4) - 1;
        var migrate = t * (0.018 + flockSeed * 0.018);
        var cx = 0.5 + gx * 0.21 + Math.sin(migrate + flockSeed * 8) * 0.04;
        var cy = 0.5 + gy * 0.26 + Math.cos(migrate * 0.83 + flockSeed * 9) * 0.045;
        var ax = Math.abs(wingX);
        var wingMask = 1 - smoothstep(0.72, 1.18, Math.abs(wingY) + ax * 0.38);
        var bodyMask = Math.exp(-Math.pow(wingX / 0.075, 2)) *
          (1 - smoothstep(0.62, 1, Math.abs(wingY)));
        var flap = Math.sin(t * (0.72 + flockSeed * 0.35) + flockIndex * 1.7) *
          (0.34 + b.mid * 0.42 + b.beat * 0.16);
        var lx = Math.sign(wingX || 1) * (0.012 + Math.pow(ax, 0.76) * 0.085);
        var ly = wingY * 0.055 + ax * flap * 0.045;
        var heading = -0.2 + (flockSeed - 0.5) * 0.7;
        var ch = Math.cos(heading), sh = Math.sin(heading);
        out.x = cx + ch * lx - sh * ly;
        out.y = cy + sh * lx + ch * ly;
        out.alpha = clamp01(wingMask * (0.2 + (1 - ax) * 0.4 + b.treble * 0.14) + bodyMask * 0.6);
        out.colorMix = clamp01(smoothstep(-0.8, 0.8, wingX));
        out.size = 0.8 + bodyMask * 0.5;
        return out;
      }
      case 'abyss-bloom': { // Preset 12 ABYSSAL BLOOM：九瓣潮汐花冠
        var bloomR = Math.pow(v, 0.72);
        var bloomTheta = u * 2 * PI + bloomR * 0.72 + t * 0.018;
        var petalWave = 0.5 + 0.5 * Math.cos(bloomTheta * 9 - bloomR * 3.8);
        var bloomDrive = smoothstep(0.06, 0.74, b.bass) * 0.26 + b.beat * 0.1;
        var radiusB = bloomR * (0.46 + bloomDrive * 0.18) * (0.78 + petalWave * 0.34);
        out.x = 0.5 + Math.cos(bloomTheta) * radiusB * 1.15;
        out.y = 0.52 + Math.sin(bloomTheta) * radiusB * 0.82 +
          Math.sin(bloomTheta * 9 - bloomR * 5.4 + t * 0.13) * 0.02 * bloomR;
        var luminous = smoothstep(0.64, 0.98, bloomR) * (0.55 + petalWave * 0.45);
        var filament = Math.pow(0.5 + 0.5 * Math.sin(bloomTheta * 18 + bloomR * 19 - t * 0.26), 7);
        out.alpha = clamp01((0.14 + petalWave * 0.28 + filament * 0.22 + luminous * 0.28) *
          smoothstep(0.01, 0.1, bloomR));
        out.colorMix = clamp01(smoothstep(0.18, 0.88, bloomR + petalWave * 0.1));
        out.size = 0.7 + luminous * 0.7;
        return out;
      }
      case 'skull-particles': { // 原創近似：程序化骷髏剪影（不收 YUI7W 模型資產）
        // 以 rand 散佈取樣點，落在頭顱橢圓/下頜梯形內才顯示；
        // 眼窩/鼻孔為暗區。骨白配色對照原版 skullBaseColors 概念。
        var sx = (r * 2 - 1) * 0.3;
        var sy = (hash11(r * 977.3) * 2 - 1) * 0.42;
        var cranium = Math.pow(sx / 0.26, 2) + Math.pow((sy + 0.1) / 0.3, 2) <= 1;
        var jaw = sy > 0.12 && sy < 0.4 && Math.abs(sx) < 0.17 - (sy - 0.12) * 0.18;
        var eyeL = Math.pow((sx + 0.1) / 0.062, 2) + Math.pow((sy - 0.02) / 0.075, 2) <= 1;
        var eyeR = Math.pow((sx - 0.1) / 0.062, 2) + Math.pow((sy - 0.02) / 0.075, 2) <= 1;
        var nose = Math.abs(sx) < 0.028 && sy > 0.06 && sy < 0.16;
        var sway = Math.sin(t * 0.3) * 0.012;
        var breathe = 1 + b.bass * 0.02 * K + b.beat * 0.01;
        out.x = 0.5 + (sx * breathe + sway) * 1.15;
        out.y = 0.5 + sy * breathe;
        if ((!cranium && !jaw) || eyeL || eyeR || nose) {
          out.alpha = 0;
          return out;
        }
        var teeth = jaw && sy > 0.3 ? (Math.sin(sx * 220) > 0 ? 0.25 : 0) : 0;
        out.alpha = clamp01(0.5 + hash11(r * 331) * 0.4 - teeth + b.treble * 0.1);
        out.colorMix = clamp01(0.25 + hash11(r * 557) * 0.6);
        out.size = 0.8;
        return out;
      }
      case 'sonic-terrain': { // 原創近似：聲波地形（不複製 Ajin 演算法）
        // 網格平面透視＋中心漣漪（漣漪壽命/流星概念僅取意象）；
        // 高度由歌詞脈衝 energy 驅動，冷→暖色對照原版預設色概念。
        var gx2 = u * 2 - 1;
        var depth = v; // 0 近 1 遠
        var dist = Math.hypot(gx2, depth - 0.35);
        var ripple = Math.sin(dist * 14 - t * 2.2) * Math.exp(-dist * 1.6) *
          (0.25 + b.bass * 0.75);
        var height = (Math.sin(gx2 * 5 + t * 0.4) * 0.3 +
          Math.sin(depth * 7 - t * 0.3) * 0.25 + ripple) * 0.09 * K;
        var persp = 0.35 + depth * 0.85;
        out.x = 0.5 + gx2 * 0.62 * persp;
        out.y = 0.88 - depth * 0.62 - height * persp;
        out.alpha = clamp01(0.25 + Math.abs(height) * 4 + b.treble * 0.15);
        out.colorMix = clamp01(0.5 + height * 5);
        out.size = 0.6 + persp * 0.7;
        return out;
      }
      case 'sonic-wallpaper': { // 原創近似：環形頻譜壁紙（不複製 CmzYa 壁紙）
        var bars = 72;
        var barIndex = Math.floor(u * bars);
        var barLocal = u * bars - barIndex;
        var bandPhase = hash11(barIndex * 13.7);
        var level = clamp01(0.25 + b.bass * 0.5 * Math.abs(Math.sin(barIndex * 0.7 + t * 0.8)) +
          b.treble * 0.35 * Math.abs(Math.sin(barIndex * 1.9 - t * 1.6)) +
          b.beat * 0.25 * bandPhase);
        var ang = (barIndex / bars) * 2 * PI + t * 0.05;
        var ringR = 0.2 + v * 0.3 * level;
        out.x = 0.5 + Math.cos(ang) * ringR * 1.25;
        out.y = 0.5 + Math.sin(ang) * ringR;
        out.alpha = clamp01((1 - v * 0.55) * (0.3 + level * 0.6)) *
          (barLocal > 0.15 && barLocal < 0.85 ? 1 : 0.25);
        out.colorMix = clamp01(v * 0.7 + level * 0.3);
        out.size = 0.8;
        return out;
      }
      default:
        out.alpha = 0;
        return out;
    }
  }

  // ---- 歌詞顯示行數（移植 08-lyrics-display-modes.js offsets） ----
  function normalizeLyricDisplayMode(mode) {
    return LYRIC_DISPLAY_MODES.indexOf(mode) !== -1 ? mode : 'cinema';
  }
  function lyricDisplayOffsets(mode) {
    var m = normalizeLyricDisplayMode(mode);
    if (m === 'single') return [0];
    if (m === 'dual') return [0, 1];
    if (m === 'triple') return [-1, 0, 1];
    return [-2, -1, 0, 1, 2]; // cinema 5 行（本專案舞台既有 prev2..next2）
  }

  // ---- 歌詞動態曲線（移植 lyricMotionProfile 參數表） ----
  // softness 對照 lyricMotionSoftness 預設 0.72、範圍 0.15..1.2；
  // hasKaraoke 對照 lyricsHasNativeKaraoke。glitch 參數封頂於
  // 原版 lyricGlitch*Value 範圍；本專案只取 enter/exit/slide/
  // floatAmp/glowLift 套到舞台 CSS 變數，glitch 位移不套用（光敏）。
  function lyricMotionProfile(style, softness, hasKaraoke) {
    var soft = clamp(softness == null ? 0.72 : softness, 0.15, 1.2);
    var profile = {
      style: LYRIC_MOTION_STYLES.indexOf(style) !== -1 && style !== 'inherit'
        ? style : 'glass',
      enter: 0.54, exit: 0.46, slide: 0.34,
      progressEase: hasKaraoke ? 0.34 : 0.18,
      contextDrift: 0.06, edgeBoost: 1, sweep: 0.62, shimmer: 0.24,
      glowLift: 1, floatAmp: 1
    };
    if (profile.style === 'smooth') {
      profile.enter = 0.72; profile.exit = 0.62; profile.slide = 0.24;
      profile.progressEase *= 0.72; profile.contextDrift = 0.03;
      profile.edgeBoost = 0.62; profile.sweep = 0.18; profile.shimmer = 0.05;
      profile.glowLift = 0.74; profile.floatAmp = 0.55;
    } else if (profile.style === 'float') {
      profile.enter = 0.86; profile.exit = 0.76; profile.slide = 0.54;
      profile.progressEase *= 0.66; profile.contextDrift = 0.12;
      profile.edgeBoost = 1.04; profile.sweep = 0.36; profile.shimmer = 0.14;
      profile.glowLift = 1.16; profile.floatAmp = 1.45;
    } else if (profile.style === 'shine') {
      profile.enter = 0.5; profile.exit = 0.44; profile.slide = 0.34;
      profile.progressEase *= 1.02; profile.contextDrift = 0.052;
      profile.edgeBoost = 1.42; profile.sweep = 1.22; profile.shimmer = 0.34;
      profile.glowLift = 1.3; profile.floatAmp = 0.82;
    } else if (profile.style === 'glitch') {
      profile.enter = 0.4; profile.exit = 0.36; profile.slide = 0.3;
      profile.progressEase *= 1.24; profile.contextDrift = 0.035;
      profile.edgeBoost = 1.18; profile.sweep = 0.54; profile.shimmer = 0.28;
      profile.glowLift = 1.18; profile.floatAmp = 0.7;
    } else if (profile.style === 'quick') {
      profile.enter = 0.36; profile.exit = 0.32; profile.slide = 0.22;
      profile.progressEase *= 1.34; profile.contextDrift = 0.034;
      profile.edgeBoost = 0.7; profile.sweep = 0.28; profile.shimmer = 0.1;
      profile.glowLift = 0.86; profile.floatAmp = 0.62;
    } else { // glass
      profile.enter = 0.62; profile.exit = 0.52; profile.slide = 0.38;
      profile.progressEase *= 0.9; profile.contextDrift = 0.066;
      profile.edgeBoost = 1.18; profile.sweep = 0.72; profile.shimmer = 0.22;
      profile.glowLift = 1; profile.floatAmp = 1;
    }
    profile.enter *= soft;
    profile.exit *= soft;
    profile.slide *= clamp(0.8 + soft * 0.35, 0.75, 1.28);
    profile.progressEase = clamp(
      profile.progressEase / clamp(soft, 0.35, 1.2), 0.08, 0.72);
    return profile;
  }

  return {
    STORAGE_KEY: STORAGE_KEY,
    DEFAULT_PRESET: DEFAULT_PRESET,
    PRESETS: PRESETS,
    PRESET_IDS: PRESET_IDS,
    DISPLAY_ORDER: DISPLAY_ORDER,
    LYRIC_DISPLAY_MODES: LYRIC_DISPLAY_MODES,
    LYRIC_MOTION_STYLES: LYRIC_MOTION_STYLES,
    PULSE_MIN_INTERVAL_MS: PULSE_MIN_INTERVAL_MS,
    PULSE_MAX_AMPLITUDE: PULSE_MAX_AMPLITUDE,
    presetById: presetById,
    clamp: clamp,
    clamp01: clamp01,
    hash11: hash11,
    defaultSettings: defaultSettings,
    validateSettings: validateSettings,
    loadSettings: loadSettings,
    saveSettings: saveSettings,
    visualBudget: visualBudget,
    pulseStep: pulseStep,
    bandsFromEnergy: bandsFromEnergy,
    pointFor: pointFor,
    normalizeLyricDisplayMode: normalizeLyricDisplayMode,
    lyricDisplayOffsets: lyricDisplayOffsets,
    lyricMotionProfile: lyricMotionProfile
  };
});
