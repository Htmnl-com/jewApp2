const CACHE_NAME = 'jewis-cal-v1';
const APP_ROOT = new URL('./', self.registration.scope).pathname;
const APP_PAGE = `${APP_ROOT}index.html`;
const SHELL_URLS = [
  APP_ROOT,
  `${APP_ROOT}manifest.webmanifest`,
  `${APP_ROOT}icon-192.png`,
  `${APP_ROOT}icon-512.png`
];
const SHELL_PATHS = new Set(SHELL_URLS.map(path => new URL(path, self.location.origin).pathname));

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(SHELL_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(key => key.startsWith('jewis-cal-') && key !== CACHE_NAME)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(APP_ROOT)) return;

  const isAppPage = request.mode === 'navigate' &&
    (url.pathname === APP_ROOT || url.pathname === APP_PAGE);
  const isShellAsset = SHELL_PATHS.has(url.pathname);
  if (!isAppPage && !isShellAsset) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cacheKey = isAppPage ? APP_ROOT : request;
    try {
      const response = await fetch(request);
      if (response.ok && response.type === 'basic') {
        await cache.put(cacheKey, response.clone());
      }
      return response;
    } catch {
      return (await cache.match(cacheKey)) || Response.error();
    }
  })());
});