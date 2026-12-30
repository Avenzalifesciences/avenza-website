// Brilla service worker: works offline for pages already opened, shows notifications, opens the right page on tap.
const V = '344eec392bfe', CACHE = 'brilla-' + V;
self.addEventListener('install', e => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); } return r; })
    .catch(() => caches.match(e.request, {ignoreSearch: e.request.mode === 'navigate'})));
});
self.addEventListener('push', e => {
  let p = {}; try { p = e.data.json(); } catch (err) { p = {t: 'Brilla', b: e.data ? e.data.text() : ''}; }
  e.waitUntil(self.registration.showNotification(p.t || 'Brilla', {body: p.b || '', tag: p.tag, renotify: true, data: {url: p.url}, icon: 'icon-192.png', badge: 'badge-96.png', requireInteraction: !!p.urgent, timestamp: p.ts || Date.now()}));
});
self.addEventListener('notificationclick', e => {
  e.notification.close(); const url = (e.notification.data || {}).url || './';
  e.waitUntil(self.clients.matchAll({type: 'window', includeUncontrolled: true}).then(cs => {
    const path = new URL(url).pathname, same = cs.find(c => new URL(c.url).pathname === path);
    if (same) { same.navigate ? same.navigate(url).catch(() => {}) : 0; return same.focus(); }
    return self.clients.openWindow(url);
  }));
});
