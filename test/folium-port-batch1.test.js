'use strict';
/**
 * Folium 模組授權盤點與第一批移植（2026-12-27）：
 * docs/folium-module-licenses.md 對照表 99 列齊全、分類數字
 * 31/67/1；第一批 6 種（虹光/52Hz/文閃/星潮·銀河/MiSide 掉落/
 * 淨屏）CSS 移植層附作者/授權/來源標頭、原碼參數在位、互動
 * 機制保留、sw 版號遞增；不可移植者（LIZI 搬運版/流動字幕）
 * 概念仍為原創、未標移植。
 */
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
const portLayer = css.slice(css.indexOf('Folium 模組移植層 第一批'));

const PORTED = ['aurora', 'hz52', 'text-flash', 'star-tide', 'miside-drop', 'clean-screen'];

test('授權盤點：99 列齊全，分類 31 可搬 / 3 不可 / LIZI 已移植 64 / 空檔原創 0 / 1 查不到', () => {
  const mods = LyricStyles.ALL_STYLES.filter((s) => s.origin === 'folia-mod');
  assert.equal(mods.length, 99);
  for (const s of mods) {
    assert.ok(audit.includes(`\`${s.id}\``), `對照表含 ${s.id}`);
  }
  const count = (label) => (audit.match(new RegExp(`\\| ${label} \\|`, 'g')) || []).length;
  assert.equal(count('可直接移植'), 31);
  // LIZI 原版第 1-8 批（2026-12-27）後：64 列改分類（32 已移植＋32 空檔原創）
  assert.equal(count('不可移植'), 3);
  assert.equal(count('已移植（LIZI 第 1 批）'), 6);
  assert.equal(count('已移植（LIZI 第 2 批）'), 8);
  assert.equal(count('已移植（LIZI 第 3 批）'), 8);
  assert.equal(count('已移植（LIZI 第 4 批）'), 6);
  assert.equal(count('已移植（LIZI 第 5 批）'), 4);
  assert.equal(count('維持原創（原碼空檔）'), 0);
  assert.equal(count('已移植（LIZI 空檔補移植第 1 批）'), 8);
  assert.equal(count('已移植（LIZI 空檔補移植第 2 批）'), 8);
  assert.equal(count('已移植（LIZI 空檔補移植第 3 批）'), 8);
  assert.equal(count('已移植（LIZI 空檔補移植第 4 批）'), 8);
  assert.equal(count('查不到'), 1);
  assert.ok(audit.includes('folium-compound'), '市場索引 repo');
  assert.ok(audit.includes('catalog.json'), '市場目錄 API');
});

test('第一批移植：6 種概念標明移植來源且仍 implemented', () => {
  for (const id of PORTED) {
    const style = LyricStyles.getStyle(id);
    assert.ok(style, `${id} 存在`);
    assert.equal(style.status, 'implemented', `${id} implemented`);
    assert.ok(style.concept.includes('移植'), `${id} 概念標明移植`);
    assert.ok(portLayer.includes(`data-style="${id}"`), `${id} 移植層 CSS`);
  }
  // 不可移植者維持原創概念（未標移植）
  for (const id of ['flowing-captions', 'flowing-captions-full', 'dopamine']) {
    assert.ok(!LyricStyles.getStyle(id).concept.includes('移植（'), `${id} 維持原創`);
  }
});

test('移植層：作者/授權/來源標頭與原碼參數', () => {
  for (const marker of [
    'sample-aurora-visualizer', 'visualizer52hz', 'furry-maimai-fork/wenflash',
    'w0w1w2/stardrift', 'baiyangmuzz/miside-drop', 'furry-maimai-fork/blank',
    'AGPL-3.0', 'MIT'
  ]) {
    assert.ok(portLayer.includes(marker), `標頭含 ${marker}`);
    assert.ok(notice.includes(marker.replace('furry-maimai-fork/', 'furry-maimai-fork/')), `NOTICE 含 ${marker}`);
  }
  // 原碼參數：虹光 dim .28 / 52Hz DIM_ALPHA .3 與 SWELL 1.12 /
  // 文閃預設配色 / 星潮光罩 .12 / MiSide 擠出灰值與地面 82%
  assert.ok(portLayer.includes('rgba(255,255,255,.28)'), '虹光 dim');
  assert.ok(portLayer.includes('opacity: .3'), '52Hz DIM_ALPHA');
  assert.ok(portLayer.includes('scale(1.08)'), '52Hz SWELL 封頂');
  assert.ok(portLayer.includes('#09090b') && portLayer.includes('#f6f2ea') && portLayer.includes('#e6c184'), '文閃配色');
  assert.ok(portLayer.includes('inset: -1.45em'), '星潮光罩半徑');
  assert.ok(portLayer.includes('rgb(168,168,173)') && portLayer.includes('rgb(64,64,69)'), 'MiSide 擠出灰階');
  assert.ok(portLayer.includes('top: 82%'), 'MiSide 地面線');
});

test('移植層：互動/全螢幕/光敏/降載保留，sw v42', () => {
  assert.ok(portLayer.includes('--line-progress'), '互動進度保留');
  assert.ok(portLayer.includes('data-lyric-fullscreen="on"'), '全螢幕置中');
  assert.ok(portLayer.includes('prefers-reduced-motion'), 'reduced-motion');
  assert.ok(portLayer.includes('max-width: 640px'), '手機降載');
  for (const id of PORTED.filter((i) => i !== 'clean-screen')) {
    assert.ok(LyricStyles.isInteractiveStyleId(id), `${id} 互動保留`);
  }
  assert.ok(sw.includes("const STATIC_CACHE = 'static-v59';"), 'sw static-v59');
});
