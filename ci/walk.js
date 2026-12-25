// walk.js: goes through the Stafly app on one Android (an emulator), the way a person would, and writes down what it finds.
// node ci/walk.js <name of the phone in run.json>.  Output: out/<name>/report.txt (lines with "ok" or "BAD"), pictures and films.
'use strict';
const fs = require('fs'), jpeg = require('jpeg-js');
const d = require('./dev.js');
const { NAME, OUT, PKG, ACT, say, check, wait, soft, shell, logs, logWords, lastLog, logTime, crashes, fate, size, hex, grab, at, near, rgb, rows, shot, keep, differs, settled, crop, film, ui, uiWords, tapXY, tapNode, key, BACK, HOME, front, keysShown, ownTaps, ownSays, tapOwn, attach, E, until, calibrate, tapSel } = d;
const CONF = JSON.parse(fs.readFileSync('run.json', 'utf8')), D = CONF.devices.find((x) => x.name === NAME) || { name: NAME };
const WALKS = (process.env.WALKS && process.env.WALKS.split(',')) || D.walks || CONF.walks || ['icon', 'first', 'shell', 'sizes', 'offline', 'release'];
const TEST = 'http://localhost:8000/ci/apptest.html', REAL = 'https://kp-studio01.github.io/stafly-search-preview/v12/next/';
const PURPLE = [42, 29, 85];                    /* the bottom bar of the test page */
let SDK = 0, WEB = 0, EXTRA = {}, POS = {}, CAMDAY1 = false, CAMFELL = '', DEAF = false;
const POSOF = {};                              /* where things stood on the screen, for each walk through the real page */

/* the test page, served from this computer by a helper of its own (the phone reaches it as its own localhost) */
const SERVER = require('child_process').spawn(process.execPath, ['ci/serve.js'], { stdio: 'ignore' });
/* the memory of the test computer, written down every two seconds by a helper of its own (time, MB in use, MB held by the
   test phone's program): when a test phone falls over, the last two minutes say whether memory ran out */
const MEMLOG = require('os').tmpdir() + '/stafly-mem-' + process.pid + '.txt';
const WATCH = require('child_process').spawn('sh', ['-c', `while true; do echo "$(date +%H:%M:%S) $(free -m | awk 'NR==2{print $3}') $(ps -eo rss=,comm= | awk '/qemu-syste[m]/{s+=$1} END{print int(s/1024)}')"; sleep 2; done >> "${MEMLOG}"`], { stdio: 'ignore' });
const memTail = () => { try { const L = fs.readFileSync(MEMLOG, 'utf8').trim().split('\n').slice(-64); return L.filter((_, i) => i % 4 === 0 || i === L.length - 1).map((l) => { const [t, u, e] = l.split(' '); return `${t} ${u}/${e}`; }).join(', '); } catch (_) { return 'not written down'; } };
const bye = (code) => { try { SERVER.kill(); } catch (_) {} try { WATCH.kill(); } catch (_) {} for (const f of [MEMLOG, OUT + '/phone-again.txt']) try { fs.unlinkSync(f); } catch (_) {} process.exit(code); };

let NOW = '';                                  /* the step the walk is in, should it run out of time */
/* The test phone itself (the emulator) can fall over or freeze. That is not the app, and what a step "found" after that
   does not count. Every step that stands by itself starts the app afresh: when the phone fell over in it, the phone is
   started again and the step is gone through once more from its start. A step inside another step hands this up to it. */
class Gone extends Error {}
let DEEP = 0, FELL = 0, SPOT = '';             /* SPOT: what the walk had just touched, for the note about a fall */
const SHY = { live: 0 };                       /* 2: the Live page is not opened any more on this test phone (see tabsWalk) */
async function step(name, f) { for (let go = 1; go <= 2; go++) {
    if (d.gone()) { if (DEEP) throw new Gone('the test phone is gone'); await revive(NOW); }
    say('-- ' + name + (go > 1 ? ' (once more from its start: the test phone had fallen over)' : '')); NOW = name; const t0 = Date.now(); DEEP++;
    try { await f(go); } catch (e) { if (!(e instanceof Gone)) { say(`  BAD stopped: ${String(e.message).split('\n')[0]}`); if (!d.gone()) try { shot('stopped-' + name.replace(/\W+/g, '-').slice(0, 40)); say('  in front: ' + front()); const c = crashes(); if (c.length) say('  crash: ' + c.join(' | ')); } catch (_) {} } }
    DEEP--; const took = Math.round((Date.now() - t0) / 1000); if (took >= 120) say(`  (this step took ${took} s)`);
    if (!d.gone()) return; if (DEEP) throw new Gone('the test phone is gone');
    await revive(NOW); if (go === 2) say(`  so  "${name}" was not gone through to its end: the test phone fell over in it twice`); } }
/* the test phone started again and set up as at the beginning of the walk */
async function revive(where) { const why = d.gone(); FELL++; say(`  so  the test phone itself fell over${where ? ' in "' + where + '"' : ''}${SPOT ? ', at ' + SPOT : ''} (${why}). That is the pretend phone on the test computer, not the app. ${d.host()}`); say('  the test computer about it: ' + d.hostNotes()); say('  its memory in the last two minutes (time, MB in use / MB held by the test phone): ' + memTail());
  try { const old = fs.readFileSync(OUT + '/phone-again.txt', 'utf8').trim().split('\n').filter((l) => !/queryConfigs|SharedLibrary|avc: +denied/.test(l)); if (old.length) say('  the last words of the test phone that had been started again: ' + old.slice(-14).map((l) => l.trim().slice(0, 200)).join(' | ')); fs.unlinkSync(OUT + '/phone-again.txt'); } catch (_) {}
  if (/^the Live page/.test(SPOT)) { SHY.live = 2; say('  from here on the Live page is not opened on this test phone any more'); } SPOT = '';
  if (FELL > 5) { say(`BAD: the walk ends here, the test phone fell over ${FELL} times`); bye(0); }
  const r = await d.phoneAgain(OUT + '/phone-again.txt'); if (!r.up) { say(`BAD: the walk ends here, the test phone did not start again (${r.secs} s${r.ended ? ', its program ended' : ''}; ${r.last || 'it said nothing'})`); bye(0); }
  say(`  the test phone was started again (${r.secs} s) and is set up as at the beginning. ${d.host()}`);
  prepare(true); }
const READY = 'window.T&&T.state';
const realReady = function () { return !document.getElementById('boot') && !!window.m2Nav; };

/* starts the app afresh. extras = the switches of a test build (url, edge, keys, minweb) */
async function open(extras = {}, o = {}) { soft('shell am force-stop ' + PKG); if (o.clear) soft('shell pm clear ' + PKG); await wait(300); wipe();
  const all = Object.assign({}, EXTRA, extras); let c = `am start -W -n ${ACT}`; for (const k in all) if (all[k] != null) c += ` --es ${k} '${all[k]}'`;
  const r = shell(c), ms = +(r.match(/TotalTime: (\d+)/) || [0, 0])[1];
  if (o.blind) return ms;
  await attach(all.url ? all.url.split('#')[0].split('?')[0] : REAL, o.ms || 150000); await until(o.ready || (all.url ? READY : realReady), o.ms || 150000);
  await wait(o.settle == null ? 900 : o.settle); try { await calibrate(); } catch (e) { if (d.gone() || !(await overApp())) throw e; await calibrate(); } return ms; }
/* something of the phone's own lies over the app and takes its taps (another app of the phone "isn't responding"): it is closed.
   Says whether there was something. Should the phone say this of our own app, that is written down as BAD */
async function overApp() { const n = ui(), t = n.find((x) => x.id === 'alertTitle'), close = n.find((x) => x.id === 'aerr_close'), more = n.find((x) => x.id === 'aerr_wait'); if (!close && !more) return false;
  const title = t ? t.text : 'something of its own', ours2 = /stafly/i.test(title); say(`    (the phone shows "${title}" over the app${ours2 ? '' : ': that is another app of the phone; it is closed'})`); if (ours2) say(`  BAD the phone says the app itself does not answer: "${title}"`);
  tapNode(ours2 ? (more || close) : (close || more)); await wait(2500); return true; }

function lookNow() { const l = lastLog(/^look /); try { return JSON.parse(l.slice(5)); } catch (_) { return null; } }
function edgesNow() { const l = lastLog(/^edges /), m = l.match(/top (\d+) bottom (\d+) keys (\d+) buttons (\w+) -> page reaches down (\w+), keyboard by app (\w+), kept (\d+)\/(\d+)/);
  return m ? { top: +m[1], bottom: +m[2], keys: +m[3], buttons: m[4] === 'true', edge: m[5] === 'true', byApp: m[6] === 'true', padTop: +m[7], padBottom: +m[8], words: l } : null; }
const bright = (c) => (c[0] * 299 + c[1] * 587 + c[2] * 114) / 1000 > 140;
/* the app's own strips at the top and bottom of the screen: do they have the page's colours? */
function strips(img, tag) { const e = edgesNow(), k = lookNow(); if (!img || !e) return say(`  ${tag}: no picture or no note about the edges`);
  const top = at(img, img.width / 2, Math.max(1, e.top / 2)), bot = at(img, 5, img.height - 3);
  say(`  ${tag}: top of the screen ${hex(top)}, bottom ${hex(bot)}${k ? '; the page says top ' + k.top + ', bottom ' + k.bottom + ', ground ' + k.ground + ', own bottom space ' + k.sb + ', high ' + k.ih + ', seen ' + k.vh : '; the page says nothing'}; ${e.words}`);
  if (!k) return;
  check(near(top, rgb(k.top), 4), `${tag}: the strip under the clock has the page's colour`);
  if (!e.edge && e.bottom > 0) check(near(bot, SDK < 26 && bright(rgb(k.bottom)) ? [0, 0, 0] : rgb(k.bottom), 4), `${tag}: the strip at the bottom has the page's colour`); }

function picture(i) { const w = 1200, h = 900, data = Buffer.alloc(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = (y * w + x) << 2, in1 = x > 300 && x < 900 && y > 250 && y < 650;
    data[o] = in1 ? 91 : (x * 255 / w) | 0; data[o + 1] = in1 ? 47 : (i * 70) & 255; data[o + 2] = in1 ? 212 : (y * 255 / h) | 0; data[o + 3] = 255; } return jpeg.encode({ data, width: w, height: h }, 85).data; }

