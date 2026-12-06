/* Stafly dashboard · Broadcasts (#broadcasts)  R99_BROADCASTS
   Send one message to many customers. WhatsApp needs every such message
   approved by Meta first (a "template"), so the page has two parts: your
   messages (write, wait for approval) and sending one to a group. Anyone who
   replies STOP is left out automatically. */
(function () {
  "use strict";
  var D = window.SD, ic = D.ic, esc = D.esc, $ = D.$, $$ = D.$$;
  var PG = window.StaflyPages, H = PG._h;
  var B = { data: null, loading: null, timer: null };
  var AUD = { all: "Everyone", recent: "Messaged in the last 30 days", paid: "Customers who paid", starred: "Starred customers" };
  var ST = { APPROVED: ["green", "Approved"], PENDING: ["amber", "Waiting for Meta"], IN_APPEAL: ["amber", "In appeal"], REJECTED: ["red", "Not approved"], PAUSED: ["gray", "Paused by Meta"], DISABLED: ["gray", "Disabled by Meta"] };
  function load(force) {
    if (B.data && !force) return Promise.resolve(B.data);
    if (B.loading) return B.loading;
    B.loading = D.api("/api/broadcasts").then(function (d) { B.data = d || {}; B.loading = null; return B.data; }).catch(function (e) { B.loading = null; throw e; });
    return B.loading;
  }
  function head(title, sub, right) { return '<div class="page-h rise"><div><h1>' + title + "</h1><p>" + sub + "</p></div>" + (right ? '<div class="r">' + right + "</div>" : "") + "</div>"; }
  function mini(c, icon, v, l, sub) { return D.kcell({ c: c, icon: icon, label: l, value: String(v), vs: sub || "", count: false }); }
  function show(t) { return esc(t).replace(/\{\{1\}\}/g, '<b class="bc-var">name</b>'); }
  function schedule() {
    clearTimeout(B.timer);
    var d = B.data || {}, busy = (d.templates || []).some(function (t) { return /PENDING|IN_APPEAL/.test(t.status); }) || (d.broadcasts || []).some(function (b) { return !b.done; });
    if (busy) B.timer = setTimeout(function () { if (D.route() !== "broadcasts") return; load(true).then(function () { if (D.route() === "broadcasts") PG.broadcasts($("#page")); }).catch(function () {}); }, 6000);
  }

  PG.broadcasts = function (el) {
    if (!B.data) {
      el.innerHTML = head("Broadcasts", "Loading…") + '<div class="card" style="height:300px;padding:22px"><div class="sk" style="height:100%"></div></div>';
      load().then(function () { if (D.route() === "broadcasts") PG.broadcasts(el); }).catch(function () {
        if (D.route() !== "broadcasts") return;
        el.innerHTML = '<div class="card empty"><div class="ic">' + ic("alert") + "</div><h4>Couldn’t load broadcasts</h4><p>Check your connection and try again.</p><button class=\"btn btn-ghost btn-sm\" type=\"button\" data-retry>Try again</button></div>";
        var b = el.querySelector("[data-retry]"); if (b) b.onclick = function () { PG.broadcasts(el); };
      });
      return;
    }
    var d = B.data, c = d.counts || {}, tpl = d.templates || [], sent = d.broadcasts || [], ok = tpl.filter(function (t) { return t.status === "APPROVED"; });
    el.innerHTML =
      head("Broadcasts", "Send one message to many customers: a new arrival, a sale, a restock. Meta approves each message first, usually within minutes.",
        '<button class="btn btn-ghost" type="button" data-bc-new>' + ic("plus") + 'New message</button><button class="btn btn-primary" type="button" data-bc-send' + (ok.length ? "" : " disabled") + ">" + ic("megaphone") + "Send a broadcast</button>") +
      (d.connected ? "" : '<div class="alert rise" style="--i:1">' + ic("whatsapp") + "<div><b>Connect WhatsApp first.</b> Broadcasts go out from your own WhatsApp number.</div></div>") +
      '<section class="card kstrip rise" style="--i:1">' +
        mini("c-purple", "users", c.all || 0, "Can receive", "customers on WhatsApp") +
        mini("c-green", "check", ok.length, "Approved messages", tpl.length ? tpl.length + " written" : "none yet") +
        mini("c-blue", "send", sent.length, "Broadcasts sent", sent[0] ? D.ago(sent[0].at) : "none yet") +
        mini("c-amber", "ban", c.optedOut || 0, "Said STOP", "never sent broadcasts") +
      "</section>" +
      '<div class="card rise rvl" style="--i:2"><div class="po-h"><b>Your messages</b><small>Write once, send as often as you like. Use {name} and each customer sees their own first name.</small></div>' +
        (tpl.length ? tpl.map(function (t) {
          var s = ST[t.status] || ["gray", t.status || "–"];
          return '<div class="rvr" data-bcid="' + esc(t.id) + '"><div class="rvr-m"><b class="bc-t">' + esc(t.title) + '</b><p>' + show(t.text) + "</p><small>Written " + D.ago(t.at) + (t.reason ? " · Meta said: " + esc(String(t.reason).toLowerCase().replace(/_/g, " ")) : "") + "</small></div>" +
            '<div class="rvr-a"><span class="tag ' + s[0] + '">' + s[1] + "</span>" + (t.status === "APPROVED" ? '<button type="button" class="btn btn-soft btn-sm" data-bc-use="' + esc(t.id) + '">' + ic("send") + "Send</button>" : "") +
            '<button type="button" class="icon-btn" data-bc-del="' + esc(t.id) + '" title="Delete message" aria-label="Delete message">' + ic("trash") + "</button></div></div>";
        }).join("") : '<div class="po-empty">' + ic("chat") + "<span>No messages yet. Press <b>New message</b> to write your first one.</span></div>") +
      "</div>" +
      '<div class="card rise rvl" style="--i:3"><div class="po-h"><b>Sent</b><small>Delivered and read come from WhatsApp itself.</small></div>' +
        (sent.length ? sent.map(function (b) {
          return '<div class="po-row"><span class="po-ic">' + ic("megaphone") + '</span><div class="po-m"><b>' + esc(b.title) + "</b><small>" + esc(AUD[b.audience] || "Everyone") + " · " + D.ago(b.at) + (b.done ? "" : " · sending " + (b.sent + b.failed) + " of " + b.total + "…") + "</small></div>" +
            '<div class="bc-nums"><span><b>' + (b.sent || 0) + "</b>sent</span><span><b>" + (b.delivered || 0) + "</b>delivered</span><span><b>" + (b.read || 0) + "</b>read</span>" + (b.failed ? '<span class="bad"><b>' + b.failed + "</b>failed</span>" : "") + "</div></div>";
        }).join("") : '<div class="po-empty">' + ic("clock") + "<span>Nothing sent yet.</span></div>") +
      "</div>" +
      '<p class="bc-note rise" style="--i:4">' + ic("help") + "Meta charges a small fee for each broadcast message delivered (not for normal replies). Every message ends with “Reply STOP to stop these messages”, and anyone who does is left out from then on.</p>";
    schedule();
  };

  function newMsg() {
    var body = '<label class="field"><span>Name (only you see this)</span><input class="input" id="bctitle" maxlength="40" placeholder="e.g. New ankara arrivals"></label>' +
      '<label class="field"><span>Message</span><textarea class="textarea" id="bctext" rows="6" maxlength="900" placeholder="Hi {name}! Fresh ankara just landed this week, 12 new designs from ₦15,000. Reply here and we’ll send pictures."></textarea><small class="faint"><span id="bccount">0</span>/900 · {name} becomes each customer’s first name</small></label>' +
      '<div class="bc-prev"><span class="bc-pl">' + ic("eye") + 'How it looks</span><div class="bc-bub"><p id="bcpv">Your message shows here.</p><small>Reply STOP to stop these messages</small></div></div>' +
      '<div class="rv-st">' + ic("help") + "<span>Meta checks every broadcast message, usually within minutes. Clear offers get approved; pushy wording, ALL CAPS or misleading claims can be turned down.</span></div>";
    var p = H.panel("New message", "Write it once, send it whenever you like", body, '<span class="grow"></span><button type="button" class="btn btn-primary" data-bc-submit>' + ic("send") + "Send to Meta for approval</button>");
    D.onLeave(function () { p.close(); });
    var tx = $("#bctext", p);
    tx.oninput = function () { $("#bccount", p).textContent = tx.value.length; $("#bcpv", p).innerHTML = tx.value.trim() ? esc(tx.value).replace(/\{\s*name\s*\}/gi, "Ada") : "Your message shows here."; };
    $("[data-bc-submit]", p).onclick = function () {
      var btn = this, text = tx.value.replace(/\{\s*name\s*\}/gi, "{{1}}");
      H.busy(btn, true, "Sending…");
      D.post("/api/broadcasts/template", { title: $("#bctitle", p).value, text: text }).then(function () {
        p.close(); D.toast("Sent to Meta. You’ll see it change to Approved here, usually within minutes.");
        load(true).then(function () { if (D.route() === "broadcasts") PG.broadcasts($("#page")); });
      }).catch(function (e) { H.busy(btn, false); D.toast(H.errMsg(e, "Couldn’t send it. Try again.")); });
    };
  }
  function sendPanel(tid) {
    var d = B.data || {}, ok = (d.templates || []).filter(function (t) { return t.status === "APPROVED"; }), c = d.counts || {};
    if (!ok.length) return;
    var cur = tid || ok[0].id, aud = "all";
    var body = '<label class="field"><span>Message</span><select class="input" id="bctpl">' + ok.map(function (t) { return '<option value="' + esc(t.id) + '"' + (t.id === cur ? " selected" : "") + ">" + esc(t.title) + "</option>"; }).join("") + "</select></label>" +
      '<div class="bc-prev"><div class="bc-bub"><p id="bcspv"></p><small>Reply STOP to stop these messages</small></div></div>' +
      '<div class="field"><span>Who gets it</span><div class="bc-aud" id="bcaud">' + Object.keys(AUD).map(function (k) {
        return '<button type="button" data-a="' + k + '" class="' + (k === aud ? "on" : "") + '"' + (c[k] ? "" : " disabled") + "><b>" + AUD[k] + "</b><small>" + (c[k] || 0) + (c[k] === 1 ? " person" : " people") + "</small></button>";
      }).join("") + "</div></div>";
    var p = H.panel("Send a broadcast", "People who said STOP are always left out", body, '<span class="grow"></span><button type="button" class="btn btn-primary" data-bc-go>' + ic("send") + '<span id="bcgo"></span></button>');
    D.onLeave(function () { p.close(); });
    function draw() {
      var t = ok.find(function (x) { return x.id === cur; }) || ok[0];
      $("#bcspv", p).innerHTML = esc(t.text).replace(/\{\{1\}\}/g, "Ada");
      $("#bcgo", p).textContent = "Send to " + (c[aud] || 0) + (c[aud] === 1 ? " person" : " people");
    }
    $("#bctpl", p).onchange = function () { cur = this.value; draw(); };
    $$("#bcaud button", p).forEach(function (b) { b.onclick = function () { aud = b.dataset.a; $$("#bcaud button", p).forEach(function (x) { x.classList.toggle("on", x === b); }); draw(); }; });
    draw();
    $("[data-bc-go]", p).onclick = function () {
      var btn = this, n = c[aud] || 0;
      H.confirmDlg("Send to " + n + (n === 1 ? " person" : " people") + "?", "This goes out from your WhatsApp number now. Meta charges a small fee for each message delivered. It can’t be unsent.", "Send now").then(function (yes) {
        if (!yes) return;
        H.busy(btn, true, "Starting…");
        D.post("/api/broadcasts/send", { templateId: cur, audience: aud }).then(function () {
          p.close(); D.toast("Broadcast is going out. Numbers update on this page.");
          load(true).then(function () { if (D.route() === "broadcasts") PG.broadcasts($("#page")); });
        }).catch(function (e) { H.busy(btn, false); D.toast(H.errMsg(e, "Couldn’t start it. Try again.")); });
      });
    };
  }
  document.addEventListener("click", function (e) {
    if (D.route() !== "broadcasts" || !e.target.closest) return;
    if (e.target.closest("[data-bc-new]")) return newMsg();
    var s = e.target.closest("[data-bc-send]"); if (s) return sendPanel();
    var u = e.target.closest("[data-bc-use]"); if (u) return sendPanel(u.getAttribute("data-bc-use"));
    var x = e.target.closest("[data-bc-del]");
    if (x) {
      var id = x.getAttribute("data-bc-del");
      H.confirmDlg("Delete this message?", "It’s also removed from Meta. Broadcasts already sent aren’t affected.", "Delete").then(function (yes) {
        if (!yes) return;
        D.post("/api/broadcasts/template/" + encodeURIComponent(id) + "/delete", {}).then(function () { return load(true); }).then(function () { PG.broadcasts($("#page")); D.toast("Message deleted"); })
          .catch(function (er) { D.toast(H.errMsg(er, "Couldn’t delete it. Try again.")); });
      });
    }
  });
})();
