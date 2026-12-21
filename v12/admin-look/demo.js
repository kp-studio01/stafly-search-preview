/* Test link only: made-up shops, orders and team, answered in the browser.
   Nothing here reaches a server. Changes last until the page reloads. */
(function () {
  var now = Date.now(), M = 60000, H = 60 * M, D = 24 * H;
  function iso(t) { return new Date(t).toISOString(); }
  function steps(done) { var all = [["products", "Products"], ["delivery", "Delivery fees"], ["bank", "Bank account"], ["test", "Test chat"], ["whatsapp", "WhatsApp"]]; return { done: done, total: 5, ready: done === 5, steps: all.map(function (x, i) { return { id: x[0], t: x[1], ok: i < done }; }) }; }
  function shop(id, name, st, o) {
    return Object.assign({ sellerId: id, own: false, businessName: name, contactName: "", email: "", ownerPhone: "", businessType: "goods", location: "", createdAt: iso(now - 20 * D), status: st, approval: st === "review" ? "review" : st === "setup" ? "none" : "approved",
      reviewRequestedAt: "", approvedAt: iso(now - 18 * D), note: "", whatsapp: st === "live" || st === "paused", phoneNumberId: st === "live" ? "PNID_" + id.toUpperCase() : "", waExpiresAt: "", waNumber: "", setup: steps(st === "live" || st === "paused" ? 5 : st === "review" ? 5 : 2),
      replies30: 0, orders30: 0, sales30: 0, payout: null, waMonth: { replies: 0, templates: 0, free: 1000, saving: false, style: "auto" } }, o || {});
  }
  var sellers = [
    shop("seller1", "Foodhunt", "live", { kind: "food", tagline: "Test shop on Stafly", own: true, email: "hello@foodhunt.test", ownerPhone: "2348000000101", location: "Moremi Hall", replies30: 412, orders30: 61, sales30: 186500, setup: steps(5), payout: { bankName: "GTBank", accountEnd: "4821" } }),
    shop("mamatee", "Mama Tee's Kitchen", "live", { kind: "food", rating: { count: 126, avg: 4.8 }, tagline: "Party jollof, every afternoon", logo: "shop-logo.jpg", cover: "shop-cover.jpg", contactName: "Tolani Ade", email: "mamatee@example.test", ownerPhone: "2348000000102", location: "Awolowo Hall", replies30: 268, orders30: 47, sales30: 143200, payout: { bankName: "Opay", accountEnd: "1190" }, note: "Busiest at lunch. Asked about group orders." }),
    shop("glow", "Glow by Tolu", "live", { kind: "beauty", rating: { count: 31, avg: 4.9 }, tagline: "Lashes and nails in Moremi", businessType: "bookable", contactName: "Tolu Bello", email: "glow@example.test", ownerPhone: "2348000000103", location: "Moremi Hall", replies30: 96, orders30: 9, sales30: 52000 }),
    shop("prints", "Campus Prints", "live", { kind: "printing", rating: { count: 12, avg: 4.6 }, contactName: "Seyi Ojo", email: "prints@example.test", ownerPhone: "2348000000104", location: "SUB", replies30: 51, orders30: 18, sales30: 23400 }),
    shop("gadgets", "Kunle Gadgets", "review", { kind: "gadgets", tagline: "Chargers, earpieces and phone repairs", contactName: "Kunle Ajayi", email: "kunle@example.test", ownerPhone: "2348000000105", location: "Fajuyi Hall", reviewRequestedAt: iso(now - 40 * M), approvedAt: "", createdAt: iso(now - 2 * D) }),
    shop("adire", "Adire Threads", "review", { kind: "fashion", contactName: "Bisola Ade", email: "adire@example.test", ownerPhone: "2348000000106", location: "Mozambique Hall", reviewRequestedAt: iso(now - 3 * H), approvedAt: "", createdAt: iso(now - 4 * D) }),
    shop("sweet", "Sweet Tooth Bakes", "setup", { kind: "food", email: "sweettooth@example.test", approvedAt: "", createdAt: iso(now - 1 * D) }),
    shop("cuts", "Fresh Cuts Barbers", "paused", { kind: "services", businessType: "bookable", contactName: "Femi Ola", email: "cuts@example.test", ownerPhone: "2348000000107", location: "Angola Hall", replies30: 12 })
  ];
  var SH = {}; sellers.forEach(function (s) { SH[s.sellerId] = s; });
  function order(ref, sid, buyer, phone, items, fee, stage, paidAgo, o) {
    var paid = now - paidAgo, tl = [{ s: "placed", at: iso(paid - 2 * M) }, { s: "paid", at: iso(paid) }];
    var at = { accepted: 6 * M, ready: 25 * M, on_the_way: 30 * M, delivered: 48 * M, declined: 9 * M };
    ["accepted", "ready", "on_the_way", "delivered"].forEach(function (k) { if (stage === k || (stage === "delivered" && k !== "delivered" && k !== "ready") || (stage === "on_the_way" && k === "accepted") || (stage === "ready" && k === "accepted")) tl.push({ s: k, at: iso(paid + at[k]) }); });
    if (stage === "declined") tl.push({ s: "declined", at: iso(paid + at.declined) });
    tl.sort(function (a, b) { return Date.parse(a.at) - Date.parse(b.at); });
    var total = fee; items.forEach(function (i) { total += i.price * i.qty; });
    return Object.assign({ ref: ref, sid: sid, shop: SH[sid].businessName, buyer: buyer, phone: phone, hall: "", pickup: false, note: "", items: items, total: total, fee: fee, status: "paid", stage: stage, paidVia: "card", group: "",
      createdAt: iso(paid - 2 * M), paidAt: iso(paid), timeline: stage === "pending" ? [tl[0]] : tl }, o || {});
  }
  var J = function (n, p, q) { return { name: n, price: p, qty: q || 1 }; };
  var orders = [
    order("SW-MAMATEE-Q7R2KD", "mamatee", "Chidera Okafor", "2348030000201", [J("Jollof rice and chicken", 2500, 2)], 300, "paid", 24 * M, { hall: "Moremi Hall", note: "Spot: Block C, Room 12 | Pin: https://maps.google.com/?q=7.51960,4.52290 | Extra pepper, please" }),
    order("SW-SELL-H4M8NA", "seller1", "Ifeoluwa Ade", "2348030000202", [J("Fried rice and turkey", 3000)], 300, "accepted", 2 * H + 10 * M, { hall: "Fajuyi Hall", note: "Spot: Block 4, Room 210" }),
    order("SW-MAMATEE-B3C9LP", "mamatee", "Bisi Lawal", "2348030000203", [J("Ofada rice and ayamase", 3500)], 300, "declined", 70 * M, { hall: "Mozambique Hall", paidVia: "transfer" }),
    order("SW-PRINTS-T6W1ZE", "prints", "Kunle Bello", "2348030000204", [J("Printing per page", 50, 40)], 0, "ready", 35 * M, { pickup: true }),
    order("SW-SELL-K2D5RU", "seller1", "Tolu Adeyemi", "2348030000205", [J("Jollof rice and chicken", 2500), J("Bottled water", 200, 2)], 300, "on_the_way", 22 * M, { hall: "Awolowo Hall", note: "Spot: Block 2, Room 8 | Call when you reach the gate" }),
    order("SW-GLOW-N8P4AX", "glow", "Amaka Eze", "2348030000206", [J("Classic lash", 8000)], 0, "accepted", 3 * H, { pickup: true }),
    order("SW-MAMATEE-F1G7HS", "mamatee", "Femi Johnson", "2348030000207", [J("White rice and stew", 2000)], 300, "delivered", 4 * H, { hall: "Angola Hall", note: "Spot: Room 105" }),
    order("SW-SELL-R5S3VB", "seller1", "Zainab Musa", "2348030000208", [J("Fried rice and turkey", 3000)], 300, "delivered", 5 * H, { hall: "Moremi Hall", note: "Spot: Block A, Room 3" }),
    order("SW-PRINTS-C9X2JM", "prints", "David Okon", "2348030000209", [J("Binding", 1500)], 0, "delivered", 26 * H, { pickup: true }),
    order("SW-MAMATEE-L4V6QT", "mamatee", "Grace Udo", "2348030000210", [J("Jollof rice and chicken", 2500)], 300, "pending", 50 * M, { status: "pending", hall: "Fajuyi Hall" })
  ];
  // made-up history: a month of finished orders, so Analytics has something to show
  (function () {
    var x = 7, r = function () { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; };
    var P = ["Tolu Adeyemi", "Chidera Okafor", "Samuel Kalu", "Funke Ola", "Ifeoluwa Ade", "Bisi Lawal", "Kunle Bello", "Ada Nwosu", "Zainab Musa", "Femi Johnson", "Grace Udo", "David Okon", "Halima Sani", "Emeka Obi", "Seun Akin", "Blessing Eze", "Tobi Alade", "Ruth Danjuma", "Yusuf Bala", "Kemi Oni", "Ngozi Eke", "Dayo Fash", "Simi Coker", "Ugo Nnamdi", "Lola Bakare", "Peace Etim"];
    var PH = { "Chidera Okafor": 201, "Ifeoluwa Ade": 202, "Bisi Lawal": 203, "Kunle Bello": 204, "Tolu Adeyemi": 205, "Femi Johnson": 207, "Zainab Musa": 208, "David Okon": 209, "Grace Udo": 210, "Ngozi Eke": 211 };
    var HL = ["Moremi Hall", "Awolowo Hall", "Fajuyi Hall", "Moremi Hall", "Mozambique Hall", "Angola Hall", "Awolowo Hall"], HR = [9, 11, 12, 12, 13, 13, 14, 15, 17, 18, 18, 19, 20];
    var M2 = { seller1: [["Fried rice and turkey", 3000], ["Jollof rice and chicken", 2500], ["Bottled water", 200]], mamatee: [["Jollof rice and chicken", 2500], ["White rice and stew", 2000], ["Ofada rice and ayamase", 3500]], prints: [["Printing per page", 50], ["Binding", 1500]], glow: [["Classic lash", 8000], ["Gel nails", 5000]] };
    var SD = ["mamatee", "seller1", "mamatee", "prints", "seller1", "glow", "mamatee", "seller1", "prints"], day0 = Math.floor((now + H) / D) * D - H, n = 0;
    for (var d = 29; d >= 0; d--) {
      var k = 3 + Math.floor(r() * 4) + (d < 14 ? 1 : 0);
      for (var i = 0; i < k; i++) {
        var t = day0 - d * D + HR[Math.floor(r() * HR.length)] * H + Math.floor(r() * 59) * M; if (t > now - 6 * H) continue;
        var sid = SD[Math.floor(r() * SD.length)], pool = d > 6 ? 19 : P.length, bi = Math.floor(Math.pow(r(), 1.7) * pool), m = M2[sid][Math.floor(r() * M2[sid].length)], q = m[1] === 50 ? 10 + Math.floor(r() * 5) * 10 : m[1] === 200 ? 4 : r() > .8 ? 2 : 1, pick = sid === "prints" || sid === "glow", hall = HL[(bi + (r() > .8 ? 1 : 0)) % HL.length];
        orders.push(order("SW-DEMO-" + ("00000" + (++n * 7919 % 1000000).toString(36).toUpperCase()).slice(-6), sid, P[bi], "2348030000" + (PH[P[bi]] || 220 + bi), [J(m[0], m[1], q)], pick ? 0 : 300, "delivered", now - t, pick ? { pickup: true } : { hall: hall }));
      }
    }
  })();
  var reports = [
    { id: "a1b2c3d4e5f6", kind: "report", title: "Order never came", shop: "Campus Prints", sid: "prints", detail: "Paid at 1pm for printing. Nobody answered my messages.", phone: "2348030000211", buyer: "Ngozi Eke", at: iso(now - 55 * M) },
    { id: "b7c8d9e0f1a2", kind: "report", title: "Rude reply", shop: "Mama Tee's Kitchen", sid: "mamatee", detail: "The seller shouted at me when I asked about my change.", phone: "2348030000212", buyer: "Uche Obi", at: iso(now - 2 * D) }
  ];
  var states = { "r:b7c8d9e0f1a2": { state: "done", note: "Spoke to Mama Tee. She apologised and refunded the ₦500 change.", by: "Peter", at: now - 40 * H } };
  function mins(t) { return Math.round((now - t) / M); }
  function dur(m) { return m < 60 ? m + " min" : Math.floor(m / 60) + " h " + (m % 60 ? (m % 60) + " min" : "").trim(); }
  function stuckOf(o) {
    if (o.status !== "paid") return "";
    var p = Date.parse(o.paidAt), m = mins(p);
    if (o.stage === "paid" && m > 15) return "Paid " + dur(m) + " ago, not accepted";
    if (o.stage === "declined") return "Declined by the shop: the buyer needs a refund";
    if (o.stage !== "delivered" && m > 90) return (o.pickup ? "Not picked up " : "Not delivered ") + dur(m) + " after payment";
    return "";
  }
  function ordersOut() {
    return orders.map(function (o) {
      var x = JSON.parse(JSON.stringify(o)); x.stuck = stuckOf(o);
      var st = states["o:" + o.ref]; if (st && st.state === "done") x.handled = { note: st.note, by: st.by, at: iso(st.at) };
      return x;
    }).sort(function (a, b) { return Date.parse(b.createdAt) - Date.parse(a.createdAt); });
  }
  function summary(list) {
    var mid = new Date(); mid.setHours(0, 0, 0, 0); var s = { paidToday: 0, salesToday: 0, open: 0, attention: 0, notPaid: 0 };
    list.forEach(function (o) {
      if (o.status === "pending") { s.notPaid++; return; }
      if (Date.parse(o.paidAt) >= mid) { s.paidToday++; s.salesToday += o.total; }
      if (o.stage !== "delivered" && o.stage !== "declined") s.open++;
      if (o.stuck && !o.handled) s.attention++;
    });
    return s;
  }
  function problems() {
    var out = [];
    reports.forEach(function (r) { var st = states["r:" + r.id] || {}; out.push(Object.assign({}, r, { id: "r:" + r.id, state: st.state || "open", closeNote: st.note || "", by: st.by || "", closedAt: st.at ? iso(st.at) : "" })); });
    ordersOut().forEach(function (o) {
      var st = states["o:" + o.ref];
      if (!o.stuck && !st) return;
      out.push({ id: "o:" + o.ref, kind: o.stage === "declined" ? "refund" : "order", title: o.stuck || "Order problem", shop: o.shop, sid: o.sid, ref: o.ref, buyer: o.buyer, phone: o.phone, total: o.total,
        detail: o.items.map(function (i) { return (i.qty > 1 ? i.qty + " \u00D7 " : "") + i.name; }).join(", "), at: o.paidAt, state: st ? st.state : "open", closeNote: st ? st.note : "", by: st ? st.by : "", closedAt: st ? iso(st.at) : "" });
    });
    return out.sort(function (a, b) { return (a.state === "open" ? 0 : 1) - (b.state === "open" ? 0 : 1) || Date.parse(b.at) - Date.parse(a.at); });
  }
  var me = { id: "owner", role: "owner", name: "Peter", email: "", photo: "", twoStep: true };
  var team = { ownerTwoStep: true, ownerEmail: "founder@stafly.test", ownerEmailFromEnv: false, ownerName: "Peter", members: [
    { id: "m1", name: "Tunde Bakare", email: "tunde@example.test", role: "support", status: "active", twoStep: true, lastLoginAt: iso(now - 3 * H), createdAt: iso(now - 9 * D), canManage: true },
    { id: "m2", name: "Ada Obi", email: "ada@example.test", role: "viewer", status: "invited", twoStep: false, lastLoginAt: "", createdAt: iso(now - 5 * H), inviteExpires: now + 43 * H, canManage: true } ] };
  var log = [
    [8 * M, "Signed in", "", "Peter", "owner", "Chrome on Android"], [40 * M, "Approved", "Campus Prints", "Tunde Bakare", "support", "Chrome on Windows"],
    [3 * H, "Signed in", "", "Tunde Bakare", "support", "Chrome on Windows"], [5 * H, "Wrong password", "", "", "", "Chrome on Linux"],
    [26 * H, "Saved a note", "Mama Tee's Kitchen", "Peter", "owner", "Chrome on Android"], [40 * H, "Closed a problem", "Rude reply", "Peter", "owner", "Chrome on Android"],
    [50 * H, "Paused replies", "Fresh Cuts Barbers", "Peter", "owner", "Safari on Mac"], [3 * D, "Added a team member", "Ada Obi", "Peter", "owner", "Chrome on Android"]
  ].map(function (x) { return { at: now - x[0], action: x[1], name: x[2], detail: "", by: x[3], role: x[4], device: x[5], ip: "" }; });
  var settings = { approvalMode: "manual", alertPhone: "" };
  var sessions = { sessions: [
    { id: "s1", uid: "owner", name: "Peter", role: "owner", device: "Chrome on Android", ip: "", createdAt: now - 8 * M, lastSeen: now, current: true, mine: true },
    { id: "s2", uid: "owner", name: "Peter", role: "owner", device: "Safari on Mac", ip: "", createdAt: now - 30 * H, lastSeen: now - 6 * H, current: false, mine: true },
    { id: "s3", uid: "m1", name: "Tunde Bakare", role: "support", device: "Chrome on Windows", ip: "", createdAt: now - 3 * H, lastSeen: now - 20 * M, current: false, mine: false } ], idleMinutes: 120, maxHours: 24 };
  function logIt(a, n) { log.unshift({ at: Date.now(), action: a, name: n || "", detail: "", by: "Peter", role: "owner", device: "This device", ip: "" }); }

  function get(p) {
    if (p === "/api/admin/console") return { settings: settings, sellers: sellers };
    if (p === "/api/admin/orders") { var l = ordersOut(); return { orders: l, days: 30, summary: summary(l) }; }
    if (p === "/api/admin/problems") return { problems: problems() };
    if (p === "/api/admin/me") return me;
    if (p === "/api/admin/team") return team;
    if (p === "/api/admin/requests") return { requests: [] };
    if (p === "/api/admin/sessions") return sessions;
    if (p === "/api/admin/security") return { twoStep: true, twoStepForcedOff: false, passwordSet: true, passwordInApp: true, keyLinks: false, log: log };
    if (p === "/api/admin/log") return { log: log };
    if (p === "/api/admin/login-media") return { media: [], max: 6 };
    return null;
  }
  function act(p, b) {
    b = b || {};
    if (p === "/api/admin/problems/state") { if (b.state === "done") { if (!String(b.note || "").trim()) throw "Write what was done, so the team knows."; states[b.id] = { state: "done", note: b.note, by: "Peter", at: Date.now() }; logIt("Closed a problem"); } else { delete states[b.id]; logIt("Opened a problem again"); } return { ok: true }; }
    if (p === "/api/admin/approval") { var s = SH[b.sellerId]; if (b.decision === "approve") { s.approval = "approved"; s.status = s.whatsapp ? "live" : "approved"; s.approvedAt = iso(Date.now()); logIt("Approved", s.businessName); } else if (b.decision === "decline") { s.approval = "declined"; s.status = "declined"; logIt("Declined", s.businessName); } else { s.approval = "none"; s.status = "setup"; logIt("Took back approval", s.businessName); } return { ok: true }; }
    if (p === "/api/admin/note") { SH[b.sellerId].note = b.note; logIt("Saved a note", SH[b.sellerId].businessName); return { ok: true }; }
    if (p === "/api/admin/suspend-seller") { var x = SH[b.sellerId]; x.status = b.suspended ? "paused" : "live"; logIt(b.suspended ? "Paused replies" : "Resumed replies", x.businessName); return { ok: true }; }
    if (p === "/api/admin/delete-seller") { sellers = sellers.filter(function (s) { return s.sellerId !== b.sellerId; }); logIt("Deleted a shop"); return { ok: true }; }
    if (p === "/api/admin/connect-seller-whatsapp") { var w = SH[b.sellerId]; w.whatsapp = true; w.phoneNumberId = b.phoneNumberId; if (b.ownerPhoneNumber) w.ownerPhone = b.ownerPhoneNumber; return { ok: true }; }
    if (p === "/api/admin/settings") { Object.keys(b).forEach(function (k) { settings[k] = b[k]; }); return { ok: true, settings: settings }; }
    if (p === "/api/admin/me") { if (b.removePhoto) me.photo = ""; if (b.photo) me.photo = b.photo; if (b.name != null) me.name = b.name; return me; }
    if (p === "/api/admin/team") { var id = "m" + Date.now(); team.members.push({ id: id, name: b.name, email: b.email, role: b.role || "support", status: "invited", twoStep: false, lastLoginAt: "", createdAt: iso(Date.now()), inviteExpires: Date.now() + 48 * H, canManage: true }); return { ok: true, inviteUrl: location.origin + "/admin/invite/made-up-test-link" }; }
    if (p === "/api/admin/team/update") { team.members.forEach(function (m) { if (m.id === b.id) { if (b.role) m.role = b.role; if (b.status) m.status = b.status; } }); return { ok: true }; }
    if (p === "/api/admin/team/remove") { team.members = team.members.filter(function (m) { return m.id !== b.id; }); return { ok: true }; }
    if (p === "/api/admin/team/reset") return { ok: true, inviteUrl: location.origin + "/admin/invite/made-up-test-link" };
    if (p === "/api/admin/sessions/end") { sessions.sessions = sessions.sessions.filter(function (s) { return s.id !== b.id; }); return { ok: true }; }
    if (p === "/api/admin/owner-email") { team.ownerEmail = b.email; return { ok: true }; }
    throw "This test page doesn\u2019t do that one. The real admin will.";
  }
  var real = window.fetch.bind(window);
  window.fetch = function (u, o) {
    var path = String(typeof u === "string" ? u : u.url).replace(/^https?:\/\/[^/]+/, "").split("?")[0];
    if (path.indexOf("/api/") !== 0) return real(u, o);
    var method = (o && o.method || "GET").toUpperCase(), body = null, status = 200, out;
    try { body = o && typeof o.body === "string" ? JSON.parse(o.body) : null; } catch (e) {}
    try { out = method === "GET" ? get(path) : act(path, body); if (out == null) { status = 404; out = { error: "Not found" }; } }
    catch (e) { status = 400; out = { error: String(e) }; }
    return new Promise(function (res) { setTimeout(function () { res(new Response(JSON.stringify(out), { status: status, headers: { "Content-Type": "application/json" } })); }, 120); });
  };
})();
