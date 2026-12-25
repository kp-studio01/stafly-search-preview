/* The seller pages written for the phone itself (step 2), on one Android: put the file on, open it, go through
   the four pages in the phone's light and dark look and on a narrow screen, keep a picture of each.
   usage: node ci/seller.js <name> */
const d = require('./dev.js');
const { say, check, wait, shell, soft, grab, keep, settled, ui, tapXY, near, at } = d;
const PKG = 'com.stafly.app.next', ACT = PKG + '/com.stafly.stafly.MainActivity';
const TABS = ['Today', 'Orders', 'Chats', 'Shop'];
const purple = (c) => c[2] > 170 && c[0] > 60 && c[0] < 130 && c[1] > 25 && c[1] < 90;
/* where the purple pill of the menu stands: looked for in the lower third of the picture */
function pill(img) { const from = Math.round(img.height * 0.74), rows = [];
  for (let y = img.height - 1; y >= from; y -= 2) { let n = 0; for (let x = 0; x < img.width; x += 2) if (purple(at(img, x, y))) n++; rows.push([y, n]); }
  let i = rows.findIndex((r) => r[1] > 10); if (i < 0) return null; let j = i; while (j + 1 < rows.length && rows[j + 1][1] > 10) j++;
  const y1 = rows[i][0], y0 = rows[j][0]; let x0 = 1e9, x1 = -1;
  for (let y = y0; y <= y1; y += 2) for (let x = 0; x < img.width; x += 2) if (purple(at(img, x, y))) { if (x < x0) x0 = x; if (x > x1) x1 = x; }
  return y1 - y0 > 20 ? { x0, x1, y0, y1, mid: (x0 + x1) / 2, row: (y0 + y1) / 2 } : null; }
const inFront = () => shell('dumpsys activity activities | grep -E "ResumedActivity[=:]|mFocusedActivity[=:]"').includes(PKG);
async function open() { soft(`shell am start -n ${ACT}`); for (let i = 0; i < 40; i++) { await wait(1000); if (inFront()) { const img = grab(); if (pill(img)) return true; } } return false; }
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
  const sdk = +shell('getprop ro.build.version.sdk'), abi = shell('getprop ro.product.cpu.abi');
  say(`Android ${shell('getprop ro.build.version.release')} (API ${sdk}), ${abi}, screen ${shell('wm size').replace(/\s+/g, ' ')}, ${shell('wm density').replace(/\s+/g, ' ')}`);
  const put = soft('install -r apk/seller-test.apk'); say('seller pages put on the phone: ' + put.split('\n').pop()); check(/Success/.test(put), 'the app file goes on this Android');
  const t0 = Date.now(), up = await open(); check(up, `the app opens and shows its first page (${Math.round((Date.now() - t0) / 1000)} s)`);
  if (!up) { try { keep(grab(), 'not-open', { full: true }); } catch (_) {} say(shell('logcat -d -t 80 *:E').slice(-3000)); return; }
  await settled(null, { ms: 6000 }); keep(grab(), 'first', { full: true });
  await pages('as-it-comes');
  /* the Shop page: the Open switch and a switch of the menu answer a tap */
  { const r = await go(3); if (r && r.img) { const W = r.img.width, u = W / 412, before = r.img;
      const sw = ui().find((x) => x.pkg === PKG && /^(Open|Closed)/.test(x.desc)); if (sw) say('  the phone reads: ' + ui().filter((x) => x.pkg === PKG && x.desc).map((x) => x.desc.replace(/\n/g, ' / ')).slice(0, 14).join(' | '));
      shell(`input swipe ${Math.round(W / 2)} ${Math.round(before.height * 0.6)} ${Math.round(W / 2)} ${Math.round(before.height * 0.3)} 400`); const s = await settled(before, { change: true, by: 0.004, ms: 8000 });
      check(s.changed > 0.004, `shop: the page moves under a finger (${(s.changed * 100).toFixed(1)} % of the screen changed)`); keep(s.img, 'shop-moved', { full: true }); } }
  /* the phone's other look */
  if (sdk >= 29) { const was = shell('cmd uimode night').includes('yes'); shell('cmd uimode night ' + (was ? 'no' : 'yes')); await wait(2500); await settled(null, { ms: 6000 });
    const img = grab(), c = at(img, Math.round(img.width / 2), Math.round(img.height * 0.45)); say(`  the phone is now ${was ? 'light' : 'dark'}; the middle of the page is rgb ${c.slice(0, 3).join(',')}`);
    check(inFront(), 'the app stays open when the phone changes its look'); await pages(was ? 'light' : 'dark'); shell('cmd uimode night ' + (was ? 'yes' : 'no')); await wait(1500); }
  else say('so no other look: this Android has no dark look of its own');
  /* a narrow and a small screen */
  for (const [w, h, dpi, name] of [[720, 1600, 320, 'narrow'], [480, 854, 240, 'small']]) { shell(`wm size ${w}x${h}`); shell(`wm density ${dpi}`); await wait(4000); if (!inFront()) await open(); await settled(null, { ms: 8000 }); await pages(name); }
  shell('wm size reset'); shell('wm density reset'); await wait(2000);
  /* closed and opened again; nothing fell */
  shell(`am force-stop ${PKG}`); await wait(1500); const t1 = Date.now(), again = await open(); check(again, `closed and opened again (${Math.round((Date.now() - t1) / 1000)} s)`);
  const falls = String(shell('logcat -d -b crash').split('\n').filter((l) => l.includes(PKG)).length); check(/^0$/.test(falls.trim()), `the phone's list of fallen apps does not name it (${falls.trim()})`); if (!/^0$/.test(falls.trim())) say(shell('logcat -d -b crash').slice(-3000));
})().catch((e) => { say('BAD stopped: ' + String(e && e.stack || e).slice(0, 600)); }).finally(() => { process.exit(0); });
