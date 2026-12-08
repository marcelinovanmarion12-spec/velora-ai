import { onAuthStateChanged, signOut, GoogleAuthProvider, linkWithPopup, reauthenticateWithPopup } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { configured, auth } from "./auth.js";
import { fbAppId } from "./connect-config.js";

var $ = function (id) { return document.getElementById(id); };
var side = $("side"), toggle = $("toggle"), state = null, key = "", current = null, me = null;
var fbReady = null;

function load() {
  try { state = JSON.parse(localStorage.getItem(key)); } catch (e) {}
  if (!state) state = { history: [], agenda: [] };
}
function save() { try { localStorage.setItem(key, JSON.stringify(state)); } catch (e) {} }

if (!configured) {
  location.replace("login.html");
} else {
  onAuthStateChanged(auth, function (user) {
    if (!user) { location.replace("login.html"); return; }
    me = user; key = "velora:" + user.uid;
    load(); renderAll();
    $("page").hidden = false;
    if (fbAppId.indexOf("PASTE") === -1) loadFB().catch(function () {});
    setInterval(tick, 30000); tick();
  });
}

function setSide(open) {
  side.classList.toggle("open", open);
  side.inert = !open;
  toggle.setAttribute("aria-expanded", String(open));
  toggle.setAttribute("aria-label", open ? "Close sidebar" : "Open sidebar");
}
toggle.addEventListener("click", function () { setSide(!side.classList.contains("open")); });
document.addEventListener("keydown", function (e) { if (e.key === "Escape") setSide(false); });
$("logout").addEventListener("click", function () {
  try { sessionStorage.removeItem("velora:conn"); } catch (e) {}
  signOut(auth).then(function () { location.replace("login.html"); });
});

function view(name) { $("chat").hidden = name !== "chat"; $("agenda").hidden = name !== "agenda"; }
function say(t) { $("status").textContent = t; }
function drop(btn, box) {
  btn.addEventListener("click", function () { box.hidden = !box.hidden; btn.setAttribute("aria-expanded", String(!box.hidden)); });
}
drop($("conn-btn"), $("conn")); drop($("hist-btn"), $("hist"));

$("new").addEventListener("click", function () {
  $("prompt").value = ""; $("result").hidden = true; say(""); current = null; view("chat"); setSide(false);
});
$("agenda-btn").addEventListener("click", function () { renderAgenda(); view("agenda"); setSide(false); });

// ---------- Connectors ----------
var LABEL = { youtube: "YouTube", instagram: "Instagram" };
var conn = {};
try { conn = JSON.parse(sessionStorage.getItem("velora:conn")) || {}; } catch (e) {}
function saveConn() { try { sessionStorage.setItem("velora:conn", JSON.stringify(conn)); } catch (e) {} }
function platforms() {
  return Object.keys(conn).filter(function (k) { return conn[k] && conn[k].exp > Date.now(); });
}
function names(list) { return list.map(function (p) { return LABEL[p]; }).join(" and "); }

function connectYouTube() {
  var p = new GoogleAuthProvider();
  p.addScope("https://www.googleapis.com/auth/youtube.upload");
  p.addScope("https://www.googleapis.com/auth/youtube.readonly");
  var hasGoogle = me.providerData.some(function (x) { return x.providerId === "google.com"; });
  var run = hasGoogle ? reauthenticateWithPopup(me, p) : linkWithPopup(me, p);
  return run.then(function (r) {
    var token = GoogleAuthProvider.credentialFromResult(r).accessToken;
    return fetch("https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true", { headers: { Authorization: "Bearer " + token } })
      .then(function (res) { return res.json(); })
      .then(function (d) {
        if (!d.items || !d.items.length) throw new Error("No YouTube channel found on this Google account.");
        conn.youtube = { name: d.items[0].snippet.title, token: token, exp: Date.now() + 55 * 60000 };
      });
  });
}

function loadFB() {
  if (fbReady) return fbReady;
  fbReady = new Promise(function (res, rej) {
    window.fbAsyncInit = function () { FB.init({ appId: fbAppId, version: "v21.0" }); res(); };
    var s = document.createElement("script");
    s.src = "https://connect.facebook.net/en_US/sdk.js"; s.async = true;
    s.onerror = function () { rej(new Error("Could not load Facebook.")); };
    document.head.appendChild(s);
  });
  return fbReady;
}

function connectInstagram() {
  if (fbAppId.indexOf("PASTE") !== -1) return Promise.reject(new Error("Add your Facebook App ID in connect-config.js first."));
  if (!window.FB || !window.FB.login) return Promise.reject(new Error("Facebook is still loading. Try again in a moment."));
  return new Promise(function (res, rej) {
    FB.login(function (r) {
      if (r.authResponse) res(r.authResponse.accessToken); else rej(new Error("Facebook login was cancelled."));
    }, { scope: "instagram_basic,instagram_content_publish,pages_show_list,pages_read_engagement" });
  }).then(function (token) {
    return fetch("https://graph.facebook.com/v21.0/me/accounts?fields=name,instagram_business_account{id,username}&access_token=" + encodeURIComponent(token))
      .then(function (r) { return r.json(); })
      .then(function (d) {
        var page = (d.data || []).filter(function (x) { return x.instagram_business_account; })[0];
        if (!page) throw new Error("No Instagram professional account is linked to your Facebook Pages.");
        var ig = page.instagram_business_account;
        conn.instagram = { name: "@" + ig.username, id: ig.id, token: token, exp: Date.now() + 55 * 60000 };
      });
  });
}

