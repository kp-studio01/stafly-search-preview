/* Stafly.AI dashboard · Website chat (#website)
   The seller turns the chat bubble on, copies one line of code onto their website, and styles it
   (colour, side, button label, greeting, quick replies, WhatsApp hand-off). The live preview on the
   right redraws on every change. Saved with POST /api/webchat/settings; read with GET /api/webchat.
   Website chats themselves live in Conversations (customers whose id starts with "web_"). */
(function () {
  "use strict";
  function AI() { return (window.SD && window.SD.aiName) ? window.SD.aiName() : "Amara"; }
  var D = window.SD, S = D.S, ic = D.ic, esc = D.esc, $ = D.$, $$ = D.$$;
  var PG = window.StaflyPages, H = PG._h;
  var COLORS = ["#7551DC", "#4F46E5", "#2563EB", "#0E7490", "#0D9488", "#15803D", "#D97706", "#D4A017", "#BC4B2A", "#E11D48", "#DB2777", "#17171C"];
  // Theme pack: a preset fills in colour, window, header, shape and icon at once; each can still be changed after.
  var THEMES = [
    { id: "classic", name: "Classic", color: "#7551DC", mode: "light", header: "solid", shape: "round", icon: "chat" },
    { id: "midnight", name: "Midnight", color: "#8B7CF6", mode: "dark", header: "solid", shape: "round", icon: "sparkle" },
    { id: "minimal", name: "Minimal", color: "#17171C", mode: "light", header: "clean", shape: "square", icon: "chat" },
    { id: "warm", name: "Warm", color: "#BC4B2A", mode: "light", header: "soft", shape: "round", icon: "wave" },
    { id: "ocean", name: "Ocean", color: "#0E7490", mode: "light", header: "solid", shape: "round", icon: "chat" },
    { id: "forest", name: "Forest", color: "#15803D", mode: "auto", header: "soft", shape: "square", icon: "bag" },
    { id: "blush", name: "Blush", color: "#DB2777", mode: "light", header: "soft", shape: "round", icon: "sparkle" },
    { id: "gold", name: "Noir Gold", color: "#D4A017", mode: "dark", header: "clean", shape: "square", icon: "sparkle" }
  ];
  var THEME_KEYS = ["color", "mode", "header", "shape", "icon"];
  var BICON = {
    chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.5 8.5 0 0 1-12.6 7.4L3 20.5l1.6-5.1A8.5 8.5 0 1 1 21 11.5z"/></svg>',
    sparkle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5l1.9 5.1 5.1 1.9-5.1 1.9L12 17.5l-1.9-5.1L5 10.5l5.1-1.9z"/><path d="M19 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/></svg>',
    wave: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12"/><path d="M11 11.5v-7a1.5 1.5 0 0 1 3 0v7"/><path d="M14 11.5V6a1.5 1.5 0 0 1 3 0v8.5a6.5 6.5 0 0 1-6.5 6.5h-.3a6.5 6.5 0 0 1-5.1-2.5L3.6 16a1.6 1.6 0 0 1 2.4-2.1L8 15.5"/></svg>',
    bag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M5 8h14l-1.2 11.1a2 2 0 0 1-2 1.9H8.2a2 2 0 0 1-2-1.9z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/></svg>'
  };
  // same maths as widget.js, so the preview matches the real bubble
  function rgb(hex) { var n = parseInt(String(hex || "#7551DC").slice(1), 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function lum(hex) { return rgb(hex).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }).reduce(function (t, v, i) { return t + v * [0.2126, 0.7152, 0.0722][i]; }, 0); }
  function mix(hex, to, amt) { var a = rgb(hex), b = rgb(to); return "#" + a.map(function (v, i) { return ("0" + Math.round(v + (b[i] - v) * amt).toString(16)).slice(-2); }).join(""); }
  function onColor(hex) { var L = lum(hex); return 1.05 / (L + 0.05) >= (L + 0.05) / 0.0588 ? "#FFFFFF" : "#17171C"; }
  function themeVars(hex) { var L = lum(hex); return "--wc:" + hex + ";--won:" + onColor(hex) + ";--wctl:" + (L > 0.35 ? mix(hex, "#000000", 0.38) : hex) + ";--wctd:" + (L < 0.12 ? mix(hex, "#FFFFFF", 0.5) : hex); }
  function validHex(h) { return /^#[0-9A-F]{6}$/i.test(String(h || "")); }
  function matchTheme(st) { var t = THEMES.find(function (t) { return THEME_KEYS.every(function (k) { return String(st[k]).toUpperCase() === String(t[k]).toUpperCase(); }); }); return t ? t.id : "custom"; }
  function darkPv(st) { return st.mode === "dark" || (st.mode === "auto" && window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches); }
  var PLATFORMS = [
    ["any", "Any website", "Paste the line just before the closing <b>&lt;/body&gt;</b> tag of your site, on every page you want " + AI() + " to appear. That\u2019s it."],
    ["wordpress", "WordPress", "Install the free <b>WPCode</b> plugin, go to <b>Code Snippets \u2192 Header &amp; Footer</b>, paste the line into <b>Footer</b> and save."],
    ["wix", "Wix", "Open <b>Settings \u2192 Custom code</b>, click <b>+ Add custom code</b>, paste the line, choose <b>All pages</b> and <b>Body \u2013 end</b>, then apply."],
    ["shopify", "Shopify", "Go to <b>Online Store \u2192 Themes \u2192 \u2026 \u2192 Edit code</b>, open <b>theme.liquid</b> and paste the line just above <b>&lt;/body&gt;</b>. Save."],
    ["squarespace", "Squarespace", "Open <b>Settings \u2192 Advanced \u2192 Code injection</b> and paste the line into <b>Footer</b>. Save. (Needs a Business plan or higher.)"]
  ];
  var W = { data: null, st: null, saved: "", plat: "any", pv: "open", loading: null };

  function sid() { return (W.data && W.data.sellerId) || D.B.sellerId || "your-seller-id"; }
  function origin() { var o = location.origin; return o && o !== "null" && !/^file:/.test(o) ? o : "https://stafly.onrender.com"; }
  function snippet() { return '<script src="' + origin() + '/widget.js" data-seller="' + sid() + '" async></script>'; }
  function prof() { return (S.home && S.home.profile) || {}; }
  function biz() { return prof().businessName || D.B.businessName || "Your business"; }
  function webChats() {
    return ((S.dash && S.dash.customers) || []).filter(PG._isWeb || function (c) { return String(c.phone || "").indexOf("web_") === 0; })
      .sort(function (a, b) { return Date.parse(b.last_contact || 0) - Date.parse(a.last_contact || 0); });
  }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function dirty() { return W.st && JSON.stringify(W.st) !== W.saved; }

  function load(force) {
    if (W.data && !force) return Promise.resolve(W.data);
    if (W.loading) return W.loading;
    W.loading = D.api("/api/webchat").then(function (d) {
      d = d || {};
      var def = d.defaults || { enabled: false, theme: "classic", color: "#7551DC", mode: "light", header: "solid", shape: "round", icon: "chat", position: "right", label: "Chat with us", showLabel: true, greeting: "Hi there \uD83D\uDC4B How can I help you today?", quickReplies: [], whatsapp: "", showWhatsApp: true };
      d.settings = Object.assign({}, def, d.settings || {});
      d.stats = d.stats || { chats: 0, messages: 0, handoffs: 0, daily: [] };
      W.data = d; W.st = clone(d.settings); W.saved = JSON.stringify(W.st); W.loading = null;
      if (S.webchatOn !== !!d.settings.enabled) { S.webchatOn = !!d.settings.enabled; D.drawSide(); if (D.route() === "integrations") D.render(); }
      return d;
    }).catch(function (e) { W.loading = null; throw e; });
    return W.loading;
  }

  // ------------------------------------------------------------ page
  PG.website = function (el) {
    if (!W.data) {
      el.innerHTML = '<div class="page-h rise"><div><div class="eyebrow">Channels</div><h1>Website chat</h1><p>Loading\u2026</p></div></div>' +
        '<section class="card kstrip">' + [1, 2, 3, 4].map(function () { return '<div class="k"><div class="sk" style="height:14px;width:55%"></div><div class="sk" style="height:30px;width:60%;margin:18px 0 12px"></div></div>'; }).join("") + "</section>" +
        '<div class="card" style="height:420px;padding:22px"><div class="sk" style="height:100%"></div></div>';
      load().then(function () { if (D.route() === "website") PG.website(el); }).catch(function () {
        el.innerHTML = '<div class="card empty"><div class="ic">' + ic("alert") + "</div><h4>Couldn\u2019t load website chat</h4><p>Check your connection and refresh the page.</p></div>";
      });
      return;
    }
    var st = W.st, s = W.data.stats, chats = webChats(), waiting = chats.filter(function (c) { return c.paused === "yes"; }).length;
    function kc(c, icon, v, l, sub) { return D.kcell({ c: c, icon: icon, label: l, value: String(v), vs: sub || "", count: false }); }
    el.innerHTML =
      '<div class="page-h rise"><div><div class="eyebrow">Channels</div><h1>Website chat</h1><p>Put ' + AI() + ' on your own website. Visitors get instant answers from your real products and prices, and buyers tap through to WhatsApp to pay.</p></div>' +
        '<div class="r"><a class="btn btn-ghost" target="_blank" rel="noopener" href="/w/' + esc(sid()) + '/try">' + ic("external") + '<span class="hide-s">Try it on a sample page</span><span class="show-s">Try it</span></a>' +
        '<button type="button" class="wc-onoff' + (W.data.settings.enabled ? " on" : "") + '" data-wc-enable role="switch" aria-checked="' + !!W.data.settings.enabled + '"><span class="switch' + (W.data.settings.enabled ? " on" : "") + '"><i></i></span><span>' + (W.data.settings.enabled ? "Live on your site" : "Turned off") + "</span></button></div></div>" +
      '<section class="card kstrip rise" style="--i:1">' +
        kc("c-purple", "chat", s.chats, "Website chats", "last 7 days") +
        kc("c-blue", "sparkle", s.messages, "Answered", "messages, 7 days") +
        kc("c-green", "whatsapp", s.handoffs, "To WhatsApp", "ready to pay or book") +
        kc("c-amber", "hand", waiting, "Waiting for you", waiting ? "you took these over" : "all handled") +
      "</section>" +
      (W.data.settings.enabled ? "" : '<div class="alert rise wc-alert" style="--i:2">' + ic("globe") + "<div><b>Your chat bubble is turned off.</b> Visitors won\u2019t see it yet. Style it below, then switch it on and paste the code on your site.</div>" +
        '<button type="button" class="btn btn-primary btn-sm" data-wc-enable>Turn it on</button></div>') +
      '<div class="rs-grid wc-grid rise" style="--i:2"><div class="rs-form">' +
        installCard() + lookCard() + greetCard() + waCard() +
        '<div class="wc-save" id="wcsave" aria-live="polite"><span>' + ic("edit") + "You have unsaved changes</span><button type=\"button\" class=\"btn btn-ghost btn-sm\" data-wc-discard>Discard</button><button type=\"button\" class=\"btn btn-primary btn-sm\" data-wc-save>Save changes</button></div>" +
      '</div><div class="rs-prev wc-prev"><div class="rs-pl">' + ic("eye") + 'Live preview<div class="seg wc-pvseg" id="wcpv"><button type="button" data-pv="open" class="' + (W.pv === "open" ? "on" : "") + '">Open</button><button type="button" data-pv="closed" class="' + (W.pv === "closed" ? "on" : "") + '">Closed</button></div></div><div id="wcprev"></div>' +
        '<p class="wc-pnote">' + ic("sparkle") + "" + AI() + " answers with your real prices and delivery fees, the same as on WhatsApp.</p></div></div>" +
      recentCard(chats);
    bind(el);
    preview();
    saveBar();
  };

  function installCard() {
    var p = PLATFORMS.find(function (x) { return x[0] === W.plat; }) || PLATFORMS[0];
    return '<div class="card st-card wc-card"><div class="wc-h"><span class="wc-n">1</span><div><h3>Add it to your website</h3><small>One line of code. Works on WordPress, Wix, Shopify, Squarespace or any custom site.</small></div></div>' +
      '<div class="wc-code"><code id="wccode">' + esc(snippet()) + '</code><button type="button" class="btn btn-soft btn-sm" data-wc-copy>' + ic("copy") + "<span>Copy</span></button></div>" +
      '<div class="wc-plats" role="tablist">' + PLATFORMS.map(function (x) { return '<button type="button" role="tab" aria-selected="' + (x[0] === W.plat) + '" class="chip' + (x[0] === W.plat ? " on" : "") + '" data-plat="' + x[0] + '">' + x[1] + "</button>"; }).join("") + "</div>" +
      '<p class="wc-tip" id="wctip">' + p[2] + "</p>" +
      '<div class="wc-links"><a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent("Hi! Please add this line to our website, just before </body> on every page. It adds our Stafly.AI chat assistant:\n\n" + snippet()) + '">' + ic("whatsapp") + "Send to my web designer</a>" +
        '<a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="/w/' + esc(sid()) + '/try">' + ic("external") + "Open sample page</a></div></div>";
  }
  function seg(id, key, opts) {
    var v = W.st[key];
    return '<div class="seg full" id="' + id + '" data-key="' + key + '">' + opts.map(function (o) { return '<button type="button" data-v="' + o[0] + '" class="' + (v === o[0] ? "on" : "") + '">' + o[1] + "</button>"; }).join("") + "</div>";
  }
  function lookCard() {
    var st = W.st, col = String(st.color || "").toUpperCase(), custom = COLORS.indexOf(col) < 0, cur = matchTheme(st);
    return '<div class="card st-card wc-card"><div class="wc-h"><span class="wc-n">2</span><div><h3>Make it yours</h3><small>Start from a theme, then fine-tune anything.</small></div></div>' +
      '<div class="field full"><span>Theme</span><div class="wt-grid" id="wctheme" role="radiogroup" aria-label="Theme">' + THEMES.map(function (t) {
        return '<button type="button" role="radio" aria-checked="' + (cur === t.id) + '" data-theme-id="' + t.id + '" class="wt' + (cur === t.id ? " on" : "") + (t.mode === "dark" ? " dk" : t.mode === "auto" ? " au" : "") + " h-" + t.header + (t.shape === "square" ? " sq" : "") + '" style="' + themeVars(t.color) + '">' +
          '<span class="wt-win"><i class="wt-hd"><em></em></i><i class="wt-b a"></i><i class="wt-b v"></i></span><span class="wt-l">' + BICON[t.icon] + "</span><b>" + esc(t.name) + "</b></button>";
      }).join("") + "</div>" + (cur === "custom" ? '<small class="faint wt-note">' + ic("sparkle") + "Custom mix. Pick a theme to start over.</small>" : "") + "</div>" +
      '<div class="form-grid">' +
        '<div class="field full"><span>Colour</span><div class="swatches wc-sw" id="wccolor">' + COLORS.map(function (c) { return '<button type="button" data-c="' + c + '" class="' + (col === c ? "on" : "") + '" style="--sw:' + c + '" aria-label="Colour ' + c + '"></button>'; }).join("") +
          '<label class="wc-pick' + (custom ? " on" : "") + '" style="--sw:' + (custom && validHex(col) ? col : "#7551DC") + '" title="Any colour"><input type="color" id="wcpick" value="' + (validHex(col) ? col.toLowerCase() : "#7551dc") + '" aria-label="Pick any colour">' + ic("plus") + "</label>" +
          '<span class="wc-hex"><i>#</i><input class="input num" id="wchex" maxlength="7" spellcheck="false" autocomplete="off" value="' + esc(col.replace("#", "")) + '" aria-label="Colour code"></span></div></div>' +
        '<div class="field"><span>Window</span>' + seg("wcmode", "mode", [["light", "Light"], ["dark", "Dark"], ["auto", "Auto"]]) + '<small class="faint">' + (st.mode === "auto" ? "Follows each visitor\u2019s phone or laptop setting." : st.mode === "dark" ? "Great on dark websites." : "Clean and bright on most sites.") + "</small></div>" +
        '<div class="field"><span>Header</span>' + seg("wchead", "header", [["solid", "Solid"], ["soft", "Soft"], ["clean", "Clean"]]) + "</div>" +
        '<div class="field"><span>Corners</span>' + seg("wcshape", "shape", [["round", "Round"], ["square", "Soft square"]]) + "</div>" +
        '<div class="field"><span>Button icon</span><div class="wc-icons" id="wcicon">' + Object.keys(BICON).map(function (k) { return '<button type="button" data-v="' + k + '" class="' + (st.icon === k ? "on" : "") + '" aria-label="' + k + ' icon">' + BICON[k] + "</button>"; }).join("") + "</div></div>" +
        '<div class="field"><span>Position</span><div class="seg full" id="wcpos"><button type="button" data-pos="left" class="' + (st.position === "left" ? "on" : "") + '">Bottom left</button><button type="button" data-pos="right" class="' + (st.position !== "left" ? "on" : "") + '">Bottom right</button></div></div>' +
        '<div class="field"><span>Button style</span><div class="seg full" id="wcshow"><button type="button" data-show="1" class="' + (st.showLabel ? "on" : "") + '">Icon + text</button><button type="button" data-show="0" class="' + (st.showLabel ? "" : "on") + '">Icon only</button></div></div>' +
        '<label class="field full"><span>Button text</span><input class="input" id="wclabel" maxlength="28" placeholder="Chat with us" value="' + esc(st.label) + '"' + (st.showLabel ? "" : " disabled") + "></label>" +
      "</div></div>";
  }
  function greetCard() {
    var st = W.st, q = (st.quickReplies || []).slice(0, 4);
    while (q.length < 4) q.push("");
    return '<div class="card st-card wc-card"><div class="wc-h"><span class="wc-n">3</span><div><h3>What ' + AI() + ' says first</h3><small>The welcome message, and tap-to-ask buttons for common questions.</small></div></div>' +
      '<label class="field full"><span>Welcome message</span><textarea class="textarea" id="wcgreet" maxlength="240" rows="3">' + esc(st.greeting) + '</textarea><small class="faint"><span id="wcgc">' + (st.greeting || "").length + "</span>/240</small></label>" +
      '<div class="field full"><span>Quick questions <em class="faint">up to 4, optional</em></span><div class="wc-qr">' +
        q.map(function (v, i) { return '<input class="input" data-qr="' + i + '" maxlength="40" placeholder="' + ["e.g. What do you sell?", "e.g. How much is delivery?", "e.g. How do I pay?", "e.g. Where are you located?"][i] + '" value="' + esc(v) + '">'; }).join("") +
      "</div></div></div>";
  }
  function waCard() {
    var st = W.st;
    return '<div class="card st-card wc-card"><div class="wc-h"><span class="wc-n">4</span><div><h3>Finishing on WhatsApp</h3><small>Payments and bookings are completed on WhatsApp, where ' + AI() + ' sends the payment link and the receipt.</small></div></div>' +
      '<div class="srow"><div class="srow-t"><b>Hand buyers over to WhatsApp</b><small>When a visitor is ready to pay or book, they get a \u201cContinue on WhatsApp\u201d button with their order already typed.</small></div><div class="srow-c"><button type="button" class="switch' + (st.showWhatsApp ? " on" : "") + '" role="switch" aria-checked="' + !!st.showWhatsApp + '" aria-label="Hand over to WhatsApp" data-wc-wa><i></i></button></div></div>' +
      '<label class="field wc-wanum' + (st.showWhatsApp ? "" : " off") + '"><span>Your WhatsApp number</span><input class="input num" id="wcwa" inputmode="tel" maxlength="20" placeholder="0803 123 4567" value="' + esc(st.whatsapp ? D.phoneFmt(st.whatsapp) : "") + '"' + (st.showWhatsApp ? "" : " disabled") + '><small class="faint" id="wcwah">' + (st.whatsapp ? "Buyers land in this chat with their order ready to send." : "Add the number your customers message. Without it, " + AI() + " asks visitors for their number instead.") + "</small></label>" +
      '<div class="wc-flow" aria-hidden="true"><span>' + ic("globe") + "Asks on your site</span><i></i><span>" + ic("chat") + "" + AI() + " answers</span><i></i><span>" + ic("whatsapp") + "Pays on WhatsApp</span><i></i><span>" + ic("receipt") + "Gets a receipt</span></div></div>";
  }
  function recentCard(chats) {
    var rows = chats.slice(0, 6);
    return '<div class="card wc-recent rise" style="--i:3"><div class="card-h"><div><h3>Recent website chats</h3><p>' + (chats.length ? chats.length + " visitor" + (chats.length === 1 ? "" : "s") + " so far. Open one to read it or take over." : "Chats from your website will show up here and in Conversations.") + "</p></div>" +
      (chats.length ? '<a class="btn btn-ghost btn-sm" href="#conversations">All conversations' + ic("chevR") + "</a>" : "") + "</div>" +
      (rows.length ? '<div class="wc-list">' + rows.map(function (c) {
        var st = D.statusOf(c), name = c.wa_name || "Website visitor";
        return '<a class="wc-row" href="#conversations/' + esc(c.phone) + '">' + D.avatar(name, c.phone) +
          '<div class="wc-rt"><div class="wc-rh"><b>' + esc(name) + "</b>" + (c.web_page ? '<span class="wc-page num">' + esc(c.web_page) + "</span>" : "") + "<small>" + D.ago(c.last_contact) + "</small></div>" +
          '<div class="wc-rp">' + (c.last_message_role === "assistant" ? '<span class="faint">' + AI() + ': </span>' : "") + esc(c.last_message_preview || "") + "</div></div>" +
          '<div class="wc-rtags">' + (c.web_intent ? '<span class="tag green">' + ic("whatsapp") + "To WhatsApp</span>" : "") + '<span class="tag ' + st.cls + '">' + ic(st.icon) + st.t + "</span></div></a>";
      }).join("") + "</div>"
        : '<div class="empty"><div class="ic">' + ic("globe") + "</div><h4>No website chats yet</h4><p>Once the code is on your site, visitors\u2019 questions appear here.</p></div>") + "</div>";
  }

  // ------------------------------------------------------------ live preview (pure markup, no network)
  function preview() {
    var box = $("#wcprev"); if (!box) return;
    var st = W.st, c = validHex(st.color) ? st.color : "#7551DC", left = st.position === "left", open = W.pv === "open";
    var av = prof().avatarUrl ? '<span class="wp-av" style="background-image:url(\'' + esc(prof().avatarUrl) + '\')"></span>' : '<span class="wp-av">' + esc(D.initials(biz()).slice(0, 1)) + "</span>";
    var qr = (st.quickReplies || []).filter(Boolean);
    box.innerHTML = '<div class="wp' + (left ? " left" : "") + (open ? " open" : "") + (darkPv(st) ? " dk" : "") + (st.header === "soft" ? " h-soft" : st.header === "clean" ? " h-clean" : "") + (st.shape === "square" ? " sq" : "") + '" style="' + themeVars(c) + '">' +
      '<div class="wp-site"><div class="wp-bar"><i></i><i></i><i></i><span>yourwebsite.com</span></div><div class="wp-page"><b></b><p></p><p class="s"></p><div class="wp-cards"><span></span><span></span><span></span></div></div></div>' +
      (open ? '<div class="wp-panel"><div class="wp-hd">' + av + '<div><b>' + esc(biz()) + "</b><small>" + AI() + " \u00B7 replies instantly</small></div>" + (st.showWhatsApp && st.whatsapp ? '<span class="wp-hb">' + ic("whatsapp") + "</span>" : "") + "</div>" +
        '<div class="wp-body"><div class="wp-m a">' + esc(st.greeting || "") + "</div>" +
          (qr.length ? '<div class="wp-chips">' + qr.map(function (q) { return "<span>" + esc(q) + "</span>"; }).join("") + "</div>" : "") +
        '</div><div class="wp-comp"><span>Write a message\u2026</span><i>' + ic("up") + "</i></div></div>"
        : '<div class="wp-teaser"><b>' + esc(biz()) + "</b>" + esc((st.greeting || "").slice(0, 90)) + ((st.greeting || "").length > 90 ? "\u2026" : "") + "</div>") +
      '<div class="wp-launch' + (st.showLabel && !open ? "" : " round") + '">' + (open ? ic("x") : BICON[st.icon] || BICON.chat) + (st.showLabel && !open ? "<span>" + esc(st.label || "Chat with us") + "</span>" : "") + "</div></div>";
  }

  function saveBar() {
    var b = $("#wcsave"); if (b) b.classList.toggle("show", !!dirty());
  }
  function changed() { preview(); saveBar(); }

  function bind(el) {
    var st = W.st;
    $$("[data-wc-enable]", el).forEach(function (b) { b.onclick = function () { toggleEnabled(b); }; });
    var cp = $("[data-wc-copy]", el);
    if (cp) cp.onclick = function () {
      var done = function () { cp.classList.add("ok"); cp.innerHTML = ic("check") + "<span>Copied</span>"; setTimeout(function () { cp.classList.remove("ok"); cp.innerHTML = ic("copy") + "<span>Copy</span>"; }, 1800); D.toast("Code copied. Paste it into your website"); };
      try { navigator.clipboard.writeText(snippet()).then(done, function () { selectCode(); }); } catch (e) { selectCode(); }
    };
    $$("[data-plat]", el).forEach(function (b) { b.onclick = function () {
      W.plat = b.dataset.plat;
      $$("[data-plat]", el).forEach(function (x) { x.classList.toggle("on", x === b); x.setAttribute("aria-selected", x === b); });
      $("#wctip").innerHTML = (PLATFORMS.find(function (x) { return x[0] === W.plat; }) || PLATFORMS[0])[2];
    }; });
    bindLook(el);
    $("#wcgreet").oninput = function () { st.greeting = this.value; $("#wcgc").textContent = this.value.length; changed(); };
    $$("[data-qr]", el).forEach(function (i) { i.oninput = function () { st.quickReplies = $$("[data-qr]", el).map(function (x) { return x.value.trim(); }).filter(Boolean); if (W.pv !== "open") { W.pv = "open"; syncPv(el); } changed(); }; });
    var wsw = $("[data-wc-wa]", el);
    wsw.onclick = function () { st.showWhatsApp = !wsw.classList.contains("on"); wsw.classList.toggle("on", st.showWhatsApp); wsw.setAttribute("aria-checked", st.showWhatsApp); $("#wcwa").disabled = !st.showWhatsApp; $(".wc-wanum", el).classList.toggle("off", !st.showWhatsApp); changed(); };
    $("#wcwa").oninput = function () {
      var d = this.value.replace(/\D/g, ""); if (d.indexOf("0") === 0 && d.length === 11) d = "234" + d.slice(1);
      st.whatsapp = d.length >= 10 && d.length <= 15 ? d : this.value.trim() ? "?" + d : "";
      $("#wcwah").textContent = st.whatsapp && st.whatsapp[0] !== "?" ? "Buyers land in this chat with their order ready to send." : this.value.trim() ? "Keep typing\u2026 e.g. 0803 123 4567" : "Add the number your customers message. Without it, " + AI() + " asks visitors for their number instead.";
      changed();
    };
    $$("#wcpv button", el).forEach(function (b) { b.onclick = function () { W.pv = b.dataset.pv; syncPv(el); preview(); }; });
    $("[data-wc-discard]", el).onclick = function () { W.st = clone(W.data.settings); PG.website(el); };
    $("[data-wc-save]", el).onclick = function () { save(this, el); };
    D.onLeave(function () { if (dirty()) { W.st = clone(W.data.settings); } });
  }
  function bindLook(el) {
    var st = W.st;
    // theme presets redraw the card so every control shows the preset's values
    $$("[data-theme-id]", el).forEach(function (b) { b.onclick = function () {
      var t = THEMES.find(function (x) { return x.id === b.dataset.themeId; }); if (!t) return;
      THEME_KEYS.forEach(function (k) { st[k] = t[k]; }); st.theme = t.id;
      var y = window.scrollY; redrawLook(el); window.scrollTo(0, y); changed();
    }; });
    function setColor(hex, from) {
      if (!validHex(hex)) return;
      st.color = hex.toUpperCase();
      $$("#wccolor button", el).forEach(function (x) { x.classList.toggle("on", x.dataset.c === st.color); });
      var pk = $(".wc-pick", el), custom = COLORS.indexOf(st.color) < 0;
      if (pk) { pk.classList.toggle("on", custom); if (custom) pk.style.setProperty("--sw", st.color); }
      if (from !== "pick") $("#wcpick").value = st.color.toLowerCase();
      if (from !== "hex") $("#wchex").value = st.color.slice(1);
      themeChanged(el);
    }
    $$("#wccolor button", el).forEach(function (b) { b.onclick = function () { setColor(b.dataset.c); }; });
    $("#wcpick").oninput = function () { setColor(this.value, "pick"); };
    $("#wchex").oninput = function () { var v = this.value.replace(/[^0-9a-f]/gi, "").slice(0, 6); if (v !== this.value) this.value = v; this.parentNode.classList.toggle("bad", v.length > 0 && v.length < 6); if (v.length === 6) setColor("#" + v, "hex"); };
    $$("#wcmode button, #wchead button, #wcshape button, #wcicon button", el).forEach(function (b) { b.onclick = function () {
      var box = b.parentNode, key = box.dataset.key || "icon";
      st[key] = b.dataset.v; $$("button", box).forEach(function (x) { x.classList.toggle("on", x === b); });
      if (key === "mode") { var sm = box.nextElementSibling; if (sm) sm.textContent = st.mode === "auto" ? "Follows each visitor\u2019s phone or laptop setting." : st.mode === "dark" ? "Great on dark websites." : "Clean and bright on most sites."; }
      if (key === "icon" && W.pv !== "closed") { W.pv = "closed"; syncPv(el); }
      themeChanged(el);
    }; });
    $$("#wcpos button", el).forEach(function (b) { b.onclick = function () { st.position = b.dataset.pos; $$("#wcpos button", el).forEach(function (x) { x.classList.toggle("on", x === b); }); changed(); }; });
    $$("#wcshow button", el).forEach(function (b) { b.onclick = function () { st.showLabel = b.dataset.show === "1"; $$("#wcshow button", el).forEach(function (x) { x.classList.toggle("on", x === b); }); $("#wclabel").disabled = !st.showLabel; if (st.showLabel) W.pv = "closed", syncPv(el); changed(); }; });
    $("#wclabel").oninput = function () { st.label = this.value; if (W.pv !== "closed") { W.pv = "closed"; syncPv(el); } changed(); };
  }
  function themeChanged(el) {
    W.st.theme = matchTheme(W.st);
    $$("[data-theme-id]", el).forEach(function (x) { var on = x.dataset.themeId === W.st.theme; x.classList.toggle("on", on); x.setAttribute("aria-checked", on); });
    var note = $(".wt-note", el);
    if (W.st.theme === "custom" && !note) $("#wctheme", el).insertAdjacentHTML("afterend", '<small class="faint wt-note">' + ic("sparkle") + "Custom mix. Pick a theme to start over.</small>");
    else if (W.st.theme !== "custom" && note) note.remove();
    changed();
  }
  function redrawLook(el) {
    var card = $("#wcgrid-look", el) || $("#wctheme", el).closest(".wc-card");
    var tmp = document.createElement("div"); tmp.innerHTML = lookCard();
    var fresh = tmp.firstChild; card.replaceWith(fresh); bindLook(el);
  }
  function syncPv(el) { $$("#wcpv button", el).forEach(function (x) { x.classList.toggle("on", x.dataset.pv === W.pv); }); }
  function selectCode() { var c = $("#wccode"); if (!c) return; var r = document.createRange(); r.selectNodeContents(c); var s = window.getSelection(); s.removeAllRanges(); s.addRange(r); D.toast("Press Ctrl+C (or Copy) to copy the code"); }

  function payload(extra) {
    var st = Object.assign({}, W.st, extra || {});
    if (String(st.whatsapp || "")[0] === "?") st.whatsapp = "bad";
    return st;
  }
  function save(btn, el) {
    if (String(W.st.whatsapp || "")[0] === "?") { D.toast("That WhatsApp number doesn\u2019t look right"); $("#wcwa").focus(); return; }
    H.busy(btn, true, "Saving\u2026");
    D.post("/api/webchat/settings", payload()).then(function (r) {
      var next = (r && r.settings) || W.st;
      W.data.settings = clone(next); W.st = clone(next); W.saved = JSON.stringify(W.st);
      D.toast("Website chat updated. Changes show on your site within a minute");
      PG.website(el);
    }).catch(function (e) { D.toast(H.errMsg(e, "Couldn\u2019t save")); H.busy(btn, false); });
  }
  function toggleEnabled(btn) {
    var on = !W.data.settings.enabled;
    if (on && dirty() && String(W.st.whatsapp || "")[0] === "?") { D.toast("Fix the WhatsApp number first"); return; }
    H.busy(btn, true, on ? "Turning on\u2026" : "Turning off\u2026");
    // turning it on also saves pending edits, so what goes live is what they see in the preview
    D.post("/api/webchat/settings", dirty() ? payload({ enabled: on }) : { enabled: on }).then(function (r) {
      var next = (r && r.settings) || Object.assign({}, W.data.settings, { enabled: on });
      W.data.settings = clone(next); W.st = clone(next); W.saved = JSON.stringify(W.st);
      S.webchatOn = !!next.enabled; D.drawSide(); D.haptic && D.haptic();
      D.toast(on ? "Your chat bubble is live. Paste the code on your site if you haven\u2019t yet" : "Chat bubble turned off. It\u2019s hidden from your website");
      PG.website($("#page"));
    }).catch(function (e) { D.toast(H.errMsg(e, "That didn\u2019t work")); H.busy(btn, false); });
  }

  // sidebar badge on first load, then render if we landed here
  function boot() {
    if (!S.home) return setTimeout(boot, 400);
    load().catch(function () {});
  }
  boot();
  if (D.route() === "website" && S.home) D.render();
  window.StaflyWebsite = { load: load, _W: W };
})();
