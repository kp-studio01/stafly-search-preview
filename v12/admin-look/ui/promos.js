/* Stafly dashboard · Sales & coupons (#promos, #promos/<id>)  R82_PROMOS
   Flash sales lower a product's price for a set time, everywhere: what Amara
   quotes, the shop page and the payment link. Coupons are codes a customer
   types in the chat. The server works out every price; this page only sets
   them up. */
(function () {
  "use strict";
  var D = window.SD, S = D.S, ic = D.ic, ph = D.ph, esc = D.esc, $ = D.$, $$ = D.$$;
  var PG = window.StaflyPages, H = PG._h;
  var NGN = "\u20A6"; function cs() { return D.curSym(); } // R107_CURRENCY
  var P = { data: null, tab: "all", loading: null };
  function AI() { return D.aiName ? D.aiName() : "Amara"; }
  function m(n) { return D.money(n); }
  function load(force) {
    if (P.data && !force) return Promise.resolve(P.data);
    if (P.loading) return P.loading;
    P.loading = D.api("/api/promos").then(function (d) { P.data = d || { promos: [], products: [] }; P.loading = null; return P.data; })
      .catch(function (e) { P.loading = null; throw e; });
    return P.loading;
  }
  function post(path, body) {
    return fetch(path + (path.indexOf("?") > -1 ? "&" : "?") + D.QS, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body || {}) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.error || "Something went wrong. Try again."); return j; }); });
  }
  var STATE = { live: ["green", "Live"], scheduled: ["blue", "Scheduled"], paused: ["gray", "Paused"], ended: ["gray", "Ended"], used: ["gray", "All used"] };
  function when(iso) {
    var d = new Date(iso), now = new Date(), same = d.toDateString() === now.toDateString();
    var t = d.toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", hour12: true }).replace(" ", "").toLowerCase();
    return same ? "today " + t : d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }) + ", " + t;
  }
  function off(p) { return p.type === "percent" ? p.value + "% off" : m(p.value) + " off"; }
  function prodText(p) {
    if (p.products === "all") return "everything";
    var n = (p.products || []).length, names = P.data.products.filter(function (x) { return p.products.indexOf(x.key) > -1; }).map(function (x) { return x.name; });
    return n === 1 && names[0] ? names[0] : n + " products";
  }
  function timeText(p) {
    if (p.state === "scheduled") return "starts " + when(p.startsAt);
    if (p.state === "ended") return "ended " + D.ago(p.endsAt);
    return p.endsAt ? "ends " + when(p.endsAt) : "no end date";
  }
  function head(title, sub, right) { return '<div class="page-h rise"><div><h1>' + title + "</h1><p>" + sub + "</p></div>" + (right ? '<div class="r">' + right + "</div>" : "") + "</div>"; }

  PG.promos = function (el) {
    if (D.isBookable()) { el.innerHTML = head("Sales & coupons", "Coming soon for bookings.") ; return; }
    if (!P.data) {
      el.innerHTML = head("Sales & coupons", "Loading…") + '<div class="card" style="height:320px;padding:22px"><div class="sk" style="height:100%"></div></div>';
      var again = function () { return new Promise(function (ok) { setTimeout(ok, 1200); }).then(function () { return load(true); }); };
      load().catch(again).then(function () { if (D.route() === "promos") PG.promos(el); }).catch(function () {
        if (D.route() !== "promos") return;
        el.innerHTML = '<div class="card empty"><div class="ic">' + ic("alert") + "</div><h4>Couldn’t load your sales and coupons</h4><p>Check your connection and try again.</p><button class=\"btn btn-ghost btn-sm\" type=\"button\" data-retry>Try again</button></div>";
        var b = el.querySelector("[data-retry]"); if (b) b.onclick = function () { PG.promos(el); };
      });
      return;
    }
    var all = P.data.promos || [], live = all.filter(function (p) { return p.state === "live"; });
    var uses = all.reduce(function (s, p) { return s + (p.uses || 0); }, 0);
    el.innerHTML =
      head("Sales & coupons", "Flash sales and coupon codes, applied by " + AI() + " and by every payment link.",
        '<button class="btn btn-ghost" type="button" data-pmnew="coupon">' + ic("plus") + '<span>New coupon</span></button><button class="btn btn-primary" type="button" data-pmnew="sale">' + ph("tag") + "<span>New flash sale</span></button>") +
      '<section class="card kstrip rise" style="--i:1">' +
        D.kcell({ c: "c-green", icon: "tag", label: "Live now", value: String(live.length), vs: live.length ? live.map(function (p) { return p.kind === "coupon" ? p.code : p.name; }).slice(0, 2).join(", ") : "nothing running", count: false }) +
        D.kcell({ c: "c-purple", icon: "bag", label: "Times used", value: String(uses), vs: "on paid orders", count: false }) +
        D.kcell({ c: "c-blue", icon: "clock", label: "Scheduled", value: String(all.filter(function (p) { return p.state === "scheduled"; }).length), vs: "starting later", count: false }) +
        D.kcell({ c: "c-amber", icon: "receipt", label: "Coupon codes", value: String(all.filter(function (p) { return p.kind === "coupon"; }).length), vs: all.filter(function (p) { return p.kind === "coupon" && p.shareable; }).length + " " + AI() + " can share", count: false }) +
      "</section>" +
      '<div class="card rise pm-card" style="--i:2"><div class="card-h"><div><h3>Your sales and codes</h3><p>Newest first. Tap one to change it.</p></div><div class="r"><div class="tabs" id="pmtabs"></div></div></div><div class="st-list pm-list" id="pmlist"></div></div>';
    draw();
    var want = D.param(); if (want) { var p0 = all.find(function (x) { return x.id === want; }); if (p0) setTimeout(function () { edit(p0.kind, p0); }, 60); }
  };
  function draw() {
    var all = P.data.promos || [], sets = { all: all, sale: all.filter(function (p) { return p.kind === "sale"; }), coupon: all.filter(function (p) { return p.kind === "coupon"; }) };
    var tabs = $("#pmtabs"); if (!tabs) return;
    tabs.innerHTML = [["all", "All"], ["sale", "Flash sales"], ["coupon", "Coupons"]].map(function (t) { return '<button type="button" data-pmtab="' + t[0] + '" class="' + (P.tab === t[0] ? "on" : "") + '">' + t[1] + "</button>"; }).join("");
    var rows = sets[P.tab] || all;
    $("#pmlist").innerHTML = rows.length ? rows.map(function (p) {
      var st = STATE[p.state] || STATE.paused;
      return '<a href="#promos/' + esc(p.id) + '" data-pmopen="' + esc(p.id) + '"><span class="st-lic">' + ph(p.kind === "coupon" ? "receipt" : "tag") + '</span><span class="st-lt"><b>' +
        (p.kind === "coupon" ? '<span class="pm-code">' + esc(p.code) + "</span>" : esc(p.name)) + "</b><small>" + off(p) + " on " + esc(prodText(p)) + " · " + timeText(p) + (p.uses ? " · used " + p.uses + (p.uses === 1 ? " time" : " times") : "") + "</small></span>" +
        '<span class="tag ' + st[0] + '">' + st[1] + "</span>" + ic("chevR") + "</a>";
    }).join("") : '<div class="empty"><div class="ic">' + ph("tag") + "</div><h4>" + (all.length ? "Nothing here" : "No sales or coupons yet") + "</h4><p>" +
      (all.length ? "Try another tab." : "Start a flash sale to move stock this weekend, or make a code like SAVE10 for your Instagram followers.") + "</p></div>";
  }

  // ------------------------------------------------------------ editor
  function localInput(iso) { if (!iso) return ""; var d = new Date(iso); d = new Date(d.getTime() - d.getTimezoneOffset() * 60000); return d.toISOString().slice(0, 16); }
  function edit(kind, p) {
    var isNew = !p, prods = P.data.products || [];
    p = p || { kind: kind, type: "percent", value: kind === "coupon" ? 10 : 20, products: "all", startsAt: "", endsAt: kind === "sale" ? new Date(Date.now() + 24 * 3600e3).toISOString() : "", oncePerCustomer: true, shareable: false, maxUses: 0, minOrder: 0, code: "", name: "" };
    var F = { type: p.type, products: p.products === "all" ? "all" : (p.products || []).slice() };
    var coupon = kind === "coupon";
    var body =
      (coupon
        ? '<label class="field"><span>Code customers type</span><input class="input pm-codein" id="pmcode" maxlength="20" placeholder="e.g. SAVE10" value="' + esc(p.code) + '" autocapitalize="characters"><small class="faint">Letters and numbers. It works however they type it, save10 or SAVE10.</small></label>'
        : '<label class="field"><span>Name</span><input class="input" id="pmname" maxlength="60" placeholder="e.g. Weekend sale" value="' + esc(p.name) + '"><small class="faint">Only you see this.</small></label>') +
      '<div class="field"><span>Discount</span><div class="pm-disc"><div class="seg" id="pmtype"><button type="button" data-v="percent" class="' + (F.type === "percent" ? "on" : "") + '">% off</button><button type="button" data-v="amount" class="' + (F.type === "amount" ? "on" : "") + '">' + cs() + ' off</button></div>' +
        '<label class="pm-val"><input class="input num" id="pmval" inputmode="numeric" value="' + (p.value || "") + '"><em id="pmunit">' + (F.type === "percent" ? "%" : cs()) + "</em></label></div></div>" +
      '<div class="field"><span>Applies to</span><div class="seg" id="pmscope"><button type="button" data-v="all" class="' + (F.products === "all" ? "on" : "") + '">All products</button><button type="button" data-v="some" class="' + (F.products === "all" ? "" : "on") + '">Choose products</button></div>' +
        '<div class="pm-prods" id="pmprods"' + (F.products === "all" ? " hidden" : "") + ">" + (prods.length ? prods.map(function (x) {
          return '<label class="sp-check pm-p"><input type="checkbox" value="' + esc(x.key) + '"' + (F.products !== "all" && F.products.indexOf(x.key) > -1 ? " checked" : "") + '><span>' + esc(x.name) + '</span><em class="num" data-pmprice="' + x.price + '"></em></label>';
        }).join("") : '<small class="faint">Add products first.</small>') + "</div></div>" +
      '<div class="form-grid"><label class="field"><span>Starts</span><input class="input" type="datetime-local" id="pmstart" value="' + esc(localInput(p.startsAt)) + '"><small class="faint">Leave empty to start now.</small></label>' +
        '<label class="field"><span>Ends' + (coupon ? ' <em class="faint">optional</em>' : "") + '</span><input class="input" type="datetime-local" id="pmend" value="' + esc(localInput(p.endsAt)) + '"></label></div>' +
      (coupon
        ? '<div class="form-grid"><label class="field"><span>Smallest order <em class="faint">optional</em></span><input class="input num" id="pmmin" inputmode="numeric" placeholder="' + cs() + ' e.g. 20,000" value="' + (p.minOrder || "") + '"></label>' +
            '<label class="field"><span>Times it can be used <em class="faint">optional</em></span><input class="input num" id="pmmax" inputmode="numeric" placeholder="No limit" value="' + (p.maxUses || "") + '"></label></div>' +
          '<div class="pm-sw"><div class="srow"><div class="srow-t"><b>One use per customer</b><small>A customer can’t use it twice.</small></div><div class="srow-c"><button type="button" class="switch' + (p.oncePerCustomer !== false ? " on" : "") + '" role="switch" data-pmsw="oncePerCustomer"><i></i></button></div></div>' +
          '<div class="srow"><div class="srow-t"><b>' + AI() + ' can share it</b><small>She offers the code when someone asks about discounts or is unsure about the price. Off means it only works for people who already have it.</small></div><div class="srow-c"><button type="button" class="switch' + (p.shareable ? " on" : "") + '" role="switch" data-pmsw="shareable"><i></i></button></div></div></div>'
        : "") +
      '<div class="pm-prev" id="pmprev"></div>';
    var foot = (isNew ? "" : '<button type="button" class="link-danger" data-pmdel>' + ic("trash") + "Delete</button>") + '<span class="grow"></span>' +
      (isNew ? "" : '<button type="button" class="btn btn-ghost" data-pmpause>' + (p.active === false ? "Resume" : "Pause") + "</button>") +
      '<button type="button" class="btn btn-primary" data-pmsave>' + (isNew ? (coupon ? "Create code" : "Start sale") : "Save") + "</button>";
    var pn = H.panel(isNew ? (coupon ? "New coupon code" : "New flash sale") : (coupon ? "Code " + esc(p.code) : esc(p.name)),
      coupon ? "Customers type it in the chat, and it comes off their payment." : "The sale price shows everywhere until it ends.", body, foot);
    pn.classList.add("pm-panel"); D.onLeave(function () { pn.close(); });
    var SW = { oncePerCustomer: p.oncePerCustomer !== false, shareable: !!p.shareable };
    function chosen() { return F.products === "all" ? "all" : $$("#pmprods input:checked", pn).map(function (x) { return x.value; }); }
    function preview() {
      var v = parseInt(($("#pmval", pn).value || "").replace(/\D/g, ""), 10) || 0, list = chosen(), sample = prods.filter(function (x) { return list === "all" || list.indexOf(x.key) > -1; });
      $$("[data-pmprice]", pn).forEach(function (e) { var pr = +e.dataset.pmprice; e.textContent = v ? m(pr) + " → " + m(Math.max(0, pr - (F.type === "percent" ? Math.round(pr * Math.min(v, 90) / 100) : Math.min(v, pr)))) : m(pr); });
      var x = sample[0], box = $("#pmprev", pn);
      if (!x || !v) { box.innerHTML = ""; return; }
      var np = Math.max(0, x.price - (F.type === "percent" ? Math.round(x.price * Math.min(v, 90) / 100) : Math.min(v, x.price)));
      box.innerHTML = '<span class="st-lic">' + ph("tag") + "</span><span><b>" + esc(x.name) + '</b><small><s class="num">' + m(x.price) + '</s> <b class="num">' + m(np) + "</b>" + (sample.length > 1 ? " and " + (sample.length - 1) + " more" : "") + "</small></span>";
    }
    $$("#pmtype button", pn).forEach(function (b) { b.onclick = function () { F.type = b.dataset.v; $$("#pmtype button", pn).forEach(function (x) { x.classList.toggle("on", x === b); }); $("#pmunit", pn).textContent = F.type === "percent" ? "%" : cs(); preview(); }; });
    $$("#pmscope button", pn).forEach(function (b) { b.onclick = function () { F.products = b.dataset.v === "all" ? "all" : chosen() === "all" ? [] : chosen(); if (b.dataset.v !== "all") F.products = []; $$("#pmscope button", pn).forEach(function (x) { x.classList.toggle("on", x === b); }); $("#pmprods", pn).hidden = b.dataset.v === "all"; preview(); }; });
    $("#pmprods", pn).addEventListener("change", preview);
    $("#pmval", pn).addEventListener("input", preview);
    $$("[data-pmsw]", pn).forEach(function (b) { b.onclick = function () { var on = !b.classList.contains("on"); b.classList.toggle("on", on); b.setAttribute("aria-checked", on); SW[b.dataset.pmsw] = on; }; });
    var codeIn = $("#pmcode", pn); if (codeIn) codeIn.addEventListener("input", function () { var c = codeIn.selectionStart; codeIn.value = codeIn.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ""); try { codeIn.setSelectionRange(c, c); } catch (e) {} });
    preview();
    function toIso(id) { var v = $(id, pn).value; return v ? new Date(v).toISOString() : ""; }
    $("[data-pmsave]", pn).onclick = function () {
      var btn = this, body2 = { id: isNew ? undefined : p.id, kind: kind, type: F.type, value: parseInt(($("#pmval", pn).value || "").replace(/\D/g, ""), 10) || 0, products: chosen(), startsAt: toIso("#pmstart"), endsAt: toIso("#pmend") };
      if (coupon) { body2.code = $("#pmcode", pn).value; body2.minOrder = parseInt(($("#pmmin", pn).value || "").replace(/\D/g, ""), 10) || 0; body2.maxUses = parseInt(($("#pmmax", pn).value || "").replace(/\D/g, ""), 10) || 0; body2.oncePerCustomer = SW.oncePerCustomer; body2.shareable = SW.shareable; }
      else body2.name = $("#pmname", pn).value;
      btn.disabled = true;
      post("/api/promos", body2).then(function () {
        pn.close(); D.toast(isNew ? (coupon ? "Code created" : "Sale started") : "Saved");
        return load(true).then(function () { if (D.route() === "promos") { if (D.param()) location.hash = "#promos"; else PG.promos($("#page")); } });
      }).catch(function (e) { btn.disabled = false; D.toast(e.message); });
    };
    var del = $("[data-pmdel]", pn);
    if (del) del.onclick = function () {
      H.confirmDlg("Delete " + (coupon ? "code " + p.code : p.name) + "?", coupon ? "Customers who type it won’t get a discount any more. Paid orders keep theirs." : "Prices go back to normal straight away. Paid orders keep their sale price.", "Delete").then(function (ok) {
        if (!ok) return;
        post("/api/promos/" + p.id + "/delete", {}).then(function () { pn.close(); D.toast("Deleted"); return load(true).then(function () { location.hash = "#promos"; PG.promos($("#page")); }); }).catch(function (e) { D.toast(e.message); });
      });
    };
    var pz = $("[data-pmpause]", pn);
    if (pz) pz.onclick = function () {
      var resume = p.active === false;
      post("/api/promos/" + p.id + "/" + (resume ? "resume" : "pause"), {}).then(function () { pn.close(); D.toast(resume ? "Back on" : "Paused"); return load(true).then(function () { location.hash = "#promos"; PG.promos($("#page")); }); }).catch(function (e) { D.toast(e.message); });
    };
  }

  document.addEventListener("click", function (e) {
    if (D.route() !== "promos") return;
    var n = e.target.closest("[data-pmnew]"); if (n) { edit(n.getAttribute("data-pmnew")); return; }
    var t = e.target.closest("[data-pmtab]"); if (t) { P.tab = t.getAttribute("data-pmtab"); draw(); return; }
    var o = e.target.closest("[data-pmopen]");
    if (o) { e.preventDefault(); var p = (P.data.promos || []).find(function (x) { return x.id === o.getAttribute("data-pmopen"); }); if (p) edit(p.kind, p); }
  });
})();
