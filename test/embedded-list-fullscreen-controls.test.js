'use strict';

// 嵌入列表模式（非全螢幕舞台樣式顯示全部歌詞＋樣式保留）與
// 全螢幕查歌詞/調快/調慢的純函數＋CSS/HTML/JS 審計測試。

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const LyricStyles = require('../public/js/modules/lyric-styles.js');
const publicDir = path.join(__dirname, '..', 'public');
const css = fs.readFileSync(path.join(publicDir, 'styles.css'), 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, '');
const html = fs.readFileSync(path.join(publicDir, 'index.html'), 'utf8');
const script = fs.readFileSync(path.join(publicDir, 'script.js'), 'utf8');

const FS = 'html[data-lyric-fullscreen="on"]';
const EMBEDDED = '.lyrics-container.lyric-embedded-list #lyrics-content';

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

test('lyricPresentationMode：classic 列表 / 嵌入列表 / 全螢幕舞台三態', () => {
  const { lyricPresentationMode } = LyricStyles;
  const visible = { playerDisplay: 'grid', authDisplay: 'none' };
  const hidden = { playerDisplay: 'none', authDisplay: '' };
  assert.equal(lyricPresentationMode({ styleId: 'classic', fullscreenStage: true }, visible),
    'classic-list', 'classic 即使開全螢幕開關仍是經典列表');
  assert.equal(lyricPresentationMode({ styleId: 'mirror-stage', fullscreenStage: false }, visible),
    'embedded-list', '結束全螢幕後舞台樣式改嵌入列表（全部歌詞）');
  assert.equal(lyricPresentationMode({ styleId: 'mirror-stage', fullscreenStage: true }, visible),
    'fullscreen-stage', '全螢幕舞台只顯示目前句');
  assert.equal(lyricPresentationMode({ styleId: 'mirror-stage', fullscreenStage: true }, hidden),
    'embedded-list', '播放器未顯示不套全螢幕，退回嵌入列表不藏登入卡');
  assert.equal(lyricPresentationMode({ styleId: 'moon-steps', fullscreenStage: true }, visible),
    'classic-list', 'planned 樣式退回 classic');
  assert.equal(lyricPresentationMode(null, visible), 'classic-list');
  // 39 種已實作舞台樣式三態都成立
  const stageStyles = LyricStyles.ALL_STYLES
    .filter(s => s.status === 'implemented' && s.id !== 'classic');
  assert.equal(stageStyles.length, 39);
  for (const style of stageStyles) {
    assert.equal(lyricPresentationMode({ styleId: style.id, fullscreenStage: false }, visible),
      'embedded-list', `${style.id} 非全螢幕應嵌入列表`);
    assert.equal(lyricPresentationMode({ styleId: style.id, fullscreenStage: true }, visible),
      'fullscreen-stage', `${style.id} 全螢幕應舞台`);
  }
});

test('歌詞偏移步進與顯示格式沿用既有按鈕（調快 -100ms / 調慢 +100ms）', () => {
  assert.equal(LyricStyles.LYRICS_OFFSET_STEP_MS, 100);
  assert.equal(LyricStyles.lyricsOffsetDelta('fast'), -100);
  assert.equal(LyricStyles.lyricsOffsetDelta('slow'), 100);
  assert.equal(LyricStyles.lyricsOffsetDelta('reset'), 0);
  assert.equal(LyricStyles.lyricsOffsetDelta(undefined), 0);
  assert.equal(LyricStyles.formatLyricsOffset(0), '0.0s');
  assert.equal(LyricStyles.formatLyricsOffset(500), '+0.5s');
  assert.equal(LyricStyles.formatLyricsOffset(-100), '-0.1s');
  assert.equal(LyricStyles.formatLyricsOffset(1234), '+1.2s');
  assert.equal(LyricStyles.formatLyricsOffset(NaN), '0.0s');
  assert.equal(LyricStyles.formatLyricsOffset(undefined), '0.0s');
});

