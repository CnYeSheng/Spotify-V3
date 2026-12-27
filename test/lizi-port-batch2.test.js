'use strict';
/** LIZI 原版移植第 2 批（共 8 批，2026-12-27）：woshi32s/liziair
 * README AGPL-3.0 聲明（無 LICENSE 檔、package.json MIT 矛盾）；
 * 8 種全數移植、無空檔跳過；514/519/542 內嵌 Three.js 不搬；
 * 雷暴閃電 11s 長週期單次亮起亮度封頂；sw v49。 */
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
const layer = css.slice(css.indexOf('LIZI 原版樣式移植層 第 2 批'));
const PORTED = ['electro-etch', 'frost-crystal', 'bioluminescence', 'cobalt-grid',
  'block-wall', 'heavy-word', 'glaze-realm', 'thunder-anvil'];
test('LIZI 第 2 批：8 種概念標明移植來源且仍 implemented/互動', () => {
  for (const id of PORTED) {
    const style = LyricStyles.getStyle(id);
    assert.equal(style.status, 'implemented', id);
    assert.ok(style.concept.includes('移植（woshi32s/liziair'), id + ' 來源');
    assert.ok(style.concept.includes('AGPL-3.0 README 聲明'), id + ' 授權依據');
    assert.ok(layer.includes('data-style="' + id + '"'), id + ' CSS');
    assert.ok(LyricStyles.isInteractiveStyleId(id), id + ' 互動保留');
  }
});
test('LIZI 第 2 批移植層：標頭授權矛盾與原碼參數', () => {
  for (const m of ['woshi32s/liziair', 'AGPL-3.0', '無 LICENSE', 'package.json 寫 MIT', '66f66c0',
    '067 电蚀刻痕', '083 霜花结晶', '099 生物荧光', '305 钴蓝网格',
    '510 积木字墙', '514 重字', '519 琉璃幻境', '542 雷暴云砧']) {
    assert.ok(layer.includes(m), '標頭 ' + m);
  }
  assert.ok(layer.includes('rgb(255,250,238)') && layer.includes('#0d1218'), '電蝕白熱/鋼板');
  assert.ok(layer.includes('rgb(246,252,255)') && layer.includes('rgb(120,164,198)'), '霜花三檔');
  assert.ok(layer.includes('rgba(150,255,220') && layer.includes('rgb(126,246,245)'), '螢光光暈/核心');
  assert.ok(layer.includes('#3f6bff') && layer.includes('8.3333%') && layer.includes('.048em'), '鈷藍網格/底線');
  assert.ok(layer.includes('#fff6e7') && layer.includes('rgb(48,54,79)'), '積木字面/磚身');
  assert.ok(layer.includes('#ececea') && layer.includes('#1a1c21') && layer.includes('#f0b41c'), '重字淺底/深字/推土機黃');
  assert.ok(layer.includes('rgba(92,192,232') && layer.includes('#f5f9ff') && layer.includes('blur(9px)'), '琉璃極光/進場');
  assert.ok(layer.includes('rgb(158,136,255)') && layer.includes('#05060b'), '雷暴 accent/底');
  // Canvas 同步原碼：電蝕火花色盤、螢光光點色盤
  for (const m of ["'#fff4d6', '#ff8e30', '#c63816', '#c4f0ff'",
    "'#96ffdc', '#3cdcaa', '#5adcbe', '#7ef6f5'"]) {
    assert.ok(script.includes(m), 'script ' + m);
  }
});
test('LIZI 第 2 批：無空檔跳過，NOTICE/docs 載明，Three.js 不搬', () => {
  for (const m of ['port batch 2 of 8', '067-arc-etch.html', '083-frost.html',
    '099-bioluma.html', '305-cobalt-grid.html', '510-block-wall.html',
    '514-weight-of-words.html', '519-prism-euphoria.html',
    '542-thunderhead-cumulonimbus.html', 'Three.js r160 library is NOT included',
    'none skipped']) {
    assert.ok(notice.includes(m), 'NOTICE ' + m);
  }
  assert.equal((audit.match(/\| 已移植（LIZI 第 2 批） \|/g) || []).length, 8, '盤點表第 2 批 8 列');
  assert.ok(audit.includes('LIZI 原版已移植 14 種'), '摘要數字');
  assert.ok(audit.includes('LIZI 剩 50 種含 2 種空檔'), '剩餘數字');
});
test('LIZI 第 2 批移植層：全螢幕/光敏/降載，sw v49', () => {
  assert.ok(layer.includes('data-lyric-fullscreen="on"'));
  assert.ok(layer.includes('prefers-reduced-motion'));
  assert.ok(layer.includes('max-width: 640px'));
  // 雷暴光敏安全：11s 長週期、峰值 opacity 封頂 .18
  assert.ok(layer.includes('liziAnvilFlash calc(11s'), '閃電長週期');
  assert.ok(layer.includes('92% { opacity: .18; }'), '閃電亮度封頂');
  assert.ok(sw.includes("const STATIC_CACHE = 'static-v52';"));
});
