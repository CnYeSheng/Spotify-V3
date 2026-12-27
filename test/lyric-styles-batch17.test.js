'use strict';
/** lyric-styles-batch17（波2改寫）：原移植層/原創舞台 CSS 已由 Folium 模組本體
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
const CATALOG_STYLES = ["abyss-specimen", "color-newspaper", "perler-workshop", "polarity-typesetting", "four-seasons-path", "aurora", "backdrop", "bilingual-ruby", "bioluminescence", "block-wall", "blood-moon-crows", "blueprint", "bopo-white-paper", "candy-flight", "cassette-98", "chainsaw-sparks", "cobalt-grid", "code-rain", "convex-lens-theatre", "css-cube", "dada-collage", "dark-industrial-archive", "darkroom", "doomsday-viaduct", "dynamic-wave-glow", "electro-etch", "embers", "film-noir", "fl-track-deck", "flipbook-theatre", "frost-crystal", "glaze-realm", "glitch-channel", "glitter-flow", "glow-emoji-pile", "hanabi-lizi", "handwriting", "heavy-word", "huajian", "huayu", "hz52", "interstellar", "iron-time", "jizura-pv", "kinetic-lab", "kinetic-typesetting", "last-metro", "letterpress", "macro-terminal-cinema", "mirror-tide", "miside-drop", "misty-jiangnan", "moon-steps", "motion-path", "neon-rain-alley", "non-euclidean-portal", "optical-slit", "paper-flash", "particle-lyrics", "pixel-journey", "pixel-odyssey", "pop-halftone", "quiet-snow", "raster-word-realm", "sent", "sent-ios26", "signal-tear", "soundtrack-lockmirror", "spatial-glass", "spatial-wandering-line", "spring-verse", "star-tide", "star-trail-tracking", "stargazing", "sunset-highway", "suspended-balance", "sweet-lyrics", "swiss-collage", "teleprompter", "text-flash", "thunder-anvil", "timebreak-blade", "tunnel-headlight", "underwater-classroom", "vinyl", "voxel-arcade", "washi-poem-mirror", "wave-glow", "weightless-architecture", "word-tide", "clean-screen"];
const NATIVE_STYLES = ["ayu", "blank-stage", "chorus", "clockwork", "cloud-steps", "condensed-color", "confide", "dopamine", "fireworks", "floating-name", "flowing-captions", "flowing-captions-full", "flowing-captions-simple", "jump-jump", "light-painting", "loop", "lumen-flow", "mega-screen", "metaphor", "mindscape", "mirror-stage", "mist-note", "monet", "sonnet", "townscape", "tuning", "stillness"];

test('lyric-styles-batch17：模組本體樣式接通宿主、原創舞台/預覽 CSS 已刪、換裝保留', () => {
  for (const id of CATALOG_STYLES) {
    assert.equal(LyricStyles.getStyle(id).status, 'implemented', id);
    assert.ok(H.modForStyle(id), id + ' 已接通模組宿主');
    assert.ok(!css.includes('[data-style="' + id + '"]'), id + ' 舞台 CSS 已刪');
    assert.ok(!css.includes('.preview-' + id + ' {'), id + ' 預覽 CSS 已刪（名片預覽）');
    assert.ok(css.includes('html[data-lyric-style="' + id + '"] .lyrics-container.lyric-embedded-list'), id + ' 嵌入換裝保留');
    assert.ok(css.includes('html[data-lyric-style="' + id + '"] .music-card'), id + ' music-card 換裝保留');
  }
});

test('lyric-styles-batch17：非模組樣式維持原生舞台', () => {
  for (const id of NATIVE_STYLES) {
    assert.equal(LyricStyles.getStyle(id).status, 'implemented', id);
    assert.equal(H.modForStyle(id), null, id + ' 非模組本體');
    assert.ok(css.includes('[data-style="' + id + '"]'), id + ' 舞台 CSS 保留');
  }
});
