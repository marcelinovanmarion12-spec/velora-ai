import { onAuthStateChanged, signOut, GoogleAuthProvider, linkWithPopup, reauthenticateWithPopup } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { configured, auth } from "./auth.js";
import { fbAppId } from "./connect-config.js";

var $ = function (id) { return document.getElementById(id); };
var side = $("side"), toggle = $("toggle"), state = null, key = "", me = null, fbReady = null, chat = null;
var LABEL = { youtube: "YouTube", instagram: "Instagram" };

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

// ---------- Sidebar ----------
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
  chat = null; $("thread").innerHTML = ""; $("prompt").value = ""; say("");
  $("chat").classList.remove("started"); view("chat"); setSide(false);
});
$("agenda-btn").addEventListener("click", function () { renderAgenda(); view("agenda"); setSide(false); });

// ---------- Connectors ----------
var conn = {};
try { conn = JSON.parse(sessionStorage.getItem("velora:conn")) || {}; } catch (e) {}
function saveConn() { try { sessionStorage.setItem("velora:conn", JSON.stringify(conn)); } catch (e) {} }
function platforms() { return Object.keys(conn).filter(function (k) { return conn[k] && conn[k].exp > Date.now(); }); }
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
    FB.login(function (r) { if (r.authResponse) res(r.authResponse.accessToken); else rej(new Error("Facebook login was cancelled.")); },
      { scope: "instagram_basic,instagram_content_publish,pages_show_list,pages_read_engagement" });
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

// ---------- History + Agenda lists ----------
function renderHistory() {
  var box = $("hist"); box.innerHTML = "";
  if (!state.history.length) { box.innerHTML = '<p class="cap">No chats yet.</p>'; return; }
  state.history.slice().reverse().forEach(function (h) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "hbtn";
    b.textContent = h.prompt.slice(0, 32) + (h.prompt.length > 32 ? "…" : "") + " (" + h.status + ")";
    b.addEventListener("click", function () { $("prompt").value = h.prompt; view("chat"); setSide(false); });
    box.appendChild(b);
  });
}
function renderAgenda() {
  var ul = $("agenda-list"); ul.innerHTML = "";
  if (!state.agenda.length) { ul.innerHTML = "<li>Nothing planned yet. Videos you add to the Agenda post by themselves.</li>"; return; }
  state.agenda.slice().sort(function (a, b) { return b.when - a.when; }).forEach(function (a) {
    var li = document.createElement("li");
    li.innerHTML = "<b></b><br><span></span><br><span></span>";
    li.children[0].textContent = new Date(a.when).toLocaleString() + " — " + a.status;
    li.children[2].textContent = a.title + " → " + names(a.platforms);
    li.children[4].textContent = a.desc;
    ul.appendChild(li);
  });
}
function renderAll() { renderConn(); renderHistory(); renderAgenda(); }
function setStatus(id, s) {
  state.history.forEach(function (h) { if (h.id === id) h.status = s; });
  save(); renderHistory();
}

// ---------- Chat ----------
var Q = [
  { k: "familiar", q: "How familiar are you with this topic?", o: ["I’m just interested in it", "I know the topic and can explain some of it", "I have real-world experience with this topic"] },
  { k: "style", q: "Which style do you want?", o: ["Game cinematic", "VOX explainer", "Calm cinematic"] },
  { k: "length", q: "How long should the video be?", o: ["15 seconds", "30 seconds", "60 seconds"] }
];
function scroll() { $("prompt").scrollIntoView({ block: "end", behavior: "smooth" }); }
function user(t) {
  var d = document.createElement("div"); d.className = "msg user";
  var s = document.createElement("span"); s.textContent = t; d.appendChild(s);
  $("thread").appendChild(d); scroll();
}
function ai(t) {
  var d = document.createElement("div"); d.className = "msg ai";
  d.innerHTML = '<div class="who">Velora AI</div><p></p>';
  d.lastChild.textContent = t;
  $("thread").appendChild(d); scroll(); return d;
}
function startChat(text) {
  chat = { id: Date.now(), topic: text, step: 0, a: {} };
  state.history.push({ id: chat.id, prompt: text, status: "in progress" }); save(); renderHistory();
  $("chat").classList.add("started"); say("");
  user(text);
  ai("Let’s make it. I have a few quick questions first.");
  ask(0);
}
function ask(i) {
  var d = ai(Q[i].q), box = document.createElement("div"); box.className = "opts";
  Q[i].o.forEach(function (t, n) {
    var b = document.createElement("button"); b.type = "button"; b.className = "opt";
    b.innerHTML = "<i>" + (n + 1) + "</i>"; b.appendChild(document.createTextNode(t));
    b.addEventListener("click", function () { answer(t); });
    box.appendChild(b);
  });
  d.appendChild(box);
}
function answer(t) {
  if (!chat || typeof chat.step !== "number") return;
  document.querySelectorAll(".opt").forEach(function (b) { b.disabled = true; });
  user(t); chat.a[Q[chat.step].k] = t; chat.step++;
  if (chat.step < Q.length) { setTimeout(function () { ask(chat.step); }, 400); }
  else { chat.step = "making"; setTimeout(make, 400); }
}
function make() {
  var a = chat.a;
  ai("Great. Here is the plan: a " + a.length + " " + a.style + " video about " + chat.topic + ". I’m creating it now.");
  var m = ai("Working on it…"), ul = document.createElement("ul"); ul.className = "steps"; m.appendChild(ul);
  var S = ["Writing your script", "Checking facts", "Generating video", "Finishing up"], i = 0;
  (function next() {
    if (i > 0) ul.children[i - 1].className = "done";
    if (i < S.length) { var li = document.createElement("li"); li.textContent = S[i]; ul.appendChild(li); i++; setTimeout(next, 1100); }
    else ready();
  })();
}

