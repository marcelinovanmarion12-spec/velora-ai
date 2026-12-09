import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { configured, auth } from "./auth.js";
import { initConnectors, clearConn } from "./connectors.js";

var $ = function (id) { return document.getElementById(id); };
var side = $("side"), toggle = $("toggle"), me = null, key = "", state = { chats: [] }, cur = null, busy = false, polling = {};

function load() { try { state = JSON.parse(localStorage.getItem(key)) || { chats: [] }; } catch (e) {} if (!state.chats) state.chats = []; }
function save() { try { localStorage.setItem(key, JSON.stringify(state)); } catch (e) {} }
function say(t) { $("status").textContent = t; }

if (!configured) {
  location.replace("login.html");
} else {
  onAuthStateChanged(auth, function (user) {
    if (!user) { location.replace("login.html"); return; }
    me = user; key = "velora:chats:" + user.uid;
    load(); initConnectors(me, say); renderHistory(); show(null);
    $("page").hidden = false;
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
$("logout").addEventListener("click", function () { clearConn(); signOut(auth).then(function () { location.replace("login.html"); }); });
function view(name) { $("chat").hidden = name !== "chat"; $("agenda").hidden = name !== "agenda"; }
function drop(btn, box) { btn.addEventListener("click", function () { box.hidden = !box.hidden; btn.setAttribute("aria-expanded", String(!box.hidden)); }); }
drop($("conn-btn"), $("conn")); drop($("hist-btn"), $("hist"));
$("new").addEventListener("click", function () { show(null); $("prompt").value = ""; say(""); view("chat"); setSide(false); });
$("agenda-btn").addEventListener("click", function () {
  $("agenda-list").innerHTML = "<li>Scheduled posts will appear here once real posting is connected.</li>";
  view("agenda"); setSide(false);
});

// ---------- History ----------
function find(id) { return state.chats.filter(function (c) { return c.id === id; })[0]; }
function renderHistory() {
  var box = $("hist"); box.innerHTML = "";
  if (!state.chats.length) { box.innerHTML = '<p class="cap">No chats yet.</p>'; return; }
  state.chats.slice().reverse().forEach(function (c) {
    var row = document.createElement("div"); row.className = "hrow";
    var b = document.createElement("button"); b.type = "button"; b.className = "hbtn"; b.textContent = c.title;
    b.addEventListener("click", function () { show(c); view("chat"); setSide(false); });
    var d = document.createElement("button"); d.type = "button"; d.className = "del"; d.textContent = "×"; d.setAttribute("aria-label", "Delete chat");
    d.addEventListener("click", function () {
      if (!confirm("Delete this chat?")) return;
      state.chats = state.chats.filter(function (x) { return x.id !== c.id; }); save();
      if (cur === c.id) show(null);
      renderHistory();
    });
    row.appendChild(b); row.appendChild(d); box.appendChild(row);
  });
}

// ---------- Chat ----------
function clean(t) { return t.replace(/\n?PLAN:[\s\S]*$/, "").trim(); }
function bubble(role, text) {
  var d = document.createElement("div");
  if (role === "user") {
    d.className = "msg user"; var s = document.createElement("span"); s.textContent = text; d.appendChild(s);
  } else {
    d.className = "msg ai"; d.innerHTML = '<div class="who">Velora AI</div><p></p>'; d.lastChild.textContent = text;
  }
  $("thread").appendChild(d); $("prompt").scrollIntoView({ block: "end", behavior: "smooth" });
  return d;
}
function row(parent, k, v) {
  var a = document.createElement("p"); a.className = "k"; a.textContent = k;
  var b = document.createElement("p"); b.className = "desc"; b.textContent = v;
  parent.appendChild(a); parent.appendChild(b);
}
function btn(parent, text, cls, fn) {
  var b = document.createElement("button"); b.type = "button"; b.className = cls; b.textContent = text;
  b.style.marginRight = "8px"; b.addEventListener("click", fn); parent.appendChild(b); return b;
}
function panel(c) {
  var p = $("panel"); p.innerHTML = "";
  if (!c) { p.hidden = true; return; }
  p.hidden = false;
  var t = document.createElement("p"); t.className = "ttl"; t.textContent = "Your video"; p.appendChild(t);
  row(p, "Style", c.style);
  if (!c.plan) { row(p, "Plan", "Waiting for your answers…"); return; }
  row(p, "Title", c.plan.title || "");
  row(p, "Length", (c.plan.length || 15) + " seconds planned" + (c.plan.avatar ? " · with avatar" : ""));
  row(p, "Script", c.plan.script || "");
  row(p, "Description", c.plan.description || "");
  var box = document.createElement("div"); box.style.marginTop = "14px";
  if (c.video) {
    var v = document.createElement("video"); v.src = c.video; v.controls = true; v.playsInline = true; box.appendChild(v);
    btn(box, "Download", "mini", function () { download(c.video, (c.plan.title || "velora-video").slice(0, 40)); });
    btn(box, "Make another version", "mini", function () { if (confirm("Make another version? This costs money again.")) { c.video = null; save(); show(c); } });
    var n = document.createElement("p"); n.className = "cap"; n.textContent = "Download videos you want to keep. The preview link may expire."; box.appendChild(n);
  } else if (c.job) {
    var w = document.createElement("p"); w.className = "cap"; w.textContent = "Creating your video… this takes a few minutes. Keep this page open."; box.appendChild(w);
  } else {
    btn(box, "Create video", "mini on", function () { makeVideo(c); });
    var m = document.createElement("p"); m.className = "cap"; m.textContent = "Each video costs money on your video AI account."; box.appendChild(m);
  }
  p.appendChild(box);
}
function show(c) {
  cur = c ? c.id : null;
  $("thread").innerHTML = "";
  $("chat").classList.toggle("started", !!c);
  if (c) {
    c.messages.forEach(function (m) { bubble(m.role, m.role === "assistant" ? clean(m.content) : m.content); });
    $("style").value = c.style;
  }
  panel(c);
  if (c && c.job && !c.video) poll(c);
}
function parsePlan(t) {
  var i = t.indexOf("PLAN:"); if (i < 0) return null;
  var m = t.slice(i).match(/\{[\s\S]*\}/); if (!m) return null;
  try { var p = JSON.parse(m[0]); return p.title ? p : null; } catch (e) { return null; }
}
async function send(text) {
  if (busy) return; busy = true; say("");
  var c = cur && find(cur), fresh = false;
  if (!c) { c = { id: Date.now(), title: text.slice(0, 40), style: $("style").value, messages: [], plan: null }; state.chats.push(c); fresh = true; }
  else c.style = $("style").value;
  c.messages.push({ role: "user", content: text }); save(); show(c); renderHistory();
  bubble("assistant", "Thinking…");
  try {
    var d = await api("/api/chat", { messages: c.messages, style: c.style });
    c.messages.push({ role: "assistant", content: d.text });
    var plan = parsePlan(d.text);
    if (plan) { c.plan = plan; c.title = String(plan.title).slice(0, 60); }
    save(); show(c); renderHistory();
  } catch (e) {
    c.messages.pop();
    if (fresh) { state.chats = state.chats.filter(function (x) { return x.id !== c.id; }); show(null); } else show(c);
    save(); renderHistory(); $("prompt").value = text;
    say("Could not reach the AI: " + e.message + " (it only works on your Vercel site, not on Live Server).");
  }
  busy = false;
}
$("prompt").addEventListener("keydown", function (e) {
  if (e.key !== "Enter" || e.shiftKey) return;
  e.preventDefault();
  var t = this.value.trim(); if (!t) return;
  this.value = ""; send(t);
});

// ---------- Server calls + video ----------
async function api(url, body) {
  var token = await me.getIdToken();
  var r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token }, body: JSON.stringify(body) });
  var d = await r.json();
  if (!r.ok) throw new Error(d.error || "Request failed.");
  return d;
}
async function makeVideo(c) {
  say("Starting your video…");
  try {
    c.job = await api("/api/video", { action: "start", plan: c.plan, style: c.style });
    save(); say(""); show(c);
  } catch (e) { say("Could not start the video: " + e.message); }
}
function poll(c) {
  if (polling[c.id]) return; polling[c.id] = true;
  var errors = 0;
  (async function loop() {
    try {
      var d = await api("/api/video", { action: "status", job: c.job });
      if (d.status === "done") { c.video = d.url; c.job = null; save(); polling[c.id] = false; say("Your video is ready."); if (cur === c.id) show(c); return; }
      if (d.status === "failed") { c.job = null; save(); polling[c.id] = false; say("The video failed: " + d.error); if (cur === c.id) show(c); return; }
      errors = 0;
    } catch (e) {
      if (++errors > 10) { polling[c.id] = false; say("Lost the connection to the video service: " + e.message); return; }
    }
    setTimeout(loop, 5000);
  })();
}
async function download(url, name) {
  try {
    var b = await (await fetch(url)).blob();
    var a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = name + ".mp4"; a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  } catch (e) { window.open(url, "_blank"); }
}
