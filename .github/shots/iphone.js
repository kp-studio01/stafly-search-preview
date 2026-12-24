// The published test page in the real Safari of an iPhone (Apple's simulator, on one of GitHub's Macs), tapped like with a finger and with the phone's own keyboard.
// Run: workflow input page=iphone. Settings: "iphone" in variants.json. Only the test page with its made-up shops is opened; nothing is saved or sent.
// TRY=1 walks the same steps in Chrome on any machine, to see that the steps are right before a Mac is asked.
'use strict';
const { execFileSync, spawn } = require('child_process'), fs = require('fs'), http = require('http');
const S = JSON.parse(fs.readFileSync(__dirname + '/variants.json', 'utf8')).iphone, IOS = process.env.IOS || '', NAME = (process.env.NAME || 'try') + '-', TRY = !!process.env.TRY;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), out = [], say = (s) => { console.log(s); out.push(s); };
fs.mkdirSync('shots', { recursive: true });

// ---- the phone, through Appium -------------------------------------------------------------------------------------
function ask(method, path, body) {
  return new Promise((ok, no) => {
    const q = http.request({ host: '127.0.0.1', port: 4723, method, path, headers: { 'content-type': 'application/json' } }, (r) => {
      let t = ''; r.on('data', (d) => (t += d)); r.on('end', () => { let j; try { j = JSON.parse(t); } catch (_) { return no(new Error(path + ' said ' + t.slice(0, 200))); } if (r.statusCode >= 400) return no(new Error((j.value && j.value.message || t).slice(0, 900))); ok(j.value); });
    }); q.on('error', no); if (method === 'POST') q.write(JSON.stringify(body || {})); q.end();
  });
}
const sim = (...a) => execFileSync('xcrun', ['simctl', ...a], { encoding: 'utf8', maxBuffer: 3e7, stdio: ['ignore', 'pipe', 'pipe'] });
async function iphone(name) {
  const all = JSON.parse(sim('list', '-j', 'devices', 'available')).devices, k = Object.keys(all).find((x) => x.endsWith('iOS-' + IOS.replace('.', '-')));
  if (!k) throw new Error('no iOS ' + IOS + ' here, only ' + Object.keys(all).join(', '));
  const d = all[k].find((x) => x.name === name); if (!d) throw new Error('no ' + name + ' in ' + k + ': ' + all[k].map((x) => x.name).join(', '));
  const t0 = Date.now();
  // Safari of iOS 26 shows tips of its own over the page, and they swallow the taps: told to be quiet before it starts
  try { sim('boot', d.udid); } catch (_) {} try { sim('bootstatus', d.udid, '-b'); for (const who of ['-g', 'com.apple.mobilesafari']) sim('spawn', d.udid, 'defaults', 'write', who, 'com.apple.TipKit.HideAllTips', '-bool', 'YES'); say(NAME + name + ': started after ' + Math.round((Date.now() - t0) / 1000) + ' s'); } catch (e) { say(NAME + name + ': tips stay on, ' + String(e.message).slice(0, 160)); }
  const s = await ask('POST', '/session', { capabilities: { firstMatch: [{}], alwaysMatch: { platformName: 'iOS', browserName: 'Safari', 'appium:automationName': 'XCUITest', 'appium:udid': d.udid, 'appium:platformVersion': IOS, 'appium:deviceName': name, 'appium:derivedDataPath': '/tmp/wda', 'appium:usePrebuiltWDA': fs.existsSync('/tmp/wda/Build/Products'),
    'appium:wdaLaunchTimeout': 420000, 'appium:wdaConnectionTimeout': 420000, 'appium:simulatorStartupTimeout': 420000, 'appium:newCommandTimeout': 600, 'appium:connectHardwareKeyboard': false, 'appium:forceSimulatorSoftwareKeyboardPresence': true, 'appium:safariInitialUrl': S.blank, 'appium:webviewConnectTimeout': 60000 } } });
  const at = '/session/' + s.sessionId, run = (script, ...args) => ask('POST', at + '/execute/sync', { script, args });
  say(NAME + name + ': iOS ' + s.capabilities.platformVersion + ', ready after ' + Math.round((Date.now() - t0) / 1000) + ' s');
  const x = { js: (f, ...a) => run('return (' + f + ').apply(null, arguments)', ...a), go: (url) => ask('POST', at + '/url', { url }), tapAt: (X, Y) => run('mobile: tap', { x: X, y: Y }),
    picture: async (f) => { sim('io', d.udid, 'screenshot', '--type=jpeg', f); execFileSync('sips', ['-Z', '1300', f], { stdio: 'ignore' }); }, turn: async (o) => { await ask('POST', at + '/orientation', { orientation: o }); },
    // a film of the glass while something happens, to see every step in between
    film: async (f, run) => { const r = spawn('xcrun', ['simctl', 'io', d.udid, 'recordVideo', '--codec=h264', '--force', f]); await new Promise((ok) => { r.stderr.on('data', (t) => { if (/started/i.test(String(t))) ok(); }); setTimeout(ok, 9000); }); try { await run(); } finally { await sleep(400); r.kill('SIGINT'); await new Promise((ok) => { r.on('close', ok); setTimeout(ok, 20000); }); } },
    // letters go in as key presses to the app that has the keyboard, not through the page
    write: async (t) => { const c = await ask('GET', at + '/context'); await ask('POST', at + '/context', { name: 'NATIVE_APP' }); try { await ask('POST', at + '/actions', { actions: [{ type: 'key', id: 'keys', actions: [...t].flatMap((k) => [{ type: 'keyDown', value: k }, { type: 'keyUp', value: k }]) }] }); } finally { await ask('POST', at + '/context', { name: c }); } },
    // is there a tip all the same? Its button is closed, and we say what lies there
    tips: async () => { if (parseInt(IOS) < 26) return; const c = await ask('GET', at + '/context'); await ask('POST', at + '/context', { name: 'NATIVE_APP' }); try { for (const v of ['type == "XCUIElementTypeButton" AND label IN {"Close", "close", "Dismiss"}', 'name == "PopoverDismissRegion"']) { const L = await ask('POST', at + '/elements', { using: '-ios predicate string', value: v }); if (L.length) say(NAME + name + ': a tip lay over the page (' + v.slice(-34) + ', ' + L.length + ')'); for (const e of L) await ask('POST', at + '/element/' + Object.values(e)[0] + '/click', {}).catch(() => {}); if (L.length) break; } } catch (e) { say(NAME + name + ': tips, ' + String(e.message).slice(0, 160)); } finally { await ask('POST', at + '/context', { name: c }); } },
    end: async () => { await ask('DELETE', at).catch(() => {}); try { sim('shutdown', d.udid); } catch (_) {} } };
  return x;
}
// ---- the same in Chrome ----------------------------------------------------------------------------------------------
async function chrome(name) {
  const pw = require('playwright'), dev = pw.devices[/SE/.test(name) ? 'iPhone SE' : 'iPhone 13'], b = await pw.chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] }), c = await b.newContext({ ...dev, serviceWorkers: 'block' }), p = await c.newPage();
  p.on('pageerror', (e) => say('error: ' + e.message.slice(0, 160))); const local = process.env.LOCAL; if (local) await c.route(/^https:\/\/kp-studio01\.github\.io\/stafly-search-preview\//, async (r) => r.fulfill({ response: await r.fetch({ url: r.request().url().replace('https://kp-studio01.github.io/stafly-search-preview', local) }) }));
  return { js: (f, ...a) => p.evaluate(new Function('a', 'return (' + f + ').apply(null, a)'), a), go: (u) => p.goto(u, { waitUntil: 'domcontentloaded' }), tapAt: (X, Y) => p.mouse.click(X, Y), picture: (f) => p.screenshot({ path: f, type: 'jpeg', quality: 70 }), write: (t) => p.keyboard.type(t), film: (f, run) => run(), turn: async (o) => { const v = p.viewportSize(); await p.setViewportSize({ width: v.height, height: v.width }); }, tips: async () => {}, end: () => b.close() };
}

