const CACHE_NAME = 'spotify-lyrics-player-v2';
const STATIC_CACHE = 'static-v8';
const DYNAMIC_CACHE = 'dynamic-v2';

// 需要快取的靜態資源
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
  '/opencc.js',
  '/stats.js',
  '/manifest.json',
  '/font/SpotifyMix-Extrabold.woff2',
  '/font/SpotifyMix-Extrabold.woff',
  '/font/SpotifyMix-Extrabold.ttf',
  '/css/styles.css',
  '/js/script.js'
];

// 安裝事件：快取靜態資源
self.addEventListener('install', (event) => {
  console.log('[SW] Installing service worker...');
  event.waitUntil(
    caches.open(STATIC_CACHE)
      .then((cache) => {
        console.log('[SW] Caching static assets');
        return cache.addAll(STATIC_ASSETS);
      })
      .then(() => {
        console.log('[SW] Static assets cached');
        return self.skipWaiting();
      })
      .catch((error) => {
        console.error('[SW] Failed to cache static assets:', error);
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

  // 只處理同源請求
  if (url.origin !== location.origin) {
    return;
  }

  // 對於 HTML 頁面：網路優先，失敗時使用快取
  if (request.headers.get('accept')?.includes('text/html')) {
    event.respondWith(
      fetch(request)
        .then((response) => response)
        .catch(() => {
          // 網路失敗，使用快取
          return caches.match(request)
            .then((cachedResponse) => {
              if (cachedResponse) {
                return cachedResponse;
              }
              // 如果沒有快取，返回首頁
              return caches.match('/index.html');
            });
        })
    );
    return;
  }

  // 對於靜態資源（CSS、JS、字體、圖片）：快取優先
  if (request.destination === 'style' || 
      request.destination === 'script' || 
      request.destination === 'font' || 
      request.destination === 'image') {
    event.respondWith(
      caches.match(request)
        .then((cachedResponse) => {
          if (cachedResponse) {
            return cachedResponse;
          }
          // 沒有快取，從網路獲取
          return fetch(request);
        })
    );
    return;
  }

  // 其他請求：網路優先
  event.respondWith(
    fetch(request)
      .then((response) => response)
      .catch(() => {
        return caches.match(request);
      })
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
