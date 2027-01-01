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
/* The shop's posts: one on Live, two that stay, and what buyers wrote under them, shaped as the real server sends it
   (server/search/post-talk.js). The shop's own hearts are kept apart (S.mine), as the real server keeps them by who gave them. */
const PIC = require('fs').readFileSync(__dirname + '/pic.jpg'), T0 = Date.now();
const C = (id, w, f, t, ago, more) => Object.assign({ id, w, f, shop: 0, me: 0, at: T0 - ago * 1000, t, n: 0, liked: 0, r: [] }, more || {});
Object.assign(S, { live: [{ id: 'live000001', text: 'Shawarma is hot now. Come before it finishes.', at: T0 - 120e3 }],
  posts: [{ id: 'post000002', text: 'New: chilli chicken. Try it this week.', at: T0 - 3600e3 }, { id: 'post000001', text: 'Chips and chicken, every day from 11.', at: T0 - 7200e3 }],
  said: { live000001: [C('cmt0000003', 'Bola A.', 3, 'Do you deliver to Awo Hall?', 60), C('cmt0000002', 'Bola A.', 3, 'Looks good', 70), C('cmt0000001', 'Ada O.', 5, 'How much is one?', 90, { n: 1, r: [C('cmt0000004', '', undefined, '2,000 naira. Come before it finishes.', 80, { shop: 1, me: 1 })] })], post000002: [], post000001: [] },
  likes: { live000001: 2, post000002: 1, post000001: 0 }, mine: {} });
