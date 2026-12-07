/* Stafly.AI dashboard — DEMO MODE (?demo=1)
   --------------------------------------------------------------------------
   Opens the dashboard against a fully synthetic 90-day story for "Demo
   Store", Lagos. NOTHING here is fetched from, or written to, the database:
   app.js intercepts every api() call in demo mode and answers from this
   generator, so real customer names and phone numbers can never appear on a
   shown screen. The whole dataset is seeded (mulberry32) so a client sees
   the exact same story on every page, every refresh — and normal mode is
   completely untouched (this file is dormant unless app.js calls it). */
(function () {
  "use strict";

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  var rnd = mulberry32(20260929);
  function ri(a, b) { return a + Math.floor(rnd() * (b - a + 1)); }
  function rf(a, b) { return a + rnd() * (b - a); }
  function chance(p) { return rnd() < p; }
  function pick(arr) { return arr[Math.floor(rnd() * arr.length)]; }

  // ---------- the catalogue (Nigerian food, ₦1,500 – ₦35,000) ----------
  var PRODUCTS = {
    jollof:     { name: "Spicy jollof rice",           price: 3200,  cat: "Ready meals", blurb: "Smoky party-style jollof with fried plantain" },
    fried_rice: { name: "Nigerian fried rice",         price: 3800,  cat: "Ready meals", blurb: "Loaded with liver bits and veggies" },
    ofada:      { name: "Ofada rice & ayamase",        price: 4500,  cat: "Ready meals", blurb: "Green pepper sauce, assorted meat" },
    amala:      { name: "Amala + ewedu + gbegiri",     price: 4800,  cat: "Swallow",     blurb: "Served with assorted meat" },
    egusi:      { name: "Egusi + pounded yam",         price: 5200,  cat: "Swallow",     blurb: "Fresh-ground melon seed soup" },
    goat_pepper:{ name: "Goat pepper soup",            price: 6000,  cat: "Soups",       blurb: "Native spices, point-and-kill flavor" },
    suya:       { name: "Beef suya",                   price: 4500,  cat: "Grills",      blurb: "Spicy yaji-coated, sliced to order" },
    chicken:    { name: "Whole grilled chicken",       price: 12500, cat: "Grills",      blurb: "Charcoal-grilled, feeds 2–3" },
    chops:      { name: "Small chops platter",         price: 15000, cat: "Platters",    blurb: "Puff-puff, samosa, spring rolls, gizzard" },
    party_tray: { name: "Party tray (50 pieces)",      price: 32000, cat: "Platters",    blurb: "Mixed grills for small parties" },
    zobo:       { name: "Zobo drink (71cl)",           price: 1800,  cat: "Drinks",      blurb: "Chilled hibiscus with ginger" },
    kunu:       { name: "Kunu aya (50cl)",             price: 1500,  cat: "Drinks",      blurb: "Tigernut drink, unsweetened option" }
  };
  var KEYS = Object.keys(PRODUCTS);
  // per-product popularity (drives sold-count allocation)
  var POP = { jollof: .17, fried_rice: .15, ofada: .11, amala: .1, egusi: .09, goat_pepper: .08, suya: .09, chicken: .07, chops: .06, party_tray: .03, zobo: .04, kunu: .01 };

  // ---------- 90 days of conversation traffic ----------
  // chats/day: ~3 growing to ~12, Fridays x1.4, Saturdays x1.55, gentler Sun/Mon.
  function iso(d) { return d.toISOString().slice(0, 10); }
  var DAYS = [];               // oldest -> newest (today last)
  var totalChats = 0, totalOrders = 0, totalRevenue = 0;
  for (var i = 89; i >= 0; i--) {
    var d = new Date(); d.setDate(d.getDate() - i);
    var grow = 3 + (12 - 3) * Math.sin((89 - i) / 89 * Math.PI * 0.62);
    var wd = d.getDay();
    var wmul = wd === 6 ? 1.55 : wd === 5 ? 1.4 : wd === 0 ? 0.95 : wd === 1 ? 0.8 : 1;
    var chats = Math.max(1, Math.round(grow * wmul * rf(0.82, 1.22)));
    var conv = rf(0.45, 0.50);                          // his band: 45–50%
    var orders = Math.max(1, Math.round(chats * conv));
    // avg ticket: one or two items weighted to bestsellers + delivery
    var ticket = 0, nItems = ri(1, 2);
    for (var n = 0; n < nItems; n++) {
      var acc = 0, t = rnd();
      for (var k of KEYS) { acc += POP[k]; if (t <= acc) { ticket += PRODUCTS[k].price; break; } }
    }
    ticket += pick([2500, 2500, 3500, 4000]);           // delivery Lagos/Ogun/Oyo
    var revenue = Math.round(orders * ticket / 100) * 100;
    DAYS.push({ date: iso(d), chats: chats, orders: orders, revenue: revenue, newCustomers: Math.max(1, Math.round(chats * 0.62)), wd: wd });
    totalChats += chats; totalOrders += orders; totalRevenue += revenue;
  }
  function last(n, offset) { return DAYS.slice(89 - (offset || 0) - n + 1, 90 - (offset || 0)); }
  function trend(n, offset) { return last(n, offset).map(function (d) { return { date: d.date, revenue: d.revenue, orders: d.orders }; }); }

  // per-product sold + revenue (allocated from the true order stream)
  var sales = {}, revenueByProduct = {};
  for (var k of KEYS) { sales[k] = Math.round(totalOrders * POP[k]); revenueByProduct[k] = sales[k] * PRODUCTS[k].price; }
  var bestSellers = KEYS.map(function (k) { return { key: k, name: PRODUCTS[k].name, sold: sales[k], revenue: revenueByProduct[k] }; })
    .sort(function (a, b) { return b.sold - a.sold; }).slice(0, 7);

  // weekday averages, Monday-first
  var wdOrders = [0, 0, 0, 0, 0, 0, 0], wdRevenue = [0, 0, 0, 0, 0, 0, 0], wdN = [0, 0, 0, 0, 0, 0, 0];
  for (var dd of DAYS) { var m = (dd.wd + 6) % 7; wdOrders[m] += dd.orders; wdRevenue[m] += dd.revenue; wdN[m]++; }
  for (m = 0; m < 7; m++) { wdOrders[m] = Math.round(wdOrders[m] / wdN[m]); wdRevenue[m] = Math.round(wdRevenue[m] / wdN[m] / 100) * 100; }

  // ---------- invented customers (synthetic names + obviously fake phones) ----------
  var NAMES = [
    ["Chidinma Eze", "Can I still get jollof for 12 people tomorrow?"],
    ["Ahmed Musa", "Send me the party tray gate fee"],
    ["Folake Adeyemi", "Is the goat pepper soup very spicy?"],
    ["Ngozi Iwu", "Add 2 packs of fried rice to my order"],
    ["Segun Balogun", "Do you deliver to Magodo?"],
    ["Halima Abubakar", "How much is delivery to Abeokuta?"],
    ["Ikechukwu Nwosu", "The suya last week was 🔥"],
    ["Bolanle Akindele", "Please when are you opening on Saturday?"],
    ["Damilola Fashola", "Order received. That amala was plenty!"],
    ["Yetunde Ojo", "Do you have kunu without sugar?"],
    ["Emeka Nwankwo", "I want to book the party tray for the 12th"],
    ["Kemi Adesanya", "Is today\u2019s egusi fresh?"]
  ];
  function fakePhone(i) { return "234800" + String(100000 + i * 137).slice(0, 6); }
  var CUSTOMERS = NAMES.map(function (nm, i) {
    var d = new Date(); d.setDate(d.getDate() - ri(0, i < 4 ? 2 : 40)); d.setHours(ri(8, 21), ri(0, 59), 0, 0);
    // R401: two fresh handovers so the new Home shows real "Needs you" rows (40 min and 5 h old)
    if (i < 2) d = new Date(Date.now() - (i === 0 ? 40 : 300) * 60000);
    var first = new Date(d); first.setDate(first.getDate() - ri(2, 60));
    return {
      phone: fakePhone(i + 1), channel: "whatsapp", wa_name: nm[0],
      first_contact: first.toISOString(), last_contact: d.toISOString(), last_activity: d.toISOString(),
      message_count: String(ri(4, 62)),
      last_message_role: i < 2 ? "user" : (chance(.7) ? "assistant" : "user"),
      last_message_preview: nm[1], paused: i < 2 ? "yes" : "",
    };
  });
  CUSTOMERS.sort(function (a, b) { return new Date(b.last_activity) - new Date(a.last_activity); });

  var waiting = CUSTOMERS.filter(function (c) { return c.last_message_role === "user"; })
    .sort(function (a, b) { return new Date(b.last_contact) - new Date(a.last_contact); }).slice(0, 5);
  var waitingOut = waiting.map(function (c) {
    return { phone: c.phone, wa_name: c.wa_name, preview: c.last_message_preview, last_contact: c.last_contact, paused: c.paused === "yes" };
  });

  var PROFILE = {
    businessName: "Demo Store", contactName: "Demo Owner",
    tagline: "Nigerian food, cooked fresh daily in Lagos", about: "",
    location: "Lekki, Lagos", avatarUrl: "", coverUrl: "",
    businessType: "goods", createdAt: "2026-05-04T09:00:00.000Z", setupDismissed: true
  };

  var today = DAYS[DAYS.length - 1];
  var stats = {
    totalCustomers: 214, activeToday: last(3).reduce(function (s, d) { return s + d.chats; }, 0) > 20 ? 2 : 1,
    pausedNow: 1, paymentsToday: today.orders, revenueTodayNaira: today.revenue
  };

  var NIGERIA_STATES = [
    { slug: "lagos", name: "Lagos" }, { slug: "abuja-fct", name: "Abuja (FCT)" }, { slug: "oyo", name: "Oyo" },
    { slug: "ogun", name: "Ogun" }, { slug: "rivers", name: "Rivers" }, { slug: "kano", name: "Kano" },
    { slug: "kaduna", name: "Kaduna" }, { slug: "enugu", name: "Enugu" }, { slug: "delta", name: "Delta" },
    { slug: "anambra", name: "Anambra" }, { slug: "ondo", name: "Ondo" }
  ];

  var CATALOG = {
    products: {}, sales: {}, revenue: {},
    deliveryStates: { lagos: 2500, ogun: 3500, oyo: 4000 }, deliveryDefaultFee: 5000,
    nigeriaStates: NIGERIA_STATES,
    bankDetails: { bankName: "Demo Bank", accountNumber: "0000000000", accountName: "Demo Store" }, bankDetails2: null
  };
  for (k of KEYS) {
    CATALOG.products[k] = { name: PRODUCTS[k].name, price: PRODUCTS[k].price, imageUrl: "", hasOwnPhoto: false, description: PRODUCTS[k].blurb, category: PRODUCTS[k].cat };
    CATALOG.sales[k] = sales[k]; CATALOG.revenue[k] = revenueByProduct[k];
  }

  var catalogueSummary = {
    total: KEYS.length, missingPhoto: KEYS.length, missingPrice: 0, missingCategory: 0,
    topProducts: bestSellers.slice(0, 5).map(function (b) { return { key: b.key, name: b.name, price: PRODUCTS[b.key].price, image: "", hasOwnPhoto: false, sold: b.sold, revenue: b.revenue }; })
  };

  // ---------- endpoint bodies ----------
  function analytics(n) {
    n = Math.min(365, Math.max(7, parseInt(n, 10) || 7));
    var span = trend(n), prev = trend(n, n);
    var prevRevenue = prev.reduce(function (s, t) { return s + t.revenue; }, 0);
    var prevOrders = prev.reduce(function (s, t) { return s + t.orders; }, 0);
    return {
      span: n, trend: span, bestSellers: bestSellers,
      previous: { revenue: prevRevenue, orders: prevOrders, hasData: prevRevenue > 0 },
      weekday: { orders: wdOrders, revenue: wdRevenue },
      customers: { new: 34, returning: 6, handledByOwner: 3, total: 214 },
      conversion: { totalCustomers: 214, paidCustomers: 101, conversionPct: 47.2 },
      hours: { hasData: true,
        messages: [3,2,1,1,0,1,4,9,14,18,21,24,26,22,19,21,25,30,36,41,38,29,17,8].map(function (v) { return Math.round(v * n / 7); }),
        orders: [0,0,0,0,0,0,1,2,3,5,6,7,8,6,5,6,8,9,11,13,12,9,5,2].map(function (v) { return Math.round(v * n / 7); }) },
      amara: { replies: Math.round(n * 61), repliesNight: Math.round(n * 14), handoffs: Math.round(n * 1.3), followups: Math.round(n * 1.1), recovered: Math.round(n * 0.3), recoveredAmount: Math.round(n * 4100), ordersPaid: Math.round(n * 3.4) },
      leaks: {
        links: { n: Math.round(n * 4.6), amount: Math.round(n * 61000), hasData: true }, paid: { n: Math.round(n * 3.4), amount: Math.round(n * 45500) },
        followups: { sent: Math.round(n * 1.1), recovered: Math.round(n * 0.3), recoveredAmount: Math.round(n * 4100) },
        open: { n: 3, amount: 41900, list: [
          { ref: "DEMO-031", phone: fakePhone(3), name: "Chidinma Okafor", item: "Goat pepper soup \u00D7 2", amount: 18400, createdAt: Date.now() - 3 * 3600000, reminded: true },
          { ref: "DEMO-032", phone: fakePhone(7), name: "Tunde Bakare", item: "Spicy jollof rice", amount: 14900, createdAt: Date.now() - 9 * 3600000, reminded: false },
          { ref: "DEMO-033", phone: fakePhone(11), name: "", item: "Small chops platter", amount: 8600, createdAt: Date.now() - 20 * 3600000, reminded: true } ] },
        refunds: { n: n >= 30 ? 2 : 1, amount: n >= 30 ? 21300 : 6400 }, voids: { n: n >= 30 ? 1 : 0, amount: n >= 30 ? 12400 : 0 }
      }
    };
  }

  function home() {
    return {
      profile: PROFILE, stats: stats,
      week: last(7).map(function (d) { return { date: d.date, newCustomers: d.newCustomers, revenue: d.revenue, orders: d.orders }; }),
      newThisWeek: last(7).reduce(function (s, d) { return s + d.newCustomers; }, 0),
      weekPrior: last(7, 7).map(function (d) { return { date: d.date, newCustomers: d.newCustomers, revenue: d.revenue, orders: d.orders }; }),
      waiting: waitingOut, waitingTotal: waitingOut.length, takeoverTotal: 1,
      recent: CUSTOMERS.slice(0, 6).map(function (c) {
        return { phone: c.phone, wa_name: c.wa_name, preview: c.last_message_preview, last_contact: c.last_contact, role: c.last_message_role === "assistant" ? "amara" : "user", paused: c.paused === "yes" };
      }),
      catalogue: catalogueSummary,
      connection: { connected: true, alertsTo: "", suspended: false }
    };
  }

  function dashboardData() {
    return { stats: stats, customers: CUSTOMERS, amaraActive: [] };
  }

  function conversation(phone) {
    var c = CUSTOMERS.filter(function (x) { return x.phone === phone; })[0] || CUSTOMERS[0];
    var t0 = Date.now() - 1000 * 60 * 47;
    var at = function (mins) { return t0 + mins * 60000; };
    var history = [
      { role: "user", content: "Good afternoon! Are you still open today?", at: at(0) },
      { role: "assistant", content: "Good afternoon! Yes, we\u2019re open and taking orders until 9pm. What can I get for you?", at: at(2) },
      { role: "user", content: "Please I want 2 packs of jollof rice and one goat pepper soup", at: at(6) },
      { role: "assistant", content: "Nice choice! That\u2019s 2 \u00D7 Spicy jollof rice (\u20A63,200 each) and 1 \u00D7 Goat pepper soup (\u20A66,000) \u2014 \u20A612,400 altogether. Would you like it delivered?", at: at(8) },
      { role: "user", content: "Yes please, to Lekki Phase 1", at: at(14) },
      { role: "assistant", content: "Delivery to Lekki Phase 1 is \u20A62,500, coming to \u20A614,900 total. I\u2019ve created order #DEMO-014 and sent a payment link. Pay when you can, and I\u2019ll get it moving!", at: at(16) },
      { role: "user", content: "Paid ✅", at: at(21) },
      { role: "assistant", content: "Payment received, thank you! Your order is on the fire now \u2014 the rider will call when he\u2019s close. Enjoy! 🍽️", at: at(23) }
    ];
    return { history: history, customer: { phone: c.phone, wa_name: c.wa_name, note: "", paused: c.paused, first_contact: c.first_contact, last_contact: c.last_contact, interests: PRODUCTS.jollof.name }, statuses: {} };
  }

  // ---------- receipts over the most recent paid days ----------
  var RECEIPT_METHODS = { paystack: "Paystack", transfer: "Bank transfer", cash: "Cash", pos: "POS", other: "Other" };
  function receipts() {
    var out = [];
    var methods = ["paystack", "transfer", "paystack", "cash", "paystack", "pos", "transfer", "cash"];
    for (var i = 0; i < 10; i++) {
      var day = DAYS[89 - i * 2], cust = pick(NAMES), pid = pick(KEYS), qty = ri(1, 3);
      var price = PRODUCTS[pid].price * qty, fee = pick([2500, 2500, 3500, 4000]);
      var paid = new Date(day.date + "T" + String(ri(9, 20)).padStart(2, "0") + ":" + String(ri(10, 59)) + ":11.000Z");
      out.push({
        id: "DS-" + String(99 - i).padStart(4, "0"), token: "demo_" + i, createdAt: paid.getTime(), paidAt: paid.toISOString(),
        source: methods[i % methods.length], status: "valid",
        customer: { name: cust[0], phone: fakePhone(i + 40) },
        items: [{ key: pid, name: PRODUCTS[pid].name, qty: qty, price: PRODUCTS[pid].price }],
        delivery: { label: "Delivery (Lagos)", fee: fee },
        subtotal: price, total: price + fee, method: methods[i % methods.length],
        reference: "demo_" + (i + 1001), note: "", counted: true,
        sent: { at: paid.toISOString(), ok: true }, path: "/r/demo_" + i
      });
    }
    var totalSum = out.reduce(function (s, r) { return s + r.total; }, 0);
    return {
      receipts: out,
      settings: { autoSend: true, prefix: "DS", footer: "Thank you for choosing Demo Store! This demo business would love to serve you again.", color: "#7551DC", showLocation: true },
      stats: { count: out.length, total: totalSum, monthCount: out.length, monthTotal: totalSum, sent: out.length, auto: out.length },
      prefix: "DS",
      colors: ["#7551DC", "#6A45D6", "#22C55E", "#F59E0B", "#EF4444", "#0EA5E9", "#14B8A6", "#A78BFA"],
      methods: RECEIPT_METHODS
    };
  }

  function shop() {
    var cats = {}; for (k of KEYS) cats[k] = PRODUCTS[k].cat;
    return {
      settings: { enabled: true, slug: "demostore", headline: "Good Nigerian food, delivered hot anywhere in Lagos", about: "Demo Store cooks the jollof people argue about. Ask Amara anything, any hour.", whatsapp: "2348000000001", showChat: true, color: "#7551DC", categories: cats },
      defaults: { enabled: false, slug: "demo", headline: PROFILE.tagline, about: "", whatsapp: "", showChat: true, color: "#7551DC", categories: {} },
      sellerId: "demo", url: location.origin + "../next/",
      stats: { views: 921, orders: trend(7).reduce(function (s, t) { return s + t.orders; }, 0), daily: trend(7).map(function (t) { return { date: t.date, views: Math.round(t.orders * rf(4, 7)), orders: t.orders }; }) },
      catalog: { products: KEYS.length, offerings: 0 },
      items: KEYS.map(function (k) { return { key: k, name: PRODUCTS[k].name, price: PRODUCTS[k].price, category: PRODUCTS[k].cat }; }),
      bookable: false
    };
  }

  var TELEGRAM = { connected: false, botUsername: "", botId: null, channelOn: false, notifyOrders: true, notifyBookings: true, notifyNeedsYou: true, linked: false, ownerName: "", linkCode: "", webhookUrl: "", webhookOk: false, log: [], base: location.origin };

  // ---------- router ----------
  window.__DEMO = {
    json: function (path) {
      var parts = path.split("?"), p = parts[0], q = new URLSearchParams(parts[1] || "");
      switch (p) {
        case "/api/home": return home();
        case "/api/dashboard-data": return dashboardData();
        case "/api/analytics": return analytics(q.get("days"));
        case "/api/conversation": return conversation(q.get("phone"));
        case "/api/activity": return { amaraActive: [] };
        case "/api/profile": return PROFILE;
        case "/api/catalog": return CATALOG;
        case "/api/receipts": return receipts();
        case "/api/bookable": return { offerings: {}, weeklyAvailability: [], blockedDates: [], bookings: [] };
        case "/api/bookable/availability": return { slots: [] };
        case "/api/telegram/settings": return TELEGRAM;
        case "/api/shop": return shop();
        case "/api/shop/check-slug": return { ok: true, available: false, slug: q.get("slug") || "" };
        default: return undefined; // anything else falls through to the real server (read-only)
      }
    }
  };
})();

