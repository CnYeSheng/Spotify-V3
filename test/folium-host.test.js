// folium-host.test.js — Folium 模組宿主 runtime（波1：研究＋宿主）
// 合成模組由本檔注入（importModule/fetchJson 假件），不執行任何
// 外部程式碼；驗證 props 映射、生命週期、rAF 管理與錯誤隔離。
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const H = require('../public/js/modules/folium-host.js');

const LYRICS = [
  { text: '第一句歌詞', time: 1000, endTime: 4000, translation: 'first line',
    words: [
      { text: '第一', time: 1000, duration: 1000 },
      { text: '句', time: 2000, duration: 1000 },
      { text: '歌詞', time: 3000, duration: 1000 }
    ] },
  { text: '第二句', time: 6000, endTime: 9000 }
];

function makeState(overrides) {
  return Object.assign({
    lyrics: LYRICS,
    lyricsKey: 'track-1|synced|2',
    durationMs: 200000,
    track: { id: 'track-1', name: '歌名', artist: '歌手', album: '專輯', image: 'https://img/cover.jpg' },
    lyricTimeMs: 2500,
    playbackMs: 2400,
    isPlaying: true,
    coverUrl: 'https://img/cover.jpg',
    theme: {
      name: 'test', backgroundColor: '#101010', primaryColor: '#ffffff',
      accentColor: '#1ed760', secondaryColor: '#aaaaaa',
      animationIntensity: 'normal', isDaylight: false
    },
    transparentBackdrop: false,
    display: { showText: true, lyricsFontScale: 1 }
  }, overrides || {});
}

function makeEnv(moduleFactory, manifest) {
  const rafQueue = new Map();
  let rafSeq = 0;
  const intervals = new Map();
  let intervalSeq = 0;
  const env = {
    importModule: async (url) => {
      env.importedUrls.push(url);
      return moduleFactory(url);
    },
    fetchJson: async (url) => {
      env.fetchedUrls.push(url);
      if (manifest instanceof Error) throw manifest;
      return manifest || { folium: 1, id: 'lizi-imessage-504', version: '1.0.0', client: 'client.mjs' };
    },
    requestAnimationFrame: (cb) => { rafQueue.set(++rafSeq, cb); return rafSeq; },
    cancelAnimationFrame: (id) => { rafQueue.delete(id); },
    setInterval: (cb, ms) => { intervals.set(++intervalSeq, { cb, ms }); return intervalSeq; },
    clearInterval: (id) => { intervals.delete(id); },
    now: () => 123456,
    isHidden: () => env.hidden,
    hidden: false,
    storage: {
      data: {},
      getItem(k) { return k in this.data ? this.data[k] : null; },
      setItem(k, v) { this.data[k] = String(v); },
      removeItem(k) { delete this.data[k]; }
    },
    importedUrls: [],
    fetchedUrls: [],
    pumpFrames(n) {
      for (let i = 0; i < (n || 1); i++) {
        const cbs = Array.from(rafQueue.values());
        rafQueue.clear();
        cbs.forEach((cb) => cb(123456));
      }
    },
    rafPending: () => rafQueue.size,
    intervals
  };
  return env;
}

function fakeContainer() {
  return { clientWidth: 1280, clientHeight: 720, ownerDocument: null };
}

