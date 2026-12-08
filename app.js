import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { configured, auth } from "./auth.js";

// DEMO = true: everything works with fake data (no real video, nothing is posted).
// DEMO = false: calls your own backend at /api/video, /api/description and /api/publish.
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
  async video(brief) {
    if (DEMO) { await sleep(3000); return { url: "" }; }
    return call("video", brief); // -> { url }
  },
  async description(brief) {
    if (DEMO) { await sleep(800); return "Made with Velora AI: " + brief.idea + "\n\n#shorts #ai #video"; }
    return (await call("description", brief)).description;
  },
  async publish(p) { // p = { platforms, description, videoUrl, scheduledAt|null }
    if (DEMO) { await sleep(1200); return { ok: true }; }
    return call("publish", p);
  }
};

const QUESTIONS = [
  { key: "style", q: "Which style do you want?", opts: ["Cinematic", "Clean and modern", "Hand-drawn"] },
  { key: "length", q: "How long should the video be?", opts: ["15 seconds", "30 seconds", "60 seconds"] },
  { key: "platform", q: "Where do you want to post it?", opts: ["YouTube", "Instagram", "Both"] }
];

const $ = (id) => document.getElementById(id);
const chat = $("chat"), input = $("input");
let mode = "idea", brief = {}, qi = 0, curCard = null, videoUrl = "";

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
  lock(card, true);
  say("user", value);
  brief[QUESTIONS[qi].key] = value;
  if (++qi < QUESTIONS.length) setTimeout(ask, 300); else make();
}

async function make() {
  mode = "busy";
  var steps = ["Writing script", "Generating video", "Final check"];
  var c = el("div", "card"); c.append(el("h3", null, "Making your video"));
  var lines = steps.map(function (s) { return c.appendChild(el("p", "step", "○ " + s)); });
  push(c);
  var job = api.video(brief); job.catch(function () {});
  try {
    for (var i = 0; i < steps.length; i++) {
      lines[i].textContent = "● " + steps[i] + "…";
      if (i === 1) { var r = await job; videoUrl = r.url || ""; } else await sleep(1200);
      lines[i].textContent = "✓ " + steps[i];
    }
    result();
  } catch (e) {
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
      lock(c, true); say("user", "Deny");
      say("ai", "What should I change? Describe it and I will make a new version.");
      mode = "changes";
    })
  );
  c.append(row, sched);
  push(c);
}

async function publish(c, at) {
  lock(c, true); mode = "busy";
  var out = say("ai", "Writing the description…");
  try {
    var description = await api.description(brief);
    var pl = platforms();
    out.textContent = at ? "Scheduling…" : "Posting…";
    await api.publish({ platforms: pl, description: description, videoUrl: videoUrl, scheduledAt: at });
    out.textContent = (at ? "Scheduled for " + new Date(at).toLocaleString() + " on " : "Posted to ") +
      pl.join(" and ") + ".\n\nDescription:\n" + description;
    say("ai", "Type a new idea to make another video.");
    mode = "idea"; brief = {}; qi = 0;
  } catch (e) {
    out.textContent = "Could not post: " + e.message;
    lock(c, false); mode = "review";
  }
}

$("composer").addEventListener("submit", function (e) {
  e.preventDefault();
  var t = input.value.trim();
  if (!t) return;
  if (mode === "idea") {
    input.value = ""; brief = { idea: t }; qi = 0;
    say("user", t);
    say("ai", "Got it. A few quick questions first.");
    setTimeout(ask, 500);
  } else if (mode === "answer") {
    input.value = ""; answer(t, curCard);
  } else if (mode === "changes") {
    input.value = ""; say("user", t); brief.feedback = t; make();
  }
  input.style.height = "auto";
});
input.addEventListener("keydown", function (e) {
  if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); $("composer").requestSubmit(); }
});
input.addEventListener("input", function () { input.style.height = "auto"; input.style.height = input.scrollHeight + "px"; });

if (!configured) {
  location.replace("login.html");
} else {
  onAuthStateChanged(auth, function (user) {
    if (!user) { location.replace("login.html"); return; }
    if ($("page").hidden) say("ai", "Describe the video you want and press Enter.");
    $("page").hidden = false;
    $("logout").hidden = false;
  });
  $("logout").addEventListener("click", function () {
    signOut(auth).then(function () { location.replace("login.html"); });
  });
}
