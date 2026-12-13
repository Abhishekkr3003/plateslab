const PREFIX = 'fcl-precache-';
let pending;

function precache() {
  if (pending) return pending;
  pending = (async () => {
    const response = await fetch(new URL('precache_manifest.json', self.registration.scope), {cache: 'no-store'});
    if (!response.ok) throw new Error('Precache manifest unavailable');
    const text = await response.text();
    const manifest = JSON.parse(text);
    if (manifest.version !== 1 || !Array.isArray(manifest.entries)) throw new Error('Invalid precache manifest');
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
    const name = PREFIX + [...hash].map(n => n.toString(16).padStart(2, '0')).join('').slice(0, 16);
    const requests = ['./', ...manifest.entries.map(entry => entry.url)].map(path => {
      const url = new URL(path, self.registration.scope);
      if (url.origin !== self.location.origin || !url.href.startsWith(self.registration.scope)) {
        throw new Error('Precache URL outside app scope');
      }
      return new Request(url, {cache: 'reload'});
    });
    if (!(await caches.has(name))) {
      const cache = await caches.open(name);
      try {
        await cache.addAll(requests);
      } catch (error) {
        await caches.delete(name);
        throw error;
      }
    }
    for (const old of await caches.keys()) {
      if (old.startsWith(PREFIX) && old !== name) await caches.delete(old);
    }
  })().finally(() => { pending = undefined; });
  return pending;
}

async function cached(request) {
  for (const name of (await caches.keys()).filter(name => name.startsWith(PREFIX)).reverse()) {
    const response = await caches.match(request, {cacheName: name});
    if (response) return response;
  }
}

self.addEventListener('install', event => {
  event.waitUntil(precache().then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(self.clients.claim());
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  if (event.request.mode === 'navigate') {
    const network = fetch(event.request);
    event.waitUntil(network.then(response => response.ok ? precache() : undefined).catch(() => {}));
    event.respondWith(network.catch(async () =>
      (await cached(event.request)) || (await cached(new URL('./', self.registration.scope)))));
  } else {
    event.respondWith(cached(event.request).then(response => response || fetch(event.request)));
  }
});
