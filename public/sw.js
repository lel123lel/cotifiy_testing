const CACHE_NAME = 'cotify-static-v1';
const OFFLINE_URL = '/offline.html';
const PRECACHE_URLS = [
    OFFLINE_URL,
    '/manifest.webmanifest',
    '/cotify-favicon.png',
    '/images/cotify-pwa-192.png',
    '/images/cotify-pwa-512.png',
    '/images/cotify-pwa-maskable-512.png',
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => cache.addAll(PRECACHE_URLS))
            .then(() => self.skipWaiting()),
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((cacheNames) => Promise.all(
                cacheNames
                    .filter((cacheName) => cacheName.startsWith('cotify-static-') && cacheName !== CACHE_NAME)
                    .map((cacheName) => caches.delete(cacheName)),
            ))
            .then(() => self.clients.claim()),
    );
});

self.addEventListener('push', (event) => {
    let payload = {};

    try {
        payload = event.data?.json() ?? {};
    } catch {
        payload = { body: event.data?.text() ?? '' };
    }

    event.waitUntil(
        self.registration.showNotification(payload.title || 'Cotify', {
            body: payload.body || 'You have a new notification.',
            icon: payload.icon || '/images/cotify-pwa-192.png',
            badge: payload.badge || '/images/cotify-pwa-192.png',
            data: payload.data || { url: '/' },
            tag: payload.tag,
        }),
    );
});

self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    const requestedUrl = event.notification.data?.url || '/';
    const targetUrl = new URL(requestedUrl, self.location.origin);

    if (targetUrl.origin !== self.location.origin) {
        targetUrl.href = self.location.origin;
    }

    event.waitUntil(
        self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (clients) => {
            for (const client of clients) {
                if ('focus' in client) {
                    await client.focus();

                    if ('navigate' in client && client.url !== targetUrl.href) {
                        await client.navigate(targetUrl.href);
                    }

                    return;
                }
            }

            await self.clients.openWindow(targetUrl.href);
        }),
    );
});

self.addEventListener('fetch', (event) => {
    const request = event.request;
    const url = new URL(request.url);

    if (request.method !== 'GET' || url.origin !== self.location.origin) {
        return;
    }

    if (request.mode === 'navigate') {
        event.respondWith(
            fetch(request).catch(async () => (
                await caches.match(OFFLINE_URL)
                ?? new Response('Cotify is offline. Reconnect and try again.', {
                    status: 503,
                    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
                })
            )),
        );
        return;
    }

    const isStaticAsset = url.pathname.startsWith('/build/assets/')
        || url.pathname.startsWith('/images/');

    if (!isStaticAsset) {
        return;
    }

    event.respondWith(
        caches.open(CACHE_NAME).then(async (cache) => {
            const cachedResponse = await cache.match(request);

            if (cachedResponse) {
                return cachedResponse;
            }

            const response = await fetch(request);

            if (response.ok && response.type === 'basic') {
                await cache.put(request, response.clone());
            }

            return response;
        }),
    );
});
