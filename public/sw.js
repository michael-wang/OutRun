// Vite stamps the release and playable files after producing the bundles.
const release = 'BUILD_REVISION';
const files = /* BUILD_FILES */ [];
const scope = self.registration.scope;
const prefix = 'outrun:' + scope + ':';
const cacheName = prefix + release;
const urls = new Set(files.map(path => new URL(path, scope).href));
const staged = new Set((/* STAGED_FILES */ []).map(path => new URL(path, scope).href));
const models = new Map(Object.entries(/* MODEL_FILES */ {}).map(([path, meta]) => [new URL(path, scope).href, meta]));
const entry = new URL('index.html', scope).href;
const scopeOrigin = new URL(scope).origin;

// A waiting worker cannot replace a cache-first predecessor while its game tab
// remains open. Precache the *complete* new build before activating it.
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll([...urls].map(url => new Request(url, {cache: 'no-cache'})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    const versions = keys.filter(name => name.startsWith(prefix) && name !== cacheName);
    // Retain the immediately preceding build for still-open game tabs. They
    // may request an old hashed lazy chunk before their next navigation.
    const previous = versions.at(-1);
    await Promise.all(keys.filter(name =>
      (name.startsWith(prefix) && name !== cacheName && name !== previous) ||
      (new URL(scope).pathname === '/' && name === 'coast-drive-v09-mobile-1')
    ).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  // A return from the standalone Homeward page carries #homeward.
  // Match its network document even when the browser includes the fragment.
  url.hash = '';
  const query = url.search;
  url.search = '';
  if (url.origin !== scopeOrigin || !url.href.startsWith(scope)) return;
  const key = url.href === scope && event.request.mode === 'navigate' ? entry : url.href;

  // On reload, always check the published HTML instead of silently replaying
  // an old cache. Offline navigation still uses the complete precached build.
  const homewardEntry = new URL('src/homeward/index.html', scope).href;
  const homewardRoot = new URL('src/homeward/', scope).href;
  const page = key === entry || url.href === scope ? entry :
    url.href === homewardRoot || url.href === homewardEntry ? homewardEntry : null;
  if (event.request.mode === 'navigate' && page) {
    event.respondWith((async () => {
      try {
        const live = await fetch(event.request, {cache: 'no-cache'});
        if (live.ok) return live;
      } catch { /* Offline: serve the precached shell. */ }
      return (await (await caches.open(cacheName)).match(page)) || Response.error();
    })());
    return;
  }

  // Only the loader's integrity retry may bypass a hit. The release manifest,
  // never the query string, determines which bytes may replace that entry.
  const model = models.get(key);
  if (model) {
    const params = new URLSearchParams(query);
    const repair = event.request.cache === 'reload' &&
      params.get('plain') === '1' && params.get('rev') === model.sha256;
    event.respondWith((async () => {
      const cache = await caches.open(cacheName);
      if (!repair) {
        const hit = await cache.match(key);
        if (hit) return hit;
      }
      const response = await fetch(event.request);
      if (response.status !== 200) return Response.error();
      const bytes = await response.clone().arrayBuffer();
      if (bytes.byteLength !== model.bytes) return Response.error();
      const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
      if (Array.from(digest, b => b.toString(16).padStart(2, '0')).join('') !== model.sha256) return Response.error();
      // A full disk must not prevent driving with the verified network copy.
      await cache.put(key, response.clone()).catch(() => {});
      return response;
    })());
    return;
  }

  if (urls.has(key)) {
    event.respondWith(caches.open(cacheName).then(async cache =>
      (await cache.match(key)) || (async()=>{const response=await fetch(event.request);if(response.ok)await cache.put(key,response.clone());return response;})()
    ));
    return;
  }

  // Wild Ridge streams large road sections. Keep only requested files from
  // this build, without waiting for the disk write or preloading the route.
  if (staged.has(key)) {
    const task = caches.open(cacheName).then(async cache => {
      const hit = await cache.match(key);
      if (hit) return {response:hit};
      const response = await fetch(event.request);
      if (response.status !== 200 || response.headers.get('content-type')?.includes('text/html')) return {response};
      return {response, saved:cache.put(key,response.clone()).catch(() => {})};
    });
    event.respondWith(task.then(result => result.response));
    event.waitUntil(task.then(result => result.saved, () => {}));
    return;
  }

  // A tab still running the previous release may lazy-load its old hashed
  // assets after the update. Keep those requests working until it reloads.
  event.respondWith(caches.match(key).then(hit => hit || fetch(event.request)));
});
