/* Stafly.AI dashboard · Telegram (#telegram)
   One bot, two jobs: (1) the owner links their personal Telegram and gets
   alerts there — new shop order, new booking, "Amara needs you"; (2) the
   customer channel — people message the bot, Amara answers with the same
   brain as the website chat, threads land in Conversations tagged Telegram.
   Talks to GET/POST /api/telegram/settings, /linkcode, /unlink, /test, /try. */
(function () {
  "use strict";
  function AI() { return (window.SD && window.SD.aiName) ? window.SD.aiName() : "Amara"; }
  var D = window.SD, S = D.S, ic = D.ic, esc = D.esc, $ = D.$, $$ = D.$$;
  var PG = window.StaflyPages, H = PG._h;
  var X = { data: null };

  function load() {
    return D.api("/api/telegram/settings").then(function (r) {
      X.data = r || {};
      var on = !!(X.data.connected && X.data.channelOn);
      if (S.tgOn !== on || S.tgLinked !== !!X.data.linked) { S.tgOn = on; S.tgLinked = !!X.data.linked; D.drawSide(); }
      if (D.route() === "telegram") PG.telegram($("#page"));
      return X.data;
    });
  }

  function sw(key, title, desc, on) {
    return '<label class="tg-row"><div><b>' + title + "</b><small>" + desc + "</small></div>" +
      '<button type="button" class="switch' + (on ? " on" : "") + '" data-tg="' + key + '" aria-label="' + esc(title) + '"><i></i></button></label>';
  }

  PG.telegram = function (el) {
    var d = X.data;
    if (!d) {
      el.innerHTML = '<div class="page-h rise"><div><div class="eyebrow">Channels</div><h1>Telegram</h1><p>Loading…</p></div></div>' +
        '<div class="card" style="height:380px;padding:22px"><div class="sk" style="height:100%"></div></div>';
      load().then(function () { if (D.route() === "telegram") PG.telegram(el); }).catch(function () {
        el.innerHTML = '<div class="page-h"><div><div class="eyebrow">Channels</div><h1>Telegram</h1><p>Couldn’t load. Pull to refresh or reopen the page.</p></div></div>';
      });
      return;
    }
    var state = d.connected && d.channelOn ? ["green", "Live"] : d.connected ? ["amber", "Connected"] : ["gray", "Not connected"];
    el.innerHTML =
      '<div class="page-h rise"><div><div class="eyebrow">Channels</div><h1>Telegram</h1>' +
      "<p>One bot, two jobs: " + AI() + " answers customers who message it, and your own Telegram gets the alerts you care about.</p></div>" +
      '<span class="tag ' + state[0] + '">' + state[1] + "</span></div>" +
      '<div class="tg-grid">' +

      /* 1 · connect */
      '<section class="card tg-card rise" style="--i:0"><h3>' + ic("send") + (d.connected ? "Your bot" : "Connect a bot") + "</h3>" +
      (d.connected
        ? '<div class="tg-botline"><span class="tg-bot">@' + esc(d.botUsername) + "</span><small>bot id " + esc(String(d.botId)) + "</small>" +
          (d.channelOn ? '<span class="tag ' + (d.webhookOk ? "green" : "amber") + '">webhook ' + (d.webhookOk ? "ok" : "issue") + "</span>" : "") + "</div>" +
          '<p class="tg-help">To switch bots, paste a new token below. Disconnecting removes the webhook and deletes the saved token from your account.</p>' +
          '<div class="tg-inline"><input type="password" id="tg-token" placeholder="Paste a new token to replace this bot" autocomplete="off"><button class="btn" id="tg-save">Replace</button><button class="btn ghost" id="tg-disc">Disconnect</button></div>'
        : '<p class="tg-help">You need a free Telegram bot — about two minutes to make:<br><b>1.</b> In Telegram, open <b>@BotFather</b> and send <b>/newbot</b>.<br><b>2.</b> Choose a name (customers see it) and a username ending in <b>bot</b>.<br><b>3.</b> BotFather replies with a token. Paste it here and connect.</p>' +
          '<div class="tg-inline"><input type="password" id="tg-token" placeholder="123456789:AAF0kR… your bot token" autocomplete="off"><button class="btn btn-primary" id="tg-save">Connect bot</button></div>') +
      "</section>" +

      /* 2 · your alerts */
      '<section class="card tg-card rise" style="--i:1"><h3>' + ic("bell") + "Your personal alerts</h3>" +
      (d.connected
        ? (d.linked
          ? '<div class="tg-botline"><span class="tg-bot">' + esc(d.ownerName || "Linked") + '</span><span class="tag green">linked</span></div>' +
            '<p class="tg-help">New orders, bookings and “' + AI() + ' needs you” moments arrive in your private chat with the bot. Nothing else ever messages you.</p>' +
            '<div class="tg-inline"><button class="btn" id="tg-test">Send me a test alert</button><button class="btn ghost" id="tg-newcode">Unlink &amp; new code</button></div>'
          : '<p class="tg-help">Open this link once from <b>your own</b> Telegram account. The code in it pairs this chat with your dashboard — nobody else can use it, and it changes whenever you ask.</p>' +
            '<div class="tg-code"><code>' + esc(d.linkCode || "------") + '</code><button class="btn ghost sm" id="tg-copy">Copy link</button><button class="btn ghost sm" id="tg-newcode">New code</button></div>' +
            '<div class="tg-inline"><a class="btn btn-primary" target="_blank" rel="noopener" href="https://t.me/' + esc(d.botUsername) + "?start=" + esc(d.linkCode || "") + '">Open Telegram to link</a></div>')
        : '<p class="tg-help dim">Connect a bot first — then you link your personal Telegram here with one tap.</p>') +
      "</section>" +

      /* 3 · switches */
      '<section class="card tg-card tg-wide rise" style="--i:2"><h3>' + ic("sliders") + "What Telegram does</h3>" +
      sw("channelOn", "" + AI() + " answers customers on Telegram", "People who message your bot get the same answers, prices and photos as your website chat. Threads show up in Conversations tagged Telegram, and you can take over any time.", d.channelOn) +
      sw("notifyOrders", "New shop order", "Someone sends an order from your shop page — you get the items, total and state.", d.notifyOrders) +
      sw("notifyBookings", "New booking request", "A customer books a service and the slot is held for them.", d.notifyBookings) +
      sw("notifyNeedsYou", "" + AI() + " needs you", "A question " + AI() + " won’t guess at. You get the conversation, the reason, and what the customer said.", d.notifyNeedsYou) +
      "</section>" +

      /* 4 · try it */
      '<section class="card tg-card rise" style="--i:3"><h3>' + ic("chat") + "Try it here</h3>" +
      '<p class="tg-help">Type as a customer. ' + AI() + ' replies exactly like she would on Telegram — no bot, no phone needed.</p>' +
      '<div class="tg-chat" id="tg-chat"></div>' +
      '<div class="tg-inline"><input type="text" id="tg-try" placeholder="How much is the blue ankara?" autocomplete="off"><button class="btn btn-primary" id="tg-trybtn">Send</button></div>' +
      "</section>" +

      /* 5 · log */
      '<section class="card tg-card rise" style="--i:4"><h3>' + ic("clock") + "Recent activity</h3>" +
      (d.log && d.log.length
        ? '<ul class="tg-log">' + d.log.slice(0, 14).map(function (l) {
            // Round 13. Her replies are stored in the log now too, so colour
            // them by who spoke instead of printing every entry in the same
            // grey: purple for Amara, amber for anything needing the owner.
            var k = String(l.kind || "");
            var cls = k === "amara" ? "purple" : (k === "alert" || k.indexOf("alert") === 0 || k === "owner") ? "amber" : "gray";
            var lbl = k === "amara" ? "" + AI() + "" : k;
            return '<li><span class="tag ' + cls + '">' + esc(lbl) + "</span><div>" + esc(l.text) + "<small>" + esc(new Date(l.at).toLocaleString()) + "</small></div></li>";
          }).join("") + "</ul>"
        : '<p class="tg-help dim">Nothing yet. Anything that happens on Telegram will show up here.</p>') +
      "</section>" +
      "</div>";

    /* ---- wiring ---- */
    var tok = $("#tg-token", el);
    function q(s) { return el.querySelector(s); }
    function save(btn) {
      var v = tok && tok.value ? tok.value.trim() : "";
      if (!v) return D.toast("Paste the token from @BotFather first");
      H.busy(btn, true, "Checking with Telegram…");
      D.post("/api/telegram/settings", { token: v }).then(function (r) {
        H.busy(btn, false);
        D.toast(r.warning || ("Connected as @" + r.botUsername + " — now link your personal Telegram"));
        load();
      }).catch(function (e) { H.busy(btn, false); D.toast(H.errMsg(e, "Telegram didn’t accept that")); });
    }
    var sb = q("#tg-save"); if (sb) sb.onclick = function () { save(sb); };
    if (tok) tok.addEventListener("keydown", function (e) { if (e.key === "Enter" && sb) save(sb); });
    var disc = q("#tg-disc");
    if (disc) disc.onclick = function () {
      if (!confirm("Disconnect Telegram? The webhook is removed and the saved token deleted.")) return;
      D.post("/api/telegram/unlink", {}).then(function () { D.toast("Telegram disconnected"); load(); });
    };
    var test = q("#tg-test");
    if (test) test.onclick = function () {
      H.busy(test, true, "Sending…");
      D.post("/api/telegram/test", {}).then(function () { H.busy(test, false); D.toast("Sent — check your Telegram"); load(); })
        .catch(function (e) { H.busy(test, false); D.toast(H.errMsg(e, "Couldn’t send")); });
    };
    $$("#tg-newcode", el).forEach(function (b) {
      b.onclick = function () { D.post("/api/telegram/linkcode", {}).then(function () { D.toast("New link code ready — open the link again from Telegram"); load(); }); };
    });
    var cp = q("#tg-copy");
    if (cp) cp.onclick = function () {
      var url = "https://t.me/" + d.botUsername + "?start=" + (d.linkCode || "");
      try { navigator.clipboard.writeText(url).then(function () { D.toast("Link copied"); }); } catch (e) { D.toast(url); }
    };
    $$("[data-tg]", el).forEach(function (b) {
      b.onclick = function () {
        var k = b.getAttribute("data-tg"), body = {};
        body[k] = !(X.data[k] === true);
        H.busy(b, true);
        D.post("/api/telegram/settings", body).then(function (r) {
          H.busy(b, false);
          D.toast(k === "channelOn" ? (r.channelOn ? "" + AI() + " is now answering on Telegram" : "Customer channel paused — alerts still work") : "Saved");
          load();
        }).catch(function (e) { H.busy(b, false); D.toast(H.errMsg(e, "Couldn’t save")); });
      };
    });
    /* try-it chat */
    var chat = q("#tg-chat"), tin = q("#tg-try"), tb = q("#tg-trybtn");
    function bubble(who, text, photo, photoUrl) {
      var div = document.createElement("div");
      div.className = "tg-b " + who;
      if (text) div.textContent = text;
      if (photo) { var img = document.createElement("img"); img.alt = ""; img.src = photoUrl || ("/catalog-photo/" + (D.B.sellerId || "") + "/" + photo); div.appendChild(img); }
      chat.appendChild(div); chat.scrollTop = chat.scrollHeight;
    }
    function sendTry() {
      var v = (tin.value || "").trim(); if (!v) return;
      bubble("me", v); tin.value = "";
      D.post("/api/telegram/try", { text: v }).then(function (r) {
        (r.messages || []).forEach(function (m) { bubble("am", m.text || "", m.photo, m.photoUrl); });
      }).catch(function () { bubble("am", "(something went wrong — try again)"); });
    }
    if (tb) tb.onclick = sendTry;
    if (tin) tin.addEventListener("keydown", function (e) { if (e.key === "Enter") sendTry(); });
  };

  function boot() { if (!S.home) return setTimeout(boot, 400); load().catch(function () {}); }
  boot();
  if (D.route() === "telegram" && S.home) D.render();
  window.StaflyTelegram = { load: load, _X: X };
})();
