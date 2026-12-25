// android.js: a real Android with its own Chrome and its own keyboard (an emulator). It taps like a finger (adb), films the screen, and writes down in the page, picture by picture, where things are.
// Settings in variants.json, "android": pages [[name, url]], walks ["ask"], chromium = a newer browser than the one in the emulator (a file of Google's store of Chromium builds, e.g. AndroidDesktop_x64/1782187/chrome-android-desktop.zip). Output: shots/android.txt, android-<page>-<walk>.mp4 and .json
const { _android } = require('playwright'), { execSync, spawn } = require('child_process'), fs = require('fs');
const V = JSON.parse(fs.readFileSync('.github/shots/variants.json', 'utf8')).android, OUT = [];
const say = (s) => { OUT.push(s); console.log(s); fs.writeFileSync('shots/android.txt', OUT.join('\n') + '\n'); };
const adb = (c) => execSync('adb ' + c, { encoding: 'utf8', maxBuffer: 1 << 26 }), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const PKG = V.chromium ? 'org.chromium.chrome' : 'com.android.chrome';
let DPR = 2.625, TOP = 0;
/* in the page: every picture, where the card, the field and the seen part of the page are */
const watch = () => { window.__log = []; const t0 = performance.now(); window.__t0 = t0; const R = (s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom)]; };
  ['resize', 'scroll'].forEach((n) => visualViewport.addEventListener(n, () => window.__log.push(['vv ' + n, Math.round(performance.now() - t0), Math.round(visualViewport.height), Math.round(visualViewport.offsetTop)])));
  addEventListener('resize', () => window.__log.push(['resize', Math.round(performance.now() - t0), innerHeight]));
  ['focusin', 'focusout', 'touchstart', 'touchend', 'click'].forEach((n) => addEventListener(n, (e) => window.__log.push([n, Math.round(performance.now() - t0), (e.target.id || e.target.className || e.target.tagName) + '', e.touches && e.touches[0] ? Math.round(e.touches[0].clientX) + ',' + Math.round(e.touches[0].clientY) : '']), true));
  const f = () => { const v = visualViewport; window.__log.push(['f', Math.round(performance.now() - t0), R(window.__card), R(window.__card + ' textarea'), Math.round(v.height), Math.round(v.offsetTop), innerHeight]); if (window.__on) requestAnimationFrame(f); }; window.__on = true; requestAnimationFrame(f); };
