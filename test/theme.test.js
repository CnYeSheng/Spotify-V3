'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');

const Themes = require('../public/js/modules/themes.js');
const {
  PRESET_THEMES,
  validateTheme,
  exportTheme,
  importTheme,
  isValidColor
} = Themes;

test('內建至少 8 組預設主題，且 id 不重複', () => {
  assert.ok(PRESET_THEMES.length >= 8, `預設主題只有 ${PRESET_THEMES.length} 組`);
  const ids = PRESET_THEMES.map((t) => t.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('所有預設主題都通過 validateTheme', () => {
  for (const preset of PRESET_THEMES) {
    const result = validateTheme(preset);
    assert.equal(result.valid, true, `${preset.id} 驗證失敗：${result.errors.join('；')}`);
    assert.deepEqual(result.errors, []);
    assert.equal(result.theme.id, preset.id);
    assert.equal(result.theme.name, preset.name);
  }
});

test('預設主題同時包含深色與淺色', () => {
  const modes = new Set(PRESET_THEMES.map((t) => t.mode));
  assert.ok(modes.has('dark'), '缺少深色主題');
  assert.ok(modes.has('light'), '缺少淺色主題');
});

test('預設主題涵蓋多種背景與歌詞動畫模式', () => {
  const bgTypes = new Set(PRESET_THEMES.map((t) => t.background.type));
  const animations = new Set(PRESET_THEMES.map((t) => t.animation.lyric));
  assert.ok(bgTypes.size >= 3, `背景模式只有 ${[...bgTypes].join(', ')}`);
  assert.ok(animations.size >= 3, `歌詞動畫只有 ${[...animations].join(', ')}`);
});

test('validateTheme 拒絕壞 JSON 字串與非物件', () => {
  assert.equal(validateTheme('{not json').valid, false);
  assert.equal(validateTheme('').valid, false);
  assert.equal(validateTheme(null).valid, false);
  assert.equal(validateTheme(42).valid, false);
  assert.equal(validateTheme([]).valid, false);
  assert.ok(validateTheme('{not json').errors.length > 0);
});

test('validateTheme 拒絕壞顏色與缺少必填欄位', () => {
  const base = JSON.parse(exportTheme(PRESET_THEMES[0]));

  const badColor = { ...base, colors: { ...base.colors, primary: 'not-a-color' } };
  const badColorResult = validateTheme(badColor);
  assert.equal(badColorResult.valid, false);
  assert.ok(badColorResult.errors.some((e) => e.includes('colors.primary')));

  const injection = { ...base, colors: { ...base.colors, background: 'red; background:url(evil)' } };
  assert.equal(validateTheme(injection).valid, false);

  const missing = { ...base, colors: { ...base.colors } };
  delete missing.colors.text;
  assert.equal(validateTheme(missing).valid, false);

  const noName = { ...base };
  delete noName.name;
  assert.equal(validateTheme(noName).valid, false);

  assert.equal(validateTheme({ ...base, mode: 'auto' }).valid, false);
  assert.equal(validateTheme({ ...base, background: { type: 'video' } }).valid, false);
  assert.equal(validateTheme({ ...base, animation: { lyric: 'spin', intensity: 'normal' } }).valid, false);
  assert.equal(validateTheme({ ...base, animation: { lyric: 'fade', intensity: 'extreme' } }).valid, false);
  assert.equal(
    validateTheme({ ...base, background: { type: 'gradient', value: 'url(javascript:alert(1))' } }).valid,
    false
  );
  assert.equal(
    validateTheme({ ...base, background: { type: 'image', value: 'javascript:alert(1)' } }).valid,
    false
  );
});

test('isValidColor 接受 hex/rgb/hsl，拒絕其他字串', () => {
  for (const ok of ['#fff', '#1db954', '#1db95480', 'rgb(29, 185, 84)', 'rgba(0,0,0,0.5)', 'hsl(141, 73%, 42%)']) {
    assert.equal(isValidColor(ok), true, ok);
  }
  for (const bad of ['', 'green', '#12', '#gggggg', 'url(x)', 123, null]) {
    assert.equal(isValidColor(bad), false, String(bad));
  }
});

test('匯出再匯入 round-trip 保持主題內容', () => {
  for (const preset of PRESET_THEMES) {
    const json = exportTheme(preset);
    const restored = importTheme(json);
    assert.deepEqual(restored, validateTheme(preset).theme);
    // 再次匯出應得到相同 JSON（正規化穩定）
    assert.equal(exportTheme(restored), json);
  }
});

test('自定義主題匯出/匯入 round-trip，且缺省欄位被正規化補齊', () => {
  const custom = {
    name: '我的主題',
    mode: 'light',
    colors: {
      background: '#ffffff', surface: '#f0f0f0', primary: '#ff0000',
      accent: '#00aa00', secondary: '#888888', text: '#111111',
      textDim: '#555555', lyricActive: '#000000', lyricInactive: '#aaaaaa'
    }
    // background / animation 省略，應補預設值
  };
  const restored = importTheme(exportTheme(custom));
  assert.equal(restored.name, '我的主題');
  assert.equal(restored.background.type, 'solid');
  assert.deepEqual(restored.animation, { lyric: 'fade', intensity: 'normal' });
  assert.ok(restored.colors.surfaceElevated);
  assert.ok(restored.colors.border);
  assert.ok(restored.id);
});

test('importTheme 對不合法 JSON 拋出錯誤', () => {
  assert.throws(() => importTheme('{broken'), /匯入失敗|解析失敗/);
  assert.throws(() => importTheme('{"name":"x"}'), /匯入失敗/);
});

test('Folia 風格預設批次：16 組預設含空/漫遊/潛影/莫奈池/雨夜町/剪報', () => {
  assert.equal(PRESET_THEMES.length, 16);
  for (const id of ['sora-sky', 'nomad-roam', 'latent-shadow', 'monet-pond', 'rainy-town', 'newsprint']) {
    const t = Themes.getPresetTheme(id);
    assert.ok(t, `${id} 應存在`);
    assert.equal(validateTheme(t).valid, true, `${id} 應通過驗證`);
  }
});

test('封面取色：主色/強調色分桶、灰階退回、深淺生成皆合法', () => {
  const px = [];
  for (let i = 0; i < 2000; i++) px.push(200, 40, 40, 255);
  for (let i = 0; i < 800; i++) px.push(30, 80, 220, 255);
  const palette = Themes.paletteFromPixels(px);
  assert.ok(palette.primaryHue < 30, `主色應偏紅，得到 ${palette.primaryHue}`);
  assert.ok(palette.accentHue > 180 && palette.accentHue < 260, `強調色應偏藍，得到 ${palette.accentHue}`);
  const dark = Themes.coverThemeFromPixels(px);
  assert.equal(dark.mode, 'dark');
  assert.equal(validateTheme(dark).valid, true);
  assert.equal(dark.background.type, 'cover-blur');

  const light = [];
  for (let i = 0; i < 1000; i++) light.push(240, 230, 210, 255);
  const lightTheme = Themes.coverThemeFromPixels(light);
  assert.equal(lightTheme.mode, 'light');
  assert.equal(validateTheme(lightTheme).valid, true);

  const gray = [];
  for (let i = 0; i < 500; i++) gray.push(128, 128, 128, 255);
  assert.equal(Themes.paletteFromPixels(gray).grayscale, true);
  assert.equal(validateTheme(Themes.coverThemeFromPixels(gray)).valid, true);

  assert.equal(Themes.paletteFromPixels([]), null);
  assert.equal(Themes.coverThemeFromPixels([0, 0, 0, 0]), null, '全透明無可用像素');
  assert.equal(Themes.hslToHex(0, 1, 0.5), '#ff0000');
});
