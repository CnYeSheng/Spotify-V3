'use strict';
/** LIZI 原版移植第 1 批（共 8 批，2026-12-27）：woshi32s/liziair
 * README AGPL-3.0 聲明（無 LICENSE 檔、package.json MIT 矛盾）；
 * 6 種移植、663/669 空檔後經補移植；sw v49。 */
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
const layer = css.slice(css.indexOf('LIZI 原版樣式移植層 第 1 批'));
const PORTED = ['code-rain', 'quiet-snow', 'embers', 'interstellar', 'particle-lyrics', 'css-cube'];
test('LIZI 第 1 批：6 種概念標明移植來源且仍 implemented/互動', () => {
  for (const id of PORTED) {
    const style = LyricStyles.getStyle(id);
    assert.equal(style.status, 'implemented', id);
    assert.ok(style.concept.includes('移植（woshi32s/liziair'), id + ' 來源');
    assert.ok(style.concept.includes('AGPL-3.0 README 聲明'), id + ' 授權依據');
    assert.ok(layer.includes('data-style="' + id + '"'), id + ' CSS');
    assert.ok(LyricStyles.isInteractiveStyleId(id), id + ' 互動保留');
  }
});
test('LIZI 第 1 批移植層：標頭授權矛盾與原碼參數', () => {
  for (const m of ['woshi32s/liziair', 'AGPL-3.0', '無 LICENSE', 'package.json 寫 MIT', '66f66c0',
    '027 代码雨', '008 静雪', '010 余烬', '002 星际歌词', '001 粒子歌词', '031 CSS 立方体']) {
    assert.ok(layer.includes(m), '標頭 ' + m);
  }
  assert.ok(layer.includes('#eafff2') && layer.includes('#05060a'), '代碼雨雨頭/底色');
  assert.ok(layer.includes('#040814') && layer.includes('liziSnowSettle'), '靜雪底色/落定');
  assert.ok(layer.includes('#ffe8ba') && layer.includes('#050304'), '餘燼暖白/底色');
  assert.ok(layer.includes('#04050b') && layer.includes('#96aaff'), '星際底色/accent');
  assert.ok(layer.includes('#dce4ff') && layer.includes('#8c96ff'), '粒子歌詞色盤');
  assert.ok(layer.includes('118deg') && layer.includes('hsl(228, 88%'), '立方體高光/面色');
  // Canvas 同步原碼：片假名字集、三層雪 tint、四檔火、粒子色盤
  for (const m of ['ｱｲｳｴｵ', 'rgb(58,243,180)', 'rgb(150,190,245)', 'rgb(244,250,255)',
    'rgb(255,112,48)', 'rgb(255,232,186)', "'#dce4ff', '#8c96ff'"]) {
    assert.ok(script.includes(m), 'script ' + m);
  }
});
test('LIZI 第 1 批：663/669 空檔後經補移植，NOTICE/docs 載明', () => {
  for (const id of ['spring-verse', 'sent-ios26']) {
    assert.ok(LyricStyles.getStyle(id).concept.includes('移植（furry-maimai-fork/lizi-mods'), id + ' 空檔補移植');
    assert.ok(layer.includes('data-style="' + id + '"'), id + ' 補移植層');
  }
  for (const m of ['woshi32s/liziair', 'NO LICENSE file', 'package.json declares "MIT"',
    '663-spring-verse.html', '669-imessage-glass.html', '0-byte']) {
    assert.ok(notice.includes(m), 'NOTICE ' + m);
  }
  assert.ok(audit.includes('已移植（LIZI 第 1 批）'), '盤點表已移植');
  assert.ok(audit.includes('已移植（LIZI 空檔補移植第 1 批）'), '盤點表補移植');
  assert.ok(audit.includes('LIZI 原版\n已移植 6 種') || audit.includes('已移植 6 種'), '摘要數字');
});
test('LIZI 第 1 批移植層：全螢幕/光敏/降載，sw v49', () => {
  assert.ok(layer.includes('data-lyric-fullscreen="on"'));
  assert.ok(layer.includes('prefers-reduced-motion'));
  assert.ok(layer.includes('max-width: 640px'));
  assert.ok(sw.includes("const STATIC_CACHE = 'static-v58';"));
});