document.querySelectorAll("[data-c]").forEach(function (b) {
  b.addEventListener("click", function () {
    var c = b.dataset.c;
    view("chat");
    if (conn[c]) { delete conn[c]; saveConn(); renderConn(); say(LABEL[c] + " disconnected."); return; }
    say("Connecting to " + LABEL[c] + "…");
    (c === "youtube" ? connectYouTube() : connectInstagram())
      .then(function () { saveConn(); renderConn(); say("Connected to " + LABEL[c] + " as " + conn[c].name + "."); })
      .catch(function (e) { say("Could not connect: " + (e.message || e.code)); });
  });
});
function renderConn() {
  var on = platforms();
  document.querySelectorAll("[data-c]").forEach(function (b) {
    var c = b.dataset.c, ok = on.indexOf(c) > -1;
    b.textContent = ok ? "Disconnect" : "Connect"; b.classList.toggle("on", ok);
    b.parentNode.firstElementChild.textContent = LABEL[c] + (ok ? " — " + conn[c].name : "");
  });
}

// ---------- History ----------
function renderHistory() {
  var box = $("hist"); box.innerHTML = "";
  if (!state.history.length) { box.innerHTML = '<p class="cap">No chats yet.</p>'; return; }
  state.history.slice().reverse().forEach(function (h) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "hbtn";
    b.textContent = h.prompt.slice(0, 32) + (h.prompt.length > 32 ? "…" : "") + " (" + h.status + ")";
    b.addEventListener("click", function () { $("prompt").value = h.prompt; $("result").hidden = true; view("chat"); setSide(false); });
    box.appendChild(b);
  });
}

// ---------- Agenda ----------
function renderAgenda() {
  var ul = $("agenda-list"); ul.innerHTML = "";
  if (!state.agenda.length) { ul.innerHTML = "<li>Nothing planned yet. Declined videos show up here and post by themselves.</li>"; return; }
  state.agenda.slice().reverse().forEach(function (a) {
    var li = document.createElement("li");
    li.innerHTML = "<b></b><br><span></span><br><span></span>";
    li.children[0].textContent = new Date(a.when).toLocaleString() + " — " + a.status;
    li.children[2].textContent = "To: " + names(a.platforms);
    li.children[4].textContent = a.desc;
    ul.appendChild(li);
  });
}
function renderAll() { renderConn(); renderHistory(); renderAgenda(); }

// ---------- Demo video + posting ----------
// Placeholder description made from the prompt. Replace with an AI call on a server later.
function describe(p) { return "A short video: " + p + "\n\n#velora #aivideo"; }
// TODO: upload the real video to YouTube / Instagram here (needs a server and a real video file).
function publish(item) { return true; }

$("prompt").addEventListener("keydown", function (e) {
  if (e.key !== "Enter" || e.shiftKey) return;
  e.preventDefault();
  var p = this.value.trim(); if (!p) return;
  current = { id: Date.now(), prompt: p, desc: describe(p), status: "ready" };
  state.history.push(current); save(); renderHistory();
  $("desc").textContent = current.desc; $("result").hidden = false; say("");
});

function guard() {
  if (!platforms().length) { say("Connect YouTube or Instagram first (sidebar > Connectors)."); return false; }
  return true;
}
$("accept").addEventListener("click", function () {
  if (!current || !guard()) return;
  if (publish(current)) {
    current.status = "posted"; save(); renderHistory(); $("result").hidden = true;
    say("Posted to " + names(platforms()) + " with a description.");
  }
});
$("decline").addEventListener("click", function () {
  if (!current || !guard()) return;
  var d = new Date(); d.setDate(d.getDate() + 1); d.setHours(18, 0, 0, 0);
  state.agenda.push({ id: current.id, desc: current.desc, platforms: platforms(), when: d.getTime(), status: "scheduled" });
  current.status = "scheduled"; save(); renderHistory(); renderAgenda(); $("result").hidden = true;
  say("Added to your Agenda. It posts by itself on " + d.toLocaleString() + ".");
});

// Posts planned items by themselves (only while the page is open)
function tick() {
  var changed = false;
  state.agenda.forEach(function (a) {
    if (a.status === "scheduled" && a.when <= Date.now() && publish(a)) {
      a.status = "posted"; changed = true;
      state.history.forEach(function (h) { if (h.id === a.id) h.status = "posted"; });
    }
  });
  if (changed) { save(); renderAgenda(); renderHistory(); }
  renderConn();
}
