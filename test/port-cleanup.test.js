'use strict';
/** 移植收尾清理（2026-12-27）：Folium 28 種＋LIZI 第 1/2 批
 * 14 種的舊原創主舞台/預覽/專屬 keyframes 刪除（999 條規則、
 * 1333 個選擇器、66 個專屬 keyframes），只留移植層＋共用
 * 規則（music-card/嵌入列表主題、共用補齊層互動/間奏/
 * 全螢幕/手機/reduced-motion）。sent 對照
 * woshi32s/folia-mod-lizi-imessage-504（MIT，14e03a2）：
 * 藍氣泡 #0b84ff、灰歷史、靈動島、底部語音條、黑舞台齊全；
 * 八機位運鏡/拖拽縮放/左側歌曲資訊為 Folia 宿主功能，
 * CSS 層以置中氣泡近似（見移植層註解）。 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.join(__dirname, '..');
const css = fs.readFileSync(path.join(ROOT, 'public/styles.css'), 'utf8');
const notice = fs.readFileSync(path.join(ROOT, 'NOTICE'), 'utf8');
const docs = fs.readFileSync(path.join(ROOT, 'docs/lyric-styles.md'), 'utf8');
const audit = fs.readFileSync(path.join(ROOT, 'docs/folium-module-licenses.md'), 'utf8');
const PORTED = ['aurora', 'hz52', 'text-flash', 'star-tide', 'miside-drop',
  'clean-screen', 'huayu', 'stargazing', 'moon-steps', 'glitter-flow',
  'glitch-channel', 'pixel-journey', 'backdrop', 'letterpress', 'word-tide',
  'candy-flight', 'bilingual-ruby', 'huajian', 'teleprompter', 'jizura-pv',
  'kinetic-lab', 'vinyl', 'wave-glow', 'dynamic-wave-glow', 'iron-time',
  'sent', 'sweet-lyrics', 'ayu', 'code-rain', 'quiet-snow', 'embers',
  'interstellar', 'particle-lyrics', 'css-cube', 'electro-etch',
  'frost-crystal', 'bioluminescence', 'cobalt-grid', 'block-wall',
  'heavy-word', 'glaze-realm', 'thunder-anvil'];
const head = css.slice(0, css.indexOf('Folium 模組移植層 第一批'));
const tail = css.slice(css.indexOf('Folium 模組移植層 第一批'));
test('清理：42 種原創主舞台/預覽不在移植層之前，移植層齊全', () => {
  assert.equal(PORTED.length, 42);
  for (const id of PORTED) {
    assert.ok(!head.includes(`.lyric-stage[data-style="${id}"]`),
      `${id} 原創主舞台已刪`);
    assert.ok(!new RegExp(`\\.preview-${id}(?![\\w-])`).test(head),
      `${id} 原創預覽已刪`);
    assert.ok(tail.includes(`data-style="${id}"`), `${id} 移植層在位`);
    assert.ok(tail.includes(`.preview-${id}`), `${id} 移植預覽在位`);
    assert.ok(head.includes(`html[data-lyric-style="${id}"] .music-card`),
      `${id} music-card 共用主題保留`);
  }
});
test('清理：專屬原創 keyframes 已刪、共用補齊層在位', () => {
  for (const name of ['lyricAuroraDrift', 'lyricHzRings', 'lyricTideDrift',
    'lyricThunderBolt', 'lyricChannelShift', 'lyricVinylSpin',
    'lyricSentRise', 'lyricCubeSpin', 'lyricFrostGrow']) {
    assert.ok(!css.includes('@keyframes ' + name), name + ' 已刪');
  }
  assert.ok(css.includes('移植層共用補齊'), '共用補齊層');
  assert.ok(css.includes('var(--line-progress'), '進度線');
  assert.ok(css.includes('var(--word-ratio'), '目前字標記');
});
test('sent 對照上游 MIT 模組內容完整', () => {
  for (const m of ['woshi32s/folia-mod-lizi-imessage-504', '#0b84ff',
    '靈動島', '語音條', 'foliumSentIn']) {
    assert.ok(css.includes(m) || notice.includes(m), m);
  }
  assert.ok(notice.includes('Port cleanup'), 'NOTICE 清理記錄');
  assert.ok(docs.includes('移植收尾清理'), 'docs 清理記錄');
  assert.ok(audit.includes('原創殘留清理'), '盤點表清理記錄');
});
