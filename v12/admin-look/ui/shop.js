/* Stafly.AI dashboard · Your shop (#shop)
   N_SHOPPAGE: your shop's front page is Stafly Search. This page shows that page
   exactly as buyers see it (the real Search page, in a phone) and holds only what is
   about the shop itself: on or off, opening hours, and how buyers reach you. Name,
   photos, place, delivery fee and menu are linked to where they are already edited.
   Read with GET /api/shop/search. Saved with POST /api/shop/settings and /api/shop/hours. */
(function () {
  "use strict";
  var D = window.SD, S = D.S, ic = D.ic, esc = D.esc, $ = D.$, $$ = D.$$;
  var PG = window.StaflyPages, H = PG._h;
  // where Stafly Search lives; the preview loads the real page in "embed" mode
  var SEARCH = "https://kp-studio01.github.io/stafly-search-preview/v12/next/";
  var SEARCH_ORIGIN = "https://kp-studio01.github.io";
  // campus places (same list as the Search map)
  var AREAS = [["moremi", "Moremi Hall"], ["awo", "Awolowo Hall"], ["fajuyi", "Fajuyi Hall"], ["angola", "Angola Hall"], ["mozambique", "Mozambique Hall"], ["etf", "ETF Hall"], ["alumni", "Alumni Hall"], ["pg", "Postgraduate Hall"], ["sub", "SUB"], ["buka", "New Buka"], ["health", "Health Centre"], ["oduduwa", "Oduduwa Hall"], ["senate", "Senate building"], ["library", "Library"], ["staff", "Staff School"], ["gate", "Main gate"]];
  var DAYS = [[1, "Mon"], [2, "Tue"], [3, "Wed"], [4, "Thu"], [5, "Fri"], [6, "Sat"], [0, "Sun"]];
  var X = { data: null, f: null, saved: "", ready: false, orders: null };

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function hhmm(min) { min = Number(min) || 0; return String(Math.floor(min / 60)).padStart(2, "0") + ":" + String(min % 60).padStart(2, "0"); }
  function toMin(t) { var m = /^(\d{1,2}):(\d{2})$/.exec(String(t || "")); return m ? Number(m[1]) * 60 + Number(m[2]) : null; }
  function clock(min) { var h = Math.floor(min / 60) % 24, m = min % 60; return (h % 12 || 12) + (m ? ":" + String(m).padStart(2, "0") : "") + (h < 12 ? "am" : "pm"); }
  function abs(u) { return u && u.charAt(0) === "/" ? location.origin + u : u || ""; }
  function shareUrl() { return SEARCH.replace(/next\/$/, "") + "?shop=" + encodeURIComponent((X.data && X.data.settings.slug) || ""); }

  // the form, in one flat object, so "unsaved changes" is a simple compare
  function formOf(d) {
    var p = d.profile || {}, s = d.settings || {}, h = d.hours;
    return {
      name: p.businessName || "", headline: s.headline || "", about: s.about || "", location: p.location || "",
      fee: d.feed && d.feed.defaultFee ? String(d.feed.defaultFee) : "",
      hoursOn: !!h, open: hhmm(h ? h.open : 480), close: hhmm(h ? h.close : 1260), days: h ? h.days.slice().sort() : [1, 2, 3, 4, 5, 6],
      reach: s.reach || "both", whatsapp: localNum(s.whatsapp),
      area: s.area || "", spot: s.spot || "", pin: s.pin || "",
      dOn: typeof s.campusFee === "number", cfee: typeof s.campusFee === "number" ? String(s.campusFee) : "", pickup: !!s.pickup,
    };
  }
  function localNum(w) { w = String(w || "").replace(/\D/g, ""); if (/^234[789]\d{9}$/.test(w)) w = "0" + w.slice(3); return /^0\d{10}$/.test(w) ? w.slice(0, 4) + " " + w.slice(4, 7) + " " + w.slice(7) : w; }
  function dirty() { return X.f && JSON.stringify(X.f) !== X.saved; }

  function load() {
    return D.api("/api/shop/search").then(function (d) {
      X.data = d; X.f = formOf(d); X.saved = JSON.stringify(X.f);
      if (S.shopOn !== !!d.settings.enabled) { S.shopOn = !!d.settings.enabled; D.drawSide(); }
      return d;
    });
  }
  function loadOrders() {
    return D.api("/api/web-orders").then(function (r) {
      X.orders = ((r && r.orders) || []).filter(function (o) { return o.status === "paid"; }).length;
    }).catch(function () { X.orders = null; });
  }

  // ------------------------------------------------------------------ page
  // Only what belongs to the shop is set here. Everything buyers also see that is
  // edited elsewhere (name, logo, place, delivery fee, menu) is listed with a link.
  PG.shop = function (el) {
    if (!X.data) {
      el.innerHTML = '<div class="page-h rise"><div><div class="eyebrow">Channels</div><h1>Your shop</h1><p>Loading…</p></div></div>' +
        '<div class="card" style="height:420px;padding:22px"><div class="sk" style="height:100%"></div></div>';
      Promise.all([load(), loadOrders()]).then(function () { if (D.route() === "shop") PG.shop(el); }).catch(function () {
        el.innerHTML = '<div class="card empty"><div class="ic">' + ic("alert") + "</div><h4>Couldn’t load your shop</h4><p>Check your connection and refresh the page.</p></div>";
      });
      return;
    }
    var d = X.data, on = !!d.settings.enabled;
    el.innerHTML =
      '<div class="page-h rise"><div><div class="eyebrow">Channels</div><h1>Your shop</h1>' +
        "<p>Your page on Stafly Search, where students find you and order.</p></div>" +
        '<div class="r"><button type="button" class="btn btn-ghost" data-shop-share>' + ic("link") + "<span>Share</span></button>" + onoff(on) + "</div></div>" +
      '<div class="sh-status rise" style="--i:1">' + onoff(on, true) + '<span class="sh-url">' + (on ? "Showing on Stafly Search" : "Hidden from Stafly Search") + "</span>" +
        '<button type="button" class="icon-btn" data-shop-share aria-label="Share my shop" title="Share my shop">' + ic("link") + "</button>" +
        '<button type="button" class="sh-pvrow" data-shop-pv>' + ic("eye") + "<span>See what buyers see</span>" + ic("chevR") + "</button></div>" +
      '<div class="rs-grid wc-grid sh2 rise" style="--i:2"><div class="rs-form">' +
        hoursCard() + spotCard() + getCard() + reachCard() + profileCard() +
        '<div class="wc-save" id="shsave" aria-live="polite"><span>You have unsaved changes</span><button type="button" class="btn btn-ghost btn-sm" data-shop-discard>Discard</button><button type="button" class="btn btn-primary btn-sm" data-shop-save>Save</button></div>' +
      '</div><div class="rs-prev wc-prev"><div class="rs-pl">What buyers see</div>' +
        '<div class="sp-frame"><div class="sp-phone"><div class="sp-notch"></div><iframe class="sp-if" id="shpv" title="Your shop on Stafly Search" sandbox="allow-scripts allow-same-origin" src="' + esc(SEARCH + "?embed=dash") + '"></iframe></div></div>' +
        '<button type="button" class="btn btn-ghost sh-pvx" data-shop-pvx>' + ic("chevL") + "Back</button></div></div>";
    bind(el);
    saveBar();
    X.ready = false;
  };

  function onoff(on, small) {
    return '<button type="button" class="wc-onoff' + (on ? " on" : "") + '" data-shop-enable role="switch" aria-checked="' + on + '"><span class="switch' + (on ? " on" : "") + '"><i></i></span><span>' + (on ? "Live" : small ? "Off" : "Hidden") + "</span></button>";
  }
  function head(t, sub) { return '<div class="sh-h"><h3>' + t + "</h3>" + (sub ? "<p>" + sub + "</p>" : "") + "</div>"; }

  function hoursCard() {
    var f = X.f;
    return '<section class="card sh-card">' + head("Opening hours", "Buyers see if you are open right now.") +
      '<div class="sh-days" role="group" aria-label="Open on">' + DAYS.map(function (x) {
        var onD = f.days.indexOf(x[0]) > -1;
        return '<button type="button" class="sh-day' + (onD ? " on" : "") + '" data-day="' + x[0] + '" aria-pressed="' + onD + '">' + x[1] + "</button>";
      }).join("") + "</div>" +
      '<div class="sh-time"><label><small>Opens</small><input class="input num" type="time" data-f="open" value="' + esc(f.open) + '"></label>' +
      '<span class="sh-to">to</span><label><small>Closes</small><input class="input num" type="time" data-f="close" value="' + esc(f.close) + '"></label></div>' +
      '<p class="sh-note" id="shhrs">' + hoursLine() + "</p></section>";
  }
  function hoursLine() {
    var f = X.f, o = toMin(f.open), c = toMin(f.close);
    if (!f.days.length) return '<span class="bad">Pick at least one day.</span>';
    if (o == null || c == null || c <= o) return '<span class="bad">Closing time must be after opening time.</span>';
    var names = DAYS.filter(function (x) { return f.days.indexOf(x[0]) > -1; }).map(function (x) { return x[1]; });
    var k = f.days.slice().sort().join(), days = f.days.length === 7 ? "Every day" : k === "1,2,3,4,5" ? "Monday to Friday" : k === "1,2,3,4,5,6" ? "Monday to Saturday" : names.join(", ");
    return days + ", " + clock(o) + " to " + clock(c) + ".";
  }

  // N_SPOT: where buyers find you. The pin gives Search the map spot and directions.
  function spotCard() {
    var f = X.f;
    return '<section class="card sh-card">' + head("Where buyers find you", "Shows your shop on the map with directions.") +
      '<div class="sh-pin' + (f.pin ? " on" : "") + '"><span class="sh-pi">' + ic("pin") + '</span><span class="sh-ot"><b>' + (f.pin ? "Pin set" : "No pin yet") + "</b><small>" + (f.pin ? "Buyers get directions to this spot." : "Stand at your shop and tap the button.") + "</small></span>" +
        '<button type="button" class="btn btn-ghost btn-sm" data-shop-loc>' + (f.pin ? "Update" : "Use my location") + "</button>" + (f.pin ? '<button type="button" class="icon-btn" data-shop-unpin aria-label="Remove pin" title="Remove pin">' + ic("x") + "</button>" : "") + "</div>" +
      '<label class="field"><span>Nearest place</span><select class="sel" data-f="area"><option value="">Choose</option>' + AREAS.map(function (a) { return '<option value="' + a[0] + '"' + (f.area === a[0] ? " selected" : "") + ">" + a[1] + "</option>"; }).join("") + "</select></label>" +
      '<label class="field"><span>Exact spot</span><input class="input" data-f="spot" maxlength="80" placeholder="e.g. Block C, ground floor" value="' + esc(f.spot) + '"></label>' +
      "</section>";
  }

  // N_CAMPUS: how buyers get their order on campus
  function getCard() {
    var f = X.f;
    function sw(k, on, t, sub) { return '<button type="button" class="sh-tg" data-tg="' + k + '" role="switch" aria-checked="' + on + '"><span class="sh-ot"><b>' + t + "</b><small>" + sub + '</small></span><span class="switch' + (on ? " on" : "") + '"><i></i></span></button>'; }
    return '<section class="card sh-card">' + head("Delivery and pick up") +
      sw("dOn", f.dOn, "Deliver on campus", "You or your rider bring it.") +
      '<label class="field sh-fee' + (f.dOn ? "" : " off") + '"><span>Delivery fee</span><div class="affix"><b>' + (D.curSym ? D.curSym() : "\u20a6") + '</b><input class="input num" data-f="cfee" inputmode="numeric" placeholder="0 for free" value="' + esc(f.cfee) + '"' + (f.dOn ? "" : " disabled") + "></div></label>" +
      sw("pickup", f.pickup, "Pick up", "Buyers collect from you.") +
      (!f.dOn && !f.pickup ? '<p class="sh-note">Turn on at least one so buyers know how to get their order.</p>' : "") +
      "</section>";
  }

  function reachCard() {
    var f = X.f, chatOff = X.data.chatOn === false;
    function opt(k, t, sub) { return '<button type="button" class="sh-opt' + (f.reach === k ? " on" : "") + '" data-reach="' + k + '" role="radio" aria-checked="' + (f.reach === k) + '"><span class="sh-rad"></span><span class="sh-ot"><b>' + t + "</b><small>" + sub + "</small></span></button>"; }
    return '<section class="card sh-card">' + head("How buyers reach you") +
      '<div class="sh-opts" role="radiogroup">' +
        opt("both", "Chat here and WhatsApp", "Buyers choose.") +
        opt("stafly", "Chat here only", "Your number stays private.") +
        opt("whatsapp", "WhatsApp only", "Chats go to your WhatsApp.") +
      "</div>" +
      '<label class="field sh-wa' + (f.reach === "stafly" ? " off" : "") + '"><span>WhatsApp number</span><input class="input num" data-f="whatsapp" inputmode="tel" placeholder="0803 123 4567" value="' + esc(f.whatsapp) + '"' + (f.reach === "stafly" ? " disabled" : "") + "></label>" +
      (chatOff && f.reach !== "whatsapp" ? '<p class="sh-note">Chat here is off in Website chat, so buyers only see WhatsApp for now.</p>' : "") +
      "</section>";
  }

  function profileCard() {
    var p = X.data.profile || {}, fd = X.data.feed || {}, items = fd.items || [], noPic = items.filter(function (i) { return !i.img; }).length;
    var bk = D.isBookable && D.isBookable();
    function row(label, val, href) { return '<a class="sh-row" href="' + href + '"><span>' + label + "</span><b>" + val + "</b>" + ic("chevR") + "</a>"; }
    return '<section class="card sh-card">' + head("From your account", "Buyers see these too. Tap one to change it.") +
      '<div class="sh-rows">' +
        row("Name and logo", esc(p.businessName || "Not set"), "#settings/business") +
        row("Description", p.tagline || p.about ? esc(p.tagline || p.about) : "<em>Not set</em>", "#settings/business") +
        row(bk ? "Services" : "Menu", items.length + (items.length === 1 ? " item" : " items") + (noPic ? ", " + noPic + " without a photo" : ""), bk ? "#services" : "#products") +
      "</div></section>";
  }

  // ------------------------------------------------------------------ preview
  // The Search page is told what to show: the saved shop with your unsaved
  // changes laid on top. It never sends anything back but "ready".
  function draft() {
    var f = X.f, fd = clone(X.data.feed || {}), o = toMin(f.open), c = toMin(f.close);
    fd.reach = f.reach;
    fd.campusFee = f.dOn ? Math.max(0, parseInt(String(f.cfee).replace(/\D/g, ""), 10) || 0) : null;
    fd.pickup = !!f.pickup;
    fd.area = f.area; fd.spot = f.spot; fd.pin = f.pin;
    if (f.reach !== "stafly") fd.whatsapp = String(f.whatsapp || "").replace(/\D/g, "") || fd.whatsapp; else fd.whatsapp = "";
    fd.hours = f.days.length && o != null && c != null && c > o ? { openMin: o, closeMin: c, days: f.days.slice() } : fd.hours;
    fd.avatar = abs(fd.avatar); fd.cover = abs(fd.cover);
    return fd;
  }
  var pvT;
  function send() {
    var fr = $("#shpv");
    if (!fr || !X.ready || !fr.contentWindow) return;
    try { fr.contentWindow.postMessage({ type: "stafly-shop", feed: draft(), theme: document.documentElement.getAttribute("data-theme") || "light" }, SEARCH_ORIGIN); } catch (e) {}
  }
  function sendSoon() { clearTimeout(pvT); pvT = setTimeout(send, 250); }
  window.addEventListener("message", function (e) {
    if (e.origin !== SEARCH_ORIGIN || !e.data || e.data.type !== "stafly-preview-ready") return;
    X.ready = true; send();
    var fr = $("#shpv"); if (fr) fr.style.opacity = "1";
  });

  // ------------------------------------------------------------------ binding
  function saveBar() { var b = $("#shsave"); if (b) b.classList.toggle("show", dirty()); }
  function changed() { saveBar(); sendSoon(); }

  function bind(el) {
    $$("[data-f]", el).forEach(function (inp) {
      var k = inp.getAttribute("data-f");
      inp.addEventListener("input", function () {
        var v = inp.value;
        X.f[k] = v;
        if (k === "open" || k === "close") { var hl = $("#shhrs"); if (hl) hl.innerHTML = hoursLine(); X.f.hoursOn = true; }
        changed();
      });
    });
    $$("[data-day]", el).forEach(function (b) {
      b.onclick = function () {
        var n = Number(b.getAttribute("data-day")), i = X.f.days.indexOf(n);
        if (i > -1) X.f.days.splice(i, 1); else X.f.days.push(n);
        X.f.days.sort(); X.f.hoursOn = true;
        b.classList.toggle("on", i < 0); b.setAttribute("aria-pressed", String(i < 0));
        var hl = $("#shhrs"); if (hl) hl.innerHTML = hoursLine();
        changed();
      };
    });
    $$("select[data-f]", el).forEach(function (sel) { sel.addEventListener("change", function () { X.f[sel.getAttribute("data-f")] = sel.value; changed(); }); });
    var lb = $("[data-shop-loc]", el); if (lb) lb.onclick = function () {
      if (!navigator.geolocation) { D.toast("This browser can't share your location."); return; }
      H.busy(lb, true, "Finding you…");
      navigator.geolocation.getCurrentPosition(function (pos) {
        H.busy(lb, false);
        X.f.pin = pos.coords.latitude.toFixed(6) + "," + pos.coords.longitude.toFixed(6);
        var pg = $("#page"), keep = pg ? pg.scrollTop : 0, wy = window.scrollY; PG.shop(pg); if (pg) pg.scrollTop = keep; window.scrollTo(0, wy);
        changed(); D.toast("Pin set. Tap Save.");
      }, function () { H.busy(lb, false); D.toast("Couldn't get your location. Allow location and try again."); }, { enableHighAccuracy: true, timeout: 15000 });
    };
    var ub = $("[data-shop-unpin]", el); if (ub) ub.onclick = function () {
      X.f.pin = ""; var pg = $("#page"), keep = pg ? pg.scrollTop : 0, wy = window.scrollY; PG.shop(pg); if (pg) pg.scrollTop = keep; window.scrollTo(0, wy); changed();
    };
    $$("[data-tg]", el).forEach(function (b) {
      b.onclick = function () {
        var k = b.getAttribute("data-tg"); X.f[k] = !X.f[k];
        var pg = $("#page"), keep = pg ? pg.scrollTop : 0, wy = window.scrollY; PG.shop(pg); if (pg) pg.scrollTop = keep; window.scrollTo(0, wy);
        changed();
      };
    });
    $$("[data-reach]", el).forEach(function (b) {
      b.onclick = function () {
        X.f.reach = b.getAttribute("data-reach");
        $$("[data-reach]", el).forEach(function (x) { x.classList.toggle("on", x === b); });
        var w = $(".sh-wa", el), wi = $('[data-f="whatsapp"]', el);
        if (w) w.classList.toggle("off", X.f.reach === "stafly"); if (wi) wi.disabled = X.f.reach === "stafly";
        changed();
      };
    });
    $$("[data-shop-share]", el).forEach(function (b) { b.onclick = share; });
    $$("[data-shop-enable]", el).forEach(function (b) { b.onclick = function () { toggleEnable(b); }; });
    var sv = $("[data-shop-save]", el); if (sv) sv.onclick = function () { save(sv); };
    var di = $("[data-shop-discard]", el); if (di) di.onclick = function () { X.f = JSON.parse(X.saved); PG.shop($("#page")); };
    $$("[data-shop-pv]", el).forEach(function (pv) { pv.onclick = function () { document.body.classList.add("sh-pvopen"); send(); }; });
    var pvx = $("[data-shop-pvx]", el); if (pvx) pvx.onclick = function () { document.body.classList.remove("sh-pvopen"); };
    document.body.classList.remove("sh-pvopen");
    if (D.onLeave) { D.onLeave(function () { document.body.classList.remove("sh-pvopen"); }); }
    var fr = $("#shpv", el); if (fr) fr.addEventListener("load", function () { setTimeout(function () { if (!X.ready) { X.ready = true; send(); fr.style.opacity = "1"; } }, 1500); });
  }

  function save(btn) {
    var f = X.f, was = JSON.parse(X.saved), jobs = [];
    var o = toMin(f.open), c = toMin(f.close);
    if (f.hoursOn && (!f.days.length || o == null || c == null || c <= o)) { D.toast("Check your opening hours first."); return; }
    if (f.reach !== was.reach || f.whatsapp !== was.whatsapp)
      jobs.push(function () { return D.post("/api/shop/settings", { reach: f.reach, whatsapp: f.whatsapp }); });
    var cf = f.dOn ? Math.max(0, parseInt(String(f.cfee).replace(/\D/g, ""), 10) || 0) : null;
    if (f.area !== was.area || f.spot !== was.spot || f.pin !== was.pin)
      jobs.push(function () { return D.post("/api/shop/settings", { area: f.area, spot: f.spot, pin: f.pin }); });
    if (f.dOn !== was.dOn || f.cfee !== was.cfee || f.pickup !== was.pickup)
      jobs.push(function () { return D.post("/api/shop/settings", { campusFee: cf, pickup: f.pickup }); });
    if (f.hoursOn && (f.open !== was.open || f.close !== was.close || f.days.join() !== was.days.join() || !was.hoursOn))
      jobs.push(function () { return D.post("/api/shop/hours", { open: f.open, close: f.close, days: f.days }); });
    H.busy(btn, true, "Saving…");
    jobs.reduce(function (p, j) { return p.then(j); }, Promise.resolve()).then(function () { return load(); }).then(function () {
      H.busy(btn, false);
      D.toast(X.data.settings.enabled ? "Saved. Buyers see it now" : "Saved");
      PG.shop($("#page"));
    }).catch(function (e) { H.busy(btn, false); D.toast(H.errMsg(e, "Couldn’t save")); });
  }

  function toggleEnable(btn) {
    var on = !X.data.settings.enabled;
    H.busy(btn, true, on ? "Switching on…" : "Hiding…");
    D.post("/api/shop/settings", { enabled: on }).then(function (r) {
      X.data.settings = (r && r.settings) || Object.assign({}, X.data.settings, { enabled: on });
      S.shopOn = !!X.data.settings.enabled; D.drawSide(); D.haptic && D.haptic();
      H.busy(btn, false);
      D.toast(on ? "Your shop is on Stafly Search" : "Your shop is hidden from Stafly Search");
      var keep = X.f; PG.shop($("#page")); X.f = keep;
    }).catch(function (e) { H.busy(btn, false); D.toast(H.errMsg(e, "That didn’t work")); });
  }

  function share() {
    var url = shareUrl(), name = (X.data.profile && X.data.profile.businessName) || "our shop";
    var text = "Order from " + name + " on Stafly Search: " + url;
    if (navigator.share) { navigator.share({ title: name, text: text, url: url }).catch(function () {}); return; }
    var w = document.createElement("div");
    w.className = "sh-share-pop";
    w.innerHTML = '<div class="card"><b>Share your shop</b><div class="wc-code"><code>' + esc(url) + '</code><button type="button" class="btn btn-soft btn-sm" data-cp>' + ic("copy") + "<span>Copy</span></button></div>" +
      '<div class="wc-links"><a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(text) + '">' + ic("whatsapp") + 'Send on WhatsApp</a><button type="button" class="btn btn-ghost btn-sm" data-x>Close</button></div></div>';
    document.body.appendChild(w);
    w.onclick = function (e) { if (e.target === w || e.target.closest("[data-x]")) w.remove(); };
    $("[data-cp]", w).onclick = function () {
      var b = this, ok = function () { b.classList.add("ok"); b.querySelector("span").textContent = "Copied"; };
      if (navigator.clipboard) navigator.clipboard.writeText(url).then(ok, function () {}); else ok();
    };
  }

  function boot() {
    if (!S.home) return setTimeout(boot, 400);
    load().catch(function () {});
  }
  boot();
  if (D.route() === "shop" && S.home) D.render();
  window.StaflyShop = { load: load, _X: X };
})();