function about() { SDK = +soft('shell getprop ro.build.version.sdk') || 0; const w = soft('shell dumpsys webviewupdate'), m = w.match(/Current WebView package[^:]*:\s*\(([^,]+),\s*([\d.]+)/); WEB = m ? +m[2].split('.')[0] : 0;
  say(`Android ${soft('shell getprop ro.build.version.release')} (API ${SDK}), ${soft('shell getprop ro.product.model')}, page engine ${m ? m[1] + ' ' + m[2] : 'unknown: ' + w.split('\n').slice(0, 3).join(' / ')}`);
  say(`screen ${soft('shell wm size').replace(/\n/g, ', ')}; ${soft('shell wm density').replace(/\n/g, ', ')}; way of going back: ${navNow()}; keyboard ${soft('shell settings get secure default_input_method')}; browser there: ${shell('pm list packages | grep -E "chrome|browser|webview"').replace(/\n/g, ' ')}`); }
const navNow = () => { const n = soft('shell settings get secure navigation_mode'); return n === '2' ? 'swipes' : n === '0' ? 'three buttons' : n === '1' ? 'two buttons' : 'three buttons (old Android)'; };
function navMode(mode) { const r = shell('cmd overlay enable-exclusive --category com.android.internal.systemui.navbar.' + (mode === 'swipes' ? 'gestural' : 'threebutton')); return navNow() + (r && r !== '' ? ' (' + r.split('\n').pop().slice(0, 60) + ')' : ''); }

let APK = 'apk/app-debug.apk', NAV0 = '';      /* the app file that is on the phone in this part; how this phone goes back by itself */
function prepare(again) { soft('logcat -G 16M'); if (!again) NAV0 = navNow();
  if (again) { soft('shell wm size reset'); soft('shell wm density reset'); if (SDK >= 29) { shell('cmd uimode night no'); if (NAV0 !== navNow()) navMode(NAV0 === 'swipes' ? 'swipes' : 'buttons'); }
    shell('settings put global always_finish_activities 0'); shell('settings put system user_rotation 0'); shell('svc wifi enable'); shell('svc data enable'); placeSwitch(true); } for (const s of ['window_animation_scale', 'transition_animation_scale', 'animator_duration_scale']) soft(`shell settings put global ${s} 1`);
  soft('shell settings put secure show_ime_with_hard_keyboard 1'); soft('shell settings put system screen_off_timeout 1800000'); soft('shell svc power stayon true'); key(82); soft('reverse tcp:8000 tcp:8000');
  for (let i = 1; i <= 3; i++) { const f = `${OUT}/p${i}.jpg`; fs.writeFileSync(f, picture(i)); for (const dir of ['Pictures', 'Download', 'DCIM/Camera']) { shell('mkdir -p /sdcard/' + dir); soft(`push ${f} /sdcard/${dir}/stafly-pic-${i}.jpg`); shell(`am broadcast -a android.intent.action.MEDIA_SCANNER_SCAN_FILE -d file:///storage/emulated/0/${dir}/stafly-pic-${i}.jpg`); if (SDK >= 29) shell(`content call --uri content://media --method scan_file --arg /storage/emulated/0/${dir}/stafly-pic-${i}.jpg`); } fs.unlinkSync(f); }
  if (SDK >= 29) shell('content call --uri content://media --method scan_volume --arg external_primary');
  soft('uninstall ' + PKG); say(`${again ? '  ' : ''}${APK === 'apk/app-debug.apk' ? 'test build' : 'the app file as people get it'} put on the phone: ${soft('install -r ' + APK).split('\n').pop()}`); }

/* ------------------------------------------------------------------ the real main link */
const facts = () => E(function () { var t = document.querySelector('#mTabs'), r = t && t.getBoundingClientRect(), c = t && getComputedStyle(t), v = window.visualViewport, m = document.querySelector('meta[name=viewport]');
  return { iw: innerWidth, ih: innerHeight, dpr: devicePixelRatio, seen: v ? [Math.round(v.width), Math.round(v.height), v.scale] : null, tabs: r ? [r.left, r.top, r.right, r.bottom].map(Math.round) : null, tabsBottom: c ? c.bottom : '', vp: m ? m.content : '', theme: localStorage.getItem('stafly_theme'), phoneDark: matchMedia('(prefers-color-scheme: dark)').matches, light: document.body.classList.contains('m-light'), screen: [screen.width, screen.height], hash: location.hash, ua: navigator.userAgent.replace(/^.*?(Android [^;)]+).*?(Chrome\/[\d.]+).*?(StaflyApp\/[\d.]+)?$/, '$1 $2 $3') }; });

/* the phone's notes are wiped before each start: what fell over until then is written down first */
function wipe() { const c = crashes(); if (c.length) say('  BAD something fell over before this: ' + c.join(' | ').slice(0, 1500)); soft('logcat -c'); }
/* our app called to the front by its name, with the switches of this part (should the phone have closed it, it opens the same page again) */
const again = () => { let c = `am start -n ${ACT}`; for (const k of ['url', 'minweb']) if (EXTRA[k] != null) c += ` --es ${k} '${EXTRA[k]}'`; return shell(c); };
/* back in our app after the phone showed something of its own. Back is never pressed while our app may already be coming:
   a Back too many would close our own app. Says whether the app came back as wanted (by itself, or with `back` after Back) */
async function ours(what, o = {}) { const comes = async (ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (front().startsWith(PKG)) return true; await wait(400); } return false; };
  if (o.back && front().startsWith(PKG)) { say(`    (${what} is not in front, our app is: no Back)`); return false; }
  if (!o.back && await comes(6000)) return true;
  for (let i = 0; i < 3; i++) { const f = d.fronts(); if (f.act.startsWith(PKG) || f.win.startsWith(PKG)) { say(`    (the phone is of two minds about what is in front, its pages say ${f.act || 'nothing'}, its windows ${f.win || 'nothing'}: no Back)`); return false; }
    if (!o.back || i) say(`    (${what} is still in front, ${front()}: Back)`); key(BACK); if (await comes(5000)) return !!o.back; }
  say(`    (${what} does not go away, ${front()}: the app is called by its name)`); again(); await comes(5000); return false; }

/* waits until the phone has put something of its own in front of our app (a chooser, the camera, a question) */
async function seen(find, tries = 5) { let nodes = []; for (let i = 0; i < tries; i++) { nodes = ui(); const n = find(nodes); if (n || d.gone()) return { nodes, n }; await wait(1500); } return { nodes, n: null }; }
async function away(ms = 10000) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (!front().startsWith(PKG)) return true; await wait(400); } return false; }

/* pictures of the opening screen, taken once the app is really in front (these phones take seconds to bring it) */
/* `home`: a picture of the home screen from just before the start. The phone says "the app is in front" a moment before it
   draws it, so the first picture waits until the screen is no longer the home screen */
const grabSoft = () => { try { return grab(); } catch (_) { return null; } };
async function opening(tag, t0, each, home) { let there = false; for (let i = 0; i < 40 && !(there = front().startsWith(PKG)); i++) await wait(150);
  if (!there) say(`  ${tag}: the app is not in front ${Date.now() - t0} ms after it was asked for (${front()})`);
  let first = grabSoft(); for (let i = 0; home && first && differs(home, first) < 0.2 && i < 14; i++) { await wait(200); first = grabSoft(); }
  if (home && first && differs(home, first) < 0.2) say(`  ${tag}: ${Date.now() - t0} ms after the start the screen still shows the home screen`);
  const t1 = Date.now(); if (first) { keep(first, `${tag}-open1`); each(first, 1, t1 - t0); }
  for (const [i, ms] of [[2, 1300], [3, 3200]]) { await wait(Math.max(0, ms - (Date.now() - t1))); const im = shot(`${tag}-open${i}`); if (im) each(im, i, Date.now() - t0); } }
const openSay = (tag) => (im, i, ms) => say(`  ${tag}, picture ${i} of the opening (${ms} ms after the start): middle ${hex(at(im, im.width / 2, im.height / 2))}, ground ${hex(at(im, im.width * .15, im.height * .8))}, top ${hex(at(im, im.width / 2, 6))}, bottom ${hex(at(im, 5, im.height - 3))}`);
/* what the app noted about the opening, and when */
function openingNotes(tag) { const L = logs(), z = L.length ? logTime(L[0]) : 0, when = (re) => { const l = L.find((x) => re.test(logWords(x))); return l ? logTime(l) - z : '-'; };
  const t = { go: when(/^opening go/), handed: when(/^opening handed/), asked: when(/^mark asked/), gone: when(/^opening (gone|none)/) };
  say(`  ${tag}: after the app's first note (ms): page asked ${when(/^start/)}, its opening screen there ${when(/^opening in/)}, its first picture ${when(/^shown/)}, ready ${when(/^opening ok/)}, standing still ${when(/^opening (in|ok) calm/)}, the page asked to show its own mark ${t.asked}, it does ${t.handed}, letting go ${t.go}, gone ${t.gone}`);
  say(`  ${tag}: ${L.map(logWords).find((x) => /^engine/.test(x)) || 'no note about the page engine'}; first opening note: ${L.map(logWords).find((x) => /^opening in/.test(x)) || 'none'}`); return t; }

/* opens the app as a person does, from nothing, and writes down what happened when */
async function cold(tag, o = {}) { soft('shell am force-stop ' + PKG); if (o.clear !== false) soft('shell pm clear ' + PKG); key(HOME); await wait(900);
  const f = o.film && D.film ? film(tag + '-open', o.secs || 32) : null; if (f) await wait(2000);
  wipe(); const home = f ? null : grabSoft(), t0 = Date.now(); soft(`shell am start -n ${ACT}`);
  if (!f) await opening(tag, t0, openSay(tag), home);
  let ok = true; try { await attach(REAL, 150000); await until(realReady, 150000); } catch (e) { ok = false; say(`  BAD ${tag}: the page did not open: ${e.message}`); shot(`${tag}-not-open`); }
  const whole = Date.now() - t0; if (f) await f.done();
  const t = openingNotes(tag); say(`  ${tag}: all in all about ${whole} ms`);
  if (ok && t.go !== '-') { const early = t.handed !== '-' && t.handed <= t.go, words = `${tag}: the page's opening screen has its own mark before it lets go, so the page alone moves it (asked for at ${t.asked}, its own from ${t.handed}; let go at ${t.go})`;
    if (early) check(true, words); else say(`  so  ${words} (the page let go before the mark had changed hands: then the app's mark goes the page's way with it)`); }
  if (ok) { await wait(1800); await calibrate(); } return ok; }

/* a first visit: the page's own welcome ("Join Stafly", "Look around") lies over everything, the menu at the bottom too */
async function welcome(tag, o = {}) {
  const hi = function () { var e = document.getElementById('soHi'); if (!e) return null; var b = e.querySelector('[data-hi="look"]'), r = b && b.getBoundingClientRect(), j = e.querySelector('[data-hi="join"]'), q = j && j.getBoundingClientRect(), c = e.getBoundingClientRect();
    var box = function (x) { return x ? [x.left, x.top, x.right, x.bottom].map(Math.round) : null; };
    return { look: box(r), join: box(q), card: box(c), iw: innerWidth, ih: innerHeight, words: (e.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 90), light: document.body.classList.contains('m-light') }; };
  let w = null; for (let i = 0; i < 12 && !(w = await E(hi)); i++) await wait(400);
  if (!w) { say(`  ${tag}: no welcome page (the page keeps "${await E('localStorage.getItem("stafly_hi")')}" for it)`); return false; }
  const s = await settled(null, { first: 1500 }), img = s.img; if (img) keep(img, `${tag}-welcome`, { full: !!o.full }); w = (await E(hi)) || w;
  say(`  ${tag}: the welcome page says "${w.words}" (${w.light ? 'light' : 'dark'} look); its card ${w.card.join(',')}, "Join Stafly" ${w.join ? w.join.join(',') : 'missing'}, "Look around" ${w.look ? w.look.join(',') : 'missing'}, page ${w.iw} x ${w.ih}`);
  strips(img, `${tag}, welcome`);
  const m = d.where(), e = edgesNow();
  if (w.look && img && e) { const free = img.height - (m.oy + w.look[3] * m.ky);
    check(free >= (e.buttons ? e.bottom : e.bottom * .5) - 2 && w.card[0] >= 0 && w.card[2] <= w.iw && w.look[3] <= w.ih + 1, `${tag}: the welcome card stands clear of the phone's own buttons or home line (${Math.round(free)} dots free below "Look around"; the phone keeps ${e.bottom})`); }
  if (o.read) { const n = ui().filter((x) => x.pkg === PKG && (x.text || x.desc)); say(`  ${tag}: the phone itself reads on this page: ${n.map((x) => (x.text || x.desc).slice(0, 30)).slice(0, 10).join(' / ') || 'nothing'}`); }
  POS.look = (await tapSel('#soHi [data-hi="look"]')).map(Math.round);
  let gone = false; for (let i = 0; i < 24 && !gone; i++) { await wait(350); gone = await E(function () { return !document.getElementById('soHi'); }); }
  const a = await settled(img, { change: true, first: 600 });
  check(gone, `${tag}: a tap on "Look around" closes the welcome page (${Math.round(a.changed * 100)} % of the screen changed; the page keeps "${await E('localStorage.getItem("stafly_hi")')}" for it)`); return true; }

/* The Live page: on the test phones with page engines 109 to 133 the emulator itself froze within a second of the tap and
   was gone a minute later (4 of 5 in the second run, after 0 to 3 good visits; none in the 16 visits of the first run, and
   never with engine 149). It is opened as in the first run: nothing is asked of the phone for 3.5 s, then one picture,
   which also serves as the "before" of the next page. Should a test phone fall over there all the same, the walk is gone
   through once more and the Live page is left out on that phone from then on (SHY.live 2). */
