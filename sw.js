// Lets Morocco Spots open without internet. Pages, texts and lists come from the network when there is one, so they stay fresh;
// pictures and street maps never change under the same name, so the copy on the phone is used first.
const STORE = 'khfi', CORE = ['./', 'index.html', 'css/style.css', 'manifest.webmanifest', 'offline.json', 'privacy.html', 'terms.html', 'CREDITS.md', 'assets/fonts/aref-ruqaa-latin-700-normal.woff2', 'assets/fonts/el-messiri-latin-600-normal.woff2',
  ...['i18n', 'contact', 'map-data', 'city', 'search', 'planner', 'people', 'me', 'move', 'cities', 'transport', 'scenes', 'app', 'advice', 'lang/fr', 'lang/es', 'towns/index'].map(f => `js/${f}.js`)];
addEventListener('install', e => { skipWaiting(); e.waitUntil(caches.open(STORE).then(c => c.addAll(CORE))); });
addEventListener('activate', e => e.waitUntil(clients.claim()));
addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const still = /\/assets\/|\/js\/towns\/\d/.test(url.pathname);
  e.respondWith((async () => {
    const store = await caches.open(STORE), kept = () => store.match(e.request, { ignoreSearch: true }), old = still ? await kept() : null;
    if (old) return old;
    const fresh = fetch(e.request).then(r => { if (r.status === 200) { const copy = r.clone(); e.waitUntil(store.put(e.request, copy).catch(() => {})); } return r; });
    if (still) return fresh;
    // A connection that hangs is as bad as none: after four seconds the copy is good enough.
    const late = new Promise(ok => setTimeout(async () => { const r = await kept(); if (r) ok(r); }, 4000));
    return Promise.race([fresh, late]).catch(async () => await kept() || (e.request.mode === 'navigate' ? store.match('index.html') : Response.error()));
  })());
});
