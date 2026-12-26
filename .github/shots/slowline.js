// slowline.js: a slow network between a phone and the world. It is a proxy (a browser asks it for a tunnel to each https address), and everything in all tunnels shares ONE line, as on a phone's own network.
// require('./slowline.js')(port) gives: set(kbit per second, round trip in ms) (0 = as quick as it can), hold(true/false) = nothing moves and nobody says so (a dead spot), dead() = the tunnels that are open now stay silent for ever, new ones work (a router that forgot them), drop() = they are cut and everybody knows it, hosts() = what went to and fro, address by address, since the last fresh()
const net = require('net'), http = require('http');
module.exports = (port, only) => {
  let KB = 0, MS = 0, held = false, H = {}, last = Date.now(); const T = new Set(), PIECE = 1400, FULL = 49152;
  const h = (n) => H[n] || (H[n] = { down: 0, up: 0, tunnels: 0 });
  const way = (t, from, to, dir) => { const w = { t, q: [], n: 0, dir, from, to }; from.on('data', (b) => { if (t.dead) return; w.q.push(b); w.n += b.length; if (w.n > FULL) from.pause(); }); from.on('end', () => { w.end = true; }); return w; };
  const pass = (w, max) => { const b = w.q[0], c = b.length <= max ? w.q.shift() : (w.q[0] = b.subarray(max), b.subarray(0, max)); w.n -= c.length; if (w.n < FULL / 2 && w.from.isPaused()) w.from.resume(); h(w.t.host)[w.dir] += c.length; const go = () => { if (!w.t.dead && !w.to.destroyed) w.to.write(c); }; if (MS) setTimeout(go, MS / 2); else go(); return c.length; };
  const tick = setInterval(() => { const now = Date.now(), dt = Math.min(60, now - last) / 1000; last = now; if (held) return;
    for (const dir of ['down', 'up']) { let left = KB ? KB * 125 * dt * (dir === 'up' ? .5 : 1) + (tick['over' + dir] || 0) : 1e12, L = [...T].map((t) => t[dir]).filter((w) => w.q.length && !w.t.dead);
      while (L.length && left > 0) { for (const w of L) { if (left <= 0) break; left -= pass(w, KB ? PIECE : 1 << 20); } L = L.filter((w) => w.q.length); } tick['over' + dir] = KB ? Math.min(0, left) : 0; }
    for (const t of T) for (const w of [t.down, t.up]) if (w.end && !w.q.length && !w.shut && !t.dead) { w.shut = true; setTimeout(() => { try { w.to.end(); } catch (_) {} }, MS / 2 + 20); } }, 10);
  const s = http.createServer((q, r) => { r.writeHead(501); r.end(); });
  s.on('connect', (q, a, head) => { const [name, p] = q.url.split(/:(?=\d+$)/), t = { host: name }; a.on('error', () => {}); if (only && !only.test(name)) { h(name + ' (refused)').tunnels++; a.end('HTTP/1.1 403 no\r\n\r\n'); return; }
    const from = Date.now(), b = net.connect(+p, name === 'localhost' ? '127.0.0.1' : name, () => { const open = () => { if (held) return setTimeout(open, 200); a.write('HTTP/1.1 200 ok\r\n\r\n'); if (head && head.length) b.write(head); t.up = way(t, a, b, 'up'); t.down = way(t, b, a, 'down'); T.add(t); h(name).tunnels++; }; setTimeout(open, Math.max(0, MS - (Date.now() - from))); });
    const off = () => { T.delete(t); a.destroy(); b.destroy(); }; b.on('error', off); a.on('close', off); b.on('close', () => setTimeout(() => { if (!t.dead) off(); }, 3000 + MS)); });
  s.listen(port, '0.0.0.0');
  return { set: (kb, ms) => { KB = kb; MS = ms; }, hold: (on) => { held = !!on; }, dead: () => { let n = 0; for (const t of T) { t.dead = true; n++; } return n; }, drop: () => { for (const t of [...T]) { t.up.from.destroy(); t.up.to.destroy(); T.delete(t); } }, hosts: () => H, fresh: () => { H = {}; }, close: () => { clearInterval(tick); s.close(); for (const t of T) { try { t.up.from.destroy(); t.up.to.destroy(); } catch (_) {} } } }; };
