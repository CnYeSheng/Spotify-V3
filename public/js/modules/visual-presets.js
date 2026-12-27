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
 *     9 月蚀圣环 / 10 雨幕霓虹 / 11 折光蝶群 / 12 深海绽放的位移與配色公式）
 * - 歌詞顯示/動態：public/js/modules/02-visual/08-lyrics-display-modes.js
 *   （顯示行數 offsets、lyricMotionProfile 六種動態曲線參數）
 *
 * 名稱還原（2026-12-27 使用者要求搬得更原版）：預設顯示名/描述
 * 照 presetMeta 原碼（含簡體寫法與英文副名，如「月蚀圣环 ECLIPSE
 * HALO」；原碼寫法與繁體轉寫不同處以原碼為準，見 docs 對照表）。
 * 儲存 id 不變（cover-silk 等），只改顯示名，既有 localStorage
 * 設定不失效。Mineradio 名稱/MR Logo/介面視覺身分資產仍不收，
 * 圖示為本專案原創幾何圖形（不複製 presetIcons）。
 *
 * 第三方作者預設（非 Mineradio 本體授權涵蓋：名稱還原並標示
 * 出處作者，但程式碼/資產不複製，只做原創近似，見 docs）：
 * - 音域回响 Sonic-Topography（作者 Ajin，源自
 *   yin-yizhen/sonic-topography，檔案頭未標授權）原創近似
 * - 音域回响 Wallpaper Engine（作者 CmzYa 壁紙）原創近似
 * - 安魂（骷髏模型署名 YUI7W，模型資產 assets/skull-*.bin 無
 *   授權標示）程序化原創近似，不收模型資產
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
  // name/desc 照 presetMeta 原碼還原（簡體寫法＋英文副名，以原碼為準），
  // formerName 為先前中性名（docs 對照）；id 不變，localStorage 不失效。
  // palette 為 shader vec3 配色換算 hex（多段內插，見 visual-layer）；
  // accent/accent2 為 presetMeta premium 強調色（9..12）或 palette 端點，
  // 供面板圖示著色；coverMix 為封面色混入比例的預設值（shader 中
  // mix(coverColor*係數, 預設色, w) 的封面權重，pointFor 可逐點覆寫）；
  // originalParticles 為原版粒子數（coverResolution 預設 1.55 →
  // grid=round(118*1.55)=183 → 183x183=33489，見
  // 02-visual/04-visual-settings-persistence.js；星河另有背景星河
  // 1400 顆）；baseParticles 為本專案桌機預算上限（效能封頂保留，
  // 不照原版 33489，見 visualBudget 與 docs 差異表）。
  var ORIGINAL_GRID = 183;
  var ORIGINAL_PARTICLES = ORIGINAL_GRID * ORIGINAL_GRID; // 33489
  // shader defaultColor：mix((0.36,0.28,0.72),
  //   mix((0.85,0.55,0.95),(0.45,0.78,0.95),aUv.x), aUv.y)
  var DEFAULT_PALETTE = ['#5c47b8', '#d98cf2', '#73c7f2'];
  var PRESETS = [
    { id: 'cover-silk', index: 0, name: 'emily专辑封面', formerName: '封面絲綢',
      desc: '封面粒子 · 快速入场', origin: 'mineradio',
      accent: '#d98cf2', accent2: '#73c7f2', palette: DEFAULT_PALETTE,
      coverMix: 1, baseParticles: 2600, originalParticles: ORIGINAL_PARTICLES },
    { id: 'tunnel', index: 1, name: '滚筒', formerName: '滾筒',
      desc: '隧道 · 沉浸感', origin: 'mineradio',
      accent: '#d98cf2', accent2: '#73c7f2', palette: DEFAULT_PALETTE,
      coverMix: 1, baseParticles: 2200, originalParticles: ORIGINAL_PARTICLES },
    { id: 'orbit-planet', index: 2, name: '星球', formerName: '星球',
      desc: '星球 · 雕塑感', origin: 'mineradio',
      accent: '#d98cf2', accent2: '#73c7f2', palette: DEFAULT_PALETTE,
      coverMix: 1, baseParticles: 2200, originalParticles: ORIGINAL_PARTICLES },
    { id: 'void', index: 3, name: '虚空', formerName: '虛空',
      desc: '无粒子 · 自定义背景', origin: 'mineradio',
      accent: '#666666', accent2: '#333333', palette: ['#666666', '#333333'],
      coverMix: 0, baseParticles: 0, originalParticles: ORIGINAL_PARTICLES },
    { id: 'vinyl', index: 4, name: '唱片', formerName: '唱片',
      desc: '唱片 · 圆形封面', origin: 'mineradio',
      // 溝槽 vinyl vec3(0.052,0.054,0.058) → 白邊 vec3(0.92,0.94,0.94)
      accent: '#ebf0f0', accent2: '#0d0e0f', palette: ['#0d0e0f', '#ebf0f0'],
      coverMix: 1, baseParticles: 2600, originalParticles: ORIGINAL_PARTICLES },
    { id: 'star-river', index: 5, name: '星河', formerName: '星河',
      desc: '壁纸粒子 · 音乐律动', origin: 'mineradio',
      // aurora (0.52,0.86,1.0)→(0.70,0.58,1.0)；星塵 (0.92,0.97,1.0)
      accent: '#85dbff', accent2: '#b394ff',
      palette: ['#85dbff', '#b394ff', '#ebf7ff'],
      coverMix: 0.27, baseParticles: 2400, originalParticles: ORIGINAL_PARTICLES },
    { id: 'skull-particles', index: 6, name: '安魂', formerName: '骷髏粒子',
      desc: '骷髅·YUI7W · 原創近似', origin: 'third-party-approx',
      author: 'YUI7W（骷髏模型）',
      // skullBaseColors boneA #b8ae98 / boneB #fff4d8（僅配色意象）
      accent: '#b8ae98', accent2: '#fff4d8', palette: ['#b8ae98', '#fff4d8'],
      coverMix: 0.15, baseParticles: 2400, originalParticles: null },
    { id: 'sonic-terrain', index: 7, name: '音域回响 Sonic-Topography',
      formerName: '聲波地形',
      desc: '作者 Ajin · 原創近似', origin: 'third-party-approx',
      author: 'Ajin',
      accent: '#33e6ff', accent2: '#ff3c19', palette: ['#33e6ff', '#ff3c19'],
      coverMix: 0.2, baseParticles: 2400, originalParticles: null },
    { id: 'sonic-wallpaper', index: 8, name: '音域回响 Wallpaper Engine',
      formerName: '聲波壁紙',
      desc: '作者 CmzYa · 原創近似', origin: 'third-party-approx',
      author: 'CmzYa',
      accent: '#ff8a7a', accent2: '#7ac8ff', palette: ['#ff8a7a', '#7ac8ff'],
      coverMix: 0.25, baseParticles: 2000, originalParticles: null },
    { id: 'eclipse-ring', index: 9, name: '月蚀圣环 ECLIPSE HALO',
      formerName: '蝕影光環',
      desc: '黑曜轨道 · 冷金日冕', origin: 'mineradio',
      accent: '#e8c98d', accent2: '#8fd8ff',
      // coldRim (0.48,0.82,1.0) → antiqueGold (0.93,0.72,0.38)
      // → ridge 白 (0.98,0.96,0.88)
      palette: ['#7ad1ff', '#edb861', '#faf5e0'],
      coverMix: 0.2, baseParticles: 2400, originalParticles: ORIGINAL_PARTICLES },
    { id: 'neon-rain', index: 10, name: '雨幕霓虹 NEON DRIZZLE',
      formerName: '霓虹雨絲',
      desc: '城市雨丝 · 色谱残光', origin: 'mineradio',
      accent: '#67efff', accent2: '#ff6bb5',
      // neonA (0.20,0.88,1.0) → neonB (1.0,0.26,0.63)
      // → neonC (1.0,0.72,0.30)
      palette: ['#33e0ff', '#ff42a1', '#ffb84d'],
      coverMix: 0.27, baseParticles: 2200, originalParticles: ORIGINAL_PARTICLES },
    { id: 'prism-wings', index: 11, name: '折光蝶群 PRISM FLOCK',
      formerName: '折光翼群',
      desc: '折纸翼阵 · 光谱迁徙', origin: 'mineradio',
      accent: '#f0d7ff', accent2: '#75e6d1',
      // prismLeft (0.42,0.94,0.82) → prismRight (0.96,0.62,0.92)
      // → 翼尖 (1.0,0.91,0.64)
      palette: ['#6bf0d1', '#f59eeb', '#ffe8a3'],
      coverMix: 0.28, baseParticles: 2000, originalParticles: ORIGINAL_PARTICLES },
    { id: 'abyss-bloom', index: 12, name: '深海绽放 ABYSSAL BLOOM',
      formerName: '深海花冠',
      desc: '生物荧光 · 潮汐花冠', origin: 'mineradio',
      accent: '#75f0d0', accent2: '#8178ff',
      // abyss (0.12,0.58,0.56) → violet (0.38,0.32,0.95)
      // → pearl (0.82,1.0,0.94)
      palette: ['#1f948f', '#6152f2', '#d1fff0'],
      coverMix: 0.23, baseParticles: 2400, originalParticles: ORIGINAL_PARTICLES }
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
  // shader hash11 原式：fract(sin(p*127.1)*43758.5453123)
  function hash11(n) {
    var x = Math.sin(n * 127.1) * 43758.5453123;
    return x - Math.floor(x);
  }
  // snoise 的 Canvas 近似：原版 simplex noise 以 sin 組合替代
  // （頻率/係數照原式，波形不同，差異見 docs）
  function noiseApprox(x, y, z) {
    return Math.sin(x * 1.7 + z) * 0.55 +
      Math.sin(y * 2.3 - z * 0.8 + x * 0.6) * 0.45;
  }

  // ---- 設定（預設值照 Mineradio fxDefaults，
  // 00-state/04-fx-defaults.js；本專案只接 intensity/point/speed
  // 滑桿，其餘原參數記錄於 FX_DEFAULTS 供對照：depth/bloom/
  // twist/scatter/bgFade/colorBoost 無對應 Canvas 渲染路徑，
  // 差異見 docs。lyricDisplayMode 預設 cinema 與舞台五句一致；
  // lyricMotion 原版預設 float，本專案預設 inherit 不改變既有
  // 樣式動畫；preset 原版預設 0，本專案預設 off 不改變外觀） ----
  var FX_DEFAULTS = {
    preset: 0, intensity: 0.85, depth: 0.2, coverResolution: 1.55,
    point: 1.0, speed: 1.0, twist: 0.0, color: 1.10, scatter: 0.0,
    bgFade: 0.20, bloomStrength: 0.62, lyricGlowStrength: 0.28,
    lyricDisplayMode: 'cinema', lyricMotionStyle: 'float',
    lyricMotionSoftness: 0.72, visualTintColor: '#9db8cf',
    lyricColor: '#7ec8d8', lyricHighlightColor: '#fff0b8'
  };
  var LYRIC_DISPLAY_MODES = ['single', 'dual', 'triple', 'cinema'];
  var LYRIC_MOTION_STYLES = ['inherit', 'glass', 'smooth', 'float', 'quick', 'shine', 'glitch'];

  function defaultSettings() {
    return {
      preset: DEFAULT_PRESET,
      intensity: FX_DEFAULTS.intensity,
      opacity: 0.9, // 原版無粒子不透明度滑桿（uAlpha 為入場淡入）
      speed: FX_DEFAULTS.speed,
      point: FX_DEFAULTS.point,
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
  // colorMix 0..1（palette 多段內插位置）、size 相對粒徑、
  // coverUv 封面取樣點、coverMix 逐點封面權重（未設用 preset 值）。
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
      case 'cover-silk': { // Preset 0 SILK：xy 平面（PLANE_SIZE 4.8）、z 涟漪
        // 原式：midN=snoise(pos*1.4,t*0.55)*0.6+snoise(pos*2.8,t*0.85)*0.4
        // midDisp=midN*uMid*0.55*midMask*K、trebleJ=snoise(pos*6.5,
        // t*3.5+aRand*4)*uTreble*0.18*K、bassBreath=snoise(pos*0.35,
        // t*0.4)*uBass*0.42*K、pos.z=ripple*1.30+midDisp+trebleJ+bassBreath
        // （滑鼠推擠/AI 深度/點擊涟漪無對應輸入，不移植）。
        // Canvas 2D 無 z：dispZ 映射為 y 位移（×0.035）＋粒徑/亮度。
        var px0 = (u - 0.5) * 4.8, py0 = (v - 0.5) * 4.8;
        var midN = noiseApprox(px0 * 1.4, py0 * 1.4, t * 0.55) * 0.6 +
          noiseApprox(px0 * 2.8 + 5, py0 * 2.8 - 3, t * 0.85) * 0.4;
        var midMask = 0.55 + 0.45 * noiseApprox(px0 * 0.4, py0 * 0.4, t * 0.18);
        var midDisp = midN * b.mid * 0.55 * midMask * K;
        var trebleJ = noiseApprox(px0 * 6.5, py0 * 6.5, t * 3.5 + r * 4) *
          b.treble * 0.18 * K;
        var bassBreath = noiseApprox(px0 * 0.35, py0 * 0.35, t * 0.4) *
          b.bass * 0.42 * K;
        var dispZ = midDisp + trebleJ + bassBreath;
        out.x = 0.08 + u * 0.84;
        out.y = 0.1 + v * 0.8 - dispZ * 0.035;
        out.alpha = clamp01(0.72 + dispZ * 0.22 + b.treble * 0.12);
        out.size = 1 + clamp(dispZ, -0.6, 0.9) * 0.35;
        // defaultColor mix 權重 aUv.y（u 方向色差由 palette 第三段近似）
        out.colorMix = clamp01(v * 0.75 + u * 0.25);
        out.coverMix = 1; // vColor=mix(defaultColor, coverColor, uHasCover)
        return out;
      }
      case 'tunnel': { // Preset 1 TUNNEL：隧道自旋、flow 向內流動
        // 原式：spin=t*0.12、flow=fract(aUv.y-t*0.08*(1+uBass*0.55))、
        // zPos=(flow-0.5)*9、baseR=2.0-uBass*0.28*K、
        // ripG=sin(angle*5+zPos*1.4+t*2.2)*0.10*(uMid+uTreble)*K、
        // vColor*=0.4+smoothstep(-4.5,4.5,zPos)*0.7。2D 以 flow 作透視。
        var spin = t * 0.12;
        var angle = u * 2 * PI + spin;
        var flow = v - t * 0.08 * (1 + b.bass * 0.55);
        flow = flow - Math.floor(flow);
        var zPos = (flow - 0.5) * 9;
        var baseR = 2.0 - b.bass * 0.28 * K;
        var ripG = Math.sin(angle * 5 + zPos * 1.4 + t * 2.2) *
          0.10 * (b.mid + b.treble) * K;
        var radius = (baseR + ripG) / 4.6 * (0.35 + flow * 0.85);
        out.x = 0.5 + Math.cos(angle) * radius * 1.25;
        out.y = 0.5 + Math.sin(angle) * radius;
        var depthFade = smoothstep(-4.5, 4.5, zPos);
        out.alpha = clamp01((0.4 + depthFade * 0.7) * (0.35 + flow * 0.65));
        out.size = 0.5 + flow * 1.1;
        out.coverUv = [u, flow];
        out.colorMix = clamp01(flow * 0.75 + u * 0.25);
        out.coverMix = 1;
        return out;
      }
      case 'orbit-planet': { // Preset 2 ORBIT：球面經緯＋自轉 yaw
        // 原式：baseR=2.2、trebFlare=snoise(theta*1.5,phi*1.5,t*0.7)
        // *uTreble*0.85*K、bassExpand=uBass*0.35*K、
        // r=baseR*(1+bassExpand)+trebFlare、yaw=t*0.18。
        var theta = u * 2 * PI;
        var phi = (v - 0.5) * PI;
        var trebFlare = noiseApprox(theta * 1.5, phi * 1.5, t * 0.7) *
          b.treble * 0.85 * K;
        var bassExpand = b.bass * 0.35 * K;
        var baseR2 = (2.2 * (1 + bassExpand) + trebFlare) / 2.2 * 0.34;
        var yaw = t * 0.18;
        var px = baseR2 * Math.cos(phi) * Math.cos(theta + yaw);
        var pz = baseR2 * Math.cos(phi) * Math.sin(theta + yaw);
        out.x = 0.5 + px * 1.2;
        out.y = 0.5 - baseR2 * Math.sin(phi);
        out.alpha = 0.3 + smoothstep(-0.34, 0.34, pz) * 0.65;
        out.size = 0.7 + smoothstep(-0.34, 0.34, pz) * 0.6;
        out.colorMix = clamp01(v * 0.75 + u * 0.25);
        out.coverMix = 1;
        return out;
      }
      case 'vinyl': { // Preset 4 VINYL：中央圓形封面＋外圈溝槽＋白邊
        // 原式：p=(aUv-0.5)*5.12、recordR=2.46、coverR=1.18、
        // bassDrive=smoothstep(0.08,0.78,uBass+uBeat*0.82)、
        // highDrive=smoothstep(0.05,0.46,uTreble)；coverResolution
        // 預設 1.55 → hiResGuard=1：groove 頻率 58、fineGroove 92、
        // edge/depth/groove/beat guard 0.38/0.44/0.48/0.36。
        // 旋轉 uVinylSpin 每幀 += dt*(0.40+smoothBass*0.09)，
        // 2D 以 t*(0.40+bass*0.09) 近似（非積分）。
        var p = [(u - 0.5) * 5.12, (v - 0.5) * 5.12];
        var d = Math.hypot(p[0], p[1]);
        var recordR = 2.46, coverR = 1.18;
        var bassDrive = smoothstep(0.08, 0.78, b.bass + b.beat * 0.82);
        var highDrive = smoothstep(0.05, 0.46, b.treble);
        var spinV = t * (0.40 + b.bass * 0.09);
        var cs = Math.cos(spinV), sn = Math.sin(spinV);
        var rp = [cs * p[0] - sn * p[1], sn * p[0] + cs * p[1]];
        var scale = 0.5 / recordR * (1 + bassDrive * 0.012 * 0.36 +
          b.beat * 0.026 * 0.36);
        out.x = 0.5 + rp[0] * scale * 1.15;
        out.y = 0.5 + rp[1] * scale;
        out.alpha = 1 - smoothstep(recordR - 0.02, recordR + 0.05, d);
        var border = Math.exp(-Math.pow((d - coverR) / 0.064, 2)) * 0.38;
        var outerRim = Math.exp(-Math.pow((d - (recordR - 0.05)) / 0.055, 2)) * 0.38;
        var vinylN = clamp01((d - coverR) / (recordR - coverR));
        if (d <= coverR) {
          out.coverUv = [p[0] / (coverR * 2) + 0.5, p[1] / (coverR * 2) + 0.5];
          out.colorMix = 0.9; // 無封面時偏白（coverShade 1.02~1.12）
          out.coverMix = 1;
          out.alpha = clamp01(out.alpha + border * 0.54);
        } else {
          var groove = 0.5 + 0.5 * Math.sin((d - coverR) * 58);
          var fineGroove = 0.5 + 0.5 *
            Math.sin((d - coverR) * 92 + r * 3);
          var angle0 = Math.atan2(p[1], p[0]);
          var tick = smoothstep(0.82, 0.995,
            hash11(Math.floor((angle0 + PI) * 38) + Math.floor(d * 72) * 2.1));
          // vinyl 底色 +0.052*grooveGuard(0.48)*groove
          // +0.026*grooveGuard*fineGroove；白環 max(border*0.92, outerRim*0.26)
          var whiteRing = Math.max(border * 0.92, outerRim * 0.26);
          out.colorMix = clamp01(0.04 + groove * 0.1 + fineGroove * 0.05 +
            whiteRing + tick * highDrive * 0.2);
          // 溝槽僅混入 coverColor*0.32 的 0.18*(1-vinylN)
          out.coverMix = 0.18 * (1 - vinylN) * 0.32;
          out.alpha *= 0.55 + groove * 0.35 + whiteRing * 0.4;
          out.size = 0.8;
        }
        out.alpha = clamp01(out.alpha);
        return out;
      }
      case 'star-river': { // Preset 5 WALLPAPER PULSE：極光緞帶＋星塵
        // 原式：bassGlow=smoothstep(0.07,0.78,uBass)*0.34+uBeat*0.014、
        // midGlow=smoothstep(0.07,0.62,uMid)*0.42、
        // highGlow=smoothstep(0.04,0.46,uTreble)*0.46；
        // lane<0.80 緞帶（bandCoord=warpedLane/0.80*5.65）、
        // flow=fract(aUv.x+t*(0.0034+bandN*0.0038+seed*0.0022)+seed*0.53)、
        // ridge 中心 0.43+(seed-0.5)*0.18 寬 0.25+seed*0.04、
        // vAlpha=(0.18+ridge*0.78+pulseLine*highGlow*0.035
        //   +bassGlow*0.025)*softMask、vColor=mix(cover,aurora,
        //   0.62+ridge*0.22)；lane>=0.80 星塵 twinkle
        //   pow(0.5+0.5*sin(t*(0.24+seed*0.42)+aRand*17),5)、
        //   vAlpha=dust*(0.16+twinkle*0.46+...)。
        // 3D 螺旋座標（spiralRadius 9.2~27、zLayer -23.5~15.5）
        // 以 2D 緞帶投影近似；背景星河 1400 顆不另加（效能封頂）。
        var bassGlow = smoothstep(0.07, 0.78, b.bass) * 0.34 + b.beat * 0.014;
        var highGlow = smoothstep(0.04, 0.46, b.treble) * 0.46;
        if (v < 0.8) {
          var lane = v / 0.8;
          var bandCoord = lane * 5.65;
          var band = Math.floor(bandCoord);
          var local = bandCoord - band;
          var bandN = clamp01((band + 0.5) / 5.65);
          var seed = hash11(band * 19.17 + r * 31);
          var flowX = u + t * (0.0034 + bandN * 0.0038 + seed * 0.0022) +
            seed * 0.53;
          flowX = flowX - Math.floor(flowX);
          var ribbonPhase = flowX * PI * 2 * (0.55 + bandN * 0.24 +
            seed * 0.10) + t * (0.010 + bandN * 0.007) + seed * 5.7;
          out.x = flowX;
          out.y = 0.08 + lane * 0.84 + Math.sin(ribbonPhase) * 0.07 +
            Math.sin(flowX * 6.28 + bandN * 2.2) * 0.04;
          var ridge = Math.exp(-Math.pow(
            (local - (0.43 + (seed - 0.5) * 0.18)) / (0.25 + seed * 0.04), 2));
          var softMask = smoothstep(0.01, 0.12, v) *
            (1 - smoothstep(0.72, 0.81, v));
          var pulseLine = 0.5 + 0.5 * Math.sin(
            ribbonPhase * (1.7 + seed * 0.9) - t * 0.32 + seed * 6);
          out.alpha = clamp01((0.18 + ridge * 0.78 +
            pulseLine * highGlow * 0.035 + bassGlow * 0.025) * softMask);
          out.colorMix = bandN * 0.5; // palette 前半 aurora 兩色
          out.coverMix = 1 - (0.62 + ridge * 0.22);
        } else {
          var q = (v - 0.8) / 0.2;
          var seed2 = hash11(r * 917 + Math.floor(q * 130));
          var drift = u + t * (0.0014 + seed2 * 0.0048) + seed2 * 0.63;
          out.x = drift - Math.floor(drift);
          out.y = hash11(r * 331 + seed2 * 5);
          var twinkle = Math.pow(0.5 + 0.5 *
            Math.sin(t * (0.24 + seed2 * 0.42) + r * 17), 5);
          var dust = smoothstep(0.22, 0.98,
            hash11(r * 661 + Math.floor(q * 160)));
          out.alpha = clamp01(dust * (0.16 + twinkle * 0.46 +
            highGlow * 0.025 + bassGlow * 0.018) * (1 - q * 0.06));
          out.size = 0.6 + twinkle * 0.5;
          out.colorMix = 1; // 星塵色 (0.92,0.97,1.0)
          out.coverMix = 1 - (0.62 + twinkle * 0.14);
        }
        return out;
      }
      case 'eclipse-ring': { // Preset 9 ECLIPSE HALO：8 圈傾斜軌道
        // 原式：theta=aUv.x*2PI+ringIndex*0.47+t*(0.035+ringN*0.026)、
        // eclipseDrive=smoothstep(0.06,0.76,uBass)*0.17+uBeat*0.08、
        // radius=0.92+ringN*3.18+(ringLocal-0.5)*0.24
        //   +eclipseDrive*(0.18+ringN*0.34)、eccentric=0.49+ringN*0.20、
        // xh=cos*radius*(1.18+ringN*0.10)、tilt=-0.34+ringN*0.72、
        // corona=pow(0.5+0.5*sin(theta*(13+ringIndex)-t*0.52
        //   +ringSeed*9),8)、vAlpha=(0.18+ridge*0.74
        //   +corona*(0.08+uTreble*0.18))*smoothstep(0.02,0.14,aUv.y)
        //   *(1-smoothstep(0.93,1,aUv.y))、vColor=mix(cover*0.72,
        //   haloColor,0.62+ridge*0.20)。半徑 /7.6 正規化、zh 併入 y。
        var ringIndex = Math.floor(v * 8);
        var ringLocal = v * 8 - ringIndex;
        var ringN = (ringIndex + 0.5) / 8;
        var ringSeed = hash11(ringIndex * 19.73 + 2.1);
        var theta9 = u * 2 * PI + ringIndex * 0.47 + t * (0.035 + ringN * 0.026);
        var drive = smoothstep(0.06, 0.76, b.bass) * 0.17 + b.beat * 0.08;
        var ridge9 = Math.exp(-Math.pow((ringLocal - 0.5) / (0.17 + ringSeed * 0.045), 2));
        var radius9 = (0.92 + ringN * 3.18 + (ringLocal - 0.5) * 0.24 +
          drive * (0.18 + ringN * 0.34)) / 7.6;
        var eccentric = 0.49 + ringN * 0.2;
        var tilt = -0.34 + ringN * 0.72;
        var xh = Math.cos(theta9) * radius9 * (1.18 + ringN * 0.1);
        var yh = Math.sin(theta9) * radius9 * eccentric;
        var zh = ((ringN - 0.5) * 1.34 +
          Math.sin(theta9 * 2 + ringSeed * 6) * (0.10 + ringN * 0.09)) / 7.6;
        out.x = 0.5 + xh;
        out.y = 0.5 + (yh * Math.cos(tilt) - zh * Math.sin(tilt)) * 1.6;
        var corona = Math.pow(0.5 + 0.5 * Math.sin(theta9 * (13 + ringIndex) - t * 0.52 + ringSeed * 9), 8);
        out.alpha = clamp01((0.18 + ridge9 * 0.74 +
          corona * (0.08 + b.treble * 0.18)) *
          smoothstep(0.02, 0.14, v) * (1 - smoothstep(0.93, 1, v)));
        // coldRim→antiqueGold（smoothstep 0.18..0.84）→ridge 白
        var haloMix = smoothstep(0.18, 0.84, ringN + Math.sin(theta9) * 0.08);
        out.colorMix = clamp01(mix(haloMix * 0.5, 1,
          ridge9 * (0.28 + b.treble * 0.18)));
        out.coverMix = (1 - (0.62 + ridge9 * 0.20)) * 0.72;
        out.size = 0.7 + ridge9 * 0.7;
        return out;
      }
      case 'neon-rain': { // Preset 10 NEON DRIZZLE：52 欄雨絲
        // 原式：rainSeed=hash11(column*41.17+floor(columnLocal*5)*7.9)、
        // rainSpeed=0.026+rainSeed*0.052+smoothstep(0.08,0.76,uBass)*0.014、
        // fall=fract(1-aUv.y+t*rainSpeed+rainSeed*0.87)、
        // xRain=(columnN-0.5)*11.8+(columnLocal-0.5)*0.11、
        // wind=sin(t*0.17+column*0.63+fall*3.4)*(0.08+rainSeed*0.12)、
        // cityDepth=mix(-3.8,2.6,hash11(column*11.3+0.7))、
        // perspective=0.76+smoothstep(-3.8,2.6,cityDepth)*0.34、
        // dash=pow(0.5+0.5*sin(fall*(52+rainSeed*38)-t*0.32),10)、
        // dropHead=pow(0.5+0.5*sin(fall*17+rainSeed*12),18)、
        // vAlpha=(0.09+dash*0.40+dropHead*(0.22+uTreble*0.30))
        //   *(0.58+perspective*0.42)、三色 neonA→B→C、
        // vColor=mix(cover*0.82,rainColor,0.58+dash*0.18)。
        var column = Math.floor(u * 52);
        var columnN = (column + 0.5) / 52;
        var columnLocal = u * 52 - column;
        var rainSeed = hash11(column * 41.17 + Math.floor(columnLocal * 5) * 7.9);
        var rainSpeed = 0.026 + rainSeed * 0.052 + smoothstep(0.08, 0.76, b.bass) * 0.014;
        var fall = 1 - v + t * rainSpeed + rainSeed * 0.87;
        fall = fall - Math.floor(fall);
        var depthSeed = hash11(column * 11.3 + 0.7);
        var perspective = 0.76 + depthSeed * 0.34;
        var wind = Math.sin(t * 0.17 + column * 0.63 + fall * 3.4) *
          (0.08 + rainSeed * 0.12) / 11.8;
        out.x = 0.5 + ((columnN - 0.5) + (columnLocal - 0.5) * 0.11 / 11.8 +
          wind) * perspective;
        out.y = fall;
        var dash = Math.pow(0.5 + 0.5 * Math.sin(fall * (52 + rainSeed * 38) - t * 0.32), 10);
        var dropHead = Math.pow(0.5 + 0.5 * Math.sin(fall * 17 + rainSeed * 12), 18);
        out.x += dropHead * Math.sin(t * 0.8 + rainSeed * 8) * b.treble * 0.055 / 11.8;
        out.alpha = clamp01((0.09 + dash * 0.40 +
          dropHead * (0.22 + b.treble * 0.30)) * (0.58 + perspective * 0.42));
        var rainMix = smoothstep(0.18, 0.78, rainSeed) * 0.5;
        out.colorMix = clamp01(mix(rainMix, 1, smoothstep(0.84, 0.99, rainSeed)));
        out.coverMix = (1 - (0.58 + dash * 0.18)) * 0.82;
        out.size = (0.7 + dropHead * 0.9) * perspective;
        return out;
      }
      case 'prism-wings': { // Preset 11 PRISM FLOCK：12 組折紙翼
        // 原式：flockCenter=(gx*2.42+sin(migrate+seed*8)*0.48,
        // gy*2.10+cos(migrate*0.83+seed*9)*0.36)、
        // migrate=t*(0.018+seed*0.018)、flap=sin(t*(0.72+seed*0.35)
        // +flockIndex*1.7)*(0.34+uMid*0.42+uBeat*0.16)、
        // lx=sign(wingX)*(0.12+pow(ax,0.76)*0.88)、
        // ly=wingY*(0.48+(1-ax)*0.22)、lz=ax*(0.42+flap)
        // +(1-|wingY|)*0.08、heading=-0.20+(seed-0.5)*0.70、
        // vAlpha=wingMask*(0.22+(1-ax)*0.42+uTreble*0.16)+bodyMask*0.68、
        // vColor=mix(cover*0.78,prism,0.60+wingMask*0.18)。
        // 世界座標 ×0.087 正規化；lz（拍翅深度）映射粒徑/alpha。
        var S = 0.087;
        var flockIndex = Math.floor(v * 12);
        var wingY = (v * 12 - flockIndex) * 2 - 1;
        var wingX = u * 2 - 1;
        var flockSeed = hash11(flockIndex * 23.73 + 4);
        var gx = (flockIndex % 4) - 1.5;
        var gy = Math.floor(flockIndex / 4) - 1;
        var migrate = t * (0.018 + flockSeed * 0.018);
        var cx = 0.5 + (gx * 2.42 + Math.sin(migrate + flockSeed * 8) * 0.48) * S;
        var cy = 0.5 - (gy * 2.10 + Math.cos(migrate * 0.83 + flockSeed * 9) * 0.36) * S;
        var ax = Math.abs(wingX);
        var wingMask = 1 - smoothstep(0.72, 1.18, Math.abs(wingY) + ax * 0.38);
        var bodyMask = Math.exp(-Math.pow(wingX / 0.075, 2)) *
          (1 - smoothstep(0.62, 1, Math.abs(wingY)));
        var flap = Math.sin(t * (0.72 + flockSeed * 0.35) + flockIndex * 1.7) *
          (0.34 + b.mid * 0.42 + b.beat * 0.16);
        var lx = Math.sign(wingX || 1) * (0.12 + Math.pow(ax, 0.76) * 0.88) * S;
        var ly = wingY * (0.48 + (1 - ax) * 0.22) * S;
        var heading = -0.2 + (flockSeed - 0.5) * 0.7;
        var ch = Math.cos(heading), sh = Math.sin(heading);
        out.x = cx + ch * lx - sh * ly;
        out.y = cy - (sh * lx + ch * ly) + ax * flap * 0.018;
        out.alpha = clamp01(wingMask * (0.22 + (1 - ax) * 0.42 + b.treble * 0.16) +
          bodyMask * 0.68);
        var prismMix = smoothstep(-0.8, 0.8, wingX) * 0.5;
        out.colorMix = clamp01(mix(prismMix, 1, smoothstep(0.72, 1, ax)));
        out.coverMix = (1 - (0.60 + wingMask * 0.18)) * 0.78;
        out.size = 0.8 + bodyMask * 0.5 + ax * Math.max(0, flap) * 0.35;
        return out;
      }
      case 'abyss-bloom': { // Preset 12 ABYSSAL BLOOM：九瓣潮汐花冠
        // 原式：bloomR=pow(aUv.y,0.72)、theta=aUv.x*2PI+bloomR*0.72
        // +t*0.018、petalWave=0.5+0.5*cos(theta*9-bloomR*3.8)、
        // bloomDrive=smoothstep(0.06,0.74,uBass)*0.26+uBeat*0.10、
        // radius=bloomR*(3.30+bloomDrive)*(0.78+petalWave*0.34)、
        // y=sin*radius*0.82、tilt=-0.30、filament=pow(0.5+0.5*
        // sin(theta*18+bloomR*19-t*0.26),7)、luminousEdge=
        // smoothstep(0.64,0.98,bloomR)*(0.55+petalWave*0.45)、
        // vAlpha=(0.16+petalWave*0.31+filament*0.26+luminous*0.30)
        // *smoothstep(0.01,0.10,bloomR)、vColor=mix(cover*0.72,
        // bloomColor,0.68)。半徑 /7.4 正規化、bowl/petalFold 併入 y。
        var bloomR = Math.pow(v, 0.72);
        var bloomTheta = u * 2 * PI + bloomR * 0.72 + t * 0.018;
        var petalWave = 0.5 + 0.5 * Math.cos(bloomTheta * 9 - bloomR * 3.8);
        var bloomDrive = smoothstep(0.06, 0.74, b.bass) * 0.26 + b.beat * 0.1;
        var radiusB = bloomR * (3.30 + bloomDrive) * (0.78 + petalWave * 0.34) / 7.4;
        var petalFold = Math.sin(bloomTheta * 9 - bloomR * 5.4 + t * 0.13);
        out.x = 0.5 + Math.cos(bloomTheta) * radiusB * 1.15;
        out.y = 0.52 + Math.sin(bloomTheta) * radiusB * 0.82 * Math.cos(-0.30) +
          petalFold * (0.13 + bloomR * 0.47) / 7.4 * 0.5;
        var luminous = smoothstep(0.64, 0.98, bloomR) * (0.55 + petalWave * 0.45);
        var filament = Math.pow(0.5 + 0.5 * Math.sin(bloomTheta * 18 + bloomR * 19 - t * 0.26), 7);
        out.alpha = clamp01((0.16 + petalWave * 0.31 + filament * 0.26 +
          luminous * 0.30) * smoothstep(0.01, 0.1, bloomR));
        var bloomMix = smoothstep(0.18, 0.88, bloomR + petalWave * 0.1) * 0.5;
        out.colorMix = clamp01(mix(bloomMix, 1,
          luminous * (0.32 + b.treble * 0.22)));
        out.coverMix = (1 - 0.68) * 0.72;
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
    FX_DEFAULTS: FX_DEFAULTS,
    ORIGINAL_GRID: ORIGINAL_GRID,
    ORIGINAL_PARTICLES: ORIGINAL_PARTICLES,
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