async function tabsWalk(tag) { let before = null; try { before = grab(); } catch (_) {}
  for (const t of ['places', 'live', 'groups', 'you', 'explore']) { if (d.gone()) throw new Error('the test phone is gone');
    if (t === 'live' && SHY.live > 1) { say(`  so  ${tag}: "live" is not opened: this test phone itself fell over when it was opened before`); continue; }
    try { const p = await tapSel(`#mTabs [data-mtab="${t}"]`); POS[t] = p.map(Math.round); SPOT = t === 'live' ? 'the Live page' : `the page "${t}"`;
      let cur = '', s; const on = function () { var e = document.querySelector('#mTabs .m-tab.on'); return e ? e.getAttribute('data-mtab') : ''; };
      if (t !== 'live') { for (let i = 0; i < 16; i++) { await wait(300); cur = await E(on); if (cur === t) break; } s = await settled(before, { change: true, first: 500 }); }
      else { await wait(3500); let img = null; try { img = grab(); } catch (_) {} s = { img, ms: 3500, changed: img && before ? differs(img, before) : -1 }; for (let i = 0; i < 8; i++) { cur = await E(on); if (cur === t) break; await wait(300); } }
      if (s.img) keep(s.img, `${tag}-${t}`);
      if (s.changed < 0) check(cur === t, `${tag}: a tap on "${t}" opens it (the page says "${cur}"; no picture to compare)`);
      else check(cur === t && s.changed >= 0.02, `${tag}: a tap on "${t}" opens it (the page says "${cur}"; ${Math.round(s.changed * 100)} % of the screen changed, ${t === 'live' ? 'one picture after 3500 ms' : 'still after ' + s.ms + ' ms'})`);
      if (t === 'places' || t === 'you') strips(s.img, `${tag}, ${t}`); before = s.img || null; } catch (e) { say(`  BAD ${tag}, ${t}: ${e.message}`); before = null; } }
  SPOT = ''; }

async function shopWalk(tag) { await tapSel('#mTabs [data-mtab="places"]'); const before = (await settled(null, { first: 900 })).img;
  POS.shop = (await tapSel('[data-mshop]')).map(Math.round); let h = ''; for (let i = 0; i < 24; i++) { await wait(350); h = await E('location.hash'); if (/shop/.test(h)) break; }
  const s = await settled(before, { change: true, first: 1200 }); if (s.img) keep(s.img, `${tag}-shop`);
  check(/shop/.test(h), `${tag}: a tap on a shop opens it (${h}; ${Math.round(s.changed * 100)} % of the screen changed)`); strips(s.img, `${tag}, shop`);
  key(BACK); let h2 = h; for (let i = 0; i < 16; i++) { await wait(350); h2 = await E('location.hash'); if (!/shop/.test(h2)) break; } await wait(900);
  check(!/shop/.test(h2) && front().startsWith(PKG), `${tag}: Back leaves the shop and stays in the app (${h2 || 'first page'}, ${front()})`); }

async function joinWalk(tag, o = {}) { await tapSel('#mTabs [data-mtab="you"]'); await settled(null, { first: 900 });
  const tall = function () { var v = visualViewport; return { ih: innerHeight, vh: v.height, vo: v.offsetTop }; }, before = await E(tall), keysBefore = keysShown();
  const fm = o.film && D.film ? film(`${tag}-keys`, 14) : null; if (fm) await wait(2000);
  const sign = await E(function () { var e = document.querySelector('[data-msign]'); if (!e) return null; var b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 ? (e.innerText || e.getAttribute('aria-label') || 'button').replace(/\s+/g, ' ').trim().slice(0, 40) : null; });
  if (sign) { POS.sign = (await tapSel('[data-msign]')).map(Math.round); POS.signWord = sign; } else await E(function () { authOpen(''); return 1; });
  await wait(3200); const self = keysShown(); shot(`${tag}-join`);
  const f = await E(function () { var i = [].slice.call(document.querySelectorAll('input,textarea')).filter(function (x) { var b = x.getBoundingClientRect(); return x.offsetParent && b.width > 80 && b.height > 10 && x.type !== 'hidden' && x.type !== 'file' && b.top >= 0 && b.bottom <= innerHeight; })[0]; if (!i) return null; i.setAttribute('data-tf', '1'); var b = i.getBoundingClientRect(); return { type: i.type, hint: i.placeholder, top: b.top, bottom: b.bottom }; });
  if (!f) { say(`  BAD ${tag}: no field to type in on the joining card`); if (fm) await fm.done(); return; }
  say(`  ${tag}: the joining card was opened ${sign ? 'by a tap on the page\'s own button "' + sign + '"' : 'by the page\'s own way in'}; the keyboard ${self ? 'came up by itself (the card puts the cursor in its field)' : 'waits for a tap on the field'}${keysBefore ? '; it was up before already' : ''}`);
  const high = function () { var v = visualViewport, i = document.querySelector('[data-tf]'), b = i ? i.getBoundingClientRect() : { top: 0, bottom: 0 }; return { ih: innerHeight, vh: v.height, vo: v.offsetTop, top: b.top, bottom: b.bottom, focus: document.activeElement === i }; };
  POS.field = (await tapSel('[data-tf]')).map(Math.round); await wait(self ? 2000 : 3600);
  const img = shot(`${tag}-join-keys`, { full: !!o.full }), up = await E(high), shown = keysShown(), e = edgesNow(), m = d.where(), fieldRow = Math.round(m.oy + (up.bottom - up.vo) * m.ky), keyTop = img && e && e.keys ? img.height - e.keys : 0;
  check(shown && up.focus, `${tag}: the field (${f.type}, "${f.hint}") has the keyboard (keyboard ${shown ? 'up' : 'not up'}, cursor ${up.focus ? 'in the field' : 'elsewhere'})`);
  check(up.bottom <= up.vo + up.vh + 1 && up.top >= up.vo - 1 && (!keyTop || fieldRow <= keyTop + 2), `${tag}: the field stands over the keyboard (on the screen the field ends at row ${fieldRow}, the keyboard starts at row ${keyTop || '?'}; field ${Math.round(up.top)}..${Math.round(up.bottom)}, seen part ${Math.round(up.vo)}..${Math.round(up.vo + up.vh)}; page ${before.ih} -> ${up.ih} high, seen ${Math.round(before.vh)} -> ${Math.round(up.vh)}); ${e ? e.words : ''}`);
  shell('input text ada'); await wait(1000); const v = await E(function () { return document.querySelector('[data-tf]').value; }); check(/ada/.test(v), `${tag}: typing reaches the field ("${v}")`);
  key(BACK); await wait(2000); const down = await E(high);
  check(!keysShown() && Math.abs(down.ih - before.ih) < 2 && Math.abs(down.vh - before.vh) < 2 && Math.abs(down.vo) < 1, `${tag}: Back puts the keyboard away and the page is as high as before the card (${down.ih} high, seen ${Math.round(down.vh)}, moved ${Math.round(down.vo)}; before ${before.ih}, ${Math.round(before.vh)})`);
  shot(`${tag}-join-after`); if (fm) await fm.done();
  await E(function () { var i = document.querySelector('[data-tf]'); if (i) { i.value = ''; i.dispatchEvent(new Event('input', { bubbles: true })); } return 1; });
  key(BACK); await wait(1800); const closed = await E(function () { var i = document.querySelector('[data-tf]'); if (!i) return true; var b = i.getBoundingClientRect(), on = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); i.removeAttribute('data-tf'); return on !== i; });
  check(front().startsWith(PKG) && closed, `${tag}: Back closes the card and stays in the app (${front()}, ${await E('location.hash') || 'first page'}, the card ${closed ? 'is gone' : 'is still there'})`); }

/* the other look (dark on a light phone, light on a dark one), chosen in the page as people choose it, and the app opened again with it */
async function lookWalk(tag) { const lookOf = function () { return document.body.classList.contains('m-light') ? 'light' : 'dark'; }, was = await E(lookOf), to = was === 'light' ? 'dark' : 'light', L = to === 'light';
  let before = null; try { before = grab(); } catch (_) {}
  const how = await E(function (t) { if (typeof setTheme === 'function') { setTheme(t); return 'by the page itself'; } localStorage.setItem('stafly_theme', t); location.reload(); return 'by opening the page again'; }, to);
  await wait(1500); await until(realReady, 120000); const s = await settled(before, { change: true, first: 900 }); if (s.img) keep(s.img, `${tag}-${to}`, { full: true });
  say(`  ${tag}: the ${to} look chosen ${how} (it was ${was})`); strips(s.img, `${tag}, ${to}`);
  const k = lookNow(); check(!!k && bright(rgb(k.ground)) === L, `${tag}, ${to}: the app heard the new colours (${k ? k.top + ' ' + k.bottom + ' ' + k.ground : 'nothing'})`);
  await step(`${tag}, ${to}: the five pages`, () => tabsWalk(`${tag}-${to}`)); await step(`${tag}, ${to}: a shop and Back`, () => shopWalk(`${tag}-${to}`)); await step(`${tag}, ${to}: joining, with the keyboard`, () => joinWalk(`${tag}-${to}`, { full: true }));
  soft('shell am force-stop ' + PKG); key(HOME); await wait(1500); wipe(); const home = grabSoft(), t0 = Date.now(); soft(`shell am start -n ${ACT}`);
  await opening(`${tag}-${to}`, t0, (im, i, ms) => { const g = at(im, im.width * .15, im.height * .8), t = at(im, im.width / 2, 6), words = `${tag}, ${to}, picture ${i} of the opening (${ms} ms after the start): the ground is ${to} (${hex(g)}, top ${hex(t)}, bottom ${hex(at(im, 5, im.height - 3))})`;
    if (i === 1 && SDK < 31) say(`  ${bright(g) === L ? 'ok ' : 'so '} ${words}; before Android 12 the very first picture is the phone's own and follows the phone, not the page`); else check(bright(g) === L && bright(t) === L, words); }, home);
  await attach(REAL, 150000); await until(realReady, 150000); openingNotes(`${tag}, ${to}`); await wait(1800); await calibrate(); const s2 = await settled(null, { first: 600 }); if (s2.img) keep(s2.img, `${tag}-${to}-again`, { full: true }); strips(s2.img, `${tag}, ${to}, opened again`);
  const now = await E(lookOf), hi = await E(function () { return !!document.getElementById('soHi'); }); check(now === to && !hi, `${tag}, ${to}: opened again, the page still has the ${to} look and no welcome page (${now}${hi ? ', welcome page there' : ''})`);
  await E(function (t) { if (typeof setTheme === 'function') setTheme(t); else localStorage.setItem('stafly_theme', t); return 1; }, was); await wait(1200); }

async function realWalk(tag, o = {}) { POS = POSOF[tag] = {}; if (!(await cold(tag, { film: o.film }))) return;
  await step(`${tag}: the welcome page`, () => welcome(tag, o));
  const F = await facts(), img = shot(`${tag}-explore`, { full: !!o.full }), m = d.where(); say(`  ${tag}: ${JSON.stringify(F)}`); say(`  ${tag}: one page unit is ${m.kx.toFixed(3)} screen dots; the page starts at ${Math.round(m.ox)},${Math.round(m.oy)}`); strips(img, `${tag}, Explore`);
  const e = edgesNow(); if (F.tabs && img && e) { const bottomOnScreen = m.oy + F.tabs[3] * m.ky, free = img.height - bottomOnScreen;
    check(free >= (e.buttons ? e.bottom : e.bottom * .5) - 2 && F.tabs[0] >= 0 && F.tabs[2] <= F.iw, `${tag}: the page's menu at the bottom stands clear of the phone's own buttons or home line (${Math.round(free)} dots free below it; the phone keeps ${e.bottom})`); }
  await step(`${tag}: the five pages`, () => tabsWalk(tag)); await step(`${tag}: a shop and Back`, () => shopWalk(tag)); await step(`${tag}: joining, with the keyboard`, () => joinWalk(tag, o));
  if (o.other) await step(`${tag}: the other look`, () => lookWalk(tag)); }

