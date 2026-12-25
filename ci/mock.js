/* A stand-in for Stafly's server on the test computer (the phone reaches it as http://10.0.2.2:3120): the few
   addresses the seller pages use, with answers shaped like the real ones. The code for tee@example.com is 123456.
   GET /state says what the switches were set to. */
const http = require('http');
const S = { open: true, out: {}, key: '', asked: [], more: [], week: null, told: {} };
const items = () => [['moimoi', 'Moi moi', 700], ['suya', 'Suya', 2000], ['jollof', 'Jollof rice', 1500]].concat(S.more).map(([key, name, price]) => ({ key, name, price, desc: '', cat: '', imgs: [], out: !!S.out[key] }));
http.createServer((q, r) => { let b = ''; q.on('data', (c) => (b += c)); q.on('end', () => {
  const u = new URL(q.url, 'http://x'), p = u.pathname, say = (st, d) => { r.writeHead(st, { 'content-type': 'application/json' }); r.end(JSON.stringify(d)); };
  let d = {}; try { d = JSON.parse(b || '{}'); } catch (_) {}
  const mine = S.key && q.headers['x-stafly-key'] === S.key; S.asked.push(q.method + ' ' + p);
  if (p === '/state') return say(200, { open: S.open, out: S.out, in: !!S.key, asked: S.asked, more: S.more, week: S.week, told: S.told });
  if (p === '/api/search/email/start') return d.email === 'tee@example.com' ? say(200, { ok: true }) : say(404, { error: "We couldn't find a Stafly account with that email. New here? Continue with WhatsApp instead." });
  if (p === '/api/search/email/verify') { if (d.code !== '123456') return say(400, { error: "That code isn't right. Check your email and try again." }); S.key = 'k' + Date.now(); return say(200, { ok: true, signedIn: true, key: S.key, phone: '+234 903 *** 3003' }); }
  if (p === '/api/search/signout') { S.key = ''; return say(200, { ok: true }); }
  if (p === '/api/search/me') return say(200, mine ? { signedIn: true, name: 'Tee', sid: 'g1' } : { signedIn: false });
  if (!p.startsWith('/api/search/seller/')) return say(404, { error: 'Not found.' });
  if (!mine) return say(401, { error: "Please sign in with your shop's account.", signin: true });
  if (p.endsWith('/desk')) return say(200, { shop: { sid: 'g1', name: 'Mama Tee Foods', tagline: '', about: '', contact: '', whatsapp: '2340000000021', spot: 'Shop 4', pickAt: '', logo: '', cover: '', kind: null, guess: 'food', menuCats: [], missing: ['bank'] }, open: S.open,
    hours: { open: 540, close: 1260, days: S.week ? S.week.map((x) => x.day) : [0, 1, 2, 3, 4, 5, 6], week: S.week ? S.week.map((x) => ({ day: x.day, o: x.open, c: x.close })) : undefined }, delivery: { on: true, fee: 300, zones: null, rest: null, pickup: true }, items: items(),
    ai: { name: 'Amara', about: '', policies: '', faqs: [], tone: 'friendly', never: '', fuPay: true, fuNudge: true, brief: true }, live: [], reviews: [], rating: { n: 0, avg: 0 } });
  if (p.endsWith('/items') && q.method === 'POST') { if (!S.more.some((x) => x[0] === d.key)) S.more.push([d.key, d.name, d.price]); return say(200, { ok: true }); }
  if (p.endsWith('/hours')) { S.week = d.week; return say(200, { ok: true, hours: {} }); }
  if (p.endsWith('/followers')) return say(200, { total: 0, people: [] });
  if (p.endsWith('/payouts')) return say(200, { payout: { set: false }, settlements: [], paid: [] });
  if (p.endsWith('/payouts/banks')) return say(200, { banks: [{ code: '044', name: 'Access Bank' }, { code: '058', name: 'Guaranty Trust Bank' }] });
  if (/\/(settings|profile|ai|cats)$/.test(p)) { S.told[p.split('/').pop()] = d; return say(200, { ok: true }); }
  if (p.endsWith('/money')) return say(200, { days: { 1: { total: 0, orders: 0 } } });
  if (p.endsWith('/orders')) return say(200, { orders: [] });
  if (p.endsWith('/chats')) return say(200, { customers: [] });
  if (p.endsWith('/open')) { S.open = !!d.open; return say(200, { ok: true, open: S.open }); }
  if (p.endsWith('/items/sold-out')) { S.out[d.key] = !!d.soldOut; return say(200, { ok: true }); }
  say(404, { error: 'Not found.' }); }); }).listen(3120, '0.0.0.0', () => console.log('mock server on 3120'));