// ---- what both can do -------------------------------------------------------------------------------------------------
// every step the page hears of, with the time since the finger went up and the sizes at that moment: inner height, seen height, pushed up, scrolled
const RECORD = () => { if (window.__rec) return 1; const L = window.__rec = [], v = visualViewport; let t0 = performance.now(); const say = (n) => { if (L.length < 60) L.push(Math.round(performance.now() - t0) + ' ' + n + ' ' + [innerHeight, v.height, v.offsetTop, scrollY].map((x) => Math.round(x)).join('/')); };
  addEventListener('touchend', () => { t0 = performance.now(); say('finger up'); }, { capture: true, passive: true }); for (const n of ['mousedown', 'click', 'focusin', 'focusout']) addEventListener(n, (e) => say(n + ' ' + (e.target.id || e.target.className || e.target.tagName).toString().slice(0, 24)), true); addEventListener('resize', () => say('resize')); addEventListener('scroll', (e) => { if (e.target === document) say('scroll'); }, true); v.addEventListener('resize', () => say('seen')); v.addEventListener('scroll', () => say('pushed')); return 1; };
const HOW = () => { const v = visualViewport, a = document.activeElement, r = a && a !== document.body && a.getBoundingClientRect(), n = (x) => Math.round(x * 10) / 10, box = (s) => { const e = [...document.querySelectorAll(s)].find((x) => x.getClientRects().length); if (!e) return undefined; const q = e.getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom].map(n).join(' '); };
  const pg = document.getElementById('mPage'); return { inner: innerWidth + 'x' + innerHeight, doc: document.documentElement.clientHeight, page: pg && pg.offsetHeight, seen: n(v.width) + 'x' + n(v.height), scale: Math.round(v.scale * 1e4) / 1e4, off: n(v.offsetLeft) + ' ' + n(v.offsetTop), of: n(v.pageLeft) + ' ' + n(v.pageTop), scroll: scrollX + ' ' + scrollY, field: r ? (a.id || a.tagName) + ' ' + [r.left, r.top, r.right, r.bottom].map(n).join(' ') + ' letters ' + getComputedStyle(a).fontSize : 'none', head: box('#mSub .wa-h'), bar: box('#mSub .m-comp'), sub: box('#mSub'), viewport: document.querySelector('meta[name=viewport]').content }; };
