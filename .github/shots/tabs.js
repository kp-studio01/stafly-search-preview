// Somebody opens the link on an iPhone, closes the tab and opens the link again: does the page come at once? Nothing of a test program sits in this Safari (no WebDriver): the Mac only says "open this link",
// and the page itself, served from here with a few lines of ours in front, tells what it sees. Workflow input page=tabs16, tabs17 or tabs18; the answer stands in the job's log. Env: IOS, PHONE, ROUNDS.
const http = require('http'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '../..'), PORT = 8123, IOS = process.env.IOS || '', PHONE = process.env.PHONE || 'iPhone 13', ROUNDS = +(process.env.ROUNDS || 12), TRY = !!process.env.TRY;
const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms)), say = (s) => console.log('LINE iOS ' + IOS + ' ' + PHONE + ' | ' + s);
const KIND = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', json: 'application/json', webmanifest: 'application/manifest+json', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', svg: 'image/svg+xml', woff2: 'font/woff2', txt: 'text/plain' };
/* our lines in front of the page: who am I, when did this visit begin, is everything kept on the phone, and what shall I do (close this tab, forget everything) */
const EYE = '<script>(function(){var P=history.pushState;history.pushState=function(s,t,u){return history.replaceState(s,t,u);};var me=Math.random().toString(36).slice(2,8),from=performance.timeOrigin||performance.timing.navigationStart,first=Date.now()-from,kept=0,done="";' +
  'function look(){if(!self.caches||!navigator.serviceWorker)return;var k=new URL("./",location.href).href;caches.open("sf1-page:"+k).then(function(c){return c.match(k);}).then(function(p){return p&&caches.open("sf1-lib").then(function(c){return c.keys();}).then(function(l){kept=l.length>2&&navigator.serviceWorker.controller?1:0;});}).catch(function(){});}' +
  'function tell(){var x=new XMLHttpRequest();x.open("POST","/say",true);x.onload=function(){var w=x.responseText;if(w==="close"){done=w;window.close();}if(w==="forget"&&done!==w){done=w;navigator.serviceWorker.getRegistrations().then(function(r){return Promise.all(r.map(function(a){return a.unregister();}));}).then(function(){return caches.keys();}).then(function(k){return Promise.all(k.map(function(n){return caches.delete(n);}));}).then(function(){try{localStorage.clear();}catch(e){}done="forgot";});}};' +
  'x.send(JSON.stringify({me:me,at:location.search,first:first,kept:kept,open:!!window.m2Nav&&!document.getElementById("boot"),helper:!!(navigator.serviceWorker&&navigator.serviceWorker.controller),n:history.length,done:done,saw:(performance.getEntriesByType("navigation")[0]||{}).workerStart>0}));}' +
  'setInterval(function(){look();tell();},400);tell();})()</script>';
