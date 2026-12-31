/**
 * API 路由分流（live 網頁版 + Tauri App 版共用）
 *
 * 網頁版（live.lljxk.org）：經 Cloudflare proxy 提供靜態檔（CDN 快取），
 * 但 /api/* 即時請求繞 CF 海外節點回源會卡數秒。此模組把同源
 * /api/* 的 fetch 與 EventSource 改打直連網域 api-live.lljxk.org
 * （DNS only，經 nginx 直達後端），失敗時自動退回同源原路徑。
 *
 * Tauri App 版：前端由 App 本地載入（tauri://localhost 或
 * http://tauri.localhost），沒有同源後端，/api/* 一律改寫到
 * apiMode 指定的後端：
 *   - 'live'（預設）：https://api-live.lljxk.org
 *   - 'local'：http://127.0.0.1:3000（第二批才會把 Node 後端包進
 *     App；本批僅預留開關，需自行先在本機跑 server.js）
 * App 版無同源退路：GET 失敗自動重試一次，仍失敗就把錯誤拋給呼叫端。
 * POST 不重試，避免後端已執行但回應遺失時重複執行。
 *
 * 其他網域（vc-live / localhost 等）完全不啟用，行為不變。
 * 必須在其他 script 之前載入。
 */
(function () {
  'use strict';

  var LIVE_HOSTNAME = 'live.lljxk.org';
  var LIVE_API_ORIGIN = 'https://api-live.lljxk.org';
  var LOCAL_API_ORIGIN = 'http://127.0.0.1:3000';
  var GET_TIMEOUT_MS = 8000;

  function isTauriEnvironment(win) {
    var loc = win.location || {};
    return Boolean(
      win.__TAURI__ ||
      win.__TAURI_INTERNALS__ ||
      loc.protocol === 'tauri:' ||
      loc.hostname === 'tauri.localhost'
    );
  }

  var isTauri = isTauriEnvironment(window);
  var isLiveWeb = !isTauri && window.location.hostname === LIVE_HOSTNAME;
  if (!isTauri && !isLiveWeb) return;
  if (window.__apiRouterInstalled) return;
  window.__apiRouterInstalled = true;

  function readApiMode() {
    try {
      return localStorage.getItem('apiMode') === 'local' ? 'local' : 'live';
    } catch (e) { return 'live'; }
  }

  // 網頁版固定直連 live（不看 apiMode，行為與改版前完全相同）；
  // App 版依 apiMode 開關決定後端。
  var apiMode = isTauri ? readApiMode() : 'live';
  var DIRECT_ORIGIN = apiMode === 'local' ? LOCAL_API_ORIGIN : LIVE_API_ORIGIN;

  if (isTauri && apiMode === 'local' && window.console && console.info) {
    console.info('[api-router] apiMode=local：API 指向 ' + LOCAL_API_ORIGIN +
      '（本地後端打包為第二批，本批需自行先在本機啟動 server.js）');
  }

  function isApiPath(pathname) {
    return pathname === '/api' || pathname.indexOf('/api/') === 0;
  }

  function toUrl(input) {
    try {
      if (typeof input === 'string') return new URL(input, window.location.origin);
      if (input instanceof URL) return input;
      if (input && typeof input.url === 'string') return new URL(input.url);
    } catch (e) { /* fall through */ }
    return null;
  }

  // tauri://localhost 的 origin 是 opaque（'null'），不能只比 origin，
  // 需退回 protocol + hostname 比對。
  function isSameOrigin(url) {
    var loc = window.location;
    if (url.origin && url.origin !== 'null') return url.origin === loc.origin;
    return url.protocol === loc.protocol && url.hostname === loc.hostname;
  }

  function sessionId() {
    try { return localStorage.getItem('spotifySessionId') || ''; } catch (e) { return ''; }
  }

  var nativeFetch = window.fetch.bind(window);

  // 單次直連嘗試；GET 附逾時（逾時視為失敗，交由呼叫端決定退路/重試）。
  function attemptDirect(directUrl, directInit, method, callerSignal) {
    var init = Object.assign({}, directInit);
    var timer = null;
    if (method === 'GET' && typeof AbortController !== 'undefined') {
      var timeoutController = new AbortController();
      if (callerSignal) {
        if (callerSignal.aborted) timeoutController.abort();
        else callerSignal.addEventListener('abort', function () {
          timeoutController.abort();
        }, { once: true });
      }
      timer = setTimeout(function () { timeoutController.abort(); }, GET_TIMEOUT_MS);
      init.signal = timeoutController.signal;
    }
    return nativeFetch(directUrl, init).then(function (response) {
      if (timer) clearTimeout(timer);
      return response;
    }, function (error) {
      if (timer) clearTimeout(timer);
      throw error;
    });
  }

  window.fetch = function (input, init) {
    var url = toUrl(input);
    if (!url || !isSameOrigin(url) || !isApiPath(url.pathname)) {
      return nativeFetch(input, init);
    }

    var method = ((init && init.method) ||
      (input && input.method) || 'GET').toUpperCase();
    var callerSignal = (init && init.signal) || (input && input.signal) || null;

    // 組直連請求：複製 headers 並補 session header（跨網域不帶 cookie，
    // 後端以 X-Session-Id 認證；同源退路則維持原請求不動）。
    var headers = new Headers(
      (init && init.headers) || (input && input.headers) || undefined
    );
    var sid = sessionId();
    if (sid && !headers.has('X-Session-Id')) headers.set('X-Session-Id', sid);

    var directInit = Object.assign({}, init, { headers: headers });
    // Request 物件輸入時，method/body 需從物件帶過來
    if (input && typeof input === 'object' && !(input instanceof URL)) {
      if (!directInit.method) directInit.method = input.method;
      if (directInit.body === undefined && input.body) {
        // body 已被 Request 封裝，無法可靠複製時：網頁版走同源；
        // App 版無同源後端，只能照原請求送出（會失敗並由呼叫端處理）。
        return nativeFetch(input, init);
      }
    }

    var directUrl = DIRECT_ORIGIN + url.pathname + url.search;

    return attemptDirect(directUrl, directInit, method, callerSignal)
      .then(function (response) { return response; }, function (error) {
        // 呼叫端主動取消不退路、不重試
        if (callerSignal && callerSignal.aborted) throw error;
        if (isLiveWeb) {
          if (window.console && console.warn) {
            console.warn('[api-router] 直連失敗，退回同源路徑:', url.pathname, error && error.message);
          }
          return nativeFetch(input, init);
        }
        // App 版：無同源退路，GET 重試一次後仍失敗就拋錯
        if (method === 'GET') {
          if (window.console && console.warn) {
            console.warn('[api-router] App 直連失敗，重試一次:', url.pathname, error && error.message);
          }
          return attemptDirect(directUrl, directInit, method, callerSignal);
        }
        throw error;
      });
  };

  // EventSource（SSE 同步）：
  // 網頁版直連優先；連線在開啟前就失敗時，下一次建立改走同源，
  // 成功開啟後恢復直連優先。App 版一律直連 apiMode 後端，無退路。
  var NativeEventSource = window.EventSource;
  if (NativeEventSource) {
    var preferDirect = true;
    function RoutedEventSource(url, config) {
      var parsed = toUrl(url);
      var isApi = parsed && isSameOrigin(parsed) && isApiPath(parsed.pathname);
      var useDirect = isApi && (isTauri || preferDirect);
      var target = useDirect
        ? DIRECT_ORIGIN + parsed.pathname + parsed.search
        : url;
      var source = new NativeEventSource(target, config);
      if (isLiveWeb) {
        if (useDirect) {
          var opened = false;
          source.addEventListener('open', function () {
            opened = true;
            preferDirect = true;
          });
          source.addEventListener('error', function () {
            if (!opened) preferDirect = false;
          });
        } else if (parsed && isApiPath(parsed.pathname)) {
          source.addEventListener('open', function () { preferDirect = true; });
        }
      }
      return source;
    }
    RoutedEventSource.prototype = NativeEventSource.prototype;
    RoutedEventSource.CONNECTING = NativeEventSource.CONNECTING;
    RoutedEventSource.OPEN = NativeEventSource.OPEN;
    RoutedEventSource.CLOSED = NativeEventSource.CLOSED;
    window.EventSource = RoutedEventSource;
  }

  window.__apiRouter = {
    directOrigin: DIRECT_ORIGIN,
    isTauri: isTauri,
    apiMode: apiMode,
    // 設定開關（第二批 UI 會接這裡）：切換後需重新載入頁面生效。
    setApiMode: function (mode) {
      var next = mode === 'local' ? 'local' : 'live';
      try { localStorage.setItem('apiMode', next); } catch (e) { /* ignore */ }
      return next;
    }
  };
})();
