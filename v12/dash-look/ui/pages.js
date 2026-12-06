/* Stafly.AI dashboard v4: every page except Overview.
   Uses the helpers app.js exposes on window.SD. */
(function () {
  "use strict";
  function AI() { return (window.SD && window.SD.aiName) ? window.SD.aiName() : "Amara"; }
  var D = window.SD, S = D.S, ic = D.ic, esc = D.esc, $ = D.$, $$ = D.$$;
  var PG = (window.StaflyPages = {});
  function cards(html) { return html; }
  function customers() { return (S.dash && S.dash.customers) || []; }
  function isPaused(c) { return c && (c.paused === "yes" || c.paused === true); }
  // Round 12. "Amara is on it". Backed by a real signal from the server: she
  // marks a chat active when she starts work on it and clears it when the
  // reply is out, so this reflects her, not a decorative animation.
  function activePhones() { return (S.dash && S.dash.amaraActive) || []; }
  function isAmaraOn(c) { return !!c && !isPaused(c) && activePhones().indexOf(c.phone) > -1; }
  function when(t) { return new Date(t).toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", hour12: true }).replace(" ", "").toLowerCase(); }
  // Round 14. The moment a chat was last touched by EITHER side. Used for both
  // sorting and the timestamp shown, so the row that jumps to the top also
  // reads "just now" instead of an older customer-only time.
  function activityAt(c) { return Date.parse(c && (c.last_activity || c.last_contact) || 0) || 0; }
  // R41_VOICE
  function attLabel(t) {
    var m = /^\[(Voice note|Photo|Video|Document)(?:: couldn\u2019t be transcribed|: couldn't be transcribed| with no text)?\]\s*/.exec(t);
    if (!m) return null;
    var kind = m[1], failed = /transcribed/.test(m[0]), rest = t.slice(m[0].length), seen = "";
    // R60: what the assistant saw in a photo is shown separately, not as the caption.
    var n = /\s*\(Note from the system: ([\s\S]*)\)\s*$/.exec(rest);
    if (n) { rest = rest.slice(0, n.index); seen = n[1].replace(/\s*(Treat it as|Check with them|Say so kindly|Payments are only)[\s\S]*$/, "").replace(/^the photo (shows|looks like)\s*/i, "").replace(/\s*\(key: [^)]*\),?\s*(high|medium|low) confidence/, function (_, c) { return c === "high" ? "" : " (not certain)"; }).replace(/Closest match in the catalogue:/, "Looks like").replace(/,\s*and nothing in the catalogue matches it\.?/, ". No match in your catalogue.").trim(); }
    return {
      label: kind, ic: kind === "Voice note" ? "mic" : kind === "Photo" ? "imageR" : kind === "Video" ? "videoR" : "fileR",
      rest: rest, seen: seen, empty: failed ? "Couldn\u2019t be transcribed" : "No caption"
    };
  }
  function prevText(t) {
    if (/^\[Voice call [0-9:]+\]/.test(t)) return "\uD83D\uDCDE " + t.replace(/^\[(Voice call [0-9:]+)\][\s\S]*/, "$1");
    var a = attLabel(t); if (!a) return t;
    return (a.label === "Voice note" ? "\uD83C\uDFA4 " : a.label === "Photo" ? "\uD83D\uDDBC\uFE0F " : "\uD83D\uDCCE ") + (a.rest || a.label);
  }
  function dayLabel(t) {
    var d = new Date(t), now = new Date(), y = new Date(); y.setDate(now.getDate() - 1);
    if (d.toDateString() === now.toDateString()) return "Today"; if (d.toDateString() === y.toDateString()) return "Yesterday";
    return d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
  }
  function debounce(fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); }; }
  // Buttons show either a text label or a spinner while working. Narrow buttons
  // (icon-only on phones) get the spinner: a long word like "Taking over…"
  // crammed into a 38px pill used to burst out of the button and look broken.
  var SPIN = '<i class="sp" aria-hidden="true"></i>';
  function busy(btn, on, label) {
    if (!btn) return;
    if (on) {
      if (!btn.dataset.l) btn.dataset.l = btn.innerHTML;
      var room = btn.getBoundingClientRect().width >= 90;
      btn.disabled = true; btn.setAttribute("aria-busy", "true");
      btn.innerHTML = (label && room) ? label : SPIN;
    } else {
      btn.disabled = false; btn.removeAttribute("aria-busy");
      if (btn.dataset.l) { btn.innerHTML = btn.dataset.l; delete btn.dataset.l; }
    }
  }
  function sendJSON(method, path, body) { return D.api(path, { method: method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined }); }
  function errMsg(e, fb) { return (e && e.message && !/\s\d{3}$/.test(e.message)) ? e.message : fb; }

  // ---------------------------------------------------------------- overlays
  function overlay(onClose) {
    var o = document.createElement("div"); o.className = "overlay"; document.body.appendChild(o);
    document.documentElement.classList.add("layer-open"); // R67: the page behind stays still while a sheet is open
    requestAnimationFrame(function () { o.classList.add("in"); });
    o.addEventListener("click", onClose); return o;
  }
  function closeLayer(o, el) {
    o.classList.remove("in"); el.classList.remove("in");
    setTimeout(function () { o.remove(); el.remove(); if (!document.querySelector(".overlay")) document.documentElement.classList.remove("layer-open"); }, 420);
  }
  function confirmDlg(title, text, okLabel, calmIcon) {
    return new Promise(function (resolve) {
      var d = document.createElement("div"); d.className = "dialog" + (calmIcon ? " calm" : ""); d.setAttribute("role", "dialog");
      d.innerHTML = '<div class="ic">' + ic(calmIcon || "alert") + "</div><h3>" + esc(title) + "</h3><p>" + esc(text) + '</p><div class="row2"><button class="btn btn-ghost" data-no>Cancel</button><button class="btn ' + (calmIcon ? "btn-primary" : "btn-danger") + '" data-ok>' + esc(okLabel || "Delete") + "</button></div>";
      var o = overlay(function () { done(false); }); document.body.appendChild(d); requestAnimationFrame(function () { d.classList.add("in"); });
      function done(v) { closeLayer(o, d); resolve(v); }
      d.querySelector("[data-no]").onclick = function () { done(false); };
      d.querySelector("[data-ok]").onclick = function () { done(true); };
    });
  }
  function panel(title, sub, body, foot) {
    var p = document.createElement("aside"); p.className = "panel"; p.setAttribute("role", "dialog");
    p.innerHTML = '<div class="panel-h"><div><h3>' + title + "</h3>" + (sub ? "<p>" + sub + "</p>" : "") + '</div><button class="icon-btn x" data-x aria-label="Close">' + ic("plus", "rot") + "</button></div>" +
      '<div class="panel-b">' + body + '</div><div class="panel-f">' + foot + "</div>";
    p.querySelector(".rot").style.transform = "rotate(45deg)";
    var o = overlay(function () { close(); }); document.body.appendChild(p); requestAnimationFrame(function () { p.classList.add("in"); });
    function close() { closeLayer(o, p); document.removeEventListener("keydown", esc_); }
    function esc_(e) { if (e.key === "Escape") close(); }
    document.addEventListener("keydown", esc_);
    p.querySelector("[data-x]").onclick = close; p.close = close; return p;
  }

  PG._h = { busy: busy, sendJSON: sendJSON, errMsg: errMsg, overlay: overlay, closeLayer: closeLayer, confirmDlg: confirmDlg, panel: panel, debounce: debounce, customers: customers };
  // Round 15. The top-bar search used to do nothing outside Overview. It now
  // drives whatever page is open: the inbox, customer and product lists all
  // take the same text, so there is one search box for the whole dashboard.
  PG._setQ = function (q) {
    var v = String(q == null ? "" : q);
    var a = $("#ibq"); if (a) { IB.q = v; if (a.value !== v) a.value = v; drawList(); }
    var b = $("#cuq"); if (b) { CU.q = v; if (b.value !== v) b.value = v; drawCU(); }
    var c = $("#prq"); if (c) { PR.q = v; if (c.value !== v) c.value = v; drawPR(); }
  };
  // ================================================================ CONVERSATIONS
  var IB = { tab: "all", q: "", phone: "", data: null, timer: null, noteT: null };
  PG.conversations = function (el) {
    IB.phone = D.param() || IB.phone || "";
    if (window.innerWidth <= 760 && !D.param()) IB.phone = "";
    el.innerHTML = '<div class="card ib-card rise"><div class="inbox' + (IB.phone ? " open" : "") + (infoDefault() ? " info" : "") + '" id="inbox">' +
      '<div class="ib-list"><div class="ib-list-h"><div class="mh"><button class="icon-btn" data-drawer aria-label="Menu">' + (D.burger ? D.burger() : ic("menu")) + '</button><h2>Chats</h2>' +
        '<button class="icon-btn ib-search" type="button" data-search aria-label="Search chats, customers and products">' + ic("search") + '</button></div>' +
        '<label class="search">' + ic("search") + '<input id="ibq" type="search" placeholder="Search name, phone or message" value="' + esc(IB.q) + '"></label>' +
        '<div class="tabs" id="ibtabs"></div></div><div class="ib-items" id="ibitems"></div></div>' +
      '<div class="ib-thread" id="thread"></div><div class="ib-info" id="ibinfo"></div></div></div>';
    $("#ibq").addEventListener("input", function (e) { IB.q = e.target.value; drawList(); });
    drawList(); openThread(IB.phone, true);
    // R69: on a phone, a chat opened from Home or a notification still has the
    // chat list underneath it, so Back lands on the list, not the dashboard.
    if (IB.phone && phoneLayout() && !(history.state && history.state.ibThread)) {
      var st0 = history.state || {};
      history.replaceState(st0, "", "#conversations");
      history.pushState({ ibThread: true, sIdx: (st0.sIdx || 0) + 1 }, "", "#conversations/" + encodeURIComponent(IB.phone));
    }
    var poll = D.refreshMs() && setInterval(function () {
      if (document.hidden) return;
      D.api("/api/dashboard-data").then(function (d) { S.dash = d; drawList(); D.drawSide(); }).catch(function () {});
      if (IB.phone) loadThread(true);
    }, D.refreshMs() || 60000);
    // Round 12. Separate, quicker poll just for the activity signal. It reads
    // one tiny endpoint and only repaints when the set of active chats
    // actually changes, so the indicator feels live without churning the page.
    var actPoll = setInterval(function () {
      if (document.hidden) return;
      D.api("/api/activity").then(function (d) {
        var next = d.amaraActive || [], before = activePhones().join("|");
        S.dash = S.dash || {}; S.dash.amaraActive = next;
        if (next.join("|") !== before) { drawList(); if (IB.phone) drawThread(true); }
      }).catch(function () {});
    }, 6000);
    D.onLeave(function () { if (poll) clearInterval(poll); clearInterval(actPoll); IB.data = null; });
  };
  function infoDefault() { var v = null; try { v = localStorage.getItem("stafly-details"); } catch (e) {} return window.innerWidth > 1280 && v !== "0"; }
  function infoOpen() { var ib = $("#inbox"); return !!(ib && ib.classList.contains("info")); }
  function setInfo(on) {
    var ib = $("#inbox"); if (!ib) return;
    if (on === undefined) on = !ib.classList.contains("info");
    ib.classList.toggle("info", on);
    if (window.innerWidth > 1280) { try { localStorage.setItem("stafly-details", on ? "1" : "0"); } catch (e) {} }
    $$("[data-info]").forEach(function (b) { b.classList.toggle("on", on); b.setAttribute("aria-expanded", on ? "true" : "false"); });
  }
  PG._setInfo = setInfo;
  function ibSets() {
    var all = customers();
    return { all: all, needs: all.filter(isPaused), amara: all.filter(function (c) { return !isPaused(c); }), starred: all.filter(function (c) { return c.starred === "yes"; }) };
  }
  function isWeb(c) { return !!c && (c.channel === "web" || String(c.phone || "").indexOf("web_") === 0); }
  function isTg(c) { return !!c && (c.channel === "telegram" || String(c.phone || "").indexOf("tg_") === 0); }
  // R112: Instagram / Messenger customers
  function isIg(c) { return !!c && (c.channel === "instagram" || String(c.phone || "").indexOf("ig_") === 0); }
  function isFb(c) { return !!c && (c.channel === "messenger" || String(c.phone || "").indexOf("fb_") === 0); }
  PG._isWeb = isWeb;
  function drawList() {
    var sets = ibSets(), labels = { all: "All", needs: "With you", amara: "" + AI() + "", starred: "Starred" };
    $("#ibtabs").innerHTML = Object.keys(labels).map(function (k) { return '<button type="button" data-ibtab="' + k + '" class="' + (IB.tab === k ? "on" : "") + '">' + labels[k] + (k === "needs" && sets.needs.length ? " \u00B7 " + sets.needs.length : "") + "</button>"; }).join("");
    var q = IB.q.trim().toLowerCase();
    var list = sets[IB.tab].filter(function (c) { return !q || [c.wa_name, c.phone, c.last_message_preview, c.note].join(" ").toLowerCase().indexOf(q) > -1; });
    $("#ibitems").innerHTML = list.length ? list.map(function (c) {
      var name = c.wa_name || D.phoneFmt(c.phone), paid = Number(c.last_payment_amount) || 0;
      var ch = isIg(c) ? '<span class="av-ch ig">' + D.ph("instagram", "f") + "</span>" : isFb(c) ? '<span class="av-ch fb">' + D.ph("messenger", "f") + "</span>" : isTg(c) ? '<span class="av-ch tg">' + ic("send") + "</span>" : (isWeb(c) ? '<span class="av-ch web">' + ic("globe") + "</span>" : '<span class="av-ch wa">' + ic("whatsapp") + "</span>");
      // Round 24n. His word: the PREVIOUS label looks good on the chat —
      // the real .tag chip (tinted pill + icon + word) in statusOf's own
      // language: Needs reply / With you / Replying / Answered. Restored
      // verbatim; my bare dot-text experiments are retired for good.
      var st = D.statusOf(c);
      return '<div class="ib-item' + (c.phone === IB.phone ? " on" : "") + '" data-ph="' + esc(c.phone) + '">' +
        '<span class="ib-av">' + D.avatar(name, c.phone) + ch + "</span>" +
        '<div><div class="ib-top"><b>' + esc(name) + "</b>" + (c.starred === "yes" ? '<span class="ib-star">' + ic("star") + "</span>" : "") + "</div>" +
        '<div class="ib-prev">' + (c.last_message_role === "assistant" ? '<span class="faint">' + AI() + ': </span>' : "") + esc(prevText(c.last_message_preview || "")) + "</div></div>" +
        '<div class="ib-meta"><small>' + D.ago(new Date(activityAt(c)).toISOString()) + "</small>" +
          '<span class="tag ' + st.cls + '">' + ic(st.icon) + st.t + "</span>" +
          (paid ? '<span class="ib-paid num">' + D.money(paid) + "</span>" : "") +
        "</div></div>";
    }).join("") : '<div class="empty"><div class="ic">' + ic(q ? "search" : "chat") + "</div><h4>" + (q ? "No matches" : "No chats here") + "</h4><p>" + (q ? "Try another name or number." : "Chats will appear as customers message you.") + "</p></div>";
  }
  function phoneLayout() { return window.innerWidth <= 760; }
  function openThread(phone, first) {
    IB.phone = phone || "";
    var ib = $("#inbox"); if (!ib) return;
    ib.classList.toggle("open", !!IB.phone);
    $$(".ib-item").forEach(function (x) { x.classList.toggle("on", x.dataset.ph === IB.phone); });
    if (!IB.phone) {
      $("#thread").innerHTML = '<div class="ib-empty"><div><div class="ic">' + ic("chat") + "</div><h4>Pick a chat</h4><p>Watch " + AI() + " reply live, or take over any chat and reply as yourself.</p></div></div>";
      $("#ibinfo").innerHTML = ""; return;
    }
    if (!first) {
      var url = "#conversations/" + encodeURIComponent(IB.phone), st = history.state || {};
      // R69: on a phone each chat is its own step, so Back returns to the list
      if (phoneLayout() && !st.ibThread) history.pushState({ ibThread: true, sIdx: (st.sIdx || 0) + 1 }, "", url);
      else history.replaceState(st, "", url);
    }
    $("#thread").innerHTML = '<div class="th-h"><div class="sk" style="width:42px;height:42px;border-radius:50%"></div><div class="sk" style="width:160px;height:16px"></div></div><div class="th-msgs"></div>';
    IB.data = null; loadThread(false);
  }
  function loadThread(quiet) {
    var ph = IB.phone;
    return D.api("/api/conversation?phone=" + encodeURIComponent(ph)).then(function (d) {
      if (ph !== IB.phone) return;
      (IB.pending || []).forEach(function (p) {
        if (p.phone !== ph) return;
        var have = (d.history || []).some(function (h) { return h.by === "owner" && h.content === p.content && Math.abs((h.at || 0) - p.at) < 120000; });
        if (!have) (d.history = d.history || []).push(p);
      });
      var sig = JSON.stringify([d.history, d.customer && d.customer.paused, d.statuses]);
      if (quiet && IB.sig === sig) return; IB.sig = sig; IB.data = d;
      drawThread(quiet); if (!quiet) drawInfo();
    }).catch(function () { if (!quiet) $("#thread").innerHTML = '<div class="ib-empty"><div><h4>Couldn\u2019t open this chat</h4><p>Check your connection and try again.</p></div></div>'; });
  }
  var TICK = '<svg class="ticks" viewBox="0 0 16 11" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M1 6l3 3 6-7"/><path d="M6.5 8.2 7.5 9l6-7"/></svg>';
  function drawThread(quiet) {
    var d = IB.data, c = d.customer || { phone: IB.phone }, name = c.wa_name || D.phoneFmt(IB.phone), paused = isPaused(c);
    var box = $("#thread"), keep = quiet ? ($("#reply") || {}).value : "";
    var msgs = "", lastDay = "", lastRole = "";
    (d.history || []).forEach(function (m) {
      var t = m.at || Date.now(), dl = dayLabel(t);
      // R38: each day is its own group, so its date chip sticks only while
      // that day is on screen and the next day's chip pushes it away (WhatsApp).
      if (dl !== lastDay) { msgs += (lastDay ? "</section>" : "") + '<section class="dgrp"><div class="day">' + dl + "</div>"; lastDay = dl; lastRole = ""; }
      // R46_CALLS: a voice call shows as a card in the middle of the chat.
      if (m.by === "call") {
        var cl = String(m.content || "").split("\n"), head = cl.shift().replace(/^\[|\]$/g, "");
        msgs += '<div class="callcard"><div class="cc-h"><span class="cc-ic">' + ic("phoneCall") + "</span><b>" + esc(head) + "</b><small>" + when(t) + "</small></div>" +
          (cl.length ? '<details><summary>What was said</summary><div class="cc-t">' + cl.map(function (l) { return "<p>" + esc(l) + "</p>"; }).join("") + "</div></details>" : "") + "</div>";
        lastRole = "";
        return;
      }
      var out = m.role === "assistant", owner = m.by === "owner", st = m.wamid && d.statuses ? d.statuses[m.wamid] : "";
      var content = String(m.content || "").replace(/^\[photo\]\s*/, "\uD83D\uDDBC\uFE0F ");
      // R41_VOICE: voice notes show as a small "Voice note" label over the
      // transcript; photos, videos and files get a label too.
      var att = attLabel(content); if (att) content = att.rest;
      msgs += '<div class="msg ' + (out ? "out" : "in") + (owner ? " owner" : "") + (lastRole && lastRole !== m.role ? " gap" : "") + '">' +
        (out ? '<div class="who-l">' + (owner ? ic("hand") + "You" : ic("sparkle") + "" + AI() + (m.by === "followup" ? '<span class="fu-tag">Follow-up</span>' : m.by === "broadcast" ? '<span class="fu-tag">Broadcast</span>' : "") + (m.voice ? '<span class="fu-tag">' + ic("mic") + "Voice note</span>" : "")) + "</div>" : "") + (att ? '<div class="att-l">' + ic(att.ic) + att.label + "</div>" + (att.rest ? esc(att.rest) : '<span class="att-none">' + att.empty + "</span>") + (att.seen ? '<div class="att-seen">' + ic("sparkle") + "<span>" + esc(AI()) + " saw " + esc(att.seen) + "</span></div>" : "") : esc(content)) +
        '<div class="meta">' + (m.pending ? "Sending\u2026" : when(t) + (out ? (String(st).indexOf("failed") === 0 ? '<span class="nd" title="' + (st === "failed:131047" ? "More than 24 hours had passed since the customer last messaged, so WhatsApp didn\u2019t deliver it." : "WhatsApp couldn\u2019t deliver this message.") + '">' + ic("alert") + (st === "failed:131047" ? "Not delivered \u00B7 24h window closed" : "Not delivered") + "</span>" : '<span class="' + (st === "read" ? "ticks read" : "") + '">' + TICK + "</span>") : "")) + "</div></div>";
      lastRole = m.role;
    });
    if (lastDay) msgs += "</section>";
    var winClosed = !!winNote(c);
    msgs += winNote(c);
    if (paused && c.last_escalation_reason) msgs += '<div class="handoff">' + ic("hand") + "<div><b>" + AI() + " handed this chat to you.</b> " + esc(c.last_escalation_reason) + "</div></div>";
    if (!msgs) msgs = '<div class="ib-empty"><p>No messages yet.</p></div>';
    box.innerHTML =
      '<div class="th-h"><button class="icon-btn th-back" data-back aria-label="Back">' + ic("arrowR", "flip") + "</button>" +
        '<button type="button" class="th-who' + (infoOpen() ? " on" : "") + '" data-info title="Customer details" aria-expanded="' + infoOpen() + '">' + D.avatar(name, c.phone) +
        "<span><b>" + esc(name) + "</b><small>" + (paused ? '<i class="mine"></i>You\u2019re handling this chat' : (isAmaraOn(c) ? '<i class="live"></i>' + AI() + ' is replying<i class="dots"><i></i><i></i><i></i></i>' : "<i></i>" + AI() + " is handling this chat")) + "</small></span></button>" +
        '<div class="r">' +
        '<button class="icon-btn th-info' + (infoOpen() ? " on" : "") + '" data-info aria-label="Customer details" title="Show or hide customer details" aria-expanded="' + infoOpen() + '">' + ic("panel") + "</button></div></div>" +
      '<div class="th-msgs" id="msgs">' + msgs + (isAmaraOn(c) ? '<div class="msg in typing" aria-label="' + AI() + ' is typing"><i></i><i></i><i></i></div>' : "") + "</div>" +
      (paused
        ? '<div class="lockbar you"><span class="ic">' + ic("hand") + '</span><p><b>You\u2019re replying.</b> ' + AI() + ' is paused on this chat only.</p><button class="btn btn-soft btn-sm" data-handback>' + ic("sparkle") + "<span>Hand back</span></button></div>" +
          '<div class="composer' + (winClosed ? " off" : "") + '"><textarea id="reply" rows="1"' + (winClosed ? " disabled" : "") + ' placeholder="' + (winClosed ? "Waiting for " + esc(name.split(" ")[0]) + " to message again\u2026" : isTg(c) ? "Reply to " + esc(name.split(" ")[0]) + " on Telegram\u2026" : isIg(c) ? "Reply to " + esc(name.split(" ")[0]) + " on Instagram\u2026" : isFb(c) ? "Reply to " + esc(name.split(" ")[0]) + " on Messenger\u2026" : isWeb(c) ? "Reply in their website chat\u2026" : "Reply to " + esc(name.split(" ")[0]) + " on WhatsApp\u2026") + '"></textarea><button class="btn btn-primary" data-send aria-label="Send"' + (winClosed ? " disabled" : "") + ">" + ic("arrowR") + "</button></div>"
        : '<div class="lockbar"><span class="ic">' + ic("sparkle") + "</span><p><b>" + AI() + " is replying.</b> Take over to reply to " + (name === "Website visitor" ? "this visitor" : esc(name.split(" ")[0])) + " yourself. " + AI() + " pauses on this chat until you hand it back.</p>" +
          '<button class="btn btn-primary btn-sm" data-takeover>' + ic("hand") + "Take over</button></div>");
    var fl = box.querySelector(".flip"); if (fl) fl.style.transform = "scaleX(-1)";
    var m = $("#msgs"); m.scrollTop = m.scrollHeight;
    var r = $("#reply");
    if (r) {
      if (keep) r.value = keep;
      r.addEventListener("input", function () { r.style.height = "auto"; r.style.height = Math.min(140, r.scrollHeight) + "px"; });
      r.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendReply(); } });
      // R37_TYPING: while the phone keyboard is up, the chat gets the room.
      r.addEventListener("focus", function () { document.body.classList.add("typing"); setTimeout(function () { var mm = $("#msgs"); if (mm) mm.scrollTop = mm.scrollHeight; }, 250); });
      r.addEventListener("blur", function () { setTimeout(function () { if (document.activeElement !== $("#reply")) document.body.classList.remove("typing"); }, 150); });
      if (!quiet && window.innerWidth > 760) r.focus();
    }
  }
  // R37_WINDOW: WhatsApp only delivers a free-form reply within 24 hours of the
  // customer's last message. Say so before the owner types into the void.
  function winNote(c) {
    if (isTg(c) || isWeb(c) || isWeb({ phone: IB.phone })) return "";
    var last = 0;
    ((IB.data && IB.data.history) || []).forEach(function (h) { if (h.role === "user" && h.at > last) last = h.at; });
    if (!last && c.last_contact) last = Date.parse(c.last_contact) || 0;
    if (!last || Date.now() - last < 24 * 3600 * 1000) return "";
    var first = esc(((c.wa_name || "This customer") + "").split(" ")[0]), chan = isIg(c) ? "Instagram" : isFb(c) ? "Messenger" : "WhatsApp";
    return '<div class="winnote" role="note">' + ic("clock") + "<span><b>Reply window closed.</b> " + first + " needs to message you first, then " + chan + " will deliver your reply.</span></div>";
  }
  function drawInfo() {
    var d = IB.data, c = d.customer || { phone: IB.phone }, name = c.wa_name || D.phoneFmt(IB.phone), paid = Number(c.last_payment_amount) || 0;
    var web = isWeb(c) || isWeb({ phone: IB.phone }), waNum = web ? c.contact_phone || "" : c.phone;
    $("#ibinfo").innerHTML =
      '<div class="ib-info-h"><b>Customer details</b><button type="button" class="icon-btn" data-info-close aria-label="Close customer details" title="Close">' + ic("x") + "</button></div>" +
      '<div class="hero">' + D.avatar(name, c.phone) + "<b>" + esc(name) + "</b><small>" + (web ? ic("globe") + "Website chat" + (c.contact_phone ? " \u00B7 " + esc(D.phoneFmt(c.contact_phone)) : "") : esc(D.phoneFmt(c.phone))) + "</small>" +
        '<div class="quick qa">' +
          (waNum ? '<a class="qa-b wa" target="_blank" rel="noopener" href="https://wa.me/' + esc(waNum) + '" title="Open in WhatsApp"><span class="qa-ic">' + ic("whatsapp") + "</span><span>WhatsApp</span></a>"
            : '<a class="qa-b" href="#website" title="Website chat settings"><span class="qa-ic">' + ic("globe") + "</span><span>Website</span></a>") +
          '<button type="button" class="qa-b' + (c.starred === "yes" ? " on" : "") + '" data-star-c aria-pressed="' + (c.starred === "yes") + '" title="' + (c.starred === "yes" ? "Remove star" : "Star this customer") + '"><span class="qa-ic">' + ic("star") + "</span><span>" + (c.starred === "yes" ? "Starred" : "Star") + "</span></button>" +
          '<button type="button" class="qa-b" data-rcpt-new="' + esc(waNum) + '" data-name="' + esc(web && c.wa_name === "Website visitor" ? "" : c.wa_name || "") + '" title="Record a payment and send a receipt"><span class="qa-ic">' + ic("receipt") + "</span><span>Receipt</span></button>" +
        "</div></div>" +
      '<div><div class="sec-t">Customer</div><div class="kv">' +
        "<div><span>First message</span><b>" + (c.first_contact ? new Date(c.first_contact).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "\u2014") + "</b></div>" +
        "<div><span>Messages</span><b>" + (c.message_count || (d.history || []).length) + "</b></div>" +
        (web ? "<div><span>Channel</span><b>Website chat</b></div>" + (c.web_page ? '<div><span>On page</span><b class="num" title="' + esc(c.web_page) + '">' + esc(c.web_page) + "</b></div>" : "") +
          "<div><span>Number shared</span><b>" + (c.contact_phone ? esc(D.phoneFmt(c.contact_phone)) : "Not yet") + "</b></div>" : "") +
        "<div><span>Last payment</span><b>" + (paid ? D.money(paid) : "\u2014") + "</b></div>" +
        (c.last_payment_at ? "<div><span>Paid on</span><b>" + new Date(c.last_payment_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) + "</b></div>" : "") +
      "</div></div>" +
      (web && c.web_intent ? '<div><div class="sec-t">Sent to WhatsApp</div><div class="handoff web-intent" style="margin:0;max-width:none">' + ic("whatsapp") + "<div>" + esc(c.web_intent) + '<br><small class="faint">' + D.ago(c.web_intent_at) + " \u00B7 they tapped through to finish on WhatsApp</small></div></div></div>" : "") +
      (c.last_escalation_reason ? '<div><div class="sec-t">Last flagged</div><div class="handoff" style="margin:0;max-width:none">' + ic("hand") + "<div>" + esc(c.last_escalation_reason) + '<br><small class="faint">' + D.ago(c.last_escalation_at) + "</small></div></div></div>" : "") +
      memBlock(c) +
      '<div><div class="sec-t">Private note <em id="noteSaved"></em></div><textarea class="textarea" id="note" placeholder="Only you can see this. e.g. prefers delivery after 5pm">' + esc(c.note || "") + "</textarea></div>" +
      '<div class="ib-danger"><button type="button" class="link-danger" data-clear>' + ic("trash") + "Delete this chat and customer</button><small>Removes the chat history and customer record. " + AI() + " starts fresh if they message again.</small></div>";
    var n = $("#note");
    n.addEventListener("input", debounce(function () {
      D.post("/api/note", { phone: c.phone, note: n.value }).then(function () {
        var cc = customers().find(function (x) { return x.phone === c.phone; }); if (cc) cc.note = n.value;
        var s = $("#noteSaved"); if (s) { s.textContent = "Saved"; setTimeout(function () { if (s) s.textContent = ""; }, 1600); }
      }).catch(function () { D.toast("Couldn\u2019t save the note"); });
    }, 700));
  }
  // R50_MEMORY: what the assistant remembers about this customer. Each line
  // can be forgotten; purchases come from real payments only.
  function memOf(c) { try { return JSON.parse(c.memory || "{}") || {}; } catch (e) { return {}; } }
  function memBlock(c) {
    if (isWeb(c) || isWeb({ phone: IB.phone }) || isTg(c)) return "";
    var m = memOf(c), rows = [];
    function x(field, i) { return '<button type="button" class="mem-x" data-mem-forget="' + field + '"' + (i != null ? ' data-i="' + i + '"' : "") + ' aria-label="Forget this" title="Forget this">' + ic("x") + "</button>"; }
    if (m.name) rows.push('<div class="mem-r"><span>Name</span><b>' + esc(m.name) + "</b>" + x("name") + "</div>");
    if (m.state || m.area) rows.push('<div class="mem-r"><span>Delivers to</span><b>' + esc([m.area, m.state].filter(Boolean).join(", ")) + "</b>" + x("place") + "</div>");
    if (m.size) rows.push('<div class="mem-r"><span>Size</span><b>' + esc(m.size) + "</b>" + x("size") + "</div>");
    var chips = (m.likes || []).map(function (l, i) { return '<span class="mem-chip">' + esc(l) + x("likes", i) + "</span>"; }).join("");
    if (chips) rows.push('<div class="mem-l"><span>Liked</span><div class="mem-chips">' + chips + "</div></div>");
    (m.bought || []).slice(-4).reverse().forEach(function (b) {
      rows.push('<div class="mem-r mem-buy"><span>' + ic("bag") + esc(b.item) + "</span><b>" + (b.amount ? D.money(b.amount) : "") + (b.at ? "<small>" + new Date(b.at).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) + "</small>" : "") + '</b><i class="mem-pad"></i></div>');
    });
    (m.notes || []).forEach(function (n, i) { rows.push('<div class="mem-r mem-note"><span>' + ic("sparkle") + esc(n) + "</span>" + x("notes", i) + "</div>"); });
    var who = AI();
    return '<div class="mem"><div class="sec-t">' + esc(who) + " remembers" + (rows.length ? '<button type="button" class="mem-all" data-mem-forget="all">Forget all</button>' : "") + "</div>" +
      (rows.length ? '<div class="kv mem-kv">' + rows.join("") + "</div>" +
        '<small class="mem-foot">Used so repeat buyers don’t have to repeat themselves. Updates on its own as they chat.</small>'
      : '<div class="mem-empty">' + ic("sparkle") + "<span>Nothing yet. As they chat, " + esc(who) + " keeps their name, state, size and what they like here, so next time she won’t ask twice.</span></div>") +
      "</div>";
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-mem-forget]"); if (!b || !IB.data || !IB.data.customer) return;
    var c = IB.data.customer, m = memOf(c), f = b.getAttribute("data-mem-forget"), i = Number(b.getAttribute("data-i"));
    var body = { phone: c.phone };
    if (f === "all") body.forget = "all";
    else {
      if (f === "place") { m.state = ""; m.area = ""; }
      else if (f === "likes" || f === "notes") (m[f] || []).splice(i, 1);
      else m[f] = "";
      body.memory = m;
    }
    b.disabled = true;
    D.post("/api/customer/memory", body).then(function (r) {
      c.memory = JSON.stringify(r.memory || {});
      var cc = customers().find(function (x) { return x.phone === c.phone; }); if (cc) cc.memory = c.memory;
      drawInfo(); D.toast(f === "all" ? AI() + " has forgotten this customer." : "Forgotten.");
    }).catch(function () { b.disabled = false; D.toast("Couldn’t update that. Try again."); });
  });
  function setPaused(on) {
    var c = IB.data && IB.data.customer; if (!c) return;
    var btns = $$("[data-takeover],[data-handback]"); btns.forEach(function (b) { busy(b, true, on ? "Taking over\u2026" : "Handing back\u2026"); });
    D.post(on ? "/api/takeover" : "/api/handback", { phone: c.phone }).then(function () {
      c.paused = on ? "yes" : "no";
      var cc = customers().find(function (x) { return x.phone === c.phone; }); if (cc) cc.paused = c.paused;
      D.toast(on ? "You\u2019re handling this chat. " + AI() + " is paused here." : "Handed back. " + AI() + " will pick up from here.");
      IB.sig = ""; drawThread(false); drawList(); D.reload().then(function () { D.drawTop(); });
      if (!on) setTimeout(function () { loadThread(true); }, 1500);
    }).catch(function () { btns.forEach(function (b) { busy(b, false); }); D.toast("That didn\u2019t work. Please try again."); });
  }
  // R34_RELIABILITY: the message appears in the chat the moment you press send,
  // marked "Sending", and turns into normal ticks when WhatsApp accepts it.
  IB.pending = IB.pending || [];
  function sendReply() {
    var r = $("#reply"), text = r && r.value.trim(); if (!text || !IB.data) return;
    var ph = IB.phone, m = { role: "assistant", content: text, at: Date.now(), by: "owner", pending: true, phone: ph };
    IB.pending.push(m); (IB.data.history = IB.data.history || []).push(m);
    r.value = ""; r.style.height = "auto"; IB.sig = ""; drawThread(true);
    D.post("/api/send-message", { phone: ph, message: text }).then(function (res) {
      m.pending = false; m.wamid = res && res.wamid; IB.sig = ""; if (IB.phone === ph) drawThread(true);
      setTimeout(function () { IB.pending = IB.pending.filter(function (x) { return x !== m; }); if (IB.phone === ph) loadThread(true); }, 1500);
    }).catch(function (e) {
      IB.pending = IB.pending.filter(function (x) { return x !== m; });
      if (IB.data && IB.data.history) { var i = IB.data.history.indexOf(m); if (i >= 0) IB.data.history.splice(i, 1); }
      IB.sig = ""; if (IB.phone === ph) { drawThread(true); var rr = $("#reply"); if (rr && !rr.value) rr.value = text; }
      D.toast(errMsg(e, "WhatsApp didn\u2019t accept the message. Try again."));
    });
  }

  // ================================================================ CUSTOMERS
  var CU = { q: "", tab: "all", sort: "recent" };
  PG.customers = function (el) {
    var all = customers(), paid = all.filter(function (c) { return Number(c.last_payment_amount) > 0; });
    var spent = paid.reduce(function (s, c) { return s + Number(c.last_payment_amount); }, 0);
    el.innerHTML =
      head("Customers", "Everyone who has messaged your WhatsApp, and what they\u2019ve bought.", '<a class="btn btn-ghost" href="#reviews">' + ic("star") + "Reviews</a>") +
      '<section class="card kstrip rise" style="--i:1">' +
        mini("c-purple", "users", all.length, "Customers", "all time") + mini("c-green", "naira", D.moneyShort(spent), "Latest payments", paid.length + " paying customers") +
        mini("c-amber", "hand", all.filter(isPaused).length, "With you now", "" + AI() + " paused") + mini("c-blue", "star", all.filter(function (c) { return c.starred === "yes"; }).length, "Starred", "your VIPs") +
      "</section>" +
      '<div class="card rise" style="--i:2"><div class="toolbar"><label class="search">' + ic("search") + '<input id="cuq" type="search" placeholder="Search customers" value="' + esc(CU.q) + '"></label>' +
        '<div class="tabs" id="cutabs"></div><select class="sel" id="cusort" style="margin-left:auto" aria-label="Sort"><option value="recent">Most recent</option><option value="name">Name A\u2013Z</option><option value="spent">Highest spend</option><option value="msgs">Most messages</option></select></div>' +
        '<div class="tbl-wrap" style="margin-top:0"><table class="tbl tbl-cu"><colgroup><col style="width:28%"><col style="width:16%"><col style="width:12%"><col style="width:14%"><col style="width:20%"><col style="width:96px"></colgroup>' +
        "<thead><tr><th>Customer</th><th>Status</th><th>Messages</th><th>Last payment</th><th>Note</th><th></th></tr></thead><tbody id=\"cubody\"></tbody></table></div></div>";
    $("#cusort").value = CU.sort;
    $("#cuq").addEventListener("input", function (e) { CU.q = e.target.value; drawCU(); });
    $("#cusort").addEventListener("change", function (e) { CU.sort = e.target.value; drawCU(); });
    drawCU();
  };
  function mini(c, icon, v, l, sub) { return D.kcell({ c: c, icon: icon, label: l, value: String(v), vs: sub || "", count: false }); }
  function head(title, sub, right) { return '<div class="page-h rise"><div><h1>' + title + "</h1><p>" + sub + "</p></div>" + (right ? '<div class="r">' + right + "</div>" : "") + "</div>"; }
  function drawCU() {
    var all = customers(), labels = { all: "All", paid: "Paid", needs: "With you", starred: "Starred" };
    var sets = { all: all, paid: all.filter(function (c) { return Number(c.last_payment_amount) > 0; }), needs: all.filter(isPaused), starred: all.filter(function (c) { return c.starred === "yes"; }) };
    $("#cutabs").innerHTML = Object.keys(labels).map(function (k) { return '<button type="button" data-cutab="' + k + '" class="' + (CU.tab === k ? "on" : "") + '">' + labels[k] + "</button>"; }).join("");
    var q = CU.q.trim().toLowerCase();
    var list = sets[CU.tab].filter(function (c) { return !q || [c.wa_name, c.phone, c.note].join(" ").toLowerCase().indexOf(q) > -1; }).slice();
    var sorters = {
      recent: function (a, b) { return activityAt(b) - activityAt(a); },
      name: function (a, b) { return String(a.wa_name || "").localeCompare(String(b.wa_name || "")); },
      spent: function (a, b) { return (Number(b.last_payment_amount) || 0) - (Number(a.last_payment_amount) || 0); },
      msgs: function (a, b) { return (Number(b.message_count) || 0) - (Number(a.message_count) || 0); }
    };
    list.sort(sorters[CU.sort]);
    $("#cubody").innerHTML = list.length ? list.map(function (c) {
      var st = D.statusOf(c), name = c.wa_name || D.phoneFmt(c.phone), paid = Number(c.last_payment_amount) || 0;
      return '<tr data-phone="' + esc(c.phone) + '"><td class="c-who"><div class="who">' + D.avatar(name, c.phone) + "<div><b>" + esc(name) + "</b><small>" + (isTg(c) ? "Telegram" : isIg(c) ? "Instagram" : isFb(c) ? "Messenger" : isWeb(c) ? "Website chat" : esc(D.phoneFmt(c.phone))) + " \u00B7 since " +
        new Date(c.first_contact || c.last_contact).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) + "</small></div></div></td>" +
        '<td class="c-stat"><span class="tag ' + st.cls + '">' + ic(st.icon) + st.t + "</span></td>" +
        '<td class="c-prev"><span class="num">' + (c.message_count || 0) + '</span><small class="when">last ' + D.ago(c.last_contact) + "</small></td>" +
        '<td class="c-money"><span class="money num">' + (paid ? D.money(paid) : '<span class="faint" style="font-weight:500">\u2014</span>') + "</span>" + (c.last_payment_at ? '<small class="when">' + D.ago(c.last_payment_at) + "</small>" : "") + "</td>" +
        '<td class="c-note' + (c.note ? "" : " none") + '"><div class="prev">' + (c.note ? esc(c.note) : '<span class="faint">\u2014</span>') + "</div></td>" +
        '<td class="c-act"><div class="acts"><button type="button" title="Open chat" data-open>' + ic("chat") + '</button><button type="button" title="Star" data-star class="' + (c.starred === "yes" ? "on" : "") + '">' + ic("star") + "</button></div></td></tr>";
    }).join("") : '<tr><td colspan="6"><div class="empty"><div class="ic">' + ic("users") + "</div><h4>No customers found</h4><p>Try a different search or filter.</p></div></td></tr>";
  }

  // ================================================================ PRODUCTS
  var PR = { q: "", cat: "all", sort: "best", view: "grid" };
  try { PR.view = localStorage.getItem("stafly-pview") || "grid"; } catch (e) {}
  function products() {
    var c = S.cat || {}, p = c.products || {};
    return Object.keys(p).map(function (k) { var x = p[k]; return { key: k, name: x.name, price: Number(x.price) || 0, img: x.imageUrl, own: !!x.hasOwnPhoto, desc: x.description || "", cat: x.category || "", gal: x.gallery || [], out: !!x.soldOut, sold: (c.sales || {})[k] || 0, rev: (c.revenue || {})[k] || 0 }; });
  }
  PG.products = function (el) {
    if (!S.cat) { el.innerHTML = '<div class="card" style="height:400px;padding:26px"><div class="sk" style="height:100%"></div></div>'; D.api("/api/catalog").then(function (c) { S.cat = c; PG.products(el); }); return; }
    var list = products(), missing = list.filter(function (p) { return !p.own; }).length;
    var sold = list.reduce(function (s, p) { return s + p.sold; }, 0), rev = list.reduce(function (s, p) { return s + p.rev; }, 0);
    var top = list.slice().sort(function (a, b) { return b.sold - a.sold; })[0];
    el.innerHTML =
      head("Products", "Everything " + AI() + " can sell, with the exact prices she quotes.", '<button type="button" class="btn btn-ghost otip-open" data-tipo title="Update your shop from WhatsApp" aria-label="Update your shop from WhatsApp">' + ic("whatsapp") + '<span>By WhatsApp</span></button><button class="btn btn-primary" data-newp>' + ic("plus") + "Add product</button>") +
      '<section class="card kstrip rise" style="--i:1">' + mini("c-purple", "package", list.length, "Products", "in your catalogue") + mini("c-green", "bag", sold.toLocaleString(), "Units sold", "all time") +
        mini("c-blue", "naira", D.moneyShort(rev), "Product revenue", "all time") + mini(missing ? "c-amber" : "c-green", "image", missing, missing ? "Need a photo" : "Photos", missing ? "customers ask to see items" : "every product has one") + "</section>" +
      '<div class="card rise" style="--i:2"><div class="toolbar"><label class="search">' + ic("search") + '<input id="prq" type="search" placeholder="Search products" value="' + esc(PR.q) + '"></label>' +
        '<div class="pr-r" style="margin-left:auto;display:flex;gap:10px;align-items:center"><select class="sel" id="prsort" aria-label="Sort"><option value="best">Best selling</option><option value="new">Name A\u2013Z</option><option value="hi">Price: high to low</option><option value="lo">Price: low to high</option></select>' +
        '<div class="viewtog"><button type="button" data-view="grid" class="' + (PR.view === "grid" ? "on" : "") + '" aria-label="Grid">' + ic("grid") + '</button><button type="button" data-view="list" class="' + (PR.view === "list" ? "on" : "") + '" aria-label="List">' + ic("menu") + "</button></div>" +
        "</div></div><div class=\"chips tb-sep\" id=\"prcats\" style=\"padding:12px 16px 14px\"></div></div>" +
      ownerTip() +
      '<div id="prbody"></div>';
    $("#prsort").value = PR.sort;
    // R55: hiding the tip isn't forever. The "By WhatsApp" button at the top brings it back.
    function wireTip() {
      var tx = $("[data-tipx]"); if (tx) tx.onclick = function () {
        try { localStorage.setItem("stafly_tip_ownerchat", "1"); } catch (e) {}
        var t = $("#ownertip"); if (t) t.remove();
        D.toast("Hidden. Tap \u201CBy WhatsApp\u201D at the top to see it again.");
      };
    }
    wireTip();
    $("[data-tipo]").onclick = function () {
      var t = $("#ownertip");
      if (t) { t.scrollIntoView({ behavior: "smooth", block: "center" }); t.classList.remove("otip-pulse"); void t.offsetWidth; t.classList.add("otip-pulse"); return; }
      try { localStorage.removeItem("stafly_tip_ownerchat"); } catch (e) {}
      $("#prbody").insertAdjacentHTML("beforebegin", ownerTip());
      wireTip();
      var n = $("#ownertip"); if (n) { n.classList.remove("rise"); n.classList.add("otip-pulse"); n.scrollIntoView({ behavior: "smooth", block: "center" }); }
    };
    $("#prq").addEventListener("input", function (e) { PR.q = e.target.value; drawPR(); });
    $("#prsort").addEventListener("change", function (e) { PR.sort = e.target.value; drawPR(); });
    drawPR();
    if (D.param() === "new") setTimeout(function () { productForm(null); }, 200);
  };
  // R54: run the shop from WhatsApp, explained once where it matters.
  function tipWho() {
    var con = (S.home && S.home.connection) || {}, num = String(con.alertsTo || D.B.alertsTo || "").replace(/\D/g, "");
    if (!num) return 'First add your alerts number in <a href="#settings/whatsapp">Settings</a>, then text ' + esc(AI()) + " from it.";
    return "Text your shop\u2019s WhatsApp number from your alerts number (\u2026" + esc(num.slice(-4)) + "). Send <em>help</em> to see everything.";
  }
  function ownerTip() {
    try { if (localStorage.getItem("stafly_tip_ownerchat")) return ""; } catch (e) {}
    var ex = esc((products()[0] && products()[0].name) || "Ankara gown");
    var tile = function (icon, label, msg) { return '<div class="otip-t"><span class="otip-l">' + ic(icon) + label + '</span><p>' + msg + "</p></div>"; };
    return '<div class="card otip rise" id="ownertip" style="--i:2">' +
      '<div class="otip-h"><span class="otip-ic"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg></span>' +
        '<div class="otip-tx"><b>Update your shop from WhatsApp</b><small>' + tipWho() + "</small></div>" +
        '<button type="button" class="icon-btn" data-tipx aria-label="Hide tip" title="Hide">' + ic("x") + "</button></div>" +
      '<div class="otip-g">' +
        tile("ban", "Sold out", "“" + ex + " is sold out”") +
        tile("naira", "New price", "“Change " + ex + " to 20k”") +
        tile("camera", "New product", "Photo with “add Ankara gown 25k”") +
      "</div></div>";
  }
  function drawPR() {
    var all = products(), cats = {};
    all.forEach(function (p) { if (p.cat) cats[p.cat] = (cats[p.cat] || 0) + 1; });
    $("#prcats").innerHTML = '<button class="chip' + (PR.cat === "all" ? " on" : "") + '" data-cat="all">All <small>' + all.length + "</small></button>" +
      Object.keys(cats).sort().map(function (c) { return '<button class="chip' + (PR.cat === c ? " on" : "") + '" data-cat="' + esc(c) + '">' + esc(c) + " <small>" + cats[c] + "</small></button>"; }).join("");
    var q = PR.q.trim().toLowerCase();
    var list = all.filter(function (p) { return (PR.cat === "all" || p.cat === PR.cat) && (!q || (p.name + " " + p.cat + " " + p.desc).toLowerCase().indexOf(q) > -1); });
    var so = { best: function (a, b) { return b.sold - a.sold; }, new: function (a, b) { return a.name.localeCompare(b.name); }, hi: function (a, b) { return b.price - a.price; }, lo: function (a, b) { return a.price - b.price; } };
    list.sort(so[PR.sort]);
    var box = $("#prbody");
    if (!list.length) { box.innerHTML = '<div class="card empty"><div class="ic">' + ic(q ? "search" : "package") + "</div><h4>" + (q ? "No products match" : "No products yet") + "</h4><p>" + (q ? "Try a different word." : "Add what you sell so " + AI() + " can quote it correctly.") + "</p>" + (q ? "" : '<button class="btn btn-primary" data-newp style="margin-top:14px">' + ic("plus") + "Add your first product</button>") + "</div>"; return; }
    if (PR.view === "grid") {
      box.innerHTML = '<div class="pgrid">' + list.map(function (p, i) {
        return '<div class="card pcard rise' + (p.out ? " is-out" : "") + '" style="--i:' + Math.min(i, 8) + '" data-key="' + esc(p.key) + '"><div class="pimg">' +
          (p.own ? '<img loading="lazy" src="' + esc(p.img) + '" alt="">' : '<div class="noimg"><div>' + ic("image") + "No photo yet</div></div>") +
          (p.cat ? '<span class="tl">' + esc(p.cat) + "</span>" : "") + (p.out ? '<span class="tr out">Sold out</span>' : p.sold ? '<span class="tr">' + p.sold + " sold</span>" : "") + "</div>" +
          '<div class="pbody"><b>' + esc(p.name) + '</b><div class="pprice num">' + D.money(p.price) + "</div>" +
          '<div class="pmeta">' + (p.own ? "<span>" + (p.rev ? D.moneyShort(p.rev) + " earned" : "No sales yet") + "</span>" : '<span class="pwarn">' + ic("alert") + "Add a photo</span>") + "</div></div>" +
          '<div class="pacts"><button class="btn btn-ghost" data-edit>' + ic("edit") + '<span>Edit</span></button><button class="icon-btn" data-del aria-label="Delete" title="Delete">' + ic("trash") + "</button></div></div>";
      }).join("") + "</div>";
    } else {
      box.innerHTML = '<div class="card rise"><div class="tbl-wrap" style="margin-top:0"><table class="tbl tbl-pr"><colgroup><col style="width:36%"><col style="width:16%"><col style="width:14%"><col style="width:12%"><col style="width:14%"><col style="width:110px"></colgroup>' +
        "<thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Sold</th><th>Revenue</th><th></th></tr></thead><tbody>" + list.map(function (p) {
          return '<tr data-key="' + esc(p.key) + '"><td class="c-who"><div class="who"><span class="thumb">' + (p.own ? '<img src="' + esc(p.img) + '" alt="">' : ic("image")) + "</span><div><b>" + esc(p.name) + "</b>" + (p.out ? '<small class="pout">Sold out</small>' : "") + (p.own ? "" : '<small class="pwarn">' + ic("alert") + "Needs a photo</small>") + "</div></div></td>" +
            '<td class="c-stat">' + (p.cat ? '<span class="tag gray">' + esc(p.cat) + "</span>" : '<span class="faint">\u2014</span>') + '</td><td class="c-money"><span class="money num">' + D.money(p.price) + "</span></td>" +
            '<td class="c-prev num">' + p.sold + '</td><td class="c-note num">' + (p.rev ? D.money(p.rev) : "\u2014") + '</td><td class="c-act"><div class="acts"><button type="button" data-edit title="Edit">' + ic("edit") + '</button><button type="button" data-del title="Delete">' + ic("trash") + '</button></div></td></tr>';
        }).join("") + "</tbody></table></div></div>";
    }
  }
  function slug(s) { return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 40) || "product"; }
  function productForm(p) {
    var cats = {}; products().forEach(function (x) { if (x.cat) cats[x.cat] = 1; });
    var body =
      '<label class="drop" id="drop">' + (p && p.own ? '<img src="' + esc(p.img) + '" alt=""><button type="button" class="rm" data-rmimg>Remove</button>' : "") +
        '<div><div class="ic">' + ic("image") + "</div><b>Add a product photo</b><small>Click or drop an image \u00B7 JPG or PNG, up to 1.5MB</small></div>" +
        '<input type="file" id="pfile" accept="image/*" hidden></label>' +
      // More photos: two small slots for other angles or colours (shown to buyers on Stafly Search)
      '<div class="pgal-f"><div class="pgal">' + [1, 2].map(function (i) {
        var u = p && p.gal && p.gal[i - 1];
        return '<label class="pgal-s' + (u ? " on" : "") + '" data-slot="' + i + '">' + (u ? '<img src="' + esc(u) + '" alt="">' : "") +
          '<span class="pl">' + ic("plus") + '</span><button type="button" class="pgal-x" data-rmslot="' + i + '" aria-label="Remove photo">\u00D7</button>' +
          '<input type="file" accept="image/*" hidden data-gfile="' + i + '"></label>';
      }).join("") + '<div class="pgal-t"><b>More photos</b><small>Up to 2 more: other angles or colours. Buyers tap through them.</small></div></div></div>' +
      '<div class="field"><span>Product name</span><input class="input" id="pname" maxlength="80" placeholder="e.g. Ankara maxi dress" value="' + esc(p ? p.name : "") + '"></div>' +
      '<div class="form-grid"><div class="field"><span>Price</span><div class="affix"><b>' + D.curSym() + '</b><input class="input num" id="pprice" inputmode="numeric" placeholder="22,000" value="' + (p ? p.price.toLocaleString("en-NG") : "") + '"></div></div>' +
        '<div class="field"><span>Category</span><input class="input" id="pcat" list="pcats" maxlength="60" placeholder="e.g. Dresses" value="' + esc(p ? p.cat : "") + '"><datalist id="pcats">' + Object.keys(cats).map(function (c) { return '<option value="' + esc(c) + '">'; }).join("") + "</datalist></div></div>" +
      (p ? '<label class="pr-stock"><span><b>In stock</b><small>' + (p.out ? "Marked sold out. " + AI() + " tells buyers and offers something similar." : AI() + " is selling this. Turn off when it runs out.") + '</small></span><span class="switch' + (p.out ? "" : " on") + '" id="pstock" role="switch" tabindex="0" aria-checked="' + !p.out + '"><i></i></span></label>' : "") +
      '<div class="field"><span>Description</span><textarea class="textarea" id="pdesc" maxlength="600" placeholder="Materials, sizes, colours: anything a customer might ask. ' + AI() + ' quotes this exactly.">' + esc(p ? p.desc : "") + '</textarea><div class="count" id="pcount">' + (p ? p.desc.length : 0) + " / 600</div></div>";
    var pn = panel(p ? "Edit product" : "New product", p ? "Changes go live for " + AI() + " straight away." : "" + AI() + " will quote it exactly as you write it.", body,
      '<button class="btn btn-ghost" data-x2>Cancel</button><button class="btn btn-primary" data-save>' + ic("plus") + (p ? "Save changes" : "Add product") + "</button>");
    var file = null, removed = false, drop = pn.querySelector("#drop"), inp = pn.querySelector("#pfile");
    var gfile = {}, gdrop = {};
    $$("[data-gfile]", pn).forEach(function (gi) {
      gi.addEventListener("change", function () {
        var f = gi.files[0], i = gi.getAttribute("data-gfile"), sl = gi.closest(".pgal-s"); if (!f) return;
        if (f.size > 1.5 * 1024 * 1024) { D.toast("That photo is over 1.5MB. Please use a smaller one."); gi.value = ""; return; }
        gfile[i] = f; delete gdrop[i];
        $$("img", sl).forEach(function (x) { x.remove(); });
        sl.insertAdjacentHTML("afterbegin", '<img src="' + URL.createObjectURL(f) + '" alt="">'); sl.classList.add("on");
      });
    });
    $$("[data-rmslot]", pn).forEach(function (b) {
      b.addEventListener("click", function (e) {
        e.preventDefault(); e.stopPropagation();
        var i = b.getAttribute("data-rmslot"), sl = b.closest(".pgal-s");
        if (!gfile[i]) gdrop[i] = 1; delete gfile[i];
        sl.querySelector("[data-gfile]").value = ""; $$("img", sl).forEach(function (x) { x.remove(); }); sl.classList.remove("on");
      });
    });
    function preview(f) {
      if (f.size > 1.5 * 1024 * 1024) { D.toast("That photo is over 1.5MB. Please use a smaller one."); return; }
      file = f; removed = false; var url = URL.createObjectURL(f);
      $$("img,.rm", drop).forEach(function (x) { x.remove(); });
      drop.insertAdjacentHTML("afterbegin", '<img src="' + url + '" alt=""><button type="button" class="rm" data-rmimg>Remove</button>');
    }
    inp.addEventListener("change", function () { if (inp.files[0]) preview(inp.files[0]); });
    drop.addEventListener("dragover", function (e) { e.preventDefault(); drop.classList.add("over"); });
    drop.addEventListener("dragleave", function () { drop.classList.remove("over"); });
    drop.addEventListener("drop", function (e) { e.preventDefault(); drop.classList.remove("over"); if (e.dataTransfer.files[0]) preview(e.dataTransfer.files[0]); });
    drop.addEventListener("click", function (e) { if (e.target.closest("[data-rmimg]")) { e.preventDefault(); file = null; removed = true; inp.value = ""; $$("img,.rm", drop).forEach(function (x) { x.remove(); }); } });
    var price = pn.querySelector("#pprice");
    price.addEventListener("input", function () { var v = price.value.replace(/[^0-9]/g, ""); price.value = v ? Number(v).toLocaleString("en-NG") : ""; });
    var desc = pn.querySelector("#pdesc"); desc.addEventListener("input", function () { pn.querySelector("#pcount").textContent = desc.value.length + " / 600"; });
    pn.querySelector("[data-x2]").onclick = pn.close;
    // R54: stock switch saves on its own, straight away.
    var stock = pn.querySelector("#pstock");
    if (stock) stock.onclick = stock.onkeydown = function (e) {
      if (e.type === "keydown" && e.key !== " " && e.key !== "Enter") return;
      e.preventDefault();
      var on = !stock.classList.contains("on");
      stock.classList.toggle("on", on); stock.setAttribute("aria-checked", on);
      D.post("/api/catalog/sold-out", { key: p.key, soldOut: !on }).then(function () { return D.api("/api/catalog"); }).then(function (c) {
        S.cat = c; drawPR(); p.out = !on;
        var sm = stock.parentNode.querySelector("small"); if (sm) sm.textContent = on ? AI() + " is selling this. Turn off when it runs out." : "Marked sold out. " + AI() + " tells buyers and offers something similar.";
        D.toast(on ? p.name + " is back in stock" : p.name + " marked sold out");
      }).catch(function () { stock.classList.toggle("on", !on); stock.setAttribute("aria-checked", !on); D.toast("Couldn\u2019t update stock. Try again."); });
    };
    setTimeout(function () { if (!p) pn.querySelector("#pname").focus(); }, 350);
    pn.querySelector("[data-save]").onclick = function () {
      var btn = this, name = pn.querySelector("#pname").value.trim(), pr = Number(price.value.replace(/[^0-9]/g, ""));
      if (!name) { D.toast("Give the product a name"); pn.querySelector("#pname").focus(); return; }
      if (!pr) { D.toast("Add a price"); price.focus(); return; }
      var key = p ? p.key : slug(name), existing = (S.cat && S.cat.products) || {};
      if (!p) { var k0 = key, n = 2; while (existing[key]) key = k0 + "_" + n++; }
      var fd = new FormData();
      fd.append("key", key); fd.append("name", name); fd.append("price", String(pr));
      fd.append("category", pn.querySelector("#pcat").value.trim()); fd.append("description", desc.value.trim());
      if (file) fd.append("photo", file); if (removed && !file) fd.append("removeImage", "1");
      busy(btn, true);
      var post = function (f) { return fetch("/api/catalog/product?" + D.QS, { method: "POST", body: f, credentials: "same-origin" }).then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || "Could not save"); return j; }); }); };
      // the extra photos go up one at a time after the product itself, each with the full details so nothing gets blanked
      var extra = function (slot, f, rm) {
        var e = new FormData();
        e.append("key", key); e.append("name", name); e.append("price", String(pr));
        e.append("category", pn.querySelector("#pcat").value.trim()); e.append("description", desc.value.trim());
        if (f) { e.append("photoSlot", String(slot)); e.append("photo", f); } else e.append("removeSlot", String(rm));
        return post(e);
      };
      post(fd)
        .then(function () { // removals first (highest slot first so the numbers don't shift), then new photos
          var q = Promise.resolve();
          ["2", "1"].forEach(function (i) { if (gdrop[i]) q = q.then(function () { return extra(0, null, i); }); });
          ["1", "2"].forEach(function (i) { if (gfile[i]) q = q.then(function () { return extra(i, gfile[i]); }); });
          return q;
        })
        .then(function () { return D.api("/api/catalog"); }).then(function (c) {
          S.cat = c; pn.close(); D.toast(p ? "Saved. " + AI() + " is using the new details." : "Added. " + AI() + " can sell it now."); drawPR(); D.reload();
        }).catch(function (e) { busy(btn, false); D.toast(errMsg(e, "Couldn\u2019t save the product")); });
    };
  }
  function deleteProduct(key) {
    var p = products().find(function (x) { return x.key === key; }); if (!p) return;
    confirmDlg("Delete " + p.name + "?", "" + AI() + " will stop offering it to customers. This can\u2019t be undone.", "Delete product").then(function (ok) {
      if (!ok) return;
      sendJSON("DELETE", "/api/catalog/product/" + encodeURIComponent(key)).then(function () { return D.api("/api/catalog"); })
        .then(function (c) { S.cat = c; drawPR(); D.reload(); D.toast("Product deleted"); }).catch(function () { D.toast("Couldn\u2019t delete. Try again."); });
    });
  }

  // ================================================================ DELIVERY
  PG.delivery = function (el) {
    var abroad = !!D.B.abroad; // R107_CURRENCY: shops outside Nigeria get one delivery fee, no states or Nigerian couriers
    if (!abroad) setTimeout(function () { if (D.route() === "delivery" && window.StaflyReceipts && window.StaflyReceipts.courierBind) window.StaflyReceipts.courierBind($("#sbcard")); }, 0); // R100
    if (!S.cat) { el.innerHTML = '<div class="card" style="height:300px;padding:26px"><div class="sk" style="height:100%"></div></div>'; D.api("/api/catalog").then(function (c) { S.cat = c; PG.delivery(el); }); return; }
    var c = S.cat, st = c.deliveryStates || {}, names = {};
    (c.nigeriaStates || []).forEach(function (s) { names[s.slug] = s.name; });
    var keys = Object.keys(st).sort(function (a, b) { return st[a] - st[b]; });
    var avail = (c.nigeriaStates || []).filter(function (s) { return st[s.slug] == null; });
    el.innerHTML = head("Delivery fees", "What " + AI() + " adds to an order, based on where your customer is.") +
      '<div id="sbcard"></div>' +
      '<div class="an-grid' + (abroad ? " one" : "") + '"><div class="card rise" style="--i:1' + (abroad ? ";display:none" : "") + '"><div class="card-h"><div><h3>Delivery fees by state</h3><p>' + AI() + ' adds the right fee when a customer tells her where they are.</p></div></div>' +
        '<div class="toolbar" style="padding-bottom:6px"><select class="sel" id="dstate" style="flex:1;min-width:160px"><option value="">Add a state\u2026</option>' + avail.map(function (s) { return '<option value="' + esc(s.slug) + '">' + esc(s.name) + "</option>"; }).join("") + "</select>" +
        '<div class="affix" style="width:150px"><b>' + D.curSym() + '</b><input class="input num" id="dfee" inputmode="numeric" placeholder="Fee"></div><button class="btn btn-primary" data-dadd>' + ic("plus") + "Add</button></div>" +
        '<div class="tbl-wrap" style="margin-top:8px"><table class="tbl tbl-keep tbl-dl" style="min-width:0"><colgroup><col><col style="width:180px"><col style="width:70px"></colgroup><thead><tr><th>State</th><th>Fee</th><th></th></tr></thead><tbody>' +
        (keys.length ? keys.map(function (k) {
          return '<tr data-slug="' + esc(k) + '" style="cursor:default"><td class="c-who"><div class="who"><span class="qs-ic c-purple" style="width:36px;height:36px">' + ic("pin") + "</span><b>" + esc(names[k] || k) + "</b></div></td>" +
            '<td><div class="affix"><b>' + D.curSym() + '</b><input class="input num dfee-e" style="height:38px" inputmode="numeric" value="' + Number(st[k]).toLocaleString("en-NG") + '"></div></td>' +
            '<td class="c-act"><div class="acts"><button type="button" data-ddel title="Remove">' + ic("trash") + '</button></div></td></tr>';
        }).join("") : '<tr><td colspan="3"><div class="empty"><p>No states yet. Add the places you deliver to most.</p></div></td></tr>') +
        "</tbody></table></div></div>" +
      '<div class="stack"><div class="card rise" style="--i:1"><div class="card-h"><div><h3>' + (abroad ? "Delivery fee" : "Everywhere else") + "</h3><p>" + (abroad ? "Added to every order that needs delivery. Leave it empty and " + AI() + " will ask you first." : "Used for any state not on your list. Leave it empty and " + AI() + " will ask you first.") + '</p></div></div>' +
        '<div class="ddef-row"><div class="affix" style="flex:1"><b>' + D.curSym() + '</b><input class="input num" id="ddef" inputmode="numeric" placeholder="No fallback fee" value="' + (c.deliveryDefaultFee != null ? Number(c.deliveryDefaultFee).toLocaleString("en-NG") : "") + '"></div><button class="btn btn-primary" data-ddef>Save</button></div></div>' +
        '<div class="card rise" style="--i:2"><div class="card-h"><div><h3>How ' + AI() + ' uses this</h3></div></div><div class="qs">' +
          (abroad ? qsRow("c-green", "truck", "Customer wants delivery", "" + AI() + " adds your delivery fee to the total") :
          qsRow("c-green", "chat", "Customer says \u201CI\u2019m in Ibadan\u201D", "" + AI() + " adds the Oyo fee to the total") +
          qsRow("c-amber", "truck", "A state you haven\u2019t listed", "She uses the \u201Ceverywhere else\u201D fee")) +
          qsRow("c-blue", "hand", "No fee set at all", "She checks with you before quoting") +
        "</div></div></div></div>";
    function num(v) { return Number(String(v).replace(/[^0-9]/g, "")); }
    $$("#page .input.num").forEach(function (i) { i.addEventListener("input", function () { var v = i.value.replace(/[^0-9]/g, ""); i.value = v ? Number(v).toLocaleString(D.cur().loc) : ""; }); });
    function refresh(msg) { return D.api("/api/catalog").then(function (cc) { S.cat = cc; PG.delivery(el); D.toast(msg); }); }
    $("[data-dadd]").onclick = function () {
      var s = $("#dstate").value, f = $("#dfee").value; if (!s) { D.toast("Pick a state"); return; } if (f === "") { D.toast("Add a fee (0 for free delivery)"); return; }
      busy(this, true); var b = this;
      D.post("/api/catalog/delivery-states", { slug: s, fee: num(f) }).then(function () { return refresh("Added " + names[s]); }).catch(function (e) { busy(b, false); D.toast(errMsg(e, "Couldn\u2019t add that state")); });
    };
    $$(".dfee-e").forEach(function (i) {
      i.addEventListener("change", function () { var s = i.closest("tr").dataset.slug; D.post("/api/catalog/delivery-states", { slug: s, fee: num(i.value) }).then(function () { S.cat.deliveryStates[s] = num(i.value); D.toast("Saved " + names[s] + " fee"); }).catch(function () { D.toast("Couldn\u2019t save"); }); });
    });
    $$("[data-ddel]").forEach(function (b) {
      b.onclick = function () { var s = b.closest("tr").dataset.slug; sendJSON("DELETE", "/api/catalog/delivery-states/" + encodeURIComponent(s)).then(function () { return refresh("Removed " + names[s]); }).catch(function () { D.toast("Couldn\u2019t remove"); }); };
    });
    $("[data-ddef]").onclick = function () { var v = $("#ddef").value, b = this; busy(b, true); D.post("/api/catalog/delivery-default-fee", { fee: v === "" ? "" : num(v) }).then(function () { return refresh("Fallback fee saved"); }).catch(function () { busy(b, false); D.toast("Couldn\u2019t save"); }); };
  };
  function qsRow(c, icon, t, s) { return '<div class="qs-row ' + c + '"><span class="qs-ic">' + ic(icon) + "</span><span><b>" + t + "</b><small>" + s + "</small></span></div>"; }

  // ================================================================ ANALYTICS
  // R124_RANGES (Peter, 27 Oct): 7 to 365 days or a custom range, a chart
  // that groups into weeks or months when the range is long, and a dashed
  // line for the previous period of the same length.
  var AN = { span: 30, from: "", to: "", cmp: false };
  function anKey() { return AN.from && AN.to ? AN.from + ".." + AN.to : String(AN.span); }
  function anQuery() { return AN.from && AN.to ? "from=" + AN.from + "&to=" + AN.to : "days=" + AN.span; }
  function anLabel() {
    if (AN.from && AN.to) { var f = new Date(AN.from + "T12:00:00"), t = new Date(AN.to + "T12:00:00"); return f.toLocaleDateString("en-GB", { day: "numeric", month: "short" }) + " to " + t.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }); }
    return AN.span === 365 ? "last 12 months" : AN.span === 180 ? "last 6 months" : "last " + AN.span + " days";
  }
  function anPrevLabel() { return AN.from && AN.to ? "vs the period before" : AN.span === 365 ? "vs prior 12 months" : AN.span === 180 ? "vs prior 6 months" : "vs prior " + AN.span + " days"; }
  // Group daily points into weeks (over 60 days) or months (over 200) so
  // the chart stays readable; the axis label and the tooltip name the bucket.
  function bucket(tr) {
    var n = tr.length; if (n <= 60) return tr;
    var byMonth = n > 200, out = [], map = {};
    tr.forEach(function (d) {
      var dt = new Date(d.date + "T12:00:00"), k;
      if (byMonth) k = d.date.slice(0, 7);
      else { var m = new Date(dt); m.setDate(dt.getDate() - ((dt.getDay() + 6) % 7)); k = m.toISOString().slice(0, 10); }
      if (!map[k]) { var b = { date: k.length === 7 ? k + "-01" : k, revenue: 0, orders: 0 }; var bd = new Date(b.date + "T12:00:00");
        b.label = byMonth ? bd.toLocaleDateString("en-GB", { month: "short" }) + (bd.getMonth() === 0 ? " " + String(bd.getFullYear()).slice(2) : "") : bd.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
        b.title = byMonth ? bd.toLocaleDateString("en-GB", { month: "long", year: "numeric" }) : "Week of " + bd.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
        map[k] = b; out.push(b); }
      map[k].revenue += d.revenue || 0; map[k].orders += d.orders || 0;
    });
    return out;
  }
  PG.analytics = function (el) {
    var a = S.an[anKey()];
    // R127_QUIET: switching the range keeps the page in place. While the
    // new range loads the page dims a little; when it arrives, the numbers
    // and charts swap in with a short fade and no entrance animation, so
    // nothing jumps or rebuilds in front of you.
    var again = !!el.querySelector(".an-grid");
    if (!a) {
      if (!again) el.innerHTML = '<div class="card" style="height:420px;padding:26px"><div class="sk" style="height:100%"></div></div>';
      else el.classList.add("an-loading");
      D.api("/api/analytics?" + anQuery()).then(function (d) { S.an[anKey()] = d; if (D.route() === "analytics") PG.analytics(el); }).catch(function () { el.classList.remove("an-loading"); });
      return;
    }
    el.classList.remove("an-loading");
    if (again) { document.body.classList.add("an-quiet"); el.classList.remove("an-swap"); void el.offsetWidth; el.classList.add("an-swap"); }
    var tr = a.trend || [], rev = 0, ord = 0; tr.forEach(function (d) { rev += d.revenue || 0; ord += d.orders || 0; });
    var pv = a.previous || {}, avg = ord ? rev / ord : 0, pavg = pv.orders ? pv.revenue / pv.orders : 0, cu = a.customers || {}, cv = a.conversion || {};
    var brand = D.brandColor(), G = D.cssVar("--green") || "#16A34A", AM = D.cssVar("--amber") || "#D97706", BL = D.cssVar("--blue") || "#2F6FEB";
    var btr = bucket(tr), bpv = pv.trend && pv.trend.length === tr.length ? bucket(pv.trend) : null;
    // Sparklines follow the chart's grouping so a year does not read as noise.
    var aov = btr.map(function (d) { return d.orders ? d.revenue / d.orders : 0; });
    var sps = [D.sparkline(btr.map(function (d) { return d.revenue; }), brand), D.sparkline(btr.map(function (d) { return d.orders; }), G), D.sparkline(aov, AM), '<div class="track" style="margin-top:auto;--c:var(--blue)"><i style="width:' + Math.max(cv.conversionPct || 0, 2) + '%"></i></div>'];
    function k(c, icon, label, v, d, vs, i) { return D.kcell({ c: c, icon: icon, label: label, value: String(v), delta: d, vs: vs, count: false, foot: sps[i] }); }
    var dd = function (a1, b1) { return pv.hasData ? D.delta(D.pct(a1, b1)) : ""; };
    var vsTxt = pv.hasData ? anPrevLabel() : anLabel();
    var cmpVals = AN.cmp && bpv ? bpv.map(function (d) { return d.revenue || 0; }) : null;
    var custom = !!(AN.from && AN.to), today = new Date().toISOString().slice(0, 10);
    var prevRange = pv.from && pv.to ? new Date(pv.from + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" }) + " to " + new Date(pv.to + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "";
    var RANGES = [[7, "Last 7 days"], [14, "Last 14 days"], [30, "Last 30 days"], [90, "Last 90 days"], [365, "Last 12 months"]];
    var showing = custom ? new Date(AN.from + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" }) + " to " + new Date(AN.to + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : (RANGES.filter(function (o) { return o[0] === AN.span; })[0] || RANGES[2])[1];
    // Peter (27 Oct): the dashboard's own stroke icons, no coloured tiles.
    function tile(c, icon, label, v, d, vs) { return '<div class="card ak"><div class="ak-t"><span class="ak-ic">' + D.ic(icon) + '</span><span class="ak-d">' + (d || "") + (vs ? "<span>" + vs + "</span>" : "") + '</span></div><div class="ak-v num">' + v + '</div><div class="ak-l">' + label + "</div></div>"; }
    el.innerHTML =
      // R128_SURFACE (trimmed at Peter's word): the header keeps today's date and a "Showing" picker; the band and the fine chart were reverted.
      '<div class="page-h rise"><div><div class="eyebrow">Insights</div><h1>How your shop is doing</h1><p>Everything ' + AI() + ' sold and every chat she handled, ' + anLabel() + '.</p></div>' +
        '<div class="r an-range"><span class="an-date">' + new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) + "</span>" +
        '<div class="an-pick"><button type="button" data-anpick><span>Showing:</span> <b>' + showing + "</b>" + D.ic("chevDown") + '</button><div class="an-menu" data-anmenu>' +
          RANGES.map(function (o) { return '<button type="button" data-anspan="' + o[0] + '" class="' + (!custom && AN.span === o[0] ? "on" : "") + '">' + o[1] + "</button>"; }).join("") +
          '<hr><button type="button" data-ancustom class="' + (custom ? "on" : "") + '">Custom dates\u2026</button></div></div>' +
        (custom ? '<form class="an-custom" data-anform><input type="date" name="from" value="' + AN.from + '" max="' + today + '"><span>to</span><input type="date" name="to" value="' + AN.to + '" max="' + today + '"><button type="submit" class="btn btn-soft btn-sm">Show</button></form>' : "") +
      "</div></div>" +
      // Desktop keeps the original four tiles; the separate boxes are for phones (Peter, 27 Oct).
      '<section class="card kstrip an-desk rise" style="--i:1">' +
        k("c-purple", "naira", "Revenue", D.moneyShort(rev), dd(rev, pv.revenue), vsTxt, 0) + k("c-green", "bag", "Orders", ord, dd(ord, pv.orders), vsTxt, 1) +
        k("c-amber", "receipt", "Avg. order", D.moneyShort(avg), dd(avg, pavg), "per paid order", 2) + k("c-blue", "trend", "Chat \u2192 order", (cv.conversionPct || 0) + "%", '<span class="delta flat">' + (cv.paidCustomers || 0) + " paid</span>", "of " + (cv.totalCustomers || 0) + " chats", 3) +
      "</section>" +
      '<section class="an-k an-mob rise" style="--i:1">' +
        tile("c-purple", "naira", "Revenue", D.moneyShort(rev), dd(rev, pv.revenue), vsTxt) + tile("c-green", "bag", "Orders", ord, dd(ord, pv.orders), vsTxt) +
        tile("c-amber", "receipt", "Average order", D.moneyShort(avg), dd(avg, pavg), "per paid order") + tile("c-blue", "trend", "Chat \u2192 order", (cv.conversionPct || 0) + "%", "", (cv.paidCustomers || 0) + " paid of " + (cv.totalCustomers || 0) + " chats") +
      "</section>" +
      '<div class="an-grid"><div class="card rise" style="--i:4"><div class="card-h wrap"><div><h3>Revenue trend</h3><p>' + D.money(rev) + " from " + ord + " orders" + (btr.length !== tr.length ? (tr.length > 200 ? ", by month" : ", by week") : "") + '</p></div><div class="r"><div class="legend"><span><i></i>Revenue</span><span><i class="g"></i>Orders</span>' + (cmpVals ? '<span><i class="p"></i>Before</span>' : "") + "</div>" +
        (bpv ? '<label class="an-cmp"><input type="checkbox" data-ancmp' + (AN.cmp ? " checked" : "") + "> Compare with " + (prevRange || "the period before") + "</label>" : "") + '</div></div><div class="linechart" id="lc"></div></div>' +
        '<div class="card rise" style="--i:5"><div class="card-h"><div><h3>New vs returning</h3><p>Who bought from you</p></div></div>' + donut(cu) + "</div></div>" +
      '<div class="an-grid"><div class="card rise" style="--i:6"><div class="card-h"><div><h3>Best sellers</h3><p>By units sold across every paid order</p></div><div class="r"><a class="ghost-btn" href="#products" style="display:inline-flex;align-items:center">All products</a></div></div>' + bestTable(a) + "</div>" +
        '<div class="card rise" style="--i:7"><div class="card-h"><div><h3>Busiest days</h3><p>Orders by day of the week</p></div></div>' + weekBars(a) + "</div></div>" +
      // R126_HOURS: busiest hours and Amara's work
      '<div class="an-grid"><div class="card rise" style="--i:8"><div class="card-h"><div><h3>Busiest hours</h3><p>' + hourSub(a) + "</p></div></div>" + hourBars(a) + "</div>" +
        '<div class="card rise" style="--i:9">' + amaraWork(a) + "</div></div>" +
      // R125_LEAKS: where money leaks
      '<div class="card rise" style="--i:10">' + leaksCard(a) + "</div>" +
      // R80_ADS: which ad made you money
      '<div class="card rise" style="--i:11" id="adscard">' + adsCard() + "</div>";
    D.api("/api/ads").then(function (d) { S.ads = d; var c = $("#adscard"); if (c) c.innerHTML = adsCard(); }).catch(function () {});
    D.areaChart($("#lc"), btr, { compare: cmpVals });
    // R128_SURFACE: the range picker opens a small menu; the choices inside reuse the data-anspan / data-ancustom handlers.
    var pk = $("[data-anpick]", el), mn = $("[data-anmenu]", el);
    if (pk && mn) {
      pk.addEventListener("click", function (e) { e.stopPropagation(); mn.classList.toggle("open"); });
      var off = function (e) { if (!mn.contains(e.target)) mn.classList.remove("open"); };
      document.addEventListener("click", off); D.onLeave(function () { document.removeEventListener("click", off); });
    }
    if (again) {
      // No entrance animation on a swap: drop the animating classes instead
      // of toggling them, so nothing replays when the flag comes off.
      $$(".rise, .fadein, .draw", el).forEach(function (x) { x.classList.remove("rise", "fadein", "draw"); });
      setTimeout(function () { document.body.classList.remove("an-quiet"); }, 200);
    }
    var af = $("[data-anform]"); if (af) af.addEventListener("submit", function (e) { e.preventDefault(); var f = af.from.value, t2 = af.to.value; if (!f || !t2) return; if (f > t2) { var sw = f; f = t2; t2 = sw; } AN.from = f; AN.to = t2; PG.analytics($("#page")); });
    var ac = $("[data-ancmp]"); if (ac) ac.addEventListener("change", function () { AN.cmp = ac.checked; PG.analytics($("#page")); });
    requestAnimationFrame(function () { requestAnimationFrame(function () { $$(".wk i,.hr i").forEach(function (b) { b.style.height = b.dataset.h; }); }); });
  };
  function adsCard() {
    var d = S.ads, list = ((d && d.ads) || []).slice(0, 8);
    var rev = 0, sales = 0, chats = 0; list.forEach(function (x) { rev += x.revenue || 0; sales += x.orders || 0; chats += x.people || 0; });
    var h = '<div class="card-h"><div><h3>Sales from your ads</h3><p>Facebook and Instagram ads that open WhatsApp.<span class="ads-win"> A sale counts if they pay within ' + ((d && d.windowDays) || 28) + " days.</span></p></div></div>";
    if (!d) return h + '<div style="padding:16px 22px 22px"><div class="sk" style="height:60px"></div></div>';
    if (!list.length) return h + '<div class="empty ads-empty"><div class="ic">' + D.ph("trend") + "</div><h4>No ad chats yet</h4><p>When someone taps one of your ads and messages you, the ad shows here with the chats and sales it brought.</p></div>";
    var max = Math.max.apply(null, list.map(function (x) { return x.people || 0; }).concat([1]));
    function nm(x) { return x.headline || (x.body ? String(x.body).split(/\s+/).slice(0, 6).join(" ") + "\u2026" : x.type === "post" ? "Boosted post" : "Ad without a headline"); }
    function src(x) { return (x.platform ? x.platform + (x.type === "post" ? " post" : " ad") : x.type === "post" ? "Boosted post" : "Ad"); }
    var conv0 = chats ? Math.round((sales / chats) * 100) : 0;
    return h +
      '<div class="ads-sum"><div><span>From ads</span><b class="num">' + (rev ? D.moneyShort(rev) : D.money(0)) + "</b><small>" + (list[0] && list[0].revenue ? "top: " + esc(nm(list[0])) : "no sales yet") + "</small></div>" +
        "<div><span>Sales</span><b class=\"num\">" + sales + "</b><small>" + conv0 + "% of chats</small></div>" +
        "<div><span>Chats</span><b class=\"num\">" + chats + "</b><small>from " + list.length + (list.length === 1 ? " ad" : " ads") + "</small></div></div>" +
      '<div class="tbl-wrap"><table class="tbl tbl-keep tbl-bs" style="min-width:0"><colgroup><col style="width:52px"><col><col style="width:30%"><col style="width:16%"></colgroup><thead><tr><th>#</th><th>Ad</th><th>Chats \u2192 sales</th><th style="text-align:right">Revenue</th></tr></thead><tbody>' +
      list.map(function (x, i) {
        var conv = x.people ? Math.round((x.orders / x.people) * 100) : 0;
        return '<tr style="cursor:default"><td><span class="rank' + (i === 0 && x.revenue ? " g" : "") + '">' + (i + 1) + '</span></td><td><b style="font-weight:600">' + esc(nm(x)) + '</b><small class="faint" style="display:block;font-size:12.5px">' + src(x) + " \u00B7 last chat " + D.ago(x.lastAt) + (x.people ? " \u00B7 " + conv + "% bought" : "") + "</small></td>" +
          '<td><div style="display:flex;align-items:center;gap:10px"><div class="track c-purple" style="flex:1"><i style="width:' + Math.round(((x.people || 0) / max) * 100) + '%"></i></div><span class="num" style="white-space:nowrap">' + x.people + " \u2192 " + x.orders + "</span></div></td>" +
          '<td style="text-align:right"><span class="money num">' + (x.revenue ? D.moneyShort(x.revenue) : "\u2014") + "</span></td></tr>";
      }).join("") + "</tbody></table></div>" +
      '<div class="ads-list">' + list.map(function (x, i) {
        return '<div class="ads-row"><span class="rank' + (i === 0 && x.revenue ? " g" : "") + '">' + (i + 1) + '</span><span class="ads-t"><b>' + esc(nm(x)) + "</b><small>" + x.people + (x.people === 1 ? " chat" : " chats") + " \u00B7 " + x.orders + (x.orders === 1 ? " sale" : " sales") + "</small></span><span class=\"money num\">" + (x.revenue ? D.moneyShort(x.revenue) : "\u2014") + "</span></div>";
      }).join("") + "</div>";
  }
  // R126_HOURS: customer messages and paid orders by hour of the day (Lagos).
  function hourLabel(h) { return h === 0 ? "12am" : h < 12 ? h + "am" : h === 12 ? "12pm" : (h - 12) + "pm"; }
  function peakRange(m) {
    // The three busiest consecutive hours.
    var best = 0, at = 0;
    for (var i = 0; i < 24; i++) { var v = (m[i] || 0) + (m[(i + 1) % 24] || 0) + (m[(i + 2) % 24] || 0); if (v > best) { best = v; at = i; } }
    return best ? { from: at, to: (at + 3) % 24, n: best } : null;
  }
  function hourSub(a) {
    var H = a.hours || {}, m = H.messages || [], tot = 0; m.forEach(function (v) { tot += v || 0; });
    if (!H.hasData || !tot) return "Fills in as customers write";
    var pk = peakRange(m), ok = peakRange(H.orders || []);
    return pk ? "Most messages land between " + hourLabel(pk.from) + " and " + hourLabel(pk.to) + " (" + Math.round((pk.n / tot) * 100) + "% of them)" + (ok ? ". Orders peak " + hourLabel(ok.from) + " to " + hourLabel(ok.to) + "." : "") : "By hour of the day";
  }
  function hourBars(a) {
    var H = a.hours || {}, m = H.messages || [], o = H.orders || [], tot = 0; m.forEach(function (v) { tot += v || 0; });
    if (!H.hasData || !tot) return '<div class="empty"><p>Messages are counted by hour from today. Give it a few days.</p></div>';
    var mx = Math.max.apply(null, m.concat([1])), pk = peakRange(m) || { from: -1, to: -1 };
    function inPeak(h) { return pk.from >= 0 && ((h - pk.from + 24) % 24) < 3; }
    return '<div class="hr">' + m.map(function (v, h) {
      return '<div title="' + hourLabel(h) + ": " + (v || 0) + " message" + (v === 1 ? "" : "s") + ", " + (o[h] || 0) + " order" + (o[h] === 1 ? "" : "s") + '"><b><i class="' + (inPeak(h) ? "pk" : "") + '" data-h="' + Math.max(3, ((v || 0) / mx) * 100) + '%"></i></b>' +
        (h % 6 === 0 ? "<span>" + hourLabel(h) + "</span>" : "<span></span>") + "</div>";
    }).join("") + "</div>";
  }
  function amaraWork(a) {
    var A = a.amara || {}, rep = A.replies || 0, night = A.repliesNight || 0, ho = A.handoffs || 0, cu = a.customers || {};
    var alone = rep ? Math.max(0, Math.round(((rep - ho) / rep) * 100)) : 0;
    function pl(n, w) { return n + " " + w + (n === 1 ? "" : "s"); }
    function row(l, v, s2) { return '<div class="aw-row"><span>' + l + '</span><b class="num">' + v + "</b>" + (s2 ? "<small>" + s2 + "</small>" : "") + "</div>"; }
    return '<div class="card-h"><div><h3>' + AI() + "\u2019s work</h3><p>What she did " + anLabel() + "</p></div></div>" +
      '<div class="aw">' +
        (rep ? '<div class="aw-hero"><b class="num">' + rep + '</b><span>replies to customers</span><div class="track" style="--c:var(--brand)"><i style="width:' + alone + '%"></i></div><small>' + alone + "% handled without you</small></div>" : '<div class="aw-hero faint"><span>Her replies will show here as chats come in.</span></div>') +
        row("At night, 9pm to 8am", night, rep ? Math.round((night / rep) * 100) + "% of replies" : "") +
        row("Handed to you", ho, ho ? "needed your answer" : "") +
        row("Reminders sent", A.followups || 0, "to people who went quiet") +
        row("Orders brought back", A.recovered || 0, A.recovered ? D.moneyShort(A.recoveredAmount || 0) : "") +
      "</div>";
  }
  // R125_LEAKS: payment details sent against paid, reminders, what is still
  // unpaid right now, refunds and voids. Plain numbers; no advice.
  function leaksCard(a) {
    var L = a.leaks || {}, lk = L.links || {}, pd = L.paid || {}, fu = L.followups || {}, op = L.open || {}, rf = L.refunds || {}, vd = L.voids || {};
    var sent = lk.n || 0, paid = Math.min(pd.n || 0, sent || pd.n || 0), unpaid = Math.max(0, sent - paid), paidPct = sent ? Math.round((paid / sent) * 100) : 0;
    var lostAmt = Math.max(0, (lk.amount || 0) - (pd.amount || 0));
    function pl(n, w) { return n + " " + w + (n === 1 ? "" : "s"); }
    function bar(c, label, n, amt, w) {
      return '<div class="lk-bar" style="--c:var(--' + c + ')"><div class="lk-bar-h"><span>' + label + '</span><b class="num">' + n + '</b><small class="money num">' + D.moneyShort(amt) + '</small></div><div class="track"><i style="width:' + w + '%"></i></div></div>';
    }
    var funnel = lk.hasData
      ? '<div class="lk-bars">' + bar("brand", "Payment details sent", sent, lk.amount || 0, sent ? 100 : 0) + bar("green", "Paid", paid, pd.amount || 0, paidPct) + bar("amber", "Never paid", unpaid, lostAmt, sent ? 100 - paidPct : 0) + "</div>" +
        '<p class="lk-sub">' + (sent ? paidPct + "% of the people who got payment details went on to pay." : "No payment details were sent " + anLabel() + ".") + "</p>"
      : '<div class="lk-note">Payment details are counted from today, so this fills in as new orders come through.</div>';
    var fuLine = '<div class="lk-fu">' + D.ic("sparkle") + "<span>" + (fu.sent || fu.recovered
      ? AI() + " sent " + pl(fu.sent || 0, "reminder") + (fu.recovered ? " and brought back " + pl(fu.recovered, "order") + " worth <b>" + D.moneyShort(fu.recoveredAmount || 0) + "</b>" : ", none brought an order back yet") + "."
      : AI() + " reminds anyone who goes quiet after getting payment details. Orders she brings back will show here.") + "</span></div>";
    var small = '<div class="lk-minis"><div class="lk-mini"><small>Refunds</small><b class="num">' + (rf.n || 0) + "</b><span class=\"money num\">" + (rf.n ? D.moneyShort(rf.amount || 0) : "none") + "</span></div>" +
      '<div class="lk-mini"><small>Voided receipts</small><b class="num">' + (vd.n || 0) + "</b><span class=\"money num\">" + (vd.n ? D.moneyShort(vd.amount || 0) : "none") + "</span></div></div>";
    var list = op.list || [];
    var openHtml = list.length
      ? '<div class="needs lk-open">' + list.map(function (x) {
          var who = x.name || D.phoneFmt(x.phone);
          return '<a class="nrow" href="#conversations/' + encodeURIComponent(x.phone) + '">' + (x.name ? D.avatar(who, x.phone) : '<span class="av av-anon">' + D.ic("users") + "</span>") + "<span><b>" + esc(who) + (x.createdAt ? ' <em>\u00B7 ' + D.ago(x.createdAt) + "</em>" : "") + "</b><small>" + esc(x.item || "Order") + (x.reminded ? " \u00B7 reminded" : "") + '</small></span><span class="money num">' + D.moneyShort(x.amount) + "</span></a>";
        }).join("") + (op.n > list.length ? '<small class="faint lk-more">and ' + (op.n - list.length) + " more</small>" : "") + "</div>"
      : '<div class="allclear"><span class="ic">' + D.ic("check") + "</span><div><b>Nothing unpaid</b><small>Every order that got payment details has paid.</small></div></div>";
    return '<div class="lk-grid"><div class="lk-left"><div class="card-h"><div><h3>Where money leaks</h3><p>What was never paid, ' + anLabel() + "</p></div></div>" +
      '<div class="lk-body">' + funnel + fuLine + small + "</div></div>" +
      '<div class="lk-right"><div class="card-h"><div><h3>Unpaid right now' + (op.n ? ' <span class="cnt" style="margin:0">' + op.n + "</span>" : "") + "</h3><p>" + (op.n ? D.moneyShort(op.amount || 0) + " waiting to be paid" : "Orders waiting on payment") + "</p></div></div>" + openHtml + "</div></div>";
  }
  function donut(cu) {
    var n = cu.new || 0, r = cu.returning || 0, t = n + r || 1, C = 2 * Math.PI * 58, a1 = (n / t) * C;
    return '<div class="donut"><div class="ring"><svg viewBox="0 0 150 150"><circle cx="75" cy="75" r="58" fill="none" stroke="var(--inset)" stroke-width="18"/>' +
      '<circle cx="75" cy="75" r="58" fill="none" stroke="var(--brand)" stroke-width="18" stroke-linecap="round" stroke-dasharray="' + Math.max(a1 - 4, 0) + " " + C + '"/>' +
      (r ? '<circle cx="75" cy="75" r="58" fill="none" stroke="#F5A524" stroke-width="18" stroke-linecap="round" stroke-dasharray="' + Math.max(C - a1 - 4, 0) + " " + C + '" stroke-dashoffset="' + -a1 + '"/>' : "") + '</svg><b class="num"><span>' + (n + r) + "<small>buyers</small></span></b></div>" +
      '<div class="lg"><div><i style="background:var(--brand)"></i>New customers<b class="num">' + n + '</b></div><div><i style="background:#F5A524"></i>Returning<b class="num">' + r + "</b></div>" +
      '<div><i style="background:var(--bar-2)"></i>Handled by you<b class="num">' + (cu.handledByOwner || 0) + '</b></div><small class="faint">' + (r ? Math.round((r / t) * 100) + "% came back to buy again." : "Returning buyers will show here as they come back.") + "</small></div></div>";
  }
  function bestTable(a) {
    var list = (a.bestSellers || []).slice(0, 6), max = Math.max.apply(null, list.map(function (p) { return p.sold || 0; }).concat([1]));
    if (!list.length) return '<div class="empty"><p>Your first sale will show up here.</p></div>';
    return '<div class="tbl-wrap"><table class="tbl tbl-keep tbl-bs" style="min-width:0"><colgroup><col style="width:52px"><col><col style="width:26%"><col style="width:18%"></colgroup><thead><tr><th>#</th><th>Product</th><th>Sold</th><th style="text-align:right">Revenue</th></tr></thead><tbody>' +
      list.map(function (p, i) {
        return '<tr style="cursor:default"><td><span class="rank' + (i === 0 ? " g" : "") + '">' + (i + 1) + "</span></td><td><b style=\"font-weight:600\">" + esc(p.name) + '</b></td><td><div style="display:flex;align-items:center;gap:10px"><div class="track c-purple" style="flex:1"><i style="width:' + Math.round(((p.sold || 0) / max) * 100) + '%"></i></div><span class="num" style="width:26px;text-align:right">' + (p.sold || 0) + '</span></div></td><td style="text-align:right"><span class="money num">' + D.moneyShort(p.revenue) + "</span></td></tr>";
      }).join("") + "</tbody></table></div>";
  }
  function weekBars(a) {
    var o = (a.weekday && a.weekday.orders) || [0, 0, 0, 0, 0, 0, 0], order = [1, 2, 3, 4, 5, 6, 0], lab = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], max = Math.max.apply(null, o.concat([1]));
    return '<div class="wk">' + order.map(function (i) { return "<div><em>" + (o[i] || 0) + '</em><i class="' + (o[i] === max && max > 0 ? "top" : "") + '" data-h="' + Math.max(4, (o[i] / max) * 100) + '%"></i><span>' + lab[i] + "</span></div>"; }).join("") + "</div>";
  }

  // ================================================================ SETTINGS
  PG.settings = function (el) {
    var p = (S.home && S.home.profile) || {}, bank = (S.cat && S.cat.bankDetails) || {}, con = (S.home && S.home.connection) || {};
    var mode = (function () { try { return localStorage.getItem("stafly-theme") || "system"; } catch (e) { return "system"; } })();
    el.innerHTML =
      '<div class="page-h rise"><div><h1>Settings</h1><p>Your business details, payments and how the dashboard looks.</p></div></div>' +
      '<section class="set"><div><h3>Business profile</h3><p>' + AI() + ' introduces your business with these details.</p></div><div class="card rise" id="fprofile">' +
        '<div class="form-grid"><label class="field"><span>Business name</span><input class="input" name="businessName" maxlength="80" value="' + esc(p.businessName || "") + '"></label>' +
        '<label class="field"><span>Your name</span><input class="input" name="contactName" maxlength="80" value="' + esc(p.contactName || "") + '"></label>' +
        '<label class="field"><span>Tagline</span><input class="input" name="tagline" maxlength="120" placeholder="e.g. Premium ankara, Lagos" value="' + esc(p.tagline || "") + '"></label>' +
        '<label class="field"><span>Location</span><input class="input" name="location" maxlength="80" placeholder="e.g. Yaba, Lagos" value="' + esc(p.location || "") + '"></label>' +
        '<label class="field full"><span>About your business</span><textarea class="textarea" name="about" maxlength="600" placeholder="What you sell, delivery days, anything customers often ask.">' + esc(p.about || "") + "</textarea></label></div>" +
        '<div class="foot"><small>Saved</small><button class="btn btn-primary" data-saveprof>Save profile</button></div></div></section>' +
      '<section class="set"><div><h3>Bank transfer</h3><p>' + AI() + ' shares this with customers who prefer to pay by transfer.</p></div><div class="card rise" id="fbank">' +
        '<div class="form-grid"><label class="field"><span>Bank</span><input class="input" name="bankName" placeholder="e.g. GTBank" value="' + esc(bank.bankName || "") + '"></label>' +
        '<label class="field"><span>Account number</span><input class="input num" name="accountNumber" inputmode="numeric" maxlength="10" placeholder="10 digits" value="' + esc(bank.accountNumber || "") + '"></label>' +
        '<label class="field full"><span>Account name</span><input class="input" name="accountName" placeholder="As it appears at your bank" value="' + esc(bank.accountName || "") + '"></label></div>' +
        '<div class="foot"><small>Saved</small><button class="btn btn-primary" data-savebank>Save bank details</button></div></div></section>' +
      '<section class="set"><div><h3>WhatsApp</h3><p>The number ' + AI() + ' replies from.</p></div><div class="card rise">' +
        '<div class="conn" style="' + (con.connected ? "" : "--c:var(--amber);--c-t:var(--amber-t)") + '"><span class="ic">' + ic("whatsapp") + "</span><div><b>" + (con.connected ? "Connected" : "Not connected yet") + '</b><div class="muted" style="font-size:13.5px">' +
          (con.connected ? "" + AI() + " is live on your WhatsApp number." + (con.alertsTo ? " Alerts go to \u2026" + esc(String(con.alertsTo).slice(-4)) + "." : "") : "Our team links your number for you. It takes about 2 minutes.") + "</div></div>" +
          '<a class="btn ' + (con.connected ? "btn-ghost" : "btn-primary") + ' btn-sm" style="margin-left:auto" target="_blank" rel="noopener" href="https://wa.me/2348087014578?text=' + encodeURIComponent("Hi Stafly, please help me " + (con.connected ? "with my WhatsApp connection" : "connect my WhatsApp number") + " (" + (p.businessName || "") + ")") + '">' + ic("whatsapp") + (con.connected ? "Get help" : "Connect with us") + "</a></div></div></section>" +
      '<section class="set"><div><h3>Appearance</h3><p>Pick a look, or follow your device.</p></div><div class="card rise"><div class="themes" id="themes">' +
        [["light", "Light", "l"], ["dark", "Dark", "d"], ["system", "System", "s"]].map(function (t) { return '<button type="button" data-mode="' + t[0] + '" class="' + (mode === t[0] ? "on" : "") + '"><div class="pv ' + t[2] + '"><i></i><i></i></div>' + t[1] + "</button>"; }).join("") + "</div></div></section>" +
      '<section class="set"><div><h3>Account</h3><p>' + (D.B.isAdmin ? "You\u2019re signed in with the admin key." : "Signed in as " + esc(D.B.email || p.businessName || "") + ".") + "</p></div><div class=\"card rise\">" +
        '<div class="conn" style="--c:var(--brand);--c-t:var(--brand-tint)"><span class="ic">' + ic("shield") + "</span><div><b>" + esc(p.contactName || p.businessName || "Your account") + '</b><div class="muted" style="font-size:13.5px">' + esc(D.B.email || "Seller account") + "</div></div>" +
        (D.B.isAdmin ? "" : '<form method="post" action="?demo=1" style="margin-left:auto"><button class="btn btn-ghost btn-sm" type="submit">Log out</button></form>') + "</div>" +
        '</div></section>';
    function flash(form) { var s = form.querySelector(".foot small"); s.classList.add("on"); setTimeout(function () { s.classList.remove("on"); }, 1800); }
    function vals(form) { var o = {}; $$("[name]", form).forEach(function (i) { o[i.name] = i.value.trim(); }); return o; }
    $("[data-saveprof]").onclick = function () {
      var b = this, f = $("#fprofile"), v = vals(f); if (!v.businessName) { D.toast("Business name can\u2019t be empty"); return; }
      busy(b, true); D.post("/api/profile", v).then(function (r) { if (S.home) S.home.profile = Object.assign(S.home.profile || {}, r.profile || v); flash(f); D.drawSide(); D.drawTop(); D.toast("Profile saved"); })
        .catch(function (e) { D.toast(errMsg(e, "Couldn\u2019t save")); }).then(function () { busy(b, false); });
    };
    $("[data-savebank]").onclick = function () {
      var b = this, f = $("#fbank"), v = vals(f);
      if (!/^\d{10}$/.test(v.accountNumber)) { D.toast("Account number should be 10 digits"); return; }
      busy(b, true); D.post("/api/catalog/bank-details", v).then(function () { if (S.cat) S.cat.bankDetails = v; flash(f); D.toast("Bank details saved"); })
        .catch(function (e) { D.toast(errMsg(e, "Couldn\u2019t save")); }).then(function () { busy(b, false); });
    };
    $$("[data-mode]").forEach(function (b) {
      b.onclick = function () {
        var m = b.dataset.mode; $$("[data-mode]").forEach(function (x) { x.classList.toggle("on", x === b); });
        if (m === "system") { try { localStorage.removeItem("stafly-theme"); } catch (e) {} document.documentElement.setAttribute("data-theme", matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"); D.drawTop(); }
        else D.setTheme(m);
      };
    });
  };

  // ================================================================ HELP
  PG.help = function (el) {
    var faqs = [
      ["How do I reply to a customer myself?", "Open the chat in Conversations and press Take over. " + AI() + " pauses on that chat only, and you can reply from the dashboard. Press Hand back when you\u2019re done and she picks up where you left off."],
      ["Does " + AI() + " make up prices?", "No. Every price, product and answer comes from what you add under Products, Delivery fees and Settings. If something isn\u2019t there, she checks with you instead of guessing."],
      ["How do customers pay?", "Through Paystack links " + AI() + " sends in the chat, or by bank transfer to the account in Settings. Paid orders show up on your Overview automatically."],
      ["Why does a product say \u201CAdd a photo\u201D?", "Customers often ask to see an item. Products with a photo let " + AI() + " send it straight away, which closes sales faster."],
      ["Can I use this on my phone?", "Yes. Open the dashboard in your phone\u2019s browser and use \u201CAdd to Home Screen\u201D. It works like an app, with tabs at the bottom."]
    ];
    el.innerHTML =
      '<div class="page-h rise"><div><div class="eyebrow">Help &amp; support</div><h1>We\u2019re here to help</h1><p>Real people in Lagos, usually replying within the hour.</p></div></div>' +
      '<div class="help-grid">' +
        '<a class="card hcard rise c-green" style="--i:0" target="_blank" rel="noopener" href="https://wa.me/2348087014578"><span class="qs-ic">' + ic("whatsapp") + "</span><h3>Chat on WhatsApp</h3><p>+234 808 701 4578. Fastest way to reach us.</p><span class=\"link\">Start a chat \u2192</span></a>" +
        '<a class="card hcard rise c-purple" style="--i:1" href="mailto:staflyaii@gmail.com"><span class="qs-ic">' + ic("chat") + "</span><h3>Email us</h3><p>staflyaii@gmail.com, for anything that needs detail or screenshots.</p><span class=\"link\">Send an email \u2192</span></a>" +
        '<a class="card hcard rise c-amber" style="--i:2" href="#conversations"><span class="qs-ic">' + ic("sparkle") + "</span><h3>Watch " + AI() + " work</h3><p>Open any chat to see exactly what " + AI() + " told your customers.</p><span class=\"link\">Open chats \u2192</span></a>" +
      "</div>" +
      '<div class="card faq rise" style="--i:3"><div class="card-h" style="padding-bottom:10px"><div><h3>Common questions</h3></div></div>' +
        faqs.map(function (f, i) { return "<details" + (i === 0 ? " open" : "") + "><summary>" + esc(f[0]) + ic("plus") + "</summary><p>" + esc(f[1]) + "</p></details>"; }).join("") + "</div>";
  };

  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && infoOpen() && window.innerWidth <= 1280 && !document.querySelector(".panel.in,.dialog.in")) setInfo(false); });
  // ---------------------------------------------------------------- events for these pages
  document.addEventListener("click", function (e) {
    var ibx0 = document.getElementById("inbox");
    if (ibx0 && ibx0.classList.contains("info") && window.innerWidth <= 1280 && ibx0.contains(e.target) && !e.target.closest(".ib-info,[data-info]")) { setInfo(false); if (!e.target.closest("[data-ph],button,a,textarea")) return; }
    var t = e.target.closest("[data-ph],[data-ibtab],[data-takeover],[data-handback],[data-send],[data-back],[data-info],[data-info-close],[data-clear],[data-star-c],[data-cutab],[data-cat],[data-view],[data-newp],[data-edit],[data-del],[data-anspan],[data-ancustom],#cubody tr[data-phone]");
    if (!t) return;
    if (t.hasAttribute("data-ph")) { openThread(t.dataset.ph); return; }
    if (t.hasAttribute("data-ibtab")) { IB.tab = t.dataset.ibtab; drawList(); return; }
    if (t.hasAttribute("data-takeover")) { setPaused(true); return; }
    if (t.hasAttribute("data-handback")) { setPaused(false); return; }
    if (t.hasAttribute("data-send")) { sendReply(); return; }
    if (t.hasAttribute("data-back") && phoneLayout() && history.state && history.state.ibThread) { history.back(); return; }
    if (t.hasAttribute("data-back")) { $("#inbox").classList.remove("open"); IB.phone = ""; history.replaceState(null, "", "#conversations"); $$(".ib-item").forEach(function (x) { x.classList.remove("on"); }); return; }
    if (t.hasAttribute("data-info")) { setInfo(); return; }
    if (t.hasAttribute("data-info-close")) { setInfo(false); return; }
    if (t.hasAttribute("data-clear")) {
      var cu = IB.data && IB.data.customer; if (!cu) return;
      confirmDlg("Delete this chat?", "The chat history and customer record for " + (cu.wa_name || D.phoneFmt(cu.phone)) + " will be removed. This can\u2019t be undone.", "Delete chat").then(function (ok) {
        if (!ok) return;
        D.post("/api/conversation/clear", { phone: cu.phone }).then(function () {
          S.dash.customers = customers().filter(function (x) { return x.phone !== cu.phone; });
          setInfo(false); openThread(""); history.replaceState(null, "", "#conversations"); drawList(); D.reload(); D.toast("Chat deleted");
        }).catch(function () { D.toast("Couldn\u2019t delete. Try again."); });
      });
      return;
    }
    if (t.hasAttribute("data-star-c")) {
      var c = IB.data && IB.data.customer; if (!c) return; var on = c.starred !== "yes"; c.starred = on ? "yes" : "no";
      var cc = customers().find(function (x) { return x.phone === c.phone; }); if (cc) cc.starred = c.starred;
      drawInfo(); D.haptic();
      D.post("/api/star", { phone: c.phone, starred: on }).then(function () { drawList(); D.toast(on ? "Starred" : "Removed star"); })
        .catch(function () { c.starred = on ? "no" : "yes"; if (cc) cc.starred = c.starred; drawInfo(); D.toast("Couldn\u2019t save that. Try again."); }); return;
    }
    if (t.hasAttribute("data-cutab")) { CU.tab = t.dataset.cutab; drawCU(); return; }
    if (t.matches("#cubody tr[data-phone]") && !e.target.closest("[data-star]")) { location.hash = "conversations/" + encodeURIComponent(t.dataset.phone); return; }
    if (t.hasAttribute("data-cat")) { PR.cat = t.dataset.cat; drawPR(); return; }
    if (t.hasAttribute("data-view")) { PR.view = t.dataset.view; try { localStorage.setItem("stafly-pview", PR.view); } catch (x) {} $$("[data-view]").forEach(function (b) { b.classList.toggle("on", b === t); }); drawPR(); return; }
    if (t.hasAttribute("data-newp")) { productForm(null); return; }
    if (t.hasAttribute("data-edit")) { var k = t.closest("[data-key]").dataset.key; productForm(products().find(function (p) { return p.key === k; })); return; }
    if (t.hasAttribute("data-del")) { deleteProduct(t.closest("[data-key]").dataset.key); return; }
    if (t.hasAttribute("data-anspan")) { AN.span = +t.dataset.anspan; AN.from = AN.to = ""; PG.analytics($("#page")); return; }
    if (t.hasAttribute("data-ancustom")) {
      if (!AN.from) { var tt = new Date(), ff = new Date(); ff.setDate(tt.getDate() - 59); AN.from = ff.toISOString().slice(0, 10); AN.to = tt.toISOString().slice(0, 10); }
      PG.analytics($("#page")); return; }
  });
})();
