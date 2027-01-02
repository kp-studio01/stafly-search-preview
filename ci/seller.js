/* The seller pages written for the phone itself (step 2), on one Android: put the file on, open it, go through
   signing in (against ci/mock.js, a stand-in for the server), the four pages in the phone's light and dark look
   and on narrow screens, the switches, signing out; a picture of each.
   usage: node ci/seller.js <name> */
const d = require('./dev.js');
const { say, wait, shell, soft, grab, keep, settled, ui, tapXY, at, keysShown } = d;
/* a step that fails leaves a picture of the screen as it is then, and says how often the phone could not give its tree */
let bads = 0, told = 0;
const check = (ok, words) => { const r = d.check(ok, words); if (!ok) { try { keep(grab(), 'bad-' + (++bads)); say(`      picture bad-${bads}; the phone would not give its tree ${d.READS.length} times so far${d.READS.length > told ? ': ' + d.READS.slice(told).slice(-3).join(' | ') : ''}`); told = d.READS.length; } catch (_) {} } return r; };
const PKG = 'com.stafly.app.next', ACT = PKG + '/com.stafly.stafly.MainActivity';
const TABS = ['Today', 'Orders', 'Chats', 'Shop'];
const purple = (c) => c[2] > 170 && c[0] > 60 && c[0] < 130 && c[1] > 25 && c[1] < 90;
/* where the purple pill of the menu stands: looked for in the lower third of the picture */
function pill(img) { const from = Math.round(img.height * 0.74), rows = [];
  for (let y = img.height - 1; y >= from; y -= 2) { let n = 0; for (let x = 0; x < img.width; x += 2) if (purple(at(img, x, y))) n++; rows.push([y, n]); }
  /* wide enough for the pill: a switch of a list that shows under or over the bar is purple too, but half as wide */
  const wide = Math.max(10, img.width * 0.085); let i = rows.findIndex((r) => r[1] > wide); if (i < 0) return null; let j = i; while (j + 1 < rows.length && rows[j + 1][1] > wide) j++;
  const y1 = rows[i][0], y0 = rows[j][0]; let x0 = 1e9, x1 = -1;
  for (let y = y0; y <= y1; y += 2) for (let x = 0; x < img.width; x += 2) if (purple(at(img, x, y))) { if (x < x0) x0 = x; if (x > x1) x1 = x; }
  return y1 - y0 > 20 ? { x0, x1, y0, y1, mid: (x0 + x1) / 2, row: (y0 + y1) / 2 } : null; }
