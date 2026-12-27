'use strict';
/** LIZI 移植第 4 批（共 8 批，2026-12-27）：582/604/614/617
 * 社區模組 furry-maimai-fork/lizi-mods（6d6768c，逐模組
 * LICENSE AGPL-3.0；614/617 上游舞台檔空檔、以模組
 * stage.mjs 為準）；581/584 社區樹無模組本體，用上游
 * woshi32s/liziair（66f66c0，README AGPL-3.0 聲明、
 * 無 LICENSE、package.json MIT 矛盾）。618/620 上游
 * 空檔且無社區本體，維持原創。移植 6 種內嵌 Three.js
 * 不搬、舊原創主舞台/預覽/keyframes 直接刪除；隧道
 * 眩光/黑色電影 flash 不頻閃；sw v51。 */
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
const layer = css.slice(css.indexOf('LIZI 原版樣式移植層 第 4 批'));
const COMMUNITY = ['tunnel-headlight', 'film-noir', 'non-euclidean-portal', 'underwater-classroom'];
const UPSTREAM = ['spatial-glass', 'blueprint'];
const KEPT = ['last-metro', 'hanabi-lizi'];
test('LIZI 第 4 批：6 種概念標明移植來源且仍 implemented/互動', () => {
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
test('LIZI 第 4 批：618/620 空檔後經社區本體補移植', () => {
  for (const id of KEPT) {
    const style = LyricStyles.getStyle(id);
    assert.equal(style.status, 'implemented', id);
    assert.ok(style.concept.includes('移植（furry-maimai-fork/lizi-mods'), id + ' 空檔補移植');
    assert.ok(css.includes('LIZI 空檔補移植層 第 1 批'), id + ' 補移植層');
    assert.ok(LyricStyles.isInteractiveStyleId(id), id + ' 互動保留');
  }
  assert.ok(!css.includes('@keyframes lyricMetroTrain'), '末班地鐵原創已刪');
  assert.ok(!css.includes('@keyframes lyricHanabiSpark'), '煙花原創已刪');
});
test('LIZI 第 4 批移植層：標頭來源/授權與原碼參數', () => {
  for (const m of ['furry-maimai-fork/lizi-mods', '6d6768c', 'woshi32s/liziair', '66f66c0',
    '無 LICENSE', 'package.json', '581 空间玻璃视窗', '582 隧道远光', '584 建筑工程蓝图',
    '604 黑色电影', '614 非欧传送门', '617 水底教室', '618 末班地鐵', '620 烟花',
    'lizi-582-tunnel', 'lizi-604-noir', 'lizi-614-portal', 'lizi-617-underwater']) {
    assert.ok(layer.includes(m), '標頭 ' + m);
  }
  assert.ok(layer.includes('#05060c') && layer.includes('rgb(150,168,255)') && layer.includes('rgb(71,235,235)'), '玻璃底/accent/c3');
  assert.ok(layer.includes('#0a1018') && layer.includes('rgb(255,153,34)') && layer.includes('#ff3a1c'), '隧道底/accent/尾燈');
  assert.ok(layer.includes('#143d5c') && layer.includes('#2a7798') && layer.includes('#e9f9ff'), '藍圖底/dim/bright');
  assert.ok(layer.includes('#050506') && layer.includes('#ce2a20') && layer.includes('#d8d1c1'), '黑色電影底/accent/唱中');
  assert.ok(layer.includes('#03060b') && layer.includes('rgb(255,150,70)') && layer.includes('#6fdcff'), '傳送門底/accent/冷色');
  assert.ok(layer.includes('#051c27') && layer.includes('#e8e4d2') && layer.includes('#dcfaff'), '水底底/粉筆/氣泡');
  assert.ok(script.includes("ctx.strokeStyle = '#dcfaff';"), '水底 Canvas 氣泡原色');
});
test('LIZI 第 4 批：舊原創主舞台/keyframes 已刪除（非覆蓋）', () => {
  for (const name of ['lyricGlassFloat', 'lyricGlassGlow', 'lyricTunnelRush',
    'lyricTunnelBeam', 'lyricTunnelGlow', 'lyricBlueprintFrame', 'lyricBlueprintDial',
    'lyricBlueprintTag', 'lyricNoirBlinds', 'lyricNoirSpot', 'lyricNoirSub',
    'lyricPortalFrames', 'lyricPortalSwirl', 'lyricPortalFlip',
    'lyricClassRays', 'lyricClassDesk', 'lyricClassFloat']) {
    assert.ok(!css.includes('@keyframes ' + name), name + ' 原創 keyframes 已刪');
  }
  // 原創標誌色不再出現在移植層（舊主區塊已刪）
  assert.ok(!layer.includes('#0e2a3e'), '玻璃原創底色已刪');
  assert.ok(!layer.includes('#ffd94d'), '藍圖原創黃標籤已刪');
});
test('LIZI 第 4 批：NOTICE/docs 載明，Three.js 不搬', () => {
  for (const m of ['port batch 4 of 8', 'lizi-582-tunnel', 'lizi-604-noir',
    'lizi-614-portal', 'lizi-617-underwater', '581-glassmorphism-os-spatial.html',
    '584-architectural-blueprint-cad.html', '618-midnight-subway-window-blur.html',
    '620-ferris-wheel-fireworks-night.html',
    'Three.js library in each ported stage file is NOT',
    'Skipped, original implementation kept', 'deleted, not overlaid']) {
    assert.ok(notice.includes(m), 'NOTICE ' + m);
  }
  assert.equal((audit.match(/\| 已移植（LIZI 第 4 批） \|/g) || []).length, 6, '盤點表第 4 批 6 列');
  assert.ok(audit.includes('原版已移植 28 種'), '摘要數字');
  assert.ok(audit.includes('LIZI 剩 36 種'), '剩餘數字');
});
test('LIZI 第 4 批移植層：全螢幕/光敏/降載，sw v51', () => {
  assert.ok(layer.includes('data-lyric-fullscreen="on"'));
  assert.ok(layer.includes('prefers-reduced-motion'));
  assert.ok(layer.includes('max-width: 640px'));
  // 眩光封頂 .66、flash 封頂 .58、光柱封頂 .68，皆慢呼吸不頻閃
  assert.ok(layer.includes('opacity: calc(.66 * var(--stage-glow,.75))'), '隧道眩光封頂');
  assert.ok(layer.includes('opacity: calc(.58 * var(--stage-glow,.75))'), '黑色電影 flash 封頂');
  assert.ok(layer.includes('opacity: calc(.68 * var(--stage-glow,.75))'), '水底光柱封頂');
  assert.ok(sw.includes("const STATIC_CACHE = 'static-v56';"));
});