test('Esc 決策：先關查歌詞 modal，再關面板，最後才退出全螢幕', () => {
  const { escapeKeyAction } = LyricStyles;
  assert.equal(escapeKeyAction({
    lyricsSearchOpen: true, stylePanelOpen: true, fullscreenActive: true
  }), 'close-lyrics-search', 'modal 在最上層，先關 modal 不退出');
  assert.equal(escapeKeyAction({ stylePanelOpen: true, fullscreenActive: true }),
    'close-style-panel');
  assert.equal(escapeKeyAction({ themePanelOpen: true, fullscreenActive: true }), 'defer');
  assert.equal(escapeKeyAction({ anyModalOpen: true, fullscreenActive: true }), 'defer');
  assert.equal(escapeKeyAction({ fullscreenActive: true }), 'exit-fullscreen');
  assert.equal(escapeKeyAction({}), 'none');
  assert.equal(escapeKeyAction(null), 'none');
});

test('嵌入列表 CSS：全列表顯示、可捲動、目前句高亮，舞台盒只在全螢幕取代列表', () => {
  const bodies = ruleBodies(EMBEDDED);
  assert.ok(bodies.length >= 1, '應有嵌入列表容器規則');
  const main = bodies.find(b => /overflow-y:\s*auto/.test(b));
  assert.ok(main, '嵌入列表應 overflow-y:auto 可捲動');
  assert.ok(/display:\s*block/.test(main), '嵌入列表應顯示（非隱藏）');
  assert.ok(/background:\s*var\(--embedded-bg\)/.test(main), '背景吃樣式變數');
  assert.ok(/--lyric-active:\s*var\(--embedded-ink\)/.test(main),
    '逐字/目前句色吃嵌入配色');
  const current = ruleBodies(`${EMBEDDED} .lyrics-line.current`);
  assert.ok(current.some(b => /background:\s*var\(--embedded-current-bg\)/.test(b)),
    '目前句高亮吃樣式目前句背景');
  // 舞台盒取代列表只剩全螢幕路徑（lyric-stage-active 由 JS 只在全螢幕加）
  const hide = ruleBodies('.lyrics-container.lyric-stage-active #lyrics-content');
  assert.ok(hide.some(b => /display:\s*none\s*!important/.test(b)));
  assert.ok(script.includes("classList.toggle('lyric-stage-active', fullscreenActive)"),
    'lyric-stage-active 只在全螢幕加，嵌入模式列表不被隱藏');
  assert.ok(script.includes("classList.toggle('lyric-embedded-list', embeddedList)"));
  assert.ok(script.includes('this._stageEl.hidden = !fullscreenActive'),
    '舞台盒只在全螢幕顯示');
});

test('39 種樣式都有嵌入換裝且背景互不相同（配色/背景有區別）', () => {
  const stageStyles = LyricStyles.ALL_STYLES
    .filter(s => s.status === 'implemented' && s.id !== 'classic');
  const backgrounds = new Set();
  for (const style of stageStyles) {
    const bodies = ruleBodies(
      `html[data-lyric-style="${style.id}"] ${EMBEDDED}`);
    assert.ok(bodies.length >= 1, `${style.id} 應有嵌入換裝規則`);
    const body = bodies.join('\n');
    const bg = body.match(/--embedded-bg:\s*([^;]+);/);
    assert.ok(bg, `${style.id} 應定義 --embedded-bg`);
    backgrounds.add(bg[1].replace(/\s+/g, ' ').trim());
    assert.ok(/--embedded-ink:/.test(body), `${style.id} 應定義墨色`);
    assert.ok(/--embedded-accent:/.test(body), `${style.id} 應定義強調色`);
    assert.ok(/--embedded-current-bg:/.test(body), `${style.id} 應定義目前句效果`);
  }
  assert.equal(backgrounds.size, 39, '39 種嵌入背景應互不相同');
});

