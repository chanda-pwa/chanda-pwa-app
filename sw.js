/* STN SAG Calculator Pro - service worker. Bump VER on every release. */
const VER = 'stn-sag-v1.1.2';
const CORE = [
  './',
  './index.html',
  './auth-config.js',
  './users.js',
  './manifest.webmanifest'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(VER).then(async c => {
      await c.addAll(CORE);
      const optionalIcons = [
        './icons/icon-192.png',
        './icons/icon-512.png',
        './icons/icon-maskable-512.png',
        './icons/apple-touch-icon.png',
        './icons/icon-48.png'
      ];
      await Promise.all(
        optionalIcons.map(async p => {
          try {
            const res = await fetch(p);
            if (res.ok) await c.put(p, res);
          } catch (_) {}
        })
      );
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(k => Promise.all(k.filter(x => x !== VER).map(x => caches.delete(x))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (url.origin === location.origin) {
    const fresh =
      req.mode === 'navigate' ||
      /\/(index\.html|auth-config\.js|users\.js|manifest\.webmanifest)$/.test(url.pathname) ||
      url.pathname.endsWith('/');

    if (fresh) {
      e.respondWith(
        fetch(req)
          .then(r => {
            const c = r.clone();
            caches.open(VER).then(x => x.put(req, c));
            return r;
          })
          .catch(() => caches.match(req).then(r => r || caches.match('./index.html')))
      );
    } else {
      e.respondWith(
        caches.match(req).then(
          r =>
            r ||
            fetch(req).then(n => {
              const c = n.clone();
              caches.open(VER).then(x => x.put(req, c));
              return n;
            })
        )
      );
    }
  } else if (/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    e.respondWith(
      caches.match(req).then(r => {
        const f = fetch(req)
          .then(n => {
            const c = n.clone();
            caches.open(VER).then(x => x.put(req, c));
            return n;
          })
          .catch(() => r);
        return r || f;
      })
    );
  }
});
