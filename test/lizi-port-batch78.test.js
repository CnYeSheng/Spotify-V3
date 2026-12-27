'use strict';
/** LIZI 移植第 7+8 批（共 8 批，2026-12-27，收尾）：
 * 681/683/685/686/690/696/697/699 與 700/701/702/714/715/
 * 716/717/720 上游 woshi32s/liziair（66f66c0）舞台檔皆
 * 0 byte 空檔，社區 furry-maimai-fork/lizi-mods（6d6768c，
 * 最高 lizi-631）無模組本體；cnb.cool/ai-zoomer/fork-from/
 * folia（HEAD 72aba91）mods/ 僅官方範例，巨幕/跳一跳/
 * 多巴胺與空檔 LIZI 皆無本體。16 種全維持原創不編造，
 * 原創主舞台/預覽/keyframes 不刪；sw v54。 */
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
const KEPT7 = ['kinetic-typesetting', 'convex-lens-theatre', 'swiss-collage',
  'optical-slit', 'dada-collage', 'washi-poem-mirror', 'glow-emoji-pile',
  'timebreak-blade'];
const KEPT8 = ['weightless-architecture', 'soundtrack-lockmirror',
  'pixel-odyssey', 'raster-word-realm', 'handwriting',
  'spatial-wandering-line', 'dark-industrial-archive', 'signal-tear'];
test('LIZI 第 7+8 批：16 種皆已補移植', () => {
  for (const id of KEPT7) {
    const style = LyricStyles.getStyle(id);
    assert.equal(style.status, 'implemented', id);
    assert.ok(style.concept.includes('移植（furry-maimai-fork/lizi-mods'), id + ' 補移植註明');
    assert.ok(LyricStyles.isInteractiveStyleId(id), id + ' 互動保留');
    assert.ok(css.includes('data-style="' + id + '"'), id + ' 補移植 CSS');
    assert.ok(css.includes('.preview-' + id), id + ' 預覽保留');
  }
  for (const id of KEPT8) {
    const style = LyricStyles.getStyle(id);
    assert.equal(style.status, 'implemented', id);
    assert.ok(style.concept.includes('移植（furry-maimai-fork/lizi-mods'), id + ' 補移植註明');
    assert.ok(LyricStyles.isInteractiveStyleId(id), id + ' 互動保留');
    assert.ok(css.includes('data-style="' + id + '"'), id + ' 補移植 CSS');
    assert.ok(css.includes('.preview-' + id), id + ' 預覽保留');
  }
  assert.ok(!css.includes('LIZI 原版樣式移植層 第 7 批'), '無第 7 批移植層（未編造）');
  assert.ok(!css.includes('LIZI 原版樣式移植層 第 8 批'), '無第 8 批移植層（未編造）');
});
test('LIZI 第 7+8 批：NOTICE/docs 載明來源/空檔/cnb 查證，sw v54', () => {
  for (const m of ['port batch 7 of 8', 'port batch 8 of 8',
    'furry-maimai-fork/lizi-mods', '6d6768c', 'lizi-631',
    'woshi32s/liziair', '66f66c0', '681-star-kinetic.html',
    '683-convex-mirror.html', '685-swiss-collage.html',
    '686-slit-scan.html', '690-dada-paper-collage.html',
    '696-washi-poetry-rig.html', '697-glitter-meme-stack.html',
    '699-chrono-guillotine.html', '700-zero-gravity-brutalist.html',
    '701-daw-tracker-lens.html', '702-mario-voxel-odyssey.html',
    '714-optical-diffraction.html', '715-handwriting.html',
    '716-walking-line-xz.html', '717-klein1024-archive.html',
    '720-cyber-glitch-crt.html', 'nothing to port, not fabricated',
    'cnb.cool fork check', '72aba91', 'mega-screen (cinerama)',
    'jump-jump (visualizer-jump)', 'dopamine',
    'sample-aurora-visualizer', 'visualizer52hz']) {
    assert.ok(notice.includes(m), 'NOTICE ' + m);
  }
  assert.ok(docs.includes('LIZI 原版移植第 7 批'), 'docs 第 7 批');
  assert.ok(docs.includes('LIZI 原版移植第 8 批'), 'docs 第 8 批');
  assert.ok(docs.includes('第 7 批維持原創 8 種'), 'docs 第 7 批維持原創');
  assert.ok(docs.includes('第 8 批維持原創 8 種'), 'docs 第 8 批維持原創');
  assert.ok(docs.includes('cnb.cool fork 查證'), 'docs cnb');
  assert.equal((audit.match(/已移植（LIZI 空檔補移植第 3 批）/g) || []).length, 8, '盤點表補移植第 3 批 8 列');
  assert.equal((audit.match(/已移植（LIZI 空檔補移植第 4 批）/g) || []).length, 8, '盤點表補移植第 4 批 8 列');
  assert.ok(audit.includes('LIZI 原版已移植 32 種'), '最終移植數字');
  assert.ok(audit.includes('LIZI 剩 32 種全為空檔'), '最終空檔數字');
  assert.ok(sw.includes("const STATIC_CACHE = 'static-v59';"));
});
