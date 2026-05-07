const CACHE_NAME = 'calcfin-v4';
const FONT_CACHE = 'calcfin-fonts-v4';

const APP_SHELL = [
  './index.html',
  './manifest.json',
  './icon.svg'
];

/* ── INSTALL: pré-cacheia todos os arquivos do app ── */
self.addEventListener('install', evt => {
  self.skipWaiting();
  evt.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      return cache.addAll(APP_SHELL);
    })
  );
});

/* ── ACTIVATE: remove caches antigos ── */
self.addEventListener('activate', evt => {
  evt.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(k => k !== CACHE_NAME && k !== FONT_CACHE)
          .map(k => {
            console.log('[SW] Removendo cache antigo:', k);
            return caches.delete(k);
          })
      )
    ).then(() => self.clients.claim())
  );
});

/* ── FETCH ── */
self.addEventListener('fetch', evt => {
  const url = evt.request.url;
/* Fontes Google: cache-first com fallback de rede */
  if (
    url.includes('fonts.googleapis.com') ||
    url.includes('fonts.gstatic.com')
  ) {
    evt.respondWith(
      caches.open(FONT_CACHE).then(cache =>
        cache.match(evt.request).then(cached => {
          if (cached) return cached;
          return fetch(evt.request).then(resp => {
            cache.put(evt.request, resp.clone());
            return resp;
          }).catch(() => new Response('', { status: 408 }));
        })
      )
    );
    return;
  }
/* App shell: cache-first, atualiza em background ── */
  evt.respondWith(
    caches.match(evt.request).then(cached => {
      const networkFetch = fetch(evt.request).then(resp => {
        if (resp && resp.status === 200 && evt.request.method === 'GET') {
          caches.open(CACHE_NAME).then(c => c.put(evt.request, resp.clone()));
        }
        return resp;
      }).catch(() => null);
    return cached || networkFetch || new Response(
        '<!DOCTYPE html><html><body style="font-family:sans-serif;padding:40px;text-align:center">' +
        '<h2>📵 Sem conexão</h2><p>Abra o app pelo ícone na tela inicial.</p></body></html>',
        { status: 503, headers: { 'Content-Type': 'text/html;charset=utf-8' } }
      );
    })
  );
});