let last = {}, order = {}, asked = {};   /* what each visit said last, what it shall do */
const serve = (q, r) => {
  const u = new URL(q.url, 'http://x'), alone = q.socket.localPort === PORT + 1; if (u.search) asked[u.search] = 1;
  if (u.pathname === '/say') { let b = ''; q.on('data', (d) => { b += d; }); q.on('end', () => { try { const o = JSON.parse(b); last[o.at] = { ...o, when: Date.now(), began: (last[o.at] || {}).began || Date.now() }; r.end(order[o.at] || ''); } catch (e) { r.end(''); } }); return; }
  let f = path.join(ROOT, decodeURIComponent(u.pathname)); if (f.endsWith('/')) f += 'index.html';
  fs.readFile(f, (e, d) => { if (e || !f.startsWith(ROOT)) { r.writeHead(404); return r.end(); }
    if (/v12\/seller\/index\.html$/.test(f)) d = Buffer.from(String(d).replace(/<head[^>]*>/i, (h) => h + EYE + (alone ? '<script>if(navigator.serviceWorker)navigator.serviceWorker.register=function(){return new Promise(function(){});};</script>' : '')));
    r.writeHead(200, { 'content-type': KIND[f.split('.').pop()] || 'application/octet-stream', 'cache-control': 'no-cache', date: new Date().toUTCString() }); r.end(d); });
}; for (const p of [PORT, PORT + 1]) http.createServer(serve).listen(p);   /* PORT + 1: the same page, but it never gets a helper */
const sim = (...a) => execFileSync('xcrun', ['simctl', ...a], { encoding: 'utf8', maxBuffer: 3e7, stdio: ['ignore', 'pipe', 'pipe'] });
let id, chrome;
async function start() {
  if (TRY) { const b = await require('playwright').chromium.launch(); chrome = await b.newContext({ colorScheme: 'dark', viewport: { width: 390, height: 700 } }); return; }
  const all = JSON.parse(sim('list', '-j', 'devices', 'available')).devices, k = Object.keys(all).find((x) => x.endsWith('iOS-' + IOS.replace('.', '-'))), d = k && all[k].find((x) => x.name === PHONE); if (!d) throw new Error('no ' + PHONE + ' with ' + IOS + ', only ' + Object.keys(all).join(', '));
  id = d.udid; try { sim('boot', id); } catch (_) {} sim('bootstatus', id, '-b'); sim('ui', id, 'appearance', process.env.LOOK || 'dark');
}
async function open(q, way) { const url = 'http://localhost:' + (way === 'nohelper' ? PORT + 1 : PORT) + '/v12/seller/' + q; if (TRY) { const p = await chrome.newPage(); p.goto(url).catch(() => {}); return; } for (let i = 0; ; i++) try { return sim('openurl', id, url); } catch (e) { if (i > 4) throw e; await sleep(4000); } }
const until = async (f, ms) => { const t = Date.now(); while (Date.now() - t < ms) { if (f()) return true; await sleep(100); } return false; };
(async () => {
  await start(); say('awake');
  const S = {}; let n = 0;
  for (let i = 0; i < ROUNDS; i++) for (const way of (process.env.WAYS || 'closed,beside').split(',')) {
    const a = '?t=' + (++n) + 'a', b = '?t=' + n + 'b', s = S[way] || (S[way] = { good: 0, bad: 0 });
    await open(a, way); if (!(await until(() => last[a] && (last[a].kept || way === 'nohelper' && last[a].open), 120000))) { say(way + ' | first visit: nothing kept after 120 s ' + JSON.stringify(last[a] || 'it said nothing') + (asked[a] ? ', the page was asked for' : ', nobody asked for the page')); order[a] = 'close'; continue; }
    await sleep(1500);
    if (way === 'closed') { order[a] = 'close'; if (!(await until(() => Date.now() - last[a].when > 1500, 9000))) { say('the first tab did not close, ' + JSON.stringify(last[a])); } }
    const t = Date.now(); await open(b, way); const told = Date.now() - t, came = await until(() => last[b], 15000), l = last[b];
    if (came && l.first < 4000) s.good++; else s.bad++;
    say(way + ' | ' + (came ? 'came, ' + (l.first / 1000).toFixed(1) + ' s after it began' + (l.saw ? ', by the helper' : '') : 'NOBODY in 15 s, ' + (asked[b] ? 'but the page was asked for' : 'and nobody asked for the page')) + ' (the Mac needed ' + (told / 1000).toFixed(1) + ' s to say it)');
    if (!came) { if (!TRY) try { fs.mkdirSync('shots', { recursive: true }); sim('io', id, 'screenshot', '--type=jpeg', 'shots/' + way + '-' + n + '.jpg'); } catch (_) {} const more = await until(() => last[b], 100000); say(way + ' | ... ' + (more ? 'came after ' + (last[b].first / 1000).toFixed(1) + ' s' : 'nothing after 100 s more')); if (!TRY && !more) { try { sim('terminate', id, 'com.apple.mobilesafari'); } catch (_) {} await sleep(1500); await open(b + 'x', way); await until(() => last[b + 'x'], 60000); order[b + 'x'] = 'forget'; await until(() => (last[b + 'x'] || {}).done === 'forgot', 15000); order[b + 'x'] = 'close'; continue; } }
    await sleep(700); order[a] = 'close'; await sleep(way === 'closed' ? 0 : 900); order[b] = 'forget'; await until(() => (last[b] || {}).done === 'forgot', 20000); order[b] = 'close'; await until(() => Date.now() - (last[b] || { when: 0 }).when > 1500, 6000);
  }
  for (const w in S) console.log('SUM iOS ' + IOS + ' ' + PHONE + ' | ' + w + ' | ' + S[w].good + ' right, ' + S[w].bad + ' wrong');
  process.exit(0);
})().catch((e) => { say('stopped: ' + String(e.message).slice(0, 300)); process.exit(0); });
