/**
 * API 直連分流（live.lljxk.org 專用）
 *
 * 架構：live.lljxk.org 經 Cloudflare proxy 提供靜態檔（CDN 快取），
 * 但 /api/* 即時請求繞 CF 海外節點回源會卡數秒。此模組把同源
 * /api/* 的 fetch 與 EventSource 改打直連網域 api-live.lljxk.org
 * （DNS only，經 nginx 直達後端），失敗時自動退回同源原路徑。
 *
 * 其他網域（vc-live / localhost 等）完全不啟用，行為不變。
 * 必須在其他 script 之前載入。
 */
(function () {
  'use strict';
  if (window.location.hostname !== 'live.lljxk.org') return;
  if (window.__apiRouterInstalled) return;
  window.__apiRouterInstalled = true;

  var DIRECT_ORIGIN = 'https://api-live.lljxk.org';
  var GET_TIMEOUT_MS = 8000;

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

  function sessionId() {
    try { return localStorage.getItem('spotifySessionId') || ''; } catch (e) { return ''; }
  }

  var nativeFetch = window.fetch.bind(window);

  window.fetch = function (input, init) {
    var url = toUrl(input);
    if (!url || url.origin !== window.location.origin || !isApiPath(url.pathname)) {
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
        // body 已被 Request 封裝，無法可靠複製時直接走同源
        return nativeFetch(input, init);
      }
    }

    var directUrl = DIRECT_ORIGIN + url.pathname + url.search;

    // GET 加逾時：直連卡住時退回同源；POST 不加逾時（避免重複執行），
    // 只在網路層錯誤時退路。
    var timeoutController = null;
    var timer = null;
    if (method === 'GET' && typeof AbortController !== 'undefined') {
      timeoutController = new AbortController();
      if (callerSignal) {
        if (callerSignal.aborted) timeoutController.abort();
        else callerSignal.addEventListener('abort', function () {
          timeoutController.abort();
        }, { once: true });
      }
      timer = setTimeout(function () { timeoutController.abort(); }, GET_TIMEOUT_MS);
      directInit.signal = timeoutController.signal;
    }

    return nativeFetch(directUrl, directInit).then(function (response) {
      if (timer) clearTimeout(timer);
      return response;
    }, function (error) {
      if (timer) clearTimeout(timer);
      // 呼叫端主動取消不退路
      if (callerSignal && callerSignal.aborted) throw error;
      if (window.console && console.warn) {
        console.warn('[api-router] 直連失敗，退回同源路徑:', url.pathname, error && error.message);
      }
      return nativeFetch(input, init);
    });
  };

  // EventSource（SSE 同步）：直連優先；連線在開啟前就失敗時，
  // 下一次建立改走同源，成功開啟後恢復直連優先。
  var NativeEventSource = window.EventSource;
  if (NativeEventSource) {
    var preferDirect = true;
    function RoutedEventSource(url, config) {
      var parsed = toUrl(url);
      var useDirect = preferDirect && parsed &&
        parsed.origin === window.location.origin && isApiPath(parsed.pathname);
      var target = useDirect
        ? DIRECT_ORIGIN + parsed.pathname + parsed.search
        : url;
      var source = new NativeEventSource(target, config);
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
      return source;
    }
    RoutedEventSource.prototype = NativeEventSource.prototype;
    RoutedEventSource.CONNECTING = NativeEventSource.CONNECTING;
    RoutedEventSource.OPEN = NativeEventSource.OPEN;
    RoutedEventSource.CLOSED = NativeEventSource.CLOSED;
    window.EventSource = RoutedEventSource;
  }

  window.__apiRouter = { directOrigin: DIRECT_ORIGIN };
})();