/* the icon among the phone's apps, and the app opened from it, as a person opens it */
async function icon() { say('== the icon'); await step('the icon among the apps', async () => { soft('shell am force-stop ' + PKG); key(HOME); await wait(1800); const [W, H] = size();
    const find = () => ui().find((x) => x.text === 'Stafly' || x.desc === 'Stafly'); let n = find();
    for (let go = 0; go < 2 && !n && !d.gone(); go++) { if (go) { say('    (the home screen did not open its list of apps: a short rest, then once more)'); key(HOME); await wait(9000); n = find(); }
      if (!n) { soft(`shell input swipe ${W >> 1} ${Math.round(H * .8)} ${W >> 1} ${Math.round(H * .2)} 220`); await wait(2200); n = find(); }
      if (!n) { const all = ui().find((x) => /^(apps|apps list|all apps)$/i.test(x.desc)); if (all) { tapNode(all); await wait(2200); n = find(); } }
      for (let i = 0; i < 3 && !n; i++) { soft(`shell input swipe ${W >> 1} ${Math.round(H * .75)} ${W >> 1} ${Math.round(H * .35)} 400`); await wait(1500); n = find(); } }
    const img = shot('icon-apps'); if (!n) throw new Error('no Stafly among the apps: ' + uiWords(ui()).slice(0, 25).join(' ; '));
    const cx = (n.b[0] + n.b[2]) / 2, side = Math.max(n.b[2] - n.b[0], W * .2); if (img) crop(img, 'icon', cx - side * .7, n.b[1] - side * 1.25, cx + side * .7, n.b[3] + side * .15); say(`  found at ${n.b.join(',')} (${front()})`);
    const f = D.film ? film('icon-open', 28) : null; if (f) await wait(2200); wipe(); const t0 = Date.now(); tapNode(n);
    if (!f) await opening('icon', t0, openSay('icon'));
    let over = false; while (!over && Date.now() - t0 < 90000) { await wait(1500); over = logs().map(logWords).some((l) => /^(opening (gone|none)|notice )/.test(l)); }
    const secs = Math.round((Date.now() - t0) / 1000); if (f) await f.done(); await wait(2500); shot('icon-opened', { full: true });
    check(front().startsWith(PKG), `a tap on the icon opens the app (${front()})`); openingNotes('icon');
    say(`  ${over ? 'the opening screen was over' : 'the opening screen was NOT over'} ${secs} s after the tap${lastLog(/^notice/) ? '; the app says: ' + lastLog(/^notice/) : ''}`); }); }

async function first() { say('== the app as it comes'); soft('shell pm clear ' + PKG);
  if (WEB && WEB < 105) { await step('an old page engine', async () => { const ms = await open({ url: null, minweb: null }, { blind: true }); await wait(3000); shot('update', { full: true }); const taps = await ownTaps();
      check(taps.some((t) => t.text === 'Update'), `the page engine of this phone is too old for the page (${WEB}): the app says what to update (${lastLog(/^notice/)}; buttons: ${taps.map((t) => t.text).join(', ')}); started in ${ms} ms`);
      await tapOwn('Update'); await wait(3500); say('  "Update" opened ' + front()); shot('update-go'); soft('shell am force-stop ' + PKG); key(HOME); }); return; }
  await step('the real page, as the phone comes', () => realWalk('real', { film: true, full: true, other: true, read: true })); }

/* the same page on a phone set to dark, on smaller phones, and with the other way of going back (three buttons / swipes) */
async function sizes() { say('== other phones'); if (WEB && WEB < 105) return say('  (the real page needs a newer page engine than this phone has)');
  if (SDK >= 29) { const night = (y) => shell('cmd uimode night ' + (y ? 'yes' : 'no'));
    await step('a phone set to dark', async () => { say(`  the phone itself set to dark: ${night(true)}`); await wait(2500); await realWalk('dark', { full: true, film: true }); }); say(`  the phone itself back to light: ${night(false)}`); await wait(2000); }
  const was = NAV0 || navNow(), other = was === 'swipes' ? 'buttons' : 'swipes';
  if (SDK >= 29) { await step(`with ${other}`, async () => { say(`  way of going back set to ${other}: now ${navMode(other)}`); await wait(2500); await realWalk(other === 'swipes' ? 'swipes' : 'buttons', { full: true }); }); say(`  back to ${was}: now ${navMode(was === 'swipes' ? 'swipes' : 'buttons')}`); await wait(2000); }
  for (const [w, h, dens, name] of D.sizes || CONF.sizes || []) { await step(`a ${name} phone`, async () => { soft(`shell wm size ${w}x${h}`); soft(`shell wm density ${dens}`); await wait(3500); say(`  screen now ${soft('shell wm size').replace(/\n/g, ', ')}; ${soft('shell wm density').replace(/\n/g, ', ')}`);
      await realWalk(name, { full: true }); }); }
  soft('shell wm size reset'); soft('shell wm density reset'); await wait(2500); }

/* ------------------------------------------------------------------ the app around a plain test page */
/* `may` = why a miss is no fault here (a way that is only forced for the test on a page engine that cannot do it) */
async function keysTry(tag, o = {}) { const soft2 = (why) => (ok, w) => { say(`  ${ok ? 'ok ' : 'so '} ${w}${ok ? '' : ' (' + why + ')'}`); return !!ok; }, chk = o.may ? soft2(o.may) : check, chkChat = o.chatMay ? soft2(o.chatMay) : chk;
  const before = await E('T.state'); await tapSel('#t'); await wait(3400);
  const up = await E('T.state'), shown = keysShown(), e = edgesNow(), img = shot(`shell-keys-${tag}`), bar = img && rows(img, 5, PURPLE), keyTop = e && img ? img.height - e.keys : 0;
  say(`  ${tag}: keyboard ${shown ? 'up' : 'NOT UP'}; page ${before.ih} -> ${up.ih} high, seen part ${before.vh}+${before.vo} -> ${up.vh}+${up.vo}, the page's bar at ${up.botTop}..${up.botBottom}; on the screen it is on rows ${bar ? bar.join('..') : 'nowhere'}, the keyboard starts at row ${keyTop}; ${e ? e.words : ''}`);
  chk(shown && bar && Math.abs(bar[1] + 1 - keyTop) <= 3, `${tag}: the page's bottom bar sits right on the keyboard`);
  shell('input text hello'); await wait(800); const v = await E('document.getElementById("t").value'); chk(v === 'hello', `${tag}: typing reaches the field ("${v}")`);
  await E(function () { document.getElementById('fits').click(); return 1; }); await wait(2000);       /* a chat asks for the page itself to be made shorter */
  const chat = await E('T.state'), e2 = edgesNow(), img2 = shot(`shell-keys-${tag}-chat`), bar2 = img2 && rows(img2, 5, PURPLE);
  say(`  ${tag}, as in a chat: page ${chat.ih} high, seen ${chat.vh}+${chat.vo}, bar ${chat.botTop}..${chat.botBottom}; rows ${bar2 ? bar2.join('..') : 'nowhere'}; ${e2 ? e2.words : ''}`);
  chkChat(keysShown() && bar2 && e2 && Math.abs(bar2[1] + 1 - (img2.height - e2.keys)) <= 3 && Math.abs(chat.vo) < 1 && chat.ih < before.ih - 50 && (chat.vh < 0 || Math.abs(chat.ih - chat.vh) < 2), `${tag}, as in a chat: the page itself is shorter and its bar sits on the keyboard`);
  await E(function () { document.getElementById('fits').click(); document.getElementById('t').value = ''; return 1; }); await wait(700);
  key(BACK); await wait(2000); const down = await E('T.state'); chk(!keysShown() && down.ih === before.ih && down.vh === before.vh && down.vo === 0, `${tag}: keyboard away, the page is as before (${down.ih} high, seen ${down.vh}+${down.vo})`); }

/* in whatever the phone opens to choose pictures: take the first n of ours */
/* a chooser whose lists only listen to a real finger takes no taps from a test: go to one of our pictures with the keyboard keys */
async function pickByKeys() { for (let i = 0; i < 18; i++) { key(61); await wait(450); const nodes = ui(), f = nodes.find((x) => x.focused); if (!f) continue;
    const mine = nodes.filter((x) => /stafly-pic/.test(x.text + ' ' + x.desc) && !/preview/i.test(x.id + ' ' + x.desc)), small = f.b[2] - f.b[0] < 700 && f.b[3] - f.b[1] < 700;
    if (/stafly-pic/.test(f.text + ' ' + f.desc) || (small && /taken on/i.test(f.desc)) || (small && mine.some((m) => m.b[0] >= f.b[0] && m.b[1] >= f.b[1] && m.b[2] <= f.b[2] && m.b[3] <= f.b[3]))) { say(`    with the keys: on ${f.cls} "${(f.text || f.desc).slice(0, 30)}" after ${i + 1} steps, Enter`); key(66); await wait(2500); return true; } }
  say('    with the keys: no picture reached'); return false; }

async function pick(n, name) { DEAF = false; if (!(await away())) { say('    the phone opened nothing, our app is still in front'); shot(name); return false; } await wait(2200); say(`    the phone opened ${front()}`); shot(name); let done = 0, roots = 0, last = '', tappedOn = null, circle = false;
  for (let round = 0; round < 12; round++) { if (front().startsWith(PKG)) return true; const nodes = ui(), words = uiWords(nodes).slice(0, 45).join(' ; '); if (words !== last) { say(`    (${round}) on it: ` + words.slice(0, last ? 700 : 2600)); last = words; }
    const mine = nodes.filter((x) => /stafly-pic/.test(x.text + ' ' + x.desc) && !/preview/i.test(x.id + ' ' + x.desc)), thumbs = nodes.filter((x) => /thumb|media_item|image_item/i.test(x.id) || /taken on|^(photo|image|media)\b/i.test(x.desc));
    const go = nodes.find((x) => /^(add|done|select|open|allow|ok|continue)( ?\(\d+\))?$/i.test(x.text.trim())), folder = nodes.find((x) => x.id === 'title' && /^(Pictures|Download|Downloads|Camera)$/.test(x.text)), rootsBtn = nodes.find((x) => /^Show roots$/i.test(x.desc));
    const list = mine.length ? mine : thumbs;
    if (done >= n && tappedOn === words && !go && !DEAF) { if (!circle && !mine.length) { circle = true; done = 0; say('    (the taps changed nothing: once more, on the little circle in the corner of each picture)'); }
      else { DEAF = true; say('    (the taps changed nothing: this chooser only listens to a real finger, not to a test)'); await pickByKeys(); await wait(1300); continue; } }
    if (done < n && list.length) { tappedOn = words; for (const m of list.slice(done, n)) { if (n > 1 && mine.length && done === 0) { const x = (m.b[0] + m.b[2]) / 2, y = (m.b[1] + m.b[3]) / 2; soft(`shell input swipe ${x} ${y} ${x} ${y} 900`); } else if (circle) tapXY(m.b[0] + 42, m.b[1] + 42); else tapNode(m); done++; await wait(1100); } }
    else if (go) { tapNode(go); await wait(1500); }
    else if (folder) { tapNode(folder); await wait(1500); }
    else if (rootsBtn && roots < 2) { tapNode(rootsBtn); await wait(1500); const r = ui().find((x) => (roots ? /^Images$/ : /^Downloads?$/).test(x.text)); roots++; if (r) { tapNode(r); await wait(1500); } else { key(BACK); await wait(800); } }
    else { say('    nothing known to tap'); shot(name + '-lost'); break; }
    await wait(1300); }
  return ours('the chooser'); }

/* in the phone's camera: take a photo and say yes to it */
/* `o.noShot`: the shutter is not pressed (the Android 9 test phone itself falls over when its pretend camera takes a photo);
   the camera is left with Back once it is ready, and 'left' is the answer */