/* TEST PAGE ONLY. A plain file host has no server, so the few read calls that demo mode
   normally passes to the server are answered here: same shapes as the server, Demo Store data. */
(function () {
  "use strict";
  if (!window.__DEMO) return;
  var base = window.__DEMO.json;
  function prods() { var c = base("/api/catalog") || { products: {} }, out = []; for (var k in c.products) out.push({ key: k, p: c.products[k] }); return out; }
  function week() { var out = [], i, d; for (i = 6; i >= 0; i--) { d = new Date(); d.setDate(d.getDate() - i); out.push({ date: d.toISOString().slice(0, 10), chats: 0, messages: 0 }); } return out; }
  function chat() { return { enabled: false, theme: "classic", color: "#7551DC", mode: "light", header: "solid", shape: "round", icon: "chat", position: "right", label: "Chat with us", showLabel: true, greeting: "Hi there 👋 I'm Amara from Demo Store. Ask me about prices, delivery or anything in stock, I reply instantly.", quickReplies: ["What do you sell?", "How much is delivery?", "How do I pay?"], whatsapp: "", showWhatsApp: true }; }
  var EXTRA = {
    "/api/ads": function () { return { ads: [], windowDays: 28 }; },
    "/api/amara-knowledge": function () { return { knowledge: { name: "Amara", about: "", policies: "", faqs: [], hours: "", location: "", tone: "friendly", never: "", voice: "Aoede", fuPay: true, fuNudge: true, brief: true }, facts: { products: prods().length, offerings: 0, deliveryStates: 3, bank: true, bookable: false } }; },
    "/api/broadcasts": function () { return { templates: [], broadcasts: [], counts: { all: 0, paid: 0, recent: 0, starred: 0, optedOut: 0 }, connected: false, waba: true }; },
    "/api/courier": function () { return { chowKey: false, chowEnd: "", on: false, hasKey: false, platformKey: false, keyEnd: "", sandbox: false, pickup: "", pickupName: "Demo Store", pickupPhone: "", pickupEmail: "", pickupOk: false, ready: false, categoryId: 98246239, weight: 1, markup: 0, categories: [] }; },
    "/api/integrations/notify": function () { return { ids: [] }; },
    "/api/meta-dm": function () { return { connected: false, pageName: "", pageId: "", igUsername: "", hasIg: false, fbOn: false, igOn: false, connectedAt: "", pending: null, appReady: false }; },
    "/api/paymethod": function () { return { provider: "", keyEnd: "", test: false, at: "", currency: "NGN", staflyPaystack: false, hooks: { paystack: location.origin + "/paystack-webhook/demo", flutterwave: location.origin + "/flutterwave-webhook/demo" } }; },
    "/api/payouts": function () { return { payout: { set: false }, settlements: [], paid: [], paystackOn: false, testMode: false }; },
    "/api/payouts/banks": function () { return { banks: [] }; },
    "/api/promos": function () { return { promos: [], products: prods().map(function (x) { return { key: x.key, name: x.p.name, price: x.p.price }; }) }; },
    "/api/reviews": function () { return { reviews: [], stats: { all: 0, shown: 0, avg: 0, allAvg: 0, waiting: 0 } }; },
    "/api/web-orders": function () { return { orders: [] }; },
    "/api/webchat": function () { return { settings: chat(), sellerId: "demo", colors: ["#7551DC", "#BC4B2A", "#4F46E5", "#0D9488", "#2563EB", "#E11D48", "#D97706", "#17171C"], stats: { chats: 0, messages: 0, handoffs: 0, daily: week() }, defaults: chat() }; },
    "/api/shop/search": function () {
      var pr = base("/api/profile") || {}, sh = base("/api/shop") || { settings: {} }, st = sh.settings || {};
      var items = prods().map(function (x) { return { key: x.key, name: x.p.name, price: x.p.price, was: 0, desc: x.p.description || "", cat: x.p.category || "", img: "", imgs: [], soldOut: false }; });
      var profile = { businessName: pr.businessName || "Demo Store", contactName: pr.contactName || "", tagline: pr.tagline || "", about: pr.about || "", location: pr.location || "", avatarUrl: "", coverUrl: "", businessType: "goods", createdAt: pr.createdAt || "", setupDismissed: true, testedChat: false, approval: "approved", assistantName: "Amara", currency: "NGN" };
      return {
        feed: { sellerId: "demo", businessName: profile.businessName, headline: st.headline || profile.tagline, about: st.about || "", avatar: "", cover: "", location: profile.location, whatsapp: "", reach: "both", shopUrl: "", chat: false, bookable: false, cur: { sym: "₦", loc: "en-NG" }, defaultFee: 2500, campusFee: null, pickup: false, area: "", spot: "", pin: "", followers: 0, hours: null, cats: [], reviews: { count: 0, avg: 0, latest: [] }, items: items, live: [] },
        settings: { enabled: true, slug: st.slug || "demostore", headline: st.headline || profile.tagline, about: st.about || "", whatsapp: "", showChat: true, reach: "both", campusFee: null, pickup: false, area: "", spot: "", pin: "", color: "#7551DC", categories: {} },
        profile: profile, hours: null, chatOn: false, approved: true
      };
    }
  };
  window.__DEMO.json = function (path) {
    var r = base(path); if (r !== undefined) return r;
    var p = String(path).split("?")[0];
    if (Object.prototype.hasOwnProperty.call(EXTRA, p)) return EXTRA[p]();
    console.warn("demo: no answer for", path);
    return Promise.reject(new Error("Not part of this preview"));
  };
})();
