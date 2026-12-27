'use strict';
/** LIZI 移植第 6 批（共 8 批，2026-12-27）：668/671/672/
 * 674/675/678/679/680 上游 woshi32s/liziair（66f66c0）
 * 舞台檔皆 0 byte 空檔，社區 furry-maimai-fork/lizi-mods
 * （6d6768c，逐模組 LICENSE AGPL-3.0）樹無模組本體，僅
 * public/app.js 目錄描述留存；授權矛盾 README AGPL 聲明/
 * 無 LICENSE/package.json MIT 註明。無原碼可對照，8 種
 * 全維持原創不編造，原創主舞台/預覽/keyframes 不刪；
 * sw v54。 */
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
const docs = fs.readFileSync(path.join(ROOT, 'docs/lyric-styles.md'), 'utf8');
const KEPT = ['polarity-typesetting', 'four-seasons-path', 'bopo-white-paper',
  'neon-rain-alley', 'flipbook-theatre', 'suspended-balance',
  'macro-terminal-cinema', 'fl-track-deck'];
test('LIZI 第 6 批：668/671/672/674/675/678/679/680 空檔後經社區本體補移植', () => {
  for (const id of KEPT) {
    const style = LyricStyles.getStyle(id);
    assert.equal(style.status, 'implemented', id);
    assert.ok(style.concept.includes('移植（furry-maimai-fork/lizi-mods'), id + ' 補移植註明');
    assert.ok(LyricStyles.isInteractiveStyleId(id), id + ' 互動保留');
    assert.ok(css.includes('data-style="' + id + '"'), id + ' 補移植 CSS');
  }
  assert.ok(!css.includes('LIZI 原版樣式移植層 第 6 批'), '無第 6 批移植層（未編造）');
});
test('LIZI 第 6 批：原創 keyframes 已刪（補移植）', () => {
  for (const name of ['lyricPolarityFlip', 'lyricSeasonFall', 'lyricBopoPop',
    'lyricNeonSign', 'lyricFlipPage', 'lyricBalanceSway',
    'lyricMacroPixel', 'lyricTrackClip']) {
    assert.ok(!css.includes('@keyframes ' + name), name + ' 原創已刪');
  }
});
test('LIZI 第 6 批：NOTICE/docs 載明來源/授權矛盾/跳過，sw v54', () => {
  for (const m of ['port batch 6 of 8', 'furry-maimai-fork/lizi-mods', '6d6768c',
    'woshi32s/liziair', '66f66c0', 'NO\n  LICENSE file', 'package.json declares "MIT"',
    '668-polarity-terminal.html', '671-four-seasons-woods.html',
    '672-bobo-pop.html', '674-neon-alley-rain.html',
    '675-flipbook-sketch.html', '678-calder-kinetic-mobile.html',
    '679-macro-cli-cinema.html', '680-fl-mobile-playlist.html',
    'Skipped, original implementation kept', 'nothing to port, not fabricated']) {
    assert.ok(notice.includes(m), 'NOTICE ' + m);
  }
  assert.ok(docs.includes('LIZI 原版移植第 6 批'), 'docs 第 6 批');
  assert.ok(docs.includes('第 6 批維持原創 8 種'), 'docs 維持原創');
  assert.equal((audit.match(/已移植（LIZI 空檔補移植第 2 批）/g) || []).length, 8, '盤點表補移植第 2 批 8 列');
  assert.ok(audit.includes('原版已移植 32 種'), '摘要數字');
  assert.ok(audit.includes('LIZI 剩 32 種含 16 種空檔'), '剩餘數字');
  assert.ok(sw.includes("const STATIC_CACHE = 'static-v59';"));
});
