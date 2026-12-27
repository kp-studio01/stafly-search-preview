// Somebody comes back: does the page's helper (sw.js) answer at once? Counted, for ONE version of Safari's engine. Workflow input page=comeback: every version is a job of its own, the answers stand in the jobs' logs.
// KINDS=slow,quick,... picks the ways to come back, ROUNDS how often each.
const pw = require('playwright'), slowline = require('./slowline.js');
const BASE = 'https://kp-studio01.github.io/stafly-search-preview/', OURS = BASE + 'v12/seller/?v=329', PLAIN = 'http://localhost:8000/.github/shots/plain/';
const WAYS = {
  slow: { way: async (l) => l.set(470, 300) },                      // at once, on a slow line
  quick: { way: async () => {} },                                   // at once, on a quick line
  later: { way: async (l, p) => { await p.waitForTimeout(15000); l.set(470, 300); } },   // a quarter of a minute later
  beside: { stays: true, way: async (l) => l.set(470, 300) },       // the first page stays open
  desk: { look: { viewport: { width: 1280, height: 800 }, colorScheme: 'light' }, way: async (l) => l.set(470, 300) },
  plain: { url: PLAIN, way: async () => {} },                       // a page and a helper of a few lines, nothing of ours
  // what is it on a phone's page? (all: at once, on a quick line)
  nogl: { init: () => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { return /webgl/.test(k) ? null : g.call(this, k, ...a); }; } },   // no map
  dpr1: { look: { ...pw.devices['iPhone 13'], deviceScaleFactor: 1, colorScheme: 'dark' } },
  light: { look: { ...pw.devices['iPhone 13'], colorScheme: 'light' } },
  desk3: { look: { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 3, colorScheme: 'dark' } },
  silent: { init: () => { ServiceWorker.prototype.postMessage = function () {}; } },                   // the page tells its helper nothing
  gl: { url: PLAIN + '?gl' }                                                                           // the plain page with something to draw, as large as our map
};
let port = 4300;
const ENGINE = process.env.ENGINE || 'webkit';
const inTime = (f, ms, no) => Promise.race([f, new Promise((ok) => setTimeout(ok, ms, no))]);
const till = async (p, f, ms, a) => { for (const end = Date.now() + ms; ;) { if (await p.evaluate(f, a).catch(() => false)) return true; if (Date.now() > end) return false; await p.waitForTimeout(250); } };
async function round(kind) {
  const W = WAYS[kind], url = W.url || OURS, line = slowline(port += 2), b = await pw[ENGINE].launch({ proxy: { server: 'http://127.0.0.1:' + port, bypass: 'localhost' } }), r = [];
  try {
    const c = await b.newContext(W.look || { ...pw.devices['iPhone 13'], colorScheme: 'dark' });
    await c.addInitScript(() => { try { localStorage.setItem('stafly_hi', '1'); } catch (e) {} }); if (W.init) await c.addInitScript(W.init);
    const side = await c.newPage(); await side.goto(W.url ? 'http://localhost:8000/.github/shots/variants.json' : BASE + 'v12/lib/dm-sans.OFL.txt', { timeout: 60000 }).catch(() => {});
    const p0 = await c.newPage(); await p0.goto(url, { waitUntil: 'load', timeout: 60000 });
    const kept = await till(p0, async (ours) => { if (!navigator.serviceWorker || !navigator.serviceWorker.controller) return false; const k = new URL('./', location.href).href; return !ours || !!(await (await caches.open('sf1-page:' + k)).match(k)) && (await (await caches.open('sf1-lib')).keys()).length > 1; }, 30000, !W.url);
    if (!kept) return 'nothing kept';
    await p0.waitForTimeout(1500); if (!W.stays) await p0.close();
    if (W.way) await W.way(line, side);
    const open = async (ms) => { const p = await c.newPage(), t = Date.now(); let a = ''; p.on('response', (x) => { if (x.request().isNavigationRequest() && !a) a = (x.fromServiceWorker() ? 'helper' : 'network') + ' ' + ((Date.now() - t) / 1000).toFixed(1); });
      p.goto(url + (url.includes('?') ? '&' : '?') + 'x=' + t, { waitUntil: 'commit', timeout: 100000 }).catch(() => {}); while (!a && Date.now() - t < ms) await side.waitForTimeout(50); await p.close().catch(() => {}); return a || 'NOBODY in ' + ms / 1000 + ' s'; };
    r.push(await open(12000));
    if (/NOBODY/.test(r[0])) { line.set(0, 0); r.push('then on a quick line: ' + await open(12000)); if (process.env.LONG) r.push('after 60 s more: ' + (await side.waitForTimeout(60000), await open(12000))); }
  } catch (e) { r.push('stopped: ' + e.message.replace(/\s+/g, ' ').slice(0, 160)); } finally { await b.close().catch(() => {}); line.close(); }
  return r.join(' | ');
}
(async () => {
  const kinds = (process.env.KINDS || Object.keys(WAYS).join(',')).split(','), n = +(process.env.ROUNDS || 8), jobs = [], sum = {};
  for (let i = 0; i < n; i++) for (const k of kinds) jobs.push(k);
  const b = await pw[ENGINE].launch(), p = await b.newPage(); const V = require('playwright/package.json').version + ', ' + (await p.evaluate(() => navigator.userAgent)).replace(/.*(Version\S+).*/, '$1') + ', WebKit ' + b.version(); await b.close();
  await Promise.all([0, 1, 2].map(async () => { while (jobs.length) { const k = jobs.shift(), a = await inTime(round(k), 200000, 'stuck for 200 s'), s = sum[k] || (sum[k] = { good: 0, bad: 0 }); const t = +(a.match(/^helper ([\d.]+)$/) || [])[1]; if (t < 2) s.good++; else s.bad++; console.log('LINE ' + V + ' | ' + k + ' | ' + a); } }));
  for (const k of kinds) console.log('SUM ' + V + ' | ' + k + ' | ' + sum[k].good + ' right, ' + sum[k].bad + ' wrong');
  process.exit(0);
})();
