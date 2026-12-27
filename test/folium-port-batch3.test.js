'use strict';
/** Folium 移植第三批（2026-12-27）：換景/活字/字潮/糖果飛行/
 * 雙語·注音/花箋 CSS 移植層標頭、原碼參數、互動保留、sw v44。 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const LyricStyles = require('../public/js/modules/lyric-styles.js');
const ROOT = path.join(__dirname, '..');
const css = fs.readFileSync(path.join(ROOT, 'public/styles.css'), 'utf8');
const notice = fs.readFileSync(path.join(ROOT, 'NOTICE'), 'utf8');
const sw = fs.readFileSync(path.join(ROOT, 'public/sw.js'), 'utf8');
const layer = css.slice(css.indexOf('Folium 模組移植層 第三批'));
const PORTED = ['backdrop', 'letterpress', 'word-tide', 'candy-flight', 'bilingual-ruby', 'huajian'];
test('第三批移植：6 種概念標明移植來源且仍 implemented', () => {
  for (const id of PORTED) {
    const style = LyricStyles.getStyle(id);
    assert.equal(style.status, 'implemented', id);
    assert.ok(style.concept.includes('移植（'), id + ' 來源');
    assert.ok(layer.includes('data-style="' + id + '"'), id + ' CSS');
    assert.ok(LyricStyles.isInteractiveStyleId(id), id + ' 互動保留');
  }
});
test('第三批移植層：標頭與原碼參數', () => {
  for (const m of ['furry-maimai-fork/huanjing', 'furry-maimai-fork/letterpress', 'furry-maimai-fork/zichao', 'furry-maimai-fork/candy-flight', 'Rizumu85/folia-bilingual-ruby-lyrics', 'wittyfunn/folia-huajian', 'AGPL-3.0-or-later', 'MIT']) {
    assert.ok(layer.includes(m), '標頭 ' + m);
  }
  for (const m of ['huanjing', 'zichao', 'bilingual-ruby', 'huajian']) assert.ok(notice.includes(m), 'NOTICE ' + m);
  assert.ok(layer.includes('#e7e3da') && layer.includes('#c7362f'), '換景紙色紅筆');
  assert.ok(layer.includes('#0e0e10') && layer.includes('#f2ead8') && layer.includes('#c2452d'), '活字字盤紙頁章紅');
  assert.ok(layer.includes('foliumZichaoShock'), '字潮衝擊波');
  assert.ok(layer.includes('#8fd3c0') && layer.includes('foliumCandyJelly'), '糖果薄荷果凍');
  assert.ok(layer.includes('34%') && layer.includes('blur(1.1px)'), '雙語未唱/上一句');
  assert.ok(layer.includes('#f7efe0'), '花箋暖宣紙');
});
test('第三批移植層：全螢幕/光敏/降載，sw v44', () => {
  assert.ok(layer.includes('data-lyric-fullscreen="on"'));
  assert.ok(layer.includes('prefers-reduced-motion'));
  assert.ok(layer.includes('max-width: 640px'));
  assert.ok(sw.includes("const STATIC_CACHE = 'static-v59';"));
});
