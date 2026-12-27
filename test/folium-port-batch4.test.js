'use strict';
/** Folium 移植第四批（2026-12-27）：提示詞/JIZURA/動字實驗台/
 * 黑膠/波光/動感波光 CSS 移植層標頭、原碼參數、互動、sw v45。 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const LyricStyles = require('../public/js/modules/lyric-styles.js');
const ROOT = path.join(__dirname, '..');
const css = fs.readFileSync(path.join(ROOT, 'public/styles.css'), 'utf8');
const notice = fs.readFileSync(path.join(ROOT, 'NOTICE'), 'utf8');
const sw = fs.readFileSync(path.join(ROOT, 'public/sw.js'), 'utf8');
const layer = css.slice(css.indexOf('Folium 模組移植層 第四批'));
const PORTED = ['teleprompter', 'jizura-pv', 'kinetic-lab', 'vinyl', 'wave-glow', 'dynamic-wave-glow'];
test('第四批移植：6 種概念標明移植來源且仍 implemented', () => {
  for (const id of PORTED) {
    const style = LyricStyles.getStyle(id);
    assert.equal(style.status, 'implemented', id);
    assert.ok(style.concept.includes('移植（'), id + ' 來源');
    assert.ok(layer.includes('data-style="' + id + '"'), id + ' CSS');
    assert.ok(LyricStyles.isInteractiveStyleId(id), id + ' 互動保留');
  }
});
test('第四批移植層：標頭與原碼參數', () => {
  for (const m of ['visualizer-prompt', 'visualizer-kinetic', 'hakoniwa', 'folia-motionlab', 'folia-mod-vinyl-disc', 'folia-mod-wave-light', 'MIT']) {
    assert.ok(layer.includes(m), '標頭 ' + m);
  }
  for (const m of ['baixiao0919', 'hakoniwa', 'pomepii']) assert.ok(notice.includes(m), 'NOTICE ' + m);
  assert.ok(layer.includes('#ff2bd6') && layer.includes('#22e6ff'), 'JIZURA 風格色');
  assert.ok(layer.includes('20s') && layer.includes('#8a7cff'), '黑膠轉速/回退色');
  assert.ok(layer.includes('repeating-radial-gradient(circle at -12% 50%'), '波光左同心圓');
  assert.ok(layer.includes('repeating-radial-gradient(circle at 112% 50%'), '波光右同心圓');
});
test('第四批移植層：全螢幕/光敏/降載，sw v45', () => {
  assert.ok(layer.includes('data-lyric-fullscreen="on"'));
  assert.ok(layer.includes('prefers-reduced-motion'));
  assert.ok(layer.includes('max-width: 640px'));
  assert.ok(sw.includes("const STATIC_CACHE = 'static-v51';"));
});
