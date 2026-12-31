'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const SOURCE = fs.readFileSync(
  path.join(__dirname, '..', 'public', 'js', 'modules', 'api-router.js'),
  'utf8'
);

// 在假 window 環境執行 api-router.js，回傳可觀察的狀態。
function loadRouter({ location, storage = {}, tauri = false, fetchImpl }) {
  const calls = [];
  const eventSources = [];
  const store = new Map(Object.entries(storage));

  class FakeEventSource {
    constructor(url, config) {
      this.url = url;
      this.config = config;
      this.listeners = {};
      eventSources.push(this);
    }
    addEventListener(type, fn) {
      (this.listeners[type] ||= []).push(fn);
    }
    emit(type) {
      (this.listeners[type] || []).forEach((fn) => fn());
    }
  }
  FakeEventSource.CONNECTING = 0;
  FakeEventSource.OPEN = 1;
  FakeEventSource.CLOSED = 2;

  const nativeFetch = (input, init) => {
    const url = typeof input === 'string' ? input : input.url;
    calls.push({ url, init });
    return fetchImpl ? fetchImpl(url, init, calls.length) : Promise.resolve({ ok: true, url });
  };

  const window = {
    location,
    fetch: nativeFetch,
    EventSource: FakeEventSource,
    console: { warn() {}, info() {} },
  };
  if (tauri) window.__TAURI__ = {};
  window.window = window;

  const sandbox = {
    window,
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
    },
    URL,
    Headers,
    AbortController,
    setTimeout,
    clearTimeout,
    console: window.console,
  };
  vm.createContext(sandbox);
  vm.runInContext(SOURCE, sandbox);
  return { window, calls, eventSources, store };
}

const liveLocation = {
  hostname: 'live.lljxk.org',
  protocol: 'https:',
  origin: 'https://live.lljxk.org',
};
const tauriLocation = {
  hostname: 'tauri.localhost',
  protocol: 'http:',
  origin: 'http://tauri.localhost',
};

test('其他網域不啟用（vc-live 行為不變）', async () => {
  const { window, calls } = loadRouter({
    location: { hostname: 'vc-live.lljxk.org', protocol: 'https:', origin: 'https://vc-live.lljxk.org' },
  });
  assert.equal(window.__apiRouter, undefined);
  await window.fetch('/api/current-track');
  assert.equal(calls[0].url, '/api/current-track');
});

test('live 網頁版：/api 改寫到 api-live 並注入 X-Session-Id', async () => {
  const { window, calls } = loadRouter({
    location: liveLocation,
    storage: { spotifySessionId: 'sess-1' },
  });
  assert.equal(window.__apiRouter.isTauri, false);
  assert.equal(window.__apiRouter.directOrigin, 'https://api-live.lljxk.org');
  await window.fetch('/api/current-track?x=1');
  assert.equal(calls[0].url, 'https://api-live.lljxk.org/api/current-track?x=1');
  assert.equal(calls[0].init.headers.get('X-Session-Id'), 'sess-1');
});

test('live 網頁版：直連失敗退回同源，apiMode 不影響網頁版', async () => {
  const { window, calls } = loadRouter({
    location: liveLocation,
    storage: { apiMode: 'local' },
    fetchImpl: (url) =>
      url.startsWith('https://api-live')
        ? Promise.reject(new Error('down'))
        : Promise.resolve({ ok: true }),
  });
  assert.equal(window.__apiRouter.apiMode, 'live');
  const res = await window.fetch('/api/current-track');
  assert.equal(res.ok, true);
  assert.deepEqual(calls.map((c) => c.url), [
    'https://api-live.lljxk.org/api/current-track',
    '/api/current-track',
  ]);
});

test('live 網頁版：非 /api 與跨網域請求不改寫', async () => {
  const { window, calls } = loadRouter({ location: liveLocation });
  await window.fetch('/styles.css');
  await window.fetch('https://sdk.scdn.co/spotify-player.js');
  assert.deepEqual(calls.map((c) => c.url), [
    '/styles.css',
    'https://sdk.scdn.co/spotify-player.js',
  ]);
});

test('Tauri 偵測：__TAURI__ 存在時啟用，預設連 live API', async () => {
  const { window, calls } = loadRouter({
    location: tauriLocation,
    tauri: true,
    storage: { spotifySessionId: 'sess-2' },
  });
  assert.equal(window.__apiRouter.isTauri, true);
  assert.equal(window.__apiRouter.apiMode, 'live');
  await window.fetch('/api/current-track');
  assert.equal(calls[0].url, 'https://api-live.lljxk.org/api/current-track');
  assert.equal(calls[0].init.headers.get('X-Session-Id'), 'sess-2');
});