const NOSHOT = () => SDK === 28 && !D.camera, NOSHOT_WHY = 'no photo is taken on this test phone: its pretend camera makes the whole test phone fall over when the shutter is pressed ("Unknown format: 0x18" from the emulator in the second run), which is the emulator, not the app';
async function camera(name, o = {}) { CAMDAY1 = false; CAMFELL = ''; let waited = false; if (!(await away(12000))) { say('    the phone opened nothing, our app is still in front'); shot(name); return false; } await wait(3500); say(`    the phone opened ${front()}`); shot(name); let last = '', taken = 0;
  for (let round = 0; round < 12; round++) { if (front().startsWith(PKG)) return true; const nodes = ui(), words = uiWords(nodes).slice(0, 30).join(' ; '); if (words !== last) { say(`    (${round}) on it: ` + words.slice(0, 900)); last = words; }
    const perm = nodes.find((x) => /permission_allow_foreground_only_button$|permission_allow_button$|permission_allow_one_time_button$/.test(x.id)), yes = nodes.find((x) => /done_button|btn_done|review_approve|ok_button|confirm/i.test(x.id) || /^(done|ok|save)$/i.test(x.desc));
    const ask = nodes.find((x) => /^(next|got it|no thanks|allow|ok|continue|skip|turn on|while using the app|only this time)$/i.test(x.text.trim())), shutter = nodes.find((x) => /shutter|capture/i.test(x.id + ' ' + x.desc));
    const stuck = nodes.find((x) => x.id === 'aerr_wait' || x.id === 'aerr_close');
    if (stuck) { const t = nodes.find((x) => x.id === 'alertTitle'), w = nodes.find((x) => x.id === 'aerr_wait'), c = nodes.find((x) => x.id === 'aerr_close'); CAMFELL = t ? t.text : 'it does not answer'; shot(name + '-stuck');
      if (w && !waited) { waited = true; say(`    the phone says "${CAMFELL}": Wait`); tapNode(w); await wait(8000); } else { say(`    the phone says "${CAMFELL}": Close app`); tapNode(c || w); await wait(3000); } }
    else if (perm) { CAMDAY1 = true; tapNode(perm); await wait(2000); } else if (yes) { tapNode(yes); await wait(3000); } else if (ask) { CAMDAY1 = true; tapNode(ask); await wait(1800); }
    else if (shutter && o.noShot) { say('    the camera is ready (its shutter is there); it is left with Back'); await ours('the camera', { back: true }); return 'left'; }
    else if (shutter && taken < 4) { taken++; if (taken % 2) tapNode(shutter); else key(27); await wait(5000); shot(`${name}-after${taken}`); }
    else { say('    nothing known to tap'); await wait(2500); } }
  if (front().startsWith(PKG)) return true; shot(name + '-lost'); return ours('the camera'); }

/* after the phone's camera: did the phone keep our app meanwhile, and where did the photo go */
async function afterCamera(p0, field) { await wait(3000); const p1 = d.pid(); let same = null, a = '', b = ''; try { await attach(TEST, 40000); await until(READY, 40000); same = await E('window.__same||0'); a = await E('T.' + field); b = await E('T.' + field + 'pic'); } catch (e) { a = e.message; }
  const notes = logs().map(logWords).filter((l) => /^(photo|opened again|page engine|notice)/.test(l)).slice(-5).join(' | ') || 'none';
  if (p1 && p1 === p0 && same === 1) return { alive: true, a, b, notes };
  say(`  the phone closed ${p1 === p0 ? 'the page' : 'the app'} while its camera was in front (app ${p0} -> ${p1 || 'gone'}); what the phone noted: ${fate()}`); return { alive: false, a, b, notes }; }

function placeSwitch(on) { if (SDK >= 30) shell('cmd location set-location-enabled ' + on); else if (SDK >= 29) shell('settings put secure location_mode ' + (on ? 3 : 0)); else { shell(`settings put secure location_providers_allowed ${on ? '+' : '-'}gps`); shell(`settings put secure location_providers_allowed ${on ? '+' : '-'}network`); } }

/* ---- the opening screen by itself (ci/serve.js cuts it out of the real page when asked): nothing lets go of it, so it
   stands still, and pictures of it can be laid over each other dot by dot ---- */
const BOOT = 'http://localhost:8000/ci/boot.html', { PNG } = require('pngjs');
const isPurple = (r, g, b) => b > 140 && b - g > 70 && r < 190;       /* the mark's two purples and the bar's; never the ground or the words */
/* the purple things on a picture, from the top down: each { l, t, r, b, n } (rows without purple, 12 or more, part them) */
function purples(img) { const d = img.data, W = img.width, out = []; let cur = null, gap = 0;
  for (let y = 0; y < img.height; y++) { let l = -1, r = -1, n = 0; for (let x = 0; x < W; x++) { const i = (W * y + x) << 2; if (isPurple(d[i], d[i + 1], d[i + 2])) { if (l < 0) l = x; r = x; n++; } }
    if (n) { if (!cur) { cur = { l, t: y, r, b: y, n }; out.push(cur); } else { cur.l = Math.min(cur.l, l); cur.r = Math.max(cur.r, r); cur.b = y; cur.n += n; } gap = 0; } else if (cur && ++gap >= 12) cur = null; }
  return out; }
const boxWords = (o) => (o ? `${o.l},${o.t} to ${o.r},${o.b} (${o.r - o.l + 1} x ${o.b - o.t + 1})` : 'none');
/* two pictures laid over each other around `box`: how many dots differ and by how much, and whether one is the other moved by a dot */
function laid(a, b, box, pad = 6) { const W = a.width, x0 = Math.max(1, box.l - pad), x1 = Math.min(W - 2, box.r + pad), y0 = Math.max(1, box.t - pad), y1 = Math.min(a.height - 2, box.b + pad), dots = (x1 - x0 + 1) * (y1 - y0 + 1);
  const sum = (dx, dy) => { let s = 0; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = (W * y + x) << 2, j = (W * (y + dy) + x + dx) << 2; s += Math.abs(a.data[i] - b.data[j]) + Math.abs(a.data[i + 1] - b.data[j + 1]) + Math.abs(a.data[i + 2] - b.data[j + 2]); } return s; };
  let n8 = 0, n32 = 0, n96 = 0, most = 0; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = (W * y + x) << 2, m = Math.max(Math.abs(a.data[i] - b.data[i]), Math.abs(a.data[i + 1] - b.data[i + 1]), Math.abs(a.data[i + 2] - b.data[i + 2])); if (m > 8) n8++; if (m > 32) n32++; if (m > 96) n96++; if (m > most) most = m; }
  const all = []; for (const dy of [-1, 0, 1]) for (const dx of [-1, 0, 1]) all.push([sum(dx, dy), dx, dy]); const here = all.find((v) => !v[1] && !v[2])[0]; all.sort((p, q) => p[0] - q[0]);
  return { dots, n8, n32, n96, most, mean: here / 3 / dots, best: [all[0][1], all[0][2]], bestSum: all[0][0], here, x0, y0, x1, y1 }; }
/* how much of each dot at the mark's four straight edges is purple (0..1), three dots inwards and two outwards: tells where an edge lies to a tenth of a dot */
function edgesOf(img, box) { const g = at(img, box.l - 30, box.t - 30), P = [91, 47, 212], c = [0, 1, 2].sort((p, q) => Math.abs(g[q] - P[q]) - Math.abs(g[p] - P[p]))[0], cov = (x, y) => Math.max(0, Math.min(1, (at(img, x, y)[c] - g[c]) / (P[c] - g[c]))).toFixed(2);
  const w = box.r - box.l + 1, h = box.b - box.t + 1, xm = Math.round(box.l + w * .5), ym = Math.round(box.t + h * .42), xb = Math.round(box.l + w * .58), run = (f) => [-2, -1, 0, 1, 2].map(f).join(' ');
  return `top ${run((k) => cov(xm, box.t + k))} | left ${run((k) => cov(box.l + k, ym))} | right ${run((k) => cov(box.r + k, ym))} | bottom ${run((k) => cov(xb, box.b + k))}`; }
/* a part of a picture kept dot for dot (three times its size, nothing smoothed), and the difference of two parts made bright */
function keepPart(img, name, v, other) { const w = v.x1 - v.x0 + 1, h = v.y1 - v.y0 + 1, k = 3, out = new PNG({ width: w * k, height: h * k });
  for (let y = 0; y < h * k; y++) for (let x = 0; x < w * k; x++) { const i = (img.width * (v.y0 + Math.floor(y / k)) + v.x0 + Math.floor(x / k)) << 2, o = (y * w * k + x) << 2;
    for (let q = 0; q < 3; q++) out.data[o + q] = other ? Math.min(255, Math.abs(img.data[i + q] - other.data[i + q]) * 4) : img.data[i + q]; out.data[o + 3] = 255; }
  fs.writeFileSync(`${OUT}/${name}.png`, PNG.sync.write(out)); }
const bootNotes = () => logs().map(logWords).filter((l) => /^(opening|mark)/.test(l)).map((l) => l.replace(/RectF/g, ''));
const noteComes = async (re, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (logs().map(logWords).some((l) => re.test(l))) return true; await wait(300); } return false; };
/* the app started on the opening screen by itself; true when that screen has come in and stands still */
async function bootOpen(extras = {}) { soft('shell am force-stop ' + PKG); await wait(300); wipe(); let c = `am start -n ${ACT} --es url '${BOOT}'`; for (const k in extras) c += ` --es ${k} '${extras[k]}'`; shell(c);
  const ok = await noteComes(/^opening in calm/, 90000); if (ok) { try { await attach(BOOT, 40000); } catch (e) { say(`    (the page cannot be asked: ${e.message})`); } } return ok; }
const markSeen = () => E(function () { var m = document.querySelector('#boot .bt'), p = document.querySelector('#boot .bp'); return (m ? getComputedStyle(m).visibility : 'no mark') + ', bar ' + (p ? getComputedStyle(p).visibility : 'none'); }).catch((e) => 'not asked: ' + e.message);
/* the page lets go of its opening screen, the way the real page does it: "ok", .32 s later "go" (with `fly`: as on a first
   visit, where the real page moves its mark to the shop sign; here it jumps 120 of the page's units up, so the page's mark
   and the app's can be told apart on a picture), and without `fly` it takes the screen off .6 s after that */
const letGoNow = (fly) => E(function (fly) { var b = document.getElementById('boot'); if (!b) return 'no opening screen';
  if (fly) { var s = document.createElement('style'); s.textContent = 'html #boot.fly.fly{opacity:1}#boot.fly :is(.bw,.bs,.bp){opacity:0;transition:opacity .16s}#boot.fly .bx{transform:none!important}#boot.fly .bt{transform:translateY(-120px)}'; document.head.appendChild(s); }
  b.classList.add('ok'); setTimeout(function () { if (fly) b.classList.add('fly'); b.classList.add('go'); if (!fly) setTimeout(function () { b.remove(); }, 600); }, 320); return 'asked'; }, fly);

