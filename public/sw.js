// Vite stamps the release and playable files after producing the bundles.
const release = 'BUILD_REVISION';
const files = /* BUILD_FILES */ [];
const assetHashes = /* ASSET_HASHES */ {};
const scope = self.registration.scope;
const prefix = 'outrun:' + scope + ':';
const cacheName = prefix + release;
const urls = new Set(files.map(path => new URL(path, scope).href));
const models = new Map(Object.entries(/* MODEL_FILES */ {}).map(([path, meta]) => [new URL(path, scope).href, meta]));
const entry = new URL('index.html', scope).href;
const scopeOrigin = new URL(scope).origin;

async function digestOf(bytes) {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return Array.from(digest, b => b.toString(16).padStart(2, '0')).join('');
}

// Only the map directory moves with every game version. Match the same
// filename in the preceding build, then verify it against the NEW manifest.
const mapFile = /^homeward-data\/\d+\.\d+\.\d+\/(atlas\.json|[^/]+\.bin\.gz)$/;
async function previousMaps(cache) {
  const maps = new Map();
  for (const {url} of await cache.keys()) {
    if (!url.startsWith(scope)) continue;
    const name = mapFile.exec(url.slice(scope.length))?.[1];
    if (name) maps.set(name, url);
  }
  return maps;
}

async function previousBuild() {
  try {
    const prior = (await caches.keys()).filter(key => key.startsWith(prefix) && key !== cacheName).at(-1);
    if (prior) return await caches.open(prior);
  } catch { return; }
}

// A stable URL alone cannot identify the bytes. Check one file at a time so
// large model and map buffers do not all occupy memory during an upgrade.
async function reuseAssets(cache, pending) {
  const previous = await previousBuild();
  if (!previous) return;
  let maps;
  for (const [path, digest] of Object.entries(assetHashes)) {
    const url = new URL(path, scope).href;
    if (!pending.has(url)) continue;
    try {
      let hit = await previous.match(url);
      const name = mapFile.exec(path)?.[1];
      if (!hit && name) {
        maps ??= await previousMaps(previous);
        const old = maps.get(name);
        if (old) hit = await previous.match(old);
      }
      if (hit?.status !== 200 || hit.redirected) continue;
      if (path.endsWith('.js') && !/^(?:application|text)\/(?:java|ecma)script(?:;|$)/i.test(hit.headers.get('content-type') || '')) continue;
      // Fetch already decoded .gz served with Content-Encoding: gzip.
      // A bare .gz and a decoded response are different byte sequences.
      const expected = typeof digest === 'string' ? digest :
        hit.headers.get('content-encoding') === 'gzip' ? digest.decoded : digest.stored;
      if (await digestOf(await hit.clone().arrayBuffer()) !== expected) continue;
      await cache.put(url, hit);
      pending.delete(url);
    } catch { /* Read, validation or storage failure falls back to the normal install. */ }
  }
}

// A waiting worker cannot replace a cache-first predecessor while its game tab
// remains open. Precache the *complete* new build before activating it.
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    const pending = new Set(urls);
    await reuseAssets(cache, pending);
    try {
      await cache.addAll([...pending].map(url => new Request(url, {cache: 'no-cache'})));
    } catch (error) {
      // A partial copy must not displace the last playable build on retry.
      // An already complete cache can be present when rolling back.
      if (!await cache.match(entry)) await caches.delete(cacheName);
      throw error;
    }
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
    const rev = params.get('rev');
    const repair = event.request.cache === 'reload' &&
      params.get('plain') === '1' && rev === model.sha256;
    event.respondWith((async () => {
      // A tab opened before activation can still ask for an older model at
      // the same URL. This lookup is read-only and never repairs either cache.
      if (rev && rev !== model.sha256 && /^[a-f0-9]{64}$/.test(rev)) {
        try {
          const old = await (await previousBuild())?.match(key);
          if (old?.status === 200 && !old.redirected && await digestOf(await old.clone().arrayBuffer()) === rev) return old;
        } catch { /* The current release remains available. */ }
      }
      const cache = await caches.open(cacheName);
      if (!repair) {
        const hit = await cache.match(key);
        if (hit) return hit;
      }
      const response = await fetch(event.request);
      if (response.status !== 200) return Response.error();
      const bytes = await response.clone().arrayBuffer();
      if (bytes.byteLength !== model.bytes) return Response.error();
      if (await digestOf(bytes) !== model.sha256) return Response.error();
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

  // A tab still running the previous release may lazy-load its old hashed
  // assets after the update. Keep those requests working until it reloads.
  event.respondWith(previousBuild().then(async previous => (await previous?.match(key)) || fetch(event.request)));
});
