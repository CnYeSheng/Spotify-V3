'use strict';

// CSS 審計測試：全螢幕舞台藥丸封頂＋不顯示上下句。
// 根因回歸：基礎 .music-card 是 sticky; top:0，全螢幕改 fixed
// 只設 bottom 不重置 top，藥丸被拉伸成近全 viewport 高的直卡。

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const publicDir = path.join(__dirname, '..', 'public');
const css = fs.readFileSync(path.join(publicDir, 'styles.css'), 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, '');
const swSource = fs.readFileSync(path.join(publicDir, 'sw.js'), 'utf8');

const FS = 'html[data-lyric-fullscreen="on"]';

// 回傳所有「選擇器清單含 target（正規化空白後完全相等）」的規則 body
function ruleBodies(target) {
  const wanted = target.replace(/\s+/g, ' ').trim();
  const bodies = [];
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selectors = m[1].split(',').map(s => s.replace(/\s+/g, ' ').trim());
    if (selectors.includes(wanted)) bodies.push(m[2]);
  }
  return bodies;
}

function assertDecl(body, decl, label) {
  const pattern = new RegExp(
    decl.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s*') + '\\s*;');
  assert.ok(pattern.test(body), `${label} 應含 ${decl};\n實際: ${body.trim()}`);
}

test('根因前提仍在：基礎 .music-card 為 sticky 且 top:0', () => {
  const bodies = ruleBodies('.music-card');
  assert.ok(bodies.some(b => /position:\s*sticky/.test(b) && /top:\s*0/.test(b)),
    '基礎 .music-card 應為 sticky/top:0（全螢幕必須重置 top）');
});

test('全螢幕藥丸重置 top/right/height 並封頂 120px（桌面＋手機）', () => {
  const bodies = ruleBodies(`${FS} .music-card`);
  assert.ok(bodies.length >= 2, '應有桌面與手機兩條全螢幕 .music-card 規則');
  const desktop = bodies.find(b => /position:\s*fixed/.test(b));
  assert.ok(desktop, '全螢幕 .music-card 應為 fixed');
  for (const decl of [
    'top: auto', 'right: auto', 'height: auto', 'max-height: 120px',
    'align-content: center', 'grid-template-rows: auto auto',
  ]) assertDecl(desktop, decl, '全螢幕 .music-card');
  // 手機 media query 內同樣封頂（第二條規則）
  assert.ok(bodies.filter(b => /max-height:\s*120px/.test(b)).length >= 2,
    '桌面與手機 .music-card 都應 max-height:120px');
});

test('全螢幕藥丸白名單：只留封面/曲名/控制/進度，其餘直接子元素隱藏', () => {
  const bodies = ruleBodies(
    `${FS} .music-card > :not(.album-art):not(.track-info)` +
    ':not(.player-controls):not(.progress-container)');
  assert.equal(bodies.length, 1, '應有白名單隱藏規則');
  assertDecl(bodies[0], 'display: none !important', '白名單規則');
});

test('全螢幕藥丸子元素封頂，護欄/變體幾何不漏入撐高', () => {
  const art = ruleBodies(`${FS} .music-card .album-art`)
    .find(b => /max-height:\s*48px/.test(b));
  assert.ok(art, '封面應封頂 48px');
  assertDecl(art, 'height: 48px !important', '封面');
  assertDecl(art, 'margin: 0 !important', '封面');
  const play = ruleBodies(`${FS} .music-card .control-btn.play-pause`)[0];
  assert.ok(play, '應有播放鈕規則');
  assertDecl(play, 'max-height: 46px !important', '播放鈕');
  assertDecl(play, 'min-height: 46px !important', '播放鈕');
});

test('全螢幕不顯示上下句（含 prev2/next2），目前句與翻譯不受影響', () => {
  for (const cls of ['prev', 'next', 'prev2', 'next2']) {
    const bodies = ruleBodies(`${FS} .lyric-stage-${cls}`);
    assert.ok(
      bodies.some(b => /display:\s*none\s*!important/.test(b)),
      `全螢幕 .lyric-stage-${cls} 應 display:none !important`);
  }
  for (const cls of ['current', 'translation']) {
    const bodies = ruleBodies(`${FS} .lyric-stage-${cls}`);
    assert.ok(bodies.length > 0, `全螢幕 .lyric-stage-${cls} 規則應存在`);
    assert.ok(!bodies.some(b => /display:\s*none/.test(b)),
      `全螢幕 .lyric-stage-${cls} 不應被隱藏`);
  }
  // 非全螢幕上下句維持原樣：基礎規則仍是 -webkit-box 顯示
  const base = ruleBodies('.lyric-stage-prev');
  assert.ok(base.some(b => /display:\s*-webkit-box/.test(b)),
    '非全螢幕 .lyric-stage-prev 應維持顯示');
});

test('SW 快取版號遞增至 static-v25', () => {
  assert.ok(swSource.includes("const STATIC_CACHE = 'static-v25';"),
    'sw.js STATIC_CACHE 應為 static-v25');
});