async function tapAt(x, y) { adb(`shell input tap ${Math.round(x * DPR)} ${Math.round(y * DPR + TOP)}`); }
async function tap(p, s) { const r = await p.evaluate((s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(), v = visualViewport; return [b.left + b.width / 2 - v.offsetLeft, b.top + b.height / 2 - v.offsetTop]; }, s); if (!r) throw new Error('nothing there: ' + s); await tapAt(r[0], r[1]); }
/* where the page stands on the screen: one tap in its middle says it */
async function place(p) { DPR = await p.evaluate(() => devicePixelRatio); const sz = adb('shell wm size').match(/(\d+)x(\d+)\s*$/), X = +sz[1] / 2, Y = Math.round(+sz[2] * .45);
  await p.evaluate(() => { window.__hit = null; const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;z-index:2147483647'; d.addEventListener('touchstart', (e) => { window.__hit = [e.touches[0].clientX, e.touches[0].clientY]; setTimeout(() => d.remove(), 900); }, { passive: true }); document.body.appendChild(d); });
  adb(`shell input tap ${X} ${Y}`); await p.waitForFunction(() => window.__hit, null, { timeout: 20000 }); const h = await p.evaluate(() => window.__hit); TOP = Math.round(Y - h[1] * DPR); return h; }
async function film(name, f) { const c = spawn('adb', ['shell', 'screenrecord', '--bugreport', '--bit-rate', '16000000', '--time-limit', '60', '/sdcard/' + name + '.mp4']); await wait(1500); let r; try { r = await f(); } finally { await wait(1200); adb('shell pkill -INT screenrecord || true'); await wait(1500); try { adb(`pull /sdcard/${name}.mp4 shots/${name}.mp4`); } catch (_) {} c.kill(); } return r; }
const slow = (n) => adb('shell settings put global animator_duration_scale ' + n);
const WALKS = {
  /* a plain page (keys.html): when does the browser say what about the keyboard? Once at the usual speed, once with all movements of Android ten times slower (then "at the end of the movement" and "at its start" are far apart) */
  async keys(p, name) { for (const m of ['plain', 'overlay', 'content']) { await p.goto('http://localhost:8000/.github/shots/keys.html?m=' + m); await wait(1500); await place(p); await wait(1200);
      for (const n of [1, 1, 10]) { slow(n); const w = n === 1 ? 2500 : 6500; await p.evaluate(() => { window.__log.length = 0; }); const go = async () => { await tap(p, '#t'); await wait(w); adb('shell input keyevent 4'); await wait(w); await tap(p, '#t'); await wait(w); await p.evaluate(() => { window.__log.push(['our blur', Math.round(performance.now())]); document.activeElement.blur(); }); await wait(w); };
        if (n === 10) await film(`android-keys-${m}`, go); else await go(); const L = await p.evaluate(() => window.__log); let t = 0; say(`  ${m}, movements x${n}: ` + L.map((x) => { if (x[0] === 'touchstart' || x[0] === 'our blur') t = x[1]; return (x[0] === 'touchstart' ? '| tap' : x[0] === 'our blur' ? '| blur' : x[0]) + ' +' + (x[1] - t) + (x.length > 2 ? ' (' + x.slice(2).join(',') + ')' : ''); }).join(' ')); } slow(1); } },
  /* the bubble on Live, the card of Ask shops, and its field for the words with the keyboard; the keyboard away again; closed */
  async ask(p, name) { await p.evaluate(() => m2Nav({ t: 'live' })); await wait(6000); await p.evaluate(() => { window.__card = '#askP .ask-c'; });
    await place(p); await wait(1500); await p.screenshot({ path: `shots/android-${name}-live.jpg`, type: 'jpeg', quality: 80 }).catch(() => {});
    await p.evaluate(watch);
    await film(`android-${name}-ask`, async () => { await tap(p, '#askB .ab i'); await wait(3500); adb(`exec-out screencap -p > shots/android-${name}-card.png`); await tap(p, '#askP textarea'); await wait(4000); adb(`exec-out screencap -p > shots/android-${name}-keys.png`); adb('shell input text Rice'); await wait(1200); adb('shell input keyevent 4'); await wait(3000); await tap(p, '#askP textarea'); await wait(3500); await tap(p, '#askP .m-circ'); await wait(2500); });
    const L = await p.evaluate(() => { window.__on = false; return window.__log; }); fs.writeFileSync(`shots/android-${name}-ask.json`, JSON.stringify(L));
    L.filter((x) => x[0] !== 'f').forEach((x) => say('  ' + x.join(' '))); },
  /* the card of Ask shops and the keyboard, at the usual speed and with all movements ten times slower (Android's and the page's own); the card is painted green for the film, so that a program can find its edges */
  async together(p, name) { await p.evaluate(() => m2Nav({ t: 'live' })); await wait(6000); await p.evaluate(() => { window.__card = '#askP .ask-c'; const s = document.createElement('style'); s.textContent = '#askP .ask-c{background:#00bb33!important}'; document.body.appendChild(s); }); await place(p); await wait(1500); const cdp = await p.context().newCDPSession(p);
    await tap(p, '#askB .ab i'); await wait(2500); await tap(p, '#askP textarea'); await wait(5000); adb('shell input keyevent 4'); await wait(2500);   /* the first time the keyboard has to be loaded */
    for (const [n, k] of [['a', 1], ['b', 1], ['slow', 10]]) { slow(k); await cdp.send('Animation.enable'); await cdp.send('Animation.setPlaybackRate', { playbackRate: 1 / k }); await p.evaluate(watch); const w = k === 1 ? 2200 : 6500;
      await film(`android-${name}-together-${n}`, async () => { await tap(p, '#askP textarea'); await wait(w); adb('shell input keyevent 4'); await wait(w); });
      const L = await p.evaluate(() => { window.__on = false; return window.__log; }); fs.writeFileSync(`shots/android-${name}-together-${n}.json`, JSON.stringify(L)); let t = 0; say(`  ${n}: ` + L.filter((x) => !/^(f|focusin|touchend|click)$/.test(x[0])).map((x) => { if (x[0] === 'touchstart') t = x[1]; return x[0] + ' +' + (x[1] - t) + ' ' + x.slice(2).join(','); }).join(' | ')); await wait(1500); }
    slow(1); await cdp.send('Animation.setPlaybackRate', { playbackRate: 1 }); say('  remembered ' + await p.evaluate(() => localStorage.getItem('stafly_kbh3'))); },
  /* joining: the first field and the keyboard, which come up together */
  async join(p, name) { await p.evaluate(() => { window.__card = '.jo-card,.jo-c,.jo-box'; authOpen(); }); await wait(4000); await place(p); await p.evaluate(watch);
    await film(`android-${name}-join`, async () => { const s = await p.evaluate(() => { const f = [...document.querySelectorAll('input')].find((i) => i.offsetParent && i.getBoundingClientRect().width > 80); if (!f) return null; f.setAttribute('data-tf', '1'); return '[data-tf]'; }); if (!s) throw new Error('no field'); await tap(p, s); await wait(4000); adb(`exec-out screencap -p > shots/android-${name}-join.png`); adb('shell input keyevent 4'); await wait(3000); });
    const L = await p.evaluate(() => { window.__on = false; return window.__log; }); fs.writeFileSync(`shots/android-${name}-join.json`, JSON.stringify(L)); L.filter((x) => x[0] !== 'f').forEach((x) => say('  ' + x.join(' '))); } };
(async () => { fs.mkdirSync('shots', { recursive: true });
  adb('shell settings put secure show_ime_with_hard_keyboard 1'); adb('shell settings put system screen_off_timeout 1800000');
  if (V.chromium) say('newer browser: ' + adb('install -r -g /tmp/cr/ChromePublic.apk').trim().split('\n').pop());
  try { adb(`shell pm grant ${PKG} android.permission.POST_NOTIFICATIONS`); } catch (_) {}   /* or Chrome asks for it over the page */
  if (V.size) { adb('shell wm size ' + V.size[0]); adb('shell wm density ' + V.size[1]); }   /* a smaller screen with the same page: drawn faster, so the film has more pictures */
  say(adb('shell getprop ro.build.version.release').trim() + ' chrome ' + (adb(`shell dumpsys package ${PKG} | grep versionName`).trim().split('\n')[0] || '') + ' keyboard ' + adb('shell settings get secure default_input_method').trim());
  const [dev] = await _android.devices(); dev.setDefaultTimeout(90000);
  for (const [name, url] of V.pages) for (const w of V.walks) { say(`== ${name} ${w}`); try {
    await dev.shell('am force-stop ' + PKG); const c = await dev.launchBrowser({ pkg: PKG }); await c.route(/arcgis|openfreemap|maptiler/, (r) => r.abort());
    await c.addInitScript(() => { try { localStorage.setItem('stafly_hi', '1'); localStorage.setItem('stafly_theme', 'dark'); } catch (_) {} }); const p = await c.newPage(); p.setDefaultTimeout(90000); p.on('pageerror', (e) => say('  page error ' + e.message));
    await p.goto(url, { timeout: 120000 }); await p.waitForFunction(() => !document.getElementById('boot') && !!window.m2Nav, null, { timeout: 120000 }); await wait(5000); say('  inner ' + await p.evaluate(() => innerWidth + 'x' + innerHeight + ' dpr ' + devicePixelRatio + ' screen ' + screen.width + 'x' + screen.height));
    await WALKS[w](p, name); await c.close(); } catch (e) { say('  STOPPED ' + String(e.message).split('\n')[0]); try { adb(`exec-out screencap -p > shots/android-${name}-${w}-stopped.png`); } catch (_) {} } }
  await dev.close(); say('done'); process.exit(0); })().catch((e) => { say('STOPPED ' + e.message); process.exit(0); });
