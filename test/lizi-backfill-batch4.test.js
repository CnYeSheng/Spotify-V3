'use strict';
/** LIZI 空檔補移植第 4 批（共 4 批，2026-12-27，收尾）：
 * 700/702/714/715/716/717/720 社區模組本體（80d2dd5）與
 * 701（5f3db87）（folium-compound 索引副本，逐模組
 * LICENSE AGPL-3.0、SPDX AGPL-3.0-or-later，只讀未執行；
 * 702/720 Three.js、715 字庫筆順資料不搬）完整移植，
 * 舊原創刪除（155 規則/189 選擇器/8 keyframes）；sw v58。
 * 32 種空檔全數完成，剩 0 種無源。 */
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
const PORTED = ['weightless-architecture', 'soundtrack-lockmirror',
  'pixel-odyssey', 'raster-word-realm', 'handwriting',
  'spatial-wandering-line', 'dark-industrial-archive', 'signal-tear'];
test('LIZI 補移植第 4 批：8 種 concept 註明社區模組移植', () => {
  for (const id of PORTED) {
    const style = LyricStyles.getStyle(id);
    assert.equal(style.status, 'implemented', id);
    assert.ok(style.concept.includes('移植（furry-maimai-fork/lizi-mods'), id + ' 移植註明');
    assert.ok(style.concept.includes('AGPL-3.0'), id + ' 授權');
    assert.ok(LyricStyles.isInteractiveStyleId(id), id + ' 互動保留');
  }
});
test('LIZI 補移植第 4 批：移植層色票/原創 keyframes 已刪', () => {
  assert.ok(css.includes('LIZI 空檔補移植層 第 4 批'));
  for (const c of ['#FF2A00', '#ff3b30', '#9bd7ff', '#020204', '#2B72B0',
    '#7eff4d', '#d41c24', '#FF00A8']) {
    assert.ok(css.includes(c), '色票 ' + c);
  }
  for (const name of ['lyricWeightlessFloat', 'lyricLockMirror',
    'lyricPixelQuest', 'lyricRasterAssemble', 'lyricHandStroke',
    'lyricWanderNode', 'lyricArchivePull', 'lyricSignalRejoin']) {
    assert.ok(!css.includes('@keyframes ' + name), name + ' 原創已刪');
  }
  for (const name of ['liziZeroGravity', 'liziDawLock', 'liziPixelQuest',
    'liziDiffraction', 'liziHandBoil', 'liziWalkingLine',
    'liziArchivePull', 'liziSignalTear']) {
    assert.ok(css.includes('@keyframes ' + name), name + ' 移植');
  }
});
test('LIZI 補移植第 4 批：最終數字/NOTICE/sw', () => {
  assert.equal((audit.match(/已移植（LIZI 空檔補移植第 4 批）/g) || []).length, 8, '盤點表第 4 批 8 列');
  assert.equal((audit.match(/維持原創（原碼空檔）/g) || []).length, 0, '空檔原創歸零');
  assert.ok(audit.includes('LIZI 原版已移植 **64** 種'), '已移植 64');
  assert.ok(audit.includes('剩 0 種無源'), '剩 0 無源');
  assert.ok(notice.includes('LIZI empty-stage backfill batch 4 of 4'), 'NOTICE 批次');
  assert.ok(notice.includes('0 remain without source'), 'NOTICE 最終');
  assert.ok(sw.includes("const STATIC_CACHE = 'static-v59';"));
});
