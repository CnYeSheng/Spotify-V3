'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');

const LyricStyles = require('../public/js/modules/lyric-styles.js');
const {
  GROUPS,
  STYLES,
  ALL_STYLES,
  getStyle,
  isImplemented,
  intensityParams,
  splitSections,
  sectionIndexAt,
  backdropForSection,
  seededScatter,
  quantizeProgress,
  revealedCount,
  particleBudget,
  clockAngles,
  needsWordSpace,
  wordTokenTexts,
  isFullscreenStageActive,
  isStageStyleId,
  settingsForFullscreenToggle,
  cssUrlValue,
  DEFAULT_FULLSCREEN_STAGE,
  DEFAULT_STAGE_STYLE_ID,
  stageIndexForTime,
  validateSettings,
  parseSettings,
  loadSettings,
  saveSettings,
  STORAGE_KEY
} = LyricStyles;

test('註冊表完整性：盤點 118 列 + 經典列表 = 119 列，119 implemented / 0 planned，id 唯一', () => {
  assert.equal(STYLES.length, 123, '盤點應為 118 列（原 44 + 擴充 67 + 截圖 7）');
  assert.equal(ALL_STYLES.length, 124, '加上本專案經典列表共 119 列');

  const ids = ALL_STYLES.map(s => s.id);
  assert.equal(new Set(ids).size, ids.length, 'id 必須唯一');

  const implemented = ALL_STYLES.filter(s => s.status === 'implemented');
  assert.equal(implemented.length, 124, '共 119 implemented（經典列表 + 第一至四批各 5 + 第五批 2 + 第六批 6 + 第七批 5 + 第八批 6 + 第九批 5 + 第十批 6 + 第十一批 6 + 第十二批 6 + 第十三批 5 + 第十四批 6 + 第十五批 5 + 第十六批 6 + 第十七批 5 + 第十八批 6 + 第十九批 5 + 第二十批 6 + 第二十一批 5 + 第二十二批 7）');
  assert.deepEqual(
    implemented.map(s => s.id).sort(),
    ['abyss-specimen', 'aurora', 'ayu', 'backdrop', 'bilingual-ruby', 'bioluminescence', 'blank-stage', 'block-wall', 'blood-moon-crows', 'blueprint', 'bopo-white-paper', 'candy-flight', 'cassette-98', 'chainsaw-sparks', 'chorus', 'classic', 'clean-screen', 'clockwork', 'cloud-steps', 'cobalt-grid', 'cocteau-dreams',
     'code-rain', 'color-newspaper', 'condensed-color', 'confide', 'convex-lens-theatre', 'css-cube', 'dada-collage', 'dark-industrial-archive', 'darkroom', 'doomsday-viaduct', 'dopamine', 'dynamic-wave-glow', 'electro-etch', 'embers', 'film-noir', 'fireworks', 'fl-track-deck', 'flipbook-theatre', 'floating-name', 'flowing-captions', 'flowing-captions-full', 'flowing-captions-simple', 'four-seasons-path', 'frost-crystal', 'glaze-realm', 'glitch-channel', 'glitter-flow', 'glow-emoji-pile', 'go-code-lyrics', 'hanabi-lizi', 'handwriting',
     'heavy-word', 'huajian', 'huayu', 'hz52', 'interstellar', 'iron-time', 'jizura-pv', 'jump-jump', 'kinetic-lab', 'kinetic-typesetting', 'kotonoha', 'last-metro', 'letterpress', 'light-painting', 'loop', 'lumen-flow', 'macro-terminal-cinema', 'mega-screen', 'metaphor', 'mindscape',
     'mirror-stage', 'mirror-tide', 'miside-drop', 'mist-note', 'misty-jiangnan', 'molten-iron-fireworks', 'monet', 'moon-steps', 'motion-path', 'neon-rain-alley', 'non-euclidean-portal', 'optical-slit', 'paper-flash', 'particle-lyrics', 'perler-workshop', 'pixel-journey', 'pixel-odyssey', 'polarity-typesetting', 'pop-halftone', 'quiet-snow', 'raster-word-realm', 'room', 'sent', 'sent-ios26', 'signal-tear', 'sonnet', 'soundtrack-lockmirror', 'spatial-glass', 'spatial-wandering-line', 'spring-verse',
     'star-tide', 'star-trail-tracking', 'stargazing', 'stillness', 'sunset-highway', 'suspended-balance', 'sweet-lyrics', 'swiss-collage', 'teleprompter', 'text-flash', 'thunder-anvil', 'timebreak-blade', 'townscape', 'tuning', 'tunnel-headlight', 'underwater-classroom', 'vinyl', 'voxel-arcade', 'washi-poem-mirror', 'wave-glow', 'weightless-architecture', 'word-tide']
  );

  assert.ok(STYLES.every(s => s.name !== '名稱待確認'), '118 列名稱已全數盤點補齊');
  const builtin = STYLES.filter(s => s.origin === 'folia-builtin');
  const mod = STYLES.filter(s => s.origin === 'folia-mod');
  assert.equal(builtin.length, 19, 'Folia 內建 19 種（v0.7.22 的 15 + 霧箋/町景/隱喻/調諧）');
  assert.equal(mod.length, 104, '模組樣式 99 種（原已知 3 + 市場補齊 22 + 擴充盤點 67 + 截圖 7）');
  const planned = STYLES.filter(s => s.status === 'planned');
  assert.equal(planned.length, 0, '擴充盤點 planned 歸零（67 - 第十批 6 - 第十一批 6 - 第十二批 6 - 第十三批 5 - 第十四批 6 - 第十五批 5 - 第十六批 6 - 第十七批 5 - 第十八批 6 - 第十九批 5 - 第二十批 6 - 第二十一批 5 = 0），面板無「即將推出」殘留');
  for (const style of planned) {
    assert.equal(style.origin, 'folia-mod', `${style.id} 擴充盤點來源應為 folia-mod`);
    assert.ok(style.concept.startsWith('推想：'), `${style.id} 概念應標明推想`);
    assert.ok(!isImplemented(style.id), `${style.id} planned 不可選`);
    assert.equal(validateSettings({ styleId: style.id }).styleId, 'classic',
      `${style.id} planned 不可被選入設定`);
  }

  for (const style of ALL_STYLES) {
    assert.ok(style.id && style.name && style.concept, `${style.id} 缺欄位`);
    assert.ok(['implemented', 'planned'].includes(style.status), `${style.id} 狀態不合法`);
    assert.ok(GROUPS.includes(style.group), `${style.id} 分組不在六組內：${style.group}`);
  }
  assert.equal(getStyle('classic').name, '經典列表');
  assert.equal(getStyle('backdrop').name, '換景');
  assert.equal(getStyle('nope'), null);
  assert.ok(isImplemented('lumen-flow'));
  for (const id of ['floating-name', 'confide', 'sonnet', 'teleprompter', 'kinetic-lab']) {
    assert.ok(isImplemented(id), `第二批 ${id} 應可選`);
  }
  for (const id of ['tuning', 'condensed-color', 'light-painting', 'fireworks', 'stillness']) {
    assert.ok(isImplemented(id), `第三批 ${id} 應可選`);
  }
  for (const id of ['mist-note', 'townscape', 'monet', 'clockwork', 'chorus']) {
    assert.ok(isImplemented(id), `第四批 ${id} 應可選`);
  }
  for (const id of ['loop', 'mirror-stage']) {
    assert.ok(isImplemented(id), `第五批 ${id} 應可選`);
  }
  for (const id of ['huayu', 'vinyl', 'mega-screen', 'stargazing', 'wave-glow', 'letterpress']) {
    assert.ok(isImplemented(id), `第六批 ${id} 應可選`);
  }
  for (const id of ['word-tide', 'text-flash', 'flowing-captions', 'spring-verse', 'clean-screen']) {
    assert.ok(isImplemented(id), `第七批 ${id} 應可選`);
  }
  for (const id of ['star-tide', 'code-rain', 'quiet-snow', 'embers', 'interstellar', 'particle-lyrics']) {
    assert.ok(isImplemented(id), `第八批 ${id} 應可選`);
  }
  for (const id of ['moon-steps', 'glitter-flow', 'candy-flight', 'glitch-channel', 'pixel-journey']) {
    assert.ok(isImplemented(id), `第九批 ${id} 應可選`);
  }
  for (const id of ['hz52', 'aurora', 'huajian', 'dopamine', 'miside-drop', 'iron-time']) {
    assert.equal(validateSettings({ styleId: id, intensity: 'normal' }).styleId, id, `第十批 ${id} 可選入設定`);
  }
  for (const id of ['hz52', 'aurora', 'huajian', 'dopamine', 'miside-drop', 'iron-time']) {
    assert.ok(isImplemented(id), `第十批 ${id} 應可選`);
  }
  for (const id of ['jizura-pv', 'ayu', 'sent', 'sent-ios26', 'sweet-lyrics', 'css-cube', 'electro-etch']) {
    assert.equal(validateSettings({ styleId: id, intensity: 'normal' }).styleId, id, `第十一批 ${id} 可選入設定`);
    assert.ok(isImplemented(id), `第十一批 ${id} 應可選`);
  }
  assert.ok(!isImplemented('nope'));
});