async function bootWalk() {
  await step('the opening screen: the mark changes hands while nothing moves', async () => {
    if (!(await bootOpen({ mark: 'wait' }))) { say(`  so  the opening screen by itself did not come to rest (the app's notes: ${bootNotes().slice(-4).join(' | ') || 'none'}); in front: ${front()}`); shot('swap-none'); return; }
    await wait(3000); const A = (await settled(null, { first: 300 })).img, seenA = await markSeen(), pa = purples(A), mark = pa.slice().sort((p, q) => (q.b - q.t) - (p.b - p.t))[0];
    say(`  the app draws the mark and the bar (the page has its own mark ${seenA}): mark ${boxWords(mark)}, all purple things ${pa.map(boxWords).join(' / ') || 'none'}`);
    if (!mark || mark.b - mark.t < 40) { say('  BAD no mark on the opening screen'); keep(A, 'swap-app', { full: true }); return; }
    say(`  the app's note about the places: ${bootNotes().filter((l) => /^opening in calm/.test(l)).pop() || 'none'}`);
    shell(`am start -n ${ACT} --es say mark`); const got = await noteComes(/^opening handed/, 15000); await wait(900); const B = (await settled(null, { first: 300 })).img, seenB = await markSeen(), pb = purples(B), markB = pb.slice().sort((p, q) => (q.b - q.t) - (p.b - p.t))[0];
    say(`  asked to show its own mark, the page ${got ? 'did' : 'did NOT answer'} (its mark is now ${seenB}): mark ${boxWords(markB)}; notes: ${bootNotes().filter((l) => /^(mark|opening handed)/.test(l)).join(' | ') || 'none'}`);
    const v = laid(A, B, mark); keepPart(A, 'swap-app', v); keepPart(B, 'swap-page', v); keepPart(A, 'swap-differs', v, B);
    say(`  the app's mark, edges: ${edgesOf(A, mark)}`); if (markB) say(`  the page's mark, edges: ${edgesOf(B, markB)}`);
    say(`  laid over each other (${v.dots} dots round the mark): ${v.n8} differ a little, ${v.n32} clearly, ${v.n96} strongly; at most ${v.most} of 255, on average ${v.mean.toFixed(2)}; they fit best ${v.best[0] || v.best[1] ? `when one is moved by ${v.best[0]},${v.best[1]} (${v.bestSum} against ${v.here} unmoved)` : 'as they are'}`);
    check(got && /^hidden/.test(seenA) && /^visible/.test(seenB), `the mark changes hands: first the app's (the page's own ${seenA}), then the page's own (${seenB})`);
    check(!!markB && !v.best[0] && !v.best[1] && v.n96 <= v.dots * .01 && v.mean < 3, `and nobody can see it: the two marks stand on the same dots (${v.n96} of ${v.dots} dots differ strongly, on average ${v.mean.toFixed(2)} of 255)`);
    /* then the page lets go, everything fades */
    const said = await letGoNow(false), gone = await noteComes(/^opening gone/, 12000); await wait(1500); const C = (await settled(null, { first: 300 })).img, pc = purples(C); keep(C, 'swap-after');
    check(said === 'asked' && gone && !pc.length, `then the page lets its opening screen fade: nothing of it is left on the screen (purple things left: ${pc.map(boxWords).join(' / ') || 'none'}; notes: ${bootNotes().filter((l) => /^opening (go|gone)/.test(l)).map((l) => l.split(' ').slice(0, 3).join(' ')).join(' | ') || 'none'})`); });
  await step('the opening screen: the page lets go before the mark has changed hands', async () => {
    if (!(await bootOpen({ mark: 'wait' }))) { say('  so  the opening screen by itself did not come to rest'); return; }
    await wait(1200); const said = await letGoNow(false), gone = await noteComes(/^opening gone/, 12000); await wait(1500); const C = (await settled(null, { first: 300 })).img, pc = purples(C), n = bootNotes();
    check(said === 'asked' && gone && !pc.length && !n.some((l) => /^opening handed/.test(l)), `everything fades, the app's mark and bar with the page's words: nothing is left (purple things left: ${pc.map(boxWords).join(' / ') || 'none'}; the page's mark was never shown: ${!n.some((l) => /^opening handed/.test(l))})`); if (pc.length) keep(C, 'swap-left', { full: true }); });
  await step('the opening screen: the mark flies before it has changed hands (a quick first visit)', async () => {
    if (!(await bootOpen({ mark: 'wait' }))) { say('  so  the opening screen by itself did not come to rest'); return; }
    await wait(1200); const before = (await settled(null, { first: 300 })).img, p0 = purples(before), m0 = p0.slice().sort((p, q) => (q.b - q.t) - (p.b - p.t))[0];
    const said = await letGoNow(true), got = await noteComes(/^opening handed/, 12000); await wait(1500); const D2 = (await settled(null, { first: 300 })).img, p1 = purples(D2), n = bootNotes();
    keep(D2, 'swap-flown'); const marks = p1.filter((o) => o.b - o.t > 40), up = m0 && marks[0] ? m0.t - marks[0].t : 0;
    say(`  before: ${p0.map(boxWords).join(' / ') || 'nothing purple'}; after the page let its mark go its own way: ${p1.map(boxWords).join(' / ') || 'nothing purple'}; notes: ${n.filter((l) => /^opening (go|handed)/.test(l)).map((l) => l.split(' ').slice(0, 3).join(' ')).join(' | ') || 'none'}`);
    check(said === 'asked' && got && marks.length === 1 && up > 100 && p1.length === 1, `one mark only, and it is the page's own, where the page moved it (${Math.round(up)} dots higher); the app's mark and the bar are gone`); });
}

