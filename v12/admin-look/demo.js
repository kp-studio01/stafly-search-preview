/* Test link only: made-up shops, orders and team, answered in the browser.
   Nothing here reaches a server. Changes last until the page reloads. */
(function () {
  var now = Date.now(), M = 60000, H = 60 * M, D = 24 * H;
  function iso(t) { return new Date(t).toISOString(); }
  var ST = { goods: [["photo", "Shop photo"], ["place", "Place on the map"], ["kind", "Kind of shop"], ["items", "Items"], ["hours", "Opening hours"], ["delivery", "Delivery or pick up"], ["bank", "Bank account"]], bookable: [["photo", "Shop photo"], ["place", "Place on the map"], ["services", "Services"], ["hours", "Opening hours"]] };
  function steps(done, bk) { var all = ST[bk ? "bookable" : "goods"]; if (done == null) done = all.length; return { done: done, total: all.length, ready: done === all.length, steps: all.map(function (x, i) { return { id: x[0], t: x[1], ok: i < done }; }) }; }
  function shop(id, name, st, o) {
    o = o || {}; var bk = o.businessType === "bookable", on = st === "live" || st === "paused";
    return Object.assign({ sellerId: id, own: false, businessName: name, contactName: "", email: "", ownerPhone: "", businessType: "goods", location: "", createdAt: iso(now - 20 * D), status: st, approval: st === "review" ? "review" : st === "setup" ? "none" : st === "declined" ? "declined" : "approved",
      search: st === "live", fromSearch: true, area: "", spot: "", why: "", rating: { count: 0, avg: 0 },
      reviewRequestedAt: "", approvedAt: on ? iso(now - 18 * D) : "", note: "", whatsapp: false, phoneNumberId: "", waExpiresAt: "", waNumber: "", setup: steps(st === "setup" ? 2 : null, bk),
      replies30: 0, orders30: 0, sales30: 0, payout: null, waMonth: { replies: 0, templates: 0, free: 1000, saving: false, style: "auto" } }, o);
  }
  var sellers = [
    shop("seller1", "Foodhunt", "live", { kind: "food", tagline: "Test shop on Stafly", own: true, fromSearch: false, contactName: "Peter", email: "hello@foodhunt.test", ownerPhone: "2348000000101", area: "moremi", spot: "Shop 2", whatsapp: true, phoneNumberId: "PNID_SELLER1", waNumber: "0800 000 0190", waMonth: { replies: 412, templates: 0, free: 1000, saving: false, style: "auto" }, replies30: 412, payout: { bankName: "GTBank", accountEnd: "4821", accountName: "FOODHUNT KITCHEN" } }),
    shop("mamatee", "Mama Tee's Kitchen", "live", { kind: "food", rating: { count: 126, avg: 4.8 }, tagline: "Party jollof, every afternoon", logo: "shop-logo.jpg", cover: "shop-cover.jpg", contactName: "Tolani Ade", email: "mamatee@example.test", ownerPhone: "2348000000102", area: "awo", spot: "Beside the car park", payout: { bankName: "Opay", accountEnd: "1190", accountName: "TOLANI ADE" }, note: "Busiest at lunch, 12 to 2." }),
    shop("prints", "Campus Prints", "live", { kind: "printing", rating: { count: 12, avg: 4.6 }, contactName: "Seyi Ojo", email: "prints@example.test", ownerPhone: "2348000000104", area: "library", spot: "Shop 9", payout: { bankName: "Kuda", accountEnd: "7703", accountName: "SEYI OJO" } }),
    shop("adire", "Adire Threads", "live", { kind: "fashion", rating: { count: 9, avg: 4.7 }, contactName: "Bisola Ade", email: "adire@example.test", ownerPhone: "2348000000106", area: "mozambique", spot: "Room 14", payout: { bankName: "Access Bank", accountEnd: "2246", accountName: "BISOLA ADE" } }),
    shop("lash", "Lash Room", "live", { kind: "beauty", rating: { count: 31, avg: 4.9 }, tagline: "Lashes and nails", businessType: "bookable", contactName: "Zee Musa", email: "lash@example.test", ownerPhone: "2348000000108", area: "moremi", spot: "Shop 11" }),
    shop("tolu", "Glow by Tolu", "review", { kind: "beauty", tagline: "Braids, lashes and nails near New Buka", logo: "tolu/logo.jpg", cover: "tolu/cover.jpg", businessType: "bookable", contactName: "Tolu Bello", email: "tolu@example.test", ownerPhone: "2348000000103", area: "buka", spot: "Shop 4, beside the ATM", reviewRequestedAt: iso(now - 12 * M), createdAt: iso(now - 5 * H) }),
    shop("shawarma", "Shawarma Spot", "review", { kind: "food", tagline: "Hot shawarma till 10pm", logo: "food/shawarma.jpg", contactName: "Kunle Ajayi", email: "spot@example.test", ownerPhone: "2348000000105", area: "fajuyi", spot: "In front of Fajuyi Hall", reviewRequestedAt: iso(now - 3 * H), createdAt: iso(now - 26 * H), payout: { bankName: "Moniepoint", accountEnd: "5518", accountName: "KUNLE AJAYI" } }),
    shop("sweet", "Sweet Tooth Bakes", "setup", { kind: "food", contactName: "Ronke Alli", email: "sweettooth@example.test", ownerPhone: "2348000000109", area: "alumni", spot: "Shop 8", setup: steps(4), createdAt: iso(now - 1 * D) }),
    shop("gadgets", "Kunle Gadgets", "declined", { kind: "gadgets", contactName: "Kunle Dare", email: "kunle@example.test", ownerPhone: "2348000000110", area: "etf", spot: "Shop 3", why: "Add photos of your real items.", createdAt: iso(now - 4 * D), payout: { bankName: "Opay", accountEnd: "3307", accountName: "KUNLE DARE" } }),
    shop("cuts", "Fresh Cuts Barbers", "paused", { kind: "services", businessType: "bookable", contactName: "Femi Ola", email: "cuts@example.test", ownerPhone: "2348000000107", area: "angola", spot: "Shop 6" })
  ];
  // what a shop sells, its hours and how things get to the buyer
  var wk = function (a) { return a.reduce(function (o, x) { x[0].forEach(function (d) { o.push({ day: d, open: x[1], close: x[2] }); }); return o; }, []); }, it = function (n, p, img, mins, cat) { return { name: n, price: p, img: img || "", cat: cat || "", mins: mins || 0 }; }, all7 = [1, 2, 3, 4, 5, 6, 0];
  // a big salon: more than 200 services in its own categories
  var bigCats = ["Braids", "Twists", "Cornrows", "Ponytails", "Wigs", "Natural hair", "Kids", "Nails", "Hands and feet", "Lashes", "Brows", "Make-up"];
  var bigList = function () {
    var o = [], add = function (cat, n, p, mins, img) { o.push(it(n, p, img ? "tolu/" + img + ".jpg" : "", mins, cat)); };
    [["Knotless braids", 15000, 240, "knotless"], ["Boho braids", 18000, 300, "boho"], ["Fulani braids", 12000, 180, "fulani"]].forEach(function (x) { add("Braids", x[0], x[1], x[2], x[3]); });
    add("Ponytails", "Sleek ponytail", 6000, 60, "ponytail"); add("Nails", "Coffin nails", 5000, 90, "coffin"); add("Nails", "Stiletto nails", 5500, 90, "stiletto");
    var size = [["Small", 4000, 60], ["Medium", 2000, 30], ["Large", 0, 0]];
    [["shoulder length", 0, 0], ["mid-back length", 2500, 30], ["waist length", 5000, 60]].forEach(function (l) { size.forEach(function (z) {
      [["knotless braids", 13000, 180, "knotless"], ["boho braids", 16000, 240, "boho"], ["box braids", 11000, 180], ["Fulani braids", 11000, 150, "fulani"], ["lemonade braids", 12000, 150]].forEach(function (x) { add("Braids", z[0] + " " + x[0] + ", " + l[0], x[1] + z[1] + l[1], x[2] + z[2] + l[2], x[3]); });
    }); });
    [["shoulder length", 0, 0], ["waist length", 4000, 60]].forEach(function (l) { size.forEach(function (z) { [["passion twists", 12000], ["Senegalese twists", 13000], ["spring twists", 11000], ["Marley twists", 11500]].forEach(function (x) { add("Twists", z[0] + " " + x[0] + ", " + l[0], x[1] + z[1] + l[1], 180 + z[2] + l[2]); }); }); });
    ["Straight back cornrows", "Stitch cornrows", "Zigzag cornrows", "Feed-in cornrows"].forEach(function (n, i) { [4, 6, 8, 10].forEach(function (k) { add("Cornrows", n + ", " + k + " lines", 3000 + i * 1000 + k * 250, 45 + k * 6); }); });
    [16, 20, 24, 28].forEach(function (k, i) { [["Sleek ponytail", 7000, "ponytail"], ["High ponytail", 7500], ["Low ponytail", 7000, "ponytail"], ["Curly ponytail", 8500]].forEach(function (x) { add("Ponytails", x[0] + ", " + k + " inches", x[1] + i * 1500, 60 + i * 15, x[2]); }); });
    [["Wig install", 7000], ["Frontal install", 10000], ["Closure install", 8000], ["Wig wash and style", 5000], ["Wig colouring", 9000]].forEach(function (x) { add("Wigs", x[0] + ", short", x[1], 90); add("Wigs", x[0] + ", long", x[1] + 3000, 120); });
    [["Wash and blow dry", 4000, 45], ["Silk press", 8000, 90], ["Deep conditioning", 5000, 60], ["Trim", 2000, 20], ["Hair colour", 12000, 120], ["Scalp treatment", 6000, 60], ["Bantu knots", 5000, 90], ["Finger coils", 7000, 120], ["Loc retwist", 7000, 120], ["Starter locs", 15000, 180]].forEach(function (x) { add("Natural hair", x[0], x[1], x[2]); });
    [["Kids\u2019 cornrows", 2500, 60], ["Kids\u2019 box braids", 5000, 120], ["Kids\u2019 twists", 4500, 90], ["Kids\u2019 ponytail", 3000, 45], ["Kids\u2019 wash and dry", 2000, 30], ["School hair", 1500, 45]].forEach(function (x) { add("Kids", x[0], x[1], x[2]); });
    [["plain colour", 0], ["French tip", 1500], ["nail art", 3000]].forEach(function (d) { [["Short", 0], ["Medium", 1000], ["Long", 2000]].forEach(function (z) { [["coffin nails", 4500, "coffin"], ["stiletto nails", 5000, "stiletto"], ["almond nails", 4500], ["square nails", 4000]].forEach(function (x) { add("Nails", z[0] + " " + x[0] + ", " + d[0], x[1] + z[1] + d[1], 60 + d[1] / 100, x[2]); }); }); });
    [["Manicure", 3000, 40], ["Gel manicure", 5000, 60], ["Pedicure", 4000, 45], ["Spa pedicure", 7000, 75], ["Manicure and pedicure", 6500, 80], ["Gel polish on toes", 3500, 40], ["Nail repair", 800, 15], ["Acrylic removal", 2000, 30]].forEach(function (x) { add("Hands and feet", x[0], x[1], x[2]); });
    [["Classic lashes", 7000], ["Hybrid lashes", 9000], ["Volume lashes", 11000], ["Wispy lashes", 10000]].forEach(function (x) { ["short", "medium", "long"].forEach(function (l, i) { add("Lashes", x[0] + ", " + l, x[1] + i * 1000, 90 + i * 15); }); });
    [["Lash refill", 5000, 60], ["Lash removal", 2000, 30]].forEach(function (x) { add("Lashes", x[0], x[1], x[2]); });
    [["Brow shaping", 1500, 15], ["Brow tint", 3000, 30], ["Brow lamination", 7000, 60], ["Microblading", 45000, 150], ["Brow threading", 2000, 20]].forEach(function (x) { add("Brows", x[0], x[1], x[2]); });
    [["Birthday make-up", 12000, 90], ["Bridal make-up", 60000, 180], ["Graduation make-up", 12000, 90], ["Owambe make-up", 15000, 90], ["Photoshoot make-up", 18000, 120], ["Soft glam", 10000, 75], ["Full glam", 14000, 90], ["Make-up class, one day", 25000, 240]].forEach(function (x) { add("Make-up", x[0], x[1], x[2]); });
    return o;
  };
  var INFO = {
    seller1: { pin: "7.51960,4.52290", hours: wk([[all7, 540, 1260]]), delivery: { on: true, fee: 300, zones: [], pickup: true }, items: [it("Fried rice and turkey", 3000), it("Jollof rice and chicken", 2500), it("Bottled water", 200)] },
    mamatee: { pin: "7.51870,4.51630", hours: wk([[[1, 2, 3, 4, 5, 6], 540, 1200], [[0], 780, 1080]]), delivery: { on: true, fee: 300, zones: [500], pickup: true }, items: [it("Jollof rice and chicken", 2500, "food/jollof.jpg"), it("Suya and chips", 3500, "food/suya.jpg"), it("Ofada rice and ayamase", 3500), it("White rice and stew", 2000)] },
    prints: { pin: "7.51850,4.52100", hours: wk([[[1, 2, 3, 4, 5], 480, 1080]]), delivery: { on: false, fee: null, zones: [], pickup: true }, items: [it("Printing per page", 50), it("Binding", 1500)] },
    adire: { pin: "7.52180,4.51980", hours: null, delivery: { on: true, fee: 500, zones: [], pickup: true }, items: [it("Adire shirt", 8000), it("Tote bag", 5000)] },
    lash: { pin: "7.51960,4.52290", hours: wk([[[1, 2, 3, 4, 5, 6], 600, 1140]]), delivery: { on: true, fee: 1000, zones: [], pickup: false }, items: [it("Classic lash", 8000, "", 120), it("Gel nails", 5000, "", 60)] },
    tolu: { pin: "7.51722,4.51464", hours: wk([[[1, 2, 3, 4, 5], 540, 1140], [[6], 600, 960]]), delivery: { on: true, fee: 1500, zones: [], pickup: false }, cats: bigCats, items: bigList() },
    shawarma: { pin: "7.51990,4.52060", hours: wk([[all7, 720, 1320]]), delivery: { on: true, fee: 300, zones: [500], pickup: true }, items: [it("Chicken shawarma", 3000, "food/shawarma.jpg"), it("Beef shawarma", 3000), it("Shawarma with double sausage", 3800)] },
    sweet: { pin: "7.51790,4.52210", hours: null, delivery: { on: false, fee: null, zones: [], pickup: false }, items: [it("Meat pie", 700)] },
    gadgets: { pin: "7.52010,4.51790", hours: null, delivery: { on: false, fee: null, zones: [], pickup: true }, items: [it("Phone charger", 4500), it("Earpiece", 2500)] },
    cuts: { pin: "", hours: wk([[[1, 2, 3, 4, 5, 6], 540, 1200]]), delivery: { on: false, fee: null, zones: [], pickup: false }, items: [it("Low cut", 1500, "", 30), it("Shave", 1000, "", 15)] }
  };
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
    order("SW-ADIRE-N8P4AX", "adire", "Amaka Eze", "2348030000206", [J("Adire shirt", 8000)], 0, "accepted", 3 * H, { pickup: true }),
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
    var M2 = { seller1: [["Fried rice and turkey", 3000], ["Jollof rice and chicken", 2500], ["Bottled water", 200]], mamatee: [["Jollof rice and chicken", 2500], ["White rice and stew", 2000], ["Ofada rice and ayamase", 3500]], prints: [["Printing per page", 50], ["Binding", 1500]], adire: [["Adire shirt", 8000], ["Tote bag", 5000]] };
    var SD = ["mamatee", "seller1", "mamatee", "prints", "seller1", "adire", "mamatee", "seller1", "prints"], day0 = Math.floor((now + H) / D) * D - H, n = 0;
    for (var d = 29; d >= 0; d--) {
      var k = 3 + Math.floor(r() * 4) + (d < 14 ? 1 : 0);
      for (var i = 0; i < k; i++) {
        var t = day0 - d * D + HR[Math.floor(r() * HR.length)] * H + Math.floor(r() * 59) * M; if (t > now - 6 * H) continue;
        var sid = SD[Math.floor(r() * SD.length)], pool = d > 6 ? 19 : P.length, bi = Math.floor(Math.pow(r(), 1.7) * pool), m = M2[sid][Math.floor(r() * M2[sid].length)], q = m[1] === 50 ? 10 + Math.floor(r() * 5) * 10 : m[1] === 200 ? 4 : r() > .8 ? 2 : 1, pick = sid === "prints" || sid === "adire", hall = HL[(bi + (r() > .8 ? 1 : 0)) % HL.length];
        orders.push(order("SW-DEMO-" + ("00000" + (++n * 7919 % 1000000).toString(36).toUpperCase()).slice(-6), sid, P[bi], "2348030000" + (PH[P[bi]] || 220 + bi), [J(m[0], m[1], q)], pick ? 0 : 300, "delivered", now - t, pick ? { pickup: true } : { hall: hall }));
      }
    }
  })();
  orders.forEach(function (o) { o.acct = o.phone; });
  // bookings at the salons: day 0 is today, hour in Lagos
  var bday = Math.floor((now + H) / D) * D - H;
  function book(id, buyer, phone, what, mins, price, d, h, stage, madeAgo, o) { return Object.assign({ id: id, ref: "SF-" + id.toUpperCase(), sid: "lash", shop: "Lash Room", buyer: buyer, phone: phone, what: what, mins: mins, at: iso(bday + d * D + h * H), home: false, addr: "", price: price, fee: 0, stage: stage, createdAt: iso(now - madeAgo) }, o || {}); }
  var bookings = [
    book("b7k2q9", "Amaka Eze", "2348030000206", "Classic lash", 120, 8000, 1, 11, "booked", 2 * H),
    book("c4m8t1", "Ruth Danjuma", "2348030000237", "Gel nails", 60, 5000, 1, 15, "booked", 6 * H, { home: true, addr: "Moremi Hall, Block B, Room 7", fee: 1000 }),
    book("d9x3w6", "Halima Sani", "2348030000232", "Classic lash", 120, 8000, 3, 13, "booked", 20 * H),
    book("e2v5n8", "Funke Ola", "2348030000223", "Gel nails", 60, 5000, -2, 12, "done", 3 * D)
  ];
  // everyone who joined, with or without an order
  function joined() {
    var m = {}, out = [];
    orders.forEach(function (o) { var t = Date.parse(o.createdAt); if (!m[o.phone]) out.push(m[o.phone] = { phone: o.phone, name: o.buyer, hall: o.hall, sid: "", at: t }); m[o.phone].at = Math.min(m[o.phone].at, t); if (!m[o.phone].hall) m[o.phone].hall = o.hall; });
    [["Nneka Ibe", 241, "Moremi Hall", 25 * M], ["Wale Ojo", 242, "Awolowo Hall", 5 * H], ["Sade Balogun", 243, "Off campus", 30 * H]].forEach(function (x) { out.push({ phone: "2348030000" + x[1], name: x[0], hall: x[2], sid: "", at: now - x[3] }); });
    sellers.forEach(function (s) { if (!s.own && s.ownerPhone) out.push({ phone: s.ownerPhone, name: s.contactName, hall: "", sid: s.sellerId, at: Date.parse(s.createdAt) - 30 * M }); });
    return out.sort(function (a, b) { return b.at - a.at; });
  }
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
    [26 * H, "Saved a note", "Mama Tee's Kitchen", "Peter", "owner", "Chrome on Android"], [28 * H, "Declined", "Kunle Gadgets", "Peter", "owner", "Chrome on Android"], [40 * H, "Closed a problem", "Rude reply", "Peter", "owner", "Chrome on Android"],
    [50 * H, "Paused", "Fresh Cuts Barbers", "Peter", "owner", "Safari on Mac"], [3 * D, "Added a team member", "Ada Obi", "Peter", "owner", "Chrome on Android"]
  ].map(function (x) { return { at: now - x[0], action: x[1], name: x[2], detail: "", by: x[3], role: x[4], device: x[5], ip: "" }; });
  var settings = { approvalMode: "manual", alertPhone: "" };
  var sessions = { sessions: [
    { id: "s1", uid: "owner", name: "Peter", role: "owner", device: "Chrome on Android", ip: "", createdAt: now - 8 * M, lastSeen: now, current: true, mine: true },
    { id: "s2", uid: "owner", name: "Peter", role: "owner", device: "Safari on Mac", ip: "", createdAt: now - 30 * H, lastSeen: now - 6 * H, current: false, mine: true },
    { id: "s3", uid: "m1", name: "Tunde Bakare", role: "support", device: "Chrome on Windows", ip: "", createdAt: now - 3 * H, lastSeen: now - 20 * M, current: false, mine: false } ], idleMinutes: 120, maxHours: 24 };
  function logIt(a, n) { log.unshift({ at: Date.now(), action: a, name: n || "", detail: "", by: "Peter", role: "owner", device: "This device", ip: "" }); }

  function get(p) {
    if (p === "/api/admin/console") return { settings: settings, sellers: sellers };
    if (p === "/api/admin/orders") { var l = ordersOut(); return { orders: l, bookings: bookings, days: 30, summary: summary(l) }; }
    if (p === "/api/admin/buyers") { var j = joined(); return { total: j.length, buyers: j }; }
    if (p.indexOf("/api/admin/shop/") === 0) { var id = decodeURIComponent(p.slice(16)), q = INFO[id], h = SH[id]; return q && h ? { sid: id, about: h.tagline || "", area: h.area, spot: h.spot, pin: q.pin, pickAt: "", hours: q.hours, open: h.status !== "paused", delivery: q.delivery, count: q.items.length, cats: q.cats || [], items: q.items } : null; }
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
    if (p === "/api/admin/approval") { var s = SH[b.sellerId], yes = b.decision === "approve"; s.approval = yes ? "approved" : b.decision === "decline" ? "declined" : "revoked"; s.status = yes ? "live" : s.approval; s.search = yes; s.why = yes ? "" : b.why || ""; if (yes) s.approvedAt = iso(Date.now()); logIt(yes ? "Approved" : b.decision === "decline" ? "Declined" : "Took off Stafly", s.businessName); return { ok: true }; }
    if (p === "/api/admin/note") { SH[b.sellerId].note = b.note; logIt("Saved a note", SH[b.sellerId].businessName); return { ok: true }; }
    if (p === "/api/admin/suspend-seller") { var x = SH[b.sellerId]; x.status = b.suspended ? "paused" : "live"; x.search = !b.suspended; logIt(b.suspended ? "Paused" : "Opened again", x.businessName); return { ok: true }; }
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
