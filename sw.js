/* Later, the web version: the offline copy (Dec 23 break-it test: with no signal it showed Safari's "not connected" page).
   - The page itself comes from the network whenever it answers within 3 s, so an update shows at once, and from here when it
     doesn't. A late answer still replaces the saved page for next time, and app.js looks for a newer version on every open.
   - It always asks GitHub, never the phone's own 10 minute copy (Dec 30: Kyson's phone kept showing the old version), and the
     reload onto a new version (?v=) waits for that version: the saved page is the old one.
   - The other files come from here first. A file with ?v= never changes; fonts and pictures refresh in the background.
   - The page says which version it runs (app.js, after it opens): files from older versions go.
   Only GitHub Pages registers it (app.js), never a laptop's local copy or the Claude artifact.
   To switch it off for everyone: publish a sw.js that only calls self.registration.unregister(). */
const CACHE = 'later-1';
const PAGE = new URL('./', self.registration.scope).href;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.add(PAGE)).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const r = e.request, url = new URL(r.url);
  if (r.method !== 'GET' || url.origin !== self.location.origin) return;   // only this site's own files
  if (r.mode === 'navigate') { e.respondWith(page(e, r)); return; }
  if (url.searchParams.has('u') || r.cache === 'no-store') return;   // the update check asks the network itself (app.js checkUpdate)
  e.respondWith(file(e, r, url));
});

async function page(e, r) {
  const c = await caches.open(CACHE), saved = await c.match(PAGE);
  const net = fetch(r.url, { cache: 'no-cache', credentials: 'same-origin' }).then((res) => { if (res.ok) return c.put(PAGE, res.clone()).then(() => res, () => res); return res; });
  e.waitUntil(net.catch(() => {}));
  if (!saved) return net;
  const late = new Promise((ok) => setTimeout(() => ok(saved), new URL(r.url).searchParams.has('v') ? 20000 : 3000));
  return Promise.race([net.then((res) => (res.ok ? res : saved)), late]).catch(() => saved);
}

async function file(e, r, url) {
  const c = await caches.open(CACHE), hit = await c.match(r);
  if (hit && url.searchParams.has('v')) return hit;
  const net = fetch(r).then((res) => { if (res.ok && res.type === 'basic') return c.put(r, res.clone()).then(() => res, () => res); return res; });
  if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
  return net;
}

// { keep: 'r72', urls: [...] } from the page once it's open: keep the files it loaded (the first visit's came before this
// helper), then drop files from other versions
self.addEventListener('message', (e) => {
  const d = e.data;
  if (!d || typeof d.keep !== 'string' || !Array.isArray(d.urls)) return;
  e.waitUntil(caches.open(CACHE).then(async (c) => {
    for (const u of d.urls.slice(0, 200)) {
      if (typeof u !== 'string' || !u.startsWith(self.location.origin + '/')) continue;
      const p = new URL(u);
      if (p.pathname.endsWith('/') || p.pathname.endsWith('.html') || p.searchParams.has('u')) continue;   // the page is kept as PAGE
      if (await c.match(u)) continue;
      try { const res = await fetch(u); if (res.ok && res.type === 'basic') await c.put(u, res); } catch (err) { /* no signal */ }
    }
    for (const k of await c.keys()) { const v = new URL(k.url).searchParams.get('v'); if (v && v !== d.keep) await c.delete(k); }
  }));
});