async function shellWalk() { say('== the app around a plain test page'); EXTRA = WEB && WEB < 105 ? { url: TEST, minweb: 1 } : { url: TEST };
  let bridged = false;
  await step('start', async () => { soft('shell pm clear ' + PKG); const ms = await open(); const st = await E('T.state'), img = shot('shell-start', { full: true }), m = d.where();
    bridged = /bridged true/.test(lastLog(/^engine/)); say(`  started in ${ms} ms; ${lastLog(/^engine/)}`); say(`  in front, by the phone's list of pages: ${d.fronts().act || 'nothing'}; by its windows: ${d.fronts().win || 'nothing'}`); say(`  the page: ${JSON.stringify(st)}`); say(`  ${await E('T.log[0]')}`);
    say(`  one page unit is ${m.kx.toFixed(3)} x ${m.ky.toFixed(3)} screen dots; the page starts at ${Math.round(m.ox)},${Math.round(m.oy)}`); strips(img, 'start');
    const bar = img && rows(img, 5, PURPLE), e = edgesNow(); say(`  the page's bottom bar is on rows ${bar ? bar.join('..') : 'NOWHERE'} of ${img ? img.height : 0}`);
    check(bar && (bar[1] >= img.height - 2 || !bridged && e && bar[1] >= img.height - e.bottom - 2), 'start: the bottom bar of the page, or its colour, reaches the bottom of the screen');
    check(st.sat === 0, `start: the page is told nothing about the clock's strip, the app keeps it free itself (${st.sat})`); });
  await step('keyboard', () => keysTry('as it comes'));
  await step('keyboard, the page left to itself', async () => { await open({ keys: 'page' }); await keysTry('left to the page', { may: WEB && WEB < 139 ? 'forced for this test: this page engine does not tell the page about the keyboard, which is why the app itself makes the room on such phones' : '',
      chatMay: 'forced for this test: a chat asks to be made shorter, which only the app can do, and here it is told to leave the page alone' }); });
  await step('keyboard, the app makes room', async () => { await open({ keys: 'app' }); await keysTry('room by the app'); });
  await step('the page reaches under the home line', async () => { const may = WEB && WEB < 144 ? 'forced for this test: this page engine cannot tell the page about the home line, which is why the app itself keeps the strip on such phones' : ''; await open({ edge: 'on' }); const st = await E('T.state'), img = shot('shell-edge-on', { full: true }), e = edgesNow(), bar = img && rows(img, 5, PURPLE);
    say(`  told to reach down: the page sees ${st.sab} of bottom space, is ${st.ih} high; bar on rows ${bar ? bar.join('..') : 'nowhere'} of ${img ? img.height : 0}; ${e ? e.words : ''}`); await wait(2500); say(`  after a moment: ${lastLog(/^edges/)}`); strips(img, 'reaching down');
    const fine = e && (e.bottom === 0 || st.sab > 0), words = `reaching down: the page engine tells the page how much the home line needs (${st.sab} page units for ${e ? e.bottom : '?'} dots)`; if (may && !fine) say(`  so  ${words} (${may})`); else check(fine, words); await keysTry('reaching down', { may }); });
  await step('the app keeps the bottom strip', async () => { await open({ edge: 'off' }); const st = await E('T.state'), img = shot('shell-edge-off'), e = edgesNow(), bar = img && rows(img, 5, PURPLE);
    say(`  told to keep the strip: the page sees ${st.sab} of bottom space, is ${st.ih} high; bar on rows ${bar ? bar.join('..') : 'nowhere'}; ${e ? e.words : ''}`); strips(img, 'strip kept'); check(st.sab === 0, 'strip kept: the page is told of no bottom space'); });
  await step('light page, dark veil', async () => { await open(); if (!bridged) return say('  (this old page engine cannot let the page speak to the app: the strips keep their first colour)');
    await tapSel('#veil'); await wait(1300); const img = shot('shell-veil'), e = edgesNow(); if (img && e) { const top = at(img, img.width / 2, Math.max(1, e.top / 2)), bot = at(img, 5, img.height - 3); check(near(top, [10, 10, 12], 4) && near(bot, [23, 16, 47], 5), `a dark veil over the page also lies over the app's strips (top ${hex(top)}, bottom ${hex(bot)}; wanted #0a0a0c and #17102f)`); }
    await wait(4500); await tapSel('#light'); await wait(1500); const im2 = shot('shell-light', { full: true }); strips(im2, 'light page'); const k = lookNow(); check(k && k.top === '#f8f8f7', `light page: the app heard the new colours (${k ? k.top + ' ' + k.bottom : 'nothing'})`); await tapSel('#light'); await wait(600); });
  await step('share, copy, screen on, buzz', async () => { await open(); if (!bridged) return say('  (this old page engine cannot let the page speak to the app)');
    await tapSel('#share'); await away(); await wait(2200); const f1 = front(), words = ui().map((n) => n.text).filter(Boolean).join(' | '); shot('shell-share');
    check(!f1.startsWith(PKG), `share: the phone's own share sheet opens (${f1})`); check(/Hello from the test/.test(words) && /example\.com\/x/.test(words), `share: it carries the words and the link (${(words.match(/[^|]*Hello[^|]*/) || [words.slice(0, 80)])[0].trim()})`);
    await ours('what the phone opened', { back: true }); await wait(900); check((await E('T.share')) === 'done', `share: the page is told it went (${await E('T.share')})`);
    await tapSel('#sharef'); await away(); await wait(2500); const f2 = front(); shot('shell-share-picture'); const made = shell(`run-as ${PKG} sh -c "ls -l cache/shared/*/"`);
    check(/stafly test\.png/.test(made) && !f2.startsWith(PKG), `share a picture: handed over as a file (${made.split('\n').pop().trim().replace(/\s+/g, ' ')}); in front: ${f2}`); await ours('what the phone opened', { back: true }); await wait(900); say('  the page: ' + (await E('T.sharef')));
    await tapSel('#copy'); await wait(1200); const said = await ownSays('copied', /^copied /);
    check((await E('T.copy')) === 'done' && said.includes('copied "copied by the test"'), `copy: the page is told it worked, and the phone has the words (the page: ${await E('T.copy')}; the phone: ${said.join(' ') || 'the app said nothing'})`);
    const holds = () => { const r = shell('dumpsys window | grep -E "mHoldScreenWindow|KEEP_SCREEN_ON"').split('\n').map((l) => l.trim()).filter(Boolean); const h = r.find((l) => /mHoldScreenWindow/.test(l)) || '';
      return { ours: /mHoldScreenWindow=[^ ]*[^\n]*com\.stafly\.app/.test(h), n: r.filter((l) => /KEEP_SCREEN_ON/.test(l)).length, words: (h.match(/mHoldScreenWindow=\S+(?: \S+){0,2}/) || ['no word on who holds the screen'])[0].slice(0, 90) }; };
    // the test's own line into the page keeps the screen on by itself (the page engine does that for anyone who looks into a page from outside), so it is closed while the phone is asked
    const pw = await d.spotSel('#wake'), pu = await d.spotSel('#unwake'); d.detach(); await wait(2500);
    const w0 = holds(); d.tapXY(pw[0], pw[1]); await wait(1500); const w1 = holds(), n1 = logs().map(logWords).filter((l) => /^screen kept on/.test(l)).pop() || 'no note'; d.tapXY(pu[0], pu[1]); await wait(1500); const w2 = holds(), notes = logs().map(logWords).filter((l) => /^screen kept on/.test(l)), end = await E('T.wake');
    check(n1 === 'screen kept on true' && end === 'released' && notes.slice(-2).join(' ') === 'screen kept on true screen kept on false', `screen on: the app keeps it on while the page asks and lets go after (the app, meanwhile: ${n1}; the page, at the end: ${end}; the app: ${notes.slice(-2).join(', ') || 'no note'})`);
    say(`  the phone, on who keeps the screen on: before ${w0.words} (${w0.n}), while ${w1.words} (${w1.n}), after ${w2.words} (${w2.n})`);
    if (w0.words !== 'no word on who holds the screen' || w1.ours) check(!w0.ours && w1.ours && !w2.ours, `screen on: the phone names Stafly as the one keeping it on, and only meanwhile`);
    await tapSel('#buzz'); await wait(500); say('  buzz: the page got ' + (await E('T.buzz'))); });
  await step('links to other apps', async () => { await open(); for (const id of ['wa1', 'wa2', 'wa3', 'wa4', 'map', 'tel', 'ext']) { try { const n0 = await E('T.log.length'); await tapSel('#' + id); await away(9000); await wait(1800); const f = front(); shot('shell-link-' + id); again(); await wait(1800);
        let here = ''; try { here = await E('location.href.slice(0,48)+" "+(T.log.length>=' + n0 + '?"alive":"new")'); } catch (e) { here = e.message; }
        check(!f.startsWith(PKG) && here.startsWith(TEST) && /alive/.test(here), `link "${id}": opens outside the app (${f}); our page stays as it was (${here})`); } catch (e) { say(`  BAD link ${id}: ${e.message}`); again(); await wait(1500); } }
    say('  links, the app noted: ' + logs().map(logWords).filter((l) => /^(start|failed|notice)/.test(l)).slice(-6).join(' | ')); });
  await step('a card payment page', async () => { await open(); await tapSel('#layer'); await wait(500); await tapSel('#pay'); await until(function () { return /paystack/.test(location.host) && document.readyState !== 'loading'; }, 60000); await wait(3000);
    const img = shot('shell-pay', { full: true }), e = edgesNow(), taps = await ownTaps(); check(front().startsWith(PKG) && taps.some((t) => t.text === 'Close'), `payment: its page opens inside the app under the small bar (the bar says: ${taps.map((t) => t.text).filter(Boolean).join(', ')}); ${e ? e.words : ''}`);
    if (img && e) say(`  payment: top of the screen ${hex(at(img, img.width / 2, Math.max(1, e.top / 2)))}, the bar ${hex(at(img, img.width / 2, e.top + 8))}, bottom ${hex(at(img, 5, img.height - 3))}`);
    await tapOwn('Close'); await until(READY, 30000); await wait(1500); check((await E('location.href')).startsWith(TEST), `payment: "Close" goes back to our page (${await E('location.href')})`); shot('shell-pay-closed');
    key(BACK); await wait(1800); check(!front().startsWith(PKG), `payment: after that, Back leaves the app, the payment pages are not behind it (${front()})`);
    await open(); await tapSel('#pay'); await until(function () { return /paystack/.test(location.host); }, 60000); await wait(2500); key(BACK); await until(READY, 30000); check((await E('location.href')).startsWith(TEST) && front().startsWith(PKG), 'payment: Back on the payment page also goes back to our page'); });
  await step('Back', async () => { await open(); await tapSel('#layer'); await wait(400); await tapSel('#layer'); await wait(600); key(BACK); await wait(1000); key(BACK); await wait(1000); const s = await E('[T.pops||0,T.layers]');
    check(s[0] === 2 && s[1] === 0 && front().startsWith(PKG), `Back closes what the page opened, one at a time (${s.join(', ')}), and stays in the app`); key(BACK); await wait(1800); check(!front().startsWith(PKG), `Back on the first page leaves the app (${front()})`);
    again(); await wait(3000); let alive = ''; try { await attach(TEST, 25000); await until(READY, 25000); alive = await E('T.log.length+" notes, "+location.href'); } catch (e) { alive = e.message; }
    say(`  opened again after Back had left it: ${alive}; ${front()} (${SDK >= 31 ? 'since Android 12 the phone keeps an app that was left with Back' : 'before Android 12 Back closes an app, it starts afresh'})`); });
  await step('photos: the sheet', async () => { await open(); await tapSel('#l1'); await wait(1500); let taps = await ownTaps(); shot('shell-photo-sheet', { full: true });
    check(taps.some((t) => t.text === 'Take a photo') && taps.some((t) => t.text === 'Choose a photo'), `photo: the app's own sheet comes up (${taps.map((t) => t.text).filter(Boolean).join(', ') || 'nothing'}); in front: ${front()}`);
    key(BACK); await wait(1300); taps = await ownTaps(); check(!taps.some((t) => t.text === 'Choose a photo') && front().startsWith(PKG), 'photo: Back closes the sheet'); await wait(500); say('  the page: ' + (await E('T.f1'))); });
  await step('photos: choose one', async () => { await open(); await tapSel('#l1'); await wait(1500); await tapOwn('Choose a photo'); const ok = await pick(1, 'shell-photo-pick'); await wait(2500); const a = await E('T.f1'), b = await E('T.f1pic');
    check(ok && /^1 file\(s\): .* image\/\w+ \d+/.test(a || '') && /^\d+x\d+$/.test(b || ''), `photo chosen: the page gets it and can read it (${a}, ${b}; the app: ${logs().map(logWords).filter((l) => /^photo/.test(l)).join(' | ') || 'no note'})`); shot('shell-photo-got'); });
  await step('photos: choose again after saying no', async () => { await open(); await tapSel('#l1'); await wait(1500); await tapOwn('Choose a photo'); await away(); await wait(2500); say(`    the phone opened ${front()}`); await ours('what the phone opened', { back: true }); await wait(900);
    await tapSel('#l1'); await wait(1500); const taps = await ownTaps(); check(taps.some((t) => t.text === 'Choose a photo'), `photo: after leaving the chooser without a picture, the sheet opens again (the page: ${await E('T.f1')})`); key(BACK); await wait(900); });
  await step('photos: choose several', async () => { await open(); await tapSel('#l2'); await wait(1500); await tapOwn('Choose a photo'); const ok = await pick(2, 'shell-photos-pick'); await wait(2500); const a = await E('T.f2'), few = DEAF && /^1 file/.test(a || '');
    if (few) say('  (this phone\'s chooser takes no taps from a test, so only one photo could be chosen, with the keys)');
    check(ok && (few || /^[2-9] file/.test(a || '')), `several photos chosen: the page gets them (${a}, ${await E('T.f2pic')}; the app: ${logs().map(logWords).filter((l) => /^photo/.test(l)).join(' | ') || 'no note'})`); });
  await step('photos: the camera', async () => {
    if (NOSHOT()) { await open(); await tapSel('#l1'); await wait(1500); await tapOwn('Take a photo'); const r = await camera('shell-camera', { noShot: true }); await wait(1500); const a = await E('T.f1').catch((e) => e.message);
      check(r === 'left' && front().startsWith(PKG), `the phone's camera opens from "Take a photo", and after Back the app is on its page again (the page: ${a}; in front: ${front()})`); say('  so  ' + NOSHOT_WHY); return; }
    const take = async (name) => { await open(); await E(function () { window.__same = 1; return 1; }); const p0 = d.pid(); await tapSel('#l1'); await wait(1500); await tapOwn('Take a photo'); const ok = await camera(name), r = await afterCamera(p0, 'f1'); return { ok, r }; };
    let t = await take('shell-camera');
    if (t.r.alive && !t.r.a && CAMDAY1) { say('  (on its first day the phone\'s camera showed its own first pages and forgot the photo it was asked for: asked once more)'); t = await take('shell-camera-2'); }
    const ok = t.ok, r = t.r;
    if (CAMFELL && !/^1 file/.test(r.a || '')) { say(`  so  no photo came: the phone's own camera gave up ("${CAMFELL}"), which is the pretend camera of this test phone, not the app (the page: ${r.a}; the app's notes: ${r.notes})`); await overApp(); check(front().startsWith(PKG), `after the phone's camera gave up, the app is on its page again (${front()})`); }
    else if (r.alive) check(ok && /^1 file\(s\): photo-\d+\.jpg image\/jpeg \d+/.test(r.a || '') && /^\d+x\d+$/.test(r.b || ''), `photo taken: the page gets it and can read it (${r.a}, ${r.b}; the app's notes: ${r.notes})`);
    else check(front().startsWith(PKG) && (SDK < 29 || /kept in the phone's photos: true/.test(r.notes)), `photo taken while the phone had closed the app: the app is back on its page${SDK < 29 ? ' (this old Android lets no app save to the photos without asking: the photo has to be taken again)' : ', and the photo is in the phone\'s photos'} (the camera gave a photo back by itself: ${ok}; the app's notes: ${r.notes}; the page: ${r.a})`);
    shot('shell-camera-got'); say('  kept by the app: ' + shell(`run-as ${PKG} sh -c "ls -l cache/camera/"`).split('\n').slice(-2).join(' / ').replace(/\s+/g, ' ')); });
  await step('photos: a field that asks for the camera only', async () => { await open(); await E(function () { window.__same = 1; return 1; }); const p0 = d.pid(); await tapSel('#l3'); await away(12000); await wait(1500); const f = front(); say(`    the phone opened ${f}`); check(!f.startsWith(PKG), 'camera-only field: the camera opens at once');
    if (NOSHOT()) { const left = await camera('shell-camera-only', { noShot: true }); await wait(1500); check(left === 'left' && front().startsWith(PKG), `camera-only field: after Back the app is on its page again (the page: ${await E('T.f3').catch((e) => e.message)}; in front: ${front()})`); say('  so  ' + NOSHOT_WHY); return; }
    const ok = await camera('shell-camera-only'), r = await afterCamera(p0, 'f3'); say(`  the page: ${r.a}, ${r.b}; the camera gave a photo back by itself: ${ok}; the phone kept the app meanwhile: ${r.alive}; the app's notes: ${r.notes}`); });
  await step('any file', async () => { await open(); await tapSel('#l4'); await away(); await wait(2000); const f = front(); shot('shell-file'); check(!f.startsWith(PKG), `a field for any file: the phone's own files open (${f})`); const ok = await pick(1, 'shell-file-pick'); await wait(2000); say(`  the page: ${await E('T.f4')}; back in the app: ${ok}`); });
  await step('the place', async () => { soft('shell pm clear ' + PKG); await open(); soft('emu geo fix 4.5205 7.5185'); await tapSel('#geo'); await away(8000); await wait(1200); const YES = (nodes) => nodes.find((x) => /permission_allow_foreground_only_button|permission_allow_button$/.test(x.id)) || nodes.find((x) => /^(while using the app|allow only while using the app|allow)$/i.test(x.text.trim()));
    const { nodes, n: yes } = await seen(YES), f = front(); shot('shell-place-ask', { full: true });
    say(`  the phone asks (${f}): ${uiWords(nodes).filter((x) => /"/.test(x)).slice(0, 10).join(' ; ')}`); say('  the app noted: ' + (logs().map(logWords).filter((l) => /^the p/.test(l)).join(' | ') || 'nothing'));
    check(!!yes, 'place: the phone itself asks whether Stafly may know the place'); if (yes) { tapNode(yes); await wait(1500); }
    for (let i = 0; i < 12; i++) { soft('emu geo fix 4.5205 7.5185'); await wait(1500); if (/^at |^error/.test(await E('T.geo') || '')) break; }
    const g = await E('T.geo'); check(/^at /.test(g || ''), `place: after "allow" the page gets the place (${g})`); if (/^at /.test(g || '') && !/^at 7\.51/.test(g)) say('    (the test phone was told 7.5185, 4.5205; its pretend satellite gave another place, and the app hands on what the phone says)');
    await tapSel('#geo'); await wait(5000); check(front().startsWith(PKG) && /^at /.test(await E('T.geo') || ''), `place: the second time there is no question (${await E('T.geo')})`);
    placeSwitch(false); await wait(1500); await open(); await tapSel('#geo'); await wait(3000); const n2 = ui(), off = n2.find((x) => /Location is off/.test(x.text)), on = n2.find((x) => /^turn on$/i.test(x.text.trim())); shot('shell-place-off', { full: true });
    check(off && on, `place, with the phone's own switch off: the app says so (${n2.filter((x) => x.text).map((x) => x.text).slice(0, 4).join(' / ')})`); if (on) { tapNode(on); await wait(2500); say('  "Turn on" opened ' + front()); }
    placeSwitch(true); again(); await wait(1200); });
  await step('the place, refused', async () => { soft('shell pm clear ' + PKG); for (const p of ['FINE', 'COARSE']) { shell(`pm revoke ${PKG} android.permission.ACCESS_${p}_LOCATION`); if (SDK >= 30) shell(`pm clear-permission-flags ${PKG} android.permission.ACCESS_${p}_LOCATION user-set user-fixed`); }
    const rights = () => shell(`dumpsys package ${PKG} | grep -E "ACCESS_(FINE|COARSE)_LOCATION"`).split('\n').map((x) => x.trim()).filter((x) => /granted/.test(x)).join(' ; ').slice(0, 320) || 'nothing written down', noted = () => logs().map(logWords).filter((l) => /^the p/.test(l)).join(' | ') || 'nothing';
    say('  the phone before: ' + rights()); await open(); await tapSel('#geo'); await away(8000); await wait(1200); const { nodes, n: no } = await seen((nodes) => nodes.find((x) => /permission_deny_button$/.test(x.id)) || nodes.find((x) => /^(don.t allow|deny)$/i.test(x.text.trim())));
    if (!no) { say(`  the app noted: ${noted()}; the phone after: ${rights()}; the page: ${await E('T.geo')}`); throw new Error('no "do not allow" button: ' + uiWords(nodes).slice(0, 12).join(' ; ')); }
    tapNode(no); await wait(3000); const g = await E('T.geo'); check(/^error 1/.test(g || ''), `place refused: the page is told so (${g}; the app noted: ${noted()})`); });
  await step('the phone turns light or dark', async () => { if (SDK < 29) return say('  (this Android has no light and dark of its own)'); await open(); await E(function () { window.__same = 1; return 1; }); const a = (await E('T.state')).dark, was = shell('cmd uimode night');
    shell('cmd uimode night ' + (a ? 'no' : 'yes')); await wait(3000); const b = (await E('T.state')).dark, same = await E('window.__same'); shell('cmd uimode night ' + (a ? 'yes' : 'no')); await wait(2500); const c = (await E('T.state')).dark;
    const told = `the page is told when the phone turns light or dark, and is not started again (dark: ${a} -> ${b} -> ${c}; the phone said "${was}"; the app: ${logs().map(logWords).filter((l) => /^the phone is now/.test(l)).join(' | ') || 'no note'})`;
    if (WEB && WEB < 76 && same === 1) say(`  so  ${told} (a page engine this old has no light and dark for pages)`); else if (WEB && WEB < 105 && same === 1 && a === b && a === c) say(`  so  ${told} (a page engine this old does not pass it on to a page; on such a phone people only see the "update" page, never the real one)`); else check(a !== b && c === a && same === 1, told); });
  await step('the phone on its side', async () => { await open(); shell('settings put system accelerometer_rotation 0'); shell('settings put system user_rotation 1'); await wait(3000); const st = await E('T.state'); shot('shell-side'); check(st.ih > st.iw, `the app stays upright (${st.iw} x ${st.ih})`); shell('settings put system user_rotation 0'); await wait(2000); });
  await step('the phone closes the app in the background', async () => { await open(); await tapSel('#layer'); await wait(400); await tapSel('#layer'); await wait(700); key(HOME); await wait(3000); const p0 = d.pid(); let p1 = p0, asked = 0;
    while (p1 === p0 && asked < 8) { asked++; shell('am kill ' + PKG); await wait(2000); p1 = d.pid(); }      /* the phone only closes an app it has put away, and a slow phone takes its time over that */
    if (p1 === p0) { say(`  the phone would not close the app in the background (asked ${asked} times): not tried on this phone`); again(); await wait(1500); return; }
    wipe(); again(); await attach(TEST, 60000); await until(READY, 60000); await wait(1200); const h = await E('location.hash'), note = lastLog(/^opened again/);
    check(p0 && p1 !== p0 && h === '#l2' && !!note, `closed by the phone in the background (${p0} -> ${p1 || 'gone'}) and opened again: the page is where it was (${h}; the app: ${note || 'no note'})`);
    key(BACK); await wait(1500); const h2 = await E('location.hash'); check(h2 === '#l1' && front().startsWith(PKG), `and Back still goes one step back (${h2})`); });
  await step('the phone closes the app while a photo is chosen', async () => { shell('settings put global always_finish_activities 1'); try { await open(); await tapSel('#l1'); await wait(1500); await tapOwn('Choose a photo'); const ok = await pick(1, 'shell-photo-thrown'); await wait(5000);
      let st = ''; try { await attach(TEST, 30000); await until(READY, 30000); st = 'the page is there again (' + (await E('T.f1') || 'without the photo') + ')'; } catch (e) { st = e.message; } const c = crashes();
      check(ok && front().startsWith(PKG) && !c.length, `thrown out while choosing: the app comes back without falling over; ${st}`); } finally { shell('settings put global always_finish_activities 0'); } });
  await step('a page that does not come', async () => { await open({ url: 'http://localhost:8000/ci/late.html' }, { blind: true }); await wait(3500); const taps = await ownTaps(); shot('broken', { full: true });
    check(taps.some((t) => t.text === 'Try again') && /broken/.test(lastLog(/^notice/)), `a page that fails: the app says so (its notes, in order: ${logs().map(logWords).filter((l) => /^(start|answer|failed|notice|shown|finished)/.test(l)).map((l) => l.replace(/http\S+/, '')).join(' | ')})`); await tapOwn('Try again'); await attach('http://localhost:8000/ci/late.html', 30000); await until(READY, 30000); check(true, '"Try again" opens it'); });
  if (!(WEB && WEB < 105)) await bootWalk();
  EXTRA = {}; }

async function offline() { say('== no internet'); if (WEB && WEB < 105) return say('  (the real page needs a newer page engine than this phone has)');
  const net = (on) => { shell('svc wifi ' + (on ? 'enable' : 'disable')); shell('svc data ' + (on ? 'enable' : 'disable')); }, notes = () => logs().map(logWords).filter((l) => /^(start|shown|failed|notice|opening)/.test(l)).map((l) => l.replace(/https?:\S+/, 'the page').slice(0, 44)).join(' | ');
  await step('opened without internet, never opened before', async () => { net(false); await wait(5000); await open({}, { blind: true, clear: true }); await wait(7000); shot('offline', { full: true }); const taps = await ownTaps();
    check(taps.some((t) => t.text === 'Try again') && /offline/.test(lastLog(/^notice/)), `no internet: the app says so on its own page (${lastLog(/^notice/) || 'no notice'}; ${lastLog(/^failed/) || 'nothing failed'}; its notes: ${notes()})`);
    const said = () => logs().map(logWords).filter((l) => /^notice offline/.test(l)).length, n0 = said(); await tapOwn('Try again'); await wait(4000); const n1 = said(), t2 = await ownTaps();
    check(n1 > n0 && t2.some((t) => t.text === 'Try again'), `no internet: "Try again" tries, and says it again (said ${n0} time(s) before, ${n1} after)`); shot('offline-again');
    net(true); let ok = false; const t0 = Date.now(); while (!ok && Date.now() - t0 < 90000) { await wait(1500); const L = logs().map(logWords), n = L.map((l) => /^notice/.test(l)).lastIndexOf(true); ok = L.slice(n + 1).some((l) => /^shown https/.test(l)); }
    check(ok, `no internet: when it is back the page opens by itself (after ${Math.round((Date.now() - t0) / 1000)} s)`); if (ok) { await attach(REAL, 60000); await until(realReady, 120000); await wait(1500); } shot('offline-back'); });
  net(true);
  await step('opened without internet, opened before', async () => { await wait(8000); net(false); await wait(5000); await open({}, { blind: true }); await wait(14000); shot('offline-saved', { full: true }); const n = lastLog(/^notice/);
    say(`  without internet, on a phone that had the page open before: ${n ? 'the app says "' + n + '"' : 'the page opens from what the phone has saved of it'}; in front: ${front()}; the app's notes: ${notes()}`);
    if (!n) { try { await attach(REAL, 20000); say(`  the page: opening screen ${await E(function () { return document.getElementById('boot') ? 'still there' : 'gone'; })}, ${await E(function () { var e = document.querySelector('#mTabs .m-tab.on'); return e ? 'on "' + e.getAttribute('data-mtab') + '"' : 'no menu yet'; })}`); } catch (e) { say('  the page: ' + e.message); } } });
  net(true); await wait(4000); }

/* the app file as people get it: not a test build, so it says nothing and cannot be asked; only taps, pictures and what the phone itself reads on the screen */
async function release() { say('== the app file as people get it'); APK = 'apk/app-release-test.apk'; const P = POSOF.real || {};
  const read = () => ui().filter((x) => x.pkg === PKG), named = (n, re) => n.filter((x) => re.test((x.text || x.desc || '').trim())).sort((a, b) => b.b[1] - a.b[1])[0];   /* of several, the lowest on the screen: the menu at the bottom */
  await step('opening', async () => { soft('uninstall ' + PKG); say('  put on the phone: ' + soft('install ' + APK).split('\n').pop()); key(HOME); await wait(800); const f = D.film ? film('release-open', 32) : null; if (f) await wait(2000); const r = shell(`am start -W -n ${ACT}`), t0 = Date.now(); say('  started: ' + (r.match(/TotalTime: \d+/) || [r.split('\n').pop()])[0]);
    if (WEB && WEB < 105) { await wait(3000); const n = ui(); shot('release-update', { full: true }); check(n.some((x) => /^Update/.test(x.text)), `old page engine: the "update" page (${n.filter((x) => x.text).map((x) => x.text).join(' / ')})`); if (f) await f.done(); return; }
    let n = [], look = null; while (Date.now() - t0 < 45000 && !look) { await wait(3000); n = read(); look = named(n, /^Look around$/i); }
    if (f) await f.done(); const first = (await settled(null, { first: 300 })).img; if (first) keep(first, 'release-welcome', { full: true });
    check(front().startsWith(PKG), `in front: ${front()}`); if (first) say(`  top of the screen ${hex(at(first, first.width / 2, 8))}, bottom ${hex(at(first, 5, first.height - 3))}`);
    say(`  the phone itself reads on the screen: ${n.filter((x) => x.text || x.desc).map((x) => (x.text || x.desc).slice(0, 30)).slice(0, 12).join(' / ') || 'nothing'}`);
    if (look) { tapNode(look); say('  "Look around" found on the screen and tapped'); } else if (P.look) { tapXY(P.look[0], P.look[1]); say('  "Look around" tapped where the test build had it'); } else say('  no "Look around" to tap');
    const s = await settled(first, { change: true, first: 1500 }); if (s.img) keep(s.img, 'release-explore', { full: true });
    check(s.changed >= 0.02, `a first start shows the welcome page, and "Look around" goes on to the map (${Math.round(s.changed * 100)} % of the screen changed)`);
    for (const [t, word] of [['places', /^Places$/i], ['you', /^You$/i]]) { let before = null; try { before = grab(); } catch (_) {} const node = named(read(), word);
      if (node) tapNode(node); else if (P[t]) tapXY(P[t][0], P[t][1]); else { say(`  no "${t}" to tap`); continue; }
      const s2 = await settled(before, { change: true, first: 900 }); if (s2.img) keep(s2.img, 'release-' + t); check(s2.changed >= 0.02, `a tap on "${t}" (${node ? 'found on the screen' : 'where the test build had it'}) opens it (${Math.round(s2.changed * 100)} % of the screen changed)`); }
    const sign = named(read(), P.signWord ? new RegExp('^' + P.signWord.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$', 'i') : /^(Join Stafly|Sign in|Log in)$/i);
    if (sign || P.sign) { if (sign) tapNode(sign); else tapXY(P.sign[0], P.sign[1]); await wait(4000); shot('release-join'); if (!keysShown() && P.field) { tapXY(P.field[0], P.field[1]); await wait(3800); }
      shot('release-join-keys', { full: true }); check(keysShown(), `the keyboard comes up on the joining card (the card opened by ${sign ? '"' + (sign.text || sign.desc) + '" on the screen' : 'a tap where the test build had its button'})`); key(BACK); await wait(1800); key(BACK); await wait(1800); }
    check(front().startsWith(PKG), `still in the app after the card is closed (${front()})`); shot('release-after'); const c = crashes(); check(!c.length, 'nothing fell over' + (c.length ? ': ' + c.join(' | ') : '')); }); }

/* a walk that hangs somewhere must still hand in what it has found: after 55 minutes it stops by itself */
const LIMIT = 55; setTimeout(() => { say(`BAD: the walk ran out of time after ${LIMIT} min, in the step "${NOW}"; in front: ${(() => { try { return front(); } catch (_) { return '?'; } })()}`); try { shot('out-of-time'); } catch (_) {} bye(0); }, LIMIT * 60000);
(async () => { const t0 = Date.now(); about(); prepare(); about(); say('  ' + d.host());
  for (const w of WALKS) { const w0 = Date.now(); if (d.gone()) await revive(''); try { if (w === 'first') await first(); else if (w === 'icon') await icon(); else if (w === 'shell') await shellWalk(); else if (w === 'sizes') await sizes(); else if (w === 'offline') await offline(); else if (w === 'release') await release(); } catch (e) { say(`BAD the part "${w}" stopped: ${e.message}`); }
    const c = crashes(); if (c.length) { say('  the app fell over somewhere in this part: ' + c.join(' | ')); soft('logcat -c'); }
    say(`  (the part "${w}" took ${Math.round((Date.now() - w0) / 1000)} s; ${d.host()})`); }
  say(`done in ${Math.round((Date.now() - t0) / 60000)} min${FELL ? '; the test phone itself fell over ' + FELL + ' time(s) and was started again' : ''}`); bye(0); })().catch((e) => { say('BAD everything stopped: ' + e.message); bye(0); });
