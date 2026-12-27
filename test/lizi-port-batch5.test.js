'use strict';
/** LIZI 移植第 5 批（共 8 批，2026-12-27）：621/628/629/631
 * 社區模組 furry-maimai-fork/lizi-mods（6d6768c，逐模組
 * LICENSE AGPL-3.0；本批上游舞台檔皆空檔、以模組
 * stage.mjs 為準，授權矛盾 README AGPL 聲明/無
 * LICENSE/package.json MIT 註明）。660/664/665/666
 * 上游空檔且無社區本體，維持原創。621/629/631 內嵌
 * Three.js 不搬、628 Canvas 2D 優化版；舊原創主舞台/
 * 預覽/keyframes 直接刪除；紙頁 flash 不頻閃；sw v52。 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const LyricStyles = require('../public/js/modules/lyric-styles.js');
const ROOT = path.join(__dirname, '..');
const css = fs.readFileSync(path.join(ROOT, 'public/styles.css'), 'utf8');
const notice = fs.readFileSync(path.join(ROOT, 'NOTICE'), 'utf8');
const sw = fs.readFileSync(path.join(ROOT, 'public/sw.js'), 'utf8');
const audit = fs.readFileSync(path.join(ROOT, 'docs/folium-module-licenses.md'), 'utf8');
const layer = css.slice(css.indexOf('LIZI 原版樣式移植層 第 5 批'));
const COMMUNITY = ['doomsday-viaduct', 'paper-flash', 'motion-path', 'star-trail-tracking'];
const KEPT = ['mirror-tide', 'abyss-specimen', 'color-newspaper', 'perler-workshop'];
test('LIZI 第 5 批：4 種概念標明移植來源且仍 implemented/互動', () => {
  for (const id of COMMUNITY) {
    const style = LyricStyles.getStyle(id);
    assert.equal(style.status, 'implemented', id);
    assert.ok(style.concept.includes('移植（furry-maimai-fork/lizi-mods'), id + ' 社區來源');
    assert.ok(style.concept.includes('AGPL-3.0'), id + ' 授權');
    assert.ok(layer.includes('data-style="' + id + '"'), id + ' CSS');
    assert.ok(LyricStyles.isInteractiveStyleId(id), id + ' 互動保留');
  }
});
test('LIZI 第 5 批：660/664/665/666 空檔後經社區本體補移植', () => {
  for (const id of KEPT) {
    const style = LyricStyles.getStyle(id);
    assert.equal(style.status, 'implemented', id);
    assert.ok(style.concept.includes('移植（furry-maimai-fork/lizi-mods'), id + ' 空檔補移植');
    assert.ok(css.includes('LIZI 空檔補移植層 第 1 批'), id + ' 補移植層');
    assert.ok(LyricStyles.isInteractiveStyleId(id), id + ' 互動保留');
  }
  assert.ok(!css.includes('@keyframes lyricMirrorTide'), '鏡潮原創已刪');
});
test('LIZI 第 5 批移植層：標頭來源/授權與原碼參數', () => {
  for (const m of ['furry-maimai-fork/lizi-mods', '6d6768c', 'woshi32s/liziair', '66f66c0',
    '無 LICENSE', 'package.json', '621 末日高架', '628 纸页快闪', '629 运动路径',
    '631 星轨跟拍', '660 镜潮', '664 深渊标本', '665 彩色刊报', '666 拼豆工坊',
    'lizi-621-overpass', 'lizi-628-paperflash', 'lizi-629-motionpath', 'lizi-631-startrack']) {
    assert.ok(layer.includes(m), '標頭 ' + m);
  }
  assert.ok(layer.includes('#120503') && layer.includes('rgb(255,90,40)') && layer.includes('#ff7a32'), '高架底/accent/光暈');
  assert.ok(layer.includes('#f2ecdd') && layer.includes('#f5eeda') && layer.includes('rgba(241,220,56,.66)'), '紙頁底/紙/螢光筆');
  assert.ok(layer.includes('#ffffff') && layer.includes('#0b0b0b') && layer.includes('#f2e400') && layer.includes('#1414e0'), '路徑白/墨/絲帶/進度藍');
  assert.ok(layer.includes('#02030a') && layer.includes('rgb(150,168,255)') && layer.includes('#7585ad'), '星軌底/accent/DIM');
});
test('LIZI 第 5 批：舊原創主舞台/keyframes 已刪除（非覆蓋）', () => {
  for (const name of ['lyricViaductDeck', 'lyricViaductPiers', 'lyricViaductSign',
    'lyricPaperRefresh', 'lyricPaperStamp', 'lyricPaperHeadline',
    'lyricPathSlide', 'lyricPathSlideAlt', 'lyricPathNode',
    'lyricStarTrailTurn', 'lyricStarTrailFrame', 'lyricStarTrailStar']) {
    assert.ok(!css.includes('@keyframes ' + name), name + ' 原創 keyframes 已刪');
  }
  assert.ok(!layer.includes('#b83a2e'), '紙頁原創印章紅已刪');
  assert.ok(!layer.includes('#177a74'), '路徑原創青綠已刪');
});
test('LIZI 第 5 批：NOTICE/docs 載明，Three.js 不搬', () => {
  for (const m of ['port batch 5 of 8', 'lizi-621-overpass', 'lizi-628-paperflash',
    'lizi-629-motionpath', 'lizi-631-startrack', '621-apocalyptic-sunset-overpass.html',
    '628-paper-flash.html', '629-motion-path.html', '631-stellar-tracking.html',
    '660-mirage.html', '664-deep-specimen.html', '665-color-gazette.html',
    '666-perler-beads.html', 'Three.js library in the 621/629/631',
    'Skipped, original implementation kept', 'deleted, not overlaid']) {
    assert.ok(notice.includes(m), 'NOTICE ' + m);
  }
  assert.equal((audit.match(/\| 已移植（LIZI 第 5 批） \|/g) || []).length, 4, '盤點表第 5 批 4 列');
  assert.ok(audit.includes('原版已移植 32 種'), '摘要數字');
  assert.ok(audit.includes('LIZI 剩 32 種'), '剩餘數字');
});
test('LIZI 第 5 批移植層：全螢幕/光敏/降載，sw v52', () => {
  assert.ok(layer.includes('data-lyric-fullscreen="on"'));
  assert.ok(layer.includes('prefers-reduced-motion'));
  assert.ok(layer.includes('max-width: 640px'));
  // 落日眩光 alpha 封頂 .62、紙頁 flash 靜態暖暈 alpha .4，皆不頻閃
  assert.ok(layer.includes('rgba(255,179,77,.62)'), '落日眩光封頂');
  assert.ok(layer.includes('rgba(255,252,240,.4)'), '紙頁 flash 封頂');
  assert.ok(layer.includes('animation-duration: 120ms'), '紙頁換句硬切單次');
  assert.ok(sw.includes("const STATIC_CACHE = 'static-v57';"));
});
