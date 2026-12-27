'use strict';
/** interactive-wave4（波2改寫）：原移植層/原創舞台 CSS 已由 Folium 模組本體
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
const CATALOG_STYLES = ["darkroom", "chainsaw-sparks", "blood-moon-crows", "spatial-glass", "tunnel-headlight", "blueprint", "film-noir", "non-euclidean-portal", "underwater-classroom", "last-metro", "hanabi-lizi", "doomsday-viaduct", "paper-flash", "motion-path", "star-trail-tracking", "mirror-tide", "aurora", "hz52", "text-flash", "star-tide", "miside-drop", "clean-screen", "huayu", "stargazing", "moon-steps", "glitter-flow", "glitch-channel", "pixel-journey", "backdrop", "letterpress", "word-tide", "candy-flight", "bilingual-ruby", "huajian", "teleprompter", "jizura-pv", "kinetic-lab", "vinyl", "wave-glow", "dynamic-wave-glow", "iron-time", "sent", "sweet-lyrics", "code-rain", "quiet-snow", "embers", "interstellar", "particle-lyrics", "css-cube", "electro-etch", "frost-crystal", "bioluminescence", "cobalt-grid", "block-wall", "heavy-word", "glaze-realm", "thunder-anvil"];
const NATIVE_STYLES = ["ayu", "stillness"];

test('interactive-wave4：模組本體樣式接通宿主、原創舞台/預覽 CSS 已刪、換裝保留', () => {
  for (const id of CATALOG_STYLES) {
    assert.equal(LyricStyles.getStyle(id).status, 'implemented', id);
    assert.ok(H.modForStyle(id), id + ' 已接通模組宿主');
    assert.ok(!css.includes('[data-style="' + id + '"]'), id + ' 舞台 CSS 已刪');
    assert.ok(!css.includes('.preview-' + id + ' {'), id + ' 預覽 CSS 已刪（名片預覽）');
    assert.ok(css.includes('html[data-lyric-style="' + id + '"] .lyrics-container.lyric-embedded-list'), id + ' 嵌入換裝保留');
    assert.ok(css.includes('html[data-lyric-style="' + id + '"] .music-card'), id + ' music-card 換裝保留');
  }
});

test('interactive-wave4：非模組樣式維持原生舞台', () => {
  for (const id of NATIVE_STYLES) {
    assert.equal(LyricStyles.getStyle(id).status, 'implemented', id);
    assert.equal(H.modForStyle(id), null, id + ' 非模組本體');
    assert.ok(css.includes('[data-style="' + id + '"]'), id + ' 舞台 CSS 保留');
  }
});
