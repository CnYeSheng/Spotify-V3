'use strict';
/** LIZI 空檔補移植第 2 批（共 4 批，2026-12-27）：668/671/672/
 * 674/675/678/679（80d2dd5）/680（5f3db87）社區模組本體
 * AGPL-3.0，舊原創刪除，sw static-v56。 */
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
const layer = css.slice(css.indexOf('LIZI 空檔補移植層 第 2 批'));
const IDS = ['polarity-typesetting', 'four-seasons-path', 'bopo-white-paper',
  'neon-rain-alley', 'flipbook-theatre', 'suspended-balance',
  'macro-terminal-cinema', 'fl-track-deck'];
test('補移植第 2 批：8 種概念/來源/互動/預覽', () => {
  for (const id of IDS) {
    const style = LyricStyles.getStyle(id);
    assert.equal(style.status, 'implemented', id);
    assert.ok(style.concept.includes('移植（furry-maimai-fork/lizi-mods'), id);
    assert.ok(style.concept.includes('AGPL-3.0'), id);
    assert.ok(layer.includes('data-style="' + id + '"'), id);
    assert.ok(layer.includes('.preview-' + id), id);
    assert.ok(LyricStyles.isInteractiveStyleId(id), id);
  }
});
test('補移植第 2 批：標頭與原碼參數', () => {
  for (const m of ['80d2dd5', '5f3db87', '668 极性排版', '671 四季林径',
    '672 啵啵白纸', '674 霓虹雨巷', '675 手翻书', '678 悬塑平衡术',
    '679 微距终端影院', '680 FL 音轨台', 'lizi-668-polarity-kinetics',
    'lizi-671-four-seasons', 'lizi-672-bobo-pop', 'lizi-674-neon-alley',
    'lizi-675-flipbook-theater', 'lizi-678-kinetic-mobile',
    'lizi-679-macro-cli-cinema', 'lizi-680-fl-track-deck']) {
    assert.ok(layer.includes(m), m);
  }
  assert.ok(layer.includes('#050507') && layer.includes('#D93829'), '極性');
  assert.ok(layer.includes('#ff9ebc') && layer.includes('#f47a22'), '四季');
  assert.ok(layer.includes('#FAF9F6') && layer.includes('#232028'), '啵啵');
  assert.ok(layer.includes('#070a14') && layer.includes('#ffb25b'), '霓虹');
  assert.ok(layer.includes('#efe6d5') && layer.includes('#b89564'), '手翻書');
  assert.ok(layer.includes('#ebe4d6') && layer.includes('#1e4fa3'), '懸塑');
  assert.ok(layer.includes('rgba(255,40,60,.12)') && layer.includes('#7dd3fc'), '微距');
  assert.ok(layer.includes('#FF9D3B') && layer.includes('#34D399'), 'FL');
});
test('補移植第 2 批：舊原創 keyframes 已刪、NOTICE/盤點/sw', () => {
  for (const name of ['lyricPolarityFlip', 'lyricSeasonFall', 'lyricBopoPop',
    'lyricNeonSign', 'lyricFlipPage', 'lyricBalanceSway',
    'lyricMacroPixel', 'lyricTrackClip']) {
    assert.ok(!css.includes('@keyframes ' + name), name);
  }
  for (const m of ['empty-stage backfill batch 2 of 4', '5f3db87',
    '668-polarity-terminal.html', '671-four-seasons-woods.html',
    '672-bobo-pop.html', '674-neon-alley-rain.html',
    '675-flipbook-sketch.html', '678-calder-kinetic-mobile.html',
    '679-macro-cli-cinema.html', '680-fl-mobile-playlist.html',
    'deleted, not overlaid']) {
    assert.ok(notice.includes(m), m);
  }
  assert.equal((audit.match(/已移植（LIZI 空檔補移植第 2 批）/g) || []).length, 8);
  assert.ok(audit.includes('LIZI 原版已移植 48 種'));
  assert.ok(layer.includes('prefers-reduced-motion'));
  assert.ok(layer.includes('max-width: 640px'));
  assert.ok(sw.includes("const STATIC_CACHE = 'static-v56';"));
});