test('段落切分：間奏/空行斷段、時間間隔斷段、未同步不亂切', () => {
  const lines = [
    { time: 0, endTime: 3000, text: '第一句' },
    { time: 3000, endTime: 6000, text: '第二句' },
    { time: 6000, endTime: 10000, text: '間奏', isInterlude: true },
    { time: 10000, endTime: 13000, text: '第三句' },
    { time: 13000, endTime: 16000, text: '第四句' },
    // 間隔 14 秒 > 7 秒門檻，斷段
    { time: 30000, endTime: 33000, text: '第五句' },
    { time: 33000, endTime: 36000, text: '' },
    { time: 36000, endTime: 39000, text: '第六句' }
  ];
  const sections = splitSections(lines);
  assert.deepEqual(sections.map(s => s.lineIndexes), [[0, 1], [3, 4], [5], [7]]);
  assert.equal(sectionIndexAt(sections, 0), 0);
  assert.equal(sectionIndexAt(sections, 4), 1);
  assert.equal(sectionIndexAt(sections, 2), -1, '間奏行不屬於任何段落');
  assert.equal(sectionIndexAt(sections, 99), -1);

  // 自訂門檻：間隔 14 秒在 gapMs=20000 時不斷段（間奏/空行仍斷）
  const relaxed = splitSections(lines, { gapMs: 20000 });
  assert.deepEqual(relaxed.map(s => s.lineIndexes), [[0, 1], [3, 4, 5], [7]]);

  // 沒有時間的歌詞：只看間奏/空行
  const plain = splitSections([{ text: 'a' }, { text: 'b' }, { text: '', isInterlude: true }, { text: 'c' }]);
  assert.deepEqual(plain.map(s => s.lineIndexes), [[0, 1], [3]]);

  assert.deepEqual(splitSections([]), []);
  assert.deepEqual(splitSections(null), []);
  assert.deepEqual(splitSections([{ text: '間奏', isInterlude: true }]), []);
});

