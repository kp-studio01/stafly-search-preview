/* Stafly.AI dashboard · Receipts (#receipts, #receipts/<no>, Settings > Receipts)
   Every paid order gets a numbered receipt. Paystack payments are receipted (and sent in the WhatsApp
   chat) automatically by the server; transfers, cash and POS are recorded here with "New receipt",
   which doubles as "Mark as paid". The customer's copy lives at /r/<token> (printable / PDF). */
(function () {
  "use strict";
  function AI() { return (window.SD && window.SD.aiName) ? window.SD.aiName() : "Amara"; }
  var D = window.SD, S = D.S, ic = D.ic, esc = D.esc, $ = D.$, $$ = D.$$;
  var PG = window.StaflyPages, H = PG._h;
  function NGNs() { return D.curSym(); } // R107_CURRENCY
  var METHODS = { paystack: "Paystack", flutterwave: "Flutterwave", transfer: "Bank transfer", cash: "Cash", pos: "POS", other: "Other" };
  var COLORS = ["#7551DC", "#BC4B2A", "#4F46E5", "#0D9488", "#2563EB", "#E11D48", "#D97706", "#17171C"];
  var R = { data: null, q: "", tab: "all", loading: null };

  // ------------------------------------------------------------ data
  function load(force) {
    if (R.data && !force) return Promise.resolve(R.data);
    if (R.loading) return R.loading;
    R.loading = D.api("/api/receipts").then(function (d) {
      d = d || {}; d.receipts = d.receipts || []; d.settings = Object.assign({ autoSend: true, prefix: "", footer: "", color: COLORS[0], showLocation: true, style: "classic" }, d.settings || {});
      if (d.colors && d.colors.length) COLORS = d.colors;
      R.data = d; R.loading = null; return d;
    }).catch(function (e) { R.loading = null; throw e; });
    return R.loading;
  }
  function list() { return (R.data && R.data.receipts) || []; }
  function stats() {
    var mk = new Date().toISOString().slice(0, 7), v = list().filter(function (r) { return r.status !== "void"; });
    var m = v.filter(function (r) { return String(r.paidAt).slice(0, 7) === mk; });
    return { count: v.length, total: sum(v), monthCount: m.length, monthTotal: sum(m), sent: v.filter(function (r) { return r.sent && r.sent.ok; }).length, auto: v.filter(function (r) { return r.source === "paystack"; }).length };
  }
  function sum(a) { return a.reduce(function (s, r) { return s + (Number(r.total) || 0); }, 0); }
  function connected() { var h = S.home || {}; return h.connection ? !!h.connection.connected : !!D.B.connected; }
  function prof() { return (S.home && S.home.profile) || {}; }
  function biz() { return prof().businessName || D.B.businessName || "Your business"; }
  function m(n, code) { return D.money(n, code); }
  function dstr(iso, withTime) {
    var d = new Date(iso || Date.now()), s = d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
    return withTime ? s + ", " + d.toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", hour12: true }).replace(" ", "").toLowerCase() : s;
  }
  function shortD(iso) { var d = new Date(iso); return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }); }
  function origin() { var o = location.origin; return o && o !== "null" && !/^file:/.test(o) ? o : "https://stafly.ai"; }
  function link(r) { return origin() + (r.path || "/r/" + r.token); }
  function who(r) { return (r.customer && r.customer.name) || (r.customer && r.customer.phone ? D.phoneFmt(r.customer.phone) : "Walk-in customer"); }
  function itemsLine(r) {
    var it = r.items || []; if (!it.length) return "";
    var first = (it[0].qty > 1 ? it[0].qty + " \u00D7 " : "") + it[0].name;
    return it.length > 1 ? first + " + " + (it.length - 1) + " more" : first;
  }
  function waText(r) {
    var st = (R.data && R.data.settings) || {}, L = ["\uD83E\uDDFE *Receipt " + r.id + "*", biz(), ""];
    (r.items || []).forEach(function (it) { L.push(it.qty + " \u00D7 " + it.name + " \u2014 " + m(it.qty * it.price, r.currency)); });
    if (r.delivery) L.push(r.delivery.label + " \u2014 " + m(r.delivery.fee, r.currency));
    L.push("*Total paid: " + m(r.total, r.currency) + "*", "Paid by " + (METHODS[r.method] || "Other") + " \u00B7 " + dstr(r.paidAt), "", "View or download your receipt: " + link(r));
    if (st.footer) L.push("", st.footer);
    return L.join("\n");
  }
  function waHref(r) { return "https://wa.me/" + ((r.customer && r.customer.phone) || "") + "?text=" + encodeURIComponent(waText(r)); }

  // ------------------------------------------------------------ the receipt itself (dashboard copy of the customer page)
  function card(r, st, opts) {
    st = st || (R.data && R.data.settings) || {}; opts = opts || {};
    var p = prof(), b = biz(), color = st.color || COLORS[0], voided = r.status === "void";
    var logo = p.avatarUrl ? '<img src="' + esc(p.avatarUrl) + '" alt="">' : esc(D.initials(b));
    var sub = st.showLocation !== false && p.location ? p.location : p.tagline || "";
    return '<div class="rc' + (opts.mini ? " mini" : "") + (voided ? " void" : "") + '" style="--rc:' + color + '">' +
      (voided ? '<span class="rc-stamp">VOID</span>' : "") +
      '<div class="rc-top"><div class="rc-biz"><span class="rc-lg">' + logo + "</span><div><b>" + esc(b) + "</b>" + (sub ? "<small>" + esc(sub) + "</small>" : "") + "</div></div>" +
        '<div class="rc-amt"><span>Amount paid</span><strong class="num">' + m(r.total, r.currency) + "</strong>" +
        (voided ? '<em class="rc-pill void">' + ic("ban") + "Cancelled</em>" : '<em class="rc-pill">' + ic("check") + "Paid</em>") + "</div></div>" +
      '<div class="rc-meta"><div><span>Receipt no.</span><b>' + esc(r.id) + "</b></div><div><span>Date</span><b>" + dstr(r.paidAt, true) + "</b></div>" +
        "<div><span>Billed to</span><b>" + esc(who(r)) + "</b></div><div><span>Paid by</span><b>" + (METHODS[r.method] || "Other") + "</b></div>" +
        (r.reference ? '<div class="w"><span>Reference</span><b>' + esc(r.reference) + "</b></div>" : "") + "</div>" +
      '<div class="rc-items">' + (r.items || []).map(function (it) {
        return '<div class="rc-it"><div><b>' + esc(it.name) + "</b><small>" + it.qty + " \u00D7 " + m(it.price, r.currency) + '</small></div><span class="num">' + m(it.qty * it.price, r.currency) + "</span></div>";
      }).join("") + (r.delivery ? '<div class="rc-it"><div><b>' + esc(r.delivery.label) + '</b></div><span class="num">' + m(r.delivery.fee, r.currency) + "</span></div>" : "") + "</div>" +
      '<div class="rc-sum"><div><span>Subtotal</span><span class="num">' + m(r.subtotal, r.currency) + "</span></div>" + (r.delivery ? '<div><span>Delivery</span><span class="num">' + m(r.delivery.fee, r.currency) + "</span></div>" : "") +
        '<div class="tot"><span>Total</span><span class="num">' + m(r.total, r.currency) + "</span></div></div>" +
      (r.note ? '<div class="rc-note">' + esc(r.note) + "</div>" : "") +
      (st.footer ? '<div class="rc-foot">' + esc(st.footer) + "</div>" : "") +
    "</div>";
  }

  // ------------------------------------------------------------ page
  function head(title, sub, right) { return '<div class="page-h rise"><div><h1>' + title + "</h1><p>" + sub + "</p></div>" + (right ? '<div class="r">' + right + "</div>" : "") + "</div>"; }
  function mini(c, icon, v, l, sub) { return D.kcell({ c: c, icon: icon, label: l, value: String(v), vs: sub || "", count: false }); }

  PG.receipts = function (el) {
    if (!R.data) {
      el.innerHTML = head("Orders", "Loading your receipts\u2026") + ordBar("receipts", "") + '<section class="card kstrip">' + [1, 2, 3, 4].map(function () { return '<div class="k"><div class="sk" style="height:14px;width:55%"></div><div class="sk" style="height:30px;width:60%;margin:18px 0 12px"></div></div>'; }).join("") + '</section><div class="card" style="height:380px;padding:22px"><div class="sk" style="height:100%"></div></div>';
      // R85: try twice quietly, and only ever draw on the Receipts page
      // (a slow failure used to land on whatever page you'd moved to).
      var again = function () { return new Promise(function (ok) { setTimeout(ok, 1200); }).then(function () { return load(true); }); };
      load().catch(again).then(function () { if (D.route() === "receipts") PG.receipts(el); }).catch(function () {
        if (D.route() !== "receipts") return;
        el.innerHTML = '<div class="card empty"><div class="ic">' + ic("alert") + "</div><h4>Couldn\u2019t load receipts</h4><p>Check your connection and try again.</p><button class=\"btn btn-ghost btn-sm\" type=\"button\" data-retry>Try again</button></div>";
        var b = el.querySelector("[data-retry]"); if (b) b.onclick = function () { PG.receipts(el); };
      });
      return;
    }
    if (!RV.data && !RV.loading) loadRv().then(function () { var sw = $(".ord-sw"); if (sw && D.route() === "receipts") sw.outerHTML = ordSw("receipts"); }).catch(function () {});
    var s = stats(), st = R.data.settings;
    el.innerHTML =
      head("Orders", "Every paid order gets a numbered receipt your customer can keep. Paystack payments are receipted automatically.") +
      ordBar("receipts", '<button type="button" class="btn btn-ghost" data-rcset-open>' + ic("sliders") + '<span class="hide-s">Receipt settings</span><span class="show-s">Settings</span></button><button class="btn btn-primary" type="button" data-rcpt-new>' + ic("plus") + "Record an order</button>") +
      '<section class="card kstrip rise" style="--i:1">' +
        mini("c-purple", "receipt", s.monthCount, "This month", m(s.monthTotal) + " receipted") +
        mini("c-green", "naira", D.moneyShort(s.total), "Total receipted", s.count + " receipt" + (s.count === 1 ? "" : "s")) +
        mini("c-blue", "whatsapp", s.sent, "Sent on WhatsApp", s.count ? Math.round((s.sent / s.count) * 100) + "% of receipts" : "none yet") +
        mini("c-amber", "sparkle", s.auto, "Made by " + AI() + "", st.autoSend ? "auto-send is on" : "auto-send is off") +
      "</section>" +
      (connected() ? "" : '<div class="alert rise" style="--i:2">' + ic("whatsapp") + "<div><b>WhatsApp isn\u2019t connected yet.</b> Receipts are still created and saved. Until your number is linked, send them from your own WhatsApp with one tap.</div></div>") +
      '<div class="card rise" style="--i:2"><div class="toolbar"><label class="search">' + ic("search") + '<input id="rcq" type="search" placeholder="Search name, number or item" value="' + esc(R.q) + '"></label>' +
        '<div class="tabs" id="rctabs"></div></div>' +
        '<div class="tbl-wrap" style="margin-top:0"><table class="tbl tbl-rc"><colgroup><col style="width:30%"><col style="width:27%"><col style="width:21%"><col style="width:13%"><col style="width:104px"></colgroup>' +
        '<thead><tr><th>Receipt</th><th>Items</th><th>Paid by</th><th style="text-align:right">Amount</th><th></th></tr></thead><tbody id="rcbody"></tbody></table></div></div>';
    $("#rcq").addEventListener("input", function (e) { R.q = e.target.value; draw(); });
    draw();
    woMount(el); // N_ORDERS
    // R100: a quiet redraw (fresh data after a reload) must not open the same receipt twice
    var want = D.param(); if (want && !document.querySelector(".panel.rv-panel")) { var r = find(want); if (r) setTimeout(function () { if (!document.querySelector(".panel.rv-panel")) view(r); }, 60); }
  };
  function find(id) { return list().find(function (r) { return r.id === id; }); }
  function draw() {
    var all = list(), labels = { all: "All", paystack: "Paystack", manual: "Recorded by you", void: "Void" };
    var sets = {
      all: all, paystack: all.filter(function (r) { return r.source === "paystack"; }),
      manual: all.filter(function (r) { return r.source !== "paystack" && r.status !== "void"; }), void: all.filter(function (r) { return r.status === "void"; })
    };
    var tabs = $("#rctabs"); if (!tabs) return;
    tabs.innerHTML = Object.keys(labels).filter(function (k) { return k !== "void" || sets.void.length; }).map(function (k) {
      return '<button type="button" data-rctab="' + k + '" class="' + (R.tab === k ? "on" : "") + '">' + labels[k] + "</button>";
    }).join("");
    var q = R.q.trim().toLowerCase();
    var rows = (sets[R.tab] || all).filter(function (r) {
      return !q || [r.id, who(r), r.customer && r.customer.phone, (r.items || []).map(function (i) { return i.name; }).join(" "), r.reference].join(" ").toLowerCase().indexOf(q) > -1;
    });
    $("#rcbody").innerHTML = rows.length ? rows.map(function (r, i) {
      var voided = r.status === "void", sent = r.sent && r.sent.ok;
      return '<tr data-rc="' + esc(r.id) + '" class="' + (voided ? "is-void" : "") + '" style="--i:' + Math.min(i, 12) + '">' +
        '<td class="c-who"><div class="who"><span class="rc-tic' + (r.source === "paystack" ? " auto" : "") + '">' + ic(r.source === "paystack" ? "bolt" : "receipt") + "</span><div><b>" + esc(who(r)) + "</b><small><span class=\"num\">" + esc(r.id) + "</span> \u00B7 " + shortD(r.paidAt) + "</small></div></div></td>" +
        '<td class="c-prev"><div class="prev">' + esc(itemsLine(r)) + "</div></td>" +
        '<td class="c-stat"><div class="rc-tags"><span class="tag ' + (r.method === "paystack" ? "purple" : "gray") + '">' + (METHODS[r.method] || "Other") + "</span>" +
          (voided ? '<span class="tag red">Void</span>' : r.refund ? '<span class="tag amber">' + (r.refunded ? "Refunded" : "Part refunded") + "</span>" : sent ? '<span class="tag green">' + ic("check") + "Sent</span>" : '<span class="tag amber">Not sent</span>') +
          (voided ? "" : r.review && r.review.state === "done" ? '<span class="tag gray rc-rate" title="Customer rated it ' + r.review.rating + ' out of 5">\u2605 ' + r.review.rating + "</span>" : r.deliveredAt ? '<span class="tag gray">Delivered</span>' : "") + "</div></td>" +
        '<td class="c-money"><span class="money num' + (voided ? " strike" : "") + '">' + m(r.total, r.currency) + "</span></td>" +
        '<td class="c-act"><div class="acts"><button type="button" title="View receipt" data-rcv>' + ic("eye") + "</button>" +
          (voided ? "" : connected() ? '<button type="button" title="Send on WhatsApp" data-rcsend>' + ic("whatsapp") + "</button>" : '<a title="Send from my WhatsApp" target="_blank" rel="noopener" href="' + esc(waHref(r)) + '" data-rcwa>' + ic("whatsapp") + "</a>") +
          '<button type="button" title="Copy link" data-rccopy>' + ic("link") + "</button></div></td></tr>";
    }).join("") : '<tr><td colspan="5"><div class="empty"><div class="ic">' + ic("receipt") + "</div><h4>" + (all.length ? "No receipts match" : "No receipts yet") + "</h4><p>" +
      (all.length ? "Try a different search or filter." : "When a customer pays through Paystack, " + AI() + " makes the receipt for you. For transfers and cash, press Record an order.") + "</p>" +
      (all.length ? "" : '<button class="btn btn-primary btn-sm" type="button" data-rcpt-new style="margin-top:6px">' + ic("plus") + "Record an order</button>") + "</div></td></tr>";
  }

  // ------------------------------------------------------------ viewer
  function view(r, note) {
    var voided = r.status === "void", has = r.customer && r.customer.phone, con = connected();
    var sentLine = voided ? '<div class="rv-st red">' + ic("ban") + "Voided " + (r.voidedAt ? D.ago(r.voidedAt) : "") + ". The customer\u2019s link shows it as cancelled.</div>"
      : r.sent && r.sent.ok ? '<div class="rv-st green">' + ic("check") + "Sent to " + esc(who(r)) + " on WhatsApp " + D.ago(r.sent.at) + "</div>"
      : r.sent ? '<div class="rv-st amber">' + ic("alert") + "WhatsApp didn\u2019t deliver it " + D.ago(r.sent.at) + (con ? ". The customer may not have messaged you in the last 24 hours." : " because your number isn\u2019t connected yet.") + " Send it from your own WhatsApp instead.</div>"
      : '<div class="rv-st">' + ic("receipt") + (has ? "Not sent yet." : "No WhatsApp number on this receipt. Copy the link to share it.") + "</div>";
    // R89: delivery + review
    var first = esc(who(r).split(" ")[0]), rv = r.review || {};
    var delLine = voided ? "" : rv.state === "done" ? '<div class="rv-st green">' + ic("star") + "<span>" + first + " rated it " + stars(rv.rating) + ' <a href="#reviews">See reviews</a></span></div>'
      : r.deliveredAt ? '<div class="rv-st">' + ic("truck") + "<span>Delivered " + D.ago(r.deliveredAt) + ". " + (rv.state === "asked" ? AI() + " asked " + first + " for a quick rating." : has ? AI() + " will ask " + first + " for a rating the next time they message." : "") + "</span></div>"
      : '<div class="rv-del"><div><b>Has it been delivered?</b><small>' + (has ? "Mark it and " + AI() + " asks " + first + " for a quick 1\u20135 rating. Good ones show on your shop page." : "Mark it delivered to keep your records tidy.") + '</small></div><button type="button" class="btn btn-soft btn-sm" data-rvdel>' + ic("truck") + "Mark delivered</button></div>";
    // R100: courier
    var sh = r.ship, shipLine = voided || (D.B.abroad && !sh) || r.deliveredAt && !sh ? "" : sh
      ? '<div class="rv-st">' + ic("truck") + "<span>" + esc(sh.courier) + " \u00B7 " + esc(String(sh.status || "booked").replace(/_/g, " ")) + (sh.tracking ? ' <a href="' + esc(sh.tracking) + '" target="_blank" rel="noopener">Track</a>' : "") + "</span></div>"
      : '<div class="rv-del cr-book"><div><b>Send it with a courier</b><small>Books a pickup through Shipbubble and sends ' + first + ' the tracking link.</small><input class="input" data-shaddr placeholder="Delivery address (leave empty to use the one they gave ' + AI() + ')"></div><button type="button" class="btn btn-soft btn-sm" data-rvship>' + ic("truck") + "Book courier</button></div>";
    // R113: refunds
    var rf = r.refund, left = Math.max(0, (Number(r.total) || 0) - (rf ? Number(rf.amount) || 0 : 0)), card = r.source === "paystack";
    var rfLine = voided || !rf ? "" : '<div class="rf-done">' + '<span class="rf-ic">' + ic("undo") + "</span><div><b>" + (left ? "Part refunded" : "Refunded") + '</b><small>' + m(rf.amount, r.currency) + (rf.via === "manual" ? " sent back by you" : " back to " + first + "\u2019s " + (rf.via === "flutterwave" ? "Flutterwave" : "Paystack") + " payment") + " \u00B7 " + D.ago(rf.at) + (rf.reason ? " \u00B7 " + esc(rf.reason) : "") + "</small></div>" +
      (rf.via !== "manual" && rf.status && !/done|completed|processed|success/.test(rf.status) ? '<span class="tag amber">Processing</span>' : '<span class="tag green">' + ic("check") + "Done</span>") + "</div>";
    var body = (note ? '<div class="rv-st amber">' + ic("alert") + note + "</div>" : "") + sentLine + rfLine + shipLine + delLine + '<div class="rv-card"><iframe class="rc-frame" title="Receipt" src="' + esc("receipt.html?embed=1#" + encodeURIComponent(JSON.stringify(r))) + '" loading="lazy"></iframe></div>' +
      '<div class="rv-info"><div><span>Made</span><b>' + (r.source === "paystack" ? "Automatically, when the Paystack payment landed" : "By you, from the dashboard") + "</b></div>" +
      (r.counted ? "<div><span>Analytics</span><b>Counted in your sales</b></div>" : "") + "</div>";
    var foot = (voided ? "" : '<button type="button" class="link-danger" data-rvvoid>' + ic("ban") + "Void</button>") + (voided || !left ? "" : '<button type="button" class="btn btn-ghost btn-sm rf-btn" data-rfopen>' + ic("undo") + "<span>Refund</span></button>") + '<span class="grow"></span>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-rvcopy title="Copy link">' + ic("link") + "<span>Copy link</span></button>" +
      '<a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="' + esc("receipt.html#" + encodeURIComponent(JSON.stringify(r))) + '" title="Download PDF">' + ic("download") + "<span>PDF</span></a>" +
      (voided || !has ? "" : con && !(r.sent && !r.sent.ok)
        ? '<button type="button" class="btn btn-primary btn-sm" data-rvsend>' + ic("whatsapp") + "<span>" + (r.sent && r.sent.ok ? "Send again" : "Send on WhatsApp") + "</span></button>"
        : '<a class="btn btn-primary btn-sm" target="_blank" rel="noopener" href="' + esc(waHref(r)) + '">' + ic("whatsapp") + "<span>Send from my WhatsApp</span></a>");
    var p = H.panel("Receipt " + esc(r.id), (voided ? "Void \u00B7 " : "Paid \u00B7 ") + dstr(r.paidAt) + " \u00B7 " + (METHODS[r.method] || "Other"), body, foot);
    p.classList.add("rv-panel"); D.onLeave(function () { p.close(); });
    var s = $("[data-rvsend]", p); if (s) s.onclick = function () { send(r, s).then(function (res) { if (res) { p.close(); setTimeout(function () { view(r); }, 380); } }); };
    $("[data-rvcopy]", p).onclick = function () { copy(link(r)); };
    var sb = $("[data-rvship]", p); if (sb) sb.onclick = function () {
      H.busy(sb, true, "Booking\u2026");
      D.post("/api/receipts/" + encodeURIComponent(r.id) + "/ship", { address: ($("[data-shaddr]", p) || {}).value || "" }).then(function (res) {
        if (res && res.receipt) Object.assign(r, res.receipt);
        refresh(); p.close(); setTimeout(function () { view(r); }, 380);
        D.toast("Courier booked" + (res.told ? ". Tracking link sent to the customer." : "."));
      }).catch(function (e) { H.busy(sb, false); D.toast(H.errMsg(e, "Couldn\u2019t book it. Try again.")); });
    };
    var ro = $("[data-rfopen]", p); if (ro) ro.onclick = function () { p.close(); setTimeout(function () { refundSheet(r); }, 280); };
    var dl = $("[data-rvdel]", p); if (dl) dl.onclick = function () {
      H.busy(dl, true, "Saving\u2026");
      D.post("/api/receipts/" + encodeURIComponent(r.id) + "/delivered", {}).then(function (res) {
        if (res && res.receipt) Object.assign(r, res.receipt);
        refresh(); p.close(); setTimeout(function () { view(r); }, 380);
        D.toast(res && res.review === "asked" ? "Marked delivered. " + AI() + " asked for a rating." : res && res.review === "waiting" ? "Marked delivered. " + AI() + " will ask for a rating next time they message." : "Marked delivered");
      }).catch(function (e) { H.busy(dl, false); D.toast(H.errMsg(e, "Couldn\u2019t save that. Try again.")); });
    };
    var v = $("[data-rvvoid]", p); if (v) v.onclick = function () {
      H.confirmDlg("Void receipt " + r.id + "?", "The customer\u2019s link will show it as cancelled. This doesn\u2019t refund any money or change your Analytics.", "Void receipt").then(function (ok) {
        if (!ok) return;
        D.post("/api/receipts/" + encodeURIComponent(r.id) + "/void", {}).then(function (res) {
          Object.assign(r, (res && res.receipt) || { status: "void", voidedAt: new Date().toISOString() });
          if (!res || !res.receipt) { r.status = "void"; r.voidedAt = new Date().toISOString(); }
          p.close(); refresh(); D.toast("Receipt " + r.id + " voided");
        }).catch(function (e) { D.toast(H.errMsg(e, "Couldn\u2019t void it. Try again.")); });
      });
    };
  }
  // R114: refund sheet. Amount (full / part), a reason, where the money goes,
  // and exactly what the customer will be told, before anything happens.
  function refundSheet(r) {
    var rf = r.refund, done = rf ? Number(rf.amount) || 0 : 0, total = Number(r.total) || 0, left = Math.max(0, total - done);
    var card = r.source === "paystack", first = esc(who(r).split(" ")[0]), has = r.customer && r.customer.phone;
    var reasons = ["Out of stock", "Customer cancelled", "Damaged item", "Wrong item sent", "Delivery failed"];
    var st = { full: true, amt: left, reason: "", manual: !card, tell: !!has };
    var body =
      '<div class="rfs-sum"><div><small>Order ' + esc(r.id) + " · " + esc(who(r)) + "</small><b>" + m(total, r.currency) + " paid</b>" + (done ? '<small class="rfs-done">' + m(done, r.currency) + " already refunded</small>" : "") + "</div>" +
        '<span class="rfs-items">' + esc((r.items || []).map(function (it) { return (it.qty > 1 ? it.qty + " × " : "") + it.name; }).join(", ")) + "</span></div>" +
      '<div class="rfs-sec"><h5>How much?</h5><div class="rfs-opts">' +
        '<button type="button" class="rfs-opt on" data-rfs-full="1"><b>' + (done ? "The rest" : "Full refund") + '</b><span>' + m(left, r.currency) + '</span><i class="pm-radio"></i></button>' +
        '<button type="button" class="rfs-opt" data-rfs-full="0"><b>Part of it</b><span>Choose an amount</span><i class="pm-radio"></i></button></div>' +
        '<div class="rfs-amt" hidden><div class="affix"><b>' + D.curSym() + '</b><input class="input num" data-rfs-amt inputmode="numeric" placeholder="0"></div><small>Up to ' + m(left, r.currency) + "</small></div></div>" +
      '<div class="rfs-sec"><h5>Why? <em>optional</em></h5><div class="rfs-chips">' + reasons.map(function (x) { return '<button type="button" class="chip" data-rfs-why="' + esc(x) + '">' + esc(x) + "</button>"; }).join("") + "</div>" +
        '<input class="input rfs-why" data-rfs-other maxlength="160" placeholder="Or type your own reason"></div>' +
      '<div class="rfs-sec"><h5>Where the money goes</h5>' +
        (card ? '<div class="rfs-opts col">' +
          '<button type="button" class="rfs-opt on" data-rfs-man="0">' + D.ph("creditCard") + '<span class="rfs-t"><b>Back to how ' + first + ' paid</b><small>' + (METHODS[r.method] || "Paystack") + " sends it back. Usually 5 to 10 working days to show.</small></span><i class=\"pm-radio\"></i></button>" +
          '<button type="button" class="rfs-opt" data-rfs-man="1">' + D.ph("transfer") + '<span class="rfs-t"><b>I sent it back myself</b><small>Just record it. Nothing is charged or moved.</small></span><i class="pm-radio"></i></button></div>'
        : '<div class="rfs-note">' + D.ph("transfer") + "<span>" + first + " paid by " + esc((METHODS[r.method] || "transfer").toLowerCase()) + ", so Stafly can’t pull it back. Send the money yourself, then record it here.</span></div>") + "</div>" +
      (has ? '<div class="rfs-sec"><label class="rfs-tell"><span><b>Tell ' + first + ' on WhatsApp</b><small>' + AI() + " sends this message</small></span>" + '<span class="switch on" data-rfs-tell role="switch" aria-checked="true"><i></i></span></label><div class="rfs-msg" id="rfsmsg"></div></div>' : "");
    var foot = '<button type="button" class="btn btn-ghost" data-rfs-cancel>Cancel</button><button type="button" class="btn btn-danger" data-rfs-go>' + ic("undo") + '<span id="rfsgo"></span></button>';
    var p = H.panel("Refund", esc(r.id) + " · " + esc(who(r)), body, foot);
    p.classList.add("rfs-panel"); D.onLeave(function () { p.close(); });
    function amt() { return st.full ? left : Number(String(($("[data-rfs-amt]", p) || {}).value || "").replace(/[^0-9]/g, "")) || 0; }
    function draw() {
      var a = amt(), why = st.reason;
      $("#rfsgo", p).textContent = (st.manual ? "Record refund of " : "Refund ") + (a ? m(a, r.currency) : "");
      var msg = $("#rfsmsg", p);
      if (msg) { msg.hidden = !st.tell; msg.innerHTML = '<div class="rfs-bubble">Hi ' + first + ", we’ve refunded " + (a ? m(a, r.currency) : "…") + " for order " + esc(r.id) + (why ? " (" + esc(why) + ")" : "") + "." + (st.manual ? " It’s been sent back to you." : " It goes back to the card or account you paid with, usually within 5 to 10 working days.") + " Sorry for any trouble.</div>"; }
      $("[data-rfs-go]", p).disabled = !a || a > left;
    }
    $$("[data-rfs-full]", p).forEach(function (b) { b.onclick = function () {
      st.full = b.dataset.rfsFull === "1"; $$("[data-rfs-full]", p).forEach(function (x) { x.classList.toggle("on", x === b); });
      $(".rfs-amt", p).hidden = st.full; if (!st.full) setTimeout(function () { $("[data-rfs-amt]", p).focus(); }, 30); draw();
    }; });
    var ai = $("[data-rfs-amt]", p); ai.addEventListener("input", function () { var v = ai.value.replace(/[^0-9]/g, ""); if (Number(v) > left) v = String(left); ai.value = v ? Number(v).toLocaleString("en-NG") : ""; draw(); });
    $$("[data-rfs-why]", p).forEach(function (b) { b.onclick = function () {
      var on = !b.classList.contains("on"); $$("[data-rfs-why]", p).forEach(function (x) { x.classList.remove("on"); });
      b.classList.toggle("on", on); st.reason = on ? b.dataset.rfsWhy : ""; $("[data-rfs-other]", p).value = ""; draw();
    }; });
    $("[data-rfs-other]", p).addEventListener("input", function (e) { $$("[data-rfs-why]", p).forEach(function (x) { x.classList.remove("on"); }); st.reason = e.target.value.trim(); draw(); });
    $$("[data-rfs-man]", p).forEach(function (b) { b.onclick = function () { st.manual = b.dataset.rfsMan === "1"; $$("[data-rfs-man]", p).forEach(function (x) { x.classList.toggle("on", x === b); }); draw(); }; });
    var tl = $("[data-rfs-tell]", p); if (tl) tl.onclick = function () { st.tell = !st.tell; tl.classList.toggle("on", st.tell); tl.setAttribute("aria-checked", st.tell); draw(); };
    $("[data-rfs-cancel]", p).onclick = function () { p.close(); setTimeout(function () { view(r); }, 280); };
    var go = $("[data-rfs-go]", p);
    go.onclick = function () {
      var a = amt(); if (!a || a > left) return;
      H.busy(go, true, st.manual ? "Saving…" : "Refunding…");
      D.post("/api/receipts/" + encodeURIComponent(r.id) + "/refund", { amount: a, reason: st.reason, manual: st.manual, notify: st.tell }).then(function (res) {
        if (res && res.receipt) Object.assign(r, res.receipt);
        p.close(); refresh(); setTimeout(function () { view(r); }, 300);
        D.toast("Refunded " + m(a, r.currency) + (res && res.told ? ". " + first + " has been told." : "."));
      }).catch(function (e) { H.busy(go, false); draw(); D.toast(H.errMsg(e, "Couldn’t refund. Try again.")); });
    };
    draw();
  }
  function send(r, btn) {
    H.busy(btn, true, "Sending\u2026");
    return D.post("/api/receipts/" + encodeURIComponent(r.id) + "/send", {}).then(function (res) {
      if (res && res.receipt) Object.assign(r, res.receipt);
      var ok = res && res.send ? res.send.ok : !!(res && res.ok);
      if (!(res && res.send)) r.sent = { at: new Date().toISOString(), ok: ok };
      refresh();
      if (ok) D.toast("Receipt sent to " + who(r).split(" ")[0]);
      else D.toast("WhatsApp didn\u2019t deliver it. Use \u201cSend from my WhatsApp\u201d instead.");
      return true;
    }).catch(function (e) { D.toast(H.errMsg(e, "Couldn\u2019t send. Try again.")); H.busy(btn, false); return false; });
  }
  function stars(n) { n = Math.max(0, Math.min(5, Math.round(n || 0))); return '<span class="rv-stars" aria-label="' + n + ' out of 5">' + "\u2605".repeat(n) + "<i>" + "\u2605".repeat(5 - n) + "</i></span>"; }
  // R91: receipt settings open right here, over the Orders page, instead of
  // jumping to the Settings page (and losing your place).
  function openSettings() {
    var p = H.panel("Receipt settings", "Auto-send, look, numbering and footer note", settingsSec(), '<span class="grow"></span><button type="button" class="btn btn-primary btn-sm" data-x2>Save and close</button>');
    p.classList.add("rs-panel"); D.onLeave(function () { p.close(); });
    // Done saves whatever was changed, then closes.
    var x2 = $("[data-x2]", p); if (x2) x2.onclick = function () { var sv = $("[data-rssave]", p); if (sv && !sv.disabled) sv.click(); setTimeout(function () { p.close(); refresh(); }, sv ? 450 : 0); };
    settingsBind(p);
  }
  document.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest("[data-rcset-open]"); if (b) { e.preventDefault(); openSettings(); } });
  function copy(t) {
    function ok() { D.toast("Receipt link copied"); }
    try { navigator.clipboard.writeText(t).then(ok, fb); } catch (e) { fb(); }
    function fb() { var a = document.createElement("textarea"); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand("copy"); ok(); } catch (e) { D.toast(t); } a.remove(); }
  }
  function refresh() { if (D.route() === "receipts") { var y = $("#rcbody"); if (y) { PG.receipts($("#page")); } } }

  // ------------------------------------------------------------ new receipt ("mark as paid")
  function catalogue() {
    if (D.isBookable()) { var o = (S.book && S.book.offerings) || {}; return Object.keys(o).map(function (k) { return { key: k, name: o[k].name, price: Number(o[k].price) || 0 }; }); }
    var p = (S.cat && S.cat.products) || {}; return Object.keys(p).map(function (k) { return { key: k, name: p[k].name, price: Number(p[k].price) || 0 }; });
  }
  function stateName(slug) { var n = ((S.cat && S.cat.nigeriaStates) || []).find(function (x) { return x.slug === slug; }); return n ? n.name : slug; }

  function newReceipt(pre) {
    pre = pre || {};
    var need = [];
    if (!R.data) need.push(load().catch(function () {}));
    if (D.isBookable() && !S.book) need.push(D.api("/api/bookable").then(function (b) { S.book = b; }).catch(function () {}));
    if (!D.isBookable() && !S.cat) need.push(D.api("/api/catalog").then(function (c) { S.cat = c; }).catch(function () {}));
    if (need.length) { Promise.all(need).then(function () { newReceipt(pre); }); return; }
    var cat = catalogue(), bk = D.isBookable();
    var F = { items: [cat[0] ? { key: cat[0].key, name: cat[0].name, qty: 1, price: cat[0].price } : { key: "", name: "", qty: 1, price: 0 }], method: "transfer", deliv: "", fee: 0,
      send: true, count: true, name: pre.name || "", phone: pre.phone ? D.phoneFmt(pre.phone) : "" };
    // website visitors only count once they've shared a number (their id isn't a phone)
    var recent = ((S.dash && S.dash.customers) || []).map(function (c) {
      if (String(c.phone || "").indexOf("web_") !== 0) return c;
      return c.contact_phone ? { phone: c.contact_phone, wa_name: c.wa_name === "Website visitor" ? "" : c.wa_name, last_contact: c.last_contact } : null;
    }).filter(Boolean).sort(function (a, b) { return Date.parse(b.last_contact || 0) - Date.parse(a.last_contact || 0); }).slice(0, 8);
    var ds = (S.cat && S.cat.deliveryStates) || {}, tz = new Date(), today = new Date(tz.getTime() - tz.getTimezoneOffset() * 60000).toISOString().slice(0, 10); // the seller's own day, not UTC
    var body =
      '<div class="rn-sec"><div class="rn-l">Customer</div>' +
        (recent.length ? '<div class="rn-chips" id="rnchips">' + recent.map(function (c) { var nm = c.wa_name || D.phoneFmt(c.phone); return '<button type="button" data-rnc="' + esc(c.phone) + '" data-nm="' + esc(c.wa_name || "") + '">' + D.avatar(nm, c.phone, 22) + "<span>" + esc(nm.split(" ")[0]) + "</span></button>"; }).join("") + "</div>" : "") +
        '<div class="form-grid"><label class="field"><span>Name</span><input class="input" id="rnname" maxlength="60" placeholder="e.g. Chioma Eze" value="' + esc(F.name) + '"></label>' +
        '<label class="field"><span>WhatsApp number</span><input class="input num" id="rnphone" inputmode="tel" maxlength="20" placeholder="0803 123 4567" value="' + esc(F.phone) + '"></label></div></div>' +
      '<div class="rn-sec"><div class="rn-l">' + (bk ? "Services" : "Items") + '</div><div id="rnitems"></div><button type="button" class="add-line" data-rnadd>' + ic("plus") + "Add " + (bk ? "a service" : "an item") + "</button></div>" +
      (bk ? "" : '<div class="rn-sec"><div class="rn-l">Delivery</div><div class="rn-row"><select class="sel" id="rndel"><option value="">No delivery (pickup)</option>' +
        Object.keys(ds).map(function (k) { return '<option value="' + esc(k) + '">' + esc(stateName(k)) + " \u2014 " + m(ds[k]) + "</option>"; }).join("") +
        (S.cat && S.cat.deliveryDefaultFee ? '<option value="__other">Other states \u2014 ' + m(S.cat.deliveryDefaultFee) + "</option>" : "") + '<option value="__custom">Custom amount</option></select>' +
        '<label class="rn-price"><span>' + NGNs() + '</span><input class="input num" id="rnfee" inputmode="numeric" value="0" disabled></label></div></div>') +
      '<div class="rn-sec"><div class="rn-l">Payment</div><div class="seg rn-seg" id="rnmethod">' + ["transfer", "cash", "pos", "other"].map(function (k) { return '<button type="button" data-v="' + k + '" class="' + (k === F.method ? "on" : "") + '">' + METHODS[k] + "</button>"; }).join("") + "</div>" +
        '<div class="form-grid"><label class="field"><span>Date paid</span><input class="input" type="date" id="rndate" max="' + today + '" value="' + today + '"></label>' +
        '<label class="field"><span>Reference <em class="faint">optional</em></span><input class="input" id="rnref" maxlength="80" placeholder="e.g. transfer narration"></label>' +
        '<label class="field full"><span>Note on the receipt <em class="faint">optional</em></span><input class="input" id="rnnote" maxlength="200" placeholder="e.g. Pickup arranged for Saturday"></label></div></div>' +
      '<div class="rn-sec rn-opts">' +
        '<div class="srow"><div class="srow-t"><b>Send to the customer on WhatsApp</b><small id="rnsendhint">' + (connected() ? "" + AI() + " sends it in their chat with a link to download." : "Your number isn\u2019t connected yet, so you\u2019ll send it from your own WhatsApp next.") + '</small></div><div class="srow-c"><button type="button" class="switch on" role="switch" aria-checked="true" data-rnsw="send"><i></i></button></div></div>' +
        '<div class="srow"><div class="srow-t"><b>Count this sale in Analytics</b><small>Adds it to revenue, orders and best sellers, like a Paystack order.</small></div><div class="srow-c"><button type="button" class="switch on" role="switch" aria-checked="true" data-rnsw="count"><i></i></button></div></div>' +
      "</div>" +
      '<div class="rn-total" id="rntotal"></div>';
    var foot = '<button type="button" class="btn btn-ghost" data-rncancel>Cancel</button><button type="button" class="btn btn-primary" data-rncreate>' + ic("receipt") + '<span id="rncl">Create receipt</span></button>';
    var p = H.panel("Record an order", "For transfers, cash or POS. Paystack payments get one automatically.", body, foot);
    p.classList.add("rn-panel"); D.onLeave(function () { p.close(); });

    function drawItems() {
      $("#rnitems", p).innerHTML = F.items.map(function (it, i) {
        var custom = !it.key;
        return '<div class="rn-item" data-i="' + i + '"><div class="rn-top"><select class="sel rn-prod" aria-label="Item">' + cat.map(function (c) { return '<option value="' + esc(c.key) + '"' + (c.key === it.key ? " selected" : "") + ">" + esc(c.name) + "</option>"; }).join("") +
          '<option value=""' + (custom ? " selected" : "") + ">Something else\u2026</option></select>" +
          (F.items.length > 1 ? '<button type="button" class="icon-btn rn-rm" aria-label="Remove">' + ic("trash") + "</button>" : "") + "</div>" +
          (custom ? '<input class="input rn-name" maxlength="80" placeholder="What did they buy?" value="' + esc(it.name) + '">' : "") +
          '<div class="rn-bot"><div class="rn-q"><button type="button" data-q="-1" aria-label="Less">\u2212</button><span class="num">' + it.qty + '</span><button type="button" data-q="1" aria-label="More">+</button></div>' +
          '<label class="rn-price"><span>' + NGNs() + '</span><input class="input num rn-pr" inputmode="numeric" value="' + (it.price || "") + '" placeholder="Price"></label>' +
          '<b class="rn-line num">' + m(it.qty * it.price) + "</b></div></div>";
      }).join("");
      totals();
    }
    function totals() {
      var sub = F.items.reduce(function (s, it) { return s + it.qty * (Number(it.price) || 0); }, 0), fee = Number(F.fee) || 0, t = sub + fee;
      $("#rntotal", p).innerHTML = '<div class="t"><span>Total paid<small class="num">' + (fee ? m(sub) + " + " + m(fee) + " delivery" : F.items.length + " item" + (F.items.length === 1 ? "" : "s")) + '</small></span><b class="num">' + m(t) + "</b></div>";
      $("#rncl", p).textContent = t ? "Create receipt \u00B7 " + m(t) : "Create receipt";
      $("[data-rncreate]", p).disabled = !t;
    }
    drawItems();
    var items = $("#rnitems", p);
    items.addEventListener("change", function (e) {
      var row = e.target.closest(".rn-item"); if (!row) return; var it = F.items[+row.dataset.i];
      if (e.target.classList.contains("rn-prod")) {
        var c = cat.find(function (x) { return x.key === e.target.value; });
        if (c) { it.key = c.key; it.name = c.name; it.price = c.price; } else { it.key = ""; it.name = ""; }
        drawItems(); if (!it.key) { var n = $(".rn-item[data-i=\"" + row.dataset.i + "\"] .rn-name", p); if (n) n.focus(); }
      }
    });
    items.addEventListener("input", function (e) {
      var row = e.target.closest(".rn-item"); if (!row) return; var it = F.items[+row.dataset.i];
      if (e.target.classList.contains("rn-pr")) { it.price = Math.max(0, parseInt(e.target.value.replace(/\D/g, ""), 10) || 0); row.querySelector(".rn-line").textContent = m(it.qty * it.price, r.currency); totals(); }
      if (e.target.classList.contains("rn-name")) it.name = e.target.value;
    });
    items.addEventListener("click", function (e) {
      var row = e.target.closest(".rn-item"); if (!row) return; var i = +row.dataset.i, it = F.items[i];
      var q = e.target.closest("[data-q]"); if (q) { it.qty = Math.max(1, Math.min(999, it.qty + +q.dataset.q)); row.querySelector(".rn-q span").textContent = it.qty; row.querySelector(".rn-line").textContent = m(it.qty * it.price, r.currency); totals(); D.haptic(); return; }
      if (e.target.closest(".rn-rm")) { F.items.splice(i, 1); drawItems(); }
    });
    $("[data-rnadd]", p).onclick = function () { var used = F.items.map(function (x) { return x.key; }), c = cat.find(function (x) { return used.indexOf(x.key) < 0; }); F.items.push(c ? { key: c.key, name: c.name, qty: 1, price: c.price } : { key: "", name: "", qty: 1, price: 0 }); drawItems(); };
    var del = $("#rndel", p), fee = $("#rnfee", p);
    if (del) {
      del.onchange = function () {
        var v = del.value; fee.disabled = v !== "__custom";
        F.deliv = v; F.fee = v === "" ? 0 : v === "__other" ? S.cat.deliveryDefaultFee : v === "__custom" ? (parseInt(fee.value, 10) || 0) : ds[v];
        fee.value = F.fee; if (v === "__custom") { fee.focus(); fee.select(); } totals();
      };
      fee.oninput = function () { F.fee = Math.max(0, parseInt(fee.value.replace(/\D/g, ""), 10) || 0); totals(); };
    }
    $$("#rnmethod button", p).forEach(function (b) { b.onclick = function () { F.method = b.dataset.v; $$("#rnmethod button", p).forEach(function (x) { x.classList.toggle("on", x === b); }); }; });
    $$("[data-rnsw]", p).forEach(function (b) { b.onclick = function () { var on = !b.classList.contains("on"); b.classList.toggle("on", on); b.setAttribute("aria-checked", on); F[b.dataset.rnsw] = on; }; });
    $$("[data-rnc]", p).forEach(function (b) {
      b.onclick = function () { $("#rnname", p).value = b.dataset.nm; $("#rnphone", p).value = D.phoneFmt(b.dataset.rnc); $$("[data-rnc]", p).forEach(function (x) { x.classList.toggle("on", x === b); }); };
      if (pre.phone && b.dataset.rnc === pre.phone) b.classList.add("on");
    });
    $("[data-rncancel]", p).onclick = function () { p.close(); };
    $("[data-rncreate]", p).onclick = function () {
      var btn = this, name = $("#rnname", p).value.trim(), phone = $("#rnphone", p).value.trim();
      var its = F.items.filter(function (it) { return (it.name || "").trim() && it.price > 0; });
      if (its.length !== F.items.length) { D.toast("Give every item a name and a price"); return; }
      if (F.send && !phone) { D.toast("Add their WhatsApp number, or switch off sending"); $("#rnphone", p).focus(); return; }
      var dlabel = F.deliv === "" ? "" : F.deliv === "__other" ? "Delivery (other states)" : F.deliv === "__custom" ? "Delivery" : "Delivery (" + stateName(F.deliv) + ")";
      var payload = { customerName: name, phone: phone, items: its, deliveryLabel: dlabel, deliveryFee: F.fee, method: F.method, paidOn: $("#rndate", p).value, reference: $("#rnref", p).value.trim(),
        note: $("#rnnote", p).value.trim(), send: F.send && connected(), countSale: F.count };
      H.busy(btn, true, "Creating\u2026");
      D.post("/api/receipts", payload).then(function (res) {
        var r = res && res.receipt ? res.receipt : local(payload);
        R.data.receipts.unshift(r);
        p.close(); refresh();
        var note = "";
        if (res && res.send && !res.send.ok) note = "Saved, but WhatsApp didn\u2019t deliver it. Send it from your own WhatsApp below.";
        D.toast("Receipt " + r.id + " created" + (res && res.send && res.send.ok ? " and sent" : ""));
        if (F.count && D.reload) D.reload().catch(function () {});
        setTimeout(function () { view(r, note); if (F.send && !connected() && r.customer.phone) { var a = document.querySelector(".rv-panel .panel-f a.btn-primary"); if (a) a.classList.add("pulse-once"); } }, 420);
      }).catch(function (e) { H.busy(btn, false); D.toast(H.errMsg(e, "Couldn\u2019t create the receipt. Try again.")); });
    };
  }
  // offline demo: the server isn't there, so build the receipt the same way it would
  function local(pl) {
    var n = list().length + 1, pre = (R.data && R.data.prefix) || "RC", sub = pl.items.reduce(function (s, it) { return s + it.qty * it.price; }, 0), fee = Number(pl.deliveryFee) || 0;
    var ph = String(pl.phone || "").replace(/\D/g, ""); if (/^0\d{10}$/.test(ph)) ph = "234" + ph.slice(1);
    return { id: pre + "-" + String(n).padStart(4, "0"), token: "demo" + n, path: "#", createdAt: Date.now(), paidAt: new Date().toISOString(), source: "manual", status: "valid",
      customer: { name: pl.customerName, phone: ph }, items: pl.items.map(function (it) { return { key: it.key, name: it.name, qty: it.qty, price: it.price }; }),
      delivery: fee ? { label: pl.deliveryLabel || "Delivery", fee: fee } : null, subtotal: sub, total: sub + fee, method: pl.method, reference: pl.reference, note: pl.note, counted: pl.countSale, sent: null };
  }

  // ------------------------------------------------------------ Settings > Receipts
  function sample() {
    var c = catalogue()[0] || { name: D.isBookable() ? "Consultation" : "Royal blue ankara (6 yards)", price: 15000 };
    return list().find(function (r) { return r.status !== "void"; }) || { id: (R.data && R.data.prefix || "RC") + "-0001", paidAt: new Date().toISOString(), method: "paystack", status: "valid",
      customer: { name: "Chioma Eze" }, items: [{ name: c.name, qty: 1, price: c.price }], delivery: D.isBookable() ? null : { label: "Delivery (Lagos)", fee: 2500 }, subtotal: c.price, total: c.price + (D.isBookable() ? 0 : 2500) };
  }
  function settingsSec() { return '<div id="rcset"><div class="card st-card"><div class="sk" style="height:320px"></div></div></div>'; }
  function settingsBind(root) {
    var box = $("#rcset", root); if (!box) return;
    load().then(function () { fillSettings(box); }).catch(function () { box.innerHTML = '<div class="card empty"><div class="ic">' + ic("alert") + "</div><h4>Couldn\u2019t load receipt settings</h4><p>Refresh the page to try again.</p></div>"; });
  }
  function fillSettings(box) {
    var st = Object.assign({}, R.data.settings), auto = (R.data.prefix || "RC"), p = prof(), n = list().length + 1;
    function sw(id, on, label) { return '<button type="button" class="switch' + (on ? " on" : "") + '" role="switch" aria-checked="' + !!on + '" aria-label="' + label + '" data-rcsw="' + id + '"><i></i></button>'; }
    function row(t, d, c) { return '<div class="srow"><div class="srow-t"><b>' + t + "</b><small>" + d + '</small></div><div class="srow-c">' + c + "</div></div>"; }
    box.innerHTML = '<div class="rs-grid"><div class="rs-form">' +
      '<div class="card st-card">' +
        row("Send receipts automatically", "When a Paystack payment lands, " + AI() + " sends the receipt in the customer\u2019s chat straight away.", sw("autoSend", st.autoSend, "Send automatically")) +
        row("Show your location", "Adds \u201c" + esc(p.location || "your location") + "\u201d under your business name.", sw("showLocation", st.showLocation !== false, "Show location")) +
      "</div>" +
      '<div class="card st-card"><div class="sub-h"><b>Receipt look</b><small>How the receipt looks in the customer\u2019s chat and when they open the link.</small></div><div class="rs-styles" id="rsstyle">' +
        [["classic", "Classic", "Soft colour top, torn edge"], ["bold", "Bold", "Full colour top"], ["clean", "Clean", "Plain and simple"], ["roll", "Receipt roll", "Like a POS printout"]].map(function (o) {
          return '<button type="button" data-style="' + o[0] + '" class="' + ((st.style || "classic") === o[0] ? "on" : "") + '"><span class="rs-th th-' + o[0] + '"><i></i><i></i><i></i></span><b>' + o[1] + "</b><small>" + o[2] + "</small></button>";
        }).join("") + "</div></div>" +
      '<div class="card st-card" id="rsbox"><div class="form-grid">' +
        '<label class="field"><span>Receipt number prefix</span><input class="input num" id="rsprefix" maxlength="5" placeholder="' + esc(st.prefix || auto) + '" value="' + esc(st.prefix) + '"><small class="faint" id="rsnext">Next receipt: ' + esc((st.prefix || auto) + "-" + String(n).padStart(4, "0")) + "</small></label>" +
        '<div class="field"><span>Colour</span><div class="swatches" id="rscolor">' + COLORS.map(function (c) { return '<button type="button" data-c="' + c + '" class="' + (String(st.color).toUpperCase() === c ? "on" : "") + '" style="--sw:' + c + '" aria-label="Colour ' + c + '"></button>'; }).join("") + "</div></div>" +
        '<label class="field full"><span>Footer note</span><textarea class="textarea" id="rsfooter" maxlength="160" rows="2" placeholder="e.g. Thank you! Exchanges within 7 days with this receipt.">' + esc(st.footer) + '</textarea><small class="faint"><span id="rsfc">' + (st.footer || "").length + "</span>/160 \u00B7 your returns policy, a thank-you, or opening hours</small></label>" +
        '</div><div class="rs-logo"><span class="pf-av sm">' + (p.avatarUrl ? '<img src="' + esc(p.avatarUrl) + '" alt="">' : esc(D.initials(biz()))) + '</span><div><b>Logo</b><small>Receipts use your business photo.</small></div><a class="btn btn-ghost btn-sm" href="#settings/business">Change</a></div>' +
        '<div class="foot"><small>' + ic("check") + 'Saved</small><button class="btn btn-primary" data-rssave>Save receipt settings</button></div></div>' +
      '</div><div class="rs-prev"><div class="rs-pl">' + ic("eye") + "Live preview</div><div id=\"rsprev\"></div></div></div>";
    var pvT = null, pvN = 0;
    function prev() {
      clearTimeout(pvT);
      pvT = setTimeout(function () {
        var n0 = ++pvN, el = $("#rsprev", box); if (!el) return;
        // R84: smooth preview. The new receipt renders in a hidden frame and
        // swaps in only once it has loaded and been measured, so the preview
        // never blanks, flashes white or jumps while settings change.
        el.classList.add("rs-stage");
        D.post("/api/receipts/preview", st).then(function (res) {
          if (n0 !== pvN || !res || !res.html) return;
          var old = $("iframe.rc-frame", el), f = document.createElement("iframe");
          f.className = old ? "rc-frame rc-next" : "rc-frame"; f.title = "Receipt preview";
          f.addEventListener("rcready", function () {
            if (n0 !== pvN) { f.remove(); return; }
            $$("iframe.rc-frame", el).forEach(function (x) { if (x !== f) x.remove(); });
            f.classList.remove("rc-next");
          }, { once: true });
          if (old) f.style.height = old.style.height;
          el.appendChild(f); f.srcdoc = res.html;
        }).catch(function () {});
      }, 180);
    }
    prev();
    $$("#rsstyle button", box).forEach(function (b) { b.onclick = function () { st.style = b.dataset.style; $$("#rsstyle button", box).forEach(function (x) { x.classList.toggle("on", x === b); }); prev(); }; });
    $$("[data-rcsw]", box).forEach(function (b) { b.onclick = function () { var on = !b.classList.contains("on"); b.classList.toggle("on", on); b.setAttribute("aria-checked", on); st[b.dataset.rcsw] = on; prev(); }; });
    $$("#rscolor button", box).forEach(function (b) { b.onclick = function () { st.color = b.dataset.c; $$("#rscolor button", box).forEach(function (x) { x.classList.toggle("on", x === b); }); prev(); }; });
    $("#rsprefix", box).oninput = function () { this.value = this.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 5); st.prefix = this.value; $("#rsnext", box).textContent = "Next receipt: " + (st.prefix || auto) + "-" + String(n).padStart(4, "0"); };
    $("#rsfooter", box).oninput = function () { st.footer = this.value; $("#rsfc", box).textContent = this.value.length; prev(); };
    $("[data-rssave]", box).onclick = function () {
      var b = this; H.busy(b, true);
      D.post("/api/receipts/settings", st).then(function (res) {
        R.data.settings = Object.assign({}, st, (res && res.settings) || {}); if (res && res.prefix) R.data.prefix = res.prefix;
        var s = $("#rsbox .foot small", box); if (s) { s.classList.add("on"); setTimeout(function () { s.classList.remove("on"); }, 1800); }
        D.toast("Receipt settings saved");
      }).catch(function (e) { D.toast(H.errMsg(e, "Couldn\u2019t save")); }).then(function () { H.busy(b, false); });
    };
  }

  // ------------------------------------------------------------ global hooks
  document.addEventListener("click", function (e) {
    var nb = e.target.closest("[data-rcpt-new]");
    if (nb) { e.preventDefault(); newReceipt({ phone: nb.dataset.rcptNew || "", name: nb.dataset.name || "" }); return; }
    var tab = e.target.closest("[data-rctab]"); if (tab) { R.tab = tab.dataset.rctab; draw(); return; }
    var row = e.target.closest("tr[data-rc]"); if (!row) return;
    var r = find(row.dataset.rc); if (!r) return;
    if (e.target.closest("[data-rcwa]")) return;
    if (e.target.closest("[data-rcsend]")) { e.stopPropagation(); send(r, e.target.closest("[data-rcsend]")); return; }
    if (e.target.closest("[data-rccopy]")) { e.stopPropagation(); copy(link(r)); return; }
    view(r);
  });

  // R83: receipt previews are the real customer page in a frame; size it to fit
  document.addEventListener("load", function (e) {
    var f = e.target; if (!f || f.tagName !== "IFRAME" || !f.classList.contains("rc-frame")) return;
    // R84: measure after the receipt's fonts are in, then fade in once (no jump).
    function fit() { try { var h = Math.max(300, f.contentDocument.documentElement.scrollHeight); if (Math.abs((parseFloat(f.style.height) || 0) - h) > 2) f.style.height = h + "px"; } catch (x) {} }
    function show() { fit(); f.classList.add("ready"); try { f.dispatchEvent(new Event("rcready")); } catch (x) {} }
    try { var d = f.contentDocument; if (d.fonts && d.fonts.ready) { var done = false; d.fonts.ready.then(function () { if (!done) { done = true; show(); } }); setTimeout(function () { if (!done) { done = true; show(); } }, 600); } else show(); setTimeout(fit, 900); } catch (x) { show(); }
  }, true);

  // R90: Receipts and Reviews live under one "Orders" menu item, with this
  // switch at the top of the page.
  // R93: the switch sits in the same spot on every tab; each tab's own buttons sit
  // beside it (desktop) or in one tidy row under it (phone).
  // ------------------------------------------------------------ N_ORDERS: Stafly Search orders
  // Paid orders from Stafly Search wait here until they are delivered. One tap
  // moves each one along, and the buyer gets a WhatsApp message at each step.
  var WO = { data: null, busy: {} };
  var WO_STEP = { paid: ["accepted", "Accept"], accepted: ["on_the_way", "Send it out"], ready: ["on_the_way", "Send it out"], on_the_way: ["delivered", "Mark delivered"] };
  var WO_LABEL = { paid: "New, paid", accepted: "Preparing", ready: "Ready", on_the_way: "On the way", delivered: "Delivered", declined: "Declined" };
  // N_PICKUP: the buyer collects it, so the buttons say so
  var WO_STEP_PK = { paid: ["accepted", "Accept"], accepted: ["on_the_way", "Ready to collect"], ready: ["delivered", "Mark collected"], on_the_way: ["delivered", "Mark collected"] };
  var WO_LABEL_PK = { paid: "New, paid", accepted: "Preparing", ready: "Ready to collect", on_the_way: "Ready to collect", delivered: "Collected", declined: "Declined" };
  function woPk(o) { return !!(o && (o.pickup || o.hall === "Pick up at the shop")); }
  function woLoad() { return D.api("/api/web-orders").then(function (d) { WO.data = (d && d.orders) || []; return WO.data; }); }
  function woActive() { return (WO.data || []).filter(function (o) { return o.status === "paid" && WO_STEP[o.stage]; }); }
  function woCard() {
    var L = woActive();
    if (!L.length) return "";
    return '<div class="card rise wo-card" style="--i:2"><div class="card-h"><div><h3>From Stafly Search</h3><p>Paid orders from students on campus. Each tap tells the buyer on WhatsApp.</p></div></div>' +
      '<div class="wo-list">' + L.map(function (o) {
        var step = (woPk(o) ? WO_STEP_PK : WO_STEP)[o.stage], items = (o.items || []).map(function (i) { return (i.qty > 1 ? i.qty + " × " : "") + esc(i.name); }).join(", ");
        return '<div class="wo-row" data-wo="' + esc(o.ref) + '">' +
          '<div class="wo-main"><b>' + items + '</b><span>' + esc(o.name || D.phoneFmt(o.phone)) + " · " + esc(o.hall || "") + (o.group ? " · group" : "") + " · " + D.ago(o.createdAt) + "</span>" + (o.note ? '<i>“' + esc(o.note) + "”</i>" : "") + "</div>" +
          '<div class="wo-amt"><b>' + m(o.total) + '</b><span class="wo-st wo-' + esc(o.stage) + '">' + ((woPk(o) ? WO_LABEL_PK : WO_LABEL)[o.stage] || "") + "</span></div>" +
          '<div class="wo-acts">' + (o.stage === "paid" ? '<button type="button" class="btn btn-ghost btn-sm" data-wo-go="declined">Decline</button>' : "") +
          '<button type="button" class="btn btn-primary btn-sm" data-wo-go="' + step[0] + '">' + step[1] + "</button></div></div>";
      }).join("") + "</div></div>";
  }
  function woMount(el) {
    var put = function () {
      if (D.route() !== "receipts") return;
      var old = el.querySelector(".wo-card"); if (old) old.remove();
      var html = woCard(); if (!html) return;
      var strip = el.querySelector(".kstrip"); if (!strip) return;
      strip.insertAdjacentHTML("afterend", html);
      el.querySelectorAll("[data-wo-go]").forEach(function (b) {
        b.onclick = function () {
          var row = b.closest("[data-wo]"), ref = row.getAttribute("data-wo"), stage = b.getAttribute("data-wo-go");
          if (stage === "declined" && !confirm("Decline this order? You’ll need to refund the buyer from Paystack.")) return;
          if (WO.busy[ref]) return; WO.busy[ref] = 1; b.disabled = true;
          D.post("/api/web-orders/" + encodeURIComponent(ref) + "/stage", { stage: stage }).then(function (r) {
            WO.busy[ref] = 0;
            var o = (WO.data || []).find(function (x) { return x.ref === ref; }); if (o) o.stage = stage;
            D.toast(((woPk(o) ? WO_LABEL_PK : WO_LABEL)[stage] || "Saved") + (r && r.told ? ". The buyer has been told." : ". Couldn’t reach the buyer on WhatsApp, so call them if needed."));
            put();
          }).catch(function (e) { WO.busy[ref] = 0; b.disabled = false; D.toast((e && e.message) || "Couldn’t save that. Try again."); });
        };
      });
    };
    if (WO.data) put();
    woLoad().then(put).catch(function () {});
  }
  function ordBar(on, acts, deskOnly) { return '<div class="ord-bar rise" style="--i:1">' + ordSw(on) + (acts ? '<div class="ord-acts' + (deskOnly ? " desk-only" : "") + '">' + acts + "</div>" : "") + "</div>"; }
  function ordSw(on) {
    var n = R.data ? list().filter(function (r) { return r.status !== "void"; }).length : 0, st = RV.data && RV.data.stats;
    return '<nav class="ord-sw" aria-label="Orders">' +
      '<a href="#receipts" class="' + (on === "receipts" ? "on" : "") + '">' + ic("receipt") + "Orders" + (n ? "<b>" + n + "</b>" : "") + "</a>" +
      '<a href="#reviews" class="' + (on === "reviews" ? "on" : "") + '">' + ic("star") + "Reviews" + (st && st.shown ? '<b class="rt">\u2605 ' + st.avg + "</b>" : st && st.all ? "<b>" + st.all + "</b>" : "") + "</a></nav>";
  }
  // ------------------------------------------------------------ R92: payouts
  var PO = { data: null, banks: null, loading: null, names: {} };
  function loadPo(force) {
    if (PO.data && !force) return Promise.resolve(PO.data);
    if (PO.loading) return PO.loading;
    PO.loading = D.api("/api/payouts").then(function (d) { PO.data = d || {}; PO.loading = null; return PO.data; }).catch(function (e) { PO.loading = null; throw e; });
    return PO.loading;
  }
  function loadBanks() { return PO.banks ? Promise.resolve(PO.banks) : D.api("/api/payouts/banks").then(function (d) { PO.banks = (d && d.banks) || []; return PO.banks; }); }
  function poCardHtml(editing) {
    var d = PO.data || {}, p = d.payout || {};
    if (p.set && !editing) {
      return '<div class="card st-card po-card"><div class="po-on"><span class="po-ic">' + ic("bank") + '</span><div><span class="po-lb">Paystack payouts go to</span><b>' + esc(p.bankName || "Your bank") + "</b><small>···· " + esc(p.accountEnd) + (p.accountName ? " · " + esc(p.accountName) : "") + "</small></div>" +
        '<button type="button" class="btn btn-ghost btn-sm" data-po-edit>Change</button></div>' +
        '<div class="po-facts"><span>' + ic("check") + "Paystack payments go straight to this account</span><span>" + ic("clock") + "Paid the next working day</span><span>" + ic("receipt") + "Paystack’s fee comes out of each payment</span></div></div>";
    }
    return '<div class="card st-card po-card"><div class="sub-h"><b>' + (p.set ? "Change your payout account" : "Get paid straight to your bank") + "</b><small>When a customer pays with a Paystack link or transfer account, Paystack sends your money to this account the next working day. Paystack’s fee comes out of each payment.</small></div>" +
      (d.paystackOn === false ? '<div class="rv-st amber">' + ic("alert") + "<span>Paystack isn’t switched on for Stafly yet, so payouts can’t be set up right now.</span></div>" : "") +
      '<div class="form-grid po-form"><label class="field"><span>Bank</span><select class="input" id="pobank"><option value="">Loading banks…</option></select></label>' +
      '<label class="field"><span>Account number</span><input class="input num" id="poacct" inputmode="numeric" maxlength="10" placeholder="10 digits" autocomplete="off"></label></div>' +
      '<div class="po-name" id="poname" hidden></div>' +
      '<div class="foot">' + (p.set ? '<button type="button" class="btn btn-ghost" data-po-cancel>Cancel</button>' : "") + '<span class="grow"></span><button class="btn btn-primary" type="button" data-po-save disabled>Save payout account</button></div></div>';
  }
  function poBind(box, after) {
    var bankSel = $("#pobank", box), acct = $("#poacct", box), nameEl = $("#poname", box), save = $("[data-po-save]", box), okName = "", seq = 0;
    var ed = $("[data-po-edit]", box); if (ed) ed.onclick = function () { box.innerHTML = poCardHtml(true); poBind(box, after); };
    var cn = $("[data-po-cancel]", box); if (cn) cn.onclick = function () { box.innerHTML = poCardHtml(false); poBind(box, after); };
    if (!bankSel) return;
    loadBanks().then(function (banks) {
      var cur = (PO.data && PO.data.payout && PO.data.payout.bankCode) || "";
      bankSel.innerHTML = '<option value="">Choose your bank</option>' + banks.map(function (b) { return '<option value="' + esc(b.code) + '"' + (b.code === cur ? " selected" : "") + ">" + esc(b.name) + "</option>"; }).join("");
    }).catch(function () { bankSel.innerHTML = '<option value="">Couldn’t load banks. Refresh to try again.</option>'; });
    function check() {
      okName = ""; save.disabled = true;
      var a = acct.value.replace(/\D/g, ""), b = bankSel.value;
      if (a.length !== 10 || !b) { nameEl.hidden = true; return; }
      var k = b + ":" + a, n = ++seq;
      function good(nm) { okName = nm; nameEl.hidden = false; nameEl.className = "po-name ok"; nameEl.innerHTML = ic("check") + "<span><b>" + esc(nm) + "</b> Is this you?</span>"; save.disabled = false; }
      if (PO.names[k]) return good(PO.names[k]); // already checked this one
      nameEl.hidden = false; nameEl.className = "po-name"; nameEl.innerHTML = '<span class="spin"></span>Checking the account name…';
      D.post("/api/payouts/resolve", { bankCode: b, accountNumber: a }).then(function (r) {
        if (n !== seq) return; PO.names[k] = r.accountName; okName = r.accountName;
        nameEl.className = "po-name ok"; nameEl.innerHTML = ic("check") + "<span><b>" + esc(r.accountName) + "</b> Is this you?</span>"; save.disabled = false;
      }).catch(function (e) { if (n !== seq) return; nameEl.className = "po-name bad"; nameEl.innerHTML = ic("alert") + "<span>" + esc(H.errMsg(e, "We couldn’t find that account. Check the number and the bank.")) + "</span>"; });
    }
    acct.addEventListener("input", function () { acct.value = acct.value.replace(/\D/g, "").slice(0, 10); check(); });
    bankSel.addEventListener("change", check);
    save.onclick = function () {
      if (!okName) return;
      H.busy(save, true, "Saving…");
      D.post("/api/payouts/account", { bankCode: bankSel.value, accountNumber: acct.value }).then(function (r) {
        PO.data = Object.assign({}, PO.data, { payout: r.payout }); box.innerHTML = poCardHtml(false); poBind(box, after);
        D.toast("Payouts are on. Paystack will pay " + (r.payout.bankName || "your bank") + " the next working day.");
        if (after) after();
      }).catch(function (e) { H.busy(save, false); D.toast(H.errMsg(e, "Couldn’t save that. Try again.")); });
    };
  }
  // Settings > Payments uses the same card.
  function payoutBind(root) {
    var box = $("#pocard", root); if (!box) return;
    loadPo().then(function () { box.innerHTML = poCardHtml(false); poBind(box); }).catch(function () { box.innerHTML = ""; });
  }
  // R104: payouts live in Settings > Payments only (Orders keeps Receipts + Reviews)
  PG.payouts = function () { location.replace("#payments"); };
  // ------------------------------------------------------------ R100/R102: couriers
  // Each courier has its own page (#courier/chowdeck, #courier/shipbubble),
  // reached from Integrations. Delivery fees shows a short summary that links there.
  var CR = { data: null };
  var CPROV = {
    chowdeck: { name: "Chowdeck", by: "Same-day riders in Lagos", keyField: "chowKey", has: "chowKey", end: "chowEnd", ph: "Your Chowdeck API key", where: "dashboard.chowdeck.com → Settings → Developer", hook: "/chowdeck-webhook",
      about: "Chowdeck riders pick up from you and deliver the same day across Lagos. " },
    shipbubble: { name: "Shipbubble", by: "GIG, Kwik, Fez, DHL and more", keyField: "key", has: "hasKey", end: "keyEnd", ph: "sb_prod_…", where: "app.shipbubble.com → Settings → API keys", hook: "/shipbubble-webhook",
      about: "One account gives you GIG Logistics, Kwik, Fez, DHL and other couriers, inside Lagos, across Nigeria and abroad. " }
  };
  function crLoad(force) { return CR.data && !force ? Promise.resolve(CR.data) : D.api("/api/courier").then(function (d) { CR.data = d; return d; }); }
  function crConnected(d) { var a = []; if (d.chowKey) a.push("Chowdeck"); if (d.hasKey || d.platformKey) a.push("Shipbubble"); return a; }
  // Delivery fees page: summary + links
  function courierBind(box) {
    if (!box) return;
    crLoad(true).then(function (d) {
      var on = crConnected(d);
      var txt = on.length ? (d.on ? AI() + " quotes real courier prices instead of the fees below." : "Off. " + AI() + " uses the fees below.") : "Real delivery prices from your customer\u2019s address.";
      box.innerHTML = '<div class="card rise cr-sum"><span class="po-ic">' + ic("truck") + '</span><div class="cr-sum-t"><b>Live courier prices' + (on.length && d.on ? ' <span class="tag green">On</span>' : "") + "</b><small>" +
        (on.length ? '<span class="cr-sum-who">' + on.join(" + ") + " connected</span> \u00b7 " : "") + txt + "</small></div>" +
        '<div class="cr-sum-a' + (on.length && d.ready ? "" : " solo") + '">' + (on.length && d.ready ? '<button type="button" class="switch' + (d.on ? " on" : "") + '" role="switch" aria-checked="' + !!d.on + '" data-cr-on aria-label="Live courier prices"><i></i></button>' : "") +
        '<a class="btn btn-ghost btn-sm" href="#courier/' + (d.chowKey || !(d.hasKey || d.platformKey) ? "chowdeck" : "shipbubble") + '">' + (on.length ? "Manage couriers" : "Connect a courier") + "</a></div></div>";
      var sw = $("[data-cr-on]", box); if (sw) sw.onclick = function () { var v = !sw.classList.contains("on"); D.post("/api/courier", { on: v }).then(function () { D.toast(v ? "Live courier prices are on" : "Back to your fees by state"); courierBind(box); }).catch(function (e) { D.toast(H.errMsg(e, "Couldn’t change it.")); }); };
    }).catch(function () { box.innerHTML = ""; });
  }
  PG.courier = function (el) {
    var id = D.param() === "shipbubble" ? "shipbubble" : "chowdeck", P = CPROV[id];
    if (!CR.data) { el.innerHTML = '<div class="card" style="height:300px;padding:22px"><div class="sk" style="height:100%"></div></div>'; crLoad().then(function () { if (D.route() === "courier") PG.courier(el); }).catch(function () {}); return; }
    var d = CR.data, connected = id === "chowdeck" ? !!d.chowKey : !!(d.hasKey || d.platformKey), other = id === "chowdeck" ? "shipbubble" : "chowdeck";
    var cats = (d.categories || []).map(function (c) { return '<option value="' + c.category_id + '"' + (String(c.category_id) === String(d.categoryId) ? " selected" : "") + ">" + esc(c.category) + "</option>"; }).join("");
    el.innerHTML = head(P.name, P.by,
        '<a class="btn btn-ghost" href="#integrations">' + ic("plug") + '<span class="hide-s">All integrations</span><span class="show-s">Integrations</span></a>') +
      '<div class="card st-card cr-card rise" style="--i:1">' +
        '<div class="cr-top">' + (window.StaflyIntMark ? window.StaflyIntMark(id, 48) : "") + "<div><b>" + (connected ? P.name + " is connected" : "Connect " + P.name) + "</b><small>" +
          (connected ? (d[P.has] && d[P.end] ? "Using your key ending …" + esc(d[P.end]) : "Using Stafly’s account") : "Paste your API key below. It takes a minute.") + "</small></div>" +
          (connected ? '<span class="int-st live"><i></i>Connected</span>' : '<span class="int-st">Not connected</span>') + "</div>" +
        '<p class="cr-about">' + P.about + AI() + " quotes the cheapest connected courier from a customer’s full address and puts it on their payment link.</p>" +
        '<ol class="cr-steps"><li><span>1</span><p>Customer sends their full address</p></li><li><span>2</span><p>' + AI() + " quotes the delivery price</p></li><li><span>3</span><p>After payment, press <b>Book courier</b> on the order</p></li></ol>" +
        (id === "shipbubble" && d.sandbox ? '<div class="rv-st amber">' + ic("alert") + "<span>Test key: prices are samples and nothing is really booked. Use your sb_prod_ key for real deliveries.</span></div>" : "") +
        (id === "shipbubble" && d.platformKey && !d.hasKey ? '<div class="rv-st">' + ic("check") + "<span>Stafly’s Shipbubble account is set up for you. Add your own key only if you want couriers paid from your own wallet.</span></div>" : "") +
        '<div class="cr-keyrow">' +
          (d[P.has] && d[P.end]
            ? '<div class="cr-keyon" id="crkeyon"><span>API key</span><code>…' + esc(d[P.end]) + '</code><span class="grow"></span><button type="button" class="btn btn-ghost btn-sm" data-cr-chg>Change key</button><button type="button" class="btn btn-ghost btn-sm cr-rm" data-cr-rm>Disconnect</button></div>'
            : "") +
          '<div id="crkeybox"' + (d[P.has] && d[P.end] ? " hidden" : "") + '><span>API key</span><div class="cr-key"><input class="input" id="crk" autocomplete="off" spellcheck="false" placeholder="' + P.ph + '"><button type="button" class="btn btn-primary" data-cr-key>' + (connected ? "Save key" : "Connect") + "</button></div>" +
          "<small>From " + P.where + ". Deliveries are paid from your " + P.name + " wallet.</small></div>" +
        "</div>" +
      "</div>" +
      '<div class="card st-card cr-card rise" style="--i:2"><div class="sub-h"><b>Pickup details</b><small>Where riders collect your orders. Shared by all your couriers.</small></div>' +
        '<div class="form-grid cr-grid"><label class="field full"><span>Pickup address</span><input class="input" id="crpick" placeholder="e.g. 12 Allen Avenue, Ikeja, Lagos" value="' + esc(d.pickup || "") + '">' + (d.pickupOk ? '<small class="cr-ok">' + ic("check") + "Checked with Shipbubble</small>" : '<small class="faint">Street, area and state.</small>') + "</label>" +
        '<label class="field"><span>Contact name</span><input class="input" id="crname" value="' + esc(d.pickupName || "") + '"></label>' +
        '<label class="field"><span>Contact phone</span><input class="input" id="crphone" inputmode="tel" placeholder="080…" value="' + esc(d.pickupPhone || "") + '"></label>' +
        (cats ? '<label class="field"><span>What you usually send</span><select class="input" id="crcat">' + cats + "</select></label>" : "") +
        '<label class="field"><span>Usual parcel weight (kg)</span><input class="input num" id="crw" inputmode="decimal" value="' + esc(d.weight || 1) + '"></label>' +
        '<label class="field"><span>Add to each courier price (optional)</span><div class="affix"><b>' + D.curSym() + '</b><input class="input num" id="crmk" inputmode="numeric" value="' + esc(d.markup || 0) + '"></div><small class="faint">For packaging or handling. 0 passes the courier price as it is.</small></label></div>' +
        '<div class="cr-foot"><button class="btn btn-primary" type="button" data-cr-save>' + ic("check") + "Save</button></div></div>" +
      (d.ready ? '<div class="card st-card cr-card rise" style="--i:3"><div class="sub-h"><b>Try it</b><small>Type a customer address and see what ' + AI() + ' would quote.</small></div><div class="cr-test"><input class="input" id="crtest" placeholder="e.g. 5 Bode Thomas Street, Surulere, Lagos"><button type="button" class="btn btn-ghost" data-cr-test>' + ic("truck") + 'Get prices</button></div><div id="crres"></div></div>' : "") +
      '<div class="card st-card cr-card rise" style="--i:4"><div class="sub-h"><b>Delivery updates</b><small>So orders update by themselves when the rider picks up and delivers, add this webhook link in your ' + P.name + ' settings.</small></div><div class="cr-hook"><code>' + esc(location.origin + P.hook) + '</code><button type="button" class="btn btn-ghost btn-sm" data-cr-copy>' + ic("link") + "Copy</button></div></div>" +
      '<a class="card cr-other rise" style="--i:5" href="#courier/' + other + '"><span>' + ic("truck") + "</span><div><b>" + (CPROV[other].name) + "</b><small>" + CPROV[other].by + '</small></div><span class="tag ' + ((other === "chowdeck" ? d.chowKey : (d.hasKey || d.platformKey)) ? 'green">Connected' : 'gray">Connect') + "</span></a>";
    var sv = $("[data-cr-save]", el);
    sv.onclick = function () {
      var body = { pickup: $("#crpick", el).value, pickupName: $("#crname", el).value, pickupPhone: $("#crphone", el).value, weight: $("#crw", el).value, markup: String($("#crmk", el).value).replace(/\D/g, "") };
      var c = $("#crcat", el); if (c) body.categoryId = c.value;
      if (!d.ready) body.on = true;
      H.busy(sv, true, "Saving…");
      D.post("/api/courier", body).then(function () { D.toast("Pickup details saved"); return crLoad(true); }).then(function () { if (D.route() === "courier") PG.courier(el); })
        .catch(function (e) { H.busy(sv, false); D.toast(H.errMsg(e, "Couldn’t save. Try again.")); });
    };
    var chg = $("[data-cr-chg]", el); if (chg) chg.onclick = function () { $("#crkeyon", el).hidden = true; $("#crkeybox", el).hidden = false; $("#crk", el).focus(); };
    var kb = $("[data-cr-key]", el); if (kb) kb.onclick = function () {
      var k = $("#crk", el).value.trim(); if (k.length < 10) { $("#crk", el).focus(); return D.toast("Paste your " + P.name + " API key first"); }
      var body = {}; body[P.keyField] = k;
      H.busy(kb, true, "Connecting\u2026");
      D.post("/api/courier", body).then(function () { D.toast(P.name + " connected"); return crLoad(true); }).then(function () { if (D.route() === "courier") PG.courier(el); })
        .catch(function (e) { H.busy(kb, false); D.toast(H.errMsg(e, "Couldn\u2019t save the key. Try again.")); });
    };
    var rm = $("[data-cr-rm]", el); if (rm) rm.onclick = function () {
      H.confirmDlg("Disconnect " + P.name + "?", AI() + " stops getting " + P.name + " prices. Deliveries already booked carry on.", "Disconnect").then(function (y) {
        if (!y) return; var b = {}; b[id === "chowdeck" ? "removeChow" : "removeKey"] = true;
        D.post("/api/courier", b).then(function () { return crLoad(true); }).then(function () { D.toast(P.name + " disconnected"); PG.courier(el); }).catch(function (e) { D.toast(H.errMsg(e, "Couldn’t disconnect.")); });
      });
    };
    var cp = $("[data-cr-copy]", el); if (cp) cp.onclick = function () { try { navigator.clipboard.writeText(location.origin + P.hook).then(function () { D.toast("Link copied"); }); } catch (e) { D.toast(location.origin + P.hook); } };
    var tb = $("[data-cr-test]", el); if (tb) tb.onclick = function () {
      var a = $("#crtest", el).value.trim(); if (a.length < 8) return D.toast("Type a full address first");
      H.busy(tb, true, "Asking couriers…");
      D.post("/api/courier/test", { address: a }).then(function (r) {
        H.busy(tb, false);
        $("#crres", el).innerHTML = '<div class="cr-opts">' + r.quote.options.map(function (o, i) { return '<div class="cr-opt' + (i ? "" : " best") + '"><b>' + esc(o.name) + "</b><span>" + esc(o.eta) + '</span><em class="num">' + D.money(o.fee) + "</em>" + (i ? "" : '<span class="tag green">On the payment link</span>') + "</div>"; }).join("") + "</div>";
      }).catch(function (e) { H.busy(tb, false); $("#crres", el).innerHTML = '<div class="rv-st amber">' + ic("alert") + "<span>" + esc(H.errMsg(e, "No prices for that address.")) + "</span></div>"; });
    };
  };
  // ------------------------------------------------------------ R89: reviews page
  var RV = { data: null, tab: "all", loading: null };
  function loadRv(force) {
    if (RV.data && !force) return Promise.resolve(RV.data);
    if (RV.loading) return RV.loading;
    RV.loading = D.api("/api/reviews").then(function (d) { RV.data = d || { reviews: [], stats: {} }; RV.loading = null; return RV.data; }).catch(function (e) { RV.loading = null; throw e; });
    return RV.loading;
  }
  PG.reviews = function (el) {
    if (!RV.data) {
      el.innerHTML = head("Orders", "Loading…") + ordBar("reviews", "") + '<div class="card" style="height:300px;padding:22px"><div class="sk" style="height:100%"></div></div>';
      var again = function () { return new Promise(function (ok) { setTimeout(ok, 1200); }).then(function () { return loadRv(true); }); };
      loadRv().catch(again).then(function () { if (D.route() === "reviews") PG.reviews(el); }).catch(function () {
        if (D.route() !== "reviews") return;
        el.innerHTML = '<div class="card empty"><div class="ic">' + ic("alert") + "</div><h4>Couldn’t load reviews</h4><p>Check your connection and try again.</p><button class=\"btn btn-ghost btn-sm\" type=\"button\" data-retry>Try again</button></div>";
        var b = el.querySelector("[data-retry]"); if (b) b.onclick = function () { PG.reviews(el); };
      });
      return;
    }
    var all = RV.data.reviews || [], st = RV.data.stats || {}, shop = S.shopOn === true;
    el.innerHTML =
      head("Orders", "What customers said after delivery. 4 and 5 stars go on your shop page by themselves; you decide on the rest.") +
      ordBar("reviews", st.shown ? '<a class="btn btn-ghost" href="#shop">' + ic("store") + "Your shop page</a>" : "", true) +
      '<section class="card kstrip rise" style="--i:1">' +
        mini("c-amber", "star", st.shown ? String(st.avg) : "–", "Your rating", st.shown ? "from " + st.shown + " on your shop" : "none showing yet") +
        mini("c-purple", "chat", all.length, "Reviews", all.length ? "average " + st.allAvg + " overall" : "none yet") +
        mini("c-blue", "store", st.shown || 0, "On your shop", shop ? "shown to visitors" : "turn on your shop page") +
        mini("c-green", "hand", st.waiting || 0, "Waiting for you", st.waiting ? "1–3 stars, your call" : "nothing to decide") +
      "</section>" +
      (all.length ? '<div class="card rise" style="--i:2"><div class="toolbar"><div class="tabs" id="rvtabs"></div></div><div class="rvl" id="rvlist"></div></div>'
        : '<div class="card rise rvl-how" style="--i:2">' +
            '<div class="rvh-top"><div><h3>No reviews yet</h3><p>They come in by themselves after each delivery. Here\u2019s how.</p></div>' +
              '<a class="btn btn-primary btn-sm" href="#receipts">' + ic("receipt") + "Open receipts</a></div>" +
            '<ol class="rvh-steps">' +
              '<li><span class="rvh-ic">' + D.ph("truck") + "</span><div><b>You mark an order delivered</b><p>On its receipt, press <em>Mark delivered</em>.</p></div></li>" +
              '<li><span class="rvh-ic">' + D.ph("chat") + "</span><div><b>" + AI() + " asks for a rating</b><p>One short message in the same chat: 1 to 5 stars.</p></div></li>" +
              '<li><span class="rvh-ic">' + D.ph("store") + "</span><div><b>Good ones go on your shop</b><p>4 and 5 stars show by themselves. Lower ones wait for you.</p></div></li>" +
            "</ol>" + '<a class="btn btn-primary rvh-btm" href="#receipts">' + ic("receipt") + "Open receipts</a></div>");
    drawRv();
  };
  function drawRv() {
    var box = $("#rvlist"); if (!box) return;
    var all = (RV.data && RV.data.reviews) || [];
    var sets = { all: all, shown: all.filter(function (r) { return r.shown; }), waiting: all.filter(function (r) { return !r.shown && !r.hiddenAt; }), hidden: all.filter(function (r) { return !r.shown && r.hiddenAt; }) };
    var labels = { all: "All", shown: "On your shop", waiting: "Waiting", hidden: "Hidden" };
    $("#rvtabs").innerHTML = Object.keys(labels).filter(function (k) { return k === "all" || sets[k].length || RV.tab === k; }).map(function (k) {
      return '<button type="button" data-rvtab="' + k + '" class="' + (RV.tab === k ? "on" : "") + '">' + labels[k] + (k !== "all" && sets[k].length ? " <b>" + sets[k].length + "</b>" : "") + "</button>";
    }).join("");
    var rows = sets[RV.tab] || all;
    box.innerHTML = rows.length ? rows.map(function (r) {
      var tag = r.shown ? '<span class="tag green">' + ic("check") + "On your shop</span>" : r.hiddenAt ? '<span class="tag gray">Hidden</span>' : '<span class="tag amber">Waiting for you</span>';
      return '<div class="rvr" data-rvid="' + esc(r.id) + '"><div class="rvr-m">' + stars(r.rating) + (r.text ? "<p>" + esc(r.text) + "</p>" : '<p class="faint">No comment, just the rating.</p>') +
        '<small><b>' + esc(r.name) + "</b>" + (r.items && r.items[0] ? " · " + esc(r.items[0]) : "") + " · " + D.ago(r.at) + (r.receiptId ? ' · <a href="#receipts/' + encodeURIComponent(r.receiptId) + '">' + esc(r.receiptId) + "</a>" : "") + "</small></div>" +
        '<div class="rvr-a">' + tag + (r.shown ? '<button type="button" class="btn btn-ghost btn-sm" data-rvact="hide">Hide</button>' : '<button type="button" class="btn btn-soft btn-sm" data-rvact="show">' + ic("store") + "Show on shop</button>") +
        '<button type="button" class="icon-btn" data-rvact="delete" title="Delete review" aria-label="Delete review">' + ic("trash") + "</button></div></div>";
    }).join("") : '<div class="empty" style="padding:34px 12px"><p>Nothing here.</p></div>';
  }
  document.addEventListener("click", function (e) {
    var t = e.target.closest && e.target.closest("[data-rvtab]"); if (t) { RV.tab = t.dataset.rvtab; drawRv(); return; }
    var a = e.target.closest && e.target.closest("[data-rvact]"); if (!a || D.route() !== "reviews") return;
    var id = a.closest("[data-rvid]").dataset.rvid, act = a.dataset.rvact;
    function go() {
      H.busy(a, true);
      D.post("/api/reviews/" + encodeURIComponent(id) + "/" + act, {}).then(function () {
        return loadRv(true);
      }).then(function () { PG.reviews($("#page")); D.toast(act === "show" ? "Now showing on your shop" : act === "hide" ? "Hidden from your shop" : "Review deleted"); })
        .catch(function (err) { H.busy(a, false); D.toast(H.errMsg(err, "Couldn’t save that. Try again.")); });
    }
    if (act === "delete") H.confirmDlg("Delete this review?", "It disappears from your dashboard and your shop page. This can’t be undone.", "Delete").then(function (ok) { if (ok) go(); });
    else go();
  });
  // ------------------------------------------------------------ R108: how customers pay
  // Stafly's Paystack (default, money split to the seller's bank) or the
  // seller's own Paystack / Flutterwave account.
  var PMX = { data: null, pick: "" };
  function pmLoad(force) { return PMX.data && !force ? Promise.resolve(PMX.data) : D.api("/api/paymethod").then(function (d) { PMX.data = d; return d; }); }
  function pmMark(id) { return window.StaflyIntMark ? window.StaflyIntMark(id, 46) : ""; }
  var PMN = { paystack: "Paystack", flutterwave: "Flutterwave" };
  var PMW = { paystack: "Paystack → Settings → API Keys & Webhooks", flutterwave: "Flutterwave → Settings → API Keys" };
  var PMP = { paystack: "sk_live_…", flutterwave: "FLWSECK-…" };
  function pmCardHtml(d) {
    var own = d.provider, pick = PMX.pick || own || "";
    var head = '<div class="cr-top">' + (own ? pmMark(own) : pmMark("paystack")) + "<div><b>" + (own ? "Your own " + PMN[own] + " account" : "Stafly’s Paystack") + "</b><small>" +
      (own ? "Payment links are made with your account, in " + esc(d.currency) + ". The money goes straight to you." + (d.test ? " Test key: no real money moves." : "")
        : d.staflyPaystack ? "Payment links come from Stafly’s Paystack and the money is paid into your payout account below." : "Stafly’s Paystack can’t take " + esc(d.currency) + ", so " + AI() + " sends your bank details. Connect your own account to send card links.") + "</small></div>" +
      '<span class="int-st ' + (own || d.staflyPaystack ? "live" : "warn") + '">' + (own || d.staflyPaystack ? "<i></i>Card links on" : "Bank details only") + "</span></div>";
    var body;
    if (own && !PMX.edit) {
      body = '<div class="cr-keyrow"><div class="cr-keyon"><span>' + PMN[own] + ' key</span><code>…' + esc(d.keyEnd) + '</code><span class="grow"></span><button type="button" class="btn btn-ghost btn-sm" data-pm-chg>Change</button><button type="button" class="btn btn-ghost btn-sm cr-rm" data-pm-rm>Disconnect</button></div></div>' +
        '<div class="pm-hook"><b>Payment updates</b><small>Add this webhook link in your ' + PMN[own] + " settings so orders are marked paid the moment money lands.</small>" +
        '<div class="cr-hook"><code>' + esc(d.hooks[own]) + '</code><button type="button" class="btn btn-ghost btn-sm" data-pm-copy="' + esc(d.hooks[own]) + '">' + ic("link") + "Copy</button></div></div>";
    } else {
      body = '<div class="cr-keyrow">' + (own ? "" : '<span class="pm-q">Use your own payment account instead</span><small class="pm-sub">For sellers outside Nigeria, or if you already have Paystack or Flutterwave. Money goes straight to you and Stafly never holds it.</small>') +
        '<div class="pm-opts">' + ["paystack", "flutterwave"].map(function (p) { return '<button type="button" data-pm-pick="' + p + '" class="pm-opt' + (pick === p ? " on" : "") + '">' + pmMark(p) + "<span><b>" + PMN[p] + "</b><small>" + (p === "paystack" ? "Nigeria, Ghana, Kenya, South Africa" : "Many African currencies, mobile money") + "</small></span>" + '<i class="pm-radio"></i></button>'; }).join("") + "</div>" +
        (pick ? '<div id="crkeybox"><span>' + PMN[pick] + ' secret key</span><div class="cr-key"><input class="input" id="pmkey" autocomplete="off" spellcheck="false" placeholder="' + PMP[pick] + '"><button type="button" class="btn btn-primary" data-pm-save>Connect</button></div>' +
          "<small>From " + PMW[pick] + ". Stafly stores it encrypted and only uses it to make payment links and check payments.</small></div>" : "") +
        (own ? '<button type="button" class="btn btn-ghost btn-sm pm-cancel" data-pm-cancel>Cancel</button>' : "") + "</div>";
    }
    return '<div class="card st-card pm-card">' + head + body + "</div>";
  }
  function payMethodBind(root, after) {
    var box = $("#pmcard", root); if (!box) return;
    pmLoad(true).then(function (d) {
      box.innerHTML = pmCardHtml(d);
      var po = $("#pocard", root); if (po) po.hidden = !!d.provider; // own account: no Stafly payout account needed
      var nt = $(".st-note", root); if (nt) nt.hidden = !!d.provider;
      $$("[data-pm-pick]", box).forEach(function (b) { b.onclick = function () { PMX.pick = b.dataset.pmPick; payMethodBind(root, after); setTimeout(function () { var k = $("#pmkey", root); if (k) k.focus(); }, 30); }; });
      var chg = $("[data-pm-chg]", box); if (chg) chg.onclick = function () { PMX.edit = true; PMX.pick = d.provider; payMethodBind(root, after); };
      var cn = $("[data-pm-cancel]", box); if (cn) cn.onclick = function () { PMX.edit = false; PMX.pick = ""; payMethodBind(root, after); };
      var cp = $("[data-pm-copy]", box); if (cp) cp.onclick = function () { var u = cp.dataset.pmCopy; try { navigator.clipboard.writeText(u).then(function () { D.toast("Link copied"); }); } catch (e) { D.toast(u); } };
      var sv = $("[data-pm-save]", box); if (sv) sv.onclick = function () {
        var k = $("#pmkey", box).value.trim(); if (k.length < 12) { $("#pmkey", box).focus(); return D.toast("Paste your " + PMN[PMX.pick] + " secret key first"); }
        H.busy(sv, true, "Checking…");
        D.post("/api/paymethod", { provider: PMX.pick, key: k }).then(function (r) {
          PMX.edit = false; PMX.pick = ""; D.toast(PMN[r.provider] + " connected. Now add the webhook link in your " + PMN[r.provider] + " settings.");
          payMethodBind(root, after); if (after) after();
        }).catch(function (e) { H.busy(sv, false); D.toast(H.errMsg(e, "Couldn’t connect that key.")); });
      };
      var rm = $("[data-pm-rm]", box); if (rm) rm.onclick = function () {
        H.confirmDlg("Disconnect " + PMN[d.provider] + "?", "New payment links go back to " + (d.staflyPaystack ? "Stafly’s Paystack" : "your bank details") + ". Payments already made aren’t affected.", "Disconnect").then(function (y) {
          if (!y) return; D.post("/api/paymethod", { remove: true }).then(function () { D.toast(PMN[d.provider] + " disconnected"); payMethodBind(root, after); if (after) after(); }).catch(function (e) { D.toast(H.errMsg(e, "Couldn’t disconnect.")); });
        });
      };
    }).catch(function () { box.innerHTML = ""; });
  }
  window.StaflyReceipts = { openReceipt: function (id) { return load().then(function () { var r = find(id); if (r) view(r); }); }, payMethodBind: payMethodBind, payMethodData: function (f) { return pmLoad(f); }, courierBind: courierBind, courierData: function (f) { return crLoad(f); }, load: load, loadReviews: function () { return loadRv(); }, loadPayouts: function () { return loadPo(); }, payoutBind: payoutBind, settingsSec: settingsSec, settingsBind: settingsBind, newReceipt: newReceipt, card: card, _R: R };
})();
