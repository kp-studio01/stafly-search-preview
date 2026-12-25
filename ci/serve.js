// serve.js: gives the test pages to the phone (which reaches this computer as its own localhost:8000).
// /ci/late.html fails the first time it is asked for and is the test page after that ("a page that does not come").
// /ci/boot.html is the real page's own opening screen and nothing else: cut out of the real page when it is asked for, so
// it is never an old copy. Nothing lets go of it, so it stands still for as long as a test wants to look at it.
'use strict';
const fs = require('fs'), http = require('http'), https = require('https');
const REAL = 'https://kp-studio01.github.io/stafly-search-preview/v12/next/';
let late = 0, bootPage = null;

const get = (url, left = 3) => new Promise((yes, no) => { https.get(url, { headers: { 'user-agent': 'Mozilla/5.0' } }, (r) => {
  if (r.statusCode >= 300 && r.statusCode < 400 && r.headers.location && left) { r.resume(); return get(new URL(r.headers.location, url).href, left - 1).then(yes, no); }
  if (r.statusCode !== 200) { r.resume(); return no(new Error('the real page answered ' + r.statusCode)); }
  const parts = []; r.on('data', (c) => parts.push(c)); r.on('end', () => yes(Buffer.concat(parts).toString('utf8'))); r.on('error', no); }).on('error', no); });

/* the whole of one element, from its opening tag at `from` to the closing tag that belongs to it */
function whole(html, from, tag) { const re = new RegExp('<(/?)' + tag + '\\b', 'g'); re.lastIndex = from; let depth = 0, m;
  while ((m = re.exec(html))) { depth += m[1] ? -1 : 1; if (!depth) return html.slice(from, html.indexOf('>', m.index) + 1); } return null; }

function cutBoot(html) {
  const css = html.indexOf('<style id="boot-css">'), box = html.indexOf('<div id="boot"');
  if (css < 0 || box < 0) throw new Error('the real page has no opening screen where it used to be');
  const style = html.slice(css, html.indexOf('</style>', css) + 8), div = whole(html, box, 'div');
  if (!div) throw new Error('the opening screen of the real page has no end');
  /* the small script right after the looks: it chooses the light or dark opening screen */
  const after = html.slice(css + style.length, css + style.length + 600), sc = /^\s*<script>[^<]*boot-[^<]*<\/script>/.exec(after);
  const view = /<meta[^>]+name=["']viewport["'][^>]*>/i.exec(html), fonts = html.match(/<link[^>]+fonts\.(googleapis|gstatic)\.com[^>]*>/gi) || [];
  return '<!doctype html><html lang="en"><head><meta charset="utf-8">' + (view ? view[0] : '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">') +
    '<title>The opening screen</title>' + fonts.join('') + '<style>html,body{margin:0;height:100%;background:#121214}html.boot-light,html.boot-light body{background:#F5F5F6}</style>' +
    style + (sc ? sc[0] : '') + '</head><body>' + div + '</body></html>'; }

http.createServer((q, s) => { const u = q.url.split('?')[0]; if (u === '/ci/late.html' && !late++) { s.writeHead(404); return s.end('not yet'); }
  const html = (code, data) => { s.writeHead(code, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }); s.end(data); };
  if (u === '/ci/boot.html') { (bootPage ? Promise.resolve(bootPage) : get(REAL).then((h) => (bootPage = cutBoot(h)))).then((p) => html(200, p), (e) => html(500, 'no opening screen: ' + e.message)); return; }
  fs.readFile(u === '/ci/late.html' ? 'ci/apptest.html' : '.' + u, (e, data) => { if (e) { s.writeHead(404); return s.end('none'); }
    s.writeHead(200, { 'content-type': /\.html$/.test(u) ? 'text/html; charset=utf-8' : 'application/octet-stream', 'cache-control': 'no-store' }); s.end(data); }); }).listen(+process.env.PORT || 8000);
