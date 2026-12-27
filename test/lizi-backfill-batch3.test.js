'use strict';
/** LIZI 空檔補移植第 3 批（共 4 批，2026-12-27）：
 * 681/683/685/686/690/696/697/699 社區模組本體
 * （folium-compound 索引副本，lizi-mods commit 80d2dd5，
 * 逐模組 LICENSE AGPL-3.0、SPDX AGPL-3.0-or-later，
 * 只讀未執行；697 序列幀表情資產不搬）完整移植，
 * 舊原創主舞台/預覽/keyframes 刪除
 * （134 規則/171 選擇器/8 keyframes）；sw v57。 */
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
const PORTED = ['kinetic-typesetting', 'convex-lens-theatre', 'swiss-collage',
  'optical-slit', 'dada-collage', 'washi-poem-mirror',
  'glow-emoji-pile', 'timebreak-blade'];
test('LIZI 補移植第 3 批：8 種 concept 註明社區模組移植', () => {
  for (const id of PORTED) {
    const style = LyricStyles.getStyle(id);
    assert.equal(style.status, 'implemented', id);
    assert.ok(style.concept.includes('移植（furry-maimai-fork/lizi-mods'), id + ' 移植註明');
    assert.ok(style.concept.includes('AGPL-3.0'), id + ' 授權');
    assert.ok(LyricStyles.isInteractiveStyleId(id), id + ' 互動保留');
  }
});
test('LIZI 補移植第 3 批：移植層色票/原創 keyframes 已刪', () => {
  assert.ok(css.includes('LIZI 空檔補移植層 第 3 批'));
  for (const c of ['#FF1A1A', '#050507', '#ff4830', '#ff3355', '#cbb79a',
    '#f4f2ed', '#ec4be6', '#ff2a4b']) {
    assert.ok(css.includes(c), '色票 ' + c);
  }
  for (const name of ['lyricKineticBrake', 'lyricLensFocus', 'lyricSwissSnap',
    'lyricSlitReveal', 'lyricDadaPaste', 'lyricWashiInk',
    'lyricEmojiPop', 'lyricBladeRejoin']) {
    assert.ok(!css.includes('@keyframes ' + name), name + ' 原創已刪');
  }
  for (const name of ['liziKineticBrake', 'liziConvexFocus', 'liziSwissSnap',
    'liziSlitReveal', 'liziDadaPaste', 'liziWashiInk',
    'liziGlitterPop', 'liziBladeRejoin']) {
    assert.ok(css.includes('@keyframes ' + name), name + ' 移植');
  }
});
test('LIZI 補移植第 3 批：盤點表/NOTICE/sw', () => {
  assert.equal((audit.match(/已移植（LIZI 空檔補移植第 3 批）/g) || []).length, 8, '盤點表第 3 批 8 列');
  assert.ok(audit.includes('LIZI 原版\n已移植 56 種'), '已移植 56');
  assert.ok(notice.includes('LIZI empty-stage backfill batch 3 of 4'), 'NOTICE 批次');
  assert.ok(notice.includes('sequence-frame emoji assets are NOT included'), '資產不搬');
  assert.ok(sw.includes("const STATIC_CACHE = 'static-v59';"));
});