/* the purple ring round the code box that has the cursor: its box in the picture */
function ring(img) { let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1, n = 0; for (let y = 0; y < img.height; y += 2) for (let x = 0; x < img.width * 0.25; x += 2) { const c = at(img, x, y); if (Math.abs(c[0] - 91) < 14 && Math.abs(c[1] - 47) < 14 && Math.abs(c[2] - 212) < 14) { n++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } } return n > 40 && x1 - x0 < img.width * 0.2 ? [x0, y0, x1, y1] : null; }
const inFront = () => shell('dumpsys activity activities | grep -E "ResumedActivity[=:]|mFocusedActivity[=:]"').includes(PKG);
async function open(want) { soft(`shell am start -n ${ACT}`); for (let i = 0; i < 40; i++) { await wait(1000); if (i % 5 === 4) { const w = ui().find((x) => x.pkg === 'android' && x.text === 'Wait'); if (w) { say('  (the test phone says one of its own apps is not answering: Wait)'); tapXY((w.b[0] + w.b[2]) / 2, (w.b[1] + w.b[3]) / 2); } } if (inFront()) { const img = grab(); if (want === 'hello' ? !!node('Join Stafly') : want === 'card' ? !!node('Continue') : !!pill(img)) return true; } } return false; }
const node = (re) => ui().find((x) => x.pkg === PKG && (typeof re === 'string' ? x.desc === re || x.desc.startsWith(re + '\n') : re.test(x.desc)));
/* the menu button at the foot: the lowest thing called "Menu" (the Shop page has a heading "Menu" too) */
const menuBtn = () => ui().filter((x) => x.pkg === PKG && x.desc === 'Menu').sort((p, q) => q.b[1] - p.b[1])[0];
/* (a thing the phone did not name cannot be tapped: said, and the walk goes on) */
const tapN = (n) => { if (!n || !n.b) { say('  (nothing to tap there: the phone did not name it)'); return; } tapXY((n.b[0] + n.b[2]) / 2, (n.b[1] + n.b[3]) / 2); };
/* how much memory the app holds, and how much the whole phone has left, noted along the way */
const emuPid = () => { try { return require('child_process').execSync("pgrep -f 'qemu-system' | head -1", { encoding: 'utf8' }).trim(); } catch (_) { return ''; } };
const emu = () => { try { const fs = require('fs'), pid = emuPid(); if (!pid) return 'its program on the machine is not running'; const fds = fs.readdirSync('/proc/' + pid + '/fd'), lim = /Max open files\s+(\d+)/.exec(fs.readFileSync('/proc/' + pid + '/limits', 'utf8')), st = fs.readFileSync('/proc/' + pid + '/status', 'utf8'), kinds = {}; for (const f of fds) { let k = '?'; try { k = fs.readlinkSync('/proc/' + pid + '/fd/' + f).replace(/[:\[].*$/, '').replace(/^\/.*\//, '/…/').slice(0, 24); } catch (_) {} kinds[k] = (kinds[k] || 0) + 1; }
    return `its program on the machine holds ${fds.length} open files of ${lim ? lim[1] : '?'} allowed (${Object.entries(kinds).sort((p, q) => q[1] - p[1]).slice(0, 4).map(([k, v]) => v + ' ' + k).join(', ')}), ${(/Threads:\s+(\d+)/.exec(st) || [])[1]} threads, ${Math.round(+(/VmRSS:\s+(\d+)/.exec(st) || [0, 0])[1] / 1024)} MB`; } catch (e) { return 'its program on the machine: not read (' + String(e.message).slice(0, 70) + ')'; } };
/* the app counts its own late pictures per place and writes the count into the phone's log (a test build does): gathered here, the newest line of a place counts */
const FR = new Map();
const frames = (end) => { try { for (const l of soft('logcat -d -v raw -s flutter:I').split('\n')) { const i = l.indexOf('frames|'); if (i < 0) continue; const p = l.slice(i + 7).trim().split('|'); if (p.length >= 8) FR.set(p[0], p); } } catch (_) {}
  if (!end) return; const rows = [...FR.values()].sort((x, y) => (Number(y[2]) + Number(y[3])) / Math.max(1, Number(y[1])) - (Number(x[2]) + Number(x[3])) / Math.max(1, Number(x[1])));
  const out = ['place | pictures | late building | late painting | building usual/worst ms | painting usual/worst ms | seconds there | screen a second | pictures a second while it moves', ...rows.map((p) => p.join(' | '))];
  try { require('fs').writeFileSync(d.OUT + '/frames.txt', out.join('\n') + '\n'); } catch (_) {} say('  the app\'s own count of its pictures, ' + rows.length + ' places (frames.txt); the eight with the most late ones:'); out.slice(0, 9).forEach((l) => say('    ' + l)); };
/* a page that stands still must cost nothing: how many pictures of the app the phone shows in three seconds with nothing touched (the map used to go on under every other page) */
const still = async (at) => { try {
  const names = soft('shell dumpsys SurfaceFlinger --list').split('\n').map((x) => x.trim()).filter((x) => /com\.stafly/.test(x)).map((x) => { const m = /name=([^,}]+(?:\([^)]*\))?#?\d*)/.exec(x) || /RequestedLayerState\{(.+?) parentId/.exec(x); return (m ? m[1] : x).trim(); });
  let best = -1, of = '';
  for (const n of [...new Set(names)].filter((x) => /SurfaceView|MainActivity/.test(x)).slice(0, 8)) { soft(`shell "dumpsys SurfaceFlinger --latency-clear '${n}'"`); }
  await wait(3000);
  for (const n of [...new Set(names)].filter((x) => /SurfaceView|MainActivity/.test(x)).slice(0, 8)) {
    const l = soft(`shell "dumpsys SurfaceFlinger --latency '${n}'"`).split('\n').slice(1).map((x) => x.trim().split(/\s+/).map(Number)).filter((x) => x.length === 3 && x[1] > 0 && x[1] < 9e18);
    if (l.length > best) { best = l.length; of = n; } }
  if (best < 0) return say('  (' + at + ': this phone does not count its pictures)');
  check(best <= 12, `${at}: with nothing touched the phone draws ${best} pictures in three seconds (${of.slice(0, 60)})`); } catch (e) { say('  the pictures at rest could not be counted: ' + String(e.message).split('\n')[0].slice(0, 120)); } };
const mem = async (at) => { frames();
 let asked = '?'; say('  at ' + at + ': ' + emu()); try { const r = await fetch('http://127.0.0.1:3120/state'); const L = ((await r.json()).asked || []).filter((x) => !x.endsWith('/state')), n = {}; for (const x of L) n[x] = (n[x] || 0) + 1; asked = L.length + ' (most: ' + Object.entries(n).sort((p, q) => q[1] - p[1]).slice(0, 3).map(([k, v]) => v + ' ' + k.replace('/api/search/', '')).join(', ') + ')'; } catch (_) {} try { const m = shell(`dumpsys meminfo ${PKG}`), g = (re) => { const x = re.exec(m); return x ? Math.round(+x[1] / 1024) : '?'; }; const free = /MemAvailable:\s+(\d+)/.exec(shell('cat /proc/meminfo'));
    say(`  memory at ${at}: app ${g(/TOTAL PSS:\s+(\d+)/)} MB (graphics ${g(/Graphics:\s+(\d+)/)}, native ${g(/Native Heap:\s+(\d+)/)}, GL ${g(/GL mtrack\s+(\d+)/)}, EGL ${g(/EGL mtrack\s+(\d+)/)}), the phone has ${free ? Math.round(+free[1] / 1024) : '?'} MB left, the machine it runs on ${Math.round(require('os').freemem() / 1048576)} of ${Math.round(require('os').totalmem() / 1048576)} MB; the server was asked ${asked} times so far`); } catch (e) { say('  memory at ' + at + ': not told (' + String(e.message).slice(0, 60) + ')'); } };
const mock = async () => { try { return await (await fetch('http://127.0.0.1:3120/state')).json(); } catch (e) { return { err: String(e.message) }; } };
const type = (t) => shell('input text ' + t);
/* typing words into the box that has the cursor. A slow test phone takes the letters one by one, long after the
   command has returned: the box is read until it stands still; if the end is missing then, only the rest is typed */
const typeAll = async (t) => { const box = () => { const e = ui().filter((x) => x.pkg === PKG && x.cls === 'EditText'); return e.length ? (e.find((x) => (x.text || '').length) || e[0]).text || '' : null; };
  type(t);
  for (let i = 0; i < 4; i++) { let was = '', now = ''; for (let k = 0; k < 8; k++) { await wait(1000); now = box(); if (now === null || now.includes(t)) return i; if (k && now === was) break; was = now; }
    say(`  (typed "${t}", the box stands still at "${now.slice(0, 40)}")`);
    if (now.length && t.startsWith(now)) type(t.slice(now.length)); else { shell('input keyevent 123'); shell('input keyevent ' + Array(40).fill(67).join(' ')); await wait(600); type(t); } }
  return 4; };
/* a thing on the page by its name, looked for a few times (the phone does not always give its tree at once) */
const seek = async (re, n = 4) => { for (let i = 0; i < n; i++) { const x = node(re); if (x) return x; await wait(1500); } return node(re); };
/* typed, and waited until the last word has arrived in the box: a slow phone takes the letters one by one, and a tap on Send before the last of them sends half a line */
const typed = async (t) => { type(t); const last = t.split('%s').pop(); for (let i = 0; i < 6; i++) { await wait(1200); if (ui().some((x) => x.pkg === PKG && x.cls === 'EditText' && x.text.includes(last))) return true; } return false; };
const wipe = (n) => shell('input keyevent ' + Array(n).fill(67).join(' '));
/* a tap on one of the menu's pages: by its name where the phone can read the names, else by its place in the bar */
async function go(i, before) { const img = before || grab(), p = pill(img); if (!p) return null;
  const n = ui().find((x) => x.pkg === PKG && (x.desc === TABS[i] || x.desc.startsWith(TABS[i] + '\n')));
  if (n) tapXY((n.b[0] + n.b[2]) / 2, (n.b[1] + n.b[3]) / 2);
  else { const W = img.width, u = W / 412, left = 14 * u, wide = W - 28 * u; tapXY(left + wide * [0.085, 0.27, 0.43, 0.62][i], p.row); }
  const s = await settled(img, { change: true, by: 0.004, ms: 9000 }); return { by: n ? 'name' : 'place', img: s.img, ms: s.ms }; }
async function pages(tag) { let last = grab(); const first = pill(last);
  check(!!first, `${tag}: the app shows its menu with the purple pill` + (first ? ` (dots ${first.x0}..${first.x1}, rows ${first.y0}..${first.y1} of ${last.height})` : ''));
  if (!first) { keep(last, `${tag}-nothing`); return; }
  for (const i of [1, 2, 3, 0]) { const r = await go(i, last); if (!r || !r.img) { check(false, `${tag}: a tap on ${TABS[i]}`); continue; }
    const p = pill(r.img), was = pill(last); check(!!p && !!was && Math.abs(p.mid - was.mid) > 20, `${tag}: a tap on ${TABS[i]} opens it (found by ${r.by}; the pill went from ${was ? Math.round(was.mid) : '?'} to ${p ? Math.round(p.mid) : '?'}; still after ${r.ms} ms)`);
    keep(r.img, `${tag}-${TABS[i].toLowerCase()}`, { full: true }); last = r.img; } }
(async () => {
  const server = require('child_process').spawn(process.execPath, ['ci/mock.js'], { stdio: 'ignore' }); await wait(800);
  const sdk = +shell('getprop ro.build.version.sdk'), abi = shell('getprop ro.product.cpu.abi');
  /* Chrome without its welcome page (a phone in use has that behind it), set before the app runs: naming the app to debug stops Chrome, and up to Android 9 Chrome draws the web pages inside every app, so that stopped the app too (it looked like a fall on 2 Jan) */
  soft('shell "echo chrome --disable-fre --no-first-run --no-default-browser-check > /data/local/tmp/chrome-command-line"'); soft('shell am set-debug-app --persistent com.android.chrome'); soft('shell am force-stop com.android.chrome');
  say(`Android ${shell('getprop ro.build.version.release')} (API ${sdk}), ${abi}, screen ${shell('wm size').replace(/\s+/g, ' ')}, ${shell('wm density').replace(/\s+/g, ' ')}; stand-in server: ${JSON.stringify(await mock()).slice(0, 80)}`);
  const put = soft('install -r apk/seller-test.apk'); say('seller pages put on the phone: ' + put.split('\n').pop()); check(/Success/.test(put), 'the app file goes on this Android');
  const t0 = Date.now(), up = await open('hello'); check(up, `the app opens on the buying side with the hello card (${Math.round((Date.now() - t0) / 1000)} s)`);
  if (!up) { try { keep(grab(), 'not-open', { full: true }); } catch (_) {} say('  the phone reads: ' + ui().filter((x) => x.pkg === PKG).map((x) => x.cls + ' ' + x.desc.replace(/\n/g, ' / ')).join(' | ').slice(0, 600)); say(shell('logcat -d -t 60 *:E').slice(-2500)); return; }
  await settled(null, { ms: 7000 }); let img = grab(); keep(img, 'hello', { full: true });
  /* (a test phone's own home screen can hang while the phone is busy starting: its box lies over the app until it is answered. It is closed for good, so that it does not come again in the middle of the walk) */
  for (let i = 0; i < 8; i++) { const all = ui(), w = all.find((x) => x.pkg === 'android' && x.text === 'Close app') || all.find((x) => x.pkg === 'android' && x.text === 'Wait'); if (w) { say('  (the test phone says one of its own apps is not answering: ' + w.text + ')'); tapN(w); await wait(3000); continue; } if (node('Look around')) break; await wait(2000); if (!inFront()) await open('hello'); }
  check(!!node(/Find what you need/) && !!node('Look around'), 'the hello card: "Find what you need around OAU", Join Stafly, Look around');
  /* Join Stafly: the card to sign in or sign up, over the street */
  tapN(node('Join Stafly')); await wait(2500); await settled(null, { ms: 7000 }); img = grab(); keep(img, 'card', { full: true });
  check(!!node(/Sign in or sign up/) && !!node('Continue'), 'Join Stafly opens the card "Sign in or sign up"');
  let keys = await keysShown(); if (!keys) { const e = ui().find((x) => x.pkg === PKG && x.cls === 'EditText'); if (e) { tapN(e); await wait(1800); keys = await keysShown(); } }
  check(!!keys, 'the keyboard is there for the email, the card stands above it' + (keys ? '' : ' (no keyboard seen)'));
  { const c = node('Continue'); if (c) say(`  Continue stands at rows ${c.b[1]}..${c.b[3]} of ${img.height}`); }
  await typeAll('tee@example.com'); keep(grab(), 'card-typed', { full: true }); shell('input keyevent 66'); await wait(2500); await settled(null, { ms: 6000 });
  check((await mock()).asked.includes('POST /api/search/email/start'), 'Continue asks the server');
  check(!!node('Check your email'), 'the right email: "Check your email"'); keep(grab(), 'code', { full: true });
  /* as a person does it: out to the email app for the code and back, and the keyboard put away and a tap on the boxes */
  { /* (when does the phone's own picture of the keyboard appear, and does it go? looked for at each step) */
    const snap = (when) => { const l = String(soft('shell "dumpsys SurfaceFlinger --list | grep -iE \\"IME-s(naps|creens)hot\\" | head -3"') || '').replace(/\s+/g, ' ').trim(); return when + ': ' + (l ? 'PICTURE ' + l.slice(0, 60) : 'none') + (/mInputShown=true/.test(shell('dumpsys input_method | grep mInputShown')) ? ' (keyboard shown)' : ' (no keyboard)'); };
    const seen = [snap('before leaving')];
    shell('input keyevent 3'); await wait(700); seen.push(snap('0.7 s after Home')); await wait(1800); seen.push(snap('2.5 s after Home')); soft(`shell am start -n ${ACT}`); await wait(900); seen.push(snap('0.9 s after coming back')); await wait(2600); seen.push(snap('3.5 s after coming back'));
    check(inFront() && !!(await keysShown()), 'code: back from another app, the keyboard is there again'); keep(grab(), 'code-back', { full: true });
    if (await keysShown()) { shell('input keyevent 4'); await wait(1800); seen.push(snap('1.8 s after Back')); } say('  the phone\'s own keyboard picture: ' + seen.join(' | '));
    const gone = !(await keysShown()); const b = node('Check your email');
    if (inFront() && b) { const g2 = grab(); const r0 = ring(g2); say(`  the box with the cursor (its purple ring) is seen at ${r0 ? r0.join(',') : 'nowhere'}`); if (!r0) say('  what the phone says about its keyboard: ' + String(soft('shell "dumpsys window | grep -iE \\"imeInputTarget|mInputMethodWindow|InputMethod.*isVisible|ime.*visible\\" | head -6"') || '').replace(/\s+/g, ' ').slice(0, 500)); if (!r0) { /* a keyboard that is drawn though the phone says it is gone: what the phone knows, and is the drawn one alive? */
        const few = (c, n) => String(soft('shell "' + c + '"') || '').replace(/\s+/g, ' ').slice(0, n);
        say('  input method: ' + few('dumpsys input_method | grep -E \\"mInputShown|mShowRequested|mImeWindowVis|mCurFocusedWindow=|mLastImeTargetWindow\\" | head -8', 500));
        say('  layers: ' + few('dumpsys SurfaceFlinger --list | grep -iE \\"InputMethod|ime\\" | head -10', 700));
        say('  the phone\'s words: ' + few('logcat -d -t 600 | grep -iE \\"ImeTracker|InsetsController|ImeInsets|InputMethodManager\\" | tail -22', 2600));
        keep(g2, 'ghost-1', { full: true }); }
      /* (under a dead picture of the keyboard the ring cannot be seen: the box is found by the phone's own tree then) */
      const boxAt = () => { const e = ui().find((x) => x.pkg === PKG && x.cls === 'EditText'); return e && e.b ? [(e.b[0] + e.b[2]) / 2, (e.b[1] + e.b[3]) / 2] : null; };
      if (r0) tapXY((r0[0] + r0[2]) / 2 + 150, (r0[1] + r0[3]) / 2); else { const c = boxAt(); if (c) { say('  (tapped the box by the tree at ' + c.map(Math.round).join(',') + ')'); tapXY(c[0], c[1]); } } await wait(2500); check(!!(await keysShown()), `code: the keyboard put away (${gone ? 'gone' : 'it stayed'}), a tap on the boxes brings it`); keep(grab(), 'code-tapped', { full: true });
      for (let k = 2; k <= 3; k++) { if (await keysShown()) { shell('input keyevent 4'); await wait(1800); } const away = !(await keysShown()); { const r = ring(grab()); if (r) tapXY((r[0] + r[2]) / 2 + 150, (r[1] + r[3]) / 2); else { say('  no ring seen'); const c = boxAt(); if (c) tapXY(c[0], c[1]); } } await wait(2500); check(away && !!(await keysShown()), `code: put away once more (${away ? 'gone' : 'it stayed'}) and tapped, time ${k}: the keyboard comes`); } }
    else check(false, 'code: the card was not there after the keyboard was put away (in front: ' + inFront() + ')'); }
  type('111111'); await wait(2500); await settled(null, { ms: 5000 }); keep(grab(), 'code-wrong', { full: true }); check(!!node(/isn't right/), 'a wrong code: ' + ((node(/isn't right/) || {}).desc || 'no words found'));
  if (!inFront()) say('  THE APP IS NOT IN FRONT after the wrong code. What the phone knows: ' + JSON.stringify(d.fate()).slice(0, 900) + ' | falls: ' + JSON.stringify(d.crashes()).slice(0, 900) + ' | in front: ' + String(shell('dumpsys activity activities | grep -E "ResumedActivity[=:]"')).replace(/\s+/g, ' ').slice(0, 200));
  type('123456'); let inn = false, twice = '';
  for (let t = 0; t < 2 && !inn; t++) { for (let i = 0; i < 30 && !inn; i++) { await wait(1000); if (i === 1) keep(grab(), 'welcome', { full: true }); inn = !!pill(grab()) && !node('Check your email') && !node(/Welcome back/) && !!node('Today'); }
    /* the test phone's own network can drop one call: the app then says so and empties the boxes; a person types the code again */
    if (!inn && t === 0 && node(/No connection/)) { twice = ' (the first time the app said "No connection. Try again."; the code was typed once more)'; keep(grab(), 'no-connection', { full: true }); type('123456'); } else break; }
  check(inn && (await mock()).in, 'the right code: signed in, the shop\'s pages open' + twice); if (!inn) { keep(grab(), 'not-in', { full: true }); return; }
  await settled(null, { ms: 6000 }); keep(grab(), 'first', { full: true });
  /* WALK=buy: the quick walk, from signing in straight to the buying side */
  /* buy-live: straight to Live, nothing else first.   buy-wait: the map and Places, then two and a half minutes on Places, never Live */
  const WALK = process.env.WALK || 'all', START = WALK === 'start', QUICK = WALK.startsWith('buy') || START;   /* start: only the new start: signing in, signing out, a guest, a member, Sell on Stafly */
  /* WALK=dash: only "Full dashboard" in Settings: what the phone opens, when, and what Back does */
  if (WALK === 'dash') { const top = () => soft('shell dumpsys activity activities').split('\n').filter((x) => /ResumedActivity[=:]/.test(x)).map((x) => x.trim().slice(0, 130))[0] || '?';
    /* (a new phone's Chrome first shows its own welcome page; a phone in use has that behind it) */
     
    say('  browsers on this phone: ' + soft('shell "pm list packages | grep -iE \\"chrome|browser|webview\\""').trim().replace(/\s+/g, ' '));
    for (let round = 1; round <= 2; round++) { const m = menuBtn(); if (m) { tapN(m); await wait(2000); } const r = await seek('Settings'); if (r) { tapN(r); await wait(2500); } const f = await seek('Full dashboard'); check(!!f, 'dash ' + round + ': Settings is open'); if (!f) return;
      soft('logcat -c'); tapN(f); let seen = false; for (let i = 1; i <= 10; i++) { await wait(3000); const t = top(), n = (await mock()).dash; say(`  ${i * 3} s: ${t} | asked ${n}`); keep(grab(), `dash-${round}-${i}`, { full: i > 8 }); if (!/MainActivity/.test(t)) seen = true; if (seen && n >= round && i > 3) break; }
      check(seen && (await mock()).dash >= round, 'dash ' + round + ': "Full dashboard" opens a page over the app');
      say(soft('logcat -d -v time').split('\n').filter((l) => /START u0|url_launcher|UrlLauncher|CustomTab|AndroidRuntime|FATAL|ANR in|flutter |ActivityTaskManager|ActivityManager|finishing|has died/i.test(l)).slice(0, 60).map((l) => "    " + l.trim().slice(0, 300)).join('\n'));
      shell('input keyevent 4'); await wait(3000); keep(grab(), `dash-${round}-back`, { full: true }); check(inFront() && !!(await seek('Full dashboard')), 'dash ' + round + ": the phone's Back is Settings again"); if (!inFront()) await open(); if (node('Full dashboard')) { shell('input keyevent 4'); await wait(2000); } }
    return; }
  if (process.env.FILES) { const pid = emuPid(); let r = ''; try { r = require('child_process').execSync(`sudo prlimit --pid ${pid} --nofile=1048576:1048576 2>&1; sudo prlimit --pid ${pid} --nofile 2>&1 | tail -1`, { encoding: 'utf8' }).trim(); } catch (e) { r = 'ERR ' + String(e.message).slice(0, 120); } say('the test phone\'s program may now hold more open files: ' + r.replace(/\s+/g, ' ')); }
  if (!QUICK) {
  await mem('the first page'); await pages('as-it-comes'); await mem('the four pages');
  /* the Shop page: the Open switch tells the server, the page moves under a finger */
  { const r = await go(3); if (r && r.img) { const W = r.img.width, before = r.img;
      say('  the phone reads: ' + ui().filter((x) => x.pkg === PKG && x.desc).map((x) => x.desc.replace(/\n/g, ' / ')).slice(0, 14).join(' | '));
      const sw = node(/^(Open|Closed)/); if (sw) { tapN(sw); await wait(2500); const st = await mock(); check(st.open === false, `shop: a tap on "Open" closes the shop on the server (${JSON.stringify(st.open)})`); keep(grab(), 'shop-closed', { full: true });
        const sw2 = node(/^(Open|Closed)/); if (sw2) { tapN(sw2);
          /* bits of paper fly up when the shop opens: pictures at once, the most colourful one is kept */
          let best = null, most = -1; for (let i = 0; i < 4; i++) { let g; try { g = grab(); } catch (_) { break; } let n = 0; for (let y = 0; y < g.height * .6; y += 3) for (let x = 0; x < g.width; x += 3) { const c = at(g, x, y); if (d.near(c, [245, 176, 0]) || d.near(c, [255, 209, 92])) n++; } if (n > most) { most = n; best = g; } }
          if (best) { keep(best, 'open-confetti', { full: true }); say(`  the shop opens: ${most} gold dots in the best of the pictures`); } }
        await wait(2500); check((await mock()).open === true, 'shop: and a second tap opens it again'); } else check(false, 'shop: the Open switch was not found');
      const b2 = grab(); shell(`input swipe ${Math.round(W / 2)} ${Math.round(before.height * 0.6)} ${Math.round(W / 2)} ${Math.round(before.height * 0.3)} 400`); const s = await settled(b2, { change: true, by: 0.004, ms: 8000 });
      check(s.changed > 0.004, `shop: the page moves under a finger (${(s.changed * 100).toFixed(1)} % of the screen changed)`); keep(s.img, 'shop-moved', { full: true }); } }
  /* the pages behind the buttons: an item added, the settings, hours kept, the phone's Back */
  { await go(0); await wait(1200); const hide = async () => { if (await keysShown()) { shell('input keyevent 4'); await wait(1500); } };
    const add = node('Add item'); if (add) { tapN(add); await wait(2500); await settled(null, { ms: 5000 }); check(!!node('Add an item'), 'Today: "Add item" opens the page to add one'); keep(grab(), 'item-new', { full: true });
      const g0 = grab(), k = g0.width / 412, under = (n) => tapXY(g0.width / 2, n.b[3] + 40 * k); const nm = node('Name'); check(!!nm, 'add item: the Name box is there'); if (nm) { const fx = Math.round(g0.width / 2), fy = Math.round(nm.b[3] + 40 * k); shell(`input swipe ${fx} ${fy} ${fx} ${fy - Math.round(120 * k)} 350`); await wait(1800); check(!(await keysShown()), 'add item: moving the page with a finger on the Name box brings no keyboard'); shell(`input swipe ${fx} ${fy} ${fx} ${fy + Math.round(200 * k)} 350`); await wait(1500); under(nm); await wait(1800); check(!!(await keysShown()), 'add item: a tap on Name brings the keyboard'); await typed('Puffpuff'); await wait(900); await hide(); }
      const pr = node('Price'); if (pr) { under(pr); await wait(1800); type('500'); await wait(900); await hide(); } keep(grab(), 'item-filled', { full: true });
      const ok = node('Add to menu'); if (ok) { tapN(ok); await wait(4000); } const st = await mock(); check((st.more || []).some((x) => x[1] === 'Puffpuff' && x[2] === 500), 'add item: the server got the new item with its price (' + JSON.stringify(st.more) + ')');
      await settled(null, { ms: 5000 }); check(!node('Add an item'), 'add item: the page closes by itself when it is saved'); if (node('Add an item')) { shell('input keyevent 4'); await wait(1500); }
      await go(3); await wait(1500); const b3 = grab(); shell(`input swipe ${Math.round(b3.width / 2)} ${Math.round(b3.height * 0.7)} ${Math.round(b3.width / 2)} ${Math.round(b3.height * 0.25)} 400`); await wait(2500); check(!!node(/Puffpuff/), 'add item: the new item stands on the Shop page'); keep(grab(), 'item-on-shop', { full: true }); }
    else check(false, 'Today: the "Add item" button was not found');
    /* the Shop page with nine items: its search box brings the keyboard and finds, its filter card opens and Back closes it */
    { await go(3); await wait(1800); let f = node(/^Filter/); if (!f) { const g = grab(); shell(`input swipe ${Math.round(g.width / 2)} ${Math.round(g.height * 0.6)} ${Math.round(g.width / 2)} ${Math.round(g.height * 0.4)} 400`); await wait(2200); f = node(/^Filter/); }
      check(!!f, 'shop: with nine items the search box and the filter button are there');
      if (f) { const g = grab(), k = g.width / 412; tapXY(f.b[0] - 150 * k, (f.b[1] + f.b[3]) / 2); await wait(2800); check(await keysShown(), 'shop search: a tap on the box brings the keyboard'); type('suya'); await wait(2200);
        check(!!node(/^Suya\n/) && !node(/^Zobo\n/), 'shop search: typing "suya" leaves Suya and takes Zobo away'); keep(grab(), 'shop-search', { full: true }); wipe(4); await wait(1500); await hide(); await wait(1200);
        check(!!node(/^Moi moi\n/), 'shop search: emptied, the other items are back');
        const f2 = node(/^Filter/); if (f2) { tapN(f2); await wait(2500); check(!!node('A to Z'), 'shop: the filter card opens'); keep(grab(), 'shop-filter', { full: true }); shell('input keyevent 4'); await wait(2000); check(inFront() && !node('A to Z'), "shop: the phone's Back closes the filter card"); if (!inFront()) await open(); } } }
    /* the eye: the shop as buyers see it, inside the app, and Back is the Shop page (1 Jan 2027: it used to open the phone's browser) */
    { const eye = await seek('See as a buyer'); check(!!eye, 'shop: the eye is there'); if (eye) { const before = grab(); tapN(eye); await wait(1500); const pg = await seek('Edit shop'); const g = grab(); keep(g, 'shop-as-buyer', { full: true });
        check(inFront(), 'the eye: the app stays in front (no browser)'); if (!inFront()) await open(); check(!!pg && !node('See as a buyer'), "the eye: the shop's own page is there, as buyers see it"); check(d.differs(g, before) > 0.03, `the eye: it is seen on the screen (${(d.differs(g, before) * 100).toFixed(0)} % another picture)`);
        shell('input keyevent 4'); await wait(2200); check(inFront() && !!(await seek('See as a buyer')), "the eye: the phone's Back brings the Shop page back"); keep(grab(), 'shop-after-eye', { full: true }); if (!inFront()) await open(); } }
    await go(0); await wait(1200);
    for (const [row, want, name] of [['Settings', 'Edit shop', 'settings'], ['Teach Amara', 'Try Amara', 'amara'], ['Insights', 'Sales this week', 'insights'], ['Reviews', 'No reply', 'reviews'], ['Payments', 'Your bank', 'payments']]) {
      const m = menuBtn(); if (!m) { check(false, 'the menu button was not found for ' + row); continue; } const before = grab(); tapN(m); await wait(1800); const r = node(row); /* the first page is filmed while it comes in over the menu (it must cover the menu, and no main page may show in between) */ const fl = row === 'Settings' && r ? d.film('move-menu', 5) : null; if (fl) await wait(1500); if (r) tapN(r); await wait(2500); if (fl) await fl.done(); await settled(null, { ms: 5000 });
      for (let k = 0; k < 4 && !node(want); k++) await wait(2000);
      check(!!node(want), `menu: "${row}" opens its page`);
      /* what the phone TELLS (its tree) is not what it SHOWS: on 26 Dec every page stayed an old picture after the first card, and all of this passed. So the picture itself must be another one than before the menu was opened */
      { const g = grab(), ch = d.differs(g, before); check(ch > 0.03, `menu: "${row}" is seen on the screen (${(ch * 100).toFixed(0)} % of it is another picture than before)`); keep(g, 'page-' + name, { full: true }); }
      if (name === 'insights') { const t = node('30 days'); if (t) { tapN(t); await wait(2800); check(!!node('Sales this month'), 'insights: a tap on "30 days" shows the month'); keep(grab(), 'page-insights-30', { full: true }); const w7 = node('7 days'); if (w7) { tapN(w7); await wait(2200); } } else check(false, 'insights: "30 days" was not found'); }
      if (name === 'reviews') { const sh = node('Show on shop'); if (sh) { tapN(sh); await wait(2800); check(((await mock()).told || {}).review === 'r2 show', 'reviews: "Show on shop" reaches the server (' + JSON.stringify(((await mock()).told || {}).review || null) + ')'); keep(grab(), 'page-reviews-shown', { full: true }); } else check(false, 'reviews: "Show on shop" was not found'); }
      /* "Full dashboard" opens over the app, and Back is Settings again */
      if (name === 'settings') { const f = node('Full dashboard'); if (!f) check(false, 'settings: "Full dashboard" was not found'); else {  tapN(f); await wait(9000); keep(grab(), 'dashboard', { full: true });
          const top = soft('shell dumpsys activity activities').split('\n').filter((x) => /ResumedActivity[=:]/.test(x)).map((x) => x.trim().slice(0, 140))[0] || '?', st = await mock(); say('  over the app stands: ' + top + '; the dashboard was asked for ' + (st.dash || 0) + ' times');
          check(!/url_launcher.*Exception/.test(soft('logcat -d -v raw -s flutter:I')) && !node('Full dashboard'), 'settings: "Full dashboard" opens a page'); shell('input keyevent 4'); await wait(3000); keep(grab(), 'after-dashboard', { full: true }); check(inFront() && !!(await seek('Full dashboard')), "settings: the phone's Back closes it, and Settings is there again"); if (!inFront()) await open(); } }
      if (name === 'settings') { const h = node(/^Opening hours/); if (h) { tapN(h); await wait(2200); keep(grab(), 'page-hours', { full: true }); const su = node('Sunday open'); if (su) { tapN(su); await wait(3000); } const w = (await mock()).week;
          check(Array.isArray(w) && w.length === 6 && !w.some((x) => x.day === 0), 'hours: Sunday switched off reaches the server (' + JSON.stringify(w || null).slice(0, 80) + ')'); { const mo = node('Monday'); if (mo) { tapN(mo); await wait(2200); check(!!node(/^Closes /), 'hours: a tap on Monday opens the card with its times'); keep(grab(), 'page-hours-day', { full: true }); shell('input keyevent 4'); await wait(2000); check(inFront() && !!node('Monday') && !node(/^Closes /), "hours: the phone's Back closes the card and the page stays"); if (!inFront()) await open(); } else check(false, 'hours: the Monday row was not found'); } shell('input keyevent 4'); await wait(1800); check(!!node('Edit shop') && !node('Monday'), "hours: the phone's Back goes one page back, to Settings"); }
        else check(false, 'settings: "Opening hours" was not found');
        const e = node(/^Edit shop/); if (e) { tapN(e); await wait(2200); keep(grab(), 'page-details', { full: true }); const ph = node(/cover photo$/); if (ph) { tapN(ph); await wait(4000); check(!inFront() || !node(/cover photo$/), "edit shop: a tap on the cover opens the phone's own photo chooser"); keep(grab(), 'photo-chooser', { full: true }); for (let i = 0; i < 3 && !(inFront() && node(/cover photo$/)); i++) { shell('input keyevent 4'); await wait(2000); } check(inFront(), 'edit shop: back from the photo chooser, the app is still there'); } shell('input keyevent 4'); await wait(1800); } }
      if (inFront() && node(want)) { shell('input keyevent 4'); await wait(1800); } check(inFront() && !node(want), `menu: Back closes "${row}"`); await mem('after ' + row); if (!inFront()) await open(); } }
  /* what came with the main link of 26 Dec: posts, their hearts and comments, Undo, the chat about a post, the Post button.
     Each step is checked three ways where it can be: what the phone tells, what the stand-in server was told, and the picture. */
  { const until = async (f, n = 5, ms = 1500) => { for (let i = 0; i < n; i++) { const x = f(); if (x) return x; await wait(ms); } return f(); };
    const hide = async () => { if (await keysShown()) { shell('input keyevent 4'); await wait(1500); } };
    const told = async () => (await mock()).told || {};
    const box = () => ui().find((x) => x.pkg === PKG && x.cls === 'EditText');
    const under = (re, name) => { const a = node(re); return a ? ui().filter((x) => x.pkg === PKG && x.desc === name && x.b[1] >= a.b[1] - 4).sort((p, q) => p.b[1] - q.b[1])[0] : null; };
    await go(0); await wait(1500); await mem('before the new pages');
    /* Today: the question that waits, and the Live post */
    const qn = await until(() => node(/Do you deliver to Awo Hall/));
    check(!!qn, 'today: the question under the Live post waits for the seller'); check(!!node(/Shawarma is hot now/), 'today: the Live post stands under "On Live"'); check(!!node('Post'), 'today: the button "Post" is there'); keep(grab(), 'today-posts', { full: true });
    if (qn) { const before = grab(); tapN(qn); await wait(2500); const bx = await until(box);
      check(!!bx, 'today: a tap on the question opens the Comments card'); { const r = node(/Replying to/); check(!!r, 'comments: it says whom the answer is for ("Replying to")'); if (!r) say('  the phone reads: ' + ui().filter((x) => x.pkg === PKG && x.desc).map((x) => x.desc.replace(/\n/g, ' / ')).join(' | ').slice(0, 500)); } keep(grab(), 'say-open', { full: true });
      if (bx) { tapN(bx); await wait(2800); } check(!!(await keysShown()), 'comments: a tap on the box brings the keyboard'); keep(grab(), 'say-keys', { full: true });
      await typed('Yes%swe%sdo'); await wait(1500); const sd = node('Send'); check(!!sd, 'comments: Send comes once something is written'); if (sd) { tapN(sd); await wait(3000); }
      check((await told()).say === 'cmt0000003 Yes we do', 'comments: the answer reaches the server under the question (' + JSON.stringify((await told()).say || null) + ')'); await hide(); await wait(1000);
      check(!!node(/Yes we do/), 'comments: the answer stands in the card'); { const g = grab(); check(d.differs(g, before) > 0.03, `comments: the card is seen on the screen (${(d.differs(g, before) * 100).toFixed(0)} % another picture)`); keep(g, 'say', { full: true }); }
      { const h = node('Like this comment'); if (h) { tapN(h); await wait(2500); const k = (await told()).like || ''; check(/^live000001~\w+ on$/.test(k), 'comments: a heart on a comment reaches the server (' + JSON.stringify(k) + ')'); } else check(false, 'comments: no heart was found on a comment'); }
      /* the three dots open the comment's card (Copy, Delete, Block); Delete asks first, the red button deletes */
      { const m = under(/Looks good/, 'More'); const all = (w) => ui().filter((x) => x.pkg === PKG && x.desc === w).sort((p, q) => p.b[1] - q.b[1]); if (m) { tapN(m); await wait(1500); keep(grab(), 'say-card', { full: true }); check(!!node('Copy') && !!node(/^Block /), 'comments: the three dots open the card of that comment (Copy, Delete, Block)'); const d1 = all('Delete').pop(); if (d1) { tapN(d1); await wait(1500); } check(!!node(/Delete this comment\?/), 'comments: Delete asks first'); keep(grab(), 'say-delete', { full: true }); const d2 = all('Delete').pop(); if (d2) { tapN(d2); await wait(3500); }
          check((await told()).unsay === 'cmt0000002', 'comments: Delete takes "Looks good" off the server (' + JSON.stringify((await told()).unsay || null) + ')'); check(!node(/Looks good/), 'comments: and out of the card'); keep(grab(), 'say-deleted', { full: true }); }
        else check(false, 'comments: the three dots of "Looks good" were not found'); }
      shell('input keyevent 4'); await wait(2200); check(inFront() && !box(), "comments: the phone's Back closes the card"); if (!inFront()) await open();
      await wait(1500); check(!node(/Do you deliver to Awo Hall/), 'today: the answered question no longer waits'); keep(grab(), 'today-answered', { full: true }); }
    /* the page Live behind Today's row */
    { const lv = node(/Shawarma is hot now/); if (lv) { const before = grab(); tapN(lv); await wait(2800); const c = await until(() => node('Comments'));
        check(!!c && !!node('Like') && !!node('Share'), 'live: the page shows the post with heart, comment and share'); { const g = grab(); check(d.differs(g, before) > 0.03, 'live: the page is seen on the screen'); keep(g, 'live-page', { full: true }); }
        { const h = node('Like'); if (h) { tapN(h); await wait(2500); check((await told()).like === 'live000001 on', 'live: a heart on the post reaches the server (' + JSON.stringify((await told()).like || null) + ')'); keep(grab(), 'live-liked', { full: true }); tapN(h); await wait(2500); check((await told()).like === 'live000001 off', 'live: and a second tap takes it back'); } }
        shell('input keyevent 4'); await wait(2000); check(inFront() && !!node(/Shawarma is hot now/), "live: the phone's Back leads to Today"); if (!inFront()) await open(); } }
    /* Shop: Menu | Posts, a post opened big, taken down and brought back */
    await go(3); await wait(1800); { const p = await until(() => node('Posts')); check(!!p, 'shop: the switch Menu | Posts is there'); if (p) { tapN(p); await wait(2500); } }
    { const t1 = await until(() => node(/^Post 1: New: chilli chicken/)); check(!!t1 && !!node(/^Post 2: Chips and chicken/), 'shop: Posts shows the two posts'); keep(grab(), 'shop-posts', { full: true });
      if (t1) { const before = grab(); tapN(t1); await wait(2800); const td = await until(() => node('Take down')); check(!!td && !!node('Comments'), 'post: a tap opens it big, with "Take down"'); { const g = grab(); check(d.differs(g, before) > 0.03, 'post: it is seen on the screen'); keep(g, 'post-big', { full: true }); }
        { const c = node('Comments'); if (c) { tapN(c); await wait(2500); check(!!(await until(box)), 'post: the comment sign opens the Comments card'); keep(grab(), 'post-say', { full: true }); await hide(); if (box()) { shell('input keyevent 4'); await wait(2200); } check(inFront() && !box() && !!node('Take down'), 'post: Back closes the card, the post stays open'); } }
        /* "Take down" asks first: Cancel keeps the post, the red button takes it down */
        const td2 = node('Take down'); if (td2) { const all = (w) => ui().filter((x) => x.pkg === PKG && x.desc === w).sort((p, q) => p.b[1] - q.b[1]); tapN(td2); await wait(1500); check(!!node(/Take this post down\?/), 'post: "Take down" asks first'); keep(grab(), 'post-sure', { full: true });
          { const no = node('Cancel'); if (no) { tapN(no); await wait(2200); } const st = await mock(); check(!node(/Take this post down\?/) && (st.posts || []).includes('post000002') && !(st.told || {}).down, 'post: Cancel keeps it, the server was never told'); }
          { const td3 = node('Take down'); if (td3) { tapN(td3); await wait(1500); /* the red button is the one on the right in the question; the post's own pill lies behind it, at the left */ const red = all('Take down').sort((p, q) => p.b[0] - q.b[0]).pop(); if (red) { tapN(red); await wait(900); keep(grab(), 'post-down', { full: true }); await wait(4000); } const st = await mock();
              check(!(st.posts || []).includes('post000002') && (st.told || {}).down === 'post000002', 'post: the red button takes it down on the server (' + JSON.stringify((st.told || {}).down || null) + ')'); check(!!(await until(() => node(/^Post 1: Chips and chicken/))), 'post: and the other post is the first now'); keep(grab(), 'shop-posts-one', { full: true }); } } }
        else check(false, 'post: "Take down" was not found'); } }
    /* the phone's own network switched off in an open chat: the message waits with a small clock, nothing reaches the server; switched on again it goes out by itself, once */
    const noNet = async () => { const bx = await until(box); check(!!bx, 'chat: the box to write in is there'); if (!bx) return; const had = (await told()).sent || 0;
      shell('svc wifi disable'); shell('svc data disable'); await wait(4500); keep(grab(), 'net-off', { full: true });
      tapN(bx); await wait(2200); await typed('On%smy%sway'); await wait(1500); const sd = node('Send'); if (sd) tapN(sd); else shell('input keyevent 66');
      const ck = await until(() => node(/Not sent yet/), 8, 2000); check(!!ck, 'no network: the message waits with a small clock'); keep(grab(), 'net-waits', { full: true });
      check(((await told()).sent || 0) === had, 'no network: nothing reached the server');
      shell('svc wifi enable'); shell('svc data enable'); await wait(3500); keep(grab(), 'net-back', { full: true });
      let went = false; for (let i = 0; i < 40 && !went; i++) { await wait(2000); went = ((await told()).sent || 0) > had; }
      check(went && (await told()).sent === had + 1, 'network back: the message went out by itself, once'); await wait(5000);
      check(!node(/Not sent yet/), 'network back: the clock is gone'); keep(grab(), 'net-sent', { full: true }); check((await told()).sent === had + 1, 'network back: still sent only once'); await hide(); };
    /* a chat about a post */
    await go(2); await wait(1800); { const c = await until(() => node(/^0905 ••• 01/)); check(!!c, 'chats: the customer who wrote about the post is in the list'); keep(grab(), 'chats-list', { full: true });
      if (c) { tapN(c); await wait(3000); const qd = await until(() => node(/Live post/)); check(!!qd, 'chat: the message shows the post it is about (the label "Live post")'); keep(grab(), 'chat-quote', { full: true }); await noNet(); shell('input keyevent 4'); await wait(2000); check(inFront() && !node(/Live post/), 'chat: Back closes it'); if (!inFront()) await open(); } }
    /* the Post button: a line on Live */
    await go(0); await wait(1500); { const b = node('Post'); if (b) { tapN(b); await wait(2500); const bx = await until(box); check(!!bx && !!node('New post'), 'post button: the page "New post" opens'); keep(grab(), 'new-post', { full: true });
        if (bx) { tapN(bx); await wait(2200); check(!!(await keysShown()), 'new post: a tap on the box brings the keyboard'); await typed('Fresh%szobo%stoday'); await wait(1500); keep(grab(), 'new-post-typed', { full: true }); await hide(); await wait(800);
          const bt = ui().filter((x) => x.pkg === PKG && x.desc === 'Post').sort((p, q) => q.b[1] - p.b[1])[0]; if (bt) { tapN(bt); await wait(4000); } const st = await mock();
          check((st.told || {}).post === 'live Fresh zobo today', 'new post: "Post" sends the line to the server (' + JSON.stringify((st.told || {}).post || null) + ')'); /* two posts on Live now: the row counts them, as the link does */ check(!!(await until(() => node(/^2 posts on Live/), 4)), 'new post: and Today counts it under "On Live" ("2 posts on Live")'); keep(grab(), 'posted', { full: true }); }
        if (box()) { shell('input keyevent 4'); await wait(1800); } }
      else check(false, 'today: the button "Post" was not found'); } }
  await mem('after the new pages');
  /* the phone's other look */
  if (sdk >= 29) { const was = shell('cmd uimode night').includes('yes'); shell('cmd uimode night ' + (was ? 'no' : 'yes')); await wait(2500); await settled(null, { ms: 6000 });
    check(inFront(), 'the app stays open when the phone changes its look'); await pages(was ? 'light' : 'dark');
    /* the new pages in the other look: the page Live, its Comments card, the Posts of the shop, the chat about a post */
    { const tag = was ? 'light' : 'dark'; const lv = node(/posts on Live|Fresh zobo today|Shawarma is hot now/); if (lv) { tapN(lv); await wait(3000); keep(grab(), tag + '-live-page', { full: true }); const c = node('Comments'); if (c) { tapN(c); await wait(3000); if (await keysShown()) { shell('input keyevent 4'); await wait(1500); } keep(grab(), tag + '-say', { full: true }); shell('input keyevent 4'); await wait(2000); } shell('input keyevent 4'); await wait(2000); }
      await go(3); await wait(1800); { const p = node('Posts'); if (p) { tapN(p); await wait(2500); keep(grab(), tag + '-shop-posts', { full: true }); const t = node(/^Post 1/); if (t) { tapN(t); await wait(3000); check(!!node('Take down'), tag + ': a tap on the one post left opens it big'); keep(grab(), tag + '-post-big', { full: true }); if (!node('Take down')) { /* nothing opened: no Back, it would leave the app */ } else { shell('input keyevent 4'); await wait(2000); } } const mn = ui().filter((x) => x.pkg === PKG && x.desc === 'Menu').sort((p2, q2) => p2.b[1] - q2.b[1])[0]; if (mn) { tapN(mn); await wait(1500); } } }
      await go(2); await wait(1800); { const c = node(/^0905 ••• 01/); if (c) { tapN(c); await wait(3000); keep(grab(), tag + '-chat-quote', { full: true }); shell('input keyevent 4'); await wait(2000); } }
      check(inFront(), 'the new pages open in the other look too'); if (!inFront()) await open(); await go(0); await wait(1200); }
    shell('cmd uimode night ' + (was ? 'yes' : 'no')); await wait(1500); }
  else say('so no other look: this Android has no dark look of its own');
  /* a narrow and a small screen */
  for (const [w, h, dpi, name] of [[720, 1600, 320, 'narrow'], [480, 854, 240, 'small']]) { shell(`wm size ${w}x${h}`); shell(`wm density ${dpi}`); await wait(4000); if (!inFront()) await open(); await settled(null, { ms: 8000 }); await pages(name); }
  shell('wm size reset'); shell('wm density reset'); await wait(2000);
  /* closed and opened again: still signed in */
  shell(`am force-stop ${PKG}`); await wait(1500); const t1 = Date.now(), again = await open(); check(again, `closed and opened again: still signed in, the pages come straight away (${Math.round((Date.now() - t1) / 1000)} s)`);
  }
  /* "Switch to buying": the buying side is in the app now. Its five pages, a shop, the comments of a post, the dark look; then back to selling */
  if (!START)
  { const low = (name) => ui().filter((x) => x.pkg === PKG && (x.desc === name || x.desc.startsWith(name + '\n'))).sort((p, q) => q.b[1] - p.b[1])[0];
    const see = async (name, ms) => { await wait(ms || 2500); await settled(null, { ms: 8000 }); try { keep(grab(), name, { full: true }); } catch (_) {} };
    const m = menuBtn(); if (m) { tapN(m); await wait(1800); await settled(null, { ms: 5000 }); const g = grab(); shell(`input swipe ${Math.round(g.width / 2)} ${Math.round(g.height * 0.75)} ${Math.round(g.width / 2)} ${Math.round(g.height * 0.35)} 400`); await wait(2000);
      const b = node('Switch to buying'); if (b) {
        const logFile = d.OUT + '/buy-log.txt', lg = require('child_process').spawn('adb', ['logcat', '-v', 'time', '-T', '1', '*:W', 'chromium:V', 'cr_:V', 'flutter:V', 'StaflyShell:V'], { stdio: ['ignore', require('fs').openSync(logFile, 'w'), 'ignore'] });
        const words = (at) => { try { const all = require('fs').readFileSync(logFile, 'utf8').split('\n'), mine = all.filter((l) => /chromium|CONSOLE|WebGL|webgl|[Ww]eb[Vv]iew|FATAL|Fatal|gfxstream|[Vv]ulkan|EGL|GL error|libc|DEBUG|tombstone|lowmemory|lmkd|has died|flutter/.test(l)); say(`  the phone's own words ${at}: ${all.length} lines, ${mine.length} about drawing, the map or a fall` + (mine.length ? ':\n      ' + mine.slice(-25).map((l) => l.slice(0, 260)).join('\n      ') : '')); } catch (e) { say('  the phone\'s own words ' + at + ': not read (' + String(e.message).slice(0, 80) + ')'); } };
        say('  the phone\'s WebView (the map runs in it): ' + (shell('dumpsys webviewupdate 2>/dev/null | grep -i -m 2 -E "Current WebView package|versionName"') || shell('dumpsys package com.google.android.webview 2>/dev/null | grep -m 1 versionName') || '?').replace(/\s+/g, ' ').slice(0, 200));
        tapN(b); await see('buy-first', 7000);
        check(inFront() && !!low('Places'), 'menu: "Switch to buying" opens the buying side inside the app (its menu with Places is there)'); await mem('buying');
        /* the map: the first of the five pages. What the page in it says for itself is in the phone's own words */
        if (WALK !== 'buy-live') { const n = low('Explore'); if (n) { tapN(n); await see('buy-explore', 9000); check(inFront(), 'buying: Explore (the map) opens'); const g = grab(); let dark = 0, all = 0; for (let y = Math.round(g.height * 0.3); y < g.height * 0.6; y += 8) for (let x = 8; x < g.width; x += 8) { const c = at(g, x, y); all++; if (Math.max(c[0], c[1], c[2]) < 40) dark++; }
            /* a phone whose web part is too old for the map: the app must say so, not show a black page */
            const cant = node(/The map can.t open/);
            if (cant) check(true, 'buying, Explore: this test phone is too old for the map, and the app says so ("The map can\u2019t open on this device")'); else
            check(dark < all * 0.9, `buying, Explore: the map is drawn (${Math.round(dark / all * 100)} % of its middle is black)`); await wait(6000); await see('buy-explore-later', 1500); words('after the map'); await mem('buying, the map seen');
            /* the photos of the ground must really be there (a plain ground has a handful of colours, a photo has many), and the switch to the drawn map and back must work */
            if (!cant) { const kinds = (g) => { const s = new Set(); for (let y = Math.round(g.height * 0.32); y < g.height * 0.62; y += 5) for (let x = 0; x < g.width; x += 5) { const c = at(g, x, y); s.add((c[0] >> 4) + ',' + (c[1] >> 4) + ',' + (c[2] >> 4)); } return s.size; };
              const k0 = kinds(grab()); check(k0 > 60, `buying, Explore: the photos of the ground are there (${k0} kinds of colour in the map's middle)`);
              const sw = node(/Switch map view/); if (sw) { tapN(sw); await wait(1200); keep(grab(), 'buy-explore-map-soon', { full: true }); await wait(5000); const gm = grab(); keep(gm, 'buy-explore-map', { full: true }); const k1 = kinds(gm);
                check(inFront() && k1 !== k0, `buying, Explore: the switch shows the drawn map (${k1} kinds of colour)`);
                const sw2 = node(/Switch map view/); if (sw2) { tapN(sw2); await wait(1200); keep(grab(), 'buy-explore-sat-soon', { full: true }); await wait(5000); const gs = grab(); keep(gs, 'buy-explore-sat', { full: true }); const k2 = kinds(gs); check(inFront() && k2 > 60, `buying, Explore: the switch back shows the photos again (${k2} kinds of colour)`); } }
              else check(false, 'buying, Explore: the switch between photo and drawn map was not found'); } }
          else check(false, 'buying: "Explore" was not found in the menu at the foot'); }
        if (WALK !== 'buy-live') { const n = low('Places'); if (n) { tapN(n); await see('buy-places'); const shop = node(/^Chop Yard/); check(!!shop, 'buying, Places: the list of shops is there (Chop Yard)');
            if (shop) { tapN(shop); await see('buy-shop', 3500); check(inFront() && !!node(/Chop Yard/), 'buying: a shop opens from the list'); shell('input keyevent 4'); await wait(2000); }
            /* a shop tapped twice, as a quick hand does: one Back must lead to the list again (it opened twice until 2 Jan) */
            try { for (const how of ['one right after the other', 'almost together']) { const two = node(/^Chop Yard/); if (!two) { check(false, 'buying, Places: no shop to tap twice'); break; }
                const x = Math.round((two.b[0] + two.b[2]) / 2), y = Math.round((two.b[1] + two.b[3]) / 2), t = `input tap ${x} ${y}`;
                shell(how === 'almost together' ? `${t} & ${t}; wait` : `${t}; ${t}`); await wait(3500);
                const open = !node(/^Grid$/) && !!node(/Chop Yard/); keep(grab(), 'buy-shop-twice', { full: true }); shell('input keyevent 4'); await wait(2500);
                check(open && !!node(/^Grid$/), `buying, Places: a shop tapped twice (${how}) opens once: one Back leads to the list`);
                if (!node(/^Grid$/)) { shell('input keyevent 4'); await wait(2000); } } } catch (e) { say('  the double tap could not be tried: ' + String(e.message).split('\n')[0]); }
            /* the photo on a product's card is the one of the product that is named (Peter's recording of 2 Jan: made big and small again, the photo of the first cake came back under the name of another). In the dark look, where it was */
            try { if (sdk >= 29) { shell('cmd uimode night yes'); await wait(3000); }
              const sh = await seek(/^Chop Yard/); if (sh) { tapN(sh); await wait(3500); } const sz = grab(), W = sz.width, H = sz.height; let add = null;
              for (let i = 0; i < 5 && !(add = ui().find((x) => x.pkg === PKG && /^Add \S/.test(x.desc) && x.b[3] < H * .86)); i++) { shell(`input swipe ${W >> 1} ${Math.round(H * .74)} ${W >> 1} ${Math.round(H * .42)} 500`); await wait(1800); }
              if (!add) check(false, 'a product card: no product was found on the shop page'); else { tapXY(W * .3, (add.b[1] + add.b[3]) / 2); await wait(4000); const x = await seek('Close'); check(!!x && !!node('One more'), 'a product card opens');
                if (x) { const y0 = x.b[3] + 20, y1 = y0 + 300, ym = (y0 + y1) >> 1; const other = (g, h) => { let n = 0, all = 0; for (let y = y0; y < y1; y += 12) for (let q = W * .1; q < W * .9; q += 16) { all++; if (!d.near(d.at(g, q, y), d.at(h, q, y), 24)) n++; } return n / all; };
                  const turn = async (to) => { shell(`input swipe ${Math.round(W * (to > 0 ? .8 : .2))} ${ym} ${Math.round(W * (to > 0 ? .2 : .8))} ${ym} 160`); await wait(3500); };
                  const first = grab(); await turn(1); await turn(1); const third = grab(); check(other(first, third) > .25, `a product card: a swipe shows other photos (${Math.round(other(first, third) * 100)} % is another picture)`);
                  tapXY(W / 2, ym); await wait(1500); keep(grab(), 'card-photo-big', { full: true }); await turn(1); tapXY(W / 2, ym); await wait(1800); const fourth = grab(); keep(fourth, 'card-photo-small', { full: true });
                  check(other(first, fourth) > .25 && other(third, fourth) > .25, `a product card: swiped while big and made small again, the photo is still the fourth product's (${Math.round(other(first, fourth) * 100)} % other than the first one's)`);
                  await turn(-1); const back = grab(); check(other(third, back) < .08, `a product card: one back is the third product's photo again (${Math.round(other(third, back) * 100)} % is another picture)`);
                  shell('input keyevent 4'); await wait(1500); } }
              shell('input keyevent 4'); await wait(2200); if (!node(/^Grid$/)) { shell('input keyevent 4'); await wait(2000); }
            } catch (e) { say('  the photos on a product card could not be tried: ' + String(e.message).split('\n')[0]); }
            if (sdk >= 29) { shell('cmd uimode night no'); await wait(2500); }
            /* the switch between the list and the grid, after a shop and back: it must light the side that was tapped, and the page must follow (in the file of 28 Dec the light never moved) */
            try { const side = (name) => ui().find((x) => x.pkg === PKG && x.desc === name);
              const litOf = (g, n) => !d.near(at(g, n.b[0] + (n.b[2] - n.b[0]) * .14, (n.b[1] + n.b[3]) / 2), at(g, (n.b[0] + n.b[2]) / 2, n.b[1] - 3), 6);
              let L = side('List'), G = side('Grid');
              if (L && G) { const g0 = grab(), first = litOf(g0, G) ? 'Grid' : 'List', other = first === 'Grid' ? 'List' : 'Grid';
                check(litOf(g0, L) !== litOf(g0, G), `buying, Places: one side of the list and grid switch is lit (${first})`);
                tapN(other === 'Grid' ? G : L); await wait(1500); await settled(null, { ms: 5000 }); const g1 = keep(grab(), 'buy-places-' + other.toLowerCase(), { full: true }); L = side('List') || L; G = side('Grid') || G;
                check(litOf(g1, other === 'Grid' ? G : L) && !litOf(g1, other === 'Grid' ? L : G), `buying, Places: after a shop and back, a tap on "${other}" lights ${other}`);
                let moved = 0; for (let y = Math.round(g0.height * .45); y < g0.height * .8; y += 16) for (let x = 40; x < g0.width - 40; x += 40) if (!d.near(at(g0, x, y), at(g1, x, y), 24)) moved++;
                check(moved > 20, `buying, Places: the page itself changes to the ${other.toLowerCase()} (${moved} spots differ)`);
                tapN(first === 'Grid' ? G : L); await wait(1500); await settled(null, { ms: 5000 }); const g2 = grab(); L = side('List') || L; G = side('Grid') || G;
                check(litOf(g2, first === 'Grid' ? G : L) && !litOf(g2, first === 'Grid' ? L : G), `buying, Places: and a tap on "${first}" lights ${first} again`); }
              else check(false, 'buying, Places: the list and grid switch was not found'); } catch (e) { say('  the list and grid switch could not be tried: ' + String(e.message).split('\n')[0]); }
            await mem('buying, Places and a shop seen'); await wait(2500); await still('buying, Places after the map was seen'); }
          else check(false, 'buying: "Places" was not found in the menu at the foot'); }
        if (WALK === 'buy-wait') { for (let i = 1; i <= 5; i++) { await wait(30000); await mem(`buying, ${i * 30} s on Places with nothing touched`); } check(inFront() && !!low('Places'), 'buying: after two and a half minutes on Places the app and the phone still stand'); await see('buy-places-later', 500); }
        if (WALK !== 'buy-wait') { const n = low('Live'); if (n) { tapN(n); await see('buy-live', 3500); await mem('buying, Live seen'); if (WALK === 'buy-live') { for (let i = 1; i <= 12; i++) { await wait(5000); await mem(`buying, ${i * 5} s on Live with nothing touched`); } await see('buy-live-later', 500); } const say1 = ui().filter((x) => x.pkg === PKG && /^Comments/.test(x.desc)).sort((p, q) => p.b[1] - q.b[1])[0]; check(!!say1, 'buying, Live: posts are there, with their comments sign');
            if (say1) { tapN(say1); await see('buy-comments', 3000); check((!!node('Like this comment') || !!node(/No comments yet/)) && !!node('Close'), 'buying: the comments of a post open (its comments or "No comments yet", and the X)');
              if (sdk >= 29) { shell('cmd uimode night yes'); await see('buy-comments-dark', 3000); shell('cmd uimode night no'); await wait(2500); }
              shell('input keyevent 4'); await wait(2000); check(!node('Like this comment'), 'and the phone\'s Back closes them'); }
            { const dots = ui().filter((x) => x.pkg === PKG && x.desc === 'More').sort((p, q) => p.b[1] - q.b[1])[0]; if (dots) { tapN(dots); await see('buy-post-menu', 2500); check(!!node('Hide this post') && !!node('Report'), 'buying: the three dots of a post open its card'); shell('input keyevent 4'); await wait(1800); } else check(false, 'buying, Live: the three dots of a post were not found'); }
            /* an opened post and the finger: a short pull leaves it, a pull down closes it, also after the finger rested on it first (that one did nothing in the file of 28 Dec) */
            try { const ring = ui().filter((x) => x.pkg === PKG && x.desc === 'Chop Yard').sort((p, q) => p.b[1] - q.b[1])[0], [W, H] = d.size(), X = Math.round(W / 2), y0 = Math.round(H * .42);
              const opened = async () => { tapN(ring); await wait(2500); await settled(null, { ms: 6000 }); return !!node('Close'); };
              if (ring && await opened()) { keep(grab(), 'buy-post-open');
                soft(`shell input swipe ${X} ${y0} ${X} ${y0 + Math.round(H * .03)} 250`); await wait(1500);
                check(!!node('Close'), 'buying, an opened post: a short pull down leaves it open');
                soft(`shell input swipe ${X} ${y0} ${X} ${y0 + Math.round(H * .4)} 350`); await wait(2000);
                check(!node('Close') && !!low('Live'), 'buying, an opened post: a pull down closes it'); keep(grab(), 'buy-post-pulled'); if (node('Close')) { shell('input keyevent 4'); await wait(1500); }
                if (sdk >= 30 && await opened()) { soft(`shell input motionevent DOWN ${X} ${y0}`); await wait(800); for (let i = 1; i <= 8; i++) soft(`shell input motionevent MOVE ${X} ${y0 + Math.round(H * .05 * i)}`); soft(`shell input motionevent UP ${X} ${y0 + Math.round(H * .4)}`); await wait(2000);
                  check(!node('Close') && !!low('Live'), 'buying, an opened post: a finger that rested on it first pulls it down too'); if (node('Close')) { shell('input keyevent 4'); await wait(1500); } } }
              else say('  (buying, Live: no post could be opened from the ring of Chop Yard, the pull was not tried)'); } catch (e) { say('  the pull of an opened post could not be tried: ' + String(e.message).split('\n')[0]); } }
          else check(false, 'buying: "Live" was not found in the menu at the foot'); }
        for (const name of ['Groups', 'Chats', 'Explore']) { const n = low(name); if (n) { tapN(n); await see('buy-' + name.toLowerCase() + (name === 'Explore' ? '-again' : ''), name === 'Explore' ? 6000 : 2500); check(inFront(), `buying: ${name} opens`); } else check(false, `buying: "${name}" was not found in the menu at the foot`); }
        await mem('buying, all five pages seen'); words('at the end of buying'); try { lg.kill(); } catch (_) {}
        /* and back: the buying side's menu leads to the shop again */
        { const m2 = menuBtn(); if (m2) { tapN(m2); await see('buy-menu', 2000); const s2 = node('Switch to selling'); if (s2) { tapN(s2); await wait(4000); await settled(null, { ms: 6000 }); check(!!low('Today') && !!low('Orders'), 'buying: "Switch to selling" leads back to the shop\'s pages'); await wait(2500); await still('selling, Today after the map was seen'); } else check(false, 'buying: "Switch to selling" was not found in the menu'); }
          else check(false, 'buying: the menu button was not found'); } }
      else check(false, 'menu: "Switch to buying" was not found'); }
    else check(false, 'the menu button was not found for "Switch to buying"'); }
  /* the way out */
  { const m = menuBtn(); if (m) { tapN(m); await wait(1500); await settled(null, { ms: 5000 }); keep(grab(), 'menu', { full: true }); { const g = grab(); shell(`input swipe ${Math.round(g.width / 2)} ${Math.round(g.height * 0.75)} ${Math.round(g.width / 2)} ${Math.round(g.height * 0.35)} 400`); await wait(2000); keep(grab(), 'menu-end', { full: true }); } const o = node('Sign out'); if (o) { tapN(o); await wait(3000); await settled(null, { ms: 6000 }); } { const g = grab(), p = pill(g); check(!!p && !node('Today') && !(await mock()).in, 'Sign out: the map as a guest is back and the server has let go'); keep(g, 'out-guest', { full: true });
        /* the guest's You page (the fifth sign in the bar), its button opens the card again */
        if (p) { tapXY(g.width * 356 / 412, p.row); await wait(2500); await settled(null, { ms: 6000 }); keep(grab(), 'you-guest', { full: true }); const b = await seek(/Sign in or sign up/); check(!!b, 'a guest\'s You page: "Sign in or sign up"'); if (!b) say('  the phone reads there: ' + ui().filter((x) => x.pkg === PKG && (x.desc || x.text)).map((x) => (x.desc || x.text).replace(/\n/g, ' / ')).join(' | ').slice(0, 600));
          if (b) { /* (when the phone reads the whole card as one thing, the button is its lower part) */ if (b.b[3] - b.b[1] > g.height * .12) tapXY((b.b[0] + b.b[2]) / 2, b.b[3] - (b.b[3] - b.b[1]) * .2); else tapN(b); await wait(2500); await settled(null, { ms: 6000 }); check(!!node('Continue'), 'its button opens the card again'); keep(grab(), 'card-again', { full: true });
            if (sdk >= 29) { shell('cmd uimode night yes'); await wait(2500); await settled(null, { ms: 6000 }); keep(grab(), 'card-dark', { full: true }); shell('cmd uimode night no'); await wait(1000); }
            shell('wm size 720x1600'); shell('wm density 320'); await wait(4000); await settled(null, { ms: 6000 }); keep(grab(), 'card-narrow', { full: true }); shell('wm size reset'); shell('wm density reset'); await wait(3000); await settled(null, { ms: 5000 });
            /* somebody with an account and no shop signs in there, and walks "Sell on Stafly" up to the map (nothing is created) */
            if (!(await keysShown())) { const e = ui().find((x) => x.pkg === PKG && x.cls === 'EditText'); if (e) { tapN(e); await wait(1500); } }
            /* (the box remembers the email of the one who was in before: emptied first) */ shell('input keyevent 123'); shell('input keyevent ' + Array(40).fill(67).join(' ')); await wait(800); await typeAll('sola@example.com'); shell('input keyevent 66'); await wait(2500); await settled(null, { ms: 6000 }); type('123456'); let mem2 = false; for (let i = 0; i < 30 && !mem2; i++) { await wait(1000); mem2 = !!pill(grab()) && !node('Check your email') && !node(/Welcome back/) && !node('Continue'); }
            check(mem2 && (await mock()).in, 'somebody without a shop signs in: the buying side is theirs'); await settled(null, { ms: 6000 }); keep(grab(), 'member', { full: true });
            /* (who joined from the You page stands on the fifth page: the menu is on the first) */ { const g = grab(), p = pill(g); if (p) { tapXY(g.width * 52 / 412, p.row); await wait(2500); await settled(null, { ms: 5000 }); } }
            const m3 = menuBtn(); if (m3) { tapN(m3); await wait(2000); await settled(null, { ms: 5000 }); keep(grab(), 'member-menu', { full: true }); }
            const sell = node('Sell on Stafly'); check(!!sell, 'their menu has "Sell on Stafly"');
            if (sell) { tapN(sell); await wait(3500); await settled(null, { ms: 7000 }); keep(grab(), 'sell-start', { full: true }); const go1 = node('Get started') || node('Continue'); check(!!go1, 'Sell on Stafly: "Open your shop on Stafly" over the street');
              if (go1) { tapN(go1); await wait(2500); await settled(null, { ms: 6000 }); check(!!node('Name your shop'), 'Sell on Stafly: "Name your shop"'); if (!(await keysShown())) { const e = ui().find((x) => x.pkg === PKG && x.cls === 'EditText'); if (e) { tapN(e); await wait(1500); } }
                await typed('Sola%sBites'); keep(grab(), 'sell-name', { full: true }); shell('input keyevent 66'); await wait(2500); await settled(null, { ms: 6000 }); keep(grab(), 'sell-kind', { full: true });
                const food = node('Food'); check(!!food, 'Sell on Stafly: "What kind of shop?" with its ten kinds'); if (food) { tapN(food); await wait(3000); await settled(null, { ms: 6000 }); keep(grab(), 'sell-type', { full: true });
                  const r1 = node('Restaurants'); if (r1) { tapN(r1); await wait(1200); } const c1 = node('Continue'); check(!!r1 && !!c1, 'Sell on Stafly: "What do you sell?"'); if (c1) { tapN(c1); await wait(9000); await settled(null, { ms: 8000 }); const g2 = grab(); keep(g2, 'sell-map', { full: true });
                    /* the photo map: its top third is not one flat colour once the photos have come */
                    const seen = new Set(); for (let y = Math.round(g2.height * 0.06); y < g2.height * 0.3; y += 6) for (let x = 0; x < g2.width; x += 6) { const c = at(g2, x, y); seen.add((c[0] >> 4) + ',' + (c[1] >> 4) + ',' + (c[2] >> 4)); }
                    check(!!node('Create my shop') && seen.size > 12, `Sell on Stafly: "Where is your shop?" over the photo map (${seen.size} kinds of colour in its top third)`);
                    shell(`input swipe ${Math.round(g2.width * 0.5)} ${Math.round(g2.height * 0.3)} ${Math.round(g2.width * 0.25)} ${Math.round(g2.height * 0.22)} 500`); await wait(4000); await settled(null, { ms: 6000 }); keep(grab(), 'sell-map-moved', { full: true }); check(inFront() && !!node('Create my shop'), 'the map can be pulled, the app stays');
                    const sw = node('Awolowo') || node('Moremi'); if (sw) { tapN(sw); await wait(5000); keep(grab(), 'sell-map-hall', { full: true }); }
                    check((await mock()).asked.filter((x) => x === 'POST /api/search/shop/open').length <= 1, 'nothing was created'); } } } } } } } }
    else check(false, 'the menu button was not found'); }
  frames(true);
  const falls = String(shell('logcat -d -b crash').split('\n').filter((l) => l.includes(PKG)).length); check(falls === '0', `the phone's list of fallen apps does not name it (${falls})`); if (falls !== '0') say(shell('logcat -d -b crash').slice(-3000));
  server.kill();
  /* the app file as people get it (it talks to Stafly's real server): only looked at as a guest. Nobody signs up there from a test: that would send real emails */
  { const put2 = soft('install -r apk/seller-real.apk'); shell(`pm clear ${PKG}`); /* Android goes on tidying after the wipe says it is done (newer ones stop whatever starts meanwhile and leave an empty first screen): let it finish first */ await wait(5000); shell(`am force-stop ${PKG}`); await wait(1500); let up2 = /Success/.test(put2) && await open('hello'); check(up2, 'the app as people get it: goes on and shows the hello card (' + put2.split('\n').pop() + ')'); if (!up2) { try { say('  the phone\'s log about the app, its last lines: ' + String(shell('logcat -d -t 4000')).split('\n').filter((l) => /stafly|flutter|chromium|cr_|FATAL|Fatal signal|DEBUG   :|libc    :|Process .* has died|WebView|Impeller|vulkan|EGL_|gralloc/i.test(l) && !/uiautomator|UiAutomation|nativeloader/.test(l)).slice(-45).map((l) => l.slice(0, 230)).join('\n    ')); say('  the phone\'s list of fallen apps now: ' + String(shell('logcat -d -b crash')).split('\n').slice(-30).map((l) => l.slice(0, 230)).join('\n    ')); } catch (_) {} try { /* is it the phone? how it stands, and one more start half a minute later */
        say('  the phone itself: load ' + String(soft('shell cat /proc/loadavg')).trim().slice(0, 40) + ', ' + String(soft('shell "grep -E \"MemAvailable|MemTotal\" /proc/meminfo"')).replace(/\s+/g, ' ').trim().slice(0, 80) + '; what the system says of the app: ' + String(soft('shell "logcat -d -t 6000 | grep -E \"com.stafly.app.next\" | grep -E \"ActivityManager|ActivityTaskManager|lmkd|Zygote|am_\" | tail -12"')).split('\n').map((l) => l.slice(0, 200)).join('\n    '));
        await wait(20000); shell(`am force-stop ${PKG}`); await wait(1500); up2 = await open('hello'); keep(grab(), 'real-again', { full: true }); say('  started once more half a minute later: ' + (up2 ? 'the hello card is there' : 'still not there') + ' (in front: ' + inFront() + ', its program: ' + (String(soft('shell pidof ' + PKG)).trim() || 'none') + ')'); } catch (_) {} say('  in front: ' + String(shell('dumpsys activity activities | grep -E "ResumedActivity[=:]"')).replace(/\s+/g, ' ').slice(0, 200) + ' | its program: ' + String(shell('pidof ' + PKG)).trim() + ' | what the phone knows: ' + JSON.stringify(d.fate()).slice(0, 600)); say('  the phone\'s words at the start: ' + String(soft('shell "logcat -d -t 2500 | grep -iE \\"flutter|impeller|vulkan|egl|stafly|AndroidRuntime|FATAL|ANR in\\" | tail -40"') || '').replace(/[ \t]+/g, ' ').slice(0, 5000)); }
    /* The start: what the phone itself shows while the app starts, and the app's own opening screen after it, must be ONE screen: the same ground, and Stafly's mark in one place (a mark that hops, or a ground that flips, is what somebody sees first). Pictures in quick turn from a cold start. */
    if (up2) { try { const startOnce = async (tag) => { shell(`am force-stop ${PKG}`); await wait(2000); const dens = +((String(soft('shell wm density')).match(/Override density: (\d+)/) || String(soft('shell wm density')).match(/Physical density: (\d+)/) || [0, 420])[1]) / 160; soft(`shell am start -n ${ACT}`);
        const purple = [91, 47, 212], seen = [], dark = tag ? ' in the dark look' : '';
        /* the mark's box, and how much of its purple is the plain colour (a mark that is fading in or out is paler and does not count) */
        const markOf = (g) => { let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1, n = 0, plain = 0; for (let y = Math.round(g.height * .2); y < g.height / 2; y += 2) for (let x = Math.round(g.width * .2); x < g.width * .8; x += 2) { const c = at(g, x, y); if (d.near(c, purple, 14)) { n++; if (d.near(c, purple, 3)) plain++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } } return n > 40 ? { b: [x0, y0, x1, y1], plain: plain / n } : null; };
        /* the app's opening screen has the name under the mark (light letters on dark, dark on light); the phone's own picture has the mark alone */
        const named = (g, m) => { const ground = at(g, 8, g.height >> 1), yA = m[3] + Math.round(22 * dens), yB = m[3] + Math.round(50 * dens); let n = 0; for (let y = yA; y < yB; y += 2) for (let x = Math.round(g.width / 2 - 60 * dens); x < g.width / 2 + 60 * dens; x += 2) if (!d.near(at(g, x, y), ground, 40)) n++; return n > 30; };
        for (let i = 0; i < 12; i++) { let g; try { g = grab(); } catch (_) { break; } const m = markOf(g); const one = { i, ground: d.hex(at(g, 8, g.height >> 1)), mark: m && m.b, plain: m ? m.plain : 0, app: !!m && named(g, m.b) }; seen.push(one); if (i < 8) keep(g, 'start' + tag + '-' + i); if (seen.filter((x) => x.app).length >= 3 || (seen.length > 4 && !m && seen.some((x) => x.mark))) break; }
        /* the pictures that count: the whole mark in its plain colour, as tall as it is wide */
        const wide = (b) => b[2] - b[0], mid = (b) => [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2];
        const firm = seen.filter((x) => x.mark && x.plain > .6 && wide(x.mark) > 40 * dens && wide(x.mark) < 90 * dens && Math.abs((x.mark[3] - x.mark[1]) - wide(x.mark)) <= .2 * wide(x.mark));
        say('  the start' + (tag ? ', the phone in its dark look' : '') + ', picture by picture: ' + seen.map((x) => `${x.i}: ${x.ground} ${x.mark ? 'mark ' + x.mark.join(',') + ' ' + Math.round(x.plain * 100) + ' % plain' + (x.app ? ', the name under it' : '') : 'no mark'}`).join(' | ') + ` (a mark of 72 is ${Math.round(72 * dens)} dots wide here)`);
        /* (a first picture caught while the phone's window still grows over the home screen has the home screen's colour at the edge and a smaller mark: that one is not part of the start) */
        { const last = firm[firm.length - 1]; if (last) { const gR = d.rgb(last.ground), wR = wide(last.mark); for (let k = firm.length - 1; k >= 0; k--) if (!d.near(d.rgb(firm[k].ground), gR, 3) && Math.abs(wide(firm[k].mark) - wR) > 3) firm.splice(k, 1); } }
        if (firm.length >= 2) { const a = mid(firm[0].mark), w0 = wide(firm[0].mark), g0 = d.rgb(firm[0].ground);
          const off = firm.filter((x) => { const b = mid(x.mark); return Math.abs(b[0] - a[0]) > 3 || Math.abs(b[1] - a[1]) > 3 || Math.abs(wide(x.mark) - w0) > 4; }), offG = firm.filter((x) => !d.near(d.rgb(x.ground), g0, 3));
          check(!off.length, `the start${dark} is one screen: the mark stands in one place from the phone's first picture on (${firm.length} pictures${firm.some((x) => x.app) ? ', the app\'s name under the last' : ', the app\'s name was not caught'}; first at ${a.map(Math.round)} ${w0} wide${off.length ? ', but picture ' + off[0].i + ' has it at ' + mid(off[0].mark).map(Math.round) + ' ' + wide(off[0].mark) + ' wide' : ''})`);
          check(!offG.length, `the start${dark} is one screen: the same ground in all of them (${firm[0].ground}${offG.length ? ', but picture ' + offG[0].i + ' has ' + offG[0].ground : ''})`);
          if (tag) check(g0[0] < 40, `the start in the dark look: the ground is dark from the first picture (${firm[0].ground})`); }
        else say(`  (the start${dark}: fewer than two pictures with the whole mark were caught, nothing to compare)`); };
        await startOnce('');
        /* and with the phone in its dark look (the app has no look of its own chosen here, so it follows the phone) */
        try { shell('cmd uimode night yes'); await wait(1500); if (/Night mode: yes/i.test(String(shell('cmd uimode night')))) await startOnce('-dark'); else say('  (this Android cannot be put in its dark look from outside: the dark start was not tried)'); } finally { shell('cmd uimode night no'); await wait(1500); shell(`am force-stop ${PKG}`); await wait(1500); }
        up2 = await open('hello'); } catch (e) { say('  the start pictures could not be taken: ' + String(e.message).split('\n')[0]); } }
    if (up2) { await settled(null, { ms: 6000 }); const b = node('Look around'); if (b) { tapN(b); await wait(3000); await settled(null, { ms: 8000 }); }
      const g = grab(); check(!!pill(g) && !node('Look around') && inFront(), '"Look around": the hello card goes, the buying side stands'); keep(g, 'real-guest', { full: true });
      say('  the phone reads there: ' + ui().filter((x) => x.pkg === PKG && x.desc).map((x) => x.desc.replace(/\n/g, ' / ')).join(' | ').slice(0, 500));
      /* the try-out of the other map drawing (the phone draws the map itself, beside the app's pictures), where the phone is new enough:
         asked for on the count card, the app opened again, the map looked at, and turned off again. Last of all, so that nothing else hangs on it */
      if (sdk >= 34) { try {
        const eng = () => [...new Set(String(soft('logcat -d -v raw') || '').split('\n').filter((l) => /Impeller rendering backend|mapdirect\|/.test(l)).map((l) => l.trim().slice(0, 90)))].slice(-5).join(' | ');
        const kinds = (g) => { const s = new Set(); for (let y = Math.round(g.height * 0.32); y < g.height * 0.62; y += 5) for (let x = 0; x < g.width; x += 5) { const c = at(g, x, y); s.add((c[0] >> 4) + ',' + (c[1] >> 4) + ',' + (c[2] >> 4)); } return s.size; };
        const hold = async () => { const m = menuBtn(); if (!m) return false; tapN(m); await wait(1800); await settled(null, { ms: 5000 }); const f = node(/^Stafly Search · /); if (!f) return false;
          const x = Math.round((f.b[0] + f.b[2]) / 2), y = Math.round((f.b[1] + f.b[3]) / 2); shell(`input swipe ${x} ${y} ${x} ${y} 900`); await wait(1500); return true; };
        say('  the engine says: ' + eng()); const k0 = kinds(grab());
        if (await hold()) { keep(grab(), 'count-card', { full: true }); check(!node(/Map drawing/), 'the count card comes when the foot of the menu is held; the try-out line is not there by itself');
          { /* (the phone may read the whole card as one thing: the head is pressed where it stands, at the top left) */ const g = grab(), x = Math.round(g.width * 0.3), y = Math.round(g.height * 0.078); shell(`input swipe ${x} ${y} ${x} ${y} 900`); await wait(1200); } keep(grab(), 'count-card-more', { full: true }); const line = await seek(/Map drawing: the usual way/); check(!!line, 'the head of the card held: the line for the map drawing shows');
          if (line) { tapN(line); await wait(1500); check(!!node(/the new way, from the next time/), 'a tap asks for the new map drawing from the next start');
            shell(`am force-stop ${PKG}`); await wait(1500); soft(`shell am start -n ${ACT}`); await wait(9000); await settled(null, { ms: 8000 }); { const b = node('Look around'); if (b) { tapN(b); await wait(3000); } } await wait(6000); await settled(null, { ms: 8000 });
            const g2 = grab(); keep(g2, 'real-direct', { full: true }); say('  the engine says after the new start: ' + eng());
            check(inFront() && !!menuBtn(), `with the new map drawing asked for the app opens again (the map's middle: ${kinds(g2)} kinds of colour, ${k0} before)`);
            if (await hold()) { const on = await seek(/Map drawing: (the new way|this phone cannot)/); keep(grab(), 'count-card-direct', { full: true }); if (on) { say('  the card says: ' + on.desc.replace(/\n/g, ' ').slice(0, 110)); tapN(on); await wait(1500); } /* turned off, the line goes away by itself (it shows only when asked for): the head is held once more to read it */ { const g = grab(), x = Math.round(g.width * 0.3), y = Math.round(g.height * 0.078); shell(`input swipe ${x} ${y} ${x} ${y} 900`); await wait(1200); } keep(grab(), 'count-card-off', { full: true }); check(!!(await seek(/Map drawing: the usual way/)), 'and a tap turns it off again'); }
            else check(false, 'the foot of the menu was not found the second time'); } }
        else check(false, 'the foot of the menu was not found to hold');
      } catch (e) { say('  (the try-out step stopped: ' + String(e && e.stack || e).slice(0, 300) + ')'); } } } }
})().catch((e) => { say('BAD stopped: ' + String(e && e.stack || e).slice(0, 600)); }).finally(() => { say(`the phone would not give its tree ${d.READS.length} times in all${d.READS.length ? ', e.g. ' + [...new Set(d.READS)].slice(0, 3).join(' | ') : ''}`); process.exit(0); });
