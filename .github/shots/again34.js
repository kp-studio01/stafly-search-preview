// again34.js: the keyboard was put away with the phone's Back and the same field is tapped again: does it come, for every kind of field? The search of a page, the search of all items, an address, a longer text, what stands on the keyboard, a chat, and the seller's own fields. With the made-up shops
module.exports = async (p, name, { adb, say, verdict, tap, place, wait, ime }) => {
  const js = (f, a) => p.evaluate(f, a), until = async (f, ms = 5000) => { for (let t = 0; t < ms; t += 200) { if (await f()) return true; await wait(200); } return false; }, shot = (k) => adb(`exec-out screencap -p > shots/android-${name}-g-${k}.png`);
  const ears = () => js(() => { window.__E = []; window.__E0 = performance.now(); if (window.__ears) return; window.__ears = 1; const n = (e) => e && e.tagName ? e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') : 'the page', put = (k, e) => { if (window.__E.length < 40) window.__E.push(Math.round(performance.now() - window.__E0) + ' ' + k + (e ? ' ' + n(e.target) : '')); };
    ['pointerdown', 'pointerup', 'pointercancel', 'click', 'focusin', 'focusout'].forEach((k) => addEventListener(k, (e) => put(k, e), true)); visualViewport.addEventListener('resize', () => put('seen ' + Math.round(visualViewport.height))); });
  const heard = async () => ((await js(() => window.__E)) || []).join(' / ').slice(0, 400) || 'nothing', cursor = () => js(() => { const e = document.activeElement; return e ? e.id || e.className || e.tagName : 'none'; });
  const open = async (o) => { await js((o) => { for (const [k, v] of Object.entries(o)) v ? localStorage.setItem(k, v) : localStorage.removeItem(k); }, o); await p.reload({ timeout: 120000 }); await p.waitForFunction(() => !document.getElementById('boot') && !!window.m2Nav, null, { timeout: 120000 }); await wait(5000); };
  let N = 0;
  const field = async (what, sel, go, rounds = 4) => { await js(go); await wait(2500); if (!(await js((s) => { const e = document.querySelector(s); if (!e) return false; const r = e.getBoundingClientRect(); if (r.bottom > innerHeight * .9 || r.top < 40) e.scrollIntoView({ block: 'center' }); return true; }, sel))) return verdict(what, false, 'there is no such field'); await wait(500);
    for (let i = 0; i < 3 && !ime(); i++) { await tap(p, sel); await until(() => ime(), 3500); } if (!ime()) return verdict(what, false, 'the first taps brought no keyboard'); await wait(900); shot(++N);
    let came = 0, not = 0, lost = 0; for (let i = 0; i < rounds; i++) { for (let k = 0; k < 4 && !ime(); k++) { await tap(p, sel); await until(() => ime(), 3500); } if (!ime()) { say(`    ${what}: four taps more, and still no keyboard`); break; } adb('shell input keyevent 4'); if (!(await until(() => !ime(), 5000))) { lost++; continue; } await wait(1100); const c = await cursor(); await ears(); await tap(p, sel); if (await until(() => ime(), 3500)) { came++; await wait(800); continue; }
      const h = await heard(); /pointerdown/.test(h) ? not++ : lost++; say(`    ${what}: ${/pointerdown/.test(h) ? 'NO KEYBOARD' : 'the phone lost the finger'} | the cursor before: ${c}, after: ${await cursor()} | the page heard: ${h}`); }
    if (ime()) { adb('shell input keyevent 4'); await until(() => !ime(), 5000); } await wait(700); verdict(what + ', tapped again after Back', !!came && !not, `the keyboard came ${came} times, ${not} times not, ${lost} fingers or presses lost by the phone`); };
  await open({ stafly_user: JSON.stringify({ name: 'Tolu', wa: '08031234567', phone: '08031234567', hk: 'awo' }), stafly_key: 'x', stafly_vid: 'v123456789012' }); await js(() => m2Nav({ t: 'places' })); await wait(1500); await place(p);
  await field('the search on Places', '#mPage input[type=search]', () => m2Nav({ t: 'places' }));
  await field('the search on Live', '#lvQ', () => m2Nav({ t: 'live' }));
  await field('the search of all items', '#mSub [data-allq]', () => m2Nav({ t: 'places', s: 'all', id: 'chopyard' }));
  await field('an address', '#adA', () => m2Nav({ t: 'places', s: 'hall' }));
  await field('a longer note', '#adN', () => m2Nav({ t: 'places', s: 'hall' }));
  await field('What do you need', '#mSub .ak-form textarea', () => m2Nav({ t: 'places', s: 'askNew' }));
  await field('a chat', '#mMsg', () => m2Nav({ t: 'places', s: 'talk', id: 'sole' }));
  await open({ stafly_user: '', stafly_key: '', stafly_vid: '', stafly_sellmode: '1' });
  await field('the name of a new item', '#svIn', () => m2Nav({ t: 'sShop', s: 'sAdd' }));
  await field('what a new item is', '#svId', () => m2Nav({ t: 'sShop', s: 'sAdd' }));
  await field('a new post', '#svLt', () => m2Nav({ t: 'sShop', s: 'sLive' }));
  await field('the chat with a customer', '#svMsg', () => { const L = document.querySelector('#mPage [data-svtalk]'); m2Nav({ t: 'sChats' }); setTimeout(() => { const e = document.querySelector('#mPage [data-svtalk]') || L; if (e) e.click(); }, 900); });
};
