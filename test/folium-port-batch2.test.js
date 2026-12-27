'use strict';
/** Folium 移植第二批（2026-12-27）：zilux2-folia 六種（話語/摘星/
 * 月落星階/流麻閃粉/失真頻道/像素旅途，AGPL-3.0-only）CSS 移植層
 * 附作者/授權/來源標頭、原碼參數在位、互動保留、sw v43。 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const LyricStyles = require('../public/js/modules/lyric-styles.js');
const ROOT = path.join(__dirname, '..');
const css = fs.readFileSync(path.join(ROOT, 'public/styles.css'), 'utf8');
const notice = fs.readFileSync(path.join(ROOT, 'NOTICE'), 'utf8');
const sw = fs.readFileSync(path.join(ROOT, 'public/sw.js'), 'utf8');
const layer = css.slice(css.indexOf('Folium 模組移植層 第二批'));
const PORTED = ['huayu', 'stargazing', 'moon-steps', 'glitter-flow', 'glitch-channel', 'pixel-journey'];
test('第二批移植：6 種概念標明移植來源且仍 implemented', () => {
  for (const id of PORTED) {
    const style = LyricStyles.getStyle(id);
    assert.equal(style.status, 'implemented', id);
    assert.ok(style.concept.includes('移植（furry-maimai-fork/zilux2-folia'), id + ' 來源');
    assert.ok(layer.includes('data-style="' + id + '"'), id + ' CSS');
    assert.ok(LyricStyles.isInteractiveStyleId(id), id + ' 互動保留');
  }
});
test('第二批移植層：標頭與原碼參數', () => {
  for (const m of ['mods/huayu', 'mods/zhaixing', 'mods/moonfall', 'mods/sandglint', 'mods/signal-channel', 'mods/pixel-journey', 'AGPL-3.0-only', 'KaFuuChino2006']) {
    assert.ok(layer.includes(m), '標頭 ' + m);
  }
  for (const m of ['zilux2-folia', 'huayu', 'pixel-journey']) assert.ok(notice.includes(m), 'NOTICE ' + m);
  assert.ok(layer.includes('max-width: 56%') && layer.includes('opacity: .4'), '話語 widthRatio/unlit');
  assert.ok(layer.includes('#598fff') && layer.includes('#ffc894') && layer.includes('1.25s'), '摘星 orion/gather');
  assert.ok(layer.includes('rgb(255,211,108)') && layer.includes('#01041b'), '月落月金');
  assert.ok(layer.includes('#ff7511') && layer.includes('#7513ff'), '流麻原彩');
  assert.ok(layer.includes('01 ON AIR') && layer.includes('#ff2e5b') && layer.includes('#2ee6ff'), '失真頻道');
  assert.ok(layer.includes('#f2c51d'), '像素旅途金塊');
});
test('第二批移植層：全螢幕/光敏/降載，sw v43', () => {
  assert.ok(layer.includes('data-lyric-fullscreen="on"'));
  assert.ok(layer.includes('prefers-reduced-motion'));
  assert.ok(layer.includes('max-width: 640px'));
  assert.ok(layer.includes('--line-progress'));
  assert.ok(sw.includes("const STATIC_CACHE = 'static-v47';"));
});
