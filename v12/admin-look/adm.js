/* Stafly admin, Search look.
   One page app: four tabs (Today, Orders, Problems, Shops) and a Menu, inner
   pages that slide in from the right, bottom sheets, phone Back closes the top
   layer. Same server routes as the old console; the server checks every action. */
(function () {
  "use strict";
  var B = window.__ADM || {};
  var IC = window.ADM_ICONS || {}, FACES = window.ADM_FACES || [];
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function ic(n) { return '<svg class="i" viewBox="0 0 24 24" aria-hidden="true">' + (IC[n] || "") + "</svg>"; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  // ------------------------------------------------------------ who is signed in
  var ROLE = B.role || "owner";
  var PERMS = { owner: "*", partner: ["view", "approve", "revoke", "note", "connect", "pause", "team", "log", "request"], support: ["view", "approve", "note", "connect", "pause"], viewer: ["view"] };
  function can(x) { var r = PERMS[ROLE]; return r === "*" || (r && r.indexOf(x) > -1); }
  var OWNER = ROLE === "owner", PARTNER = ROLE === "partner", LEAD = OWNER || PARTNER;
  var ROLE_LABEL = { owner: "Founder", partner: "Partner", support: "Support", viewer: "Viewer" };

  // ------------------------------------------------------------ server
  var IDLE_MS = 2 * 60 * 60 * 1000, lastAct = Date.now();
  ["pointerdown", "keydown", "wheel", "touchstart"].forEach(function (e) { window.addEventListener(e, function () { lastAct = Date.now(); }, { passive: true, capture: true }); });
  setInterval(function () { if (!B.demo && Date.now() - lastAct > IDLE_MS + 30000) location.href = "/admin/login?idle=1" + location.hash; }, 30000);
  function url(p) { return B.key ? p + (p.indexOf("?") > -1 ? "&" : "?") + "key=" + encodeURIComponent(B.key) : p; }
  function call(p, o) {
    o = o || {}; o.credentials = "same-origin";
    o.headers = Object.assign({ "x-stafly-idle": String(Math.floor((Date.now() - lastAct) / 1000)) }, o.headers || {});
    return fetch(url(p), o).then(function (r) {
      if ((r.status === 401 || r.status === 403) && p.indexOf("/api/admin/console") === 0 && !B.demo) { location.href = "/admin/login" + location.hash; }
      return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) { var e = new Error(j.error || "That didn\u2019t work. Try again."); e.status = r.status; throw e; } return j; });
    });
  }
  function api(p) { return call(p); }
  function post(p, body) { return call(p, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body || {}) }); }

  // ------------------------------------------------------------ data
  var A = { list: [], settings: { approvalMode: "manual", alertPhone: "" }, media: { media: [], max: 6 }, sec: { log: [] }, team: null, me: {}, reqs: [], sess: null, ord: null, prob: null,
    tab: "today", otab: "todo", ochip: "all", ptab: "open", stab: "live", skind: "", q: "", sq: "", logTab: "all", logN: 12, boN: 10, oN: 30, bN: 30, sN: 24, pN: 24, pcN: 30, prN: 5, htab: "open", hN: 30, hp: {}, hide: false };
  try { A.hide = localStorage.getItem("stafly_adm_hide") === "1"; } catch (e) {}
  function load() {
    var none = function () { return null; };
    return Promise.all([api("/api/admin/console"),
      OWNER ? api("/api/admin/login-media").catch(function () { return { media: [], max: 6 }; }) : null,
      OWNER ? api("/api/admin/security").catch(none) : PARTNER ? api("/api/admin/log").catch(none) : null,
      LEAD ? api("/api/admin/team").catch(none) : null, api("/api/admin/me").catch(none),
      LEAD ? api("/api/admin/requests").catch(none) : null, api("/api/admin/sessions").catch(none),
      api("/api/admin/orders").catch(none), api("/api/admin/problems").catch(none), api("/api/admin/buyers").catch(none),
      !A.posts || /^(post|shop)/.test(L.sub) || Date.now() - A.poT > 60000 ? loadPosts().catch(none) : null, // the posts of every shop: once a minute is enough while nobody looks at them
      can("note") ? api("/api/admin/help").catch(none) : null])
      .then(function (r) {
        A.at = Date.now(); A.list = r[0].sellers || []; A.settings = r[0].settings || A.settings; A.media = r[1] || A.media;
        A.sec = r[2] || { log: [] }; A.team = r[3]; A.me = r[4] || A.me || {}; A.reqs = (r[5] && r[5].requests) || []; A.sess = r[6] || A.sess;
        A.ord = r[7] || A.ord || { orders: [], summary: {} }; A.prob = r[8] || A.prob || { problems: [] };
        A.join = (r[9] && r[9].buyers) || A.join || []; A.left = (r[9] && r[9].left) || A.left || []; A.help = r[11] || A.help;
      });
  }

  // ------------------------------------------------------------ small helpers
  function money(n) { return "\u20A6" + Math.round(Number(n) || 0).toLocaleString("en-US"); }
  function cash(n) { return A.hide ? "\u20A6 \u2022\u2022\u2022" : money(n); }
  function ms(t) { return typeof t === "number" ? t : Date.parse(t) || 0; }
  function ago(t) {
    var m = Math.max(0, Math.round((Date.now() - ms(t)) / 60000));
    if (m < 1) return "now"; if (m < 60) return m + " min"; var h = Math.floor(m / 60); if (h < 24) return h + " h"; var d = Math.floor(h / 24); return d + (d === 1 ? " day" : " days");
  }
  function agoLong(t) { var a = ago(t); return a === "now" ? "just now" : a + " ago"; }
  // Lagos time wherever the phone is
  function lag(t, o) { o.timeZone = "Africa/Lagos"; return new Date(ms(t)).toLocaleString("en-GB", o); }
  function hm(min) { min = min % 1440; var h = Math.floor(min / 60), m = min % 60; return (h % 12 || 12) + (m ? ":" + (m < 10 ? "0" : "") + m : "") + (h < 12 ? "am" : "pm"); }
  function clock(t) { var d = new Date(ms(t) + 3600000); return hm(d.getUTCHours() * 60 + d.getUTCMinutes()); }
  function day(t) {
    var diff = lagDay(Date.now()) - lagDay(ms(t));
    if (diff === 0) return "Today"; if (diff === 1) return "Yesterday"; if (diff === -1) return "Tomorrow";
    return lag(t, diff > 0 && diff < 7 ? { weekday: "long" } : diff < 0 && diff > -7 ? { weekday: "short" } : { day: "numeric", month: "short" });
  }
  function when(t) { return t ? lag(t, { day: "numeric", month: "short", year: "numeric" }) : "\u2014"; }
  function face(seed, cls) {
    var h = 0, t = String(seed || "");
    for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) >>> 0;
    return '<span class="fc' + (cls ? " " + cls : "") + '">' + (FACES.length ? FACES[h % FACES.length] : "") + "</span>";
  }
  // Shop picture, like Search's Places list: the shop's photo, else an icon of
  // what it sells on a quiet tile. Never letters.
  function kindKnown(s) { return !!(s && ((s.kind && TKT[s.kind]) || s.businessType === "bookable")); }
  function kindName(s) { return kindKnown(s) ? KIND[kindOf(s)] : ""; }
  function kindIcon(s) { return '<svg class="i" viewBox="0 0 24 24" aria-hidden="true">' + (kindKnown(s) ? (window.ADM_CAT || {})[kindOf(s)] || IC.sShop : IC.sShop) + "</svg>"; }
  function logo(s, size) {
    var c = "logo" + (size ? " " + size : "");
    if (s.logo) return '<span class="' + c + ' ph"><img src="' + esc(s.logo) + '" alt="" loading="lazy"></span>';
    return '<span class="' + c + '">' + kindIcon(s) + "</span>";
  }
  // the places on the Search map
  var AREA = { moremi: "Moremi Hall", awo: "Awolowo Hall", fajuyi: "Fajuyi Hall", angola: "Angola Hall", mozambique: "Mozambique Hall", etf: "ETF Hall", alumni: "Alumni Hall", pg: "Postgraduate Hall", sub: "SUB", buka: "New Buka", health: "Health Centre", oduduwa: "Oduduwa Hall", senate: "Senate building", library: "Hezekiah Oluwasanmi Library", staff: "Staff School", gate: "Main gate" };
  function near(s) { return placeTwo(s, s)[0]; } // where a shop is, in a word or two
  function tick() { return '<svg class="vtick" viewBox="0 0 24 24" aria-label="Approved">' + (window.ADM_TICK || "") + "</svg>"; }
  var TKT = { food: "#F07A3A", fashion: "#7C93FF", beauty: "#FF7AA8", printing: "#45BCD0", gadgets: "#4CC7A4", services: "#D7BC4A", health: "#F07A3A", study: "#F07A3A", places: "#F07A3A" };
  var KIND = { food: "Food", fashion: "Fashion", beauty: "Beauty", printing: "Printing", gadgets: "Gadgets", services: "Services", health: "Health", study: "Study", places: "Places" };
  function kindOf(s) { return (s && s.kind && TKT[s.kind]) ? s.kind : s && s.businessType === "bookable" ? "services" : "food"; }
  function code(ref) { return "SF-" + String(ref || "").replace(/[^A-Za-z0-9]/g, "").slice(-6).toUpperCase(); }
  // The Search order ticket: dark top with the shop's kind drawn big, a cut, and a stub
  function ticket(o) {
    var g = o.glyph || (window.ADM_CAT || {})[o.kind] || (window.ADM_CAT || {}).food || "", art = '<svg viewBox="0 0 24 24">' + g + "</svg>";
    return '<div class="tk" style="--tt:' + (o.color || TKT[o.kind] || TKT.food) + '"><div class="tk-top"><div class="tk-art"><span class="sl"></span><i class="c">' + art + '</i><i class="b">' + art + '</i><i class="a">' + art + '</i></div><span class="tk-gr"></span>' +
      '<div class="tk-row">' + o.who + "<span><small>" + o.small + "</small>" + o.name + "</span></div>" +
      '<h2 class="' + (o.hcls || "") + '"' + (o.h.length > 14 ? ' style="font-size:32px"' : "") + ">" + o.h + "</h2>" + (o.sub ? "<p>" + o.sub + "</p>" : "") +
      (o.seg != null ? '<div class="tk-seg">' + [1, 2, 3, 4].map(function (i) { return "<i" + (i <= o.seg ? ' class="on"' : "") + "></i>"; }).join("") + "</div>" : "") +
      '</div><div class="tk-cut"></div><div class="tk-stub"><div><small>' + o.stubT + "</small><b>" + o.stubB + "</b></div>" + (o.stubR || "") + "</div></div>";
  }
  function waLink(p) { var d = String(p || "").replace(/\D/g, ""); return d ? "https://wa.me/" + d : ""; }
  function phoneShow(p) { var d = String(p || "").replace(/\D/g, ""); if (/^234\d{10}$/.test(d)) return "0" + d.slice(3, 6) + " " + d.slice(6, 9) + " " + d.slice(9); return d || "\u2014"; }
  function sb(parts, warn) { parts = parts.filter(Boolean); return '<span class="sb' + (warn ? " warn" : "") + '">' + parts.map(function (p) { return "<span>" + p + "</span>"; }).join("<i></i>") + "</span>"; }
  function row(attrs, left, title, sub, right) { return '<button type="button" class="row" ' + attrs + ">" + left + '<span class="tx"><b>' + title + "</b>" + sub + "</span>" + (right || "") + "</button>"; }
  function rt(b, small) { if (small === undefined) { small = b; b = ""; } return '<span class="rt"><b>' + (b || "") + "</b>" + (small ? "<small>" + small + "</small>" : "") + "</span>"; }
  function badge(cls, t) { return '<span class="os ' + (cls || "") + '">' + t + "</span>"; }
  function emp(icon, title, p, extra) { return '<div class="emp"><span class="ei">' + ic(icon) + "</span><b>" + title + "</b>" + (p ? "<p>" + p + "</p>" : "") + (extra || "") + "</div>"; }
  function sh(t, right) { return '<div class="sh"><b>' + t + "</b>" + (right || "") + "</div>"; }
  function chev() { return '<span class="chev">' + ic("sChev") + "</span>"; }
  function by(id) { for (var i = 0; i < A.list.length; i++) if (A.list[i].sellerId === id) return A.list[i]; return null; }
  function others() { return A.list.filter(function (s) { return !s.own; }); }
  function count(st) { return others().filter(function (s) { return s.status === st; }).length; }
  function pendingN() { return (A.reqs || []).filter(function (r) { return r.status === "pending"; }).length; }

  // ------------------------------------------------------------ orders model
  var STAGE = { paid: ["amb", "New"], accepted: ["pur", "Accepted"], ready: ["pur", "Ready"], on_the_way: ["pur", "On the way"], delivered: ["grn", "Done"], declined: ["red", "Declined"] };
  function oKind(o) {
    if (o.status === "pending") return "unpaid";
    if (o.handled) return "done";
    if (o.stage === "declined") return "refund";
    if (o.stuck) return "late";
    if (o.stage === "delivered") return "done";
    return "open";
  }
  function oBadge(o) {
    var k = oKind(o);
    if (k === "unpaid") return badge("", "Not paid");
    if (o.handled) return badge("grn", "Handled");
    if (k === "refund") return badge("red", "Refund");
    if (k === "late") return badge("red", "Late");
    var x = STAGE[o.stage] || STAGE.paid; return badge(x[0], x[1]);
  }
  function orders() { return (A.ord && A.ord.orders) || []; }
  function oCount(k) { return orders().filter(function (o) { var x = oKind(o); return k === "todo" ? (x === "late" || x === "refund" || x === "open") : k === "attn" ? (x === "late" || x === "refund") : x === k; }).length; }
  function itemsN(o) { var n = 0; (o.items || []).forEach(function (i) { n += Number(i.qty) || 1; }); return n + (n === 1 ? " item" : " items"); }
  function noteParts(n) {
    var out = { spot: "", pin: "", words: "" };
    String(n || "").split("|").forEach(function (p) { p = p.trim(); if (/^Spot:/i.test(p)) out.spot = p.replace(/^Spot:\s*/i, ""); else if (/^Pin:/i.test(p)) out.pin = p.replace(/^Pin:\s*/i, ""); else if (p) out.words += (out.words ? " " : "") + p; });
    return out;
  }
  function oWhere(o) { if (o.pickup) return "Pick up"; var p = noteParts(o.note); return (o.hall || "No place given") + (p.spot ? ", " + p.spot : ""); }
  function oRow(o) {
    return row('data-go="order/' + esc(o.ref) + '"', face(o.buyer + o.phone), esc(o.buyer || "Buyer"),
      sb(["From " + esc(o.shop)]),
      '<span class="rt"><b>' + cash(o.total) + "</b><small>" + oBadge(o) + "</small></span>");
  }
  function probs() { return (A.prob && A.prob.problems) || []; }
  // Bookings from Search (salons and other shops that work by time). They are paid at the shop.
  var BST = { booked: "Booked", past: "Time passed", done: "Done", cancelled: "Cancelled" };
  function books() { return (A.ord && A.ord.bookings) || []; }
  function bkWhen(b) { return day(b.at) + ", " + clock(b.at); }
  function kRow(b, onShop) {
    return row('data-go="booking/' + esc(b.id) + '"', onShop === 2 ? logo(by(b.sid) || { businessName: b.shop, sellerId: b.sid }) : face(b.buyer + b.phone), esc(onShop === 2 ? b.shop : b.buyer || "Buyer"),
      sb([onShop ? esc(b.what) : "From " + esc(b.shop)]), '<span class="rt"><b>' + bkWhen(b) + "</b><small>" + badge("", BST[b.stage] || BST.booked) + "</small></span>");
  }
  function obk(o) { return bKey(o.buyer, o.acct || o.phone); }
  // Buyers: everyone who joined, and what they ordered, booked or reported in the last 30 days. Made once for what the server said last: one
  // page asks for the same people many times. BUY.away: who has deleted their account at least once, away now (left = since when) or back
  var BUY = {};
  function bKey(name, phone) { var d = String(phone || "").replace(/\D/g, ""); if (/^0\d{10}$/.test(d)) d = "234" + d.slice(1); return d ? d : "n-" + String(name || "buyer").toLowerCase().replace(/[^a-z0-9]+/g, "-"); }
  function buyers() {
    if (BUY.l && BUY.j === A.join && BUY.g === A.left && BUY.o === A.ord && BUY.p === A.prob && BUY.s === A.posts) return BUY.l;
    var m = {}, get = function (name, phone, t) {
      var k = bKey(name, phone), b = m[k] || (m[k] = { key: k, name: phone ? phoneShow(phone) : "Buyer", phone: phone || "", orders: [], books: [], reports: [], said: [], spent: 0, last: 0, first: 0 });
      if (name && !b.named) { b.name = name; b.named = 1; }
      if (t > b.last) b.last = t;
      if (t && (!b.first || t < b.first)) b.first = t;
      return b;
    };
    (A.join || []).forEach(function (j) { var b = get(j.name, j.phone, j.at); b.hall = j.hall; b.sid = j.sid; b.joined = j.at || 0; b.old = !j.at; b.times = j.back; });
    (A.left || []).forEach(function (x) { var b = get("", x.phone, 0); b.left = b.last = x.at; b.times = x.times; });
    books().forEach(function (k) { get(k.buyer, k.phone, ms(k.createdAt)).books.push(k); });
    orders().forEach(function (o) { var b = get(o.buyer, o.acct || o.phone, ms(o.paidAt || o.createdAt)); b.orders.push(o); if (isSold(o)) b.spent += Number(o.total) || 0; });
    probs().forEach(function (p) { if (p.kind === "report" && (p.buyer || p.phone)) get(p.buyer, p.phone, ms(p.at)).reports.push(p); });
    poList(1).forEach(function (x) { x.reports.forEach(function (r) { if (r.phone) get("", r.phone, r.at).said.push([r, x]); }); });
    var all = Object.keys(m).map(function (k) { return m[k]; }).sort(function (a, b) { return b.last - a.last; });
    BUY = { j: A.join, g: A.left, o: A.ord, p: A.prob, s: A.posts, m: m, all: all, l: all.filter(function (b) { return !b.left || b.orders.length + b.books.length + b.reports.length + b.said.length; }), away: all.filter(function (b) { return b.times; }) };
    return BUY.l;
  }
  // Sold = paid and not declined by the shop. Days and hours are Lagos time, like the server.
  function isSold(o) { return o.status !== "pending" && o.stage !== "declined"; }
  function paidT(o) { return ms(o.paidAt || o.createdAt); }
  function lagDay(t) { return Math.floor((t + 3600000) / 86400000); }
  function lagHour(t) { return new Date(t + 3600000).getUTCHours(); }
  function sumOf(l) { return l.reduce(function (n, o) { return n + (Number(o.total) || 0); }, 0); }
  function uniq(l, f) { var m = {}; l.forEach(function (o) { m[f(o)] = 1; }); return Object.keys(m).length; }
  function dayName(back, long) { return back === 0 ? "Today" : new Date((lagDay(Date.now()) - back) * 86400000).toLocaleDateString("en-GB", { weekday: long ? "long" : "short", timeZone: "UTC" }); }
  function dayDate(back) { return new Date((lagDay(Date.now()) - back) * 86400000).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }); }
  function plural(n, w) { return n.toLocaleString("en-US") + " " + w + (n === 1 ? "" : "s"); }
  function big(n) { if (A.hide) return cash(n); var t = money(n), i = t.lastIndexOf(","); return i < 0 ? t : t.slice(0, i) + "<i>" + t.slice(i) + "</i>"; }
  function lastPlace(b) { for (var i = 0; i < b.orders.length; i++) if (b.orders[i].hall) return b.orders[i].hall; return b.hall || ""; }
  function joinOf(s) { return (A.join || []).filter(function (j) { return j.sid === s.sellerId || (s.ownerPhone && bKey("", j.phone) === bKey("", s.ownerPhone)); })[0] || null; }
  function buyerBy(k) { buyers(); return BUY.m[k] || null; }
  // Who it was, as the page Buyers knows them; null = they were not signed in
  function person(name, phone) { var k = bKey(name, phone); return !name && !phone ? null : buyerBy(k) || { key: k, name: name || phoneShow(phone), phone: phone || "" }; }
  function pFace(b, cls) { return b ? face(b.name + b.phone, cls) : '<span class="logo' + (cls ? " " + cls : "") + '">' + ic("sUsers") + "</span>"; }
  function probOpen() { return probs().filter(function (p) { return p.state === "open"; }); }
  function pTitle(p) {
    if (p.kind === "refund") return "Refund needed";
    if (p.kind === "order") { var t = String(p.title || ""); if (/not accepted/i.test(t)) return "Not accepted"; if (/^Not delivered/i.test(t)) return "Not delivered"; if (/^Not picked up/i.test(t)) return "Not picked up"; }
    return p.title;
  }
  // "Paid 24 min ago, not accepted" -> "Not accepted after 24 min"; "Not delivered 2 h 10 min after payment" -> "Not delivered after 2 h"
  function longT(t) { return t.replace(/ \d+ min$/, "").replace(/^(\d+) d\b.*$/, function (x, n) { return n + (n === "1" ? " day" : " days"); }); }
  function shortStuck(o) {
    if (o.stage === "declined") return "Declined. Refund the buyer";
    var t = String(o.stuck || ""), m;
    if ((m = t.match(/^Paid (.+?) ago, not accepted/i))) return "Not accepted after " + longT(m[1]);
    if ((m = t.match(/^(Not delivered|Not picked up) (.+?) after payment/i))) return m[1] + " after " + longT(m[2]);
    return t;
  }
  var PKIND = { report: ["flag", "red", "Buyer report"], order: ["clock", "amb", "Late order"], refund: ["undo-2", "red", "Refund"] };
  function pRow(p, onShop) {
    var k = PKIND[p.kind] || PKIND.report, open = p.state === "open";
    var s = by(p.sid) || { businessName: p.shop, sellerId: p.sid }, b = onShop === true && person(p.buyer, p.phone);
    // on a shop's own page the row names the buyer instead of the shop again
    return row('data-go="problem/' + esc(p.id) + '"', onShop === true ? pFace(b) : logo(s), esc(pTitle(p)),
      sb([onShop === true ? b ? "From " + esc(b.name) : "Not signed in" : esc(p.shop || "")]),
      open ? rt(ago(p.at)) : rt("", badge("grn", "Closed")));
  }

  // ------------------------------------------------------------ the frame
  var TABS = [["today", "sHome", "Today"], ["orders", "sOrders", "Orders"], ["shops", "sShop", "Sellers"], ["buyers", "sUsers", "Buyers"], ["menu", "sMenu", "Menu"]];
  function tabCount(id) { return id === "orders" ? oCount("attn") : id === "shops" ? count("review") : id === "menu" ? toAnswer().length + probOpen().length + poCheck().length + (OWNER ? pendingN() : 0) : 0; }
  function drawTabs() {
    var bar = $("#tabs");
    put(bar, '<span class="thumb"></span>' + TABS.map(function (t) {
      var n = tabCount(t[0]);
      return '<button type="button" class="tab' + (A.tab === t[0] ? " on" : "") + '" data-tab="' + t[0] + '" aria-label="' + t[2] + '">' + ic(t[1]) + "<span>" + t[2] + "</span>" + (n ? '<i class="dot"></i>' : "") + "</button>";
    }).join(""));
    moveThumb(true);
  }
  function moveThumb(now) {
    var bar = $("#tabs"), th = $(".thumb", bar), on = $(".tab.on", bar); if (!th) return;
    if (!on) { th.style.opacity = "0"; return; }
    if (now) th.style.transition = "none";
    th.style.opacity = "1"; th.style.width = on.offsetWidth + "px"; th.style.transform = "translateX(" + on.offsetLeft + "px)";
    if (now) { void th.offsetWidth; th.style.transition = ""; }
  }
  function setTab(id) {
    var bar = $("#tabs"), th = $(".thumb", bar);
    $$(".tab", bar).forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-tab") === id); });
    moveThumb(false);
    if (th) th.getBoundingClientRect();
  }

  // ------------------------------------------------------------ TODAY
  function week() {
    var d0 = lagDay(Date.now()), out = [];
    for (var b = 6; b >= 0; b--) out.push({ back: b, label: dayName(b), list: [] });
    orders().forEach(function (o) { if (!isSold(o)) return; var b = d0 - lagDay(paidT(o)); if (b >= 0 && b < 7) out[6 - b].list.push(o); });
    out.forEach(function (d) { d.sum = sumOf(d.list); });
    return out;
  }
  // The sales chart from Search's Insights page: round bars with a dot, the picked one striped
  function bars(list, on, attr, grow, thin) {
    var mx = 1; list.forEach(function (d) { if (d.sum > mx) mx = d.sum; });
    return '<div class="ich' + (thin ? " thin" : "") + (grow ? " grow" : "") + '" data-g="' + (A.grow || 0) + '">' + list.map(function (d, i) {
      return '<button type="button" class="' + (i === on ? "on" : "") + (d.sum ? "" : " nil") + '" ' + attr + '="' + i + '" aria-label="' + esc(d.label) + " " + cash(d.sum) + '"><u style="height:' + Math.round(d.sum / mx * 100) + "%" + (grow ? ";animation-delay:" + i * (thin ? 12 : 40) + "ms" : "") + '"></u></button>';
    }).join("") + "</div>";
  }
  function labels(list, on) { return '<div class="ichx">' + list.map(function (d, i) { return '<span class="' + (i === on ? "on" : "") + '">' + d.label + "</span>"; }).join("") + "</div>"; }
  function dayText(d) {
    return ["Sold on Search " + (d.back ? "on " + dayName(d.back, 1) : "today"), d.list.length ? big(d.sum) : "Nothing yet", d.list.length ? plural(d.list.length, "order") + " \u00B7 " + plural(uniq(d.list, function (o) { return o.sid; }), "seller") : ""];
  }
  function pickDay(i) {
    A.tday = i; var w = week(), t = dayText(w[i]), h = $("#sold"); if (!h) return;
    $("small", h).textContent = t[0]; $(".n", h).innerHTML = t[1]; $(".u", h).textContent = t[2];
    $$(".ich button", h).forEach(function (b, k) { b.classList.toggle("on", k === i); }); $$(".ichx span", h).forEach(function (b, k) { b.classList.toggle("on", k === i); });
  }
  function stack(a, cls) { var m = cls && a.length > 4 ? 3 : 4, n = a.length; return n ? '<span class="stk' + (cls ? " " + cls : "") + '">' + a.slice(0, m).join("") + (n > m ? "<em>+" + (n - m) + "</em>" : "") + "</span>" : ""; }
  function dn(n) { return n ? '<b class="num">' + n.toLocaleString("en-US") + "</b>" : '<b class="no">None yet</b>'; }
  function pageToday(el) {
    var w = week(), on = A.tday == null ? 6 : A.tday, t = dayText(w[on]), B = buyers(), wk = Date.now() - 7 * 86400000;
    var fresh = B.filter(function (b) { return b.first >= wk; }).length, any = w.some(function (d) { return d.list.length; });
    var live = A.list.filter(function (s) { return s.status === "live"; }).sort(bySales), wait = waiting(), chk = poCheck(), ask = toAnswer();
    put(el, '<div class="m-h"><h1>Today</h1><button class="circ" type="button" data-eye aria-label="' + (A.hide ? "Show amounts" : "Hide amounts") + '">' + ic(A.hide ? "eye-off" : "sEye") + "</button></div>" +
      '<div class="ins" id="sold"><div class="top"><small>' + t[0] + '</small><button type="button" class="go" data-an>' + ic("sArrow") + 'Analytics</button></div><b class="n num">' + t[1] + '</b><span class="u">' + t[2] + "</span>" +
        (any ? bars(w, on, "data-tbar", !A.seen) + labels(w, on) : "") + "</div>" +
      '<div class="duo">' +
        '<button type="button" data-tab="shops"><span class="dt">Sellers' + ic("sChev") + '</span>' + dn(A.list.length) + "<small>" + (live.length ? live.length + " live" : "&nbsp;") + "</small>" + stack(live.map(function (s) { return logo(s, "xs"); }), "sq") + "</button>" +
        '<button type="button" data-tab="buyers"><span class="dt">Buyers' + ic("sChev") + '</span>' + dn(B.length) + "<small>" + (fresh ? fresh + " new this week" : "&nbsp;") + "</small>" + stack(B.map(function (b) { return face(b.name + b.phone, "xs"); })) + "</button></div>" +
      (ask.length ? sh("Messages to answer", ask.length > 3 ? '<button type="button" class="all" data-dgo="help">See all</button>' : "") + '<div class="lst">' + ask.slice(0, 3).map(hRow).join("") + "</div>" : "") +
      (wait.length ? sh("Waiting to go live", wait.length > 3 ? '<button type="button" class="all" data-shops="wait">See all</button>' : "") + waitList(wait.slice(0, 3)) : "") +
      (chk.length ? sh("Posts to check", chk.length > 3 ? '<button type="button" class="all" data-dgo="posts">See all</button>' : "") + '<div class="lst">' + chk.slice(0, 3).map(poRow).join("") + "</div>" : ""));
    A.seen = true;
  }

  // ------------------------------------------------------------ ANALYTICS (Search's Insights page, for all of Stafly)
  function inRange(k, back) {
    // back 0 = this period, 1 = the one before, stopped at the same time of day so the two are fair
    var now = Date.now(), n = +k, d1 = lagDay(now) - back * n, end = now - back * n * 86400000;
    return orders().filter(function (o) { var t = paidT(o), d = lagDay(t); return isSold(o) && d > d1 - n && d <= d1 && t <= end; });
  }
  function anSeries(k, list) {
    var out = [], d0 = lagDay(Date.now()), i;
    if (k === "1") { ["12am", "4am", "8am", "12pm", "4pm", "8pm"].forEach(function (l) { out.push({ label: l, sum: 0 }); }); list.forEach(function (o) { out[Math.floor(lagHour(paidT(o)) / 4)].sum += Number(o.total) || 0; }); return out; }
    for (i = +k - 1; i >= 0; i--) out.push({ label: k === "7" ? dayName(i) : i ? dayDate(i) : "Today", sum: 0 });
    list.forEach(function (o) { out[+k - 1 - (d0 - lagDay(paidT(o)))].sum += Number(o.total) || 0; });
    return out;
  }
  function rank(list, key) { var m = {}; list.forEach(function (o) { key(o).forEach(function (x) { var r = m[x.id] || (m[x.id] = { id: x.id, name: x.name, sub: x.sub, n: 0, sum: 0 }); r.n += x.n; r.sum += x.sum; }); }); return Object.keys(m).map(function (k) { return m[k]; }).sort(function (a, b) { return b.sum - a.sum || b.n - a.n; }); }
  function share(v, mx) { return '<i class="shr"><u style="width:' + Math.round(v / (mx || 1) * 100) + '%"></u></i>'; }
  function subAnalytics(el) {
    var k = A.rng || "7", now = inRange(k, 0), prev = k === "30" ? [] : inRange(k, 1), S = anSeries(k, now), thin = k === "30", pk = 0;
    var grow = A.grow && Date.now() - A.grow < 700;
    S.forEach(function (d, i) { if (d.sum > S[pk].sum) pk = i; }); A.anS = S; A.anThin = thin;
    var sum = sumOf(now), sum0 = sumOf(prev), av = now.length ? sum / now.length : 0, av0 = prev.length ? sum0 / prev.length : 0;
    var bk = obk, nb = uniq(now, bk), start = (lagDay(Date.now()) - +k + 1) * 86400000 - 3600000;
    var firsts = {}, cnt = {}; orders().forEach(function (o) { if (!isSold(o)) return; var b = bk(o), t = paidT(o); cnt[b] = (cnt[b] || 0) + 1; if (!firsts[b] || t < firsts[b]) firsts[b] = t; });
    var mine = {}; now.forEach(function (o) { mine[bk(o)] = 1; }); mine = Object.keys(mine);
    var fresh = mine.filter(function (b) { return firsts[b] >= start; }).length, again = mine.filter(function (b) { return cnt[b] > 1; }).length;
    function dl(a, b) { if (!b) return ""; var d = Math.round((a - b) / b * 100); return "<em>" + (d < 0 ? "\u2212" : "+") + Math.abs(d) + "%</em>"; }
    function tile(l, v, d) { return '<div><div class="t9"><span>' + l + "</span>" + (d || "") + '</div><b class="num">' + v + "</b></div>"; }
    var shops = rank(now, function (o) { return [{ id: o.sid, name: o.shop, n: 1, sum: Number(o.total) || 0 }]; }).slice(0, 5);
    var items = rank(now, function (o) { return (o.items || []).map(function (i) { var q = Number(i.qty) || 1; return { id: o.sid + "|" + i.name, name: i.name, sub: o.shop, n: q, sum: q * (Number(i.price) || 0) }; }); }).slice(0, 5);
    var where = rank(now, function (o) { return [{ id: o.pickup ? "Picked up at the shop" : o.hall || "No place given", name: "", n: 1, sum: 0 }]; }).sort(function (a, b) { return b.n - a.n; });
    if (where.length > 4) where = where.slice(0, 3).concat([{ id: "Other places", n: where.slice(3).reduce(function (n, x) { return n + x.n; }, 0) }]);
    var hrs = []; now.forEach(function (o) { var h = Math.floor(lagHour(paidT(o)) / 2); hrs[h] = (hrs[h] || 0) + 1; });
    var h0 = hrs.findIndex(function (x) { return x; }), hm = Math.max.apply(null, hrs.filter(Boolean).concat([1])), hl = function (h) { h *= 2; return (h % 12 || 12) + (h < 12 ? "am" : "pm"); };
    if (!now.length) { put(el, subHead("Analytics") + swHtml("data-rng", k, [["1", "Today"], ["7", "7 days"], ["30", "30 days"]]) + emp("sOrders", k === "1" ? "Nothing sold today yet" : "Nothing sold in " + k + " days", "")); return; }
    put(el, subHead("Analytics") + swHtml("data-rng", k, [["1", "Today"], ["7", "7 days"], ["30", "30 days"]]) +
      '<div class="ins"><div class="top"><small>Sold on Search ' + (k === "1" ? "today" : "in " + k + " days") + '</small></div><div class="nr"><b class="n num">' + big(sum) + "</b>" + (sum0 ? dl(sum, sum0) + '<span class="u">vs ' + (k === "1" ? "yesterday" : "last week") + "</span>" : "") + "</div>" +
        '<div class="ichw">' + bars(S, sum ? pk : -1, "data-abar", grow, thin) + '<span class="tip num"></span></div>' +
        (thin ? '<div class="ichx thin"><span>' + S[0].label + "</span><span>" + S[15].label + "</span><span>Today</span></div>" : labels(S, sum ? pk : -1)) + "</div>" +
      '<div class="tiles">' + tile("Orders", now.length.toLocaleString("en-US"), dl(now.length, prev.length)) + tile("Average", cash(av), dl(av, av0)) + tile("Buyers", nb, k !== "30" && fresh ? "<em>" + fresh + " new</em>" : "") + tile("Came back", again ? Math.round(again / nb * 100) + "%" : "Nobody yet") + "</div>" +
      (!now.length ? "" :
        sh("Top sellers") + '<div class="lst">' + shops.map(function (x) { return row('data-go="shop/' + esc(x.id) + '"', logo(by(x.id) || { businessName: x.name, sellerId: x.id }), esc(x.name), '<span class="sb"><span>' + plural(x.n, "order") + "</span></span>" + share(x.sum, shops[0].sum), '<span class="rt"><b>' + cash(x.sum) + "</b></span>"); }).join("") + "</div>" +
        sh("Top items") + '<div class="lst">' + items.map(function (x, i) { return '<div class="row"><span class="rk num">' + (i + 1) + '</span><span class="tx"><b>' + esc(x.name) + "</b>" + sb([esc(x.sub), x.n + " sold"]) + share(x.sum, items[0].sum) + '</span><span class="rt"><b>' + cash(x.sum) + "</b></span></div>"; }).join("") + "</div>" +
        sh("Where orders go") + '<div class="card spl"><div class="bar">' + where.map(function (x, i) { return '<span class="c' + i + '" style="flex:' + x.n + '"></span>'; }).join("") + "</div>" +
          where.map(function (x, i) { return '<div class="r"><i class="c' + i + '"></i><span>' + esc(x.id) + '</span><b class="num">' + x.n + "</b><small>" + Math.round(x.n / now.length * 100) + "%</small></div>"; }).join("") + "</div>" +
        (k === "1" ? "" : sh("Busy hours") + '<div class="card hrs">' + Array.from({ length: hrs.length - h0 }, function (_, i) { var h = h0 + i, n = hrs[h] || 0; return !n ? "" : "<div><span>" + hl(h) + '</span><i><u style="width:' + Math.round(n / hm * 100) + '%"></u></i><b class="num">' + n + "</b></div>"; }).join("") + "</div>")));
    if (sum) requestAnimationFrame(function () { tip(pk, 0); });
  }
  // the amount sits just above the picked bar and never on top of a taller one beside it
  function tip(i, anim) {
    var w = $("#sub .ichw"), t = w && $(".tip", w), S = A.anS; if (!t || !S || !S[i]) return;
    var bs = $$(".ich button", w), b = bs[i]; if (!b) return;
    t.innerHTML = (A.anThin ? S[i].label + " \u00B7 " : "") + cash(S[i].sum);
    var x = Math.max(0, Math.min(w.clientWidth - t.offsetWidth, b.offsetLeft + b.offsetWidth / 2 - t.offsetWidth / 2)), top = 1e9;
    bs.forEach(function (o) { if (o.offsetLeft + o.offsetWidth < x || o.offsetLeft > x + t.offsetWidth) return; top = Math.min(top, o.offsetHeight - $("u", o).offsetHeight); });
    if (!anim) t.style.transition = "none";
    t.style.transform = "translate(" + x + "px," + Math.round(top) + "px)"; t.classList.add("on");
    if (!anim) { void t.offsetWidth; t.style.transition = ""; }
  }

  // ------------------------------------------------------------ ORDERS
  function swHtml(attr, cur, a) { return '<div class="sw" data-sw>' + a.map(function (x) { return '<button type="button" ' + attr + '="' + x[0] + '"' + (cur === x[0] ? ' class="on"' : "") + ">" + x[1] + (x[2] ? "<span>" + x[2] + "</span>" : "") + "</button>"; }).join("") + "<i></i></div>"; }
  function pageOrders(el) {
    var bkO = books().filter(function (b) { return b.stage === "booked"; }).length, todo = oCount("todo") + bkO, done = oCount("done") + books().length - bkO;
    if (A.ochip === "book" && !bkO) A.ochip = "all";
    put(el,
      '<div class="m-h"><h1>Orders</h1><button class="circ" type="button" data-find="ofind" aria-label="Search">' + ic("sSearch") + "</button></div>" +
      '<label class="find' + (A.q ? "" : " hide") + '" id="ofind">' + ic("search") + '<input type="search" id="oq" placeholder="Buyer, shop or order code" value="' + esc(A.q) + '"></label>' +
      swHtml("data-otab", A.otab, [["todo", "To do", todo || ""], ["done", "Done", done || ""]]) +
      (A.otab === "todo" && (todo || A.ochip !== "all") ? '<div class="chips">' +
        [["all", "All", "sOrders"], ["attn", "Late", "clock"], ["unpaid", "Not paid", "banknote"]].concat(bkO ? [["book", "Bookings", "calendar"]] : []).map(function (c) {
          var n = c[0] === "attn" ? oCount("attn") : c[0] === "unpaid" ? oCount("unpaid") : c[0] === "book" ? bkO : 0;
          return '<button class="mc' + (A.ochip === c[0] ? " on" : "") + '" type="button" data-ochip="' + c[0] + '">' + ic(c[2]) + c[1] + (n && c[0] === "attn" ? "<em>" + n + "</em>" : n ? " " + n : "") + "</button>";
        }).join("") + "</div>" : "") +
      '<div id="olist" data-own></div>');
    drawOrders();
  }
  function more(list, n, k) { return list.length > n ? '<button type="button" class="btn" data-more="' + k + '" style="width:100%;margin-top:10px">Show more</button>' : ""; }
  function drawOrders() {
    var box = $("#olist"); if (!box) return;
    var q = A.q.trim().toLowerCase();
    var list = orders().filter(function (o) {
      var k = oKind(o), ok;
      if (A.otab === "done") ok = k === "done";
      else if (A.ochip === "unpaid") ok = k === "unpaid";
      else if (A.ochip === "attn") ok = k === "late" || k === "refund";
      else ok = k === "late" || k === "refund" || k === "open";
      return ok && (!q || [o.ref, o.buyer, o.shop, o.hall, o.phone].join(" ").toLowerCase().indexOf(q) > -1);
    });
    if (A.ochip === "book" && A.otab === "todo") list = [];
    list = list.concat(books().filter(function (b) {
      return (A.otab === "done" ? b.stage !== "booked" : b.stage === "booked" && /all|book/.test(A.ochip)) && (!q || [b.ref, b.buyer, b.shop, b.what, b.phone].join(" ").toLowerCase().indexOf(q) > -1);
    }));
    var late = function (o) { return !o.what && /late|refund/.test(oKind(o)) ? 0 : 1; };
    if (A.ochip === "book") list.sort(function (a, b) { return ms(a.at) - ms(b.at); }); // the next one first
    else list.sort(function (a, b) { return (A.otab === "todo" ? late(a) - late(b) : 0) || ms(b.createdAt) - ms(a.createdAt); });
    put(box, list.length ? '<div class="lst">' + list.slice(0, A.oN).map(function (o) { return o.what ? kRow(o) : oRow(o); }).join("") + "</div>" + more(list, A.oN, "o")
      : q ? emp("search", "Nothing found", "")
      : A.otab === "done" ? emp("sOrders", "No finished orders yet", "")
      : A.ochip === "attn" ? emp("sCheck", "Nothing late", "")
      : A.ochip === "unpaid" ? emp("banknote", "No unpaid checkouts", "")
      : emp("sCheck", "Nothing to do", ""));
  }
  function orderStatus(o) {
    var k = oKind(o);
    if (k === "unpaid") return ["", "Not paid", "Checkout started " + agoLong(o.createdAt) + ", no payment", 0];
    var step = { paid: 1, accepted: 2, ready: 3, on_the_way: 3, delivered: 4, declined: 1 }[o.stage] || 1;
    if (o.handled) return ["grn", "Handled", "Closed by " + esc(o.handled.by || "the team") + " " + agoLong(o.handled.at), step];
    if (k === "refund") return ["red", "Refund", "The shop declined it", 1];
    if (k === "late") return ["red", "Late", esc(shortStuck(o)), step];
    if (o.stage === "delivered") return ["grn", "Done", (o.pickup ? "Picked up" : "Delivered") + " " + agoLong((o.timeline || []).slice(-1)[0] ? o.timeline.slice(-1)[0].at : o.paidAt), 4];
    var x = STAGE[o.stage] || STAGE.paid;
    return ["", x[1], "Paid " + agoLong(o.paidAt || o.createdAt), step];
  }
  var TLW = { placed: "Order placed", paid: "Paid", accepted: "Shop accepted", ready: "Ready", on_the_way: "On the way", delivered: "Delivered", declined: "Shop declined", picked: "Picked up", cancelled: "Cancelled" };
  function subOrder(el, ref) {
    var o = orders().filter(function (x) { return x.ref === ref; })[0];
    if (!o) { put(el, subHead("Order") + emp("sOrders", "Order not found", "It may be older than 30 days.")); return; }
    var st = orderStatus(o), np = noteParts(o.note), s = by(o.sid) || { businessName: o.shop, sellerId: o.sid };
    var pr = probs().filter(function (p) { return p.id === "o:" + o.ref; })[0];
    var subtotal = 0; (o.items || []).forEach(function (i) { subtotal += (Number(i.price) || 0) * (Number(i.qty) || 1); });
    put(el, subHead("Order") +
      ticket({ kind: kindOf(s), who: face(o.buyer + o.phone, "sm"), small: esc(o.shop || "Order"), name: esc(o.buyer || "Buyer"), h: st[1], hcls: st[0], sub: st[2], seg: st[0] === "red" || st[1] === "Not paid" ? null : st[3],
        stubT: "Order code", stubB: code(o.ref), stubR: '<button type="button" class="tk-btn" data-copy="' + esc(code(o.ref)) + '">' + ic("copy") + "Copy</button>" }) +
      (o.handled && o.handled.note ? sh("How it was handled") + '<div class="card note"><p style="color:var(--ink)">' + esc(o.handled.note) + "</p><p>" + esc(o.handled.by || "") + " \u00B7 " + agoLong(o.handled.at) + "</p></div>" : "") +
      sh("What they ordered") +
      '<div class="card sum">' + (o.items || []).map(function (i) { return "<div><span>" + ((Number(i.qty) || 1) > 1 ? i.qty + " \u00D7 " : "") + esc(i.name) + '</span><b class="num">' + cash((Number(i.price) || 0) * (Number(i.qty) || 1)) + "</b></div>"; }).join("") +
        (o.fee ? '<div><span>Delivery</span><b class="num">' + cash(o.fee) + "</b></div>" : "") +
        (o.paidVia ? "<div><span>Paid by</span><b>" + esc(o.paidVia === "card" ? "Card" : o.paidVia === "transfer" ? "Transfer" : o.paidVia) + "</b></div>" : "") +
        '<div class="tot"><span>Total</span><b class="num">' + cash(o.total || subtotal + (o.fee || 0)) + "</b></div></div>" +
      sh(o.pickup ? "Pick up" : "Deliver to") +
      '<div class="card opts">' +
        (o.pickup ? '<div class="opt"><span class="ti">' + ic("sShop") + '</span><span class="tx"><b>At the shop</b><span>The buyer collects it from ' + esc(o.shop) + "</span></span></div>"
          : '<div class="opt"><span class="ti">' + ic("sPin") + '</span><span class="tx"><b>' + esc(o.hall || "No place given") + "</b>" + (np.spot ? "<span>" + esc(np.spot) + "</span>" : "") + "</span></div>" +
            (np.pin ? '<a class="opt" href="' + esc(np.pin) + '" target="_blank" rel="noopener"><span class="ti">' + ic("map-pin") + '</span><span class="tx"><b>See on map</b><span>The pin the buyer dropped</span></span><span class="end">' + ic("external-link") + "</span></a>" : "")) +
        (np.words ? '<div class="opt"><span class="ti">' + ic("message-circle") + '</span><span class="tx"><b>Note</b><span>' + esc(np.words) + "</span></span></div>" : "") +
      "</div>" +
      sh("Buyer and seller") +
      '<div class="card opts">' +
        '<button type="button" class="opt" data-go="buyer/' + esc(obk(o)) + '">' + face(o.buyer + o.phone, "sm") + '<span class="tx"><b>' + esc(o.buyer || "Buyer") + '</b><span>Buyer</span></span><span class="end">' + ic("sChev") + "</span></button>" +
        '<button type="button" class="opt" data-go="shop/' + esc(o.sid) + '">' + logo(s, "sm") + '<span class="tx"><b>' + esc(o.shop) + '</b><span>Seller</span></span><span class="end">' + ic("sChev") + "</span></button>" +
      "</div>" +
      sh("Timeline") +
      '<div class="card tl">' + (o.timeline || []).map(function (t) { return "<div><b>" + (TLW[t.s] || esc(t.s)) + "</b><span>" + day(t.at) + ", " + clock(t.at) + "</span></div>"; }).join("") + "</div>" +
      '<div class="grow1"></div>' +
      '<div class="foot">' + (o.phone ? '<a class="btn grow" href="' + waLink(o.phone) + '" target="_blank" rel="noopener">' + ic("message-circle") + "Message buyer</a>" : "") +
        (pr && pr.state === "open" && can("note") ? '<button type="button" class="btn pr grow" data-pclose="' + esc(pr.id) + '">Mark handled</button>'
          : s.ownerPhone ? '<a class="btn grow" href="' + waLink(s.ownerPhone) + '" target="_blank" rel="noopener">' + ic("sShop") + "Message shop</a>" : "") + "</div>");
  }

  function subBooking(el, id) {
    var b = books().filter(function (x) { return x.id === id; })[0];
    if (!b) { put(el, subHead("Booking") + emp("calendar", "Booking not found", "It may be older than 30 days.")); return; }
    var s = by(b.sid) || { businessName: b.shop, sellerId: b.sid };
    put(el, subHead("Booking") +
      ticket({ kind: kindOf(s), who: face(b.buyer + b.phone, "sm"), small: esc(b.shop), name: esc(b.buyer || "Buyer"), h: BST[b.stage] || BST.booked, sub: bkWhen(b),
        stubT: "Booking code", stubB: esc(b.ref), stubR: '<button type="button" class="tk-btn" data-copy="' + esc(b.ref) + '">' + ic("copy") + "Copy</button>" }) +
      sh("What they booked") +
      '<div class="card sum"><div><span>' + esc(b.what) + '</span><b class="num">' + cash(b.price) + "</b></div>" + (b.fee ? '<div><span>Home service</span><b class="num">' + cash(b.fee) + "</b></div>" : "") +
        '<div class="tot"><span>Pays at the ' + (b.home ? "visit" : "shop") + '</span><b class="num">' + cash(b.price + b.fee) + "</b></div></div>" +
      sh("Where") +
      '<div class="card opts"><div class="opt"><span class="ti">' + ic(b.home ? "sPin" : "sShop") + '</span><span class="tx"><b>' + (b.home ? "Home service" : "At the shop") + "</b>" + (b.home ? "<span>" + esc(b.addr) + "</span>" : "") + "</span></div></div>" +
      sh("Buyer and seller") +
      '<div class="card opts">' +
        '<button type="button" class="opt" data-go="buyer/' + esc(bKey(b.buyer, b.phone)) + '">' + face(b.buyer + b.phone, "sm") + '<span class="tx"><b>' + esc(b.buyer || "Buyer") + '</b><span>Buyer</span></span><span class="end">' + ic("sChev") + "</span></button>" +
        '<button type="button" class="opt" data-go="shop/' + esc(b.sid) + '">' + logo(s, "sm") + '<span class="tx"><b>' + esc(b.shop) + '</b><span>Seller</span></span><span class="end">' + ic("sChev") + "</span></button>" +
      "</div>" +
      '<div class="grow1"></div>' +
      '<div class="foot">' + (b.phone ? '<a class="btn grow" href="' + waLink(b.phone) + '" target="_blank" rel="noopener">' + ic("message-circle") + "Message buyer</a>" : "") +
        (s.ownerPhone ? '<a class="btn grow" href="' + waLink(s.ownerPhone) + '" target="_blank" rel="noopener">' + ic("sShop") + "Message shop</a>" : "") + "</div>");
  }

  // ------------------------------------------------------------ PROBLEMS
  function subProblems(el) {
    var open = probOpen(), closed = probs().filter(function (p) { return p.state !== "open"; });
    var list = A.ptab === "open" ? open.slice().sort(function (a, b) { return ms(a.at) - ms(b.at); }) : closed.sort(function (a, b) { return ms(b.closedAt || b.at) - ms(a.closedAt || a.at); });
    put(el, subHead("Problems") +
      swHtml("data-ptab", A.ptab, [["open", "Open", open.length || ""], ["done", "Closed", closed.length || ""]]) +
      (list.length ? '<div class="lst">' + list.map(pRow).join("") + "</div>"
        : A.ptab === "open" ? emp("sCheck", "No open problems", "")
        : emp("flag", "Nothing closed yet", "")));
  }
  function subProblem(el, id) {
    var p = probs().filter(function (x) { return x.id === id; })[0];
    if (!p) { put(el, subHead("Problem") + emp("sCheck", "Problem not found", "It may have been cleared.")); return; }
    var k = PKIND[p.kind] || PKIND.report, open = p.state === "open", s = by(p.sid) || { businessName: p.shop, sellerId: p.sid }, b = person(p.buyer, p.phone);
    put(el, subHead("Problem") +
      ticket({ glyph: IC[k[0]], kind: kindOf(s), who: '<span class="tk-ic">' + ic(k[0]) + "</span>", small: k[2], name: esc(p.shop || ""),
        h: esc(pTitle(p)), sub: open ? (p.kind === "order" ? esc(shortStuck({ stuck: p.title }).replace(/^.*? after /, "After ")) : "") : "Closed " + agoLong(p.closedAt) + (p.by ? " by " + esc(p.by) : ""),
        stubT: p.ref ? "Order code" : "From", stubB: p.ref ? code(p.ref) : '<span class="nm">' + esc(b ? b.name : "Not signed in") + "</span>",
        stubR: !open ? '<span class="tk-pill ok">' + ic("check") + "Closed</span>" : p.ref ? '<button type="button" class="tk-btn" data-copy="' + esc(code(p.ref)) + '">' + ic("copy") + "Copy</button>" : '<span class="tk-pill">' + ic("clock") + ago(p.at) + "</span>" }) +
      (!open && p.closeNote ? sh("What was done") + '<div class="card note"><p style="color:var(--ink)">' + esc(p.closeNote) + "</p></div>" : "") +
      (p.detail ? sh(p.kind === "report" ? "What the buyer said" : "What they ordered") + '<div class="card note"><p style="color:var(--ink)">' + esc(p.detail) + "</p>" + (p.total ? '<p class="num">' + cash(p.total) + "</p>" : "") + "</div>" : "") +
      sh("Buyer and seller") +
      '<div class="card opts">' +
        (b ? '<button type="button" class="opt" data-go="buyer/' + esc(b.key) + '">' + pFace(b, "sm") + '<span class="tx"><b>' + esc(b.name) + '</b><span>Buyer</span></span><span class="end">' + ic("sChev") + "</span></button>" : "") +
        (p.sid ? '<button type="button" class="opt" data-go="shop/' + esc(p.sid) + '">' + logo(s, "sm") + '<span class="tx"><b>' + esc(p.shop) + '</b><span>Seller</span></span><span class="end">' + ic("sChev") + "</span></button>" : "") +
        (p.ref ? '<button type="button" class="opt" data-go="order/' + esc(p.ref) + '"><span class="ti">' + ic("sOrders") + '</span><span class="tx"><b>See the order</b><span>' + esc(p.ref) + '</span></span><span class="end">' + ic("sChev") + "</span></button>" : "") +
        (p.talk && can("note") ? '<button type="button" class="opt" data-go="talk/' + esc(p.id) + '"><span class="ti">' + ic("message-circle") + '</span><span class="tx"><b>Their chat</b><span>The last ' + (p.talk > 1 ? p.talk + " messages" : "message") + '</span></span><span class="end">' + ic("sChev") + "</span></button>" : "") +
      "</div>" +
      '<div class="grow1"></div>' +
      (can("note") ? '<div class="foot">' + (open ? '<button type="button" class="btn pr grow" data-pclose="' + esc(p.id) + '">' + ic("check") + "Close it</button>" : '<button type="button" class="btn grow" data-popen="' + esc(p.id) + '">Open it again</button>') + "</div>" : ""));
  }
  // The last messages of a chat that was reported, as the buyer saw them: theirs at the right, the shop's at the left. They came along with the
  // report (server/admin/problems.js) and are asked for only when somebody opens them. That stands in Activity.
  function subTalk(el, id) {
    var p = probs().filter(function (x) { return x.id === id; })[0] || {}, T = A.tk = A.tk || {}, t = T[id] || (T[id] = {}), b = person(p.buyer, p.phone);
    if (!t.w && !t.l && !t.e) {
      t.w = 1; api("/api/admin/problems/" + encodeURIComponent(id) + "/talk").then(function (d) { t.l = d.talk; }, function (e) { t.e = e; }).then(function () { t.w = 0; if (L.sub === "talk/" + id) renderSub(); });
    }
    if (t.e) {
      put(el, subHead("Their chat") + (t.e.status < 500 ? emp("message-circle", esc(t.e.message), "") : emp("message-circle", "Couldn\u2019t load them", "", '<button type="button" class="btn" data-tktry="' + esc(id) + '">Try again</button>')));
      return;
    }
    put(el, chatBar(b ? "buyer/" + b.key : "", pFace(b), (b && b.name) || "Buyer", "With " + (p.shop || "a shop")) + (!t.l ? CHATW : '<div class="ch">' + chat(t.l.map(function (m) {
      var me = m.role === "visitor";
      return { me: me, w: me ? (b && b.name) || "Buyer" : m.role === "owner" ? p.shop : "Amara", q: m.live && { w: p.shop, tag: m.live.post ? "Post" : "Live post", t: m.live.t }, img: m.img, t: m.text || m.caption, at: m.at };
    })) + "</div>"));
  }

  // ------------------------------------------------------------ A CHAT
  // What a chat is made of, as in Search (search/src/chat/ there; the look: A CHAT in adm.css). The page of one has the bar on top, so its ground is the one with the drawings (renderSub)
  var CHATW = '<div class="load hl"><span class="spin"></span></div>', REPLY = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>',
    TICKS = '<svg viewBox="0 0 16 11" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 6l3 3 6-7"/><path d="M6.5 8.2 7.5 9l6-7"/></svg>',
    WAITS = '<svg viewBox="0 0 16 11" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="Not sent yet"><circle cx="8" cy="5.5" r="4.8"/><path d="M8 2.8v2.9l1.9 1.1"/></svg>';
  function chatBar(go, face, name, sub) { // who it is. A tap opens their page, if they have one
    var tag = go ? "button" : "span";
    return '<div class="hh"><button class="ha" type="button" data-back aria-label="Back">' + ic("sBack") + "</button><" + tag + (go ? ' type="button" data-go="' + esc(go) + '"' : "") + ' class="hw">' + face +
      '<span class="tx"><b>' + esc(name) + "</b><small><span>" + esc(sub) + "</span>" + (go ? ic("sChev") : "") + "</small></span></" + tag + "></div>";
  }
  function chatTag(t) { return '<i class="tag">' + esc(t) + "</i>"; }
  function chatTime(t) { var d = new Date(ms(t) + 3600000), h = d.getUTCHours(), m = d.getUTCMinutes(); return (h % 12 || 12) + ":" + (m < 10 ? "0" : "") + m + (h < 12 ? " AM" : " PM"); }
  // What a message answers: { m: the id of that message, w: who said it, tag: what it is when it is no message, t: its words }. bar = over the box, otherwise a tap goes there
  function chatQuote(q, bar) {
    var tag = q.m && !bar ? "button" : "span";
    return "<" + tag + (tag === "button" ? ' type="button" data-q="' + esc(q.m) + '"' : "") + ' class="lq' + (q.tag ? " tall" : "") + '"><span class="lt"><b><span>' + esc(q.w) + "</span>" + (q.tag ? chatTag(q.tag) : "") + "</b><span>" + esc(cut(q.t, 200)) + "</span></span></" + tag + ">";
  }
  // The messages, every day in a part of its own with its name on top. A message = { id, me: 1 = at the right, w: a label with the name, once over a run, q: what it answers, o: the order it is
  // about, img: a photo, t: the words, at, wait: it is on its way }. gap = somebody else spoke before it. ans = they can be answered
  function chat(l, ans) {
    var d0 = "", run = "", last = "", out = "";
    l.forEach(function (m) {
      var d = day(m.at), who = (m.me ? "me " : "they ") + (m.w || "");
      if (d !== d0) { out += (d0 ? "</section>" : "") + '<section class="dys" data-d="' + d + '"><div class="dy">' + d + "</div>"; d0 = d; run = ""; }
      out += '<div class="' + ["ms", m.me && "me", last && who !== last && "gap", m.img && "pic", (m.q || m.o) && "qt"].filter(Boolean).join(" ") + '"' + (m.id ? ' data-m="' + esc(m.id) + '"' : "") + ">" + (m.w && who !== run ? chatTag(m.w) : "") +
        (m.q ? chatQuote(m.q) : "") + (m.o || "") + (m.img ? '<button type="button" data-big aria-label="See the whole photo"><img src="' + esc(small(m.img)) + '" data-full="' + esc(m.img) + '" alt="" loading="lazy"></button>' : "") +
        (m.t ? "<span>" + esc(m.t) + "</span>" : "") + "<em>" + chatTime(m.at) + (m.me ? m.wait ? WAITS : TICKS : "") + "</em>" +
        (ans && !KEYB.touch ? '<button type="button" class="rpi" data-hre="' + esc(m.id) + '" aria-label="Answer this message">' + REPLY + "</button>" : "") + "</div>";
      run = last = who;
    });
    return out + (d0 ? "</section>" : "");
  }
  // One thing moves; end = what comes after it
  function moves(e, way, time, end) {
    var a = e && e.animate && !matchMedia("(prefers-reduced-motion: reduce)").matches ? e.animate(way, { duration: time, easing: "cubic-bezier(.2,.8,.2,1)", fill: end ? "forwards" : "none" }) : null;
    if (end) { if (a) a.onfinish = a.oncancel = end; else end(); }
  }
  // What is new pops in from its own corner, up to three at once. had = the messages that stood there already
  function chatHad(el) { var o = {}; $$(".ms", el).forEach(function (e) { o[e.getAttribute("data-m")] = 1; o.n = 1; }); return o; }
  function chatPop(el, had) {
    var l = had.n ? $$(".ms", el).filter(function (e) { return !had[e.getAttribute("data-m")]; }) : [];
    if (l.length < 4) l.forEach(function (e) {
      var me = e.classList.contains("me"), o = me ? "100% 100%" : "0 100%";
      moves(e, [{ opacity: 0, transform: "translateY(18px) scale(.7)", transformOrigin: o }, { opacity: 1, transform: "translateY(-3px) scale(1.03)", transformOrigin: o, offset: .65 }, { opacity: 1, transform: "none", transformOrigin: o }], me ? 460 : 500);
    });
  }
  function closeProblem(id) {
    var p = probs().filter(function (x) { return x.id === id; })[0] || {};
    sheet({ title: "Close this problem", sub: esc(p.title ? pTitle(p) : ""), body: '<label class="fld"><span>What was done?</span><textarea class="inp" id="pnote" maxlength="500" placeholder="e.g. Called the shop. They delivered at 2:40pm."></textarea></label>',
      acts: [{ t: "Cancel" }, { t: "Close it", pr: 1, fn: function (box, done) {
        var v = $("#pnote", box).value.trim(); if (!v) { toast("Write what was done first"); return; }
        post("/api/admin/problems/state", { id: id, state: "done", note: v }).then(function () { done().then(function () { toast("Closed"); reload(); }); }).catch(function (e) { toast(e.message); });
      } }], focus: "#pnote" });
  }

  // ------------------------------------------------------------ SUPPORT
  // What people write to Stafly from the page Help, and what we answer (server/admin/help.js). A conversation is called <who> there; when somebody without an
  // account signs in, theirs goes on under another name, and the server finds it by the old one too
  function talks() { return can("note") && A.help ? A.help.talks : []; } // the newest first
  function toAnswer() { return talks().filter(function (l) { return l.waits; }).reverse(); } // who has waited longest comes first
  // Who wrote: b = the person as the page Buyers knows them, s = their shop when they wrote while selling. Without an account we don't know who it is
  function hWho(l) { var b = l.phone ? person("", l.phone) : null, s = b && l.sell ? by(b.sid) : null; return { b: b, s: s, name: s ? s.businessName || "Unnamed" : b ? b.name : "Guest" }; }
  function hFace(w, cls) { return w.s ? logo(w.s, cls) : pFace(w.b, cls); }
  function hSaid(l) { return (l.me ? "" : "Stafly: ") + esc(l.t); }
  function hRow(l) { var w = hWho(l); return row('data-go="help/' + l.who + '"', hFace(w), esc(w.name), sb([hSaid(l)]), rt(ago(l.at))); }
  // on the page of a buyer or a shop: what this person wrote to us
  function hOne(phone) {
    var k = phone && bKey("", phone), l = talks().filter(function (x) { return k && x.phone && bKey("", x.phone) === k; })[0];
    return l ? sh("Support") + '<div class="lst">' + row('data-go="help/' + l.who + '"', '<span class="logo">' + ic("sHelp") + "</span>", hSaid(l), sb([l.waits ? "Waiting for an answer" : l.done ? "No answer needed" : "Answered"]), rt(ago(l.at))) + "</div>" : "";
  }
  function subHelp(el, who) {
    if (!can("note")) { put(el, subHead("Support") + emp("sHelp", "Your role can\u2019t open this", "Ask the founder.")); return; }
    if (who) { subHelpTalk(el, who); return; }
    var open = toAnswer(), past = talks().filter(function (l) { return !l.waits; }), on = A.htab === "open", list = on ? open : past;
    put(el, subHead("Support") +
      swHtml("data-htab", A.htab, [["open", "To answer", open.length || ""], ["done", "Answered", past.length || ""]]) +
      (!A.help ? emp("sHelp", "Couldn\u2019t load them", "")
        : list.length ? '<div class="lst">' + list.slice(0, A.hN).map(hRow).join("") + "</div>" + more(list, A.hN, "h")
        : on ? emp("sCheck", "Nobody is waiting", "") : emp("sHelp", "Nothing answered yet", "")));
  }
  // One conversation. d = what the server said last, e = why it said nothing, w = it is being asked, c = counts what we change (what the server said before that
  // is old), k = the state the list was asked again for, o = the orders we asked for, out = our messages on their way, no = they didn't get through, v = the words in the box, re = the message we are about to answer
  function hOf(who) { return A.hp[who] || (A.hp[who] = { out: [], v: "", c: 0, o: {}, re: "" }); }
  function hOpen() { return /^help\/./.test(L.sub) ? L.sub.slice(5) : ""; }
  function hShow(who) { if (hOpen() === who) renderSub(); }
  function hNo(e) { return e.status ? e.message : "No connection. Try again"; }
  function hList() { api("/api/admin/help").then(function (l) { A.help = l; renderAll(); }, function () {}); }
  function hAsk(who) {
    var t = hOf(who), c = t.c; if (t.w || !can("note")) return;
    t.w = 1; t.e = null; api("/api/admin/help/" + who).then(function (d) {
      if (t.c !== c) return;
      var l = talks().filter(function (x) { return x.who === d.who; })[0], at = d.talk[d.talk.length - 1].at, k = at + (d.waits ? " waits" : ""); t.d = d;
      if (t.k !== k && !(l && l.at === at && !l.waits === !d.waits)) { t.k = k; hList(); } // they wrote again: the list and the numbers say so too
      d.talk.forEach(function (m) { // about an order made a moment ago, which our list of orders does not know yet
        var o = m.o; if (o && o.is && !t.o[o.ref] && !orders().some(function (x) { return x.ref === o.ref; })) { t.o[o.ref] = 1; sync(); }
      });
    }, function (e) { if (t.c === c) t.e = e; }).then(function () { t.w = 0; hShow(who); });
  }
  function hTell(who, what, body) { // something we change. The lists and numbers follow
    var t = hOf(who); t.c++;
    return post("/api/admin/help/" + who + what, body).then(function (d) { t.c++; t.d = d; hList(); });
  }
  function hSay() {
    var who = hOpen(), t = hOf(who), f = $("#ht"), v = f.value.trim(); if (!v) return;
    f.value = t.v = ""; hGrow(f); t.out.push({ t: v, at: Date.now(), re: t.re }); t.re = ""; KEYB.end = true; hShow(who); hOut(who);
  }
  function hOut(who) { // one after the other, so they stand in the order they were written in. The time makes the id: sent twice is still one message
    var t = hOf(who), m = t.out[0]; if (!m || t.s) return;
    t.s = 1; t.no = 0;
    hTell(who, "/say", { t: m.t, at: m.at, re: m.re || undefined }).then(function () { t.out = t.out.filter(function (x) { return x !== m; }); }, function (e) {
      t.no = 1; if (e.status === 400) { t.out.shift(); t.no = t.out.length; toast(e.message); } // these words will never be taken
      else if (hOpen() !== who) toast("Your answer was not sent"); // in the conversation itself a line says it
    }).then(function () { t.s = 0; hShow(who); if (!t.no) hOut(who); });
  }
  function hDone() { var who = hOpen(); hTell(who, "/done").then(function () { hShow(who); toast("Moved to Answered"); }, function (e) { hShow(who); toast(hNo(e)); }); }
  // The order a message is about. "theirs" = it was made with their number; "unsure" = we know it, but it may be somebody else's; without we don't know it
  function hOrder(o) {
    var x = orders().filter(function (y) { return y.ref === o.ref; })[0], s = x && by(x.sid), tag = o.is ? "button" : "span";
    return "<" + tag + (o.is ? ' type="button" data-go="order/' + esc(o.ref) + '"' : "") + ' class="lq tall ho"><span class="lt"><b><span>' + esc(o.shop || "Unknown shop") + "</span>" + chatTag("Order") + "</b><span>" +
      [o.total ? cash(o.total) : "", code(o.ref), esc(o.say).replace(/ /g, "\u00A0")].filter(Boolean).join(" \u00B7 ") + "</span>" + (o.is === "theirs" ? "" : "<small>" + (o.is ? "Check that it is theirs" : "Not in our orders") + "</small>") + "</span>" + (s ? logo(s) : "") + "</" + tag + ">";
  }
  function subHelpTalk(el, who) {
    var t = hOf(who), l = t.d || talks().filter(function (x) { return x.who === who; })[0], w = hWho(l || {}), S = el.parentNode, end = atEnd(S), of = {}, mine = "", had = chatHad(el), name = w.s ? w.name : w.b ? w.name.split(" ")[0] : "", f;
    if (t.e && (t.e.status === 404 || !t.d)) {
      put(el, subHead(l ? esc(w.name) : "Support") + emp("sHelp", t.e.status < 500 ? esc(t.e.message) : "Couldn\u2019t load it", "", t.e.status < 500 ? "" : '<button type="button" class="btn" data-htry>Try again</button>'));
      return;
    }
    (t.d ? t.d.talk : []).forEach(function (m) { of[m.id] = m; if (m.by && mate(m.by) !== "you") mine = "You"; }); // where a colleague has answered too, every answer says whose it is
    t.out = t.out.filter(function (m) { return !of["s" + m.at.toString(36)]; }); // it is there, though its answer got lost
    t.out.forEach(function (m) { of["s" + m.at.toString(36)] = m; });
    function quote(id) { var m = of[id]; return m && { m: id, w: m.me ? w.name : m.by ? cap(mate(m.by)) : "You", t: m.t }; }
    if (!of[t.re]) t.re = "";
    put(el, chatBar(w.s ? "shop/" + w.s.sellerId : w.b ? "buyer/" + w.b.key : "", hFace(w), l ? w.name : "Support", !l ? "" : w.s ? "Seller" : w.b ? "Buyer" : "Not signed in") + '<div class="grow1"></div>' +
      (!t.d ? CHATW : '<div class="ch an">' + chat(t.d.talk.map(function (m) {
        return { id: m.id, me: !m.me, w: m.me || !m.by ? "" : mate(m.by) === "you" ? mine : cap(mate(m.by)), q: quote(m.re), o: m.o && hOrder(m.o), t: m.t, at: m.at };
      }).concat(t.out.map(function (m) { return { id: "s" + m.at.toString(36), me: 1, w: mine, q: quote(m.re), t: m.t, at: m.at, wait: 1 }; })), true) +
        (t.no && t.out.length ? '<button type="button" class="hno" data-hagain>Not sent. Try again</button>' : "") + "</div>") +
      '<div class="foot hb">' + (t.d && t.d.waits && !t.out.length ? '<div class="qs"><button type="button" class="mc" data-hdone>' + ic("check") + "No answer needed</button></div>" : "") +
        (t.re ? '<div class="lqb">' + chatQuote(quote(t.re), 1) + '<button type="button" class="lqx" data-hqx aria-label="Leave it out">' + ic("x") + "</button></div>" : "") +
        '<label class="hbx"><textarea id="ht" rows="1" maxlength="1500" placeholder="Message' + esc(name && " " + name) + '" aria-label="Your answer"></textarea><button type="button" class="hsend" data-hsay aria-label="Send">' + ic("sSend") + "</button></label></div>");
    f = $("#ht", el); if (f && f._who !== who) { f._who = who; f.value = t.v; hGrow(f); }
    chatPop(el, had);
    if (end) toEnd(S);
  }
  function cut(t, n) { t = String(t || "").replace(/\s+/g, " "); return t.length > n ? t.slice(0, n).replace(/[\uD800-\uDBFF]$/, "").trim() + "\u2026" : t; }
  function atEnd(S) { return S.scrollHeight - S.scrollTop - S.clientHeight < 60; }
  function toEnd(S) { S.scrollTop = S.scrollHeight; }
  function hGrow(f) { // the box is as high as its words, up to five lines
    var S = $("#sub"), end = atEnd(S); f.style.height = "42px"; f.style.height = Math.min(132, f.scrollHeight) + "px"; f.style.overflowY = f.scrollHeight > 132 ? "auto" : "hidden"; if (end) toEnd(S);
  }
  // While a conversation is open the box stands on the phone's keyboard. An Android makes the page shorter when it is asked to. On an iPhone the keyboard lies over
  // the page: there the page is put into what is left to see. all = how high the window was without a keyboard, end = the last words were in view
  var KEYB = { touch: matchMedia("(pointer: coarse)").matches, ios: !!(window.CSS && CSS.supports && CSS.supports("-webkit-touch-callout", "none")), meta: $('meta[name="viewport"]'), all: 0, w: 0, end: true };
  KEYB.was = KEYB.meta.content;
  function hKeys() {
    var S = $("#sub"), VV = window.visualViewport, H = document.documentElement, on = !!hOpen(), ask = KEYB.was + (on ? ", interactive-widget=resizes-content" : ""), high = Math.max(innerHeight, H.clientHeight), was = H.classList.contains("kb"), over, up;
    if (KEYB.meta.content !== ask) KEYB.meta.content = ask;
    if (KEYB.w !== innerWidth || !on) { KEYB.w = innerWidth; KEYB.all = 0; H.style.removeProperty("--safe"); }
    KEYB.all = Math.max(KEYB.all, high); over = on && VV && VV.scale < 1.05 && high - VV.height > 80 ? high - VV.height : 0;
    S.style.top = over ? VV.offsetTop + "px" : ""; S.style.bottom = over ? Math.max(0, over - VV.offsetTop) + "px" : "";
    H.classList.toggle("kb", up = on && (over > 0 || KEYB.all - high > 120));
    if (on && KEYB.end) toEnd(S);
    if (on && up !== was) hSettle(S, up ? 22 : -22);
  }
  function hSettle(S, y) { // the page got shorter or longer in one step: the box settles softly, and the bubbles with it when the last one is in view
    [$(".foot.hb", S), KEYB.end ? $(".ch", S) : null].forEach(function (e) { moves(e, [{ transform: "translateY(" + y + "px)", opacity: .85 }, { transform: "none", opacity: 1 }], 280); });
  }
  // A newer Android takes its own strip at the bottom out of the page a moment before the keyboard moves, and the box sank by that much: so the strip is held as it was
  document.addEventListener("focusin", function (e) { var H = document.documentElement; if (e.target.id === "ht") H.style.setProperty("--safe", getComputedStyle(H).getPropertyValue("--safe")); });
  if (KEYB.touch) { window.addEventListener("resize", hKeys); if (window.visualViewport) { visualViewport.addEventListener("resize", hKeys); visualViewport.addEventListener("scroll", hKeys); } }
  $("#sub").addEventListener("scroll", function () { if (hOpen()) KEYB.end = atEnd(this); }, { passive: true });
  // ---- A MESSAGE IS ANSWERED, as in Search: it goes along with the finger. Let go far enough (TH), it stands over the box, the keyboard comes up, and what is sent next answers it. The cross
  // leaves it out again. On a computer the arrow beside the message does it, for a mouse marks words to copy them; so does a finger that is held down first
  function hReply(id) {
    var who = hOpen(), S = $("#sub"), f = $("#ht"), had = $(".lqb", S); if (!f) return;
    hOf(who).re = id; renderSub();
    if (!had) moves($(".lqb", S), [{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], 220);
    if (KEYB.touch && document.activeElement === f && !document.documentElement.classList.contains("kb")) f.blur(); // for a field that has the cursor already a phone doesn't open its keyboard
    f.focus({ preventScroll: true }); KEYB.end = true; toEnd(S);
  }
  function hGoTo(id) { // to the message another one answers: it lights up
    var e = $$("#sub .ms").filter(function (x) { return x.getAttribute("data-m") === id; })[0], no = "0 0 0 0 rgba(91,47,212,0)", lit = "0 0 0 4px rgba(91,47,212,.45)"; if (!e) return;
    e.scrollIntoView({ block: "center", behavior: "smooth" });
    moves(e, [{ boxShadow: no }, { boxShadow: lit, offset: .2 }, { boxShadow: lit, offset: .6 }, { boxShadow: no }], 1200);
  }
  (function () {
    var TH = 56, st = null, swiped = 0, leaves = false;
    function on(e, q) { return e.target.closest ? e.target.closest(q) : null; }
    document.addEventListener("pointerdown", function (e) {
      var el = hOpen() && e.pointerType !== "mouse" ? on(e, "#sub .an .ms") : null;
      st = el && { el: el, x: e.clientX, y: e.clientY, at: e.timeStamp, id: e.pointerId, d: el.classList.contains("me") ? -1 : 1, go: 0, hit: false, ic: null };
    }, true);
    document.addEventListener("pointermove", function (e) {
      if (!st || e.pointerId !== st.id) return;
      var x = (e.clientX - st.x) * st.d, y = Math.abs(e.clientY - st.y), part;
      if (!st.ic) {
        if (y > 10 && y > Math.abs(x)) { st = null; return; }
        if (x <= 8 || x <= y * 1.3) return;
        if (e.timeStamp - st.at > 450) { st = null; return; }
        try { st.el.setPointerCapture(st.id); } catch (no) {}
        st.ic = document.createElement("i"); st.ic.own = 1; st.ic.className = "rpi"; st.ic.innerHTML = REPLY; st.el.appendChild(st.ic);
      }
      x = Math.max(0, x); st.go = Math.min(TH + 28, x < TH ? x : TH + (x - TH) * .35); part = Math.min(1, st.go / TH);
      st.el.style.transform = "translateX(" + st.go * st.d + "px)"; st.ic.style.opacity = part; st.ic.style.transform = "scale(" + (.6 + .4 * part) + ")";
      if (st.hit !== (st.go >= TH)) { st.hit = !st.hit; st.ic.classList.toggle("hit", st.hit); if (st.hit) try { navigator.vibrate && navigator.vibrate(10); } catch (no) {} }
    }, true);
    function up(e) {
      if (!st || e.pointerId !== st.id) return;
      var s = st; st = null; if (!s.ic) return;
      s.el.style.removeProperty("transform"); s.ic.remove(); swiped = Date.now(); moves(s.el, [{ transform: "translateX(" + s.go * s.d + "px)" }, { transform: "none" }], 240);
      if (s.hit) hReply(s.el.getAttribute("data-m"));
    }
    document.addEventListener("pointerup", up, true); document.addEventListener("pointercancel", up, true);
    // The cross works as soon as the finger is up: a tap that lands while the keyboard moves can lose its click
    function leave(x) {
      var who = hOpen(); if (leaves) return; leaves = true;
      moves(x.closest(".lqb"), [{ opacity: 1 }, { opacity: 0, transform: "translateY(8px)" }], 160, function () { leaves = false; hOf(who).re = ""; hShow(who); });
    }
    document.addEventListener("pointerup", function (e) { var x = on(e, "#sub [data-hqx]"); if (x) leave(x); }, true);
    document.addEventListener("click", function (e) {
      if (Date.now() - swiped < 400 && on(e, "#sub .ms")) { e.preventDefault(); e.stopImmediatePropagation(); } // that was the swipe
      else if (on(e, "#sub [data-hqx]")) leave(on(e, "#sub [data-hqx]"));
    }, true);
  })();
  // Send leaves the keyboard as it is: up stays up. After the phone's Back it is away though the box still has the cursor, and any tap would bring it again: then the box lets go
  document.addEventListener("mousedown", function (e) {
    var f = document.activeElement, b = e.target.closest && e.target.closest("[data-hsay], [data-hagain], [data-hdone], [data-hqx], .hbx");
    if (KEYB.ios && b && b.className === "hbx" && f.id !== "ht") { e.preventDefault(); $("#ht").focus({ preventScroll: true }); return; } // it pushes the whole page up for a field that gets the cursor in the usual way
    if (!b || !f || f.id !== "ht" || e.target === f) return;
    if (KEYB.touch && b.tagName === "BUTTON" && !document.documentElement.classList.contains("kb")) f.blur(); else e.preventDefault();
  });
  // Every field of the page: a tap, and no keyboard comes. A newer Chrome takes it back at once when the finger came down low on the screen, where the phone's own swipe begins (seen on
  // a real Android 16 with Chrome 162, most often in a box that still had the cursor after the phone's Back). So: has none come after a moment, the field gets the cursor anew, once,
  // and it comes. f = the field, not = none came two times in a row: a keyboard that floats, or a real one, tells no size and is left alone until one does
  if (KEYB.touch && !KEYB.ios && window.visualViewport) (function () {
    var VV = visualViewport, all = 0, wide = 0, f = null, came = false, not = 0, tm = 0;
    function field(t) { t = t.closest && !t.closest("button, a") && (t.closest("input, textarea") || (t.closest("label") || {}).control); return t && !t.readOnly && !/^(file|checkbox|radio|range|button|submit)$/.test(t.type) ? t : null; }
    function out() { if (wide !== innerWidth) { wide = innerWidth; all = 0; } all = Math.max(all, VV.height); return VV.scale < 1.05 && all - VV.height > 120; }
    function look() { if (out()) { came = true; not = 0; } }
    function later(ms, t, then) { tm = setTimeout(function () { tm = 0; if (document.activeElement === t && !came) then(); }, ms); }
    VV.addEventListener("resize", look); window.addEventListener("resize", look); look();
    document.addEventListener("pointerdown", function (e) { var t = field(e.target); clearTimeout(tm); tm = 0; f = t && not < 2 && !out() && (t === document.activeElement || innerHeight - e.clientY < 100) ? t : null; }, true);
    document.addEventListener("click", function () { var t = f; f = null; if (!t) return; came = false; later(700, t, function () { t.blur(); t.focus({ preventScroll: true }); later(2500, t, function () { not++; }); }); }, true);
    document.addEventListener("input", function () { if (tm && !came) { clearTimeout(tm); tm = 0; not = 2; } }, true); // letters come without one
  })();
  setInterval(function () { if (hOpen() && !document.hidden) hAsk(hOpen()); }, 5000);

  // ------------------------------------------------------------ SHOPS
  var STATUS = { setup: ["", "Setting up"], review: ["amb", "Waiting"], approved: ["pur", "Approved"], live: ["grn", "Live"], paused: ["red", "Paused"], declined: ["", "Declined"], revoked: ["red", "Taken off"], left: ["", "Owner left"] };
  function sBadge(st) { var x = STATUS[st] || STATUS.setup; return badge(x[0], x[1]); }
  // What a shop sold through Stafly Search in 30 days. (s.sales30 is only what Amara closed in WhatsApp chats.)
  function sold30(s) { var l = orders().filter(function (o) { return o.sid === s.sellerId && isSold(o); }); return { n: l.length, sum: sumOf(l) }; }
  function bySales(a, b) { var x = sold30(a), y = sold30(b); return y.sum - x.sum || y.n - x.n; }
  function waiting() { return others().filter(function (s) { return s.status === "review"; }).sort(function (a, b) { return ms(a.reviewRequestedAt) - ms(b.reviewRequestedAt); }); }
  function sGroup(s) { return s.status === "live" ? "live" : s.status === "review" ? "wait" : "off"; }
  function you(s) { return s.own ? '<span class="os">You</span>' : ""; }
  function cover(s, cls) { return '<span class="' + cls + (s.cover ? " ph" : "") + '"' + (s.cover ? ' style="background-image:url(&quot;' + esc(s.cover) + '&quot;)"' : "") + "></span>"; }
  // A shop that is live: its cover, logo and what it sold, like a shop front
  function booked30(s) { return books().filter(function (b) { return b.sid === s.sellerId && b.stage !== "cancelled"; }); }
  function shopCard(s) {
    var r = s.rating || {}, so = sold30(s), bk = booked30(s).length;
    return '<button type="button" class="shc" data-go="shop/' + esc(s.sellerId) + '">' + cover(s, "cv") + logo(s) +
      '<span class="nm"><b>' + esc(s.businessName || "Unnamed") + "</b>" + (s.own ? you(s) : tick()) + '</span><span class="mt">' + (r.count ? ic("star") + "<b>" + Number(r.avg).toFixed(1) + "</b><i></i>" : "") + kindName(s) + "</span>" +
      '<span class="ft">' + (so.n ? '<b class="num">' + cash(so.sum) + "</b><small>" + plural(so.n, "order") + "</small>" : bk ? '<b class="num">' + plural(bk, "booking") + "</b>" : "<small>No sales yet</small>") + "</span></button>";
  }
  // A shop that asked to go live. Approve and Decline are on its page, after a look.
  function waitRow(s) {
    return row('data-go="shop/' + esc(s.sellerId) + '"', logo(s), esc(s.businessName || "New shop"), sb([kindName(s), agoLong(s.reviewRequestedAt)]), '<span class="pill">Check</span>');
  }
  function waitList(l) { return '<div class="lst">' + l.map(waitRow).join("") + "</div>"; }
  function offRow(s) {
    var su = s.setup || {}, setup = s.status === "setup" && su.total;
    return row('data-go="shop/' + esc(s.sellerId) + '"', logo(s), esc(s.businessName || "Unnamed"), sb(setup ? [su.done ? su.done + " of " + su.total + " steps done" : "Just started"] : [kindName(s), esc(near(s))]),
      setup ? rt(ago(s.createdAt)) : '<span class="rt">' + sBadge(s.status) + "</span>");
  }
  function pageShops(el) {
    var n = { live: 0, wait: 0, off: 0 }, kinds = {}; A.list.forEach(function (s) { var g = sGroup(s); n[g]++; if (g === "live") kinds[kindOf(s)] = 1; });
    if (A.skind && !kinds[A.skind]) A.skind = "";
    put(el, '<div class="m-h"><h1>Sellers</h1><button class="circ" type="button" data-find="sfind" aria-label="Search">' + ic("sSearch") + "</button></div>" +
      '<label class="find' + (A.sq ? "" : " hide") + '" id="sfind">' + ic("search") + '<input type="search" id="sq" placeholder="Shop name or email" value="' + esc(A.sq) + '"></label>' +
      swHtml("data-stab", A.stab, [["live", "Live", n.live || ""], ["wait", "Waiting", n.wait || ""], ["off", "Not live", n.off || ""]]) +
      (A.stab === "live" && Object.keys(kinds).length > 1 ? '<div class="chips">' + [""].concat(Object.keys(KIND).filter(function (k) { return kinds[k]; })).map(function (k) {
        return '<button class="mc' + ((A.skind || "") === k ? " on" : "") + '" type="button" data-skind="' + k + '">' + (k ? '<svg class="i cat" viewBox="0 0 24 24">' + ((window.ADM_CAT || {})[k] || "") + "</svg>" + KIND[k] : "All") + "</button>";
      }).join("") + "</div>" : "") +
      '<div id="slist" data-own></div>');
    drawShops();
  }
  function emptyWait() {
    if (A.settings && A.settings.approvalMode === "auto") return "Shops go live by themselves when setup is done.";
    return "";
  }
  function drawShops() {
    var box = $("#slist"); if (!box) return;
    var q = A.sq.trim().toLowerCase();
    var hit = function (s) { return [s.businessName, s.email, s.contactName, s.sellerId].join(" ").toLowerCase().indexOf(q) > -1; };
    if (q) { // searching looks through every shop, whatever the tab
      var f = A.list.filter(hit);
      put(box, f.length ? '<div class="lst">' + f.map(function (s) { return row('data-go="shop/' + esc(s.sellerId) + '"', logo(s), esc(s.businessName || "Unnamed"), sb([kindName(s), esc(near(s))]), '<span class="rt">' + sBadge(s.status) + "</span>"); }).join("") + "</div>" : emp("search", "Nothing found", ""));
      return;
    }
    if (A.stab === "wait") {
      var w = waiting(); put(box, w.length ? waitList(w) : emp("sCheck", "Nobody is waiting", emptyWait())); return;
    }
    if (A.stab === "off") {
      var off = A.list.filter(function (s) { return sGroup(s) === "off"; }), su = off.filter(function (s) { return s.status === "setup"; }).sort(function (a, b) { return ms(b.createdAt) - ms(a.createdAt); }), ot = off.filter(function (s) { return s.status !== "setup"; });
      put(box, off.length ? (su.length ? sh("Setting up") + '<div class="lst">' + su.slice(0, A.sN).map(offRow).join("") + "</div>" + more(su, A.sN, "s") : "") + (ot.length ? sh("Off") + '<div class="lst">' + ot.map(offRow).join("") + "</div>" : "") : emp("sShop", "Every shop is live", ""));
      return;
    }
    var live = A.list.filter(function (s) { return sGroup(s) === "live" && (!A.skind || kindOf(s) === A.skind); }).sort(bySales);
    put(box, live.length ? sh("Sold on Search", '<span class="all" style="padding:0">last 30 days</span>') + '<div class="sgr">' + live.slice(0, A.sN).map(shopCard).join("") + "</div>" + more(live, A.sN, "s") : emp("sShop", "No live shops yet", ""));
  }
  // What buyers see of a shop (or will see): asked for when its page opens, kept a minute
  function shopData(id) {
    A.sd = A.sd || {}; var x = A.sd[id] || (A.sd[id] = { t: 0, d: null });
    if (!x.w && Date.now() - x.t > 60000) {
      x.w = 1;
      api("/api/admin/shop/" + encodeURIComponent(id)).then(function (d) {
        d.items = d.items || []; d.count = d.count || d.items.length; d.hours = d.hours || []; d.delivery = d.delivery || {}; d.delivery.zones = d.delivery.zones || []; x.d = d;
      }, function () { if (!x.d) x.d = { bad: 1 }; }).then(function () {
        x.t = Date.now(); x.w = 0; if (L.sub === "items/" + id) subItems($("#sub .pg"), id); if (L.sub !== "shop/" + id) return;
        var s = by(id), a = $("#shv"), b = $("#shp"); if (!s || !a) return;
        var h = shopItems(s, x.d), k = shopFacts(s, x.d); put(a, h); if (b) put(b, k);
      });
    }
    return x.d;
  }
  function shopItems(s, d) {
    var bk = s.businessType === "bookable", t = bk ? "Services" : "Items";
    if (!d) return sh(t) + '<div class="itg wt"><div><span class="im"></span></div><div><span class="im"></span></div></div>';
    if (d.bad) return "";
    if (!d.items.length) return s.status === "review" ? sh(t) + emp(bk ? "calendar" : "package", "Nothing added yet", "") : "";
    var two = matchMedia("(min-width: 900px)").matches ? 6 : 4; // two full rows
    return sh(t) + '<div class="itg">' + d.items.slice(0, two).map(function (x, i) { return itemTile(s, x, i); }).join("") + "</div>" +
      (d.items.length > two ? '<button type="button" class="btn sall" data-go="items/' + esc(s.sellerId) + '">See all ' + d.count.toLocaleString("en-US") + " " + t.toLowerCase() + ic("sChev") + "</button>" : "");
  }
  function itemTile(s, x, i, row) {
    return (x.img ? '<button type="button" data-itm="' + i + '">' : "<div>") + (row ? "" : '<span class="im">' + (x.img ? '<img src="' + esc(small(x.img)) + '" data-full="' + esc(x.img) + '" alt="" loading="lazy">' : kindIcon(s)) + "</span>") + "<b>" + esc(x.name) + '</b><small class="num">' + money(x.price) + (x.mins ? " \u00B7 " + minsText(x.mins) : "") + "</small>" + (x.img ? "</button>" : "</div>");
  }
  // The small copy of a photo, the same one Search shows. When it does not come, the photo itself is asked for
  var NOSMALL = {};
  function small(u) { return !NOSMALL[u] && /^https:\/\/kp-assistant\.onrender\.com\//.test(u) ? "https://res.cloudinary.com/hoqerwou/image/fetch/f_auto,q_auto,c_limit,w_600,dpr_2.0/" + u.replace(/[?&#%]/g, encodeURIComponent) : u; } // "?v=" written as %3F: the photo service reads a link only up to a plain "?"
  document.addEventListener("error", function (e) { var t = e.target, f = t && t.tagName === "IMG" && t.getAttribute("data-full"); if (f && t.getAttribute("src") !== f) { NOSMALL[f] = 1; t.src = f; } }, true);
  // ---- All the items of one shop, made for shops with hundreds: the shop's own categories, a search, every photo
  function subItems(el, id) {
    var s = by(id), d = s && shopData(id), t = s && s.businessType === "bookable" ? "services" : "items";
    if (!s) { put(el, subHead("All items") + emp("sShop", "Shop not found", "It may have been deleted.")); return; }
    var top = subHead("All " + t, logo(s, "hd")) + '<p class="hsub">' + esc(s.businessName || "Unnamed") + (d && d.count ? " \u00B7 " + plural(d.count, t.slice(0, -1)) : "") + "</p>";
    var pics = !d || !!(d.items && d.items.some(function (x) { return x.img; })); // no photos at all: a plain list, name and price
    el.classList.toggle("wide", pics); // photos use the whole width of a computer
    if (!d) { put(el, top + '<div class="itg al wt">' + "<div><span class=\"im\"></span></div>".repeat(6) + "</div>"); return; }
    if (d.bad || !d.items.length) { put(el, top + (d.bad ? emp("package", "Couldn\u2019t load them", "", '<button type="button" class="btn" data-itry="' + esc(id) + '">Try again</button>') : emp(t === "services" ? "calendar" : "package", "Nothing added yet", ""))); return; }
    var cs = (d.cats || []).filter(function (c) { return d.items.some(function (x) { return inCat(x, c); }); }), k = top + JSON.stringify([d.items, cs]);
    if ($("#ilist", el) && A.it && A.it.k === k) return; // it stands there already
    if (cs.indexOf(A.icat) < 0) A.icat = "";
    put(el, top +
      (d.items.length > 6 ? '<label class="find it">' + ic("search") + '<input type="search" id="iq" placeholder="Search ' + t + '" value="' + esc(A.iq || "") + '" autocomplete="off"></label>' : "") +
      (cs.length > 1 ? '<div class="ibar"><div class="chips">' + [""].concat(cs).map(function (c) { return '<button class="mc t' + (A.icat === c ? " on" : "") + '" type="button" data-icat="' + esc(c) + '">' + (esc(c) || "All") + "</button>"; }).join("") + "</div></div>" : "") +
      '<div id="ilist" data-own></div>');
    var hold = document.createElement("div"); hold.innerHTML = d.items.map(function (x, i) { return itemTile(s, x, i, !pics); }).join("");
    A.it = { k: k, d: d, cs: cs, rows: !pics, el: [].slice.call(hold.children), was: null };
    drawItems();
  }
  function inCat(x, c) { return String(x.cat || "").toLowerCase().split(", ").indexOf(c.toLowerCase()) > -1; }
  // The tiles are made once and only move, so no photo is loaded again while you type or change the category
  function drawItems() {
    var box = $("#ilist"), I = A.it, c = A.icat || "", w = String(A.iq || "").toLowerCase().split(/\s+/).filter(Boolean); if (!box || !I) return;
    var l = I.d.items.map(function (x, i) { return i; }).filter(function (i) { var x = I.d.items[i], n = (x.name + " " + x.cat).toLowerCase(); return (!c || inCat(x, c)) && w.every(function (y) { return n.indexOf(y) > -1; }); });
    // without a chosen category every category has its own heading, once there is something to sort
    var g = c || I.cs.length < 2 || I.d.items.length < I.cs.length * 2 ? [{ l: l }] : I.cs.concat("").map(function (n) { return { n: n, l: l.filter(function (i) { return n ? first(I.d.items[i]) === n : !first(I.d.items[i]); }) }; });
    function first(x) { return I.cs.filter(function (n) { return inCat(x, n); })[0] || ""; }
    var key = JSON.stringify(g); if (I.was === key) return; I.was = key;
    box.innerHTML = l.length ? "" : emp("search", "Nothing found", "");
    g.forEach(function (x) {
      if (!x.l.length) return;
      var r = document.createElement("div"); r.className = I.rows ? "card itr" : "itg al"; x.l.forEach(function (i) { r.appendChild(I.el[i]); });
      if (x.n != null) box.insertAdjacentHTML("beforeend", sh(esc(x.n) || "Other"));
      box.appendChild(r);
    });
  }
  function minsText(m) { return m < 60 ? m + " min" : Math.floor(m / 60) + " h" + (m % 60 ? " " + (m % 60) + " min" : ""); }
  // ---- Details: every line says what it is, then the fact (one or more lines) under it, as in Settings
  function fact(icon, name, lines, end) { return '<div class="opt fa"><span class="ti">' + ic(icon) + "</span>" + factTx(name, lines) + (end ? '<span class="end">' + end + "</span>" : "") + "</div>"; }
  function factTx(name, lines) { return '<span class="tx"><b>' + name + "</b>" + [].concat(lines || []).filter(Boolean).map(function (x) { return "<span>" + x + "</span>"; }).join("") + "</span>"; }
  function cap(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  // The campus place first, then the exact spot, as on the shop's own page
  function placeTwo(x, s) {
    var n = AREA[x.area] || "", low = function (t) { return t.toLowerCase(); }, a = n, p = String(x.spot || s.location || "").split(/[.,;]+(?:\s+|$)/).map(function (t) { return t.trim(); }).filter(Boolean);
    if (n) { p = p.filter(function (t) { return low(t) !== low(n); }); if (p.length === 1 && low(p[0]).indexOf(low(n)) > -1) { a = p[0]; p = []; } } // "In front of Fajuyi Hall" already says where
    else a = p.shift() || "";
    return [cap(a), cap(p.join(", "))];
  }
  // The opening hours, one line for the days that share the same times
  function hoursLines(l) {
    var D = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], g = [];
    [1, 2, 3, 4, 5, 6, 0].forEach(function (k) {
      var x = l.filter(function (y) { return y.day === k; })[0], p = g[g.length - 1], t = x && (x.close - x.open >= 1440 ? "all day" : hm(x.open) + " to " + hm(x.close));
      if (x && p && p.t === t && p.on) { p.b = D[k]; p.n++; } else if (x) g.push({ a: D[k], b: "", n: 1, t: t, on: 1 }); else if (p) p.on = 0;
    });
    return g.map(function (x) { return (x.n === 7 ? "Every day" : x.b ? x.a + (x.n > 2 ? " to " : " and ") + x.b : x.a) + ", " + x.t; });
  }
  function shopFacts(s, d) {
    var bk = s.businessType === "bookable", x = d && !d.bad ? d : null, w = placeTwo(x && (x.area || x.spot) ? x : s, s), pin = x && x.pin, home = bk ? "Home service" : "Delivery";
    var out = fact("sPin", "Place", w[0] ? [esc(w[0]), esc(w[1])] : pin ? "On the map" : "Not set", pin ? '<a class="btn sm" href="https://www.google.com/maps?q=' + esc(pin) + '" target="_blank" rel="noopener">Map</a>' : "");
    if (!d) return out + '<div class="opt fa wt"><span class="ti">' + ic("sClock") + "</span>" + factTx("Opening hours") + '</div><div class="opt fa wt"><span class="ti">' + ic("sBike") + "</span>" + factTx(home) + "</div>";
    if (!x) return out; // no answer for this shop: only what the list knows
    var h = hoursLines(x.hours), v = x.delivery, f = v.on ? [v.fee].concat(v.zones).filter(function (n) { return n != null; }).sort(function (a, b) { return a - b; }) : [], lo = f[0], hi = f[f.length - 1];
    return out + fact("sClock", "Opening hours", h.length ? h : "Not set") +
      fact("sBike", home, v.on ? (hi ? money(lo) + (hi > lo ? " to " + money(hi) : "") : f.length ? "Free" : "Yes") + (bk ? ", or at the shop" : v.pickup ? ", or pick up" : "") : bk ? "At the shop only" : v.pickup ? "Pick up only" : "Not set");
  }
  // The seller first: who it is, how to reach them, and the bank account their money goes to
  function sellerRows(s, jo) {
    var n = s.contactName || (jo && jo.name) || "", b = jo && buyerBy(bKey(jo.name, jo.phone)), bank = s.payout;
    var in1 = face(b ? b.name + b.phone : n + (s.ownerPhone || ""), "sm") + factTx("Seller", esc(n) || "No name yet");
    return (b ? '<button type="button" class="opt fa" data-go="buyer/' + esc(b.key) + '">' + in1 + '<span class="end">' + ic("sChev") + "</span></button>" : '<div class="opt fa">' + in1 + "</div>") +
      fact("phone", "Phone", s.ownerPhone ? '<a href="' + waLink(s.ownerPhone) + '" target="_blank" rel="noopener">' + phoneShow(s.ownerPhone) + "</a>" : "Not set") +
      fact("mail", "Email", esc(s.email) || "Not set") +
      fact("sBank", "Bank account", bank ? [esc(bank.bankName || "Bank") + " \u00B7\u00B7\u00B7\u00B7\u00A0" + esc(bank.accountEnd), esc(bank.accountName)] : s.businessType === "bookable" ? "Not needed, buyers pay at the shop" : "Not set");
  }
  // Their WhatsApp: the number, what was used and sold, and how long it still runs
  function waFact(s) {
    if (!s.whatsapp) return fact("message-circle", "WhatsApp", "Not connected");
    var m = s.waMonth || {}, days = s.waExpiresAt ? Math.ceil((ms(s.waExpiresAt) - Date.now()) / 86400000) : 99;
    return fact("message-circle", "WhatsApp", ["Connected" + (s.waNumber ? ", " + esc(s.waNumber) : ""), m.replies ? Number(m.replies).toLocaleString("en-US") + (m.free ? " of " + Number(m.free).toLocaleString("en-US") : "") + " messages this month" : "",
      s.orders30 ? cash(s.sales30) + " from " + plural(s.orders30, "order") + " in 30 days" : "", s.waExpiresAt && days > 10 ? "Renews " + when(s.waExpiresAt) : ""], days <= 0 ? badge("red", "Ran out") : days <= 10 ? badge("amb", plural(days, "day") + " left") : "");
  }
  function subShop(el, id) {
    var s = by(id);
    if (!s) { put(el, subHead("Shop") + emp("sShop", "Shop not found", "It may have been deleted.")); return; }
    var a = s.approval, steps = (s.setup && s.setup.steps) || [], d = shopData(id), asks = s.status === "review", so = sold30(s), bks = booked30(s).length, jo = joinOf(s);
    var st = STATUS[s.status] || STATUS.setup, live = s.status === "live" || s.status === "approved", rt0 = s.rating || {}, stop = poStop(id);
    var cells = [[s.replies30, (s.replies30 || 0).toLocaleString("en-US"), "Chats"], [bks, bks, bks === 1 ? "Booking" : "Bookings"], [so.n, so.n.toLocaleString("en-US"), so.n === 1 ? "Order" : "Orders"], [so.n, cash(so.sum), "Sales"]].filter(function (x) { return x[0]; });
    var acts = (s.search ? '<a class="mc" href="../seller/?shop=' + (s.own ? "foodhunt" : encodeURIComponent(id)) + '" data-shoplink target="_blank" rel="noopener">' + ic("sArrow") + "See on Search</a>" : "") +
      (s.ownerPhone ? '<a class="mc" href="' + waLink(s.ownerPhone) + '" target="_blank" rel="noopener">' + ic("message-circle") + "Message</a>" : "") +
      (a === "approved" && can("revoke") && !s.own && !s.leftAt ? '<button class="mc" type="button" data-unapprove="' + esc(id) + '">' + ic("undo-2") + "Take off</button>" : "");
    put(el, '<div class="cov' + (s.cover ? " ph" : "") + '" style="' + (s.cover ? "background-image:url(&quot;" + esc(s.cover) + "&quot;)" : "") + '"><div class="cbar"><button class="circ gl" type="button" data-back aria-label="Back">' + ic("sBack") + "</button></div></div>" +
      '<div class="sph"><span class="splg">' + logo(s, "big") + '<em class="' + (st[0] || "set") + '">' + st[1] + "</em></span></div>" +
      '<div class="spid"><h2>' + esc(s.businessName || "Unnamed") + (live ? tick() : "") + "</h2>" +
        '<div class="spm">' + (rt0.count ? ic("star") + "<b>" + Number(rt0.avg).toFixed(1) + "</b> (" + rt0.count + ")<i></i>" : "") + (s.own ? "<span>Your shop</span><i></i>" : "") + "<span>" + esc([kindName(s), near(s)].filter(Boolean).join(" \u00B7 ") || "New shop") + "</span></div>" +
        (s.tagline ? "<p>" + esc(s.tagline) + "</p>" : "") + "</div>" +
      (asks ? '<div class="wait">' + ic("clock") + "<span>Asked to go live " + agoLong(s.reviewRequestedAt) + "</span></div>" : "") +
      ((s.status === "declined" || s.status === "revoked") && s.why ? '<div class="wait why">' + ic("message-square-text") + "<span>" + esc(s.why) + "</span></div>" : "") +
      (s.leftAt ? '<div class="wait">' + ic("clock") + "<span>" + (s.status === "paused" ? "The owner deleted their account. The shop is kept while it is paused" : "Gone for good on " + lag(s.leftAt + 30 * 86400000, { day: "numeric", month: "short" }) + ", unless the owner comes back") + "</span></div>" : "") +
      (acts ? '<div class="chips spc">' + acts + "</div>" : "") +
      hOne(jo && jo.phone) +
      (function () { var op = probOpen().filter(function (p) { return p.sid === id; }); return op.length ? sh("Open problems") + '<div class="lst">' + op.map(function (p) { return pRow(p, true); }).join("") + "</div>" : ""; })() +
      (cells.length ? sh("Last 30 days") + '<div class="strip" style="grid-template-columns:' + cells.map(function (x) { return x[2] === "Sales" ? "1.3fr" : ".85fr"; }).join(" ") + '">' + cells.map(function (x) { return '<div><b class="num">' + x[1] + "</b><span>" + x[2] + "</span></div>"; }).join("") + "</div>" : "") +
      '<div id="shv">' + shopItems(s, d) + "</div>" + shopPosts(id) +
      sh("Details") + '<div class="card opts">' + sellerRows(s, jo) + '<div id="shp">' + shopFacts(s, d) + "</div>" + waFact(s) + (s.createdAt ? fact("calendar", "Joined", when(s.createdAt)) : "") + "</div>" +
      '<p class="fn">Shop ID ' + esc(id) + "</p>" +
      (!s.setup || s.setup.done === s.setup.total || live ? "" : sh("Setup", '<span class="all" style="padding:0">' + s.setup.done + " of " + s.setup.total + "</span>") +
        '<div class="card opts">' + steps.map(function (x) { return '<div class="opt"><span class="ti ' + (x.ok ? "grn" : "") + '">' + ic(x.ok ? "check" : "clock") + '</span><span class="tx"><b>' + esc(x.t) + '</b></span><span class="end">' + (x.ok ? badge("grn", "Done") : badge("", "Not yet")) + "</span></div>"; }).join("") + "</div>") +
      sh("Private note") +
      '<div class="card cardf"><label class="fld"><textarea class="inp" id="snote" rows="3" maxlength="2000" placeholder="Only the team sees this"' + (can("note") ? "" : " readonly") + ">" + esc(s.note || "") + "</textarea></label>" +
        (can("note") ? '<button type="button" class="btn sm" data-savenote="' + esc(id) + '">Save note</button>' : "") + "</div>" +
      (can("connect") || (!s.own && (can("pause") || OWNER || can("request"))) ? sh("Manage") +
        '<div class="card opts">' +
          (can("connect") ? '<button type="button" class="opt" data-wa="' + esc(id) + '"><span class="ti">' + ic("message-circle") + '</span><span class="tx"><b>' + (s.whatsapp ? "Change WhatsApp number" : "Connect WhatsApp") + "</b>" + '</span><span class="end">' + ic("sChev") + "</span></button>" : "") +
          (!s.own && can("pause") && (live || s.status === "paused" || s.status === "left") ? '<button type="button" class="opt" data-pause="' + esc(id) + '"><span class="ti">' + ic(s.status === "paused" ? "play" : "pause") + '</span><span class="tx"><b>' + (s.status === "paused" ? "Open the shop again" : "Pause the shop") + "</b></span></button>" : "") +
          (A.posts && can("pause") && (stop || (!s.own && live)) ? '<button type="button" class="opt" data-postop="' + esc(id) + '"><span class="ti">' + ic("image") + '</span><span class="tx"><b>' + (stop ? "Let it post again" : "Stop its posts") + "</b>" + (stop ? "<span>" + cap(until(stop.till)) + ". " + esc(stop.why) + "</span>" : "") + "</span></button>" : "") +
          (!s.own && (OWNER || can("request")) ? '<button type="button" class="opt" data-del="' + esc(id) + '" style="color:var(--red)"><span class="ti red">' + ic("trash-2") + '</span><span class="tx"><b>' + (OWNER ? "Delete account" : "Ask to delete") + "</b></span></button>" : "") +
        "</div>" : "") +
      '<div class="grow1"></div>' +
      (!s.own && !s.leftAt && can("approve") && a !== "approved" ? '<div class="foot">' + (asks ? '<button type="button" class="btn grow" data-decline="' + esc(id) + '">Decline</button>' : "") + '<button type="button" class="btn pr grow" data-approve="' + esc(id) + '">' + ic("check") + "Approve</button></div>" : ""));
    var A1 = $("#shv", el), B1 = $("#shp", el); A1._h = shopItems(s, d); B1._h = shopFacts(s, d);
  }
  // an item's photo, big
  function openItem(id, i) {
    var s = by(id), d = A.sd && A.sd[id] && A.sd[id].d, x = d && d.items && d.items[i]; if (!s || !x) return;
    sheet({ title: esc(x.name), sub: money(x.price) + (x.mins ? " \u00B7 " + minsText(x.mins) : "") + (x.cat ? " \u00B7 " + esc(x.cat) : ""), body: '<img class="bigim" src="' + esc(x.img) + '" alt="">', acts: [{ t: "Close" }] });
  }
  // a no always says what to fix; the seller reads it in their shop and can send it again
  var FIX = ["Add a clearer shop photo.", "Add photos of your real items.", "Check your shop\u2019s place on the map.", "The bank account is not in your name."],
    FIXB = ["Add a clearer shop photo.", "Add photos of your own work.", "Check your shop\u2019s place on the map.", "Check your opening hours."];
  function askFix(id, decision) {
    var s = by(id) || {}, no = decision === "decline", Q = s.businessType === "bookable" ? FIXB : FIX;
    sheet({ title: no ? "Decline " + esc(s.businessName || "this shop") + "?" : "Take " + esc(s.businessName || "this shop") + " off Stafly?", sub: "What should they fix? They will see this.",
      body: '<div class="qk">' + Q.map(function (t, i) { return '<button type="button" data-fix="' + i + '">' + t.replace(/\.$/, "") + "</button>"; }).join("") + '</div><label class="fld"><textarea class="inp" id="fixt" maxlength="200" aria-label="What should they fix?"></textarea></label>',
      init: function (box) { var f = $("#fixt", box); f.oninput = function () { f.classList.remove("bad"); }; $$("[data-fix]", box).forEach(function (b) { b.onclick = function () { var t = Q[+b.getAttribute("data-fix")]; if (f.value.indexOf(t) < 0) f.value = (f.value.trim() ? f.value.trim() + " " : "") + t; f.classList.remove("bad"); }; }); },
      acts: [{ t: "Cancel" }, { t: no ? "Decline" : "Take off", sure: 1, fn: function (box, done) {
        var f = $("#fixt", box), v = f.value.trim(); if (!v) { f.classList.add("bad"); f.placeholder = "Say what they should fix"; f.focus(); return; }
        done().then(function () { decide(id, decision, v); });
      } }] });
  }
  function waSheet(id) {
    var s = by(id) || {};
    sheet({ title: "WhatsApp number", sub: s.whatsapp ? "Connected. Number ID " + esc(s.phoneNumberId) : "Copy the phone number ID and a permanent token from Meta WhatsApp Manager.",
      body: '<label class="fld"><span>Phone number ID</span><input class="inp num" id="cpid" value="' + esc(s.phoneNumberId || "") + '"></label>' +
        '<label class="fld"><span>Permanent token</span><input class="inp" id="ctok" type="password" autocomplete="off"></label>' +
        '<label class="fld"><span>Owner alert number</span><input class="inp num" id="cown" inputmode="numeric" placeholder="2348012345678" value="' + esc(s.ownerPhone || "") + '"></label>',
      acts: [{ t: "Cancel" }, { t: s.whatsapp ? "Update" : "Connect", pr: 1, fn: function (box, done) {
        var v = { sellerId: id, phoneNumberId: $("#cpid", box).value.trim(), whatsappToken: $("#ctok", box).value.trim(), ownerPhoneNumber: $("#cown", box).value.trim() };
        if (!v.phoneNumberId || !v.whatsappToken) { toast("Phone number ID and token are both needed"); return; }
        post("/api/admin/connect-seller-whatsapp", v).then(function () { done().then(function () { toast("WhatsApp connected"); reload(); }); }).catch(function (e) { toast(e.message); });
      } }] });
  }
  function decide(id, decision, why) {
    var s = by(id) || {};
    return post("/api/admin/approval", { sellerId: id, decision: decision, why: why || "" }).then(function () {
      toast(decision === "approve" ? (s.businessName || "Shop") + (s.fromSearch ? " is on Stafly now" : " approved" + (s.whatsapp ? "" : ". Connect their WhatsApp next.")) : decision === "decline" ? "Declined. They can fix it and ask again" : (s.businessName || "Shop") + " is off Stafly");
      return reload();
    }).then(function () { if (L.sub) $("#sub").scrollTop = 0; }).catch(function (e) { toast(e.message); });
  }

  // ------------------------------------------------------------ BUYERS
  function bRep(b) { return b.reports.some(function (p) { return p.state === "open"; }); }
  function wentAway(b) {
    var n = b.times, x = n % 100 > 10 && n % 100 < 14 ? 0 : n % 10;
    return b.left ? "Deleted " + agoLong(b.left) + (n > 1 ? ", the " + n + (["th", "st", "nd", "rd"][x] || "th") + " time" : "") : "Came back" + (n > 1 ? " " + n + " times" : "");
  }
  function bRow(b) {
    var pl = lastPlace(b), n = b.orders.length;
    return row('data-go="buyer/' + esc(b.key) + '"', face(b.name + b.phone), esc(b.name), sb([esc(pl), n ? plural(n, "order") : b.books.length ? plural(b.books.length, "booking") : "No orders yet"]),
      '<span class="rt"><b>' + (b.spent ? cash(b.spent) : "") + "</b><small>" + (bRep(b) ? badge("", "Reported") : b.left ? badge("", "Left") : n && b.orders.every(function (o) { return o.status === "pending"; }) ? badge("", "Not paid") : b.last ? ago(b.last) : "") + "</small></span>");
  }
  function aRow(b) { return row('data-go="buyer/' + esc(b.key) + '"', face(b.name + b.phone), esc(b.name), sb([wentAway(b)]), '<span class="rt">' + (b.left ? badge("", "Left") : "") + "</span>"); }
  function pageBuyers(el) {
    var all = buyers(), wk = Date.now() - 7 * 86400000, fresh = all.filter(function (b) { return b.first >= wk; }).length, rep = all.filter(bRep).length, away = BUY.away.length;
    if (A.bchip === "left" && !away) A.bchip = "all";
    var top = all.filter(function (b) { return b.spent; }).sort(function (a, b) { return b.spent - a.spent; }).slice(0, 8);
    put(el, '<div class="m-h"><h1>Buyers</h1><button class="circ" type="button" data-find="bfind" aria-label="Search">' + ic("sSearch") + "</button></div>" +
      '<label class="find' + (A.bq ? "" : " hide") + '" id="bfind">' + ic("search") + '<input type="search" id="bq" placeholder="Name or phone" value="' + esc(A.bq || "") + '"></label>' +
      (top.length > 3 ? sh("Top buyers", '<span class="all" style="padding:0">last 30 days</span>') + '<div class="rail">' + top.map(function (b) { return '<button type="button" data-go="buyer/' + esc(b.key) + '">' + face(b.name + b.phone, "lg") + "<b>" + esc(/^[\d+]/.test(b.name) ? "\u2026" + String(b.name).replace(/\D/g, "").slice(-4) : String(b.name).split(" ")[0]) + '</b><small class="num">' + cash(b.spent) + "</small></button>"; }).join("") + "</div>" : "") +
      swHtml("data-bchip", A.bchip || "all", [["all", "All", all.length || ""], ["new", "New", fresh || ""], ["report", "Reported", rep || ""]].concat(away ? [["left", "Left", away]] : [])) +
      '<div id="blist" data-own></div>');
    drawBuyers();
  }
  function drawBuyers() {
    var box = $("#blist"); if (!box) return;
    var q = String(A.bq || "").trim().toLowerCase(), ch = A.bchip || "all", wk = Date.now() - 7 * 86400000, qd = q.replace(/\D/g, "").replace(/^0/, "");
    var all = buyers(), list = (ch === "left" ? BUY.away : q ? BUY.all : all).filter(function (b) {
      if (q) return b.name.toLowerCase().indexOf(q) > -1 || (qd.length > 2 && String(b.phone).replace(/\D/g, "").indexOf(qd) > -1);
      return ch === "new" ? b.first >= wk : ch === "report" ? bRep(b) : true;
    });
    put(box, list.length ? '<div class="lst">' + list.slice(0, A.bN).map(ch === "left" && !q ? aRow : bRow).join("") + "</div>" + more(list, A.bN, "b") : emp(q ? "search" : "sUsers", q ? "Nothing found" : ch === "report" ? "No open reports" : ch === "new" ? "No new buyers this week" : "No buyers yet", ""));
  }
  // The posts and comments this buyer reported, and what came of it. Somebody who reports a shop again and again is seen here
  function repBy(b) {
    return b.said.slice().sort(function (y, z) { return z[0].at - y[0].at; }).map(function (y) {
      var r = y[0], x = y[1], done = x.st === "down" ? "Taken down" : x.st === "kept" && r.at <= ms(x.when) ? "Kept" : "";
      return row(x.c ? 'data-cm="' + esc(poKey(x)) + '"' : 'data-go="post/' + esc(poKey(x)) + '"', x.c ? cmFace(x) : poPic(x), esc(A.posts.reasons[r.why] || A.posts.reasons.other), sb([esc(x.shop), x.c ? "Comment" : ""]), '<span class="rt"><small>' + ago(r.at) + "</small>" + (done ? badge("", done) : "") + "</span>");
    });
  }
  function subBuyer(el, k) {
    var b = buyerBy(k);
    if (!b) { put(el, subHead("Buyer") + emp("sUsers", "Buyer not found", "")); return; }
    var openR = b.reports.filter(function (p) { return p.state === "open"; }), said = repBy(b), own = b.sid && by(b.sid), nx = b.books.filter(function (x) { return x.stage === "booked"; }).length;
    put(el, subHead("Buyer") +
      '<div class="pf">' + face(b.name + b.phone, "xl") + "<h2>" + esc(b.name) + "</h2><p>" + [b.phone && b.named ? phoneShow(b.phone) : "", esc(lastPlace(b))].filter(Boolean).join(" \u00B7 ") + "</p>" + (b.joined ? "<p>Joined " + when(b.joined) + "</p>" : "") + (b.times ? "<p>" + wentAway(b).replace("Deleted ", "Deleted their account ").replace("Came", "Deleted their account and came") + "</p>" : "") + "</div>" +
      (b.phone ? '<div class="chips spc" style="justify-content:center"><a class="mc" href="' + waLink(b.phone) + '" target="_blank" rel="noopener">' + ic("message-circle") + "Message</a></div>" : "") +
      (own ? sh("Their shop") + '<div class="lst">' + row('data-go="shop/' + esc(own.sellerId) + '"', logo(own), esc(own.businessName || "Unnamed"), sb([kindName(own), esc(near(own))]), '<span class="rt">' + sBadge(own.status) + "</span>") + "</div>" : "") +
      (b.orders.length ? sh("Last 30 days") +
        '<div class="tiles"><div><div class="t9"><span>Spent</span></div><b class="num">' + cash(b.spent) + '</b></div><div><div class="t9"><span>Orders</span></div><b class="num">' + b.orders.length + "</b></div></div>" : "") +
      (!b.orders.length && !b.books.length && !b.reports.length ? sh("Orders") + emp("sOrders", "No orders yet", "") : "") +
      hOne(b.phone) +
      (openR.length ? sh("Open problems") + '<div class="lst">' + openR.map(pRow).join("") + "</div>" : "") +
      (b.books.length ? sh("Bookings", nx && nx < b.books.length ? '<span class="all" style="padding:0">' + nx + " to come</span>" : "") + '<div class="lst">' + b.books.slice().sort(function (x, y) { return ms(y.at) - ms(x.at); }).slice(0, 10).map(function (x) { return kRow(x, 2); }).join("") + "</div>" : "") +
      (b.orders.length ? sh("Orders") + '<div class="lst">' + b.orders.slice(0, A.boN).map(function (o) {
        return row('data-go="order/' + esc(o.ref) + '"', logo(by(o.sid) || { businessName: o.shop, sellerId: o.sid }), esc(o.shop), sb([day(o.paidAt || o.createdAt), itemsN(o)]), '<span class="rt"><b>' + cash(o.total) + "</b><small>" + oBadge(o) + "</small></span>");
      }).join("") + "</div>" + more(b.orders, A.boN, "bo") : "") +
      (b.reports.length > openR.length ? sh("Closed problems") + '<div class="lst">' + b.reports.filter(function (p) { return p.state !== "open"; }).map(pRow).join("") + "</div>" : "") +
      (said.length ? sh("Posts they reported") + '<div class="lst">' + said.join("") + "</div>" : ""));
  }

  // ------------------------------------------------------------ POSTS
  // Every post of every shop with how it does, what people reported, what was taken down, and the rules (server/admin/posts.js).
  // A post is named "<shop>/<post>", a comment under it "<shop>/<post>/<comment>". check = somebody has to look at it
  function loadPosts() { return api("/api/admin/posts").then(function (d) { A.posts = d; A.poT = Date.now(); for (var k in A.pd) A.pd[k].t = 0; }); }
  function poList(also) { var d = A.posts || {}; return (d.posts || []).concat((also && d.comments) || []); }
  function poKey(x) { return x.sid + "/" + x.id + (x.c ? "/" + x.c : ""); }
  function poBy(k) { return poList(1).filter(function (x) { return poKey(x) === k; })[0] || null; }
  function poShop(x) { return by(x.sid) || { businessName: x.shop, sellerId: x.sid }; }
  function poHid(x) { return x.st === "wait" || x.st === "down"; } // buyers don't see it
  function poAgain(x) { return x.st === "down" && !!x.ask && !x.ask.no; } // its shop asks for a second look
  function poNew(x) { return x.st === "kept" ? x.reports.filter(function (r) { return r.at > ms(x.when); }) : x.reports; } // reported since somebody looked
  function poAt(x) { return poAgain(x) ? x.ask.at : x.reports.length ? x.reports[0].at : x.at; }
  function poCheck() { return poList(1).filter(function (x) { return x.check; }).sort(function (a, b) { return poHid(b) - poHid(a) || poAt(a) - poAt(b); }); } // what buyers don't see comes first, then who waits longest
  function poWhy(x) { // what most people said about it
    var n = {}, top = ""; poNew(x).forEach(function (r) { n[r.why] = (n[r.why] || 0) + 1; if (!top || n[r.why] > n[top]) top = r.why; });
    return A.posts.reasons[top] || A.posts.reasons.other;
  }
  function poImg(x, u) { return '<img src="' + esc(poHid(x) ? u : small(u)) + '"' + (poHid(x) ? "" : ' data-full="' + esc(u) + '"') + ' alt="" loading="lazy">'; } // a hidden photo opens with a key: it comes from our own server only
  function poPic(x) { return (x.photos || []).length ? '<span class="logo ph">' + poImg(x, x.photos[0]) + "</span>" : logo(poShop(x)); }
  function until(t) { var d = day(t); return "until " + (/^To/.test(d) ? d.toLowerCase() : d); }
  function mate(by) { return by === "Owner" ? OWNER ? "you" : "the founder" : by === (A.me || {}).name ? "you" : by; } // who of the team it was
  function poWho(x) { return x.by ? " by " + esc(mate(x.by)) : ""; }
  function cmWho(c) { return c.phone ? person(c.w, c.phone) : null; } // who wrote a comment; null = the shop itself
  function cmFace(c, cls) { var b = cmWho(c); return b ? pFace(b, cls) : logo(poShop(c), cls); }
  function poRow(x) {
    var n = poNew(x).length, end = '<span class="rt"><small>' + ago(poAt(x)) + "</small>" + (x.st === "wait" ? badge("", "Hidden") : "") + "</span>";
    if (x.c) return row('data-cm="' + esc(poKey(x)) + '"', cmFace(x), poWhy(x), sb(["\u201C" + esc(x.t) + "\u201D"]), end);
    return row('data-go="post/' + esc(poKey(x)) + '"', poPic(x), poAgain(x) ? "Second look" : poWhy(x), sb([esc(x.shop), n > 1 && !poAgain(x) ? plural(n, "report") : ""]), end);
  }
  function poTile(x, bare) {
    var n = [x.seen ? plural(x.seen, "view") : "", x.ordered ? plural(x.ordered, "order") : x.asked ? plural(x.asked, "chat") : ""].filter(Boolean).join(" \u00B7 ");
    return '<button type="button" data-go="post/' + esc(poKey(x)) + '"><span class="im' + (x.photos.length ? "" : " wd") + '">' + (x.photos.length ? poImg(x, x.photos[0]) : "<q>" + esc(x.text) + "</q>") + (poHid(x) ? "<em>Hidden</em>" : x.kind === "live" ? "<em>Live</em>" : "") + "</span>" +
      (bare ? "" : "<b>" + esc(x.shop) + '</b><small class="num">' + (n || agoLong(x.at)) + "</small>") + "</button>";
  }
  function subPosts(el) {
    if (!A.posts) { put(el, subHead("Posts") + emp("image", "Couldn\u2019t load the posts", "")); return; }
    var chk = poCheck(), down = poList().filter(function (x) { return x.st === "down"; }).sort(function (a, b) { return ms(b.when) - ms(a.when); }), up = poList().length - down.length, stops = A.posts.stops || [], t = A.pot || (A.pot = chk.length ? "check" : "all");
    put(el, subHead("Posts", '<button class="circ" type="button" data-go="postrules" aria-label="Rules">' + ic("sSettings") + "</button>") +
      swHtml("data-pot", t, [["check", "To check", chk.length || ""], ["all", "All", up || ""], ["down", "Taken down", down.length || ""]]) +
      (t === "check" ? (chk.length ? '<div class="lst">' + chk.map(poRow).join("") + "</div>" : emp("sCheck", "Nothing to check", ""))
        : t === "down" ? (stops.length ? sh("Can\u2019t post now") + '<div class="lst">' + stops.map(function (s) { return row('data-go="shop/' + esc(s.sid) + '"', logo(poShop(s)), esc(s.shop), sb([esc(s.why)]), rt(until(s.till))); }).join("") + "</div>" + (down.length ? sh("Posts") : "") : "") +
          (down.length ? '<div class="lst">' + down.map(function (x) { return row('data-go="post/' + esc(poKey(x)) + '"', poPic(x), esc(x.shop), sb([esc(x.why)]), rt(ago(ms(x.when)))); }).join("") + "</div>" : stops.length ? "" : emp("image", "Nothing taken down", ""))
        : (up > 6 || A.pq ? '<label class="find">' + ic("search") + '<input type="search" id="pq" placeholder="Shop or words" value="' + esc(A.pq || "") + '" autocomplete="off"></label>' : "") +
          '<div class="chips">' + [["", "All"], ["live", "Live"], ["post", "Posts"]].map(function (c) { return '<button class="mc t' + ((A.pok || "") === c[0] ? " on" : "") + '" type="button" data-pok="' + c[0] + '">' + c[1] + "</button>"; }).join("") + '</div><div id="plist" data-own></div>'));
    drawPosts();
  }
  function drawPosts() {
    var box = $("#plist"), q = String(A.pq || "").trim().toLowerCase(); if (!box) return;
    var l = poList().filter(function (x) { return x.st !== "down" && (!A.pok || x.kind === A.pok) && (!q || (x.shop + " " + x.text).toLowerCase().indexOf(q) > -1); });
    put(box, l.length ? '<div class="itg pog">' + l.slice(0, A.pN).map(function (x) { return poTile(x); }).join("") + "</div>" + more(l, A.pN, "p") : q ? emp("search", "Nothing found", "") : emp("image", A.pok === "live" ? "Nothing on Live now" : "No posts yet", ""));
  }
  // ---- One post: its photos, the shop and the words, how it does, what people reported, the comments
  function postData(k) {
    var x = (A.pd = A.pd || {})[k] || (A.pd[k] = { t: 0, d: null });
    if (!x.w && Date.now() - x.t > 60000) {
      x.w = 1; api("/api/admin/posts/" + k.split("/").map(encodeURIComponent).join("/")).then(function (d) { d.comments = threads(d.comments); x.d = d; }, function () { x.d = x.d || {}; }).then(function () { x.t = Date.now(); x.w = 0; if (L.sub === "post/" + k) renderSub(); });
    }
    return x.d;
  }
  // The comments as buyers see them: the newest first, each with its answers under it
  function threads(l) {
    var at = {}, top = []; l.forEach(function (c) { at[c.c] = [c]; });
    l.forEach(function (c) { if (c.to && at[c.to]) at[c.to].push(c); else top.push(c); });
    return top.reverse().reduce(function (o, c) { return o.concat(at[c.c]); }, []);
  }
  // Who reported it, the newest first: what they said, and their own page a tap away. Only the team sees this, never the shop
  function poReports(x, all) {
    var l = poNew(x);
    return !l.length ? "" : sh("Reported by") + '<div class="lst">' + l.slice(0, all ? l.length : A.prN).map(function (r) {
      var b = person("", r.phone);
      return "<" + (b ? 'button type="button" data-go="buyer/' + esc(b.key) + '"' : "div") + ' class="row cm">' + pFace(b, "sm") + '<span class="tx"><b>' + esc(b ? b.name : "Not signed in") + " <small>" + ago(r.at) + "</small></b><span>" + esc(A.posts.reasons[r.why] || A.posts.reasons.other) + "</span>" +
        (r.note ? "<span>\u201C" + esc(r.note) + "\u201D</span>" : "") + "</span></" + (b ? "button" : "div") + ">";
    }).join("") + "</div>" + (all ? "" : more(l, A.prN, "pr"));
  }
  function cmRow(x, c) {
    return '<button type="button" class="row cm' + (c.to ? " to" : "") + '" data-cm="' + esc(poKey(x) + "/" + c.c) + '">' + cmFace({ w: c.w, phone: c.phone, sid: x.sid, shop: x.shop }, "sm") + '<span class="tx"><b>' + esc((cmWho(c) || c).name || c.w) + " <small>" + ago(c.at) + "</small></b><span>" + esc(c.t) + "</span>" + (c.check ? badge("", poHid(c) ? "Hidden" : "Reported") : "") + "</span></button>";
  }
  function subPost(el, k) {
    var x = poBy(k), d = x && postData(k), said = (d && d.comments) || [], n = x && x.photos.length;
    if (!x) { put(el, subHead("Post") + emp("image", "This post is gone", "")); return; }
    var again = poAgain(x), left = Math.max(0, x.till - Date.now()) / 3600000, cells = [["seen", "View"], ["likes", "Like"], ["asked", "Chat"], ["ordered", "Order"]].filter(function (c) { return x[c[0]]; });
    put(el, subHead("Post") +
      (n ? '<div class="pos"><div' + (n > 1 ? " data-pos" : "") + ">" + x.photos.map(function (u) { return '<button type="button" data-big aria-label="See the whole photo">' + poImg(x, u) + poImg(x, u) + "</button>"; }).join("") + "</div>" + (n > 1 ? "<em>1 of " + n + "</em>" : "") + (x.st === "wait" ? "<em>Hidden</em>" : "") + "</div>" : "") +
      (x.st && (x.st !== "wait" || !n) ? '<div class="wait why">' + ic(x.st === "kept" ? "check" : "eye-off") + "<span>" + (x.st === "wait" ? "Hidden" : (x.st === "down" ? "Taken down" : "Kept") + poWho(x) + ", " + agoLong(x.when) + (x.why ? "<br>" + esc(x.why) : "")) + "</span></div>" : "") +
      '<div class="card opts"><button type="button" class="opt" data-go="shop/' + esc(x.sid) + '">' + logo(poShop(x), "sm") + '<span class="tx"><b>' + esc(x.shop) + "</b><span>" + (x.kind === "live" ? "Live" : "Post") + ", " + agoLong(x.at) + (x.st === "down" ? "" : " \u00B7 " + (left < 1 ? Math.ceil(left * 60) + " min" : left < 48 ? Math.round(left) + " h" : Math.round(left / 24) + " days") + " left") + '</span></span><span class="end">' + ic("sChev") + "</span></button>" +
        (x.text ? '<div class="opt pw">' + esc(x.text) + "</div>" : "") + "</div>" +
      (again ? sh("They ask for a second look", '<span class="all" style="padding:0">' + ago(x.ask.at) + "</span>") + '<div class="card note"><p style="color:var(--ink)">' + esc(x.ask.t) + "</p></div>" : "") +
      poReports(x) +
      (cells.length ? sh("So far") + '<div class="strip" style="grid-template-columns:repeat(' + cells.length + ',1fr)">' + cells.map(function (c) { var v = x[c[0]]; return '<div><b class="num">' + v.toLocaleString("en-US") + "</b><span>" + c[1] + (v === 1 ? "" : "s") + "</span></div>"; }).join("") + "</div>" : "") +
      (x.quiet || x.comments ? sh("Comments", '<span class="all" style="padding:0">' + (x.quiet ? "off" : x.comments) + "</span>") : "") +
      (x.quiet || !x.comments ? "" : d ? '<div class="lst">' + said.slice(0, A.pcN).map(function (c) { return cmRow(x, c); }).join("") + "</div>" + more(said, A.pcN, "pc") : '<div class="card opts"><div class="opt fa wt">' + face("", "sm") + factTx("&nbsp;") + "</div></div>") +
      '<div class="grow1"></div>' +
      (!can("approve") ? "" : '<div class="foot">' + (x.st === "down" ? (again ? '<button type="button" class="btn grow" data-poset="no">Stays down</button>' : "") + '<button type="button" class="btn grow' + (again ? " pr" : "") + '" data-poset="keep">Put it back</button>'
        : '<button type="button" class="btn grow dn" data-podown>Take down</button>' + (x.check ? '<button type="button" class="btn pr grow" data-poset="keep">' + ic("check") + "Keep it</button>" : "")) + "</div>"));
    $$("[data-pos]", el).forEach(posSay);
  }
  function posSay(b) { $("em", b.parentNode).textContent = Math.round(b.scrollLeft / b.clientWidth) + 1 + " of " + b.children.length; }
  document.addEventListener("scroll", function (e) { var b = e.target; if (b.hasAttribute && b.hasAttribute("data-pos")) posSay(b); }, { capture: true, passive: true });
  // what: "keep" = it stays or comes back, "down" = nobody sees it any more, "no" = the second look changed nothing
  function poSet(x, what, why, said) {
    return post("/api/admin/posts/decide", { sid: x.sid, id: x.id, c: x.c || "", do: what, why: why || "" }).catch(function (e) { said = e.message; if (e.status !== 404) { toast(said); throw e; } })
      .then(loadPosts).then(function () { toast(said); if (x.check && !x.c) back(); renderAll(); }).catch(function () {}); // the next one is in the list
  }
  function askDown(x) {
    var R = A.posts.reasons, W = Object.keys(R).filter(function (w) { return w !== "other"; }), first = x.reports.length && poWhy(x) !== R.other ? poWhy(x) : "";
    sheet({ title: "Take this post down?", sub: "Why? " + esc(x.shop) + " will see this.",
      body: '<div class="qk">' + W.map(function (w) { return '<button type="button" data-w="' + w + '">' + R[w] + "</button>"; }).join("") + '</div><label class="fld"><textarea class="inp" id="pwhy" maxlength="120" aria-label="Why?">' + first + "</textarea></label>",
      init: function (box) { var f = $("#pwhy", box); f.oninput = function () { f.classList.remove("bad"); }; $$("[data-w]", box).forEach(function (b) { b.onclick = function () { f.value = R[b.getAttribute("data-w")]; f.classList.remove("bad"); }; }); },
      acts: [{ t: "Cancel" }, { t: "Take down", sure: 1, fn: function (box, done) {
        var f = $("#pwhy", box), v = f.value.trim(); if (!v) { f.classList.add("bad"); f.focus(); return; }
        done().then(function () { poSet(x, "down", v, "Taken down"); });
      } }] });
  }
  function inWords(t) { t = String(t || "").replace(/\s+/g, " ").trim(); return "\u201C" + (t.length > 120 ? t.slice(0, 118).trim() + "\u2026" : t) + "\u201D"; }
  function openComment(k) {
    var at = k.lastIndexOf("/"), pk = k.slice(0, at), x = poBy(pk) || {}, d = A.pd && A.pd[pk] && A.pd[pk].d, all = (d && d.comments) || [], c = all.filter(function (y) { return y.c === k.slice(at + 1); })[0] || poBy(k); if (!c) return;
    var n = all.filter(function (y) { return y.to === c.c; }).length, one = { sid: x.sid || c.sid, id: x.id || c.id, c: c.c, check: c.check }, del = { t: "Delete", dn: 1, fn: function (box, done) { done().then(function () {
      return confirmIt("Delete this comment?", inWords(c.t) + (n ? "\n" + (n > 1 ? "Its " + n + " answers are" : "Its answer is") + " deleted too." : ""), "Delete", true);
    }).then(function (ok) { if (ok) poSet(one, "down", "", "Deleted"); }); } };
    var b = cmWho(c), shop = { sid: one.sid, shop: x.shop || c.shop };
    sheet({ title: "Comment", sub: agoLong(c.at) + (n ? " \u00B7 " + plural(n, "answer") : ""),
      body: '<div class="card opts"><button type="button" class="opt" data-go="' + esc(b ? "buyer/" + b.key : "shop/" + shop.sid) + '">' + cmFace({ w: c.w, phone: c.phone, sid: shop.sid, shop: shop.shop }, "sm") + '<span class="tx"><b>' + esc(b ? b.name : shop.shop) + "</b><span>" + (b ? "Buyer" : "Shop") + '</span></span><span class="end">' + ic("sChev") + '</span></button><div class="opt pw">' + esc(c.t) + "</div>" + (L.sub === "post/" + pk ? "" : '<button type="button" class="opt" data-see>' + poPic(x) + '<span class="tx"><b>See the post</b><span>' + esc(shop.shop) + '</span></span><span class="end">' + ic("sChev") + "</span></button>") + "</div>" + poReports(c, 1),
      init: function (box, done) { $$("[data-see], [data-go]", box).forEach(function (b) { b.onclick = function (e) { e.stopPropagation(); done().then(function () { open(b.getAttribute("data-go") || "post/" + pk); }); }; }); },
      acts: !can("approve") ? [{ t: "Close" }] : c.check ? [del, { t: "Keep it", pr: 1, fn: function (box, done) { done().then(function () { poSet(one, "keep", "", "Kept"); }); } }] : [{ t: "Close" }, del] });
  }
  // ---- On a shop's page: its newest posts, and stopping it from posting for some days
  function poStop(id) { return ((A.posts && A.posts.stops) || []).filter(function (s) { return s.sid === id; })[0] || null; }
  function shopPosts(id) {
    var l = poList().filter(function (x) { return x.sid === id && x.st !== "down"; });
    return l.length ? sh("Posts", l.length > 3 ? '<button type="button" class="all" data-poshop="' + esc(id) + '">See all</button>' : "") + '<div class="itg po3">' + l.slice(0, 3).map(function (x) { return poTile(x, 1); }).join("") + "</div>" : "";
  }
  function setStop(id, days, why, said) { return post("/api/admin/posts/stop", { sid: id, days: days, why: why }).then(loadPosts).then(function () { toast(said); renderAll(); }).catch(function (e) { toast(e.message); }); }
  function askStop(id) {
    var s = by(id) || {}, days = "7", name = s.businessName || "this shop";
    if (poStop(id)) { confirmIt("Let " + name + " post again?", "", "Let it post").then(function (ok) { if (ok) setStop(id, 0, "", "It can post again"); }); return; }
    var box = sheet({ title: "Stop posts from " + esc(name) + "?", sub: "Why? They will see this.", body: swHtml("data-days", days, [["1", "1 day"], ["7", "7 days"], ["30", "30 days"]]) + '<label class="fld"><textarea class="inp" id="pstop" maxlength="120" aria-label="Why?"></textarea></label>',
      init: function (b) { var f = $("#pstop", b); f.oninput = function () { f.classList.remove("bad"); }; $$("[data-days]", b).forEach(function (t) { t.onclick = function () { days = t.getAttribute("data-days"); slideSwitch(t); }; }); },
      acts: [{ t: "Cancel" }, { t: "Stop", sure: 1, fn: function (b, done) {
        var f = $("#pstop", b), v = f.value.trim(); if (!v) { f.classList.add("bad"); f.focus(); return; }
        done().then(function () { setStop(id, +days, v, "Stopped"); });
      } }] });
    fitSwitches(box);
  }
  // ---- The rules. The founder changes them here; nothing counts before it is saved, and what is not saved yet stays as it was typed (A.rl)
  var N1 = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 20, 25, 30, 40, 50, 60], N5 = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 60, 70, 80, 90, 100], ND = [1, 2, 3, 5, 7, 10, 14, 21, 30, 45, 60, 90];
  var RULES = [["Live", [["liveHours", "Stays up", [1, 2, 3, 6, 9, 12, 18, 24, 36, 48, 72], "hour"], ["liveADay", "A shop can post", N1, "a day"]]],
    ["Posts", [["postDays", "Stays up", ND, "day"], ["postsADay", "A shop can post", N1, "a day"], ["posts", "A shop can have", N1, "at once"]]],
    ["Bad posts", [["reports", "Hidden after", N1, "report"], ["downs", "Can\u2019t post after", N1, "taken down"], ["downDays", "Within", ND, "day"], ["stopDays", "Can\u2019t post for", ND, "day"]]],
    ["What counts in \u201CFor you\u201D", [["know", "Knows the shop", N5, "point"], ["like", "Likes that kind", N5, "point"], ["fresh", "It is new", N5, "point"], ["good", "Others like it", N5, "point"], ["near", "The shop is near", N5, "point"], ["apart", "Same shop again", N1, "post"], ["fair", "A little seen post", N1, "place"]]]];
  function rulesNow() { return A.rl || (A.posts || {}).rules || {}; }
  function ruleSays(k, n, unit) {
    if (k === "fair") return n ? "Every " + n + (n % 10 === 1 && n !== 11 ? "st" : n % 10 === 2 && n !== 12 ? "nd" : n % 10 === 3 && n !== 13 ? "rd" : "th") : "Never";
    if (k === "apart" && !n) return "Any time";
    return / /.test(unit) ? n + " " + unit : (k === "apart" ? "after " : "") + plural(n, unit);
  }
  function ruleNext(k, steps, d) { // the next number up or down, null at the end
    var n = rulesNow()[k], lim = (A.posts.limits || {})[k] || [n, 0, 100], l = steps.filter(function (x) { return x >= lim[1] && x <= lim[2] && (d > 0 ? x > n : x < n); });
    return l.length ? l[d > 0 ? 0 : l.length - 1] : null;
  }
  function ruleOf(k) { var r; RULES.forEach(function (g) { g[1].forEach(function (x) { if (x[0] === k) r = x; }); }); return r; }
  function ruleEnd(r) {
    var k = r[0], b = function (d, i, t) { return '<button type="button" data-rl="' + k + '" data-d="' + d + '" aria-label="' + t + '"' + (ruleNext(k, r[2], d) == null ? " disabled" : "") + ">" + ic(i) + "</button>"; }, v = '<b class="num">' + ruleSays(k, rulesNow()[k], r[3]) + "</b>";
    return OWNER ? b(-1, "minus", "Less") + v + b(1, "plus", "More") : v;
  }
  function rulesDiff() { var was = A.posts.rules, now = rulesNow(), o = {}; Object.keys(was).forEach(function (k) { if (String(was[k]) !== String(now[k])) o[k] = now[k]; }); return o; }
  function wordCard(k, name) {
    return sh(name) + '<div class="card cardf">' + ((rulesNow()[k] || []).length ? '<div class="qk">' + rulesNow()[k].map(function (w) { return OWNER ? '<button type="button" data-wdx="' + k + '" data-word="' + esc(w) + '" aria-label="Take out ' + esc(w) + '">' + esc(w) + ic("x") + "</button>" : "<span>" + esc(w) + "</span>"; }).join("") + "</div>" : "") +
      (OWNER ? '<div class="wdf"><input class="inp" id="' + k + '" maxlength="40" autocomplete="off" autocapitalize="off" placeholder="Add a word"><button type="button" class="btn" data-wdadd="' + k + '">Add</button></div>' : "") + "</div>";
  }
  function subPostRules(el) {
    if (!A.posts) { subPosts(el); return; }
    var R = rulesNow(), other = RULES.some(function (g) { return g[1].some(function (r) { return R[r[0]] !== A.posts.limits[r[0]][0]; }); });
    put(el, subHead("Rules for posts") + RULES.map(function (g) { return sh(g[0]) + '<div class="card opts">' + g[1].map(function (r) { return '<div class="opt rl"><span class="tx"><b>' + r[1] + '</b></span><span class="stp" data-stp="' + r[0] + '">' + ruleEnd(r) + "</span></div>"; }).join("") + "</div>"; }).join("") +
      (OWNER || R.words.length ? wordCard("words", "Words never allowed") : "") + (OWNER || R.wordsOk.length ? wordCard("wordsOk", "Words always allowed") : "") +
      (OWNER && other ? '<button type="button" class="btn sall" data-rlusual>Back to the usual numbers</button>' : "") +
      '<div class="grow1"></div><div class="foot' + (Object.keys(rulesDiff()).length ? "" : " hide") + '" id="rlf"><button type="button" class="btn grow" data-rlno>Cancel</button><button type="button" class="btn pr grow" data-rlok>Save</button></div>');
  }
  function ruleSet(k, v) { A.rl = Object.assign({}, rulesNow()); A.rl[k] = v; if (!Object.keys(rulesDiff()).length) A.rl = null; }
  function ruleStep(k, d) {
    var r = ruleOf(k), n = ruleNext(k, r[2], d); if (n == null) return; ruleSet(k, n);
    $('[data-stp="' + k + '"]').innerHTML = ruleEnd(r); $("#rlf").classList.toggle("hide", !A.rl);
  }
  function wordAdd(k) {
    var f = $("#" + k), w = f.value.trim().toLowerCase().replace(/[<>,]/g, " ").replace(/\s+/g, " "), l = rulesNow()[k] || []; if (w.length < 2) { f.focus(); return; }
    f.value = ""; if (l.indexOf(w) < 0) ruleSet(k, l.concat(w)); renderSub(); f = $("#" + k); if (f) f.focus();
  }
  function rulesSave() { post("/api/admin/posts/rules", rulesDiff()).then(function (r) { A.posts.rules = r.rules; A.rl = null; toast("Saved"); renderSub(); }).catch(function (e) { toast(e.message); }); }

  // ------------------------------------------------------------ TEAM
  var MSTATUS = { active: ["grn", "Active"], invited: ["amb", "Invite sent"], disabled: ["red", "Access off"] };
  var RQ = { pending: ["amb", "Waiting"], approved: ["grn", "Approved"], declined: ["red", "Declined"], withdrawn: ["", "Withdrawn"] };
  function subTeam(el) {
    var T = A.team || { members: [] }, ready = !OWNER || (T.ownerTwoStep && T.ownerEmail), me = A.me || {};
    var reqs = (A.reqs || []).slice(0, 8);
    put(el, subHead("Team", LEAD ? '<button class="circ" type="button" data-addmember aria-label="Add">' + ic("sPlus") + "</button>" : "") +
      (ready ? "" : '<div class="card opts" style="margin-bottom:14px"><button type="button" class="opt" data-go="settings"><span class="ti amb">' + ic("shield-check") + '</span><span class="tx"><b>Secure your account first</b></span><span class="end">' + ic("sChev") + "</span></button></div>") +
      (reqs.length ? sh("Requests") + '<div class="lst">' + reqs.map(function (r) {
        var t = RQ[r.status] || RQ.pending, mine = r.byId === me.id;
        return row('data-req="' + esc(r.id) + '"', '<span class="ti pur">' + ic(r.kind === "invite" ? "user-plus" : r.kind === "delete-seller" ? "trash-2" : "sSettings") + "</span>", esc(r.title),
          sb([mine ? "You asked" : "Asked by " + esc(r.by), ago(r.at)]), '<span class="rt">' + badge(t[0], t[1]) + "</span>");
      }).join("") + "</div>" : "") +
      sh("People") +
      '<div class="lst">' +
        row("disabled", me.photo && OWNER ? '<span class="fc"><img src="' + esc(me.photo) + '" alt="" style="width:100%;height:100%;object-fit:cover"></span>' : face(OWNER ? "owner" + (me.name || "") : T.ownerName || "Founder"),
          esc(OWNER ? (me.name ? me.name + " (you)" : "You") : (T.ownerName || "Founder")), sb([esc(T.ownerEmail || "")]), '<span class="rt">' + badge("pur", "Founder") + "</span>") +
        (T.members || []).map(function (m) {
          var st = m.locked ? ["red", "Locked"] : MSTATUS[m.status] || MSTATUS.invited;
          return row('data-member="' + esc(m.id) + '"', m.photo ? '<span class="fc"><img src="' + esc(m.photo) + '" alt="" style="width:100%;height:100%;object-fit:cover"></span>' : face(m.id + m.name), esc(m.name),
            sb([ROLE_LABEL[m.role], m.lastLoginAt ? "seen " + agoLong(m.lastLoginAt) : "not signed in yet"]), m.status === "active" && !m.locked ? "" : '<span class="rt">' + badge(st[0], st[1]) + "</span>");
        }).join("") + "</div>" +
      ((T.members || []).length ? "" : '<p class="hint" style="margin:8px 6px 0">No team yet</p>'));
  }
  function roleOpts(cur) {
    function o(v, t, d) { return '<button type="button" class="opt' + (cur === v ? " on" : "") + '" data-role="' + v + '"><span class="tx"><b>' + t + "</b><span>" + d + '</span></span><span class="end"><i class="radio"></i></span></button>'; }
    return '<div class="opts">' + (OWNER ? o("partner", "Partner", "Runs Stafly with you. Big actions come to you.") : "") + o("support", "Support", "Approves shops, notes, WhatsApp, pauses.") + o("viewer", "Viewer", "Looks only.") + "</div>";
  }
  function pickRole(box) {
    $$("[data-role]", box).forEach(function (b) { b.onclick = function () { $$("[data-role]", box).forEach(function (x) { x.classList.toggle("on", x === b); }); }; });
    return function () { var on = $("[data-role].on", box); return on ? on.getAttribute("data-role") : ""; };
  }
  function addMember() {
    var T = A.team || {};
    if (OWNER && !(T.ownerTwoStep && T.ownerEmail)) { toast("First turn on 2-step sign-in and set your sign-in email"); open("settings"); return; }
    var role;
    sheet({ title: OWNER ? "Add to team" : "Ask to add someone", sub: OWNER ? "They get a one-time invite link." : "The founder approves it, then you get the link.",
      body: '<label class="fld"><span>Name</span><input class="inp" id="tmname" maxlength="60" placeholder="e.g. Tunde Bakare"></label><label class="fld"><span>Email</span><input class="inp" id="tmemail" type="email" maxlength="120" placeholder="tunde@example.com"></label><div class="fld"><span>Role</span>' + roleOpts("support") + "</div>",
      init: function (box) { role = pickRole(box); },
      acts: [{ t: "Cancel" }, { t: OWNER ? "Create invite" : "Send request", pr: 1, fn: function (box, done) {
        var v = { name: $("#tmname", box).value.trim(), email: $("#tmemail", box).value.trim(), role: role() };
        if (!v.name || !v.email) { toast("Add their name and email"); return; }
        post("/api/admin/team", v).then(function (r) { done().then(function () { if (r.requested) { toast("Sent to the founder to approve"); reload(); return; } reload().then(function () { showInvite(v.name, r.inviteUrl); }); }); }).catch(function (e) { toast(e.message); });
      } }], focus: "#tmname" });
  }
  function copy(text) { return (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () { toast("Copied"); }, function () { toast("Hold to copy it"); }); }
  function showInvite(name, link) {
    sheet({ title: "Invite link ready", sub: "Send it to " + esc(name) + " privately, for example on WhatsApp. It works once and ends in 48 hours.",
      body: '<div class="keybox" style="font-size:13.5px;letter-spacing:0;text-align:left">' + esc(link) + "</div>",
      acts: [{ t: "Done" }, { t: "Copy link", pr: 1, keep: 1, fn: function () { copy(link); } }] });
  }
  function openMember(id) {
    var m = ((A.team && A.team.members) || []).filter(function (x) { return x.id === id; })[0]; if (!m) return;
    if (m.canManage === false) { toast("Only the founder can change a partner\u2019s account"); return; }
    var st = m.locked ? ["red", "Locked for 30 minutes"] : MSTATUS[m.status] || MSTATUS.invited, role;
    sheet({ title: esc(m.name), sub: esc(m.email) + " \u00B7 " + st[1] + " \u00B7 2-step " + (m.twoStep ? "on" : "not set up"),
      body: '<div class="fld"><span>Role</span>' + roleOpts(m.role) + "</div>" +
        '<div class="opts" style="background:var(--field);border-radius:18px">' +
          (m.status !== "invited" ? '<button type="button" class="opt" data-access><span class="ti">' + ic(m.status === "disabled" ? "play" : "pause") + '</span><span class="tx"><b>' + (m.status === "disabled" ? "Turn access back on" : "Turn off access") + "</b></span></button>" : "") +
          '<button type="button" class="opt" data-reset><span class="ti">' + ic("refresh-ccw") + '</span><span class="tx"><b>' + (m.status === "invited" ? "New invite link" : "Reset password and 2-step") + "</b></span></button>" +
          '<button type="button" class="opt" data-remove style="color:var(--red)"><span class="ti red">' + ic("trash-2") + '</span><span class="tx"><b>Remove from team</b></span></button></div>',
      init: function (box, done) {
        role = pickRole(box);
        var after = function (msg) { return function () { done().then(function () { toast(msg); reload(); }); }; };
        var ac = $("[data-access]", box);
        if (ac) ac.onclick = function () { var v = m.status === "disabled" ? "active" : "disabled"; post("/api/admin/team/update", { id: id, status: v }).then(after(v === "disabled" ? "Access turned off" : "Access turned back on")).catch(function (e) { toast(e.message); }); };
        $("[data-reset]", box).onclick = function () { post("/api/admin/team/reset", { id: id }).then(function (r) { done().then(function () { reload().then(function () { showInvite(m.name, r.inviteUrl); }); }); }).catch(function (e) { toast(e.message); }); };
        $("[data-remove]", box).onclick = function () { done().then(function () { confirmIt("Remove " + m.name + "?", "They lose access right away.", "Remove", 1).then(function (ok) { if (ok) post("/api/admin/team/remove", { id: id }).then(function () { toast(m.name + " removed"); reload(); }).catch(function (e) { toast(e.message); }); }); }); };
      },
      acts: [{ t: "Close" }, { t: "Save role", pr: 1, fn: function (box, done) {
        var nr = role(); if (nr === m.role) { done(); return; }
        post("/api/admin/team/update", { id: id, role: nr }).then(function () { done().then(function () { toast("Role saved. They pick it up next sign-in."); reload(); }); }).catch(function (e) { toast(e.message); });
      } }] });
  }
  function openReq(id) {
    var r = (A.reqs || []).filter(function (x) { return x.id === id; })[0]; if (!r) return;
    var mine = r.byId === (A.me && A.me.id), acts = [{ t: "Close" }];
    if (OWNER && r.status === "pending") acts = [{ t: "Decline", fn: function (b, done) { decideReq(r, "decline", done); } }, { t: "Approve", pr: 1, fn: function (b, done) { decideReq(r, "approve", done); } }];
    else if (mine && r.status === "pending") acts = [{ t: "Close" }, { t: "Withdraw", fn: function (b, done) { decideReq(r, "withdraw", done); } }];
    else if (r.inviteUrl) acts = [{ t: "Close" }, { t: "Copy invite link", pr: 1, keep: 1, fn: function () { copy(r.inviteUrl); } }];
    sheet({ title: esc(r.title), sub: (mine ? "You asked" : "Asked by " + esc(r.by)) + " " + agoLong(r.at) + " \u00B7 " + (RQ[r.status] || RQ.pending)[1], acts: acts });
  }
  function decideReq(r, d, done) {
    post("/api/admin/requests/decide", { id: r.id, decision: d }).then(function () { done().then(function () { toast(d === "approve" ? "Approved" : d === "decline" ? "Declined" : "Withdrawn"); reload(); }); }).catch(function (e) { toast(e.message); });
  }

  // ------------------------------------------------------------ SETTINGS
  function subSettings(el) {
    var auto = A.settings.approvalMode === "auto", m = A.media || { media: [], max: 6 }, sec = A.sec || {}, T = A.team || {};
    function radio(v, t, d, on) { return '<button type="button" class="opt' + (on ? " on" : "") + '" data-mode="' + v + '"><span class="tx"><b>' + t + "</b>" + (d ? "<span>" + d + "</span>" : "") + '</span><span class="end"><i class="radio"></i></span></button>'; }
    function line(icn, t, d, btn, cls) { return '<div class="opt"><span class="ti ' + (cls || "") + '">' + ic(icn) + '</span><span class="tx"><b>' + t + "</b>" + (d ? "<span>" + d + "</span>" : "") + '</span><span class="end">' + (btn || "") + "</span></div>"; }
    if (!LEAD) { put(el, subHead("Settings") + '<div class="card opts"><button type="button" class="opt" data-go="account"><span class="ti">' + ic("user-round") + '</span><span class="tx"><b>Your account</b></span><span class="end">' + ic("sChev") + "</span></button></div>"); return; }
    put(el, subHead("Settings") +
      sh("Going live") +
      '<div class="card opts">' + radio("manual", "Check each shop first", "", !auto) + radio("auto", "Go live straight away", "", auto) + "</div>" +
      (PARTNER ? '<p class="hint" style="margin:0 6px 6px">Changes here go to the founder to approve.</p>' : "") +
      sh("New shop alerts") +
      '<div class="card cardf"><label class="fld"><span>WhatsApp number</span><input class="inp num" id="saphone" inputmode="numeric" placeholder="2348012345678" value="' + esc(A.settings.alertPhone || "") + '"></label>' +
        '<button type="button" class="btn sm" data-savephone style="margin-top:10px">' + (PARTNER ? "Ask to change" : "Save") + "</button></div>" +
      (OWNER ? sh("Sign-in page photos", '<span class="all" style="padding:0">' + (m.media || []).length + " of " + (m.max || 6) + "</span>") +
        '<div class="card photos">' + (m.media || []).map(function (x) { return '<div style="background-image:url(' + (B.demo ? esc(x.url || "") : "/login-media/" + encodeURIComponent(x.id)) + ')"><button type="button" class="x" data-mdel="' + esc(x.id) + '" aria-label="Remove">' + ic("x") + "</button></div>"; }).join("") +
          ((m.media || []).length < (m.max || 6) ? '<label>' + ic("image-plus") + '<span>Add</span><input type="file" accept="image/*" id="mfile" hidden></label>' : "") + "</div>" : "") +
      (OWNER ? sh("Sign-in safety") +
        '<div class="card opts">' +
          line("key-round", "Password", sec.passwordSet ? "" : "Not set yet", sec.passwordSet ? '<button type="button" class="btn sm" data-pwchange>Change</button>' : badge("amb", "To do")) +
          line("shield-check", "2-step sign-in", sec.twoStepForcedOff ? "Off on Render" : sec.twoStep ? "On" : "Off", sec.twoStep ? '<button type="button" class="btn sm" data-2fa-off>Turn off</button>' : '<button type="button" class="btn sm pr" data-2fa-on>Turn on</button>', sec.twoStep && !sec.twoStepForcedOff ? "grn" : "amb") +
          line("lock", "Old admin key link", "", sec.keyLinks ? badge("amb", "On") : badge("grn", "Off")) +
          line("mail", "Sign-in email", T.ownerEmail ? esc(T.ownerEmail) : "Not set", T.ownerEmailFromEnv ? badge("grn", "Set") : '<button type="button" class="btn sm' + (T.ownerEmail ? "" : " pr") + '" data-owner-email>' + (T.ownerEmail ? "Change" : "Set") + "</button>") +
          line("log-out", "Sign out every admin", "", '<button type="button" class="btn sm dn" data-signout-all>Sign out</button>') +
        "</div>" : "") +
      sh("More") +
      '<div class="card opts"><button type="button" class="opt" data-go="account"><span class="ti">' + ic("user-round") + '</span><span class="tx"><b>Your account</b></span><span class="end">' + ic("sChev") + "</span></button>" +
        (A.sec && A.sec.log ? '<button type="button" class="opt" data-go="activity"><span class="ti">' + ic("history") + '</span><span class="tx"><b>Activity</b></span><span class="end">' + ic("sChev") + "</span></button>" : "") + "</div>");
    var mf = $("#mfile", el);
    if (mf) mf.onchange = function () {
      var f = this.files && this.files[0]; if (!f) return; var fd = new FormData(); fd.append("image", f); this.value = "";
      call("/api/admin/login-media", { method: "POST", body: fd }).then(function (r) { A.media.media = r.media || A.media.media; renderSub(); toast("Photo added"); }).catch(function (e) { toast(e.message); });
    };
  }

  // ------------------------------------------------------------ ACTIVITY
  var LOGK = { all: ["All", function () { return true; }], signin: ["Sign-ins", function (x) { return /^Signed (in|out)$/.test(x.action); }], change: ["Changes", function (x) { return !logWarn(x) && !/^Signed (in|out)$/.test(x.action); }], alert: ["Alerts", function (x) { return logWarn(x); }] };
  function logWarn(x) { return /blocked|Wrong|locked|turned off|Deleted/i.test(x.action); }
  function subActivity(el) {
    var log = ((A.sec && A.sec.log) || []).filter(function (x) { return x && x.action; }), all = log.filter(LOGK[A.logTab][1]), list = all.slice(0, A.logN), out = "", last = "";
    list.forEach(function (x) {
      var d = day(x.at);
      if (d !== last) { if (last) out += "</div>"; out += '<div class="dl"><span>' + d + '</span></div><div class="lst">'; last = d; }
      var w = logWarn(x);
      out += '<div class="row"><span class="ti ' + (w ? "red" : "") + '">' + ic(w ? "triangle-alert" : /Signed/.test(x.action) ? "shield-check" : /^Read/.test(x.action) ? "sEye" : /^(Declin|Took|Remov|Withdr|Paused|Stopped)/.test(x.action) ? "x" : "check") + '</span><span class="tx"><b style="white-space:normal">' + esc(x.action.replace("Took back approval", "Took off Stafly")) + (x.name || x.detail ? " \u00B7 " + esc(x.name || x.detail) : "") + "</b>" +
        sb([x.by === "Owner" && OWNER ? "You" : esc(x.by || ""), esc(x.device || "")]) + "</span>" + rt("", clock(x.at)) + "</div>";
    });
    if (last) out += "</div>";
    put(el, subHead("Activity") +
      (Object.keys(LOGK).filter(function (k) { return k !== "all" && log.some(LOGK[k][1]); }).length > 1 ? '<div class="chips">' + Object.keys(LOGK).map(function (k) { var n = log.filter(LOGK[k][1]).length; return !n ? "" : '<button class="mc' + (A.logTab === k ? " on" : "") + '" type="button" data-logtab="' + k + '">' + LOGK[k][0] + (k === "all" ? "" : " " + n) + "</button>"; }).join("") + "</div>" : "") +
      (all.length ? out : emp("history", "Nothing here yet", "")) +
      (all.length > list.length ? '<button type="button" class="btn grow" data-logmore style="width:100%;margin-top:14px">Show more</button>' : ""));
  }

  // ------------------------------------------------------------ YOUR ACCOUNT
  function subAccount(el) {
    var me = A.me || {}, S0 = A.sess || { sessions: [] };
    var pic = me.photo ? '<img src="' + esc(me.photo) + '" alt="" style="width:100%;height:100%;object-fit:cover">' : (FACES.length ? face("owner" + (me.name || ""), "").replace(/^<span class="fc">|<\/span>$/g, "") : "");
    put(el, subHead("Your account") +
      '<div class="shh"><label class="fc" style="width:64px;height:64px;cursor:pointer;position:relative">' + pic + '<input type="file" accept="image/*" id="mephoto" hidden></label><div><h2>' + esc(me.name || (OWNER ? "Add your name" : B.name || "You")) + "</h2><p>" + badge("pur", ROLE_LABEL[ROLE]) + (me.email ? "<span>" + esc(me.email) + "</span>" : "") + "</p></div></div>" +
      '<div class="chips"><button class="mc" type="button" data-editname>' + ic("user-round") + "Edit name</button>" + '<button class="mc" type="button" data-pickphoto>' + ic("image-plus") + "Change photo</button>" + (me.photo ? '<button class="mc" type="button" data-nophoto>' + ic("x") + "Remove photo</button>" : "") + "</div>" +
      sh("Sign-in") +
      '<div class="card opts">' +
        '<div class="opt"><span class="ti">' + ic("key-round") + '</span><span class="tx"><b>Password</b></span><span class="end"><button type="button" class="btn sm" data-pwchange>Change</button></span></div>' +
        '<div class="opt"><span class="ti ' + (me.twoStep || (OWNER && A.sec && A.sec.twoStep) ? "grn" : "amb") + '">' + ic("shield-check") + '</span><span class="tx"><b>2-step sign-in</b><span>' + (me.twoStep || (OWNER && A.sec && A.sec.twoStep) ? "On" : "Not set up") + "</span></span></div>" +
        '<button type="button" class="opt" data-signout-me><span class="ti">' + ic("log-out") + '</span><span class="tx"><b>Sign out</b></span></button>' +
        '<button type="button" class="opt" data-signout-mine style="color:var(--red)"><span class="ti red">' + ic("log-out") + '</span><span class="tx"><b>Sign out of all my devices</b></span></button></div>' +
      sh("Signed-in devices") +
      ((S0.sessions || []).length ? '<div class="lst">' + S0.sessions.map(function (x) {
        var phone = /Android|iPhone/.test(x.device);
        return '<div class="row"><span class="ti">' + ic(phone ? "smartphone" : "laptop") + '</span><span class="tx"><b>' + (x.mine ? "" : esc(x.name || "Someone") + " \u00B7 ") + esc(x.device || "Unknown device") + "</b>" + sb([x.current ? "Active now" : "Active " + agoLong(x.lastSeen), x.ip ? esc(x.ip) : ""]) + "</span>" +
          (x.current ? '<span class="rt">' + badge("pur", "This one") + "</span>" : '<button type="button" class="btn sm" data-sess-end="' + esc(x.id) + '">Sign out</button>') + "</div>";
      }).join("") + "</div>" : emp("laptop", "Only this device", "")) +
      "");
    var f = $("#mephoto", el);
    if (f) f.onchange = function () {
      var file = this.files && this.files[0]; if (!file) return; this.value = "";
      shrink(file).then(function (data) { return post("/api/admin/me", { photo: data }); }).then(function (me2) { A.me = me2; renderAll(); toast("Photo updated"); }).catch(function () { toast("Couldn\u2019t use that picture. Try another."); });
    };
  }
  function shrink(file) {
    return new Promise(function (ok, no) {
      var img = new Image(), u = URL.createObjectURL(file);
      img.onload = function () { var S2 = 320, c = document.createElement("canvas"), k = Math.max(S2 / img.width, S2 / img.height), w = img.width * k, h = img.height * k; c.width = S2; c.height = S2; c.getContext("2d").drawImage(img, (S2 - w) / 2, (S2 - h) / 2, w, h); URL.revokeObjectURL(u); ok(c.toDataURL("image/jpeg", 0.86)); };
      img.onerror = function () { URL.revokeObjectURL(u); no(); };
      img.src = u;
    });
  }
  function changePassword() {
    sheet({ title: "Change password", sub: "At least 12 characters. A short sentence works well.",
      body: '<label class="fld"><span>Current password</span><input class="inp" id="pwcur" type="password" autocomplete="current-password"></label><label class="fld"><span>New password</span><input class="inp" id="pwnew" type="password" autocomplete="new-password"></label><label class="fld"><span>New password again</span><input class="inp" id="pwnew2" type="password" autocomplete="new-password"></label>',
      acts: [{ t: "Cancel" }, { t: "Change", pr: 1, fn: function (box, done) {
        post("/api/admin/me/password", { current: $("#pwcur", box).value, next: $("#pwnew", box).value, next2: $("#pwnew2", box).value }).then(function () { done().then(function () { toast("Password changed"); reload(); }); }).catch(function (e) { toast(e.message); });
      } }], focus: "#pwcur" });
  }
  function twoStepOn() {
    post("/api/admin/2fa/start", {}).then(function (r) {
      var phone = matchMedia("(max-width: 760px)").matches, key = String(r.secret || "").replace(/\s/g, "");
      sheet({ title: "Turn on 2-step sign-in", sub: "Codes change every 30 seconds.",
        body: (phone ? '<ol><li>Install <b>Google Authenticator</b>.</li><li>Tap <b>Add to authenticator</b>, or copy the key and choose \u201CEnter a setup key\u201D.</li><li>Type the 6-digit code it shows.</li></ol><a class="btn pr" style="width:100%;margin-bottom:10px" href="' + esc(r.uri) + '">' + ic("shield-check") + "Add to authenticator</a>"
                     : '<ol><li>Install <b>Google Authenticator</b> on your phone.</li><li>Tap <b>+</b> and scan this code.</li><li>Type the 6-digit code it shows.</li></ol><div class="qr">' + (r.svg || "") + "</div>") +
          '<div class="keybox num" data-copykey>' + esc(r.secret) + '</div><input class="inp num code" id="tfcode" inputmode="numeric" autocomplete="one-time-code" maxlength="7" placeholder="000000">',
        init: function (box) { var k = $("[data-copykey]", box); k.onclick = function () { copy(key); }; },
        acts: [{ t: "Cancel" }, { t: "Turn on", pr: 1, fn: function (box, done) { post("/api/admin/2fa/confirm", { code: $("#tfcode", box).value }).then(function () { done().then(function () { toast("2-step sign-in is on"); reload(); }); }).catch(function () { toast("That code didn\u2019t match. Try the newest one."); }); } }] });
    }).catch(function (e) { toast(e.message); });
  }
  function twoStepOff() {
    sheet({ title: "Turn off 2-step sign-in", sub: "Confirm with a code from your app.", body: '<input class="inp num code" id="tfoff" inputmode="numeric" maxlength="7" placeholder="000000">',
      acts: [{ t: "Cancel" }, { t: "Turn off", pr: 1, fn: function (box, done) { post("/api/admin/2fa/off", { code: $("#tfoff", box).value }).then(function () { done().then(function () { toast("2-step sign-in is off"); reload(); }); }).catch(function () { toast("That code didn\u2019t work."); }); } }], focus: "#tfoff" });
  }
  function ownerEmail() {
    sheet({ title: "Your sign-in email", sub: "You sign in with this and your password.", body: '<input class="inp" id="oem" type="email" value="' + esc((A.team && A.team.ownerEmail) || "") + '" placeholder="you@example.com">',
      acts: [{ t: "Cancel" }, { t: "Save", pr: 1, fn: function (box, done) { post("/api/admin/owner-email", { email: $("#oem", box).value.trim() }).then(function () { done().then(function () { toast("Email saved"); reload(); }); }).catch(function (e) { toast(e.message); }); } }], focus: "#oem" });
  }
  function editName() {
    sheet({ title: "Your name", sub: "The team sees this.", body: '<input class="inp" id="mename" maxlength="60" value="' + esc((A.me && A.me.name) || "") + '" placeholder="Your name">',
      acts: [{ t: "Cancel" }, { t: "Save", pr: 1, fn: function (box, done) { post("/api/admin/me", { name: $("#mename", box).value }).then(function (me) { A.me = me; done().then(function () { toast("Saved"); renderAll(); }); }).catch(function (e) { toast(e.message); }); } }], focus: "#mename" });
  }
  function postForm(action) { if (B.demo) { toast("This test page can\u2019t sign out"); return; } var f = document.createElement("form"); f.method = "post"; f.action = action; document.body.appendChild(f); f.submit(); }

  // ------------------------------------------------------------ MENU (drawer)
  function drawMenu() {
    var me = A.me || {}, p = pendingN();
    var mk = me.photo ? '<span class="mk"><img src="' + esc(me.photo) + '" alt=""></span>' : '<span class="mk"><img src="adm-mark.svg" alt="" style="width:28px;height:28px;object-fit:contain"></span>';
    function li(a, icn, t, n, cls) { return '<button class="li' + (cls ? " " + cls : "") + '" type="button" ' + a + ">" + ic(icn) + "<span>" + t + "</span>" + (n ? "<em>" + n + "</em>" : "") + '<svg class="i chev" viewBox="0 0 24 24">' + IC.sChev + "</svg></button>"; }
    put($("#drw"), '<div class="dh">' + mk + "<div><b>Stafly admin</b><span>" + (me.name ? esc(me.name) + " \u00B7 " : "") + ROLE_LABEL[ROLE] + "</span></div></div>" +
      '<div class="dg">' + li('data-dtab="today"', "sHome", "Today") + li('data-dtab="orders"', "sOrders", "Orders", oCount("attn")) + li('data-dtab="shops"', "sShop", "Sellers", count("review")) + li('data-dtab="buyers"', "sUsers", "Buyers") + li("data-an", "bars", "Analytics") + "</div>" +
      '<div class="dlb">Run Stafly</div>' +
      '<div class="dg">' + (can("note") && A.help ? li('data-dgo="help"', "sHelp", "Support", toAnswer().length) : "") + li('data-dgo="problems"', "flag", "Problems", probOpen().length) + (A.posts ? li('data-dgo="posts"', "image", "Posts", poCheck().length) : "") + (LEAD ? li('data-dgo="team"', "users", "Team", OWNER ? p : 0) : "") + li('data-dgo="settings"', "sSettings", "Settings") + (A.sec && A.sec.log ? li('data-dgo="activity"', "history", "Activity") : "") + li('data-dgo="account"', "user-round", "Your account") + "</div>" +
      '<div class="dlb">Appearance</div>' +
      '<div class="thm"><button type="button" data-theme="dark"' + (isDark() ? ' class="on"' : "") + ">" + ic("sDark") + 'Dark</button><button type="button" data-theme="light"' + (isDark() ? "" : ' class="on"') + ">" + ic("sLight") + "Light</button></div>" +
      '<div class="dg"><a class="li" href="../seller/">' + ic("sShop") + '<span>Open my shop</span><svg class="i chev" viewBox="0 0 24 24">' + IC.sChev + "</svg></a>" + li("data-signout-me", "log-out", "Sign out", 0, "dn") + "</div>" +
      "");
  }
  function isDark() { return document.documentElement.classList.contains("dk"); }
  function setTheme(t) {
    document.documentElement.classList.toggle("dk", t === "dark");
    try { localStorage.setItem("stafly_adm_theme", t); } catch (e) {}
    var m = $('meta[name="theme-color"]'); if (m) m.content = t === "dark" ? "#111114" : "#F5F5F6";
    $$("#drw [data-theme]").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-theme") === t); });
  }

  // ------------------------------------------------------------ layers and Back
  // Every layer (inner page, menu, sheet) adds one history step, so the phone's
  // Back closes the top one. Pages read the address: #orders, #order/SW-..., #team
  var SUBS = { order: subOrder, booking: subBooking, problem: subProblem, problems: subProblems, talk: subTalk, help: subHelp, posts: subPosts, post: subPost, postrules: subPostRules, shop: subShop, items: subItems, buyer: subBuyer, analytics: subAnalytics, team: subTeam, settings: subSettings, activity: subActivity, account: subAccount };
  var L = { pos: {}, sub: "", drw: false, sht: null, waits: [] };
  function subHead(t, right) { return '<div class="m-h c"><button class="circ" type="button" data-back aria-label="Back">' + ic("sBack") + "</button><h1>" + t + "</h1>" + (right || "<span></span>") + "</div>"; }
  function parseHash() {
    var h = decodeURIComponent(location.hash.replace(/^#/, "")), i = h.indexOf("/"), k = i > -1 ? h.slice(0, i) : h, arg = i > -1 ? h.slice(i + 1) : "";
    if (SUBS[k]) return { sub: h, k: k, arg: arg };
    return { tab: ["today", "orders", "shops", "buyers"].indexOf(k) > -1 ? k : "today" };
  }
  function open(h) {
    if (L.drw) { history.replaceState({ l: "sub" }, "", "#" + h); hideDrawer(); showSub(h); return; }
    history.pushState({ l: "sub" }, "", "#" + h); showSub(h);
  }
  function showSub(h, cameBack) {
    var el = $("#sub"), first = !el.classList.contains("in"), top = /^help\/./.test(h) ? 1e7 : 0; // a conversation opens at its end
    if (L.sub) L.pos[L.sub] = el.scrollTop;
    L.sub = h; if (!cameBack) { A.boN = 10; A.pcN = 30; A.prN = 5; A.iq = A.icat = ""; } renderSub();
    if (first) { el.scrollTop = top; requestAnimationFrame(function () { el.classList.add("in"); }); document.body.classList.add("subon"); }
    else el.scrollTop = cameBack ? L.pos[h] || 0 : top; // Back lands where you left the page
    KEYB.end = atEnd(el); hKeys();
    if (top) { hAsk(hOpen()); if (!KEYB.touch && !cameBack) setTimeout(function () { var f = $("#ht"); if (f) f.focus({ preventScroll: true }); }, 60); }
    if (h === "activity" && !cameBack) sync(); // what was done a moment ago stands there at once
  }
  function hideSub() { L.sub = ""; $("#sub").classList.remove("in"); document.body.classList.remove("subon"); var f = document.activeElement; if (f && f.id === "ht") f.blur(); hKeys(); }
  function renderSub() {
    if (!L.sub) return;
    var p = parseHash(), box = $("#sub .pg"), k = L.sub.split("/")[0], arg = L.sub.slice(k.length + 1);
    if (p.sub !== L.sub) { /* address moved on */ }
    isPage(box, L.sub); box.classList.remove("wide");
    (SUBS[k] || subTeam)(box, arg); fitSwitches(box); $("#sub").classList.toggle("cht", !!$(".hh", box));
  }
  function back() {
    if (history.state && history.state.l) history.back();
    else { history.replaceState(null, "", "#" + A.tab); syncFromHash(); }
  }
  function showDrawer() { drawMenu(); history.pushState({ l: "drw" }, "", location.hash || "#" + A.tab); L.drw = true; $("#drw").classList.add("in"); $("#scrim").classList.add("in"); }
  function hideDrawer() { L.drw = false; $("#drw").classList.remove("in"); if (!L.sht) $("#scrim").classList.remove("in"); }
  function goTab(t) {
    if (L.drw || L.sub) {
      // leave the layers first, then switch
      L.after = function () { goTab(t); };
      history.back(); return;
    }
    if (A.tab === t) { $("#main").scrollTo({ top: 0, behavior: "smooth" }); return; }
    A.tab = t; history.replaceState(null, "", "#" + t);
    setTab(t); renderTab(); $("#main").scrollTop = 0;
  }
  function syncFromHash() {
    var p = parseHash();
    if (p.sub) { if (L.sub !== p.sub) { if (L.after) L.sub = p.sub; else showSub(p.sub, true); } } // on the way to a tab the pages in between are not shown
    else { if (L.sub) hideSub(); if (p.tab !== A.tab) { A.tab = p.tab; setTab(p.tab); renderTab(); } }
  }
  window.addEventListener("popstate", function () {
    if (L.sht) { closeSheetUi(); }
    else if (L.drw) { hideDrawer(); }
    else syncFromHash();
    var w = L.waits; L.waits = []; w.forEach(function (f) { f(); });
    if (L.after) { var f = L.after; L.after = null; setTimeout(f, 0); }
  });

  // ------------------------------------------------------------ bottom sheet
  function sheet(o) {
    var box = $("#sht"); $("#toast").classList.remove("in"); // what was said before would lie over it
    box.innerHTML = '<div class="grab"></div><h3>' + o.title + "</h3>" + (o.sub ? '<p class="sp">' + o.sub + "</p>" : "") + (o.body || "") +
      '<div class="acts">' + (o.acts || [{ t: "Close" }]).map(function (a, i) { return '<button type="button" class="btn' + (a.pr ? " pr" : "") + (a.dn ? " dn" : "") + (a.sure ? " sure" : "") + '" data-act="' + i + '">' + a.t + "</button>"; }).join("") + "</div>";
    var done = function () { return new Promise(function (ok) { if (!L.sht) { ok(); return; } L.waits.push(ok); history.back(); setTimeout(ok, 700); }); };
    $$("[data-act]", box).forEach(function (b) {
      var a = o.acts[+b.getAttribute("data-act")];
      b.onclick = function () { if (a.fn) { a.fn(box, done); if (a.keep) return; } else done(); };
    });
    if (o.init) o.init(box, done);
    history.pushState({ l: "sht" }, "", location.hash || "#" + A.tab);
    L.sht = o; $("#scrim").classList.add("in"); $("#scrim").classList.add("shtscrim");
    requestAnimationFrame(function () { box.classList.add("in"); if (o.focus && !matchMedia("(pointer: coarse)").matches) { var f = $(o.focus, box); if (f) f.focus(); } });
    return box;
  }
  function closeSheetUi() {
    var o = L.sht; L.sht = null; $("#sht").classList.remove("in"); $("#scrim").classList.remove("shtscrim");
    if (!L.drw) $("#scrim").classList.remove("in");
    if (o && o._res) o._res(o._val || false);
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  }
  function confirmIt(title, text, ok, danger) {
    return new Promise(function (res) {
      var o = { title: esc(title), sub: esc(text), acts: [{ t: "Cancel" }, { t: ok, pr: !danger, sure: !!danger, fn: function (b, done) { o._val = true; done(); } }] };
      o._res = res; sheet(o);
    });
  }
  var tt;
  function inView(b) { try { b.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" }); } catch (e) {} } // a chip that was cut off at the side comes into view
  function toast(t) {
    var el = $("#toast"), f = hOpen() && $("#sub .foot.hb"); el.style.bottom = f ? innerHeight - f.getBoundingClientRect().top + 10 + "px" : ""; // over the box of a conversation, however high that is
    el.textContent = t; el.classList.add("in"); clearTimeout(tt); tt = setTimeout(function () { el.classList.remove("in"); }, 2600);
  }

  // ------------------------------------------------------------ render
  function renderTab() { var el = $("#pg"); isPage(el, A.tab); ({ today: pageToday, orders: pageOrders, shops: pageShops, buyers: pageBuyers }[A.tab] || pageToday)(el); fitSwitches(el); }
  function isPage(el, p) { if (el._p !== p) { el.textContent = ""; el._p = p; } } // another page starts with nothing from the one before
  function renderAll() { drawTabs(); renderTab(); if (L.sub) { renderSub(); fitSwitches($("#sub")); } if (L.drw) drawMenu(); }
  // The pill of a new switch stands in its place at once. Only a tap makes it slide
  function fitSwitches(root) {
    $$("[data-sw]", root).forEach(function (sw) {
      var on = $("button.on", sw), i = $("i", sw); if (!on || !i) return;
      var w = on.offsetWidth + "px", x = "translateX(" + (on.offsetLeft - 4) + "px)"; if (i.style.width === w && i.style.transform === x) return;
      i.style.transition = "none"; i.style.width = w; i.style.transform = x; void i.offsetWidth; i.style.transition = "";
    });
  }
  // The one way to write a page, a list or a bar. What is the same stays the same element: its photo is not loaded again, a tap on it is not lost,
  // a strip stays where it was scrolled to, the pill of a switch may still be sliding. What stands in a box marked data-own is written by a function of its own
  function put(el, html) { var b = document.createElement("div"); b.innerHTML = html; change(el, b); }
  function change(el, b) {
    var old = kids(el).filter(function (o) { return !o.own; }), now = kids(b), is = [], of = {}, at; // own = a function put it there and takes it away again: the sign beside a message that is swiped
    now.forEach(function (n, i) { if (old[i] && old[i].isEqualNode(n)) { is[i] = old[i]; old[i] = null; } });
    now.forEach(function (n, i) { for (var k = 0; !is[i] && k < old.length; k++) if (old[k] && old[k].isEqualNode(n)) { is[i] = old[k]; old[k] = null; } });
    old.forEach(function (o, i) { if (o) { var w = what(o); (of[w] = of[w] || []).push(i); } });
    now.forEach(function (n, i) { var l = is[i] ? null : of[what(n)], k; if (l && l.length) { k = l.shift(); is[i] = old[k]; old[k] = null; become(is[i], n); } });
    old.forEach(function (o) { if (o) el.removeChild(o); });
    at = el.firstChild;
    now.forEach(function (n, i) { var e = is[i] || n; if (e === at) at = at.nextSibling; else el.insertBefore(e, at); });
  }
  function kids(e) { return [].slice.call(e.childNodes); }
  // Two elements are the same thing when only their state differs: how they look and what is in them
  function what(e) {
    if (e.nodeType !== 1) return "";
    return e.tagName + " " + (e.getAttribute("class") || "").replace(/\b(on|nil|hide)\b/g, "").trim().split(/\s+/)[0] + marks(e);
  }
  function marks(e) { return [].map.call(e.attributes, function (a) { return /^(class|style|aria-.*)$/.test(a.name) ? "" : " " + a.name + "=" + a.value; }).join(""); }
  function become(o, n) {
    if (o.nodeType !== 1) { o.data = n.data; return; }
    [].forEach.call(n.attributes, function (a) { if (o.getAttribute(a.name) !== a.value) o.setAttribute(a.name, a.value); });
    [].slice.call(o.attributes).forEach(function (a) { if (a.name !== "style" && !n.hasAttribute(a.name)) o.removeAttribute(a.name); }); // a style that is not written comes from a function: the pill's place
    if (!n.hasAttribute("data-own")) change(o, n);
  }
  function slideSwitch(btn) {
    var sw = btn.parentNode, i = $("i", sw);
    $$("button", sw).forEach(function (b) { b.classList.toggle("on", b === btn); });
    if (i) { i.style.width = btn.offsetWidth + "px"; i.style.transform = "translateX(" + (btn.offsetLeft - 4) + "px)"; }
  }
  function reload() { return load().then(renderAll); }

  // ------------------------------------------------------------ taps
  document.addEventListener("click", function (e) {
    var t = e.target.closest("button, a, label"); if (!t) { if (e.target.id === "scrim") { if (L.sht || L.drw) history.back(); } return; }
    var g = function (a) { return t.getAttribute(a); }, has = function (a) { return t.hasAttribute(a); };
    if (t.closest("#sht") && !has("data-role")) return; // sheet buttons have their own handlers
    if (has("data-tab")) { var tb = g("data-tab"); if (tb === "menu") { showDrawer(); return; } goTab(tb); return; }
    if (has("data-dtab")) { goTab(g("data-dtab")); return; }
    if (has("data-dgo")) { if (g("data-dgo") === "posts") A.pot = A.pq = A.pok = ""; if (g("data-dgo") === "help") A.htab = "open"; open(g("data-dgo")); return; }
    if (has("data-go")) { if (has("disabled")) return; open(g("data-go")); return; }
    if (has("data-an")) { A.grow = Date.now(); A.rng = "7"; open("analytics"); return; }
    if (has("data-tbar")) { pickDay(+g("data-tbar")); return; }
    if (has("data-abar")) { var ai = +g("data-abar"); $$("#sub .ich button").forEach(function (b, k) { b.classList.toggle("on", k === ai); }); if (!A.anThin) $$("#sub .ichx span").forEach(function (b, k) { b.classList.toggle("on", k === ai); }); tip(ai, 1); return; }
    if (has("data-rng")) { A.rng = g("data-rng"); A.grow = Date.now(); slideSwitch(t); setTimeout(function () { renderSub(); }, 0); return; }
    if (has("data-more")) { var mk = g("data-more"); if (mk === "bo") { A.boN += 20; renderSub(); } else if (mk === "o") { A.oN += 30; drawOrders(); } else if (mk === "b") { A.bN += 30; drawBuyers(); } else if (mk === "p") { A.pN += 24; drawPosts(); } else if (mk === "pc") { A.pcN += 30; renderSub(); } else if (mk === "pr") { A.prN += 20; renderSub(); } else if (mk === "h") { A.hN += 30; renderSub(); } else { A.sN += 24; drawShops(); } return; }
    if (has("data-skind")) { A.skind = g("data-skind"); $$("[data-skind]").forEach(function (b) { b.classList.toggle("on", b === t); }); inView(t); drawShops(); return; }
    if (has("data-back")) { back(); return; }
    if (has("data-theme")) { setTheme(g("data-theme")); return; }
    if (has("data-eye")) { A.hide = !A.hide; try { localStorage.setItem("stafly_adm_hide", A.hide ? "1" : "0"); } catch (x) {} renderAll(); return; }
    if (has("data-shops")) { A.stab = g("data-shops"); goTab("shops"); return; }
    if (has("data-find")) { var box = $("#" + g("data-find")); box.classList.toggle("hide"); if (!box.classList.contains("hide")) $("input", box).focus(); else { $("input", box).value = ""; A.q = A.sq = A.bq = ""; drawOrders(); drawShops(); drawBuyers(); } return; }
    if (has("data-otab")) { A.otab = g("data-otab"); A.ochip = "all"; slideSwitch(t); setTimeout(function () { pageOrders($("#pg")); fitSwitches($("#pg")); }, 0); return; }
    if (has("data-ochip")) { A.ochip = g("data-ochip"); $$("[data-ochip]").forEach(function (b) { b.classList.toggle("on", b === t); }); inView(t); drawOrders(); return; }
    if (has("data-ptab")) { A.ptab = g("data-ptab"); slideSwitch(t); setTimeout(function () { renderSub(); fitSwitches($("#sub")); }, 0); return; }
    if (has("data-htab")) { A.htab = g("data-htab"); A.hN = 30; slideSwitch(t); setTimeout(renderSub, 0); return; }
    if (has("data-hsay")) { hSay(); return; }
    if (has("data-hagain")) { hOut(hOpen()); renderSub(); return; }
    if (has("data-hre")) { hReply(g("data-hre")); return; }
    if (has("data-q")) { hGoTo(g("data-q")); return; }
    if (has("data-hdone")) { t.disabled = true; hDone(); return; }
    if (has("data-htry")) { hAsk(hOpen()); renderSub(); return; }
    if (has("data-pot")) { A.pot = g("data-pot"); A.pN = 24; slideSwitch(t); setTimeout(function () { renderSub(); }, 0); return; }
    if (has("data-pok")) { A.pok = g("data-pok"); A.pN = 24; $$("[data-pok]").forEach(function (b) { b.classList.toggle("on", b === t); }); drawPosts(); return; }
    if (has("data-poshop")) { A.pot = "all"; A.pok = ""; A.pq = (by(g("data-poshop")) || {}).businessName || ""; open("posts"); return; }
    if (has("data-podown")) { var px = poBy(L.sub.slice(5)); if (px) askDown(px); return; }
    if (has("data-poset")) { var ps1 = poBy(L.sub.slice(5)), pw = g("data-poset"); if (!ps1) return; t.disabled = true; poSet(ps1, pw, "", pw === "no" ? "It stays down" : ps1.st === "down" ? "Back up" : "Kept").then(function () { t.disabled = false; }); return; }
    if (has("data-big")) { var bi = $("img:last-child", t); sheet({ title: "Photo", body: '<img class="bigim" src="' + esc(bi.src) + '" alt="">', acts: [{ t: "Close" }] }); return; }
    if (has("data-cm")) { openComment(g("data-cm")); return; }
    if (has("data-postop")) { askStop(g("data-postop")); return; }
    if (has("data-rl")) { ruleStep(g("data-rl"), +g("data-d")); return; }
    if (has("data-rlok")) { rulesSave(); return; }
    if (has("data-rlno")) { A.rl = null; renderSub(); return; }
    if (has("data-rlusual")) { var lim = A.posts.limits, us = Object.assign({}, rulesNow()); Object.keys(lim).forEach(function (k) { us[k] = lim[k][0]; }); A.rl = us; renderSub(); return; }
    if (has("data-wdadd")) { wordAdd(g("data-wdadd")); return; }
    if (has("data-wdx")) { ruleSet(g("data-wdx"), rulesNow()[g("data-wdx")].filter(function (w) { return w !== g("data-word"); })); renderSub(); return; }
    if (has("data-stab")) { A.stab = g("data-stab"); A.skind = ""; slideSwitch(t); setTimeout(function () { pageShops($("#pg")); fitSwitches($("#pg")); }, 0); return; }
    if (has("data-bchip")) { A.bchip = g("data-bchip"); A.bN = 30; slideSwitch(t); drawBuyers(); return; }
    if (has("data-ochk")) { A.otab = "todo"; A.ochip = "attn"; goTab("orders"); if (A.tab === "orders") renderTab(); return; }
    if (has("data-logtab")) { A.logTab = g("data-logtab"); A.logN = 12; renderSub(); return; }
    if (has("data-logmore")) { A.logN += 20; renderSub(); return; }
    if (has("data-copy")) { copy(g("data-copy")); return; }
    if (has("data-pclose")) { closeProblem(g("data-pclose")); return; }
    if (has("data-popen")) { post("/api/admin/problems/state", { id: g("data-popen"), state: "open" }).then(function () { toast("Opened again"); reload(); }).catch(function (x) { toast(x.message); }); return; }
    if (has("data-approve")) { var s1 = by(g("data-approve")) || {}; confirmIt("Approve " + (s1.businessName || "this shop") + "?", s1.fromSearch ? "Buyers see it on Stafly right away." : "They go live on Stafly" + (s1.whatsapp ? "." : ". Connect their WhatsApp next."), "Approve").then(function (ok) { if (ok) decide(s1.sellerId, "approve"); }); return; }
    if (has("data-decline")) { askFix(g("data-decline"), "decline"); return; }
    if (has("data-unapprove")) { askFix(g("data-unapprove"), "reset"); return; }
    if (has("data-icat")) { A.icat = g("data-icat"); $$("[data-icat]").forEach(function (b) { b.classList.toggle("on", b === t); }); inView(t); drawItems(); var su = $("#sub"), up = $("#ilist").offsetTop - $(".ibar").offsetHeight; if (su.scrollTop > up) su.scrollTop = up; return; } // the list starts under the categories
    if (has("data-itry")) { delete A.sd[g("data-itry")]; renderSub(); return; }
    if (has("data-tktry")) { delete A.tk[g("data-tktry")]; renderSub(); return; }
    if (has("data-itm")) { openItem(L.sub.slice(L.sub.indexOf("/") + 1), +g("data-itm")); return; }
    if (has("data-savenote")) { var id = g("data-savenote"), v = $("#snote").value; post("/api/admin/note", { sellerId: id, note: v }).then(function () { var s = by(id); if (s) s.note = v; toast("Note saved"); }).catch(function (x) { toast(x.message); }); return; }
    if (has("data-wa")) { waSheet(g("data-wa")); return; }
    if (has("data-connect")) { var cid = g("data-connect"), cv = { sellerId: cid, phoneNumberId: $("#cpid").value.trim(), whatsappToken: $("#ctok").value.trim(), ownerPhoneNumber: $("#cown").value.trim() }; if (!cv.phoneNumberId || !cv.whatsappToken) { toast("Phone number ID and token are both needed"); return; } post("/api/admin/connect-seller-whatsapp", cv).then(function () { toast("WhatsApp connected"); reload(); }).catch(function (x) { toast(x.message); }); return; }
    if (has("data-pause")) { var ps = by(g("data-pause")) || {}, on = ps.status !== "paused"; confirmIt((on ? "Pause " : "Open ") + (ps.businessName || "this shop") + (on ? "?" : " again?"), ps.leftAt ? (on ? "It is kept until you open it again, also when the 30 days are over." : "The owner has left, so buyers still don’t see it.") : on ? "Buyers stop seeing it" + (ps.whatsapp ? " and their assistant stops replying" : "") + " until you open it again." : "Buyers see it on Stafly right away.", on ? "Pause" : "Open", on).then(function (ok) { if (ok) post("/api/admin/suspend-seller", { sellerId: ps.sellerId, suspended: on }).then(function () { toast(on ? "Paused" : "Open again"); reload(); }).catch(function (x) { toast(x.message); }); }); return; }
    if (has("data-del")) { var ds = by(g("data-del")) || {}; confirmIt((OWNER ? "Delete " : "Ask to delete ") + (ds.businessName || "this shop") + "?", OWNER ? "Products, chats and settings are removed for good. This can\u2019t be undone." : "The founder gets a request first.", OWNER ? "Delete" : "Send request", 1).then(function (ok) { if (!ok) return; post("/api/admin/delete-seller", { sellerId: ds.sellerId }).then(function (r) { if (r.requested) { toast("Sent to the founder"); reload(); return; } toast("Account deleted"); back(); reload(); }).catch(function (x) { toast(x.message); }); }); return; }
    if (has("data-addmember")) { addMember(); return; }
    if (has("data-member")) { openMember(g("data-member")); return; }
    if (has("data-req")) { openReq(g("data-req")); return; }
    if (has("data-mode")) { var mode = g("data-mode"); if (mode === A.settings.approvalMode) return; confirmIt(mode === "auto" ? "Switch to automatic?" : "Switch to manual?", mode === "auto" ? "Shops that finish setup go live without anyone checking." : "Every shop waits for one of you to approve it.", OWNER ? "Switch" : "Send request").then(function (ok) { if (!ok) return; post("/api/admin/settings", { approvalMode: mode }).then(function (r) { if (r.requested) { toast("Sent to the founder"); reload(); return; } A.settings = r.settings || A.settings; renderAll(); toast(mode === "auto" ? "Automatic approval is on" : "Manual approval is on"); }).catch(function (x) { toast(x.message); }); }); return; }
    if (has("data-savephone")) { post("/api/admin/settings", { alertPhone: $("#saphone").value }).then(function (r) { if (r.requested) { toast("Sent to the founder"); reload(); return; } A.settings = r.settings || A.settings; toast("Alert number saved"); }).catch(function (x) { toast(x.message); }); return; }
    if (has("data-mdel")) { post("/api/admin/login-media/delete", { id: g("data-mdel") }).then(function (r) { A.media.media = r.media || []; renderSub(); toast("Photo removed"); }).catch(function (x) { toast(x.message); }); return; }
    if (has("data-pwchange")) { changePassword(); return; }
    if (has("data-2fa-on")) { twoStepOn(); return; }
    if (has("data-2fa-off")) { twoStepOff(); return; }
    if (has("data-owner-email")) { ownerEmail(); return; }
    if (has("data-editname")) { editName(); return; }
    if (has("data-pickphoto")) { var mp = $("#mephoto"); if (mp) mp.click(); return; }
    if (has("data-nophoto")) { post("/api/admin/me", { removePhoto: true }).then(function (me) { A.me = me; renderAll(); toast("Photo removed"); }).catch(function (x) { toast(x.message); }); return; }
    if (has("data-sess-end")) { var sid = g("data-sess-end"); confirmIt("Sign out that device?", "It needs the password and 2-step code again.", "Sign out").then(function (ok) { if (ok) post("/api/admin/sessions/end", { id: sid }).then(function () { toast("Signed out"); reload(); }).catch(function (x) { toast(x.message); }); }); return; }
    if (has("data-signout-me")) { confirmIt("Sign out?", "You\u2019ll need your password and 2-step code to come back.", "Sign out").then(function (ok) { if (ok) postForm("/admin/logout"); }); return; }
    if (has("data-signout-mine")) { confirmIt("Sign out of all your devices?", "Including this one.", "Sign out all", 1).then(function (ok) { if (ok) post("/api/admin/me/signout-mine", {}).then(function () { location.href = "/admin/login"; }).catch(function (x) { toast(x.message); }); }); return; }
    if (has("data-signout-all")) { confirmIt("Sign out every admin?", "Every session ends, including this one.", "Sign out all", 1).then(function (ok) { if (ok) post("/api/admin/signout-all", {}).then(function () { location.href = "/admin/login"; }); }); return; }
  });
  document.addEventListener("input", function (e) {
    if (e.target.id === "ht") { hOf(hOpen()).v = e.target.value; hGrow(e.target); }
    if (e.target.id === "oq") { A.q = e.target.value; drawOrders(); }
    if (e.target.id === "sq") { A.sq = e.target.value; drawShops(); }
    if (e.target.id === "bq") { A.bq = e.target.value; drawBuyers(); }
    if (e.target.id === "pq") { A.pq = e.target.value; A.pN = 24; drawPosts(); }
    if (e.target.id === "iq") { A.iq = e.target.value; if (A.icat) { A.icat = ""; $$("[data-icat]").forEach(function (b, i) { b.classList.toggle("on", !i); }); $(".ibar .chips").scrollTo({ left: 0, behavior: "smooth" }); } drawItems(); } // a search looks through all of them
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Enter" && e.target.id === "ht" && !e.shiftKey && !e.isComposing && !KEYB.touch) { e.preventDefault(); hSay(); } }); // on a phone Enter makes a new line
  document.addEventListener("keydown", function (e) { if (e.key === "Enter" && e.target.closest && e.target.closest(".find")) e.target.blur(); if (e.key === "Enter" && /^words(Ok)?$/.test(e.target.id)) wordAdd(e.target.id); }); // the keyboard goes away, the answers stay
  window.addEventListener("resize", function () { moveThumb(true); fitSwitches(document); });

  // ------------------------------------------------------------ keep fresh
  function sig() {
    return JSON.stringify([(A.list || []).map(function (s) { return [s.sellerId, s.status, s.approval, s.logo, s.setup && s.setup.done, s.reviewRequestedAt, s.replies30, s.whatsapp, s.note]; }), A.settings, A.sec && A.sec.log && A.sec.log.length && A.sec.log[0].at,
      A.team && (A.team.members || []).map(function (m) { return m.id + m.status + m.role; }).join(","), (A.reqs || []).map(function (r) { return r.id + r.status; }).join(","), A.me && [A.me.name, A.me.photo && A.me.photo.length],
      orders().map(function (o) { return o.ref + o.stage + o.stuck + (o.handled ? 1 : 0); }).join(","), books().map(function (b) { return b.id + b.stage; }).join(","), (A.join || []).length + "-" + (A.left || []).length, probs().map(function (p) { return p.id + p.state; }).join(","), A.posts, A.help]);
  }
  function busy() { var a = document.activeElement; return (a && a.id !== "ht" && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) || L.sht; }
  function sync() {
    if (document.hidden || A.busy || !A.at) return;
    A.busy = true; var b4 = sig();
    load().then(function () { A.busy = false; if (sig() !== b4 && !busy()) { var y = $("#main").scrollTop, sy = $("#sub").scrollTop; renderAll(); $("#main").scrollTop = y; $("#sub").scrollTop = sy; } }, function () { A.busy = false; });
  }
  setInterval(sync, 15000);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) { sync(); if (hOpen()) hAsk(hOpen()); } });

  // ------------------------------------------------------------ start
  var p0 = parseHash();
  A.tab = p0.tab || (p0.k === "order" || p0.k === "booking" ? "orders" : p0.k === "shop" || p0.k === "items" ? "shops" : p0.k === "buyer" ? "buyers" : "today");
  $("#pg").innerHTML = '<div class="load"><span class="spin"></span></div>';
  drawTabs();
  load().then(function () {
    renderAll();
    if (p0.sub) { history.replaceState(null, "", "#" + A.tab); history.pushState({ l: "sub" }, "", "#" + p0.sub); showSub(p0.sub); }
    else history.replaceState(null, "", "#" + A.tab);
  }).catch(function (e) {
    $("#pg").innerHTML = emp("triangle-alert", "Couldn\u2019t load admin", esc(e.message) + '</p><p><button class="btn" type="button" onclick="location.reload()">Try again</button>');
  });
})();
