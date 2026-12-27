// bars39.js: a browser whose own bars stand at the bottom of the screen (Chrome's new bar with Home, New tab and Menu; the address at the bottom): what it tells about itself and its keyboard, and does everything that stands on the keyboard still stand right on it?
module.exports = async (p0, name, { adb, say, verdict, tap, place, wait, ime, imeTop, at }) => {
  const until = async (f, ms = 6000) => { for (let t = 0; t < ms; t += 250) { if (await f()) return true; await wait(250); } return false; };
  const walk = async (p, tag, all) => {
    const js = (f, a) => p.evaluate(f, a), shot = (k) => adb(`exec-out screencap -p > shots/android-${name}-b-${tag}-${k}.png`), go = async (q, ms = 3000) => { await js((q) => { m2Nav(q); }, q); await wait(ms); };
    await js(() => { localStorage.setItem('stafly_user', JSON.stringify({ name: 'Tolu', wa: '08031234567', phone: '08031234567', hk: 'awo' })); localStorage.setItem('stafly_key', 'x'); localStorage.setItem('stafly_vid', 'v123456789012'); });
    await p.reload({ timeout: 120000 }); await p.waitForFunction(() => !document.getElementById('boot') && !!window.m2Nav, null, { timeout: 120000 }); await wait(4500);
    /* everything the browser says: about the window, the phone's strip, the keyboard; and when */
    await js(() => { const K = navigator.virtualKeyboard, V = visualViewport, L = window.__B = []; let t0 = 0;
      const q = (n) => { const e = document.createElement('i'); e.style.cssText = 'position:fixed;visibility:hidden;padding-bottom:env(' + n + ',999px)'; document.body.append(e); const h = parseFloat(getComputedStyle(e).paddingBottom); e.remove(); return h === 999 ? 'unknown' : Math.round(h * 10) / 10; };
      const r = () => K ? [K.boundingRect.x, K.boundingRect.y, K.boundingRect.width, K.boundingRect.height].map(Math.round).join(',') : '-';
      window.__say = () => `inner ${innerWidth}x${innerHeight} outer ${outerWidth}x${outerHeight} seen ${Math.round(V.width)}x${Math.round(V.height)}+${Math.round(V.offsetTop)} x${V.scale.toFixed(3)} screen ${screen.width}x${screen.height} free ${screen.availWidth}x${screen.availHeight} from ${screenX},${screenY} strip ${q('safe-area-inset-bottom')} at most ${q('safe-area-max-inset-bottom')} keyboard ${r()} over ${!!K && K.overlaysContent} | line ${Math.round(KEYS.line)} tall ${KEYS.h} | the page starts at ${window.__top}`;
      addEventListener('pointerdown', (e) => { t0 = performance.now(); window.__top = (e.screenY - e.clientY * screen.width / innerWidth).toFixed(1); }, true);
      const n = (w) => () => { if (L.length < 40) L.push(`${Math.round(performance.now() - t0)} ${w} ${innerHeight} ${Math.round(V.height)} ${q('safe-area-inset-bottom')} ${r()}`); };
      if (K) K.addEventListener('geometrychange', n('geo')); addEventListener('resize', n('size')); V.addEventListener('resize', n('vv')); });
    await place(p); await wait(1200); say(`  ${tag}, at rest: ` + await js(() => __say())); await go({ t: 'live' }); shot('rest');
    const [D, T] = at(), real = () => { const it = ime() ? imeTop() : 0; return it ? Math.round((it - T) / D) : 0; }, foot = (s) => js((s) => { const e = [...document.querySelectorAll(s)].find((x) => x.getClientRects().length); return e ? Math.round(e.getBoundingClientRect().bottom) : -1; }, s), told = async () => (await js(() => __B.splice(0))).join(' / ');
    const one = async (a, field, bar, k, free) => { await told(); const was = await foot(bar); await tap(p, field); const came = await until(() => ime(), 7000); await wait(2600); const f = await foot(bar), K = real(); verdict(`${tag}, ${a}: it stands right on the keyboard`, came && f <= K && (free || f >= K - 45), `its foot ${was} to ${f}, the keyboard from ${K || '(none)'}`); shot(k);
      say('    now: ' + await js(() => __say())); say('    told: ' + await told()); adb('shell input keyevent 4'); await until(() => !ime(), 5000); await wait(1500); say('    after Back: ' + (await foot(bar)) + ' | ' + await js(() => __say())); say('    told: ' + await told()); };
    await tap(p, '#mPage [data-lvsay]'); await wait(3000); await one('the comments', '#lvC textarea', '#lvC .lc-b', 'comments'); await one('the comments again', '#lvC textarea', '#lvC .lc-b', 'comments2'); await js(() => { lvSayClose(); }); await wait(1500);
    if (all) { await tap(p, '#askB .ab i'); await wait(2500); await one('Ask shops', '#askP textarea', '#askP .ask-c', 'ask'); await js(() => { askClose(); }); await wait(1500);
      await tap(p, '#mPage [data-lvmenu]'); await wait(2500); await tap(p, '#svCm [data-pm=report]'); await wait(1800); await one('What is wrong', '#svCm [data-pmwhy=other]', '#svCm [data-pm=send]', 'report'); await js(() => { svSheet.close(); }); await wait(1500);
      await go({ t: 'places' }); await one('the search', '#mPage #mQ', '#mPage #mQ', 'search', 1); }
    await go({ t: 'live', s: 'talk', id: 'tomi' }); await one('a chat', '#mMsg', '#mSub .wa-bar', 'chat'); await one('the chat again', '#mMsg', '#mSub .wa-bar', 'chat2');
  };
  await walk(p0, 'a tab', true); if (process.env.TRY) return;
  /* the same page, opened by a tap on a link in another app (WhatsApp) */
  const c = p0.context(), P = c.waitForEvent('page', { timeout: 40000 }), url = p0.url().split('&')[0]; adb(`shell am start -a android.intent.action.VIEW -d '${url}' -p ${process.env.PKG || 'com.android.chrome'}`); const p = await P; await p.waitForFunction(() => !document.getElementById('boot') && !!window.m2Nav, null, { timeout: 120000 }); await wait(4000); await walk(p, 'from a link', false);
};
