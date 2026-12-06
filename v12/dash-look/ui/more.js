/* Stafly.AI dashboard v5: Settings (everything the previous dashboard had),
   Services + Bookings for bookable sellers, and the admin "All sellers" page.
   Uses window.SD (app.js) and the helpers pages.js exposes on StaflyPages._h. */
(function () {
  "use strict";
  function AI() { return (window.SD && window.SD.aiName) ? window.SD.aiName() : "Amara"; }
  var D = window.SD, S = D.S, ic = D.ic, ph = D.ph, esc = D.esc, $ = D.$, $$ = D.$$;
  var PG = window.StaflyPages, H = PG._h;
  var busy = H.busy, sendJSON = H.sendJSON, errMsg = H.errMsg, confirmDlg = H.confirmDlg, panel = H.panel;
  var DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  var WEEK = [1, 2, 3, 4, 5, 6, 0];

  function head(title, sub, right, eyebrow) {
    return '<div class="page-h rise"><div>' + (eyebrow ? '<div class="eyebrow">' + eyebrow + "</div>" : "") + "<h1>" + title + "</h1><p>" + sub + "</p></div>" + (right ? '<div class="r">' + right + "</div>" : "") + "</div>";
  }
  function skel(el, h) { el.innerHTML = '<div class="page-h"><div><div class="sk" style="height:34px;width:280px"></div><div class="sk" style="height:14px;width:340px;margin-top:12px"></div></div></div><div class="card" style="height:' + (h || 420) + 'px;padding:24px"><div class="sk" style="height:100%"></div></div>'; }
  function kc(c, icon, label, value, vs) { return D.kcell({ c: c, icon: icon, label: label, value: String(value), vs: vs || "", count: false }); }
  function sw(id, on, label) { return '<button type="button" class="switch' + (on ? " on" : "") + '" role="switch" aria-checked="' + !!on + '" aria-label="' + esc(label) + '" data-sw="' + id + '"><i></i></button>'; }
  function srow(title, desc, control, id) { return '<div class="srow"' + (id ? ' id="' + id + '"' : "") + '><div class="srow-t"><b>' + title + "</b><small>" + desc + '</small></div><div class="srow-c">' + control + "</div></div>"; }
  function seg(name, opts, cur) { return '<div class="seg" data-seg="' + name + '">' + opts.map(function (o) { return '<button type="button" data-v="' + o[0] + '" class="' + (String(cur) === String(o[0]) ? "on" : "") + '">' + o[1] + "</button>"; }).join("") + "</div>"; }
  function setPref(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }
  function hm(t) { var p = String(t || "").split(":"), h = +p[0], m = p[1] || "00"; if (isNaN(h)) return t; return (h % 12 || 12) + (m === "00" ? "" : ":" + m) + (h < 12 ? "am" : "pm"); }
  function mins(t) { var p = String(t).split(":"); return (+p[0]) * 60 + (+p[1] || 0); }
  function dur(m) { m = +m || 0; if (m < 60) return m + " min"; var h = Math.floor(m / 60), r = m % 60; return h + " hr" + (r ? " " + r + " min" : ""); }
  function isoDay(d) { var z = new Date(d.getTime() - d.getTimezoneOffset() * 60000); return z.toISOString().slice(0, 10); }
  function todayIso() { return isoDay(new Date()); }
  function dShort(iso) { return new Date(iso + "T12:00:00").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }); }
  function custRec(ph) { return H.customers().find(function (x) { return x.phone === ph; }); }
  function custName(ph) { var c = custRec(ph); return (c && c.wa_name) || D.phoneFmt(ph); }
  function custAv(ph, size) { var c = custRec(ph); return c && c.wa_name ? D.avatar(c.wa_name, ph, size) : '<span class="av av-anon" style="width:' + size + 'px;height:' + size + 'px">' + ic("users") + "</span>"; }
  function loadBook() { return D.api("/api/bookable").then(function (b) { S.book = b; D.drawSide(); return b; }); }
  var MODES = { in_person: "In person", online: "Online", either: "In person or online", "": "Not set" };

  // ================================================================ TEACH AMARA (R39_TEACH)
  // Everything Amara should know beyond products, delivery and bank details:
  // the owner's story, policies, common questions, hours, tone and hard
  // rules. A live test box on the right answers exactly like WhatsApp would.
  var TA = { kn: null, facts: null, dirty: false, chat: [] };
  var TA_STARTERS = ["Do you do pay on delivery?", "Can I return or exchange?", "How long does delivery take?", "Do you have a physical shop?", "Do you sell wholesale?"];
  var TA_TRY = ["Hi, how much is your best seller?", "Abeg una dey deliver reach Abuja?", "Can I pay when it arrives?", "I want to return what I bought"];
  PG.amara = function (el) {
    if (!TA.kn) {
      skel(el);
      D.api("/api/amara-knowledge").then(function (d) { TA.kn = d.knowledge; TA.facts = d.facts; TA.dirty = false; if (D.route() === "amara") PG.amara(el); })
        .catch(function () { if (D.route() === "amara") el.innerHTML = head("Teach " + AI() + "", "Couldn’t load. Refresh to try again."); });
      return;
    }
    var k = TA.kn, f = TA.facts || {};
    function fact(ok, txt, go) { return '<a class="ta-fact' + (ok ? " ok" : "") + '" href="' + go + '">' + ic(ok ? "check" : "plus") + "<span>" + txt + "</span></a>"; }
    var facts = (f.bookable
        ? fact(f.offerings > 0, f.offerings ? f.offerings + " services and prices" : "Add your services", "#services")
        : fact(f.products > 0, f.products ? f.products + " products and prices" : "Add your products", "#products") +
          fact(f.deliveryStates > 0, f.deliveryStates ? "Delivery fees for " + f.deliveryStates + " states" : "Add delivery fees", "#delivery")) +
      fact(f.bank, f.bank ? "Your bank account for transfers" : "Add your bank account", "#payments");
    function faqRow(q, i) {
      return '<div class="ta-faq" data-i="' + i + '"><div class="ta-faq-f"><input class="input" data-fq maxlength="200" placeholder="Customer asks…" value="' + esc(q.q) + '">' +
        '<textarea class="textarea" data-fa rows="2" maxlength="500" placeholder="' + AI() + ' answers…">' + esc(q.a) + "</textarea></div>" +
        '<button type="button" class="icon-btn ta-del" data-fdel="' + i + '" aria-label="Remove question">' + ic("x") + "</button></div>";
    }
    var used = (k.faqs || []).map(function (x) { return x.q.toLowerCase(); });
    var starters = TA_STARTERS.filter(function (q) { return used.indexOf(q.toLowerCase()) < 0; });
    el.innerHTML = head("Teach " + AI() + "", "Tell " + AI() + " about your business so she answers customers the way you would.") +
      '<div class="ta-grid">' +
      '<div class="ta-main">' +
        '<section class="card ta-card ta-name rise" style="--i:0">' +
          '<div class="ta-h"><span class="ta-av">' + ic("sparkle") + '</span><div><h3>Your assistant</h3><p>The name and voice your customers meet.</p></div></div>' +
          '<label class="field ta-nmf"><span>Name</span><input class="input" data-k="name" maxlength="24" placeholder="Amara" value="' + esc(k.name || "Amara") + '"><small data-keep>Pick one that fits your brand, like Tola, Zainab or Chidi.</small></label>' +
          '<div class="field ta-voice"><span>Voice on calls and voice notes</span><div class="ta-vg" data-seg="voice">' +
            [["Aoede", "female", "Warm"], ["Kore", "female", "Clear"], ["Puck", "male", "Lively"], ["Charon", "male", "Calm"]].map(function (v) {
              var on = (k.voice || "Aoede") === v[0];
              return '<button type="button" data-v="' + v[0] + '" class="ta-vo' + (on ? " on" : "") + '" aria-pressed="' + on + '"><span class="ta-vi">' + ic(v[1]) + "</span><span><b>" + v[2] + "</b><small>" + (v[1] === "female" ? "Female" : "Male") + "</small></span></button>";
            }).join("") + "</div></div>" +
          // R94: voice notes back
          '<label class="ta-fur ta-vr"><span><b>Reply to voice notes with a voice note</b><small>When a customer sends a voice note, ' + esc(k.name || "Amara") + ' answers in this voice. Prices, account numbers and links still come as text so they can be copied.</small></span><span class="switch' + (k.voiceReplies !== false ? " on" : "") + '" data-fu="voiceReplies" role="switch" aria-checked="' + (k.voiceReplies !== false) + '"><i></i></span></label>' +
          "</section>" +
        '<section class="card ta-card rise" style="--i:0"><div class="ta-h"><span class="ta-ic">' + ic("sparkle") + (D.ph ? '<i class="ta-icm">' + D.ph("sparkle") + "</i>" : "") + "</span><div><h3>What " + AI() + " already knows</h3><p>She reads these straight from your dashboard.</p></div></div>" +
          '<div class="ta-facts">' + facts + "</div></section>" +
        '<section class="card ta-card rise" style="--i:1"><div class="ta-h"><span class="ta-ic">' + ic("store") + (D.ph ? '<i class="ta-icm">' + D.ph("store") + "</i>" : "") + "</span><div><h3>About your business</h3><p>What you sell, who you sell to and what makes you different.</p></div></div>" +
          '<label class="field"><textarea class="textarea" data-k="about" rows="4" maxlength="1500" placeholder="e.g. We sell quality ankara and lace in Lagos since 2019. Most customers buy for weddings and owambe. We restock every Friday.">' + esc(k.about) + "</textarea></label>" +
          '<div class="form-grid"><label class="field"><span>Location</span><input class="input" data-k="location" maxlength="200" placeholder="e.g. Shop 12, Balogun Market, Lagos" value="' + esc(k.location) + '"></label>' +
          '<label class="field"><span>Opening hours</span><input class="input" data-k="hours" maxlength="200" placeholder="e.g. Mon to Sat, 9am to 7pm" value="' + esc(k.hours) + '"></label></div></section>' +
        '<section class="card ta-card rise" style="--i:2"><div class="ta-h"><span class="ta-ic">' + ic("receipt") + (D.ph ? '<i class="ta-icm">' + D.ph("receipt") + "</i>" : "") + "</span><div><h3>Policies</h3><p>Returns, exchanges, delivery days, pay on delivery.</p></div></div>" +
          '<label class="field"><textarea class="textarea" data-k="policies" rows="4" maxlength="1500" placeholder="e.g. Exchanges within 3 days if unused. No refunds on cut fabric. Lagos delivery takes 1 to 2 days, other states 3 to 5 days. No pay on delivery outside Lagos.">' + esc(k.policies) + "</textarea></label></section>" +
        '<section class="card ta-card rise" style="--i:3"><div class="ta-h"><span class="ta-ic">' + ic("chat") + (D.ph ? '<i class="ta-icm">' + D.ph("chat") + "</i>" : "") + "</span><div><h3>Common questions</h3><p>Questions customers ask you often, and how you answer.</p></div></div>" +
          '<div class="ta-faqs" id="tafaqs">' + (k.faqs || []).map(faqRow).join("") + "</div>" +
          (starters.length ? '<div class="ta-starters"><small>Quick add</small>' + starters.map(function (q) { return '<button type="button" class="chip" data-fadd="' + esc(q) + '">' + ic("plus") + esc(q) + "</button>"; }).join("") + "</div>" : "") +
          '<button type="button" class="btn btn-ghost btn-sm ta-addq" data-fadd="">' + ic("plus") + "Add a question</button></section>" +
        '<section class="card ta-card rise" style="--i:4"><div class="ta-h"><span class="ta-ic">' + ic("sliders") + (D.ph ? '<i class="ta-icm">' + D.ph("sliders") + "</i>" : "") + "</span><div><h3>How " + AI() + " should talk</h3><p>She always matches the customer, this sets her default.</p></div></div>" +
          seg("tone", [["friendly", "Friendly"], ["formal", "Professional"], ["pidgin", "Pidgin-friendly"]], k.tone) +
          '<label class="field" style="margin-top:16px"><span>Never say or do</span><textarea class="textarea" data-k="never" rows="3" maxlength="600" placeholder="e.g. Never promise same-day delivery. Never give discounts above 5%. Never share my personal number.">' + esc(k.never) + "</textarea></label></section>" +
        '<section class="card ta-card rise" style="--i:5"><div class="ta-h"><span class="ta-ic">' + ic("send") + (D.ph ? '<i class="ta-icm">' + D.ph("send") + "</i>" : "") + "</span><div><h3>Follow-ups</h3><p>" + AI() + " gently checks in once, so fewer sales slip away.</p></div></div>" +
          '<div class="ta-fu">' +
            '<label class="ta-fur"><span><b>Unpaid orders</b><small>About 45 minutes after sending payment details, if nothing has been paid.</small></span><span class="switch' + (k.fuPay !== false ? " on" : "") + '" data-fu="fuPay" role="switch" aria-checked="' + (k.fuPay !== false) + '"><i></i></span></label>' +
            '<label class="ta-fur"><span><b>Interested but quiet</b><small>About 3 hours after a buyer asked about an item and stopped replying.</small></span><span class="switch' + (k.fuNudge !== false ? " on" : "") + '" data-fu="fuNudge" role="switch" aria-checked="' + (k.fuNudge !== false) + '"><i></i></span></label>' +
            '<small class="ta-fun">Only once per buyer per day, never at night, and only within WhatsApp\u2019s 24-hour window. Never when you\u2019ve taken over a chat.</small>' +
          "</div></section>" +
        // R58_BRIEF
        '<section class="card ta-card rise" style="--i:6"><div class="ta-h"><span class="ta-ic">' + ic("sun") + (D.ph ? '<i class="ta-icm">' + D.ph("sun") + "</i>" : "") + "</span><div><h3>Morning brief</h3><p>Every day at 8am, " + AI() + " texts you yesterday in a few lines.</p></div></div>" +
          '<div class="ta-fu">' +
            '<label class="ta-fur"><span><b>Send me a morning brief</b><small>Sales, what she saved, unpaid orders and who\u2019s waiting on you. Goes to your alerts number on WhatsApp.</small></span><span class="switch' + (k.brief !== false ? " on" : "") + '" data-fu="brief" role="switch" aria-checked="' + (k.brief !== false) + '"><i></i></span></label>' +
            '<div class="ta-brief" id="tabrief"><button type="button" class="btn btn-ghost btn-sm" data-brief>' + ic("eye") + "Preview today\u2019s brief</button></div>" +
          "</div></section>" +
        '<div class="ta-save"><span id="tastate">' + (TA.dirty ? "Unsaved changes" : "All changes saved") + '</span><button type="button" class="btn btn-primary" data-tasave>' + ic("check") + "Save</button></div>" +
      "</div>" +
      '<aside class="card ta-test rise" style="--i:2"><div class="ta-th"><span class="ta-av">' + ic("sparkle") + "</span><div><b>Test " + AI() + "</b><small>Ask like a customer. Nothing is sent to anyone.</small></div>" +
          (TA.chat.length ? '<button type="button" class="icon-btn" data-tareset aria-label="Clear test chat" title="Clear">' + ic("refresh") + "</button>" : "") + "</div>" +
        '<div class="ta-msgs" id="tamsgs">' + (TA.chat.length ? TA.chat.map(taMsg).join("") : '<div class="ta-empty"><p>Try one of these:</p>' + TA_TRY.map(function (q) { return '<button type="button" class="chip" data-tatry="' + esc(q) + '">' + esc(q) + "</button>"; }).join("") + "</div>") + "</div>" +
        '<form class="ta-in" id="taform"><input class="input" id="taq" maxlength="600" placeholder="Ask ' + AI() + ' anything…" autocomplete="off"><button class="btn btn-primary" type="submit" aria-label="Send">' + ic("send") + "</button></form>" +
      "</aside></div>";
    var m = $("#tamsgs"); if (m) m.scrollTop = m.scrollHeight;

    function collect() {
      var faqs = $$(".ta-faq", el).map(function (r) { return { q: $("[data-fq]", r).value, a: $("[data-fa]", r).value }; });
      var tone = ($('[data-seg="tone"] .on', el) || {}).getAttribute ? $('[data-seg="tone"] .on', el).getAttribute("data-v") : k.tone;
      var vb = $('[data-seg="voice"] .on', el), voice = vb ? vb.getAttribute("data-v") : (k.voice || "Aoede");
      var out = { faqs: faqs, tone: tone, voice: voice };
      $$("[data-fu]", el).forEach(function (x) { out[x.getAttribute("data-fu")] = x.classList.contains("on"); });
      $$("[data-k]", el).forEach(function (i) { out[i.getAttribute("data-k")] = i.value; });
      return out;
    }
    function mark() { TA.dirty = true; var st = $("#tastate"); if (st) { st.textContent = "Unsaved changes"; st.className = "dirty"; } }
    function save(quiet) {
      var b = $("[data-tasave]"); if (!quiet) busy(b, true, "Saving…");
      return sendJSON("POST", "/api/amara-knowledge", collect()).then(function (r) {
        TA.kn = r.knowledge; TA.dirty = false;
        if (S.home && S.home.profile && S.home.profile.assistantName !== r.knowledge.name) {
          var oldN = S.home.profile.assistantName || "Amara";
          S.home.profile.assistantName = r.knowledge.name;
          if (D.drawSide) D.drawSide();
          if (D.drawTop) D.drawTop();
          var rx = new RegExp("\\b" + oldN.replace(/[.*+?^${}()|[\]\\'\-]/g, "\\$&") + "\\b", "g");
          var tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), n;
          while ((n = tw.nextNode())) { if (n.parentNode && (/TEXTAREA|SCRIPT|STYLE/.test(n.parentNode.nodeName) || n.parentNode.closest("[data-keep]"))) continue; if (rx.test(n.nodeValue)) { rx.lastIndex = 0; n.nodeValue = n.nodeValue.replace(rx, AI()); } rx.lastIndex = 0; }
          Array.prototype.forEach.call(el.querySelectorAll("[placeholder]:not([data-k=name])"), function (x) { var p = x.getAttribute("placeholder"); if (rx.test(p)) { rx.lastIndex = 0; x.setAttribute("placeholder", p.replace(rx, AI())); } rx.lastIndex = 0; });
          document.title = "Teach " + AI() + " \u00B7 Stafly";
        }
        var st = $("#tastate"); if (st) { st.textContent = "All changes saved"; st.className = ""; }
        if (!quiet) D.toast("Saved. " + AI() + " knows this now.");
      }).catch(function (e) { D.toast(errMsg(e, "Couldn’t save. Try again.")); throw e; })
        .then(function (v) { if (!quiet) busy($("[data-tasave]"), false); return v; }, function (e) { if (!quiet) busy($("[data-tasave]"), false); throw e; });
    }
    function ask(text) {
      text = String(text || "").trim(); if (!text) return;
      var history = TA.chat.filter(function (x) { return !x.pending && !x.err; }).map(function (x) { return { role: x.me ? "user" : "assistant", content: x.text }; });
      TA.chat.push({ me: true, text: text }); var wait = { pending: true }; TA.chat.push(wait); redrawChat();
      (TA.dirty ? save(true) : Promise.resolve()).then(function () {
        return sendJSON("POST", "/api/amara-test", { message: text, history: history });
      }).then(function (r) {
        TA.chat.splice(TA.chat.indexOf(wait), 1);
        (r.bubbles || []).forEach(function (t) { TA.chat.push({ text: t }); });
        (r.actions || []).forEach(function (a) { TA.chat.push({ act: true, text: a }); });
        if (!(r.bubbles || []).length && !(r.actions || []).length) TA.chat.push({ act: true, text: "" + AI() + " stayed quiet on that one." });
        redrawChat();
      }).catch(function (e) {
        TA.chat.splice(TA.chat.indexOf(wait), 1); TA.chat.push({ err: true, act: true, text: errMsg(e, "" + AI() + " couldn’t answer just now. Try again.") }); redrawChat();
      });
    }
    function redrawChat() {
      var box = $("#tamsgs"); if (!box) return;
      box.innerHTML = TA.chat.map(taMsg).join(""); box.scrollTop = box.scrollHeight;
      var th = $(".ta-th", el); if (th && !$("[data-tareset]", th)) th.insertAdjacentHTML("beforeend", '<button type="button" class="icon-btn" data-tareset aria-label="Clear test chat" title="Clear">' + ic("refresh") + "</button>");
    }

    el.oninput = function (e) { if (e.target.closest("[data-k],[data-fq],[data-fa]")) mark(); };
    $("#taform").onsubmit = function (e) { e.preventDefault(); var q = $("#taq"); ask(q.value); q.value = ""; };
    el.onclick = function (e) {
      var t;
      if ((t = e.target.closest("[data-brief]"))) {
        e.preventDefault(); var box = $("#tabrief"); t.disabled = true;
        D.api("/api/brief/preview").then(function (r) {
          box.innerHTML = '<div class="ta-brief-msg">' + esc(r.text || "") + "</div>" + (r.alertsTo ? '<small class="ta-fun">Sent to your alerts number (\u2026' + esc(r.alertsTo) + ").</small>" : '<small class="ta-fun">Add your alerts number in Settings so the brief can reach you.</small>');
        }).catch(function () { t.disabled = false; D.toast("Couldn\u2019t load the preview. Try again."); });
        return;
      }
      if ((t = e.target.closest("[data-fu]"))) { e.preventDefault(); t.classList.toggle("on"); t.setAttribute("aria-checked", t.classList.contains("on")); mark(); return; }
      if ((t = e.target.closest('[data-seg="voice"] button'))) { $$('[data-seg="voice"] button', el).forEach(function (x) { x.classList.toggle("on", x === t); x.setAttribute("aria-pressed", x === t); }); mark(); return; }
      if ((t = e.target.closest('[data-seg="tone"] button'))) { $$('[data-seg="tone"] button', el).forEach(function (x) { x.classList.toggle("on", x === t); }); mark(); return; }
      if ((t = e.target.closest("[data-fadd]"))) {
        var q = t.getAttribute("data-fadd"), box = $("#tafaqs"), i = $$(".ta-faq", el).length;
        if (i >= 30) return D.toast("That’s the limit of 30 questions.");
        box.insertAdjacentHTML("beforeend", faqRow({ q: q, a: "" }, i));
        if (q) t.remove();
        var rows = $$(".ta-faq", el), last = rows[rows.length - 1]; $(q ? "[data-fa]" : "[data-fq]", last).focus(); mark(); return;
      }
      if ((t = e.target.closest("[data-fdel]"))) { t.closest(".ta-faq").remove(); mark(); return; }
      if (e.target.closest("[data-tasave]")) { save(false); return; }
      if ((t = e.target.closest("[data-tatry]"))) { ask(t.getAttribute("data-tatry")); return; }
      if (e.target.closest("[data-tareset]")) { TA.chat = []; PG.amara(el); return; }
    };
  };
  function taMsg(x) {
    if (x.pending) return '<div class="ta-m in typing"><i></i><i></i><i></i></div>';
    if (x.act) return '<div class="ta-act' + (x.err ? " err" : "") + '">' + ic(x.err ? "alert" : "bolt") + "<span>" + esc(x.text) + "</span></div>";
    return '<div class="ta-m ' + (x.me ? "out" : "in") + '">' + esc(x.text) + "</div>";
  }

  // ================================================================ SETTINGS (v6: one section at a time)
  // Desktop: a sticky section menu on the left, the chosen section on the right, swapped in place
  // (no jumping up and down a long page). Phone: an app-style list; each section opens as its own
  // screen with a back button. Every section has its own address, e.g. #settings/payments.
  var SECTIONS = [
    { id: "business", t: "Business profile", s: "Name, photo and what " + AI() + " says about you", ic: "store" },
    { id: "payments", t: "Payments", s: "How customers pay, payouts and bank details", ic: "bank", href: "#payments" },
    { id: "receipts", t: "Receipts", s: "Auto-send, numbering, footer note and colour", ic: "receipt" },
    { id: "whatsapp", t: "WhatsApp", s: "Connection status and owner alerts", ic: "whatsapp" },
    { id: "appearance", t: "Appearance", s: "Theme, accent colour and density", ic: "palette" },
    { id: "preferences", t: "Preferences", s: "Details panel, live updates, full screen", ic: "sliders" },
    { id: "home", t: "Home screen", s: "Choose your four quick actions", ic: "home" },
    { id: "integrations", t: "Integrations", s: "Paystack, bank alerts, delivery and more", ic: "plug", href: "#integrations" },
    { id: "billing", t: "Billing", s: "Plan, usage and invoices", ic: "card", href: "#billing" },
    { id: "account", t: "Data & account", s: "Export customers, sign out", ic: "download" }
  ];
  function secById(id) { return SECTIONS.find(function (x) { return x.id === id; }); }
  function isPhone() { return window.innerWidth <= 760; }

  // ================================================================ R109: PAYMENTS (its own page)
  // Everything about getting paid in one place: how customers pay, where the
  // money goes, what came in, and the bank details Amara shares. The currency
  // itself stays in Business profile (Miji's call).
  PG.payments = function (el) {
    if (!S.cat) { skel(el); D.api("/api/catalog").then(function (c) { S.cat = c; if (D.route() === "payments") PG.payments(el); }); return; }
    var R = window.StaflyReceipts || {};
    function sh(t, sub) { return '<div class="pay-sh"><h3>' + t + "</h3>" + (sub ? "<p>" + sub + "</p>" : "") + "</div>"; }
    el.innerHTML = head("Payments", "How customers pay you, where your money goes and what has come in.") +
      '<section class="card kstrip rise pay-strip" style="--i:1" id="paystrip">' + [1, 2, 3, 4].map(function () { return '<div class="k"><div class="sk" style="height:62px"></div></div>'; }).join("") + "</section>" +
      '<div class="pay-wrap rise" style="--i:2">' + SEC.payments() + "</div>";
    var wrap = $(".pay-wrap", el), pm = $("#pmcard", wrap), po = $("#pocard", wrap), fb = $("#fbank", wrap);
    pm.insertAdjacentHTML("beforebegin", sh("How customers pay", "The payment link " + AI() + " sends when an order is confirmed."));
    po.insertAdjacentHTML("beforebegin", '<div id="pogroup">' + sh("Where your money goes", "") + "</div>");
    $("#pogroup", wrap).appendChild(po);
    fb.insertAdjacentHTML("beforebegin", sh("Money in", "Recent payments from your customers.") + '<div class="card pay-in" id="payin"><div class="sk" style="height:120px;margin:16px"></div></div>' +
      sh("Bank transfer details", ""));
    BIND.payments(wrap);
    // status strip + money in, once the data is back
    var pmP = R.payMethodData ? R.payMethodData(true).catch(function () { return {}; }) : Promise.resolve({});
    var poP = R.loadPayouts ? R.loadPayouts().catch(function () { return {}; }) : Promise.resolve({});
    var rcP = R.load ? R.load().catch(function () { return { receipts: [] }; }) : Promise.resolve({ receipts: [] });
    Promise.all([pmP, poP, rcP]).then(function (a) {
      if (D.route() !== "payments") return;
      var pmd = a[0] || {}, pod = a[1] || {}, rc = (a[2] && a[2].receipts) || [], p = pod.payout || {}, own = pmd.provider;
      var names = { paystack: "Paystack", flutterwave: "Flutterwave" };
      var month = new Date().toISOString().slice(0, 7), got = rc.filter(function (r) { return r.status !== "void" && String(r.paidAt || "").slice(0, 7) === month; });
      var sum = got.reduce(function (t, r) { return t + (Number(r.total) || 0); }, 0);
      var linksOn = !!own || !!pmd.staflyPaystack;
      // under Stafly's Paystack the payout account must be set; under your own account the money is already yours
      var dest = own ? { v: "Your " + names[own], s: "paid out by " + names[own] } : p.set ? { v: esc(p.bankName || "Your bank"), s: "•••• " + esc(p.accountEnd || "") + " · next working day" } : pmd.staflyPaystack ? { v: "Not set", s: "add your payout account", warn: 1 } : { v: "Your bank", s: "customers transfer to you" };
      var cells = [
        { c: "c-purple", icon: "creditCard", label: "Customers pay by", value: linksOn ? "Card link" : "Transfer", vs: linksOn ? (own ? "your " + names[own] : "Stafly’s Paystack") : "bank details from " + AI() },
        { c: dest.warn ? "c-amber" : "c-green", icon: "bank", label: "Money goes to", value: dest.v, vs: dest.s },
        { c: "c-blue", icon: "naira", label: "Paid this month", value: D.moneyShort(sum), vs: got.length + " order" + (got.length === 1 ? "" : "s") },
        { c: "c-amber", icon: "globe", label: "Currency", value: D.cur().code, vs: 'Set in <a href="#settings/business">Business profile</a>' }
      ];
      var strip = $("#paystrip"); if (strip) strip.innerHTML = cells.map(function (o) { o.count = false; return D.kcell(o); }).join("");
      var g = $("#pogroup"); if (g) g.hidden = !!own;
      var box = $("#payin"); if (!box) return;
      var recent = rc.filter(function (r) { return r.status !== "void"; }).slice(0, 6), sets = (pod.settlements || []).slice(0, 4);
      var mn = { paystack: "Paystack", flutterwave: "Flutterwave", transfer: "Bank transfer", cash: "Cash", pos: "POS", other: "Other" };
      box.innerHTML = (recent.length ? '<div class="pay-list">' + recent.map(function (r) {
          return '<button type="button" class="po-row" data-payrc="' + esc(r.id) + '"><div class="po-m"><b>' + esc((r.customer && r.customer.name) || "Customer") + "</b><small>" + esc(mn[r.method] || "Other") + " · " + D.ago(r.paidAt) + '</small></div><span class="money num">' + D.money(r.total, r.currency) + "</span></button>";
        }).join("") + "</div>" : '<div class="pay-empty"><b>No payments yet</b><small>When a customer pays, it shows here with its receipt.</small></div>') +
        (sets.length ? '<div class="pay-sub">Paid to your bank by Paystack</div><div class="pay-list">' + sets.map(function (x) {
          return '<div class="po-row"><div class="po-m"><b>' + D.money(x.amount) + "</b><small>" + esc(String(x.status || "").replace(/_/g, " ")) + (x.at ? " · " + D.ago(x.at) : "") + "</small></div></div>";
        }).join("") + "</div>" : "") +
        (rc.length > 6 ? '<a class="pay-more" href="#receipts">See all in Orders' + ic("chevR") + "</a>" : "");
      $$("[data-payrc]", box).forEach(function (b) { b.onclick = function () { if (R.openReceipt) R.openReceipt(b.dataset.payrc); }; });
    });
  };

  PG.settings = function (el) {
    if (!S.cat) { skel(el); D.api("/api/catalog").then(function (c) { S.cat = c; if (D.route() === "settings") PG.settings(el); }); return; }
    var want = D.param(); if (want === "payments") { location.replace("#payments"); return; } // R109: its own page now
    var sec = secById(want) && !secById(want).href ? want : "";
    if (isPhone()) { if (!sec) return settingsList(el); return settingsSub(el, sec); }
    sec = sec || "business";
    el.innerHTML = head("Settings", "Your business, payments, WhatsApp and how this dashboard looks.") +
      '<div class="st-wrap"><nav class="st-nav rise" aria-label="Settings sections">' + SECTIONS.map(function (x) {
        return '<a href="' + (x.href || "#settings/" + x.id) + '" data-sec="' + x.id + '" class="' + (x.id === sec ? "on" : "") + '"' + (x.href ? "" : ' data-swap="1"') + ">" + ic(x.ic) + "<span>" + x.t + "</span>" + (x.href ? ic("chevR", "ext") : "") + "</a>";
      }).join("") + '</nav><div class="st-body" id="stbody"></div></div>';
    showSec(sec, false);
    $$(".st-nav [data-swap]").forEach(function (a) {
      a.addEventListener("click", function (e) {
        e.preventDefault(); var id = a.dataset.sec; if (id === curSec) return;
        history.pushState(null, "", "#settings/" + id); showSec(id, true);
      });
    });
  };
  var curSec = "";
  function showSec(id, animate) {
    curSec = id;
    $$(".st-nav a").forEach(function (a) { a.classList.toggle("on", a.dataset.sec === id); });
    var body = $("#stbody"), x = secById(id); if (!body) return;
    body.innerHTML = '<div class="st-sec' + (animate ? " swap" : "") + '"><div class="st-h"><span class="st-hic">' + (D.ph ? D.ph(x.ic) : ic(x.ic)) + "</span><div><h2>" + x.t + "</h2><p>" + x.s + "</p></div></div>" + SEC[id]() + "</div>";
    BIND[id](body);
    if (animate) { var top = document.querySelector(".st-wrap"); var sh = $("#sheet"); if (top && sh && sh.scrollTop > top.offsetTop - 20) sh.scrollTo({ top: Math.max(0, top.offsetTop - 20), behavior: "smooth" }); }
  }
  function settingsList(el) {
    var p = (S.home && S.home.profile) || {}, biz = p.businessName || D.B.businessName || "";
    function meta(id) {
      var con = (S.home && S.home.connection) || {}, bank = S.cat && S.cat.bankDetails;
      if (id === "whatsapp") return con.connected ? '<span class="tag green">Live</span>' : '<span class="tag amber">Set up</span>';
      if (id === "payments") return bank && bank.accountNumber ? '<span class="st-m">' + esc(bank.bankName || "Ready") + "</span>" : '<span class="tag amber">Add bank</span>';
      if (id === "appearance") { var t = D.pref("stafly-theme", "system"); return '<span class="st-m">' + t.charAt(0).toUpperCase() + t.slice(1) + "</span>"; }
      if (id === "billing") return '<span class="st-m">Early access</span>';
      if (id === "integrations") return D.B.paystack ? '<span class="st-m">Paystack on</span>' : "";
      return "";
    }
    el.innerHTML = head("Settings", "Your business, payments and how this dashboard works.") +
      '<a class="card st-me rise" href="#settings/business"><span class="pf-av sm">' + (p.avatarUrl ? '<img src="' + esc(p.avatarUrl) + '" alt="">' : esc(D.initials(biz))) + "</span><span><b>" + esc(biz || "Your business") + "</b><small>" + esc(p.tagline || D.B.email || "Add a tagline") + "</small></span>" + ic("chevR") + "</a>" +
      [["Your business", ["business", "payments", "receipts", "whatsapp", "integrations"]], ["This device", ["appearance", "preferences", "home"]], ["Account", ["billing", "account"]]].map(function (g, gi) {
        return '<div class="st-group rise" style="--i:' + (gi + 1) + '"><div class="st-gl">' + g[0] + '</div><div class="card st-list">' + g[1].map(function (id) {
          var x = secById(id);
          return '<a href="' + (x.href || "#settings/" + id) + '"><span class="st-lic">' + (D.ph ? D.ph(x.ic) : ic(x.ic)) + '</span><span class="st-lt"><b>' + x.t + "</b><small>" + x.s + "</small></span>" + meta(id) + ic("chevR") + "</a>";
        }).join("") + "</div></div>";
      }).join("");
  }
  function settingsSub(el, id) {
    var x = secById(id); curSec = id;
    el.innerHTML = '<div class="st-sub"><a class="st-back" href="#settings">' + ic("chevL") + "Settings</a>" +
      '<div class="page-h"><div><h1>' + x.t + "</h1><p>" + x.s + '</p></div></div><div class="st-sec" id="stbody">' + SEC[id]() + "</div></div>";
    BIND[id]($("#stbody"));
  }

  // ---- section markup
  function qaPrevHTML(cur) {
    return '<nav class="m-quick" aria-hidden="true">' + cur.map(function (id) {
      var x = window.qaPlumbing.entry(id);
      return '<span class="mq"><span class="mq-ic">' + ic(x.ic) + "</span><span>" + x.t + "</span></span>";
    }).join("") + "</nav>";
  }
  function qaRowsHTML(cur) {
    return window.qaPlumbing.pool().map(function (x) {
      var i = cur.indexOf(x.id), sel = i > -1, dim = !sel && cur.length === 4;
      return '<div class="qa-row' + (sel ? " sel" : dim ? " dim" : "") + '" role="button" tabindex="0" aria-pressed="' + sel + '" data-id="' + x.id + '"><span class="st-lic">' + (D.ph ? D.ph(x.ic) : ic(x.ic)) + '</span><span class="st-lt"><b>' + x.t + "</b><small>" + x.sub + "</small></span><span class=\"qa-pick\">" + (sel ? i + 1 : "") + "</span></div>";
    }).join("");
  }

  var SEC = {
    receipts: function () { return window.StaflyReceipts ? window.StaflyReceipts.settingsSec() : ""; },
    business: function () {
      var p = (S.home && S.home.profile) || {}, biz = p.businessName || D.B.businessName || "", bookable = D.isBookable();
      return '<div class="card st-card" id="fprofile">' +
        '<div class="pf-row"><span class="pf-av" id="pfav">' + (p.avatarUrl ? '<img src="' + esc(p.avatarUrl) + '" alt="">' : esc(D.initials(biz))) + "</span>" +
          '<div class="pf-t"><b>' + esc(biz || "Your business") + "</b><small>PNG or JPG, up to 1.5MB. Square works best.</small></div>" +
          '<div class="pf-b"><label class="btn btn-ghost btn-sm">' + ic("camera") + "<span>" + (p.avatarUrl ? "Change" : "Upload photo") + '</span><input type="file" accept="image/*" id="pffile" hidden></label>' +
          (p.avatarUrl ? '<button type="button" class="btn btn-ghost btn-sm" data-pfrm>Remove</button>' : "") + "</div></div>" +
        '<div class="form-grid"><label class="field"><span>Business name</span><input class="input" name="businessName" maxlength="80" value="' + esc(biz) + '"></label>' +
        '<label class="field"><span>Your name</span><input class="input" name="contactName" maxlength="80" value="' + esc(p.contactName || "") + '"></label>' +
        '<label class="field"><span>Tagline</span><input class="input" name="tagline" maxlength="120" placeholder="e.g. Premium ankara, Lagos" value="' + esc(p.tagline || "") + '"></label>' +
        '<label class="field"><span>Location</span><input class="input" name="location" maxlength="80" placeholder="e.g. Yaba, Lagos" value="' + esc(p.location || "") + '"></label>' +
        // R107_CURRENCY: one currency for the whole shop
        '<label class="field"><span>Currency</span><select class="input" name="currency">' + Object.keys(D.CURS).map(function (k) { var c = D.CURS[k]; return '<option value="' + k + '"' + (D.cur().code === k ? " selected" : "") + ">" + c.sym.trim() + " \u00b7 " + c.name + "</option>"; }).join("") + "</select>" +
          '<small class="faint">Prices, receipts and ' + AI() + '\u2019s replies all use it. Card payment links work in naira' + (D.B.payUsd ? " and dollars" : "") + '.</small></label>' +
        "</div>" +
        // R40_ONEABOUT: About lives on Teach Amara now, one place to write it.
        '<a class="pf-link" href="#amara"><span class="pf-lic">' + (D.ph ? D.ph("store") : ic("store")) + '</span><span><b>About your business</b><small>' + (p.about ? esc(p.about) : "Write it once on Teach " + AI() + ". Your shop page uses it too.") + "</small></span>" + ic("chevR") + "</a>" +
        '<div class="type-row"><span class="qs-ic c-purple">' + ic(bookable ? "calendar" : "package") + "</span><div><b>" + (bookable ? "Bookings & services" : "Product seller") + "</b><small>Set when your account was created. It decides whether " + AI() + " sells products or takes bookings. To change it, message Stafly support.</small></div></div>" +
        '<div class="foot"><small>' + ic("check") + 'Saved</small><button class="btn btn-primary" data-saveprof>Save profile</button></div></div>';
    },
    payments: function () {
      var bank = S.cat.bankDetails || {}, bank2 = S.cat.bankDetails2 || {}, has2 = !!(bank2 && bank2.bankName);
      function fields(b) {
        return '<div class="form-grid g3"><label class="field"><span>Bank</span><input class="input" name="bankName" placeholder="e.g. GTBank" value="' + esc(b.bankName || "") + '"></label>' +
          '<label class="field"><span>Account number</span><input class="input num" name="accountNumber" inputmode="numeric" maxlength="10" placeholder="10 digits" value="' + esc(b.accountNumber || "") + '"></label>' +
          '<label class="field"><span>Account name</span><input class="input" name="accountName" placeholder="As it appears at your bank" value="' + esc(b.accountName || "") + '"></label></div>';
      }
      return '<div id="pmcard"></div><div id="pocard"></div>' + '<div class="card st-card" id="fbank"><div class="sub-h"><b>Main account</b><small>' + AI() + ' shares this only when a customer asks to pay by transfer instead of the payment link.</small></div>' + fields(bank) +
        '<div class="foot"><small>' + ic("check") + 'Saved</small><button class="btn btn-primary" data-savebank>Save main account</button></div></div>' +
        '<div class="card st-card bank2' + (has2 ? " open" : "") + '" id="fbank2">' +
          '<button type="button" class="add-line" data-bank2-open>' + ic("plus") + "Add a second account</button>" +
          '<div class="bank2-b"><div class="sub-h"><b>Second account</b><small>Only mentioned if a customer\u2019s bank can\u2019t send to the first one.</small></div>' + fields(bank2) +
          '<div class="foot"><button type="button" class="link-danger" data-bank2-rm>' + ic("trash") + "Remove</button><small>" + ic("check") + 'Saved</small><button class="btn btn-primary" data-savebank2>Save second account</button></div></div></div>' +
        ''; // R109: the Payments page explains card links itself
    },
    whatsapp: function () {
      var con = (S.home && S.home.connection) || {}, prof = (S.home && S.home.profile) || {}, biz = prof.businessName || D.B.businessName || "", alerts = con.alertsTo || D.B.alertsTo;
      var help = "https://wa.me/2348087014578?text=" + encodeURIComponent("Hi Stafly, please help me " + (con.connected ? "with my WhatsApp connection" : "connect my WhatsApp number") + " (" + biz + ")");
      // R71_ES: connected, ready to self-connect, waiting for approval, or (until Meta is set up) connect with us
      var top, approved = prof.approval === "approved";
      if (con.connected) {
        // R73: Meta's connection lasts 60 days; warn 10 days ahead and let the seller renew here
        var left = con.expiresAt ? Math.ceil((Date.parse(con.expiresAt) - Date.now()) / 86400000) : null, due = left !== null && left <= 10, gone = left !== null && left <= 0;
        var renewDate = con.expiresAt ? new Date(con.expiresAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "";
        top = '<div class="card st-card' + (due ? " wa-connect" : "") + '"' + (due ? ' id="waconnect"' : "") + '>' +
          (due ? '<div class="wa-renew' + (gone ? " gone" : "") + '"><span class="st-lic">' + ph(gone ? "ban" : "clock") + "</span><span><b>" + (gone ? "Your WhatsApp connection has run out" : "Renew your WhatsApp connection in " + left + (left === 1 ? " day" : " days")) + "</b><small>" +
              (gone ? AI() + " can\u2019t reply to customers until you reconnect. It takes about a minute and keeps your number." : "Meta asks for this every 60 days. It takes about a minute and keeps your number.") + "</small></span></div>" +
            '<div class="wa-acts"><button type="button" class="btn btn-primary" data-waconnect>' + ic("whatsapp") + "Reconnect WhatsApp</button></div>" +
            '<div class="wa-busy" hidden><span class="wa-spin"></span><span><b>Reconnecting\u2026</b><small>This takes a few seconds. Don\u2019t close this page.</small></span></div>' : "") +
          '<div class="conn">' + (window.StaflyIntMark ? window.StaflyIntMark("whatsapp", 46) : '<span class="ic">' + ic("whatsapp") + "</span>") + "<div><b>" + (gone ? "Needs reconnecting" : "Connected") + "</b><div class=\"muted\" style=\"font-size:13.5px\">" + AI() + (gone ? " was live on " : " is live on ") + (con.number ? esc(con.number) : "your WhatsApp number") + ".</div></div>" +
            '<a class="btn btn-ghost btn-sm" style="margin-left:auto" target="_blank" rel="noopener" href="' + help + '">' + ic("whatsapp") + "Get help</a></div>" +
          '<div class="kv"><div><span>Status</span><b>' + (con.suspended ? '<span class="tag red">Paused by Stafly</span>' : prof.approval === "revoked" ? '<span class="tag red">Stopped by Stafly</span>' : '<span class="tag green">Connected</span>') + "</b></div>" +
            (con.number ? "<div><span>Number</span><b class=\"num\">" + esc(con.number) + "</b></div>" : "") +
            (con.name ? "<div><span>Name customers see</span><b>" + esc(con.name) + "</b></div>" : "") +
            "<div><span>Connected by</span><b>" + (con.via === "self" || con.via === "app" ? "You" + (con.since ? ", " + D.ago(con.since) : "") : "Stafly team") + "</b></div>" +
            (renewDate ? "<div><span>Renew by</span><b>" + (due ? '<span class="tag ' + (gone ? "red" : "amber") + '">' + renewDate + "</span>" : renewDate) + "</b></div>" : "") +
            "<div><span>Alerts go to</span><b>" + (alerts ? "•••• " + esc(String(alerts).slice(-4)) : '<span class="tag amber">Not set</span>') + "</b></div></div>" +
          '<div class="wa-alert"><label class="field"><span>Your alert number</span><small>' + AI() + " messages you here about new orders and chats that need you. Use your personal WhatsApp, not the business line.</small>" +
            '<div class="sa-inline"><input class="input num" id="waalert" inputmode="tel" placeholder="e.g. 08012345678" value="' + esc(alerts || "") + '"><button type="button" class="btn ' + (alerts ? "btn-ghost" : "btn-primary") + '" data-waalert>Save</button></div></label></div>' +
          '<small class="faint" style="font-size:12.5px;line-height:1.5">To change the number ' + AI() + " sends from, message us and we’ll switch it over.</small></div>" +
        "";
      } else if (!approved) {
        top = '<div class="card st-card"><div class="conn" style="--c:var(--amber);--c-t:var(--amber-t)">' + (window.StaflyIntMark ? window.StaflyIntMark("whatsapp", 46) : '<span class="ic">' + ic("whatsapp") + "</span>") + "<div><b>Not connected yet</b><div class=\"muted\" style=\"font-size:13.5px\">" +
            (prof.approval === "review" ? "We’re reviewing your shop. You can connect your number as soon as you’re approved." : "Finish setting up and ask to go live. Once you’re approved, you connect your number here in about 3 minutes.") + "</div></div>" +
            (prof.approval === "review" ? '<span class="tag amber" style="margin-left:auto">Waiting</span>' : '<a class="btn btn-primary btn-sm" style="margin-left:auto" href="#overview">See setup</a>') + "</div></div>";
      } else if (!con.selfConnect && !con.direct) {
        top = '<div class="card st-card"><div class="conn" style="--c:var(--amber);--c-t:var(--amber-t)">' + (window.StaflyIntMark ? window.StaflyIntMark("whatsapp", 46) : '<span class="ic">' + ic("whatsapp") + "</span>") + "<div><b>You’re approved</b><div class=\"muted\" style=\"font-size:13.5px\">Message our team and we’ll connect your number. It takes about 2 minutes.</div></div>" +
          '<a class="btn btn-primary btn-sm" style="margin-left:auto" target="_blank" rel="noopener" href="' + help + '">' + ic("whatsapp") + "Connect with us</a></div></div>";
      } else {
      var step = function (icon, t, d) { return '<div class="su-row wa-step"><span class="k-ic">' + ph(icon) + '</span><span class="er-m"><b>' + t + "</b><small>" + d + "</small></span></div>"; };
      var fb = con.selfConnect;
      top = '<div class="card st-card wa-connect" id="waconnect"><div class="sub-h"><b>Connect your WhatsApp number</b><small>You’re approved. Connect the number your customers message, and ' + AI() + " starts replying right away.</small></div>" +
        (fb && con.coexist ? '<div class="sa-opts sa-opts-p wa-opts">' +
            '<button type="button" class="sa-opt on" data-wamode="app"><span class="sa-dot"></span><span><b>Keep my WhatsApp Business app</b><small>Use the number you already chat on. Your chats stay on your phone and ' + AI() + " replies too.</small></span></button>" +
            '<button type="button" class="sa-opt" data-wamode="new"><span class="sa-dot"></span><span><b>Use a number just for ' + AI() + "</b><small>A number that isn’t on the WhatsApp app. Best if you get lots of chats.</small></span></button></div>" : "") +
        '<div class="sa-sec-list wa-steps">' +
          (fb ? step("users", "Log in with Facebook", "A Meta window opens. Use the Facebook account that runs your business.") +
                step("whatsapp", "Pick your business and number", "Choose your business, then add or pick your WhatsApp number.") +
                step("shield", con.coexist ? "Confirm it’s your number" : "Verify with a code", con.coexist ? "Meta sends a code, or asks you to confirm inside your WhatsApp Business app." : "Meta texts or calls that number with a 6-digit code.")
              : step("whatsapp", "Type your number", "The number your customers will message.") +
                step("chat", "Get a 6-digit code", "Meta texts it to that number, or calls if you prefer.") +
                step("shield", "Type the code", "That’s it. " + AI() + " starts replying on that number.")) + "</div>" +
        (fb && con.coexist ? "" : '<div class="wa-note">' + ph("help") + "<span>Use a number that isn’t on the WhatsApp or WhatsApp Business app. If it is, delete that account in the app first, or use a new SIM.</span></div>") +
        '<div class="wa-acts">' + (fb ? '<button type="button" class="btn btn-primary" data-waconnect>' + ic("whatsapp") + "Connect WhatsApp</button>" : "") +
          (con.direct ? '<button type="button" class="btn ' + (fb ? "btn-ghost" : "btn-primary") + '" data-wadirect>' + (fb ? "No Facebook? Connect with a code" : ic("whatsapp") + "Connect with a code") + "</button>"
                      : '<a class="btn btn-ghost" target="_blank" rel="noopener" href="' + help + '">No Facebook? We’ll connect it for you</a>') + "</div>" +
        '<div class="wa-busy" hidden><span class="wa-spin"></span><span><b>Connecting your number…</b><small>This takes a few seconds. Don’t close this page.</small></span></div></div>';
      }
      // R79: messages this month and how Amara spends them
      var u = con.usage;
      if (con.connected && u) {
        var pctU = Math.min(100, Math.round((u.replies / (u.free || 1000)) * 100)), over = u.replies >= u.free;
        var styleDesc = { auto: "Natural replies until you\u2019ve used " + u.saverAt + ", then fewer, fuller ones.", saver: "Always one fuller message, and photos carry the words as a caption.", natural: "Up to two short messages per reply, like a person texting." }[u.style] || "";
        top += '<div class="card st-card"><div class="sub-h"><b>WhatsApp messages this month</b><small>Meta gives each number ' + Number(u.free).toLocaleString() + " free replies a month. After that, each reply has a small Meta charge. Customer messages to you are always free.</small></div>" +
          '<div class="wa-use"><div class="wa-use-n"><b class="num">' + Number(u.replies).toLocaleString() + '</b><span>of ' + Number(u.free).toLocaleString() + " free used</span>" + (u.saving ? '<em class="tag amber">Saving messages</em>' : over ? '<em class="tag red">Over the free limit</em>' : "") + "</div>" +
            '<div class="track' + (over ? " over" : pctU >= 80 ? " near" : "") + '"><i style="width:' + Math.max(2, pctU) + '%"></i></div></div>' +
          srow("How " + AI() + " replies", styleDesc, seg("replystyle", [["auto", "Auto"], ["saver", "Fewer messages"], ["natural", "Natural"]], u.style || "auto")) + "</div>";
      }
      return top +
        // R46_CALLS
        ('<div class="card st-card"><div class="sub-h"><b>' + ic("phoneCall") + ' Answer WhatsApp calls <em class="tag purple">Beta</em></b><small>When a customer taps the call button in your chat, ' + AI() + ' picks up, answers in English or Pidgin, and can send the payment details to their chat. Works on numbers fully connected to Stafly that Meta allows to call.</small></div>' +
          '<div style="display:flex;gap:10px;flex-wrap:wrap"><button type="button" class="btn btn-primary btn-sm" data-calls="1">' + ic("phoneCall") + 'Turn on calls</button><button type="button" class="btn btn-ghost btn-sm" data-calls="0">Turn off</button></div></div>') +
        '<div class="card st-card st-soon"><div class="sub-h"><b>More channels</b><small>The same ' + AI() + ', the same inbox.</small></div><div class="st-ch">' +
          '<span>' + ic("instagram") + 'Instagram DMs<em class="tag gray">Soon</em></span><span>' + ic("messenger") + 'Facebook Messenger<em class="tag gray">Soon</em></span></div></div>';
    },
    appearance: function () {
      var mode = D.pref("stafly-theme", "system"), accent = D.pref("stafly-accent-v2", "stafly"), dens = D.pref("stafly-density", "comfortable");
      return '<div class="card st-card">' +
        '<div class="themes" id="themes">' + [["light", "Light", "l"], ["dark", "Dark", "d"], ["system", "System", "s"]].map(function (t) { return '<button type="button" data-mode="' + t[0] + '" class="' + (mode === t[0] ? "on" : "") + '"><div class="pv ' + t[2] + '"><i></i><i></i></div>' + t[1] + "</button>"; }).join("") + "</div>" +
        srow("Accent colour", "Buttons, highlights and charts.", '<div class="swatches">' + window.STAFLY_ACCENTS.map(function (a) { return '<button type="button" data-accent="' + a.id + '" class="' + (accent === a.id ? "on" : "") + '" style="--sw:' + a.base + '" title="' + a.name + '" aria-label="' + a.name + '"></button>'; }).join("") + "</div>") +
        srow("Density", "Compact fits more chats and products on screen.", seg("density", [["comfortable", "Comfortable"], ["compact", "Compact"]], dens)) +
      "</div>";
    },
    preferences: function () {
      var p = (S.home && S.home.profile) || {};
      return '<div class="card st-card">' +
        srow("Customer details panel", "Show the customer\u2019s details beside a chat on wide screens.", sw("details", D.pref("stafly-details", "1") !== "0", "Customer details panel")) +
        srow("Setup checklist", "The setup steps inside the " + AI() + " card on Overview.", sw("setup", !p.setupDismissed, "Setup checklist")) +
        srow("Tap feedback", "A short buzz when you switch tabs on your phone.", sw("haptics", D.pref("stafly-haptics", "1") === "1", "Tap feedback"), "hapt-row") +
        srow("Full screen", "Hide the browser bars so the dashboard fills the screen.", '<button type="button" class="btn btn-ghost btn-sm" data-fs>' + ic("maximize") + '<span id="fsl">' + (document.fullscreenElement ? "Exit full screen" : "Enter full screen") + "</span></button>") +
        srow("Live updates", "How often new messages are checked. Slower saves data; Off updates only when you reload.", seg("refresh", [["5000", "5s"], ["15000", "15s"], ["30000", "30s"], ["0", "Off"]], D.pref("stafly-refresh", "5000"))) +
      "</div>";
    },
    account: function () {
      var biz = ((S.home && S.home.profile) || {}).businessName || D.B.businessName || "";
      return '<div class="card st-card">' +
        srow("Export customers", "A spreadsheet (CSV) of every customer: phone, status, messages, contact dates and payments.", '<button type="button" class="btn btn-ghost btn-sm" data-csv>' + ic("download") + "Download CSV</button>") +
        srow("Billing", "Your plan, usage and invoices.", '<a class="btn btn-ghost btn-sm" href="#billing">' + ic("card") + "Open billing</a>") +
        (D.B.isAdmin
          ? srow("All sellers", "You\u2019re signed in with the admin key. Manage every business on Stafly.", '<a class="btn btn-ghost btn-sm" href="#sellers">' + ic("shield") + "Open</a>")
          : srow("Sign out", "Signed in as " + esc(D.B.email || biz) + ". " + AI() + " keeps replying to customers after you sign out.", '<form method="post" action="?demo=1"><button class="btn btn-ghost btn-sm danger-t" type="submit">' + ic("logout") + "Sign out</button></form>")) +
      "</div>";
    },
    // Round 25e. His feature: editable quick actions. Live preview on top,
    // pool of eight below; pick up to four, order = pick order. Saved on the
    // device; Overview renders from it the moment it saves.
    home: function () {
      var cur = window.qaPlumbing.get();
      return '<div class="st-group"><div class="st-gl">Live preview</div><div class="qa-preview" id="qaprev">' + qaPrevHTML(cur) + "</div></div>" +
        '<div class="st-group"><div class="st-gl">Pick up to four</div><div class="card st-list" id="qalist">' + qaRowsHTML(cur) + "</div></div>" +
        '<div class="qa-foot"><button type="button" class="btn btn-ghost" data-qreset>Reset</button><button type="button" class="btn btn-primary" data-qsave>Save</button></div>';
    }
  };

  // ---- section behaviour
  function flash(box) { var s = box.querySelector(".foot small"); if (!s) return; s.classList.add("on"); setTimeout(function () { s.classList.remove("on"); }, 1800); }
  function vals(box) { var o = {}; $$("[name]", box).forEach(function (i) { o[i.name] = i.value.trim(); }); return o; }
  // ---------------------------------------------------------------- R71_ES
  // Meta's Embedded Signup. The Facebook script loads only on this screen.
  var WA = { cfg: null, mode: "app", info: null, sdk: null };
  // Like D.post, but keeps the server's own words (and the PIN flag) on errors.
  function waPost(path, body) {
    var B = D.B || {}, qs = (B.key ? "key=" + encodeURIComponent(B.key) : "") + (B.sellerId ? (B.key ? "&" : "") + "sellerId=" + encodeURIComponent(B.sellerId) : "");
    return fetch(path + (qs ? "?" + qs : ""), { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body || {}) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) { var e = new Error(j.error || "Something went wrong. Try again."); e.needPin = !!j.needPin; throw e; } return j; }); });
  }
  function loadFbSdk(cfg) {
    if (WA.sdk) return WA.sdk;
    WA.sdk = new Promise(function (ok, no) {
      window.fbAsyncInit = function () { try { FB.init({ appId: cfg.appId, autoLogAppEvents: true, xfbml: false, version: cfg.graph }); ok(); } catch (e) { no(e); } };
      var sc = document.createElement("script"); sc.src = "https://connect.facebook.net/en_US/sdk.js"; sc.async = true; sc.defer = true; sc.crossOrigin = "anonymous";
      sc.onerror = function () { WA.sdk = null; no(new Error("sdk")); }; document.head.appendChild(sc);
    });
    return WA.sdk;
  }
  window.addEventListener("message", function (e) {
    if (!/^https:\/\/([a-z]+\.)?facebook\.com$/.test(e.origin)) return;
    var d; try { d = typeof e.data === "string" ? JSON.parse(e.data) : e.data; } catch (x) { return; }
    if (!d || d.type !== "WA_EMBEDDED_SIGNUP") return;
    var ev = String(d.event || "").toUpperCase();
    if (/^FINISH/.test(ev) && d.data) WA.info = { wabaId: d.data.waba_id || "", phoneNumberId: d.data.phone_number_id || "", app: ev === "FINISH_WHATSAPP_BUSINESS_APP_ONBOARDING" };
    if (ev === "CANCEL") WA.cancelStep = (d.data && d.data.current_step) || "";
  });
  function waBusy(root, on) {
    var b = root.querySelector(".wa-busy"), a = root.querySelector(".wa-acts");
    if (b) b.hidden = !on; if (a) a.hidden = on;
  }
  function waDone(r) {
    D.reload().then(function () { rerender(); D.toast("WhatsApp connected" + (r && r.number ? " (" + r.number + ")" : "") + ". " + AI() + " is live."); });
  }
  function waPin(root) {
    var p = H.panel("Type your WhatsApp PIN", "Your number already has two-step verification",
      '<p class="muted" style="margin:0;font-size:13.5px;line-height:1.55">Meta needs the 6-digit two-step PIN already on this number. Forgot it? Reset it in Meta\u2019s WhatsApp Manager under Phone numbers, then tap Connect again.</p>' +
      '<input class="input num sa-code" id="wapin" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="6-digit PIN">',
      '<button class="btn btn-ghost" data-cancel>Cancel</button><button class="btn btn-primary" data-ok>Finish connecting</button>');
    p.classList.add("sa-panel");
    p.querySelector("[data-cancel]").onclick = function () { p.close(); waBusy(root, false); };
    p.querySelector("[data-ok]").onclick = function () {
      var btn = this; btn.disabled = true;
      waPost("/api/whatsapp/connect/pin", { pin: p.querySelector("#wapin").value }).then(function (r) { p.close(); waDone(r); })
        .catch(function (e) { btn.disabled = false; D.toast((e && e.message) || "That didn’t work. Try again."); });
    };
  }
  // R74_DIRECT: connect without Facebook. Number, then the code Meta sends to it.
  function waDirect() {
    var biz = ((S.home && S.home.profile) || {}).businessName || "";
    var p = H.panel("Connect with a code", "No Facebook needed",
      '<div id="wdstep1"><label class="field"><span>Your WhatsApp business number</span><input class="input num" id="wdphone" inputmode="tel" autocomplete="tel" placeholder="e.g. 08012345678"></label>' +
        '<small class="faint" style="display:block;margin-top:8px;line-height:1.5">Customers will see <b style="color:var(--ink)">' + esc(biz || "your business name") + "</b> as the name on WhatsApp. Meta checks the name, which can take a day. You can still start replying.</small></div>" +
      '<div id="wdstep2" hidden><p class="muted" style="margin:0 0 10px;font-size:13.5px;line-height:1.55">We sent a 6-digit code to <b id="wdto" style="color:var(--ink)"></b>. Type it below.</p>' +
        '<input class="input num sa-code" id="wdcode" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="6-digit code">' +
        '<div class="wd-links"><button type="button" class="sa-link wd-l" data-wdresend="SMS">Send the code again</button><button type="button" class="sa-link wd-l" data-wdresend="VOICE">Call me with the code</button></div></div>',
      '<button class="btn btn-ghost" data-cancel>Cancel</button><button class="btn btn-primary" data-ok>Send code</button>');
    p.classList.add("sa-panel");
    var ok = p.querySelector("[data-ok]"), stage = 1;
    p.querySelector("[data-cancel]").onclick = p.close;
    setTimeout(function () { var i = p.querySelector("#wdphone"); if (i) i.focus(); }, 300);
    $$("[data-wdresend]", p).forEach(function (b) {
      b.onclick = function () {
        waPost("/api/whatsapp/direct/resend", { method: b.dataset.wdresend }).then(function (r) { D.toast(r.method === "VOICE" ? "Meta will call you with the code" : "New code sent"); }).catch(function (e) { D.toast(e.message); });
      };
    });
    ok.onclick = function () {
      ok.disabled = true;
      if (stage === 1) {
        var num = p.querySelector("#wdphone").value;
        waPost("/api/whatsapp/direct/start", { phone: num, method: "SMS" }).then(function (r) {
          stage = 2; ok.disabled = false; ok.textContent = "Connect";
          p.querySelector("#wdstep1").hidden = true; p.querySelector("#wdstep2").hidden = false; p.querySelector("#wdto").textContent = r.sentTo;
          setTimeout(function () { p.querySelector("#wdcode").focus(); }, 60);
        }).catch(function (e) { ok.disabled = false; D.toast(e.message); });
      } else {
        ok.textContent = "Connecting…";
        waPost("/api/whatsapp/direct/verify", { code: p.querySelector("#wdcode").value }).then(function (r) { p.close(); waDone(r); })
          .catch(function (e) { ok.disabled = false; ok.textContent = "Connect"; D.toast(e.message); });
      }
    };
  }
  function wireConnect(root) {
    $$('[data-seg="replystyle"] button', root).forEach(function (b) {
      b.onclick = function () {
        var v = b.getAttribute("data-v");
        waPost("/api/whatsapp/reply-style", { style: v }).then(function () {
          var c = S.home && S.home.connection; if (c && c.usage) { c.usage.style = v; c.usage.saving = v === "saver" || (v === "auto" && c.usage.replies >= c.usage.saverAt); }
          D.toast("Saved"); rerender();
        }).catch(function (e) { D.toast(e.message); });
      };
    });
    var al = root.querySelector("[data-waalert]");
    if (al) al.onclick = function () {
      al.disabled = true;
      waPost("/api/whatsapp/alerts", { phone: root.querySelector("#waalert").value }).then(function (r) {
        if (S.home && S.home.connection) S.home.connection.alertsTo = r.alertsTo; D.toast("Alert number saved"); rerender();
      }).catch(function (e) { al.disabled = false; D.toast(e.message); });
    };
    var box = root.querySelector("#waconnect"); if (!box) return;
    var wd = box.querySelector("[data-wadirect]"); if (wd) wd.onclick = waDirect;
    $$("[data-wamode]", box).forEach(function (b) {
      b.onclick = function () { WA.mode = b.dataset.wamode; $$("[data-wamode]", box).forEach(function (x) { x.classList.toggle("on", x === b); }); };
    });
    var btn = box.querySelector("[data-waconnect]");
    D.api("/api/whatsapp/connect").then(function (cfg) {
      WA.cfg = cfg; if (!cfg.coexist) WA.mode = "new";
      var c0 = (S.home && S.home.connection) || {}; if (c0.connected) WA.mode = c0.via === "app" ? "app" : "new";
      if (cfg.ready) loadFbSdk(cfg).catch(function () {});
      if (cfg.pinPending) waPin(box);
    }).catch(function () {});
    if (!btn) return;
    btn.onclick = function () {
      var cfg = WA.cfg;
      // FB.login has to run straight from the tap, or the browser blocks Meta's window.
      if (!cfg || !cfg.ready || !window.FB) { D.toast("Meta is still loading. Try again in a second."); if (cfg && cfg.ready) loadFbSdk(cfg).catch(function () { D.toast("Couldn’t reach Facebook. Check your connection."); }); return; }
      WA.info = null; WA.cancelStep = "";
      var extras = { setup: {} };
      if (WA.mode === "app") extras.featureType = "whatsapp_business_app_onboarding";
      FB.login(function (resp) {
        var code = resp && resp.authResponse && resp.authResponse.code;
        if (!code) { D.toast(WA.cancelStep ? "Connection stopped before the end. Tap Connect to pick up again." : "Connection cancelled."); return; }
        waBusy(box, true);
        // Meta sends the chosen account in a separate message. Give it a moment.
        setTimeout(function () {
          var i = WA.info || {};
          waPost("/api/whatsapp/connect", { code: code, wabaId: i.wabaId || "", phoneNumberId: i.phoneNumberId || "", mode: (i.app || WA.mode === "app") ? "app" : "new" })
            .then(function (r) { waDone(r); })
            .catch(function (e) {
              if (e && e.needPin) { waPin(box); return; }
              waBusy(box, false); D.toast((e && e.message) || "Meta couldn’t finish connecting. Try again.");
            });
        }, WA.info ? 0 : 700);
      }, { config_id: cfg.configId, response_type: "code", override_default_response_type: true, extras: extras });
    };
  }
  function rerender() { if (D.route() === "payments") return PG.payments($("#page")); var b = $("#stbody"); if (!b) return; if (isPhone()) PG.settings($("#page")); else showSec(curSec, false); }
  var BIND = {
    receipts: function (root) { if (window.StaflyReceipts) window.StaflyReceipts.settingsBind(root); },
    home: function (root) {
      var Q = window.qaPlumbing, cur = Q.get();
      var list = $("#qalist", root), prev = $("#qaprev", root);
      function paint() { prev.innerHTML = qaPrevHTML(cur); list.innerHTML = qaRowsHTML(cur); }
      function tap(id) {
        var i = cur.indexOf(id);
        if (i > -1) cur.splice(i, 1);
        else if (cur.length < 4) cur.push(id);
        else { D.toast("Four is the max \u2014 remove one first"); return; }
        paint();
      }
      list.addEventListener("click", function (e) { var r = e.target.closest(".qa-row"); if (r) tap(r.getAttribute("data-id")); });
      list.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { var r = e.target.closest(".qa-row"); if (r) { e.preventDefault(); tap(r.getAttribute("data-id")); } } });
      $("[data-qsave]", root).onclick = function () { Q.set(cur); D.toast("Saved \u2014 home screen updated"); };
      $("[data-qreset]", root).onclick = function () { cur = Q.def(); paint(); D.toast("Back to the default four"); };
    },
    business: function (root) {
      $("[data-saveprof]", root).onclick = function () {
        var b = this, f = $("#fprofile"), v = vals(f.querySelector(".form-grid")); if (!v.businessName) { D.toast("Business name can\u2019t be empty"); return; }
        var was = D.cur().code;
        function go() {
          busy(b, true); D.post("/api/profile", v).then(function (r) {
            if (S.home) S.home.profile = Object.assign(S.home.profile || {}, r.profile || v); flash(f); D.drawSide(); D.drawTop();
            if (v.currency && v.currency !== was) { D.B.currency = v.currency; D.toast("Your shop now uses " + D.cur().name + ". Refreshing\u2026"); setTimeout(function () { location.reload(); }, 900); }
            else D.toast("Profile saved");
          })
          .catch(function (e) { D.toast(errMsg(e, "Couldn\u2019t save")); }).then(function () { busy(b, false); });
        }
        if (v.currency && v.currency !== was) {
          var c = D.CURS[v.currency];
          H.confirmDlg("Switch to " + c.name + "?", "Your prices keep their numbers, only the currency changes (" + D.money(18000) + " becomes " + D.money(18000, v.currency) + "). Update your prices if they need converting." + (v.currency === "NGN" || (v.currency === "USD" && D.B.payUsd) ? "" : " Card payment links are for naira, so " + AI() + " will send your bank details and you confirm payments by replying PAID."), "Switch currency").then(function (y) { if (y) go(); });
        } else go();
      };
      $("#pffile", root).onchange = function () {
        var f = this.files && this.files[0]; if (!f) return;
        if (f.size > 1.5 * 1024 * 1024) { D.toast("That image is over 1.5MB. Try a smaller one."); return; }
        var fd = new FormData(); fd.append("photo", f); fd.append("kind", "avatar"); $("#pfav").classList.add("loading");
        D.api("/api/profile/photo", { method: "POST", body: fd }).then(function (r) { if (S.home) S.home.profile.avatarUrl = r.url; rerender(); D.drawSide(); D.toast("Photo updated"); })
          .catch(function () { $("#pfav").classList.remove("loading"); D.toast("Couldn\u2019t upload that image."); });
      };
      var rm = $("[data-pfrm]", root); if (rm) rm.onclick = function () {
        sendJSON("DELETE", "/api/profile/photo?kind=avatar").then(function () { if (S.home) S.home.profile.avatarUrl = ""; rerender(); D.drawSide(); D.toast("Photo removed"); }).catch(function () { D.toast("Couldn\u2019t remove the photo."); });
      };
    },
    payments: function (root) {
      if (window.StaflyReceipts && window.StaflyReceipts.payoutBind) window.StaflyReceipts.payoutBind(root); // R92
      if (window.StaflyReceipts && window.StaflyReceipts.payMethodBind) window.StaflyReceipts.payMethodBind(root); // R108
      function save(path, box, btn, label) {
        var v = vals(box.querySelector(".form-grid"));
        if (!v.bankName || !v.accountName) { D.toast("Add the bank and account name"); return Promise.resolve(null); }
        if (!/^\d{10}$/.test(v.accountNumber)) { D.toast("Account number should be 10 digits"); return Promise.resolve(null); }
        busy(btn, true); return D.post(path, v).then(function () { flash(box); D.toast(label); return v; })
          .catch(function (e) { D.toast(errMsg(e, "Couldn\u2019t save")); return null; }).then(function (r) { busy(btn, false); return r; });
      }
      $("[data-savebank]", root).onclick = function () { save("/api/catalog/bank-details", $("#fbank"), this, "Bank details saved").then(function (v) { if (v) S.cat.bankDetails = v; }); };
      $("[data-savebank2]", root).onclick = function () { save("/api/catalog/bank-details-2", $("#fbank2 .bank2-b"), this, "Second account saved").then(function (v) { if (v) S.cat.bankDetails2 = v; }); };
      $("[data-bank2-open]", root).onclick = function () { $("#fbank2").classList.add("open"); var i = $("#fbank2 input"); if (i) i.focus(); };
      $("[data-bank2-rm]", root).onclick = function () {
        if (!(S.cat.bankDetails2 && S.cat.bankDetails2.bankName)) { $("#fbank2").classList.remove("open"); return; }
        confirmDlg("Remove the second account?", "" + AI() + " will only share your main account from now on.", "Remove").then(function (ok) {
          if (!ok) return; sendJSON("DELETE", "/api/catalog/bank-details-2").then(function () { S.cat.bankDetails2 = null; rerender(); D.toast("Second account removed"); }).catch(function () { D.toast("Couldn\u2019t remove. Try again."); });
        });
      };
    },
    whatsapp: function (root) {
      wireConnect(root);
      Array.prototype.forEach.call(root.querySelectorAll("[data-calls]"), function (b) {
        b.onclick = function () {
          var on = b.getAttribute("data-calls") === "1"; b.disabled = true;
          D.post("/api/calls/enable", { enabled: on }).then(function (r) {
            D.toast(on ? (r.voiceService ? "Calls are on. Customers may need to reopen your chat to see the call button." : "Calls are on at Meta, but the voice service isn't set up yet.") : "Calls are off");
          }).catch(function (e) { D.toast((e && e.message) || "Meta didn't accept that. Try again."); }).then(function () { b.disabled = false; });
        };
      });
    },
    appearance: function (root) {
      $$("[data-mode]", root).forEach(function (b) {
        b.onclick = function () {
          var m = b.dataset.mode; $$("[data-mode]", root).forEach(function (x) { x.classList.toggle("on", x === b); });
          if (m === "system") { setPref("stafly-theme", null); document.documentElement.setAttribute("data-theme", matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"); D.drawTop(); }
          else D.setTheme(m);
        };
      });
      $$("[data-accent]", root).forEach(function (b) {
        b.onclick = function () { setPref("stafly-accent-v2", b.dataset.accent); D.applyAccent(b.dataset.accent); $$("[data-accent]", root).forEach(function (x) { x.classList.toggle("on", x === b); }); };
      });
      bindSegs(root);
    },
    preferences: function (root) {
      if (!navigator.vibrate) { var hr = $("#hapt-row small"); if (hr) hr.textContent = "Your browser doesn\u2019t support vibration, so this has no effect here."; }
      bindSegs(root);
      $$("[data-sw]", root).forEach(function (b) {
        b.onclick = function () {
          var on = !b.classList.contains("on"), id = b.dataset.sw; b.classList.toggle("on", on); b.setAttribute("aria-checked", on);
          if (id === "details") setPref("stafly-details", on ? "1" : "0");
          if (id === "haptics") { setPref("stafly-haptics", on ? "1" : "0"); if (on) D.haptic(); }
          if (id === "setup") D.post("/api/profile/setup-dismissed", { dismissed: !on }).then(function () { if (S.home) S.home.profile.setupDismissed = !on; D.toast(on ? "Checklist shown on Overview" : "Checklist hidden"); })
            .catch(function () { b.classList.toggle("on", !on); D.toast("Couldn\u2019t save that."); });
        };
      });
      $("[data-fs]", root).onclick = function () {
        var d = document, go = !d.fullscreenElement;
        var pr = go ? (d.documentElement.requestFullscreen ? d.documentElement.requestFullscreen() : null) : (d.exitFullscreen ? d.exitFullscreen() : null);
        if (!pr && go) { D.toast("Full screen isn\u2019t available in this browser. On iPhone, use Share \u2192 Add to Home Screen."); return; }
        Promise.resolve(pr).then(function () { var l = $("#fsl"); if (l) l.textContent = d.fullscreenElement ? "Exit full screen" : "Enter full screen"; }).catch(function () {});
      };
    },
    account: function (root) { $("[data-csv]", root).onclick = exportCsv; }
  };
  function bindSegs(root) {
    $$("[data-seg]", root).forEach(function (g) {
      g.addEventListener("click", function (e) {
        var b = e.target.closest("button"); if (!b) return; $$("button", g).forEach(function (x) { x.classList.toggle("on", x === b); });
        var v = b.dataset.v;
        if (g.dataset.seg === "density") { setPref("stafly-density", v); if (v === "compact") document.documentElement.setAttribute("data-density", "compact"); else document.documentElement.removeAttribute("data-density"); }
        if (g.dataset.seg === "refresh") { setPref("stafly-refresh", v); D.toast(v === "0" ? "Live updates off" : "Checking every " + (+v / 1000) + " seconds"); }
      });
    });
  }
  // desktop <-> phone: redraw settings in the right layout when the window crosses the breakpoint
  var wasPhone = isPhone();
  window.addEventListener("resize", function () { if (isPhone() !== wasPhone) { wasPhone = isPhone(); if (D.route() === "settings") PG.settings($("#page")); } });

  // ================================================================ BILLING
  // Early access: nothing is charged yet. The page is honest about that, shows real usage from the
  // last 30 days, and lets sellers say which plan they want at launch (saved on this device and sent
  // to Stafly on WhatsApp). When payments go live, only renderPlan/renderPay need wiring.
  var PLANS = [
    { id: "starter", name: "Starter", price: "$3", naira: "\u2248 \u20a64,500 / month", desc: "For sellers who just need faster replies and clean invoices.",
      f: ["AI replies on WhatsApp: questions, catalogue, prices, photos", "Invoices with Paystack payment links", "Automatic payment confirmation", "Mark as paid for direct transfers"] },
    { id: "standard", name: "Standard", price: "$5\u20137", naira: "Confirmed in naira at launch", desc: "The full money loop, so nothing owed just disappears.", pop: true,
      f: ["Everything in Starter", "Automatic, polite debt chasing", "Live dashboard for every conversation", "Take over any chat instantly, as yourself"] },
    { id: "premium", name: "Premium", price: "$10", naira: "Confirmed in naira at launch", desc: "For sellers ready to sell across every channel customers use.",
      f: ["Everything in Standard", "Negotiation inside limits you set", "Instagram DMs & Messenger in one inbox", "Sales insights and trends"], soon: [1, 2, 3] }
  ];
  var BL = { use: null };
  function planPick() { try { return localStorage.getItem("stafly-plan-interest") || ""; } catch (e) { return ""; } }
  PG.billing = function (el) {
    var p = (S.home && S.home.profile) || {}, biz = p.businessName || D.B.businessName || "", bookable = D.isBookable();
    if (!BL.use) {
      var need = [S.dash ? Promise.resolve(S.dash) : D.api("/api/dashboard-data").then(function (d) { S.dash = d; return d; }),
        bookable ? (S.book ? Promise.resolve(S.book) : loadBook()) : D.api("/api/analytics?days=30")];
      Promise.all(need).then(function (r) {
        var since = Date.now() - 30 * 864e5, cs = (r[0].customers || []).filter(function (c) { return new Date(c.last_contact).getTime() >= since; });
        var orders = bookable ? (r[1].bookings || []).filter(function (b) { return new Date(b.date + "T12:00:00").getTime() >= since && b.status !== "cancelled"; }).length
          : (r[1].trend || []).reduce(function (a, d) { return a + (+d.orders || 0); }, 0);
        BL.use = { conv: cs.length, msgs: cs.reduce(function (a, c) { return a + (+c.message_count || 0); }, 0), orders: orders };
        if (D.route() === "billing") PG.billing(el);
      }).catch(function () { BL.use = { conv: "\u2014", msgs: "\u2014", orders: "\u2014" }; if (D.route() === "billing") PG.billing(el); });
    }
    var u = BL.use, pick = planPick();
    var since = p.createdAt ? new Date(p.createdAt).toLocaleDateString("en-GB", { month: "long", year: "numeric" }) : "";
    function num(v) { return u ? (typeof v === "number" ? v.toLocaleString("en-NG") : v) : '<span class="sk" style="display:inline-block;width:46px;height:26px"></span>'; }
    el.innerHTML = head("Billing", "Your plan, usage and invoices.", "", "Account") +

      // ---- plan hero
      '<div class="card bl-hero rise"><div class="bl-hl">' +
        '<span class="tag brand">' + ic("sparkle") + "Early access</span>" +
        "<h2>Free while we launch</h2><p>You\u2019re one of the first businesses on Stafly. Everything is unlocked and nothing is charged. We\u2019ll give you notice well before any plan starts.</p>" +
        '<div class="bl-meta">' + (since ? "<span>" + ic("calendar") + "Member since " + since + "</span>" : "") + "<span>" + ic("card") + "No card on file</span><span>" + ic("check") + "All features on</span></div></div>" +
        '<div class="bl-price"><small>Current plan</small><b>\u20a60</b><span>per month</span></div></div>' +

      // ---- usage
      '<div class="bl-sec rise" style="--i:1"><div class="bl-sh"><h3>Usage \u00b7 last 30 days</h3><span class="tag green">' + ic("check") + "No limits during early access</span></div>" +
        '<div class="bl-use">' + [["chat", "Conversations", u && u.conv, "customers who messaged"], ["sparkle", "Messages", u && u.msgs, "handled in those chats"], [bookable ? "calendar" : "bag", bookable ? "Bookings" : "Orders", u && u.orders, bookable ? "booked through " + AI() + "" : "recorded by " + AI() + ""]].map(function (x) {
          return '<div class="card bl-u"><span class="bl-uic">' + ic(x[0]) + "</span><small>" + x[1] + "</small><b class=\"num\">" + num(x[2]) + "</b><em>" + x[3] + '</em><div class="bl-bar"><i></i></div></div>';
        }).join("") + "</div></div>" +

      // ---- plans
      '<div class="bl-sec rise" style="--i:2"><div class="bl-sh"><h3>Plans at launch</h3><small class="muted">Prices are early estimates in dollars and will be confirmed in naira.</small></div>' +
        '<div class="bl-plans">' + PLANS.map(function (pl) {
          var mine = pick === pl.id;
          return '<div class="card bl-plan' + (pl.pop ? " pop" : "") + (mine ? " mine" : "") + '">' + (pl.pop ? '<span class="bl-pop">Most popular</span>' : "") +
            "<h4>" + pl.name + '</h4><div class="bl-pp"><b>' + pl.price + "</b><span>/ month</span></div><small class=\"faint\">" + pl.naira + "</small><p>" + pl.desc + "</p>" +
            "<ul>" + pl.f.map(function (f, i) { return "<li>" + ic("check") + "<span>" + f + (pl.soon && pl.soon.indexOf(i) > -1 ? ' <em class="tag gray">Soon</em>' : "") + "</span></li>"; }).join("") + "</ul>" +
            '<button type="button" class="btn ' + (mine ? "btn-ghost" : pl.pop ? "btn-primary" : "btn-ghost") + '" data-plan="' + pl.id + '">' + (mine ? ic("check") + "You\u2019ll be notified" : ic("bell") + "Notify me at launch") + "</button></div>";
        }).join("") + "</div></div>" +

      // ---- payment + details
      '<div class="bl-two rise" style="--i:3">' +
        '<div class="card bl-box"><div class="bl-bh"><h3>Payment method</h3></div><div class="bl-card0"><span class="bl-cc">' + ic("card") + "</span><div><b>No card needed yet</b><small>When plans start, you\u2019ll pay securely by card or bank transfer through Paystack.</small></div></div>" +
          '<button type="button" class="btn btn-ghost btn-sm" disabled>' + ic("plus") + "Add card \u00b7 at launch</button></div>" +
        '<div class="card bl-box"><div class="bl-bh"><h3>Billing details</h3><a class="btn btn-ghost btn-sm" href="#settings/business">Edit</a></div><div class="kv">' +
          "<div><span>Business</span><b>" + esc(biz || "Not set") + "</b></div><div><span>Contact</span><b>" + esc(p.contactName || "Not set") + "</b></div>" +
          "<div><span>Email</span><b>" + esc(D.B.email || "Not set") + "</b></div><div><span>Location</span><b>" + esc(p.location || "Not set") + "</b></div></div></div></div>" +

      // ---- invoices
      '<div class="card bl-box rise" style="--i:4"><div class="bl-bh"><h3>Invoices</h3></div><div class="empty bl-empty"><span class="bl-eic">' + ic("receipt") + "</span><h4>No invoices yet</h4><p>Receipts for your Stafly plan will appear here once billing starts. Nothing has been charged.</p></div></div>" +

      // ---- faq
      '<div class="bl-sec rise" style="--i:5"><div class="bl-sh"><h3>Questions</h3></div><div class="card bl-faq">' + [
        ["Will I be charged automatically when early access ends?", "No. We\u2019ll message you well before anything is charged, and nothing happens until you choose a plan and add a payment method."],
        ["What happens to my data if I don\u2019t pick a plan?", "Your catalogue, customers and chats stay yours. You can export customers any time from Settings."],
        ["Can I change plans later?", "Yes. You\u2019ll be able to move between plans whenever you like."],
        ["Who do I talk to about billing?", "Message us on WhatsApp at +234 808 701 4578 or email staflyaii@gmail.com."]
      ].map(function (q) { return "<details><summary>" + q[0] + ic("chevDown") + "</summary><p>" + q[1] + "</p></details>"; }).join("") + "</div></div>";

    $$("[data-plan]").forEach(function (b) {
      b.onclick = function () {
        var pl = PLANS.find(function (x) { return x.id === b.dataset.plan; });
        setPref("stafly-plan-interest", pl.id);
        window.open("https://wa.me/2348087014578?text=" + encodeURIComponent("Hi Stafly, I\u2019m interested in the " + pl.name + " plan for " + (biz || "my business") + ". Please let me know when it launches."), "_blank", "noopener");
        D.toast("Noted. We\u2019ll tell you when " + pl.name + " launches");
        PG.billing(el);
      };
    });
  };
  function exportCsv() {
    if (!S.dash) { D.toast("Preparing your export\u2026"); D.api("/api/dashboard-data").then(function (d) { S.dash = d; exportCsv(); }).catch(function () { D.toast("Couldn\u2019t load customers. Try again."); }); return; }
    var list = H.customers();
    if (!list.length) { D.toast("No customers to export yet"); return; }
    var cols = ["phone", "wa_name", "status", "message_count", "first_contact", "last_contact", "last_payment_amount", "last_payment_at", "starred", "note"];
    var q = function (v) { v = v == null ? "" : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var rows = [["Phone", "Name", "Status", "Messages", "First contact", "Last contact", "Last payment (NGN)", "Paid on", "Starred", "Note"].join(",")].concat(list.map(function (c) {
      var o = Object.assign({}, c, { status: D.statusOf(c).t });
      return cols.map(function (k) { return q(o[k]); }).join(",");
    }));
    var blob = new Blob(["\ufeff" + rows.join("\r\n")], { type: "text/csv;charset=utf-8" }), a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "stafly-customers-" + todayIso() + ".csv"; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); D.toast("Downloaded " + list.length + " customers");
  }
  document.addEventListener("fullscreenchange", function () { var l = document.getElementById("fsl"); if (l) l.textContent = document.fullscreenElement ? "Exit full screen" : "Enter full screen"; });

  // ================================================================ SERVICES (bookable sellers)
  PG.services = function (el) {
    if (!S.book) { skel(el); loadBook().then(function () { if (D.route() === "services") PG.services(el); }).catch(function () { if (D.route() === "services") el.innerHTML = '<div class="card empty"><h4>Couldn\u2019t load your services</h4><p>Refresh the page to try again.</p></div>'; }); return; }
    var off = S.book.offerings || {}, keys = Object.keys(off), win = S.book.weeklyAvailability || [], blocked = (S.book.blockedDates || []).slice().sort();
    var prices = keys.map(function (k) { return +off[k].price || 0; }), hours = win.reduce(function (s, w) { return s + Math.max(0, mins(w.endTime) - mins(w.startTime)); }, 0) / 60;
    var avgDur = keys.length ? Math.round(keys.reduce(function (s, k) { return s + (+off[k].durationMinutes || 0); }, 0) / keys.length) : 0;
    el.innerHTML =
      head("Services", "What " + AI() + " can quote, describe and book for you.", '<button class="btn btn-primary" data-newsvc>' + ic("plus") + "Add service</button>") +
      '<section class="card kstrip rise" style="--i:1">' +
        kc("c-purple", "scissors", "Services", keys.length, "" + AI() + " can book") +
        kc("c-green", "naira", "Prices", keys.length ? D.moneyShort(Math.min.apply(null, prices)) + (prices.length > 1 ? "\u2013" + D.moneyShort(Math.max.apply(null, prices)).replace(D.curSym(), "").trim() : "") : "\u2014", "lowest to highest") +
        kc("c-amber", "clock", "Average length", avgDur ? dur(avgDur) : "\u2014", "per appointment") +
        kc("c-blue", "calendar", "Open each week", (Math.round(hours * 10) / 10) + " hrs", win.length + " time slot" + (win.length === 1 ? "" : "s")) +
      "</section>" +
      '<div class="svc-grid rise" style="--i:2">' + keys.map(function (k) {
        var o = off[k];
        return '<div class="card svc" data-svc="' + esc(k) + '"><div class="svc-top"><span class="qs-ic c-purple">' + ic("scissors") + '</span><span class="tag ' + (o.deliveryMode === "online" ? "blue" : o.deliveryMode ? "gray" : "amber") + '">' + ic(o.deliveryMode === "online" ? "video" : "pin") + esc(MODES[o.deliveryMode || ""]) + "</span></div>" +
          "<h3>" + esc(o.name) + "</h3><p>" + (o.description ? esc(o.description) : '<span class="faint">No details yet. Add what\u2019s included so ' + AI() + ' can answer questions.</span>') + "</p>" +
          '<div class="svc-meta"><b class="num">' + D.money(o.price) + '</b><span class="tchip">' + ic("clock") + dur(o.durationMinutes) + "</span></div>" +
          '<div class="pacts"><button class="btn btn-ghost" data-editsvc>' + ic("edit") + '<span>Edit</span></button><button class="icon-btn" data-delsvc aria-label="Delete" title="Delete">' + ic("trash") + "</button></div></div>";
      }).join("") + (keys.length ? "" : '<button type="button" class="card svc svc-add" data-newsvc><span class="ic">' + ic("plus") + "</span><b>Add a service</b><small>Name, price and how long it takes</small></button>") + "</div>" +
      '<div class="an-grid svc-sched">' +
        '<div class="card rise" style="--i:3"><div class="card-h"><div><h3>Opening hours</h3><p>The days and hours ' + AI() + ' can book you. Stays live with no daily upkeep.</p></div></div>' +
          '<div class="wkl">' + WEEK.map(function (d) {
            var ws = win.filter(function (w) { return +w.day === d; }).sort(function (a, b) { return mins(a.startTime) - mins(b.startTime); });
            return '<div class="wkl-row' + (ws.length ? "" : " off") + '"><b>' + DAYS[d] + '</b><div class="wkl-c">' + (ws.length ? ws.map(function (w) {
              return '<span class="tchip on">' + hm(w.startTime) + " \u2013 " + hm(w.endTime) + '<button type="button" data-delwin="' + esc(w.id) + '" aria-label="Remove">' + ic("x") + "</button></span>"; }).join("") : '<span class="faint">Closed</span>') +
              '</div><button type="button" class="icon-btn sm" data-addday="' + d + '" title="Add hours for ' + DAYS[d] + '" aria-label="Add hours for ' + DAYS[d] + '">' + ic("plus") + "</button></div>";
          }).join("") + "</div>" +
          '<div class="addrow" id="winform"><label class="field"><span>Day</span><select class="sel" id="wday">' + WEEK.map(function (d) { return '<option value="' + d + '">' + DAYS[d] + "</option>"; }).join("") + "</select></label>" +
            '<label class="field"><span>Opens</span><input class="input" type="time" id="wstart" value="09:00"></label><label class="field"><span>Closes</span><input class="input" type="time" id="wend" value="17:00"></label>' +
            '<button class="btn btn-primary" data-addwin>' + ic("plus") + "Add hours</button></div></div>" +
        '<div class="card rise" style="--i:4"><div class="card-h"><div><h3>Days off</h3><p>Block a holiday or personal day without touching your weekly hours.</p></div></div>' +
          '<div class="addrow"><label class="field" style="flex:1"><span>Date</span><input class="input" type="date" id="bdate" min="' + todayIso() + '"></label><button class="btn btn-primary" data-addblock>' + ic("ban") + "Block date</button></div>" +
          '<div class="offlist">' + (blocked.length ? blocked.map(function (dt) {
            var past = dt < todayIso(), d = new Date(dt + "T12:00:00");
            return '<div class="offrow' + (past ? " past" : "") + '"><span class="bk-date"><small>' + d.toLocaleDateString("en-GB", { month: "short" }) + "</small><b>" + d.getDate() + "</b></span><div><b>" + d.toLocaleDateString("en-GB", { weekday: "long" }) + "</b><small>" + (past ? "Passed" : "No bookings on this day") + '</small></div><button type="button" class="icon-btn sm" data-delblock="' + dt + '" aria-label="Unblock" title="Unblock">' + ic("x") + "</button></div>";
          }).join("") : '<div class="empty" style="padding:26px 10px"><p>No days off planned.</p></div>') + "</div></div>" +
      "</div>";
  };
  function slug(s) { return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 40) || "service"; }
  function serviceForm(key) {
    var o = key ? S.book.offerings[key] : { name: "", price: "", durationMinutes: 60, description: "", deliveryMode: "in_person" };
    var body =
      '<label class="field"><span>Service name</span><input class="input" id="sname" maxlength="80" placeholder="e.g. Knotless box braids" value="' + esc(o.name) + '"></label>' +
      '<label class="field"><span>What\u2019s included</span><small>Anything a customer would ask before booking. ' + AI() + ' answers from this.</small><textarea class="textarea" id="sdesc" maxlength="600" placeholder="e.g. Washing, sectioning and braiding. Extensions not included.">' + esc(o.description || "") + "</textarea></label>" +
      '<div class="form-grid"><label class="field"><span>Price</span><div class="affix"><b>' + D.curSym() + '</b><input class="input num" id="sprice" inputmode="numeric" placeholder="15000" value="' + esc(o.price) + '"></div></label>' +
      '<label class="field"><span>How long it takes</span><div class="affix suf"><input class="input num" id="sdur" inputmode="numeric" placeholder="60" value="' + esc(o.durationMinutes) + '"><i>min</i></div></label></div>' +
      '<div class="chips" id="sdurq">' + [30, 45, 60, 90, 120, 180].map(function (m) { return '<button type="button" class="chip' + (+o.durationMinutes === m ? " on" : "") + '" data-dur="' + m + '">' + dur(m) + "</button>"; }).join("") + "</div>" +
      '<div class="field"><span>Where it happens</span><small>So ' + AI() + ' can answer \u201Cis this online?\u201D without asking you.</small><div class="seg full" id="smode">' +
        [["in_person", "In person"], ["online", "Online"], ["either", "Either"], ["", "Not sure"]].map(function (m) { return '<button type="button" data-v="' + m[0] + '" class="' + ((o.deliveryMode || "") === m[0] ? "on" : "") + '">' + m[1] + "</button>"; }).join("") + "</div></div>";
    var p = panel(key ? "Edit service" : "New service", key ? esc(o.name) : "" + AI() + " will offer this to customers straight away.", body,
      '<button class="btn btn-ghost" data-cancel>Cancel</button><button class="btn btn-primary" data-save>' + ic("check") + (key ? "Save changes" : "Add service") + "</button>");
    p.querySelector("[data-cancel]").onclick = p.close;
    p.querySelector("#sdurq").onclick = function (e) { var b = e.target.closest("[data-dur]"); if (!b) return; p.querySelector("#sdur").value = b.dataset.dur; $$("[data-dur]", p).forEach(function (x) { x.classList.toggle("on", x === b); }); };
    p.querySelector("#smode").onclick = function (e) { var b = e.target.closest("button"); if (!b) return; $$("#smode button", p).forEach(function (x) { x.classList.toggle("on", x === b); }); };
    setTimeout(function () { var n = p.querySelector("#sname"); if (n && !key) n.focus(); }, 350);
    p.querySelector("[data-save]").onclick = function () {
      var b = this, name = p.querySelector("#sname").value.trim(), price = Number(String(p.querySelector("#sprice").value).replace(/[^\d.]/g, "")), dm = Number(p.querySelector("#sdur").value);
      var modeB = p.querySelector("#smode .on"), mode = modeB ? modeB.dataset.v : "";
      if (!name) { D.toast("Give the service a name"); return; }
      if (!(price > 0)) { D.toast("Add a price"); return; }
      if (!(dm > 0 && dm <= 480)) { D.toast("Length should be between 1 and 480 minutes"); return; }
      var k = key; if (!k) { k = slug(name); var base = k, i = 2; while (S.book.offerings[k]) k = base + "_" + i++; }
      busy(b, true);
      D.post("/api/bookable/offerings", { key: k, name: name, price: price, durationMinutes: dm, description: p.querySelector("#sdesc").value.trim(), deliveryMode: mode })
        .then(function () { return loadBook(); }).then(function () { p.close(); PG.services($("#page")); D.toast(key ? "Service updated" : "Service added"); })
        .catch(function (e) { busy(b, false); D.toast(errMsg(e, "Couldn\u2019t save. Try again.")); });
    };
  }
  function addWindow() {
    var d = +$("#wday").value, a = $("#wstart").value, z = $("#wend").value;
    if (!a || !z || mins(a) >= mins(z)) { D.toast("Opening time must be before closing time"); return; }
    var clash = (S.book.weeklyAvailability || []).some(function (w) { return +w.day === d && mins(a) < mins(w.endTime) && mins(z) > mins(w.startTime); });
    if (clash) { D.toast("That overlaps hours you already have on " + DAYS[d]); return; }
    var b = $("[data-addwin]"); busy(b, true, "Adding\u2026");
    D.post("/api/bookable/availability-windows", { day: d, startTime: a, endTime: z }).then(loadBook).then(function () { PG.services($("#page")); D.toast(DAYS[d] + " hours added"); })
      .catch(function (e) { busy(b, false); D.toast(errMsg(e, "Couldn\u2019t add those hours")); });
  }

  // ================================================================ BOOKINGS
  var BK = { day: "" };
  PG.bookings = function (el) {
    if (!S.book) { skel(el); loadBook().then(function () { if (D.route() === "bookings") PG.bookings(el); }).catch(function () { if (D.route() === "bookings") el.innerHTML = '<div class="card empty"><h4>Couldn\u2019t load bookings</h4><p>Refresh the page to try again.</p></div>'; }); return; }
    var off = S.book.offerings || {}, all = D.upcoming().slice().sort(function (a, b) { return (a.date + a.time).localeCompare(b.date + b.time); });
    var t = todayIso(), wk = new Date(); wk.setDate(wk.getDate() + 6); var wkIso = isoDay(wk);
    var today = all.filter(function (b) { return b.date === t; }), week = all.filter(function (b) { return b.date <= wkIso; });
    var value = all.reduce(function (s, b) { return s + (+(off[b.offeringKey] || {}).price || 0); }, 0);
    var blocked = S.book.blockedDates || [], openDays = {}; (S.book.weeklyAvailability || []).forEach(function (w) { openDays[w.day] = 1; });
    var strip = '<button type="button" class="dpill all' + (BK.day ? "" : " on") + '" data-bkday=""><small>All</small><b>' + all.length + "</b><em>upcoming</em></button>";
    for (var i = 0; i < 14; i++) {
      var d = new Date(); d.setDate(d.getDate() + i); var k = isoDay(d), n = all.filter(function (b) { return b.date === k; }).length;
      var off_ = blocked.indexOf(k) > -1, closed = !openDays[d.getDay()];
      strip += '<button type="button" class="dpill' + (BK.day === k ? " on" : "") + (off_ ? " blocked" : closed ? " closed" : "") + (i === 0 ? " today" : "") + '" data-bkday="' + k + '"><small>' + (i === 0 ? "Today" : d.toLocaleDateString("en-GB", { weekday: "short" })) + "</small><b>" + d.getDate() + "</b><em>" +
        (off_ ? "Day off" : closed ? "Closed" : n ? '<i class="dots">' + new Array(Math.min(n, 4) + 1).join("<i></i>") + "</i>" : "Free") + "</em></button>";
    }
    var list = BK.day ? all.filter(function (b) { return b.date === BK.day; }) : all;
    var groups = {}, order = []; list.forEach(function (b) { if (!groups[b.date]) { groups[b.date] = []; order.push(b.date); } groups[b.date].push(b); });
    var tm = new Date(); tm.setDate(tm.getDate() + 1); var tmIso = isoDay(tm);
    el.innerHTML =
      head("Bookings", "Everything " + AI() + " has booked in, soonest first.", '<a class="btn btn-ghost" href="#services">' + ic("clock") + "Hours & services</a>") +
      '<section class="card kstrip rise" style="--i:1">' +
        kc("c-purple", "calendar", "Today", today.length, today.length ? "next at " + hm(today[0].time) : "nothing booked") +
        kc("c-green", "trend", "Next 7 days", week.length, "appointments") +
        kc("c-blue", "users", "All upcoming", all.length, "confirmed") +
        kc("c-amber", "naira", "Booked value", D.moneyShort(value), "at your listed prices") +
      "</section>" +
      '<div class="card dstrip-card rise" style="--i:2"><div class="dstrip">' + strip + "</div></div>" +
      '<div class="card rise bk-card" style="--i:3">' + (order.length ? order.map(function (dt) {
        var lbl = dt === t ? "Today" : dt === tmIso ? "Tomorrow" : new Date(dt + "T12:00:00").toLocaleDateString("en-GB", { weekday: "long" });
        return '<div class="bk-g"><div class="bk-gh"><b>' + lbl + "</b><span>" + new Date(dt + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "long" }) + '</span><em>' + groups[dt].length + " booking" + (groups[dt].length === 1 ? "" : "s") + "</em></div>" +
          groups[dt].map(function (b) {
            var o = off[b.offeringKey] || { name: b.offeringKey, durationMinutes: 60, price: 0 }, end = mins(b.time) + (+o.durationMinutes || 0);
            var endT = ("0" + Math.floor(end / 60) % 24).slice(-2) + ":" + ("0" + end % 60).slice(-2), name = custName(b.phone);
            return '<div class="bk" data-bk="' + esc(b.id) + '"><div class="bk-t"><b>' + hm(b.time) + "</b><small>" + hm(endT) + '</small></div><span class="bk-bar"></span>' +
              '<div class="bk-m"><b>' + esc(o.name) + '</b><div class="bk-sub">' + custAv(b.phone, 22) + "<span>" + esc(name) + "</span><em>\u00B7</em><span>" + dur(o.durationMinutes) + "</span>" + (o.deliveryMode === "online" ? '<em>\u00B7</em><span class="tag blue">' + ic("video") + "Online</span>" : "") + "</div></div>" +
              '<div class="bk-r"><span class="bk-ref">' + esc(b.reference || "") + '</span><b class="num">' + D.money(o.price) + "</b></div>" +
              '<div class="bk-a"><a class="icon-btn sm" href="#conversations/' + encodeURIComponent(b.phone) + '" title="Open chat" aria-label="Open chat">' + ic("chat") + '</a><button type="button" class="btn btn-ghost btn-sm" data-resched>' + ic("calendar") + '<span>Reschedule</span></button><button type="button" class="icon-btn sm danger-t" data-cancelbk title="Cancel booking" aria-label="Cancel booking">' + ic("x") + "</button></div></div>";
          }).join("") + "</div>";
      }).join("") : '<div class="empty"><div class="ic">' + ic("calendar") + "</div><h4>" + (BK.day ? "Nothing booked on " + dShort(BK.day) : "No upcoming bookings") + "</h4><p>" + (BK.day ? "Pick another day, or see all upcoming bookings." : "When " + AI() + " books a customer in, it shows up here straight away.") + "</p></div>") + "</div>";
  };
  function findBk(id) { return (S.book.bookings || []).find(function (b) { return b.id === id; }); }
  function reschedule(id) {
    var b = findBk(id); if (!b) return; var o = S.book.offerings[b.offeringKey] || { name: b.offeringKey };
    var body = '<div class="resc-now"><span class="bk-date"><small>' + new Date(b.date + "T12:00:00").toLocaleDateString("en-GB", { month: "short" }) + "</small><b>" + new Date(b.date + "T12:00:00").getDate() + "</b></span><div><b>" + esc(o.name) + "</b><small>" + esc(custName(b.phone)) + " \u00B7 now " + dShort(b.date) + ", " + hm(b.time) + "</small></div></div>" +
      '<label class="field"><span>New date</span><input class="input" type="date" id="rdate" min="' + todayIso() + '" value="' + esc(b.date) + '"></label>' +
      '<div class="field"><span>Open times</span><small>Only times that are genuinely free are shown.</small><div class="slots" id="rslots"></div></div>' +
      '<small class="faint" style="line-height:1.5">Let the customer know in the chat after you move it. The reference stays the same.</small>';
    var p = panel("Reschedule booking", esc(b.reference || ""), body, '<button class="btn btn-ghost" data-cancel>Cancel</button><button class="btn btn-primary" data-save disabled>' + ic("check") + "Move booking</button>");
    var pick = "";
    p.querySelector("[data-cancel]").onclick = p.close;
    function slots() {
      var d = p.querySelector("#rdate").value, box = p.querySelector("#rslots"); pick = ""; p.querySelector("[data-save]").disabled = true;
      if (!d) { box.innerHTML = ""; return; }
      box.innerHTML = '<div class="sk" style="height:38px"></div>';
      D.api("/api/bookable/availability?offeringKey=" + encodeURIComponent(b.offeringKey) + "&date=" + d).then(function (r) {
        var s = (r.slots || []).filter(function (x) { return !(d === b.date && x === b.time); });
        box.innerHTML = s.length ? s.map(function (x) { return '<button type="button" class="chip" data-slot="' + x + '">' + hm(x) + "</button>"; }).join("") : '<div class="slot-none">' + ic("ban") + "No open times on this day. Try another date.</div>";
      }).catch(function () { box.innerHTML = '<div class="slot-none">Couldn\u2019t check this day. Try again.</div>'; });
    }
    p.querySelector("#rdate").onchange = slots; slots();
    p.querySelector("#rslots").onclick = function (e) { var c = e.target.closest("[data-slot]"); if (!c) return; pick = c.dataset.slot; $$("[data-slot]", p).forEach(function (x) { x.classList.toggle("on", x === c); }); p.querySelector("[data-save]").disabled = false; };
    p.querySelector("[data-save]").onclick = function () {
      var btn = this, d = p.querySelector("#rdate").value; if (!pick) return; busy(btn, true, "Moving\u2026");
      D.post("/api/bookable/bookings/" + encodeURIComponent(id) + "/reschedule", { date: d, time: pick }).then(loadBook).then(function () { p.close(); PG.bookings($("#page")); D.toast("Moved to " + dShort(d) + ", " + hm(pick)); })
        .catch(function (e) { busy(btn, false); D.toast(errMsg(e, "That time was just taken. Pick another.")); slots(); });
    };
  }
  function cancelBk(id) {
    var b = findBk(id); if (!b) return; var o = S.book.offerings[b.offeringKey] || { name: b.offeringKey };
    confirmDlg("Cancel this booking?", o.name + " for " + custName(b.phone) + " on " + dShort(b.date) + " at " + hm(b.time) + ". The time becomes free for others. Let the customer know in the chat.", "Cancel booking").then(function (ok) {
      if (!ok) return;
      D.post("/api/bookable/bookings/" + encodeURIComponent(id) + "/cancel", {}).then(loadBook).then(function () { PG.bookings($("#page")); D.toast("Booking cancelled"); }).catch(function () { D.toast("Couldn\u2019t cancel. Try again."); });
    });
  }

  // ================================================================ ALL SELLERS (admin)
  var SL = { q: "", list: null, media: null };
  PG.sellers = function (el) {
    if (!D.B.isAdmin) { el.innerHTML = head("All sellers", "Only the Stafly team can see this page.") + '<div class="card empty"><div class="ic">' + ic("shield") + "</div><h4>Admins only</h4><p>Sign in with the admin key to manage sellers.</p></div>"; return; }
    if (!SL.list) {
      skel(el);
      Promise.all([D.api("/api/admin/sellers"), D.api("/api/admin/login-media").catch(function () { return { media: [], max: 0 }; })]).then(function (r) { SL.list = r[0].sellers || []; SL.media = r[1]; if (D.route() === "sellers") PG.sellers(el); })
        .catch(function () { if (D.route() === "sellers") el.innerHTML = '<div class="card empty"><h4>Couldn\u2019t load sellers</h4><p>Refresh to try again.</p></div>'; });
      return;
    }
    var L = SL.list, live = L.filter(function (s) { return !s.suspended && s.phoneNumberId; }), wait = L.filter(function (s) { return !s.suspended && !s.phoneNumberId; }), sus = L.filter(function (s) { return s.suspended; });
    var m = SL.media || { media: [], max: 0 };
    el.innerHTML =
      head("All sellers", "Every business on Stafly. Open a dashboard as them, connect their WhatsApp or pause " + AI() + ".", "", "Admin") +
      '<section class="card kstrip rise" style="--i:1">' + kc("c-purple", "store", "Sellers", L.length, "signed up") + kc("c-green", "whatsapp", "Live", live.length, "" + AI() + " replying") + kc("c-amber", "clock", "Waiting", wait.length, "need WhatsApp connected") + kc("c-blue", "ban", "Paused", sus.length, "suspended by you") + "</section>" +
      '<div class="card rise" style="--i:2"><div class="toolbar"><label class="search">' + ic("search") + '<input id="slq" type="search" placeholder="Search business, email or ID" value="' + esc(SL.q) + '"></label>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-slrefresh style="margin-left:auto">' + ic("refresh") + "Refresh</button></div>" +
        '<div class="tbl-wrap" style="margin-top:0"><table class="tbl tbl-sl"><colgroup><col style="width:34%"><col style="width:17%"><col style="width:15%"><col><col style="width:250px"></colgroup>' +
        "<thead><tr><th>Business</th><th>Status</th><th>Joined</th><th>Seller ID</th><th></th></tr></thead><tbody id=\"slbody\"></tbody></table></div></div>" +
      '<div class="card rise" style="--i:3"><div class="card-h"><div><h3>Login page photos</h3><p>Optional photos that rotate behind the sign-in screen. Up to ' + (m.max || 6) + ".</p></div></div>" +
        '<div class="media-grid" id="mgrid">' + (m.media || []).map(function (x) { return '<div class="mtile" style="background-image:url(/login-media/' + encodeURIComponent(x.id) + ')"><button type="button" data-mdel="' + esc(x.id) + '" aria-label="Remove photo">' + ic("x") + "</button></div>"; }).join("") +
        ((m.media || []).length < (m.max || 6) ? '<label class="mtile add">' + ic("plus") + '<span>Add photo</span><input type="file" accept="image/*" id="mfile" hidden></label>' : "") + "</div></div>";
    $("#slq").addEventListener("input", function (e) { SL.q = e.target.value; drawSL(); });
    drawSL();
    var mf = $("#mfile"); if (mf) mf.onchange = function () {
      var f = this.files && this.files[0]; if (!f) return; var fd = new FormData(); fd.append("image", f);
      D.api("/api/admin/login-media", { method: "POST", body: fd }).then(function (r) { SL.media.media = r.media || SL.media.media; PG.sellers(el); D.toast("Photo added to the login page"); }).catch(function () { D.toast("Couldn\u2019t upload that image."); });
    };
  };
  function drawSL() {
    var q = SL.q.trim().toLowerCase(), tb = $("#slbody"); if (!tb) return;
    var list = SL.list.filter(function (s) { return !q || [s.businessName, s.email, s.sellerId].join(" ").toLowerCase().indexOf(q) > -1; });
    if (!list.length) { tb.innerHTML = '<tr><td colspan="5"><div class="empty"><p>No sellers match.</p></div></td></tr>'; return; }
    tb.innerHTML = list.map(function (s) {
      var st = s.suspended ? ["red", "ban", "Paused"] : s.phoneNumberId ? ["green", "whatsapp", "Live"] : ["amber", "clock", "Needs WhatsApp"];
      var own = s.sellerId === "seller1", url = "/dashboard?key=" + encodeURIComponent(D.B.key) + (own ? "" : "&sellerId=" + encodeURIComponent(s.sellerId));
      var cur = (D.B.sellerId || "seller1") === s.sellerId;
      return '<tr data-sid="' + esc(s.sellerId) + '" style="cursor:default"><td class="c-who"><div class="who">' + D.avatar(s.businessName || s.email, s.sellerId) + "<div><b>" + esc(s.businessName || "Unnamed") + (own ? ' <span class="tag purple">Your shop</span>' : "") + (cur ? ' <span class="tag gray">Viewing</span>' : "") + "</b><small>" + esc(s.email || "") + "</small></div></div></td>" +
        '<td class="c-stat"><span class="tag ' + st[0] + '">' + ic(st[1]) + st[2] + "</span></td>" +
        '<td class="c-prev"><span class="muted">' + (s.createdAt ? new Date(s.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "\u2014") + "</span></td>" +
        '<td class="c-note"><code class="sid">' + esc(s.sellerId) + "</code></td>" +
        '<td class="c-act"><div class="acts sl-acts"><a class="btn btn-soft btn-sm" href="' + esc(url) + '">' + ic("external") + "Open</a>" +
          '<button type="button" class="icon-btn sm" data-slconn title="Connect WhatsApp" aria-label="Connect WhatsApp">' + ic("whatsapp") + "</button>" +
          (own ? "" : '<button type="button" class="icon-btn sm" data-slsus title="' + (s.suspended ? "Resume " + AI() + "" : "Pause " + AI() + "") + '" aria-label="' + (s.suspended ? "Resume" : "Pause") + '">' + ic(s.suspended ? "sparkle" : "ban") + "</button>" +
            '<button type="button" class="icon-btn sm danger-t" data-sldel title="Delete seller" aria-label="Delete seller">' + ic("trash") + "</button>") + "</div></td></tr>";
    }).join("");
  }
  function sellerById(id) { return SL.list.find(function (s) { return s.sellerId === id; }); }
  function adminPost(path, body) { return sendJSON("POST", path, body); }
  function connectForm(id) {
    var s = sellerById(id);
    var body = '<div class="alert" style="margin:0"><span class="ic">' + ic("alert") + "</span><div><b>From Meta WhatsApp Manager</b><p>Copy the phone number ID and a permanent access token for " + esc(s.businessName || id) + "\u2019s number. The token is stored on the server and never shown again.</p></div></div>" +
      '<label class="field"><span>Phone number ID</span><input class="input num" id="cpid" placeholder="e.g. 109876543210987" value="' + esc(s.phoneNumberId || "") + '"></label>' +
      '<label class="field"><span>Permanent access token</span><input class="input" id="ctok" type="password" autocomplete="off" placeholder="EAAG\u2026"></label>' +
      '<label class="field"><span>Owner alert number</span><small>Where ' + AI() + ' messages the owner when she hands a chat over. Country code, no +.</small><input class="input num" id="cown" inputmode="numeric" placeholder="2348012345678"></label>';
    var p = panel("Connect WhatsApp", esc(s.businessName || id), body, '<button class="btn btn-ghost" data-cancel>Cancel</button><button class="btn btn-primary" data-save>' + ic("link") + "Connect number</button>");
    p.querySelector("[data-cancel]").onclick = p.close;
    p.querySelector("[data-save]").onclick = function () {
      var b = this, v = { sellerId: id, phoneNumberId: p.querySelector("#cpid").value.trim(), whatsappToken: p.querySelector("#ctok").value.trim(), ownerPhoneNumber: p.querySelector("#cown").value.trim() };
      if (!v.phoneNumberId || !v.whatsappToken) { D.toast("Phone number ID and token are both needed"); return; }
      busy(b, true, "Connecting\u2026");
      adminPost("/api/admin/connect-seller-whatsapp", v).then(function () { s.phoneNumberId = v.phoneNumberId; p.close(); PG.sellers($("#page")); D.toast("WhatsApp connected for " + (s.businessName || id)); })
        .catch(function (e) { busy(b, false); D.toast(errMsg(e, "Couldn\u2019t connect. Check the ID and token.")); });
    };
  }

  // ---------------------------------------------------------------- events
  document.addEventListener("click", function (e) {
    var t = e.target.closest("[data-newsvc],[data-editsvc],[data-delsvc],[data-delwin],[data-addday],[data-addwin],[data-addblock],[data-delblock],[data-bkday],[data-resched],[data-cancelbk],[data-slconn],[data-slsus],[data-sldel],[data-slrefresh],[data-mdel]");
    if (!t) return;
    if (t.hasAttribute("data-newsvc")) { serviceForm(null); return; }
    if (t.hasAttribute("data-editsvc")) { serviceForm(t.closest("[data-svc]").dataset.svc); return; }
    if (t.hasAttribute("data-delsvc")) {
      var k = t.closest("[data-svc]").dataset.svc, o = S.book.offerings[k];
      confirmDlg("Delete " + o.name + "?", "" + AI() + " will stop offering it. Existing bookings for it stay in place.", "Delete service").then(function (ok) {
        if (!ok) return; sendJSON("DELETE", "/api/bookable/offerings/" + encodeURIComponent(k)).then(loadBook).then(function () { PG.services($("#page")); D.toast("Service deleted"); }).catch(function () { D.toast("Couldn\u2019t delete. Try again."); });
      });
      return;
    }
    if (t.hasAttribute("data-delwin")) {
      t.disabled = true;
      sendJSON("DELETE", "/api/bookable/availability-windows/" + encodeURIComponent(t.dataset.delwin)).then(loadBook).then(function () { PG.services($("#page")); D.toast("Hours removed"); }).catch(function () { t.disabled = false; D.toast("Couldn\u2019t remove. Try again."); });
      return;
    }
    if (t.hasAttribute("data-addday")) { $("#wday").value = t.dataset.addday; var f = $("#winform"); f.classList.remove("flash"); void f.offsetWidth; f.classList.add("flash"); f.scrollIntoView({ behavior: "smooth", block: "center" }); $("#wstart").focus(); return; }
    if (t.hasAttribute("data-addwin")) { addWindow(); return; }
    if (t.hasAttribute("data-addblock")) {
      var d = $("#bdate").value; if (!d) { D.toast("Pick a date to block"); return; }
      busy(t, true, "Blocking\u2026");
      D.post("/api/bookable/blocked-dates", { date: d }).then(loadBook).then(function () { PG.services($("#page")); D.toast(dShort(d) + " blocked"); }).catch(function (x) { busy(t, false); D.toast(errMsg(x, "Couldn\u2019t block that date")); });
      return;
    }
    if (t.hasAttribute("data-delblock")) {
      sendJSON("DELETE", "/api/bookable/blocked-dates/" + encodeURIComponent(t.dataset.delblock)).then(loadBook).then(function () { PG.services($("#page")); D.toast("Date unblocked"); }).catch(function () { D.toast("Couldn\u2019t unblock. Try again."); });
      return;
    }
    if (t.hasAttribute("data-bkday")) { BK.day = BK.day === t.dataset.bkday ? "" : t.dataset.bkday; var sc = $(".dstrip") ? $(".dstrip").scrollLeft : 0; PG.bookings($("#page")); if ($(".dstrip")) $(".dstrip").scrollLeft = sc; return; }
    if (t.hasAttribute("data-resched")) { reschedule(t.closest("[data-bk]").dataset.bk); return; }
    if (t.hasAttribute("data-cancelbk")) { cancelBk(t.closest("[data-bk]").dataset.bk); return; }
    if (t.hasAttribute("data-slrefresh")) { SL.list = null; PG.sellers($("#page")); return; }
    if (t.hasAttribute("data-mdel")) {
      adminPost("/api/admin/login-media/delete", { id: t.dataset.mdel }).then(function (r) { SL.media.media = (r && r.media) || SL.media.media.filter(function (x) { return x.id !== t.dataset.mdel; }); PG.sellers($("#page")); D.toast("Photo removed"); }).catch(function () { D.toast("Couldn\u2019t remove the photo."); });
      return;
    }
    var sid = t.closest("[data-sid]") && t.closest("[data-sid]").dataset.sid; if (!sid) return; var s = sellerById(sid);
    if (t.hasAttribute("data-slconn")) { connectForm(sid); return; }
    if (t.hasAttribute("data-slsus")) {
      var to = !s.suspended;
      confirmDlg(to ? "Pause " + AI() + " for " + (s.businessName || sid) + "?" : "Resume " + AI() + " for " + (s.businessName || sid) + "?", to ? "Incoming WhatsApp messages will be ignored until you resume. Nothing is deleted." : "" + AI() + " starts replying to their customers again straight away.", to ? "Pause" : "Resume").then(function (ok) {
        if (!ok) return; adminPost("/api/admin/suspend-seller", { sellerId: sid, suspended: to }).then(function () { s.suspended = to; PG.sellers($("#page")); D.toast(to ? "Seller paused" : "Seller resumed"); }).catch(function (x) { D.toast(errMsg(x, "Couldn\u2019t update")); });
      });
      return;
    }
    if (t.hasAttribute("data-sldel")) {
      confirmDlg("Delete " + (s.businessName || sid) + "?", "This permanently removes the seller, their catalogue, customers, chats and bookings. It can\u2019t be undone.", "Delete forever").then(function (ok) {
        if (!ok) return; adminPost("/api/admin/delete-seller", { sellerId: sid }).then(function () { SL.list = SL.list.filter(function (x) { return x.sellerId !== sid; }); PG.sellers($("#page")); D.toast("Seller deleted"); }).catch(function (x) { D.toast(errMsg(x, "Couldn\u2019t delete")); });
      });
    }
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Enter" && e.target && e.target.id === "wend") addWindow(); });
  // pages loaded after app.js's first render: draw again if the visitor landed on one of them
  if (["services", "bookings", "sellers", "settings", "billing"].indexOf(D.route()) > -1 && S.home) D.render();
})();