test('全螢幕浮動按鈕組含查歌詞/調快/偏移顯示/調慢且標籤可辨識', () => {
  const group = html.match(/id="stage-fab-group"[\s\S]*?id="stage-fab-exit"/);
  assert.ok(group, '應有 stage-fab-group');
  for (const [id, label] of [
    ['stage-fab-search', '查歌詞'],
    ['stage-fab-fast', '調快'],
    ['stage-fab-slow', '調慢'],
    ['stage-fab-offset-display', '0.0s']
  ]) {
    assert.ok(group[0].includes(`id="${id}"`), `浮動組應含 #${id}`);
    assert.ok(group[0].includes(label), `浮動組應含標籤「${label}」`);
  }
  assert.ok(group[0].includes('aria-label="歌詞調快 0.1 秒"'));
  assert.ok(group[0].includes('aria-label="歌詞調慢 0.1 秒"'));
});

test('全螢幕按鈕綁定重用既有 modal 與 adjustLyricsOffset，偏移顯示同步', () => {
  assert.ok(script.includes("getElementById('stage-fab-search')"));
  assert.ok(script.includes('this.showLyricsSearchModal()'),
    '查歌詞開既有搜尋歌詞 modal');
  assert.ok(script.includes("getElementById('stage-fab-fast')"));
  assert.ok(script.includes("getElementById('stage-fab-slow')"));
  assert.ok(script.includes('lyricsOffsetDelta(direction)'),
    '步進走純函數（與既有按鈕同量）');
  assert.ok(script.includes('this.adjustLyricsOffset(delta)'),
    '調快/調慢重用 adjustLyricsOffset');
  assert.ok(script.includes('_syncStageOffsetDisplay'),
    '偏移顯示同步函數存在');
  assert.ok(script.includes("getElementById('stage-fab-offset-display')"));
  // Esc 先關 modal 再退出（決策純函數＋關閉呼叫）
  assert.ok(script.includes('escapeKeyAction(state)'));
  assert.ok(script.includes('this.hideLyricsSearchModal()'));
});

test('全螢幕 modal z-index 蓋過藥丸與浮動鈕，藥丸鈕觸控尺寸足夠', () => {
  const modal = ruleBodies(`${FS} #lyrics-search-modal`);
  assert.ok(modal.length >= 1, '全螢幕應墊高查歌詞 modal z-index');
  const modalZ = Number(modal[0].match(/z-index:\s*(\d+)/)[1]);
  const fab = ruleBodies(`${FS} .stage-fab-group`)
    .find(b => /z-index:/.test(b));
  const pill = ruleBodies(`${FS} .music-card`)
    .find(b => /z-index:/.test(b));
  const fabZ = Number(fab.match(/z-index:\s*(\d+)/)[1]);
  const pillZ = Number(pill.match(/z-index:\s*(\d+)/)[1]);
  assert.ok(modalZ > fabZ && modalZ > pillZ,
    `modal z=${modalZ} 應大於浮動鈕 z=${fabZ} 與藥丸 z=${pillZ}`);
  assert.ok(modalZ > 10002, 'modal 應蓋過樣式面板（10002）');
  const fabPill = ruleBodies(`${FS} .stage-fab-pill`);
  assert.ok(fabPill.some(b => /min-height:\s*46px/.test(b)),
    '桌面藥丸鈕高度至少 46px');
  assert.ok(fabPill.some(b => /min-height:\s*44px/.test(b)),
    '手機藥丸鈕高度至少 44px');
});

test('自驅時鐘依模式餵入：全螢幕舞台盒、嵌入列表高亮，classic 停鐘', () => {
  assert.ok(script.includes('if (this._isFullscreenStageActive()) {\n                    this._updateLyricStage(now);'),
    '全螢幕時鐘餵舞台盒');
  assert.ok(script.includes('this.updateLyricsHighlight(now);'),
    '嵌入時鐘餵列表高亮（防凍結不退步）');
  assert.ok(script.includes('if (stageActive) this._startStageClock(); else this._stopStageClock();'),
    '切回 classic 停鐘');
});