test('換景布景輪換：三布景循環、轉場交替、未知段落退回布景 0', () => {
  assert.deepEqual(backdropForSection(0), { backdrop: 0, transition: 'diagonal' });
  assert.deepEqual(backdropForSection(1), { backdrop: 1, transition: 'fade' });
  assert.deepEqual(backdropForSection(2), { backdrop: 2, transition: 'diagonal' });
  assert.deepEqual(backdropForSection(3), { backdrop: 0, transition: 'fade' });
  assert.deepEqual(backdropForSection(-1), { backdrop: 0, transition: 'diagonal' });
  assert.deepEqual(backdropForSection(undefined), { backdrop: 0, transition: 'diagonal' });
});

test('強度參數：calm < normal < chaotic，未知值退回 normal', () => {
  const calm = intensityParams('calm');
  const normal = intensityParams('normal');
  const chaotic = intensityParams('chaotic');
  assert.ok(calm.motionScale < normal.motionScale && normal.motionScale < chaotic.motionScale);
  assert.ok(calm.transitionMs > normal.transitionMs && normal.transitionMs > chaotic.transitionMs);
  assert.ok(calm.scatter < normal.scatter && normal.scatter < chaotic.scatter);
  assert.ok(calm.glow < normal.glow && normal.glow < chaotic.glow);
  assert.equal(intensityParams('wild').intensity, 'normal');
  assert.equal(intensityParams(undefined).intensity, 'normal');
  for (const p of [calm, normal, chaotic]) {
    for (const key of ['motionScale', 'transitionMs', 'scatter', 'glow', 'floatPx', 'enterScale', 'rotateDeg']) {
      assert.ok(Number.isFinite(p[key]), `${p.intensity}.${key} 必須是有限數`);
    }
  }
});