test('MOD_CATALOG：代表模組（MIT/AGPL/MIT）對應既有 styleId', () => {
  assert.ok(H.MOD_CATALOG.length >= 26, '波2 vendor 後 catalog 擴充');
  assert.equal(H.modForStyle('sent').modId, 'lizi-imessage-504');
  assert.equal(H.modForStyle('sent').license, 'MIT');
  assert.equal(H.modForStyle('sent-ios26').modId, 'lizi-669-sent-ios26');
  assert.equal(H.modForStyle('sent-ios26').license, 'AGPL-3.0');
  assert.equal(H.modForStyle('vinyl').modId, 'vinyl-disc');
  assert.equal(H.modForStyle('vinyl').license, 'MIT');
  assert.equal(H.modForStyle('classic'), null);
  for (const mod of H.MOD_CATALOG) {
    assert.match(mod.source, /^https:\/\/(?:github\.com|cnb\.cool)\//);
    assert.match(mod.sourceCommit, /^[0-9a-f]{40}$/);
    assert.equal(H.modBasePath(mod), 'folium-mods/' + mod.modId + '/');
  }
});

test('toFoliumLines：毫秒→秒、逐字、renderHints、凍結、無逐字行補整行 word', () => {
  const lines = H.toFoliumLines(LYRICS, { durationMs: 200000 });
  assert.equal(lines.length, 2);
  assert.equal(lines[0].startTime, 1);
  assert.equal(lines[0].endTime, 4);
  assert.equal(lines[0].fullText, '第一句歌詞');
  assert.equal(lines[0].translation, 'first line');
  assert.deepEqual(lines[0].words.map((w) => [w.text, w.startTime, w.endTime]), [
    ['第一', 1, 2], ['句', 2, 3], ['歌詞', 3, 4]
  ]);
  assert.equal(lines[0].renderHints.rawDuration, 3);
  assert.equal(lines[0].renderHints.timingClass, 'normal');
  assert.ok(lines[0].renderHints.renderEndTime > 4);
  assert.ok(lines[0].renderHints.renderEndTime <= 6, 'renderEnd 不越過下一句');
  assert.equal(lines[1].words.length, 1);
  assert.equal(lines[1].words[0].text, '第二句');
  assert.equal(lines[1].words[0].startTime, 6);
  assert.ok(Object.isFrozen(lines) && Object.isFrozen(lines[0]) &&
    Object.isFrozen(lines[0].words) && Object.isFrozen(lines[0].renderHints));
});

test('lineIndexAt：句內回索引、間隙與首句前回 -1', () => {
  const lines = H.toFoliumLines(LYRICS, { durationMs: 200000 });
  assert.equal(H.lineIndexAt(lines, 0.5), -1);
  assert.equal(H.lineIndexAt(lines, 2.5), 0);
  assert.equal(H.lineIndexAt(lines, 5.5), -1, '第一句 renderEnd 後、第二句前是間隙');
  assert.equal(H.lineIndexAt(lines, 7), 1);
});

test('設定 schema：預設合併、數值 clamp、select/color 校验、secret 不入值', () => {
  const schema = [
    { key: 'size', type: 'number', min: 0, max: 10, defaultValue: 4 },
    { key: 'on', type: 'boolean', defaultValue: true },
    { key: 'mode', type: 'select', options: [{ value: 'a' }, { value: 'b' }], defaultValue: 'b' },
    { key: 'tint', type: 'color', defaultValue: '#FF0000' },
    { key: 'apiKey', type: 'secret' }
  ];
  assert.deepEqual(H.defaultSettings(schema),
    { size: 4, on: true, mode: 'b', tint: '#FF0000' });
  const v = H.validateSettingsValues(schema,
    { size: 99, on: 'yes', mode: 'zzz', tint: '#00FF00', apiKey: 'x', unknown: 1 });
  assert.equal(v.size, 10);
  assert.equal(v.on, false);
  assert.equal(v.mode, 'b', '非法 select 退回預設');
  assert.equal(v.tint, '#00ff00');
  assert.ok(!('apiKey' in v) && !('unknown' in v));
});

test('lyrics/theme 輔助：分詞、關鍵詞色、上下句、字體', () => {
  const lines = H.toFoliumLines(LYRICS, {});
  assert.ok(H.segmentWords(lines[0]).length >= 1);
  const ranges = H.buildWordColorRanges('第一句歌詞第一', [{ word: '第一', color: '#f00' }]);
  assert.deepEqual(ranges.map((r) => [r.startOffset, r.endOffset]), [[0, 2], [5, 7]]);
  assert.equal(H.resolveWordColor('歌詞', [{ word: '歌詞', color: '#0f0' }], '#fff'), '#0f0');
  assert.equal(H.resolveWordColor('其他', [], '#fff'), '#fff');
  assert.equal(H.getUpcomingLine(lines, 0).fullText, '第二句');
  assert.equal(H.getUpcomingLines(lines, -1, 1).length, 1);
  assert.equal(H.getRecentCompletedLine(lines, -1, 5.5).fullText, '第一句歌詞');
  assert.match(H.resolveFontStack({ fontStyle: 'serif' }), /serif/);
  assert.equal(H.resolveFontWeight({ fontWeight: 700 }, 600), 700);
  assert.equal(H.resolveFontWeight({}, 600), 600);
});

test('parseLyricsTrack：lrc 與 enhanced-lrc 子集，非法格式拋錯', () => {
  const plain = H.parseLyricsTrack({ format: 'lrc', text: '[00:01.00]你好\n[00:03.50]世界' });
  assert.equal(plain.isWordByWord, false);
  assert.equal(plain.lines[1].startTime, 3.5);
  const enhanced = H.parseLyricsTrack({
    format: 'enhanced-lrc',
    text: '[00:01.00]<00:01.00>你<00:01.50>好'
  });
  assert.equal(enhanced.isWordByWord, true);
  assert.equal(enhanced.lines[0].words[1].startTime, 1.5);
  assert.throws(() => H.parseLyricsTrack({ format: 'qrc', text: 'x' }),
    /invalid-lyrics-track/);
});

test('宿主生命週期：activate 一次、mount ctx、rAF 餵時、暫停停、換歌重掛、卸載清理', async () => {
  const calls = { activate: 0, mount: 0, dispose: 0, onDispose: 0, frame: 0, lyricTime: [], change: 0 };
  let capturedCtx = null;
  let capturedFolium = null;
  const env = makeEnv(() => ({
    default: (folium) => {
      calls.activate++;
      capturedFolium = folium;
      folium.registries.visualizers.register({
        id: 'hello',
        label: { 'zh-CN': '你好', en: 'Hello' },
        settings: [{ key: 'size', type: 'number', min: 0, max: 10, defaultValue: 4 }],
        mount: (container, ctx) => {
          calls.mount++;
          capturedCtx = ctx;
          ctx.onFrame(() => { calls.frame++; });
          ctx.onLyricTime((s) => { calls.lyricTime.push(s); });
          ctx.onChange(() => { calls.change++; });
          ctx.every(1000, () => {});
          ctx.onDispose(() => { calls.onDispose++; });
          return () => { calls.dispose++; };
        }
      });
      return () => {};
    }
  }));
  const host = H.createHost(env);
  let state = makeState();
  const errors = [];
  const result = await host.mountStyle({
    styleId: 'sent',
    container: fakeContainer(),
    getState: () => state,
    onError: (info) => errors.push(info)
  });
  assert.equal(result.modId, 'lizi-imessage-504');
  assert.deepEqual(env.fetchedUrls, ['folium-mods/lizi-imessage-504/mod.json']);
  assert.deepEqual(env.importedUrls, ['folium-mods/lizi-imessage-504/client.mjs']);
  assert.equal(calls.activate, 1);
  assert.equal(calls.mount, 1);
  assert.equal(capturedFolium.modId, 'lizi-imessage-504');
  assert.equal(capturedFolium.host.folium.major, 1);
  assert.equal(capturedCtx.lines.length, 2);
  assert.equal(capturedCtx.song.title, '歌名');
  assert.equal(capturedCtx.song.source, 'spotify');
  assert.equal(capturedCtx.seed, 'track-1');
  assert.equal(capturedCtx.staticMode, false);
  assert.equal(capturedCtx.isPreview, false);
  assert.equal(capturedCtx.lyricTime.get(), 2.5);
  assert.equal(capturedCtx.getLineIndex(), 0);
  assert.equal(capturedCtx.isPaused(), false);
  assert.equal(capturedCtx.getTheme().accentColor, '#1ed760');
  assert.equal(capturedCtx.getTheme().animationIntensity, 'normal');
  assert.equal(capturedCtx.getCoverUrl(), 'https://img/cover.jpg');
  assert.equal(capturedCtx.getDuration(), 200);
  assert.deepEqual(capturedCtx.getSettings(), { size: 4 });
  assert.equal(capturedCtx.getDisplay().lyricsFontScale, 1);
  assert.deepEqual(capturedCtx.getSurface(), { transparent: false, hostBackground: true });
  assert.equal(capturedCtx.audio.getSpectrum(), null);

  // rAF 幀：時間推進 → onLyricTime + onFrame
  state = makeState({ lyricTimeMs: 3200, playbackMs: 3100 });
  env.pumpFrames(2);
  assert.ok(calls.frame >= 1);
  assert.ok(calls.lyricTime.includes(3.2));

  // 暫停：update 後 rAF 停（不再排幀）
  state = makeState({ lyricTimeMs: 3200, isPlaying: false });
  host.update();
  const frameAtPause = calls.frame;
  env.pumpFrames(3);
  assert.equal(env.rafPending(), 0, '暫停後不排 rAF');
  assert.ok(calls.frame <= frameAtPause + 1, '暫停只補一幀 settle');

  // 恢復播放：update 重啟 rAF
  state = makeState({ lyricTimeMs: 3500, isPlaying: true });
  host.update();
  assert.ok(env.rafPending() > 0);

  // 隱藏：rAF 停
  env.hidden = true;
  state = makeState({ lyricTimeMs: 3600, isPlaying: true });
  host.update();
  env.pumpFrames(2);
  assert.equal(env.rafPending(), 0, '隱藏後不排 rAF');
  env.hidden = false;

  // 換歌/換歌詞：重掛載（舊 dispose、新 mount），activate 不重跑
  state = makeState({
    lyricsKey: 'track-2|synced|2',
    track: { id: 'track-2', name: '第二首', artist: '歌手', album: null, image: null },
    lyricTimeMs: 1500
  });
  host.update();
  assert.equal(calls.activate, 1, 'activate 只跑一次');
  assert.equal(calls.mount, 2, '換歌重掛載');
  assert.equal(calls.dispose, 1, '舊掛載已 dispose');
  assert.equal(capturedCtx.song.title, '第二首');

  // 卸載：dispose + onDispose + every 定時器清除
  host.unmount();
  assert.equal(host.isMounted(), false);
  assert.equal(calls.dispose, 2);
  assert.ok(calls.onDispose >= 1);
  assert.equal(env.intervals.size, 0, 'every 定時器全清');
  assert.deepEqual(errors, []);
  host.dispose();
});

test('錯誤隔離：mount 拋錯 reject mount-failed 並通知 onError', async () => {
  const env = makeEnv(() => ({
    default: (folium) => {
      folium.registries.visualizers.register({
        id: 'boom', label: { en: 'Boom' },
        mount: () => { throw new Error('mount exploded'); }
      });
    }
  }));
  const host = H.createHost(env);
  const errors = [];
  await assert.rejects(
    host.mountStyle({
      styleId: 'vinyl', container: fakeContainer(),
      getState: () => makeState(), onError: (i) => errors.push(i)
    }),
    /mount exploded/);
  assert.equal(errors.length, 1);
  assert.equal(errors[0].kind, 'mount-failed');
  assert.equal(host.isMounted(), false);
});

test('錯誤隔離：幀監聽連續拋錯達上限 → runtime-failed 並卸載', async () => {
  const env = makeEnv(() => ({
    default: (folium) => {
      folium.registries.visualizers.register({
        id: 'crashy', label: { en: 'Crashy' },
        mount: (container, ctx) => {
          ctx.onFrame(() => { throw new Error('frame exploded'); });
          return () => {};
        }
      });
    }
  }));
  const host = H.createHost(env);
  const errors = [];
  await host.mountStyle({
    styleId: 'sent-ios26', container: fakeContainer(),
    getState: () => makeState(), onError: (i) => errors.push(i)
  });
  assert.equal(host.isMounted(), true);
  env.pumpFrames(8);
  assert.equal(host.isMounted(), false, '連續崩潰後宿主卸載模組');
  assert.equal(errors.length, 1);
  assert.equal(errors[0].kind, 'runtime-failed');
});

test('模組檔未 vendor：mod.json 取不到 → not-vendored（呼叫端退回原生舞台）', async () => {
  const env = makeEnv(() => ({ default: () => {} }), new Error('HTTP 404'));
  const host = H.createHost(env);
  const errors = [];
  await assert.rejects(
    host.mountStyle({
      styleId: 'sent', container: fakeContainer(),
      getState: () => makeState(), onError: (i) => errors.push(i)
    }),
    (err) => err.kind === 'not-vendored');
  assert.equal(errors[0].kind, 'not-vendored');
  assert.equal(env.importedUrls.length, 0, '清單取不到就不 import 模組碼');
});

test('權限：未宣告 storage/playback.control/experimental 一律 fail closed', async () => {
  let foliumRef = null;
  const env = makeEnv(() => ({
    default: (folium) => {
      foliumRef = folium;
      folium.registries.visualizers.register({
        id: 'x', label: { en: 'X' }, mount: () => () => {}
      });
    }
  }));
  const host = H.createHost(env);
  await host.mountStyle({
    styleId: 'sent', container: fakeContainer(),
    getState: () => makeState(), onError: () => {}
  });
  await assert.rejects(foliumRef.storage.get('k'), /permission-denied:filesystem\.data/);
  await assert.rejects(foliumRef.playback.seek(1), /permission-denied:playback\.control/);
  await assert.rejects(foliumRef.net.fetch('https://example.com'), /permission-denied:net\.fetch/);
  assert.throws(() => foliumRef.experimental['ponder.targets'],
    /experimental-not-declared/);
  assert.equal(foliumRef.playback.getState().state, 'playing');
  assert.equal(foliumRef.playback.getState().position, 2.4);
  host.dispose();
});

test('合成音訊：播放 onset 頻段 >0、暫停衰減、getBands 同一物件', async () => {
  let ctxRef = null;
  const env = makeEnv(() => ({
    default: (folium) => {
      folium.registries.visualizers.register({
        id: 'x', label: { en: 'X' },
        mount: (container, ctx) => { ctxRef = ctx; return () => {}; }
      });
    }
  }));
  const host = H.createHost(env);
  let state = makeState({ lyricTimeMs: 1000 });
  await host.mountStyle({
    styleId: 'sent', container: fakeContainer(),
    getState: () => state, onError: () => {}
  });
  state = makeState({ lyricTimeMs: 2100 });
  host.update();
  const bands = ctxRef.audio.getBands();
  assert.ok(bands.bass > 0, '逐字 onset 後 bass 有能量');
  assert.equal(ctxRef.audio.getBands(), bands, 'getBands 回同一物件原地刷新');
  assert.ok(ctxRef.audio.getPower() > 0);
  state = makeState({ lyricTimeMs: 2100, isPlaying: false });
  for (let i = 0; i < 30; i++) host.update();
  assert.ok(ctxRef.audio.getBands().bass < 0.05, '暫停後頻段衰減近 0');
  host.dispose();
});

test('整合靜態檢查：index 容器/script 順序、SW v59 按需載入、script 改道、CSS 讓位', () => {
  const index = read('public/index.html');
  assert.match(index, /id="folium-mod-stage"/);
  const hostAt = index.indexOf('js/modules/folium-host.js');
  const scriptAt = index.indexOf('<script src="script.js">');
  assert.ok(hostAt > 0 && hostAt < scriptAt, 'folium-host.js 在 script.js 前載入');

  const sw = read('public/sw.js');
  assert.match(sw, /static-v60/);
  assert.match(sw, /'\/js\/modules\/folium-host\.js'/);
  assert.ok(!/'\/folium-mods\//.test(sw), '模組檔不 precache、按需載入');

  const script = read('public/script.js');
  assert.match(script, /_syncFoliumModStage\(fullscreenActive\)/);
  assert.match(script, /模組樣式出錯，已退回經典列表/);
  assert.match(script, /模組本體尚未就緒，先以現有樣式顯示/);
  assert.match(script, /模組本體/);

  const css = read('public/styles.css');
  assert.match(css, /\.lyric-stage\.folium-mod-active/);
  assert.match(css, /\.folium-mod-stage \{[^}]*position: absolute;[^}]*inset: 0;/s);

  assert.ok(fs.existsSync(path.join(root, 'public/folium-mods/README.md')));
});
