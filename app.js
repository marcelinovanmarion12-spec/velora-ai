import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { configured, auth } from "./auth.js";

// DEMO = true: fake data, nothing is really made or posted.
// DEMO = false: calls your backend at /api/video, /api/description and /api/publish.
const DEMO = true;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function call(path, body) {
  const token = await auth.currentUser.getIdToken(); // the server must verify this token
  const res = await fetch("/api/" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error((await res.text()) || "Request failed");
  return res.json();
}
const api = {
  async video(b) { if (DEMO) { await sleep(3000); return { url: "" }; } return call("video", b); },
  async description(b) {
    if (DEMO) { await sleep(800); return "Made with Velora AI: " + b.idea + "\n\n#shorts #ai #video"; }
    return (await call("description", b)).description;
  },
  async publish(p) { if (DEMO) { await sleep(1200); return { ok: true }; } return call("publish", p); }
};

const QUESTIONS = [
  { key: "style", q: "Which style do you want?", opts: ["Cinematic", "Clean and modern", "Hand-drawn"] },
  { key: "length", q: "How long should the video be?", opts: ["15 seconds", "30 seconds", "60 seconds"] },
  { key: "platform", q: "Where do you want to post it?", opts: ["YouTube", "Instagram", "Both"] }
];

const $ = (id) => document.getElementById(id);
const chat = $("chat"), input = $("input");
let mode = "idea", brief = {}, qi = 0, curCard = null, videoUrl = "", sid = 0;

// Saved in this browser, per user (demo). Move to Firestore later.
const store = {
  k: (n) => "velora." + (auth && auth.currentUser ? auth.currentUser.uid : "x") + "." + n,
  get(n, d) { try { return JSON.parse(localStorage.getItem(this.k(n))) || d; } catch (e) { return d; } },
  set(n, v) { try { localStorage.setItem(this.k(n), JSON.stringify(v)); } catch (e) {} }
};
function log(n, item) { var a = store.get(n, []); a.push(item); store.set(n, a); }

function el(tag, cls, text) {
  var e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}
function push(node) { chat.append(node); chat.scrollTop = chat.scrollHeight; return node; }
function say(who, text) { return push(el("div", "msg " + who, text)); }
function btn(label, cls, fn) { var b = el("button", cls, label); b.type = "button"; b.addEventListener("click", fn); return b; }
function lock(card, on) { card.querySelectorAll("button,input").forEach(function (x) { x.disabled = on; }); }

function platforms() {
  var p = (brief.platform || "").toLowerCase();
  var yt = p.includes("you") || p.includes("both"), ig = p.includes("insta") || p.includes("both");
  if (!yt && !ig) yt = ig = true;
  return [yt && "YouTube", ig && "Instagram"].filter(Boolean);
}

/* ---------- views and sidebar ---------- */
function drawList(id, key, empty, fmt) {
  var box = $(id), items = store.get(key, []); box.textContent = "";
  if (!items.length) { box.append(el("div", "panel", empty)); return; }
  items.slice().reverse().forEach(function (i) { box.append(el("div", "panel", fmt(i))); });
}
function drawConn() {
  var c = store.get("conn", {}), box = $("conn"); box.textContent = "";
  ["YouTube", "Instagram"].forEach(function (n) {
    var r = el("div", "panel row");
    r.append(el("span", null, n + (c[n] ? ": connected" : ": not connected")),
      btn(c[n] ? "Disconnect" : "Connect", "btn alt", function () { c[n] = !c[n]; store.set("conn", c); drawConn(); }));
    box.append(r);
  });
  box.append(el("p", "hint", "Demo: this is only saved in this browser. Real login needs the backend."));
}
function show(v) {
  ["chat", "connectors", "agenda", "history"].forEach(function (n) { $("v-" + n).hidden = n !== v; });
  document.querySelectorAll("#side nav button").forEach(function (b) {
    if (b.dataset.view === v && (v !== "chat" || b.id === "newchat")) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
  });
  if (v === "connectors") drawConn();
  if (v === "agenda") drawList("agenda", "agenda", "Nothing planned yet. Scheduled videos show up here and post by themselves.",
    function (i) { return new Date(i.at).toLocaleString() + " · " + i.platforms.join(" + ") + "\n" + i.idea; });
  if (v === "history") drawList("history", "history", "No videos yet.", function (i) { return i.status + " · " + i.idea; });
}
function reset() {
  sid++; mode = "idea"; brief = {}; qi = 0; videoUrl = "";
  chat.textContent = ""; input.value = ""; input.style.height = "auto";
  $("v-chat").className = "home";
}
function fold(closed) {
  $("app").classList.toggle("closed", closed);
  $("toggle").setAttribute("aria-expanded", String(!closed));
  try { localStorage.setItem("velora.side", closed ? "closed" : "open"); } catch (e) {}
}

/* ---------- the video flow ---------- */
function ask() {
  var q = QUESTIONS[qi]; mode = "answer";
  curCard = el("div", "card");
  curCard.append(el("h3", null, q.q));
  q.opts.forEach(function (o) { var c = curCard; c.append(btn(o, "opt", function () { answer(o, c); })); });
  curCard.append(el("p", "hint", "Or type your own answer below."));
  push(curCard);
}
function answer(value, card) {
  if (mode !== "answer") return;
  lock(card, true); say("user", value);
  brief[QUESTIONS[qi].key] = value;
  if (++qi < QUESTIONS.length) setTimeout(ask, 300); else make();
}

async function make() {
  mode = "busy"; var s = sid;
  var steps = ["Writing script", "Generating video", "Final check"];
  var c = el("div", "card"); c.append(el("h3", null, "Making your video"));
  var lines = steps.map(function (t) { return c.appendChild(el("p", "step", "○ " + t)); });
  push(c);
  var job = api.video(brief); job.catch(function () {});
  try {
    for (var i = 0; i < steps.length; i++) {
      lines[i].textContent = "● " + steps[i] + "…";
      if (i === 1) { var r = await job; videoUrl = r.url || ""; } else await sleep(1200);
      if (s !== sid) return;
      lines[i].textContent = "✓ " + steps[i];
    }
    result();
  } catch (e) {
    if (s !== sid) return;
    say("ai", "The video could not be made: " + e.message + "\nSend your idea again to retry.");
    mode = "idea"; brief = {}; qi = 0;
  }
}

function result() {
  mode = "review";
  var c = el("div", "card"); c.append(el("h3", null, "Your video is ready"));
  if (videoUrl) { var v = el("video", "preview"); v.src = videoUrl; v.controls = true; c.append(v); }
  else c.append(el("div", "preview", "Demo preview\nConnect a video API to see the real video"));
  c.append(el("p", "hint", "Posts to: " + platforms().join(" + ")));
  var when = el("input"); when.type = "datetime-local";
  when.min = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
  var sched = el("div", "row"); sched.hidden = true;
  sched.append(when, btn("Confirm schedule", "btn", function () {
    if (!when.value || new Date(when.value) <= new Date()) { say("ai", "Pick a date and time in the future."); return; }
    publish(c, new Date(when.value).toISOString());
  }));
  var row = el("div", "row");
  row.append(
    btn("Accept and post now", "btn", function () { publish(c, null); }),
    btn("Schedule", "btn alt", function () { sched.hidden = !sched.hidden; }),
    btn("Deny", "btn alt", function () {
      lock(c, true); say("user", "Deny"); log("history", { idea: brief.idea, status: "Denied" });
      say("ai", "What should I change? Describe it and I will make a new version.");
      mode = "changes";
    })
  );
  c.append(row, sched); push(c);
}

async function publish(c, at) {
  lock(c, true); mode = "busy"; var s = sid;
  var out = say("ai", "Writing the description…");
  try {
    var description = await api.description(brief), pl = platforms();
    if (s !== sid) return;
    out.textContent = at ? "Scheduling…" : "Posting…";
    await api.publish({ platforms: pl, description: description, videoUrl: videoUrl, scheduledAt: at });
    if (s !== sid) return;
    out.textContent = (at ? "Scheduled for " + new Date(at).toLocaleString() + " on " : "Posted to ") +
      pl.join(" and ") + ".\n\nDescription:\n" + description;
    log("history", { idea: brief.idea, status: at ? "Scheduled" : "Posted" });
    if (at) log("agenda", { idea: brief.idea, platforms: pl, at: at });
    say("ai", "Type a new idea to make another video.");
    mode = "idea"; brief = {}; qi = 0;
  } catch (e) {
    if (s !== sid) return;
    out.textContent = "Could not post: " + e.message;
    lock(c, false); mode = "review";
  }
}

/* ---------- events ---------- */
$("composer").addEventListener("submit", function (e) {
  e.preventDefault();
  var t = input.value.trim();
  if (!t) return;
  if (mode === "idea") {
    input.value = ""; brief = { idea: t }; qi = 0;
    $("v-chat").className = "chat";
    say("user", t); say("ai", "Got it. A few quick questions first.");
    setTimeout(ask, 500);
  } else if (mode === "answer") { input.value = ""; answer(t, curCard); }
  else if (mode === "changes") { input.value = ""; say("user", t); brief.feedback = t; make(); }
  input.style.height = "auto";
});
input.addEventListener("keydown", function (e) {
  if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); $("composer").requestSubmit(); }
});
input.addEventListener("input", function () { input.style.height = "auto"; input.style.height = input.scrollHeight + "px"; });
$("toggle").addEventListener("click", function () { fold(!$("app").classList.contains("closed")); });
document.querySelectorAll("#side nav button").forEach(function (b) {
  b.addEventListener("click", function () {
    if (b.id === "newchat") reset();
    show(b.dataset.view);
    if (innerWidth < 760) fold(true);
  });
});

if (!configured) {
  location.replace("login.html");
} else {
  onAuthStateChanged(auth, function (user) {
    if (!user) { location.replace("login.html"); return; }
    var saved = null; try { saved = localStorage.getItem("velora.side"); } catch (e) {}
    fold(saved ? saved === "closed" : innerWidth < 760);
    $("app").hidden = false; show("chat");
  });
  $("logout").addEventListener("click", function () {
    signOut(auth).then(function () { location.replace("login.html"); });
  });
}
