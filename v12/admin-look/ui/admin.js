/* Stafly admin console (R63_ADMIN). Loaded only on /admin, never on a
   seller's dashboard. Same shell and styles as the seller dashboard, its own
   menu: Overview, Orders, Problems, Approvals, Sellers, Settings. */
(function () {
  "use strict";
  var D = window.SD, ic = D.ic, ph = D.ph, esc = D.esc, $ = D.$, $$ = D.$$;
  var H = (window.StaflyPages && window.StaflyPages._h) || {};
  var A = { list: [], settings: { approvalMode: "manual", alertPhone: "" }, media: null, q: "", tab: "all", team: null, sec: { log: [] } };
  // R65_TEAM: what the signed-in person may do. The server checks every action;
  // this only hides buttons they can't use.
  var ROLE = D.B.adminRole || "owner", ME = D.B.adminName || "Owner";
  // R78_SESS: the server ends a session after 2 hours nobody used it. Every
  // request tells it how long this tab has sat idle, so background refreshes
  // don't keep a forgotten laptop signed in.
  var IDLE_MS = 2 * 60 * 60 * 1000, lastAct = Date.now();
  ["pointerdown", "keydown", "wheel", "touchstart"].forEach(function (e) { window.addEventListener(e, function () { lastAct = Date.now(); }, { passive: true, capture: true }); });
  if (!window.__staflyIdleFetch) {
    window.__staflyIdleFetch = true;
    var rawFetch = window.fetch.bind(window);
    window.fetch = function (u, o) {
      var url = typeof u === "string" ? u : (u && u.url) || "";
      if (url.charAt(0) === "/" && url.charAt(1) !== "/") {
        o = Object.assign({}, o || {});
        var h = new Headers(o.headers || {}); h.set("x-stafly-idle", String(Math.floor((Date.now() - lastAct) / 1000))); o.headers = h;
        return rawFetch(u, o).then(function (r) {
          if ((r.status === 401 || r.status === 403) && url.indexOf("/api/admin/console") === 0) location.href = "/admin/login";
          return r;
        });
      }
      return rawFetch(u, o);
    };
  }
  setInterval(function () { if (Date.now() - lastAct > IDLE_MS + 30000) location.href = "/admin/login?idle=1"; }, 30000);
  var PERMS = { owner: "*", partner: ["view", "approve", "revoke", "note", "connect", "pause", "team", "log", "request"], support: ["view", "approve", "note", "connect", "pause"], viewer: ["view"] };
  function can(x) { var r = PERMS[ROLE]; return r === "*" || (r && r.indexOf(x) > -1); }
  var OWNER = ROLE === "owner", PARTNER = ROLE === "partner", LEAD = OWNER || PARTNER;
  var ROLE_LABEL = { owner: "Founder", partner: "Partner", support: "Support", viewer: "Viewer" };
  A.reqs = [];
  // Like post(), but keeps the server's own words on errors (R77).
  function apost(path, body) {
    var B = D.B || {}, qs = B.key ? "?key=" + encodeURIComponent(B.key) : "";
    return fetch(path + qs, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body || {}) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.error || "That didn\u2019t work. Try again."); return j; }); });
  }
  function confirmIt(t, d, ok, calm) { return H.confirmDlg ? H.confirmDlg(t, d, ok, calm) : Promise.resolve(window.confirm(t)); }
  A.me = {};
  function myName() { return (A.me && A.me.name) || (OWNER ? "You" : ME); }
  function myInitials() { var n = A.me && A.me.name; return n ? D.initials(n) : String((A.me && A.me.email) || (OWNER ? "Owner" : ME)).charAt(0).toUpperCase(); }
  function face(name, url, seed, cls) {
    return url ? '<span class="' + (cls || "sa-face") + '"><img src="' + esc(url) + '" alt=""></span>' : D.avatar(name, seed);
  }

  var STATUS = {
    setup: ["gray", "Setting up"], review: ["amber", "Waiting"], approved: ["purple", "Approved"],
    live: ["green", "Live"], paused: ["red", "Paused"], declined: ["gray", "Declined"], revoked: ["red", "Taken back"]
  };
  function tag(st) { var x = STATUS[st] || STATUS.setup; return '<span class="tag ' + x[0] + '">' + x[1] + "</span>"; }
  function by(id) { for (var i = 0; i < A.list.length; i++) if (A.list[i].sellerId === id) return A.list[i]; return null; }
  function others() { return A.list.filter(function (s) { return !s.own; }); }
  function count(st) { return others().filter(function (s) { return s.status === st; }).length; }
  function when(iso) { return iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—"; }
  function post(path, body) { return D.post(path, body); }
  function pendingN() { return (A.reqs || []).filter(function (r) { return r.status === "pending"; }).length; }
  function head(title, sub, right) { return '<div class="page-h rise"><div><div class="eyebrow">Admin</div><h1>' + title + "</h1><p>" + sub + "</p></div>" + (right ? '<div class="r">' + right + "</div>" : "") + "</div>"; }
  function kc(c, icon, label, value, vs) { return D.kcell({ c: c, icon: icon, label: label, value: String(value), vs: vs || "", count: false }); }
  function progress(s) {
    var pctv = Math.round(s.setup.done / s.setup.total * 100);
    return '<span class="sa-prog"><span class="track"><i style="width:' + Math.max(4, pctv) + '%"></i></span><small class="num">' + s.setup.done + "/" + s.setup.total + "</small></span>";
  }
  function who(s) {
    return '<div class="who">' + D.avatar(s.businessName || s.email, s.sellerId) + "<div><b>" + esc(s.businessName || "Unnamed") + (s.own ? ' <span class="tag purple">Your shop</span>' : "") + "</b><small>" + esc(s.email || s.sellerId) + "</small></div></div>";
  }
  function reload() { return load().then(function () { D.render(); }); }
  function load() {
    var none = function () { return null; };
    return Promise.all([D.api("/api/admin/console"),
      OWNER ? D.api("/api/admin/login-media").catch(function () { return { media: [], max: 6 }; }) : null,
      OWNER ? D.api("/api/admin/security").catch(none) : PARTNER ? D.api("/api/admin/log").catch(none) : null,
      LEAD ? D.api("/api/admin/team").catch(none) : null, D.api("/api/admin/me").catch(none),
      LEAD ? D.api("/api/admin/requests").catch(none) : null, D.api("/api/admin/sessions").catch(none),
      D.api("/api/admin/orders").catch(none), D.api("/api/admin/problems").catch(none)])
      .then(function (r) { A.me = r[4] || A.me || {}; A.at = Date.now(); A.list = r[0].sellers || []; A.settings = r[0].settings || A.settings; A.media = r[1] || { media: [], max: 6 }; A.sec = r[2] || { log: [] }; A.team = r[3]; A.reqs = (r[5] && r[5].requests) || []; A.sess = r[6] || A.sess || null; A.ord = r[7] || A.ord || null; A.prob = r[8] || A.prob || null; });
  }

  // ---------------------------------------------------------------- shell
  function item(r, id, icon, label, badge) { return '<a href="#' + id + '" class="' + (r === id ? "on" : "") + '"><span class="nv-ic">' + ph(icon, "r") + ph(icon, "f") + '</span><span class="nv-t">' + label + "</span>" + (badge || "") + "</a>"; }
  function side() {
    var r = D.route(), w = count("review");
    $("#side").innerHTML =
      '<div class="side-top"><a class="side-brand" href="#overview"><span class="side-logo">' + D.MARK + '</span><span class="side-name">Stafly</span></a>' +
        '<button class="icon-btn side-x" type="button" data-drawer aria-label="Close menu">' + ic("x") + "</button>" +
        '<button class="icon-btn side-mini-btn" type="button" data-side-mini aria-label="Collapse menu" title="Collapse menu">' + ic("panel") + "</button></div>" +
      '<div class="side-scroll"><div class="nav-label">Admin</div><nav class="nav">' +
        item(r, "overview", "grid", "Overview") +
        item(r, "aorders", "receipt", "Orders", attN() ? '<span class="cnt red">' + attN() + "</span>" : "") +
        item(r, "problems", "bell", "Problems", probN() ? '<span class="cnt red">' + probN() + "</span>" : "") +
        item(r, "approvals", "shield", "Approvals", w ? '<span class="cnt red">' + w + "</span>" : "") +
        item(r, "sellers", "store", "Sellers", '<span class="cnt">' + others().length + "</span>") +
        (LEAD ? item(r, "team", "users", "Team", pendingN() ? '<span class="cnt red">' + pendingN() + "</span>" : A.team && A.team.members.length ? '<span class="cnt">' + A.team.members.length + "</span>" : "") : "") + item(r, "asettings", "settings", "Settings") +
      '</nav><div class="nav-label">Your shop</div><nav class="nav">' +
        '<a href="/dashboard"><span class="nv-ic">' + ph("home", "r") + ph("home", "f") + '</span><span class="nv-t">Open my seller dashboard</span></a>' +
      "</nav></div>" +
      '<div class="side-foot"><div class="side-card"><b><span class="pulse' + (A.settings.approvalMode === "auto" ? "" : " amber") + '"></span>Approvals: ' + (A.settings.approvalMode === "auto" ? "Automatic" : "Manual") + "</b><p>" +
        (A.settings.approvalMode === "auto" ? "Sellers who finish setup go live without waiting." : "You review every seller before they go live.") + "</p>" + (OWNER ? '<a class="btn btn-ghost btn-sm" href="#asettings">Change</a>' : "") + "</div>" +
        '<form method="post" action="/admin/logout"><button class="me" type="submit" title="Sign out"><span class="me-av">' + (A.me && A.me.photo ? '<img src="' + esc(A.me.photo) + '" alt="">' : esc(myInitials())) + "</span><span><b>" + esc(myName()) + "</b><small>" + ROLE_LABEL[ROLE] + " \u00B7 Sign out</small></span>" + ic("logout") + "</button></form></div>";
    $$("#side .nav a").forEach(function (a) { var t = a.querySelector(".nv-t"); if (t) a.title = t.textContent; });
  }
  function top() {
    var r = D.route(), t = { overview: "Overview", aorders: "Orders", problems: "Problems", approvals: "Approvals", sellers: "Sellers", team: "Team", asettings: "Settings" }[r] || "Overview";
    $("#top").innerHTML =
      '<button class="icon-btn menu-btn" type="button" data-drawer aria-label="Menu">' + D.burger() + "</button>" +
      '<div class="top-l"><div class="crumb"><span class="as-chip">' + ic("shield") + "Admin</span><b>" + t + "</b></div></div>" +
      '<span class="sep" style="margin-left:auto"></span>' +
      '<button class="icon-btn theme-btn sa-theme" type="button" data-theme-toggle aria-label="Light or dark" title="Light / dark">' + ic(D.theme() === "dark" ? "sun" : "moon") + "</button>" +
      D.themePicker("thm-top") +
      '<a class="avatar-btn sa-me" href="#asettings" title="Your profile">' + (A.me && A.me.photo ? '<img src="' + esc(A.me.photo) + '" alt="">' : esc(myInitials())) + "</a>";
  }
  function tabbar() {
    var r = D.route(), w = count("review");
    function t(id, icon, label, b) { return '<a href="#' + id + '"' + (r === id ? ' class="on"' : "") + ' aria-label="' + label + '"><span class="tic">' + ph(icon, "r") + ph(icon, "f") + (b ? '<span class="b">' + b + "</span>" : "") + '</span><span class="tl">' + label + "</span></a>"; }
    // Keep the sliding capsule (same as the seller tab bar) and move it to the active tab.
    var bar = $("#tabbar"), th = bar.querySelector(".tab-thumb");
    document.body.classList.remove("nav-hide");
    bar.innerHTML = t("overview", "home", "Overview") + t("aorders", "receipt", "Orders", attN()) + t("problems", "bell", "Problems", probN()) + t("approvals", "shield", "Approvals", w) + t("sellers", "store", "Sellers") +
      (LEAD ? t("team", "users", "Team", OWNER ? pendingN() : 0) : "") + t("asettings", "settings", "Settings");
    if (th) bar.insertBefore(th, bar.firstChild);
    if (D.moveTabThumb) D.moveTabThumb();
  }

  // ---------------------------------------------------------------- pages
  function overview(el) {
    var o = others(), wait = o.filter(function (s) { return s.status === "review"; });
    var week = Date.now() - 7 * 86400000, fresh = o.filter(function (s) { return s.createdAt && Date.parse(s.createdAt) > week; }).length;
    var newest = o.slice().sort(function (a, b) { return String(b.createdAt).localeCompare(String(a.createdAt)); }).slice(0, 6);
    el.innerHTML =
      head("Overview", "Everyone on Stafly at a glance.", '<a class="btn btn-primary" href="#sellers">' + ic("store") + "All sellers</a>") +
      '<section class="sa-hero rise" style="--i:1"><div class="sa-hero-h"><span>Sellers on Stafly</span><span class="sa-hero-chip">' + fresh + " new this week</span></div>" +
        '<div class="sa-hero-v num">' + o.length + "</div>" +
        '<div class="sa-hero-acts"><a href="#approvals">' + ic("clock") + wait.length + " waiting</a>" +
          '<a href="#sellers" data-sa-tab-go="live">' + ic("whatsapp") + count("live") + " live</a>" +
          '<a href="#sellers" data-sa-tab-go="all">' + ic("store") + "All sellers</a></div></section>" +
      '<section class="card kstrip rise sa-kstrip" style="--i:1">' +
        kc("c-purple", "store", "Sellers", o.length, fresh + " new this week") +
        kc("c-amber", "clock", "Waiting for you", wait.length, wait.length ? "asking to go live" : "nobody waiting") +
        kc("c-green", "whatsapp", "Live", count("live"), "replying to customers") +
        kc("c-red", "ban", "Paused", count("paused"), "switched off") + "</section>" +
      '<section class="row sa-row">' +
        '<div class="card rise" style="--i:2"><div class="card-h"><div><h3>Waiting for you</h3><p>Sellers asking to go live</p></div><div class="r"><a class="ghost-btn" href="#approvals">Approvals' + ic("chevR") + "</a></div></div>" +
          (wait.length ? '<div class="sa-list">' + wait.slice(0, 5).map(reqRow).join("") + "</div>"
                       : '<div class="sa-empty">' + ic("check") + "<span>" + emptyWait() + "</span></div>") + "</div>" +
        '<div class="card rise" style="--i:3"><div class="card-h"><div><h3>Newest sign-ups</h3><p>How far each one got with setup</p></div></div>' +
          (newest.length ? '<div class="sa-list">' + newest.map(function (s) {
            return '<button type="button" class="sa-li" data-sa-open="' + esc(s.sellerId) + '">' + who(s) + '<span class="sa-r">' + progress(s) + tag(s.status) + "</span></button>";
          }).join("") + "</div>" : '<div class="sa-empty">' + ic("store") + "<span>No sellers yet.</span></div>") + "</div>" +
      "</section>" +
      (LEAD ? requestsCard(4, true) : "");
  }
  // R72: say WHY nobody is here, so a new sign-up missing from this list makes sense
  function emptyWait() {
    if (A.settings && A.settings.approvalMode === "auto") return "Automatic approval is on, so sellers who finish setup are approved right away. Switch to manual in Settings to check each one first.";
    var setting = count("setup");
    return setting ? "Nobody is asking yet. " + setting + (setting === 1 ? " seller is" : " sellers are") + " still setting up. They show here when they finish and tap Request to go live." : "Nobody is waiting. New requests show up here.";
  }
  // R77: requests a partner makes and the founder approves
  var RQ_TAG = { pending: ["amber", "Waiting for owner"], approved: ["green", "Approved"], declined: ["red", "Declined"], withdrawn: ["gray", "Withdrawn"] };
  function requestsCard(i, onlyPending) {
    var list = (A.reqs || []).filter(function (r) { return onlyPending ? r.status === "pending" : true; }).slice(0, 8);
    if (!list.length && onlyPending) return "";
    var sub = OWNER ? "Things your partners asked to do. Nothing happens until you approve." : "What you asked the founder to approve.";
    return '<div class="card rise sa-reqs" style="--i:' + (i || 2) + '"><div class="card-h"><div><h3>Requests</h3><p>' + sub + "</p></div></div>" +
      (list.length ? '<div class="sa-list">' + list.map(function (r) {
        var t = RQ_TAG[r.status] || RQ_TAG.pending, mine = r.byId === (A.me && A.me.id);
        var acts = OWNER && r.status === "pending"
          ? '<button type="button" class="btn btn-ghost btn-sm" data-rq="decline" data-rqid="' + esc(r.id) + '">Decline</button><button type="button" class="btn btn-primary btn-sm" data-rq="approve" data-rqid="' + esc(r.id) + '">Approve</button>'
          : (mine && r.status === "pending" ? '<button type="button" class="btn btn-ghost btn-sm" data-rq="withdraw" data-rqid="' + esc(r.id) + '">Withdraw</button>' : "") +
            (r.inviteUrl ? '<button type="button" class="btn btn-ghost btn-sm" data-rqlink="' + esc(r.inviteUrl) + '" data-rqname="' + esc(r.title) + '">' + ic("copy") + "Invite link</button>" : "") +
            '<span class="tag ' + t[0] + '">' + t[1] + "</span>";
        return '<div class="sa-li sa-req sa-rq"><span class="st-lic">' + ph(r.kind === "invite" ? "userPlus" : r.kind === "delete-seller" ? "ban" : "settings") + '</span><span class="er-m"><b>' + esc(r.title) + "</b><small>" +
          (mine ? "You asked" : "Asked by " + esc(r.by)) + " \u00B7 " + D.ago(r.at) + (r.status !== "pending" && r.decidedAt ? " \u00B7 " + t[1].toLowerCase() + " " + D.ago(r.decidedAt) : "") + '</small></span><span class="sa-r">' + acts + "</span></div>";
      }).join("") + "</div>" : '<div class="sa-empty">' + ic("check") + "<span>Nothing waiting.</span></div>") + "</div>";
  }
  function reqRow(s) {
    return '<div class="sa-li sa-req">' + who(s) + '<span class="sa-r"><small class="faint">' + (s.reviewRequestedAt ? D.ago(s.reviewRequestedAt) : "") + "</small>" +
      '<button type="button" class="btn btn-ghost btn-sm" data-sa-open="' + esc(s.sellerId) + '">View</button>' +
      (can("approve") ? '<button type="button" class="btn btn-primary btn-sm" data-approve="' + esc(s.sellerId) + '">Approve</button>' : "") + "</span></div>";
  }
  function approvals(el) {
    var wait = others().filter(function (s) { return s.status === "review"; });
    var recent = others().filter(function (s) { return s.approvedAt && Date.now() - Date.parse(s.approvedAt) < 14 * 86400000; })
      .sort(function (a, b) { return String(b.approvedAt).localeCompare(String(a.approvedAt)); });
    el.innerHTML =
      head("Approvals", A.settings.approvalMode === "auto"
        ? "Automatic is on: sellers who finish setup are approved straight away. Check new ones below."
        : "Sellers who finished setup and asked to go live. Approve the real businesses.", '<a class="btn btn-ghost" href="#asettings">' + ic("settings") + "Approval mode</a>") +
      '<div class="card rise" style="--i:1"><div class="card-h"><div><h3>Waiting for you <span class="cnt' + (wait.length ? " red" : "") + '" style="margin:0">' + wait.length + "</span></h3><p>Oldest first</p></div></div>" +
        (wait.length ? '<div class="sa-list">' + wait.slice().sort(function (a, b) { return String(a.reviewRequestedAt).localeCompare(String(b.reviewRequestedAt)); }).map(reqRow).join("") + "</div>"
                     : '<div class="sa-empty">' + ic("check") + "<span>" + emptyWait() + "</span></div>") + "</div>" +
      '<div class="card rise" style="--i:2"><div class="card-h"><div><h3>Approved in the last 14 days</h3><p>Connect their WhatsApp if it isn’t yet</p></div></div>' +
        (recent.length ? '<div class="sa-list">' + recent.map(function (s) {
          return '<button type="button" class="sa-li" data-sa-open="' + esc(s.sellerId) + '">' + who(s) + '<span class="sa-r"><small class="faint">' + D.ago(s.approvedAt) + "</small>" + tag(s.status) + "</span></button>";
        }).join("") + "</div>" : '<div class="sa-empty">' + ic("clock") + "<span>No approvals yet.</span></div>") + "</div>";
  }
  // ------------------------------------------------ ADM_ORDERS: Orders and Problems
  // Every Stafly Search order across all shops (newest first, the ones that need a person on top)
  // and one queue of problems: buyer reports, stuck orders, declined orders that need a refund.
  A.otab = "all"; A.oq = ""; A.ptab = "open";
  function attN() { return A.ord ? A.ord.summary.attention : 0; }
  function probN() { return A.prob ? A.prob.problems.filter(function (p) { return p.state === "open"; }).length : 0; }
  var OSTAGE = { paid: ["amber", "New, paid"], accepted: ["purple", "Accepted"], ready: ["purple", "Ready"], on_the_way: ["purple", "On the way"], delivered: ["green", "Done"], declined: ["red", "Declined"] };
  function otag(o) { var x = o.status === "pending" ? ["gray", "Not paid"] : OSTAGE[o.stage] || OSTAGE.paid; return '<span class="tag ' + x[0] + '">' + x[1] + "</span>"; }
  function oParts(n) {
    var r = { spot: "", pin: "", text: [] };
    String(n || "").split("|").forEach(function (x) {
      x = x.trim(); if (!x) return;
      var m = x.match(/^Spot:\s*(.+)$/i); if (m) { r.spot = m[1]; return; }
      m = x.match(/^Pin:\s*(https:\/\/maps\.google\.com\/\?q=-?\d{1,3}\.\d{1,7},-?\d{1,3}\.\d{1,7})\s*(.*)$/i); if (m) { r.pin = m[1]; if (m[2]) r.text.push(m[2]); return; }
      x = x.replace(/\s*Pin:\s*\S+/gi, "").trim(); if (x) r.text.push(x);
    });
    r.text = r.text.join(" \u00B7 "); return r;
  }
  function oWhere(o) { if (o.pickup) return "Pick up"; var p = oParts(o.note); return (o.hall || "No place given") + (p.spot ? ", " + p.spot : ""); }
  var OTABS = [["all", "All"], ["attention", "Needs attention"], ["open", "Open"], ["done", "Done"], ["notpaid", "Not paid"]];
  function oIn(o, t) {
    if (t === "notpaid") return o.status === "pending";
    if (o.status === "pending") return false;
    if (t === "attention") return !!o.stuck && !o.handled;
    if (t === "open") return ["paid", "accepted", "ready", "on_the_way"].indexOf(o.stage) > -1;
    if (t === "done") return o.stage === "delivered" || o.stage === "declined";
    return true;
  }
  function ordersPage(el) {
    var O = A.ord || { orders: [], summary: { paidToday: 0, salesToday: 0, open: 0, attention: 0, notPaid: 0 }, days: 30 }, S = O.summary;
    el.innerHTML =
      head("Orders", "Every order from Stafly Search in the last " + (O.days || 30) + " days. Orders that need a person come first.") +
      '<section class="card kstrip rise sa-kstrip" style="--i:1">' +
        kc("c-purple", "receipt", "Paid today", S.paidToday, D.money(S.salesToday) + " in sales") +
        kc("c-blue", "clock", "Open now", S.open, "paid, not finished") +
        kc("c-red", "alert", "Need attention", S.attention, S.attention ? "stuck or need a refund" : "nothing stuck") +
        kc("c-amber", "naira", "Not paid", S.notPaid, "checkout started, no payment") + "</section>" +
      '<div class="card rise" style="--i:2"><div class="toolbar sa-tools"><div class="tabs" id="otabs">' + OTABS.map(function (t) {
          var n = O.orders.filter(function (o) { return oIn(o, t[0]); }).length;
          return '<button type="button" data-otab="' + t[0] + '" class="' + (A.otab === t[0] ? "on" : "") + '">' + t[1] + ' <span class="num">' + n + "</span></button>";
        }).join("") + "</div>" +
        '<label class="search">' + ic("search") + '<input id="oq" type="search" placeholder="Search order, shop or buyer" value="' + esc(A.oq) + '"></label></div>' +
        '<div class="tbl-wrap" style="margin-top:6px"><table class="tbl tbl-sa tbl-ord"><colgroup><col class="w-who"><col class="w-oshop"><col class="w-obuy"><col class="w-snum"><col class="w-sst"><col class="w-sgo"></colgroup>' +
        '<thead><tr><th>Order</th><th>Shop</th><th>Buyer</th><th class="t-r">Total</th><th>Stage</th><th></th></tr></thead><tbody id="obody"></tbody></table></div></div>';
    $("#oq").addEventListener("input", function (e) { A.oq = e.target.value; drawOrders(); });
    drawOrders();
  }
  function drawOrders() {
    var body = $("#obody"); if (!body) return;
    var q = A.oq.trim().toLowerCase(), all = (A.ord && A.ord.orders) || [];
    var list = all.filter(function (o) { return oIn(o, A.otab) && (!q || [o.ref, o.shop, o.buyer, o.hall].join(" ").toLowerCase().indexOf(q) > -1); });
    list.sort(function (a, b) { var x = a.stuck && !a.handled ? 1 : 0, y = b.stuck && !b.handled ? 1 : 0; return y - x || String(b.createdAt).localeCompare(String(a.createdAt)); });
    body.innerHTML = list.length ? list.map(function (o) {
      return '<tr data-ord="' + esc(o.ref) + '"' + (o.stuck && !o.handled ? ' class="o-att"' : "") + '><td class="c-who"><div class="who"><div><b class="num">' + esc(o.ref) + "</b><small>" + (o.stuck && !o.handled ? '<span class="o-why">' + esc(o.stuck) + "</span>" : D.ago(o.paidAt || o.createdAt)) + '<span class="m-only"> \u00B7 ' + esc(o.shop) + "</span></small></div></div></td>" +
        '<td class="c-oshop">' + esc(o.shop) + '</td><td class="c-obuy"><b>' + esc(o.buyer || "Buyer") + "</b><small>" + esc(oWhere(o)) + "</small></td>" +
        '<td class="c-money num t-r">' + D.money(o.total) + '</td><td class="c-stat">' + otag(o) + '</td><td class="c-act">' + ic("chevR") + "</td></tr>";
    }).join("") : '<tr class="sa-none"><td colspan="6"><div class="sa-empty">' + ic("receipt") + "<span>" + (all.length ? "No orders here." : "No orders from Stafly Search yet.") + "</span></div></td></tr>";
  }
  var OSTEP = { placed: "Order placed", paid: "Paid", accepted: "Shop accepted", ready: "Ready", on_the_way: "On the way", delivered: "Done", declined: "Shop declined", back: "Moved back" };
  function orderPage(el, ref) {
    var back = '<a class="sa-back rise" href="#aorders">' + ic("arrowR", "flip") + "Orders</a>";
    var o = ((A.ord && A.ord.orders) || []).filter(function (x) { return x.ref === ref; })[0];
    if (!o) { el.innerHTML = back + head("Order not found", "It may be older than " + ((A.ord && A.ord.days) || 30) + " days."); return; }
    var p = oParts(o.note), sub = o.items.reduce(function (s, i) { return s + i.qty * i.price; }, 0);
    function card(i, t, inner, right) { return '<div class="card rise" style="--i:' + i + '"><div class="card-h"><div><h3>' + t + "</h3></div>" + (right ? '<div class="r">' + right + "</div>" : "") + '</div><div class="sa-cb">' + inner + "</div></div>"; }
    var phone = o.phone ? '<a href="https://wa.me/' + esc(String(o.phone).replace(/\D/g, "")) + '" target="_blank" rel="noopener">' + esc(o.phone) + "</a>" : "—";
    var act = o.stuck && !o.handled && can("note") ? '<button type="button" class="btn btn-primary" data-pclose="o:' + esc(o.ref) + '" data-ptitle="' + esc(o.stuck) + '">' + ic("check") + "Mark handled</button>" : "";
    el.innerHTML = back +
      '<div class="page-h rise sa-sh"><div><h1 class="num">' + esc(o.ref) + "</h1><p>" + otag(o) + "<span>" + esc(o.shop) + " \u00B7 " + (o.createdAt ? new Date(o.createdAt).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "") + "</span></p></div>" +
        '<div class="r sa-sh-acts">' + act + "</div></div>" +
      (o.stuck ? '<div class="sa-banner rise' + (o.handled ? " ok" : "") + '">' + ic(o.handled ? "check" : "alert") + "<span><b>" + esc(o.stuck) + ".</b> " +
        (o.handled ? "Handled by " + esc(o.handled.by || "the team") + ": " + esc(o.handled.note) : o.stage === "declined" ? "Check the shop has sent the money back, then mark it handled with a note." : "Message the shop, and the buyer if needed, then mark it handled with a note.") + "</span></div>" : "") +
      '<section class="sa-dgrid"><div class="sa-dcol">' +
        card(2, "What they ordered", '<div class="kv sa-kv">' + o.items.map(function (i) { return "<div><span>" + (i.qty > 1 ? i.qty + " \u00D7 " : "") + esc(i.name) + '</span><b class="num">' + D.money(i.qty * i.price) + "</b></div>"; }).join("") +
          (o.pickup ? "<div><span>Pick up</span><b>Free</b></div>" : "<div><span>Delivery</span><b class=\"num\">" + D.money(o.fee) + "</b></div>") +
          '<div><span>Total</span><b class="num">' + D.money(o.total) + "</b></div>" + (o.paidVia ? "<div><span>Paid by</span><b>" + (o.paidVia === "transfer" ? "Bank transfer" : "Card") + "</b></div>" : "") + "</div>") +
        card(3, "Buyer", '<div class="kv sa-kv"><div><span>Name</span><b>' + esc(o.buyer || "—") + "</b></div><div><span>WhatsApp</span><b>" + phone + "</b></div>" +
          "<div><span>" + (o.pickup ? "How" : "Deliver to") + "</span><b>" + esc(oWhere(o)) + "</b></div>" +
          (p.pin ? '<div><span>Map pin</span><b><a href="' + esc(p.pin) + '" target="_blank" rel="noopener">See on map</a></b></div>' : "") +
          (p.text ? "<div><span>Note</span><b>" + esc(p.text) + "</b></div>" : "") + (o.group ? "<div><span>Group order</span><b>Yes</b></div>" : "") + "</div>") +
      '</div><div class="sa-dcol">' +
        card(2, "Shop", '<div class="kv sa-kv"><div><span>Name</span><b><a href="#sellers/' + encodeURIComponent(o.sid) + '">' + esc(o.shop) + "</a></b></div><div><span>Seller ID</span><b class=\"num\">" + esc(o.sid) + "</b></div></div>") +
        card(3, "Timeline", '<div class="sa-sec-list">' + o.timeline.map(function (t) {
          return '<div class="su-row sa-srow done"><span class="st-lic">' + ic("check") + '</span><span class="er-m"><b>' + (OSTEP[t.s] || esc(t.s)) + "</b><small>" + new Date(t.at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) + "</small></span></div>";
        }).join("") + "</div>") +
      "</div></section>";
  }
  var PKIND = { report: ["flag", "Report about a shop"], order: ["clock", "Stuck order"], refund: ["naira", "Refund needed"] };
  function problemsPage(el) {
    var all = (A.prob && A.prob.problems) || [], list = all.filter(function (p) { return p.state === A.ptab; });
    var nOpen = all.filter(function (p) { return p.state === "open"; }).length;
    el.innerHTML =
      head("Problems", "Buyer reports, stuck orders and refunds in one place. Close each one with a short note on what was done.") +
      '<div class="card rise" style="--i:1"><div class="toolbar sa-tools"><div class="tabs">' +
        '<button type="button" data-ptab="open" class="' + (A.ptab === "open" ? "on" : "") + '">Open <span class="num">' + nOpen + "</span></button>" +
        '<button type="button" data-ptab="done" class="' + (A.ptab === "done" ? "on" : "") + '">Closed <span class="num">' + (all.length - nOpen) + "</span></button></div></div>" +
      (list.length ? '<div class="sa-list">' + list.map(function (p) {
        var k = PKIND[p.kind] || PKIND.report, meta = [k[1], p.shop, p.buyer, D.ago(p.at)].filter(Boolean).map(esc).join(" \u00B7 ");
        var acts = (p.ref ? '<a class="btn btn-ghost btn-sm" href="#aorders/' + encodeURIComponent(p.ref) + '">View order</a>' : p.sid ? '<a class="btn btn-ghost btn-sm" href="#sellers/' + encodeURIComponent(p.sid) + '">View shop</a>' : "") +
          (!can("note") ? "" : p.state === "open" ? '<button type="button" class="btn btn-primary btn-sm" data-pclose="' + esc(p.id) + '" data-ptitle="' + esc(p.title) + '">Close</button>'
            : p.closeNote ? '<button type="button" class="btn btn-ghost btn-sm" data-popen="' + esc(p.id) + '">Open again</button>' : "");
        return '<div class="sa-li sa-req sa-prob"><span class="st-lic">' + ic(k[0] === "flag" ? "alert" : k[0]) + '</span><span class="er-m"><b>' + esc(p.title) + "</b><small>" + meta + "</small>" +
          (p.detail ? '<small class="p-det">' + esc(p.detail) + "</small>" : "") + (p.phone ? '<small class="p-det">Buyer WhatsApp: ' + esc(p.phone) + "</small>" : "") +
          (p.state === "done" ? '<small class="p-det p-ok">' + (p.closeNote ? "Closed by " + esc(p.by || "the team") + ": " + esc(p.closeNote) : "Sorted out: the order moved on") + "</small>" : "") +
          '</span><span class="sa-r">' + acts + "</span></div>";
      }).join("") + "</div>" : '<div class="sa-empty">' + ic("check") + "<span>" + (A.ptab === "open" ? "Nothing needs you right now." : "Nothing closed yet.") + "</span></div>") + "</div>";
  }
  function closeProblem(id, title) {
    var p = H.panel("Close this problem", esc(title), '<label class="field"><span>What was done</span><textarea class="input" id="pnote" rows="3" maxlength="300" placeholder="e.g. Called the shop, order delivered at 2:40pm"></textarea></label>',
      '<button class="btn btn-ghost" data-cancel>Cancel</button><button class="btn btn-primary" data-ok>Close it</button>');
    p.classList.add("sa-panel");
    p.querySelector("[data-cancel]").onclick = p.close;
    p.querySelector("[data-ok]").onclick = function () {
      var btn = this; btn.disabled = true;
      apost("/api/admin/problems/state", { id: id, state: "done", note: p.querySelector("#pnote").value })
        .then(function () { p.close(); D.toast("Closed"); reload(); })
        .catch(function (e) { btn.disabled = false; D.toast(e.message); });
    };
  }
  var TABS = [["all", "All"], ["setup", "Setting up"], ["review", "Waiting"], ["approved", "Approved"], ["live", "Live"], ["paused", "Switched off"]];
  function sellers(el) {
    el.innerHTML =
      head("Sellers", "Every business on Stafly. Open one to approve, pause, connect WhatsApp or leave a note.") +
      '<div class="card rise" style="--i:1"><div class="toolbar sa-tools"><div class="tabs" id="satabs">' + TABS.map(function (t) {
          var n = t[0] === "all" ? others().length : t[0] === "paused" ? count("paused") + count("revoked") : count(t[0]);
          return '<button type="button" data-sa-tab="' + t[0] + '" class="' + (A.tab === t[0] ? "on" : "") + '">' + t[1] + ' <span class="num">' + n + "</span></button>";
        }).join("") + "</div>" +
        '<label class="search">' + ic("search") + '<input id="saq" type="search" placeholder="Search name or email" value="' + esc(A.q) + '"></label></div>' +
        '<div class="tbl-wrap" style="margin-top:6px"><table class="tbl tbl-sa"><colgroup><col class="w-who"><col class="w-sst"><col class="w-sprog"><col class="w-snum"><col class="w-sdate"><col class="w-sgo"></colgroup>' +
        '<thead><tr><th>Business</th><th>Status</th><th>Setup</th><th class="t-r">Chats, 30 days</th><th>Joined</th><th></th></tr></thead><tbody id="sabody"></tbody></table></div></div>';
    $("#saq").addEventListener("input", function (e) { A.q = e.target.value; drawSellers(); });
    var tb = $("#satabs");
    function edges() { if (!tb) return; tb.classList.toggle("more-l", tb.scrollLeft > 4); tb.classList.toggle("more-r", tb.scrollLeft + tb.clientWidth < tb.scrollWidth - 4); }
    if (tb) { tb.addEventListener("scroll", edges, { passive: true }); var on = tb.querySelector(".on"); if (on && on.offsetLeft + on.offsetWidth > tb.clientWidth) tb.scrollLeft = on.offsetLeft - 24; edges(); }
    drawSellers();
  }
  function drawSellers() {
    var q = A.q.trim().toLowerCase(), body = $("#sabody"); if (!body) return;
    var list = A.list.filter(function (s) { return (A.tab === "all" || s.status === A.tab || (A.tab === "paused" && s.status === "revoked")) && (!q || [s.businessName, s.email, s.contactName, s.sellerId].join(" ").toLowerCase().indexOf(q) > -1); });
    body.innerHTML = list.length ? list.map(function (s) {
      return '<tr data-sa-open="' + esc(s.sellerId) + '"><td class="c-who">' + who(s) + '</td><td class="c-stat">' + tag(s.status) + '</td><td class="c-prog">' + progress(s) + "</td>" +
        '<td class="c-money num">' + (s.replies30 || 0).toLocaleString() + '<small class="m-only"> chats</small></td><td class="c-date">' + when(s.createdAt) + '</td><td class="c-act">' + ic("chevR") + "</td></tr>";
    }).join("") : '<tr class="sa-none"><td colspan="6"><div class="sa-empty">' + ic("search") + "<span>No sellers here.</span></div></td></tr>";
  }
  function profileCard() {
    var me = A.me || {}, ed = !!A.editProf;
    var pic = (me.photo ? '<img src="' + esc(me.photo) + '" alt="">' : "<span>" + esc(myInitials()) + "</span>");
    return '<div class="card rise sa-profile' + (ed ? " editing" : "") + '" style="--i:1"><div class="sa-cover"></div>' +
      '<div class="sa-prof">' +
        (ed ? '<label class="sa-prof-pic" title="Change photo">' + pic + '<span class="sa-prof-cam">' + ic("camera") + '</span><input type="file" accept="image/*" id="saphoto" hidden></label>'
            : '<span class="sa-prof-pic">' + pic + "</span>") +
        '<div class="sa-prof-id"><b>' + esc(me.name || (OWNER ? "Add your name" : ME)) + '</b><span class="tag purple">' + ROLE_LABEL[ROLE] + "</span>" + (me.email ? "<small>" + esc(me.email) + "</small>" : "") + "</div>" +
        (ed ? "" : '<button type="button" class="btn btn-ghost btn-sm sa-prof-btn" data-sa-editprof>Edit</button>') + "</div>" +
      (ed ? '<div class="sa-prof-edit"><label class="field"><span>Display name</span><input class="input" id="saname" maxlength="60" value="' + esc(me.name || "") + '" placeholder="Your name"></label>' +
          '<small class="faint">Tap your photo to change it.' + (me.photo ? ' <button type="button" class="sa-link" data-sa-nophoto>Remove photo</button>' : "") + "</small>" +
          '<div class="sa-prof-acts"><button type="button" class="btn btn-ghost" data-sa-canceledit>Cancel</button><button type="button" class="btn btn-primary" data-sa-savename>Save</button></div></div>'
        : "") + "</div>";
  }
  function shrink(file) {
    return new Promise(function (ok, no) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var S2 = 320, c = document.createElement("canvas"), k = Math.max(S2 / img.width, S2 / img.height), w = img.width * k, h = img.height * k;
        c.width = S2; c.height = S2; c.getContext("2d").drawImage(img, (S2 - w) / 2, (S2 - h) / 2, w, h);
        URL.revokeObjectURL(url); ok(c.toDataURL("image/jpeg", 0.86));
      };
      img.onerror = function () { URL.revokeObjectURL(url); no(); };
      img.src = url;
    });
  }
  function wireProfile(el) {
    var f = $("#saphoto", el);
    if (f) f.onchange = function () {
      var file = this.files && this.files[0]; if (!file) return;
      shrink(file).then(function (data) { return post("/api/admin/me", { photo: data }); })
        .then(function (me) { A.me = me; D.render(); D.toast("Photo updated"); }).catch(function () { D.toast("Couldn\u2019t use that picture. Try another."); });
    };
  }
  function settings(el) {
    if (!OWNER && !PARTNER) { el.innerHTML = head("Settings", "Your profile and your sign-in.") + profileCard() + myAccountCard(2) + devicesCard(3); wireProfile(el); return; }
    if (PARTNER) {
      var auto0 = A.settings.approvalMode === "auto";
      var o0 = function (v, t, d, on) { return '<button type="button" class="sa-opt' + (on ? " on" : "") + '" data-mode="' + v + '"><span class="sa-dot"></span><span><b>' + t + "</b><small>" + d + "</small></span></button>"; };
      el.innerHTML = head("Settings", "Your profile and sign-in, and how Stafly runs. Changes to how Stafly runs go to the founder to approve.") +
        profileCard() + myAccountCard(2) + devicesCard(3) +
        '<div class="card rise" style="--i:3"><div class="card-h"><div><h3>Going live</h3><p>Changing this sends a request to the founder.</p></div></div><div class="sa-opts">' +
          o0("manual", "Manual", "Someone reviews each seller and approves them.", !auto0) + o0("auto", "Automatic", "A seller who finishes setup is approved straight away.", auto0) + "</div></div>" +
        '<div class="card rise" style="--i:4"><div class="card-h"><div><h3>Alerts</h3><p>The WhatsApp number that hears about new requests. Changing it sends a request to the founder.</p></div></div>' +
          '<div class="sa-form"><input class="input num" id="saphone" inputmode="numeric" placeholder="2348012345678" value="' + esc(A.settings.alertPhone || "") + '"><button type="button" class="btn btn-primary" data-savephone>Ask to change</button></div></div>' +
        activityCard();
      wireProfile(el); return;
    }
    var m = A.media || { media: [], max: 6 }, auto = A.settings.approvalMode === "auto";
    function opt(v, t, d, on) { return '<button type="button" class="sa-opt' + (on ? " on" : "") + '" data-mode="' + v + '"><span class="sa-dot"></span><span><b>' + t + "</b><small>" + d + "</small></span></button>"; }
    el.innerHTML =
      head("Settings", "Your profile, sign-in security, how new sellers go live, and where your alerts go.") +
      profileCard() + securityCard() + devicesCard(1) +
      '<div class="card rise" style="--i:1"><div class="card-h"><div><h3>Going live</h3><p>Sellers can always sign up and set up. This decides what happens when they ask to go live.</p></div></div>' +
        '<div class="sa-opts">' +
          opt("manual", "Manual", "You review each seller and approve them. Best while you’re signing up your first sellers.", !auto) +
          opt("auto", "Automatic", "A seller who finishes setup is approved straight away. You still get an alert and can pause anyone.", auto) +
        '</div><p class="sa-fine">WhatsApp numbers are still connected by our team in Meta, so an approved seller goes live on WhatsApp once you connect them.</p></div>' +
      '<div class="card rise" style="--i:2"><div class="card-h"><div><h3>Alerts</h3><p>The WhatsApp number that hears about new requests. Empty means your shop’s alert number.</p></div></div>' +
        '<div class="sa-form"><input class="input num" id="saphone" inputmode="numeric" placeholder="2348012345678" value="' + esc(A.settings.alertPhone || "") + '"><button type="button" class="btn btn-primary" data-savephone>Save</button></div></div>' +
      '<div class="card rise" style="--i:3"><div class="card-h"><div><h3>Login page photos</h3><p>Photos that rotate on the seller sign-in and sign-up pages. Up to ' + (m.max || 6) + ".</p></div></div>" +
        '<div class="media-grid" id="mgrid">' + (m.media || []).map(function (x) { return '<div class="mtile" style="background-image:url(/login-media/' + encodeURIComponent(x.id) + ')"><button type="button" data-mdel="' + esc(x.id) + '" aria-label="Remove photo">' + ic("x") + "</button></div>"; }).join("") +
        ((m.media || []).length < (m.max || 6) ? '<label class="mtile add">' + ic("plus") + '<span>Add photo</span><input type="file" accept="image/*" id="mfile" hidden></label>' : "") + "</div></div>" +
      activityCard();
    wireProfile(el);
    var mf = $("#mfile"); if (mf) mf.onchange = function () {
      var f = this.files && this.files[0]; if (!f) return; var fd = new FormData(); fd.append("image", f);
      D.api("/api/admin/login-media", { method: "POST", body: fd }).then(function (r) { A.media.media = r.media || A.media.media; settings(el); D.toast("Photo added"); }).catch(function () { D.toast("Couldn’t upload that image."); });
    };
  }

  // ---------------------------------------------------------------- R77: my account
  function handleMine(b) {
    if (b.hasAttribute("data-rqlink")) { showInvite(b.getAttribute("data-rqname").replace(/^Add | as .*$/g, ""), b.getAttribute("data-rqlink")); return; }
    if (b.hasAttribute("data-rq")) {
      var d = b.getAttribute("data-rq"), id = b.getAttribute("data-rqid"), r = (A.reqs || []).filter(function (x) { return x.id === id; })[0] || {};
      var txt = { approve: ["Approve this?", r.title + ". Asked by " + r.by + ".", "Approve"], decline: ["Decline this?", r.title + ". " + r.by + " will see it was declined.", "Decline"], withdraw: ["Withdraw your request?", r.title + ".", "Withdraw"] }[d];
      confirmIt(txt[0], txt[1], txt[2]).then(function (ok) {
        if (!ok) return;
        apost("/api/admin/requests/decide", { id: id, decision: d }).then(function (res) {
          D.toast(d === "approve" ? "Approved" : d === "decline" ? "Declined" : "Withdrawn");
          reload().then(function () { if (d === "approve" && r.kind === "invite") D.toast("Approved. " + r.by + " can now copy the invite link from Team."); });
        }).catch(function (e) { D.toast(e.message); });
      });
      return;
    }
    if (b.hasAttribute("data-pwchange")) { changePassword(); return; }
    if (b.hasAttribute("data-signout-me")) {
      confirmIt("Sign out?", "You\u2019ll need your password and 2-step code to come back in.", "Sign out", "logout").then(function (ok) {
        if (!ok) return;
        var f = document.createElement("form"); f.method = "post"; f.action = "/admin/logout"; document.body.appendChild(f); f.submit();
      });
      return;
    }
    if (b.hasAttribute("data-signout-mine")) {
      confirmIt("Sign out of all your devices?", "Every device signed in to your account is signed out, including this one.", "Sign out all").then(function (ok) {
        if (ok) apost("/api/admin/me/signout-mine", {}).then(function () { location.href = "/admin/login"; }).catch(function (e) { D.toast(e.message); });
      });
    }
  }
  function changePassword() {
    var body = '<label class="field"><span>Current password</span><input class="input" id="pwcur" type="password" autocomplete="current-password"></label>' +
      '<label class="field"><span>New password</span><input class="input" id="pwnew" type="password" autocomplete="new-password" minlength="12"></label>' +
      '<label class="field"><span>Type the new one again</span><input class="input" id="pwnew2" type="password" autocomplete="new-password" minlength="12"></label>' +
      '<small class="faint">At least 12 characters. A short sentence works well. ' + (OWNER ? "After this, the password on Render (ADMIN_PASSWORD) no longer works." : "Your other devices are signed out; this one stays signed in.") + "</small>";
    var p = H.panel("Change password", OWNER ? "Founder account" : ROLE_LABEL[ROLE] + " account", body, '<button class="btn btn-ghost" data-cancel>Cancel</button><button class="btn btn-primary" data-ok>Change password</button>');
    p.classList.add("sa-panel");
    p.querySelector("[data-cancel]").onclick = p.close;
    p.querySelector("[data-ok]").onclick = function () {
      var btn = this; btn.disabled = true;
      apost("/api/admin/me/password", { current: p.querySelector("#pwcur").value, next: p.querySelector("#pwnew").value, next2: p.querySelector("#pwnew2").value })
        .then(function () { p.close(); D.toast("Password changed"); reload(); })
        .catch(function (e) { btn.disabled = false; D.toast(e.message); });
    };
  }
  function myAccountCard(i) {
    var me = A.me || {};
    function line(t, d, right, icon) { return '<div class="su-row sa-srow"><span class="st-lic">' + ph(icon) + '</span><span class="st-lt"><b>' + t + "</b><small>" + d + "</small></span>" + (right || "") + "</div>"; }
    return '<div class="card rise" style="--i:' + (i || 2) + '"><div class="card-h"><div><h3>Your account</h3><p>Only you can change these.</p></div></div><div class="su-list sa-sec-list">' +
      line("Password", "Change the password you sign in with.", '<button type="button" class="btn btn-ghost btn-sm" data-pwchange>Change</button>', "eye") +
      line("2-step sign-in", me.twoStep ? "On. Every sign-in needs the code from your authenticator app." : "Not set up.", me.twoStep ? '<span class="tag green">On</span>' : '<span class="tag amber">Off</span>', "shield") +
      line("Sign out", "Sign out of this device.", '<button type="button" class="btn btn-ghost btn-sm" data-signout-me>Sign out</button>', "logout") +
      line("Sign out of all my devices", "Ends your sessions on every phone and computer, including this one.", '<button type="button" class="btn btn-ghost btn-sm" data-signout-mine>Sign out all</button>', "logout") +
      "</div></div>";
  }
  // ---------------------------------------------------------------- R78: signed-in devices
  function devicesCard(i) {
    var S0 = A.sess; if (!S0) return "";
    var list = S0.sessions || [], idleH = Math.round((S0.idleMinutes || 120) / 60);
    function row(x) {
      var phone = /Android|iPhone/.test(x.device), who = x.mine ? "" : esc(x.name || "Someone") + " \u00B7 ";
      var right = x.current ? '<span class="tag purple">This device</span>' : '<button type="button" class="btn btn-ghost btn-sm" data-sess-end="' + esc(x.id) + '" data-sess-label="' + esc((x.mine ? "" : (x.name || "Someone") + " on ") + (x.device || "this device")) + '">Sign out</button>';
      return '<div class="su-row sa-srow"><span class="st-lic">' + ph(phone ? "mobile" : "laptop") + '</span><span class="st-lt"><b>' + who + esc(x.device || "Unknown device") + "</b><small>" +
        (x.current ? "Active now" : "Active " + D.ago(x.lastSeen)) + " \u00B7 signed in " + D.ago(x.createdAt) + (x.ip ? " \u00B7 " + esc(x.ip) : "") + "</small></span>" + right + "</div>";
    }
    return '<div class="card rise" style="--i:' + (i || 3) + '"><div class="card-h"><div><h3>Signed-in devices</h3><p>' +
      (LEAD ? "Where you and the team are signed in right now. " : "Where you\u2019re signed in right now. ") +
      "Each one signs out by itself after " + idleH + " hours without use, or " + (S0.maxHours || 12) + " hours after signing in.</p></div></div>" +
      '<div class="su-list sa-sec-list">' + (list.length ? list.map(row).join("") : '<div class="sa-empty">' + ic("check") + "<span>Only this device.</span></div>") + "</div></div>";
  }
  // ---------------------------------------------------------------- security
  function securityCard() {
    var sec = A.sec || {};
    // Same row as the seller Settings list: duotone icon in ink, title, note, status.
    function line(ok, t, d, right, icon) {
      return '<div class="su-row sa-srow"><span class="st-lic">' + ph(icon) + '</span><span class="st-lt"><b>' + t + "</b><small>" + d + "</small></span>" + (right || "") + "</div>";
    }
    return '<div class="card rise" style="--i:1"><div class="card-h"><div><h3>Sign-in security</h3><p>Who can get into this console, and how.</p></div></div><div class="su-list sa-sec-list">' +
      line(sec.passwordSet, "Admin password", sec.passwordInApp ? "Set here in the app. Change it any time." : sec.passwordSet ? "Set on Render as ADMIN_PASSWORD. Change it here to stop relying on Render." : "Not set yet. You\u2019re signing in with the old admin key. Add ADMIN_PASSWORD on Render.", sec.passwordSet ? '<button type="button" class="btn btn-ghost btn-sm" data-pwchange>Change</button>' : '<span class="tag amber">To do</span>', "eye") +
      line(sec.twoStep && !sec.twoStepForcedOff, "2-step sign-in", sec.twoStepForcedOff ? "Switched off on Render with ADMIN_2FA_OFF. Remove it to turn codes back on." : sec.twoStep ? "On. Signing in needs a code from your authenticator app." : "Off. Turn it on so a stolen password alone can\u2019t get in.",
        sec.twoStep ? '<button type="button" class="btn btn-ghost btn-sm" data-2fa-off>Turn off</button>' : '<button type="button" class="btn btn-primary btn-sm" data-2fa-on>Turn on</button>', "shield") +
      line(!sec.keyLinks, "Old admin key link", sec.keyLinks ? "Still works. It stops working once ADMIN_PASSWORD is set." : "Switched off. A leaked link can\u2019t open admin.", sec.keyLinks ? '<span class="tag amber">Still on</span>' : '<span class="tag green">Off</span>', "globe") +
      line(!!(A.team && A.team.ownerEmail), "Founder sign-in email", A.team && A.team.ownerEmail ? "You sign in with " + esc(A.team.ownerEmail) + (A.team.ownerEmailFromEnv ? " (set on Render)." : ".") : "Not set. Set it before adding your team, so your sign-in is never confused with theirs.",
        A.team && A.team.ownerEmailFromEnv ? '<span class="tag green">Set</span>' : '<button type="button" class="btn ' + (A.team && A.team.ownerEmail ? "btn-ghost" : "btn-primary") + ' btn-sm" data-owner-email>' + (A.team && A.team.ownerEmail ? "Change" : "Set email") + "</button>", "send") +
      line(false, "Sign out", "Sign out of this device.", '<button type="button" class="btn btn-ghost btn-sm" data-signout-me>Sign out</button>', "logout") +
      line(false, "Sign out every admin", "Ends every admin session on every device, yours and the team\u2019s, including this one.", '<button type="button" class="btn btn-ghost btn-sm" data-signout-all>Sign out all</button>', "logout") +
      "</div></div>";
  }
  // R70: activity is grouped by day, filterable, and shows a few at a time
  var LOG_KIND = {
    all: ["All", function () { return true; }],
    signin: ["Sign-ins", function (x) { return /^Signed (in|out)$/.test(x.action); }],
    change: ["Changes", function (x) { return !logWarn(x) && !/^Signed (in|out)$/.test(x.action); }],
    alert: ["Alerts", function (x) { return logWarn(x); }]
  };
  function logWarn(x) { return /blocked|Wrong|locked|turned off|Deleted/i.test(x.action); }
  function dayLabel(t) {
    var d = new Date(t), today = new Date(); today.setHours(0, 0, 0, 0);
    var diff = Math.round((today - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 86400000);
    if (diff === 0) return "Today"; if (diff === 1) return "Yesterday";
    return d.toLocaleDateString("en-GB", diff < 7 ? { weekday: "long" } : { weekday: "short", day: "numeric", month: "short" });
  }
  function activityCard() {
    var log = (A.sec && A.sec.log) || [];
    if (!LOG_KIND[A.logTab]) A.logTab = "all";
    return '<div class="card rise" style="--i:4"><div class="card-h"><div><h3>Admin activity</h3><p>Sign-ins and every change made from this console.</p></div></div>' +
      (log.length ? '<div class="sa-logtools"><div class="tabs" id="salogtabs">' + Object.keys(LOG_KIND).map(function (k) {
          var n = log.filter(LOG_KIND[k][1]).length;
          return '<button type="button" data-sa-logtab="' + k + '" class="' + (A.logTab === k ? "on" : "") + '">' + LOG_KIND[k][0] + (k === "all" ? "" : ' <span class="num">' + n + "</span>") + "</button>";
        }).join("") + '</div></div><div id="salog">' + activityList() + "</div>"
        : '<div class="sa-empty">' + ic("clock") + "<span>Nothing yet.</span></div>") + "</div>";
  }
  function activityList() {
    var all = ((A.sec && A.sec.log) || []).filter(LOG_KIND[A.logTab || "all"][1]);
    var n = A.logN || 8, list = all.slice(0, n), out = "", last = "";
    if (!all.length) return '<div class="sa-empty">' + ic("check") + "<span>Nothing here.</span></div>";
    list.forEach(function (x) {
      var day = dayLabel(x.at);
      if (day !== last) {
        if (last) out += "</div>";
        var cnt = all.filter(function (y) { return dayLabel(y.at) === day; }).length;
        out += '<div class="sa-logday"><div class="sa-logday-h"><b>' + day + "</b><span>" + cnt + (cnt === 1 ? " event" : " events") + "</span></div>";
        last = day;
      }
      var warn = logWarn(x);
      out += '<div class="sa-logrow"><span class="st-lic' + (warn ? " warn" : "") + '">' + ph(warn ? "ban" : /Signed/.test(x.action) ? "shield" : "check") + '</span><span class="er-m"><b>' + esc(x.action) + (x.name || x.detail ? " · " + esc(x.name || x.detail) : "") + "</b><small>" + (x.by ? esc(x.by) + (x.role && x.role !== "owner" ? " (" + esc(ROLE_LABEL[x.role] || x.role) + ")" : "") + " · " : "") + esc(x.device || "") + (x.ip ? " · " + esc(x.ip) : "") + "</small></span>" +
        '<small class="sa-logt num">' + new Date(x.at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) + "</small></div>";
    });
    out += "</div>";
    var left = all.length - list.length;
    if (left > 0 || n > 8) out += '<div class="sa-logmore">' + (left > 0 ? '<button type="button" class="btn btn-ghost btn-sm" data-sa-logmore>Show ' + Math.min(left, 15) + " more</button>" : "") +
      (n > 8 ? '<button type="button" class="btn btn-ghost btn-sm" data-sa-logless>Show less</button>' : "") + '<small class="faint">' + list.length + " of " + all.length + "</small></div>";
    return out;
  }
  function twoStepSetup() {
    D.post("/api/admin/2fa/start", {}).then(function (r) {
      var phone = matchMedia("(max-width: 760px)").matches, key = String(r.secret || "").replace(/\s/g, "");
      var input = '<input class="input num sa-code" id="tfcode" inputmode="numeric" autocomplete="one-time-code" maxlength="7" placeholder="6-digit code">';
      var body = phone
        ? '<ol class="sa-howto"><li>Install <b>Google Authenticator</b> from the Play Store or App Store.</li><li>Tap <b>Add to authenticator</b>. If nothing opens, copy the key and choose “Enter a setup key” in the app.</li><li>Come back and type the 6-digit code it shows.</li></ol>' +
          '<div class="sa-2fa-acts"><a class="btn btn-primary" href="' + esc(r.uri) + '">' + ic("shield") + "Add to authenticator</a>" +
          '<button type="button" class="btn btn-ghost" data-copykey>' + ic("copy") + "Copy key</button></div>" +
          '<div class="sa-key num">' + esc(r.secret) + "</div>" + input
        : '<ol class="sa-howto"><li>Install <b>Google Authenticator</b> (or Microsoft Authenticator) on your phone.</li><li>Tap <b>+</b> and scan this code.</li><li>Type the 6-digit code it shows below.</li></ol>' +
          '<div class="sa-qr">' + (r.svg || "") + "</div>" +
          '<small class="faint" style="text-align:center">Can’t scan? Choose “Enter a setup key” and type <b class="num" style="color:var(--ink)">' + esc(r.secret) + "</b></small>" + input;
      var p = H.panel("Turn on 2-step sign-in", "Codes change every 30 seconds", body, '<button class="btn btn-ghost" data-cancel>Cancel</button><button class="btn btn-primary" data-ok>Turn on</button>');
      p.classList.add("sa-panel");
      p.querySelector("[data-cancel]").onclick = p.close;
      var ck = p.querySelector("[data-copykey]");
      if (ck) ck.onclick = function () { (navigator.clipboard ? navigator.clipboard.writeText(key) : Promise.reject()).then(function () { D.toast("Key copied"); }, function () { D.toast("Hold the key to copy it"); }); };
      p.querySelector("[data-ok]").onclick = function () {
        D.post("/api/admin/2fa/confirm", { code: p.querySelector("#tfcode").value }).then(function () { p.close(); D.toast("2-step sign-in is on"); reload(); })
          .catch(function () { D.toast("That code didn’t match. Try the newest one."); });
      };
    }).catch(function () { D.toast("Couldn’t start that. Try again."); });
  }
  function twoStepOff() {
    var p = H.panel("Turn off 2-step sign-in", "Confirm with a code from your app", '<input class="input num" id="tfoff" inputmode="numeric" maxlength="7" placeholder="6-digit code" style="text-align:center;letter-spacing:.3em;font-size:18px">',
      '<button class="btn btn-ghost" data-cancel>Cancel</button><button class="btn btn-primary" data-ok>Turn off</button>');
    p.classList.add("sa-panel");
    p.querySelector("[data-cancel]").onclick = p.close;
    p.querySelector("[data-ok]").onclick = function () {
      D.post("/api/admin/2fa/off", { code: p.querySelector("#tfoff").value }).then(function () { p.close(); D.toast("2-step sign-in is off"); reload(); }).catch(function () { D.toast("That code didn\u2019t work."); });
    };
  }

  // ---------------------------------------------------------------- team (owner only)
  var MSTATUS = { active: ["green", "Active"], invited: ["amber", "Invite sent"], disabled: ["red", "Access off"] };
  function team(el) {
    var T = A.team || { members: [] }, ready = !OWNER || (T.ownerTwoStep && T.ownerEmail);
    function mrow(m) {
      var st = m.locked ? ["red", "Locked"] : MSTATUS[m.status] || MSTATUS.invited;
      return '<button type="button" class="sa-li' + (m.canManage === false ? " sa-ro" : "") + '" data-member="' + esc(m.id) + '"><div class="who">' + face(m.name, m.photo, m.id) + "<div><b>" + esc(m.name) + "</b><small>" + esc(m.email) + "</small></div></div>" +
        '<span class="sa-r"><span class="sa-meta hide-s"><small class="faint">Last sign-in</small><b>' + (m.lastLoginAt ? D.ago(m.lastLoginAt) : "\u2014") + "</b></span>" +
        '<span class="tag gray">' + ROLE_LABEL[m.role] + '</span><span class="tag ' + st[0] + '">' + st[1] + "</span></span></button>";
    }
    el.innerHTML =
      head("Team", OWNER ? "People who help you run Stafly. Each has their own sign-in and their own 2-step code." : "The Stafly team. You can manage Support and Viewer accounts; adding someone goes to the founder to approve.") +
      requestsCard(1, false) +
      (ready ? "" : '<div class="alert sa-note rise" style="--i:1"><span class="ic">' + ph("shield") + "</span><div><b>Two things first, so the team can\u2019t weaken your account.</b><p>" +
        (T.ownerTwoStep ? "" : "Turn on your own 2-step sign-in. ") + (T.ownerEmail ? "" : "Set your owner sign-in email.") + '</p></div><a class="btn btn-ghost btn-sm" href="#asettings">Go to Settings</a></div>') +
      '<div class="card rise" style="--i:2"><div class="card-h"><div><h3>People</h3><p>Tap someone to change their role or access</p></div>' +
        '<div class="r"><button type="button" class="btn btn-primary btn-sm" data-addmember' + (ready ? "" : ' data-notready="1"') + ">" + ic("plus") + (OWNER ? "Add member" : "Ask to add") + "</button></div></div><div class=\"sa-list\">" +
        '<div class="sa-li sa-req"><div class="who">' + face(OWNER ? myName() : (T.ownerName || "Founder"), OWNER && A.me && A.me.photo, "owner") + "<div><b>" + esc(OWNER ? (A.me && A.me.name ? A.me.name + " (you)" : "You") : (T.ownerName || "Founder")) + "</b><small>" + esc(T.ownerEmail || "Founder") + '</small></div></div><span class="sa-r"><span class="tag purple">Founder</span></span></div>' +
        T.members.map(mrow).join("") + "</div>" +
        (T.members.length ? "" : '<div class="sa-empty" style="padding-top:4px">' + ic("users") + "<span>No team members yet.</span></div>") + "</div>" +
      '<div class="card rise" style="--i:3"><div class="card-h"><div><h3>What each role can do</h3><p>The server checks every action, so a role can\u2019t do more than this even with tricks.</p></div></div>' +
        '<div class="sa-roles">' +
          roleCard("Founder", "Everything: approvals, deleting accounts, settings, security and the whole team. Approves partners\u2019 requests. There\u2019s only one founder account.") +
          roleCard("Partner", "Runs Stafly day to day like the founder: approvals, taking back approval, notes, WhatsApp, pausing, and managing Support and Viewer. Adding people, deleting sellers and platform settings go to the founder as requests. Can\u2019t change the founder or another partner.") +
          roleCard("Support", "Approves and declines sellers, writes notes, connects WhatsApp numbers, pauses replies. Can view a seller\u2019s dashboard but can\u2019t change it. Can\u2019t delete accounts or touch settings.") +
          roleCard("Viewer", "Can look at sellers, approvals and notes. Can\u2019t change anything.") +
        "</div></div>";
  }
  function roleCard(t, d) { return '<div class="sa-role"><b>' + t + "</b><small>" + d + "</small></div>"; }
  function roleOpts(cur) {
    function o(v, t, d) { return '<button type="button" class="sa-opt' + (cur === v ? " on" : "") + '" data-role="' + v + '"><span class="sa-dot"></span><span><b>' + t + "</b><small>" + d + "</small></span></button>"; }
    return '<div class="sa-opts sa-opts-p">' + (OWNER ? o("partner", "Partner", "Runs Stafly with you. Big actions come to you to approve.") : "") + o("support", "Support", "Approves sellers, notes, connects WhatsApp, pauses replies.") + o("viewer", "Viewer", "Looks only. Can\u2019t change anything.") + "</div>";
  }
  function pickRole(p) {
    $$("[data-role]", p).forEach(function (b) { b.onclick = function () { $$("[data-role]", p).forEach(function (x) { x.classList.toggle("on", x === b); }); }; });
    return function () { var on = p.querySelector("[data-role].on"); return on ? on.getAttribute("data-role") : ""; };
  }
  function showInvite(name, url) {
    var body = '<p class="sa-p">Send this link to <b>' + esc(name) + "</b> privately, for example on WhatsApp. They set their own password and 2-step code. You never see either.</p>" +
      '<div class="sa-link"><input class="input" id="invurl" readonly value="' + esc(url) + '"><button type="button" class="btn btn-primary btn-sm" data-copy>' + ic("copy") + "Copy</button></div>" +
      '<small class="faint">It works once and expires in 48 hours. If it expires, open their name and tap New invite link.</small>';
    var p = H.panel("Invite link ready", esc(name), body, '<button class="btn btn-ghost" data-done>Done</button>');
    p.classList.add("sa-panel");
    p.querySelector("[data-done]").onclick = p.close;
    p.querySelector("[data-copy]").onclick = function () {
      var i = p.querySelector("#invurl"); i.select();
      (navigator.clipboard ? navigator.clipboard.writeText(i.value) : Promise.reject()).then(function () { D.toast("Link copied"); }, function () { try { document.execCommand("copy"); D.toast("Link copied"); } catch (e) {} });
    };
  }
  function addMember() {
    var body = '<label class="field"><span>Name</span><input class="input" id="tmname" maxlength="60" placeholder="e.g. Tunde Bakare"></label>' +
      '<label class="field"><span>Email</span><input class="input" id="tmemail" type="email" maxlength="120" placeholder="tunde@example.com"></label>' +
      '<div class="field"><span>Role</span>' + roleOpts("support") + "</div>";
    var p = H.panel(OWNER ? "Add team member" : "Ask to add someone", OWNER ? "They get a one-time invite link" : "The founder approves it, then you get the invite link", body, '<button class="btn btn-ghost" data-cancel>Cancel</button><button class="btn btn-primary" data-ok>' + (OWNER ? "Create invite" : "Send request") + "</button>");
    p.classList.add("sa-panel");
    var role = pickRole(p);
    p.querySelector("[data-cancel]").onclick = p.close;
    p.querySelector("[data-ok]").onclick = function () {
      var v = { name: p.querySelector("#tmname").value.trim(), email: p.querySelector("#tmemail").value.trim(), role: role() };
      if (!v.name || !v.email) { D.toast("Add their name and email"); return; }
      apost("/api/admin/team", v).then(function (r) {
        p.close();
        if (r.requested) { D.toast("Sent to the founder to approve. You\u2019ll get the invite link here once they do."); reload(); return; }
        reload().then(function () { showInvite(v.name, r.inviteUrl); });
      }).catch(function (e) { D.toast(e.message); });
    };
  }
  function openMember(id) {
    var m = ((A.team && A.team.members) || []).filter(function (x) { return x.id === id; })[0]; if (!m) return;
    if (m.canManage === false) { D.toast("Only the founder can change a partner\u2019s account."); return; }
    var st = m.locked ? ["red", "Locked for 30 minutes after wrong tries"] : MSTATUS[m.status] || MSTATUS.invited;
    var body = '<div class="sa-sum"><span class="tag ' + st[0] + '">' + st[1] + '</span><small class="faint">Added ' + when(m.createdAt) + "</small></div>" +
      '<div class="kv sa-kv"><div><span>Email</span><b>' + esc(m.email) + "</b></div><div><span>2-step sign-in</span><b>" + (m.twoStep ? "On" : "Not set up yet") + "</b></div>" +
        "<div><span>Last sign-in</span><b>" + (m.lastLoginAt ? D.ago(m.lastLoginAt) : "Never") + "</b></div>" +
        (m.status === "invited" ? "<div><span>Invite expires</span><b>" + (m.inviteExpires > Date.now() ? "in " + Math.max(1, Math.round((m.inviteExpires - Date.now()) / 3600000)) + " hours" : "Expired") + "</b></div>" : "") + "</div>" +
      '<div class="sa-sec"><b>Role</b>' + roleOpts(m.role) + '<button type="button" class="btn btn-ghost btn-sm" data-saverole>Save role</button></div>' +
      '<div class="sa-sec"><b>Access</b><small class="faint">Every change here signs them out of every device straight away.</small><div class="sa-btns">' +
        (m.status === "disabled" ? '<button type="button" class="btn btn-ghost btn-sm" data-access="active">Turn access back on</button>' : m.status === "active" ? '<button type="button" class="btn btn-ghost btn-sm" data-access="disabled">' + ic("ban") + "Turn off access</button>" : "") +
        '<button type="button" class="btn btn-ghost btn-sm" data-reset>' + ic("refresh") + (m.status === "invited" ? "New invite link" : "Reset password and 2-step") + "</button>" +
        '<button type="button" class="btn btn-ghost btn-sm danger-t" data-remove>' + ic("trash") + "Remove from team</button></div></div>";
    var p = H.panel(esc(m.name), ROLE_LABEL[m.role], body, '<button class="btn btn-ghost" data-done>Close</button>');
    p.classList.add("sa-panel");
    var role = pickRole(p);
    p.querySelector("[data-done]").onclick = p.close;
    function after(msg) { return function () { p.close(); D.toast(msg); reload(); }; }
    p.querySelector("[data-saverole]").onclick = function () {
      var nr = role(); if (nr === m.role) { D.toast("That\u2019s already their role."); return; }
      confirmIt("Make " + m.name + " " + ROLE_LABEL[nr] + "?", "They\u2019ll be signed out of every device and pick up the new role next time they sign in.", "Change role", "users").then(function (ok) {
        if (ok) apost("/api/admin/team/update", { id: id, role: nr }).then(after("Role saved. They\u2019ve been signed out to pick it up.")).catch(function (e) { D.toast(e.message); });
      });
    };
    var ac = p.querySelector("[data-access]");
    if (ac) ac.onclick = function () {
      var v = ac.getAttribute("data-access");
      confirmIt(v === "disabled" ? "Turn off " + m.name + "\u2019s access?" : "Turn " + m.name + "\u2019s access back on?", v === "disabled" ? "They\u2019re signed out everywhere and can\u2019t sign in until you turn it back on." : "They can sign in again with their own password and 2-step code.", v === "disabled" ? "Turn off" : "Turn on", v === "disabled" ? "" : "check").then(function (ok) {
        if (ok) apost("/api/admin/team/update", { id: id, status: v }).then(after(v === "disabled" ? "Access turned off" : "Access turned back on")).catch(function (e) { D.toast(e.message); });
      });
    };
    p.querySelector("[data-reset]").onclick = function () {
      (H.confirmDlg ? H.confirmDlg(m.status === "invited" ? "Make a new invite link?" : "Reset " + m.name + "\u2019s sign-in?", m.status === "invited" ? "The old link stops working." : "Their password and 2-step code stop working right away. They set new ones from a fresh invite link.", m.status === "invited" ? "New link" : "Reset") : Promise.resolve(true)).then(function (ok) {
        if (!ok) return;
        post("/api/admin/team/reset", { id: id }).then(function (r) { p.close(); reload().then(function () { showInvite(m.name, r.inviteUrl); }); }).catch(function () { D.toast("Couldn\u2019t reset that."); });
      });
    };
    p.querySelector("[data-remove]").onclick = function () {
      (H.confirmDlg ? H.confirmDlg("Remove " + m.name + "?", "They lose access right away. The activity log keeps what they did.", "Remove") : Promise.resolve(true)).then(function (ok) {
        if (ok) post("/api/admin/team/remove", { id: id }).then(after(m.name + " removed")).catch(function () { D.toast("Couldn\u2019t remove them."); });
      });
    };
  }
  function ownerEmailForm() {
    var cur = (A.team && A.team.ownerEmail) || "";
    var p = H.panel("Founder sign-in email", "You\u2019ll sign in with this and your password", '<label class="field"><span>Email</span><input class="input" id="oem" type="email" value="' + esc(cur) + '" placeholder="you@example.com"></label><small class="faint">From now on the sign-in page needs this email for the founder account.</small>',
      '<button class="btn btn-ghost" data-cancel>Cancel</button><button class="btn btn-primary" data-ok>Save</button>');
    p.classList.add("sa-panel");
    p.querySelector("[data-cancel]").onclick = p.close;
    p.querySelector("[data-ok]").onclick = function () { post("/api/admin/owner-email", { email: p.querySelector("#oem").value.trim() }).then(function () { p.close(); D.toast("Founder email saved"); reload(); }).catch(function () { D.toast("Couldn\u2019t save that email."); }); };
  }

  // ---------------------------------------------------------------- one seller
  function openSeller(id) { location.hash = "#sellers/" + encodeURIComponent(id); }
  function sellerPage(el, id) {
    var s = by(id), back = '<a class="sa-back rise" href="#sellers">' + ic("arrowR", "flip") + "Sellers</a>";
    if (!s) { el.innerHTML = back + head("Seller not found", "They may have been deleted. Go back to the list to see everyone."); return; }
    var name = esc(s.businessName || "Unnamed");
    var steps = (s.setup.steps || []).map(function (x) { return '<div class="su-row sa-srow' + (x.ok ? " done" : "") + '"><span class="st-lic">' + (x.ok ? ic("check") : ph("clock")) + '</span><span class="er-m"><b>' + x.t + "</b></span>" + (x.ok ? '<span class="tag green">Done</span>' : '<span class="tag gray">Not yet</span>') + "</div>"; }).join("");
    var phone = s.ownerPhone ? '<a href="https://wa.me/' + esc(String(s.ownerPhone).replace(/\D/g, "")) + '" target="_blank" rel="noopener">' + esc(s.ownerPhone) + "</a>" : "—";
    var a = s.approval, acts = s.own || !can("approve") ? "" :
      (a === "review" ? '<button type="button" class="btn btn-ghost" data-decline>Decline</button>' : "") +
      (a === "approved" && can("revoke") ? '<button type="button" class="btn btn-ghost" data-unapprove>Take back approval</button>' : "") +
      (a !== "approved" ? '<button type="button" class="btn btn-primary" data-ok-approve>' + ic("check") + "Approve</button>" : "");
    var view = '<a class="btn btn-ghost" data-viewas href="/dashboard?sellerId=' + encodeURIComponent(id) + '" target="_blank" rel="noopener">' + ic("external") + (OWNER ? "View as them" : "View (read-only)") + "</a>";
    function card(i, t, sub, inner, right) { return '<div class="card rise" style="--i:' + i + '"><div class="card-h"><div><h3>' + t + "</h3>" + (sub ? "<p>" + sub + "</p>" : "") + "</div>" + (right ? '<div class="r">' + right + "</div>" : "") + '</div><div class="sa-cb">' + inner + "</div></div>"; }
    el.innerHTML = back +
      '<div class="page-h rise sa-sh"><div class="sa-sh-id">' + D.avatar(s.businessName || s.email, s.sellerId) + "<div><h1>" + name + "</h1><p>" + tag(s.status) + (s.own ? ' <span class="tag purple">Your shop</span>' : "") + "<span>" + esc(s.email || id) + "</span></p></div></div>" +
        '<div class="r sa-sh-acts">' + view + acts + "</div></div>" +
      (s.status === "review" ? '<div class="sa-banner rise">' + ph("clock") + "<span><b>Asked to go live " + D.ago(s.reviewRequestedAt) + ".</b> Check their setup below, then approve or decline.</span></div>" : "") +
      '<section class="card kstrip rise sa-dstrip" style="--i:1">' +
        kc("c-purple", "chat", "Chats, 30 days", (s.replies30 || 0).toLocaleString(), "customer messages") +
        kc("c-green", "naira", "Sales in chat", D.money(s.sales30 || 0), "last 30 days") +
        kc("c-amber", "sliders", "Setup", s.setup.done + "/" + s.setup.total, s.setup.done === s.setup.total ? "all done" : (s.setup.total - s.setup.done) + " left") +
        kc("c-blue", "calendar", "Joined", when(s.createdAt), s.createdAt ? D.ago(s.createdAt) : "") + "</section>" +
      '<section class="sa-dgrid">' +
        '<div class="sa-dcol">' +
          card(2, "Details", "Who runs this business",
            '<div class="kv sa-kv"><div><span>Owner</span><b>' + esc(s.contactName || "—") + "</b></div><div><span>Email</span><b>" + esc(s.email || "—") + "</b></div>" +
            "<div><span>Alert number</span><b>" + phone + "</b></div><div><span>Sells</span><b>" + (s.businessType === "bookable" ? "Services" : "Products") + (s.location ? " · " + esc(s.location) : "") + "</b></div>" +
            '<div><span>WhatsApp</span><b>' + (s.whatsapp ? "Connected" + (s.waNumber ? " · " + esc(s.waNumber) : "") : "Not connected") + "</b></div>" +
            '<div><span>Payouts</span><b>' + (s.payout ? esc(s.payout.bankName || "Bank") + " \u00B7\u00B7\u00B7\u00B7 " + esc(s.payout.accountEnd) + ' <span class="tag green">On</span>' : '<span class="tag gray">Not set up</span>') + "</b></div>" +
            (s.whatsapp && s.waMonth ? '<div><span>Messages this month</span><b class="num">' + Number(s.waMonth.replies).toLocaleString() + " of " + Number(s.waMonth.free).toLocaleString() + " free" + (s.waMonth.replies >= s.waMonth.free ? ' <span class="tag red">Over</span>' : s.waMonth.saving ? ' <span class="tag amber">Saving</span>' : "") + "</b></div>" : "") +
            (s.waExpiresAt ? (function () { var d = Math.ceil((Date.parse(s.waExpiresAt) - Date.now()) / 86400000); return "<div><span>Connection renews by</span><b>" + (d <= 10 ? '<span class="tag ' + (d <= 0 ? "red" : "amber") + '">' + (d <= 0 ? "Ran out" : d + (d === 1 ? " day left" : " days left")) + "</span>" : when(s.waExpiresAt)) + "</b></div>"; })() : "") +
            "<div><span>Seller ID</span><b class=\"num\">" + esc(id) + "</b></div></div>") +
          card(3, "Setup", s.setup.done + " of " + s.setup.total + " steps done", '<div class="sa-sec-list">' + steps + "</div>") +
          (!can("connect") ? "" : card(4, "WhatsApp number", s.whatsapp ? "Connected (number ID " + esc(s.phoneNumberId) + ")" : "Copy the phone number ID and a permanent token from Meta WhatsApp Manager",
            '<div class="sa-form-v"><div class="sa-grid2"><input class="input num" id="cpid" placeholder="Phone number ID" value="' + esc(s.phoneNumberId || "") + '"><input class="input" id="ctok" type="password" autocomplete="off" placeholder="Permanent access token"></div>' +
            '<input class="input num" id="cown" inputmode="numeric" placeholder="Owner alert number, e.g. 2348012345678" value="' + esc(s.ownerPhone || "") + '">' +
            '<button type="button" class="btn btn-ghost btn-sm" data-connect>' + ic("whatsapp") + (s.whatsapp ? "Update number" : "Connect number") + "</button></div>")) +
        "</div>" +
        '<div class="sa-dcol">' +
          card(3, "Private note", "Only the Stafly team sees this",
            '<div class="sa-form-v"><textarea class="input" id="sanote" rows="4" placeholder="e.g. Met at Yaba market, sells shoes. Called on Monday."' + (can("note") ? "" : " readonly") + ">" + esc(s.note || "") + "</textarea>" +
            (can("note") ? '<button type="button" class="btn btn-ghost btn-sm" data-savenote>Save note</button>' : "") + "</div>") +
          (s.own || !can("pause") ? "" : card(4, "Danger zone", "These change what their customers see",
            '<div class="sa-sec-list">' +
              '<div class="su-row sa-srow"><span class="st-lic">' + ph(s.status === "paused" ? "sparkle" : "ban") + '</span><span class="er-m"><b>' + (s.status === "paused" ? "Resume replies" : "Pause replies") + "</b><small>" + (s.status === "paused" ? "Their assistant starts answering again." : "Their assistant stops answering customers.") + '</small></span><button type="button" class="btn btn-ghost btn-sm" data-pause>' + (s.status === "paused" ? "Resume" : "Pause") + "</button></div>" +
              (can("delete") || can("request") ? '<div class="su-row sa-srow"><span class="st-lic">' + ic("trash") + '</span><span class="er-m"><b>Delete account</b><small>' + (OWNER ? "Removes products, chats and settings for good." : "Goes to the founder to approve. Removes everything for good.") + '</small></span><button type="button" class="btn btn-ghost btn-sm danger-t" data-del>' + (OWNER ? "Delete" : "Ask to delete") + "</button></div>" : "") +
            "</div>")) +
        "</div>" +
      "</section>";
    function act(sel, fn) { var b = el.querySelector(sel); if (b) b.onclick = fn; }
    act("[data-savenote]", function () {
      var v = el.querySelector("#sanote").value;
      post("/api/admin/note", { sellerId: id, note: v }).then(function () { s.note = v; D.toast("Note saved"); }).catch(function () { D.toast("Couldn’t save the note."); });
    });
    act("[data-ok-approve]", function () { decide(id, "approve"); });
    act("[data-decline]", function () {
      confirmIt("Decline " + (s.businessName || "this seller") + "?", "They stay on Stafly and can fix their shop and ask again.", "Decline").then(function (ok) { if (ok) decide(id, "decline"); });
    });
    var va = el.querySelector("[data-viewas]");
    if (va) va.onclick = function (ev) {
      if (va._ok) { va._ok = false; return; }
      ev.preventDefault();
      confirmIt("Open " + (s.businessName || "their") + "\u2019s dashboard?", OWNER ? "It opens in a new tab as them. Anything you change there changes their real shop." : "It opens in a new tab so you can look. You can\u2019t change anything there.", "Open", "eye").then(function (ok) {
        if (ok) window.open(va.href, "_blank", "noopener");
      });
    };
    act("[data-unapprove]", function () {
      (H.confirmDlg ? H.confirmDlg("Take back approval?", "Their assistant stops replying to customers on WhatsApp, their website and shop right away. Their data stays. They\u2019ll need to ask to go live again.", "Take back") : Promise.resolve(true)).then(function (ok) { if (ok) decide(id, "reset"); });
    });
    act("[data-connect]", function () {
      var v = { sellerId: id, phoneNumberId: el.querySelector("#cpid").value.trim(), whatsappToken: el.querySelector("#ctok").value.trim(), ownerPhoneNumber: el.querySelector("#cown").value.trim() };
      if (!v.phoneNumberId || !v.whatsappToken) { D.toast("Phone number ID and token are both needed"); return; }
      post("/api/admin/connect-seller-whatsapp", v).then(function () { D.toast("WhatsApp connected for " + (s.businessName || id)); reload(); }).catch(function () { D.toast("Couldn’t connect. Check the ID and token."); });
    });
    act("[data-pause]", function () {
      var on = s.status !== "paused";
      confirmIt(on ? "Pause " + (s.businessName || "this seller") + "?" : "Resume " + (s.businessName || "this seller") + "?", on ? "Their assistant stops replying to customers right away, until you resume." : "Their assistant starts replying to customers again.", on ? "Pause" : "Resume", on ? "" : "check").then(function (ok) {
        if (ok) post("/api/admin/suspend-seller", { sellerId: id, suspended: on }).then(function () { D.toast(on ? "Paused. Their assistant stops replying." : "Resumed"); reload(); }).catch(function () { D.toast("Couldn’t change that."); });
      });
    });
    act("[data-del]", function () {
      confirmIt(OWNER ? "Delete " + (s.businessName || id) + "?" : "Ask to delete " + (s.businessName || id) + "?", OWNER ? "Their products, chats and settings are removed for good. This can’t be undone." : "The founder gets a request. If they approve, everything is removed for good.", OWNER ? "Delete account" : "Send request").then(function (ok) {
        if (!ok) return;
        apost("/api/admin/delete-seller", { sellerId: id }).then(function (r) {
          if (r.requested) { D.toast("Sent to the founder to approve."); reload(); return; }
          D.toast("Account deleted"); location.hash = "#sellers"; reload();
        }).catch(function (e) { D.toast(e.message); });
      });
    });
  }
  function decide(id, decision) {
    var s = by(id);
    return post("/api/admin/approval", { sellerId: id, decision: decision }).then(function () {
      D.toast(decision === "approve" ? (s.businessName || "Seller") + " approved" + (s.whatsapp ? "" : ". Connect their WhatsApp next.") : decision === "decline" ? "Request declined" : "Approval taken back. Their assistant has stopped replying.");
      return reload();
    }).catch(function () { D.toast("Couldn’t save that. Try again."); });
  }

  document.addEventListener("click", function (e) {
    if (!D.B.console) return;
    var go = e.target.closest && e.target.closest("[data-sa-tab-go]");
    if (go) { A.tab = go.getAttribute("data-sa-tab-go"); return; }
    var lg = e.target.closest && e.target.closest("[data-sa-logtab],[data-sa-logmore],[data-sa-logless]");
    if (lg) {
      if (lg.hasAttribute("data-sa-logtab")) { A.logTab = lg.getAttribute("data-sa-logtab"); A.logN = 8; $$("#salogtabs button").forEach(function (b) { b.classList.toggle("on", b === lg); }); }
      else if (lg.hasAttribute("data-sa-logmore")) A.logN = (A.logN || 8) + 15;
      else { A.logN = 8; var card = $("#salog"); if (card) card.closest(".card").scrollIntoView({ block: "start", behavior: "smooth" }); }
      var box = $("#salog"); if (box) box.innerHTML = activityList();
      return;
    }
    var pe = e.target.closest && e.target.closest("[data-sa-editprof],[data-sa-canceledit]");
    if (pe) {
      A.editProf = pe.hasAttribute("data-sa-editprof"); D.render();
      if (A.editProf) setTimeout(function () { var n = $("#saname"); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 60);
      return;
    }
    var pv = e.target.closest && e.target.closest("[data-sa-savename],[data-sa-nophoto]");
    if (pv) {
      var body = pv.hasAttribute("data-sa-nophoto") ? { removePhoto: true } : { name: ($("#saname") || {}).value || "" };
      post("/api/admin/me", body).then(function (me) { A.me = me; if (!body.removePhoto) A.editProf = false; D.render(); D.toast(body.removePhoto ? "Photo removed" : "Saved"); }).catch(function () { D.toast("Couldn\u2019t save that."); });
      return;
    }
    var se = e.target.closest && e.target.closest("[data-sess-end]");
    if (se) {
      var sid = se.getAttribute("data-sess-end"), lab = se.getAttribute("data-sess-label");
      confirmIt("Sign out " + lab + "?", "That device goes back to the sign-in page and needs the password and 2-step code again.", "Sign out").then(function (ok) {
        if (ok) apost("/api/admin/sessions/end", { id: sid }).then(function () { D.toast("Signed out"); reload(); }).catch(function (e2) { D.toast(e2.message); });
      });
      return;
    }
    var oc = e.target.closest && e.target.closest("[data-ord],[data-otab],[data-pclose],[data-popen],[data-ptab]");
    if (oc && !oc.closest(".panel")) {
      if (oc.hasAttribute("data-ord")) { location.hash = "#aorders/" + encodeURIComponent(oc.getAttribute("data-ord")); return; }
      if (oc.hasAttribute("data-otab")) { A.otab = oc.getAttribute("data-otab"); $$("#otabs button").forEach(function (b) { b.classList.toggle("on", b === oc); }); drawOrders(); return; }
      if (oc.hasAttribute("data-ptab")) { A.ptab = oc.getAttribute("data-ptab"); problemsPage($("#page")); return; }
      if (oc.hasAttribute("data-pclose")) { closeProblem(oc.getAttribute("data-pclose"), oc.getAttribute("data-ptitle") || ""); return; }
      if (oc.hasAttribute("data-popen")) { apost("/api/admin/problems/state", { id: oc.getAttribute("data-popen"), state: "open" }).then(function () { D.toast("Opened again"); reload(); }).catch(function (e2) { D.toast(e2.message); }); return; }
    }
    var rq = e.target.closest && e.target.closest("[data-rq],[data-rqlink],[data-pwchange],[data-signout-me],[data-signout-mine]");
    if (rq && !rq.closest(".panel")) { handleMine(rq); return; }
    var t = e.target.closest && e.target.closest("[data-sa-open],[data-approve],[data-sa-tab],[data-mode],[data-savephone],[data-mdel],[data-2fa-on],[data-2fa-off],[data-signout-all],[data-addmember],[data-member],[data-owner-email]");
    if (!t || t.closest(".panel")) return;
    if (t.hasAttribute("data-addmember")) {
      if (t.hasAttribute("data-notready")) { D.toast("First turn on your 2-step sign-in and set your owner email in Settings."); return; }
      addMember(); return;
    }
    if (t.hasAttribute("data-member")) { openMember(t.getAttribute("data-member")); return; }
    if (t.hasAttribute("data-owner-email")) { ownerEmailForm(); return; }
    if (t.hasAttribute("data-2fa-on")) { twoStepSetup(); return; }
    if (t.hasAttribute("data-2fa-off")) { twoStepOff(); return; }
    if (t.hasAttribute("data-signout-all")) {
      (H.confirmDlg ? H.confirmDlg("Sign out everywhere?", "Every admin session ends, including this one. You\u2019ll need to sign in again.", "Sign out all") : Promise.resolve(true)).then(function (ok) {
        if (ok) D.post("/api/admin/signout-all", {}).then(function () { location.href = "/admin/login"; });
      });
      return;
    }
    if (t.hasAttribute("data-approve")) { e.stopPropagation(); decide(t.getAttribute("data-approve")); return; }
    if (t.hasAttribute("data-sa-open")) { openSeller(t.getAttribute("data-sa-open")); return; }
    if (t.hasAttribute("data-sa-tab")) { A.tab = t.getAttribute("data-sa-tab"); $$("#satabs button").forEach(function (b) { b.classList.toggle("on", b === t); }); if (t.scrollIntoView) t.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" }); drawSellers(); return; }
    if (t.hasAttribute("data-mode")) {
      var mode = t.getAttribute("data-mode");
      if (mode === A.settings.approvalMode) return;
      confirmIt(mode === "auto" ? "Switch to automatic approval?" : "Switch to manual approval?", (mode === "auto" ? "Sellers who finish setup go live straight away, without anyone checking." : "Every seller waits for one of you to approve them.") + (OWNER ? "" : " This goes to the founder to approve."), OWNER ? "Switch" : "Send request", "check").then(function (ok) {
        if (!ok) return;
        apost("/api/admin/settings", { approvalMode: mode }).then(function (r) {
          if (r.requested) { D.toast("Sent to the founder to approve."); reload(); return; }
          A.settings = r.settings; D.render(); D.toast(mode === "auto" ? "Automatic approval is on" : "Manual approval is on");
        }).catch(function (e) { D.toast(e.message); });
      });
      return;
    }
    if (t.hasAttribute("data-savephone")) {
      apost("/api/admin/settings", { alertPhone: $("#saphone").value }).then(function (r) {
        if (r.requested) { D.toast("Sent to the founder to approve."); reload(); return; }
        A.settings = r.settings; D.toast("Alert number saved");
      }).catch(function (e) { D.toast(e.message); });
      return;
    }
    if (t.hasAttribute("data-mdel")) {
      post("/api/admin/login-media/delete", { id: t.getAttribute("data-mdel") }).then(function (r) { A.media.media = r.media || []; settings($("#page")); D.toast("Photo removed"); }).catch(function () { D.toast("Couldn’t remove it."); });
    }
  });

  // R72: keep the console in sync without reloading. Every 15 seconds (and when
  // you come back to the tab) it fetches fresh data and redraws if anything
  // changed, unless you're typing or a sheet is open.
  function sig() {
    return JSON.stringify([(A.list || []).map(function (s) { return [s.sellerId, s.status, s.approval, s.setup && s.setup.done, s.reviewRequestedAt, s.replies30, s.whatsapp, s.note]; }),
      A.settings && A.settings.approvalMode, A.sec && A.sec.log && A.sec.log.length && A.sec.log[0].at, A.team && (A.team.members || []).map(function (m) { return m.id + m.status + m.role; }).join(","), (A.reqs || []).map(function (r) { return r.id + r.status; }).join(","), A.me && [A.me.name, A.me.photo && A.me.photo.length], A.ord && A.ord.orders.map(function (o) { return o.ref + o.stage + o.stuck + (o.handled ? 1 : 0); }).join(","), A.prob && A.prob.problems.map(function (p) { return p.id + p.state; }).join(",")]);
  }
  function busyUi() {
    var a = document.activeElement;
    return (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) || document.querySelector(".panel.in,.dialog.in,.overlay");
  }
  function liveSync() {
    if (!D.B.console || document.hidden || A.busy || !A.at) return;
    A.busy = true; var before = sig();
    load().then(function () { A.busy = false; if (sig() !== before && !busyUi()) (D.renderQuiet || D.render)(); }, function () { A.busy = false; });
  }
  setInterval(liveSync, 15000);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) liveSync(); });
  window.addEventListener("focus", liveSync);

  window.StaflyAdmin = {
    load: load, side: side, top: top, tabbar: tabbar,
    render: function (r, el) {
      document.body.setAttribute("data-route", "admin-" + r); // keeps the seller-only phone layout rules off the console
      document.body.classList.add("is-console");
      // Data older than 15 seconds is refreshed in the background, so what
      // other admins changed shows up without a full reload.
      if (A.at && Date.now() - A.at > 15000 && !A.busy) { A.busy = true; var b4 = sig(); load().then(function () { A.busy = false; if (D.route() === r && sig() !== b4 && !busyUi()) (D.renderQuiet || D.render)(); }, function () { A.busy = false; }); }
      var pages = { overview: overview, approvals: approvals, sellers: function (x) { var id = D.param(); if (id) sellerPage(x, id); else sellers(x); } };
      pages.asettings = settings; if (LEAD) pages.team = team;
      pages.aorders = function (x) { var ref = D.param(); if (ref) orderPage(x, ref); else ordersPage(x); };
      pages.problems = problemsPage;
      (pages[r] || overview)(el);
    }
  };
})();
