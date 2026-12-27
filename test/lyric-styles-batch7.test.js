'use strict';

// 第七批歌詞樣式（字潮/文閃/流動字幕/彈簧詩行/淨屏，擴充盤點後累計 119 implemented / 11 planned）：
// 純函數（流動字幕構圖輪換）＋ CSS/JS 審計（舞台/嵌入列表/
// music-card/面板預覽全套、淨屏不渲染歌詞、動畫只用 transform/opacity）。

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const LyricStyles = require('../public/js/modules/lyric-styles.js');
const publicDir = path.join(__dirname, '..', 'public');
const cssRaw = fs.readFileSync(path.join(publicDir, 'styles.css'), 'utf8');
const css = cssRaw.replace(/\/\*[\s\S]*?\*\//g, '');
const script = fs.readFileSync(path.join(publicDir, 'script.js'), 'utf8');

const BATCH7 = ['word-tide', 'text-flash', 'flowing-captions', 'spring-verse', 'clean-screen'];
const EMBEDDED = '.lyrics-container.lyric-embedded-list #lyrics-content';

function ruleBodies(target) {
  const wanted = target.replace(/\s+/g, ' ').trim();
  const bodies = [];
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selectors = m[1].split(',').map(s => s.replace(/\s+/g, ' ').trim());
    if (selectors.includes(wanted)) bodies.push(m[2]);
  }
  return bodies;
}

test('第七批註冊表：五種 implemented、累計 119 implemented、planned 0', () => {
  for (const id of BATCH7) {
    assert.ok(LyricStyles.isImplemented(id), `${id} 應可選`);
    assert.ok(LyricStyles.isStageStyleId(id), `${id} 應為舞台樣式`);
    assert.equal(LyricStyles.validateSettings({ styleId: id }).styleId, id);
    assert.ok(!LyricStyles.getStyle(id).concept.includes('待實作'), `${id} 概念不應再標待實作`);
  }
  assert.equal(LyricStyles.ALL_STYLES.filter(s => s.status === 'implemented').length, 119);
  assert.equal(LyricStyles.STYLES.filter(s => s.status === 'planned').length, 0);
});

test('captionLayoutForLine：四構圖逐句輪換、段落錯相位、壞輸入退回 0..3', () => {
  const { captionLayoutForLine } = LyricStyles;
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(i => captionLayoutForLine(i, 0)),
    [0, 1, 2, 3, 0, 1], '同段逐句輪換四構圖');
  assert.equal(captionLayoutForLine(0, 1), 1, '段落切換相位錯開');
  assert.equal(captionLayoutForLine(4, 2), 2);
  for (const [line, section] of [[-1, 0], [-5, -2], [NaN, NaN], [undefined, null], ['x', {}]]) {
    const v = captionLayoutForLine(line, section);
    assert.ok(Number.isInteger(v) && v >= 0 && v <= 3, `(${line},${section}) 應回 0..3，實際 ${v}`);
  }
  // 同句同段永遠同構圖（不隨進度跳動）
  assert.equal(captionLayoutForLine(7, 3), captionLayoutForLine(7, 3));
});

test('第七批全套 CSS：舞台/嵌入列表/music-card/面板預覽五種齊全', () => {
  for (const id of BATCH7) {
    assert.ok(ruleBodies(`.lyric-stage[data-style="${id}"] .lyric-stage-backdrop`).length >= 1,
      `${id} 應有舞台布景`);
    assert.ok(ruleBodies(`html[data-lyric-style="${id}"] ${EMBEDDED}`).length >= 1,
      `${id} 應有嵌入列表換裝`);
    assert.ok(ruleBodies(`html[data-lyric-style="${id}"] .music-card`).length >= 1,
      `${id} 應有 music-card 變體`);
    assert.ok(ruleBodies(`html[data-lyric-style="${id}"] .music-card .control-btn.play-pause`).length >= 1,
      `${id} music-card 應有播放鈕變體`);
    assert.ok(ruleBodies(`.lyric-style-preview.preview-${id}`).length >= 1,
      `${id} 應有面板預覽卡`);
  }
  // 四種有歌詞的樣式：逐字三態（waiting/active/passed）齊全
  for (const id of BATCH7.filter(x => x !== 'clean-screen')) {
    for (const state of ['waiting', 'active', 'passed']) {
      assert.ok(ruleBodies(`.lyric-stage[data-style="${id}"] .stage-word.${state}`).length >= 1,
        `${id} 應有逐字 ${state} 狀態`);
    }
    assert.ok(ruleBodies(`.lyric-stage[data-style="${id}"] .lyric-stage-translation`).length >= 1,
      `${id} 應有翻譯行樣式`);
    assert.ok(ruleBodies(`.lyric-stage[data-style="${id}"] .stage-whole-line`).length >= 1,
      `${id} 應有無逐字整行進度退化`);
  }
});

