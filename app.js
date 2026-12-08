import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { configured, auth } from "./auth.js";

var $ = function (id) { return document.getElementById(id); };
var side = $("side"), toggle = $("toggle"), state = null, key = "", current = null;

function load() {
  try { state = JSON.parse(localStorage.getItem(key)); } catch (e) {}
  if (!state) state = { connected: { youtube: false, instagram: false }, history: [], agenda: [] };
}
function save() { try { localStorage.setItem(key, JSON.stringify(state)); } catch (e) {} }

if (!configured) {
  location.replace("login.html");
} else {
  onAuthStateChanged(auth, function (user) {
    if (!user) { location.replace("login.html"); return; }
    key = "velora:" + user.uid;
    load(); renderAll();
    $("page").hidden = false;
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
$("logout").addEventListener("click", function () { signOut(auth).then(function () { location.replace("login.html"); }); });

function view(name) { $("chat").hidden = name !== "chat"; $("agenda").hidden = name !== "agenda"; }
function say(t) { $("status").textContent = t; }
function platforms() { return Object.keys(state.connected).filter(function (k) { return state.connected[k]; }); }
function names(list) { return list.map(function (p) { return p === "youtube" ? "YouTube" : "Instagram"; }).join(" and "); }

// Sidebar sections
function drop(btn, box) {
  btn.addEventListener("click", function () { box.hidden = !box.hidden; btn.setAttribute("aria-expanded", String(!box.hidden)); });
}
drop($("conn-btn"), $("conn")); drop($("hist-btn"), $("hist"));

$("new").addEventListener("click", function () {
  $("prompt").value = ""; $("result").hidden = true; say(""); current = null; view("chat"); setSide(false);
});
$("agenda-btn").addEventListener("click", function () { renderAgenda(); view("agenda"); setSide(false); });

// Connectors (demo). Real YouTube / Instagram login needs a backend, see TODO.
document.querySelectorAll("[data-c]").forEach(function (b) {
  b.addEventListener("click", function () {
    var c = b.dataset.c;
    // TODO: start the real OAuth login for this platform here.
    state.connected[c] = !state.connected[c]; save(); renderConn();
  });
});
function renderConn() {
  document.querySelectorAll("[data-c]").forEach(function (b) {
    var on = state.connected[b.dataset.c];
    b.textContent = on ? "Connected" : "Connect"; b.classList.toggle("on", on);
  });
}

// History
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

// Agenda
function renderAgenda() {
  var ul = $("agenda-list"); ul.innerHTML = "";
  if (!state.agenda.length) { ul.innerHTML = '<li>Nothing planned yet. Declined videos show up here and post by themselves.</li>'; return; }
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

// Description (placeholder text from the prompt; replace with an AI call on a server later)
function describe(p) { return "A short video: " + p + "\n\n#velora #aivideo"; }

// Publishing. TODO: call your server here to upload to YouTube / Instagram.
function publish(item) { return true; }

// Prompt -> demo video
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
  if (publish(current)) { current.status = "posted"; save(); renderHistory(); $("result").hidden = true; say("Posted to " + names(platforms()) + " with a description."); }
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
}
