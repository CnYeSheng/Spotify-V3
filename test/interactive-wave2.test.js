'use strict';
/** interactive-wave2（波2改寫）：原移植層/原創舞台 CSS 已由 Folium 模組本體
 * 取代並刪除（public/folium-mods/，見 docs/folium-host.md）。
 * 本檔改驗：樣式仍 implemented、模組樣式已接通宿主且無殘留
 * 舞台/預覽 CSS、嵌入列表與 music-card 換裝保留；非模組樣式
 * （Folia 內建/未搬）舞台 CSS 仍在。 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const LyricStyles = require('../public/js/modules/lyric-styles.js');
const H = require('../public/js/modules/folium-host.js');
const css = fs.readFileSync(path.join(__dirname, '..', 'public/styles.css'), 'utf8');
const CATALOG_STYLES = ["word-tide", "text-flash", "star-tide", "moon-steps", "glitter-flow", "candy-flight", "glitch-channel", "pixel-journey", "code-rain", "quiet-snow", "embers", "interstellar", "particle-lyrics", "spring-verse", "hz52", "aurora", "huajian", "miside-drop", "clean-screen", "huayu", "stargazing", "backdrop", "letterpress", "bilingual-ruby", "teleprompter", "jizura-pv", "kinetic-lab", "vinyl", "wave-glow", "dynamic-wave-glow", "iron-time", "sent", "sweet-lyrics", "css-cube", "electro-etch", "frost-crystal", "bioluminescence", "cobalt-grid", "block-wall", "heavy-word", "glaze-realm", "thunder-anvil"];
const NATIVE_STYLES = ["flowing-captions", "dopamine", "ayu", "stillness"];

test('interactive-wave2：模組本體樣式接通宿主、原創舞台/預覽 CSS 已刪、換裝保留', () => {
  for (const id of CATALOG_STYLES) {
    assert.equal(LyricStyles.getStyle(id).status, 'implemented', id);
    assert.ok(H.modForStyle(id), id + ' 已接通模組宿主');
    assert.ok(!css.includes('[data-style="' + id + '"]'), id + ' 舞台 CSS 已刪');
    assert.ok(!css.includes('.preview-' + id + ' {'), id + ' 預覽 CSS 已刪（名片預覽）');
    assert.ok(css.includes('html[data-lyric-style="' + id + '"] .lyrics-container.lyric-embedded-list'), id + ' 嵌入換裝保留');
    assert.ok(css.includes('html[data-lyric-style="' + id + '"] .music-card'), id + ' music-card 換裝保留');
  }
});

test('interactive-wave2：非模組樣式維持原生舞台', () => {
  for (const id of NATIVE_STYLES) {
    assert.equal(LyricStyles.getStyle(id).status, 'implemented', id);
    assert.equal(H.modForStyle(id), null, id + ' 非模組本體');
    assert.ok(css.includes('[data-style="' + id + '"]'), id + ' 舞台 CSS 保留');
  }
});
