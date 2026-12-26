/* Stafly Search: saved files.
   Page: its first part, the opening screen, is there at once; the rest comes fresh from the network. The saved one opens when nobody answers, when it takes too long and without a network.
   Map and QR library files and fonts: saved once, then opened from the phone.
   Photos of shops and the app's own pictures: once seen they open from the phone, so they cost no data again and are there without a network.
   The list of all shops: always asked for anew; without a network the one of the last visit is shown.
   Stafly's other server calls, map tiles and payments are never touched. */
const SCOPE = self.registration.scope, TEST = self.location.search === '?test';
const PAGES = 'sf1-page:' + SCOPE, LIBS = 'sf1-lib', FONTS = 'sf1-font', PHOTOS = 'sf1-photo', LISTS = 'sf1-list';
const MOST = 240, DAY = 864e5;
const isLib = (u) => u.origin === location.origin && /\/lib\/[^/]+\.[0-9a-f]{8}\.(js|css|woff2)$/.test(u.pathname);
const isList = (u) => u.pathname === '/api/search/shops';
const isPhoto = (u) => u.href.startsWith(SCOPE) || u.hostname === 'res.cloudinary.com' || u.hostname === 'kp-assistant.onrender.com';

async function savePage() {
  const res = await fetch(SCOPE, { cache: 'no-cache' });
  if (!res.ok) return;
  const text = await res.clone().text();
  await (await caches.open(PAGES)).put(SCOPE, res);
  const want = [...text.matchAll(/(?:src|href)="(\.\.\/lib\/[^"]+\.[0-9a-f]{8}\.(?:js|css|woff2))"/g)].map((m) => new URL(m[1], SCOPE).href);
  const libs = await caches.open(LIBS);
  await Promise.all(want.map(async (u) => { if (!(await libs.match(u))) { const r = await fetch(u); if (r.ok) await libs.put(u, r); } }));
}
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(savePage().catch(() => {})); });
self.addEventListener('activate', (e) => { e.waitUntil(self.clients.claim()); });

/* THE PAGE. Who was here before sees the opening screen at once, in any network: it is the first part of the page (all before REST) and lies on the phone. The rest is today's page when it is here
   in time: somebody answers within ANSWER_MS and all of it has come after SLOW_MS. Else it is the saved page (it knows: window.savedPage), and today's is there the next time. The test page
   (sw.js?test) waits longer: there one wants to see what is new. */
const REST = '<!--rest-->', ANSWER_MS = TEST ? 8000 : 2500, SLOW_MS = TEST ? 20000 : 5000;
const STREAMS = (() => { try { return !new Response(new ReadableStream()).headers.get('content-type'); } catch (x) { return false; } })();   /* old browsers take a stream for a word */
const after = (ms) => new Promise((ok) => setTimeout(ok, ms));
let turned = 0;
async function page(e) {
  const cache = await caches.open(PAGES), saved = await cache.match(SCOPE);
  const asked = fetch(e.request), here = asked.then(async (res) => { if (res.ok) await cache.put(SCOPE, res.clone()); return res; });
  if (!saved) return here;
  const late = after(SLOW_MS), intime = (p, t) => Promise.race([p.catch(() => null), t]).then((r) => (r && r.ok ? r : null));
  const today = intime(asked, after(ANSWER_MS)).then((r) => r && intime(here, late));
  e.waitUntil(here.catch(() => {}));
  if (!STREAMS) return (await today) || saved;
  const old = new Uint8Array(await saved.arrayBuffer()), first = Math.max(0, new TextDecoder('latin1').decode(old.subarray(0, 131072)).indexOf(REST));
  let beat, over = false;
  const body = new ReadableStream({
    start(out) {
      const say = (x) => { if (!over && x.length) out.enqueue(typeof x === 'string' ? new TextEncoder().encode(x) : x); };
      say(old.subarray(0, first));
      if (first) beat = setInterval(() => say('<script></script>'), 1500);   /* the opening screen looks whether the page still grows (start/opening-screen.html) */
      e.waitUntil(today.then(async (res) => {
        const now = res && new Uint8Array(await res.arrayBuffer()); clearInterval(beat);
        if (now && old.subarray(0, first).every((x, i) => x === now[i])) say(now.subarray(first));
        else if (now && Date.now() - turned > 60000) { turned = Date.now(); say('<script>try{sessionStorage.stafly_half=1}catch(e){}location.reload()</script>'); }   /* its first part is a new one too: the page opens once more, by now with it */
        else { if (first) say('<script>window.savedPage=1</script>'); say(old.subarray(first)); }
        if (!over) out.close();
      }));
    },
    cancel() { over = true; clearInterval(beat); }
  });
  return new Response(body, { headers: { 'content-type': 'text/html; charset=utf-8' } });
}
async function lib(req) {
  const cache = await caches.open(LIBS);
  const hit = await cache.match(req.url);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) await cache.put(req.url, res.clone());
  return res;
}
async function font(e, fresh) {
  const cache = await caches.open(FONTS);
  const hit = await cache.match(e.request.url);
  const net = fetch(e.request).then(async (res) => { if (res.ok || res.type === 'opaque') await cache.put(e.request.url, res.clone()); return res; });
  if (!hit) return net;
  if (fresh) e.waitUntil(net.catch(() => {})); else net.catch(() => {});
  return hit;
}