async function phone(name) {
  const x = await (TRY ? chrome : iphone)(name), nm = NAME + name.replace(/ \(.*/, '').replace(/ /g, '-'); let n = 0, dx = 0, dy = 0;
  const till = async (f, what, a = [], ms = 15000) => { for (const t0 = Date.now(); ;) { const r = await x.js(f, ...a).catch(() => null); if (r) return r; if (Date.now() - t0 > ms) throw new Error('waited in vain: ' + what); await sleep(250); } };
  const still = () => till(() => !document.getAnimations().some((a) => a.playState === 'running' && a.effect && a.effect.getTiming().iterations !== Infinity), 'still', [], 3000).catch(() => {});
  const where = (sel) => { const e = [...document.querySelectorAll(sel)].find((q) => { const r = q.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(q).visibility !== 'hidden' && !q.closest('.sv-snap,.out,[inert]'); }); if (!e) return null; const v = visualViewport, X = v.pageLeft - scrollX, Y = v.pageTop - scrollY; let r = e.getBoundingClientRect(); if (r.top < Y + 60 || r.bottom > Y + v.height - 60) { const pg = e.closest('#mPage,#mSub,#mDrawer,.jo-in'); if (pg && pg.scrollHeight > pg.clientHeight + 4 && getComputedStyle(e.closest('.m-comp,#mTabs') || document.body).position !== 'sticky') { e.scrollIntoView({ block: 'center' }); r = e.getBoundingClientRect(); } } return [(r.left + r.width / 2 - X) * v.scale, (r.top + r.height / 2 - Y) * v.scale]; };
  const w = { name, x, js: x.js, till, sleep,
    // where the page starts on the glass: a finger on an empty sheet over the page tells it
    async find() { await x.js(() => { const d = document.createElement('div'); d.id = '__f'; d.style.cssText = 'position:fixed;inset:0;z-index:2147483647'; window.__f = null; d.addEventListener('pointerdown', (e) => { const v = visualViewport; window.__f = [(e.clientX - v.pageLeft + scrollX) * v.scale, (e.clientY - v.pageTop + scrollY) * v.scale]; }); d.addEventListener('click', (e) => { e.stopPropagation(); }); document.body.appendChild(d); return 1; }); await x.tapAt(150, 300); await sleep(500); const f = await x.js(() => { const f = window.__f; document.getElementById('__f').remove(); return f; }); if (!f) throw new Error('the finger did not reach the page'); dx = 150 - f[0]; dy = 300 - f[1]; say(nm + ' | the page starts at ' + Math.round(dx) + ' ' + Math.round(dy)); },
    async open(url, ls) { await x.go(url); await sleep(1200); await x.js((ls) => { localStorage.clear(); for (const k in ls) localStorage.setItem(k, ls[k]); return 1; }, ls); await x.go(url + '&x=' + Date.now()); await till(() => document.readyState === 'complete' && !document.getElementById('boot') && !!window.m2Nav, 'the app', [], 40000); await sleep(1500); await x.tips(); await w.find(); await x.js(RECORD); },
    async tap(sel, wait = 500) { const p = await till(where, sel, [sel]); await still(); const q = (await x.js(where, sel)) || p; await x.tapAt(Math.round(q[0] + dx), Math.round(q[1] + dy)); await sleep(wait); await still(); },
    async shot(a) { n++; await x.picture('shots/' + nm + '-' + String(n).padStart(2, '0') + '-' + a + '.jpg'); },
    async how(a) { const h = await x.js(HOW); say(nm + ' | ' + a + ' | ' + Object.entries(h).filter((e) => e[1] != null).map((e) => e[0] + ' ' + e[1]).join(' | ')); return h; },
    async steps(a) { const L = await x.js(() => (window.__rec || []).splice(0)); say(nm + ' | ' + a + ' | ' + (L.length ? L.join('; ') : 'nothing happened')); },
    // a tap on a field, the keyboard, a picture and the numbers. film: a film of it too
    async field(sel, a, film) { await x.js(() => { (window.__rec || []).length = 0; return 1; }); const go = () => w.tap(sel, 1600); await (film ? x.film('shots/' + nm + '-' + a + '.mp4', go) : go()); await w.shot(a); await w.how(a); await w.steps(a); }, write: x.write,
    async away(a, film) { await x.js(() => { (window.__rec || []).length = 0; return 1; }); const go = async () => { await x.js(() => { const e = document.activeElement; if (e) e.blur(); return 1; }); await sleep(1100); }; await (film ? x.film('shots/' + nm + '-' + a + '.mp4', go) : go()); if (a) { await w.shot(a); await w.how(a); await w.steps(a); } }, async back() { await x.js(() => { history.back(); return 1; }); await sleep(900); await still(); }, turn: x.turn,
    // the made-up message with the code comes down at the top; a tap on it fills the code in
    async code() { await till(() => !!document.querySelector('#tryN.on'), 'the code'); await sleep(700); await w.tap('#tryN', 1300); } };
  const part = async (a, f) => { try { await f(); } catch (e) { say(nm + ' | STOPPED in ' + a + ': ' + String(e.message).replace(/\s+/g, ' ').slice(0, 400)); try { await w.shot('stopped-' + a); } catch (_) {} } };
  for (const a of S.walks) await part(a, () => WALKS[a](w));
  await x.end();
}
const LOOKS = (o) => Object.assign({ stafly_hi: '1', stafly_theme: 'dark' }, o);
const WALKS = {
  // a buyer looks around: the search line of Explore opens Places with the keyboard, the search box there, a shop
  async look(w) { await w.open(S.test, LOOKS()); await w.how('open'); await w.shot('explore'); await w.field('#m2 .m-search', 'search-from-explore', 1); await w.away('search-closed'); await w.field('#mQ', 'search-box'); await w.write('rice'); await sleep(900); await w.shot('search-typed'); await w.away();
    await w.tap('#mPage [data-mshop=mamatee]', 1200); await w.shot('shop'); await w.how('shop'); await w.back(); await w.tap('[data-mtab=live]', 900); await w.shot('live'); await w.tap('[data-mtab=groups]', 900); await w.shot('groups'); await w.tap('[data-mtab=explore]'); await w.tap('[data-mdrw]', 900); await w.shot('menu'); },
  // a new person joins, every card with the keyboard, and writes to a shop
  async join(w) { await w.open(S.test + '&try=new', { stafly_theme: 'dark' }); await w.shot('welcome'); await w.tap('#soHi [data-hi=join]', 1500); await w.shot('email'); await w.field('#aEmail', 'email-typing'); await w.write('tolu@example.com'); await w.shot('email-typed'); await w.tap('#mAuth [data-aem]', 1200); await w.code(); await w.shot('number'); await w.field('#aPh', 'number-typing'); await w.write('08031234567'); await w.tap('#mAuth [data-aphs]', 1200); await w.shot('code'); await w.how('code'); await w.code();
    await w.field('#aNm', 'name-typing'); await w.write('Tolu'); await w.tap('#mAuth [data-anx]', 1200); await w.shot('hall'); await w.tap('#mAuth [data-ahall=awo]', 900); await w.field('#aSp', 'spot-typing'); await w.write('Block 5, room 12'); await w.tap('#mAuth [data-adone]', 7500); await w.shot('joined'); await w.how('joined');
    await w.tap('[data-mtab=places]'); await w.tap('#mPage [data-mshop=mamatee]', 1200); await w.tap('#mSub [data-mtalk]', 1200); await w.shot('chat'); await w.how('chat'); await w.field('#mMsg', 'chat-typing', 1); await w.write('Do you have rice?'); await sleep(500); await w.shot('chat-typed'); await w.tap('#mSub .wa-send', 2500); await w.shot('chat-sent'); await w.how('chat-sent'); await w.away('chat-closed'); await w.back(); await w.shot('shop-again'); await w.how('shop-again'); },
  // a seller: a chat with the keyboard, a text box
  async seller(w) { await w.open(S.test, LOOKS({ stafly_sellmode: '1', stafly_theme: 'light' })); await w.shot('today'); await w.tap('[data-mtab=sChats]'); await w.tap('#mPage [data-svtalk]', 1200); await w.shot('seller-chat'); await w.how('seller-chat'); await w.field('#svMsg', 'seller-typing', 1); await w.write('Yes, we have it'); await w.tap('#mSub .wa-send', 1800); await w.shot('seller-sent'); await w.how('seller-sent'); await w.away('seller-closed', 1); await w.back();
    await w.tap('[data-mtab=sShop]'); await w.tap('#mPage [data-svsub=sDetails]', 1200); await w.field('#mSub #svTg', 'shop-line'); await w.away('shop-line-closed'); await w.back();
    // an item: its sheet, a new price
    await w.tap('#mPage [data-svitem]', 900); await w.shot('item'); await w.tap('#svSh [data-svedit]', 900); await w.shot('item-edit'); await w.field('#svEp', 'item-price', 1); await w.away('item-price-closed'); },
  // the phone on its side
  async side(w) { await w.open(S.test, LOOKS()); await w.turn('LANDSCAPE'); await sleep(2500); await w.shot('side'); await w.how('side'); await w.js(() => { m2Nav({ t: 'places', s: 'shop', id: 'mamatee' }); return 1; }); await sleep(1800); await w.shot('side-shop'); await w.turn('PORTRAIT'); await sleep(2000); await w.shot('up-again'); await w.how('up-again'); },
};
(async () => {
  let srv; if (!TRY) { srv = spawn('appium', ['--port', '4723', '--log-level', 'warn:warn', '--allow-insecure', '*:chromedriver_autodownload'], { stdio: ['ignore', fs.openSync('shots/' + NAME + 'appium.txt', 'w'), fs.openSync('shots/' + NAME + 'appium-err.txt', 'w')] }); for (let i = 0; i < 60; i++) { try { await ask('GET', '/status'); break; } catch (_) { await sleep(1000); } } }
  for (const p of (process.env.PHONES || S.phones).split(',')) await phone(p.trim()).catch((e) => say(NAME + p + ' FAILED: ' + String(e.message).replace(/\s+/g, ' ').slice(0, 900)));
  fs.writeFileSync('shots/' + NAME + 'iphone.txt', out.join('\n') + '\n'); if (srv) srv.kill(); process.exit(0);
})();