test('設定驗證：預設 classic、未知樣式退回、強度與透明開關正規化', () => {
  assert.deepEqual(validateSettings(null), { styleId: 'classic', intensity: 'normal', transparentBackdrop: false, fullscreenStage: true, lastStageStyleId: 'lumen-flow' });
  assert.deepEqual(validateSettings({}), { styleId: 'classic', intensity: 'normal', transparentBackdrop: false, fullscreenStage: true, lastStageStyleId: 'lumen-flow' });
  assert.deepEqual(
    validateSettings({ styleId: 'backdrop', intensity: 'chaotic', transparentBackdrop: true, fullscreenStage: true }),
    { styleId: 'backdrop', intensity: 'chaotic', transparentBackdrop: true, fullscreenStage: true, lastStageStyleId: 'backdrop' }
  );
  for (const id of ['floating-name', 'confide', 'sonnet', 'teleprompter', 'kinetic-lab']) {
    assert.equal(validateSettings({ styleId: id, intensity: 'chaotic' }).styleId, id, `第二批 ${id} 可選入設定`);
  }
  for (const id of ['tuning', 'condensed-color', 'light-painting', 'fireworks', 'stillness']) {
    assert.equal(validateSettings({ styleId: id, intensity: 'calm' }).styleId, id, `第三批 ${id} 可選入設定`);
  }
  for (const id of ['mist-note', 'townscape', 'monet', 'clockwork', 'chorus']) {
    assert.equal(validateSettings({ styleId: id, intensity: 'normal' }).styleId, id, `第四批 ${id} 可選入設定`);
  }
  for (const id of ['loop', 'mirror-stage']) {
    assert.equal(validateSettings({ styleId: id, intensity: 'normal' }).styleId, id, `第五批 ${id} 可選入設定`);
  }
  for (const id of ['huayu', 'vinyl', 'mega-screen', 'stargazing', 'wave-glow', 'letterpress']) {
    assert.equal(validateSettings({ styleId: id, intensity: 'normal' }).styleId, id, `第六批 ${id} 可選入設定`);
  }
  for (const id of ['word-tide', 'text-flash', 'flowing-captions', 'spring-verse', 'clean-screen']) {
    assert.equal(validateSettings({ styleId: id, intensity: 'normal' }).styleId, id, `第七批 ${id} 可選入設定`);
  }
  for (const id of ['star-tide', 'code-rain', 'quiet-snow', 'embers', 'interstellar', 'particle-lyrics']) {
    assert.equal(validateSettings({ styleId: id, intensity: 'normal' }).styleId, id, `第八批 ${id} 可選入設定`);
  }
  for (const id of ['moon-steps', 'glitter-flow', 'candy-flight', 'glitch-channel', 'pixel-journey']) {
    assert.equal(validateSettings({ styleId: id, intensity: 'normal' }).styleId, id, `第九批 ${id} 可選入設定`);
  }
  assert.equal(validateSettings({ styleId: 'not-a-style' }).styleId, 'classic', '未知樣式不可被選入設定');
  assert.equal(validateSettings({ styleId: 'nope' }).styleId, 'classic');
  assert.equal(validateSettings({ intensity: 'wild' }).intensity, 'normal');
  assert.equal(validateSettings({ transparentBackdrop: 'yes' }).transparentBackdrop, false, '只接受布林 true');
  assert.equal(validateSettings({ transparentBackdrop: 1 }).transparentBackdrop, false);

  assert.deepEqual(parseSettings('{"styleId":"mindscape","intensity":"calm"}'),
    { styleId: 'mindscape', intensity: 'calm', transparentBackdrop: false, fullscreenStage: true, lastStageStyleId: 'mindscape' });
  assert.equal(parseSettings('not json').styleId, 'classic');
  assert.equal(parseSettings('').styleId, 'classic');
  assert.equal(parseSettings(null).styleId, 'classic');
});

test('設定讀寫：localStorage key、往返一致、壞 storage 不丟例外', () => {
  const store = new Map();
  const storage = {
    getItem: k => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, v)
  };
  assert.equal(loadSettings(storage).styleId, 'classic', '未存過時用預設');
  const saved = saveSettings(storage, { styleId: 'cloud-steps', intensity: 'calm', transparentBackdrop: true, fullscreenStage: true });
  assert.deepEqual(saved, { styleId: 'cloud-steps', intensity: 'calm', transparentBackdrop: true, fullscreenStage: true, lastStageStyleId: 'cloud-steps' });
  assert.ok(store.has(STORAGE_KEY));
  assert.deepEqual(loadSettings(storage), saved);

  // 存入未知樣式會被正規化成 classic
  saveSettings(storage, { styleId: 'not-a-style' });
  assert.equal(loadSettings(storage).styleId, 'classic');

  const broken = { getItem: () => { throw new Error('denied'); }, setItem: () => { throw new Error('denied'); } };
  assert.equal(loadSettings(broken).styleId, 'classic');
  assert.equal(saveSettings(broken, { styleId: 'metaphor' }).styleId, 'metaphor');
  assert.equal(loadSettings(null).styleId, 'classic');
});

test('散布穩定且有界、進度量化夾住範圍', () => {
  const a = seededScatter(3, 10);
  const b = seededScatter(3, 10);
  assert.deepEqual(a, b, '同字序同種子必須穩定');
  assert.notDeepEqual(seededScatter(4, 10), a);
  for (let i = 0; i < 50; i++) {
    const s = seededScatter(i, 7);
    assert.ok(s.x >= -1 && s.x <= 1 && s.y >= -1 && s.y <= 1);
    assert.ok(s.rotate >= -6 && s.rotate <= 6);
    assert.ok(s.scale >= 0.9 && s.scale <= 1.15);
  }
  assert.equal(quantizeProgress(0.512, 20), 0.5);
  assert.equal(quantizeProgress(1.4, 20), 1);
  assert.equal(quantizeProgress(-0.2, 20), 0);
  assert.equal(quantizeProgress(NaN, 20), 0);
});

test('無逐字退化揭示數：進度量化換算字元數、夾住範圍、空行安全', () => {
  assert.equal(revealedCount(0, 10), 0);
  assert.equal(revealedCount(0.5, 10), 5);
  assert.equal(revealedCount(1, 10), 10);
  assert.equal(revealedCount(1.4, 10), 10, '進度超過 1 夾住');
  assert.equal(revealedCount(-0.3, 10), 0, '進度為負夾住');
  assert.equal(revealedCount(NaN, 10), 0);
  assert.equal(revealedCount(0.5, 0), 0, '無字元不揭示');
  assert.equal(revealedCount(0.5, -3), 0);
  // 量化到 5% 格：0.512 與 0.5 同格，揭示數相同（DOM 不無謂更新）
  assert.equal(revealedCount(0.512, 40), revealedCount(0.5, 40));
  // 單調不減：進度增加揭示數不倒退
  let prev = 0;
  for (let p = 0; p <= 1.0001; p += 0.05) {
    const n = revealedCount(p, 37);
    assert.ok(n >= prev && n <= 37);
    prev = n;
  }
});