// Placeholder description made from your text. Replace with an AI call on a server later.
function describe() {
  var a = chat.a;
  return chat.topic.slice(0, 60) + "\n\nA " + a.length + " " + a.style.toLowerCase() + " video about " + chat.topic + ".\n\n#velora #aivideo";
}
// TODO: upload the real video to YouTube / Instagram here (needs a server and a real video file).
function publish(item) { return true; }

function pick(card) {
  var w = card.querySelector("input[name=where]:checked").value;
  var list = w === "both" ? ["youtube", "instagram"] : [w], on = platforms();
  var miss = list.filter(function (p) { return on.indexOf(p) < 0; });
  if (miss.length) { say("Connect " + names(miss) + " first (sidebar > Connectors)."); return null; }
  say(""); return list;
}
function ready() {
  var a = chat.a, ch = chat, id = ch.id, title = ch.topic.slice(0, 60), desc = describe();
  ai("Your video is ready. This is a demo preview, because the real video maker is not built yet.");
  var v = document.createElement("div"); v.className = "card vid";
  v.innerHTML = '<div class="poster">&#9654;</div><div><p class="cap">9:16 · <span class="len"></span></p><p class="ttl"></p></div>';
  v.querySelector(".len").textContent = a.length; v.querySelector(".ttl").textContent = title;
  $("thread").appendChild(v);
  var c = document.createElement("div"); c.className = "card";
  c.innerHTML = '<p class="ttl">Where do you want to post?</p>' +
    '<div class="where"><label><input type="radio" name="where" value="youtube"> YouTube</label><label><input type="radio" name="where" value="instagram"> Instagram</label><label><input type="radio" name="where" value="both" checked> Both</label></div>' +
    '<p class="cap">Description (written for you):</p><p class="desc"></p>' +
    '<div class="btns"><button type="button" class="acc">Accept</button><button type="button" class="ag">Agenda</button><button type="button" class="dec">Decline</button></div>' +
    '<div class="when" hidden><p class="cap">Pick a date and time. It posts by itself, no questions asked.</p><input type="datetime-local" class="dt"><button type="button" class="ok">Add to agenda</button></div>' +
    '<p class="cap">Accept posts now. Agenda posts at the time you pick. Decline does not post.</p>';
  c.querySelector(".desc").textContent = desc;
  $("thread").appendChild(c); scroll();

  function finish(msg, status) {
    c.querySelectorAll("button,input").forEach(function (x) { x.disabled = true; });
    ch.step = "done"; setStatus(id, status); ai(msg);
  }
  c.querySelector(".acc").addEventListener("click", function () {
    var l = pick(c); if (!l) return;
    if (publish({ title: title, desc: desc, platforms: l })) finish("Posted to " + names(l) + " with this description.", "posted");
  });
  c.querySelector(".dec").addEventListener("click", function () { finish("Okay, I will not post this video.", "not posted"); });
  c.querySelector(".ag").addEventListener("click", function () { c.querySelector(".when").hidden = false; });
  c.querySelector(".ok").addEventListener("click", function () {
    var l = pick(c); if (!l) return;
    var t = new Date(c.querySelector(".dt").value).getTime();
    if (!t || t <= Date.now()) { say("Pick a date and time in the future."); return; }
    state.agenda.push({ id: id, title: title, desc: desc, platforms: l, when: t, status: "scheduled" }); save(); renderAgenda();
    finish("Added to your Agenda for " + new Date(t).toLocaleString() + ". It posts by itself on " + names(l) + " with this description.", "scheduled");
  });
}

$("prompt").addEventListener("keydown", function (e) {
  if (e.key !== "Enter" || e.shiftKey) return;
  e.preventDefault();
  var t = this.value.trim(); if (!t) return;
  if (!chat || chat.step === "done") { this.value = ""; startChat(t); }
  else if (typeof chat.step === "number") { this.value = ""; answer(t); }
  else say("Please wait until your video is ready.");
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