/* A photo of a shop gets a new address when it is changed, so the saved one is always right. The pictures that lie beside the page keep their address:
   they are looked at again after a day. MOST photos are kept, the oldest go first. */
let puts = 0;
const COMING = new Map();   /* address -> what stops it: on a slow network the page gives a photo up that left the screen */
async function bring(e, cache, url, how) {
  const stop = new AbortController(), over = () => { if (COMING.get(url) === stop) COMING.delete(url); };
  COMING.set(url, stop);
  const res = await fetch(url, { mode: 'cors', credentials: 'omit', signal: stop.signal, ...how }).catch((x) => { over(); throw x; });
  if (!res.ok) over();
  else e.waitUntil(cache.put(url, res.clone()).finally(over).then(async () => {
    if (++puts % 20 !== 1) return;
    const all = await cache.keys();
    for (const old of all.slice(0, Math.max(0, all.length - MOST))) await cache.delete(old);
  }).catch(() => {}));
  return res;
}
/* the photo service has every photo in two weights (shops/photos.html): the light one for a slow network. The address of the other one */
const other = (u) => u.includes(',dpr_1.0/') ? u.replace('q_auto:eco,', 'q_auto,').replace(',dpr_1.0/', ',dpr_2.0/') : u.replace('q_auto,', 'q_auto:eco,').replace(',dpr_2.0/', ',dpr_1.0/');
async function photo(e) {
  const url = e.request.url, cache = await caches.open(PHOTOS);
  const hit = (await cache.match(url)) || (url.includes(',dpr_1.0/') && (await cache.match(other(url))));
  if (hit) {
    if (url.startsWith(SCOPE) && Date.now() - Date.parse(hit.headers.get('date')) > DAY) e.waitUntil(bring(e, cache, url, { cache: 'no-cache' }).catch(() => {}));
    return hit;
  }
  try { return await bring(e, cache, url); } catch (x) { return x.name === 'AbortError' ? Response.error() : (await cache.match(other(url))) || fetch(e.request); }
}
/* the page tells which photo it gives up, and what was there before this file began to work (app/photos.js) */
self.addEventListener('message', (e) => {
  if (e.data && e.data.leave) return void (COMING.get(e.data.leave) || { abort() {} }).abort();
  const here = ((e.data && e.data.here) || []).filter((u) => /^https?:/.test(u)).map((u) => new URL(u));
  e.waitUntil((async () => {
    const lists = await caches.open(LISTS), photos = await caches.open(PHOTOS);
    for (const u of here) {
      const cache = isList(u) ? lists : isPhoto(u) ? photos : null;
      if (cache && !(await cache.match(u.href))) await bring(e, cache, u.href).catch(() => {});
    }
  })());
});
async function shops(e) {
  const cache = await caches.open(LISTS);
  try { const res = await fetch(e.request); if (res.ok) e.waitUntil(cache.put(e.request.url, res.clone()).catch(() => {})); return res; }
  catch (err) { const last = await cache.match(e.request.url); if (last) return last; throw err; }
}

self.addEventListener('fetch', (e) => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (r.mode === 'navigate') { if (u.origin + u.pathname === SCOPE) e.respondWith(page(e)); return; }
  if (isLib(u)) { e.respondWith(lib(r)); return; }
  if (r.destination === 'image' && isPhoto(u)) { e.respondWith(photo(e)); return; }
  if (isList(u)) { e.respondWith(shops(e)); return; }
  if (u.hostname === 'fonts.googleapis.com') { e.respondWith(font(e, true)); return; }
  if (u.hostname === 'fonts.gstatic.com') { e.respondWith(font(e, false)); return; }
});