test('花火粒子預算：強度遞增、手機降載、reduced-motion 歸零、DPR 封頂', () => {
  const calm = particleBudget('calm', 1280, false);
  const normal = particleBudget('normal', 1280, false);
  const chaotic = particleBudget('chaotic', 1280, false);
  assert.ok(calm.maxParticles < normal.maxParticles && normal.maxParticles < chaotic.maxParticles);
  assert.ok(calm.burstParticles < normal.burstParticles && normal.burstParticles < chaotic.burstParticles);
  assert.ok(calm.dprCap <= 1.5 && normal.dprCap <= 2 && chaotic.dprCap <= 2, 'DPR 必須封頂');
  const phone = particleBudget('chaotic', 390, false);
  assert.ok(phone.maxParticles < chaotic.maxParticles, '窄螢幕粒子上限降載');
  assert.ok(phone.burstParticles < chaotic.burstParticles && phone.burstParticles >= 6);
  assert.deepEqual(particleBudget('chaotic', 390, true),
    { maxParticles: 0, burstParticles: 0, dprCap: 1 }, 'reduced-motion 不放粒子');
  assert.deepEqual(particleBudget('wild', 1280, false), normal, '未知強度退回 normal');
  assert.equal(particleBudget('normal', NaN, false).maxParticles, normal.maxParticles, '寬度未知不降載');
});

test('時計指針角度：秒針本句跳格、分針全曲一圈、時針一刻度、未知長度退回句序', () => {
  // 本句一半、全曲四分之一
  const a = clockAngles({ nowMs: 30000, lineStartMs: 28000, lineEndMs: 32000, songDurationMs: 120000, lineIndex: 9, totalLines: 40 });
  assert.equal(a.lineProgress, 0.5);
  assert.equal(a.songProgress, 0.25);
  assert.equal(a.secondDeg, 180);
  assert.equal(a.minuteDeg, 90);
  assert.equal(a.hourDeg, 7.5);
  // 秒針量化到 60 格（6 度一格）：格內不動、跨格跳一格
  const base = { lineStartMs: 0, lineEndMs: 60000, songDurationMs: 60000 };
  assert.equal(clockAngles({ ...base, nowMs: 400 }).secondDeg, 0);
  assert.equal(clockAngles({ ...base, nowMs: 600 }).secondDeg, 6);
  assert.equal(clockAngles({ ...base, nowMs: 1400 }).secondDeg, 6);
  // 夾住範圍：句前/句後、全曲結束
  assert.equal(clockAngles({ ...base, nowMs: -5000 }).secondDeg, 0);
  const done = clockAngles({ ...base, nowMs: 999999 });
  assert.equal(done.lineProgress, 1);
  assert.equal(done.songProgress, 1);
  assert.equal(done.minuteDeg, 360);
  assert.equal(done.hourDeg, 30);
  // 歌曲長度未知：以句序估算全曲進度
  const est = clockAngles({ nowMs: 5000, lineStartMs: 4000, lineEndMs: 6000, songDurationMs: 0, lineIndex: 9, totalLines: 40 });
  assert.equal(est.songProgress, 9.5 / 40);
  assert.equal(est.minuteDeg, (9.5 / 40) * 360);
  // 全無資料/壞輸入：停在 0 度不丟例外
  for (const bad of [null, undefined, {}, { nowMs: NaN, lineStartMs: 'x', lineEndMs: null }]) {
    const z = clockAngles(bad);
    assert.deepEqual([z.lineProgress, z.songProgress, z.secondDeg, z.minuteDeg, z.hourDeg], [0, 0, 0, 0, 0]);
  }
  // 句起訖不合法（end <= start）：秒針停在 0，分針仍走全曲
  const odd = clockAngles({ nowMs: 60000, lineStartMs: 5000, lineEndMs: 5000, songDurationMs: 120000 });
  assert.equal(odd.secondDeg, 0);
  assert.equal(odd.minuteDeg, 180);
});

