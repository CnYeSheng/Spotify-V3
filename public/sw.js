const CACHE_NAME = 'spotify-lyrics-player-v2';
const STATIC_CACHE = 'static-v77';
const DYNAMIC_CACHE = 'dynamic-v2';

// 需要快取的靜態資源（每個路徑都必須在 public/ 實際存在，
// test/sw-assets.test.js 會驗證；不存在的路徑會讓快取整批失敗）
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/lyrics.html',
  '/lyrics-player.html',
  '/lyrics-text.html',
  '/lyrics-lookup.html',
  '/control.html',
  '/next.html',
  '/pre.html',
  '/song.html',
  '/stats.html',
  '/image.html',
  '/styles.css',
  '/script.js',
  '/js/modules/enhanced-lyrics-parser.js',
  '/js/modules/themes.js',
  '/js/modules/theme-manager.js',
  '/js/modules/lyric-animation.js',
  '/js/modules/lyric-styles.js',
  '/js/modules/background-modes.js',
  '/js/modules/background-layer.js',
  '/js/modules/visual-presets.js',
  '/js/modules/visual-layer.js',
  '/js/modules/playback-logic.js',
  '/js/modules/api-router.js',
  '/js/modules/folium-host.js',
  '/js/modules/folium-user-mods.js',
  '/js/vendor/fflate.min.js',
  // Folium 模組檔（/folium-mods/<id>/client.mjs 等）按需動態載入，
  // 不全 precache；首次載入後由下方 stale-while-revalidate 快取。
  '/spotify-web-player.js',
  '/spotify-player-manager.js',
  '/lyrics-manager.js',
  '/lyrics-search.js',
  '/enhanced-lyrics-caching.js',
  '/enhanced-session-manager.js',
  '/kv-storage-manager.js',
  '/auto-error-logger.js',
  '/apple-music-enhancements.js',
  '/user-lyrics-manager.js',
  '/music-downloader.js',
  '/theme-importer.js',
  '/opencc.js',
  '/stats.js',
  '/manifest.json',
  '/font/SpotifyMix-Extrabold.woff2',
  '/font/SpotifyMix-Extrabold.woff',
  '/font/SpotifyMix-Extrabold.ttf',
  '/css/styles.css'
];

// 安裝事件：逐檔快取靜態資源。不要用 cache.addAll——它全有全無，
// 任一檔案 404（例如舊清單裡不存在的 /js/script.js）就會讓整批快取失敗、
// 新版 SW 永遠裝不完整，使用者拿到新舊混版檔案。
self.addEventListener('install', (event) => {
  console.log('[SW] Installing service worker...');
  event.waitUntil(
    caches.open(STATIC_CACHE)
      .then(async (cache) => {
        const results = await Promise.allSettled(
          STATIC_ASSETS.map((asset) => cache.add(asset))
        );
        const failed = STATIC_ASSETS.filter((_, i) => results[i].status === 'rejected');
        if (failed.length > 0) {
          console.warn('[SW] Some static assets failed to cache (continuing):', failed);
        } else {
          console.log('[SW] Static assets cached');
        }
      })
      .then(() => self.skipWaiting())
      .catch((error) => {
        console.error('[SW] Failed to cache static assets:', error);
        return self.skipWaiting();
      })
  );
});

// 啟動事件：清理舊快取
self.addEventListener('activate', (event) => {
  console.log('[SW] Activating service worker...');
  event.waitUntil(
    caches.keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames
            .filter((name) => {
              return name !== STATIC_CACHE && name !== DYNAMIC_CACHE;
            })
            .map((name) => {
              console.log('[SW] Deleting old cache:', name);
              return caches.delete(name);
            })
        );
      })
      .then(() => {
        console.log('[SW] Service worker activated');
        return self.clients.claim();
      })
  );
});

// 攔截網路請求
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // 只處理同源請求（Spotify SDK / api.spotify.com 等跨源請求不攔截，
  // 它們的錯誤與本 SW 無關）
  if (url.origin !== location.origin) {
    return;
  }
  if (request.method !== 'GET') {
    return;
  }
  // API 請求不攔截：即時數據走網路直連，避免 SW 轉發讓每支請求
  // 在 Network 出現兩次，且失敗時回舊快取的 current-track/統計。
  if (url.pathname.startsWith('/api/')) {
    return;
  }

  // 個人 Folium ZIP 只存 IndexedDB；虛擬同源路徑讓原生 ESM 相對 import
  // 能正常載入，檔案不會寫到伺服器或一般資源快取。
  if (url.pathname.startsWith('/__folium_user__/')) {
    event.respondWith((async () => {
      const parts = url.pathname.slice('/__folium_user__/'.length).split('/').map(decodeURIComponent);
      if (parts.length < 2 || parts.some((part) => !part || part === '.' || part === '..')) {
        return new Response('Bad path', { status: 400 });
      }
      const db = await new Promise((resolve, reject) => {
        const request = indexedDB.open('spotify-folium-user-mods-v1', 1);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      const item = await new Promise((resolve, reject) => {
        const request = db.transaction('modules', 'readonly').objectStore('modules').get(parts[0]);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      db.close();
      const file = item && item.files[parts.slice(1).join('/')];
      if (!file) return new Response('Not found', { status: 404 });
      const path = parts[parts.length - 1].toLowerCase();
      const type = path.endsWith('.mjs') || path.endsWith('.js') ? 'text/javascript' :
        path.endsWith('.json') ? 'application/json' : path.endsWith('.css') ? 'text/css' :
        path.endsWith('.svg') ? 'image/svg+xml' : path.endsWith('.png') ? 'image/png' :
        path.endsWith('.jpg') || path.endsWith('.jpeg') ? 'image/jpeg' : 'application/octet-stream';
      return new Response(file, { headers: { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff' } });
    })().catch(() => new Response('Local module unavailable', { status: 404 })));
    return;
  }

  // 對於 HTML 頁面：網路優先，成功時更新快取，失敗時使用快取
  if (request.headers.get('accept')?.includes('text/html')) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(STATIC_CACHE).then((cache) => cache.put(request, copy)).catch(() => {});
          }
          return response;
        })
        .catch(() => {
          return caches.match(request)
            .then((cachedResponse) => cachedResponse || caches.match('/index.html'));
        })
    );
    return;
  }

  // 對於靜態資源（CSS、JS、字體、圖片）：快取優先＋背景更新
  // （stale-while-revalidate）。舊版只回快取、從不更新，檔案改版後
  // 使用者會長期吃舊版 script.js/styles.css，與新版 HTML 混版。
  if (request.destination === 'style' ||
      request.destination === 'script' ||
      request.destination === 'font' ||
      request.destination === 'image') {
    event.respondWith(
      caches.match(request).then((cachedResponse) => {
        const networkFetch = fetch(request)
          .then((response) => {
            if (response && response.ok) {
              const copy = response.clone();
              caches.open(STATIC_CACHE).then((cache) => cache.put(request, copy)).catch(() => {});
            }
            return response;
          })
          .catch(() => cachedResponse);
        return cachedResponse || networkFetch;
      })
    );
    return;
  }

  // 其他請求：網路優先
  event.respondWith(
    fetch(request)
      .then((response) => response)
      .catch(() => caches.match(request))
  );
});

// 背景同步（可選）
self.addEventListener('background-sync', (event) => {
  console.log('[SW] Background sync:', event.tag);
});

// 推送通知（可選）
self.addEventListener('push', (event) => {
  console.log('[SW] Push received');
});

console.log('[SW] Service worker script loaded');