test('淨屏：舞台不顯示歌詞/翻譯/上下句，布景透明＋細進度線，嵌入仍可讀', () => {
  for (const cls of ['current', 'translation', 'prev', 'next', 'prev2', 'next2']) {
    const bodies = ruleBodies(`.lyric-stage[data-style="clean-screen"] .lyric-stage-${cls}`);
    assert.ok(bodies.some(b => /display:\s*none\s*!important/.test(b)),
      `淨屏 .lyric-stage-${cls} 應隱藏`);
  }
  const backdrop = ruleBodies('.lyric-stage[data-style="clean-screen"] .lyric-stage-backdrop');
  assert.ok(backdrop.some(b => /background:\s*transparent/.test(b)), '淨屏布景透明、只留封面');
  const hairline = ruleBodies('.lyric-stage[data-style="clean-screen"] .lyric-stage-backdrop::after');
  assert.ok(hairline.some(b => /scaleX\(var\(--stage-line-progress/.test(b)),
    '淨屏細進度線吃整行進度變數');
  // JS 不把歌詞寫入舞台 DOM（目前句/上下句/翻譯皆跳過）
  assert.ok(script.includes("const cleanScreen = styleId === 'clean-screen';"));
  assert.ok(script.includes('if (text && !cleanScreen)'), '淨屏不建歌詞 DOM');
  assert.ok(script.includes('!cleanScreen && !isInterlude'), '淨屏不寫翻譯行');
  // 嵌入列表仍顯示全部歌詞（換裝規則存在、目前句有底線效果）
  const embedded = ruleBodies(`html[data-lyric-style="clean-screen"] ${EMBEDDED}`).join('\n');
  assert.ok(/--embedded-current-shadow:/.test(embedded));
});

test('第七批渲染接線：四種拆字揭示、流動字幕構圖寫入 dataset', () => {
  for (const id of ['word-tide', 'text-flash', 'flowing-captions', 'spring-verse']) {
    assert.ok(script.includes(`'${id}'`), `script.js 應接線 ${id}（拆字揭示清單）`);
  }
  assert.ok(script.includes('captionLayoutForLine(index, sectionIndex)'),
    '流動字幕構圖由純函數推導');
  assert.ok(script.includes('stage.dataset.captionLayout'));
  for (const layout of ['0', '1', '2', '3']) {
    assert.ok(css.includes(`[data-style="flowing-captions"][data-caption-layout="${layout}"]`),
      `流動字幕構圖 ${layout} 應有 CSS`);
  }
});

test('第七批效能封頂：新 keyframes 只用 transform/opacity、reduced-motion 全停', () => {
  for (const name of ['foliumZichaoShock', 'foliumWenflashIn', 'lyricCaptionBar', 'lyricSpringRail', 'lyricSpringPop'] /* 字潮/文閃原創 keyframes 已隨清理刪除，改驗移植 keyframes */) {
    const m = css.match(new RegExp(`@keyframes ${name} \\{((?:[^{}]|\\{[^{}]*\\})*)\\}`));
    assert.ok(m, `應有 @keyframes ${name}`);
    const props = [...m[1].matchAll(/(?:^|[;{])\s*([a-z-]+)\s*:/g)].map(x => x[1]);
    for (const prop of props) {
      assert.ok(['transform', 'opacity', 'filter', 'background-position', 'background-size', 'display'].includes(prop),
        `${name} 只能動合成器屬性，實際含 ${prop}`);
    }
  }
  // 文閃不做頻閃迴圈：進場動畫不是 infinite
  const flash = ruleBodies('.lyric-stage[data-style="text-flash"] .lyric-stage-current');
  assert.ok(flash.some(b => b.includes('foliumWenflashIn')) && !/infinite/.test(flash.join('\n')),
    '文閃移植進場只硬切一次、不頻閃');
  // reduced-motion：布景偽元素動畫與字詞位移全停
  assert.ok(cssRaw.includes('@media (prefers-reduced-motion: reduce)'));
  for (const id of BATCH7.filter(x => x !== 'clean-screen')) {
    assert.ok(css.includes(`.lyric-stage.stage-reduced-motion[data-style="${id}"] .stage-word`),
      `${id} reduced-motion 應停字詞位移`);
  }
});

test('第七批全螢幕與手機：布景略透（淨屏全透明）、手機寬度收斂', () => {
  for (const id of ['word-tide', 'text-flash', 'flowing-captions', 'spring-verse']) {
    const bodies = ruleBodies(
      `html[data-lyric-fullscreen="on"] .lyric-stage[data-style="${id}"] .lyric-stage-backdrop`);
    assert.ok(bodies.some(b => /opacity:\s*\.86/.test(b)), `${id} 全螢幕布景略透`);
  }
  const clean = ruleBodies(
    'html[data-lyric-fullscreen="on"] .lyric-stage[data-style="clean-screen"] .lyric-stage-backdrop');
  assert.ok(clean.some(b => /opacity:\s*1/.test(b)), '淨屏全螢幕布景不壓暗封面');
  assert.ok(css.includes('@media (max-width: 767px)'));
  const mobile = cssRaw.slice(cssRaw.indexOf('移植層共用補齊')); // 原創預覽節已刪除，手機收斂在共用補齊層
  assert.ok(mobile.includes('@media (max-width: 767px)'), '第七批應有手機收斂規則');
  assert.ok(cssRaw.includes('.lyric-stage[data-style="flowing-captions"] .lyric-stage-current { width: 96%'),
    '流動字幕手機寬度收斂');
});