test('stageIndexForTime：連續時間餵入時舞台目前句持續推進（凍結回歸）', () => {
  const lines = [
    { time: 1000, text: '第一句', words: [{ time: 1000, duration: 500, text: '第' }, { time: 1500, duration: 500, text: '一' }] },
    { time: 3000, text: '第二句' },
    { time: 5500, text: '第三句' },
    { time: 9000, text: '第四句' }
  ];
  // 模擬舞台自驅時鐘每 120ms 餵入：索引應單調推進、逐句經過，不停在切換當下
  const seen = [];
  for (let now = 0; now <= 10000; now += 120) {
    const idx = stageIndexForTime(lines, now, { lyricsType: 'synced' });
    if (seen[seen.length - 1] !== idx) seen.push(idx);
  }
  assert.deepEqual(seen, [-1, 0, 1, 2, 3], '索引應依序經過 -1→0→1→2→3');
  // 200ms 提前量與列表一致：句前 200ms 內已切到該句
  assert.equal(stageIndexForTime(lines, 2800, { lyricsType: 'synced' }), 1);
  assert.equal(stageIndexForTime(lines, 2799, { lyricsType: 'synced' }), 0);
  // seek 回跳：索引跟著時間回去，不被舊索引黏住
  assert.equal(stageIndexForTime(lines, 1200, { lyricsType: 'synced' }), 0);
  // 無時間行跳過、不丟例外
  const messy = [{ text: '無時間' }, { time: 2000, text: '有時間' }, { time: 'x', text: '壞時間' }];
  assert.equal(stageIndexForTime(messy, 5000, { lyricsType: 'synced' }), 1);
  // plain 歌詞以歌曲長度估算推進
  const plain = [{ text: 'a' }, { text: 'b' }, { text: 'c' }, { text: 'd' }];
  assert.equal(stageIndexForTime(plain, 500, { lyricsType: 'plain', durationMs: 4000 }), 0);
  assert.equal(stageIndexForTime(plain, 2500, { lyricsType: 'plain', durationMs: 4000 }), 2);
  assert.equal(stageIndexForTime(plain, 99999, { lyricsType: 'plain', durationMs: 4000 }), 3);
  // 無法推導回 -1（呼叫端退回既有索引），壞輸入不丟例外
  assert.equal(stageIndexForTime(plain, 1000, { lyricsType: 'plain', durationMs: 0 }), -1);
  assert.equal(stageIndexForTime([], 1000, {}), -1);
  assert.equal(stageIndexForTime(null, NaN, null), -1);
});

test('詞間空白：英文 token 拼接還原含空白整句、中文逐字不補、標點規則', () => {
  // 使用者截圖案例：token 被 trim 後黏在一起
  const ghost = ['There', 'is', 'a', 'ghost', 'inside', 'me'];
  assert.equal(wordTokenTexts(ghost).join(''), 'There is a ghost inside me');
  assert.equal(wordTokenTexts(ghost.map(text => ({ text }))).join(''),
    'There is a ghost inside me', '物件 token 同樣還原');
  // token 原本帶空白（前/後/純空白 token）結果一致，不重複補
  assert.equal(wordTokenTexts(['There ', ' is', 'a ', ' ', 'ghost', 'inside ', 'me']).join(''),
    'There is a ghost inside me');
  // 中文逐字不補空白，避免整句被撐開
  assert.equal(wordTokenTexts(['我', '愛', '你']).join(''), '我愛你');
  assert.equal(wordTokenTexts(['夜', '空', '中', '的', '星']).join(''), '夜空中的星');
  // 中英相鄰補空白；標點開頭不補、句讀後補、連字號/斜線不補
  assert.equal(wordTokenTexts(['我', 'love', '你']).join(''), '我 love 你');
  assert.equal(wordTokenTexts(['hello,', 'world', '!']).join(''), 'hello, world!');
  assert.equal(wordTokenTexts(["don't", 'stop']).join(''), "don't stop");
  assert.equal(wordTokenTexts(['well-', 'known']).join(''), 'well-known');
  assert.equal(wordTokenTexts(['and', '/', 'or']).join(''), 'and/or');
  assert.equal(wordTokenTexts(['(hello', ')']).join(''), '(hello)');
  assert.equal(wordTokenTexts(['2026', '年']).join(''), '2026 年');
  // 空/壞輸入安全
  assert.deepEqual(wordTokenTexts(null), []);
  assert.deepEqual(wordTokenTexts([]), []);
  assert.equal(wordTokenTexts(['', ' ', null]).join(''), '');
  assert.equal(needsWordSpace('ghost', 'inside'), true);
  assert.equal(needsWordSpace('我', '愛'), false);
  assert.equal(needsWordSpace('word', ','), false);
  assert.equal(needsWordSpace('', 'word'), false);
  assert.equal(needsWordSpace('word', ''), false);
});