const onePost = (p, host) => ({ id: p.id, text: p.text, at: p.at, photo: 'http://' + host + '/pic.jpg', likes: (S.likes[p.id] || 0) + (S.mine[p.id] ? 1 : 0), comments: S.said[p.id] || [], views: 0, clicks: 0 });
const TALK = [{ role: 'user', content: 'Hi, is the jollof still hot?', at: T0 - 600e3 }, { role: 'assistant', content: 'Yes, we have the Jollof rice.', at: T0 - 590e3 }, { role: 'user', content: 'Can I get two of this?', at: T0 - 300e3, live: { id: 'live000001', t: 'Shawarma is hot now. Come before it finishes.', at: T0 - 120e3 } }];
http.createServer((q, r) => { let b = ''; q.on('data', (c) => (b += c)); q.on('end', () => {
  const u = new URL(q.url, 'http://x'), p = u.pathname, say = (st, d) => { r.writeHead(st, { 'content-type': 'application/json' }); r.end(JSON.stringify(d)); };
  let d = {}; try { d = JSON.parse(b || '{}'); } catch (_) {}
  const mine = S.key && q.headers['x-stafly-key'] === S.key; S.asked.push(q.method + ' ' + p);
  if (p === '/api/search/shop/open') return say(200, { go: '/the-dashboard' });
  if (p === '/the-dashboard') { S.dash = (S.dash || 0) + 1; r.writeHead(200, { 'content-type': 'text/html' }); return r.end('<!doctype html><meta name="viewport" content="width=device-width"><title>Dashboard</title><h1>The dashboard</h1>'); }
  if (p === '/state') return say(200, { open: S.open, out: S.out, in: !!S.key, asked: S.asked, more: S.more, week: S.week, told: S.told, dash: S.dash || 0, posts: S.posts.map((x) => x.id), live: S.live.map((x) => x.id) });
  if (p === '/api/search/email/start') return say(200, d.email === 'tee@example.com' || d.email === 'sola@example.com' ? { ok: true } : { ok: true, fresh: true });
  if (p === '/api/search/email/verify') { if (d.code !== '123456') return say(400, { error: "That code isn't right. Check your email and try again." }); if (d.fresh) return say(200, { ok: true, proof: 'p' + Date.now() }); S.key = 'k' + Date.now(); S.sola = d.email === 'sola@example.com'; return say(200, S.sola ? { ok: true, signedIn: true, key: S.key, phone: '+234 903 *** 4004', name: 'Sola', hk: 'awo', email: d.email } : { ok: true, signedIn: true, key: S.key, phone: '+234 903 *** 3003', name: 'Tee', hk: 'moremi', email: 'tee@example.com', sid: 'g1' }); }
  if (p === '/api/search/signout') { S.key = ''; return say(200, { ok: true }); }
  if (p === '/api/search/me') return say(200, mine ? (S.sola ? { signedIn: true, name: 'Sola', hk: 'awo', email: 'sola@example.com' } : { signedIn: true, name: 'Tee', hk: 'moremi', email: 'tee@example.com', sid: 'g1' }) : { signedIn: false });
  if (p === '/api/search/shop') return mine ? say(200, { shop: S.sola ? null : { name: 'Mama Tee Foods' } }) : say(401, { error: 'Please sign in first.', signin: true });
  /* the buying side: no real shops here, the app shows its made-up ones */
  if (p === '/api/search/shops') return say(200, { shops: [] });
  if (p === '/logo.jpg' || p === '/cover.jpg') { r.writeHead(200, { 'content-type': 'image/jpeg', 'cache-control': 'max-age=3600' }); return r.end(require('fs').readFileSync(__dirname + p)); }
  if (p === '/pic.jpg') { r.writeHead(200, { 'content-type': 'image/jpeg', 'cache-control': 'max-age=3600' }); return r.end(PIC); }
  /* likes and comments under a post: the shop reads and writes them with its own key, as on the real server */
  if (p === '/api/search/live') return say(200, { at: Date.now(), posts: {}, liked: mine ? Object.keys(S.mine).filter((k) => S.mine[k]) : [], answers: [] });
  { const m = /^\/api\/search\/live\/g1\/([a-z0-9]+)\/(comments|like)(?:\/([a-z0-9]+)\/delete)?$/.exec(p);
    if (m) { const id = m[1], L = S.said[id]; if (!L) return say(404, { error: 'This post is gone.', gone: true });
      if (q.method === 'GET') return say(200, { at: Date.now(), likes: S.likes[id] || 0, liked: S.mine[id] ? 1 : 0, comments: L.map((c) => Object.assign({}, c, { liked: S.mine[id + '~' + c.id] ? 1 : 0, r: c.r.map((a) => Object.assign({}, a, { liked: S.mine[id + '~' + a.id] ? 1 : 0 })) })) });
      if (!mine) return say(401, { error: 'Please sign in again.', signin: true });
      if (m[2] === 'like') { const k = id + (d.c ? '~' + d.c : ''); S.mine[k] = !!d.on; S.told.like = k + ' ' + (d.on ? 'on' : 'off'); return say(200, { ok: true, likes: d.c ? 0 : S.likes[id] || 0 }); }
      if (m[3]) { const i = L.findIndex((c) => c.id === m[3]); if (i >= 0) L.splice(i, 1); else L.forEach((c) => { const j = c.r.findIndex((a) => a.id === m[3]); if (j >= 0) c.r.splice(j, 1); }); S.told.unsay = m[3]; return say(200, { ok: true }); }
      const c = C(String(d.id), '', undefined, String(d.t || ''), 0, { shop: 1, me: 1 }), up = d.to && L.find((x) => x.id === d.to); if (up) up.r.push(c); else L.unshift(c); S.told.say = (d.to ? d.to + ' ' : '') + c.t; return say(200, { ok: true, id: c.id, w: '', at: c.at }); } }
  if (!p.startsWith('/api/search/seller/')) return say(404, { error: 'Not found.' });
  if (S.sola) return say(404, { error: 'No shop.' });
  if (!mine) return say(401, { error: "Please sign in with your shop's account.", signin: true });
  if (p.endsWith('/desk')) return say(200, { shop: { sid: 'g1', name: 'Mama Tee Foods', tagline: '', about: '', contact: '', whatsapp: '2340000000021', spot: 'Shop 4', pickAt: '', logo: 'http://' + q.headers.host + '/logo.jpg', cover: 'http://' + q.headers.host + '/cover.jpg', kind: null, guess: 'food', menuCats: ['Rice', 'Swallow', 'Drinks'], followers: 3, fans: true, public: true, approval: 'approved', missing: ['bank'] }, open: S.open,
    hours: { open: 540, close: 1260, days: S.week ? S.week.map((x) => x.day) : [0, 1, 2, 3, 4, 5, 6], week: S.week ? S.week.map((x) => ({ day: x.day, o: x.open, c: x.close })) : undefined }, delivery: { on: true, fee: 300, zones: null, rest: null, pickup: true }, items: items(),
    ai: { name: 'Amara', about: '', policies: '', faqs: [], tone: 'friendly', never: '', fuPay: true, fuNudge: true, brief: true }, live: S.live.map((x) => onePost(x, q.headers.host)), posts: S.posts.map((x) => onePost(x, q.headers.host)), reviews: reviews(), rating: { n: 1, avg: 5 } });
  if (p.endsWith('/items') && q.method === 'POST') { if (!S.more.some((x) => x[0] === d.key)) S.more.push([d.key, d.name, d.price, d.category || '']); return say(200, { ok: true }); }
  { const m = /\/reviews\/(r\d)\/(show|hide|reply)$/.exec(p); if (m) { S.rev[m[1]] = Object.assign(S.rev[m[1]] || {}, m[2] === 'reply' ? { reply: String(d.text || '') } : { st: m[2] }); S.told.review = m[1] + ' ' + m[2]; return say(200, { ok: true }); } }
  if (p.endsWith('/hours')) { S.week = d.week; return say(200, { ok: true, hours: {} }); }
  if (p.endsWith('/followers')) return say(200, { total: 0, people: [] });
  if (p.endsWith('/payouts')) return say(200, { payout: { set: false }, settlements: [], paid: [] });
  if (p.endsWith('/payouts/banks')) return say(200, { banks: [{ code: '044', name: 'Access Bank' }, { code: '058', name: 'Guaranty Trust Bank' }] });
  if (/\/(settings|profile|ai|cats)$/.test(p)) { S.told[p.split('/').pop()] = d; return say(200, { ok: true }); }
  if (p.endsWith('/money')) return say(200, MONEY);
  if (p.endsWith('/orders')) return say(200, { orders: [] });
  if (p === '/api/search/chats') return say(200, { chats: [] });
  if (p.endsWith('/chats')) return say(200, { customers: [{ phone: 'web_b2349051110001', first_contact: new Date(T0 - 600e3).toISOString(), last_contact: new Date(T0 - 300e3).toISOString(), last_activity: new Date(T0 - 300e3).toISOString(), message_count: '3', last_message_role: 'user', last_message_preview: 'Can I get two of this?', channel: 'web' }] });
  if (p.endsWith('/chat/send')) { TALK.push({ role: 'assistant', by: 'owner', content: String(d.message || ''), at: Date.now() }); S.told.sent = (S.told.sent || 0) + 1; return say(200, { ok: true }); }
  if (p.endsWith('/chat')) return say(200, { history: u.searchParams.get('phone') === 'web_b2349051110001' ? TALK : [] });
  { const m = /\/live\/([a-z0-9]+)\/down$/.exec(p); if (m) { for (const k of ['live', 'posts']) S[k] = S[k].filter((x) => x.id !== m[1]); delete S.said[m[1]]; S.told.down = m[1]; return say(200, { ok: true }); } }
  if (p.endsWith('/live/photo')) return say(200, { ok: true, pid: 'pic1' });
  if (p.endsWith('/live') && q.method === 'POST') { const x = { id: 'new' + Date.now().toString(36), text: String(d.text || ''), at: Date.now() }; S.said[x.id] = []; (d.kind === 'post' ? S.posts : S.live).unshift(x); S.told.post = (d.kind === 'post' ? 'post ' : 'live ') + x.text; return say(200, { ok: true, id: x.id }); }
  if (p.endsWith('/open')) { S.open = !!d.open; return say(200, { ok: true, open: S.open }); }
  if (p.endsWith('/items/sold-out')) { S.out[d.key] = !!d.soldOut; return say(200, { ok: true }); }
  say(404, { error: 'Not found.' }); }); }).listen(3120, '0.0.0.0', () => console.log('mock server on 3120'));
