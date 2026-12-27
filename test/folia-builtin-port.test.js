'use strict';
/**
 * Folia 內建 19 種移植（2026-12-27，AGPL-3.0，見 NOTICE）：
 * 註冊表概念標明 Folia 來源、CSS 移植層 19 種齊全且附來源註記、
 * 互動 116 種不減少（靜止不互動）、Canvas 預算封頂與降載。
 */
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

// 本專案 id -> Folia 目錄名
const PORTED = {
  'lumen-flow': 'classic', 'mindscape': 'cadenza', 'cloud-steps': 'partita',
  'floating-name': 'fume', 'monet': 'monet', 'chorus': 'cappella',
  'confide': 'tilt', 'loop': 'claddagh', 'mirror-stage': 'diorama',
  'clockwork': 'pendolo', 'sonnet': 'sonnet', 'condensed-color': 'tempera',
  'light-painting': 'lumiere', 'fireworks': 'hanabi', 'stillness': 'still',
  'mist-note': 'nebbia', 'townscape': 'machi', 'metaphor': 'metaphor',
  'tuning': 'tune'
};

test('Folia 移植：19 種註冊表概念標明來源且仍 implemented', () => {
  assert.equal(Object.keys(PORTED).length, 19);
  for (const [id, folia] of Object.entries(PORTED)) {
    const style = LyricStyles.getStyle(id);
    assert.ok(style, `${id} 存在`);
    assert.equal(style.status, 'implemented', `${id} implemented`);
    assert.equal(style.origin, 'folia-builtin', `${id} origin`);
    assert.ok(style.concept.includes(`Folia ${folia} 移植`), `${id} 概念標明 Folia ${folia}`);
  }
});

test('Folia 移植：CSS 移植層 19 種舞台/預覽齊全且附授權標頭', () => {
  assert.ok(css.includes('Folia 內建 19 種歌詞樣式移植層'), '移植層標頭');
  assert.ok(css.includes('AGPL-3.0'), '授權註記');
  for (const [id, folia] of Object.entries(PORTED)) {
    assert.ok(css.includes(`.lyric-stage[data-style="${id}"] .lyric-stage-current`), `${id} 舞台目前句`);
    assert.ok(css.includes(`.lyric-stage[data-style="${id}"] .lyric-stage-backdrop`), `${id} 布景`);
    assert.ok(css.includes(`.preview-${id}`), `${id} 面板預覽`);
    assert.ok(css.includes(`${folia}/`), `${id} Folia 來源檔案註記`);
  }
});

test('Folia 移植：互動 116 種不減少、靜止維持不互動', () => {
  const ids = LyricStyles.ALL_STYLES.map(s => s.id);
  assert.equal(ids.length, 119);
  assert.equal(ids.filter(id => LyricStyles.isInteractiveStyleId(id)).length, 116);
  assert.equal(LyricStyles.isInteractiveStyleId('stillness'), false);
  for (const id of Object.keys(PORTED)) {
    if (id !== 'stillness') assert.equal(LyricStyles.isInteractiveStyleId(id), true, `${id} 互動`);
  }
});

test('Folia 移植：鏡台/繪光常駐粒子預算封頂、手機降載、reduced-motion 歸零', () => {
  for (const id of ['mirror-stage', 'light-painting']) {
    assert.ok(LyricStyles.AMBIENT_PARTICLE_STYLE_IDS.includes(id), `${id} 常駐`);
    assert.ok(LyricStyles.STAGE_CANVAS_STYLE_IDS.includes(id), `${id} canvas`);
    const normal = LyricStyles.ambientParticleBudget(id, 'normal', 1280, false);
    const chaotic = LyricStyles.ambientParticleBudget(id, 'chaotic', 1280, false);
    const mobile = LyricStyles.ambientParticleBudget(id, 'chaotic', 390, false);
    assert.ok(normal.maxParticles > 0 && chaotic.maxParticles > normal.maxParticles, `${id} 強度分級`);
    assert.ok(mobile.maxParticles < chaotic.maxParticles, `${id} 手機降載`);
    assert.equal(LyricStyles.ambientParticleBudget(id, 'normal', 1280, true).maxParticles, 0, `${id} reduced-motion 歸零`);
    assert.ok(script.includes(`styleId === '${id}'`), `${id} script 粒子分支`);
  }
  // 花火 Folia hanabi night 火花色盤
  assert.ok(script.includes("'#ffd166', '#ff6fa5', '#7bdff2'"), 'hanabi sparks 色盤');
});

test('Folia 移植：NOTICE 移植清單與 SW 版號', () => {
  assert.ok(notice.includes('public/styles.css'), 'NOTICE 列 styles.css');
  assert.ok(notice.includes('public/script.js'), 'NOTICE 列 script.js');
  assert.ok(!notice.includes('(none yet'), 'NOTICE 不再是待移植');
  assert.ok(sw.includes("static-v49"), 'SW static-v49');
});