test('全螢幕舞台設定：預設開、舊設定缺欄位視為開、只有布林 false 關閉', () => {
  assert.equal(DEFAULT_FULLSCREEN_STAGE, true);
  assert.equal(validateSettings(null).fullscreenStage, true, '無設定預設開');
  assert.equal(validateSettings({}).fullscreenStage, true, '空設定預設開');
  // 舊版存下的設定沒有 fullscreenStage 欄位，升級後視為開
  assert.equal(parseSettings('{"styleId":"backdrop","intensity":"normal","transparentBackdrop":false}').fullscreenStage,
    true, '舊設定相容：缺欄位視為開');
  assert.equal(validateSettings({ fullscreenStage: true }).fullscreenStage, true);
  assert.equal(validateSettings({ fullscreenStage: false }).fullscreenStage, false, '明確關閉');
  for (const bad of ['false', 0, null, undefined, 'no']) {
    assert.equal(validateSettings({ fullscreenStage: bad }).fullscreenStage, true,
      `非布林 false（${String(bad)}）不誤關`);
  }
  // 持久化往返：關閉後讀回仍關閉
  const store = new Map();
  const storage = {
    getItem: k => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, v)
  };
  saveSettings(storage, { styleId: 'loop', intensity: 'normal', fullscreenStage: false });
  assert.equal(loadSettings(storage).fullscreenStage, false);
  assert.equal(loadSettings(storage).styleId, 'loop');
  saveSettings(storage, { styleId: 'loop' });
  assert.equal(loadSettings(storage).fullscreenStage, true, '未指定時寫回預設開');
});

test('全螢幕舞台啟用判斷：開關開＋舞台樣式才啟用，classic/關閉不啟用', () => {
  assert.equal(isFullscreenStageActive({ styleId: 'backdrop' }), true, '舞台樣式預設全螢幕');
  assert.equal(isFullscreenStageActive({ styleId: 'loop', fullscreenStage: true }), true);
  assert.equal(isFullscreenStageActive({ styleId: 'loop', fullscreenStage: false }), false, '關開關恢復原版面');
  assert.equal(isFullscreenStageActive({ styleId: 'classic' }), false, 'classic 不全螢幕');
  assert.equal(isFullscreenStageActive({ styleId: 'classic', fullscreenStage: true }), false);
  assert.equal(isFullscreenStageActive({ styleId: 'not-a-style' }), false, '未知樣式退回 classic 不啟用');
  assert.equal(isFullscreenStageActive(null), false);
  assert.equal(isFullscreenStageActive(undefined), false);
  // 118 種舞台樣式全數可在全螢幕啟用
  for (const style of ALL_STYLES.filter(s => s.status === 'implemented' && s.id !== 'classic')) {
    assert.equal(isFullscreenStageActive({ styleId: style.id }), true, `${style.id} 應可全螢幕`);
  }
});

test('lastStageStyleId 驗證：記住上次舞台樣式、舊設定相容、不合法退回流光', () => {
  assert.equal(DEFAULT_STAGE_STYLE_ID, 'lumen-flow');
  assert.ok(isStageStyleId('lumen-flow') && isStageStyleId('loop'));
  assert.ok(!isStageStyleId('classic') && !isStageStyleId('not-a-style') && !isStageStyleId(null));
  // 舊設定缺欄位：classic 退回流光、舞台樣式以目前為準
  assert.equal(validateSettings({ styleId: 'classic' }).lastStageStyleId, 'lumen-flow');
  assert.equal(validateSettings({ styleId: 'loop' }).lastStageStyleId, 'loop');
  assert.equal(parseSettings('{"styleId":"classic","fullscreenStage":true}').lastStageStyleId,
    'lumen-flow', '舊設定相容');
  // classic 時保留已存的合法舞台樣式
  assert.equal(validateSettings({ styleId: 'classic', lastStageStyleId: 'mirror-stage' }).lastStageStyleId,
    'mirror-stage');
  // 目前是舞台樣式時以目前為準，覆蓋過期的記憶
  assert.equal(validateSettings({ styleId: 'backdrop', lastStageStyleId: 'loop' }).lastStageStyleId,
    'backdrop');
  // 不合法記憶（classic/未知/非字串）退回流光
  for (const bad of ['classic', 'not-a-style', 'nope', 42, null, undefined]) {
    assert.equal(validateSettings({ styleId: 'classic', lastStageStyleId: bad }).lastStageStyleId,
      'lumen-flow', `不合法 lastStageStyleId（${String(bad)}）退回流光`);
  }
  // 持久化往返：切到舞台再切回 classic，記憶仍在
  const store = new Map();
  const storage = {
    getItem: k => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, v)
  };
  saveSettings(storage, { styleId: 'loop' });
  const backToClassic = saveSettings(storage,
    { ...loadSettings(storage), styleId: 'classic' });
  assert.equal(backToClassic.styleId, 'classic');
  assert.equal(loadSettings(storage).lastStageStyleId, 'loop', '切回 classic 不遺忘上次舞台樣式');
});

