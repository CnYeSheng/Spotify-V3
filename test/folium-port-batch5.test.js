'use strict';
/** Folium 移植第五批＋收尾（2026-12-27）：IronTime/已發送/甜甜/
 * 阿虞移植層標頭參數；巨幕/跳一跳/空白維持原創；sw v46。 */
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
const layer = css.slice(css.indexOf('Folium 模組移植層 第五批'));
const PORTED = ['iron-time', 'sent', 'sweet-lyrics', 'ayu'];
test('第五批移植：4 種概念標明移植來源且仍 implemented', () => {
  for (const id of PORTED) {
    const style = LyricStyles.getStyle(id);
    assert.equal(style.status, 'implemented', id);
    assert.ok(style.concept.includes('移植（'), id + ' 來源');
    assert.ok(layer.includes('data-style="' + id + '"'), id + ' CSS');
    assert.ok(LyricStyles.isInteractiveStyleId(id), id + ' 互動保留');
  }
});
test('第五批移植層：標頭與原碼參數', () => {
  for (const m of ['voidkio/iron-time', 'woshi32s/folia-mod-lizi-imessage-504', 'zgp2686/sweet-lyrics', 'ayu045512/Folia---immersive-playback-page', 'MIT']) {
    assert.ok(layer.includes(m), '標頭 ' + m);
  }
  for (const m of ['iron-time', 'lizi-imessage-504', 'sweet-lyrics', 'immersive-playback-page']) assert.ok(notice.includes(m), 'NOTICE ' + m);
  assert.ok(layer.includes('#e24e14') && layer.includes('#fff8e7'), 'IronTime 鍛火色');
  assert.ok(layer.includes('#0b84ff') && layer.includes('#8e8e93'), '已發送 iMessage 色');
  assert.ok(layer.includes('#ffd9ec') && layer.includes('#ffc15e'), '甜甜奶白粉暖金');
  assert.ok(layer.includes('blur(1.4px)') && layer.includes('#f3f5f5'), '阿虞鄰行模糊');
});
test('收尾：巨幕/跳一跳/空白維持原創，盤點表載明跳過理由', () => {
  for (const id of ['mega-screen', 'jump-jump', 'blank-stage']) {
    assert.ok(!LyricStyles.getStyle(id).concept.includes('移植（'), id + ' 維持原創');
  }
  assert.ok(audit.includes('72aba91'), 'cnb HEAD 證據');
  assert.ok(audit.includes('已移植 28 種'), '收尾數字');
});
test('第五批移植層：全螢幕/光敏/降載，sw v46', () => {
  assert.ok(layer.includes('data-lyric-fullscreen="on"'));
  assert.ok(layer.includes('prefers-reduced-motion'));
  assert.ok(layer.includes('max-width: 640px'));
  assert.ok(sw.includes("const STATIC_CACHE = 'static-v46';"));
});
