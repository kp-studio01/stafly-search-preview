/* Stafly.AI dashboard · Integrations (#integrations)
   R103: only what sellers can use now, or what is being built next. "Notify me" is saved on
   the server (/api/integrations/notify). Cards keep coloured brand tiles. */
(function () {
  "use strict";
  function AI() { return (window.SD && window.SD.aiName) ? window.SD.aiName() : "Amara"; }
  var D = window.SD, S = D.S, ic = D.ic, esc = D.esc, $ = D.$, $$ = D.$$;
  var PG = window.StaflyPages, H = PG._h;
  var WA = "2348087014578";

  // ---- brand marks (coloured brand tiles: he wants each card to feel like the brand)
  function mark(id, size) {
    var m = MARKS[id] || MARKS.generic, s = size || 44;
    return '<span class="int-mark" style="--mk:' + m.bg + ";width:" + s + "px;height:" + s + 'px">' + m.svg + "</span>";
  }
  var MARKS = {
    paystack: { bg: "#0BA4DB", svg: '<svg viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="2.6" rx="1.3" fill="#fff"/><rect x="4" y="9.5" width="16" height="2.6" rx="1.3" fill="#fff" opacity=".85"/><rect x="4" y="14" width="10" height="2.6" rx="1.3" fill="#fff" opacity=".7"/><rect x="4" y="18.4" width="13" height="2.6" rx="1.3" fill="#fff" opacity=".55"/></svg>' },
    flutterwave: { bg: "linear-gradient(145deg,#FBA338,#F5821F)", svg: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"><path d="M4 9c2.5-3 5.5-3 8 0s5.5 3 8 0"/><path d="M4 15c2.5-3 5.5-3 8 0s5.5 3 8 0" opacity=".75"/></svg>' },
    bank: { bg: "linear-gradient(145deg,#16A34A,#0E7C3A)", svg: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18M4 18h16M6 18v-7M10 18v-7M14 18v-7M18 18v-7"/><path d="m12 3 9 5H3z"/></svg>' },
    // R120 (Peter, 26 Oct): the same green tile as the dashboard's WhatsApp
    // banner, gradient green with the filled mark, so the logo is one thing everywhere.
    whatsapp: { bg: "linear-gradient(150deg,#3BE07F 0%,#25D366 45%,#12A150 100%)", svg: D.ph("whatsapp", "f") },
    gig: { bg: "#D7141A", svg: '<svg viewBox="0 0 24 24"><text x="12" y="15.6" text-anchor="middle" font-family="DM Sans,Arial" font-weight="800" font-size="8.6" fill="#fff" letter-spacing="-.3">GIG</text></svg>' },
    kwik: { bg: "#17171C", svg: '<svg viewBox="0 0 24 24"><text x="12" y="15.8" text-anchor="middle" font-family="DM Sans,Arial" font-weight="800" font-size="8" fill="#FFC529" letter-spacing="-.3">kwik</text></svg>' },
    chowdeck: { bg: "#FF5A1F", svg: '<svg viewBox="0 0 24 24"><text x="12" y="15.6" text-anchor="middle" font-family="DM Sans,Arial" font-weight="800" font-size="6.4" fill="#fff" letter-spacing="-.2">chow</text></svg>' },
    shipbubble: { bg: "#2563EB", svg: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="10" r="4.5"/><circle cx="16.5" cy="15" r="3"/><circle cx="16" cy="6.5" r="1.6"/></svg>' },
    instagram: { bg: "linear-gradient(45deg,#F9A825,#E1306C 45%,#833AB4)", svg: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.9"><rect x="4" y="4" width="16" height="16" rx="5"/><circle cx="12" cy="12" r="3.6"/><circle cx="17" cy="7" r=".9" fill="#fff" stroke="none"/></svg>' },
    messenger: { bg: "linear-gradient(45deg,#0A7CFF,#A033FF 70%,#FF5C87)", svg: '<svg viewBox="0 0 24 24" fill="#fff"><path d="M12 3C7 3 3 6.7 3 11.4c0 2.6 1.3 5 3.3 6.5V21l3-1.7c.9.3 1.8.4 2.7.4 5 0 9-3.7 9-8.3S17 3 12 3Zm.9 11.2-2.3-2.4-4.4 2.4 4.9-5.2 2.3 2.4 4.4-2.4-4.9 5.2Z"/></svg>' },
    sheets: { bg: "#0F9D58", svg: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M5 9h14M5 14h14M11 9v12"/></svg>' },
    calendar: { bg: "#4285F4", svg: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"><rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M9 3v4M15 3v4"/><text x="12" y="17.6" text-anchor="middle" font-family="DM Sans,Arial" font-weight="800" font-size="6.4" fill="#fff" stroke="none">31</text></svg>' },
    telegram: { bg: "linear-gradient(160deg,#37AEE2,#1E96C8)", svg: '<svg viewBox="0 0 24 24" fill="#fff"><path d="M20.7 4.3 3.5 11c-1.2.5-1.1 1.2-.2 1.5l4.4 1.4 1.7 5.2c.2.6.4.8.8.8.4 0 .6-.2.9-.4l2.2-2.1 4.5 3.3c.8.5 1.4.2 1.6-.8l2.9-13.6c.3-1.3-.5-1.9-1.6-1.4Zm-3.3 3.2-7.9 7.1-.3 3.3-1.5-4.6 9.3-5.9c.4-.3.8-.1.4.1Z"/></svg>' },
    website: { bg: "linear-gradient(145deg,color-mix(in srgb,var(--brand) 70%,#fff),var(--brand))", svg: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.4 3.6 5.2 3.6 8.5s-1.2 6.1-3.6 8.5c-2.4-2.4-3.6-5.2-3.6-8.5S9.6 5.9 12 3.5Z"/></svg>' },
    generic: { bg: "var(--brand)", svg: "" }
  };
  window.StaflyIntMark = mark; // courier pages use the same brand tile

  // ---- catalogue (only what a Nigerian seller on Stafly can use now, or what we are building next)
  var CATS = [["all", "All"], ["payments", "Payments"], ["delivery", "Delivery"], ["channels", "Channels"], ["productivity", "Productivity"]];
  var LIST = [
    { id: "paystack", name: "Paystack", cat: "payments", by: "Card, transfer and USSD payments",
      desc: "" + AI() + " sends a secure payment link in the chat, confirms the payment the moment it lands, and Paystack pays the money into your bank.",
      does: ["Payment links sent right inside the WhatsApp chat", "Automatic confirmation when a customer pays", "Order marked paid, and you get an alert", "Money paid into your bank account the next working day", "Mark as paid by hand for direct transfers", "Refunds straight from the receipt"],
      steps: ["Add your payout account on the Payments page", "" + AI() + " sends a Paystack link with the exact amount", "Paystack confirms, " + AI() + " thanks the customer, and the money comes to your bank"],
      chat: [["in", "I’ll take the blue one. How do I pay?"], ["out", "Lovely choice! Here’s your secure payment link for ₦17,500 (item + Ibadan delivery) 👇 paystack.com/pay/…"], ["sys", "Payment confirmed · ₦17,500"]],
      note: "Payments are processed by Paystack, a licensed Nigerian payment company. Stafly never sees card details." },
    { id: "flutterwave", name: "Flutterwave", cat: "payments", by: "Your own account, many African currencies", pm: true,
      desc: "Connect your own Flutterwave account and " + AI() + " sends payment links in your shop\u2019s currency. Good for sellers outside Nigeria. The money goes straight to you.",
      does: ["Card, bank transfer and mobile money payment links", "Works in your shop\u2019s currency (cedi, shilling, rand, dollar and more)", "Order marked paid the moment Flutterwave confirms", "Money settles into your own Flutterwave account"],
      steps: ["Paste your Flutterwave secret key on the Payments page", "Add the webhook link we give you in Flutterwave", "" + AI() + " sends Flutterwave links from then on"] },
    { id: "bank", name: "Self-confirming transfers", cat: "payments", by: "Through Paystack",
      desc: "Each customer gets their own transfer account in the chat. When the money lands, " + AI() + " marks the order paid by herself. No more “please check, I’ve sent it”.",
      does: ["A transfer account for each customer, sent with the payment link", "Order marked paid the moment the transfer lands", "Customer thanked and you get an alert", "Money paid into your payout account with your other Paystack payments"],
      steps: ["A customer asks to pay by transfer", "" + AI() + " sends their own account number", "The transfer lands and the order is marked paid"],
      chat: [["in", "Can I just transfer?"], ["out", "Of course! Send ₦18,500 to Wema Bank 9876543210 (KP Collections/Chioma). It confirms by itself."], ["sys", "Transfer received · ₦18,500"]],
      note: "The accounts are Paystack dedicated virtual accounts. Stafly can see that money arrived but can never move it." },
    { id: "whatsapp", name: "WhatsApp Business", cat: "channels", by: "Your existing business number", core: true,
      desc: "Where " + AI() + " lives. She replies to customers on the number they already know.",
      does: ["Replies to every customer message, day and night", "Sends photos, prices and payment links", "Hands over to you whenever you take over a chat"],
      steps: ["Message Stafly to connect your number", "We link it through the official WhatsApp Business Platform", "" + AI() + " starts replying straight away"] },
    { id: "chowdeck", name: "Chowdeck", cat: "delivery", by: "Same-day riders in Lagos", courier: "chowdeck",
      desc: "Real Chowdeck prices quoted from your customer’s address, and same-day riders booked from the order with live tracking.",
      does: ["Real delivery price from the customer’s address", "Cheapest price goes on the payment link", "Book the rider from the order in one tap", "Tracking link and delivery PIN sent on WhatsApp", "Order marked delivered by itself, then a review request"],
      steps: ["Paste your Chowdeck API key", "A customer sends their address and " + AI() + " quotes the price", "After payment, press Book courier on the order"] },
    { id: "shipbubble", name: "Shipbubble", cat: "delivery", by: "GIG, Kwik, Fez, DHL and more", courier: "shipbubble",
      desc: "One connection for many couriers: Lagos same-day, across Nigeria and abroad. " + AI() + " compares them and quotes the cheapest.",
      does: ["Prices from GIG Logistics, Kwik, Fez, DHL and others", "Cheapest price goes on the payment link", "Book the courier from the order in one tap", "Tracking link sent on WhatsApp", "Order marked delivered by itself, then a review request"],
      steps: ["Paste your Shipbubble API key and pickup address", "A customer sends their address and " + AI() + " quotes the price", "After payment, press Book courier on the order"] },
    { id: "gig", name: "GIG Logistics", cat: "delivery", by: "Through Shipbubble", courier: "shipbubble", via: true, desc: "Nationwide GIG delivery, priced and booked through your Shipbubble connection.",
      does: ["GIG prices quoted from the customer’s address", "Book pickups from the order", "Tracking link sent to the customer on WhatsApp"], steps: ["Connect Shipbubble", "GIG shows up with the other couriers", "Book it from the order"] },
    { id: "kwik", name: "Kwik Delivery", cat: "delivery", by: "Through Shipbubble", courier: "shipbubble", via: true, desc: "Same-day Kwik riders in Lagos, priced and booked through your Shipbubble connection.",
      does: ["Same-day rider prices", "Book from the order", "Tracking link sent in the chat"], steps: ["Connect Shipbubble", "Kwik shows up with the other couriers", "Book it from the order"] },
    { id: "website", name: "Your website", cat: "channels", by: "Chat bubble + WhatsApp hand-off",
      desc: "Put " + AI() + " on your own website. Visitors ask about products, prices and delivery right on the page, or tap through to WhatsApp.",
      does: ["A small chat bubble that answers with your real catalogue and prices", "“Chat on WhatsApp” button that opens your number with the product pre-filled", "Website chats land in the same Conversations inbox", "Works on any site: Wix, WordPress, Shopify or custom, by pasting one line of code"],
      steps: ["Copy one line of code from Stafly", "Paste it into your website (or send it to your web designer)", "" + AI() + " starts answering visitors straight away"],
      chat: [["in", "Hi, is the gold & wine ankara still available?"], ["out", "Yes! It’s ₦16,500 for 6 yards. Delivery to Abuja is ₦3,000. Want me to reserve one for you?"], ["sys", "Visitor continued on WhatsApp"]],
      note: "Set it up in Channels → Website: copy one line, style the bubble and switch it on." },
    { id: "telegram", name: "Telegram", cat: "channels", by: "Bot for your business",
      desc: "Customers who prefer Telegram get the same " + AI() + ": answers, prices, payment links and handover to you. You can also get your shop alerts there.",
      does: ["A Telegram bot with your business name", "Same catalogue, prices and payment links", "Telegram chats in your Conversations inbox", "Shop alerts on Telegram if you prefer"],
      steps: ["Open the Telegram page and create your bot", "Share your bot link with customers", "Chats appear next to WhatsApp"] },
    { id: "instagram", name: "Instagram DMs", cat: "channels", by: "Same " + AI() + ", same inbox", desc: "" + AI() + " answers Instagram DMs with the same catalogue and prices, all in your Conversations inbox.",
      does: ["Replies to DMs and story replies", "One inbox for WhatsApp and Instagram", "Take over any DM as yourself"], steps: ["Press Continue with Facebook", "Pick the Page your Instagram is linked to", "DMs show up in Conversations"] },
    { id: "messenger", name: "Facebook Messenger", cat: "channels", by: "Same " + AI() + ", same inbox", desc: "Customers who message your Facebook Page get the same fast, accurate answers.",
      does: ["Replies to Page messages", "Shared inbox with WhatsApp", "Same catalogue and prices"], steps: ["Press Continue with Facebook", "Pick your Page", "Messages show up in Conversations"] },
    { id: "sheets", name: "Google Sheets", cat: "productivity", by: "Automatic backup", desc: "Every order and customer copied to a Google Sheet you own, updated automatically.",
      does: ["Live copy of orders and customers", "Share with your accountant or team", "Your data, always in your own Google account"], steps: ["Connect your Google account", "Pick or create a sheet", "New orders appear as rows"] },
    { id: "calendar", name: "Google Calendar", cat: "productivity", by: "Bookings on your phone calendar", desc: "Bookings " + AI() + " takes land in your Google Calendar, with the customer’s name and service.",
      does: ["New bookings added to your calendar", "Reschedules and cancellations kept in sync", "Busy times in your calendar block booking slots"], steps: ["Connect your Google account", "Choose a calendar", "Bookings appear automatically"], bookable: true }
  ];
  function byId(id) { return LIST.find(function (x) { return x.id === id; }); }

  // ---- R103: "Notify me" is saved on the server (no WhatsApp hop) + status
  var NT = { ids: null };
  function reqs() { return NT.ids || []; }
  function loadNotify() { return D.api("/api/integrations/notify").then(function (d) { NT.ids = (d && d.ids) || []; }).catch(function () { NT.ids = NT.ids || []; }); }
  function connected() { var c = S.home && S.home.connection; return c ? !!c.connected : !!D.B.connected; }
  var PO_SET = null;
  function status(x) {
    if (x.id === "whatsapp") return connected() ? { k: "live", t: "Connected" } : { k: "warn", t: "Set up" };
    if (x.id === "flutterwave") return PMD && PMD.provider === "flutterwave" ? { k: "live", t: "Connected" } : { k: "warn", t: "Ready to connect" }; // R108
    if (x.id === "paystack" && PMD && PMD.provider === "paystack") return { k: "live", t: "Your own account" };
    if (x.id === "paystack" && PMD && PMD.provider === "flutterwave") return { k: "soon", t: "Using Flutterwave" };
    if (x.id === "paystack" && D.B.payOk === false) return { k: "soon", t: "Not in " + D.cur().code + " yet" }; // R107_CURRENCY
    if (x.id === "paystack") return !D.B.paystack ? { k: "warn", t: "Being set up" } : PO_SET === false ? { k: "warn", t: "Needs payout" } : { k: "live", t: "Active" };
    if (x.id === "bank") return D.B.paystack && D.B.dva ? { k: "live", t: "Active" } : { k: "warn", t: "Being set up" };
    if (x.id === "instagram" || x.id === "messenger") { var dd = DMX.data || {}, on = dd.connected && (x.id === "instagram" ? dd.igOn : dd.fbOn); return on ? { k: "live", t: "Live" } : dd.connected ? { k: "warn", t: "Off" } : { k: "warn", t: "Ready to connect" }; } // R112
    if (x.id === "telegram") return S.tgOn === true ? { k: "live", t: "Live" } : S.tgLinked === true ? { k: "live", t: "Alerts on" } : { k: "warn", t: "Ready to set up" };
    if (x.id === "website") return S.webchatOn ? { k: "live", t: "Live" } : { k: "warn", t: "Ready to set up" };
    if (x.courier) { var cd = CRD || {}, on = x.courier === "chowdeck" ? cd.chowKey : (cd.hasKey || cd.platformKey); return on ? { k: "live", t: x.via ? "Via Shipbubble" : "Connected" } : { k: "warn", t: x.via ? "Needs Shipbubble" : "Ready to connect" }; }
    if (reqs().indexOf(x.id) > -1) return { k: "req", t: "We’ll notify you" };
    return { k: "soon", t: "Coming soon" };
  }
  function tag(st) { return '<span class="int-st ' + st.k + '"><i></i>' + st.t + "</span>"; } // R129: one neutral label, colour only in the dot
  function action(x) {
    var st = status(x), cls = "btn btn-sm ";
    // R131: every card button carries an icon, like "Notify me"
    function bi(lbl) { var n = /^Manage/.test(lbl) ? "settings" : /payout/i.test(lbl) ? "bank" : lbl === "Details" ? "eye" : /^Set up/.test(lbl) ? "plug" : /^Connect/.test(lbl) ? "plug" : "plug"; return D.ph(n) + lbl; }
    if (x.id === "whatsapp") return '<a class="' + cls + (st.k === "live" ? "btn-ghost" : "btn-primary") + '" href="#settings/whatsapp">' + bi(st.k === "live" ? "Manage" : "Connect") + "</a>";
    if (x.id === "flutterwave") return '<a class="' + cls + (st.k === "live" ? "btn-ghost" : "btn-primary") + '" href="#payments">' + bi(st.k === "live" ? "Manage" : "Connect") + "</a>"; // R108
    if (x.id === "paystack" && D.B.payOk === false) return '<button type="button" class="' + cls + 'btn-ghost" data-int-open="paystack">' + bi("Details") + '</button>'; // R107
    if (x.id === "paystack") return '<a class="' + cls + (PO_SET === false && D.B.paystack ? "btn-primary" : "btn-ghost") + '" href="#payments">' + bi("Payouts") + "</a>";
    if (x.id === "bank") return '<button type="button" class="' + cls + 'btn-ghost" data-int-open="bank">' + bi("Details") + '</button>';
    if (x.courier) return '<a class="' + cls + (st.k === "live" || x.via ? "btn-ghost" : "btn-primary") + '" href="#courier/' + x.courier + '">' + bi(st.k === "live" ? "Manage" : x.via ? "Set up" : "Connect") + "</a>";
    if (x.id === "instagram" || x.id === "messenger") return '<a class="' + cls + (st.k === "live" ? "btn-ghost" : "btn-primary") + '" href="#instagram">' + bi(st.k === "live" ? "Manage" : "Connect") + "</a>";
    if (x.id === "telegram") return '<a class="' + cls + (st.k === "live" ? "btn-ghost" : "btn-primary") + '" href="#telegram">' + bi(st.k === "live" ? "Manage" : "Set up") + "</a>";
    if (x.id === "website") return '<a class="' + cls + (st.k === "live" ? "btn-ghost" : "btn-primary") + '" href="#website">' + bi(st.k === "live" ? "Manage" : "Set up") + "</a>";
    if (st.k === "req") return '<button type="button" class="' + cls + 'btn-ghost int-done" data-int-req="' + x.id + '" data-off="1" title="Stop notifying me">' + D.ph("bellRing") + "On the list</button>";
    return '<button type="button" class="' + cls + 'btn-ghost" data-int-req="' + x.id + '">' + D.ph("bell") + "Notify me</button>";
  }
  function request(id, off, done) {
    var x = byId(id);
    D.post("/api/integrations/notify", { id: id, on: !off }).then(function (d) {
      NT.ids = (d && d.ids) || [];
      D.toast(off ? "Okay, we won’t notify you about " + x.name : "Done. We’ll let you know the moment " + x.name + " is ready");
      D.haptic && D.haptic(); if (done) done();
    }).catch(function (e) { D.toast((PG._h && PG._h.errMsg) ? PG._h.errMsg(e, "Couldn’t save that. Try again.") : "Couldn’t save that. Try again."); });
  }

  // ---- page
  var ST = { cat: "all", q: "", stats: null }, CRD = null, PMD = null;
  PG.integrations = function (el) {
    if (!CRD && !ST.crl) { ST.crl = 1; D.api("/api/courier").then(function (d) { CRD = d; if (D.route() === "integrations") drawGrid(); }).catch(function () {}); }
    if (!PMD && !ST.pml && window.StaflyReceipts && window.StaflyReceipts.payMethodData) { ST.pml = 1; window.StaflyReceipts.payMethodData().then(function (d) { PMD = d; if (D.route() === "integrations") drawGrid(); }).catch(function () {}); }
    if (NT.ids === null && !ST.ntl) { ST.ntl = 1; loadNotify().then(function () { if (D.route() === "integrations") PG.integrations(el); }); }
    if (PO_SET === null && D.B.paystack && window.StaflyReceipts && !ST.pol) { ST.pol = 1; window.StaflyReceipts.loadPayouts().then(function (d) { PO_SET = !!(d && d.payout && d.payout.set); if (D.route() === "integrations") drawGrid(); }).catch(function () {}); }
    var pay = byId("paystack"), bank = byId("bank"), pst = status(pay), bst = status(bank);
    if (!ST.stats) loadStats(el);
    var s = ST.stats;
    function stat(label, v) { return '<div class="ifs"><small>' + label + "</small><b class=\"num\">" + (s ? v : '<span class="sk" style="display:inline-block;width:54px;height:20px"></span>') + "</b></div>"; }
    var live = LIST.filter(function (x) { return status(x).k === "live"; }).length;
    el.innerHTML =
      '<div class="page-h rise"><div><div class="eyebrow">Connect your tools</div><h1>Integrations</h1><p>Connect Stafly to the tools your business already runs on. ' + AI() + ' handles the busywork in between.</p></div>' +
        '<div class="r"><span class="int-sum"><b>' + live + "</b> connected<i></i><b>" + LIST.filter(function (x) { var k = status(x).k; return k === "soon" || k === "early" || k === "req"; }).length + "</b> coming soon</span></div></div>" +

      // R35n: Paystack and Bank transfer live in the list below; no featured block.
      // all
      '<div class="int-sec rise" style="--i:2">' +
        '<div class="int-tools"><div class="chips int-chips">' + CATS.map(function (c) { return '<button type="button" class="chip' + (ST.cat === c[0] ? " on" : "") + '" data-icat="' + c[0] + '">' + c[1] + "</button>"; }).join("") + "</div>" +
          '<label class="search int-q">' + ic("search") + '<input id="intq" placeholder="Search integrations" value="' + esc(ST.q) + '" autocomplete="off"></label>' +
          // R130: mobile gets a segmented control like Customers (short labels so all five fit)
          '<div class="tabs int-seg">' + CATS.map(function (c) { var sh = { productivity: "Tools", payments: "Pay" }[c[0]] || c[1]; return '<button type="button" class="' + (ST.cat === c[0] ? "on" : "") + '" data-icat="' + c[0] + '">' + sh + "</button>"; }).join("") + "</div></div>" +
        '<div class="int-grid" id="intgrid"></div></div>' +

      '<div class="card int-more rise" style="--i:3"><span class="int-mic">' + ic("plug") + "</span><div><b>Don\u2019t see a tool you use?</b><small>Tell us what would save you time. The most-requested integrations get built first.</small></div>" +
        '<a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="https://wa.me/' + WA + "?text=" + encodeURIComponent("Hi Stafly, I\u2019d love an integration with: ") + '">' + ic("whatsapp") + "Suggest one</a></div>";

    drawGrid();
    $$("[data-icat]", el).forEach(function (b) { b.onclick = function () { ST.cat = b.dataset.icat; $$("[data-icat]", el).forEach(function (x) { x.classList.toggle("on", x.dataset.icat === b.dataset.icat); }); drawGrid(true); }; });
    var q = $("#intq"); q.addEventListener("input", H.debounce(function () { ST.q = q.value.trim().toLowerCase(); drawGrid(true); }, 120));
    el.onclick = function (e) {
      var r = e.target.closest("[data-int-req]"); if (r) { e.stopPropagation(); request(r.dataset.intReq, !!r.dataset.off, function () { if (D.route() === "integrations") PG.integrations(el); }); return; }
      if (e.target.closest("a, input, .chip")) return;
      var o = e.target.closest("[data-int-open]"); if (o) openDetail(o.dataset.intOpen, el);
    };
  };
  function loadStats(el) {
    D.api("/api/analytics?days=30").then(function (a) {
      ST.stats = { paid: (a.conversion && a.conversion.paidCustomers) || 0, rev: (a.trend || []).reduce(function (t, d) { return t + (+d.revenue || 0); }, 0) };
    }).catch(function () { ST.stats = { paid: "\u2014", rev: 0 }; }).then(function () { if (D.route() === "integrations") PG.integrations(el); });
  }
  function drawGrid(anim) {
    var g = $("#intgrid"); if (!g) return;
    var bk = D.isBookable();
    var items = LIST.filter(function (x) {
      if (D.B.abroad && (x.courier || x.id === "bank")) return false; // R107: Nigeria-only services
      if (ST.cat !== "all" && x.cat !== ST.cat) return false;
      if (ST.q && (x.name + " " + x.by + " " + x.desc + " " + x.cat).toLowerCase().indexOf(ST.q) < 0) return false;
      return true;
    }).sort(function (a, b) { var o = { live: 0, warn: 1, req: 2, early: 3, soon: 4 }; return (o[status(a).k] - o[status(b).k]) || ((b.bookable && bk ? 1 : 0) - (a.bookable && bk ? 1 : 0)); });
    g.innerHTML = items.length ? items.map(function (x, i) {
      return '<article class="card int-card' + (anim ? " swap" : "") + '" style="--i:' + i + '" data-int-open="' + x.id + '" tabindex="0">' +
        '<div class="ic-top">' + mark(x.id) + tag(status(x)) + "</div>" +
        "<h4>" + x.name + (x.bookable && bk ? ' <em class="tag brand">For bookings</em>' : "") + "</h4><small class=\"ic-by\">" + x.by + "</small>" +
        "<p>" + x.desc + "</p>" +
        '<div class="ic-foot"><span class="ic-cat">' + (CATS.find(function (c) { return c[0] === x.cat; }) || [])[1] + "</span>" + action(x) + "</div></article>";
    }).join("") : '<div class="card empty int-empty"><h4>No integrations match \u201c' + esc(ST.q) + '\u201d</h4><p>Try another word, or suggest it to us below.</p></div>';
    $$(".int-card", g).forEach(function (c) { c.onkeydown = function (e) { if (e.key === "Enter") openDetail(c.dataset.intOpen, $("#page")); }; });
  }

  // ---- detail panel
  // R105: detail panel. Hero, then "Your setup" (live state, row by row, with the
  // next step), then what works now vs what's coming, then the example and steps.
  function setupRows(x) {
    var cd = CRD || {}, R = [];
    function row(ok, t, d, act) { R.push({ ok: ok, t: t, d: d, act: act }); }
    var payTo = '<a href="#payments" data-close>' + (PO_SET ? "Change" : "Add") + "</a>";
    if (x.id === "paystack") {
      row(D.B.paystack ? "on" : "wait", "Payment links", D.B.paystack ? AI() + " sends them when a customer is ready to pay" : "Being switched on by the Stafly team");
      row(PO_SET ? "on" : PO_SET === false ? "todo" : "wait", "Payout account", PO_SET ? "Paystack pays your bank the next working day" : "Where Paystack sends your money", D.B.paystack ? payTo : "");
      row(D.B.paystack && D.B.dva ? "on" : "wait", "Self-confirming transfers", D.B.paystack && D.B.dva ? "Each customer gets their own transfer account" : "Being switched on by the Stafly team");
    } else if (x.id === "flutterwave") {
      var fw = PMD && PMD.provider === "flutterwave";
      row(fw ? "on" : "todo", "Secret key", fw ? "Saved, ends \u2026" + esc(PMD.keyEnd) + (PMD.test ? " (test key)" : "") : "Paste it from Flutterwave \u2192 Settings \u2192 API Keys", '<a href="#payments" data-close>' + (fw ? "Manage" : "Add") + "</a>");
      row(fw ? "on" : "wait", "Payment links in " + esc(D.cur().code), fw ? AI() + " sends Flutterwave links when an order is confirmed" : "Starts once it\u2019s connected");
    } else if (x.id === "bank") {
      row(D.B.paystack ? "on" : "wait", "Paystack", D.B.paystack ? "Switched on for your shop" : "Being switched on by the Stafly team");
      row(D.B.paystack && D.B.dva ? "on" : "wait", "Transfer accounts", D.B.paystack && D.B.dva ? "Sent with every payment link" : "Being switched on by the Stafly team");
      row(PO_SET ? "on" : PO_SET === false ? "todo" : "wait", "Payout account", PO_SET ? "Transfers are paid into your bank" : "Where the money goes", D.B.paystack ? payTo : "");
    } else if (x.id === "whatsapp") {
      var con = connected();
      row(con ? "on" : "todo", "Business number", con ? AI() + " is replying on it" : "Connect your number to go live", '<a href="#settings/whatsapp" data-close>' + (con ? "Manage" : "Connect") + "</a>");
      row(D.B.alertsTo ? "on" : "todo", "Alerts to your phone", D.B.alertsTo ? "Sent to •••• " + esc(D.B.alertsTo) : "Get told about new orders and chats", '<a href="#settings/whatsapp" data-close>' + (D.B.alertsTo ? "Change" : "Add") + "</a>");
    } else if (x.courier) {
      var sb = !!(cd.hasKey || cd.platformKey), on = x.courier === "chowdeck" ? !!cd.chowKey : sb;
      if (x.via) row(sb ? "on" : "todo", "Shipbubble", sb ? "Connected, so " + x.name + " prices come through it" : "Connect Shipbubble to use " + x.name, '<a href="#courier/shipbubble" data-close>' + (sb ? "Manage" : "Set up") + "</a>");
      else row(on ? "on" : "todo", "API key", on ? "Saved" + (x.courier === "chowdeck" && cd.chowEnd ? ", ends …" + esc(cd.chowEnd) : cd.keyEnd ? ", ends …" + esc(cd.keyEnd) : "") : "Paste it from your " + x.name + " dashboard", '<a href="#courier/' + x.courier + '" data-close>' + (on ? "Change" : "Add") + "</a>");
      row(cd.pickup ? "on" : "todo", "Pickup address", cd.pickup ? esc(cd.pickup) : "Where riders collect your orders", '<a href="#courier/' + x.courier + '" data-close>' + (cd.pickup ? "Edit" : "Add") + "</a>");
      row(on && cd.on ? "on" : on ? "off" : "wait", "Live prices in chats", on && cd.on ? AI() + " quotes real prices from the customer’s address" : on ? "Switched off, so your fees by state are used" : "Starts once it’s connected", on ? '<a href="#delivery" data-close>' + (cd.on ? "Settings" : "Turn on") + "</a>" : "");
    } else if (x.id === "instagram" || x.id === "messenger") {
      var dd = DMX.data || {}, ig = x.id === "instagram";
      row(dd.connected ? "on" : "todo", "Facebook Page", dd.connected ? esc(dd.pageName || "Connected") : "Connect with Facebook to start", '<a href="#instagram" data-close>' + (dd.connected ? "Manage" : "Connect") + "</a>");
      if (ig) row(dd.hasIg ? "on" : dd.connected ? "todo" : "wait", "Instagram business account", dd.hasIg ? "@" + esc(dd.igUsername || "linked") : "Linked to your Facebook Page");
      row((ig ? dd.igOn : dd.fbOn) ? "on" : "wait", AI() + " replies", (ig ? dd.igOn : dd.fbOn) ? "On, answering every DM" : "Starts once it’s connected");
    } else if (x.id === "telegram") {
      row(S.tgOn === true ? "on" : "todo", "Customer bot", S.tgOn === true ? "Live, " + AI() + " answers customers on Telegram" : "Create your bot in one tap", '<a href="#telegram" data-close>' + (S.tgOn === true ? "Manage" : "Set up") + "</a>");
      row(S.tgLinked === true ? "on" : "wait", "Shop alerts on Telegram", S.tgLinked === true ? "Linked to your Telegram" : "Optional, link it on the Telegram page");
    } else if (x.id === "website") {
      row(S.webchatOn ? "on" : "todo", "Chat bubble", S.webchatOn ? "Live on your website" : "Copy one line of code to your site", '<a href="#website" data-close>' + (S.webchatOn ? "Manage" : "Set up") + "</a>");
    }
    return R;
  }
  // R119: each "what you get" line gets a meaning-matched icon (dashboard duotone set)
  var FIC = [[/refund/i, "undo", 1], [/cheapest/i, "tag"], [/transfer account/i, "transfer"], [/chat bubble/i, "chat"], [/whatsapp\u201d button|whatsapp" button|button/i, "whatsapp"], [/payment link|links? sent|link with/i, "link"], [/alert|thanked/i, "bell"], [/confirm|marked paid|paid the moment/i, "receipt"],
    [/by hand/i, "hand"], [/currenc|cedi/i, "globe"], [/card, bank|mobile money/i, "creditCard"], [/transfer account/i, "transfer"], [/bank|money|settles|payout/i, "bank"],
    [/photo/i, "image"], [/hands over|take over/i, "hand"], [/tracking/i, "mapPin"], [/delivered|review/i, "star"], [/price|cheapest/i, "tag"],
    [/book|rider|courier|pickup/i, "moped"], [/inbox|land in/i, "tChat"], [/bubble|website|any site/i, "globe"], [/bot/i, "send"],
    [/sheet|copy of|orders and customers/i, "table"], [/share|team/i, "users"], [/your data|google account/i, "lock", 1], [/calendar|booking|reschedul|busy/i, "calendar"],
    [/catalogue/i, "package"], [/repl|message|dm/i, "chat"]];
  var FT = {"Payment links sent right inside the WhatsApp chat": ["Pay in the chat", "Payment links sent right inside WhatsApp"], "Automatic confirmation when a customer pays": ["Auto-confirmed", "Every payment checked the moment it lands"], "Order marked paid, and you get an alert": ["Instant alerts", "Order marked paid and you\u2019re told"], "Money paid into your bank account the next working day": ["Next-day payouts", "Money in your bank the next working day"], "Mark as paid by hand for direct transfers": ["Manual mark-paid", "For customers who transfer directly"], "Refunds straight from the receipt": ["One-tap refunds", "Straight from the receipt, back to the card"], "Card, bank transfer and mobile money payment links": ["Every way to pay", "Card, bank transfer and mobile money"], "Works in your shop\u2019s currency (cedi, shilling, rand, dollar and more)": ["Your currency", "Cedi, shilling, rand, dollar and more"], "Order marked paid the moment Flutterwave confirms": ["Auto-confirmed", "Marked paid the moment Flutterwave confirms"], "Money settles into your own Flutterwave account": ["Your own account", "Money settles straight to your Flutterwave"], "A transfer account for each customer, sent with the payment link": ["One account per customer", "Sent with the payment link"], "Order marked paid the moment the transfer lands": ["Self-confirming", "Marked paid the moment the money lands"], "Customer thanked and you get an alert": ["Instant alerts", "Customer thanked, you\u2019re told"], "Money paid into your payout account with your other Paystack payments": ["One payout", "Paid out with your other Paystack money"], "Replies to every customer message, day and night": ["Always on", "Replies to every message, day and night"], "Sends photos, prices and payment links": ["Sells for you", "Photos, prices and payment links"], "Hands over to you whenever you take over a chat": ["You\u2019re in control", "Steps aside the moment you take over"], "Real delivery price from the customer\u2019s address": ["Real prices", "Quoted from the customer\u2019s address"], "Cheapest price goes on the payment link": ["Cheapest wins", "Best price goes on the payment link"], "Book the rider from the order in one tap": ["One-tap booking", "Book the rider from the order"], "Tracking link and delivery PIN sent on WhatsApp": ["Live tracking", "Tracking link and PIN sent on WhatsApp"], "Order marked delivered by itself, then a review request": ["Auto-delivered", "Then a review request goes out"], "Prices from GIG Logistics, Kwik, Fez, DHL and others": ["Many couriers", "GIG, Kwik, Fez, DHL and others"], "Book the courier from the order in one tap": ["One-tap booking", "Book the courier from the order"], "Tracking link sent on WhatsApp": ["Live tracking", "Tracking link sent on WhatsApp"], "GIG prices quoted from the customer\u2019s address": ["Real prices", "Quoted from the customer\u2019s address"], "Book pickups from the order": ["Easy pickups", "Book straight from the order"], "Tracking link sent to the customer on WhatsApp": ["Live tracking", "Sent to the customer on WhatsApp"], "Same-day rider prices": ["Same-day", "Rider prices for today"], "Book from the order": ["One-tap booking", "Straight from the order"], "Tracking link sent in the chat": ["Live tracking", "Sent in the chat"], "A small chat bubble that answers with your real catalogue and prices": ["Chat bubble", "Answers with your real catalogue and prices"], "\u201cChat on WhatsApp\u201d button that opens your number with the product pre-filled": ["WhatsApp button", "Opens your number with the product filled in"], "Website chats land in the same Conversations inbox": ["One inbox", "Website chats land in Conversations"], "Works on any site: Wix, WordPress, Shopify or custom, by pasting one line of code": ["Any website", "Wix, WordPress, Shopify, one line of code"], "A Telegram bot with your business name": ["Your own bot", "Named after your business"], "Same catalogue, prices and payment links": ["Same shop", "Catalogue, prices and payment links"], "Telegram chats in your Conversations inbox": ["One inbox", "Telegram chats in Conversations"], "Shop alerts on Telegram if you prefer": ["Alerts there too", "Get shop alerts on Telegram"], "Replies to DMs and story replies": ["DMs answered", "Including story replies"], "One inbox for WhatsApp and Instagram": ["One inbox", "WhatsApp and Instagram together"], "Take over any DM as yourself": ["You\u2019re in control", "Take over any DM as yourself"], "Replies to Page messages": ["Messages answered", "Every message to your Page"], "Shared inbox with WhatsApp": ["One inbox", "Shared with WhatsApp"], "Same catalogue and prices": ["Same shop", "Catalogue and prices stay in sync"], "Live copy of orders and customers": ["Live backup", "Orders and customers, always up to date"], "Share with your accountant or team": ["Easy sharing", "With your accountant or team"], "Your data, always in your own Google account": ["Yours to keep", "In your own Google account"], "New bookings added to your calendar": ["Auto-added", "New bookings go on your calendar"], "Reschedules and cancellations kept in sync": ["Always in sync", "Reschedules and cancellations too"], "Busy times in your calendar block booking slots": ["No double-booking", "Busy times block booking slots"]};
  function fic(t) { for (var i = 0; i < FIC.length; i++) if (FIC[i][0].test(t)) return FIC[i][2] ? ic(FIC[i][1]) : D.ph(FIC[i][1]); return D.ph("sparkle"); }
  function openDetail(id, el) {
    var x = byId(id), st = status(x); if (!x) return;
    var rows = setupRows(x), soonCard = !rows.length;
    // R118: integration panel. Connection hero (Stafly <-> brand) on a faint grid,
    // a segmented Setup / Overview switch, and plain human copy instead of badges.
    var stTx = { on: "Done", todo: "", wait: "Waiting", off: "Off" };
    var todo = rows.filter(function (r) { return r.ok === "todo"; }).length, done = rows.filter(function (r) { return r.ok === "on"; }).length;
    var lead = !rows.length ? "" : done === rows.length ? "All connected. " + AI() + " is already using it." :
      todo ? (todo === 1 ? "One thing left for you to do." : todo + " things left for you to do.") : "Waiting on the Stafly team. Nothing for you to do yet.";
    var logo = document.querySelector(".side-logo svg"), stKey = st.k === "live" ? "live" : st.k === "warn" ? "warn" : st.k === "req" ? "req" : "soon";
    // R123: the logos sit as frosted tiles on our own artwork (ui/int-hero.jpg)
    var hero = '<div class="iz-hero"><div class="iz-art"><div class="iz-link">' +
        '<span class="iz-tile"><span class="iz-me">' + (logo ? logo.outerHTML : "") + "</span></span>" +
        '<span class="iz-wire ' + stKey + '"><i></i><b>' + (stKey === "live" ? ic("check") : "") + "</b><i></i></span>" +
        '<span class="iz-tile">' + mark(x.id, 46) + "</span></div>" +
        '<span class="iz-state ' + stKey + '"><i></i>' + st.t + "</span></div>" +
        '<div class="iz-title"><h2>' + x.name + "</h2><p>" + x.by + "</p></div></div>";
    var setup = rows.length ? '<div class="iz-pane" data-pane="setup">' +
        '<div class="iz-box">' + rows.map(function (r) {
          var right = r.act ? '<span class="iz-act">' + r.act.replace("</a>", ic("chevR") + "</a>") + "</span>"
            : '<span class="iz-chip ' + r.ok + '">' + (r.ok === "on" ? ic("check") : "") + stTx[r.ok] + "</span>";
          return '<div class="iz-row ' + r.ok + '"><div class="iz-rt"><b>' + r.t + "</b><small>" + r.d + "</small></div>" + right + "</div>";
        }).join("") + "</div>" +
        (x.note ? '<p class="iz-note">' + ic("lock") + "<span>" + x.note + "</span></p>" : "") + "</div>" : "";
    var about = '<div class="iz-pane" data-pane="about">' +
        (rows.length ? "" : '<div class="iz-box iz-wait"><b>' + (st.k === "req" ? "You\u2019re on the list" : "Not available yet") + "</b><small>" +
          (st.k === "req" ? "We\u2019ll tell you the moment " + x.name + " is ready for your shop." : "Tap below and we\u2019ll tell you the moment it\u2019s ready.") + "</small></div>") +
        '<p class="iz-desc">' + x.desc + "</p>" +
        '<h5 class="iz-h">' + (soonCard ? "What it will do" : "What you get") + "</h5>" +
        '<div class="iz-feats' + (x.does.length % 2 ? " odd" : "") + '">' + x.does.map(function (f) { var t = FT[f]; return '<div class="iz-feat">' + fic(f) + (t ? "<b>" + t[0] + "</b><p>" + t[1] + "</p>" : "<p class=\"solo\">" + f + "</p>") + "</div>"; }).join("") + "</div>" +
        (x.soon || []).map(function (f) { return '<div class="iz-next">' + D.ph("clock") + "<p><b>Coming next</b>" + f + "</p><em>Soon</em></div>"; }).join("") +
        '<div class="iz-tl"><div class="iz-tlh"><span class="iz-tli">' + D.ph("lightning") + '</span><div><b>Live in ' + x.steps.length + " steps</b><small>" + (rows.length ? "Most shops finish in a few minutes" : "Once it\u2019s available") + "</small></div></div>" +
          '<ol class="iz-tls">' + x.steps.map(function (t, i) { return '<li><i></i><div><small>Step ' + (i + 1) + "</small><p>" + t + "</p></div></li>"; }).join("") +
          '<li class="end"><i></i><div><p>' + (soonCard ? "Ready when it launches" : "You\u2019re live, " + AI() + " takes it from here") + "</p></div></li></ol></div>" +
        (!rows.length && x.note ? '<p class="iz-note">' + ic("lock") + "<span>" + x.note + "</span></p>" : "") + "</div>";
    var first = rows.length && done < rows.length ? "setup" : rows.length ? "setup" : "about";
    var body = hero +
      (rows.length ? '<div class="iz-tabs" role="tablist"><button type="button" role="tab" data-iztab="setup">Setup</button><button type="button" role="tab" data-iztab="about">Overview</button></div>' : "") +
      setup + about;
    var foot;
    if (x.id === "whatsapp") foot = '<a class="btn btn-primary" href="#settings/whatsapp" data-close>' + (st.k === "live" ? "Manage WhatsApp" : "Connect WhatsApp") + "</a>";
    else if (x.id === "flutterwave") foot = '<a class="btn btn-primary" href="#payments" data-close>' + (PMD && PMD.provider === "flutterwave" ? "Manage Flutterwave" : "Connect Flutterwave") + "</a>";
    else if (x.id === "paystack" || x.id === "bank") foot = '<a class="btn btn-primary" href="#payments" data-close>' + (PO_SET === false && D.B.paystack ? "Add payout account" : "Payouts and bank details") + "</a>";
    else if (x.courier) foot = '<a class="btn btn-primary" href="#courier/' + x.courier + '" data-close>' + (st.k === "live" ? "Manage" : "Connect " + (x.courier === "chowdeck" ? "Chowdeck" : "Shipbubble")) + "</a>";
    else if (x.id === "instagram" || x.id === "messenger") foot = '<a class="btn btn-primary" href="#instagram" data-close>' + (st.k === "live" ? "Manage" : "Connect with Facebook") + "</a>";
    else if (x.id === "telegram") foot = '<a class="btn btn-primary" href="#telegram" data-close>' + (st.k === "live" ? "Manage Telegram" : "Set up Telegram") + "</a>";
    else if (x.id === "website") foot = '<a class="btn btn-primary" href="#website" data-close>' + (st.k === "live" ? "Manage website chat" : "Set up website chat") + "</a>";
    else if (st.k === "req") foot = '<button class="btn btn-ghost" data-p-req data-off="1">Stop notifying me</button><button class="btn btn-ghost" disabled>' + D.ph("bellRing") + "You\u2019re on the list</button>";
    else foot = '<button class="btn btn-primary" data-p-req>' + D.ph("bell") + "Notify me when it\u2019s ready</button>";
    var p = H.panel(x.name, "", body, foot);
    p.classList.add("int-panel", "iz-panel");
    function tab(t) { $$("[data-iztab]", p).forEach(function (b) { var on = b.dataset.iztab === t; b.classList.toggle("on", on); b.setAttribute("aria-selected", on); });
      $$("[data-pane]", p).forEach(function (q) { q.hidden = q.dataset.pane !== t; }); }
    tab(first); $$("[data-iztab]", p).forEach(function (b) { b.onclick = function () { tab(b.dataset.iztab); p.querySelector(".panel-b").scrollTop = 0; }; });
    p.querySelector(".iz-hero").insertAdjacentHTML("afterbegin", '<button type="button" class="icon-btn iz-x" aria-label="Close">' + ic("plus") + "</button>");
    p.querySelector(".iz-x").onclick = function () { p.close(); };
    var rq = p.querySelector("[data-p-req]"); if (rq) rq.onclick = function () { request(x.id, !!rq.dataset.off, function () { p.close(); if (D.route() === "integrations") PG.integrations(el); }); };
    $$("[data-close]", p).forEach(function (a) { a.addEventListener("click", function () { p.close(); }); });
  }

  // ================================================================ R112: Instagram & Messenger page
  var DMX = { data: null };
  function dmLoad() { return D.api("/api/meta-dm").then(function (d) { DMX.data = d; var on = !!(d && d.connected && (d.igOn || d.fbOn)); if (S.dmOn !== on) { S.dmOn = on; D.drawSide && D.drawSide(); } return d; }); }
  dmLoad().catch(function () {});
  PG.instagram = function (el) {
    var flag = D.param();
    if (!DMX.data || flag) { el.innerHTML = '<div class="card" style="height:300px;padding:22px"><div class="sk" style="height:100%"></div></div>'; dmLoad().then(function () {
      var msgs = { connected: "Connected. " + AI() + " now answers your DMs.", pick: "Pick the Facebook Page to connect.", nopages: "No Facebook Page found on that account. Create one, link your Instagram to it, then try again.", cancelled: "Connection cancelled.", expired: "That took too long. Press Continue with Facebook again.", error: "Facebook didn’t finish connecting. Try again." };
      if (flag && msgs[flag]) D.toast(msgs[flag]);
      if (flag) history.replaceState(null, "", "#instagram");
      if (D.route() === "instagram") PG.instagram(el);
    }).catch(function () { el.innerHTML = '<div class="card empty"><h4>Couldn’t load this page</h4><p>Check your connection and try again.</p></div>'; }); return; }
    var d = DMX.data;
    function sw(k, on, label) { return '<button type="button" class="switch' + (on ? " on" : "") + '" role="switch" aria-checked="' + !!on + '" aria-label="' + label + '" data-dmsw="' + k + '"><i></i></button>'; }
    var hero, body;
    if (d.connected) {
      hero = '<div class="dm-hero"><div class="dm-marks">' + mark("instagram", 46) + mark("messenger", 46) + "</div><div><b>" + esc(d.pageName || "Your Page") + "</b><small>" +
        (d.hasIg ? "Instagram @" + esc(d.igUsername || "linked") + " and Messenger" : "Messenger only. No Instagram business account is linked to this Page.") + '</small></div><span class="int-st live"><i></i>Connected</span></div>';
      body = '<div class="dm-rows">' +
        '<div class="dm-row">' + mark("instagram", 36) + '<div><b>Instagram DMs</b><small>' + (d.hasIg ? AI() + " answers DMs and story replies on @" + esc(d.igUsername || "") : "Link an Instagram business account to your Page, then reconnect") + "</small></div>" + (d.hasIg ? sw("igOn", d.igOn, "Instagram DMs") : "") + "</div>" +
        '<div class="dm-row">' + mark("messenger", 36) + '<div><b>Messenger</b><small>' + AI() + " answers messages sent to " + esc(d.pageName || "your Page") + "</small></div>" + sw("fbOn", d.fbOn, "Messenger") + "</div></div>" +
        '<div class="dm-foot"><a class="btn btn-ghost btn-sm" href="#conversations">' + ic("chat") + 'Open inbox</a><span class="grow"></span><a class="btn btn-ghost btn-sm" href="/api/meta-dm/start">Change Page</a><button type="button" class="btn btn-ghost btn-sm cr-rm" data-dmrm>Disconnect</button></div>';
    } else if (d.pending && d.pending.length) {
      hero = '<div class="dm-intro"><div class="dm-marks">' + mark("instagram", 52) + mark("messenger", 52) + "</div><h2>Which Page should " + AI() + " answer for?</h2><p>Pick the Facebook Page your Instagram is linked to.</p></div>";
      body = '<div class="dm-pick">' + d.pending.map(function (p) {
        return '<button type="button" class="pm-opt" data-dmpick="' + esc(p.id) + '">' + mark(p.ig ? "instagram" : "messenger", 38) + "<span><b>" + esc(p.name) + "</b><small>" + (p.ig ? "Instagram @" + esc(p.ig) + " linked" : "No Instagram linked, Messenger only") + '</small></span><i class="pm-radio"></i></button>';
      }).join("") + "</div>";
    } else {
      hero = '<div class="dm-intro"><div class="dm-marks">' + mark("instagram", 56) + mark("messenger", 56) + "</div>" +
        "<h2>Your DMs, answered too</h2><p>" + AI() + " replies on Instagram and Messenger with the same prices, photos and payment links as WhatsApp.</p></div>";
      body = '<a class="btn dm-go' + (d.appReady ? "" : " disabled") + '" href="' + (d.appReady ? "/api/meta-dm/start" : "#instagram") + '">' + D.ph("facebook", "f") + "Continue with Facebook</a>" +
        '<ol class="rvh-steps dm-steps"><li><span class="rvh-ic">' + D.ph("facebook") + '</span><div><b>Log in with Facebook</b><p>The account that manages your business Page.</p></div></li>' +
          '<li><span class="rvh-ic">' + D.ph("instagram") + "</span><div><b>Pick your Page</b><p>The one your Instagram is linked to.</p></div></li>" +
          '<li><span class="rvh-ic">' + D.ph("chat") + "</span><div><b>" + AI() + " starts replying</b><p>Every DM shows up in Conversations.</p></div></li></ol>" +
        '<small class="dm-need"><span>' + "Your Instagram needs to be a Business or Creator account linked to a Facebook Page." + (d.appReady ? "" : " Stafly’s Meta app isn’t set up on the server yet.") + "</span></small>";
    }
    var shop = esc((S.home && S.home.profile && S.home.profile.businessName) || D.B.businessName || "Your shop");
    var handle = d.igUsername ? "@" + esc(d.igUsername) : shop;
    var preview = '<div class="card dm-prev rise" style="--i:2"><div class="dm-prev-l">Preview</div>' +
      '<div class="dm-phone"><div class="dm-ph-top">' + mark("instagram", 30) + "<div><b>" + handle + "</b><small>" + AI() + " is replying</small></div></div>" +
        '<div class="dm-ph-body">' +
          '<div class="dm-dm in"><i class="dm-av">T</i><span>Hi! How much is the denim jacket? 👀</span></div>' +
          '<div class="dm-dm out"><span>Hi Tolu! It’s ₦25,000. Here it is 👇</span></div>' +
          '<div class="dm-dm out"><span class="dm-photo">' + D.ph("image") + "<em>Denim jacket · ₦25,000</em></span></div>" +
          '<div class="dm-dm in"><i class="dm-av">T</i><span>Nice. Deliver to Lekki?</span></div>' +
          '<div class="dm-dm out"><span>Yes, ₦2,500 to Lekki. Total ₦27,500. Here’s your payment link: <u>paystack.com/pay/…</u></span></div>' +
          '<div class="dm-paid">' + ic("check") + "Paid · ₦27,500</div>" +
        "</div></div>" +
      '<ul class="dm-can">' + [["chat", "Answers with your real prices"], ["image", "Sends product photos"], ["creditCard", "Sends payment links"], ["users", "Remembers every customer"]].map(function (x) { return "<li>" + D.ph(x[0]) + "<span>" + x[1] + "</span></li>"; }).join("") + "</ul>" +
      '<p class="dm-24">' + ic("clock") + "Like WhatsApp, a business can reply on Instagram and Messenger within 24 hours of the customer’s last message.</p></div>";
    el.innerHTML = '<div class="page-h rise"><div><h1>Instagram & Messenger</h1><p>Let ' + AI() + " answer the people who DM your business, not just WhatsApp.</p></div></div>" +
      '<div class="dm-grid"><div class="card st-card dm-card rise' + (d.connected ? "" : " dm-start") + '" style="--i:1">' + hero + body + "</div>" + preview + "</div>";
    $$("[data-dmpick]", el).forEach(function (b) { b.onclick = function () {
      b.classList.add("on"); D.post("/api/meta-dm", { pickPage: b.dataset.dmpick }).then(function (r) { D.toast(esc(r.pageName || "Page") + " connected"); DMX.data = null; PG.instagram(el); }).catch(function (e) { b.classList.remove("on"); D.toast(H.errMsg(e, "Couldn’t connect that Page.")); });
    }; });
    $$("[data-dmsw]", el).forEach(function (b) { b.onclick = function () {
      var k = b.dataset.dmsw, v = !b.classList.contains("on"), body = {}; body[k] = v;
      D.post("/api/meta-dm", body).then(function () { DMX.data[k] = v; D.toast((k === "igOn" ? "Instagram DMs " : "Messenger ") + (v ? "on" : "off")); dmLoad().then(function () { PG.instagram(el); }); }).catch(function (e) { D.toast(H.errMsg(e, "Couldn’t change it.")); });
    }; });
    var rm = $("[data-dmrm]", el); if (rm) rm.onclick = function () {
      H.confirmDlg("Disconnect " + (d.pageName || "this Page") + "?", AI() + " stops answering Instagram and Messenger. Your past conversations stay.", "Disconnect").then(function (y) {
        if (!y) return; D.post("/api/meta-dm", { remove: true }).then(function () { D.toast("Disconnected"); DMX.data = null; PG.instagram(el); }).catch(function (e) { D.toast(H.errMsg(e, "Couldn’t disconnect.")); });
      });
    };
  };

  if (D.route() === "integrations" && S.home) D.render();
})();