test('classic 開全螢幕自動切舞台樣式：無記憶用流光、有記憶切回、關閉不切', () => {
  // 使用者實測路徑：預設 classic 下勾「全螢幕舞台」必須有反應
  const fromClassic = settingsForFullscreenToggle({ styleId: 'classic' }, true);
  assert.equal(fromClassic.fullscreenStage, true);
  assert.equal(fromClassic.styleId, 'lumen-flow', '沒有記憶時自動切流光');
  assert.equal(isFullscreenStageActive(fromClassic, { playerDisplay: 'grid', authDisplay: 'none' }),
    true, '切換後全螢幕真的啟用');
  // 有記憶：切回上次用的舞台樣式
  assert.equal(settingsForFullscreenToggle(
    { styleId: 'classic', lastStageStyleId: 'loop' }, true).styleId, 'loop');
  // 已是舞台樣式：開啟維持原樣式
  assert.equal(settingsForFullscreenToggle({ styleId: 'backdrop' }, true).styleId, 'backdrop');
  // 關閉：只關開關，不切樣式（classic 維持 classic、舞台維持舞台）
  const offClassic = settingsForFullscreenToggle({ styleId: 'classic' }, false);
  assert.deepEqual([offClassic.styleId, offClassic.fullscreenStage], ['classic', false]);
  const offStage = settingsForFullscreenToggle({ styleId: 'loop' }, false);
  assert.deepEqual([offStage.styleId, offStage.fullscreenStage, offStage.lastStageStyleId],
    ['loop', false, 'loop']);
  // 非布林 true 視為關閉、不誤切；壞輸入不丟例外
  assert.equal(settingsForFullscreenToggle({ styleId: 'classic' }, 'yes').styleId, 'classic');
  assert.equal(settingsForFullscreenToggle(null, true).styleId, 'lumen-flow');
  // 切回 classic 後再開全螢幕：回到剛才的舞台樣式而非流光
  const remembered = settingsForFullscreenToggle(
    { styleId: 'classic', lastStageStyleId: offStage.lastStageStyleId }, true);
  assert.equal(remembered.styleId, 'loop');
});

test('全螢幕可見性判斷：auth 殘留不阻擋、player none/不存在不啟用', () => {
  const stage = { styleId: 'lumen-flow', fullscreenStage: true };
  // 登入後正常狀態
  assert.equal(isFullscreenStageActive(stage, { playerDisplay: 'grid', authDisplay: 'none' }), true);
  // authSection 殘留 display（時序/舊狀態）不應讓全螢幕失效
  for (const authDisplay of ['flex', 'block', '', null, undefined]) {
    assert.equal(isFullscreenStageActive(stage, { playerDisplay: 'grid', authDisplay }), true,
      `auth 殘留 ${String(authDisplay)} 不阻擋`);
  }
  // inline 未設定（''，CSS 預設顯示）視為已顯示
  assert.equal(isFullscreenStageActive(stage, { playerDisplay: '', authDisplay: 'none' }), true);
  // 未登入：player inline none 不啟用、不藏登入卡（auth 顯示中也一樣）
  assert.equal(isFullscreenStageActive(stage, { playerDisplay: 'none', authDisplay: 'flex' }), false);
  assert.equal(isFullscreenStageActive(stage, { playerDisplay: ' none ', authDisplay: 'none' }), false);
  // 播放器元素不存在（script 傳 null）不啟用
  assert.equal(isFullscreenStageActive(stage, { playerDisplay: null, authDisplay: 'none' }), false);
  assert.equal(isFullscreenStageActive(stage, {}), false);
  // 設定本身不啟用時，可見性再好也不啟用
  assert.equal(isFullscreenStageActive({ styleId: 'classic' },
    { playerDisplay: 'grid', authDisplay: 'none' }), false);
  assert.equal(isFullscreenStageActive({ styleId: 'loop', fullscreenStage: false },
    { playerDisplay: 'grid', authDisplay: 'none' }), false);
  // 未傳 visibility 向後相容：只看設定
  assert.equal(isFullscreenStageActive(stage), true);
  assert.equal(isFullscreenStageActive(stage, null), true);
});

test('封面背景 CSS url：只接受安全來源並跳脫引號，壞值退回空字串', () => {
  assert.equal(cssUrlValue('https://i.scdn.co/image/abc123'),
    'url("https://i.scdn.co/image/abc123")');
  assert.equal(cssUrlValue('http://example.com/a.jpg'), 'url("http://example.com/a.jpg")');
  assert.equal(cssUrlValue('/icon-192.png'), 'url("/icon-192.png")');
  assert.ok(cssUrlValue('data:image/png;base64,iVBOR').startsWith('url("data:image/png'));
  assert.ok(cssUrlValue('blob:https://example.com/123').startsWith('url("blob:'));
  // 引號/反斜線跳脫，不能跳出 url("...")
  assert.equal(cssUrlValue('https://example.com/a"b\\c.jpg'),
    'url("https://example.com/a\\"b\\\\c.jpg")');
  for (const bad of ['', '   ', null, undefined, 42,
    'javascript:alert(1)', 'data:text/html;base64,PHNjcmlwdD4=',
    '//evil.example.com/a.jpg', 'relative.jpg']) {
    assert.equal(cssUrlValue(bad), '', `不安全/無效來源應退回：${String(bad)}`);
  }
});
