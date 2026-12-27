'use strict';
/** LIZI 空檔補移植第 1 批（共 4 批，2026-12-27）：663/669/618/
 * 620/660/664/665/666。folium-compound 索引查證 lizi-mods
 * 較新提交 80d2dd5 含模組本體（本機 main 仍 6d6768c），
 * 以索引 repo mods/community/ 副本為準、只讀未執行，逐
 * 模組 LICENSE AGPL-3.0。舊原創刪除；sw static-v59。 */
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
const layer = css.slice(css.indexOf('LIZI 空檔補移植層 第 1 批'));
const IDS = ['spring-verse', 'sent-ios26', 'last-metro', 'hanabi-lizi',
  'mirror-tide', 'abyss-specimen', 'color-newspaper', 'perler-workshop'];
test('補移植第 1 批：8 種概念標明社區來源且互動保留', () => {
  for (const id of IDS) {
    const style = LyricStyles.getStyle(id);
    assert.equal(style.status, 'implemented', id);
    assert.ok(style.concept.includes('移植（furry-maimai-fork/lizi-mods'), id);
    assert.ok(style.concept.includes('AGPL-3.0'), id);
    assert.ok(layer.includes('data-style="' + id + '"'), id + ' CSS');
    assert.ok(layer.includes('.preview-' + id), id + ' 預覽');
    assert.ok(LyricStyles.isInteractiveStyleId(id), id + ' 互動');
  }
});
test('補移植第 1 批：標頭來源與原碼參數', () => {
  for (const m of ['folium-compound', '80d2dd5', '6d6768c', '663 弹簧诗行',
    '669 已发送', '618 末班地铁', '620 烟花', '660 镜潮', '664 深渊标本',
    '665 彩色刊报', '666 拼豆工坊', 'lizi-663-spring-verse',
    'lizi-669-sent-ios26', 'lizi-618-last-metro', 'lizi-620-fireworks',
    'lizi-660-mirror-tide', 'lizi-664-deep-specimen',
    'lizi-665-color-gazette', 'lizi-666-perler-beads']) {
    assert.ok(layer.includes(m), m);
  }
  assert.ok(layer.includes('#06070b') && layer.includes('rgb(150,170,255)'), '彈簧底/accent');
  assert.ok(layer.includes('rgba(34,144,255,.91)') && layer.includes('rgba(30,34,40,.74)'), '氣泡');
  assert.ok(layer.includes('#04070b') && layer.includes('#ffb066'), '地鐵');
  assert.ok(layer.includes('#03050c') && layer.includes('#ffbe78'), '煙花');
  assert.ok(layer.includes('rgb(230,158,96)') && layer.includes('rgb(246,234,214)'), '鏡潮');
  assert.ok(layer.includes('mix-blend-mode: difference'), '標本取反');
  assert.ok(layer.includes('#F4F0E7') && layer.includes('#E6392F'), '刊報');
  assert.ok(layer.includes('#12141a') && layer.includes('#FDE047'), '拼豆');
});
test('補移植第 1 批：舊原創 keyframes 已刪', () => {
  for (const name of ['lyricSpringPop', 'lyricGlassShine', 'lyricMetroTrain',
    'lyricHanabiSpark', 'lyricMirrorTide', 'lyricAbyssLabel',
    'lyricNewsHeadline', 'lyricPerlerBead']) {
    assert.ok(!css.includes('@keyframes ' + name), name);
  }
});
test('補移植第 1 批：NOTICE/docs/盤點與 sw v55', () => {
  for (const m of ['empty-stage backfill batch 1 of 4', '80d2dd5',
    '663-spring-verse.html', '669-imessage-glass.html',
    '618-midnight-subway-window-blur.html',
    '620-ferris-wheel-fireworks-night.html', '660-mirage.html',
    '664-deep-specimen.html', '665-color-gazette.html',
    '666-perler-beads.html', 'deleted, not overlaid']) {
    assert.ok(notice.includes(m), 'NOTICE ' + m);
  }
  assert.equal((audit.match(/已移植（LIZI 空檔補移植第 1 批）/g) || []).length, 8);
  assert.ok(audit.includes('LIZI 原版已移植 40 種'));
  assert.ok(layer.includes('data-lyric-fullscreen="on"'));
  assert.ok(layer.includes('prefers-reduced-motion'));
  assert.ok(layer.includes('max-width: 640px'));
  assert.ok(sw.includes("const STATIC_CACHE = 'static-v59';"));
});
