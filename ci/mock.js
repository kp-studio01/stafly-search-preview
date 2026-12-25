/* A stand-in for Stafly's server on the test computer (the phone reaches it as http://10.0.2.2:3120): the few
   addresses the seller pages use, with answers shaped like the real ones. The code for tee@example.com is 123456.
   GET /state says what the switches were set to. */
const http = require('http');
const S = { open: true, out: {}, key: '', asked: [], more: [], week: null, told: {}, rev: {} };
/* nine things with categories, so that the Shop page shows its search box, its filter and "See all"; a new one comes first, as on the real server */
const BASE = [['moimoi', 'Moi moi', 700, ''], ['suya', 'Suya', 2000, ''], ['jollof', 'Jollof rice', 1500, 'Rice'], ['fried', 'Fried rice', 1600, 'Rice'], ['eba', 'Eba', 800, 'Swallow'], ['amala', 'Amala', 900, 'Swallow'], ['zobo', 'Zobo', 500, 'Drinks'], ['chapman', 'Chapman', 1000, 'Drinks'], ['puff', 'Small chops', 400, '']];
const items = () => S.more.slice().reverse().concat(BASE).map(([key, name, price, cat]) => ({ key, name, price, desc: '', cat: cat || '', imgs: [], out: !!S.out[key] }));
/* a week of sales shaped like the real answer, so that Insights draws its chart */
const span = (labels, sums) => ({ total: sums.reduce((a, b) => a + b, 0), online: 14900, orders: 6, prev: 12000, prevOrders: 4, customers: 5, fresh: 4, back: 20, prevBack: 0, series: labels.map((l, i) => [l, sums[i]]),
  best: [{ key: 'suya', name: 'Suya', n: 4, amt: 8000, s: sums.map((v) => Math.round(v * 0.4)) }, { key: 'jollof', name: 'Jollof rice', n: 5, amt: 7500, s: sums.map((v) => Math.round(v * 0.35)) }, { key: 'moimoi', name: 'Moi moi', n: 5, amt: 3500, s: sums.map((v) => Math.round(v * 0.25)) }], src: { search: 4, chat: 1, hand: 1 }, hrs: [['3pm', 1], ['6pm', 5]] });
const MONEY = { days: { 1: span(['9am', '12pm', '3pm', '6pm'], [0, 3300, 2000, 9600]), 7: span(['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Today'], [0, 0, 0, 2000, 0, 3300, 14900]), 30: span(Array.from({ length: 30 }, (_, i) => (i === 29 ? 'Today' : String(i + 1))), Array.from({ length: 30 }, (_, i) => (i % 4 === 0 ? 1500 + i * 100 : i === 29 ? 14900 : 0))) }, any: true, customers: [], more: false, paid: [] };
const reviews = () => [{ id: 'r1', name: 'Ada Okafor', n: 5, text: 'Hot and tasty, and it came fast.', tags: ['Tasty', 'Fast'], at: new Date(Date.now() - 7200e3).toISOString(), reply: '', st: 'show' }, { id: 'r2', name: 'Chidi Eze', n: 2, text: 'It was cold when I picked it up.', tags: [], at: new Date(Date.now() - 172800e3).toISOString(), reply: '', st: 'wait' }].map((r) => Object.assign(r, S.rev[r.id] || {}));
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
  if (p.endsWith('/desk')) return say(200, { shop: { sid: 'g1', name: 'Mama Tee Foods', tagline: '', about: '', contact: '', whatsapp: '2340000000021', spot: 'Shop 4', pickAt: '', logo: '', cover: '', kind: null, guess: 'food', menuCats: ['Rice', 'Swallow', 'Drinks'], followers: 3, fans: true, missing: ['bank'] }, open: S.open,
    hours: { open: 540, close: 1260, days: S.week ? S.week.map((x) => x.day) : [0, 1, 2, 3, 4, 5, 6], week: S.week ? S.week.map((x) => ({ day: x.day, o: x.open, c: x.close })) : undefined }, delivery: { on: true, fee: 300, zones: null, rest: null, pickup: true }, items: items(),
    ai: { name: 'Amara', about: '', policies: '', faqs: [], tone: 'friendly', never: '', fuPay: true, fuNudge: true, brief: true }, live: [], reviews: reviews(), rating: { n: 1, avg: 5 } });
  if (p.endsWith('/items') && q.method === 'POST') { if (!S.more.some((x) => x[0] === d.key)) S.more.push([d.key, d.name, d.price, d.category || '']); return say(200, { ok: true }); }
  { const m = /\/reviews\/(r\d)\/(show|hide|reply)$/.exec(p); if (m) { S.rev[m[1]] = Object.assign(S.rev[m[1]] || {}, m[2] === 'reply' ? { reply: String(d.text || '') } : { st: m[2] }); S.told.review = m[1] + ' ' + m[2]; return say(200, { ok: true }); } }
  if (p.endsWith('/hours')) { S.week = d.week; return say(200, { ok: true, hours: {} }); }
  if (p.endsWith('/followers')) return say(200, { total: 0, people: [] });
  if (p.endsWith('/payouts')) return say(200, { payout: { set: false }, settlements: [], paid: [] });
  if (p.endsWith('/payouts/banks')) return say(200, { banks: [{ code: '044', name: 'Access Bank' }, { code: '058', name: 'Guaranty Trust Bank' }] });
  if (/\/(settings|profile|ai|cats)$/.test(p)) { S.told[p.split('/').pop()] = d; return say(200, { ok: true }); }
  if (p.endsWith('/money')) return say(200, MONEY);
  if (p.endsWith('/orders')) return say(200, { orders: [] });
  if (p.endsWith('/chats')) return say(200, { customers: [] });
  if (p.endsWith('/open')) { S.open = !!d.open; return say(200, { ok: true, open: S.open }); }
  if (p.endsWith('/items/sold-out')) { S.out[d.key] = !!d.soldOut; return say(200, { ok: true }); }
  say(404, { error: 'Not found.' }); }); }).listen(3120, '0.0.0.0', () => console.log('mock server on 3120'));