test('Tauri 偵測：tauri: protocol（macOS/Linux）無 __TAURI__ 也啟用', async () => {
  const { window, calls } = loadRouter({
    location: { hostname: 'localhost', protocol: 'tauri:', origin: 'tauri://localhost' },
  });
  assert.equal(window.__apiRouter.isTauri, true);
  await window.fetch('/api/health');
  assert.equal(calls[0].url, 'https://api-live.lljxk.org/api/health');
});

test('Tauri apiMode=local：指向 127.0.0.1:3000', async () => {
  const { window, calls } = loadRouter({
    location: tauriLocation,
    tauri: true,
    storage: { apiMode: 'local' },
  });
  assert.equal(window.__apiRouter.apiMode, 'local');
  assert.equal(window.__apiRouter.directOrigin, 'http://127.0.0.1:3000');
  await window.fetch('/api/current-track');
  assert.equal(calls[0].url, 'http://127.0.0.1:3000/api/current-track');
});

test('Tauri GET 失敗重試一次，第二次成功回傳', async () => {
  let attempts = 0;
  const { window, calls } = loadRouter({
    location: tauriLocation,
    tauri: true,
    fetchImpl: () => (++attempts === 1 ? Promise.reject(new Error('down')) : Promise.resolve({ ok: true })),
  });
  const res = await window.fetch('/api/current-track');
  assert.equal(res.ok, true);
  assert.equal(calls.length, 2);
});

test('Tauri GET 重試仍失敗則拋錯（無同源退路）', async () => {
  const { window, calls } = loadRouter({
    location: tauriLocation,
    tauri: true,
    fetchImpl: () => Promise.reject(new Error('down')),
  });
  await assert.rejects(window.fetch('/api/current-track'), /down/);
  assert.equal(calls.length, 2);
  assert.ok(calls.every((c) => c.url.startsWith('https://api-live.lljxk.org')));
});

test('Tauri POST 失敗不重試（避免重複執行）', async () => {
  const { window, calls } = loadRouter({
    location: tauriLocation,
    tauri: true,
    fetchImpl: () => Promise.reject(new Error('down')),
  });
  await assert.rejects(
    window.fetch('/api/control/manual-lyrics', { method: 'POST', body: '{}' }),
    /down/
  );
  assert.equal(calls.length, 1);
});

test('Tauri EventSource 直連 api-live；local 模式直連 127.0.0.1', () => {
  const live = loadRouter({ location: tauriLocation, tauri: true });
  new live.window.EventSource('/api/events');
  assert.equal(live.eventSources[0].url, 'https://api-live.lljxk.org/api/events');

  const local = loadRouter({
    location: tauriLocation,
    tauri: true,
    storage: { apiMode: 'local' },
  });
  new local.window.EventSource('/api/events');
  assert.equal(local.eventSources[0].url, 'http://127.0.0.1:3000/api/events');
});

test('live 網頁版 EventSource：直連開啟前失敗，下一次改同源', () => {
  const { window, eventSources } = loadRouter({ location: liveLocation });
  new window.EventSource('/api/events');
  assert.equal(eventSources[0].url, 'https://api-live.lljxk.org/api/events');
  eventSources[0].emit('error');
  new window.EventSource('/api/events');
  assert.equal(eventSources[1].url, '/api/events');
});

test('setApiMode 寫入 localStorage 開關', () => {
  const { window, store } = loadRouter({ location: tauriLocation, tauri: true });
  assert.equal(window.__apiRouter.setApiMode('local'), 'local');
  assert.equal(store.get('apiMode'), 'local');
  assert.equal(window.__apiRouter.setApiMode('whatever'), 'live');
  assert.equal(store.get('apiMode'), 'live');
});

test('authUrl：App 版導向後端帶 return，網頁版同源', () => {
  const app = loadRouter({ location: { ...tauriLocation, pathname: '/' }, tauri: true });
  assert.equal(
    app.window.__apiRouter.authUrl(),
    'https://api-live.lljxk.org/api/auth?return=' +
      encodeURIComponent('http://tauri.localhost/')
  );
  const web = loadRouter({ location: liveLocation });
  assert.equal(web.window.__apiRouter.authUrl(), '/api/auth');
});

test('App 頁面落在 /api/* fallback 時回根目錄自癒', () => {
  let replaced = null;
  const location = {
    ...tauriLocation,
    pathname: '/api/auth',
    replace: (url) => { replaced = url; },
  };
  loadRouter({ location, tauri: true });
  assert.equal(replaced, '/');
});
