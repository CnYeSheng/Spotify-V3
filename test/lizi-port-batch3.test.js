'use strict';
/** LIZI 移植第 3 批（共 8 批，2026-12-27）：552/559/561/563
 * 社區模組 furry-maimai-fork/lizi-mods（6d6768c，逐模組
 * LICENSE AGPL-3.0）；558/564/568/570 社區樹無模組本體，
 * 用上游 woshi32s/liziair（66f66c0，README AGPL-3.0 聲明、
 * 無 LICENSE、package.json MIT 矛盾）。8 種全數移植、無空檔
 * 跳過、內嵌 Three.js 不搬、舊原創主舞台/預覽/keyframes
 * 直接刪除；血月 flash 不頻閃；sw v50。 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const LyricStyles = require('../public/js/modules/lyric-styles.js');
const ROOT = path.join(__dirname, '..');
const css = fs.readFileSync(path.join(ROOT, 'public/styles.css'), 'utf8');
const script = fs.readFileSync(path.join(ROOT, 'public/script.js'), 'utf8');
const notice = fs.readFileSync(path.join(ROOT, 'NOTICE'), 'utf8');
const sw = fs.readFileSync(path.join(ROOT, 'public/sw.js'), 'utf8');
const audit = fs.readFileSync(path.join(ROOT, 'docs/folium-module-licenses.md'), 'utf8');
const layer = css.slice(css.indexOf('LIZI 原版樣式移植層 第 3 批'));
const COMMUNITY = ['misty-jiangnan', 'sunset-highway', 'pop-halftone', 'voxel-arcade'];
const UPSTREAM = ['cassette-98', 'darkroom', 'chainsaw-sparks', 'blood-moon-crows'];
test('LIZI 第 3 批：8 種概念標明移植來源且仍 implemented/互動', () => {
  for (const id of COMMUNITY) {
    const style = LyricStyles.getStyle(id);
    assert.equal(style.status, 'implemented', id);
    assert.ok(style.concept.includes('移植（furry-maimai-fork/lizi-mods'), id + ' 社區來源');
    assert.ok(style.concept.includes('AGPL-3.0'), id + ' 授權');
    assert.ok(layer.includes('data-style="' + id + '"'), id + ' CSS');
    assert.ok(LyricStyles.isInteractiveStyleId(id), id + ' 互動保留');
  }
  for (const id of UPSTREAM) {
    const style = LyricStyles.getStyle(id);
    assert.equal(style.status, 'implemented', id);
    assert.ok(style.concept.includes('移植（woshi32s/liziair'), id + ' 上游來源');
    assert.ok(style.concept.includes('AGPL-3.0 README 聲明'), id + ' 授權依據');
    assert.ok(layer.includes('data-style="' + id + '"'), id + ' CSS');
    assert.ok(LyricStyles.isInteractiveStyleId(id), id + ' 互動保留');
  }
});
test('LIZI 第 3 批移植層：標頭來源/授權與原碼參數', () => {
  for (const m of ['furry-maimai-fork/lizi-mods', '6d6768c', 'woshi32s/liziair', '66f66c0',
    '無 LICENSE', 'package.json', '552 烟雨江南', '558 98磁带记忆', '559 落日合成器公路',
    '561 波普网点分镜', '563 体素街机厅', '564 暗房显影', '568 重工电锯火花', '570 血月鸦群',
    'lizi-552-rainpavilion', 'lizi-559-highway', 'lizi-561-popart', 'lizi-563-arcade']) {
    assert.ok(layer.includes(m), '標頭 ' + m);
  }
  assert.ok(layer.includes('#bfc9c8') && layer.includes('rgb(178,84,72)') && layer.includes('#cf5a4a'), '煙雨天/accent/燈籠');
  assert.ok(layer.includes('#070308') && layer.includes('#d9f2dc') && layer.includes('rgb(214,116,64)'), 'VHS 底/OSD/accent');
  assert.ok(layer.includes('#ff2f9a') && layer.includes('#37d8ff') && layer.includes('rgb(255,0,127)'), '落日/網格/accent');
  assert.ok(layer.includes('#ff2e88') && layer.includes('#ffd21e') && layer.includes('#14c8ff'), '波普三色');
  assert.ok(layer.includes('#05010c') && layer.includes('rgb(60,230,255)') && layer.includes('rgb(255,41,158)'), '街機底/accent/PAL');
  assert.ok(layer.includes('#0a0102') && layer.includes('#ff3a1c') && layer.includes('#fff1de'), '暗房底/安全燈/相紙');
  assert.ok(layer.includes('#9fd8ff') && layer.includes('rgb(255,118,40)') && layer.includes('#6f87a8'), '電鋸藍白/accent/氧化');
  assert.ok(layer.includes('#8c1420') && layer.includes('rgb(204,9,22)') && layer.includes('#070203'), '血月/accent/底');
  assert.ok(script.includes("'#ffe4b4', '#ff8428', '#ff500a', '#9fd8ff'"), '電鋸 Canvas 原色盤');
});
test('LIZI 第 3 批：舊原創主舞台/keyframes 已刪除（非覆蓋）', () => {
  for (const name of ['lyricJiangnanMist', 'lyricCassetteReel', 'lyricSunsetSink',
    'lyricPopBurst', 'lyricVoxelTerrain', 'lyricDarkroomLamp', 'lyricSawSpin', 'lyricBloodMoon']) {
    assert.ok(!css.includes('@keyframes ' + name), name + ' 原創 keyframes 已刪');
  }
  // 原創標誌色不再出現在移植層（舊主區塊已刪）
  assert.ok(!layer.includes('#22352e'), '煙雨原創墨色已刪');
  assert.ok(!layer.includes('#c94f32'), '磁帶原創色帶已刪');
});
test('LIZI 第 3 批：無空檔跳過，NOTICE/docs 載明，Three.js 不搬', () => {
  for (const m of ['port batch 3 of 8', 'lizi-552-rainpavilion', 'lizi-559-highway',
    'lizi-561-popart', 'lizi-563-arcade', '558-vhs-camcorder-1998.html',
    '564-polaroid-darkroom-develop.html', '568-chainsaw-industrial-sparks.html',
    '570-blood-moon-crow.html', 'Three.js library in each stage file is NOT included',
    'none skipped', 'deleted']) {
    assert.ok(notice.includes(m), 'NOTICE ' + m);
  }
  assert.equal((audit.match(/\| 已移植（LIZI 第 3 批） \|/g) || []).length, 8, '盤點表第 3 批 8 列');
  assert.ok(audit.includes('LIZI 原版已移植\n22 種') || audit.includes('LIZI 原版已移植 22 種'), '摘要數字');
  assert.ok(audit.includes('LIZI 剩 42 種含 2 種空檔'), '剩餘數字');
});
test('LIZI 第 3 批移植層：全螢幕/光敏/降載，sw v50', () => {
  assert.ok(layer.includes('data-lyric-fullscreen="on"'));
  assert.ok(layer.includes('prefers-reduced-motion'));
  assert.ok(layer.includes('max-width: 640px'));
  // 安全燈峰值封頂 .72、血月不做 flash 頻閃
  assert.ok(layer.includes('opacity: calc(.72 * var(--stage-glow,.75))'), '安全燈封頂');
  assert.ok(!layer.includes('liziBloodFlash'), '血月無 flash 動畫');
  assert.ok(sw.includes("const STATIC_CACHE = 'static-v52';"));
});
